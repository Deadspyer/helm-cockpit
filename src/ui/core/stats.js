// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les stats d'un vaisseau avec ses pièces : d'origine, montées, prévues, ou avec une pièce qu'on essaie. Les nombres viennent des fiches de
// fleetyards.net (main/services/equipement.js), les sommes sont de Helm. Rien n'est lu dans le jeu.
import * as EQ from "./equip.js";

const H = window.helm, lues = new Map();
const nb = (n, d = 0) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString("fr-FR");

// La fiche du vaisseau, le catalogue, et combien de boucliers le jeu alimente à la fois : les autres sont de secours
export async function lit(slug) {
  if (lues.has(slug)) return lues.get(slug);
  const [b, l, e] = await Promise.all([H.hangar.chiffres(slug), EQ.pieces(), H.hangar.energie ? H.hangar.energie(slug, []).catch(() => null) : null]); if (!b.ok) throw new Error(b.msg);
  // Une même arme existe parfois en plusieurs tailles : celle de l'emplacement (s) d'abord
  const de = (s, n) => { const c = l.filter((p) => p.v && p.k === s.k && p.n === n); return b.orig[s.k + "|" + n] || (c.find((p) => p.s >= s.min && p.s <= s.max) || c[0] || {}).v || null; }, r = { ...b, actifs: (e && e.ok && e.actifs) || 0, de };
  lues.set(slug, r); return r;
}

const som = (l, f) => l.reduce((a, x) => a + f(x), 0), moy = (l, f) => (l.length ? som(l, f) / l.length : 0);
// quoi(slot) → le nom de la pièce à compter dans cet emplacement
export function calcule(b, slots, quoi) {
  const l = [...b.fixes], sans = []; for (const s of slots) { const n = quoi(s); if (!n || s.k === "minage" || s.k === "minemod") continue; const v = b.de(s, n); if (v) l.push({ k: s.k, n, v, tour: /turret|pdc|remote/.test(s.id) }); else if (["arme", "bouclier", "generateur", "refroidisseur", "quantique"].includes(s.k)) sans.push(n); }
  const de = (k) => l.filter((x) => x.k === k).map((x) => x.v), arme = l.filter((x) => x.k === "arme"), B = de("bouclier"), bou = B.slice(0, b.actifs || Math.min(2, B.length)), froid = de("refroidisseur"), qt = de("quantique")[0], haut = (x) => Math.ceil(x - 0.001);
  const pilote = arme.filter((x) => !x.tour).map((x) => x.v), tours = arme.filter((x) => x.tour).map((x) => x.v), R = (k) => [moy(bou, (x) => x[k][0]), moy(bou, (x) => x[k][1])], portees = (pilote.length ? pilote : tours).map((x) => x.r).filter(Boolean);
  return {
    sans, nbBou: B.length, actifs: bou.length,
    pilote: som(pilote, (x) => x.d), salve: som(pilote, (x) => x.a), tours: som(tours, (x) => x.d), portee: portees.length ? Math.min(...portees) : 0,
    points: som(bou, (x) => x.p), recharge: som(bou, (x) => x.g), delai: bou.length ? Math.max(...bou.map((x) => x.t)) : 0, ph: R("ph"), en: R("en"), di: R("di"),
    energie: som(de("generateur"), (x) => x.e), froid: som(froid, (x) => x.f),
    demande: haut(som(arme, (x) => x.v.c)) + haut(som(de("poussee"), (x) => x.c)) + haut(som(bou, (x) => x.c)) + haut(som(de("radar"), (x) => x.c)) + haut(som(de("vie"), (x) => x.c)) + som(froid, (x) => haut(x.c)),
    vitesse: qt ? qt.v : 0, spool: qt ? qt.s : 0, refroidi: qt ? qt.a : 0, gourmand: qt ? qt.q : 0,
    // Le moteur quantique ne compte que pendant un saut : il est à part
    em: som([...de("generateur"), ...bou, ...froid, ...de("radar"), ...de("vie"), ...arme.map((x) => x.v)], (x) => x.em) * b.armure.em, ir: som(froid, (x) => x.ir) * b.armure.ir,
  };
}

