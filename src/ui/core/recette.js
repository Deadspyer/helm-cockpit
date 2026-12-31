// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le calcul de CRAFTING : ce que la qualité de chaque ressource change à l'objet fabriqué. Les recettes viennent de FleetYards
// (main/services/secours.js) ; les sommes sont de Helm. Règle vérifiée sur la FS-9 : quand deux parties jouent sur la même chose, leurs
// pourcentages s'additionnent (−20 % et −20 % font −40 %). Une partie sans qualité choisie ne change rien : c'est l'objet de base.
import { mem } from "./util.js";
import { cle } from "./craft.js";
import { qualitesDe } from "../data/qualites.js";

const H = window.helm;
const nb = (n, d = 0) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString("fr-FR").replace("-", "−");
// La propriété, comme le jeu la nomme dans ses fichiers → [son nom, en court, comment l'écrire, son unité]. Sans écriture : seul le pourcentage a un sens
const PROPRIETES = {
  gpp_health_maxhealth: ["Intégrité", "intégrité", (v) => nb(v)],
  gpp_weapon_damage: ["Force d'impact", "impact", (v) => nb(v, 1)],
  gpp_weapon_firerate: ["Cadence de tir", "cadence", (v) => nb(v), " coups/min"],
  gpp_shield_maxhealth: ["Points de bouclier", "bouclier", (v) => nb(v)],
  gpp_weapon_recoil_smoothness: ["Recul, à-coups", "recul"],
  gpp_weapon_recoil_handling: ["Recul, tenue", "recul"],
  gpp_weapon_recoil_kick: ["Recul, force", "recul"],
  gpp_radar_minaimassistdistance: ["Assistance de visée, au plus près", "visée", (v) => nb(v), " m"],
  gpp_radar_maxaimassistdistance: ["Assistance de visée, au plus loin", "visée", (v) => nb(v), " m"],
  gpp_armor_temperaturemax: ["Température maximale", "température", (v) => nb(v), " °C"],
  gpp_armor_temperaturemin: ["Température minimale", "température", (v) => nb(v), " °C"],
  gpp_armor_damagemitigation: ["Dégâts absorbés", "protection", (v) => nb(v, 1), " %"],
  gpp_weapon_hullscraping_efficiency: ["Rendement du scraping", "rendement"],
  gpp_weapon_hullscraping_radius: ["Rayon du scraping", "rayon"],
  gpp_weapon_hullscraping_speed: ["Vitesse du scraping", "vitesse"],
  gpp_itemresource_coolantgeneration: ["Refroidissement", "refroidissement", (v) => nb(v, 1)],
  gpp_itemresource_powergeneration: ["Énergie produite", "énergie", (v) => nb(v)],
  gpp_quantum_speed: ["Vitesse quantique", "vitesse", (v) => nb(v / 1e6), " Mm/s"],
  gpp_quantum_fuelrequirement: ["Consommation quantique", "consommation"],
  gpp_weapon_tractor_fullstrengthdist: ["Distance à pleine force", "distance"],
  gpp_weapon_tractor_maxdist: ["Distance maximale", "distance", (v) => nb(v), " m"],
  gpp_weapon_tractor_force: ["Force du rayon", "force", (v) => nb(v / 1000), " kN"],
  gpp_weapon_tractor_maxvolume: ["Volume maximal", "volume"],
};
const DPS = ["Dégâts par seconde", "", (v) => nb(v)];

// Les plages d'une même propriété, dans une partie, et la qualité de sa ressource → l'effet : 0,1 pour +10 %, ou un nombre à ajouter
export function effet(l, q) {
  const loin = (e) => (q < e.d ? e.d - q : q > e.f ? q - e.f : 0), e = l.reduce((a, b) => (loin(b) < loin(a) ? b : a));
  const x = e.f > e.d ? Math.max(0, Math.min(1, (q - e.d) / (e.f - e.d))) : 1, v = e.a + (e.b - e.a) * x;
  return e.plus ? Math.round(v) : v - 1;
}
const parPropriete = (p) => { const m = new Map(); for (const e of p.e) m.set(e.k, [...(m.get(e.k) || []), e]); return m; };
// Sur quoi joue une partie, en quelques mots
export const agit = (p) => [...new Set([...parPropriete(p)].map(([k, l]) => (PROPRIETES[k] || [0, l[0].n])[1]))];

