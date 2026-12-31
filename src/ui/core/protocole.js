// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le protocole de démarrage : un bandeau au-dessus de l'écran. Il sert à trois choses, avec la même liste de points :
//   au démarrage du vaisseau, chaque système passe au vert quand LE JEU le confirme, puis Helm range ses propres écrans ;
//   ensuite, ta répartition d'énergie puis les écrans du cockpit, si tu les as réglés : un appui, une touche du jeu ;
//   « Iris, on est bon pour décoller ? » : tous les points, et ce qui bloque.
// Helm n'envoie rien tout seul : FLIGHT READY vient de toi, et chaque pas de l'énergie ou des écrans demande ton appui. Étapes
// enchaînées (core/suite.js, réglage coupé d'origine) : ton ordre lance tout, le bandeau montre chaque étape et un bouton ARRÊTER.
import { esc, bus, mem, WEB } from "./util.js";
import { icon } from "./icons.js";
import { onTap } from "./touch.js";
import { store, S } from "./store.js";
import { veh, deploy } from "../data/decks.js";
import { SY4, SYS, allOn, sendKey, isLanded, pwMode, pwCfg, pwLevels, pwPose, pwSuite, pwCoups, pwEnvoie } from "./vaisseau.js";
import { toast } from "./ui.js";
import { enchaine, lance, arrete, dort } from "./suite.js";
import { fire } from "./game.js";
import { brakeOn } from "./frein.js";
import { jaugesFiables } from "./depart.js";
import { ici, etapes, pilote, enDirect, choixEcran } from "./regle-vaisseau.js";

const pc = (x) => Math.round(x * 100), now = () => performance.now();

// ------------------------------------------------------------------ boucliers qui remontent : pas une panne, il suffit d'attendre
const niveaux = []; // [heure, niveau] des dix dernières secondes, une mesure par seconde
bus.on("frame", (f) => {
  const v = f && veh(f), n = v && v.shields ? v.shields.level : null, d = niveaux[niveaux.length - 1];
  if (n == null) { niveaux.length = 0; return; }
  if (d && now() - d[0] < 1000) return;
  niveaux.push([now(), n]);
  while (niveaux.length > 10) niveaux.shift();
});
export const chargent = (v) => !!v && !!v.shields && v.shields.level != null && v.shields.level < 0.95 && niveaux.length > 1 && v.shields.level - Math.min(...niveaux.slice(-4).map((x) => x[1])) > 0.004;

