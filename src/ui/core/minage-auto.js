// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Minage : les modules qui rattrapent les défauts d'une tête, et l'équipement calculé pour un but.
// Tout vient des chiffres de data/minage-equip.js et du calcul de fracture-calc.js : c'est un conseil, rien n'est équipé.
// Les modules actifs sont laissés de côté : ils ne comptent que quelques secondes, quand le joueur les enclenche.
import { MODULES, GADGETS } from "../data/minage-equip.js";
import { laser, total, lourd, headsFor, headOf, signe } from "./fracture-calc.js";

const passifs = () => MODULES.filter((m) => !m.active);
const nb = (n) => Math.round(n).toLocaleString("fr-FR");

// ------------------------------------------------------------------ les défauts d'une tête
// [clé, dans la phrase, sens, poids]. La fracturation se compare à la plus forte tête du vaisseau, le reste à un laser neutre.
const DEFAUTS = [["win", "la fenêtre optimale", 1, 1], ["rate", "la charge en fenêtre", 1, 1], ["res", "la résistance", -1, 1], ["inst", "l'instabilité", -1, 1], ["power", "la fracturation", 1, 0.8]];
const SEUIL = 8; // en % : au-dessous, ce n'est pas un défaut à rattraper
const NOMS = { win: "de fenêtre", rate: "de charge", res: "de résistance", inst: "d'instabilité", power: "de fracturation", extr: "d'extraction" };
const SENS = { win: 1, rate: 1, res: -1, inst: -1, power: 1, extr: 1 };
const plusForte = (ship) => Math.max(...headsFor(ship).map((h) => h.power));
const ecart = (l, k, max) => ((k === "power" ? l.power / max : l[k]) - 1) * 100;

// Du pire au moindre → [{ k, nom, s, v (écart en %), mal }]
export function defauts(fit, ship) {
  const l = laser(fit), max = plusForte(ship);
  return DEFAUTS.map(([k, nom, s, poids]) => { const v = ecart(l, k, max); return { k, nom, s, v, mal: Math.max(0, -v * s) * poids }; }).filter((d) => d.mal >= SEUIL).sort((a, b) => b.mal - a.mal);
}
const avec = (fit, j, id) => ({ head: fit.head, mods: Array.from({ length: headOf(fit.head).slots }, (_, i) => (i === j ? id : fit.mods[i] || "")) });

// Ce qu'un module change pour le pire défaut qu'il touche → null s'il n'en rattrape aucun
function effet(fit, j, ship, m) {
  const vide = avec(fit, j, ""), mis = avec(fit, j, m.id), a = laser(vide), b = laser(mis), max = plusForte(ship);
  const d = defauts(vide, ship).find((x) => (ecart(b, x.k, max) - ecart(a, x.k, max)) * x.s > 3);
  // Ce qu'il coûte ailleurs, en % du laser
  const cout = Object.keys(NOMS).filter((k) => (!d || k !== d.k) && a[k] > 0 && ((b[k] - a[k]) / a[k]) * SENS[k] < -0.005).map((k) => ({ k, v: Math.round(((b[k] - a[k]) / a[k]) * 1000) / 10 }));
  return { d: d || null, avant: d ? ecart(a, d.k, max) : 0, apres: d ? ecart(b, d.k, max) : 0, cout, a, b };
}
// Le module conseillé pour l'emplacement j, d'après la tête et les autres modules
export function conseil(fit, j, ship) {
  const vide = avec(fit, j, ""), max = plusForte(ship), a = laser(vide);
  for (const d of defauts(vide, ship)) {
    const l = passifs().map((m) => { const b = laser(avec(fit, j, m.id)); return { m, gain: (ecart(b, d.k, max) - ecart(a, d.k, max)) * d.s }; }).filter((x) => x.gain > 3).sort((x, y) => y.gain - x.gain);
    if (l.length) return l[0].m.id;
  }
  // Rien à rattraper : ce qui casse le plus lourd
  return passifs().map((m) => [m.id, lourd(total([avec(fit, j, m.id)]), 50)]).sort((x, y) => y[1] - x[1])[0][0];
}
// La phrase qui va avec un module, dans cet emplacement ; vide s'il n'aide pas cette tête
export function pourquoi(fit, j, ship, id) {
  const m = passifs().find((x) => x.id === id);
  if (!m) return "";
  const e = effet(fit, j, ship, m), cout = e.cout.length ? ` Coûte ${e.cout.slice(0, 2).map((c) => `${String(Math.abs(c.v)).replace(".", ",")} % ${NOMS[c.k]}`).join(" et ")}.`.replace(/ %/g, "\u00a0%") : "";
  if (!e.d) return conseil(fit, j, ship) === id ? `Rien à rattraper ici : ${m.power ? "plus de fracturation" : "moins de résistance"}, pour casser plus lourd.${cout}` : "";
  if (e.d.k === "power") return `Renforce une tête peu puissante : ${nb(e.a.power)} → ${nb(e.b.power)} de fracturation.${cout}`;
  return `Rattrape ${e.d.nom} : ${signe(e.avant)} → ${signe(e.apres)}.${cout}`.replace(/ %/g, "\u00a0%");
}
// Une tête et ses emplacements vides : les modules qui vont avec, et ce qui reste à surveiller
export function conseils(head, ship) {
  let fit = avec({ head, mods: [] }, -1, "");
  const l = [];
  for (let j = 0; j < headOf(head).slots; j++) {
    const id = conseil(fit, j, ship), texte = pourquoi(fit, j, ship, id);
    fit = avec(fit, j, id);
    l.push({ id, texte });
  }
  // Un défaut qu'aucun module passif n'a rattrapé : le gadget qui aide le plus
  const reste = defauts(fit, ship).filter((d) => d.k !== "power").map((d) => ({ ...d, gadget: GADGETS.filter((g) => (g[d.k] || 0) * d.s > 0).sort((a, b) => b[d.k] * d.s - a[d.k] * d.s)[0] || null }));
  return { l, reste, fit };
}

