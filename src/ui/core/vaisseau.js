// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Lire le vaisseau, et envoyer une touche : ce que l'écran COCKPIT et le téléphone (tel.js) partagent.
// L'affichage suit la télémétrie ; seul un appui envoie une commande (un appui = une commande).
import { bus, mem, flash } from "./util.js";
import { toast } from "./ui.js";
import { store, S } from "./store.js";
import { fire, marcheArret } from "./game.js";
import { veh, deploy } from "../data/decks.js";

const H = window.helm;
export const QT_FR = { OFF: "ÉTEINT", IDLE: "PRÊT", ALIGNING: "ALIGNEMENT", TRAVELING: "EN SAUT", COOLDOWN: "REFROIDISSEMENT" };
export const MM_FR = { NAVIGATION: "NAV", SCM: "SCM", STEALTH: "FURTIF" };

// ------------------------------------------------------------------ boucliers, systèmes, sol
export function shieldFaces(v) {
  const f = v && v.shields && v.shields.faces ? v.shields.faces : [];
  const val = { front: null, back: null, left: null, right: null };
  if (f.length === 1) val.front = val.back = val.left = val.right = f[0];
  else if (f.length === 2) { val.front = f[0]; val.back = f[1]; }
  else if (f.length >= 4) [val.front, val.back, val.left, val.right] = f;
  else if (v && v.shields && v.shields.level != null) val.front = val.back = val.left = val.right = v.shields.level;
  // Un côté renforcé dépasse 100 %, mais le jeu plafonne ce qu'il envoie. Le total, lui, est entier : la différence est à lui.
  // Deux côtés au plafond : impossible de les départager, on écrit « 100 et plus »
  const cles = f.length === 1 ? ["front"] : f.length === 2 ? ["front", "back"] : f.length >= 4 ? FACES : [], total = v && v.shields ? v.shields.level : null, plus = new Set();
  if (total != null && cles.length) {
    const reste = total * cles.length - cles.reduce((a, k) => a + val[k], 0), pleins = cles.filter((k) => val[k] >= 0.995);
    if (reste > 0.02 && pleins.length === 1) val[pleins[0]] += reste;
    else if (reste > 0.02) for (const k of pleins) plus.add(k);
  }
  return { val, n: f.length, plus, total: total != null ? total : cles.length ? cles.reduce((a, k) => a + val[k], 0) / cles.length : null };
}
export const FACES = ["front", "left", "right", "back"];
// Le jeu coupe les décimales, il n'arrondit pas : 67,9 % s'écrit 67
export const coupe = (r, n = 100) => (r == null ? null : Math.floor(r * n + 1e-6) / n);
// Les quatre systèmes que le jeu laisse allumer et couper : nom, icône, champ, commande, voyant d'alerte
export const SY4 = [["POWER PLANT", "power", "powerplants", "v_power_toggle", "pwr"], ["MOTEURS", "engines", "engines", "v_power_toggle_thrusters", "thr"],
  ["BOUCLIERS", "shields", "shield_generators", "v_power_toggle_shields", "shld"], ["ARMES", "weapons", "weapons", "v_power_toggle_weapons", "wpn"]];
export { marcheArret };
export const allOn = (p) => !!p && SY4.every((s) => p[s[2]] !== false);
export const isLanded = (v) => !!(v && v.flight && v.flight.state && v.flight.state.is_landed);
// Zéro en vol : le radar n'a pas de sol sous lui (espace), ce n'est pas une altitude
export const ralt = (v) => { const a = v && v.flight && v.flight.instruments && v.flight.instruments.radar_altitude; return a != null && Number.isFinite(a) && a < 1e6 && (a > 0 || isLanded(v)) ? a : null; };

// SCM ou NAV : un appui passe à l'autre
export function basculeMm(el) {
  const mm = store.frame && veh(store.frame) && veh(store.frame).master_mode;
  if (!mm) return;
  const toScm = mm.mode.endsWith("NAVIGATION");
  fire({ action: toScm ? "v_master_mode_set_scm" : "v_master_mode_set_nav", label: toScm ? "SCM" : "NAV" }, el);
}

// Le saut vient de partir : COUPER LE SAUT prend la place de SAUT QUANTIQUE, un deuxième appui ne doit pas le couper
let sautA = 0;
bus.on("frame", (f) => { const v = f && veh(f), q = v && v.quantum_travel; if (!q || !String(q.state).endsWith("TRAVELING")) sautA = 0; else if (!sautA) sautA = performance.now(); });
export const refusCoupe = () => (sautA && performance.now() - sautA < 2000 ? "Le saut vient de partir : touche encore pour le couper" : "");