// ------------------------------------------------------------------ les points à vérifier, le vaisseau puis toi
// → [{ id, nom, e: "ok" | "cours" | "non", v: chiffre, dit: phrase }], null hors d'un vaisseau. Le jeu ne donne ni les missiles,
// ni les munitions, ni la cargaison.
const VOYANTS = { pwr: "alimentation", wpn: "armes", thr: "propulseurs", shld: "boucliers", cool: "refroidissement", qdrv: "moteur quantique", radr: "radar" };
export function points(f = store.frame, vous = false) {
  const v = f && veh(f);
  if (!v || !v.flight) return null;
  const P = [], p = v.power || {}, ins = v.flight.instruments || {}, an = v.annunciators || {}, allume = p.powerplants !== false;
  const pt = (id, nom, bon, dit, val = "") => P.push({ id, nom, e: bon === true ? "ok" : bon === "cours" ? "cours" : "non", v: val, dit });
  pt("pwr", "POWER PLANT", allume, "Le vaisseau est éteint.");
  if (allume) {
    const n = v.shields ? v.shields.level : null, nav = /NAVIGATION/.test((v.master_mode && v.master_mode.mode) || "");
    pt("thr", "MOTEURS", p.engines !== false, "Les moteurs sont coupés.");
    if (p.shield_generators === false) pt("shld", "BOUCLIERS", false, "Les boucliers sont coupés.");
    else if (chargent(v)) pt("shld", "BOUCLIERS", "cours", `Les boucliers se chargent encore : ${pc(n)} pour cent.`, pc(n) + " %");
    else pt("shld", "BOUCLIERS", n == null || n >= 0.9 || nav, `Les boucliers sont à ${pc(n)} pour cent.`, n == null ? "" : pc(n) + " %");
  }
  const pose = isLanded(v), train = deploy(v.flight.state && v.flight.state.gear);
  pt("frein", "FREIN", !brakeOn(), "Le frein à main est serré.");
  if (v.doors) pt("portes", "PORTES", !/OPENED/.test(v.doors.open_state || ""), "Les portes sont ouvertes.");
  if (!pose && train === "on") pt("train", "TRAIN", false, "Le train est encore sorti.");
  if (v.health != null) pt("coque", "COQUE", v.health >= 0.7, `La coque est à ${pc(v.health)} pour cent.`, pc(v.health) + " %");
  if (jaugesFiables(v)) {
    if (ins.hydrogen_fuel != null) pt("h2", "HYDROGÈNE", ins.hydrogen_fuel * 100 >= Math.max(25, S("fuel.h2", 15)), `Hydrogène à ${pc(ins.hydrogen_fuel)} pour cent.`, pc(ins.hydrogen_fuel) + " %");
    if (ins.quantum_fuel != null) pt("qt", "QUANTUM", ins.quantum_fuel * 100 >= Math.max(30, S("fuel.qt", 20)), `Carburant quantique à ${pc(ins.quantum_fuel)} pour cent.`, pc(ins.quantum_fuel) + " %");
  }
  if (allume) for (const [k, n] of Object.entries(VOYANTS)) if (/MAJOR/.test(an[k] || "") && !(k === "shld" && P.some((x) => x.id === "shld" && x.e !== "ok"))) pt("an-" + k, n.toUpperCase(), false, `Voyant d'alerte : ${n}.`);
  if (allume) pt("wpn", "ARMES", p.weapons !== false, "Les armes sont hors tension.");
  const cm = (f.weapons && f.weapons.countermeasures) || [];
  if (cm.length) pt("cm", "DECOYS", !cm.every((c) => !c.amount), vous ? "Vous n'avez plus de leurres." : "Tu n'as plus de leurres.");
  // Et toi
  const vit = (f.actor && f.actor.vitals) || {}, part = (g) => (g && g.max > 0 ? g.current / g.max : 1);
  const ivre = (vit.intoxication_level || 0) >= 2, blesse = part(vit.health) < 0.6, faim = part(vit.hunger) < 0.25, soif = part(vit.thirst) < 0.25;
  if (blesse) pt("sante", "SANTÉ", false, vous ? "Vous êtes blessé." : "Tu es blessé.", pc(part(vit.health)) + " %");
  if (faim || soif) pt("vivres", faim && soif ? "FAIM ET SOIF" : faim ? "FAIM" : "SOIF", false, `${vous ? "Vous avez" : "Tu as"} ${faim && soif ? "faim et soif" : faim ? "faim" : "soif"}.`);
  if (ivre) P.unshift({ id: "ivre", nom: "PILOTE", e: "non", v: "", dit: vous ? "Vous n'êtes pas en état de piloter." : "Tu n'es pas en état de piloter." });
  else if (!blesse && !faim && !soif) pt("toi", "PILOTE", true, "");
  return P;
}
export const defauts = (P) => P.filter((x) => x.e !== "ok").map((x) => x.dit);

