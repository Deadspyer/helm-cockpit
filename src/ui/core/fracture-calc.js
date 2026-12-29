// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fracture d'un rocher : ton équipement peut-il le casser, et à quelle puissance ?
// Calcul de la communauté (pas une donnée officielle) :
//   puissance nécessaire = masse × 0,2 / (1 − résistance effective)
//   résistance effective = résistance du scan × modificateurs (tête × modules, multipliés d'un laser à l'autre, × gadget)
// Dans un même laser, les modules s'additionnent (+25 % et +15 % = +40 %), puis multiplient la tête :
// la logique de Regolith, reprise dans ton Geststock (mining_regolith_calc.js). Plusieurs lasers sur le même
// rocher : leurs puissances s'additionnent. À vérifier en jeu sur quelques rochers à chaque patch.
import { HEADS, MODULES, GADGETS, SHIPS } from "../data/minage-equip.js";
export { SHIPS };

export const DECAY = 0.2;
export const headOf = (id) => HEADS.find((h) => h.id === id) || null;
export const modOf = (id) => MODULES.find((m) => m.id === id) || null;
export const gadgetOf = (id) => GADGETS.find((g) => g.id === id) || null;

export const shipOf = (id) => SHIPS.find((s) => s.id === id) || SHIPS[0];
export const shipFromName = (name) => (SHIPS.find((s) => s.re.test(String(name || ""))) || {}).id || "";
export const headsFor = (ship) => HEADS.filter((h) => ship.only ? h.only === ship.only : h.size === ship.size && !h.only);

// Équipement propre : chaque poste a une tête de sa taille et au plus autant de modules que d'emplacements
export function cleanFit(ship, fits) {
  return ship.seats.map((_, i) => {
    const f = (Array.isArray(fits) && fits[i]) || {};
    const h = headsFor(ship).find((x) => x.id === f.head) || headOf(ship.stock);
    const mods = (Array.isArray(f.mods) ? f.mods : []).slice(0, h.slots).map((m) => (modOf(m) ? m : ""));
    while (mods.length < h.slots) mods.push("");
    return { head: h.id, mods };
  });
}

// Bonus et malus : [clé, nom, sens]. Sens 1 : plus il y en a, mieux c'est ; -1 : l'inverse (résistance, instabilité…).
export const BONUS = [["res", "Résistance", -1], ["inst", "Instabilité", -1], ["win", "Fenêtre optimale", 1], ["rate", "Charge en fenêtre", 1], ["over", "Surcharge", -1], ["shatter", "Dégâts d'éclatement", -1], ["cluster", "Regroupement", 1], ["inert", "Matériaux inertes", -1]];
const PUISSANCES = [["power", "Fracturation", 1], ["extr", "Extraction", 1]];
export const signe = (v) => { const r = Math.round(v * 10) / 10; return (r > 0 ? "+" : r < 0 ? "−" : "") + String(Math.abs(r)).replace(".", ",") + " %"; };
// Ce qu'apporte une pièce (module, gadget ou tête), dans l'ordre → [{ k, nom, v, c: "ok" | "bad" }]
export const effets = (o) => [...(o.size ? [] : PUISSANCES), ...BONUS].filter(([k]) => o[k]).map(([k, nom, s]) => ({ k, nom, v: o[k], c: o[k] * s > 0 ? "ok" : "bad" }));
export const fx = (o, n = 9) => effets(o).slice(0, n).map((e) => `${e.nom} ${signe(e.v)}`).join(" · ");

// Un laser équipé : puissances et multiplicateur de chaque bonus (actives = modules actifs enclenchés)
export function laser(fit, actives = false) {
  const h = headOf(fit.head);
  if (!h) return null;
  const ms = (fit.mods || []).map(modOf).filter((m) => m && (actives || !m.active));
  const mods = (k) => Math.max(0, 1 + ms.reduce((s, m) => s + (m[k] || 0), 0) / 100), l = {};
  for (const [k] of BONUS) l[k] = (1 + (h[k] || 0) / 100) * mods(k);
  return {
    ...l, h, power: h.power * mods("power"), extr: (h.extr || 0) * mods("extr"), min: (h.power * h.min / 100) * mods("power"),
    actives: (fit.mods || []).map(modOf).filter((m) => m && m.active).map((m) => m.id),
  };
}

// Tout l'équipement d'un vaisseau, comme dans ton Geststock : puissances ajoutées, bonus multipliés d'un laser à l'autre, puis par le gadget
export function total(fits, gad = "", actives = false) {
  const lasers = fits.map((f) => laser(f, actives)).filter(Boolean), g = gadgetOf(gad) || {}, t = { lasers };
  for (const k of ["power", "extr", "min"]) t[k] = lasers.reduce((s, l) => s + l[k], 0);
  for (const [k] of BONUS) t[k] = lasers.reduce((p, l) => p * l[k], 1) * (1 + (g[k] || 0) / 100);
  return t;
}
// Masse du plus gros rocher qui casse, tous les lasers à fond, pour une résistance de scan en %
export const lourd = (t, r) => (t.power * (1 - Math.max(0, Math.min(1, (r / 100) * t.res)))) / DECAY;

