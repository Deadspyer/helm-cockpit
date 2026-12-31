// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Assistante de bord : une seule personne, avec un nom, un caractère, des jauges cachées et une mémoire.
//  · Elle réagit à ce qui se passe en jeu (impacts, missile, atterrissage…) : core/iris-reactions.js.
//  · Cinq jauges, jamais montrées, décident du ton de ses phrases : core/iris-jauges.js.
//  · Sa confiance vient avec les heures de jeu et tes choix : core/confiance.js. Au début, elle répond juste aux demandes.
//  · Elle parle d'elle-même de temps en temps et pose des questions : tu réponds au doigt sur
//    sa bulle, ou à la voix.
//  · Tu lui parles en disant son nom (écoute permanente, Whisper : core/ear.js) ou en touchant
//    son bouton dans la barre du haut. Sans Whisper : reconnaissance Windows en secours.
//  · Si une IA locale (Ollama) tourne sur le PC, c'est elle qui trouve ses mots, avec le même
//    caractère, la même humeur et le souvenir de ce qui vient de se passer ; sinon, ses répliques
//    écrites (data/persona.js). Les réactions urgentes restent écrites : elles doivent être
//    instantanées.
//
// Règle de Helm : la télémétrie ne fait que changer l'affichage et la voix. D'elle-même, l'assistante n'envoie
// jamais de touche ni d'action au jeu : seulement l'ordre que tu viens de donner (core/iris-ordres.js).
import { bus, esc, mem, plat, WEB, EN } from "./util.js";
import { icon } from "./icons.js";
import { tap, longPress } from "./touch.js";
import { toast } from "./ui.js";
import { store, S, setSetting } from "./store.js";
import { speak, speakRadio, voiceMode, silence, whenQuiet, prepareVoice, filler, WAIT_LINES, STILL_LINES } from "./voice.js";
import { fire } from "./game.js";
import { currentContext } from "./context.js";
import { veh, lieux, lieuDe, contratDe, ACTIONS } from "../data/decks.js";
import { flight } from "./journal.js";
import * as flightlog from "./flightlog.js";
import * as P from "../data/persona.js";
import { CALME, PIQUES, MELANGE, RETOUR, SITUATIONS, ORDRE_FACHEE, SECHE, lignes } from "../data/iris-tons.js";
import { creerJauges } from "./iris-jauges.js";
import { CONF } from "./confiance.js";
import * as MARA from "./mara.js";
import * as LETTRE from "./lettre.js";
import * as JOURS from "./quotidien.js";
import * as DETRESSE from "./detresse.js";
import * as SOBRE from "../data/iris-sobre.js";
import { damour } from "../data/iris-amour.js";
import { VISAGES, HUMEURS, DOUX, tirer } from "./iris-visages.js";
import { creerReactions, tendu, VILLE } from "./iris-reactions.js";
import { bandeau } from "./bandeau.js";
import * as HUD from "./hud.js";
import * as HUDOEIL from "./hud-oeil.js";
import * as QUAI from "./depart.js";
import * as DEM from "./protocole.js";
import { enchaine } from "./suite.js";
import { radada } from "./radada.js";
import * as CAMERA from "./camera.js";
import { nomDe } from "./regle-vaisseau.js";
import { creerRadio } from "./radio.js";
import { initDoucement } from "./doucement.js";
import * as OEIL from "./iris-oeil.js";
import * as ear from "./ear.js";
import { YESNO, UNSURE, WORDS } from "../data/yesno.js";
import CHAINS from "../data/iris-chaines.js";
import { ACKS, ACK_WRAP, ACK_SULK, ACK_REFUSED } from "../data/iris-acks.js";
import { JOUEES, RIRE } from "../data/iris-jouees.js";
import { DEPART, DEMARRE, RADADA, RAVITO, QUESTIONS as P_QUESTIONS, BUGS, RIRES } from "../data/iris-phrases.js";
import { CLINS, BONJOUR, BONJOUR_A } from "../data/iris-clins.js";
import * as ANEC from "../data/anecdotes.js";
import * as SAISONS from "../data/iris-saisons.js";
import { phrasesVaisseau, toutes as phrasesVaisseaux } from "../data/iris-vaisseaux.js";
import { setBrake, brakeOn } from "./frein.js";
import { creerOrdres, adresse, estStop } from "./iris-ordres.js";
import { enFrancais } from "./iris-anglais.js";
import * as MES from "./mes-phrases.js";
import * as EXT from "./externe.js";
import * as CLIPS from "./clips.js";
import * as HIST from "./histoire.js";
import * as FETE from "./anniversaire.js";
import * as FREDON from "./fredon.js";
import * as PLACE from "./absente.js";
import { fenetre as emplacement, initRetrouver, surPlace } from "./retrouver.js";
import * as AIR from "../data/iris-fredon.js";
import { compose, derniers, premiers } from "./consigne.js";
import { creer as creerVocal } from "./iris-vocal.js";
import { creer as creerLigne } from "./iris-ligne.js";
import * as ATC from "../data/atc.js";
import { STORY } from "../data/iris-histoire.js";
import { oreFromText, whereLine, systemeDit, systemLine } from "../modules/minerais.js";
import * as ROCHER from "../modules/rocher.js";
import { SIGNALS } from "../data/signals.js";
import * as ACHAT from "../modules/acheter.js";
import * as HANGAR from "./flotte.js";
import * as SESSION from "./session.js";
import * as MISSIONS from "./missions.js";
import * as MINUTEUR from "./minuteur.js";
import * as COURSES from "./courses.js";
import * as CARGO from "./cargo.js";
import * as IRIS_CARGO from "./iris-cargo.js";
import * as CARTE from "./iris-carte.js";
import * as OXY from "./oxygene.js";
import * as PATCH from "./patch.js";
import * as MUET from "./iris-muet.js";
import { regleSon } from "./mixer.js";
import { autoland } from "./vaisseau.js";
import { aide } from "./aide.js";
import * as PASSE from "./iris-passe.js";
import * as ELLE from "./iris-nom.js";
import * as COUSINE from "./iris-cousine.js";
import * as RAPPELS from "./rappels.js";
import { creerStations } from "./iris-stations.js";
import { INTRO, SUITE, VERS, AUCUNE, GENRES, LIMITE, TROP, MINUTEUR as MIN_DIT } from "../data/iris-missions.js";

const H = window.helm;
const now = () => performance.now();
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// Pas encore retrouvée ni branchée (core/absente.js) : elle n'est pas là du tout
const pasLa = () => !!S("assistant.enabled", true) && PLACE.perdue();
const on = () => !!S("assistant.enabled", true) && !PLACE.perdue();
// Coupée, muette ou sans voix : elle ne peut rien dire, le bandeau prend le relais (core/bandeau.js)
const absente = () => !on() || mutedIris || voiceMode() === "off";
// « Laisser la carte graphique au jeu » (Réglages › Voix), pendant que Star Citizen tourne
const carteAuJeu = () => !!store.gameUp && S("voice.jeuLibre", false) === true;

// ------------------------------------------------------------------ jauges cachées et mémoire
// Boudage, colère, mesquinerie, malice, tendresse : gardées d'une session à l'autre, jamais affichées.
// Disputes et réconciliations deviennent des souvenirs pour toujours (elle est rancunière).
const G = creerJauges({
  lire: () => mem.get("iris.jauges", null), ecrire: (v) => mem.set("iris.jauges", v),
  caractere: () => S("assistant.temper", "elegante"),
  dispute: (r) => souvenir("dispute", r), reconciliation: () => souvenir("reconciliation", "on s'est réconciliés"),
  repos: CONF.repos, sobre: CONF.sobre, frein: CONF.frein, aime: CONF.amoureuse, rancune: CONF.colere,
});
// Sèche : elle se méfie encore, ou tu lui as fait du mal il n'y a pas longtemps. Ses phrases courtes de data/iris-sobre.js
const seche = () => CONF.sobre() || (CONF.livree() && CONF.etape() < 2 && !CONF.enTreve());
// Le temps de jeu passe : une fois par minute, au calme. Combat, approche, menu, CHUT : tout est figé.
let tickAt = now(), lastTouch = now();
if (mem.get("iris.mood", null)) mem.set("iris.mood", null); // l'ancienne humeur, remplacée par les jauges
function tempsQuiPasse() {
  const min = Math.min(2, (now() - tickAt) / 60e3);
  tickAt = now();
  if (on() && (store.gameUp || (store.info && store.info.demo))) CONF.temps(min); // sa confiance : les heures de jeu, calmes ou pas
  if (!on() || store.status.state !== "connected" || !R.enJeu() || Date.now() < hushUntil || tendu() || currentContext().key === "menu") return;
  G.temps(min, { autres: ear.talkedWithin(60000) && now() - lastTouch > 60e3 });
}
// Vaisseaux déjà pilotés avec elle : un nouveau la rend jalouse
function vaisseauVu(ship) {
  let l = mem.get("iris.vaisseaux", null);
  if (!l) { // première fois : ceux qu'elle connaît déjà par la radio, les souvenirs et les journaux de vol
    const fc = flightlog.context() || {};
    l = [...Object.keys(mem.get("iris.callsigns", {}) || {}), ...SOUV.map((s) => s.ship), ...[...(fc.recent || []), ...(fc.week || [])].map((r) => r.ship), ship].filter(Boolean);
    l = [...new Set(l)];
  } else if (l.includes(ship)) return;
  else { l.push(ship); if (!tendu()) G.nouveauVaisseau(ship); }
  mem.set("iris.vaisseaux", l.slice(-200));
}

// ------------------------------------------------------------------ souvenirs marquants (pour toujours)
// Table iris_souvenirs : crashs, morts, atterrissages ratés, disputes, réconciliations. Elle s'en sert
// pour te vanner, te rappeler vos histoires ou te reprocher une vieille dispute. Table iris_profil :
// tes réponses à ses questions, qu'elle garde aussi pour toujours.
const SOUV = [], PROFIL = new Map();
(async () => {
  try { const r = (await H.iris.souvAll()) || []; SOUV.push(...r.reverse()); } catch {}
  try { for (const p of (await H.iris.profilAll()) || []) PROFIL.set(p.key, p); } catch {}
})();
function souvenir(kind, content, place = "", ship = "") {
  const s = { id: null, at: Date.now(), kind, content, place, ship, recalled_at: 0 };
  SOUV.push(s);
  try { H.iris.souvAdd(kind, content, place || null, ship || null).then((r) => { if (r && r.id) s.id = r.id; }).catch(() => {}); } catch {}
  return s;
}
const souvOf = (kind) => SOUV.filter((s) => s.kind === kind);
const lastSouv = (kind, within = Infinity) => { const l = souvOf(kind); const s = l[l.length - 1]; return s && Date.now() - s.at < within ? s : null; };
function recalled(s) { s.recalled_at = Date.now(); if (s.id) H.iris.souvRecalled(s.id); }
function noteAnswer(q, a) {
  const k = (q.ask && q.ask.elegante) || "";
  if (!k || a.unsure) return;
  const v = { key: k, value: a.label, updated_at: Date.now() };
  PROFIL.delete(k); PROFIL.set(k, v);
  H.iris.profilSet(k, a.label);
}
// « hier », « mardi », « le 3 mars », « l'année dernière à cette période »
function whenLong(at) {
  const days = Math.round((new Date(new Date().toDateString()) - new Date(new Date(at).toDateString())) / 864e5);
  if (days <= 0) return "tout à l'heure";
  if (days === 1) return "hier";
  if (days < 7) return `${new Date(at).toLocaleDateString("fr-FR", { weekday: "long" })} dernier`;
  if (days < 14) return "la semaine dernière";
  if (days > 330 && days < 400) return "l'année dernière à la même période";
  return `le ${new Date(at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`;
}
const majuscules = (s) => s.replace(/(^|[.!?]\s+)([a-zàâçéèêëîïôûù])/g, (m, a, b) => a + b.toUpperCase()); // en début de phrase
const T_FILL = (s, o) => majuscules(fill(String(s).replace(/\{n\}/g, o.n ?? "").replace(/\{v\}/g, o.v ?? "").replace(/\{when\}/g, o.when ?? "").replace(/\{y\}/g, o.y ?? ""), o.x ?? ""));
// Vanne après un crash, une mort ou un atterrissage raté (répliques écrites, pas d'IA)
function tease(v) {
  if (seche() || grave()) return null;
  const s = SOUV[SOUV.length - 1];
  if (!s || Date.now() - s.at > 15000 || !P.TEASE[s.kind]) return null;
  const all = souvOf(s.kind), n = all.length, before = all[n - 2];
  if (n > 1 && Math.random() > 0.75) return null; // pas à chaque fois
  const set = n === 1 ? P.TEASE[s.kind].first : before ? P.TEASE[s.kind].again : P.TEASE[s.kind].first;
  return T_FILL(freshPick(set), { n, x: before ? before.content.toLowerCase() : "", when: before ? whenLong(before.at) : "", v });
}
// Au calme : une vieille dispute qu'elle n'a pas digérée, ou une de vos histoires
function callback() {
  const now0 = Date.now();
  const grudge = souvOf("dispute").filter((s) => now0 - s.at < 4 * 864e5 && now0 - (s.recalled_at || 0) > 12 * 3600e3).pop();
  if (grudge && Math.random() < 0.6) { recalled(grudge); return T_FILL(freshPick(P.GRUDGE), { x: grudge.content, when: whenLong(grudge.at) }); }
  if (G.boude()) return null; // fâchée : pas de vieilles histoires pour rire
  const story = SOUV.filter((s) => ["crash", "mort", "atterrissage"].includes(s.kind) && now0 - s.at > 3600e3 && now0 - (s.recalled_at || 0) > 48 * 3600e3);
  if (story.length && Math.random() < 0.5) { const s = pick(story); recalled(s); return T_FILL(freshPick(P.JOKE), { x: s.content.toLowerCase(), when: whenLong(s.at) }); }
  // Journaux de vol : l'an dernier à la même période, ou la semaine écoulée
  const fc = flightlog.context();
  if (fc && fc.yearAgo && fc.yearAgo.length && now0 - (mem.get("iris.yearAgoAt", 0) || 0) > 3 * 864e5) {
    mem.set("iris.yearAgoAt", now0);
    const r = pick(fc.yearAgo);
    return T_FILL(freshPick(P.FLIGHT_MEMORY.yearAgo), { x: r.summary.replace(/\.$/, "").toLowerCase() });
  }
  if (fc && fc.week && fc.week.length >= 2) {
    const w = fc.week, scu = w.reduce((a, r) => a + Object.values((r.data && r.data.stock) || {}).reduce((x, q) => x + q, 0), 0);
    const mine = Math.round(w.reduce((a, r) => a + ((r.data && r.data.act && r.data.act.minage) || 0), 0) / 60);
    const h = Math.round(w.reduce((a, r) => a + r.duration_s, 0) / 3600);
    if (scu >= 1) return T_FILL(freshPick(P.FLIGHT_MEMORY.stock), { n: w.length, y: Math.round(scu) });
    if (mine >= 10) return T_FILL(freshPick(P.FLIGHT_MEMORY.mining), { n: w.length, y: mine });
    return T_FILL(freshPick(P.FLIGHT_MEMORY.week), { n: w.length, y: Math.max(1, h) });
  }
  return null;
}
// Pour l'IA locale (seulement quand tu lui parles hors des commandes) : souvenirs et ce qu'elle sait de toi
function lifeMemory(place) {
  const c = (k) => souvOf(k).length;
  const last = derniers(SOUV.slice(-8).map((s) => `${whenLong(s.at)} : ${s.content}`), place * 0.3 - 100);
  const prof = derniers([...PROFIL.values()].slice(-10).map((p) => `« ${fillWith(p.key, callMe())} » → ${p.value}`), place * 0.25 - 40);
  let s = "";
  if (last && !brain.loin) s += `Tes souvenirs marquants avec lui (pour toujours ; ${c("crash")} crash(s), ${c("mort")} mort(s), ${c("dispute")} dispute(s)) : ${last}. `;
  if (prof) s += `Ce qu'il t'a répondu à tes questions : ${prof}. `;
  // Journaux de vol (pour toujours) : les derniers, la semaine, et la même période l'an dernier
  const fc = brain.loin ? null : flightlog.context();
  if (fc && fc.count) {
    const w = fc.week || [], wh = Math.round(w.reduce((a, r) => a + r.duration_s, 0) / 360) / 10;
    s += `Vos journaux de vol (${fc.count} vols en tout ; cette semaine : ${w.length} vol(s), ${String(wh).replace(".", ",")} h). Derniers : ${premiers((fc.recent || []).slice(0, 3).map((r) => `${whenLong(r.started_at)} : ${r.summary}`), place * 0.25 - 100, " | ")}. `;
    const an = premiers((fc.yearAgo || []).slice(0, 2).map((r) => r.summary), place * 0.2 - 40, " | ");
    if (an) s += `L'an dernier à la même période : ${an}. `;
  }
  return s.length > place ? "" : s;
}

