// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Dérive des manettes : Helm regarde où s'arrête chaque axe une fois lâché, et s'il reste décalé quand tu le tiens.
// Lecture seule : rien n'est corrigé ni envoyé. Helm dit quelle zone morte mettre dans le jeu, c'est toi qui la règles.
// Toutes les manettes branchées et tous leurs axes y sont, réglés dans le jeu ou non. L'alerte en jeu ne regarde que le pilotage.
import { bus, mem, EN } from "./util.js";
import { S } from "./store.js";
import * as journal from "./journal.js";
import { AXES as RANG, motifDe } from "./manche.js";
import { NOMS } from "../data/binds-ordre.js";

const H = window.helm;
// Commandes qui doivent revenir à zéro toutes seules. « bout » : un seul sens (pédale), le repos est en bout de course
const SUIVI = {
  "spaceship_movement|v_pitch": "Tangage", "spaceship_movement|v_yaw": "Lacet", "spaceship_movement|v_roll": "Roulis",
  "spaceship_movement|v_strafe_vertical": "Strafe haut / bas", "spaceship_movement|v_strafe_lateral": "Strafe gauche / droite", "spaceship_movement|v_strafe_longitudinal": "Strafe avant / arrière",
  "spaceship_movement|v_strafe_forward": "*Avancer", "spaceship_movement|v_strafe_back": "*Reculer", "spaceship_movement|v_strafe_up": "*Monter", "spaceship_movement|v_strafe_down": "*Descendre",
  "spaceship_movement|v_strafe_left": "*Strafe à gauche", "spaceship_movement|v_strafe_right": "*Strafe à droite",
  "vehicle_driver|v_yaw": "Direction (véhicule)", "vehicle_driver|v_move": "Avancer / reculer (véhicule)", "vehicle_driver|v_move_forward": "*Avancer (véhicule)", "vehicle_driver|v_move_back": "*Reculer (véhicule)",
};
export const TYPES = {
  gd: "axe principal (gauche / droite)", aa: "axe principal (avant / arrière)", torsion: "torsion du manche", mini: "axe d'un petit stick", levier: "levier", pedale: "pédale", volant: "volant",
};
if (EN) Object.assign(TYPES, { levier: "lever", volant: "wheel" }); // ici, le mot est aussi le nom du type dans le code
// Commandes qui agissent dès que leur axe quitte le repos : à fond sans qu'on y touche, elles agissent sans arrêt
const GARDE = /space_brake|afterburner|boost/;
// Les options du jeu règlent la zone morte de 0.00 à 1.00, une ligne par axe et par joystick. Sans réglage, elle vaut 0.03
const ORIGINE = 0.03, LIGNES = { x: "X Axis", y: "Y Axis", z: "Z Axis", rotx: "X Rotation", roty: "Y Rotation", rotz: "Z Rotation", slider1: "Slider 1", slider2: "Slider 2" };
export const ligneJeu = (x) => `Deadzone Joystick ${LIGNES[x.axe]}`;
export const auJeu = (z) => (z / 100).toFixed(2);
const N20 = "zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf vingt".split(" "), DIZ = ["", "", "vingt", "trente", "quarante", "cinquante"];
const mots = (n) => (n <= 20 ? N20[n] : n >= 60 ? String(n) : DIZ[Math.floor(n / 10)] + (n % 10 ? (n % 10 === 1 ? " et un" : "-" + N20[n % 10]) : ""));
export const enMots = (z) => `zéro virgule ${z < 10 ? "zéro " : ""}${mots(z)}`; // 18 → « zéro virgule dix-huit »
const PAS = 100, LACHE = 15, MESURES = 10; // un relevé tous les 100 ms ; lâché = immobile 1,5 s ; les 10 derniers retours au repos

let liste = [], charge = false, tenir = null, essai = false;
const vus = new Set(); // déjà signalés depuis le démarrage de Helm

const appareil = (n) => { const s = String(n || ""); return /^left\b/i.test(s) ? "Manche gauche" : /^right\b/i.test(s) ? "Manche droit" : /mongoos|throttle/i.test(s) ? "Manette des gaz" : /wheel|racing/i.test(s) ? (/pedal/i.test(s) ? "Volant et pédales" : "Volant") : /pedal|rudder/i.test(s) ? "Pédales" : s || "Manette"; };
function typeDe(nom, axe) {
  if (/pedal|racing|rudder|wheel/i.test(nom)) return axe === "x" ? "volant" : "pedale";
  if (/mongoos|throttle/i.test(nom)) return axe === "x" || axe === "y" ? "mini" : "levier";
  return { x: "gd", y: "aa", z: "torsion", rotz: "torsion", rotx: "mini", roty: "mini" }[axe] || "levier";
}
const cleDe = (ids, axe) => `${ids.vendor}:${ids.product}|${axe}`;
// Gardées en mémoire, écrites au plus toutes les cinq secondes : en vol, un axe est lâché sans arrêt
let releves = null, ecrire = 0;
const mesures = () => (releves = releves || mem.get("axes.mesures", {}) || {});
const noter = (cle, f) => { const m = mesures(); m[cle] = f(m[cle] || { r: [], main: null }); ecrire = ecrire || setTimeout(() => { ecrire = 0; mem.set("axes.mesures", mesures()); }, 5000); bus.emit("axes"); };

