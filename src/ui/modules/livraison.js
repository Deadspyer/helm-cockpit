// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les fenêtres de LOGISTIQUE › CARGO : ce que tu transportes (un ramassage, une ligne par marchandise et par destination), et le
// compte des caisses, taille par taille.
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { esc, setHtml } from "../core/util.js";
import { sheet, choose, keyboard, numpad, toast } from "../core/ui.js";
import * as C from "../core/cargo.js";
import { TAILLES, caisses, compte, ecris } from "../core/soute-calcul.js";
import { propose } from "./acheter.js";

const H = window.helm, somme = (m) => TAILLES.reduce((a, [s]) => a + s * (m[s] || 0), 0);
export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;

// Ce que donnent les prix, sans attendre UEX plus de trois secondes quand rien n'est encore sur ce PC
const bref = (p) => Promise.race([p.catch(() => []), new Promise((ok) => setTimeout(ok, 3000, []))]).then((x) => x || []);
// Un lieu : là où tu es, ceux de tes autres missions, puis tous ceux que Helm connaît (« Arkanis - Everus Harbor » est Everus Harbor)
export async function lieu(titre, vaut) {
  const ici = C.lieuIci(), deja = [...new Set(C.livraisons().flatMap((x) => [x.de, x.vers]).filter(Boolean))].filter((x) => !C.memeLieu(x, ici)), P = await bref(H.prix.places()), noms = new Set(P.map((p) => p.n)), tous = P.map((p) => [p.n, p.s]).filter(([n]) => !deja.includes(n) && !C.memeLieu(n, ici) && !noms.has(n.split(" - ")[1])).sort((a, b) => a[0].localeCompare(b[0], "fr"));
  const r = await choose({ title: titre, ico: "pin", search: true, value: vaut || null, items: [...(P.length ? [] : [{ id: "_", label: "Écrire le nom du lieu", sub: "La liste n'est pas encore téléchargée", icon: "edit" }]), ...(ici ? [{ id: ici, label: ici, sub: "Là où tu es", icon: "pin" }] : []), ...deja.map((n) => ({ id: n, label: n, sub: "Dans tes livraisons", icon: "crate" })), ...tous.map(([n, s]) => ({ id: n, label: n, sub: s }))] });
  if (r !== "_") return r;
  const v = await keyboard({ title: titre, ico: "pin", okLabel: "OK", placeholder: "ex. Area18, Port Tressler", max: 60 }); return v && v.trim() ? v.trim() : null;
}
// Une marchandise : dans ton stock, avec sa quantité et son lieu, ou écrite. dans : ce lieu seulement. → { q, scu, de }, ou null
export async function marchandise(x = {}, dans = "") {
  const s = await H.stock.all().catch(() => null), l = new Map(), ici = C.lieuIci();
  for (const y of ((s && s.ressources) || []).flatMap((r) => r.lignes.map((z) => ({ ...z, nom: r.nom })))) { const k = y.nom + "|" + y.lieu; l.set(k, { q: y.nom, de: y.lieu, cscu: ((l.get(k) || {}).cscu || 0) + y.cscu }); }
  const la = [...l].map(([id, y]) => ({ id, ...y, scu: Math.floor(y.cscu / 100) })).filter((y) => y.scu > 0 && (!dans || C.memeLieu(y.de, dans))).sort((a, b) => C.memeLieu(b.de, ici) - C.memeLieu(a.de, ici) || b.scu - a.scu);
  if (la.length) {
    const r = await choose({ title: "Quelle marchandise ?", ico: "crate", search: true, items: [{ id: "_", label: "Écrire son nom", sub: "Si elle n'est pas dans ton stock", icon: "edit" }, ...la.map((y) => ({ id: y.id, label: y.q, sub: `${y.scu} SCU · ${y.de}`, icon: "crate" }))] }); if (!r) return null;
    const y = la.find((z) => z.id === r); if (y) return { q: y.q, scu: y.scu, de: y.de };
  }
  const noms = await bref(H.prix.noms(true)), v = await keyboard({ title: "Quelle marchandise ?", value: x.q || "", ico: "crate", okLabel: "Suite", placeholder: "ex. Medical Supplies, Waste", max: 60, suggest: (t) => propose(noms, t) });
  return v && v.trim() ? { q: v.trim(), scu: 0, de: "" } : null;
}
export async function quantite(x) { const n = await numpad({ title: x.q || "Quantité", value: x.scu || "", min: 1, max: 9999, presets: [8, 16, 32, 64, 128], hint: "Combien de SCU ?", ico: "crate" }); return n ? Math.round(n.value) : 0; }

