# Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
# « Iris n'obéit qu'à ta voix » : transforme quelques secondes de voix en une empreinte de 256 nombres.
# Modèle WeSpeaker ResNet34-LM (VoxCeleb), licence CC BY 4.0, exécuté sur le processeur de ce PC.
# Une empreinte ne permet pas de réécouter ni de refaire la voix. Aucun son n'est écrit sur le disque.
# Dialogue : une ligne JSON par demande sur l'entrée, une ligne JSON par réponse sur la sortie.
import sys, json, base64
import numpy as np
import onnxruntime as ort

SR, WIN, HOP, NFFT, NMEL = 16000, 400, 160, 512, 80


def mel(f):
    return 1127.0 * np.log1p(f / 700.0)


def banc():
    lo, hi = mel(20.0), mel(SR / 2)
    pas = (hi - lo) / (NMEL + 1)
    m = mel(np.arange(NFFT // 2) * SR / NFFT)
    B = np.zeros((NMEL, NFFT // 2 + 1), np.float32)
    for k in range(NMEL):
        g, c, d = lo + k * pas, lo + (k + 1) * pas, lo + (k + 2) * pas
        B[k, : NFFT // 2] = np.maximum(0, np.minimum((m - g) / (c - g), (d - m) / (d - c)))
    return B.T


BANC = banc()
FEN = (0.54 - 0.46 * np.cos(2 * np.pi * np.arange(WIN) / (WIN - 1))).astype(np.float32)
EPS = np.finfo(np.float32).eps


def trames(x):
    n = 1 + (len(x) - WIN) // HOP if len(x) >= WIN else 0
    if n <= 0:
        return None
    return x[np.arange(WIN)[None, :] + HOP * np.arange(n)[:, None]]


def fbank(x):
    """Mêmes mesures que Kaldi (80 bandes, 25 ms toutes les 10 ms), et les trames où quelqu'un parle."""
    t = trames(x)
    if t is None:
        return None, 0
    t = t - t.mean(1, keepdims=True)
    e = 10 * np.log10((t * t).mean(1) + 1e-3)
    p = np.concatenate([t[:, :1] * 0.03, t[:, 1:] - 0.97 * t[:, :-1]], 1) * FEN
    s = np.abs(np.fft.rfft(p, NFFT)) ** 2
    f = np.log(np.maximum(s @ BANC, EPS)).astype(np.float32)
    parle = e > max(np.percentile(e, 95) - 28, 20)
    # Les creux courts entre deux syllabes comptent comme de la voix
    if parle.any():
        i = np.flatnonzero(parle)
        for a, b in zip(i[:-1], i[1:]):
            if b - a < 20:
                parle[a:b] = True
    return f, parle


def empreinte(sess, x):
    f, parle = fbank(x)
    if f is None or not np.any(parle):
        return None, 0.0
    g = f[parle]
    sec = len(g) * HOP / SR
    if len(g) < 25:
        return None, sec
    # Phrase très courte : répétée, le modèle attend au moins deux secondes
    if len(g) < 200:
        g = np.tile(g, (int(np.ceil(200 / len(g))), 1))
    g = g - g.mean(0, keepdims=True)
    e = sess.run(None, {sess.get_inputs()[0].name: g[None].astype(np.float32)})[0][0]
    return e / (np.linalg.norm(e) + 1e-9), sec


def code(e):
    return base64.b64encode(np.asarray(e, np.float32).tobytes()).decode()


def ouvre(modele):
    o = ort.SessionOptions()
    o.intra_op_num_threads = 2
    o.inter_op_num_threads = 1
    o.log_severity_level = 3
    return ort.InferenceSession(modele, o, providers=["CPUExecutionProvider"])


def main():
    sortie = sys.stdout
    sess = ouvre(sys.argv[1])
    print(json.dumps({"pret": True}), file=sortie, flush=True)
    for ligne in sys.stdin:
        try:
            q = json.loads(ligne)
        except ValueError:
            continue
        r = {"id": q.get("id")}
        try:
            x = np.frombuffer(base64.b64decode(q["pcm"]), np.int16).astype(np.float32)
            coupe = float(q.get("coupe") or 0)
            if coupe:  # apprentissage : la même phrase en morceaux courts, pour régler le seuil
                n = int(coupe * SR)
                l = [empreinte(sess, x[i:i + n]) for i in range(0, max(1, len(x) - n + 1), n)]
                r["l"] = [{"e": code(e), "s": round(s, 2)} for e, s in l if e is not None and s >= 0.6 * coupe]
            e, s = empreinte(sess, x)
            r.update(ok=e is not None, s=round(s, 2))
            if e is not None:
                r["e"] = code(e)
        except Exception as err:  # une phrase illisible ne doit pas arrêter le moteur
            r.update(ok=False, err=str(err)[:200])
        print(json.dumps(r), file=sortie, flush=True)


if __name__ == "__main__":
    main()