// ------------------------------------------------------------------ le bandeau
let el = null, seq = null; // seq : { quoi: "demarrage" | "controle" | "energie" | "ecrans" | "suite" | "offre", t, vus, fini, l, i, page, auto }
let etat = { cle: "", on: null };
const DUREE = { demarrage: 90000, controle: 45000, energie: 120000, ecrans: 180000, suite: 120000, offre: 60000 };
function appui(b) {
  const d = b.dataset.d, s = seq;
  if (d === "x") return ferme();
  if (!s) return;
  if (d === "stop") return arrete();
  if (s.quoi === "offre") { ferme(); return d === "go" ? s.fait() : s.sinon && s.sinon(); }
  if (s.quoi === "energie") return coup(b);
  return d === "passe" ? suivant() : ecran(b);
}
function dessine(html, cls) {
  if (!el) {
    el = document.createElement("div");
    el.id = "demarre"; el.setAttribute("role", "status");
    document.body.append(el);
    onTap(el, "[data-d]", appui);
  }
  if (el._h !== html) { el._h = html; el.innerHTML = html + `<button class="dm-x" data-d="x" aria-label="Fermer">${icon("close")}</button>`; }
  el.className = "on " + cls;
  document.body.classList.add("demarre-on"); // les notifications passent dessous
}
export function ferme() {
  if (seq && seq.quoi === "suite" && !seq.fini) arrete();
  seq = null;
  if (el) el.className = "";
  document.body.classList.remove("demarre-on");
}
const point = (x) => `<span class="${x.e}"><i></i>${esc(x.nom)}${x.v && x.e !== "ok" ? `<b class="num">${x.v}</b>` : ""}</span>`;