// Des lasers qui tirent ensemble sur un rocher : pct = part de leur puissance à donner (chacun au même %)
export function solve(rock, fits, gad, actives = false) {
  const ls = fits.map((f) => laser(f, actives)).filter(Boolean);
  if (!ls.length || !(rock.mass > 0)) return null;
  const g = gadgetOf(gad) || {};
  const resMod = ls.reduce((p, l) => p * l.res, 1) * (1 + (g.res || 0) / 100);
  const rEff = Math.max(0, Math.min(1, ((rock.res || 0) / 100) * resMod));
  const need = rEff >= 1 ? Infinity : (rock.mass * DECAY) / (1 - rEff);
  const power = ls.reduce((s, l) => s + l.power, 0);
  return { need, power, pct: power > 0 ? (need / power) * 100 : Infinity, min: Math.max(...ls.map((l) => l.h.min)), rEff, lasers: ls, gad: gad || "" };
}
const fits = (s) => s && s.pct <= 100 && s.pct >= s.min;

// Verdict pour l'écran : c = ok | warn | bad | idle, avec un conseil si ça ne passe pas
//   on = postes qui tirent (MOLE : ceux qui sont tenus), gad = gadget posé sur le rocher
export function verdict(ship, rock, allFits, on, gad) {
  if (!rock || !(rock.mass > 0)) return { c: "idle", big: "AUCUN ROCHER", sub: "" };
  // Sans la résistance, pas de verdict : à 0 % ou à 60 %, le même rocher passe ou ne passe pas
  if (rock.res == null) return { c: "idle", big: "RÉSISTANCE ?", sub: "Pas lue : touche RÉSISTANCE pour la taper" };
  const seats = allFits.map((f, i) => ({ f, i })).filter((x) => on.includes(x.i));
  if (!seats.length) return { c: "bad", big: "AUCUN LASER", sub: "Allume au moins un poste" };
  const act = seats.map((x) => x.f), s = solve(rock, act, gad);
  const r = { s, seats: seats.map((x) => x.i), pct: s.pct, min: s.min, need: s.need, power: s.power };
  if (fits(s)) {
    const hard = s.pct > 85;
    return { ...r, c: hard ? "warn" : "ok", big: hard ? "LIMITE" : "CASSABLE", aim: s.pct, sub: hard ? `Peu de marge : monte doucement vers ${Math.ceil(s.pct)} %${seats.length > 1 ? ", tous ensemble" : ""}` : `Vise environ ${Math.round(s.pct)} %${seats.length > 1 ? " sur chaque laser, en même temps" : ""}` };
  }
  if (s.pct < s.min) {
    // Trop fort : sur le MOLE, moins de lasers ; sinon par petites touches ou plus loin
    if (seats.length > 1) for (const x of seats) { const one = solve(rock, [x.f], gad); if (fits(one)) return { ...r, c: "warn", big: "UN LASER SUFFIT", aim: one.pct, tipSeat: x.i, sub: `${ship.seats[x.i]} seul, à environ ${Math.round(one.pct)} %` }; }
    const h = s.lasers[0].h;
    return { ...r, c: "warn", big: "TROP FORT", aim: s.min, sub: `Même à ${s.min} % (minimum du laser), la jauge file : tire par petites touches, ou recule au-delà de ${h.opt} m` };
  }
  // Trop dur : modules actifs déjà montés, autres postes, puis gadget
  const tips = [];
  const wa = solve(rock, act, gad, true);
  if (s.lasers.some((l) => l.actives.length) && fits(wa)) tips.push({ kind: "actives", pct: wa.pct, text: `Avec ${[...new Set(s.lasers.flatMap((l) => l.actives))].join(" + ")} enclenché : ${Math.round(wa.pct)} %` });
  if (seats.length < allFits.length) { const all = solve(rock, allFits, gad); if (fits(all)) tips.push({ kind: "seats", pct: all.pct, text: `Avec les ${allFits.length} lasers : ${Math.round(all.pct)} % chacun` }); }
  for (const g of GADGETS.filter((x) => (x.res || 0) < 0 && x.id !== gad).sort((a, b) => b.res - a.res)) {
    const t = solve(rock, act, g.id);
    if (fits(t)) { tips.push({ kind: "gadget", gadget: g.id, pct: t.pct, text: `Avec un ${g.id} posé : ${Math.round(t.pct)} %` }); break; }
  }
  const miss = isFinite(s.need) ? Math.ceil(s.need - s.power) : null;
  return { ...r, c: "bad", big: "TROP DUR", tips, gadgetTip: (tips.find((t) => t.kind === "gadget") || {}).gadget || "",
    sub: tips.length ? tips.slice(0, 2).map((t, i) => (i ? "ou " + t.text[0].toLowerCase() + t.text.slice(1) : t.text)).join(" · ") : miss != null ? `Il manque ${miss.toLocaleString("fr-FR")} de puissance (${Math.round(s.pct)} % de la tienne) : laisse-le, ou viens à plusieurs` : "Résistance trop forte : rien ne passe" };
}

// Instabilité du rocher avec ton équipement (indicatif : au-delà de 400, ça saute dans tous les sens)
export function instability(rock, allFits, on, gad) {
  if (!(rock && rock.inst > 0)) return null;
  const ls = allFits.filter((_, i) => on.includes(i)).map((f) => laser(f)).filter(Boolean);
  const g = gadgetOf(gad) || {};
  return rock.inst * ls.reduce((p, l) => p * l.inst, 1) * (1 + (g.inst || 0) / 100);
}
