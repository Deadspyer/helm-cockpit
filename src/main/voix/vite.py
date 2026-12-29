# Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
# Qwen3-TTS plus vite, sans toucher au modèle ni à ses réglages de tirage.
#
# Une trame de son (80 ms) demande environ 5 000 petites opérations. Envoyées une par une à la carte graphique, elles
# prennent 130 ms, presque tout en attente. Ici la suite d'opérations d'une trame est enregistrée une fois
# (« CUDA graph » de PyTorch), puis rejouée en un seul envoi. Le jeu, lui, est moins dérangé.
#
# Contraintes de PyTorch : tailles fixes (d'où les paliers de lot et de longueur), entrées et sorties toujours au même
# endroit, aucune lecture côté processeur pendant l'enregistrement. Au moindre souci : méthode d'origine.
import sys
import types

import torch
import torch.nn.functional as F
from qwen_tts.core.models import modeling_qwen3_tts as M
from transformers.cache_utils import DynamicCache

LOTS = (1, 2, 4, 8)
LONGUEURS = (320, 640, 1280)


def couche(c, a, h, cos, sin, memoire):
    # Une couche du modèle, mêmes calculs que l'original. memoire(k, v) → clés, valeurs, masque
    b, t = h.shape[0], h.shape[1]
    x = c.input_layernorm(h)
    q = a.q_norm(a.q_proj(x).view(b, t, -1, a.head_dim)).transpose(1, 2)
    k = a.k_norm(a.k_proj(x).view(b, t, -1, a.head_dim)).transpose(1, 2)
    v = a.v_proj(x).view(b, t, -1, a.head_dim).transpose(1, 2)
    q, k = q * cos + M.rotate_half(q) * sin, k * cos + M.rotate_half(k) * sin
    k, v, masque = memoire(k, v)
    g = a.num_key_value_groups
    y = F.scaled_dot_product_attention(q, M.repeat_kv(k, g), M.repeat_kv(v, g), attn_mask=masque, is_causal=masque is None and t > 1)
    h = h + a.o_proj(y.transpose(1, 2).reshape(b, t, -1))
    return h + c.mlp(c.post_attention_layernorm(h))


def tire(z, temperature, top_k):
    # Température, les top_k meilleurs, un tirage : la formule de torch.multinomial, sans l'attente qu'elle impose
    z = z.float() / temperature
    z = z.masked_fill(z < torch.topk(z, min(top_k, z.shape[-1]))[0][..., -1, None], -float("inf"))
    w = z.softmax(-1)
    return (w / torch.empty_like(w).exponential_(1)).argmax(-1, keepdim=True)