// Au démarrage : les quatre systèmes que le jeu allume. Boucliers : verts une fois chargés
function systemes(v) {
  const p = v.power || {}, n = v.shields ? v.shields.level : null, nav = /NAVIGATION/.test((v.master_mode && v.master_mode.mode) || "");
  return SY4.map(([nom, , champ, , id]) => {
    const on = p[champ] !== false, monte = on && id === "shld" && n != null && n < 0.95 && !nav && (now() - seq.t < 4000 || chargent(v));
    return { id, nom, e: !on ? "non" : monte ? "cours" : "ok", v: monte ? pc(n) + " %" : "" };
  });
}
function suit(f) {
  const v = pilote(f), p = v && v.power;
  if (!v || !p) { etat = { cle: "", on: null }; if (seq) ferme(); return; }
  const cle = v.class_name || v.name || "", on = p.powerplants !== false;
  if (cle !== etat.cle) { etat = { cle, on: null }; if (seq) ferme(); }
  const auto = seq && seq.auto && now() - seq.t < 8000; // ton ordre est parti, le vaisseau s'allume
  if (on && etat.on === false && !auto) seq = { quoi: "demarrage", t: now(), vus: new Set(), fini: 0 };
  else if (!on && seq && seq.quoi !== "controle" && !auto) ferme();
  etat.on = on;
  if (!seq) return;
  if (now() - seq.t > DUREE[seq.quoi]) return ferme();
  if (seq.quoi === "suite" || seq.quoi === "offre") return seq.fini && now() - seq.fini > seq.reste ? ferme() : undefined;
  if (seq.quoi === "demarrage") demarrage(v); else if (seq.quoi === "controle") controleSuit(f); else if (seq.quoi === "energie") dessineEnergie(); else dessineEcran();
}
// Une suite d'étapes en cours : laquelle, et de quoi tout arrêter
bus.on("suite", (m) => {
  const bien = m.fin === "fait", saute = m.sautees.length ? `<small>SAUTÉ : ${esc(m.sautees.join(", "))}</small>` : "";
  if (!m.fin) {
    seq = { quoi: "suite", t: now(), fini: 0 };
    dessine(`<b class="dm-t">${esc(m.titre)}</b><div class="dm-e"><b>${esc(m.a)}</b><small>ÉTAPE ${m.i + 1} SUR ${m.pas.length}</small></div><button class="dm-go dm-stop" data-d="stop">ARRÊTER</button>`, "ecr");
  } else if (seq && seq.quoi === "suite") {
    seq.fini = now(); seq.reste = bien && !saute ? 2000 : 7000;
    dessine(`<b class="dm-t">${esc(m.titre)}</b>${bien ? (saute ? `<div class="dm-e">${saute}</div>` : "") : `<div class="dm-e"><b>${esc(m.a)}</b>${m.fin === "arret" ? "" : "<small>PAS PASSÉ, LA SUITE EST ANNULÉE</small>"}</div>`}<span class="pill ${bien ? "ok" : "warn"}">${bien ? "C'EST RÉGLÉ" : "ARRÊTÉ"}</span>`, bien && !saute ? "" : "ecr");
  }
});
// Une étape que Helm te propose : un appui et elle part, sinon rien
export function propose(titre, texte, bouton, fait, { sinon = null, autre = "", petit = "" } = {}) {
  seq = { quoi: "offre", t: now(), fait, sinon };
  dessine(`<b class="dm-t">${esc(titre)}</b><div class="dm-e"><b>${esc(texte)}</b>${petit ? `<small>${esc(petit)}</small>` : ""}</div><button class="dm-go" data-d="go">${esc(bouton)}</button>${autre ? `<button class="dm-p" data-d="passe">${esc(autre)}</button>` : ""}`, "ecr");
}
bus.on("sol-fini", () => { if (seq && seq.quoi === "offre") ferme(); }); // répondu à Iris
function demarrage(v) {
  const l = systemes(v), tous = l.every((x) => x.e === "ok"), r = ici();
  if (!seq.fini) for (const x of l) if (x.e === "ok" && !seq.vus.has(x.id)) { seq.vus.add(x.id); if (S("demarrage.annonces", true)) bus.emit("demarrage-dit", x.id); }
  if (tous && !seq.fini) { seq.fini = now(); fini(r); }
  if (seq.auto && !seq.fini && now() - seq.t > 25000) { ferme(); return toast("Tout n'est pas en ligne : le démarrage s'arrête là", "warn"); }
  dessine(`<b class="dm-t">DÉMARRAGE</b><div class="dm-pts">${l.map(point).join("")}</div><span class="pill ${seq.fini ? "ok" : "warn"}">${seq.fini ? "PRÊT" : "EN COURS"}</span>`, "");
  if (!seq.fini || now() - seq.fini < (seq.auto ? 700 : 2500)) return;
  if (seq.auto) { const moi = seq; seq = null; toi = -1e9; if (moi.passe) return ferme(); return toutRegler().then((m) => { if (!m) ferme(); if (!m || m.fin === "fait") bus.emit("demarrage-dit", "fini"); }); }
  // FLIGHT READY vient de toi, au doigt dans Helm ou à la voix : la suite part, ton énergie pour le mode où tu es, tes écrans, puis le
  // chat. Sans les étapes enchaînées, le chat seulement. Allumé depuis le jeu : rien ne part, le bandeau propose
  const mien = toi > seq.t - 20000 && !seq.passe;
  toi = -1e9;
  if (mien && enchaine("demarrage") && reglages(true).length) { seq = null; return toutRegler().then((m) => { if (!m) ferme(); }); }
  const c = mien ? pasChat() : [];
  if (!c.length) return tesReglages();
  seq = null;
  return lance("CHAT DU JEU", c).then((m) => { if (m.fin === "fait") tesReglages(true); });
}
// Démarré à la main : le reste ne s'enchaîne pas tout seul. Le réglage est mis, un bouton propose de tout faire
function tesReglages(garde = false) {
  const c = enchaine("demarrage") ? ceQuiPart(reglages(true)) : {};
  if (c.texte) return propose("DÉMARRAGE", c.texte, "TOUT RÉGLER", toutRegler, { sinon: () => suite(true), autre: "PAS À PAS", petit: c.petit });
  if (!suite(true) && !garde) ferme();
}