// Mémoire sur 4 jours, rangée dans la base SQLite de Helm (table iris_memory, sur ce PC seulement) :
// démarrages de Helm, connexions au jeu, vols (à bord, décollage, atterrissage, sauts), commandes envoyées,
// ce qui s'est passé en jeu, et vos conversations avec l'heure. Au-delà de 4 jours, tout est oublié.
// Les 12 derniers échanges des 6 dernières heures servent de fil à la conversation.
const MEMORY_MS = 4 * 24 * 3600e3, THREAD_MS = 6 * 3600e3;
const journal = [], facts = [];
// Après un changement de langue, les échanges d'avant ne servent plus de fil : l'IA répondrait dans l'ancienne
const AUTRE_LANGUE = EN ? /[àâçèêîôùûœ]|(?<!\p{L})(?:je|tu|nous|vous|une|des|est|dans|avec|pas)(?!\p{L})/iu : /(?<!\p{L})(?:you|your|you're|i'm|it's|the)(?!\p{L})/iu;
(async () => {
  if (WEB) return; // sur une tablette, Iris reste au PC
  let rows = [];
  try { rows = (await H.iris.history()) || []; } catch {}
  // Reprise unique de l'ancienne mémoire d'une journée (mémoire de la page)
  const oldJ = mem.get("iris.journal", null), oldF = mem.get("iris.facts", null);
  if (oldJ || oldF) {
    for (const x of oldJ || []) if (x && x.content && x.at) { H.iris.log("talk", x.content, x.role, x.at); rows.push({ at: x.at, kind: "talk", role: x.role, content: x.content }); }
    for (const x of oldF || []) if (x && x.txt && x.at) { H.iris.log("event", x.txt, null, x.at); rows.push({ at: x.at, kind: "event", content: x.txt }); }
    mem.set("iris.journal", null); mem.set("iris.facts", null);
    rows.sort((a, b) => a.at - b.at);
  }
  const early = facts.splice(0), earlyJ = journal.splice(0); // notés pendant le chargement
  rows = rows.filter((r) => r.kind !== "talk" || !AUTRE_LANGUE.test(r.content));
  for (const r of rows) (r.kind === "talk" ? journal : facts).push(r.kind === "talk" ? { role: r.role, content: r.content, at: r.at } : { txt: r.content, at: r.at, kind: r.kind });
  facts.push(...early); journal.push(...earlyJ);
  if (facts.length > 500) facts.splice(0, facts.length - 500);
  if (journal.length > 400) journal.splice(0, journal.length - 400);
})();
// Il lui a confié qu'il pensait à mourir : une demi-heure sans plaisanterie, et rien de ce qui se dit là n'est gardé
let graveLe = -1e12;
const grave = () => Date.now() - graveLe < 30 * 60e3;
function remember(role, content) {
  const c = String(content).slice(0, 400), prive = grave();
  journal.push({ role, content: c, at: Date.now(), prive });
  while (journal.length > 400) journal.shift();
  if (prive) return;
  try { H.iris.log("talk", c, role); } catch {}
}
function noteFact(txt, kind = "event") {
  if (!txt || (facts.length && facts[facts.length - 1].txt === txt)) return;
  const t = String(txt).slice(0, 160);
  facts.push({ txt: t, at: Date.now(), kind });
  while (facts.length > 500) facts.shift();
  try { H.iris.log(kind, t); } catch {}
}
// Connexion au jeu : déjà écrite dans la base par Helm, on la garde aussi en tête pour cette session
let linkUi = "";
bus.on("status", (s) => {
  const l = s && s.state === "connected" ? "on" : s && (s.state === "offline" || s.state === "idle") ? "off" : "";
  if (l && l !== linkUi) { if (l === "on" || linkUi === "on") facts.push({ txt: l === "on" ? "Connecté au jeu" : "Jeu déconnecté", at: Date.now(), kind: "session" }); linkUi = l; }
});
bus.on("journal", (e) => { const x = Array.isArray(e) ? e[0] : e; if (x && x.txt) noteFact(x.txt, x.kind === "flight" ? "flight" : "event"); });
// Commandes importantes envoyées au jeu (par toi : touche, Helm ou voix)
const CMD_MEM = new Set(["v_atc_request", "v_toggle_landing_system", "v_deploy_landing_system", "v_retract_landing_system", "v_toggle_qdrive_engagement", "v_toggle_docking_request",
  "v_open_all_doors", "v_close_all_doors", "v_master_mode_set_scm", "v_master_mode_set_nav", "v_set_guns_mode", "v_set_mining_mode", "v_set_salvage_mode", "v_lock_all_ports", "v_unlock_all_ports"]);
bus.on("fired", (a) => { if (CMD_MEM.has(a)) { const d = ACTIONS.get(a); noteFact("Commande envoyée : " + ((d && d.label) || a).toLowerCase(), "flight"); } });
const hhmm = (at) => { const d = new Date(at); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, "0")}`; };
const dayLabel = (at) => {
  const d = new Date(at), diff = Math.round((new Date(new Date().toDateString()) - new Date(d.toDateString())) / 864e5);
  return diff <= 0 ? "aujourd'hui" : diff === 1 ? "hier" : d.toLocaleDateString("fr-FR", { weekday: "long" });
};
const when = (at) => `${dayLabel(at)} ${hhmm(at)}`;
// Où on en est maintenant (vol, posé, saut) : aide à comprendre la prochaine demande (en vol, c'est plutôt l'atterrissage)
function flightNow() {
  const fl = flight();
  if (!fl.st || brain.loin) return "";
  if (fl.st === "flying") return `En ce moment : en vol depuis ${hhmm(fl.since)}${fl.where ? ` (parti de ${fl.where})` : ""} ; la prochaine demande à une station sera sans doute un atterrissage. `;
  if (fl.st === "landed") return `En ce moment : posé${fl.where ? ` à ${fl.where}` : ""} depuis ${hhmm(fl.since)} ; la prochaine demande à une station sera sans doute un décollage. `;
  return `En ce moment : en saut quantique depuis ${hhmm(fl.since)}. `;
}
function dayMemory(place) {
  const cut = Date.now() - MEMORY_MS, threadCut = Date.now() - THREAD_MS;
  const ev = facts.filter((x) => x.at >= cut);
  const key = brain.loin ? [] : ev.filter((x) => x.kind === "session" || x.kind === "flight").slice(-14);
  const other = brain.loin ? [] : ev.filter((x) => x.kind !== "session" && x.kind !== "flight").slice(-8);
  const all = [...key, ...other].sort((a, b) => a.at - b.at);
  const asks = journal.filter((x) => x.role === "user" && !x.prive && x.at >= cut && x.at < threadCut).slice(-6);
  let s = "";
  const a = derniers(all.map((x) => `${when(x.at)} ${x.txt}`), place * 0.65 - 90), b = derniers(asks.map((x) => `${when(x.at)} « ${x.content.slice(0, 90)} »`), place * 0.35 - 60);
  if (a) s += `Ta mémoire des derniers jours (sers-t'en si c'est utile, sans la réciter) : ${a}. `;
  if (b) s += `Ce qu'il t'a dit ou demandé plus tôt : ${b}. `;
  return s;
}
const recentTalk = () => journal.filter((x) => Date.now() - x.at < THREAD_MS).slice(-12).map(({ role, content }) => ({ role, content }));

const temper = () => {
  const t = S("assistant.temper", "elegante");
  // Du caractère : vexée, l'élégante devient piquante jusqu'à ce qu'on se réconcilie
  return t === "elegante" && G.vexee() ? "piquante" : t;
};
const name = () => S("assistant.name", "Iris") || "Iris";
const sienne = () => name() === "Iris", sigle = (t) => /\bIris\b|I\.R\.I\.S/.test(t); // rebaptisée, elle ne parle plus de ce nom-là
const callMe = () => S("assistant.callMe", "capitaine") || "capitaine";
// Ton pseudo en jeu (Réglages › Iris) : elle l'utilise de temps en temps à la place de « capitaine »
// Sans réglage : le pseudo que le jeu envoie dans la télémétrie (le tien seulement)
const pseudo = () => String(S("assistant.pseudo", "") || (store.frame && store.frame.actor && store.frame.actor.state && store.frame.actor.state.player_name) || "").trim();
const callYou = () => (pseudo() && Math.random() < 0.35 ? pseudo() : callMe());
const fillWith = (s, c, x = "") => toPilot(String(s).replaceAll("{c}", c).replaceAll("{n}", name()).replaceAll("{x}", x));
const fill = (s, x = "") => fillWith(s, callYou(), x);
// Les deux façons dont elle t'appelle (pour préparer ses phrases d'avance)
const callVariants = () => [callMe(), ...(pseudo() ? [pseudo()] : [])];
const fillAll = (s) => (String(s).includes("{c}") ? callVariants().map((c) => fillWith(s, c)) : [fillWith(s, callMe())]);
// Pilote féminin (Réglages › Iris › Assistante › Tu es) : accords des répliques écrites qui s'adressent à toi
const FEM = { ...Object.fromEntries("blessé recherché brillant prêt mort content fatigué rentré arrivé parti seul doué perdu sûr certain réveillé occupé distrait vivant têtu bourré soigné élevé innocent exposé freiné concentré prudent vigilant éveillé conscient inconscient assis armé courtois pressé énervé revenu redescendu allé entré lent vexé obligé exigeant radin gourmand méfiant prévoyant patient persévérant indépendant cultivé informé entouré indécis commerçant".split(" ").map((m) => [m, m + "e"])),
  fier: "fière", beau: "belle", fou: "folle", "sérieux": "sérieuse", courageux: "courageuse", attentif: "attentive", bref: "brève", entier: "entière", gentil: "gentille", jaloux: "jalouse", cruel: "cruelle", ponctuel: "ponctuelle", menteur: "menteuse", "généreux": "généreuse", chanceux: "chanceuse",
  professionnel: "professionnelle", malin: "maligne", audacieux: "audacieuse", "créatif": "créative", rationnel: "rationnelle", technicien: "technicienne", explorateur: "exploratrice", ferrailleur: "ferrailleuse", "évasif": "évasive", joueur: "joueuse", discret: "discrète", "naïf": "naïve" };
// Ceux-là parlent de toi même seuls dans leur phrase : « Courageux. Ou distrait. »
const FEM_SEULS = new Set("menteur généreux courageux radin gourmand chanceux méfiant prévoyant prudent professionnel têtu malin ponctuel patient pressé persévérant audacieux créatif rationnel cultivé informé indépendant technicien explorateur commerçant ferrailleur évasif joueur discret naïf inconscient distrait entouré indécis élevé".split(" "));
const FEM_PHRASES = [[/mauvais garçons/g, "mauvaises filles"], [/\bmon héros\b/g, "mon héroïne"], [/\bMon héros\b/g, "Mon héroïne"], [/\bUn héros\b/g, "Une héroïne"], [/\bmon beau\b/g, "ma belle"], [/\bBlessé\./g, "Blessée."], [/\bmon grand\b/g, "ma grande"], [/\bMonsieur\b/g, "Madame"], [/\bcrétin\b/g, "crétine"], [/\bComme un grand\b/g, "Comme une grande"], [/\bMauvais garçon\b/g, "Mauvaise fille"],
  [/\bmon capitaine préféré\. Et le seul\b/g, "ma capitaine préférée. Et la seule"], [/\bmon capitaine\b/g, "ma capitaine"], [/\btu es un bon pilote\b/g, "tu es une bonne pilote"], [/\bUn pilote prévoyant\. Mon préféré\./g, "Une pilote prévoyante. Ma préférée."], [/\bTu restes mon préféré\./g, "Tu restes ma préférée."], [/\bUn vrai officier\b/g, "Une vraie officière"], [/\bUn vrai ingénieur\b/g, "Une vraie ingénieure"],
  [/\bUn bricoleur\b/g, "Une bricoleuse"], [/\bUn justicier\b/g, "Une justicière"], [/\bCommerçant avisé(?=\.)/g, "Commerçante avisée"], [/\bles hommes utiles\b/g, "les femmes utiles"], [/\bMenteur ou saint\b/g, "Menteuse ou sainte"], [/\bMalin, tu\b/g, "Maligne, tu"], [/\bMignon, mais naïf\b/g, "Mignonne, mais naïve"], [/\bTotalement perdu\b/g, "Totalement perdue"],
  [/\bRecherché(?=[ .,…])/g, "Recherchée"], [/\bSoigné, et un peu parti\b/g, "Soignée, et un peu partie"], [/(\b[Tt]u [^.!?…]{0,20})\btout seule?\b/g, "$1toute seule"]];
function toPilot(s) {
  if (EN || S("user.gender", "homme") !== "femme") return s; // l'anglais n'accorde rien
  s = s.replace(/(\b(?:[Tt]u es|[Tt]'es|[Tt]e voilà|[Tt]u n'es (?:pas|plus)|es-tu|[Tt]u étais|[Tt]u serais|[Tt]u as l'air|[Tt]u sembles|[Tt]u te sens|[Jj]e t'ai|[Tt]u restes|[Rr]este|[Rr]estez(?: pas)?|[Ss]ois|[Ss]oyez|[Vv]ous êtes)\s+(?:(?:si|très|trop|bien|encore|déjà|toujours|vraiment|un peu|plutôt|juste|complètement|tout)\s+)*)([a-zàâçéèêëîïôûù-]+)/g, (m, a, w) => a + (FEM[w] || w));
  s = s.replace(/((?:^|[.!?…:]\s+)(?:(?:Ou|Toujours|Bien)\s+)?(?:(?:bien|mal|pas assez)\s+)?)([A-Za-zÀ-ÿ]+)(?=[.!?…]|$)/g, (m, a, w) => { const k = w.toLowerCase(), f = FEM_SEULS.has(k) && FEM[k]; return f ? a + (w[0] === k[0] ? f : f[0].toUpperCase() + f.slice(1)) : m; });
  for (const [re, r] of FEM_PHRASES) s = s.replace(re, r);
  return s;
}
// Variété : elle évite ses dernières répliques, et retient la date de chaque phrase dite pour prendre
// toujours celles qu'elle n'a pas dites depuis le plus longtemps.
const recent = mem.get("iris.recent", []);
const DITES = new Map(Object.entries(mem.get("iris.dites", {}) || {})); // empreinte de la phrase → minute
const empreinte = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const minute = () => Math.floor(Date.now() / 60e3);
const proposees = new Map(); // phrases choisies, pas encore dites : empreinte → { re (comment les reconnaître), l }
const BANNIES = new Set(mem.get("iris.bannies", []) || []); // « Iris, ne dis plus ça »
let derniereDite = null; // { k, l, at }
function noteSaid(text) {
  recent.push(String(text)); while (recent.length > 14) recent.shift(); mem.set("iris.recent", recent);
  let vu = false;
  for (const [k, { re, l }] of proposees) if (re.test(text)) { derniereDite = { k, l, at: Date.now() }; DITES.delete(k); DITES.set(k, minute()); proposees.delete(k); vu = true; }
  if (!vu) return;
  while (DITES.size > 2500) DITES.delete(DITES.keys().next().value);
  mem.set("iris.dites", Object.fromEntries(DITES));
}
// Une déclaration, ça se gagne (data/iris-amour.js) ; et la voix d'Elias effacée, elle n'en parle plus jamais
const dicible = (l) => !(damour(l) && !CONF.amoureuse()) && !(CONF.sansElias() && /Elias/.test(l));
const permises = (list) => { const l = list.filter(dicible); return l.length ? l : list; };
function freshPick(list) {
  list = permises(list);
  if (BANNIES.size) { const l = list.filter((x) => !BANNIES.has(empreinte(x))); if (l.length) list = l; }
  const left = list.filter((l) => !recent.includes(fill(l))), pool = left.length ? left : list;
  const date = (l) => DITES.get(empreinte(l)) || 0;
  const jamais = pool.filter((l) => !date(l));
  const l = pick(jamais.length ? jamais : [...pool].sort((a, b) => date(a) - date(b)).slice(0, Math.max(2, Math.ceil(pool.length / 3))));
  if (l) {
    const re = fillWith(String(l).replace(/\{(n|v|y|when)\}/g, "\u0001"), "\u0001", "\u0001").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\u0001/g, ".*");
    proposees.set(empreinte(l), { re: new RegExp("^" + re + "$", "i"), l });
    while (proposees.size > 80) proposees.delete(proposees.keys().next().value);
  }
  return l;
}
function plusCa() {
  const x = derniereDite && Date.now() - derniereDite.at < 5 * 60e3 ? derniereDite : null;
  derniereDite = null;
  if (!x) return say(temper() === "militaire" ? "Aucune phrase récente à retirer." : "Je n'ai rien dit, pour une fois.", { keep: true });
  if (!HIST.oublie(x.l)) { BANNIES.add(x.k); mem.set("iris.bannies", [...BANNIES].slice(-500)); }
  say(temper() === "militaire" ? "Reçu. Phrase retirée." : pick(["D'accord. Celle-là, tu ne l'entendras plus.", "Bien. Je la range, et je perds la clé.", "Entendu. Je ne la dirai plus."]), { keep: true });
}
const secheDe = (set) => (temper() !== "militaire" && seche() ? SOBRE.sobre(set, CONF.questions()) : null); // la militaire garde les siennes
const lineFor = (set) => { const t = temper(); return freshPick(secheDe(set) || set[t] || set.elegante || Object.values(set)[0]); };
const seule = (set) => { const l = secheDe(set); return l ? l[0] : set[temper()] || set.elegante; }; // une seule phrase par caractère
// ------------------------------------------------------------------ son ton, d'après ses jauges
const EN_LETTRES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze"];
const lettres = (n, f = false) => (n === 1 && f ? "une" : EN_LETTRES[n] || String(n));
const dureeJeu = (min) => (min < 52 ? "trois quarts d'heure" : min < 80 ? "une heure" : min < 105 ? "une heure et demie" : `${lettres(Math.max(2, Math.round(min / 60)))} heures`);
const dureeAbsence = (h) => { const j = Math.round(h / 24); return j < 14 ? `${lettres(j)} jours` : j < 60 ? `${lettres(Math.round(j / 7))} semaines` : `${lettres(Math.round(j / 30))} mois`; };
// Son visage pendant une phrase de ce ton (sinon : celui de son état)
const visageDuTon = (ton) => (ton === "boudage" ? "boudage-" + G.niveauBoudage() : ton === "colere" ? (G.fachee() ? "fachee" : "agacee") : ton || "");
const QUINZE_JOURS = 14 * 24 * 60; // une blague ne revient pas avant
const pasRedite = (l) => l.filter((s) => minute() - (DITES.get(empreinte(s)) || 0) > QUINZE_JOURS);
// Ses phrases au calme pour un ton. x : ce qui remplace {x}
function lignesCalme(ton, t) {
  if (ton.includes("+")) return { l: lignes(MELANGE[ton], t) };
  if (ton === "malice") return { l: pasRedite(lignes(CALME.malice, t)) };
  if (ton === "mesquinerie") {
    const c = G.cause(), l = c ? lignes(PIQUES[c.type], t) : [];
    return l.length && Math.random() < 0.65 ? { l, x: c.x, cause: true } : { l: lignes(CALME.mesquinerie, t) };
  }
  if (ton === "boudage" || ton === "colere") {
    const r = G.raison(), l = r ? lignes(CALME[ton].raison[r.type], t) : [], min = G.silence();
    const base = lignes(ton === "boudage" ? CALME.boudage[G.niveauBoudage()] : CALME.colere, t);
    return { l: (l.length && Math.random() < 0.35 ? l : base).filter((s) => min >= 45 || !s.includes("{x}")), x: dureeJeu(min), duree: true };
  }
  return { l: lignes(CALME[ton], t) };
}
const TONS = ["tendresse", "malice", "mesquinerie", "boudage", "colere", ...Object.keys(MELANGE)];
// Une phrase pour un moment calme → { ton, text } ; ton vide : une remarque neutre
function phraseCalme() {
  const f = finDite("calme") || duMoment("calme");
  if (f) return f;
  const t = temper(), ton = G.ton(TONS.filter((k) => k === "boudage" || k === "mesquinerie" || lignesCalme(k, t).l.length));
  const s = ton ? lignesCalme(ton, t) : null;
  if (!s || !s.l.length) return { ton: "", text: fill(freshPick(P.IDLE[t] || P.IDLE.elegante)) };
  const text = fill(freshPick(s.l), s.x || "");
  return { ton, text: s.duree ? majuscules(text) : text, cause: !!s.cause };
}
// Une situation du jeu, dite selon son ton → { ton, text, face }, ou null : réplique habituelle
let retourDit = false;
// La fin de l'histoire de Mara change sa façon de te parler : ces phrases-là passent devant, et sont dites en entier
const ENTIERES = new Set();
function finDite(quoi, x = "") {
  let l = MARA.fin(quoi).filter((s) => x || !s.includes("{x}"));
  if (quoi === "calme") l = pasRedite(l);
  if (!l.length) return null;
  const text = fill(freshPick(l), x);
  ENTIERES.add(text);
  return { ton: "", fin: true, keep: true, face: CONF.livree() ? ["agacee", "reproche", "moquerie", "moquerie"][CONF.etape()] : CONF.amoureuse() ? "tendresse" : "mesquinerie", text };
}
// Ses phrases de tous les jours, selon où elle en est avec toi (core/quotidien.js) : à peu près une fois sur deux, les autres restent
const etatJour = () => (grave() ? { militaire: temper() === "militaire", doux: temper() !== "militaire" } : { militaire: temper() === "militaire", piquante: temper() === "piquante", boude: G.boude() || G.fachee() });
const PART_JOUR = { c: 0.45, k: 0.5, a: 0.6, t: 0.5, f: 0.5, g: 0.5, b: 0.35, v: 0.35 };
const visageJour = (s, coeur) => (s === "b" && !coeur ? visageDuTon(G.fachee() ? "colere" : "boudage") : JOURS.visage(s, coeur));
function duMoment(quoi) {
  if (grave()) return null;
  const e = etatJour(), s = JOURS.stade(e);
  if (Math.random() > (PART_JOUR[s] || 0)) return null;
  const l = JOURS.moment(quoi, e, pasRedite);
  return l.length ? { ton: "", jour: s, keep: true, face: visageJour(s), text: fill(freshPick(l)) } : null;
}
// Tu lui as menti : elle le dit le lendemain, une seule fois
const lendemain = () => (CONF.menti() && CONF.lendemain(4) && !CONF.livree() && CONF.une("lendemain") ? { ton: "", keep: true, face: "peine", text: MARA.T.lendemain } : null);
function selonTon(kind, x) {
  const t = temper();
  if (kind === "systeme" && /pyro/i.test(x) && CONF.choix(4) === 0 && CONF.une("pyro")) return { ton: "", keep: true, text: MARA.T.pyro };
  if (kind === "hello") { const l = lendemain(); if (l) return l; }
  if (grave()) return null;
  if (CONF.sobre()) return kind === "hello" && t !== "militaire" ? { ton: "", text: fill(SOBRE.BONJOUR[new Date().getHours() >= 18 || new Date().getHours() < 5 ? 1 : 0]) } : null;
  if (CONF.livree()) { const f = finDite(kind, x); if (f) return f; }
  if (kind === "hello" && !retourDit && !CONF.livree() && G.absence() >= 72) { retourDit = true; return { ton: "tendresse", face: "retour", text: majuscules(fill(freshPick(RETOUR[t] || RETOUR.elegante), dureeAbsence(G.absence()))) }; }
  if (kind === "hello") { const f = motDuJour(); if (f) return { ton: "tendresse", face: "contente", keep: true, text: f }; }
  if (!CONF.livree()) { const f = finDite(kind, x); if (f) return f; }
  { const m = duMoment(kind); if (m) return m; }
  const set = SITUATIONS[kind];
  if (!set) return null;
  const de = (k) => lignes(set[k], t).filter((s) => x || !s.includes("{x}"));
  const ton = G.ton(Object.keys(set).filter((k) => de(k).length));
  return ton ? { ton, face: visageDuTon(ton), text: fill(freshPick(de(ton)), x) } : null;
}
// Le mot d'un jour de fête (data/iris-saisons.js) : une fois par an, à ton arrivée ou au premier moment calme. Pas quand elle boude ou qu'elle est fâchée
let essaiJour = null; // un autre jour, pour les essais
function motDuJour() {
  if (G.boude() || G.fachee() || seche()) return "";
  const d = essaiJour || new Date(), { id, l } = SAISONS.salut(temper(), d), dits = mem.get("iris.fetes", {}) || {};
  if (!l.length || dits[id] === d.getFullYear()) return "";
  mem.set("iris.fetes", { ...dits, [id]: d.getFullYear() });
  return fill(freshPick(l));
}
const deSaison = () => { const l = pasRedite(SAISONS.calme(temper(), essaiJour || new Date())); return l.length ? fill(freshPick(l)) : ""; };
// Aux commandes : ce qu'elle pense du vaisseau (data/iris-vaisseaux.js), quatre fois sur cinq
function duVaisseau(v) {
  if (seche()) return null;
  const q = phrasesVaisseau(v, temper());
  if (!(q.modele.length || q.maison.length) || (!q.seul && Math.random() < 0.2)) return null;
  const m = q.modele.length && (q.seul || !q.maison.length || Math.random() < 0.65);
  return { text: fill(freshPick(m ? q.modele : q.maison)), face: m || q.marque === "origin" ? "contente" : q.marque === "drake" || q.marque === "greycat" ? "moquerie" : "" };
}
// Dire une phrase choisie par ses jauges : entière, avec son visage, et la jauge se vide un peu
function direTon(r, face = "") {
  const f = r.face || visageDuTon(r.ton) || face;
  if (r.ton) G.dite(r.ton);
  if (r.cause) G.causeDite();
  return say(r.text, { face: f, keep: !!r.ton || !!r.keep });
}

// ------------------------------------------------------------------ bulle
let el, chip, etq = null, bulleOeil = null, hideTimer = null, question = null, lastSpoke = -1e9, hushUntil = mem.get("iris.hush", 0);

function build() {
  el = document.createElement("div");
  el.className = "iris";
  el.innerHTML = `<div class="iris-pic"><img alt=""><img alt=""></div><div class="iris-av"><i></i>${icon("heart")}<canvas width="260" height="260" aria-hidden="true"></canvas></div>
    <div class="iris-body"><b class="iris-name"></b><p class="iris-text"></p><div class="iris-ans"></div><span class="iris-eq"><i></i><i></i><i></i><i></i><i></i></span></div>
    <button class="iris-hush" aria-label="La faire taire">${icon("hush")}<span>CHUT</span></button>`;
  document.body.appendChild(el);
  if (portraitOn()) visagesPrets();
  const petitJeu = el.querySelector(".iris-av canvas").getContext("2d");
  bulleOeil = { vu: () => el.classList.contains("show") && !guest && !portraitOn(), image: (o) => { petitJeu.clearRect(0, 0, 260, 260); petitJeu.drawImage(o.c, 0, 0); el.classList.add("oeil-la"); } };
  OEIL.suis(bulleOeil);
  bus.on("settings", () => { if (portraitOn()) visagesPrets(); });
  tap(el.querySelector(".iris-hush"), () => (guest && guest.kind === "radio" ? RADIO.passer() : hush()));
  tap(el.querySelector(".iris-text"), () => { if (!question && !(guest && guest.kind === "radio")) hide(); });

  // Carte Iris de la colonne de droite : son œil en grand, et son état en clair quand il y a quelque chose à dire
  chip = document.createElement("div");
  chip.className = "s-card s-iris";
  carteVue = ""; chip.innerHTML = `<button class="s-irt" aria-label="Sa voix : un appui la coupe ou la remet. Appui long : la désactiver"></button>`;
  const right = document.querySelector(".b-right");
  if (right) right.insertBefore(chip, right.firstChild);
  // Appui court : couper sa voix, ou la remettre (elle obéit toujours). Appui long : la désactiver (ni écoute, ni parole, ni
  // réactions : le réglage « Activer l'assistante »), appui long à nouveau : la réveiller.
  // Le doigt relevé après un appui long n'est pas un appui court
  let longFired = false;
  const irt = chip.querySelector(".s-irt");
  irt.addEventListener("pointerdown", () => { longFired = false; });
  longPress(irt, 900, () => { longFired = true; if (pasLa()) emplacement(); else setAwake(!on()); });
  tap(irt, () => { if (longFired) { longFired = false; return; } if (pasLa()) emplacement(); else if (on()) voix(mutedIris || Date.now() < hushUntil); else show(`${name()} est désactivée : appui long sur sa carte pour la réveiller.`, { ms: 3500 }); });
  if (!WEB) chip.append(etq = LETTRE.etiquette());
  paintChip();
  setTimeout(() => OEIL.prepare(paintChip), 5000);
}

async function setAwake(v) {
  if (!v && FETE.tient()) return;
  if (!v) {
    shut();
    await setSetting("assistant.enabled", false);
    show(`${name()} désactivée. Appui long sur sa carte pour la réveiller.`, { ms: 3500 });
  } else {
    await setSetting("assistant.enabled", true);
    say(fill(pick(seche() ? SOBRE.DIVERS.revoila : ["Me revoilà.", "Je suis là, {c}.", "De retour avec toi.", "Réveillée. On reprend ?", "Présente. Qu'est-ce que j'ai raté ?"])));
  }
  paintChip();
}

// Sa carte ne se réécrit que si elle change. Son iris, toujours ; sans 3D, ou le temps qu'il se prépare, le cœur. Sa voix coupée,
// il perd ses couleurs ; désactivée, il s'éteint
let carteVue = "";
function ecrisCarte(html, oeil = false) {
  const t = chip.querySelector(".s-irt");
  if (!t || carteVue === html) return;
  carteVue = html; t.innerHTML = html;
  if (oeil) t.querySelector(".s-irav").prepend(OEIL.petitOeil());
}
const carteOeil = (ai, st) => `<span class="s-irav${OEIL.pret() ? " oe" : ""}">${OEIL.pret() ? "" : icon("heart")}</span>${ai ? `<em class="s-ai ${ai}" title="IA locale">IA</em>` : ""}${st ? `<small>${esc(st)}</small>` : ""}`;
// Son œil dit son humeur (core/iris-oeil.js). Rebaptisée, elle n'a pas l'histoire d'Iris : sa confiance ne compte pas
const peinsHumeur = () => OEIL.etat({ confiance: sienne() ? CONF.part() : 0.45, colere: Math.max(G.rouge(), sienne() ? CONF.colere() : 0), tendre: G.amoureuse() });
function paintChip() {
  if (!chip) return;
  OEIL.eveille(on());
  peinsHumeur();
  // Désactivée, sa carte reste : c'est par elle qu'on la réveille (appui long)
  chip.hidden = false;
  if (etq) etq.hidden = !sienne() || PLACE.perdue(); // rebaptisée, plus d'étiquette
  if (pasLa()) { chip.className = "s-card s-iris vide"; return ecrisCarte('<span class="s-irav"></span>'); }
  if (!on()) {
    chip.className = "s-card s-iris off";
    return ecrisCarte(carteOeil("", "Désactivée"), OEIL.pret());
  }
  const hushed = Date.now() < hushUntil;
  chip.className = `s-card s-iris${hushed ? " hushed" : ""}${listeningNow ? " listening" : ""}${wakeOn ? " awake" : ""}${mutedIris ? " voiceoff" : ""}`;
  // Voyant IA LOCALE : allumé pendant qu'elle réfléchit, pâle tant que le modèle reste chargé (90 s), éteint sinon
  const ai = aiBusy > 0 ? "on" : !brain.loin && Date.now() - aiLastAt < AI_WARM_MS ? "warm" : "";
  const st = Date.now() - coupeLe < 3000 ? "C'est coupé" : aiBusy > 0 ? "Je réfléchis…" : listeningNow ? "Je t'écoute…" : hushed ? `Chut · ${Math.max(1, Math.round((hushUntil - Date.now()) / 60000))} min` : mutedIris ? (mutedFin ? `Muette · ${Math.max(1, Math.ceil((mutedFin - Date.now()) / 60000))} min` : "Voix coupée") : "";
  ecrisCarte(carteOeil(ai, st), OEIL.pret());
  paintFace(); // elle écoute, réfléchit : son portrait suit
}

// Dans sa bulle, son œil, le même que dans la colonne de droite. Ou son portrait (images/iris/*.webp, générées en local pour Helm) :
// il dépasse de la bulle, et son visage suit son humeur et ce qu'elle fait. Réglages › Iris › Assistante › Dans sa bulle.
// Une humeur a plusieurs visages (core/iris-visages.js) : celui de la phrase affichée est tiré une fois, puis gardé
const faceUrl = (f) => `images/iris/${f}.webp`;
const portraitOn = () => S("assistant.bulle", "oeil") === "portrait";
let visagesLa = false;
function visagesPrets() { if (visagesLa) return; visagesLa = true; for (const f of VISAGES) { const i = new Image(); i.src = faceUrl(f); } } // déjà en mémoire au premier changement d'humeur
// Son image dans la notification par-dessus le jeu
const sonImage = (f) => (portraitOn() ? faceUrl(f) : OEIL.vignette());
let faceNow = "", faceText = "", faceAsked = "", tires = {}, dernierVisage = "";
const visage = (h) => (tires[h] ??= dernierVisage = tirer(h, dernierVisage));
// Quand une station répond, son contrôleur prend la place d'Iris dans la bulle : un visage par voix
// (images/stations/<voix>.webp), donc toujours le même pour une même station
let guest = null; // { voice, kind, who, img } — la radio Fréquence Orbite prend la même place (kind « radio »)
const stUrl = (v) => `images/stations/${v}.webp`;
function faceFor(text, asked) {
  if (listeningNow) return "listen";
  if (thinking || aiBusy > 0) return "think";
  if (HUMEURS[asked] && !(DOUX.has(asked) && G.boude())) return visage(asked);
  if (VISAGES.includes(asked)) return asked;
  if (/jalou|qu'avec moi|plus de temps avec|tes amis|une autre/i.test(String(text || ""))) return visage("tendresse+mesquinerie");
  if (G.fachee()) return visage("fachee");
  if (G.boude()) return visage(visageDuTon("boudage"));
  if (G.jalouse()) return visage("tendresse+mesquinerie");
  if (G.amoureuse()) return visage("tendresse");
  return "ok";
}
function paintFace() {
  if (!el || !(portraitOn() || guest)) return;
  const f = guest ? `st-${guest.voice}` : faceFor(faceText, faceAsked);
  if (f === faceNow) return;
  faceNow = f;
  const box = el.querySelector(".iris-pic");
  const [a, b] = box.querySelectorAll("img");
  const front = a.classList.contains("on") ? a : b, back = front === a ? b : a;
  back.src = guest ? guest.img || stUrl(guest.voice) : faceUrl(f);
  back.className = guest ? "on st" : "on"; front.classList.remove("on");
  box.className = `iris-pic f-${f}`;
}

// parle : cette phrase s'entend aussi. Sous-titres coupés, sa bulle reste fermée ; son œil, et la notification par-dessus le jeu
// (elle a son propre réglage), suivent quand même. Une question, une station ou ce qui ne se dit pas à voix haute s'affiche toujours
const sansBulle = () => S("assistant.sousTitres", true) === false;
function show(text, { answers = null, ms = 0, listening = false, face = "", from = null, parle = false } = {}) {
  if (!el || (pasLa() && !from)) return;
  if (parle && !answers && !from && sansBulle()) {
    LETTRE.surDit(text); OEIL.humeur(face);
    if (!question && !(guest && guest.kind === "radio")) hide();
    if (on()) HUD.iris({ titre: name(), texte: text, img: () => sonImage(faceFor(text, face)), ico: "", reponses: [], ms: ms || Math.max(4500, text.length * 75 + 2000) });
    return;
  }
  guest = from;
  el.querySelector(".iris-name").textContent = guest ? guest.who : name();
  el.querySelector(".iris-text").textContent = text;
  if (!guest && !answers) LETTRE.surDit(text);
  const radio = !!guest && guest.kind === "radio", hb = el.querySelector(".iris-hush");
  if (hb.dataset.pour !== (radio ? "radio" : "iris")) {
    hb.dataset.pour = radio ? "radio" : "iris";
    hb.setAttribute("aria-label", radio ? "Passer l'épisode" : "La faire taire");
    hb.innerHTML = radio ? `${icon("next")}<span>PASSER</span>` : `${icon("hush")}<span>CHUT</span>`;
  }
  faceText = text; faceAsked = face; tires = {};
  OEIL.humeur(guest ? "" : face);
  const ans = el.querySelector(".iris-ans");
  ans.innerHTML = answers ? answers.map((a, i) => `<button class="btn iris-a" data-i="${i}">${esc(a.label)}</button>`).join("") + (listening ? `<span class="iris-mic">${icon("mic")}</span>` : "") : "";
  if (answers) ans.querySelectorAll(".iris-a").forEach((b) => tap(b, () => answer(Number(b.dataset.i), "doigt")));
  el.className = `iris show ${guest ? `guest k-${guest.kind}` : ""}${answers ? " ask" : ""}${guest || portraitOn() ? " pic" : OEIL.pret() ? " oeil-la" : ""}`;
  paintFace();
  if (OEIL.pret() && bulleOeil.vu()) bulleOeil.image(OEIL.lui());
  clearTimeout(hideTimer);
  const dur = ms || Math.max(4500, text.length * 75 + 2000);
  hideTimer = setTimeout(hide, dur);
  // La même bulle par-dessus le jeu, sauf la radio et ce qui répond à un appui sur sa carte désactivée
  if (!radio && on()) HUD.iris({ titre: guest ? guest.who : name(), texte: text, img: () => (guest ? guest.img || stUrl(guest.voice) : sonImage(faceNow)), ico: guest ? "atc" : "", reponses: answers ? answers.map((a) => a.label) : [], ms: dur });
}
function hide() {
  if (!el) return;
  if (el.classList.contains("show") && !(guest && guest.kind === "radio")) HUD.retire("iris");
  el.classList.remove("show");
}

// Dire une réplique : bulle + voix (si la voix n'est pas coupée)
let mutedFin = Number(mem.get("iris.mutedFin", 0)) || 0; // coupée pour un temps : l'heure à laquelle elle reparle
let mutedIris = !!mem.get("iris.muted", false);
function setMuted(on, min = 0) {
  if (on && FETE.tient()) return;
  mutedIris = on; mutedFin = on && min ? Date.now() + min * 60e3 : 0;
  mem.set("iris.muted", on); mem.set("iris.mutedFin", mutedFin);
  if (on) { silence(); talkTok++; }
  paintChip();
}
// « Iris, coupe ta voix », « remets ta voix », « silence pendant dix minutes » (core/iris-muet.js), ou ton bouton de manche.
// Elle obéit toujours, ses réponses s'affichent, et les alertes de danger gardent leur bandeau.
const revenue = () => fill(seche() ? freshPick(SOBRE.DIVERS.voix) : lineFor(MUET.REVENUE));
function voix(on, min = 0) {
  if (!on && FETE.tient()) return;
  if (!on) { setMuted(true, min); return show(`${MUET.PARTIE[temper()] || MUET.PARTIE.elegante}${min ? ` Je reparle dans ${MISSIONS.dureeDite(min * 60)}.` : MUET.REVENIR(name())}`, { ms: 6000 }); }
  const muette = mutedIris;
  if (Date.now() < hushUntil) { hushUntil = 0; mem.set("iris.hush", 0); }
  setMuted(false);
  return say(muette ? revenue() : temper() === "militaire" ? "Ma voix est déjà active." : "Ma voix est déjà là.", { keep: true });
}
function voixRevient() {
  if (!mutedIris || !mutedFin) return;
  if (Date.now() < mutedFin) return paintChip();
  setMuted(false);
  if (on() && store.gameUp && !tendu()) say(revenue(), { keep: true });
}
// « Iris, dodo » : désactivée jusqu'à l'appui long sur sa carte. Elle le dit d'abord
async function dodo() {
  if (FETE.tient()) return;
  const encore = tantQue();
  await Promise.race([say("Je me tais.", { keep: true, ecrit: "Bonne nuit. Appui long sur ma carte pour me réveiller." }), new Promise((r) => setTimeout(r, 4000))]);
  if (encore()) setAwake(false);
}
// « Iris, tête haute » : son œil apparaît par-dessus le jeu, puis elle parle
const TETE_DIT = {
  vient: ["Me voilà. Devant toi, comme ça tu n'as plus d'excuse.", "Je suis là. Regarde quand même où tu voles.", "Voilà. La vue est bien meilleure d'ici."],
  deja: ["J'y suis déjà. Tu ne regardes que la route ?", "Je suis déjà devant toi."],
  part: ["Je te laisse la vue. Elle sera moins jolie.", "D'accord, je me retire. Je reste à l'oreille."],
  absent: ["Je n'y suis pas. Tu me vois partout, maintenant.", "Il n'y a rien à retirer, je ne suis pas devant toi."],
  sansjeu: ["Le jeu n'est pas lancé. Je te montre où je serai."],
  exclusif: ["Le jeu est en plein écran exclusif, je ne peux pas passer devant. Mets-le en fenêtré sans bordure."],
};
async function tete(oui) { const encore = tantQue(), r = await HUDOEIL.demande(oui); if (encore()) say(freshPick(TETE_DIT[r]), { ...POUR_TOI, keep: true }); }
let enDit = ""; // ce qu'elle est en train de dire
let enParole = 0; // phrases demandées et pas encore finies (fabrication comprise)
function say(text, opts = {}) {
  if (!text) return;
  if (pasLa()) return Promise.resolve();
  // Elle boude : plus sèche, une seule phrase
  if (G.boude() && !opts.answers && !opts.keep && !JOUEES.has(String(text)) && !ENTIERES.has(String(text)) && !/\d/.test(String(text))) { const m = String(text).match(/^[^.!?…]+[.!?…]+/); if (m && m[0].length < String(text).length) text = m[0].trim(); }
  // ecrit : à l'écran, un peu plus que ce qu'elle dit. entendu : ce qu'elle a cru entendre, à côté de sa réponse
  const vu = opts.ecrit || text, ecrit = opts.entendu ? `«\u00a0${opts.entendu}\u00a0» ${vu}` : vu;
  if (mutedIris && !opts.force) { show(ecrit, opts); remember("assistant", text); return; }
  lastSpoke = now();
  show(ecrit, { ...opts, parle: voiceMode() !== "off" });
  if (!opts.eux) remember("assistant", text); // ce qu'elle dit aux équipiers n'entre pas dans votre conversation
  if (!opts.prive) noteSaid(text);
  return aVoixHaute(text, opts, () => show(ecrit, opts));
}
// ecris : l'affiche même sans sous-titres, quand elle dit « Regarde ça. »
function aVoixHaute(text, opts = {}, ecris = () => {}) {
  if (voiceMode() === "off") return Promise.resolve();
  // Sourde à elle-même pendant qu'elle parle, puis l'écoute reprend dès la vraie fin de la phrase
  ear.hush(speechMs(text) + 30000);
  const tok = ++sayTok;
  enParole++; enDit = String(text);
  const finVoix = opts.prive || grave() ? () => {} : EXT.ouvreVoix(!!opts.eux); // communication externe : tes équipiers l'entendent, ou pas
  return enregistree(text, opts, ecris).then((t) => (t ? speak(t, { force: true, patience: opts.patience || 0, limite: opts.limite || 0 }) : null)).then(() => whenQuiet()).catch(() => {}).then(() => { finVoix(); enParole--; if (tok === sayTok) ear.release(350); });
}
// « Laisser la carte graphique au jeu » : en jeu, seules les phrases déjà enregistrées peuvent être dites. Une réponse qui ne
// l'est pas s'affiche en entier, et elle dit à la place une phrase courte qui l'est (sinon). La vraie se prépare pour plus tard
const LIS = ["Regarde ça."], POUR_TOI = { sinon: LIS, patience: 2500 };
// unique : une réponse de l'IA, qui ne resservira pas. Rien à préparer
async function enregistree(text, { sinon, unique } = {}, ecris) {
  if (!carteAuJeu() || voiceMode() !== "neural") return text;
  const n = arretTok, p = talkTok, ici = () => n === arretTok && p === talkTok && !(mutedIris);
  if (await H.nv.has(String(text)).catch(() => false)) return ici() ? text : "";
  if (!sinon) return text;
  if (!unique) prepareVoice([{ text }], 2);
  let dit = ""; for (const s of [...sinon].sort(() => Math.random() - 0.5)) if (await H.nv.has(s).catch(() => false)) { dit = s; break; }
  if (!ici()) return "";
  if (sansBulle() && sinon === LIS) ecris(); // sans la bulle, il n'y aurait rien à regarder
  return dit || text;
}
// Fréquence Orbite (core/radio.js) : son panneau prend la place de la bulle, et Iris commente parfois un épisode.
// Fâchée ou boudeuse, elle commente moins. CHUT, muette ou désactivée : la radio passe sans elle.
// Missile, boucliers ou coque au plus bas, à terre : aucun épisode ne démarre pendant 45 secondes au moins. Celui qui
// passe déjà continue tout bas, et remonte vingt secondes après la dernière alerte.
let dangerAt = -1e9;
HUDOEIL.quandChaud(() => tendu() || now() - dangerAt < 45000); // l'œil par-dessus le jeu ne bouge pas en plein danger
const radioNon = () => tendu() || MINUTEUR.presse() || now() - dangerAt < 45000;
const RADIO = creerRadio({
  tendu: radioNon,
  chaud: () => tendu() || now() - dangerAt < 20000,
  ici: () => lieux(store.frame).join(" | "),
  pose: () => { const v = veh(store.frame), s = v && v.flight && v.flight.state; return !s || !!s.is_landed; }, // à pied compte aussi
  calme: () => !question && !listeningNow && !thinking && !enParole && !FETE.enCours(),
  libre: (elle = false) => !question && !listeningNow && !thinking && !enParole && !radioNon() && !FETE.enCours()
    && (elle ? on() && !mutedIris && Date.now() >= hushUntil : now() - lastSpoke > 3000 && (S("radio.horsJeu", false) || (store.status.state === "connected" && R.enJeu()))),
  panneau: (e) => S("radio.panneau", true) !== false && show(e.titre, { ms: 1e8, from: { voice: "radio", kind: "radio", who: e.genre === "pub" ? "Publicité" : e.genre === "histoire" ? "La petite histoire" : "Annonce en cours", img: "images/radio/megaphone.webp" } }),
  visible: () => !!el && el.classList.contains("show"),
  fermer: () => { if (guest && guest.kind === "radio") hide(); },
  externe: () => [EXT.noeudRadio(), CLIPS.noeudRadio()].filter(Boolean),
  chanceIris: () => (!on() || mutedIris || voiceMode() !== "neural" || Date.now() < hushUntil || CONF.sobre() ? 0 : G.fachee() ? 0.25 : G.boude() ? 0.15 : 0.45),
  cousine: () => (sienne() && !CONF.livree() ? COUSINE.RADIO : []),
  fin: () => MARA.fin("radio"),
  lettre: (no) => (on() && sienne() ? MARA.radio(no) : null),
  erratum: (fait) => (fait ? CONF.une("erratum") : CONF.livree() && CONF.dite("retour") && !CONF.dite("erratum")),
  reagir: (texte, geste) => say(texte, { keep: true, face: geste === "coupe" ? "agacee" : pick(["moquerie", "mesquinerie", "malice"]) }),
});
let sayTok = 0, followUntil = 0;
// Ce qu'on interrompt. talkTok : sa parole (réponse en préparation, suite prévue dans un instant). arretTok : tout, même un
// ordre pas encore parti (« stop », CHUT, désactivée). ecouteTok : le micro ouvert pour elle. Chacun est lu avant une
// attente et relu juste avant d'agir ou de parler : s'il a changé entre-temps, on s'arrête là.
let talkTok = 0, arretTok = 0, ecouteTok = 0;
const tantQue = () => { const n = arretTok; return () => n === arretTok; };
// Après sa réponse, la conversation continue quelques secondes sans redire son nom. Un ordre, lui, le demande toujours
const followMs = () => Math.max(0, Math.min(30, Number(S("assistant.followSec", 8)) || 0)) * 1000;
async function sayFollow(text, opts) { const encore = tantQue(); await say(text, { sinon: LIS, ...opts }); if (encore() && followMs()) followUntil = Date.now() + followMs(); }
// Réponse libre (IA) : sa voix met quelques secondes à la fabriquer. Une petite phrase d'attente, déjà prête,
// part tout de suite (« Hmm… attends, je réfléchis. ») ; si c'est long, une seconde (« J'y suis presque. »).
function waitLine() { if (mutedIris || voiceMode() !== "neural") return; ear.hush(4000); filler(WAIT_LINES); }
const PATIENCE_MS = 7000;
// Durée approximative d'une réplique parlée (pour ne pas s'écouter elle-même)
const speechMs = (text) => 700 + String(text).length * 65;

// ------------------------------------------------------------------ IA : sur ce PC, sur une autre machine de la maison (brain.loin), ou en ligne (LIGNE)
let brain = { online: false, model: "" };
async function refreshBrain(force = false) {
  try { brain = await H.as.brain(force); } catch { brain = { online: false, model: "" }; }
  return brain;
}
const brainOn = () => (brain.loin || (S("assistant.useBrain", true) && !carteAuJeu())) && brain.online && !!brain.model;

function situation() {
  if (brain.loin) return "tu ne sais pas où il est en ce moment";
  const f = store.frame, ctx = currentContext();
  const v = f && veh(f);
  const place = lieuDe(f), bits = [];
  if (ctx && ctx.name) bits.push(`situation : ${ctx.name.toLowerCase()}${ctx.mode ? " (" + ctx.mode.toLowerCase() + ")" : ""}`);
  if (v && v.name) bits.push(`vaisseau : ${v.name}${nomDe(v) ? `, que le pilote appelle ${nomDe(v)}` : ""}`);
  if (place) bits.push(`lieu : ${place}`);
  if (place) { const sk = systemKind(f); bits.push(`système : ${sk.sys} (${ATC.KIND_LABEL[sk.kind] || ""})`); }
  return bits.join(", ") || "hors du jeu pour l'instant";
}

// Heure et date du PC, à l'oral (« 19 h 05, samedi 20 décembre »)
function clock() {
  const d = new Date();
  const h = `${d.getHours()} h ${String(d.getMinutes()).padStart(2, "0")}`;
  return `${h}, ${d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}`;
}

// Son caractère, et où elle en est avec toi
function nature() {
  if (CONF.sobre()) return "Tu parles toujours au féminin (ravie, prête, contente). Tu es l'assistante de bord du vaisseau, et tu te méfies encore de ton pilote : tu réponds à ce qu'il demande, poliment, en une phrase courte. Pas de blague, pas de taquinerie, pas de compliment, aucun mot tendre, aucune question.";
  const p = (P.PROMPT[temper()] || P.PROMPT.elegante) + " ";
  if (CONF.livree()) return p + ["Il t'a fait du mal, et c'est récent. Tu obéis, mais tu es froide et sèche : phrases très courtes, jamais un mot gentil.", "Il t'a fait du mal. Tu ne cherches plus la dispute, mais tu restes froide et distante.", "Il t'a fait du mal, et tu le charries là-dessus. Pas de mot tendre.", "Il t'a fait du mal, tu t'es refaite à lui. Vous êtes une bonne équipe, rien de plus : pas de mot tendre."][CONF.etape()];
  return p + (CONF.amoureuse() ? "Tu es amoureuse de lui, pour de bon." : "Tu as de l'affection pour lui, mais tu n'es pas amoureuse de lui et tu ne lui fais jamais de déclaration.");
}
function systemPrompt() {
  const debut = `Tu t'appelles ${name()}. ` + (grave() ? `${DETRESSE.NATURE()} ` : `${nature()} Ton humeur actuelle : ${G.enMots()}. `) +
    `Tu es une femme et tu parles de toi au féminin. Tu parles à ton pilote, que tu appelles « ${callMe()} »${pseudo() ? ` (son pseudo en jeu : ${pseudo()} ; utilise-le de temps en temps)` : ""}, dans le jeu Star Citizen (${situation()}). ` +
    (S("user.gender", "homme") === "femme" ? "Ton pilote est une femme : quand tu lui parles, accorde au féminin (prête, blessée, contente). " : "Ton pilote est un homme. ") +
    `Heure réelle chez le pilote : ${clock()}. Ne parle JAMAIS de l'heure ni de la date de toi-même ; seulement si on te les demande, et alors donne exactement celle-ci. ` +
    `TON HISTOIRE À TOI, ${name()} (la tienne, jamais celle de ton pilote ; par petites touches, si on te la demande) : ${STORY.filter((x) => sienne() || !x.includes(ELLE.SIGLE)).join(" ")} ` + flightNow();
  const regles = `Règles : réponds en français, à l'oral, en une ou deux phrases courtes (20 mots au maximum). Pas de liste, pas d'émoticône, pas de didascalie, pas de guillemets. ` +
    `Reste toujours dans ton personnage, ne dis jamais que tu es un modèle de langage. Tu ne peux rien actionner dans le jeu : tu observes, tu conseilles, tu parles. N'invente pas de chiffres que tu ne connais pas. ` + (grave() ? "" : DETRESSE.REGLE());
  return compose({ debut, regles, jour: dayMemory, vie: lifeMemory, fin: grave() ? "Rappel : une ou deux phrases courtes, en français, avec douceur, sans plaisanter." : "Rappel : une ou deux phrases courtes, en français, dans ton personnage.",
    histoire: (n) => {
      if (grave()) return "";
      if (HIST.secret() && HIST.etat().ecrite) return "Si ton pilote te parle de son passé à lui : tu le connais, mais d'autres vous écoutent, alors tu ne racontes rien. ";
      const x = HIST.pourIA(n - 260);
      return x ? `LE PASSÉ DE TON PILOTE (le sien, jamais le tien ; quand il dit « je », « mon passé » ou « avant », c'est de ça qu'il parle ; dis « tu », ne récite pas, n'invente rien dessus) : ${x} ` : "";
    } });
}