// ------------------------------------------------------------------ verrous
// Le jeu n'envoie l'état d'aucun verrou : Helm garde le dernier ordre donné. Composants verrouillés à la sortie du vaisseau
const verrou = { ship: "", portes: null, composants: true };
export function verrous() {
  const k = shipKey();
  if (k !== "_" && k !== verrou.ship) Object.assign(verrou, { ship: k, portes: null, composants: true });
  return verrou;
}
bus.on("fired", (a) => {
  if (a === "v_lock_all_doors" || a === "v_unlock_all_doors") { verrous().portes = a === "v_lock_all_doors"; toast("Ordre donné. Le jeu ne dit pas s'il est fait, et un verrou n'arrête que les autres joueurs", ""); }
  else if (a === "v_lock_all_ports" || a === "v_unlock_all_ports") verrous().composants = a === "v_lock_all_ports";
  else if (a === "v_toggle_all_portlocks") verrous().composants = !verrous().composants;
});

// ------------------------------------------------------------------ énergie
export const SYS = {
  wpn: { name: "ARMES", ico: "weapons", up: "wpn", dn: "wpnDn", mx: "wpnMax", mn: "wpnMin", act: "v_power_toggle_weapons", sys: "weapons", ann: "wpn" },
  thr: { name: "MOTEURS", short: "MOT.", ico: "engines", up: "eng", dn: "engDn", mx: "engMax", mn: "engMin", act: "v_power_toggle_thrusters", sys: "engines", ann: "thr" },
  shd: { name: "BOUCLIERS", short: "BOUCL", ico: "shields", up: "shd", dn: "shdDn", mx: "shdMax", mn: "shdMin", act: "v_power_toggle_shields", sys: "shield_generators", ann: "shld" },
  qt: { name: "QUANTUM", short: "QT", ico: "quantum", up: "qtUp", dn: "qtDn", ann: "qdrv" },
  rad: { name: "RADAR", ico: "radar", up: "radUp", dn: "radDn", sys: "sensors", ann: "radr" },
  life: { name: "LIFE SUPPORT", short: "LIFE", ico: "life", up: "lifeUp", dn: "lifeDn", sys: "life_support" },
  cool: { name: "COOLERS", short: "COOL", ico: "cooler", up: "coolUp", dn: "coolDn", sys: "coolers", ann: "cool" },
  // À ajouter dans RÉGLER, pour les vaisseaux qui les ont
  mine: { name: "LASERS DE MINAGE", short: "MINAGE", ico: "mining", up: "mineUp", dn: "mineDn" },
  recup: { name: "SALVAGE", short: "SALV.", ico: "salvage", up: "recupUp", dn: "recupDn" },
  trac: { name: "RAYON TRACTEUR", short: "TRACT.", ico: "beam", up: "tracUp", dn: "tracDn" },
};
const BASE = ["wpn", "thr", "shd", "qt", "rad", "life", "cool"];
export const MINI = { wpn: "ARM", thr: "MOT", shd: "BCL", qt: "QT", rad: "RAD", life: "LIFE", cool: "COOL", mine: "MIN", recup: "SAL", trac: "TRA" };
export const AN_ST = (s) => !s ? "" : /MAJOR/.test(s) ? "bad" : /MINOR/.test(s) ? "warn" : /OFF/.test(s) ? "off" : "ok";
export const defMax = () => Math.max(1, Math.min(12, Number(S("power.pips", 4)) || 4));
export const shipKey = () => { const v = store.frame && veh(store.frame); return v ? v.class_name || v.name || "_" : "_"; };
export const shipName = () => { const v = store.frame && veh(store.frame); return v ? v.name || v.class_name : "vaisseau inconnu"; };
// Réglage rangé par vaisseau. Celui du vaisseau en cours reste sous la main : lire la mémoire recopie ceux de tous les
// vaisseaux, et COCKPIT en a besoin plusieurs fois par image.
export function parVaisseau(cle) {
  let ship = null, val;
  bus.on("mem", (k) => { if (k === cle) ship = null; }); // changé sur un autre écran : relu à la prochaine image
  return {
    get() { const k = shipKey(); if (k !== ship) { ship = k; val = (mem.get(cle, {}) || {})[k]; } return val; },
    set(v) { ship = shipKey(); val = v; const all = mem.get(cle, {}) || {}; if (v === undefined) delete all[ship]; else all[ship] = v; mem.set(cle, all); },
  };
}
// power.base : les colonnes d'après le loadout (services/energie.js). Ce que tu as réglé toi-même (power.ships) passe avant
export const pwShips = parVaisseau("power.ships"), pwLv = parVaisseau("power.lv"), pwBase = parVaisseau("power.base"), wpnGroups = parVaisseau("wpn.groups");
// La puissance totale que tu as donnée (HANGAR, ou RÉGLER) vaut pour le power plant monté ce jour-là. « pour » : ce que la base en
// disait. Un autre power plant dans son loadout : c'est de nouveau la base qui compte
export const totalDe = (c, b) => (c && c.total && !(c.pour && b && b.total && b.total !== c.pour) ? c.total : (b && b.total) || 0);
export const neutres = () => BASE.map((s) => ({ s, max: defMax() })); // rien de connu sur ce vaisseau
export function pwCfg() {
  const c = pwShips.get(), b = pwBase.get(), total = totalDe(c, b);
  return c && c.cols && c.cols.length ? { ...c, total } : b && b.cols && b.cols.length ? { ...b, total, base: true } : { total, cols: neutres() };
}
// Le jeu n'envoie pas la répartition. Helm ne montre donc que ce que tu as recopié, plus tes appuis ; le reste est inconnu
// (null), jamais inventé. Deux états par vaisseau : en SCM, le quantum n'a pas de courant.
//   { scm: { ref, lv }, nav: { ref, lv } } : ref = l'état enregistré (celui de PAR DÉFAUT), lv = l'état du moment
export const pwMode = () => { const v = store.frame && veh(store.frame), m = v && v.master_mode && v.master_mode.mode; return m && m.endsWith("NAVIGATION") ? "nav" : "scm"; };
// Ancien format, un seul état : le quantum y était peut-être relevé en NAV. En SCM il n'a pas de courant, on le redemande
const pwTout = () => { const x = pwLv.get(); if (!Array.isArray(x)) return x || {}; const c = pwCfg().cols, l = x.map((n, i) => (c[i] && c[i].s === "qt" ? null : n)); return { scm: { ref: l, lv: l } }; };
const pwEcris = (m, o) => { const t = pwTout(); pwLv.set({ ...t, [m]: { ...t[m], ...o } }); };
export const pwPose = (lv) => pwEcris(pwMode(), { lv });
// PAR DÉFAUT, ou changement de mode : l'état enregistré revient. Radar, froid, vie… : sans touche, Helm n'a pas pu les bouger. Ils
// restent à ce que tu as lu dans le jeu
export const pwDefaut = () => {
  const m = pwMode(), { ref, lv } = pwTout()[m] || {}, cfg = pwCfg(), n = cfg.cols.length, lus = lv && lv.length === n ? lv : [], de = ref && ref.length === n ? ref : [];
  const l = cfg.cols.map((c, i) => { const s = pwSys(cfg, i); return lus[i] != null && sansTouche(s) && !pwTouche(s, "1").combo ? lus[i] : de[i] == null ? null : de[i]; });
  pwEcris(m, { lv: l.some((x) => x != null) ? l : null });
};
// Les mêmes hauteurs, vues de HANGAR : ce que tu as lu dans le jeu pour ce vaisseau (sa classe) dans ce mode
const lusDe = (classe) => { const x = (mem.get("power.lv", {}) || {})[classe]; return Array.isArray(x) ? { scm: { ref: x, lv: x } } : x || {}; };
export const pwEtat = (classe, m, n) => { const o = lusDe(classe)[m] || {}, bon = (l) => (l && l.length === n ? l : []); return { ref: bon(o.ref), lv: bon(o.lv) }; };
export const pwLu = (classe, m, n) => pwEtat(classe, m, n).lv;
// COLONNES, dans HANGAR : l'état de PAR DÉFAUT, pour chaque mode. cols : [{ max, de: sa place d'avant, v: { scm, nav }, mis }]. Les
// carrés du moment ne bougent que là où tu viens de donner un chiffre (mis)
export function pwNoteEtat(classe, n, cols) {
  const t = { ...lusDe(classe) };
  for (const m of ["scm", "nav"]) {
    const { lv } = pwEtat(classe, m, n);
    t[m] = { ref: cols.map((c) => c.v[m]), lv: cols.map((c) => (c.mis[m] || c.de == null || lv[c.de] == null ? c.v[m] : Math.min(c.max, lv[c.de]))) };
  }
  mem.set("power.lv", { ...(mem.get("power.lv", {}) || {}), [classe]: t }); bus.emit("mem", "power.lv");
}
export function pwNoteLu(classe, m, n, i, v) {
  const t = lusDe(classe), o = t[m] || {}, met = (l) => Array.from({ length: n }, (_, k) => (k === i ? v : l && l.length === n && l[k] != null ? l[k] : null));
  mem.set("power.lv", { ...(mem.get("power.lv", {}) || {}), [classe]: { ...t, [m]: { ...o, lv: met(o.lv), ...(o.ref ? { ref: met(o.ref) } : {}) } } });
  bus.emit("mem", "power.lv"); // COCKPIT le relit
}