// r : la recette ; qs : la qualité de chaque partie, ou null → [{ k, nom, avant, apres, ecart, c }] : c vaut « ok » (mieux), « bad » (moins bien) ou rien
export function calcule(r, qs) {
  const tot = new Map();
  r.p.forEach((p, i) => { for (const [k, l] of parPropriete(p)) {
    if (!tot.has(k)) tot.set(k, { k, n: l[0].n, base: l[0].base, plus: l[0].plus, sens: Math.sign(l[l.length - 1].b - l[0].a) || 1, v: 0 });
    if (qs[i] > 0) tot.get(k).v += effet(l, qs[i]);
  } });
  const cad = tot.get("gpp_weapon_firerate"), deg = tot.get("gpp_weapon_damage"), out = [];
  if (r.arme && deg) out.push({ k: "", f: DPS, base: r.arme.d, sens: 1, v: (1 + deg.v) * (1 + (cad ? cad.v : 0)) - 1 });
  if (r.arme && r.arme.c && cad) cad.base = r.arme.c; // la cadence qui va avec ces dégâts par seconde
  return [...out, ...tot.values()].map((t) => {
    const [nom, , ecrit, unite = ""] = t.f || PROPRIETES[t.k] || [t.n], b = ecrit && t.base != null && t.base !== 0, rien = Math.abs(t.v) < 0.0005, signe = t.v > 0 ? "+" : "−";
    return { k: t.k, nom, avant: b ? ecrit(t.base) : "", apres: b ? ecrit(t.plus ? t.base + t.v : t.base * (1 + t.v)) + unite : "", ecart: rien ? "" : signe + (t.plus ? nb(Math.abs(t.v)) : nb(Math.abs(t.v) * 100, 1) + " %"), c: rien ? "" : t.v * t.sens > 0 ? "ok" : "bad" };
  });
}

// ------------------------------------------------------------------ les qualités qu'on essaie, et ton stock
const lues = new Map();
export async function lit(id) {
  const g = lues.get(id); if (g && Date.now() - g.vu < 3600e3) return g.r;
  const r = await H.bp.recette(id).catch((e) => ({ ok: false, msg: e.message })); if (r.ok) lues.set(id, { vu: Date.now(), r });
  return r;
}
// Ce que tu as d'une ressource : [{ q, scu }], la meilleure qualité d'abord
export function reserve(stock, nom) {
  const m = new Map(); for (const r of stock || []) if (cle(r.nom) === cle(nom)) for (const l of r.lignes || []) if (l.availableCscu > 0) m.set(l.qualite || 0, (m.get(l.qualite || 0) || 0) + l.availableCscu / 100);
  return [...m].map(([q, scu]) => ({ q, scu })).sort((a, b) => b.q - a.q);
}
// Les qualités à proposer pour une partie, huit au plus pour tenir sur une ligne : celles du minerai, où celles de ton stock et celle
// déjà choisie prennent la place de la plus proche
export function choix(p, stock, choisie) {
  const s = new Set(qualitesDe(p.m) || [250, 500, 750, 1000]), sur = [...new Set([...reserve(stock, p.m).filter((x) => x.q > 0).slice(0, 3).map((x) => x.q), ...(choisie ? [choisie] : [])])];
  for (const q of sur) {
    if (s.has(q)) continue;
    const proche = s.size >= 8 && [...s].filter((x) => x < 1000 && !sur.includes(x)).sort((x, y) => Math.abs(x - q) - Math.abs(y - q))[0];
    if (proche) s.delete(proche);
    s.add(q);
  }
  return [...s].sort((x, y) => x - y);
}
// La meilleure de ton stock qui suffit à cette partie, ou null. À la pièce, le stock ne se compare pas : la meilleure tout court
export const duStock = (p, stock) => { const l = reserve(stock, p.m).filter((x) => x.q >= Math.max(1, p.min) && (p.scu == null || x.scu >= p.scu - 1e-6)); return l.length ? l[0].q : null; };
// Ce qui manque pour une partie, en SCU : à la qualité choisie, ou à toutes celles qui conviennent
export const manque = (p, stock, q) => (p.scu == null ? null : Math.max(0, +(p.scu - reserve(stock, p.m).filter((x) => (q ? x.q === q : x.q >= p.min)).reduce((a, x) => a + x.scu, 0)).toFixed(4)));

const garde = () => mem.get("bp.qual", {}) || {};
export const choisies = (id, r) => { const l = garde()[id]; return Array.isArray(l) && l.length === r.p.length ? l.map((x) => (x > 0 ? x : null)) : null; };
export function choisit(id, l) {
  const g = garde(); delete g[id]; const o = { ...g, [id]: l }, k = Object.keys(o); for (const x of k.slice(0, Math.max(0, k.length - 60))) delete o[x]; // les soixante derniers objets
  mem.set("bp.qual", o);
}