// Combien de caisses de chaque taille. libre : la quantité suit les caisses. Sinon, le compte doit tomber sur celui de la mission
// → { max, c, scu }, ou null. c : comptées à la main ; vide, Helm les répartit, « max » au plus
export function fenetreCaisses(x, libre) {
  const ok = C.tailles(); let m = compte(C.caissesDe(x)), max = x.c ? 0 : C.caisseMax(x), main = !!x.c;
  const corps = (el) => {
    el.innerHTML = `<div class="cq"><div class="cq-h"></div><div class="cq-t">${TAILLES.map(([s]) => `<div class="cq-c${ok.includes(s) ? "" : " non"}" data-s="${s}"><span><b class="num">${s}</b> SCU</span><button class="btn icon-only" data-q="plus:${s}" aria-label="Une de plus">${icon("plus")}</button><button class="cq-n num" data-q="compte:${s}"></button><button class="btn icon-only" data-q="moins:${s}" aria-label="Une de moins">${icon("minus")}</button><button class="btn cq-tout" data-q="tout:${s}">${ok.includes(s) ? `TOUT EN ${s}` : "TROP GRAND"}</button></div>`).reverse().join("")}</div></div>`;
    const peint = () => {
      const t = somme(m), n = TAILLES.reduce((a, [s]) => a + (m[s] || 0), 0), e = x.scu - t;
      setHtml(el.querySelector(".cq-h"), `<p><b class="num">${t}</b> SCU en <b class="num">${pluriel(n, "caisse")}</b></p>${e ? `<em>${e > 0 ? `Il manque ${e} SCU` : `${-e} SCU de trop`}</em>` : ""}${e > 0 ? `<button class="btn" data-q="complete:0">${icon("plus")}<span>COMPLÉTER</span></button>` : ""}`);
      for (const c of el.querySelectorAll(".cq-c")) { const s = Number(c.dataset.s), k = m[s] || 0; c.classList.toggle("a", k > 0); c.querySelector(".cq-n").textContent = k; c.querySelector('[data-q^="moins"]').disabled = !k; c.querySelector(".cq-tout").classList.toggle("on", !main && max === s); for (const b of c.querySelectorAll('[data-q^="plus"], .cq-tout, .cq-n')) b.disabled = !ok.includes(s) && !(k && b.matches(".cq-n")); }
    };
    onTap(el, "[data-q]", async (b) => {
      const [a, k] = b.dataset.q.split(":"), s = Number(k);
      if (a === "tout") { m = compte(caisses(x.scu, s, ok)); max = s; main = false; return peint(); }
      if (a === "complete") for (const y of caisses(x.scu - somme(m), 32, ok)) m[y] = (m[y] || 0) + 1;
      else if (a === "compte") { const n = await numpad({ title: `Caisses de ${s} SCU`, value: m[s] || "", min: 0, max: 400, ico: "crate" }); if (!n) return; m[s] = Math.round(n.value); }
      else m[s] = Math.max(0, (m[s] || 0) + (a === "plus" ? 1 : -1));
      main = true; peint();
    });
    peint();
  };
  const valide = (ferme) => { const t = somme(m); if (!t) return toast("Il faut au moins une caisse", "warn"); if (!libre && t !== x.scu) return toast(`Cette mission fait ${x.scu} SCU, tu en as ${t} en caisses`, "warn"); ferme({ max: main ? 0 : max, c: main ? ecris(m) : "", scu: t }); };
  return new Promise((fini) => sheet({ title: `Les caisses de ${x.q || "ce transport"}`, ico: "crate", size: "lg", cls: "cq-sheet", actions: [{ label: "Valider", icon: "check", kind: "primary", onTap: valide }], body: corps, onClose: (v) => fini(v || null) }));
}

