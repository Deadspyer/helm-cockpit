# Voix de Helm : Qwen3-TTS 0.6B (Alibaba Qwen, licence Apache 2.0), sur la carte graphique de ce PC.
# Aucun texte ne sort du PC : le modèle est lu dans le dossier de Helm, sans connexion.
#
# Helm envoie une demande par ligne (JSON) sur l'entrée standard :
#   {"id": 1, "items": [{"voice": "iris", "text": "…", "out": "C:\\…\\cache\\abc.ogg"}, …]}
# Les phrases d'une même demande sont fabriquées ensemble (en lot : à peu près le temps de la plus longue).
# Réponse, une ligne JSON sur la sortie standard : {"id": 1, "ok": true, "items": [{"dur": 2.4}, …], "ms": 3100}
#
# Chaque voix est un court échantillon (voix/*.wav et son texte dans voix.json), créé une fois pour Helm à
# partir d'une description en mots : aucune voix de personne réelle n'est copiée. La voix « Système » n'a pas
# d'échantillon : c'est le mélange de l'empreinte de plusieurs voix de Helm (« mix » dans voix.json).
import os
import re
import sys
import json
import time
import zlib
import traceback

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ.setdefault("PYTORCH_CUDA_ALLOC_CONF", "expandable_segments:True")

LANGUE = os.environ.get("HELM_LANGUE") or "French"  # la langue de Helm : « French » ou « English »

# La sortie standard sert au dialogue avec Helm : tout le reste (messages des bibliothèques) va sur stderr
PROTO = sys.stdout
sys.stdout = sys.stderr


def reply(obj):
    PROTO.write(json.dumps(obj, ensure_ascii=True) + "\n")
    PROTO.flush()