// Le chat du jeu, masqué à la fin de ton démarrage. La même touche l'affiche et le masque, et le jeu ne dit pas où il en est : une
// seule fois par connexion (jusqu'au retour au menu du jeu, ou à un autre serveur). Dans le doute, Helm n'y touche pas
let toi = -1e9; // ton dernier FLIGHT READY passé par Helm
bus.on("fired", (a) => { if (a === "v_flightready") toi = now(); });
bus.on("frame", (f) => { if (f && f.game && f.game.state === "GAME_STATE_FRONT_END" && mem.get("chat.masque", null)) mem.set("chat.masque", null); });
const serveur = () => { const g = store.frame && store.frame.game; return (g && g.debug && g.debug.shard_id) || ""; };
function dejaMasque() {
  const c = mem.get("chat.masque", null), s = serveur();
  return !!c && Date.now() - c.at < 12 * 3600000 && !(c.s && s && c.s !== s);
}
function pasChat() {
  if (!enchaine("chat") || !S("social.showKey", "") || dejaMasque()) return [];
  return [{ nom: "CHAT MASQUÉ", libre: true, utile: () => !dejaMasque(), fait: async () => {
    if (!(await sendKey("social.showKey", "Masquer le chat"))) return false;
    mem.set("chat.masque", { s: serveur(), at: Date.now() });
    return true;
  } }];
}
// Ton énergie, depuis le minimum de chaque colonne, puis les écrans du cockpit. Un écran sans touche est sauté, choix et page compris
function reglages(seulEnergie) {
  const m = pwMode(), r = ici();
  const pas = pwCoups(r.energie[m] || {}, true).map((x) => ({ quoi: `${SYS[x.s].name.toLowerCase()} ${x.n}`, nom: `${SYS[x.s].name} ${FAIT[x.d]}`, apres: 110, utile: () => pwMode() === m, fait: async () => {
    if (!(await pwEnvoie(SYS[x.s], x.d))) return false;
    const cfg = pwCfg(); pwPose(pwSuite(cfg, pwLevels(cfg), x.i, x.d)); bus.emit("energie-suite");
    return true;
  } }));
  if (seulEnergie === "energie") return pas;
  for (const e of etapes(r)) {
    const c = [choixEcran(e.n), "mfd.e" + e.n, "Écran " + e.n], p = [e.page[2], "mfd.p." + e.page[0], "Page " + e.page[1]], sans = [c, p].some(([a, k]) => !enDirect(a) && !S(k, ""));
    pas.push({ ecran: e.n, sans, nom: `ÉCRAN ${e.n} : ${e.page[1]}`, libre: sans, apres: 350, fait: async (vit) => { if (sans || !(await envoie(...c, null, "suite"))) return false; await dort(350); return vit() && envoie(...p, null, "suite"); } });
  }
  return pas;
}
// Ce qui va être réglé, et rien d'autre : « Armes 1 · écrans 1 et 3 ». Un écran sans touche ne partira pas : dit à part
const et = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}` : l.join("")), ecr = (l) => (l.length ? `écran${l.length > 1 ? "s" : ""} ${et(l.map((p) => p.ecran))}` : "");
function ceQuiPart(l) {
  const e = [...new Set(l.filter((p) => p.quoi).map((p) => p.quoi))], ok = ecr(l.filter((p) => p.ecran && !p.sans)), ko = ecr(l.filter((p) => p.ecran && p.sans));
  const t = [e.length > 3 ? `énergie, ${e.length} colonnes` : e.join(" · "), ok].filter(Boolean).join(" · ");
  return { texte: t.charAt(0).toUpperCase() + t.slice(1), petit: ko ? `${ko} : touches à régler dans HANGAR`.toUpperCase() : "" };
}
export const toutRegler = async () => { const l = [...reglages(), ...pasChat()]; return l.length && pilote(store.frame) ? lance("TON VAISSEAU", l) : null; };
const regleEnergie = async () => { const l = reglages("energie"); return l.length && pilote(store.frame) ? lance("TON ÉNERGIE", l) : null; };
// MON RÉGLAGE, au doigt dans COCKPIT ou « Iris, mets mon réglage » : ta répartition pour le mode où tu es. Étapes enchaînées, elle part
// d'une traite ; sinon le bandeau te guide. → "suite", "guide", "deja", "vide" (rien de choisi dans HANGAR) ou "bord" (pas aux commandes)
export function monReglage() {
  if (!pilote(store.frame)) return "bord";
  if (!Object.values(ici().energie[pwMode()] || {}).some((n) => n != null)) return "vide";
  if (enchaine("demarrage")) { regleEnergie(); return "suite"; }
  return energie() ? "guide" : "deja";
}
// « Iris, lance le protocole de démarrage », étapes enchaînées : FLIGHT READY si besoin, puis tes réglages dès que le jeu confirme les
// quatre systèmes. → { ok, allume: déjà en route, energie, ecrans } ce qui va suivre ; null : pas aux commandes
export async function toutLancer() {
  const v = pilote(store.frame);
  if (!v || !v.power) return null;
  const allume = allOn(v.power), r = { ok: true, allume, energie: reglages("energie").length > 0, ecrans: reglages().some((p) => p.ecran && !p.sans) };
  if (allume) { if (r.energie || r.ecrans) toutRegler().then((m) => m && m.fin === "fait" && bus.emit("demarrage-dit", "fini")); return r; }
  const moi = seq = { quoi: "demarrage", auto: true, t: now(), vus: new Set(), fini: 0 };
  const x = await fire({ action: "v_flightready", label: "FLIGHT READY", via: "voix" });
  if (!x || x.status !== "OK") { r.ok = false; if (seq === moi) ferme(); }
  return r;
}
// « Iris, stop » : la suite s'arrête, et ce qui attendait la mise en route ne partira pas
export function stoppe() { arrete(); if (seq && seq.quoi === "demarrage") seq.passe = true; }
// Ce que tu as réglé pour ce vaisseau : l'énergie, puis les écrans. Faux : rien à faire
const suite = (sur) => energie(sur, true) || ecrans();
// Tout est en ligne : Helm range ses propres écrans. Rien ne part au jeu
function fini(r) {
  console.log(`[démarrage] prêt en ${((now() - seq.t) / 1000).toFixed(1)} s`);
  if (!seq.auto) bus.emit("demarrage-dit", "fini"); // étapes enchaînées : dit à la toute fin
  if (r.page) { store.bordManualAt = now(); bus.emit("go", { id: "bord", view: r.page }); }
  if (S("demarrage.radio") === true) bus.emit("demarrage-radio");
}

// ------------------------------------------------------------------ ta répartition d'énergie, guidée : un appui = une touche du jeu
// sur : repartir du minimum de chaque colonne (au démarrage, Helm ne sait pas où en est le jeu). puis : les écrans ensuite
export function energie(sur = false, puis = false) {
  const m = pwMode(), l = pilote(store.frame) ? pwCoups(ici().energie[m] || {}, sur) : [];
  if (!l.length) return false;
  seq = { quoi: "energie", t: now(), m, l, i: 0, puis };
  dessineEnergie();
  return true;
}
const FAIT = { "1": "+", "-1": "−", min: "AU MINIMUM", max: "À FOND" };
function dessineEnergie() {
  if (seq.fini) return now() - seq.fini > 2500 && !(seq.puis && ecrans()) ? ferme() : undefined;
  if (pwMode() !== seq.m) return ferme(); // passé de SCM à NAV : ce n'est plus la même répartition
  const x = seq.l[seq.i], s = SYS[x.s];
  dessine(`<b class="dm-t">TON ÉNERGIE</b><div class="dm-e"><b>${s.name} : ${x.n} sur ${x.max}</b><small>APPUI ${seq.i + 1} SUR ${seq.l.length}</small></div>
    <button class="dm-go" data-d="go">${s.name} ${FAIT[x.d]}</button><button class="dm-p" data-d="passe">PASSER</button>`, "ecr");
}
async function coup(b) {
  if (seq.fini || seq.envoi) return;
  const moi = seq, x = moi.l[moi.i];
  if (b.dataset.d === "passe") { moi.l = moi.l.filter((y, k) => k < moi.i || y.s !== x.s); return avance(moi); } // toute la colonne
  moi.envoi = true; moi.t = now();
  const ok = await pwEnvoie(SYS[x.s], x.d, b);
  moi.envoi = false;
  if (!ok) return;
  const cfg = pwCfg(); pwPose(pwSuite(cfg, pwLevels(cfg), x.i, x.d));
  if (seq === moi) { moi.i++; avance(moi); }
}
function avance(moi) {
  if (moi.i < moi.l.length) return dessineEnergie();
  moi.fini = now();
  dessine(`<b class="dm-t">TON ÉNERGIE</b><span class="pill ok">C'EST RÉGLÉ</span>`, "");
}