// Un transport : un ramassage, et une ligne par marchandise et par destination. id : la mission dont le jeu n'a donné que le titre
// → le nombre de livraisons ajoutées, 0 si tu refermes
export function transport({ id = "", titre = "Un transport à moi", de = "", l: deja = [] } = {}) {
  const neuve = (q = "") => ({ q, scu: 0, vers: "", max: 0, c: "" }), x = { de, l: deja.length ? deja.map((y) => ({ ...neuve(), ...y })) : [neuve()] }, remplies = () => x.l.filter((y) => y.scu || y.vers || (y.q && x.l.length === 1));
  const manque = () => {
    const l = remplies(); if (!l.length) return "Choisis une marchandise";
    for (const y of l) { if (!y.q) return "Choisis la marchandise"; if (!y.scu) return `Combien de SCU de ${y.q} ?`; if (!y.vers) return `Où livrer ${y.q} ?`; }
    if (!x.de) return "Choisis où ça se ramasse"; const y = l.find((z) => C.memeLieu(z.vers, x.de)); return y ? `${y.q} : ramassé et livré au même endroit` : "";
  };
  const corps = (el) => {
    el.innerHTML = `<div class="tp"><div class="tp-de"><span class="label">RAMASSAGE</span><button class="btn cg-b" data-q="de"></button><span class="grow"></span><p class="tp-n"></p></div><div class="tp-g tp-tete"><span>MARCHANDISE</span><span>SCU</span><span>LIVRAISON</span><span>CAISSES</span><span></span></div><div class="tp-l"></div><button class="btn tp-plus" data-q="ligne">${icon("plus")}<span>UNE AUTRE LIGNE</span></button></div>`;
    const q = (s) => el.querySelector(s), b = (a, i, v, vide, gris) => `<button class="btn cg-b${v ? "" : " vide"}" data-q="${a}:${i}"${gris ? " disabled" : ""}><span>${esc(v || vide)}</span></button>`;
    const peint = () => {
      const de = q('[data-q="de"]'); de.className = "btn cg-b" + (x.de ? "" : " vide"); setHtml(de, `${icon("pin")}<span>${esc(x.de || "Où ?")}</span>`);
      setHtml(q(".tp-l"), x.l.map((y, i) => `<div class="tp-g">${b("q", i, y.q, "Laquelle ?")}${b("scu", i, y.scu ? String(y.scu) : "", "Combien ?")}${b("vers", i, C.lieuCourt(y.vers), "Où ?")}${b("caisses", i, y.scu ? pluriel(C.caissesDe(y).length, "caisse") : "–", "–", !y.scu)}${x.l.length > 1 ? `<button class="btn icon-only ghost" data-q="retire:${i}" aria-label="Retirer">${icon("close")}</button>` : "<span></span>"}</div>`).join(""));
      const l = remplies().filter((y) => y.scu), t = l.reduce((a, y) => a + y.scu, 0), v = C.vaisseau(); setHtml(q(".tp-n"), t ? `<b class="num">${t}</b> SCU en ${pluriel(l.reduce((a, y) => a + C.caissesDe(y).length, 0), "caisse")}${v && v.total && t > v.total ? `<br><em>Plus que ta soute (${v.total}) : plusieurs voyages</em>` : ""}` : "");
    };
    // Une question répondue mène à la suivante, tant qu'il manque quelque chose à la ligne
    const demande = {
      q: async (y) => { const r = await marchandise(y, x.l.some((z) => z !== y && z.q) ? x.de : ""); if (!r) return; Object.assign(y, { q: r.q, ...(r.scu ? { scu: r.scu, c: "" } : {}) }); if (r.de) x.de = r.de; peint(); if (!y.scu) await demande.scu(y); else if (!y.vers) await demande.vers(y); },
      scu: async (y) => { const n = await quantite(y); if (!n) return; if (n !== y.scu) Object.assign(y, { scu: n, c: "" }); peint(); if (!y.vers) await demande.vers(y); },
      vers: async (y) => { const r = await lieu(`Où livrer ${y.q || "ça"} ?`, y.vers); if (!r) return; y.vers = r; peint(); if (!x.de) await demande.de(); },
      de: async () => { const r = await lieu("Où est-ce que ça se ramasse ?", x.de); if (r) x.de = r; },
      caisses: async (y) => { const r = await fenetreCaisses(y, true); if (r) Object.assign(y, r); },
      ligne: async () => { if (x.l.length >= 12) return toast("Douze lignes au plus : ajoute-les, puis recommence", "warn"); const y = neuve(x.l[x.l.length - 1].q); x.l.push(y); peint(); q(".tp-l").scrollTop = 1e6; if (!y.q) await demande.q(y); else await demande.scu(y); },
      retire: async (y) => { x.l = x.l.filter((z) => z !== y); },
    };
    onTap(el, "[data-q]", (e) => { const [a, i] = e.dataset.q.split(":"); demande[a](x.l[Number(i)]).then(peint); });
    peint();
  };
  const ajoute = (ferme) => { const m = manque(); if (m) return toast(m, "warn"); const l = remplies(); for (const y of l) C.ajoute({ ...y, id, de: x.de }); ferme(l.length); };
  return new Promise((fini) => sheet({ title: titre, ico: "crate", size: "lg", cls: "tp-sheet", dismiss: false, actions: [{ label: "Ajouter à la tournée", icon: "check", kind: "primary", onTap: ajoute }], body: corps, onClose: (v) => fini(v || 0) }));
}