let pwVu = "";
export function pwLevels(cfg) {
  const ship = shipKey() + "|", m = pwMode();
  if (pwVu !== ship + m) { const change = pwVu.startsWith(ship); pwVu = ship + m; if (change && (pwTout()[m] || {}).ref) pwDefaut(); }
  let lv = (pwTout()[m] || {}).lv || [];
  if (lv.length !== cfg.cols.length) lv = []; // notées avec d'autres colonnes
  return cfg.cols.map((c, i) => (lv[i] == null ? null : Math.max(0, Math.min(c.max, lv[i]))));
}
// Comme le jeu : ce qui reste, sur la puissance de la centrale. Inconnu tant que tout n'est pas recopié
export const pwReste = (cfg, l) => (cfg.total && l.every((x) => x != null) ? cfg.total - l.reduce((a, b) => a + b, 0) : null);
export const pwTexte = (cfg, l) => { const r = pwReste(cfg, l); return r == null ? "" : `${r} / ${cfg.total}`; };
// Ce que le jeu laisse au minimum : un carré aux armes et aux moteurs, la moitié de la colonne aux boucliers. Corrigé au doigt
// juste après MIN, le vrai chiffre est retenu pour ce vaisseau (c.min)
export const plancher = (c) => Math.min(c.max, c.min != null ? c.min : c.s === "shd" ? Math.ceil(c.max / 2) : c.s === "wpn" || c.s === "thr" ? 1 : 0);
// Les carrés d'une colonne, de haut en bas : [jusqu'où il monte, combien il vaut]. Ce que le jeu garde au minimum tient d'un bloc :
// aux boucliers du MOLE, le carré du bas vaut 2 et ne se retire pas à moitié
export const cases = (c) => { const m = SYS[c.s] && !sansTouche(SYS[c.s]) ? Math.max(1, plancher(c)) : 1; return Array.from({ length: Math.max(0, c.max - m + 1) }, (_, k) => [c.max - k, k === c.max - m ? m : 1]); };
export const bloc = (v) => (v > 1 ? ` style="--v:${v}"` : "");
// Ce que le jeu met d'habitude quand on allume, relevé sur un MOLE et un Nomad : le minimum partout, le plein pour l'air et le froid.
// Sert à proposer et à estimer, jamais montré comme lu dans le jeu
export const pwHabituel = (c, m) => (c.s === "life" || c.s === "cool" ? c.max : c.s === "qt" ? (m === "nav" ? c.max : 0) : c.s === "shd" && m === "nav" ? 0 : plancher(c));
// Ta répartition (HANGAR) → les appuis à faire, un par un : d'abord ce qui libère de la puissance. voulu : { wpn, thr, shd } pour le
// mode en cours. sur : repartir du minimum de chaque colonne, sans se fier au compte de Helm (au démarrage)
export function pwCoups(voulu, sur) {
  const cfg = pwCfg(), lv = pwLevels(cfg), bas = [], haut = [];
  cfg.cols.forEach((c, i) => {
    const s = SYS[c.s];
    if (!s || sansTouche(s) || voulu[c.s] == null || cfg.cols.findIndex((x) => x.s === c.s) !== i) return;
    const min = plancher(c), n = Math.max(min, Math.min(c.max, voulu[c.s])), x = sur || lv[i] == null ? null : lv[i] < min ? Math.max(0, min - 1) : lv[i], un = (d) => ({ i, s: c.s, n, max: c.max, d });
    if (x === n) return;
    let de = x;
    if (x == null || (n < x && x - n > 1 + n - min)) { bas.push(un("min")); de = min; } else for (let k = x; k > n; k--) bas.push(un("-1"));
    if (n > de) { if (n === c.max && n - de > 1) haut.push(un("max")); else for (let k = de; k < n; k++) haut.push(un("1")); }
  });
  return [...bas, ...haut];
}
// Une colonne ne monte que de ce qu'il reste à la centrale
export const pwSuite = (cfg, l, i, d) => {
  const c = cfg.cols[i], x = l[i], r = pwReste(cfg, l), bas = plancher(c), haut = r == null || x == null ? c.max : Math.min(c.max, x + Math.max(0, r));
  const n = d === "max" ? haut : d === "min" ? bas : x == null ? null : d === "1" ? (x < bas ? (haut >= bas ? bas : x) : Math.min(Math.max(haut, x), x + 1)) : Math.max(Math.min(x, bas), x - 1);
  return l.map((y, k) => (k === i ? n : y));
};
// Ce qu'il manque pour que RESTE soit juste, en toutes lettres
export const pwManque = (cfg, l) => [...(cfg.total ? [] : ["la puissance du power plant"]), ...cfg.cols.map((c, i) => (l[i] == null ? `${(SYS[c.s] || SYS.wpn).name} en ${pwMode().toUpperCase()}` : "")).filter(Boolean)];
export const pwSys = (cfg, i) => SYS[cfg.cols[i].s] || SYS.wpn;
// d : "1" plus, "-1" moins, "max" à fond, "min" au minimum (chacun = UN appui du raccourci du jeu)
export const pwKey = (s, d) => (d === "1" ? s.up : d === "-1" ? s.dn : d === "max" ? s.mx : s.mn);
// Dans le jeu, « à fond » et « au minimum » sont la touche plus ou moins gardée enfoncée : sans touche à eux, c'est elle qu'on tient
const TENU = 900;
export function pwTouche(s, d) {
  const S1 = (k) => (k && S("power." + k, "")) || "", simple = S1(d === "1" || d === "max" ? s.up : s.dn);
  if (d === "1" || d === "-1") return { combo: simple, ms: 60 };
  const c = S1(d === "max" ? s.mx : s.mn) || (s.mx ? simple : "");
  return { combo: c, ms: c && c === simple ? TENU : 60 };
}
// Quantum, radar, froid, vie… : le jeu n'a pas encore de touche. Dès qu'une touche est saisie ici, la colonne marche
export const sansTouche = (s) => !s.mx;
export const PAS_DE_TOUCHE = "Attention, pas de touche paramétrable dans le jeu pour cette action";
export async function pwEnvoie(s, d, el) {
  const { combo, ms } = pwTouche(s, d), nom = `${s.name} ${{ 1: "+", "-1": "−", max: "à fond", min: "au minimum" }[d]}`;
  if (!combo && sansTouche(s)) { toast(PAS_DE_TOUCHE, "warn"); bus.emit("sans-touche"); return false; }
  if (!(await sendKey("power." + (pwKey(s, d) || s.up), nom, el, { combo, ms }))) return false;
  const cfg = pwCfg(), l = pwLevels(cfg), i = cfg.cols.findIndex((c) => SYS[c.s] === s);
  if ((d === "1" || d === "max") && i >= 0 && pwReste(cfg, l) <= 0 && pwReste(cfg, l) != null && l[i] < cfg.cols[i].max) toast("Plus de puissance : baisse d'abord un autre système", "warn");
  return true;
}
// Un carré touché, ou le doigt qui glisse sur une colonne : elle va où est le doigt, un appui de touche après l'autre. En haut,
// « à fond » ; tout en bas, « au minimum » : une seule touche, gardée. Le doigt bouge en route : c'est la nouvelle place qui compte.
// tape : un vrai appui. « À fond » et « au minimum » partent alors même si Helm croit y être déjà, son compte n'est qu'estimé
let but = null, enRoute = false;
export function pwProchain(cfg, lv, { i, n, tape }) {
  const c = cfg.cols[i], x = lv[i], min = plancher(c), s = SYS[c.s] || SYS.wpn, tenue = !!pwTouche(s, "max").combo;
  if (!tenue) return x == null || x === n ? "" : x < n ? "1" : "-1";
  if (n >= c.max) return tape || x == null || c.max - x > 1 ? "max" : x < c.max ? "1" : "";
  if (n <= min) return tape || x == null || x - min > 1 ? "min" : x > min ? "-1" : "";
  if (x == null || x - n > 1 + n - min) return "min";
  return x > n ? "-1" : x < n ? "1" : "";
}
export async function pwVers(i, n, { tape = false, fait = () => {} } = {}) {
  but = { i, n, tape, fait };
  if (enRoute) return;
  enRoute = true;
  try {
    while (but) {
      const b = but, cfg = pwCfg(), lv = pwLevels(cfg), d = cfg.cols[b.i] ? pwProchain(cfg, lv, b) : "";
      if (!d) { if (but === b) but = null; continue; }
      if (!(await pwEnvoie(pwSys(cfg, b.i), d))) { but = null; break; }
      const apres = pwSuite(cfg, pwLevels(cfg), b.i, d), fige = apres[b.i] === lv[b.i];
      pwPose(apres); b.fait(b.i, d); b.tape = false;
      if (but === b && (d === "max" || fige)) but = null; // arrivée, ou plus de puissance à prendre
      await new Promise((r) => setTimeout(r, 110));
    }
  } finally { enRoute = false; }
}

