// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les réglages propres à chaque vaisseau (HANGAR › Réglages du vaisseau) : ta répartition d'énergie, les écrans de son cockpit et la
// page de COCKPIT à ouvrir. Le jeu ne garde rien par vaisseau, Helm le note : mémoire « hangar.depart » { [modèle]: {…} }.
// Son nom est à part (core/flotte.js) : deux vaisseaux du même modèle ont chacun le leur.
import { mem, bus, WEB } from "./util.js";
import { store, S } from "./store.js";
import { veh, aLaTourelle } from "../data/decks.js";
import { pwBase, pwShips } from "./vaisseau.js";
import { changes } from "./equip.js";
import { nomPilote } from "./flotte.js";

export const ECRANS_MAX = 10, LARGE = 5, HAUT = 3; // le jeu numérote dix écrans ; leur schéma a cinq places sur trois
export const PAGES_BORD = [["cruise", "FLIGHT"], ["energy", "POWER"], ["shields", "SHIELDS"], ["combat", "WEAPONS"], ["systems", "SYSTEMS"], ["quantum", "QUANTUM"], ["approach", "APPROACH"], ["scan", "SCAN"], ["mining", "MINING"], ["salvage", "SALVAGE"]];
// Les pages que le jeu sait mettre sur un écran du cockpit : [clé, nom, commande du jeu]. La touche de chacune : « mfd.p.<clé> »
export const PAGES_MFD = [["etat", "STATUS", "v_mfd_select_view_self_status_short"], ["cible", "TARGET", "v_mfd_select_view_target_status_short"], ["comms", "COMMUNICATIONS", "v_mfd_select_view_comms_short"],
  ["config", "CONFIGURATION", "v_mfd_select_view_configuration_short"], ["vol", "FLIGHT", "v_mfd_select_view_ifcs_short"], ["diag", "DIAGNOSTICS", "v_mfd_select_view_diagnostics_short"],
  ["ress", "RESOURCES", "v_mfd_select_view_resource_network_short"], ["scan", "SCAN", "v_mfd_select_view_scanning_short"]];
export const pageMfd = (k) => PAGES_MFD.find((p) => p[0] === k) || null;
export const choixEcran = (n) => `v_mfd_soft_select_mfd_${n}_short`;

// → { page, energie: { scm: { wpn, thr, shd }, nav: {…} }, ecrans: [{ n: numéro dans le jeu, x, y: sa place sur le schéma, page }] }
const tout = () => mem.get("hangar.depart", {}) || {};
export const propre = (m) => tout()[m] || null;
export const regle = (m) => { const r = tout()[m] || {}; return { page: r.page || "", energie: r.energie || {}, ecrans: (r.ecrans || []).filter((e) => e && e.n) }; };
const garde = (t) => { mem.set("hangar.depart", t); cours = regle(modele); }; // la mémoire ne prévient que les autres écrans
export function note(m, k, v) { const t = { ...tout() }; t[m] = { ...(t[m] || {}), [k]: v }; garde(t); }
export function efface(m) { const t = { ...tout() }; delete t[m]; garde(t); }
export function copie(de, vers) { const t = { ...tout() }; t[vers] = JSON.parse(JSON.stringify(t[de] || {})); garde(t); }

// Les écrans à régler à bord, dans l'ordre des numéros : [{ n, page }]. Sans page : on n'y touche pas
export const etapes = (r) => r.ecrans.map((e) => ({ n: e.n, page: pageMfd(e.page) })).filter((x) => x.page).sort((a, b) => a.n - b.n);
// Les touches du jeu qu'il faut pour ça → [[réglage de Helm, commande du jeu]], sans doublon
export function touchesPour(r) {
  const m = new Map();
  for (const e of etapes(r)) { m.set("mfd.e" + e.n, choixEcran(e.n)); m.set("mfd.p." + e.page[0], e.page[2]); }
  return [...m];
}
export const enDirect = (action) => !!store.actions.available && store.actions.set.has(action);
export const sansTouche = (r) => touchesPour(r).filter(([k, a]) => !enDirect(a) && !S(k, ""));

// Ses colonnes d'énergie et ses écrans, d'après la base publique et ton loadout. null : pas de fiche, ou pas de réseau
export async function energieDe(m) {
  if (WEB || !m || !window.helm.hangar.energie) return null;
  const r = await window.helm.hangar.energie(m, await changes(m, m).catch(() => [])).catch(() => null);
  return r && r.ok ? r : null;
}

// ------------------------------------------------------------------ le vaisseau que tu pilotes
export const pilote = (f) => { const v = f && veh(f), role = (f && f.actor && f.actor.state && f.actor.state.crew_role) || ""; return v && v.flight && !aLaTourelle(f) && (!role || /PILOT$/.test(role)) ? v : null; };
const cleDe = (v) => (v ? `${v.class_name || ""}|${v.name || ""}` : "");
let cle = "", modele = "", nom = "", cours = regle("");
export const ici = () => cours;
export const modeleIci = () => modele;
// « Blackmaw », ou "" : le nom que tu as donné au vaisseau où tu es
export const nomDe = (v) => (v && nom && cleDe(v) === cle ? nom : "");
export const nomAffiche = (v) => nomDe(v) || v.name || v.class_name;
const relisNom = (c = cle) => nomPilote(modele).then((n) => { if (c === cle) nom = n; }).catch(() => {});
const relisEnergie = (c = cle) => energieDe(modele).then((r) => {
  if (!r || c !== cle) return;
  pwBase.set({ total: r.total, cols: r.cols });
  const p = pwShips.get(); if (p && p.total === r.total && !p.pour) pwShips.set({ ...p, pour: r.total }); // recopié avant que Helm retienne pour quel power plant
}).catch(() => {});
bus.on("mem", (k) => { if (k === "hangar.depart") cours = regle(modele); });
bus.on("mem-ici", (k) => { if (k === "hangar.equip" && modele) relisEnergie(); }); // une pièce changée dans son loadout
bus.on("noms", () => { if (modele) relisNom(); });
bus.on("frame", (f) => {
  const v = pilote(f), c = cleDe(v);
  if (!c || c === cle) return; // descendu : le dernier vaisseau reste, il ne sert qu'à bord
  cle = c; modele = nom = ""; cours = regle("");
  if (WEB || !window.helm.hangar.pilote) return;
  window.helm.hangar.pilote(v.class_name || "", v.name || "").then((x) => { if (c !== cle || !x) return; modele = x.slug; cours = regle(modele); relisNom(c); relisEnergie(c); bus.emit("modele", modele); }).catch(() => {});
});