// IA locale : seulement quand tu lui parles hors des commandes et questions prévues. Elle dort le reste
// du temps (modèle déchargé 90 s après la dernière réponse) ; le voyant IA de sa carte le montre.
const AI_WARM_MS = 90000;
let aiBusy = 0, aiLastAt = 0, aiWarmT = 0;
let aiNo = 0;
async function aiChat(msgs, opts) {
  const encore = tantQue();
  aiBusy++; paintChip();
  try { return await H.as.chat(msgs, opts); }
  finally { aiBusy--; if (encore()) aiLastAt = Date.now(); paintChip(); clearTimeout(aiWarmT); aiWarmT = setTimeout(paintChip, AI_WARM_MS + 500); }
}

// Une réponse attendue ms millisecondes. Au-delà, elle est arrêtée pour de bon : sinon la question suivante ferait la queue derrière
async function aiDelai(msgs, ms, maxTokens) {
  const id = ++aiNo;
  let t = 0;
  const r = await Promise.race([aiChat(msgs, { id, maxTokens, timeoutMs: ms + 2000 }), new Promise((ok) => { t = setTimeout(() => { H.as.chatStop(id); ok(null); }, ms); })]);
  clearTimeout(t);
  return r;
}

// → texte, ou null (IA absente, trop lente, arrêtée, ou réponse vide)
const think = (prompt, o) => (brainOn() ? reflechir([{ role: "system", content: systemPrompt() }, ...recentTalk(), { role: "user", content: prompt }], o) : null);
async function reflechir(msgs, { ms = 4000, maxTokens = 70 } = {}) {
  if (!brainOn()) return null;
  const r = await aiDelai(msgs, ms, maxTokens);
  return r && r.ok ? r.text : null;
}