// ------------------------------------------------------------------ touches clavier du jeu
// Commandes que la télémétrie ne propose pas : un appui = une touche. Sans touche réglée, le bouton reste grisé
// et dit où la régler.
const TENUES = { "combat.turretRecenter": 900, "foot.ranger": 900 }; // dans le jeu, la même touche fait autre chose en appui court
const MANQUE = { "mining.fire": "LASER : dans le jeu, donne d'abord une touche du clavier à « Fire Mining Laser ». Puis PRENDRE, dans Réglages › Touches" };
export async function sendKey(setting, label, el, { combo = S(setting, ""), ms = TENUES[setting] || 60 } = {}) {
  if (!combo) { toast(MANQUE[setting] || `« ${label} » : touche à régler dans Réglages › Touches (bouton PRENDRE ou crayon)`, "warn"); flash(el, "refused"); return false; }
  // Menu du jeu ouvert : la touche irait au menu, et les carrés d'énergie se décaleraient
  if (store.frame && store.frame.game && store.frame.game.menu_open) { toast(`« ${label} » : le menu du jeu est ouvert, ferme-le d'abord`, "warn"); flash(el, "refused"); return false; }
  const r = await H.keys.combo(combo, ms);
  if (r && (r.ok === false || r.error)) { toast((r.msg || r.error) || "échec", "warn"); return false; }
  if (r && r.demo) toast("Démo : rien n'est envoyé", "");
  flash(el, "sent", 240);
  return true;
}