class Trame:
    """Une trame complète pour un lot et une longueur donnés : les 15 codes fins, puis le code suivant."""

    def __init__(self, T, lot, longueur, reglages, pool):
        self.T, self.lot, self.longueur, self.r = T, lot, longueur, reglages
        c, poids = T.config, T.codec_head.weight
        self.dev, self.type = poids.device, poids.dtype
        a = T.model.layers[0].self_attn
        kv = a.k_proj.out_features // a.head_dim
        n = len(T.model.layers)
        z = lambda *f, t=self.type: torch.zeros(f, dtype=t, device=self.dev)
        self.K = [z(lot, kv, longueur, a.head_dim) for _ in range(n)]
        self.V = [z(lot, kv, longueur, a.head_dim) for _ in range(n)]
        self.masque = z(lot, 1, 1, longueur, t=torch.bool)
        self.case = z(1, t=torch.long)          # où ranger la trame dans la mémoire
        self.pos = z(lot, t=torch.long)         # sa position dans la phrase
        self.jeton = z(lot, 1, t=torch.long)
        self.cache = z(lot, 1, c.hidden_size)   # dernier état du modèle
        self.texte = z(lot, 1, c.hidden_size)   # le mot en cours
        self.vus = z(lot, c.vocab_size, t=torch.bool)
        self.fin = z(1, t=torch.float32)        # -inf tant que la phrase n'a pas le droit de finir
        self.codes = z(lot, T.config.num_code_groups, t=torch.long)
        p = torch.arange(longueur, device=self.dev)
        cos, sin = T.model.rotary_emb(poids, p.view(1, 1, -1).expand(3, 1, -1))
        self.cos, self.sin = cos[0, 0], sin[0, 0]
        cp = T.code_predictor
        cos, sin = cp.model.rotary_emb(cp.lm_head[0].weight, torch.arange(c.num_code_groups + 1, device=self.dev).unsqueeze(0))
        self.pcos, self.psin = cos.unsqueeze(1), sin.unsqueeze(1)
        interdits = [i for i in reglages["suppress_tokens"] if i < c.vocab_size]
        self.interdits = torch.zeros(c.vocab_size, dtype=torch.float32, device=self.dev)
        self.interdits[interdits] = -float("inf")
        self.eos = torch.arange(c.vocab_size, device=self.dev) == reglages["eos_token_id"]
        # Quelques tours normaux d'abord (demandé par PyTorch), sur la file de calcul qui servira à l'enregistrement
        torch.cuda.synchronize()
        file = torch.cuda.graph.default_capture_stream or torch.cuda.Stream()
        torch.cuda.graph.default_capture_stream = file
        with torch.cuda.stream(file):
            for _ in range(2):
                self.calcule()
        torch.cuda.synchronize()
        self.graphe = torch.cuda.CUDAGraph()
        with torch.cuda.graph(self.graphe, pool=pool, stream=file):
            self.calcule()
        torch.cuda.synchronize()

    def fins(self):
        # Les 15 codes fins de la trame (petit modèle)
        cp, r = self.T.code_predictor, self.r
        m, n = cp.model, cp.config.num_code_groups - 1
        premier = self.T.get_input_embeddings()(self.jeton)
        h, p, mem, out = cp.small_to_mtp_projection(torch.cat((self.cache, premier), 1)), 0, {}, []
        somme = premier
        for pas in range(n):
            t = h.shape[1]
            for i, c in enumerate(m.layers):
                def memoire(k, v, i=i):
                    if i in mem:
                        k, v = torch.cat((mem[i][0], k), 2), torch.cat((mem[i][1], v), 2)
                    mem[i] = (k, v)
                    return k, v, None
                h = couche(c, c.self_attn, h, self.pcos[:, :, p:p + t], self.psin[:, :, p:p + t], memoire)
            p += t
            j = tire(cp.lm_head[pas](m.norm(h[:, -1])), r["subtalker_temperature"], r["subtalker_top_k"])
            out.append(j)
            e = m.codec_embedding[pas](j)
            somme = torch.cat((somme, e), 1)
            h = cp.small_to_mtp_projection(e)
        return torch.cat([self.jeton] + out, 1), somme.sum(1, keepdim=True)

    def choisit(self, etat):
        # Le code suivant : pénalité de répétition, codes interdits, tirage
        z, r = self.T.codec_head(etat).float(), self.r
        p = r["repetition_penalty"]
        z = torch.where(self.vus, torch.where(z < 0, z * p, z / p), z) + self.interdits
        z = torch.where(self.eos, z + self.fin, z)
        j = tire(z, r["temperature"], r["top_k"])
        self.vus.scatter_(1, j, True)
        return j

    def calcule(self):
        codes, h = self.fins()
        self.codes.copy_(codes)
        h = h + self.texte
        self.masque.index_fill_(3, self.case, True)
        cos, sin = self.cos[self.pos][:, None, None], self.sin[self.pos][:, None, None]
        for i, c in enumerate(self.T.model.layers):
            def memoire(k, v, i=i):
                self.K[i].index_copy_(2, self.case, k)
                self.V[i].index_copy_(2, self.case, v)
                return self.K[i], self.V[i], self.masque
            h = couche(c, c.self_attn, h, cos, sin, memoire)
        h = self.T.model.norm(h)
        self.cache.copy_(h)
        self.jeton.copy_(self.choisit(h[:, -1]))
        self.case.add_(1)
        self.pos.add_(1)

    def depart(self, embeds, masque):
        # Lecture de la phrase et de l'échantillon de voix, par le modèle d'origine ; sa mémoire est recopiée dans la nôtre
        T, n = self.T, embeds.shape[1]
        pos, _ = T.get_rope_index(masque)
        s = T.model(inputs_embeds=embeds, attention_mask=masque, position_ids=pos, past_key_values=DynamicCache(), use_cache=True, output_hidden_states=False)
        for i in range(len(self.K)):
            l = s.past_key_values.layers[i]
            self.K[i][:, :, :n].copy_(l.keys)
            self.V[i][:, :, :n].copy_(l.values)
        self.masque.zero_()
        self.masque[:, 0, 0, :n] = masque.bool()
        self.case.fill_(n)
        self.pos.copy_(masque.sum(-1))
        self.vus.zero_()
        self.fin.fill_(-float("inf"))
        h = s.last_hidden_state[:, -1:]
        self.cache.copy_(h)
        self.jeton.copy_(self.choisit(h[:, -1]))