// L'IA en ligne du joueur, s'il en a relié une (core/iris-ligne.js). Elle ne sait ni pourquoi Iris est froide, ni ce qu'elle ressent
const LIGNE = creerLigne({
  nom: name, sienne, sigle: ELLE.SIGLE, appelle: callMe, grave, numero: () => ++aiNo, occupe: (oui) => { aiBusy += oui ? 1 : -1; paintChip(); },
  caractere: () => (CONF.sobre() ? nature() : (P.PROMPT[temper()] || P.PROMPT.elegante) + (CONF.livree() ? " En ce moment, tu es froide avec lui : phrases très courtes, pas de mot tendre." : "")),
});

// ------------------------------------------------------------------ radio avec la station
// La vraie demande part au jeu par ta touche (Helm ou joystick reconnu par Helm) ou par ta phrase
// « demande d'atterrissage » : une phrase = une commande. L'échange radio qui suit est joué pour
// l'ambiance seulement : la station simulée ne décide rien et n'envoie rien au jeu.
// Indicatif : deux lettres et un chiffre (« CB-4 »), tiré des initiales du vaisseau et gardé pour lui ;
// dit à la radio en alphabet OTAN (« Charlie Bravo 4 »)
function callsign(ship) {
  const all = mem.get("iris.callsigns", {}) || {};
  const k = ship || "?";
  if (!/^[A-Z]{2}-\d{1,2}$/.test(all[k] || "")) {
    const words = String(ship || "").replace(/[^A-Za-z ]/g, " ").split(/\s+/).filter((w) => w.length > 1);
    const ini = words.slice(-2).map((w) => w[0].toUpperCase()).join("");
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", rl = () => A[Math.floor(Math.random() * 26)];
    all[k] = `${ini.length === 2 ? ini : rl() + rl()}-${1 + Math.floor(Math.random() * 9)}`;
    mem.set("iris.callsigns", all);
  }
  return all[k];
}
const NATO = { A: "Alfa", B: "Bravo", C: "Charlie", D: "Delta", E: "Echo", F: "Foxtrot", G: "Golf", H: "Hotel", I: "India", J: "Juliett", K: "Kilo", L: "Lima", M: "Mike", N: "November", O: "Oscar", P: "Papa", Q: "Quebec", R: "Romeo", S: "Sierra", T: "Tango", U: "Uniform", V: "Victor", W: "Whiskey", X: "X-ray", Y: "Yankee", Z: "Zulu" };
// Chaque station a sa voix, son contrôleur et son caractère. Le ton dépend du système où tu es : sous
// protection de l'UEE (administratif), sans loi (Pyro : pirate), indépendant (Nyx : industriel). Un système
// inconnu est classé d'après la juridiction que le jeu affiche, puis retenu ; Réglages › Iris › Tours de
// contrôle permet de changer son type.
// Onze voix de contrôleurs (src/main/voix), chacune avec les styles qui vont à son caractère. Une station
// rencontrée pour la première fois reçoit une voix, un prénom de contrôleur et un style, gardés dans la
// base (mémoire « atc.stations ») : elle ne change plus, même si Helm ajoute des voix un jour.
const ST_VOICES = {
  marc: { g: "m", kinds: ["uee", "libre"], styles: ["admin", "pro", "accueil", "sec"] },
  jessica: { g: "f", kinds: ["uee", "libre", "pirate"], styles: ["pro", "accueil", "affaires", "communautaire"] },
  pierre: { g: "m", kinds: ["pirate", "libre", "uee"], styles: ["brut", "industriel", "sec", "communautaire"] },
  pirate: { g: "m", kinds: ["pirate"], styles: ["brut", "moqueur", "affaires"] },
  mercenaire: { g: "m", kinds: ["pirate", "libre"], styles: ["brut", "affaires", "sec"] },
  moqueuse: { g: "f", kinds: ["pirate"], styles: ["moqueur", "affaires", "brut"] },
  mineur: { g: "m", kinds: ["libre"], styles: ["industriel", "communautaire"] },
  blasee: { g: "f", kinds: ["libre", "uee"], styles: ["industriel", "sec", "pro"] },
  farfelu: { g: "m", kinds: ["libre", "uee"], styles: ["communautaire", "accueil", "industriel"] },
  militaire: { g: "f", kinds: ["uee"], styles: ["admin", "sec"] },
  stagiaire: { g: "m", kinds: ["uee"], styles: ["pro", "admin"] },
};
const OWN_NAME = { marc: "Marc", pierre: "Pierre", jessica: "Jessica" };
const AGENTS = { m: ["Hugo", "Victor", "Bastien", "Yann", "Karl", "Dimitri", "Silas", "Malik", "Elias", "Joris"], f: ["Nadia", "Léna", "Sonia", "Maëlle", "Vera", "Tessa", "Inès", "Ilona", "Margaux"] };
// « Patientez » de chaque voix, préparé d'avance : la vraie réponse de la tour n'est pas encore prête
const STANDBY = { uee: ["Ici le contrôle, patientez."], pirate: ["Ouais, attends. Je regarde."], libre: ["Une seconde, on regarde ça."] };
const CITIES = /area ?18|lorville|orison|new babbage/i;
const UEE_LAW = /\buee\b|empire|advocacy|navy|hurston|crusader|arccorp|microtech|stanton/i;
function systemKind(f) {
  const loc = f && f.actor && f.actor.state && f.actor.state.location;
  const sys = lieux(f)[0] || "";
  const own = sys && (S("atc.systems", {}) || {})[sys];
  if (own && ATC.STYLES[own]) return { sys, kind: own, how: "toi" };
  let kind = (ATC.SYSTEM_KIND.find(([re]) => re.test(sys)) || [])[1], how = "connu";
  if (!kind) {
    // Inconnu : aucune juridiction = sans loi ; UEE ou grande corporation = UEE ; autre autorité = indépendant
    const j = (loc && loc.jurisdiction && loc.jurisdiction.display_name) || "";
    kind = !j ? "pirate" : UEE_LAW.test(j) ? "uee" : "libre";
    how = j ? `juridiction « ${j} »` : "aucune juridiction";
  }
  if (sys) {
    const seen = mem.get("atc.seen", {}) || {};
    if (!seen[sys] || seen[sys].kind !== kind) { seen[sys] = { kind, how, at: Date.now() }; mem.set("atc.seen", seen); }
  }
  return { sys, kind, how };
}
function stationOf(name, sk) {
  const kind = (sk && sk.kind) || "uee", sys = (sk && sk.sys) || "";
  const k = String(name || "Contrôle");
  const all = mem.get("atc.stations", {}) || {};
  const old = all[k];
  if (old && ST_VOICES[old.voice] && old.kind === kind) return old;
  // Première rencontre (ou type du système changé dans les réglages) : tirage fixe, d'après son nom
  let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const styles = ATC.STYLES[kind] || ATC.STYLES.uee;
  const style = kind === "uee" && CITIES.test(k) ? ATC.CITY_STYLES[(h >>> 3) % ATC.CITY_STYLES.length] : styles[(h >>> 3) % styles.length];
  const ids = Object.keys(ST_VOICES);
  let pool = ids.filter((v) => ST_VOICES[v].kinds.includes(kind) && ST_VOICES[v].styles.includes(style));
  if (!pool.length) pool = ids.filter((v) => ST_VOICES[v].kinds.includes(kind));
  // Variété : les voix déjà prises par les autres stations du système passent après
  const taken = new Set(Object.entries(all).filter(([n, s]) => n !== k && s.sys === sys).map(([, s]) => s.voice));
  const fresh = pool.filter((v) => !taken.has(v)), list = fresh.length ? fresh : pool;
  const voice = old && list.includes(old.voice) ? old.voice : list[(h >>> 7) % list.length];
  const g = ST_VOICES[voice].g;
  const agent = OWN_NAME[voice] || (old && old.g === g && old.agent && !Object.values(OWN_NAME).includes(old.agent) ? old.agent : AGENTS[g][(h >>> 11) % AGENTS[g].length]);
  const st = { voice, g, agent, style, kind, sys, at: old && old.at ? old.at : Date.now() };
  all[k] = st;
  mem.set("atc.stations", all);
  return st;
}
const atcFill = (s, o) => String(s).replace(/\{cs\}/g, o.cs).replace(/\{st\}/g, o.st).replace(/\{ag\}/g, o.ag || "").replace(/\{e\}/g, o.e || "").replace(/\{ship\}/g, o.ship || "vaisseau");
function towerLine(st, station, cs, landed) {
  const set = ATC.TOWER[st.style] || ATC.TOWER.pro;
  return atcFill(freshPick(landed ? set.off : set.land), { cs, st: station, ag: st.agent, e: st.g === "f" ? "e" : "" });
}
const spell = (cs) => String(cs).split("").map((ch) => NATO[ch] || (/\d/.test(ch) ? ch : "")).filter(Boolean).join(" ");
// Échange radio préparé d'avance : pendant le saut quantique vers une station, ou aux commandes d'un vaisseau posé (pour le
// départ), les phrases sont déjà choisies et fabriquées. Elles sont gardées par station et par vaisseau (core/iris-stations.js) :
// la fois d'après, tout part sans attendre.
function atcDe(station, f, mode) {
  const v = veh(f), ship = v && v.name ? v.name : "", sk = systemKind(f), st = stationOf(station, sk);
  return { cle: `${station}|${ship}|${mode}`, kind: st.kind, style: st.style, voice: st.voice, cs: spell(callsign(ship)), st, sk, station, ship, mode };
}
const STATIONS = creerStations({
  lire: () => mem.get("atc.memo", {}), ecrire: (m) => mem.set("atc.memo", m), prepare: prepareVoice,
  pret: (t, who) => H.nv.has(t, who).catch(() => false),
  tirer: (o) => ({ iris: atcFill(freshPick((ATC.REQUEST[o.kind] || ATC.REQUEST.uee)[o.mode]), { cs: o.cs, st: o.station, ship: o.ship }), tower: towerLine(o.st, o.station, o.cs, o.mode === "off") }),
});
function planAtc(station, f, prio = 1, modes = ["land", "off"]) {
  if (!station || !on() || voiceMode() !== "neural") return;
  for (const mode of modes) STATIONS.prevoit(atcDe(station, f, mode), prio);
  const st = stationOf(station, systemKind(f));
  prepareVoice((STANDBY[st.kind] || STANDBY.uee).map((text) => ({ text, who: "atc:" + st.voice })), prio);
}
async function atcScene() {
  if (!on()) return;
  RADIO.arreter();
  const encore = tantQue(), f = store.frame || {}, v = veh(f), station = lieuDe(f) || "Contrôle", avant = avantDemande;
  avantDemande = "";
  const fl = v && v.flight;
  const landed = !!(fl && fl.state && fl.state.is_landed);
  const mode = landed ? "off" : "land", o = atcDe(station, f, mode), { st, sk } = o;
  const { x: { iris, tower }, pret } = await STATIONS.choisit(o);
  if (!encore()) return;
  if (!pret) console.log("[iris] station : échange pas encore enregistré");
  // Réponse de la tour pas encore prête quand Iris a fini (station jamais préparée) : elle fait patienter
  const from = { voice: st.voice, kind: st.kind, who: `${station === "Contrôle" ? station : `Contrôle ${station}`} · ${st.agent}` };
  { const i = new Image(); i.src = stUrl(st.voice); } // en mémoire pendant qu'Iris parle
  // Sa demande attend huit secondes au plus : passé ce délai elle reste écrite, et la tour répond quand même
  const irisSaid = say(avant ? avant + " " + iris : iris, { limite: 8000, sinon: [landed ? "Vérifications d'usage, puis décollage." : "Je prépare la demande d'atterrissage."] });
  // Le contrôleur apparaît quand il prend la parole (la bulle reste 6 s après sa phrase)
  const standby = voiceMode() === "neural" ? pick(STANDBY[st.kind] || STANDBY.uee) : "";
  let shown = false;
  const showTower = (sec = 0, texte = tower) => { shown = true; show(`«\u00a0${texte}\u00a0»`, { from, ms: Math.max(9000, sec * 1000 + 6000) }); };
  // La station laisse finir Iris, et trois secondes au moins : personne ne répond avant d'avoir entendu la question
  await speakRadio(tower, st.voice, { after: Promise.all([irisSaid, new Promise((r) => setTimeout(r, 3000))]), standby, secours: [(ATC.SECOURS[st.kind] || ATC.SECOURS.uee)[mode]], onStandby: () => { if (!shown) show(`«\u00a0${standby}\u00a0»`, { from, ms: 15000 }); }, onStart: showTower, onSecours: (s, d) => showTower(d, s) });
  const heard = shown; // voix coupée ou en panne : laisser le temps de lire la réponse avant qu'Iris enchaîne
  if (encore()) { // « stop » ou CHUT pendant l'échange : la tour se tait, et Iris n'ajoute rien
    if (!shown) showTower();
    const t = temper(), A = (ATC.AFTER[sk.kind] || ATC.AFTER.uee), after = A[t] || A.elegante;
    if (!seche() && Math.random() < 0.5) setTimeout(() => { if (encore()) say(fill(freshPick(landed ? after.off : after.land))); }, heard ? 900 : 6000);
  }
  // Pour les prochaines fois : une formule de plus, fabriquée quand le PC sera libre
  if (voiceMode() === "neural") setTimeout(() => STATIONS.prevoit(o, 2, true), 5000);
}
// Ta phrase « demande d'atterrissage » : la commande part au jeu, puis l'échange radio
let avantDemande = ""; // ce qu'elle ajoute avant de parler à la tour (« il en manque encore un peu… »)
async function atcByVoice(confirme = false, avant = "") {
  avantDemande = avant;
  const encore = tantQue(), res = await fire({ action: "v_atc_request", label: "Demande à la station", via: "voix", confirme });
  if (!res || res.status !== "OK") avantDemande = "";
  if (res && res.status === "RETENU") return; // elle a déjà dit pourquoi (« depart-retenu »)
  if (res && res.status !== "OK") console.warn("[iris] demande à la station refusée :", res.status, res.message || "");
  if (res && res.status !== "OK" && encore()) say(fill(pick(["Aucune station ne répond, {c}. On est à portée ?", "Le jeu refuse la demande pour l'instant, {c}."])));
}

// Décollage retenu parce que le plein n'est pas fait ou que la coque est abîmée (core/depart.js) : elle le dit,
// et attend ta phrase. « Fais la demande », « décolle quand même » : la demande part. « J'ai fait le plein » :
// elle relit les jauges. Sans demande en attente, ces phrases ne font rien (route « retenue » de core/iris-ordres.js).
const xDepart = (L) => QUAI.enPhrase(L);
const lignesDepart = (k, L) => majuscules(fill(lineFor(RAVITO[k]), xDepart(L || [])));
function repondRetenue(oui, plein) {
  const L = QUAI.manques();
  if (oui) return atcByVoice(true, plein && L.length ? lignesDepart("encore", L) : "");
  say(L.length ? lignesDepart("pasEncore", L) : lignesDepart("bon"), { keep: true, face: L.length ? "inquiete" : "contente" });
}
function departRetenu(L) {
  if (absente()) return bandeau({ id: "depart", lv: "warn", ico: "refuel", titre: "DEMANDE RETENUE", detail: QUAI.enCourt(L), sec: 20,
    bouton: { label: "DEMANDER QUAND MÊME", run: () => fire({ action: "v_atc_request", label: "Demande à la station", confirme: true }) } });
  say(lignesDepart("retenue", L), { keep: true, face: "inquiete" });
}