const pc = (r) => (Math.abs(r[1] - r[0]) < 0.005 ? nb(r[1] * 100) + " %" : nb(r[0] * 100) + "–" + nb(r[1] * 100) + " %");
// [clé, nom, écrire, sens : 1 plus c'est haut mieux c'est, -1 l'inverse, nom entier quand le groupe n'est pas écrit au-dessus]
const LIGNES = [
  ["ARMES", "weapons", [["pilote", "Dégâts/s, pilote", (v) => nb(v), 1], ["salve", "Une salve, pilote", (v) => nb(v), 1], ["tours", "Dégâts/s, tourelles", (v) => nb(v), 1], ["portee", "Portée commune", (v) => nb(v) + " m", 1]]],
  ["BOUCLIERS", "shields", [["points", "Points", (v) => nb(v), 1, "Points de bouclier"], ["recharge", "Recharge par seconde", (v) => nb(v), 1, "Recharge du bouclier par seconde"], ["delai", "Attente après un coup", (v) => nb(v, 1) + " s", -1], ["ph", "Résistance physique", pc, 1], ["en", "Résistance énergie", pc, 1], ["di", "Résistance distorsion", pc, 1]]],
  ["ÉNERGIE", "power", [["energie", "Produite", (v) => nb(v), 1, "Énergie produite"], ["demande", "Demandée, tout à fond", (v) => nb(v), -1, "Énergie demandée, tout à fond"], ["froid", "Refroidissement", (v) => nb(v), 1]]],
  ["QUANTIQUE", "quantum", [["vitesse", "Vitesse", (v) => nb(v) + " Mm/s", 1, "Vitesse quantique"], ["spool", "Démarrage", (v) => nb(v, 1) + " s", -1, "Démarrage quantique"], ["refroidi", "Attente entre deux sauts", (v) => nb(v, 1) + " s", -1], ["gourmand", "Consommation", (v) => nb(v, 2), -1, "Consommation quantique"]]],
  ["SIGNATURES", "radar", [["em", "EM, tout allumé", (v) => "≈ " + nb(v), -1, "Signature EM, tout allumé"], ["ir", "IR, coolers à fond", (v) => "≈ " + nb(v), -1, "Signature IR, coolers à fond"]]],
];
const val = (v) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : v), pareil = (a, b) => Math.abs(val(a) - val(b)) < 1e-6;
// Les lignes à montrer : C, les colonnes ({ clé: calcul }). Une ligne vide partout ne s'écrit pas
export const groupes = (C) => LIGNES.map(([titre, ico, l]) => ({ titre, ico, l: l.filter(([k]) => C.some((c) => val(c[k]) > 0)).map(([k, nom, ecrit, sens]) => ({ nom, cases: C.map((c, i) => ({ t: val(c[k]) > 0 ? ecrit(c[k]) : "—", c: !i || !sens || pareil(c[k], C[0][k]) ? "" : (val(c[k]) - val(C[0][k])) * sens > 0 ? "ok" : "bad" })) })) })).filter((g) => g.l.length);
// Ce qui change de a à b → [{ nom, avant, apres, c }]
export const ecarts = (a, b) => LIGNES.flatMap(([, , l]) => l.filter(([k]) => !pareil(a[k], b[k])).map(([k, nom, ecrit, sens, entier]) => ({ nom: entier || nom, avant: ecrit(a[k]), apres: ecrit(b[k]), c: !sens ? "" : (val(b[k]) - val(a[k])) * sens > 0 ? "ok" : "bad" })));
// Ce qu'aucune pièce ne change ici
export const fixes = (b) => [["Coque", b.coque], ["SCM", b.scm, " m/s"], ["Boost", b.boost, " m/s"], ["NAV", b.max, " m/s"], ["Tangage", b.tangage, " °/s"], ["Lacet", b.lacet, " °/s"], ["Roulis", b.roulis, " °/s"], ["Masse", b.masse / 1000, " t"]].filter(([, v]) => v > 0).map(([n, v, u = ""]) => [n, nb(v, v < 100 ? 1 : 0) + u]);