def main():
    model_dir, voices_dir, cache_dir = sys.argv[1], sys.argv[2], os.path.abspath(sys.argv[3])
    t0 = time.time()
    import numpy as np
    import torch
    import soundfile as sf
    from qwen_tts import Qwen3TTSModel
    from qwen_tts.inference.qwen3_tts_model import VoiceClonePromptItem
    # (Python isolé : le dossier de ce fichier n'est pas dans ses chemins)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    sys.dont_write_bytecode = True  # rien d'écrit dans le dossier de Helm
    import vite

    if not torch.cuda.is_available():
        reply({"ready": False, "error": "aucune carte graphique NVIDIA utilisable"})
        return
    torch.backends.cuda.matmul.allow_tf32 = True
    model = Qwen3TTSModel.from_pretrained(model_dir, device_map="cuda:0", dtype=torch.bfloat16, attn_implementation="sdpa")
    # Même modèle, mêmes tirages, huit fois plus vite (vite.py). HELM_VOIX_ORIGINE=1 : méthode d'origine, pour comparer
    if os.environ.get("HELM_VOIX_ORIGINE") != "1":
        vite.accelere(model, lambda m: reply({"note": m}))
    voices = json.load(open(os.path.join(voices_dir, "voix.json"), encoding="utf-8"))
    prompts = {}

    def prompt(v):
        if v not in voices:
            v = "iris"
        if v not in prompts:
            meta = voices[v]
            if meta.get("mix"):
                # Empreinte moyenne de plusieurs voix (même volume d'empreinte que les voix d'origine)
                parts = [(model.create_voice_clone_prompt(ref_audio=os.path.join(voices_dir, k + ".wav"), x_vector_only_mode=True)[0].ref_spk_embedding.float(), float(w)) for k, w in meta["mix"].items()]
                e = sum(x * w for x, w in parts) / sum(w for _, w in parts)
                e = e / e.norm() * (sum(x.norm().item() for x, _ in parts) / len(parts))
                prompts[v] = VoiceClonePromptItem(ref_code=None, ref_spk_embedding=e, x_vector_only_mode=True, icl_mode=False, ref_text=None)
            else:
                prompts[v] = model.create_voice_clone_prompt(ref_audio=os.path.join(voices_dir, v + ".wav"), ref_text=meta["texte"])[0]
        return prompts[v]

    def finish(x, sr):
        # Silences du début et de la fin retirés, volume ramené au même niveau pour toutes les voix
        x = np.asarray(x, dtype=np.float32).ravel()
        env = np.convolve(np.abs(x), np.ones(240, dtype=np.float32) / 240, "same")
        idx = np.nonzero(env > 0.012)[0]
        if len(idx):
            x = x[max(0, idx[0] - int(0.05 * sr)): min(len(x), idx[-1] + int(0.12 * sr))]
        rms = float(np.sqrt(np.mean(x * x))) or 1.0
        x = x * min(0.075 / rms, 0.95 / (float(np.abs(x).max()) or 1.0))
        # Fondus courts (début 8 ms, fin 60 ms) : ni clic, ni souffle qui s'arrête net
        a, b = min(len(x), int(0.008 * sr)), min(len(x), int(0.06 * sr))
        if a: x[:a] *= np.linspace(0, 1, a, dtype=np.float32)
        if b: x[-b:] *= np.linspace(1, 0, b, dtype=np.float32) ** 2
        return x

    def expect(text):
        # Durée normale d'une phrase (s) : environ 16 caractères par seconde, sigles épelés (« VPC ») plus longs
        n = len(text) + 2 * sum(len(m) for m in re.findall(r"\b[A-Z0-9]{2,}\b", text))
        return 0.3 + n / 16.0

    # En dessous de cette part de la durée normale, des mots manquent
    COURT = 0.42
    # Reprises d'une prise ratée. La radio met 0 : elle fait déjà plusieurs prises de chaque réplique et choisit elle-même
    REPRISES = int(os.environ.get("HELM_VOIX_REPRISES", "4"))
    # La radio fait tourner deux moteurs sur de longues répliques : chacun rend sa mémoire vidéo entre deux paquets
    RENDRE = os.environ.get("HELM_VOIX_RENDRE") == "1"

    def cracks(x, sr=24000):
        # Nombre de clics : échantillon très loin de ce que prolongent les deux précédents, hors sons sifflants
        # (un « s » fait pareil mais garde son énergie au-dessus de 5 kHz). Une voix propre : 0.
        if len(x) < 3:
            return 0
        pos = np.nonzero(np.abs(x[2:] - (2 * x[1:-1] - x[:-2])) > 0.25)[0]
        n, hf, c = 480, None, 0
        for p in pos[:400]:
            seg = x[max(0, p - n // 2): max(0, p - n // 2) + n]
            if len(seg) < n:
                continue
            S = np.abs(np.fft.rfft(seg * np.hanning(n))) ** 2
            if hf is None:
                hf = np.fft.rfftfreq(n, 1 / sr) > 5000
            c += S[hf].sum() / (S.sum() + 1e-12) <= 0.5
        return int(c)

    with torch.inference_mode():
        # Échauffement : la toute première phrase paie l'initialisation de la carte
        model.generate_voice_clone(text="Prête." if LANGUE == "French" else "Ready.", language=LANGUE, voice_clone_prompt=[prompt("iris")])
    reply({"ready": True, "loadMs": int((time.time() - t0) * 1000), "vramMb": int(torch.cuda.memory_allocated() / 2**20)})

    # Helm écrit en UTF-8, quelle que soit la langue de Windows
    for raw in sys.stdin.buffer:
        line = raw.decode("utf-8", "replace").strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except Exception:
            continue
        if req.get("op") == "stop":
            break
        rid = req.get("id")
        try:
            items = req.get("items") or []
            outs = []
            for it in items:
                out = os.path.abspath(str(it["out"]))
                # On n'écrit que dans le cache de Helm
                if os.path.commonpath([out, cache_dir]) != cache_dir:
                    raise ValueError("fichier hors du cache")
                outs.append(out)
            texts = [str(it["text"])[:500] for it in items]
            voice_list = [prompt(str(it.get("voice") or "iris")) for it in items]
            t = time.time()
            # Longueur bornée : sans borne (8192 trames, plus de 10 min de son), une phrase dont le modèle ne trouve
            # pas la fin continue à babiller et tout le lot l'attend. Trames à 12,5 par seconde.
            cap = int(12.5 * (2.0 * max(expect(s) for s in texts) + 2.0))
            # Même phrase, même voix : toujours le même rendu (la graine dépend du texte)
            torch.manual_seed(zlib.crc32(("|".join(str(it.get("voice")) + ":" + s for it, s in zip(items, texts))).encode("utf-8")))
            with torch.inference_mode():
                wavs, sr = model.generate_voice_clone(text=texts, language=[LANGUE] * len(texts), voice_clone_prompt=voice_list, max_new_tokens=cap)
            res = []
            for i, (w, out) in enumerate(zip(wavs, outs)):
                # Prise ratée, refaite seule (quatre fois au plus, autre graine) et la meilleure gardée : crépitements
                # (ruptures brusques de la forme d'onde), phrase trop longue (fin répétée, babil) ou trop courte (mots avalés).
                # Toujours la même suite de graines : même rendu d'une fois à l'autre.
                def grade(y):
                    c = cracks(y, sr)
                    d, n = len(y) / sr, expect(texts[i])
                    return (d < COURT * n - 0.1, c > 3, d > 1.35 * n + 0.3, c, abs(d - n)), y
                best = grade(finish(w, sr))
                for k in (1, 2, 3, 4)[:REPRISES]:
                    if not any(best[0][:3]) or (k > 2 and not best[0][0]):
                        break
                    torch.manual_seed(zlib.crc32((str(items[i].get("voice")) + ":" + texts[i]).encode("utf-8")) + k)
                    with torch.inference_mode():
                        w2, _ = model.generate_voice_clone(text=texts[i], language=LANGUE, voice_clone_prompt=[voice_list[i]], max_new_tokens=int(12.5 * (2.0 * expect(texts[i]) + 2.0)))
                    g = grade(finish(w2[0], sr))
                    if g[0] < best[0]:
                        best = g
                y = best[1]
                tmp = out + ".part"
                sf.write(tmp, y, sr, format="OGG", subtype="OPUS")
                os.replace(tmp, out)
                res.append({"dur": round(len(y) / sr, 2)})
            reply({"id": rid, "ok": True, "items": res, "ms": int((time.time() - t) * 1000)})
            if RENDRE:
                wavs = None
                torch.cuda.empty_cache()
        except Exception as e:
            traceback.print_exc()
            reply({"id": rid, "ok": False, "error": str(e)[:300]})


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        traceback.print_exc()
        reply({"ready": False, "error": str(e)[:300]})