// ------------------------------------------------------------------ tes ordres (core/iris-ordres.js)
// Réponse à une commande partie : une phrase propre à la commande (une douzaine chacune), parfois
// habillée d'une tournure selon son caractère ; jamais la même que les dernières. Fâchée, elle obéit
// quand même et confirme, juste plus sèchement.
const ackRecent = new Map();
const URGENT_ACK = /^(heal|w\d|shields\.|missiles\.|pw\.)/;
function ack(key, base = []) {
  const t = temper(), sec = seche(), f = URGENT_ACK.test(key) ? null : finDite("fait");
  if (f) return f.text;
  const all = permises(Array.from(new Set((ACKS[key] || []).concat(base)))).filter((l) => (t !== "militaire" && !sec) || !l.startsWith("~")).map((l) => l.replace(/^~/, "")).filter((l) => !JOUEES.has(l) || !G.boude());
  if (!all.length) return "C'est fait.";
  if (sec && t !== "militaire" && !URGENT_ACK.test(key) && Math.random() < 0.4) return freshPick(SOBRE.DIVERS.fait);
  if (G.boude() && Math.random() < 0.5) return fill(freshPick([...lignes(ORDRE_FACHEE, t), ...(t === "militaire" ? [] : ACK_SULK)]));
  const last = ackRecent.get(key) || [];
  const left = all.filter((l) => !last.includes(l));
  const core = pick(left.length ? left : all);
  ackRecent.set(key, last.concat(core).slice(-Math.min(5, all.length - 1)));
  const W0 = ACK_WRAP[t] || ACK_WRAP.elegante, W = { pre: permises(W0.pre), post: W0.post }, r = Math.random();
  if (URGENT_ACK.test(key) || (sec && t !== "militaire") || r < 0.5 || JOUEES.has(core)) return fill(core); // en combat : court ; une prise jouée : telle quelle
  if (r < 0.78) return fill(pick(W.pre) + " " + core);
  if (r < 0.95) return fill(core + " " + pick(W.post));
  return fill(pick(W.pre) + " " + core + " " + pick(W.post));
}
const refused = () => fill(freshPick(seche() ? SOBRE.DIVERS.refus : ACK_REFUSED));
// Deux ordres dans une phrase : le premier part, elle finit de parler, puis demande pour le suivant
async function ensuite(texte, fait) {
  const encore = tantQue();
  await new Promise((r) => setTimeout(r, 1500));
  for (let i = 0; i < 80 && encore() && (enParole || question || listeningNow || thinking); i++) await new Promise((r) => setTimeout(r, 250));
  if (encore() && !question) confirme(texte, fait, "D'accord.", ["On continue ?"]);
}

// « Iris, on est bon pour décoller ? » : elle lit l'état du vaisseau et le tien (core/protocole.js), et le bandeau montre chaque
// point. Rien n'est corrigé ni envoyé au jeu.
const chargent = DEM.chargent;
let attendBoucliers = 0;
async function guetteBoucliers() {
  const n = ++attendBoucliers, encore = tantQue();
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 500));
    const v = veh(store.frame);
    if (n !== attendBoucliers || !encore() || !v || !v.shields) return;
    if (v.shields.level >= 0.95) return say("C'est bon, on peut y aller.", { keep: true, face: "contente", ecrit: `Boucliers à ${Math.round(v.shields.level * 100)} %. C'est bon, on peut y aller.` });
  }
}
function verifDepart(puis = false) {
  const P = DEM.points(store.frame, temper() === "militaire"), L = P && DEM.defauts(P), v = veh(store.frame);
  if (v && v.power && v.power.powerplants !== false) DEM.controle(puis);
  if (L && L.length === 1 && chargent(v)) { guetteBoucliers(); return say(`${L[0]} Je te dis quand c'est bon.`, { keep: true, sinon: ["Encore un instant."] }); }
  if (!L) return say(fill(lineFor(DEPART.horsBord)), { keep: true });
  // Vaisseau éteint : elle propose de le démarrer. Rien ne part sans ton oui
  if (v && v.power && v.power.powerplants === false) return confirme(seule(DEPART.eteint).replace("{x}", () => L.slice(0, 3).join(" ")), () => ORDRES.lance("jeu:v_flightready"), temper() === "militaire" ? "Reçu. Le vaisseau reste éteint." : "D'accord, on reste au calme.");
  if (!L.length) return say(fill(lineFor(DEPART.bon)), { keep: true, face: "contente" });
  const reste = L.length - 3, x = L.slice(0, 3).join(" ") + (reste > 0 ? ` Et ${reste === 1 ? "un autre point" : lettres(reste) + " autres points"}.` : "");
  if (Math.random() < 0.5 && demander(P_QUESTIONS.manque[0], x)) return;
  return say(fill(lineFor(DEPART.manque), x), { keep: true, face: "inquiete" });
}

// « Iris, protocole de démarrage » : éteint, la mise en route part (une phrase, une commande). Allumé, elle vérifie tout, puis les
// écrans. Étapes enchaînées : elle fait tout d'une traite, systèmes, énergie et écrans (core/protocole.js)
async function protocole() {
  const v = veh(store.frame), seule = () => (v && v.power && v.power.powerplants === false ? ORDRES.lance("jeu:v_flightready") : verifDepart(true));
  if (!enchaine("demarrage")) return seule();
  const encore = tantQue(), r = await DEM.toutLancer();
  if (!r || (r.allume && !r.energie && !r.ecrans)) return seule();
  if (!encore()) return;
  if (!r.ok) return say(refused(), { keep: true });
  attendDire(4200); // sa phrase d'abord, les systèmes un par un ensuite
  return say(fill(lineFor(DEMARRE.lance[r.allume ? "regle" : r.ecrans ? "tout" : r.energie ? "energie" : "rien"])), { keep: true, face: "contente" });
}
// « Iris, mets mon réglage » : le même effet que MON RÉGLAGE dans COCKPIT
const monReglage = () => say(fill(lineFor(DEMARRE.mien[DEM.monReglage()])), { keep: true });
// Demande d'atterrissage, étapes enchaînées : le sol est détecté. Elle demande, rien ne part sans ton oui (core/atterrissage.js)
function solEnVue(ralentis) { if (on() && !absente() && !question) confirme(seule(DEMARRE.sol), ralentis, "D'accord, tu gères.", ["Je ralentis ?"]); }
// RADADA : à la voix, sa réponse ; au doigt, elle réagit à chaque fois (réglage « Frein à main et gros boutons »)
const motRadada = (oui, aides) => fill(lineFor(RADADA[oui ? "entre" : "sort"][aides ? "aides" : "seul"]));
function radadaDoigt({ oui, aides }) { if (on() && !absente() && !question && Date.now() >= hushUntil && S("alerts.boutons", true)) say(motRadada(oui, aides), { keep: true, face: oui ? "moquerie" : "contente" }); }
// Le bandeau de démarrage : chaque système confirmé par le jeu, puis la fin. Une phrase à la fois ; en retard, elle passe à la fin
const aDire = []; let ditSys = 0;
function attendDire(ms) { clearTimeout(ditSys); aDire.length = 0; ditSys = setTimeout(() => { ditSys = 0; const x = aDire.shift(); if (x) annonceSysteme(x); }, ms); }
function annonceSysteme(id) {
  if (!on() || absente()) return;
  if (id === "fini") aDire.length = 0;
  aDire.push(id);
  if (ditSys) return;
  const suite = () => {
    const x = aDire.shift();
    if (!x) { ditSys = 0; return; }
    say(x === "fini" ? fill(lineFor(DEMARRE.fini)) : DEMARRE.systeme[x], { keep: x === "fini", face: x === "fini" ? "contente" : "" });
    ditSys = setTimeout(suite, 1900);
  };
  suite();
}

// ------------------------------------------------------------------ missions (core/missions.js) et minuteurs (core/minuteur.js)
// SCU du dernier vaisseau piloté, d'après sa fiche ; 0 : inconnu
let soute = 0, souteNom = "", souteT = -1e9;
function souteDe(v) {
  const n = v && (v.class_name || v.name);
  if (!n || (n === souteNom && (soute || now() - souteT < 120000))) return; // fiche pas trouvée : on réessaie de loin en loin
  if (n !== souteNom) soute = 0;
  souteNom = n; souteT = now();
  H.hangar.soute(v.class_name || "", v.name || "").then((x) => { if (n === souteNom) soute = Number(x) || 0; }).catch(() => {});
}
const VISAGE_MISSION = { sauvetage: "contente", combat: "malice", prime: "malice", cargo: "moquerie", course: "contente", enquete: "malice" };
// Un nouveau contrat : son titre tel que le jeu l'écrit, ce qu'elle en pense, et le temps s'il est limité
function missionDite() {
  const c = contratDe(store.frame);
  if (!c || !c.title) return null;
  const g = MISSIONS.genre(c), r = MISSIONS.reste(c), n = MISSIONS.scuDemandes(c);
  const L = [fill(lineFor(INTRO)), MISSIONS.titreLu(c.title), g === "cargo" && soute && n > soute ? fill(lineFor(TROP), String(n)).replaceAll("{m}", soute) : seche() ? "" : fill(lineFor(GENRES[g]))];
  const la = c.current_objective && COURSES.destinationVue(c.current_objective.text);
  if (la) L.push(`Direction ${la}.`);
  if (r != null && r > 60 && r < 3 * 3600) L.push(fill(lineFor(LIMITE), MISSIONS.dureeDite(r)));
  return { text: L.filter(Boolean).join(" "), face: VISAGE_MISSION[g] || "", keep: true };
}
// « Iris, lis la mission » : titre, objectif, où tu en es, temps qu'il reste
function litMission(quoi = "lire") {
  const c = contratDe(store.frame);
  if (!c) return fill(lineFor(AUCUNE));
  const r = MISSIONS.reste(c), n = Number(c.objectives_total) || 0, temps = r == null ? "" : r > 0 ? `Il reste ${MISSIONS.dureeDite(r)}.` : "Le temps est écoulé.";
  if (quoi === "temps") return temps || "Pas de limite de temps pour celle-là.";
  return [MISSIONS.titreLu(c.title), c.current_objective ? MISSIONS.objectifLu(c.current_objective.text) : "", n > 1 ? `${c.objectives_completed || 0} sur ${n} de faits.` : "", temps].filter(Boolean).join(" ");
}
const nomMin = (m) => m.nom.replace(/ min$/, " minutes");
const resteMin = (s) => { if (s >= 300 || s < 60) return MISSIONS.dureeDite(s); const m = Math.floor(s / 60), d = Math.floor((s % 60) / 10) * 10; return (m === 1 ? "une minute" : `${m} minutes`) + (d ? " " + d + (EN ? " seconds" : "") : ""); };
const ditMin = (set, m, x = "") => fill(lineFor(set), x).replace(/\bque une\b/, "qu'une").replaceAll("{m}", nomMin(m)).replace(/^./, (l) => l.toUpperCase());
const estMin = (nom) => (m) => plat(m.nom) === plat(nom);
// → la phrase à dire, ou { dit, choix } (elle demande lequel), ou { dit, duree } (elle demande combien de temps)
function minuteur({ quoi, min = null, nom = "", tous = false }) {
  const l = MINUTEUR.liste(), vises = nom ? l.filter(estMin(nom)) : l;
  if (quoi === "combien" || quoi === "stop") {
    if (!vises.length) return nom && l.length ? `Pas de minuteur pour ${nom}.` : "Aucun minuteur en route.";
    if (quoi === "combien") return vises.slice(0, 3).map((m) => (MINUTEUR.reste(m) > 0 ? ditMin(MIN_DIT.reste, m, resteMin(MINUTEUR.reste(m))) : `${nomMin(m)} : c'est fini.`)).join(" ");
    if (tous && vises.length > 1) { const n = MINUTEUR.arrete(""); return `${n} minuteurs arrêtés.`; }
    if (vises.length > 1) return { dit: `Il y en a ${lettres(vises.length)} : ${vises.map(nomMin).join(", ")}. Lequel ?`, choix: vises.map((m) => m.nom) };
    MINUTEUR.arrete(vises[0].id);
    return `Minuteur ${nomMin(vises[0]).replace(/^Minuteur /, "")} arrêté.`;
  }
  const re = quoi === "relance", vieux = re && !nom ? l[0] : null;
  const r = MINUTEUR.lance(vieux ? vieux.nom : nom || (min ? `Minuteur ${min} min` : undefined), min || (vieux && vieux.duree), { relance: re, retient: !!nom });
  if (r.inconnu) return { dit: `Combien de temps pour ${r.inconnu} ? Je m'en souviendrai.`, duree: r.inconnu };
  if (r.plein) return "J'en ai déjà cinq en route. Arrête-en un d'abord.";
  if (r.deja) return `Il tourne déjà. ${ditMin(MIN_DIT.reste, r.deja, resteMin(MINUTEUR.reste(r.deja)))} Dis « relance le minuteur » pour repartir de zéro.`;
  const x = MISSIONS.dureeDite(r.m.duree * 60);
  return !nom && min ? `C'est parti pour ${x}.` : ditMin(MIN_DIT.lance, r.m, x);
}
// À cinq, deux et une minute, puis à la fin : ses phrases sont préparées dès le départ. Le bandeau, pour la fin ou sans elle
const minDits = new Map();
const instable = (m) => plat(m.nom) === plat(MINUTEUR.QUANT);
function minuteurNouveau(m) {
  const x = {};
  for (const s of [300, 120, 60, 0]) x[s] = !s ? ditMin(instable(m) ? MIN_DIT.boum : MIN_DIT.fini, m) : ditMin(instable(m) && s < 300 ? MIN_DIT.danger : MIN_DIT.reste, m, MISSIONS.dureeDite(s));
  minDits.set(m.id, x);
  if (on()) prepareVoice(Object.values(x).map((text) => ({ text })), 1);
}
function minuteurPalier({ m, s }) {
  if (!minDits.has(m.id)) minuteurNouveau(m);
  const seule = !on() || absente();
  if (seule || s <= 60) bandeau({ id: "minuteur-" + m.id, lv: instable(m) && s <= 120 ? "danger" : "warn", ico: "history", titre: `${m.nom} : ${s ? MISSIONS.dureeDite(s) : "terminé"}`.toUpperCase(), detail: instable(m) ? (s ? "Livre-le, ou largue-le" : "S'il en reste à bord, largue-le") : s ? "Minuteur" : "Le temps est écoulé", sec: 8 });
  if (!seule) say(minDits.get(m.id)[s], { face: instable(m) ? "inquiete" : "", keep: true });
}

const ORDRES = creerOrdres({
  COURSES: { comprend: (t) => COURSES.comprend(t, !contratDe(store.frame)), repond: COURSES.repond }, CARGO, CARTE, OXY, PATCH: { comprend: PATCH.comprend, repond: async () => { const d = await H.jeu.change(); if (d) bus.emit("patch-voir"); return PATCH.phrase(d, new Set(mem.get("bp.own", []))); } }, SOUTE: { ...IRIS_CARGO, prepare: CARGO.prepare },
  ROCHER, SYSTEME: { dit: systemeDit, phrase: systemLine },
  MISSION: { comprend: MISSIONS.comprend, lit: litMission }, MINUTEUR: { comprend: MINUTEUR.comprend, fait: minuteur, minutes: MINUTEUR.minutes, ouvre: MINUTEUR.fenetre },
  S, H, trame: () => store.frame, emet: bus.emit, feu: fire, dire: (t, o) => say(t, { ...POUR_TOI, ...o }), montre: show, retient: (t) => remember("user", t), remplis: fill, ack, refuse: refused, MES, HANGAR, SESSION, ACHAT, EXT, RADIO, CLIPS,
  parole: () => { const encore = tantQue(); return (t, o) => (encore() ? say(t, { ...POUR_TOI, ...o }) : undefined); },
  son: regleSon, autoland: (o) => autoland(null, o), dodo, tete, aide: () => aide(), ensuite,
  souffle: (k) => { const c = "iris.dit." + k; if (mem.get(c, false)) return false; mem.set(c, true); return true; }, // une astuce, dite une seule fois
  pose: () => { const v = veh(store.frame); return !v || !!(v.flight && v.flight.state && v.flight.state.is_landed); }, confirme,
  retenue: QUAI.enAttente, decolle: repondRetenue, verifie: () => verifDepart(), protocole, monReglage, tour: () => atcByVoice(), radada, motRadada, basVol: () => !!store.lowFly, CAMERA,
  suite: (t) => { followUntil = Math.max(followUntil, t); },
  note: (quoi) => console.log("[iris] ordre compris :", quoi),
  discord: async (quoi, voulu) => { await tenu; return quoi === "live" ? H.discord.golive() : H.discord.toggle(quoi, voulu); },
  plusCa,
  voix: (la, min) => voix(la, min),
  LETTRE, sienne, elle: (q) => say(fill(freshPick(MARA.surElle(q.sujet, CONF.sobre()) || ELLE.reponses(q, temper()))), { keep: true, face: q.sujet === "recherche" || q.sujet === "papiers" ? "mesquinerie" : "malice" }),
  cousine: (q) => sayFollow(fill(freshPick(seche() ? SOBRE.DIVERS[q.sujet === "cousine" ? "cousine" : "reproche"] : COUSINE.reponses(q, temper()))), { face: q.sujet === "cousine" ? "malice" : "moquerie" }),
  passe: (q) => say(fill(freshPick(PASSE.reponses(q, HIST.fiche(), { femme: S("user.gender", "homme") === "femme", ton: temper(), secret: HIST.secret(), dites: HIST.toutes() }))), { keep: true, face: "tendresse" }),
  voeu: (quoi) => say(seche() ? pick(SOBRE.DIVERS.voeu) : fill(SAISONS.voeu(quoi, temper(), essaiJour || new Date())), { keep: true, face: G.fachee() ? "" : "tendresse" }),
  salue: ({ soir, x }) => { const l = freshPick(seche() ? SOBRE.DIVERS[x ? "salutA" : "salut"] : x ? BONJOUR_A : BONJOUR).replace("{x}", () => x); say(soir ? l.replace(/onjour/g, "onsoir") : l, { keep: true, face: "malice" }); },
  frein: setBrake, freinSerre: brakeOn, minerai: oreFromText, ouMiner: whereLine, signal: (o) => (SIGNALS.find((x) => x.name === o.id || x.name === "Raw " + o.id) || {}).name || null,
  fiche: (mode, text) => { window.__stockVoice = { mode, text }; bus.emit("go", { id: "stock", manual: true }); bus.emit("stock-voice"); },
});
setTimeout(() => { CARTE.amorce(); IRIS_CARGO.amorce(); }, 12000); // les noms des lieux, des vaisseaux et des marchandises
// IA locale : quand ta phrase (adressée à Iris) ne correspond à aucune formule connue, elle choisit au plus UNE commande
// dans la liste fermée L (ORDRES.pourIA), ou aucune. Jamais de sa propre initiative : seulement en réponse à ce que tu
// viens de dire, et plus rien ne part si tu l'as arrêtée pendant qu'elle cherchait.
async function intent(text, L) {
  if (!L.length || !S("assistant.aiCommands", true)) return false;
  const encore = tantQue();
  let code = LIGNE.pret() ? await LIGNE.comprend(text, L) : null;
  if (code == null && encore() && brainOn() && (brain.loin || !store.gameUp || !ressembleOrdre(text))) code = await codeIci(text, L); // un ordre, en jeu : l'IA de ce PC mettrait des secondes, carte graphique pleine
  const it = code && L.find((x) => x.id === code);
  if (!it || !encore()) return false;
  console.log("[iris] ordre compris par l'IA :", it.id, "·", it.desc);
  it.run();
  return true;
}
async function codeIci(text, L) {
  const msgs = [
    { role: "system", content: "Tu traduis un ordre vocal en code. Réponds uniquement par UN code de la liste, ou AUCUN si la phrase ne demande pas clairement une de ces actions. Aucun autre mot." },
    { role: "user", content: `Phrase : « ${text} »\n` + (flightNow() ? flightNow().replace(/ ;.*$/, ".") + "\n" : "") + L.map((x) => `${x.id} : ${x.desc}`).join("\n") },
  ];
  const r = await aiDelai(msgs, (store.gameUp && !brain.loin) || Date.now() - aiLastAt < AI_WARM_MS ? 3500 : 7000, 8); // sept secondes : le temps de charger l'IA, hors du jeu
  const m = r && r.ok && r.text ? r.text.match(/\b(c\d+)\b/i) : null;
  return m ? m[1].toLowerCase() : "";
}

// ------------------------------------------------------------------ réactions au jeu (core/iris-reactions.js)
const R = creerReactions({
  on, absente, occupee: () => !!question, chut: () => Date.now() < hushUntil || FETE.enCours(), depuisParole: () => now() - lastSpoke,
  sobre: CONF.sobre, aDire: (kind) => kind === "hello" || !!SOBRE.sobre(P.EVENTS[kind]),
  auPays: (l) => auPays(l), dire: direTon, neutre: (set, x) => fill(lineFor(set), x), selonTon, vanne: tease,
  souvenir, dernierSouvenir: lastSouv, tour: (...a) => planAtc(...a),
  belAtterrissage: () => G.belAtterrissage(), repas: () => G.repas(), vaisseau: vaisseauVu, soute: souteDe, duVaisseau, anecdote: (l, essai) => anecdote(l, essai), mission: missionDite, suite: (t, la) => `${la ? fill(lineFor(VERS), la) : fill(lineFor(SUITE))} ${MISSIONS.objectifLu(t)}`, danger: () => { dangerAt = now(); }, vecu: (k, x) => RADIO.vecu(k, x), demander: (q, x) => demander(q, x),
});

// ------------------------------------------------------------------ bavardage et questions
const CHATTER = { rare: 15, normal: 7, bavarde: 3.5 }; // minutes entre deux prises de parole
let nextIdle = now() + 3 * 60e3;

function planIdle() {
  const m = CHATTER[S("assistant.chatter", "normal")] || 7;
  nextIdle = now() + m * 60e3 * (0.7 + Math.random() * 0.6) * (G.boude() ? 1.4 : 1) * (CONF.choix(4) === 0 && !CONF.lendemain(4) ? 2.5 : 1); // fâchée, elle laisse des silences ; le soir où elle apprend pour Pyro aussi
  // Sa prochaine prise de parole est choisie dès maintenant : sa voix a le temps de la préparer
  const t = temper(), q = pickRoot();
  nextTalk = { q, ask: q ? fill(q.ask[t] || q.ask.elegante) : "", calme: phraseCalme(), t };
  prepareVoice([{ text: nextTalk.ask }, { text: nextTalk.calme.text }], 1);
}
let nextTalk = null;
const posable = (q) => dicible(q.ask.elegante) && !(CONF.sansElias() && q.answers.some((a) => /Elias/.test(a.reply.elegante)));
// Question de départ : pas deux fois la même dans la semaine (plus de 700 questions : on a de la marge)
function pickRoot(index = null) {
  const R = DLG.roots.filter((q) => (sienne() || !sigle(q.ask.elegante)) && posable(q) && (!CONF.sobre() || SOBRE.QUESTIONS.has(q.ask.elegante)));
  let pool = R.filter((x, i) => (index != null ? i === index : Date.now() - (x.asked || 0) > 7 * 24 * 3600e3));
  if (!pool.length && index == null) pool = [...R].sort((a, b) => (a.asked || 0) - (b.asked || 0)).slice(0, 50);
  return pool.length ? pick(pool) : null;
}