// Atterrissage automatique du jeu : sa touche se garde enfoncée (N d'origine). Il se débrouille ensuite tout seul, ou refuse
// Le jeu ne répond pas : Helm regarde si le vaisseau descend. Relevé en jeu : il prend sous vingt mètres environ, au-dessus de
// l'aire. Deux refus à la bonne hauteur : ce vaisseau ne se pose sans doute pas seul, le bouton se grise (il reste touchable)
export const AUTOLAND_M = 20;
const seul = parVaisseau("autoland.sans");
export const sansAutoland = () => (seul.get() || 0) >= 2;
export async function autoland(el, { parti = () => {}, dit = (t) => toast(t, "warn") } = {}) {
  const v0 = store.frame && veh(store.frame), h0 = ralt(v0);
  if (isLanded(v0)) { dit("On est déjà posés."); return "pose"; }
  if (!(await sendKey("flight.autoland", "Autoland", el, { ms: 1200 }))) return "touche";
  parti();
  await new Promise((r) => setTimeout(r, 3000));
  const v = store.frame && veh(store.frame), h = ralt(v), vs = (v && v.flight && v.flight.instruments && v.flight.instruments.vertical_speed_indicator) || 0;
  console.log(`[autoland] ${h0 == null ? "?" : Math.round(h0)} m puis ${h == null ? "?" : Math.round(h)} m`);
  if (!v) return "";
  if (isLanded(v) || vs < -0.3 || (h0 != null && h != null && h0 - h > 0.5)) { if (seul.get()) seul.set(undefined); return "descend"; }
  if (h == null || h > AUTOLAND_M) { dit(`Descends sous ${AUTOLAND_M} mètres, au-dessus de l'aire, et recommence.`); return "haut"; }
  seul.set(Math.min(2, (seul.get() || 0) + 1));
  dit("Il ne se pose pas tout seul, à toi.");
  return "refuse";
}