def accelere(model, journal=lambda m: print(m, file=sys.stderr, flush=True)):
    """Remplace talker.generate par la version enregistrée. → fonction qui prépare un palier d'avance"""
    T = model.model.talker
    origine, trames, etat = T.generate, {}, {"pool": None, "ko": 0}

    def trame(lot, longueur, r):
        cle = (lot, longueur, tuple(r[k] for k in ("temperature", "top_k", "repetition_penalty", "subtalker_temperature", "subtalker_top_k")))
        if cle not in trames:
            if etat["pool"] is None:
                etat["pool"] = torch.cuda.graph_pool_handle()
            trames[cle] = Trame(T, lot, longueur, r, etat["pool"])
        return trames[cle]

    def rapide(embeds, masque, texte, fin_texte, maxi, r):
        b, n = embeds.shape[0], embeds.shape[1]
        lot = next((x for x in LOTS if x >= b), None)
        longueur = next((x for x in LONGUEURS if x >= n + maxi + 5), None)
        if lot is None or longueur is None:
            return None
        graine = torch.cuda.get_rng_state()
        t = trame(lot, longueur, r)
        torch.cuda.set_rng_state(graine)  # l'enregistrement ne doit pas changer le rendu de la phrase
        if lot > b:  # lot complété avec la première phrase, jetée à la fin
            plus = [0] * (lot - b)
            idx = torch.tensor(list(range(b)) + plus, device=embeds.device)
            embeds, masque, texte = embeds[idx], masque[idx], texte[idx]
        t.depart(embeds, masque)
        jetons, codes, eos = [t.jeton.clone()], [], r["eos_token_id"]
        fini = torch.zeros(lot, dtype=torch.bool, device=embeds.device)
        for g in range(maxi - 1):
            t.texte.copy_(texte[:, g:g + 1] if g < texte.shape[1] else fin_texte)
            if g == 1:
                t.fin.zero_()  # deux codes au moins
            t.graphe.replay()
            codes.append(t.codes.clone())
            fini |= t.jeton[:, 0] == eos
            # Lire le résultat fait attendre la carte : une fois toutes les quatre trames suffit
            if g % 4 == 3 and bool(fini[:b].all()):
                break
        codes = [c[:b] for c in codes]
        # Forme attendue par la bibliothèque : par trame, (états, codes). Les états ne servent pas à Helm.
        vide = torch.zeros((b, 1, 1), device=embeds.device)
        return types.SimpleNamespace(hidden_states=[((vide,), None)] + [((vide,), c) for c in codes])

    def generate(inputs_embeds=None, attention_mask=None, trailing_text_hidden=None, tts_pad_embed=None, **r):
        simple = r.get("do_sample") and r.get("subtalker_dosample") and r.get("top_k") and r.get("subtalker_top_k") and (r.get("top_p") or 1) >= 1 and (r.get("subtalker_top_p") or 1) >= 1
        if simple and etat["ko"] < 2:
            graine = torch.cuda.get_rng_state()
            try:
                s = rapide(inputs_embeds, attention_mask, trailing_text_hidden, tts_pad_embed, int(r["max_new_tokens"]), r)
                if s is not None:
                    return s
            except Exception as e:
                etat["ko"] += 1
                trames.clear()
                journal(f"voix rapide indisponible ({type(e).__name__} : {str(e)[:200]}), méthode d'origine")
            torch.cuda.set_rng_state(graine)
        return origine(inputs_embeds=inputs_embeds, attention_mask=attention_mask, trailing_text_hidden=trailing_text_hidden, tts_pad_embed=tts_pad_embed, **r)

    T.generate = generate
    return origine