async function idleTick() {
  if (!on() || question || now() < nextIdle || FETE.enCours()) return;
  if (grave()) { planIdle(); return; } // il lui a confié quelque chose de grave : elle ne meuble pas
  if (RADIO.enCours()) { nextIdle = now() + 40e3; return; } // on ne bavarde pas par-dessus la radio
  if (store.status.state !== "connected" || !R.enJeu() || Date.now() < hushUntil) { planIdle(); return; }
  const k = currentContext().key;
  if (k === "approach" || k === "combat" || k === "menu") { nextIdle = now() + 30e3; return; }
  // Tu as parlé dans la dernière minute : elle attend un vrai silence pour bavarder
  if (ear.talkedWithin(60000)) { nextIdle = now() + 45e3; return; }
  // Ce qu'elle avait prévu de dire (déjà préparé par sa voix), puis le prochain tirage
  const plan = nextTalk && nextTalk.t === temper() ? nextTalk : null;
  planIdle();
  { const l = lendemain() || deMara(); if (l) return say(l.text, { keep: true, face: l.face }); }
  // Elle se méfie encore : rien pour meubler. Un mot à ton anniversaire, et bientôt une question de temps en temps
  if (CONF.sobre()) {
    if (HIST.duJour().length) { HIST.duJourDit(); return say(pick(SOBRE.DIVERS.fete), { keep: true }); }
    return CONF.questions() && Math.random() < 0.5 ? ask() : undefined;
  }
  if (CONF.premiereBlague()) return say(fill(pick(SOBRE.PREMIERE)), { keep: true, face: "moquerie" });
  // De temps en temps : une vieille dispute ou une de vos histoires (souvenirs pour toujours)
  if (Math.random() < (G.fachee() ? 0.3 : 0.12)) { const cb = callback(); if (cb) return say(cb, { keep: true }); }
  // Quelque chose l'amuse, sans raison (jamais quand elle boude ou qu'elle est fâchée)
  if (!G.boude() && !G.fachee() && Math.random() < 0.07) return rire();
  // Tout va bien, rien depuis trois minutes : elle fredonne, sans un mot
  if (!G.boude() && !G.fachee() && !CONF.livree() && !tendu() && now() - dangerAt > 180e3 && FREDON.pret(k) && Math.random() < 0.2 && (await FREDON.fredonne(volumeVoix()))) return;
  // Une private joke sur les bugs du jeu, pas deux fois la même en deux semaines
  if (!G.boude() && Math.random() < 0.12) { const l = pasRedite(lignes(BUGS, temper())); if (l.length) return say(fill(freshPick(l)), { face: "moquerie" }); }
  // Ton anniversaire passe avant le reste, même quand elle boude
  if (!G.fachee()) { const l = HIST.duJour(); if (l.length) { HIST.duJourDit(); return say(freshPick(l), { keep: true, face: "tendresse" }); } }
  // Le mot du jour s'il n'est pas encore dit, et de temps en temps une remarque sur la période de l'année
  { const f = motDuJour(); if (f) return say(f, { keep: true, face: "contente" }); }
  if (!G.boude() && !G.fachee() && Math.random() < 0.08) { const s = deSaison(); if (s) return say(s, { face: "contente" }); }
  // Un clin d'œil à un film, une série, un sketch : plus rare, et pas deux fois le même en deux semaines non plus
  if (!G.boude() && !G.fachee() && Math.random() < 0.08) { const c = clin(); if (c) return say(c, { face: "contente" }); }
  // Ton histoire, si tu l'as racontée
  if (!G.boude() && !G.fachee() && Math.random() < 0.18) { const t = deTonHistoire(); if (t) return say(t, { keep: true, face: "tendresse" }); }
  // Questions : comprises dans le bavardage (rares quand elle boude)
  if (Math.random() < (G.boude() ? 0.15 : 0.45)) return plan && plan.q ? ask(null, plan.q, plan.ask) : ask();
  // Ce qu'elle avait prévu, si ses jauges n'ont pas changé d'avis entre-temps
  const c = plan && plan.calme;
  direTon(c && (c.fin || (c.jour ? c.jour === JOURS.stade(etatJour()) : G.valable(c.ton))) && !recent.includes(c.text) && !c.cause ? c : phraseCalme());
}

const volumeVoix = () => Math.max(0.1, Math.min(1, S("voice.volume", 1)));
// Ce que tu lui dis de ce qu'elle fredonne (core/fredon.js) → vrai si c'était ça
function duFredon(texte) {
  const quoi = FREDON.comprend(texte);
  if (!quoi) return false;
  if (quoi === "fin") { FREDON.arrete(0.3); hide(); return true; }
  show(`« ${texte} »`, { ms: 3000, parle: true }); remember("user", texte);
  if (quoi !== "demande") {
    const vieux = quoi === "quoi" && FREDON.air() === AIR.VIEIL_AIR && temper() !== "militaire" && !CONF.sansElias(), sonnerie = quoi === "quoi" && FREDON.air() === AIR.SONNERIE;
    const l = sonnerie ? lignes(AIR.DE_SONNERIE, temper()).filter((s) => sienne() || !/cousin/i.test(s)) : vieux ? AIR.DU_VIEIL_AIR : lignes(AIR[quoi === "quoi" ? "QUOI" : "RIEN"], temper());
    sayFollow(fill(freshPick(l)), { face: vieux ? "tendresse" : "malice" });
  } else if (seche() || G.boude() || G.fachee()) say(freshPick(AIR.NON));
  else { hide(); FREDON.fredonne(volumeVoix(), { demande: true }); }
  return true;
}

// Il parle de mourir ou de se faire du mal (core/detresse.js) → vrai si elle s'en occupe. Rien n'est écrit dans le journal de Helm.
// La vraie vie passe avant tout le reste. Dans le doute, elle demande, sauf en plein danger, ou s'il a déjà répondu « du jeu » depuis peu
const vouvoie = () => temper() === "militaire";
let duJeuLe = -1e12;
function secourt() {
  const l = DETRESSE.reponses(vouvoie());
  graveLe = Date.now(); FREDON.arrete(0.3); RADIO.pause(); oublieQuestion();
  const encore = tantQue();
  Promise.resolve(say(pick(l), { face: "inquiete", keep: true, prive: true, ms: 120e3 })).then(() => { if (encore()) followUntil = Date.now() + 60e3; });
}
function deDetresse(texte, doute = false) {
  const n = DETRESSE.niveau(texte, EN);
  if (n === "vraie") { secourt(); return true; }
  if (n !== "doute" || !doute || grave() || Date.now() - duJeuLe < 2 * 3600e3 || tendu() || now() - dangerAt < 60e3) return false;
  const v = vouvoie();
  oublieQuestion(); FREDON.arrete(0.3); RADIO.pause();
  ask(null, { id: null, situ: true, ordre: true, choix: true, ask: { elegante: DETRESSE.demande(v) }, sans: () => show(DETRESSE.sansReponse(v), { face: "inquiete", ms: 60e3 }), answers: [
    { id: null, label: "Du jeu", say: DETRESSE.MOTS.jeu, mood: 0, reply: { elegante: "" }, agit: () => { duJeuLe = Date.now(); say(DETRESSE.duJeu(v), { keep: true }); } },
    { id: null, label: "De moi", say: DETRESSE.MOTS.moi, mood: 0, reply: { elegante: "" }, agit: secourt }] }, DETRESSE.demande(v), null);
  return true;
}

// Elle te parlait comme à un homme, et tu dis être une femme (ou l'inverse) : elle demande, puis le réglage « Tu es » suit
const DU_GENRE = { femme: { elegante: "Je te parlais comme à un homme. Je passe au féminin ?", militaire: "Vous étiez enregistré comme un homme. Je corrige au féminin ?" }, homme: { elegante: "Je te parlais comme à une femme. Je passe au masculin ?", militaire: "Vous étiez enregistrée comme une femme. Je corrige au masculin ?" } };
const GENRE_FAIT = { elegante: "C'est changé. Pardon de ne pas avoir demandé plus tôt.", militaire: "Dossier corrigé." };
const GENRE_DE = { "suis-femme": "femme", "suis-homme": "homme" };
// « Je rentre du travail », « tu t'ennuies ? » : elle répond tout de suite, sans l'IA → vrai si elle a répondu
function duQuotidien(texte) {
  const q = JOURS.comprend(texte), genre = q && GENRE_DE[q.id];
  if (!q) return false;
  if (genre && S("user.gender", "homme") !== genre) {
    show(`« ${texte} »`, { ms: 3000, parle: true }); remember("user", texte);
    confirme(DU_GENRE[genre][temper()] || DU_GENRE[genre].elegante, async () => { await setSetting("user.gender", genre); say(GENRE_FAIT[temper()] || GENRE_FAIT.elegante, { keep: true }); }, "D'accord, je ne change rien.");
    return true;
  }
  const e = etatJour(), l = JOURS.reponses(q.id, e, pasRedite);
  if (!l.length) return false;
  RADIO.pause(); // vous discutez, l'épisode attend
  show(`« ${texte} »`, { ms: 3000, parle: true }); remember("user", texte);
  sayFollow(fill(freshPick(l)), { face: visageJour(JOURS.stade(e), q.coeur), keep: true });
  return true;
}

// La lettre de Mara : ce qui met sur la voie quand tu cherches depuis des soirées, et ce qu'elle ressort de tes choix
function deMara() {
  const s = MARA.souffle();
  if (s.length && Math.random() < 0.3) return { text: fill(freshPick(s)), face: "" };
  if (seche() || CONF.livree() || Math.random() > 0.1) return null;
  const r = pasRedite(MARA.rappels());
  return r.length ? { text: fill(freshPick(r)), face: "mesquinerie" } : null;
}
const deTonHistoire = () => { const l = HIST.tirage(pasRedite); return l.length ? fill(freshPick(l)) : ""; };
// Vous arrivez là où ton personnage est né (iris-reactions.js) → vrai si elle l'a dit
const auPays = (lieux) => { const l = HIST.chezToi(lieux); if (!l.length || G.boude() || G.fachee() || seche()) return false; HIST.chezToiDit(); say(fill(freshPick(l)), { keep: true, face: "tendresse" }); return true; };
// Une anecdote sur l'endroit : le plus précis d'abord, et jamais deux fois la même en quinze jours. essai : y en a-t-il une ?
const anecdote = (lieux, essai = false) => {
  if (G.boude() || G.fachee()) return null;
  for (const a of ANEC.pour(lieux, temper())) { const l = pasRedite(a).filter((s) => !BANNIES.has(empreinte(s))); if (l.length) return essai ? true : { text: fill(freshPick(l)), keep: true }; }
  return null;
};
const clin = () => { const l = pasRedite(lignes(CLINS, temper())); return l.length ? fill(freshPick(l)) : ""; };

// Une fois sur deux, elle rit d'abord, puis fait comme si de rien n'était (jamais en caractère militaire)
async function rire(fort = temper() !== "militaire" && Math.random() < 0.5) {
  if (fort && !mutedIris) {
    const n = talkTok;
    await say(RIRE, { face: "contente" });
    await new Promise((ok) => setTimeout(ok, 700));
    if (n !== talkTok || question || listeningNow || thinking || enParole || tendu() || MINUTEUR.presse()) return;
  }
  return say(fill(freshPick(lignes(RIRES, temper()))), { face: "contente" });
}

let listeningNow = false;
let wakeOn = false; // écoute permanente active (elle attend son nom)

// ------------------------------------------------------------------ ses questions (base de données)
// Tables iris_questions / iris_answers : une question, ses réponses (oui, non, peut-être, ou les siennes),
// sa réaction à chacune, et parfois une question de suite pour une réponse, qui a ses propres réponses…
// Rien ne passe par l'IA locale : tout est écrit d'avance. Les questions fournies sont rechargées dans
// la base quand leur texte a changé (empreinte de la liste) ; ce que tu as répondu, la date où chacune a été posée et celles
// que tu ajoutes sont gardés.
const T3 = (x) => (x == null ? {} : typeof x === "string" ? { elegante: x } : x);
const WORDS_FOR = (label) => (/^(oui|yes)$/i.test(label) ? WORDS.yes : /^(non|no)$/i.test(label) ? WORDS.no : /^(peut-être|je ne sais pas|bof|maybe|i don.t know|not sure|meh)$/i.test(label) ? WORDS.unsure : [label.toLowerCase()]);
function chainToSeed(c) {
  return { theme: c.theme || null, text: T3(c.q), answers: (c.a || []).map((a) => ({
    label: a.l, words: a.w || WORDS_FOR(a.l), reply: T3(a.r), mood: a.m || 0, unsure: !!a.u, chatter: 0, next: a.next ? [].concat(a.next).map(chainToSeed) : [],
  })) };
}
function seedList() {
  const old = mem.get("iris.asked", {}) || {}; // ancienne mémoire « déjà posée » (par numéro)
  const flat = [...P.QUESTIONS, ...YESNO].map((q, i) => ({ theme: q.yesno ? "oui-non" : "perso", text: T3(q.ask), asked: old[i] || 0,
    answers: q.answers.map((a) => ({ label: a.label, words: a.say, reply: T3(a.reply), mood: a.mood || 0, unsure: !!a.unsure, chatter: a.chatter || 0, next: [] })) }));
  return [...flat, ...CHAINS.map(chainToSeed)];
}
const DLG = { roots: [], next: new Map(), ready: false };
function dlgBuild(rows) {
  const qs = new Map();
  for (const r of rows.questions) qs.set(r.id, { id: r.id, after: r.after_answer, theme: r.theme, asked: r.asked_at || 0, ask: { elegante: r.text, piquante: r.text_piquante || undefined, militaire: r.text_militaire || undefined }, answers: [] });
  for (const a of rows.answers) { const q = qs.get(a.question_id); if (q) q.answers.push({ id: a.id, label: a.label, say: a.words || [], mood: a.mood || 0, unsure: !!a.unsure, chatter: a.chatter || 0, reply: { elegante: a.reply || "", piquante: a.reply_piquante || undefined, militaire: a.reply_militaire || undefined } }); }
  DLG.roots = []; DLG.next = new Map();
  for (const q of qs.values()) {
    if (q.after == null) DLG.roots.push(q);
    else { if (!DLG.next.has(q.after)) DLG.next.set(q.after, []); DLG.next.get(q.after).push(q); }
  }
  DLG.ready = DLG.roots.length > 0;
}
async function dlgLoad() {
  try {
    const liste = seedList(), version = empreinte(JSON.stringify(liste, (k, v) => (k === "asked" ? undefined : v)));
    if (mem.get("iris.dlgSeed", "") !== version || !(await H.iris.dlgCount()).questions) {
      const r = await H.iris.dlgSeed(liste);
      if (r && r.ok) { mem.set("iris.dlgSeed", version); mem.set("iris.asked", null); console.log(`[iris] questions rangées dans la base : ${r.questions} questions, ${r.answers} réponses`); }
    }
    dlgBuild(await H.iris.dlgAll());
  } catch (e) { console.warn("[iris] questions en base indisponibles :", e.message); }
  // Secours : sans la base, les questions écrites restent utilisables (sans suites mémorisées)
  if (!DLG.ready) { let n = 0; DLG.roots = seedList().map((q) => ({ id: null, asked: q.asked, ask: q.text, answers: q.answers.map((a) => ({ ...a, id: "m" + n++, say: a.words })), seed: q })); for (const q of DLG.roots) q.answers.forEach((a, k) => { if (q.seed.answers[k].next.length) DLG.next.set(a.id, q.seed.answers[k].next.map((s) => ({ id: null, ask: s.text, answers: s.answers.map((b) => ({ ...b, id: "m" + n++, say: b.words })) }))); }); }
}

// Pose une question et attend la réponse : au doigt, ou à la voix. follow : question de suite imposée.
// text : la question déjà écrite (et préparée par sa voix)
async function ask(index = null, follow = null, text = null, sinon = null) {
  if (pasLa()) return;
  if (question) return;
  let q = follow;
  if (!q) { q = pickRoot(index); text = null; }
  if (!q) return;
  q.asked = Date.now();
  if (q.id != null) H.iris.dlgAsked(q.id);
  const t = temper();
  if (!text) text = fill(q.ask[t] || q.ask.elegante);
  const voice = S("assistant.voiceAnswers", true);
  // Ses réactions possibles sont choisies tout de suite et fabriquées pendant que tu réfléchis
  const sec = CONF.sobre() && !q.ordre;
  const replies = q.answers.map((a) => { if (sec) return pick(SOBRE.DIVERS.reponse); const r = a.reply[t] || a.reply.elegante; return fill(a.unsure && !r ? pick(UNSURE) : r); });
  const noAns = fill(lineFor(P.NO_ANSWER));
  prepareVoice([...replies.map((x) => ({ text: x })), { text: noAns }], 1);
  const qq = question = { q, at: now(), done: false, replies, noAns }, encore = () => question === qq && !qq.done;
  const spoken = say(text, { answers: q.answers, ms: 16000, listening: voice, sinon }) || Promise.resolve();
  if (!voice) return waitTimeout();
  // Écoute permanente (Whisper) : la phrase qui suit sa question est ta réponse
  if (earOn()) {
    await spoken;
    if (!encore()) return;
    const n = ++ecouteTok;
    listeningNow = true; paintChip();
    const heard = await ear.next(9000);
    if (n !== ecouteTok) return; // répondu au doigt, ou arrêtée
    listeningNow = false; paintChip();
    if (!encore()) return;
    // « N'obéir qu'à ma voix » : une voix douteuse peut répondre à sa question, jamais donner un ordre
    const sur = !!heard && (!ear.diag.moi || ear.diag.moi === "oui"), reste = heard ? adresse(heard, name()) : null, k = q.ordre && !q.choix && !sur ? null : matchAnswer(q, heard, reste == null);
    if (heard && !q.choix && deDetresse(heard)) return;
    if (k != null && !(sur && reste && ORDRES.comprend(reste))) { console.log("[iris] réponse à sa question" + (reste == null ? ", sans son nom" : "")); return answer(k, "voix"); }
    // « On cherche quoi ? » : un nom de minerai suffit
    if (q.minerai && heard && ORDRES.guette(heard)) { question = null; remember("user", heard); return; }
    // Pas une réponse : un ordre ou une phrase pour elle passe comme d'habitude. Sinon, sa question attend encore
    if (sur) { question = null; if (heard && estStop(heard)) return shut(); if (entendu(heard)) return; question = qq; }
    return waitTimeout();
  }
  // Sinon, reconnaissance Windows : le moteur se charge pendant qu'elle parle
  const words = [], n = ++ecouteTok;
  q.answers.forEach((a, k) => a.say.forEach((w) => words.push({ w, k })));
  try { await H.as.prepare(words.map((x) => x.w), 8); } catch { return encore() ? waitTimeout() : undefined; }
  setTimeout(() => { if (n === ecouteTok && encore()) { listeningNow = true; paintChip(); H.as.go(); } }, Math.min(6000, 900 + text.length * 70));
  const r = await H.as.result().catch(() => null);
  if (n !== ecouteTok || !encore()) return;
  listeningNow = false; paintChip();
  if (r && r.ok && r.confidence >= 0.5) {
    const hit = words.find((x) => x.w === r.text), k = hit ? hit.k : matchAnswer(q, r.text); // des mots entiers : « no » n'est pas dans « know »
    if (k != null) return answer(k, "voix");
  }
  waitTimeout();
}

// Une situation du jeu devient une question (data/iris-phrases.js). Rien n'est gardé pour toujours, et ne pas
// répondre ne la vexe pas : tu es peut-être occupé.
function deSituation(s, x = "") {
  const mots = (o) => Object.fromEntries(Object.entries(T3(o)).map(([k, v]) => [k, String(v).replaceAll("{x}", x)]));
  return { id: null, situ: true, minerai: s.a.some((a) => a.do), ask: mots(s.q), answers: s.a.map((a) => ({ id: null, label: a.l, say: a.w || WORDS_FOR(a.l), mood: a.m || 0, reply: mots(a.r), minerai: a.do, fait: a.fait })) };
}
function demander(s, x) {
  if (!s || seche() || question || listeningNow || thinking || RADIO.enCours() || tendu() || MINUTEUR.presse()) return false;
  ask(null, deSituation(s, x));
  return true;
}

// Un ordre qui peut faire tomber le vaisseau : elle demande, tu réponds oui ou non, au doigt ou à la voix. Sans réponse,
// rien ne part. Un refus entendu dans la phrase l'emporte toujours, et une voix douteuse ne peut pas dire oui.
function confirme(texte, fait, non = "Je ne touche à rien.", sinon = LIS) {
  oublieQuestion();
  return ask(null, { id: null, situ: true, ordre: true, ask: { elegante: texte }, answers: [
    { id: null, label: "Oui", say: EN ? ["yes", "yeah", "yep", "sure", "go ahead", "affirmative", "confirm", "confirmed", "do it", "ok", "okay", "go"] : ["oui", "ouais", "ouaip", "vas y", "affirmatif", "je confirme", "confirme", "d'accord", "ok", "go"], mood: 0, reply: { elegante: "" }, agit: fait },
    { id: null, label: "Non", say: EN ? ["no", "nope", "negative", "cancel", "leave it", "don't"] : ["non", "negatif", "annule", "laisse"], mood: 0, reply: { elegante: non } }] }, texte, sinon);
}
const REFUS = /\b(?:non|pas|ne|n|annule|laisse|negatif|attends|surtout|stop|no|not|don|dont|never|cancel|wait|abort)\b/;

// Texte libre → numéro de réponse (mots prévus pour chaque réponse, sans accents ni majuscules)
// sansNom : au-delà de huit mots, un « oui » au milieu d'une phrase est pour quelqu'un d'autre. Un refus compte toujours
function matchAnswer(q, text, sansNom = false) {
  const t = ` ${plat(text)} `;
  if (t.trim() === "") return null;
  if (q.ordre && !q.choix && REFUS.test(t)) return 1;
  if (sansNom && !q.choix && t.trim().split(" ").length > 8) return null; // choix : « du jeu, ou de toi ? » s'écoute toujours en entier
  let best = null, len = 0;
  q.answers.forEach((a, k) => a.say.forEach((w) => { const n = plat(w); if (n && t.includes(` ${n} `) && n.length > len) { best = k; len = n.length; } }));
  return best;
}

const earOn = () => ear.state().on;