// VITESSE LENTE : le jeu ralentit le vaisseau train sorti (« Automatic Precision Mode »). Il n'envoie pas l'état : allumé au
// départ, inversé à chaque appui. Doigt gardé dessus : corrige le voyant sans rien envoyer
const lente = { ship: "", on: true };
export function lenteOn() { const k = shipKey(); if (k !== "_" && k !== lente.ship) { lente.ship = k; lente.on = true; } return lente.on; }
export const trainRentre = () => { const v = store.frame && veh(store.frame), s = v && v.flight && v.flight.state; return !!s && deploy(s.gear) === "off"; };
export async function vitesseLente(el) {
  if (trainRentre()) { toast("VITESSE LENTE : ne joue que train sorti", "warn"); flash(el, "refused"); return; }
  if (!(await sendKey("combat.precision", "VITESSE LENTE", el))) return;
  lente.on = !lenteOn();
  toast(lente.on ? "Vitesse lente : le vaisseau ralentit tout seul, train sorti" : "Vitesse lente coupée : pleine vitesse, même train sorti", "");
}
// Demande d'atterrissage, étapes enchaînées (core/atterrissage.js) : l'état voulu, jamais l'inverse
export async function metLente(on) { if (lenteOn() === on) return true; if (!(await sendKey("combat.precision", "VITESSE LENTE"))) return false; lente.on = on; bus.emit("lente", on); return true; }
export function corrigeLente() { lente.on = !lenteOn(); toast(`Voyant corrigé : vitesse lente ${lente.on ? "allumée" : "éteinte"}. Rien n'est envoyé au jeu`, ""); }