// ------------------------------------------------------------------ le calcul automatique
// Un but = une note à maximiser sur l'ensemble des lasers. Une fenêtre plus étroite que la normale est pénalisée partout :
// un laser très fort mais intenable ne sert à rien.
const ln = Math.log, borne = (v, a, b) => Math.max(a, Math.min(b, v)), manque = (v, seuil) => Math.max(0, ln(seuil / v));
export const BUTS = [
  { id: "tout", nom: "ÉQUILIBRÉ", dit: "Casse lourd, avec une fenêtre large et un rocher calme",
    note: (t) => ln(lourd(t, 50) + 1) + 0.5 * ln(borne(t.win, 0.05, 1.8)) + 0.35 * ln(borne(t.rate, 0.05, 1.5)) - 0.35 * ln(borne(t.inst, 0.6, 9)) + 0.15 * ln(t.extr || 1) - 2 * manque(t.win, 1) },
  { id: "gros", nom: "CASSER GROS", dit: "Le rocher le plus lourd, avec une fenêtre au moins normale",
    note: (t) => ln(lourd(t, 50) + 1) - 5 * manque(t.win, 1) - 2 * manque(1 / t.inst, 1 / 1.1) },
  { id: "vite", nom: "REMPLIR VITE", dit: "Charge et extraction rapides, moins de déchets en soute",
    note: (t, base) => ln(t.extr || 1) + 0.5 * ln(borne(t.rate, 0.05, 3)) - 0.3 * ln(borne(t.inert, 0.1, 9)) - 5 * manque(t.win, 1) - 5 * manque(lourd(t, 50) + 1, lourd(base, 50) + 1) - 2 * manque(1 / t.inst, 1 / 1.1) },
];
// Un module battu partout par un autre ne peut pas être le meilleur : on ne l'essaie pas
const CLES = [["power", 1], ["extr", 1], ["res", -1], ["inst", -1], ["win", 1], ["rate", 1], ["inert", -1], ["over", -1], ["shatter", -1]];
const battu = (m, l) => l.some((x) => x !== m && CLES.every(([k, s]) => ((x[k] || 0) - (m[k] || 0)) * s >= 0) && CLES.some(([k]) => (x[k] || 0) !== (m[k] || 0)));
// Toutes les façons de remplir n emplacements, sans tenir compte de l'ordre
function garnitures(ids, n, depuis = 0) {
  if (!n) return [[]];
  const r = [];
  for (let i = depuis; i < ids.length; i++) for (const s of garnitures(ids, n - 1, i)) r.push([ids[i], ...s]);
  return r;
}
// Plusieurs lasers sur le même rocher : les puissances s'ajoutent, les bonus se multiplient (comme total(), en plus rapide)
const CUMUL = ["res", "inst", "win", "rate", "inert"];
function ensemble(l) {
  const t = { power: 0, extr: 0, min: 0 };
  for (const x of l) { t.power += x.power; t.extr += x.extr; t.min += x.min; }
  for (const k of CUMUL) { t[k] = 1; for (const x of l) t[k] *= x[k]; }
  return t;
}
// permis(id) : faux pour écarter une pièce (introuvable en boutique)
// seul : chaque laser sur son propre rocher ; les trois postes d'un MOLE reçoivent alors le même équipement
export function calcule(ship, but, permis = () => true, seul = false) {
  const b = BUTS.find((x) => x.id === but) || BUTS[0], dispo = passifs().filter((m) => permis(m.id)), utiles = dispo.filter((m) => !battu(m, dispo)).map((m) => m.id);
  const tetes = headsFor(ship).filter((h) => h.id === ship.stock || permis(h.id));
  const choix = tetes.flatMap((h) => garnitures(utiles.length ? utiles : [""], h.slots).map((mods) => ({ head: h.id, mods })));
  const lasers = choix.map((c) => laser(c)), nbre = seul ? 1 : ship.seats.length, stock = laser({ head: ship.stock, mods: [] });
  const base = ensemble(Array(nbre).fill(stock)), note = (l) => b.note(ensemble(l.map((i) => lasers[i])), base);
  // Poste après poste, en gardant le meilleur, jusqu'à ce que plus rien ne change ; un départ par tête pour ne pas rester coincé
  let n = -Infinity, l = null;
  const essaie = (e) => { const v = note(e); if (v > n + 1e-9) { n = v; l = e; return true; } return false; };
  const seuls = () => { for (let bouge = true; bouge; ) { bouge = false; for (let i = 0; i < nbre; i++) for (let c = 0; c < choix.length; c++) { const e = [...l]; e[i] = c; if (essaie(e)) bouge = true; } } };
  let mieux = null;
  for (const h of tetes) { n = -Infinity; essaie(Array(nbre).fill(choix.findIndex((c) => c.head === h.id))); seuls(); if (!mieux || n > mieux.n) mieux = { n, l }; }
  ({ n, l } = mieux);
  // Puis deux postes à la fois : deux têtes qui se complètent ne se trouvent pas en changeant un seul poste
  if (nbre > 2) for (let bouge = true; bouge; ) {
    bouge = false;
    for (let i = 0; i < nbre; i++) for (let j = i + 1; j < nbre; j++) for (let c = 0; c < choix.length; c++) for (let d = 0; d < choix.length; d++) { const e = [...l]; e[i] = c; e[j] = d; if (essaie(e)) bouge = true; }
  }
  const fits = (seul ? ship.seats.map(() => l[0]) : l).map((i) => ({ head: choix[i].head, mods: [...choix[i].mods] }));
  return { but: b, fits, note: n };
}
// Le même équipement, rangé au plus près de ce qui est déjà monté : le moins de pièces à changer
export function aligne(fits, monte) {
  const pareil = (x, m) => {
    const reste = [...x.mods], mods = Array(x.mods.length).fill(""); let p = x.head === m.head ? 3 : 0;
    m.mods.forEach((id, j) => { const k = id ? reste.indexOf(id) : -1; if (k >= 0 && j < mods.length) { mods[j] = id; reste.splice(k, 1); p++; } });
    return { x: { head: x.head, mods: mods.map((id) => id || reste.shift() || "") }, p };
  };
  const ordres = (l) => (l.length < 2 ? [l] : l.flatMap((v, i) => ordres([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [v, ...r])));
  let mieux = null;
  for (const o of ordres(fits.map((_, i) => i))) { const r = o.map((k, i) => pareil(fits[k], monte[i])), p = r.reduce((s, y) => s + y.p, 0); if (!mieux || p > mieux.p) mieux = { p, l: r.map((y) => y.x) }; }
  return mieux.l;
}