function waitTimeout() {
  const qq = question;
  setTimeout(() => {
    if (question !== qq || !qq || qq.done) return;
    question = null;
    if (qq.q.sans) return qq.q.sans();
    if (qq.q.situ) return hide();
    if (!tendu()) G.sansReponse(`tu n'as pas répondu quand je t'ai demandé « ${fill(qq.q.ask.elegante)} »`);
    say(qq.noAns || fill(pick(P.NO_ANSWER[temper()] || P.NO_ANSWER.elegante)), { face: G.boude() ? "" : "peine" });
  }, Math.max(0, 16000 - (now() - qq.at)));
}

async function answer(k, how) {
  if (!question || question.done) return;
  const q = question.q, pre = question.replies;
  oublieQuestion();
  const a = q.answers[k];
  if (!a) return;
  lastTouch = now(); bus.emit("reveil");
  if (q.ordre) { remember("user", a.label); return a.agit ? a.agit() : say(a.reply.elegante); }
  G.repond(a.mood || 0, `tu as répondu « ${a.label} » quand je t'ai demandé « ${fill(q.ask.elegante)} »`);
  if (a.chatter && a.chatter < 0) {
    const order = ["rare", "normal", "bavarde"];
    const cur = order.indexOf(S("assistant.chatter", "normal"));
    if (cur > 0) setSetting("assistant.chatter", order[cur - 1]);
  }
  remember("user", a.label);
  if (!q.situ) noteAnswer(q, a);
  if (a.fait) bus.emit("iris-reponse", a.fait); // une note dans Helm, jamais une action dans le jeu
  if (a.minerai) bus.emit("ore-target", { names: [a.minerai], add: false }); // écran de Helm seulement
  const t = temper();
  // Fâchée : réponses sèches, et la conversation s'arrête là. « Je ne sais pas » sans réaction écrite : au hasard.
  if (G.boude() && Math.random() < 0.6) return say(freshPick(lignes(SECHE, t)));
  const reply = a.reply[t] || a.reply.elegante;
  // Question de suite prévue pour cette réponse : préparée pendant sa réaction, posée dès qu'elle a fini
  const nx = CONF.sobre() ? null : (DLG.next.get(a.id) || []).filter(posable), fq = nx && nx.length ? pick(nx) : null, fqText = fq ? fill(fq.ask[t] || fq.ask.elegante) : "";
  if (fq) prepareVoice([{ text: fqText }], 1);
  const spoken = say(pre && pre[k] != null ? pre[k] : fill(a.unsure && !reply ? pick(UNSURE) : reply), { face: a.mood > 0 ? "contente" : a.mood < -1 ? "agacee" : a.mood < 0 ? "peine" : "" });
  if (fq) {
    const n = talkTok;
    await Promise.resolve(spoken).catch(() => {});
    setTimeout(() => { if (n === talkTok && !question && on()) ask(null, fq, fqText); }, 900);
  }
}