// Groupes d'armes : le jeu s'arrête au dernier et ne dit pas combien il y en a. Un appui sans effet : c'était le dernier.
// Avec deux groupes, l'appui suivant envoie alors « précédent » : ça tourne en boucle, un appui = une touche. Oublié après trois
// minutes, ou le doigt gardé sur le bouton : tu as pu en ajouter un dans le jeu
const bout = new Map(), BOUT_MS = 180e3;
export const oublieGroupes = () => { bout.delete(shipKey()); toast("GROUPE SUIV. : le dernier groupe est oublié, le prochain appui va plus loin", ""); };
export async function groupe(sens, el) {
  const w = () => (store.frame && store.frame.weapons) || {}, k = shipKey(), avant = w().preset_index, dernier = bout.get(k), retour = sens > 0 && avant === 1 && !!dernier && dernier.n === 1 && performance.now() - dernier.t < BOUT_MS;
  if (/MISSILE$/.test((store.frame && store.frame.actor && store.frame.actor.state && store.frame.actor.state.operator_mode) || "")) { toast("En mode missiles, les groupes d'armes ne changent pas. Sors-en d'abord", "warn"); flash(el, "refused"); return; }
  if (!(await sendKey(sens < 0 || retour ? "combat.presetPrev" : "combat.presetNext", sens < 0 ? "GROUPE PRÉC." : "GROUPE SUIV.", el)) || sens < 0 || retour || avant == null) return;
  setTimeout(() => {
    const a = w().preset_index;
    if (a == null) return;
    if (a !== avant) { if (dernier && a > dernier.n) bout.delete(k); return; }
    bout.set(k, { n: a, t: performance.now() });
    toast(a === 0 ? "Un seul groupe d'armes sur ce vaisseau" : a === 1 ? "Dernier groupe : le prochain appui revient au premier" : `Groupe ${a + 1}, le dernier. Reviens avec GROUPE PRÉC.`, "");
  }, 900);
}

// ------------------------------------------------------------------ émotes
let sending = false;
export async function emote(cmd, el) {
  if (sending) return;
  sending = true;
  const r = await H.keys.chat(cmd);
  sending = false;
  if (r && r.ok === false) toast(r.msg || "Envoi impossible", "warn");
  else { bus.emit("emote", cmd); flash(el, "sent", 450); if (r && r.demo) toast(`Démo : « ${cmd} » non envoyé`, ""); }
}
// Cinq places fixes : une place vide reste vide, les autres ne bougent pas
export const places = () => Array.from({ length: 5 }, (_, i) => (S("social.favorites", []) || [])[i] || "");
export const favs = () => places().filter(Boolean);
