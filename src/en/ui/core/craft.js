// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Planification de craft : ce que tu veux fabriquer et en quelle quantité, et le total des ressources à réunir. Ce que tu as
// déjà vient de STOCK, ou de ce que tu coches. Mémoire partagée avec les autres écrans : « bp.plan » [{ id, n }] et
// « bp.reuni » { ressource: quantité que tu dis avoir }.
import { mem, norm } from "./util.js";

const H = window.helm;

export const MAX = 999;
// La sorte d'un objet, en français
const TYPE_FR = { "Weapon Gun": "Ship weapon", "Weapon Personal": "Weapon", WeaponPersonal: "Weapon", "Weapon Attachment": "Attachment", WeaponAttachment: "Attachment", Char_Armor_Torso: "Torso", Char_Armor_Arms: "Arms", Char_Armor_Legs: "Legs", Char_Armor_Helmet: "Helmet", Char_Armor_Backpack: "Backpack", Char_Armor_Undersuit: "Undersuit", Shield: "Shield", PowerPlant: "Power plant", Cooler: "Cooler", QuantumDrive: "Quantum drive", Missile: "Missile", MiningModifier: "Mining module", Gadget: "Gadget", Food: "Food", Drink: "Drink", "Arms (Armor)": "Arms (armor)", "Backpack (Armor)": "Backpack (armor)", "Helmet (Armor)": "Helmet (armor)", "Legs (Armor)": "Legs (armor)", "Torso (Armor)": "Torso (armor)", "Core (Armor)": "Torso (armor)", "Undersuit (Armor)": "Undersuit", Undersuit: "Undersuit", Container: "Container", "Docking Collar": "Docking collar", "FPS Weapon": "Weapon", Jacket: "Jacket", Legs: "Pants", Shirt: "Top", Hat: "Hat", Shoes: "Shoes", Gloves: "Gloves", Misc: "Misc", Cargo: "Cargo", "Mining Modifier": "Mining module", "Power Plant": "Power plant", "Quantum Drive": "Quantum drive", Turret: "Turret", "Missile Rack": "Missile rack", Medical: "Medical", Tool: "Tool", Ammo: "Ammo" };
export const sorte = (t) => TYPE_FR[t] || TYPE_FR[String(t).replace(/\s/g, "")] || String(t).replace(/_/g, " ");
export const plan = () => (mem.get("bp.plan", []) || []).filter((x) => x && x.id && x.n > 0).map((x) => ({ ...x }));
const garde = (l) => mem.set("bp.plan", l.slice(0, 60));
export function regle(id, n) {
  const l = plan(), x = l.find((e) => e.id === id), v = Math.max(0, Math.min(MAX, Math.round(n) || 0));
  if (!v) return garde(l.filter((e) => e.id !== id));
  if (x) x.n = v; else l.push({ id, n: v });
  garde(l);
}
export const combien = (id) => (plan().find((x) => x.id === id) || { n: 0 }).n;
// Tout enlever ; rend de quoi le remettre
export function vide() {
  const l = plan(), r = mem.get("bp.reuni", {}) || {};
  garde([]); mem.set("bp.reuni", {});
  return () => { garde(l); mem.set("bp.reuni", r); };
}

// « 1 hour 26 minutes » → 5160 secondes
export function temps(t) {
  let s = 0;
  for (const [, n, u] of String(t || "").matchAll(/([\d.]+)\s*(day|hour|minute|second)/g)) s += n * { day: 86400, hour: 3600, minute: 60, second: 1 }[u];
  return s;
}
export function duree(s) {
  const j = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), r = Math.round(s % 60);
  return [j ? j + " j" : "", h ? h + " h" : "", m ? m + " min" : "", r && !j && !h ? r + " s" : ""].filter(Boolean).slice(0, 2).join(" ") || "0 min";
}
export const nombre = (n) => (+n.toFixed(3)).toLocaleString("en-GB", { maximumFractionDigits: n < 10 ? 3 : 2 });

// L'ancienne orthographe du Quantainium compte pour la même ressource. Le minerai brut, lui, n'est pas la ressource raffinée
export const cle = (n) => norm(n).replace(/quantan/g, "quantain").replace(/[^a-z0-9]+/g, " ").trim();
// Un blueprint venu de FleetYards arrive sans ses quantités : sa recette les donne. Vrai s'il y en avait à compléter
export async function complete(l) {
  const p = new Set(plan().map((x) => x.id)), b = l.filter((x) => p.has(x.id) && x.i.some((y) => y.scu == null && y.q == null));
  for (const x of b) { const r = await H.bp.recette(x.id).catch(() => null); if (r && r.ok) x.i = r.i; }
  return b.length > 0;
}
// Total des ressources du plan → [{ n, u: "scu" | "q", t, pour, stock, as, reste, coche }], ce qui manque d'abord.
// l : la liste des plans du jeu ; stock : les ressources de STOCK, en cSCU
export function besoins(l, stock = []) {
  const tot = new Map(), par = new Map(l.map((b) => [b.id, b])), dit = mem.get("bp.reuni", {}) || {}, st = new Map();
  for (const r of stock || []) st.set(cle(r.nom), (st.get(cle(r.nom)) || 0) + (r.availableCscu || 0) / 100);
  for (const { id, n } of plan()) {
    for (const x of (par.get(id) || { i: [] }).i) {
      const u = x.scu != null ? "scu" : "q", k = x.n + "|" + u;
      if (!tot.has(k)) tot.set(k, { n: x.n, u, t: 0, pour: [] });
      const e = tot.get(k); e.t += (x.scu != null ? x.scu : x.q || 0) * n; e.pour.push(par.get(id).n);
    }
  }
  return [...tot.values()].map((e) => {
    const t = +e.t.toFixed(4), enStock = e.u === "scu" ? st.get(cle(e.n)) || 0 : 0, d = dit[e.n] || 0, as = Math.min(t, Math.max(enStock, d));
    return { ...e, t, stock: enStock, as, reste: +(t - as).toFixed(4), coche: d >= t && enStock < t };
  }).sort((a, b) => (a.reste > 0 ? 0 : 1) - (b.reste > 0 ? 0 : 1) || a.n.localeCompare(b.n));
}
// « Je l'ai » : vaut pour la quantité d'aujourd'hui. Si tu en prévois plus, le complément redevient à réunir
export function coche(e) {
  const d = { ...(mem.get("bp.reuni", {}) || {}) };
  if (e.coche) delete d[e.n]; else d[e.n] = e.t;
  mem.set("bp.reuni", d);
}