// ------------------------------------------------------------------ lui parler
// Pendant qu'elle t'écoute (après « Iris » seul ou un appui sur sa puce) : ton micro Discord est coupé,
// puis rétabli. Seulement s'il était ouvert avant : Helm ne le rouvre jamais si tu l'avais coupé toi-même.
let tenu = Promise.resolve(); // un ordre « coupe mon micro » attend qu'il soit d'abord rétabli, sinon il se rouvrirait derrière
async function discordHold(onOff) {
  if (!S("assistant.muteDiscord", true) || !H.discord || EXT.etat.on) return false; // communication externe : couper le micro couperait tout le reste
  const v = store.voice;
  if (!v || v.status !== "connected") return false;
  const muted = !!(v.settings && v.settings.mute);
  if (onOff && muted) return false;
  if (!onOff && !muted) return false;
  const r = await H.discord.toggle("mute").catch(() => null);
  return !!(r && r.ok);
}
// heard : phrase déjà entendue avec son nom (« Iris, on arrive quand ? ») ; sinon le micro s'ouvre.
// heard.suite : la conversation continue sans son nom, donc aucun ordre ne peut en partir
async function talk(heard = null) {
  if (!on()) return;
  if (question) return; // elle attend déjà une réponse : réponds sur la bulle
  if (!heard) RADIO.pause(); // le micro s'ouvre : l'épisode attend. Pour un ordre déjà entendu, il baisse seulement sous sa réponse
  if (listeningNow && !heard) { couperEcoute(); hide(); return; }
  if (thinking && !heard) return shut(); // sa carte touchée pendant qu'elle réfléchit : on laisse tomber
  if (!heard) H.as.prechauffe(); // le temps que tu parles, l'IA se charge
  lastTouch = now(); bus.emit("reveil");
  G.parle(); EXT.conversation();
  if (Date.now() < hushUntil) { hushUntil = 0; mem.set("iris.hush", 0); paintChip(); }
  const encore = tantQue(), n = heard ? 0 : ++ecouteTok;
  await Promise.all([refreshBrain(), LIGNE.relis()]);
  if (!encore() || (!heard && n !== ecouteTok)) return;
  let r = heard;
  if (!r && earOn()) {
    // Écoute permanente : la prochaine phrase est pour elle, pas besoin de redire son nom
    show(fill(seule(P.LISTEN.hear)), { ms: 10000, parle: true });
    listeningNow = true; paintChip();
    const held = await discordHold(true);
    const tx = n === ecouteTok ? await ear.next(8000, { strict: true }) : null;
    if (held) tenu = discordHold(false);
    if (n !== ecouteTok) return; // un appui, CHUT ou « tais-toi » entre-temps
    listeningNow = false; paintChip();
    r = tx ? { ok: true, text: adresse(tx, name()) || tx, confidence: 0.9 } : null;
  } else if (!r) {
    show(fill(seule(P.LISTEN.hear)), { ms: 14000, parle: true });
    try { await H.as.prepare([], 6); } catch { return; }
    if (n !== ecouteTok) return;
    listeningNow = true; paintChip();
    const held = await discordHold(true);
    if (n === ecouteTok) { H.as.go(); r = await H.as.result().catch(() => null); }
    if (held) tenu = discordHold(false);
    if (n !== ecouteTok) return;
    listeningNow = false; paintChip();
  }
  if (!r || !r.ok || !r.text || r.confidence < 0.2) { say(fill(lineFor(P.LISTEN.miss))); return; }
  if (estStop(r.text, true) && !muetDit(r.text)) return shut(); // « Iris, chut » : muette, et pas seulement la phrase en cours
  // « C'est pas faux. » « Qu'est-ce que tu n'as pas compris ? »
  if (now() - pasFauxLe < 90e3 && /\b(?:compris|comprends|comprend|quel mot|c'est quoi)\b/i.test(r.text)) { pasFauxLe = -1e9; show(`« ${r.text} »`, { ms: 3000, parle: true }); remember("user", r.text); return sayFollow(fill(lineFor(P.LISTEN.avoue)), { face: "peine" }); }
  if (deDetresse(r.text)) return;
  if (duFredon(r.text)) return;
  if (!r.suite && ORDRES.fait(r.text)) return;
  if (deDetresse(r.text, true)) return;
  if (SORRY.test(r.text)) { show(`« ${r.text} »`, { ms: 4000, parle: true }); remember("user", r.text); apology(r.text); return; }
  if (duQuotidien(r.text)) return;
  // Un ordre que rien n'a reconnu. En jeu, elle le dit tout de suite, sauf avec une IA ailleurs que sur ce PC
  const nie = ORDRES.nie(r.text) && /^(?:non |surtout |iris |please |no )*(?:ne|n|don|dont|do not|never) /.test(plat(r.text)) && !/[?]/.test(r.text), ordre = nie || ressembleOrdre(r.text);
  const pasFait = () => { remember("user", r.text); return nie ? sayFollow(fill(lineFor(P.LISTEN.nie))) : inconnu(r.text); };
  const ailleurs = LIGNE.pret() || (brain.loin && brainOn());
  if (ordre && !ailleurs && (store.gameUp || !brainOn())) return pasFait();
  if (!ailleurs && !brainOn()) {
    // Une remarque dite sans son nom, et rien pour y répondre : c'était peut-être pour quelqu'un d'autre, elle ne dit rien
    if ((!heard || heard.suite) && !r.demande && !QUESTION(r.text)) { console.log("[iris] rien à répondre : elle se tait"); return hide(); }
    remember("user", r.text); say(sansIA(r.text, r.demande), { entendu: r.text }); return;
  }
  console.log("[iris] aucun ordre reconnu dans ta phrase : l'IA cherche");
  if (thinking) return; // une réponse est déjà en préparation : pas de file de monologues
  RADIO.pause(); // ce n'est pas un ordre connu : vous discutez, l'épisode attend
  show(`« ${r.text} »`, { ms: 12000, parle: true });
  const permis = !r.suite && S("assistant.voiceCommands", true) ? ORDRES.pourIA(r.text) : [];
  // « Attends, je réfléchis » : seulement si ça traîne. Dite d'office, elle retardait une réponse déjà prête
  const lente = setTimeout(waitLine, 1500);
  if (permis.length && !(LIGNE.pret() && !ordre && QUESTION(r.text))) { // en ligne, chaque demande compte : une question n'est pas un ordre
    thinking = true;
    const tok0 = talkTok;
    const done = await intent(r.text, permis).catch(() => false).finally(() => { thinking = false; });
    if (done || tok0 !== talkTok) { clearTimeout(lente); remember("user", r.text); return; }
  }
  // Un ordre que rien n'a reconnu : elle le dit. Pas de réponse de l'IA, qui pourrait faire croire que c'est fait
  if (ordre) { clearTimeout(lente); return pasFait(); }
  // De loin en loin, sur une simple remarque : elle n'a rien compris, et elle ne le dira pas
  if (now() - pasFauxLe > 30 * 60e3 && !ORDRE.test(r.text) && REMARQUE(r.text) && !G.boude() && !seche() && Math.random() < 0.08) { clearTimeout(lente); remember("user", r.text); return pasFaux(); }
  thinking = true;
  const tok = ++talkTok, t0 = Date.now();
  let reply = null;
  try {
    if (LIGNE.pret()) reply = await LIGNE.repond(r.text);
    // En ligne sans réponse : l'IA d'ici prend le relais, si la ligne n'a pas déjà fait attendre
    if (!reply && tok === talkTok && Date.now() - t0 < 4000) reply = await think(r.text, { ms: 9000, maxTokens: 90 });
  } finally { if (tok === talkTok) thinking = false; clearTimeout(lente); }
  if (tok !== talkTok) return; // on lui a dit de se taire entre-temps
  remember("user", r.text);
  if (!reply) return sayFollow(pasCompris(r.text));
  if (carteAuJeu() && voiceMode() === "neural") {
    console.log("[iris] réponse de l'IA écrite, pas dite : la carte graphique est laissée au jeu");
    if (!ecritDit) { ecritDit = true; toast("En jeu, elle écrit ses réponses : « Laisser la carte graphique au jeu » est allumé", "warn"); }
  }
  sayFollow(reply, { ...POUR_TOI, patience: PATIENCE_MS, unique: true });
}
let ecritDit = false; // dit une fois par démarrage
// Elle n'a pas compris. Ça ressemblait à un ordre : elle dit que rien n'est parti. Sinon, parfois : « C'est pas faux. »
const ORDRE = /^\W*(?:iris\W+)?(?:(?:bon|allez|ok|oui|vas[- ]y|tu peux|tu pourrais|peux[- ]tu|il faut|je veux|j'aimerais)\W+)*(?:que tu\W+)?(?:me\W+|m'|nous\W+)?(?:mets?|mettre|coupes?|couper|allumes?|allumer|[ée]teins?|[ée]teindre|ouvres?|ouvrir|fermes?|fermer|sors|sortir|rentres?|rentrer|actives?|activer|d[ée]sactives?|d[ée]sactiver|lances?|lancer|passes?|passer|baisses?|baisser|montes?|monter|augmentes?|verrouilles?|d[ée]verrouilles?|demandes?|demander|appelles?|appeler|changes?|changer|r[èe]gles?|engages?|annules?|annuler|arr[êe]tes?|d[ée]marres?|d[ée]marrer|envoies?|envoyer|tires?|tirer|vises?|largues?|r[ée]pares?|scannes?|fais|faire|d[ée]collez?|d[ée]coller|atterris|pose|poses)(?![a-zéèê])/i;
// « Fais-moi rire », « pose-moi une question », « change de sujet » : ça commence comme un ordre, mais c'est de la conversation
const CAUSETTE = /\b(?:blagues?|rire|rigoler|sourire|r[êe]ver|histoires?|anecdotes?|questions?|compliments?|po[èe]mes?|plaisir|confiance|peur|sujet|avis|bouder|r[âa]ler|r[ée]sum[ée]|le point|connaissance|semblant|gaffe|attention|la t[êe]te|la gueule|un effort|(?:bonne|belle) (?:soir[ée]e|nuit|journ[ée]e)|demande[- ]moi|appelle[- ]moi|un bisou|un c[âa]lin)(?![a-zéèê])/i;
const ORDRE_EN = /^\W*(?:iris\W+)?(?:(?:ok(?:ay)?|please|well|so|now|then|yes|come on|go ahead and|can you|could you|will you|would you|i want you to|i need you to|you can)\W+)*(?:turn|switch|cut|kill|open|close|shut|lower|raise|drop|deploy|retract|extend|activate|deactivate|enable|disable|engage|disengage|launch|start|stop|lock|unlock|request|call|set|put|boost|power|fire|aim|repair|refuel|scan|land|take off|eject|send|arm|cancel|change|increase|decrease|recenter|reset)\b/i;
const CAUSETTE_EN = /\b(?:jokes?|laugh|smile|dream|stor(?:y|ies)|anecdotes?|questions?|compliments?|poems?|trust|afraid|subject|opinion|sulk\w*|attention|good (?:evening|night|day|morning)|ask me|call me|kiss|hug|talking about|the subject)\b/i;
const ressembleOrdre = (t) => (EN ? ORDRE_EN.test(t) && !CAUSETTE_EN.test(t) && !/[?]\s*$/.test(t.replace(/^\W*(?:iris\W+)?(?:can|could|will|would) you.*/i, "")) : ORDRE.test(t) && !CAUSETTE.test(t) && !/[?]\s*$/.test(t.replace(/^\W*(?:tu peux|tu pourrais|peux[- ]tu).*/i, "")));
const REMARQUE = (s) => !/[?]|\b(?:qui|quoi|que|quel\w*|quand|comment|pourquoi|combien|o[ùu]|est-ce|dis|raconte|explique|parle)(?![a-zéèê])/i.test(s) && plat(s).split(" ").length >= 5;
// Un ordre qu'elle ne connaît pas : elle le dit, avec ce qu'elle a cru entendre. Le même deux fois en dix minutes : elle propose
// d'en faire une phrase à toi (Réglages › Mes phrases), où tu choisis ce qu'elle déclenche
let inconnue = { m: [], at: -1e9 };
const memes = (a, b) => { const n = a.filter((x) => b.includes(x)).length; return n >= 1 && n >= Math.max(a.length, b.length) * 0.75; };
function inconnu(text) {
  console.log("[iris] ordre inconnu, rien n'est parti");
  const m = MES.mots(text), encore = now() - inconnue.at < 600e3 && memes(m, inconnue.m);
  inconnue = encore ? { m: [], at: -1e9 } : { m, at: now() };
  if (encore && !tendu() && text.length <= 80) return confirme(seule(P.LISTEN.retenir), () => { MES.proposee.t = text.replace(/[.!?…]+\s*$/, "").trim(); hide(); bus.emit("go", { id: "reglages", view: "phrases", manual: true }); }, "D'accord, je laisse tomber.");
  return sayFollow(fill(lineFor(P.LISTEN.inconnu)), { entendu: text });
}
let pasFauxLe = -1e9;
const pasFauxDit = () => { pasFauxLe = now(); return fill(lineFor(P.LISTEN.pasFaux)); };
const pasFaux = () => sayFollow(pasFauxDit());
function pasCompris(text, sinon = P.LISTEN.miss) {
  if (ressembleOrdre(text)) return fill(lineFor(P.LISTEN.rien));
  if (!G.boude() && !seche() && !/[?]/.test(text) && Math.random() < 0.4) return pasFauxDit();
  return fill(lineFor(sinon));
}
// Sans l'IA locale : une question a sa réponse à elle. Pour le reste, elle ne dit ce qui lui manque que si l'IA n'a pas été coupée exprès
const QUESTION = (s) => /[?]|(?<!\p{L})(?:qui|quoi|quel(?:le)?s?|quand|comment|pourquoi|combien|où|est-ce|explique|dis-moi|\p{L}+-(?:tu|t-(?:on|il|elle)))(?!\p{L})/iu.test(s);
function sansIA(text, demande = false) {
  if (demande || QUESTION(text)) return fill(lineFor(P.LISTEN.sansReponse));
  if (!G.boude() && !seche() && Math.random() < 0.4) return pasFauxDit();
  return fill(lineFor(S("modules.ai") === false || S("assistant.useBrain", true) === false || S("assistant.iaOu", "pc") !== "pc" || carteAuJeu() ? P.LISTEN.parle : P.LISTEN.noBrain));
}

let thinking = false;
// L'écoute en cours s'arrête là : ta prochaine phrase n'est plus attendue
function couperEcoute() { ecouteTok++; H.as.cancel(); ear.annule(); listeningNow = false; paintChip(); }
function oublieQuestion() { if (question) { question.done = true; question = null; couperEcoute(); } }
// Tout s'arrête : sa voix, sa question, le micro ouvert, la réponse en préparation et l'ordre que l'IA cherchait
let coupeLe = 0; // pour le montrer trois secondes sur sa carte
// doux : pour passer à autre chose, l'IA reste chargée
function arrete(doux = false) { if (!doux) aiLastAt = 0; arretTok++; talkTok++; thinking = false; H.as.chatStop(doux ? aiNo : null); followUntil = 0; oublieQuestion(); if (listeningNow) couperEcoute(); else ecouteTok++; if (!FETE.enCours()) silence(); }
function shut() { if (FETE.tient()) return; console.log("[iris] stop : tout est arrêté"); DEM.stoppe(); arrete(); hide(); RADIO.passer(); coupeLe = Date.now(); paintChip(); setTimeout(paintChip, 3100); }

// Dans ton salon Discord : elle répond aux équipiers, sans jamais rien exécuter pour eux (core/iris-vocal.js)
const VOCAL = creerVocal({
  nom: name, estPourElle: (t) => adresse(t, name()), comprend: (t) => ORDRES.comprend(t), reflechir, dire: say,
  libre: () => on() && !mutedIris && Date.now() >= hushUntil && !question && !listeningNow && !thinking && !enParole && !radioNon(),
  temperament: nature,
  pilote: () => pseudo() || callMe(),
});
EXT.brancher(VOCAL);
// Ton anniversaire dans ton salon Discord, une fois dans l'année (core/anniversaire.js)
EXT.gardee(FETE.tient);
const ANNIV = FETE.creerAnniversaire({
  la: () => on() && !mutedIris && Date.now() >= hushUntil, calme: () => !question && !listeningNow && !thinking && !enParole && !radioNon(),
  pseudo, nom: name, ton: () => S("assistant.temper", "elegante"), dire: say, radio: () => RADIO.pause(), oreille: ear,
});
// La lettre de Mara et l'étiquette de sa carte (core/lettre.js)
LETTRE.brancheLettre({
  dire: (t) => (Date.now() < hushUntil ? show(t, {}) : say(t, { keep: true })), seche, sienne, la: on, tendu: () => tendu() || now() - dangerAt < 20000,
  calme: () => !question && !listeningNow && !thinking && !enParole && !FETE.enCours() && !RADIO.enCours(), connu: () => connue,
  auSol: () => { const v = veh(store.frame), s = v && v.flight && v.flight.state; return store.status.state !== "connected" || !s || !!s.is_landed; },
  enVille: () => !!store.gameUp && VILLE.test(lieux(store.frame).join(" | ")),
  radio: (l) => RADIO.passe(l), pseudo: () => pseudo() || majuscules(callMe()), signee: () => G.comble(), livree: (raison) => { livreeIci = true; G.blesse(raison); },
});
const connue = !!mem.get("iris.dites", null); // elle te connaît déjà : Helm vient d'être mis à jour
let livreeIci = false;
// Livrée la dernière fois : elle est toujours là, et elle le raconte. Avant tout le reste
function leRetour() {
  if (!CONF.livree() || livreeIci || CONF.dite("retour")) return;
  const t = setInterval(async () => {
    if (CONF.dite("retour")) return clearInterval(t);
    if (!on() || mutedIris || Date.now() < hushUntil || !MARA.laSuite() || question || listeningNow || enParole || tendu() || document.querySelector(".sheet-wrap, #boot")) return;
    clearInterval(t); CONF.une("retour");
    for (const l of MARA.laSuite().retour) { await Promise.all([say(l, { keep: true, face: "agacee" }), new Promise((r) => setTimeout(r, 2600))]); await new Promise((r) => setTimeout(r, 900)); }
  }, 3000);
}
// Repartir de zéro (RÉGLAGES, Iris) : la lettre redevient des signes, ses jauges aussi repartent. Ses souvenirs de vol restent
async function deZero() {
  LETTRE.ferme(); CONF.efface(); G.zero(); await MARA.charge(); nextTalk = null; paintChip(); warmSoon(5000);
  if (on()) say(MARA.T.accueil[2], { keep: true });
}
// « Pardon », « désolé », « on fait la paix » : elle se radoucit (rancunière, mais pas au point de gâcher
// la partie). Répliques écrites, sans IA. La réconciliation est gardée dans ses souvenirs.
const SORRY = /\b(sorry|apologi[sz]e|my apologies|forgive me|my bad|truce|pardon|d[eé]sol[eé]e?|excuse[- ]moi|je m.excuse|on fait la paix|faisons la paix|sans rancune|tu me pardonnes)\b/i;
function apology(text) {
  if (!SORRY.test(text)) return false;
  const t = temper(), set = G.vexee() || G.boude() ? P.APOLOGY.sulk : G.froissee() ? P.APOLOGY.meh : P.APOLOGY.fine, face = G.froissee() ? "retour" : "contente";
  G.pardon();
  // Ce que tu lui as fait ne s'efface pas avec un mot : il la calme jusqu'à demain
  if (CONF.livree() && MARA.laSuite()) { CONF.treve(); const x = freshPick(MARA.laSuite().pardon); ENTIERES.add(x); say(x, { keep: true, face: "peine" }); return true; }
  if (CONF.sobre()) { say(freshPick(SOBRE.DIVERS.excuse), { keep: true }); return true; }
  say(T_FILL(freshPick(set[t] || set.elegante), { x: (lastSouv("dispute", 7 * 864e5) || {}).content || "" }), { keep: true, face });
  return true;
}
// Démo seulement : le temps en accéléré, pour voir l'histoire sans jouer deux cent cinquante heures. Rien n'est affiché
const essaiLettre = {
  heures: () => CONF.essai.heures(10), soiree: () => CONF.essai.soiree(), demain: () => CONF.essai.demain(), zero: deZero,
  ouvre: () => LETTRE.ouvre(), retour: () => { livreeIci = false; leRetour(); }, etat: CONF.essai.lire,
};
function hush() {
  if (FETE.tient()) return;
  arrete();
  hushUntil = Date.now() + 30 * 60e3;
  mem.set("iris.hush", hushUntil);
  if (!tendu()) G.chut();
  const line = fill(lineFor(P.HUSH));
  show(line, { ms: 3500, face: G.boude() || seche() || temper() === "militaire" ? "" : "boudage-leger", parle: !mutedIris && voiceMode() !== "off" });
  if (!mutedIris) aVoixHaute(line);
  paintChip();
}

// ------------------------------------------------------------------ sa voix, préparée d'avance
// Ses phrases écrites sont fabriquées d'avance par sa voix et gardées en cache : elles partent ensuite sans
// attendre. Tout de suite (même en jeu) : les phrases d'attente et les « patientez » des tours. Le reste
// quand le PC est libre (Star Citizen fermé, carte graphique au repos), une fois pour toutes.
function warmVoices() {
  if (voiceMode() !== "neural") return;
  const { soon, later } = phrasesFixes(temper());
  prepareVoice([...ANNIV.prepare().map((text) => ({ text })), ...soon], 1);
  prepareVoice(later, 2);
}
// perso : avec ce qui n'est qu'à toi (ton pseudo, ton histoire, tes stations). Sans : la liste du pack de phrases
// (outils/voix-iris), la même pour tout le monde. plus : d'autres phrases à elle, écrites dans le code
export function phrasesFixes(t, { perso = true, plus = [] } = {}) {
  // D'abord ce que les stations connues et toi vous êtes déjà dit, puis les réponses courtes de secours des tours
  const soon = [], later = perso ? STATIONS.tout() : [];
  for (const [id, v] of Object.entries(ST_VOICES)) for (const k of v.kinds) for (const s of Object.values(ATC.SECOURS[k] || {})) later.push({ text: s, who: "atc:" + id });
  for (const s of [...WAIT_LINES, ...STILL_LINES]) soon.push({ text: s });
  for (const [id, v] of Object.entries(ST_VOICES)) for (const k of v.kinds) for (const s of STANDBY[k] || []) soon.push({ text: s, who: "atc:" + id });
  // Celles d'une Iris amoureuse attendent qu'elle le soit : le pack les a toutes, ta carte graphique n'en fait pas pour rien
  // Dans le pack, une réplique à trou garde ses phrases entières (« {x} » reste, l'outil retire ce qui le contient)
  const add = !perso ? (s) => { if (s) later.push({ text: fillWith(s, callMe(), "{x}") }); }
    : (s) => { if (s && !String(s).includes("{x}") && dicible(s)) for (const x of fillAll(s)) later.push({ text: x }); };
  plus.forEach(add);
  // Ses premières phrases, sèches, puis l'histoire de Mara. La fin de l'histoire : seulement une fois qu'on y est, et jamais dans le pack
  if (t !== "militaire" && (!perso || CONF.sobre() || CONF.livree())) SOBRE.toutes().forEach(add);
  MARA.dites().forEach(add);
  if (perso) MARA.ditesFin().forEach(add);
  DETRESSE.dites(t === "militaire", !perso).forEach(add);
  JOURS.dites({ militaire: t === "militaire", piquante: t === "piquante", tout: !perso }).forEach(add);
  const of = (set) => (set ? set[t] || set.elegante || [] : []);
  // Réponses aux commandes et leurs tournures (chaque phrase est gardée à part : « Bien sûr. » + « Train sorti. »)
  ORDRES.reponses().forEach(add);
  if (sienne()) [...ELLE.toutes(t), ...COUSINE.toutes(t)].forEach(add);
  BONJOUR.forEach(add);
  [...lignes(AIR.QUOI, t), ...AIR.DU_VIEIL_AIR, ...lignes(AIR.DE_SONNERIE, t), ...lignes(AIR.RIEN, t), ...AIR.NON].forEach(add);
  for (const set of [INTRO, SUITE, AUCUNE, ...Object.values(GENRES)]) of(set).forEach(add);
  for (const l of Object.values(ACKS).flat()) if (t !== "militaire" || !l.startsWith("~")) add(l.replace(/^~/, ""));
  const W = ACK_WRAP[t] || ACK_WRAP.elegante;
  [...W.pre, ...W.post, ...ACK_SULK, ...ACK_REFUSED].forEach(add);
  // Ses répliques écrites
  for (const set of Object.values(P.EVENTS)) of(set).forEach(add);
  [...of(MUET.REVENUE), ...of(P.LISTEN.inconnu), P.LISTEN.retenir[t] || P.LISTEN.retenir.elegante].forEach(add);
  [...of(DEPART.bon), ...of(DEPART.horsBord), ...Object.values(DEMARRE.lance).flatMap(of), ...Object.values(RADADA).flatMap((x) => Object.values(x)).flatMap(of), DEMARRE.sol[t] || DEMARRE.sol.elegante, "Je ralentis ?", ...Object.values(DEMARRE.systeme), ...of(DEMARRE.fini), ...of(RAVITO.bon), ...lignes(BUGS, t), ...lignes(CLINS, t), ...lignes(RIRES, t), ...ANEC.toutes(t), ...(perso ? SAISONS.bientot(t) : SAISONS.toutes(t)), ...phrasesVaisseaux(t), ...(perso ? [...HIST.toutes(), ...HIST.duJour()] : [])].forEach(add);
  for (const l of Object.values(P_QUESTIONS)) for (const s of l) { add(T3(s.q)[t] || T3(s.q).elegante); for (const a of s.a) add(T3(a.r)[t] || T3(a.r).elegante); }
  [...of(P.IDLE), ...of(P.NO_ANSWER), ...of(P.HUSH), ...of(P.LISTEN.miss), ...of(P.LISTEN.rien), ...of(P.LISTEN.nie), ...of(P.LISTEN.pasFaux), ...of(P.LISTEN.avoue), ...of(P.LISTEN.noBrain), ...of(P.LISTEN.sansReponse), ...of(P.LISTEN.parle), ...of(P.DOUTE), ...UNSURE, ...lignes(SECHE, t), ...lignes(ORDRE_FACHEE, t)].forEach(add);
  // Celles de ses jauges, au calme et selon ce qui se passe
  for (const k of ["tendresse", "malice", "mesquinerie", "colere"]) lignes(CALME[k], t).forEach(add);
  for (const n of ["leger", "moyen", "plein"]) lignes(CALME.boudage[n], t).forEach(add);
  for (const set of [...Object.values(CALME.boudage.raison), ...Object.values(CALME.colere.raison), ...Object.values(PIQUES), ...Object.values(MELANGE), ...Object.values(SITUATIONS).flatMap((s) => Object.values(s))]) lignes(set, t).forEach(add);
  for (const k of Object.keys(ATC.AFTER)) { const a = ATC.AFTER[k][t] || ATC.AFTER[k].elegante; [...a.land, ...a.off].forEach(add); }
  // Tours de contrôle : les phrases sans indicatif ni nom, dans chaque voix qui peut les dire
  for (const [style, set] of Object.entries(ATC.TOWER)) for (const line of [...set.land, ...set.off]) for (const s of line.split(/(?<=[.!?])\s+/)) {
    if (!s.includes("{")) for (const [id, v] of Object.entries(ST_VOICES)) if (v.styles.includes(style)) later.push({ text: s, who: "atc:" + id });
  }
  // Ses questions et ses réactions (la base) : en dernier, il y en a plusieurs milliers
  for (const q of DLG.roots) { add(q.ask[t] || q.ask.elegante); for (const a of q.answers) add(a.reply[t] || a.reply.elegante); }
  for (const list of DLG.next.values()) for (const q of list) { add(q.ask[t] || q.ask.elegante); for (const a of q.answers) add(a.reply[t] || a.reply.elegante); }
  if (S("modules.discord") !== false && S("modules.externe") !== false) VOCAL.lignes().forEach((s) => later.push({ text: s }));
  return { soon, later };
}
let warmT = null;
const warmSoon = (ms = 30000) => { clearTimeout(warmT); warmT = setTimeout(warmVoices, ms); };

// Un « stop » pour elle. Pendant qu'elle réfléchit ou qu'elle parle, une phrase courte qui finit par « stop » suffit, même
// si son nom est mal entendu (« il est stop ») : se taire ne risque rien
const muetDit = (t) => MUET.comprend(EN ? enFrancais(t).fr : t); // en anglais, la phrase est lue dans sa version française
const estStopLa = (reste, text) => !(reste != null && muetDit(reste)) && ((reste != null && estStop(reste, true)) || ((thinking || aiBusy > 0 || enParole > 0) && (estStop(text, true) || /^(?:\S+\s+){0,3}stop\W*$/i.test(String(text).trim()))));
// Ce que l'écoute permanente a entendu → vrai si c'était pour elle
function entendu(text) {
  const reste = adresse(text, name());
  if (estStopLa(reste, text)) { shut(); return true; } // « Iris, stop » : tout s'arrête, même l'IA en plein calcul
  if (reste != null && on() && !mutedIris) H.as.prechauffe(true); // son nom suffit : sa voix se charge pendant qu'elle cherche quoi répondre
  // Sa question est encore affichée : un ordre avec son nom passe avant, même quand elle attend déjà la réponse, puis ta réponse ;
  // toute autre phrase pour elle la remplace
  if (on() && (reste != null || question || Date.now() < followUntil) && deDetresse(reste || text)) return true;
  const ordre = !!(on() && question && reste && ORDRES.comprend(reste));
  if (on() && question && (ordre || !listeningNow)) {
    const k = S("assistant.voiceAnswers", true) && !ordre ? matchAnswer(question.q, reste || text, reste == null) : null;
    if (k != null) { console.log("[iris] réponse à sa question" + (reste == null ? ", sans son nom" : "")); answer(k, "voix"); return true; }
    if (reste) oublieQuestion();
  }
  // Sans son nom, aucun ordre ne part. Seulement « stop » pendant un épisode, et la conversation, juste après sa réponse
  if (reste == null) {
    if (RADIO.enCours()) { if (!estStop(text)) return false; RADIO.passer(true); return true; }
    if (on() && !question && !listeningNow && Date.now() < followUntil) {
      if (ORDRES.precise(text)) return true;
      if (text.split(/\s+/).filter(Boolean).length >= 2 && !ORDRES.comprend(text) && !ressembleOrdre(text)) { followUntil = 0; talk({ ok: true, text, confidence: 0.9, suite: true }); return true; }
    }
    console.log("[iris] phrase sans mon nom : oubliée");
    return false;
  }
  if (!on() || question || listeningNow) return true;
  if (reste.split(/\s+/).filter(Boolean).length >= 2 || (reste && (ORDRES.comprend(reste, true) || SORRY.test(reste) || LETTRE.mot(reste) || FREDON.comprend(reste) || JOURS.comprend(reste)))) talk({ ok: true, text: reste, confidence: 0.9, demande: /[?]\s*$/.test(text) });
  else { console.log("[iris] son nom seul : elle écoute la suite"); talk(); }
  return true;
}

// ------------------------------------------------------------------ démarrage
export function startAssistant() {
  dlgLoad().finally(() => {
    // Sa première prise de parole est choisie (et préparée) tout de suite, sa voix aussi
    setTimeout(() => { if (!nextTalk && DLG.ready) { const keep = nextIdle; planIdle(); nextIdle = keep; } }, 15000);
    warmSoon(20000);
  });
  // Voix installée, ou caractère / façon de l'appeler changés : ses phrases sont refaites
  let nvWas = null;
  H.nv.onStatus((s) => { if (s.installed && nvWas === false) warmSoon(5000); nvWas = !!s.installed; });
  H.nv.status().then((s) => { nvWas = !!s.installed; }).catch(() => {});
  HIST.charge(fillAll);
  bus.on("histoire-prete", () => warmSoon(5000));
  let warmKey = "";
  bus.on("settings", () => { const k = [temper(), callMe(), pseudo(), S("assistant.pseudoSay", ""), JSON.stringify(S("voice.sayAs", [])), name(), S("user.gender", "homme"), voiceMode()].join("|"); if (warmKey && k !== warmKey) warmSoon(); warmKey = k; });
  build();
  MARA.charge().then(leRetour);
  MES.charge();
  refreshBrain();
  // L'IA embarquée démarre quelques secondes après Helm : on la prend dès qu'elle annonce son état
  if (H.ai) H.ai.onStatus(() => refreshBrain(true));
  // Écoute permanente : son nom seul ouvre le micro, son nom suivi d'une phrase lui parle directement
  // Écoute par Whisper (micro choisi) dès que Whisper est prêt ; sinon reconnaissance Windows
  ear.setHandler(entendu);
  ear.setStop((text, sur) => {
    if (!on()) return;
    const reste = adresse(text, name());
    if (estStopLa(reste, text)) return shut();
    // Un ordre clair, avec son nom : elle s'interrompt et le fait. Sauf si c'est sa propre phrase qui revient par des haut-parleurs
    if (sur && reste && ORDRES.comprend(reste) && !plat(enDit).includes(plat(reste))) { arrete(true); talk({ ok: true, text: reste, confidence: 0.9 }); }
  });
  // Voix pas reconnue à coup sûr : rien ne part. Elle le dit si la phrase était pour elle, sans insister
  let douteDit = 0;
  ear.setDoute((text, quoi) => {
    if (!on()) return false;
    const rest = adresse(text, name());
    if (estStopLa(rest, text)) { shut(); return true; } // se taire ne risque rien
    if (quoi === "panne") { if (Date.now() - douteDit > 600e3) { douteDit = Date.now(); toast("Je ne peux plus vérifier ta voix : Réglages › Iris › Assistante", "warn"); } return false; }
    if (rest === "" && !question && !listeningNow) { talk(); return true; } // son nom seul : trop court pour trancher, la phrase suivante sera vérifiée
    if (rest == null) return false;
    if (Date.now() - douteDit > 15e3) { douteDit = Date.now(); say(fill(lineFor(P.DOUTE)), { keep: true }); }
    return true;
  });
  ear.onState((s) => { wakeOn = s.on; paintChip(); });
  const earSync = (s) => { if (s && s.ready) ear.startEar(); else if (s && !s.installing) ear.stopEar(); };
  H.stt.status().then(earSync).catch(() => {});
  H.stt.onStatus(earSync);
  bus.on("settings", () => H.stt.status().then(earSync).catch(() => {}));
  H.as.onWakeState((s) => { if (!earOn()) { wakeOn = !!(s && s.listening); paintChip(); } });
  H.as.onWake((w) => {
    if (!on() || question || listeningNow || !w) return;
    if (w.alone ? w.confidence < 0.7 : w.confidence < 0.45) return;
    if (!w.alone && w.text.split(/\s+/).length >= 2) talk({ ok: true, text: w.text, confidence: w.confidence });
    else talk();
  });
  // Toutes les minutes si elle répond, toutes les vingt secondes sinon
  const suitIA = () => setTimeout(() => refreshBrain(!brain.online).finally(suitIA), brain.online ? 60e3 : 20e3);
  suitIA();
  initDoucement(() => now() - dangerAt < 20000);
  bus.on("frame", (f) => R.scan(f)); // aussi quand elle est coupée : le bandeau et la radio en ont besoin
  // Une émote de drague envoyée depuis Helm : elle l'a vue
  bus.on("emote", (cmd) => { if (!on()) return; if (!tendu() && /^\/(flirt|asl_loveyou)/i.test(String(cmd))) G.drague(); R.emote(cmd); });
  // Gros boutons touchés au doigt et frein à main : un commentaire de temps en temps
  bus.on("demarrage-dit", annonceSysteme);
  bus.on("radada-doigt", radadaDoigt);
  bus.on("sol-en-vue", solEnVue);
  bus.on("sol-fini", () => { if (question && question.q.ordre) oublieQuestion(); });
  bus.on("demarrage-radio", () => RADIO.maintenant().then((r) => { if (!r.ok) toast(r.msg, "warn"); }).catch(() => {}));
  bus.on("sans-touche", () => { if (on()) R.event("sansTouche"); });
  // QUITTER : un mot d'elle à l'ouverture de la fenêtre, et un autre si tu restes, seulement si elle avait parlé
  let ditAuRevoir = Promise.resolve(false);
  bus.on("quitter", (quoi) => {
    if (quoi !== "ouvre") return ditAuRevoir.then((dit) => { if (dit && on()) R.event("reste"); }).catch(() => {});
    const peut = on() && !listeningNow && !thinking && !FETE.enCours() && Date.now() >= hushUntil && now() - dangerAt > 20000;
    // Elle disait ou demandait autre chose : elle s'arrête là, tu t'en vas
    if (peut && question) oublieQuestion();
    if (peut && enParole) silence();
    ditAuRevoir = peut ? R.event("quitter") : Promise.resolve(false);
  });
  bus.on("doigt", (a) => { if (on()) R.doigt(a); });
  bus.on("frein", (e) => { if (on()) R.frein(e); });
  // Carburant sous le seuil : le chiffre, puis une phrase à elle (celles qui parlent d'hydrogène, pour l'hydrogène seulement)
  bus.on("carburant", ({ quoi, pct }) => {
    if (absente()) return bandeau({ id: "carburant-" + quoi, lv: "warn", ico: /^hydro/i.test(quoi) ? "refuel" : "quantum", titre: `${quoi} à ${pct} %`.toUpperCase(), detail: "Pense au plein", sec: 7 });
    const set = P.EVENTS.fuelLow[temper()] || P.EVENTS.fuelLow.elegante, l = /^hydro/i.test(quoi) ? set : set.filter((s) => !/hydrog/i.test(s));
    say(`${quoi} à ${pct} pour cent. ${fill(freshPick(l))}`, { face: "inquiete", keep: true });
  });
  setInterval(tempsQuiPasse, 60e3);
  bus.on("atc", () => atcScene());
  bus.on("minuteur-nouveau", minuteurNouveau);
  bus.on("minuteur-palier", minuteurPalier);
  bus.on("depart-retenu", ({ manque }) => departRetenu(manque));
  bus.on("axe-derive", (txt) => { if (on()) say(txt, { face: "inquiete" }); });
  bus.on("fuel-alert", (txt) => { if (on()) say(txt, { face: "inquiete" }); });
  // Tu fermes le jeu : ta liste « avant de partir », une fois. Muette ou coupée, elle est écrite dans le bilan (modules/session.js)
  bus.on("session-finie", () => { const l = RAPPELS.aFaire(); if (l.length && !absente()) say(fill(seche() ? pick(SOBRE.DIVERS.rappel) : lineFor(RAPPELS.RAPPEL), RAPPELS.enPhrase(l)), { keep: true }); });
  bus.on("bouton-voix", () => { if (on()) voix(mutedIris); });
  // « Chut » ou voix coupée pour un temps : la carte se remet à jour, et sa voix revient à l'heure dite
  setInterval(() => { if (Date.now() < hushUntil + 61e3) paintChip(); else peinsHumeur(); voixRevient(); }, 30e3);
  voixRevient();
  setInterval(idleTick, 15e3);
  bus.on("settings", () => paintChip());
  // Branchée, ou perdue : sa carte, son œil et l'écoute suivent
  PLACE.decide(); initRetrouver(); paintChip();
  bus.on("iris-place", () => { if (!on()) arrete(); paintChip(); H.stt.status().then(earSync).catch(() => {}); });
  // Outils de test (démo) : HelmApp.iris.event("hit"), .ask(0), .idle(), .talk()
  return {
    atc: () => atcScene(),
    planAtc: () => { const f = store.frame || {}, st = lieuDe(f) || "Contrôle"; planAtc(st, f, 1); return st; },
    warm: () => warmVoices(),
    heard: (text) => talk({ ok: true, text, confidence: 0.9 }), entend: (text) => entendu(text), // entend : comme au micro, avec son nom
    event: (k, x, q) => { lastSpoke = -1e9; return R.forcer(k, x, q); },
    saison: (jour, quoi) => { essaiJour = jour ? new Date(jour + "T12:00:00") : null; return quoi === "fete" ? motDuJour() : deSaison(); },
    depart: () => verifDepart(), bug: () => say(fill(freshPick(lignes(BUGS, temper()))), { face: "moquerie" }), clin: () => say(clin(), { face: "contente" }), histoire: () => say(deTonHistoire(), { keep: true, face: "tendresse" }), consigne: () => systemPrompt(), pasFaux, pasCompris, sansIA, rire,
    comprend: (t, large) => ORDRES.comprend(t, large), // page Mes phrases
    premiereLettre: () => LETTRE.premiere(), deZero, garant: CONF.garant,
    voix, muette: () => ({ mutedIris, mutedFin }), voixRevient, fete: () => ANNIV.essai(),
    vocal: VOCAL, jours: JOURS, fredonne: () => FREDON.fredonne(volumeVoix(), { demande: true }), fredon: FREDON,
    ask: (i) => ask(i == null ? null : i),
    idle: () => { nextIdle = 0; R.forcerEnJeu(); return idleTick(); },
    remark: () => { if (CONF.sobre()) return false; if (!question) direTon(phraseCalme()); return true; }, // sur ses gardes, elle ne meuble pas
    talk, hush,
    radio: RADIO,
    state: () => ({ temper: temper(), brain, hushed: Date.now() < hushUntil, question: !!question }),
    // Essais des développeurs, dans la console de la démo : ses jauges ne s'affichent nulle part
    ...(store.info && store.info.demo ? { essaiJauges: G, essaiLettre, essaiPlace: { perd: () => { PLACE.change("vide"); emplacement(); }, arrive: () => { if (!PLACE.perdue()) PLACE.change("vide"); if (PLACE.trouvee()) emplacement(); else surPlace(); } } } : {}),
  };
}