// Le profil actif du jeu dit quel axe sert à quoi et quelle zone morte est déjà réglée
const neuf = () => ({ buf: [], pousse: false, v: null, dec: 0, sens: 0, fixe: 0 });
let profil = null; // le dernier profil lu : sert aussi aux axes découverts en les bougeant
function axeNeuf(ids, axe, brut) {
  const cle = cleDe(ids, axe), d = profil || { ids: {}, zones: {} }, dev = Object.keys(d.ids).find((k) => k.startsWith("js") && d.ids[k].vendor === ids.vendor && d.ids[k].product === ids.product);
  const regle = ((d.zones[ids.vendor + ":" + ids.product] || {})[axe] || {}).mort;
  brut = (dev && (d.devices || {})[dev]) || brut; // le navigateur la nomme autrement : une manette, un seul nom
  return { cle, ids, motif: motifDe(ids), brut, axe, rang: RANG[axe], appareil: appareil(brut), num: dev ? Number(dev.slice(2)) : 0, type: (mem.get("axes.types", {}) || {})[cle] || typeDe(brut, axe), roles: [], pilote: false, garde: false, bout: true, mort: regle ?? ORIGINE, origine: regle == null, avant: [], e: neuf() };
}
export async function relire() {
  charge = true;
  const d = await H.binds.axes().catch(() => null), par = new Map(), etats = new Map(liste.map((x) => [x.cle, x.e]));
  profil = d && d.ok ? d : null;
  if (profil) for (const a of d.axes) {
    const suivi = SUIVI[a.carte + "|" + a.action], ids = d.ids[a.dev]; if (!ids || !(a.axe in RANG)) continue;
    const cle = cleDe(ids, a.axe), nom = suivi || (NOMS.get(a.carte + "/" + a.action) || {}).fr || a.action.replace(/^v_/, "").replace(/_/g, " ");
    let x = par.get(cle);
    if (!x) par.set(cle, x = axeNeuf(ids, a.axe, d.devices[a.dev] || ""));
    if (!nom.startsWith("*")) x.bout = false;
    if (suivi) x.pilote = true;
    if (GARDE.test(a.action)) x.garde = true;
    if (suivi) x.roles.unshift(nom.replace("*", "")); else x.roles.push(nom.replace(/ \(axe\)$/, ""));
    // La même commande était sur un autre axe dans un profil que tu as exporté : utile à savoir
    for (const o of d.autres) for (const b of o.axes) if (suivi && b.carte === a.carte && b.action === a.action && b.axe !== a.axe) x.avant.push({ profil: o.nom, axe: b.axe });
  }
  // Les axes sans commande, déjà vus bouger : ils restent dans la liste
  for (const x of liste) if (!par.has(x.cle)) par.set(x.cle, axeNeuf(x.ids, x.axe, x.brut));
  liste = [...par.values()].map((x) => ({ ...x, bout: x.pilote && x.bout, e: etats.get(x.cle) || x.e }));
  bus.emit("axes");
  return liste;
}
// Un axe que le jeu n'utilise pas : le navigateur ne dit pas s'il existe vraiment, il apparaît donc dès qu'on le bouge
const premiers = new Map(), connus = new Set(mem.get("axes.connus", []) || []);
const idsDe = (id) => { const m = /vendor:\s*([0-9a-f]+)\b.*product:\s*([0-9a-f]+)\b/i.exec(id); return m ? { vendor: m[1].toLowerCase(), product: m[2].toLowerCase() } : null; };
function decouvre(L) {
  let plus = false;
  for (const g of L) {
    const ids = idsDe(g.id); if (!ids) continue;
    for (const [axe, rang] of Object.entries(RANG)) {
      const v = g.axes[rang], cle = cleDe(ids, axe); if (v == null || !Number.isFinite(v) || liste.some((x) => x.cle === cle)) continue;
      if (!premiers.has(cle)) premiers.set(cle, v);
      if (!connus.has(cle) && Math.abs(v - premiers.get(cle)) < 0.05) continue;
      if (!connus.has(cle)) { connus.add(cle); mem.set("axes.connus", [...connus]); }
      liste.push({ ...axeNeuf(ids, axe, g.id.replace(/\s*\(.*$/, "").trim()), bout: false }); plus = true;
    }
  }
  if (plus) bus.emit("axes");
}
export function choisirType(cle, t) { const o = mem.get("axes.types", {}) || {}; o[cle] = t; mem.set("axes.types", o); const x = liste.find((y) => y.cle === cle); if (x) x.type = t; bus.emit("axes"); }
export function effacer() { releves = {}; mem.set("axes.mesures", {}); vus.clear(); for (const x of liste) x.e = neuf(); bus.emit("axes"); }

const pads = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((g) => g && g.connected);
const trouve = (L, x) => L.find((g) => x.motif.test(g.id));
// Écart au repos attendu : le centre, ou le bout de course pour une pédale
const ecart = (x, v) => (x.bout && Math.abs(v) > 0.5 ? v - Math.sign(v) : v);

// Ce qu'il faut mettre dans le jeu, d'après les mesures : le pire retour au repos (ou le décalage en main), plus un point de marge
// etat : « mesurer », « ok », « regle », « zone », « levier » (reste où on le met : rien à régler), « fond » (à fond sans qu'on y touche),
// « libre » (aucune commande du jeu dessus : pas de zone morte à régler)
export function avis(x) {
  const m = mesures()[x.cle] || { r: [], main: null }, n = m.r.length, saute = m.saute || 0, levier = x.type === "levier" && !x.pilote;
  const repos = n ? Math.max(...m.r.map(Math.abs)) : 0, main = m.main || 0, besoin = Math.max(levier ? 0 : repos, levier ? 0 : main, saute);
  const zone = besoin < 0.005 ? 0 : Math.max(2, Math.ceil(besoin * 100 + 1)), mort = Math.round(x.mort * 1000) / 10;
  const fond = x.garde && x.e.v != null && x.e.v > 0.9 && x.e.fixe > 30; // trois secondes à fond sans bouger
  return { n, repos, main: m.main, saute, ampleur: m.ampleur || 0, zone, mort, etat: fond ? "fond" : !x.roles.length ? "libre" : levier && !zone ? "levier" : n < 3 && !zone ? "mesurer" : !zone ? "ok" : mort >= zone ? "regle" : "zone", gros: zone > 10 };
}
// Par manette, dans l'ordre des joysticks du jeu ; dedans, les commandes dans l'ordre ci-dessus, puis les axes libres
const ORDRE = Object.values(SUIVI).map((n) => n.replace("*", "")), rangRole = (x) => { const i = ORDRE.indexOf(x.roles[0]); return i >= 0 ? i : x.roles.length ? 50 : 60 + x.rang; };
export const axes = () => liste.map((x) => ({ ...x, vu: x.e.v != null, avis: avis(x) })).sort((a, b) => (a.num || 99) - (b.num || 99) || a.appareil.localeCompare(b.appareil) || rangRole(a) - rangRole(b));
export const enTest = (on) => { essai = !!on; if (!on) { clearTimeout(finMain); clearTimeout(finRepos); tenir = calme = null; } }; // pendant le test, les alertes se taisent ; arrêté, la mesure en cours est jetée
export const direct = () => liste.map((x) => ({ cle: x.cle, v: x.e.v == null ? null : ecart(x, x.e.v), brut: x.e.v }));
const pc = (v) => (Math.abs(v) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " %";
export { pc };

function prevenir(x, valeur, comment) {
  if (essai || !x.pilote || vus.has(x.cle) || S("axes.alerte", true) === false) return;
  const z = Math.max(2, Math.ceil(valeur * 100 + 1)), role = x.roles[0].toLowerCase().replace(" / ", " "), ou = `${x.appareil}, ${TYPES[x.type]}`;
  vus.add(x.cle);
  journal.add(`${x.roles[0]} (${ou}) : ${pc(valeur)} ${comment}. À régler dans le jeu : « ${ligneJeu(x)} »${x.num ? ` du Joystick ${x.num}` : ""}, ${auJeu(z)}`, "warn", { ico: "gauge" });
  bus.emit("axe-derive", `Ton ${role} dérive, sur ${x.appareil.toLowerCase().replace(/^manche/, "le manche").replace(/^manette/, "la manette").replace(/^pédales/, "les pédales").replace(/^volant et pédales/, "le volant et les pédales").replace(/^volant/, "le volant")}. Dans le jeu, mets sa zone morte à ${enMots(z)}.`);
}

function tic() {
  if (document.hidden || !charge) return;
  const L = pads(); if (!L.length) { for (const x of liste) x.e.v = null; return; }
  decouvre(L);
  const parTemps = tenir && Date.now() >= tenir.de, auRepos = calme && Date.now() >= calme.de;
  for (const x of liste) {
    const g = trouve(L, x), v = g ? g.axes[x.rang] : null, e = x.e;
    if (v == null || !Number.isFinite(v)) { e.v = null; continue; }
    e.fixe = e.v != null && Math.abs(v - e.v) < 0.003 ? e.fixe + 1 : 0;
    e.v = v; e.buf.push(v); if (e.buf.length > LACHE) e.buf.shift();
    if (auRepos) (calme.rel[x.cle] = calme.rel[x.cle] || []).push(v);
    const d = ecart(x, v), min = Math.min(...e.buf), max = Math.max(...e.buf), jeu = max - min;
    if (Math.abs(d) > 0.25) e.pousse = true;
    if (parTemps) (tenir.rel[x.cle] = tenir.rel[x.cle] || []).push(Math.abs(d));
    if (e.buf.length < LACHE || Math.abs(d) > 0.2) { continue; }
    // Lâché : l'axe a été poussé, puis il ne bouge plus du tout
    if (e.pousse && jeu < 0.003 && (x.pilote || x.type !== "levier")) {
      e.pousse = false; noter(x.cle, (m) => ({ ...m, r: [...m.r, Math.round(d * 1e4) / 1e4].slice(-MESURES), at: Date.now() }));
      const r = mesures()[x.cle].r.slice(-5).filter((q) => Math.abs(q) > x.mort + 0.01);
      if (r.length >= 3) prevenir(x, Math.max(...r.map(Math.abs)), "une fois lâché");
    }
    // Tenu presque immobile mais décalé, toujours du même côté : au bout d'une minute, ce n'est plus un geste
    if (!x.bout && x.type !== "levier" && jeu < 0.03 && Math.abs(d) > x.mort + 0.01) {
      const s = Math.sign(d); if (s !== e.sens) { e.sens = s; e.dec = Math.max(0, e.dec - 5); }
      e.dec += PAS / 1000; if (e.dec > 60) { e.dec = 0; if (!/avant|forward/i.test(x.roles[0])) prevenir(x, Math.abs(d), "en permanence quand tu le tiens"); }
    } else if (Math.abs(d) <= x.mort + 0.005) e.dec = Math.max(0, e.dec - PAS / 2000);
  }
}
// Première partie du test : personne ne touche à rien. Un axe qui bouge quand même est instable : son ampleur est notée, et le
// pire écart donne la zone morte qui le couvre. Sans ça, il ne s'arrête jamais de trembler et n'aurait jamais de mesure.
let calme = null, finRepos = 0;
export function mesurerRepos(secondes = 5) {
  clearTimeout(finRepos);
  const t = calme = { de: Date.now() + 1000, rel: {} };
  return new Promise((ok) => finRepos = setTimeout(() => {
    calme = null; let n = 0;
    for (const x of liste) {
      const l = t.rel[x.cle]; if (!l || l.length < 20) continue;
      const min = Math.min(...l), max = Math.max(...l), pire = Math.max(...l.map((v) => Math.abs(ecart(x, v))));
      const bouge = max - min > 0.015 && l.filter((v, i) => i && Math.abs(v - l[i - 1]) > 0.004).length >= 3; // une main qui frôle le manche une fois ne compte pas
      if (bouge) n++;
      noter(x.cle, (m) => ({ ...m, saute: bouge ? Math.round((pire > 0.6 ? max - min : pire) * 1e4) / 1e4 : 0, ampleur: bouge ? Math.round((max - min) * 1e4) / 1e4 : 0, at: Date.now() }));
    }
    ok(n);
  }, secondes * 1000 + 1000));
}
// Dernière partie du test : les mains posées, sans bouger, pendant quelques secondes.
// Relancée avant la fin, seule la dernière mesure compte (la promesse de l'ancienne reste sans réponse)
let finMain = 0;
export function mesurerMain(secondes = 8) {
  clearTimeout(finMain);
  const t = tenir = { de: Date.now() + 1000, rel: {} };
  return new Promise((ok) => finMain = setTimeout(() => {
    tenir = null;
    for (const [cle, l] of Object.entries(t.rel)) { l.sort((a, b) => a - b); const v = l[Math.min(l.length - 1, Math.floor(l.length * 0.95))]; if (l.length > 20 && v < 0.25) noter(cle, (m) => ({ ...m, main: Math.round(v * 1e4) / 1e4, at: Date.now() })); }
    ok(Object.keys(t.rel).length);
  }, secondes * 1000 + 1000));
}
export function initAxes() {
  if (!H || !H.binds || !H.binds.axes) return;
  H.binds.onChanged(() => { if (charge) relire(); });
  relire(); setInterval(tic, PAS);
}