// ------------------------------------------------------------------ les écrans du cockpit, guidés : un appui = une commande
export function ecrans() {
  const l = etapes(ici());
  if (!l.length || !pilote(store.frame)) return false;
  seq = { quoi: "ecrans", t: now(), l, i: 0, page: false };
  dessineEcran();
  return true;
}
function dessineEcran() {
  if (seq.fini) return now() - seq.fini > 2500 ? ferme() : undefined;
  const e = seq.l[seq.i], n = seq.l.length * 2, [action, cle] = seq.page ? [e.page[2], "mfd.p." + e.page[0]] : [choixEcran(e.n), "mfd.e" + e.n], sans = !enDirect(action) && !S(cle, "");
  dessine(`<b class="dm-t">ÉCRANS DU COCKPIT</b><div class="dm-e"><b>Écran ${e.n} : ${esc(e.page[1])}</b><small>${sans ? "Pas de touche : Réglages › Touches" : `${seq.i * 2 + (seq.page ? 2 : 1)} SUR ${n}`}</small></div>
    <button class="dm-go${sans ? " sans" : ""}" data-d="go">${seq.page ? `PAGE ${esc(e.page[1])}` : `CHOISIR L'ÉCRAN ${e.n}`}</button><button class="dm-p" data-d="passe">PASSER</button>`, "ecr");
}
// Choisir un écran dans le jeu : au bandeau, et pour vérifier les numéros (HANGAR › Réglages du vaisseau)
const envoie = async (action, cle, label, b, via) => (enDirect(action) ? ((await fire({ action, label, via }, b)) || {}).status === "OK" : sendKey(cle, label, b));
export const envoieEcran = (n, b) => envoie(choixEcran(n), "mfd.e" + n, "Écran " + n, b);
async function ecran(b) {
  if (!seq || seq.quoi !== "ecrans" || seq.fini || seq.envoi) return;
  const moi = seq, e = seq.l[seq.i], [action, cle, label] = seq.page ? [e.page[2], "mfd.p." + e.page[0], "Page " + e.page[1]] : [choixEcran(e.n), "mfd.e" + e.n, "Écran " + e.n];
  moi.envoi = true; moi.t = now();
  const ok = await envoie(action, cle, label, b);
  moi.envoi = false;
  if (!ok || seq !== moi) return;
  if (!moi.page) { moi.page = true; dessineEcran(); } else suivant();
}
function suivant() {
  if (!seq || seq.quoi !== "ecrans") return ferme();
  seq.i++; seq.page = false; seq.t = now();
  if (seq.i < seq.l.length) return dessineEcran();
  seq.fini = now();
  dessine(`<b class="dm-t">ÉCRANS DU COCKPIT</b><span class="pill ok">C'EST RÉGLÉ</span>`, "");
}

// ------------------------------------------------------------------ « on est bon pour décoller ? »
// puis : ton énergie et les écrans du cockpit quand tout est vert (« protocole de démarrage »)
export function controle(puis = false) {
  if (WEB || !pilote(store.frame)) return;
  seq = { quoi: "controle", t: now(), fini: 0, puis };
  controleSuit(store.frame);
}
function controleSuit(f) {
  const P = points(f);
  if (!P) return ferme();
  const non = P.filter((x) => x.e === "non").length, cours = P.some((x) => x.e === "cours");
  if (non || cours) seq.fini = 0; else if (!seq.fini) seq.fini = now();
  dessine(`<b class="dm-t">AVANT DE PARTIR</b><div class="dm-pts tous">${P.map(point).join("")}</div><span class="pill ${non ? "bad" : cours ? "warn" : "ok"}">${non ? `${non} À RÉGLER` : cours ? "EN COURS" : "C'EST BON"}</span>`, "");
  if (seq.fini && now() - seq.fini > 4000 && !(seq.puis && suite(false))) ferme();
}

export function initDemarrage() {
  if (WEB) return;
  bus.on("frame", suit);
  bus.on("status", (s) => { if (s && s.state === "connected") return; etat = { cle: "", on: null }; if (seq) ferme(); });
}
