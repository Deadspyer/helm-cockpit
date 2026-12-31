// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Écran RÉGLAGES : tout se règle au doigt, par rubrique. Les secrets (passphrase du jeu, secret
// Discord) sont chiffrés par Windows et ne reviennent jamais à l'écran : on voit seulement s'ils
// sont renseignés.
import { esc, setHtml, setText, bus, switchDemo, mem, EN } from "../core/util.js";
import { icon } from "../core/icons.js";
import { tap, onTap } from "../core/touch.js";
import { toast, sheet, keyboard, numpad, choose, segmented, toggle, confirmHold } from "../core/ui.js";
import { store, S, setSetting } from "../core/store.js";
import { titreJeu } from "../core/etat-jeu.js";
import { aide } from "../core/aide.js";
import { quitter } from "../core/quitter.js";
import * as RAP from "../core/rapport.js";
import { speak, sayNeural, hearVoice, speakSystem } from "../core/voice.js";
import { TEMPERS } from "../data/persona.js";
import { microphones, diag as earDiag, state as earState, next as earNext } from "../core/ear.js";
import { ORDRES, ORDRE, GROUPES } from "../data/ordres.js";
import * as MES from "../core/mes-phrases.js";
import { apprendre, forceVoix } from "./ma-voix.js";
import { ouvreHistoire } from "./histoire.js";
import * as HIST from "../core/histoire.js";
import { perdue } from "../core/absente.js";
import { fenetre as emplacement } from "../core/retrouver.js";
import * as EXT from "../core/externe.js";
import { fiche, lignes as lignesEquipiers } from "./equipiers.js";
import { row, btn, pill, sp, L as LIENS, ACTES } from "./liaisons.js";
import { guide60 } from "./images60.js";
import { tutoriel } from "./tutoriel.js";
import { demarrage } from "../core/demarrage.js";
import * as VE from "../core/veille.js";
import { THEMES } from "../data/themes.js";
import { variables } from "../core/theme.js";
import * as HT from "../core/headtrack.js";
import { corps as corpsTablette, ACTES_TAB, retire as retireTablette } from "./tablettes.js";
import { corps as corpsSurJeu, branche as brancheSurJeu, ACTES_HUD } from "./surjeu.js";
import { corps as corpsClips, voirClip, ACTES_CLIPS, SEGS_CLIPS } from "./clips.js";
import { corpsIA, initIA, ACTES_IA, SEGS_IA } from "./ia-ailleurs.js";
import { choisirBouton } from "../core/bouton-manette.js";
import { nomsChoisis, choisitAides } from "../core/radada.js";
import { exemple as exempleNotes, essaiApproche, essaiCap } from "../core/hud.js";
import { essaiOeil } from "../core/hud-oeil.js";
import { liste as rappels, PROPOSES } from "../core/rappels.js";
const exempleHud = (p) => (p.startsWith("hud.approche") ? essaiApproche() : p.startsWith("hud.cap") ? essaiCap() : p.startsWith("hud.oeil") ? setTimeout(() => essaiOeil(), 150) : exempleNotes()); // l'œil : une fois sa fenêtre à la bonne taille

const H = window.helm;
// Sept entrées, un sujet chacune ; celles qui ont plusieurs rubriques les montrent en onglets, en haut du panneau. Chaque réglage
// à un seul endroit. TOUCHES est un écran entier (modules/touches.js) : son onglet y mène.
const SECTIONS = [
  { label: "Star Citizen", icon: "rocket", l: [{ id: "jeu", label: "GAME" }, { id: "touches", label: "KEYBINDS" }, { id: "surjeu", label: "OVER THE GAME" }, { id: "clips", label: "CLIPS" }] },
  { label: "Iris", icon: "heart", nom: true, l: [{ id: "iris", label: "ASSISTANT" }, { id: "voix", label: "VOICE" }, { id: "alertes", label: "ALERTS" }, { id: "phrases", label: "MY PHRASES" }] },
  { label: "Head tracking", icon: "head", l: [{ id: "tete", mod: "head" }] },
  { label: "My apps", icon: "grid", l: [{ id: "discord", label: "DISCORD", mod: "discord" }, { id: "spotify", label: "SPOTIFY", mod: "spotify" }] },
  { label: "General", icon: "app", l: [{ id: "ecran" }] },
  { label: "Tablet and phone", icon: "hand", l: [{ id: "tablette", mod: "tablette" }] },
  { label: "Helm", icon: "cog", l: [{ id: "profil" }] },
];
const la = (x) => !x.mod || S("modules." + x.mod) !== false; // module gardé à l'installation
const entree = () => SECTIONS.findIndex((s) => s.l.some((x) => x.id === sec));
const dernier = new Map(); // entrée → la rubrique qu'on y regardait

let root, sec = "jeu", nvInfo = null, htInfo = {}, diagRes = null, spApp = true, raInfo = {}, phInfo = {};

// État de la sortie vers le jeu du suivi intégré, en clair
function htOut(i, on) {
  if (i.demo) return "Demo: the position isn't sent to any game.";
  if (!on) return "Built-in tracking stopped.";
  if (!i.npclient) return "TrackIR driver not declared to the game: Helm couldn't write its location to the registry (reinstall Helm).";
  if (i.error) return "Error: " + esc(i.error);
  if (i.writer !== "ready") return "Starting…";
  return i.game ? `${esc(i.gameName)} is reading your position${i.keyed ? "" : " (game with no known key)"}.` : "Ready: the game will read it as soon as it starts.";
}

// Aperçu de la caméra et valeurs en direct (seulement quand la rubrique est affichée)
let htRaf = 0;
const HT_ST = { off: ["", "STOPPED"], starting: ["warn", "START-UP"], lost: ["warn", "SEARCHING"], live: ["ok", "LIVE"], error: ["bad", "ERROR"] };
function htLoop() {
  htRaf = 0;
  const cv = root && q(".ht-prev");
  if (sec !== "tete" || !visible || !cv) return;
  HT.drawPreview(cv);
  const hv = q(".ht-head");
  if (hv) HT.drawHead(hv);
  const s = HT.state, p = s.pose || {}, [lvl, lbl] = s.paused && s.status === "live" ? ["warn", "PAUSED"] : HT_ST[s.status] || ["", s.status];
  const f = (v, u) => (v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(u === "°" ? 0 : 1) + u);
  setHtml(q(".ht-st"), `<span class="pill ${lvl}">${lbl}</span><small>${esc(s.msg || (s.status === "live" ? `${s.camera} · ${s.fps} fps` : ""))}</small>`);
  setHtml(q(".ht-vals"), `<div class="kv"><span>Yaw</span><b>${f(p.yaw, "°")}</b></div><div class="kv"><span>Pitch</span><b>${f(p.pitch, "°")}</b></div><div class="kv"><span>Roll</span><b>${f(p.roll, "°")}</b></div>`
    + `<div class="kv"><span>Side · up · forward</span><b>${f(p.x, "")} · ${f(p.y, "")} · ${f(p.z, "")} cm</b></div>${S("headtrack.source", "clip") === "clip" ? `<div class="kv"><span>LEDs seen</span><b>${s.points} / 3</b></div>` : ""}`);
  htRaf = requestAnimationFrame(htLoop);
}
const q = (s) => root.querySelector(s);

// Écoute de l'assistante en direct (rubrique Assistante affichée)
let earTimer = 0;
function earLoop() {
  const bar = root && q(".ear-bar > i"), txt = root && q(".ear-txt");
  if (sec !== "iris" || !visible || !bar) { clearInterval(earTimer); earTimer = 0; return; }
  const d = earDiag, nm = S("assistant.name", "Iris"), now = Date.now();
  bar.style.width = Math.min(100, Math.round(Math.sqrt(d.level / 0.15) * 100)) + "%";
  let s;
  if (!earState().on) s = S("assistant.wake", true) ? "Whisper isn't ready: Windows speech recognition is listening instead (Windows default microphone)." : "“Always listening” is off.";
  else if (d.heard && now - d.at < 90000) s = `“${d.heard}” → ${d.moi === "non" ? "a voice other than yours" : d.moi === "panne" ? "your voice couldn't be verified" : d.moi === "doute" ? "not sure it's you" : d.forHer ? "for her" : `not for her (start with “${nm}”)`}`;
  else if (d.err && now - d.errAt < 30000 && !/vide|bruit|taille/.test(d.err)) s = "Problem: " + d.err;
  else s = `She's listening. Say “${nm}” to call her.`;
  if (txt.textContent !== s) txt.textContent = s;
}

// ------------------------------------------------------------------ briques de formulaire
// Tours de contrôle : ton choisi par système (les systèmes visités apparaissent ici, classés automatiquement)
const ATC_KIND = { uee: "UEE: administrative", pirate: "Lawless: pirate", libre: "Independent: industrial" };
function atcRows() {
  const seen = mem.get("atc.seen", {}) || {}, own = S("atc.systems", {}) || {}, names = Object.keys(seen).sort();
  if (!names.length) return row("Control towers", "The stations' tone depends on the system: UEE (administrative), lawless (Pyro, pirate), independent (Nyx, industrial). The systems you visit will show up here, and you'll be able to change their tone.", "", "st") + stationRows();
  return `<h3 class="set-sub2">Tower tone by system</h3>` + names.map((n) => row(esc(n), own[n] ? "Chosen by you" : "Automatic (" + esc(seen[n].how || "") + ")", val("atcsys:" + esc(n), ATC_KIND[own[n] || seen[n].kind] || "—"), "st")).join("") + stationRows();
}
// Stations déjà rencontrées : la voix et le contrôleur qu'elles gardent (base de Helm, mémoire « atc.stations »)
function stationRows() {
  const all = mem.get("atc.stations", {}) || {}, names = Object.keys(all).filter((n) => n !== "Control").sort((a, b) => (all[b].at || 0) - (all[a].at || 0));
  if (!names.length) return "";
  if (!voiceNames) { voiceNames = []; H.nv.voices().then((l) => { voiceNames = l || []; if (sec === "iris" && visible) draw(); }).catch(() => {}); }
  const vn = (id) => voiceNames.find((v) => v.id === id);
  return `<h3 class="set-sub2">Known stations (${names.length})</h3>` + names.slice(0, 16).map((n) => { const s = all[n], v = vn(s.voice);
    return row(esc(n), `${esc(s.sys || "")}${s.sys ? " · " : ""}controller ${esc(s.agent || "")} · voice ${esc(v ? v.name.toLowerCase() : s.voice)}`, btn("hearst:" + esc(n), "Listen", "play", "ghost"), "st"); }).join("");
}
// Ton pseudo : celui réglé, sinon celui que le jeu envoie
const myPseudo = () => String(S("assistant.pseudo", "") || (store.frame && store.frame.actor && store.frame.actor.state && store.frame.actor.state.player_name) || "").trim();
// Tes prononciations : un nom que la voix dit mal → comment le dire
function sayAsRows() {
  const list = S("voice.sayAs", []) || [];
  return `<h3 class="set-sub">Pronunciations${list.length ? ` (${list.length})` : ""}</h3>` +
    list.map((x, i) => row(esc(x.w), `says “${esc(x.say)}”`, `${btn("sayHear:" + i, "Listen", "play", "ghost")}${btn("sayDel:" + i, "Remove", "trash", "ghost")}`, "st")).join("") +
    row("Add a word", "A name the voice says wrong (station, ship, a friend's handle…): type it, then type how to say it, the way it sounds in English. Your pronunciation takes priority over Helm's.", btn("sayAdd", "Add", "plus"));
}
// L'histoire de ton personnage : l'IA locale sert à l'écrire. Coupée, l'histoire reste gardée, et la ligne le dit
function histoireRows(nm, ia, installee) {
  const e = HIST.etat(), v = e.voix, manque = v && !e.cours && !e.aRefaire ? v.sur - v.faites : 0;
  if (!ia) return row("Your character's story", e.ecrite ? `Your story is saved, and ${esc(nm)} still uses it. Turn the local AI back on, further down, to change it.` : installee ? "To write it, you need the local AI: you can turn it on further down." : "Available once the local AI is installed, further down.", e.ecrite ? btn("histoireOublie", "Delete", "trash", "ghost") : pill(false, "", installee ? "AI OFF" : "AI NOT INSTALLED"), "st");
  return row("Your character's story", e.cours ? (e.cours.etape === "voix" ? `${esc(nm)} is recording the voice for her lines: ${e.cours.fait} of ${e.cours.sur}. Keep the game closed.` : `${esc(nm)} is reading it right now.`) : e.attend ? `${esc(nm)} will get started by herself when you close the game.` : manque > 0 ? `${esc(nm)} knows it. ${manque} of her ${v.sur} lines still need their voice: with the game closed, she records them, then uses them even with the local AI off.` : e.aRefaire ? "You've changed her temperament or “You are”: confirm your story again so that she alludes to it in flight again." : e.ecrite ? `${esc(nm)} knows it${e.n ? `, and she alludes to it when the flight is calm${v && !manque ? ", even with the local AI off: her lines are recorded" : ""}.` + " Don't like one of her lines? “" + esc(nm) + ", don't say that again”" : ""}.` : `Where you come from, your old job, what you're looking for: ${esc(nm)} uses it when you two talk, and alludes to it in flight. Best confirmed with the game closed. Everything stays on this PC.`,
    `${e.cours ? `<span class="pill warn">${Math.round((e.cours.fait / Math.max(1, e.cours.sur)) * 100)}%</span>` : e.attend ? `<span class="pill warn">WAITING</span>` : e.aRefaire ? pill(false, "", "TO REDO") : manque > 0 && !store.gameUp ? btn("histoireVoix", "Save", "mic", "ghost") : ""}${btn("histoire", e.ecrite ? "Edit" : "Write my character's lore", "heart", e.ecrite ? "ghost" : "")}`, "st")
    + (e.ecrite && S("modules.externe") !== false && S("modules.discord") !== false ? row("Allude to it in front of your crewmates", `When ${esc(nm)} speaks in your Discord channel. Off: your story stays between the two of you, and if you bring it up while the channel is open, she answers that it's not the time.${HIST.secret() ? ` <b class="warn">EXTERNAL is open: she keeps your story to herself, even if you ask her about it.</b>` : ""}`, sw("assistant.histoireDiscord"), HIST.secret() ? "st" : "") : "");
}
// Ce qu'Iris te rappelle quand tu fermes le jeu (core/rappels.js)
function rappelRows() {
  const l = rappels(), nm = esc(S("assistant.name", "Iris"));
  return `<h3 class="set-sub">Before you go${l.length ? ` (${l.length})` : ""}</h3>` +
    l.map((x, i) => row(esc(x.replace(/^./, (c) => c.toUpperCase())), "", btn("rapDel:" + i, "Remove", "trash", "ghost"), "st")).join("") +
    row("Remind me when I close the game", `Plug in your headset, turn off a lamp… ${nm} says it once, and it's written in the session report. The head tracking clip is added by itself if it was used.`, btn("rapAdd", "Add", "plus"));
}
let voiceNames = null;
async function hearStation(n) {
  const s = (mem.get("atc.stations", {}) || {})[n];
  if (s) hearVoice(s.voice, `Charlie Delta four, this is ${s.agent}, ${n} control. Landing authorized, follow the lights.`);
}
async function atcSystem(name) {
  const own = { ...(S("atc.systems", {}) || {}) }, seen = (mem.get("atc.seen", {}) || {})[name] || {};
  const v = await choose({ title: "Station tone · " + name, value: own[name] || "auto", items: [
    { id: "auto", label: "Automatic", sub: "Currently: " + (ATC_KIND[seen.kind] || "—"), icon: "app" },
    { id: "uee", label: "UEE", sub: "Administrative, by the book, military", icon: "shields" },
    { id: "pirate", label: "Lawless", sub: "Pirates: blunt, mocking or “no questions asked”", icon: "weapons" },
    { id: "libre", label: "Independent", sub: "Industrial, mining, helping each other out", icon: "mining" },
  ] });
  if (!v) return;
  if (v === "auto") delete own[name]; else own[name] = v;
  await setSetting("atc.systems", own);
}
// Données du jeu : d'où vient chaque liste et de quand elle date (services/donnees.js)
let dn = null;
const quandDit = (at) => { if (!at) return "shipped with Helm"; const j = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5); return j <= 0 ? "up to date as of today" : j === 1 ? "refreshed yesterday" : `refreshed ${j} days ago`; };
async function donneesRows() {
  if (!H.donnees) return "";
  dn = await H.donnees.etat();
  const ch = H.jeu && H.jeu.change ? await H.jeu.change() : null;
  const retard = dn.wiki && dn.jeu && dn.jeu.split(".")[0] !== dn.wiki.split(".")[0];
  return `<h3 class="set-sub" data-badge="${dn.encours ? "IN PROGRESS" : ""}" data-badge-cls="warn">Game data</h3>
    ${row("Update the game data", dn.encours ? "In progress: " + esc(dn.etape || "") + "…" : "Prices, blueprints, ships, resources, ores… Helm checks them at every start-up, then every day. Nothing to reinstall.", btn("donneesMaj", dn.encours ? "In progress…" : "Update", "refresh"), "st")}
    ${ch ? row("Latest game update", `From ${esc(ch.de)} to ${esc(ch.vers)}: your keybinds, your ships, the blueprints.`, btn("patchVoir", "What changed", "history"), "st") : ""}
    ${retard ? row("The wiki hasn't caught up yet", `The game is on ${esc(dn.jeu)}, the Star Citizen wiki on ${esc(dn.wiki)}. Blueprints and ores will follow by themselves as soon as it's up to date.`, "", "st") : ""}
    ${dn.panne ? row("The Star Citizen wiki isn't answering", "FleetYards stands in for blueprints, factions and ship power. Everything else keeps its last data.", "", "st") : ""}
    ${dn.l.map((x) => row(esc(x.nom), `${esc(x.source)} · ${quandDit(x.at)}${x.version ? " · version " + esc(x.version) : ""}${x.erreur ? " · <b>no response last time</b>" : ""}`, "")).join("")}`;
}
const sw = (path, def) => `<i class="sw" data-sw="${path}"${def ? " data-def=\"1\"" : ""}></i>`;
// Les boucliers du vaisseau en 3D (modules/boucliers3d.js)
const BOUCLIERS = [["murs", "Walls"], ["coque", "Hull"], ["barrettes", "Bars"], ["bulle", "Bubble"], ["lignes", "Lines"], ["points", EN ? "Dots" : "Hit points"], ["facettes", "Facets"], ["plasma", "Plasma"], ["arcs", "Arcs"]];
const seg = (path) => `<div class="set-seg" data-seg="${path}"></div>`;
// Curseur : div = 100 quand le réglage est une fraction (0 à 1)
const rng = (path, min, max, v, div = 1) => `<span class="set-rng"><input type="range" data-rng="${path}" data-div="${div}" min="${min}" max="${max}" value="${v}"><b class="num">${v}</b></span>`;
const val = (a, text, ph = "—") => `<button class="set-val" data-a="${a}"><span>${text ? esc(text) : `<i>${ph}</i>`}</span>${icon("chevron")}</button>`;
// Liaison avec le jeu : son voyant et la liste des commandes reçues
const etatJeu = () => pill(store.status.state === "connected", "CONNECTED", titreJeu(store.status)[1]);
const cmdsJeu = () => (store.actions.available ? `${store.actions.set.size} commands: Helm only shows the buttons the game accepts.` : esc(store.actions.reason || "List not received yet."));


// Réglages qui montrent ou cachent d'autres lignes : la rubrique est redessinée
const REDRAW = new Set(["clips.on", "clips.quoi", "clips.retour", "clips.qualite", "clips.ips", "clips.taille", "clips.format", "enchaine.on", "veille.quoi", "hud.on", "hud.taille", "hud.approche", "hud.approcheTaille", "hud.cap", "hud.capTaille", "hud.oeil", "hud.oeilTaille", "hud.oeilPlaces", "hud.oeilTexte", "tablette.on", "display.boot", "display.bootSound", "display.explain", "voice.mode", "nav.auto", "fleetyards.enabled", "holo.follow", "externe.entend", "voice.approachBeep", "pcAlerts.on", "assistant.enabled", "assistant.maVoix", "assistant.proche", "assistant.bruit", "assistant.iaOu", "ligne.plafond", "ligne.modele", "modules.ear", "modules.ai", "radio.enabled", "spotify.baisse", "takeoff.check", "display.themeShip"]);
const SEGS = {
  ...SEGS_CLIPS,
  ...SEGS_IA,
  "externe.iris": [["eux", "To them"], ["conv", "To them or me"], ["tout", "Always"]],
  "nav.auto": [["off", "Never"], ["idle", "When idle"], ["always", "Always"]],
  "veille.quoi": [["scenes", "The scenes"], ["fichier", "Your file"], ["rien", "Nothing"]],
  "veille.min": [["5", "5 min"], ["10", "10 min"], ["20", "20 min"], ["30", "30 min"]],
  "voice.mode": [["off", "Muted"], ["neural", "Natural"], ["win", "Windows"]],
  "display.scale": [["0.85", "Compact"], ["1", "Normal"]],
  "user.gender": [["homme", "A man"], ["femme", "A woman"]],
  "assistant.temper": TEMPERS,
  "assistant.maVoixNiveau": [["souple", "Lenient"], ["normal", "Normal"], ["strict", "Strict"]],
  "assistant.procheNiveau": [["souple", "Lenient"], ["normal", "Normal"], ["strict", "Strict"]],
  "assistant.bruitNiveau": [["souple", "Lenient"], ["normal", "Normal"], ["strict", "Strict"]],
  "assistant.chatter": [["rare", "Rare"], ["normal", "Normal"], ["bavarde", "Chatty"]],
  "fleetyards.quality": [["lite", "Light"], ["full", "Detailed"]],
  "hud.taille": [["0.85", "Small"], ["1", "Normal"], ["1.25", "Large"]],
  "hud.approcheTaille": [["0.8", "Small"], ["1", "Normal"], ["1.3", "Large"], ["1.7", "Very large"]],
  "hud.capTaille": [["0.8", "Small"], ["1", "Normal"], ["1.3", "Large"], ["1.7", "Very large"]],
  "hud.oeilTaille": [["0.6", "Small"], ["1", "Normal"], ["1.6", "Large"], ["2.4", "Very large"]],
  "hud.oeilPlaces": [["1", "1"], ["2", "2"], ["3", "3"]],
  "hud.oeilQuand": [["toujours", "Always there"], ["parle", "When she speaks"]],
  "assistant.bulle": [["oeil", "Her eye"], ["portrait", "Her portrait"]],
  "radio.rythme": [["2-3", "2 or 3 songs"], ["4", "4 songs"], ["6", "6 songs"], ["10", "10 songs"]],
  "holo.tilt": [["leger", "Light"], ["moyen", "Medium"], ["fort", "Strong"]],
};

// Phrases enregistrées (rubrique Voix) : un pack à part, comme la radio. Une phrase du pack est lue, elle ne coûte rien à la carte graphique
const nbF = (n) => Number(n || 0).toLocaleString("en-GB");
function phrasesRow() {
  const p = phInfo || {}, la = !!p.installed, mo = (o) => (o ? ` (${Math.round(o / 1048576)} MB)` : "");
  const quoi = "Iris, the stations and the system voice answer right away, without asking anything of the graphics card. Names and numbers are still generated on your PC.";
  const etat = p.travail === "telechargement" ? `Downloading: ${p.pct}%` : p.travail === "recherche" ? "Looking for the pack…" : p.detail ? esc(p.detail)
    : la ? `${nbF(p.n)} lines${mo(p.octets)}. ${p.nouveau ? "A newer pack is online." : quoi}` : "Not on this PC yet. " + quoi;
  return row("Recorded lines", etat, p.travail ? "" : `${!la || p.nouveau ? btn("enGet", la ? "Update" : "Download", "download") : btn("enCheck", "Search", "refresh", "ghost")}${la ? btn("enDel", "Remove", "trash", "ghost") : ""}`, "st");
}

// Radio Fréquence Orbite (rubrique Spotify) : ses épisodes viennent avec l'installeur, puis Helm les tient à jour au lancement
function radioRows() {
  if (S("modules.radio") === false) return "";
  const r = raInfo || {}, la = !!r.installed, oui = S("radio.enabled", true);
  const arrive = r.travail === "telechargement" ? `On their way: ${r.pct}%` : r.detail ? esc(r.detail) + ". Helm tries again by itself." : "Helm downloads them by itself.";
  return `<h3 class="set-sub" data-badge="${!oui ? "OFF" : la ? r.n + " EPISODES" : r.travail === "telechargement" ? r.pct + "%" : "WAITING"}" data-badge-cls="${la && oui ? "ok" : "warn"}">Fréquence Orbite radio</h3>
        ${row("Play the radio between two songs", "At the end of a song, Helm pauses Spotify, plays an episode, then starts the music again. No episode starts in combat or on approach, and one that's already playing gets quieter. To cut an episode short: SKIP, or “skip the ad”.", sw("radio.enabled", true))}
        ${!la && oui ? row("The episodes", arrive, "", "st") : ""}
        ${la && oui ? row("Play one every", "", seg("radio.rythme"))
          + row("Radio volume, for you and for them", "", rng("radio.volume", 5, 100, Math.round(S("radio.volume", 0.7) * 100), 100))
          + row("Its panel on screen", "The episode's title and the SKIP button. Without it, say “skip the ad”.", sw("radio.panneau", true))
          + row("Start it when the ship starts up", "One episode, as soon as everything is online.", sw("demarrage.radio"))
          + row("Iris reacts", "From time to time, she comments on an episode, or cuts the sound.", sw("radio.iris", true))
          + (r.parties ? row("The radio follows your game", "An arrival, a jump, a fight, a death, a botched landing: it talks about it between two songs, once or twice an hour.", sw("radio.partie", true)) : "")
          + row("Outside the game too", "Otherwise, the radio only plays when you're in Star Citizen.", sw("radio.horsJeu")) : ""}
        ${la ? row("Listen to an episode", "Right away. By voice, with her name first: “play Fréquence Orbite”, “play an ad”, “play Fernand and Gaspard”, “play a little story”.", btn("raPlay", "Listen", "play")) : ""}`;
}

// Mes phrases : une action choisie dans la liste, ta phrase à côté, et la liste dessous (table voice_phrases)
let phAction = "", phTexte = "", phEcoute = "", phEssai = null;
const comprend = (t, large) => { const i = window.HelmApp && window.HelmApp.iris; return i && i.comprend ? i.comprend(t, large) : null; };
// Un exemple de phrase encore libre, quand la tienne est déjà prise
const LIBRES = ["let's get to work", "your turn to play", "let's pack it up", "the whole works", "do your thing"];
const phLibre = () => LIBRES.find((t) => !MES.defaut(t) && !MES.deja(t) && !comprend(t));
function phrasesBody() {
  const o = ORDRE.get(phAction), l = MES.toutes(), coupe = S("assistant.enabled") === false || S("assistant.voiceCommands", true) === false || S("modules.ear") === false;
  const ecoute = (k) => (phEcoute === k ? " listening" : "");
  const parGroupe = GROUPES.map((n, g) => ({ n, l: l.filter((p) => (ORDRE.get(p.action) || { g: -1 }).g === g) })).filter((x) => x.l.length);
  const perdues = l.filter((p) => !ORDRE.has(p.action));
  const ligne = (p) => { const a = ORDRE.get(p.action);
    return `<div class="ph-row"><button class="ph-txt" data-a="phEdit:${p.id}">“${esc(p.phrase)}”</button>${icon("chevron", "ph-fl")}<button class="ph-act" data-a="phChange:${p.id}">${a ? icon(a.i) : ""}<span>${a ? esc(a.l) : "Unknown action"}</span></button><button class="btn small ghost ph-del" data-a="phDel:${p.id}" aria-label="Remove">${icon("trash")}</button></div>`; };
  return `<h2>My phrases</h2>
    ${coupe ? `<p class="note warn">Voice commands are off (Assistant tab): your phrases are kept, but do nothing.</p>` : ""}
    <div class="ph-add card2">
      <button class="set-val ph-combo" data-a="phAction"><span>${o ? esc(o.l) : "<i>Choose an action</i>"}</span>${icon("chevronDown")}</button>
      <button class="set-val ph-champ" data-a="phTexte"><span>${phTexte ? `“${esc(phTexte)}”` : "<i>Your phrase</i>"}</span>${icon("keyboard")}</button>
      <button class="btn small ghost ph-mic${ecoute("dicter")}" data-a="phMic">${icon("mic")}<span>${phEcoute === "dicter" ? "Speak…" : "Dictate"}</span></button>
      <button class="btn small" data-a="phAdd"${o && phTexte ? "" : " disabled"}>${icon("plus")}<span>Add</span></button>
    </div>
    <div class="ph-info">${o ? `Already understood without adding anything: “${esc(o.ex)}”.` : `One phrase = one single action. To trigger it, say “${esc(S("assistant.name") || "Iris")}” first.`}</div>
    <div class="ph-essai"><button class="btn small ghost${ecoute("essai")}" data-a="phEssai">${icon("play")}<span>${phEcoute === "essai" ? "Speak…" : "Try a phrase"}</span></button>
      <span>${phEssai ? `“${esc(phEssai.t)}” ${phEssai.r ? `→ <b>${esc(phEssai.r.label)}</b>${phEssai.r.mienne ? " (your phrase)" : ""}` : "→ <b class=\"non\">no command</b>"}` : "Helm tells you what it would trigger, without sending anything to the game."}</span></div>
    ${l.length ? parGroupe.map((x) => `<h3 class="set-sub2">${esc(x.n)}</h3>${x.l.map(ligne).join("")}`).join("") + (perdues.length ? `<h3 class="set-sub2">No action</h3>${perdues.map(ligne).join("")}` : "") : `<p class="empty ph-vide">No phrases of your own yet.</p>`}`;
}
async function phChoisir(value) {
  return choose({ title: "Which action?", ico: "chat", search: true, value, items: ORDRES.map((o) => ({ id: o.id, label: o.l, sub: GROUPES[o.g], icon: o.i, mots: o.ex })) });
}
const minus = (t) => t.replace(/^\p{Lu}(?=\p{Ll}|\s)/u, (c) => c.toLowerCase()); // le clavier met une majuscule au début
const phSaisir = (value) => keyboard({ title: "Your phrase", value, placeholder: "The way you'd say it, without “Iris”", max: 80, ico: "chat" });
// Une phrase dite au micro : Whisper l'écrit, elle n'est ni gardée ni exécutée
async function phEntendre(quoi) {
  if (phEcoute) return null;
  if (!earState().on) { toast("Listening is off: type your phrase on the keyboard", "warn"); return phSaisir(""); }
  phEcoute = quoi; draw();
  const t = await earNext(8000);
  phEcoute = "";
  if (!t) toast("I didn't hear anything", "warn");
  return t ? String(t).replace(/^\W*iris\W+/i, "").replace(/[.!?…]+\s*$/, "").trim() : null;
}
// Phrase refusée : dit pourquoi. Déjà comprise pour la même action : inutile de l'ajouter.
function phRefus(t, action, sauf = 0) {
  const d = MES.defaut(t, sauf);
  if (d) return d;
  const x = MES.deja(t, sauf);
  if (x) return x.action === action ? "This phrase is already in your list." : `Too close to “${x.phrase}”, which does something else.`;
  const c = comprend(t);
  if (c && !c.mienne) { const x = phLibre(); return c.id === action ? "Helm already understands it: nothing to add." : `Already taken: “${c.label}”.${x ? ` A free phrase, for example: “${x}”.` : ""}`; }
  return null;
}
async function phGarder(t, action, id = 0) {
  const non = phRefus(t, action, id);
  if (non) { toast(non, "warn"); return false; }
  const r = await MES.garde(t, action, id);
  if (!r || r.ok === false) { toast((r && r.msg) || "Not saved", "warn"); return false; }
  return true;
}
function phUne(a) {
  const m = /^ph(Edit|Change|Del):(\d+)$/.exec(a), p = m && MES.toutes().find((x) => x.id === +m[2]);
  if (!p) return null;
  if (m[1] === "Del") return async () => { await MES.retire(p.id); toast(`“${p.phrase}” removed`, "ok"); };
  if (m[1] === "Edit") return async () => { const t = await phSaisir(p.phrase); if (t && t.trim() !== p.phrase && await phGarder(t, p.action, p.id)) toast("Phrase changed", "ok"); };
  return async () => { const v = await phChoisir(p.action); if (v && v !== p.action && await phGarder(p.phrase, v, p.id)) toast("Action changed", "ok"); };
}

// Communication externe : ce que tes équipiers entendent dans ton salon, et leurs fiches
async function extRows(relie) {
  if (S("modules.externe") === false) return "";
  const [c, potes] = await Promise.all([EXT.cable().catch(() => null), H.potes.all().catch(() => [])]), e = EXT.etat, sp = S("modules.spotify") !== false;
  return `<h3 class="set-sub" data-open="1" data-badge="${e.on ? "OPEN" : "OFF"}" data-badge-cls="${e.on ? "ok" : ""}">External voice</h3>
    ${row("Iris in your voice channel", c ? `EXTERNAL button, right-hand column. Your crewmates hear your voice, Iris and the radio${sp ? ", your music if you add it" : ""}. Never the game or any other app. Off every time Helm starts.` : "The virtual audio cable is missing, see just below.", `${pill(e.on, "OPEN", "OFF")}${btn("extGo", e.on ? "Turn off" : "Turn on", "broadcast", c ? "" : "ghost")}`, "st")}
    ${c && relie ? row("Your Discord settings", "While EXTERNAL is on, Helm changes your microphone, your voice mode and Discord's filters. Everything is put back as it was when you turn it off.", "", "st") : ""}
    ${row("Virtual audio cable", c ? (relie ? "Helm sets Discord's microphone by itself, and puts yours back when you turn it off." : `Discord isn't connected: choose “${esc(c.micro)}” yourself as the microphone in Discord.`) : "VB-CABLE, free (donations welcome), vb-audio.com. Install it once, then restart the PC.", c ? val("cableOut", S("externe.outLabel", "") || c.label) : btn("cableSite", "Open the site", "app"))}
    ${row("They hear Iris when she speaks", "To them: her answers to your crewmates. To them or me: also the ones she gives you when you talk to her. Always: her remarks and her alerts as well.", seg("externe.iris"))}
    ${row("Iris: volume on their side", "She gets quieter by herself when you speak.", rng("externe.nivIris", 10, 100, Math.round(S("externe.nivIris", 0.9) * 100), 100))}
    ${sp ? row("Fréquence Orbite radio", "Its episodes play in the channel too.", sw("externe.radio", true)) : ""}
    ${sp ? row("Your music: volume on their side", "You start the music with the ♪ button, next to EXTERNAL. What you change on your side makes no difference to it. A crewmate can turn it off: “Hey Iris, stop the music”. Spotify restricts listening to personal use: it's your call.", rng("externe.nivMusique", 5, 100, Math.min(100, Math.round(S("externe.nivMusique", 0.65) * 100)), 100))
      + row("Your music gets quieter on their side when someone speaks", "A little, and it comes back up gently.", sw("externe.efface", true))
      + row("Music that gets quieter by itself, for you or for them", "Discord's “Attenuation” lowers other sounds when someone speaks. To turn it off: Discord, Settings, Voice & Video, Attenuation at 0%.", "", "st") : ""}
    ${row("She introduces herself when she joins", "One line: she's an AI, and she can hear the channel.", sw("externe.annonce", true))}
    ${row("She hears your crewmates", "She answers them when they say her name. Transcribed on this PC, then forgotten. They never trigger anything in game.", sw("externe.entend", true))}
    ${S("externe.entend", true) !== false ? row("She remembers little things about them", "Their ship, their feats, their blunders. Read them and delete them in their card.", sw("externe.retient", true)) : ""}
    <h3 class="set-sub" data-badge="${potes.length || ""}">Crewmates</h3>
    ${potes.length ? `<div class="eq-list">${lignesEquipiers(potes)}</div>` : `<p class="empty">A card opens for each crewmate you meet on external voice: nickname, jokes, memories.</p>`}`;
}

// Iris n'obéit qu'à ta voix : l'empreinte est chiffrée sur ce PC, jamais montrée ni exportée
function moiRows(m) {
  const actif = m.appris && S("assistant.maVoix") === true;
  return row("Obey only my voice", !m.dispo ? "The natural voice must be installed (Voice tab): it brings the engine this needs."
    : !m.appris ? "She ignores commands spoken by anyone else. You read a text for a minute, and she remembers your voice. Touch always works."
    : actif ? "Any other voice is ignored. When in doubt, she does nothing and asks you to repeat. Touch always works." : "Your voice is learned. Off: she obeys every voice.",
  !m.dispo ? pill(false, "", "UNAVAILABLE") : !m.appris ? btn("moiApprendre", "Learn my voice", "mic") : sw("assistant.maVoix"), "st")
    + (actif ? row("Strictness", "Lenient: she turns you down less often. Strict: she's harder to fool with a similar voice.", seg("assistant.maVoixNiveau")) : "")
    + (m.appris ? row("My voice", `Learned on ${new Date(m.at).toLocaleDateString("en-GB")}. Redo it if you change microphones.`, `${btn("moiApprendre", "Redo", "refresh", "ghost")}${btn("moiOublier", "Forget", "trash", "ghost")}`) : "");
}

// Un bruit n'est pas pris pour une phrase (core/bruit.js)
function bruitRows() {
  const on = S("assistant.bruit", true) !== false;
  return row("Noise filter (RNNoise)", on ? "A keyboard, a click, a fan: she only listens when someone is speaking." : "Off: a keyboard or a click can be mistaken for speech, or get in the way of yours.", sw("assistant.bruit"), "st")
    + (on ? row("Noise filter strictness", "Lenient: if she misses the start of your sentences. Strict: if a noise still wakes her up.", seg("assistant.bruitNiveau")) : "");
}

// Ce qui est nettement moins fort que ta voix n'est pas écouté (core/ear.js)
function loinRows() {
  const f = S("assistant.force", 0) > 0, on = f && S("assistant.proche") === true, k = S("assistant.ecart", 0);
  return row("Ignore distant voices", !f ? "A phone, the TV, someone in the next room: anything clearly quieter than your voice is no longer listened to. She measures your voice first, for about twenty seconds."
    : on ? "Anything clearly quieter than your voice isn't listened to." : "Off: she listens to everything your microphone picks up.", !f ? btn("forceVoix", "Measure my voice", "mic") : sw("assistant.proche"), "st")
    + (on ? row("Voice filter", "Lenient: she hears you even if you speak quietly. Strict: she also rules out a closer voice.", seg("assistant.procheNiveau")) : "")
    + (f ? row("My voice level", `${k >= 200 ? "Over 200" : k} times louder than the background. Redo it if you change your microphone or move it.`, btn("forceVoix", "Redo", "refresh", "ghost")) : "");
}

// ------------------------------------------------------------------ rubriques
// Alertes : ce que Helm te signale, à la voix ou à l'écran. Affichage et son
// seulement, rien n'est envoyé au jeu. Assistante coupée, elles s'affichent dans un bandeau (core/bandeau.js).
function alertRows() {
  const beep = S("voice.approachBeep") !== false, pc = S("pcAlerts.on") !== false;
  const AL = [["alerts.missile", "Incoming missile"], ["alerts.hit", "Impacts"], ["alerts.shieldsDown", "Shields down"], ["alerts.hullLow", "Hull critical"],
    ["alerts.rouge", "Red alert", "Only once per fight, when things get serious. Then “Alert over” after a minute of calm."],
    ["alerts.pullUp", "Ground too close (“pull up!”)", "Fast descent less than 4 seconds from the ground, except when landing."], ["alerts.prox", "Obstacle very close"], ["alerts.boostEmpty", "Boost empty"], ["alerts.oxygen", "Low oxygen"]];
  const BODY = [["alerts.hungry", "Hunger", "Iris tells you at 25% satiety, then at 10%."], ["alerts.thirsty", "Thirst", "Iris tells you at 25% hydration, then at 10%."], ["alerts.healthLow", "Low health", "Below 40%, then below 20%."],
    ["alerts.dehors", "Outside", "Radiation, unbreathable air, extreme cold, high heat."], ["alerts.verres", "Drinks and medical pens", "The game only gives a level: she guesses whether it's a drink or a pen."],
    ["alerts.anecdotes", "Anecdotes about places", "When you arrive somewhere, or during a long quantum jump. Never the same one twice in two weeks."], ["alerts.emotes", "Your emotes", "The ones sent from Helm."], ["alerts.boutons", "Handbrake and big buttons", "RADADA every time. Landing gear, modes, flight ready: from time to time."]];
  return `<h2>Alerts</h2>
    ${row("On-screen alert banner", "Large, at the top of the screen, then it fades. For PC alerts, and for Iris's when she's off, muted or not installed.", sw("alerts.bandeau", true))}
    ${row("Flashing screen edge", "Fast red: missile. Red flash: impact. Slow red: hull critical. Orange: major warning light.", sw("alerts.edge", true))}
    <h3 class="set-sub">When landing</h3>
    ${row("Approach callouts", "Heights of 100, 50, 20 and 10 m on the way down.", sw("voice.approachCallouts"))}
    ${row("Landing gear callout", "“Gear down. Ground detection active.”", sw("voice.gearCallout"))}
    ${row("Approach beep", "A soft beep that speeds up near the ground.", sw("voice.approachBeep"))}
    ${beep ? row("Beep volume", "", rng("voice.beepVol", 2, 50, Math.round(S("voice.beepVol", 0.15) * 100), 100)) : ""}
    <h3 class="set-sub">In flight and in combat</h3>
    ${AL.map(([p, l, sub]) => row(l, sub || "", sw(p, true))).join("")}
    <h3 class="set-sub">Missions</h3>
    ${row("The contract you're tracking", "She reads its title, reacts to the type, announces the next objective and warns you when time is running out.", sw("alerts.missions", true))}
    <h3 class="set-sub">Shopping</h3>
    ${row("Your shopping, step by step", "When you arrive at a station, she reminds you what you were supposed to buy there. Once it's bought, she announces the next step. You set the destination in the game yourself.", sw("alerts.courses", true))}
      ${row("Your cargo route", "When you arrive at a stop, she tells you what to unload and what to load. Once that's done, she announces the next stop.", sw("alerts.cargo", true))}
    <h3 class="set-sub">What you have on you before you leave</h3>
    ${row("Something to eat and drink", "With the engines on at a station, Iris tells you what's missing, only once per departure. You can answer “I'm not going far”, “it's in my bag”, or “I'll buy some there”: it goes on your shopping list.", sw("alerts.vivres", true))}
    ${row("A MedPen", "", sw("alerts.soin", true))}
    ${row("Spare ammo", "Only if you're carrying a weapon.", sw("alerts.munitions", true))}
    ${row("A multitool", "", sw("alerts.outil", true))}
    <h3 class="set-sub">Your character</h3>
    ${BODY.map(([p, l, sub]) => row(l, sub, sw(p, true))).join("")}
    <h3 class="set-sub">Fuel</h3>
    ${row("Hydrogen below", "A callout when the tank drops below this level (%).", rng("fuel.h2", 5, 40, S("fuel.h2", 15)))}
    ${row("Quantum below", "A callout when quantum fuel drops below this level (%).", rng("fuel.qt", 5, 50, S("fuel.qt", 20)))}
    <h3 class="set-sub">When you power up a ship</h3>
    ${row("Announce each system", "Power plant, engines, shields, weapons, as the game confirms them. Otherwise, she just says “ready”.", sw("demarrage.annonces", true))}
    <h3 class="set-sub">Before takeoff</h3>
    ${row("Check fuel and hull", "When landed, if something is missing, the first takeoff request is held back. Ask again, or say “" + esc(S("assistant.name") || "Iris") + ", make the request”: it goes out.", sw("takeoff.check", true))}
    ${S("takeoff.check") === false ? "" : row("Fuel required (%)", "Hydrogen and quantum.", rng("takeoff.fuel", 50, 100, S("takeoff.fuel", 95))) + row("Hull required (%)", "", rng("takeoff.hull", 50, 100, S("takeoff.hull", 98)))}
    <h3 class="set-sub">PC temperatures and memory</h3>
    ${row("Monitor temperatures", "A warning light at the top of the screen when a threshold is exceeded for more than 10 seconds.", sw("pcAlerts.on", true))}
    ${pc ? `    ${row("Processor (°C)", "", rng("pcAlerts.cpuTemp", 70, 100, S("pcAlerts.cpuTemp", 90)))}
    ${row("Graphics card (°C)", "", rng("pcAlerts.gpuTemp", 65, 95, S("pcAlerts.gpuTemp", 83)))}
    ${row("Graphics card hot spot (°C)", "", rng("pcAlerts.gpuHot", 80, 110, S("pcAlerts.gpuHot", 100)))}
    ${row("RAM (%)", "", rng("pcAlerts.ram", 70, 99, S("pcAlerts.ram", 92)))}
    ${row("Drives (°C)", "", rng("pcAlerts.disk", 50, 80, S("pcAlerts.disk", 70)))}` : ""}`;
}

async function body() {
  const st = store.settings, sec0 = st.secrets || {};
  switch (sec) {
    case "jeu": {
      const demo = !!(store.info && store.info.demo);
      return `<h2>Star Citizen</h2>
        ${demo ? row("Demo mode on", "Built-in fake game: no key is sent, settings and stock kept separate.", `${pill(true, "DEMO", "")}${btn("demoOff", "Leave the demo", "stop")}`) : ""}
        <h3 class="set-sub">Connection to the game</h3>
        ${row("Status", esc(store.status.detail || ""), `${etatJeu()}${btn("teleDiag", diagRes && diagRes.busy ? "Testing…" : "Test", "search", "ghost")}`, "st set-etat")}
        ${diagRes && diagRes.steps ? `<div class="diag">${diagRes.steps.map((x) => `<div class="diag-row ${x.ok ? "ok" : "bad"}">${icon(x.ok ? "check" : "close")}<div><b>${esc(x.label)}</b><small>${esc(x.detail)}</small></div></div>`).join("")}${diagRes.found ? `<div class="diag-act">${btn("teleUsePort", "Use " + esc(diagRes.found), "link")}</div>` : ""}</div>` : ""}
        ${demo || store.status.cle === "jeu" ? "" : row("Passphrase", "Helm didn't find it in the game profile. Create it in the game's options (Comms), or copy it here: encrypted on this PC, never displayed.", `${pill(sec0.passphrase, "SET", "NOT FOUND")}${btn("passphrase", sec0.passphrase ? "Change" : "Set", "keyboard")}`)}
        ${row("Address", "Only change it if the game uses another port (127.0.0.1:2942 by default).", val("address", S("game.address")))}
        ${demo ? "" : row("Connect to the game", "Off: Helm no longer reads anything from the game (the screens stay empty).", sw("game.enabled"))}
        ${row("Commands accepted by the game", cmdsJeu(), btn("refreshActions", "Reload", "refresh", "ghost"), "st set-cmds")}
        ${row("Cap the game at 60 frames per second", "The graphics card keeps some room for Iris's voice and AI. It's set in the NVIDIA or AMD software: Helm shows you where.", btn("images60", "Show me", "search", "ghost"))}
        <h3 class="set-sub">Macros</h3>
        ${row("Enable macros", "", sw("enchaine.on"))}
        ${S("enchaine.on", false) ? row("Start-up, power and screens", "At the end of your FLIGHT READY, with “start-up protocol”, and with MY SETUP.", sw("enchaine.demarrage", 1))
          + row("Landing request", "The landing gear comes down, without slow speed. Near the ground, Helm offers to slow down.", sw("enchaine.atterrissage", 1)) : ""}
        ${row("RADADA turns off the assists", "One tap turns off the ones on the list, another turns them back on. With this off, Helm only outlines them.", sw("enchaine.radada"))}
        ${row("Assists to turn off for RADADA", "", val("radadaAides", nomsChoisis()))}
        ${S("social.showKey", "") ? row("Chat hiding", "", sw("enchaine.chat"))
          : row("Chat hiding", "Give it a key first: Settings › Keybinds, “Chat hidden in the game”.", "", "st")}
        <h3 class="set-sub">Ship in 3D (COCKPIT screen)</h3>
        ${row("Holographic models", "Your ship's model (fleetyards.net), downloaded on demand. Personal use.", sw("fleetyards.enabled", true))}
        ${S("fleetyards.enabled", true) === false ? "" : row("Model quality", "Light: fast, ideal for the touchscreen.", seg("fleetyards.quality"))}
        ${row("Shields", "Nine ways to draw them around the ship.", val("holoShields", (BOUCLIERS.find((x) => x[0] === S("holo.shields", "coque")) || BOUCLIERS[1])[1]))}
        ${row("Follow the joystick", "In atmosphere, the ship tilts like your stick.", sw("holo.follow", true))}
        ${S("holo.follow", true) === false ? "" : row("Tilt", "", seg("holo.tilt")) + row("Invert up and down", "", sw("holo.invert"))}`;
    }
    case "ecran": {
      const ds = await H.app.displays();
      const cur = S("display.target", "auto"), d = ds.find((x) => String(x.id) === String(cur));
      const ve = VE.choix(), veF = ve === "fichier" ? await H.veille.infos() : null, veS = ve === "scenes" ? Object.keys(await VE.scenes()) : [], veN = veS.filter((k) => !S("veille.sans", []).includes(k)).length;
      return `<h2>Display and start-up</h2>
        ${row("Language · Langue", "Helm restarts in French in a few seconds. Your settings stay.", btn("langue", "Français", "refresh"), "st")}
        <h3 class="set-sub">Display</h3>
        ${row("Helm's screen", "Automatic: the secondary touchscreen. Takes effect at the next launch.", val("display", cur === "auto" ? "Automatic" : d ? `${d.label} (${d.w}×${d.h})` : "Screen " + cur))}
        ${row("Interface size", "Normal: tuned for a 12-inch touchscreen. Compact: 10% smaller.", seg("display.scale"))}
        ${row("Leave the keyboard and mouse to the game", "Touching Helm doesn't take control away from the game (recommended).", sw("display.noFocus"))}
        ${row("Hide the taskbar", "On Helm's screen only, even after pressing the Windows key. The other screens keep theirs.", sw("display.hideTaskbar", 1))}
    ${row("Keep the screen on", "The display doesn't go to sleep while Helm is running.", sw("display.keepAwake"))}
        ${row("Windowed mode", "Helm in a window, to try it on the main screen.", sw("display.windowed"))}
        ${row("Explanations under settings", "A sentence under each setting to say what it does.", sw("display.explain"))}
        <h3 class="set-sub">Theme</h3>
        ${row("Theme follows the ship", "The colors follow the maker of the ship you're in: Drake, Origin, Aegis… On foot, Helm's own theme comes back.", sw("display.themeShip", 1))}
        ${S("display.themeShip", true) === false ? row("Your theme", "", val("theme", (THEMES[S("display.theme", "helm")] || THEMES.helm).nom)) : ""}
        <h3 class="set-sub">Automatic screen change</h3>
        ${row("Follow what you do", "Gear down → approach, quantum jump → quantum, mining → MINING… Display only. “If idle”: not while you've just touched the screen. A tablet has its own choice, in its SCREEN window.", seg("nav.auto"))}
        ${S("nav.auto", "idle") === "idle" ? row("Idle for", "", val("idleSec", S("nav.idleSec", 20) + " s")) : ""}
        <h3 class="set-sub">Screensaver</h3>
        ${row("What's shown", "Star Citizen closed, and nothing touched in Helm. Always silent: only Iris and Fréquence Orbite still speak. One tap, and Helm comes back.", seg("veille.quoi"))}
        ${ve === "rien" ? "" : row("After", "", seg("veille.min"))}
        ${ve === "scenes" ? row("The scenes", "They play in random order.", val("veilleScenes", `${veN} of ${veS.length}`)) : ""}
        ${veF ? row("Your image or video", veF.perdu ? `${esc(veF.nom)}: not found. In the meantime, the scenes play.` : veF.ok ? esc(veF.nom) : "Nothing chosen: the scenes play.", btn("veilleFichier", "Choose", "upload", veF.ok ? "ghost" : "")) : ""}
        ${ve === "rien" ? "" : row("See it now", "Another game in full screen freezes it, so it takes nothing away from that game.", btn("veilleVoir", "View", "play"))}
        <h3 class="set-sub">Start-up</h3>
        ${row("Start with Windows", "Helm starts when you sign in to Windows.", sw("display.startWithWindows"))}
        ${row("Start-up animation", "The logo draws itself when Helm opens. A tap skips it.", sw("display.boot", 1))}
        ${S("display.boot", true) ? row("Start-up sound", "", sw("display.bootSound", 1)) : ""}
        ${S("display.boot", true) && S("display.bootSound", true) ? row("Volume of this sound", "", rng("display.bootVol", 0, 100, Math.round(S("display.bootVol", 0.8) * 100), 100)) : ""}
        ${row("Replay the start-up", "", btn("boot", "Replay", "play"))}`;
    }
    case "voix": {
      const nv = nvInfo || (nvInfo = await H.nv.status());
      if (!nv.voiceList) nv.voiceList = await H.nv.voices().catch(() => []);
      const mode = S("voice.mode", "neural"), natural = mode === "neural";
      const nvCtl = nv.installing ? `<span class="pill warn">${esc({ python: "PYTHON", moteur: "PYTORCH", modules: "MODULES", "modèle": "MODEL", essai: "TEST" }[nv.step] || "…")} ${nv.pct}%</span>`
        : nv.installed ? pill(true, "INSTALLED", "")
        : btn("nvInstall", `${nv.error ? "Retry" : "Install"} (${String(nv.sizeGb).replace(".", ".")} GB)`, "download");
      const nvSub = nv.error ? `Failed: ${esc(nv.error)}` : nv.installing ? `One-time download, from the official sources${nv.detail ? " · " + esc(nv.detail) : ""}.`
        : nv.installed ? `${esc(nv.credit)}.${nv.queue ? ` ${nv.queue} line${nv.queue > 1 ? "s" : ""} being prepared (game closed, graphics card free).` : ""}`
        : "One voice engine for Iris and all the control towers, on your graphics card, offline once installed. In the meantime: Windows voice.";
      const sysV = (nv.voiceList || []).find((x) => x.id === S("voice.system", "systeme")), sysName = sysV ? sysV.name : "System";
      return `<h2>Voice</h2>
        ${row("Helm's voice", "Natural: Iris and eleven controllers, on this PC. Windows: the Windows synthetic voice. Mute: nothing is spoken.", seg("voice.mode"))}
        ${natural ? row(`Natural voice · ${esc(nv.label)}`, nvSub, nvCtl, "st") + phrasesRow() : ""}
        ${row("Test", "", `${btn("testVoice", "Hear Iris", "play")}${natural && nv.installed ? btn("nvVoices", "The other voices", "broadcast", "ghost") : ""}`)}
        ${natural ? row("Leave the graphics card to the game", "While Star Citizen is running, Helm stops generating voices and doesn't start the local AI: 3 to 5 GB of video memory given back to the game. Iris says her pre-recorded lines, the rest is shown on screen. All voice commands still work.", sw("voice.jeuLibre")) : ""}
        <h3 class="set-sub">Volume and effects</h3>
        ${row("Iris volume", "Also in the SOUND window (right column).", rng("voice.volume", 5, 100, Math.round(S("voice.volume", 0.7) * 100), 100))}
        ${mode === "off" ? "" : row("Station volume", "The controllers, over the radio.", rng("voice.radioVol", 0, 100, Math.round(S("voice.radioVol", 0.7) * 100), 100))}
        ${row("Reverb", "0 = dry voice, like in an earpiece.", rng("voice.reverbAmt", 0, 100, S("voice.reverbAmt", 12)))}
        ${row("“Onboard AI” effect", "Radio filter and a slight metallic echo on Iris's voice (more robotic).", sw("voice.radio"))}
        <h3 class="set-sub">System voice</h3>
        ${row("PC and controller alerts", mode === "win" ? "A different Windows voice from Iris's, preceded by a chime." : "Temperatures, memory, missing controller: not Iris but a separate voice, preceded by a chime. It speaks even when the assistant is off.", `${natural ? val("sysVoice", sysName) : ""}${btn("hearSys", "Listen", "play", "ghost")}`)}
        ${natural && nv.installed ? sayAsRows() : ""}`;
    }
    case "iris": {
      const [b, ai, stt, moi] = await Promise.all([H.as.brain(true), H.ai.status(), H.stt.status(), H.moi.status()]);
      const sttTxt = stt.installing ? `Installing (${stt.pct}%).` : stt.error ? `Failed: ${esc(stt.error)}` : stt.ready ? (stt.gpu ? "Whisper transcribes what you say on the graphics card, on this PC (about 1.5 GB of video memory)." : "Whisper transcribes what you say on the processor, on this PC (about 3 s per sentence).") : stt.installed ? "Installed, starting…" : `Installs by itself (${stt.sizeMb} MB, once). In the meantime, Windows speech recognition takes over.`;
      const sttCtl = stt.installing ? `<span class="pill warn">${stt.pct}%</span>` : stt.ready && stt.canGpu ? `${pill(true, "ACTIVE", "")}${btn("sttInstall", "Speed up (700 MB)", "download", "ghost")}` : stt.ready ? pill(true, "ACTIVE", "") : stt.installed ? pill(false, "", "STOPPED") : stt.error ? btn("sttInstall", "Retry", "refresh") : `<span class="pill warn">AUTO INSTALL</span>`;
      const nm = S("assistant.name", "Iris");
      const STEP = { moteur: "ENGINE", "décompression": "UNPACKING", "démarrage": "START-UP", "modèle": "MISTRAL", essai: "TEST" };
      const aiTxt = ai.installing ? `Installing${ai.detail ? " · " + esc(ai.detail) : ""}. You can keep using Helm.`
        : ai.error ? `Failed: ${esc(ai.error)}. Start the installation again: it picks up where it stopped.`
        : b.online && b.model ? `Mistral runs on this PC (${esc(b.model)}). Nothing leaves the machine.`
        : ai.runtime ? "Engine installed, model missing or starting up."
        : `Not installed yet: she uses her written lines. One-time download of about ${ai.sizeGb} GB.`;
      const aiCtl = ai.installing ? `<span class="pill warn">${esc(STEP[ai.step] || "…")} ${ai.pct}%</span>`
        : b.online && b.model ? pill(true, "ACTIVE", "")
        : btn("aiInstall", ai.error || ai.runtime ? "Resume" : `Install (${ai.sizeGb} GB)`, "download");
      const active = S("assistant.enabled", true) !== false, seule = active && perdue(), on = active && !seule, ear = S("modules.ear") !== false, brainOn = b.loin || S("modules.ai") !== false, ou = S("assistant.iaOu", "pc");
      return `<h2>Assistant</h2>
        ${row("Turn on the assistant", "Off: no more remarks or questions. Her alerts move to the top of the screen (Alerts tab).", sw("assistant.enabled"))}
        ${seule ? row("Her slot is empty", "Iris is not here. You have to go and get her, then connect her.", btn("irisPlace", "SEE THE COORDINATES", "pin")) : ""}
        ${!on ? rappelRows() : `
        ${ear ? moiRows(moi) + loinRows() + bruitRows() : ""}
        ${row("Test", "", `${btn("irisHello", "Make her talk", "play")}${btn("irisAsk", "A question", "bubble", "ghost")}`)}
        ${row("In her bubble", "Her eye, or her portrait: nineteen faces, from the giggles to cold anger. When a station answers, its controller takes her place.", seg("assistant.bulle"))}
        ${row("Her subtitles", "When off, her bubble no longer opens when she speaks. Her questions, the stations, and an answer she can't say out loud still show. The ones on the game's screen are set separately: Star Citizen, OVER THE GAME.", sw("assistant.sousTitres", true))}
        <h3 class="set-sub">Her personality</h3>
        ${row("Temperament", "Elegant: caring and teasing. Feisty: ironic, touchy, fond of you deep down. Military: curt and by the book. Neglected or offended, she sulks.", seg("assistant.temper"))}
        ${nm === "Iris" ? row("A little game", "Iris is hiding a little game: a letter to decipher, and choices to make. It really changes how she behaves with you, little by little: we're talking dozens of hours of play. Wary at first, she may end up trusting you. Or not.", btn("confZero", "START FROM SCRATCH", "trash", "ghost")) : ""}
        ${row("Chattiness", "How often she makes remarks and asks questions on her own.", seg("assistant.chatter"))}
        ${row("Mute her voice: joystick button", S("assistant.mutePad") ? `${esc(S("assistant.mutePad").name)} · button ${S("assistant.mutePad").button + 1}. One press mutes her, another brings her voice back.` : `She still obeys, and her answers are shown on screen. By voice: “${esc(nm)}, mute your voice”, “${esc(nm)}, unmute your voice”, “${esc(nm)}, stay quiet for ten minutes”.`, `${btn("mutePad", "Set", "target")}${S("assistant.mutePad") ? btn("mutePadClear", "Remove", "close", "ghost") : ""}`, "st")}
        <h3 class="set-sub">You</h3>
        ${row("She calls you", "", val("irisCall", S("assistant.callMe", "captain")))}
        ${row("You are", "So that she words her lines for you.", seg("user.gender"))}
        ${row("Your in-game handle", "She uses it now and then instead of “" + esc(S("assistant.callMe", "captain")) + "”. Empty: the one the game sends.", val("irisPseudo", S("assistant.pseudo", ""), esc(myPseudo() || "—")))}
        ${myPseudo() ? row(`Pronunciation of ${esc(myPseudo())}`, "Write it the way it sounds in English (“Ded spy-er”…): the voice will say it that way, the screen keeps the real spelling.", `${val("irisPseudoSay", S("assistant.pseudoSay", ""), "As written")}${btn("hearPseudo", "Listen", "play", "ghost")}`) : ""}
        ${histoireRows(nm, brainOn && b.online && !!b.model, !!ai.runtime || (b.online && !!b.model))}
        ${rappelRows()}
        <h3 class="set-sub">She listens to you</h3>
        ${row("Understand your voice (Whisper)", ear ? sttTxt : "Off: you talk to her and answer by touch only.", `${ear ? sttCtl : ""}${sw("modules.ear", true)}`, "st")}
        ${!ear ? "" : `
        ${row("Always listening", `Say “${esc(nm)}” to talk to her without touching the screen (“${esc(nm)}, when do we get there?”). Without her name, no command is sent. ${ou === "pc" ? "Everything is transcribed on this PC then forgotten; nothing is recorded or sent." : "Everything is transcribed on this PC, and nothing is recorded."} Green dot next to her eye = she's listening.`, sw("assistant.wake"))}
        ${row("Mic", "The one the assistant listens to (your headset, for example).", val("irisMic", S("assistant.micLabel", "") || "Windows default microphone"))}
        ${row("Can she hear you?", "Speak: the bar moves. Then say her name. Your last sentence is only shown here, it is never recorded.", `<div class="ear-diag"><i class="ear-bar"><i></i></i><small class="ear-txt">…</small></div>`)}
            ${row("Keep the conversation going", "Seconds after her answer during which you can talk to her without saying her name again (0 = never). A command always needs her name.", rng("assistant.followSec", 0, 20, S("assistant.followSec", 8)))}
        ${row("Answer her questions by voice", "After a question, she listens for your answer for a few seconds. You can always answer by touch.", sw("assistant.voiceAnswers"))}
        ${S("modules.discord") === false ? "" : row("Mute your Discord mic", "While you're talking to her, then restored.", sw("assistant.muteDiscord", true))}
        ${row("Fast listening in game", stt.fast ? (stt.fastOn ? "On: the game is running, she listens to you on the processor (the graphics card stays with the game)." : "Ready: it takes over as soon as Star Citizen starts.") : "In game, the graphics card is saturated and she took up to 20 s to hear you. This lightweight engine runs on the processor, in under a second.", stt.fast ? pill(true, stt.fastOn ? "IN GAME" : "READY", "") : stt.installing ? `<span class="pill warn">${stt.pct}%</span>` : btn("sttFast", "Install (195 MB)", "download"), "st")}`}
        <h3 class="set-sub">She answers you freely</h3>
        ${await corpsIA({ b, val, sw, seg, ici: row("Local AI (Mistral)", brainOn ? aiTxt : "Off: she obeys just the same. When she has no answer to a question, she says so.", `${brainOn ? aiCtl : ""}${sw("modules.ai", true)}`, "st")
          + (brainOn && b.online && b.models.length > 1 ? row("Model", "", val("irisModel", b.model)) : "") })}
        ${brainOn || ou === "ligne" ? row("Understand a badly worded command", `Phrase not recognized: the AI picks at most one command from the allowed list (never ejection or self-destruct).${ou === "pc" ? " In game, an unknown command doesn't wait for it: she tells you right away." : ""}`, sw("assistant.aiCommands", true)) : ""}
        <h3 class="set-sub">Control towers</h3>
        ${row("Station requests", "“" + esc(nm) + ", request landing” or “request takeoff”: the request goes to the game (one sentence = one command), then Iris and the controller talk over the radio. Also with the Station button in Helm.", sw("assistant.voiceCommands"))}
        ${atcRows()}`}`;
    }
    case "alertes": return alertRows();
    case "phrases": return phrasesBody();
    case "tablette": return corpsTablette(val, sw);
    case "surjeu": return corpsSurJeu(val, sw, rng, seg);
    case "clips": return corpsClips(val, sw, seg);
    case "tete": {
      htInfo = await H.ht.status();
      const i = htInfo, on = !!S("headtrack.enabled"), src = S("headtrack.source", "clip");
      const curves = S("headtrack.curves", {}) || {}, axes = Object.keys(curves), gain = S("headtrack.gain", {}) || {};
      const c = S("headtrack.clip", {}) || {};
      const AX = { yaw: "yaw", pitch: "pitch", roll: "roll", x: "side", y: "up", z: "avant" };
      const inv = (k) => `<label class="ht-inv"><span>${AX[k]}</span>${sw("headtrack.invert." + k)}</label>`;
      return `<h2>Head tracking</h2>
        ${row("Turn on built-in tracking", "Helm tracks your head with the camera and passes it to the game. A camera can only be used by one program at a time.", sw("headtrack.enabled"))}
        <div class="ht-live"><canvas class="ht-prev" width="384" height="288"></canvas><canvas class="ht-head" width="288" height="288"></canvas>
          <div class="ht-side"><div class="ht-st"></div><div class="ht-vals"></div>
            <div class="ht-btns">${btn("htCenter", "Center", "target")}${btn("htRetry", "Reopen the camera", "refresh", "ghost")}</div></div></div>
        ${row("Output to the game", htOut(i, on), pill(on && i.writer === "ready" && !!i.npclient && !i.demo, i.game ? "GAME CONNECTED" : "READY", i.demo ? "DEMO" : on ? "UNAVAILABLE" : "STOPPED"), "st")}
        <h3 class="set-sub">Camera and clip</h3>
        ${row("Camera", "", val("htCamera", S("headtrack.cameraLabel", ""), "Automatic"))}
        ${src === "clip" ? row("Brightness threshold", "In the preview, the 3 LEDs must be circled in green. Red spots: raise the threshold. An LED is missing: lower it.", val("htThreshold", String(S("headtrack.threshold", 128)))) +
          row("Clip measurements (mm)", `Top LED: ${c.ty} up, ${c.tz} back · Bottom LED: ${c.by} down, ${c.bz} back (from the middle LED)`, val("htClip", "Edit"), "st") : ""}
        ${row("Camera field of view", "Diagonal. It mainly sets how large your movements are.", val("htFov", S("headtrack.fov", 56) + "°"))}
        <h3 class="set-sub">Sensitivity and smoothing</h3>
        ${row("Smoothing", "0 = raw and very responsive; higher = steadier, slightly less responsive.", rng("headtrack.smoothLvl", 0, 100, S("headtrack.smoothLvl", { off: 0, faible: 25, moyen: 50, fort: 80 }[S("headtrack.smooth", "moyen")] ?? 50)))}
        ${axes.length ? row("Sensitivity", `Your curves (${axes.map((a) => AX[a] || a).join(", ")}). For example, 10° of yaw → ${Math.round(HT.curveValue("yaw", 10))}° in game.`, btn("htSimple", "Simple setting", "refresh", "ghost"), "st")
          : row("Sensitivity: yaw, pitch, roll", "Degrees in game for one degree of head movement.", `${val("htGain_yaw", "×" + (gain.yaw ?? 3))}${val("htGain_pitch", "×" + (gain.pitch ?? 2.5))}${val("htGain_roll", "×" + (gain.roll ?? 1))}`)}
        <h3 class="set-sub">Movements</h3>
        ${row("Movements used", "Turn off a movement you don't want to see in game.", `<div class="ht-invs">${["yaw", "pitch", "roll", "x", "y", "z"].map((k) => `<label class="ht-inv"><span>${AX[k]}</span>${sw("headtrack.axes." + k, true)}</label>`).join("")}</div>`)}
        ${row("Invert a movement", "If a movement goes the wrong way in game.", `<div class="ht-invs">${["yaw", "pitch", "roll", "x", "y", "z"].map(inv).join("")}</div>`)}
        <h3 class="set-sub">Recenter the view</h3>
        ${row("Center: joystick button", S("headtrack.centerPad") ? `${esc(S("headtrack.centerPad").name)} · button ${S("headtrack.centerPad").button + 1}` : "Tap Set once, then you have 12 seconds to press the button on your joystick.", `${btn("htPad", "Set", "target")}${S("headtrack.centerPad") ? btn("htPadClear", "Remove", "close", "ghost") : ""}`, "st")}
        ${row("Center: keyboard key", "", val("htCenterKey", S("headtrack.centerKey")))}`;
    }
    case "spotify":
    {
      const i = sp.info || {}, on = LIENS.spotify.relie();
      const st = { connected: "CONNECTED", wait: "WAITING", error: "ERROR", config: "TO CONNECT", off: "NOT CONNECTED" }[i.status] || "NOT CONNECTED";
      return `<h2>Spotify</h2>
        ${row("Status", esc(on ? (i.user ? "Account: " + i.user.name + (i.detail ? " · " + i.detail : "") : "Connected") : i.detail || ""), `<span class="pill ${on ? "ok" : i.status === "error" ? "bad" : "warn"}">${st}</span>`, "st")}
        ${spApp ? "" : row("Spotify isn't installed", "Helm can't find it on this PC. Install it from its official page.", btn("spStore", "Microsoft Store", "app"))}
        ${row("Open Spotify with Helm", "Helm finds the app on this PC and opens it minimized. If it's already open, Helm leaves it alone.", sw("spotify.autoLaunch", true))}
        ${row("Lower the music on your side when needed", "When Iris or a station speaks, and in combat. It then goes back to your volume. If you change it yourself in the meantime, Helm leaves it alone.", sw("spotify.baisse", true))}
        ${S("spotify.baisse", true) ? row("On your side, it drops to this % of your volume", "30: it keeps a little under a third of its level.", rng("spotify.baisseNiv", 5, 90, Math.round(S("spotify.baisseNiv", 0.3) * 100), 100)) : ""}
        <h3 class="set-sub" data-open="${on ? 0 : 1}" data-badge="${on ? "DONE" : LIENS.spotify.faites().filter(Boolean).length + "/4 STEPS"}" data-badge-cls="${on ? "ok" : "warn"}">Connect your Spotify account</h3>
        ${LIENS.spotify.etapes()}
        ${radioRows()}`;
    }
    case "discord":
    {
      const v = store.voice || {}, on = LIENS.discord.relie();
      const ext = await extRows(on);
      return `<h2>Discord</h2>
        ${row("Status", esc(on ? (v.channel ? "Channel: " + v.channel.name : "Connected, not in a voice channel") : v.detail || ""), pill(on, "CONNECTED", v.status === "config" ? "TO CONNECT" : v.status === "auth" ? "WAITING" : "NOT CONNECTED"), "st")}
        <h3 class="set-sub" data-open="${on ? 0 : 1}" data-badge="${on ? "DONE" : LIENS.discord.faites().filter(Boolean).length + "/4 STEPS"}" data-badge-cls="${on ? "ok" : "warn"}">Connect Discord</h3>
        ${LIENS.discord.etapes()}
        ${ext}
        <h3 class="set-sub">Discord shortcuts (optional)</h3>
        ${row("Go Live: same shortcut as in Discord", "Discord offers no other way to start it.", val("dcLive", S("discord.goLiveKey"), "Not set"))}
        ${row("Clip: same shortcut as in Discord", `By voice: “${esc(S("assistant.name") || "Iris")}, clip”.`, val("dcClip", S("discord.clipKey"), "Not set"))}
        ${row("Mic", "", val("dcMute", S("discord.muteKey"), "e.g. ctrl+shift+m"))}
        ${row("Sound (deafen)", "", val("dcDeaf", S("discord.deafKey"), "e.g. ctrl+shift+d"))}`;
    }
    case "profil": {
      const info = store.info, demo = !!info.demo;
      return `<h2>Helm</h2>
        ${row("Version", `Helm ${esc(info.version)}${demo ? " · demo" : ""}${info.packaged ? "" : " · development"}`, btn("versionVoir", "Check", "refresh", "ghost"), "st")}
        ${row("Look for a new version at startup", "Helm reads the list of its versions on GitHub, and offers you the new one. It never installs anything by itself.", sw("maj.helm", true))}
        ${info.packaged ? "" : row("Demo mode", demo ? "On: built-in fake game, simulator, no keys sent, separate settings and stock." : "Try Helm and the assistant without the game: built-in fake game, no keys sent. Helm restarts.", demo ? `${pill(true, "DEMO", "")}${btn("demoOff", "Leave the demo", "stop")}` : btn("demoOn", "Turn on", "play", "ghost"))}
        ${row("Help", "What each screen does, how to talk to Iris, and what to do when something doesn't work. It opens in your browser. The HELM logo, top left, does the same.", btn("aide", "Open help", "bubble"))}
        ${row("Getting started", "Helm's first pages: the game, the buttons, the MAP, power.", btn("tuto", "Replay", "flightready", "ghost"))}
        ${await donneesRows()}
        <h3 class="set-sub">Your settings</h3>
        ${row("Export", "A file for a friend: without your secrets, or anything specific to this PC.", btn("export", "Export", "download", "ghost"))}
        ${row("Import", "Replaces your settings (your secrets, modules, mic and paths are kept).", btn("import", "Import", "upload", "ghost"))}
        ${row("Data folder", esc(info.userData), btn("openData", "Open", "app", "ghost"), "st")}
        <h3 class="set-sub">Diagnostic report</h3>
        ${row("A problem with Helm?", RAP.etat.enCours ? "Recording. Play as usual, then stop it. It stops by itself after an hour." : "Stuttering, heating up, or something not right? Start the recording and play: Helm notes the state of the PC, your hardware and your settings, and tells you what to do. It shows you the list of what it reads first. Nothing is sent.", RAP.etat.enCours ? btn("rapStop", "Stop", "stop") : btn("rapGo", "Start", "gauge"))}
        ${RAP.etat.dernier ? row("Last report", new Date(RAP.etat.dernier).toLocaleString(EN ? "en-GB" : "en-GB", { dateStyle: "long", timeStyle: "short" }), btn("rapVoir", "Open", "app", "ghost") + btn("rapGarde", "Save", "download", "ghost"), "st") : ""}
        <h3 class="set-sub" data-open="1">Logs</h3>
        ${row("Helm logs", "In case of trouble: every error is noted there, with the time. The most recent one is called helm.log. Never your passwords, or what you say.", btn("openLogs", "Open logs", "app"))}
        <h3 class="set-sub">Helm</h3>
        ${row("Reload the interface", "If a screen doesn't display properly.", btn("reload", "Reload", "refresh", "ghost"))}
        ${row("Quit Helm", "", btn("quit", "Exit", "quit", "danger"))}`;
    }
  }
  return "";
}

// Blocs repliables : chaque intertitre devient une carte qui se déplie au doigt. Fermées par défaut ;
// celles que tu ouvres le restent tant que Helm tourne. Un intertitre peut porter data-open="1" (ouverte
// d'office, ex. liaison pas encore faite) et data-badge (voyant de l'en-tête). Restent écrits : l'état et les
// erreurs (lignes « st »), les étapes de liaison pas encore faites (lignes « step »).
const NOFOLD = new Set(["phrases"]);
const foldState = new Map();
const foldKey = (t) => sec + ":" + t.replace(/\s*\(\d+\)\s*$/, "");
function fold(panel) {
  let card = null;
  for (const el of [...panel.children]) {
    if (el.matches("h3.set-sub")) {
      const title = el.textContent.trim(), key = foldKey(title);
      card = document.createElement("section");
      card.className = "set-fold" + ((foldState.has(key) ? foldState.get(key) : el.dataset.open === "1") ? " open" : "");
      card.dataset.fold = key;
      if (el.dataset.badge) { card.dataset.badge = el.dataset.badge; card.dataset.badgeCls = el.dataset.badgeCls || ""; }
      card.innerHTML = `<button class="set-fold-h" data-fold-h><b>${esc(title)}</b><span class="grow"></span><span class="set-fold-s"></span>${icon("chevron")}</button><div class="set-fold-b"><div class="set-fold-in"></div></div>`;
      el.replaceWith(card);
    } else if (card) card.querySelector(".set-fold-in").appendChild(el);
  }
  panel.querySelectorAll(".set-fold").forEach((c) => {
    if (!c.querySelector(".set-fold-in > *")) return c.remove();
    const s = c.querySelector(".set-fold-s"), p = c.querySelector(".set-fold-in .pill");
    if (c.dataset.badge) s.innerHTML = `<span class="pill ${esc(c.dataset.badgeCls)}">${esc(c.dataset.badge)}</span>`;
    else if (p) s.appendChild(p.cloneNode(true));
  });
}

// La liaison avec le jeu bouge (essais de connexion compris) : seules ses lignes changent. Tout redessiner faisait
// perdre l'appui en cours.
function drawLien() {
  if (sec !== "jeu" || !visible) return;
  const e = q(".set-etat"), c = q(".set-cmds"); if (!e || !c) return;
  const texte = (r, t) => setHtml(r.querySelector(".set-l"), `<b>${r.querySelector(".set-l b").textContent}</b>${t ? `<small>${t}</small>` : ""}`);
  texte(e, esc(store.status.detail || "")); texte(c, cmdsJeu());
  for (const p of [e.querySelector(".pill"), e.closest(".set-fold").querySelector(".set-fold-s .pill")]) if (p) p.outerHTML = etatJeu();
}

// À gauche les entrées, en haut du panneau les onglets de celle qu'on regarde
let onglets = "";
function menu() {
  const n = entree(), l = SECTIONS[n].l.filter(la);
  dernier.set(n, sec);
  root.querySelectorAll(".set-nav [data-n]").forEach((b, i) => { b.classList.toggle("on", i === n); b.hidden = !SECTIONS[i].l.some(la); });
  setText(q(".set-nav .set-iris span"), S("assistant.name") || "Iris");
  const k = l.length > 1 ? l.map((x) => x.id).join() : "", el = q(".set-tabs");
  q(".set-cote").classList.toggle("multi", !!k);
  if (k !== onglets) { onglets = k; el.innerHTML = k ? l.map((x) => `<button data-sec="${x.id}"><span>${x.label}</span></button>`).join("") : ""; el.hidden = !k; }
  for (const b of el.children) b.classList.toggle("on", b.dataset.sec === sec);
}
function vaA(id) {
  if (id === "touches") return bus.emit("go", { id: "touches", manual: true });
  if (id !== sec) q(".set-panel").scrollTop = 0;
  sec = id; draw();
}

let demande = 0, dessine = 0;
async function draw() {
  menu();
  const panel = q(".set-panel"), ici = sec, n = ++demande, html = await body();
  if (sec !== ici || n < dessine) return; // rubrique quittée, ou réponse plus ancienne que ce qui est affiché
  dessine = n;
  panel.innerHTML = html;
  panel.classList.toggle("terse", !S("display.explain"));
  if (!NOFOLD.has(sec)) fold(panel);
  panel.querySelectorAll("[data-sw]").forEach((el) => {
    const p = el.dataset.sw;
    toggle(el, el.dataset.def ? S(p, true) !== false : !!S(p), async (on) => {
      await setSetting(p, on);
      if (p.startsWith("hud.") && on) exempleHud(p);
      if (p === "display.windowed" || p === "display.noFocus") toast("Takes effect the next time Helm starts", "");
      if (REDRAW.has(p)) draw();
    });
  });
  panel.querySelectorAll("[data-rng]").forEach((el) => {
    const out = el.nextElementSibling;
    el.addEventListener("input", () => { out.textContent = el.value; });
    el.addEventListener("change", async () => {
      await setSetting(el.dataset.rng, Number(el.value) / Number(el.dataset.div || 1));
      if (el.dataset.rng.startsWith("hud.")) { exempleNotes(); essaiApproche(); essaiCap(); essaiOeil(); }
      if (el.dataset.rng === "voice.reverbAmt") sayNeural("Voice setting.");
    });
  });
  panel.querySelectorAll("[data-seg]").forEach((el) => {
    const p = el.dataset.seg;
    segmented(el, SEGS[p].map(([id, label]) => ({ id, label })), S(p), async (v) => {
      // Voix naturelle choisie : son module revient s'il avait été décoché à l'installation
      if (p === "voice.mode" && v === "neural" && S("modules.voice") === false) await setSetting("modules.voice", true);
      if (p === "voice.mode" && v === "neural" && nvInfo && !nvInfo.installed && !nvInfo.installing) toast("Install the natural voice first (button below)", "warn");
      await setSetting(p, v);
      if (p.startsWith("hud.")) exempleHud(p);
      if (REDRAW.has(p)) draw();
    });
  });
  if (sec === "surjeu") brancheSurJeu(panel);
  if (sec === "tete" && !htRaf) htRaf = requestAnimationFrame(htLoop);
  if (sec === "iris" && !earTimer) { earTimer = setInterval(earLoop, 150); earLoop(); }
}

async function htGain(axis, name) {
  const g = S("headtrack.gain", {}) || {};
  const r = await numpad({ title: `Sensitivity: ${name} (×)`, value: g[axis] ?? 1, decimals: 1, min: 0.1, max: 10, presets: [1, 2, 2.5, 3, 4] });
  if (r) await setSetting("headtrack.gain", { ...g, [axis]: r.value });
}

async function combo(title, path, cur) {
  const v = await keyboard({ title, value: cur || "", placeholder: "e.g. ctrl+alt+shift+f11", ico: "keyboard", suggest: (x) => ["ctrl+alt+shift+f11", "ctrl+alt+shift+f12", "ctrl+shift+m", "ctrl+shift+d", "f13", "f14"].filter((s) => s.startsWith(x.toLowerCase())) });
  if (v == null) return false;
  if (v === "") { await setSetting(path, ""); return true; }
  const r = await H.keys.check(v);
  if (!r.ok) { toast(r.msg, "warn"); return false; }
  await setSetting(path, v.toLowerCase());
  toast("Shortcut: " + r.label, "ok");
  return true;
}

const ACTS = {
  ...ACTES_TAB, ...ACTES_HUD, ...ACTES_CLIPS, ...ACTES_IA,
  clToucheGarde() { return combo("Save a clip: which key?", "clips.toucheGarde", S("clips.toucheGarde")); },
  clToucheRec() { return combo("Record, stop: which key?", "clips.toucheRec", S("clips.toucheRec")); },
  boot: () => { demarrage({ seul: true }); },
  veilleVoir: () => { VE.ouvre(); },
  async veilleFichier() { const r = await H.veille.choisir(); if (r && r.ok) { toast("That's your screensaver now", "ok"); draw(); } else if (r && !r.canceled) toast(r.msg || "Unreadable file", "warn"); },
  radadaAides() { choisitAides(() => draw()); },
  async veilleScenes() {
    const l = Object.entries(await VE.scenes());
    sheet({ title: "The scenes", ico: "app", size: "lg", onClose: () => draw(), body: (el, close) => {
      el.innerHTML = `<div class="vs-choix">${l.map(([k, s]) => row(esc(s.nom), esc(s.dit), `<button class="btn small ghost" data-voir="${k}">${icon("play")}<span>View</span></button><i class="sw" data-s="${k}"></i>`)).join("")}</div>`;
      const sans = new Set(S("veille.sans", []));
      for (const n of el.querySelectorAll("[data-s]")) {
        const met = toggle(n, !sans.has(n.dataset.s), async (oui) => {
          if (!oui && sans.size >= l.length - 1) { met(true); return toast("Keep at least one scene, or choose “Nothing”", "warn"); }
          sans[oui ? "delete" : "add"](n.dataset.s); await setSetting("veille.sans", [...sans]);
        });
      }
      onTap(el, "[data-voir]", (b) => { close(true); VE.ouvre(b.dataset.voir); });
    } });
  },
  async passphrase() { const v = await keyboard({ title: "Game passphrase", placeholder: "As shown in the game", ico: "keyboard", max: 200 }); if (v) { await H.settings.setSecret("passphrase", v); toast("Passphrase saved (encrypted)", "ok"); } },
  async address() { const v = await keyboard({ title: "Telemetry address", value: S("game.address"), ico: "link" }); if (v && /^[\w.-]+:\d+$/.test(v)) await setSetting("game.address", v); else if (v) toast("Expected format: host:port", "warn"); },
  tuto() { tutoriel(); },
  images60() { guide60().catch((e) => console.error("[60 images]", e)); },
  async teleDiag() {
    if (diagRes && diagRes.busy) return;
    diagRes = { busy: true, steps: diagRes && diagRes.steps };
    draw();
    try { diagRes = await H.telemetry.diag(); } catch (e) { diagRes = { steps: [{ ok: false, label: "Test", detail: e.message }] }; }
    draw();
  },
  async teleUsePort() { if (diagRes && diagRes.found) { await setSetting("game.address", diagRes.found); toast("Address changed: " + diagRes.found, "ok"); diagRes = null; draw(); } },
  async refreshActions() {
    const r = (await H.telemetry.refreshActions().catch((e) => ({ reason: e.message }))) || {};
    toast(r.ok ? `${r.count} commands received from the game` : `The game didn't give its list: ${r.reason || "no answer"}`, r.ok ? "ok" : "warn");
  },
  async display() {
    const ds = await H.app.displays();
    const v = await choose({ title: "Helm's screen", items: [{ id: "auto", label: "Automatic", sub: "Secondary touchscreen, otherwise the smallest one", icon: "app" }, ...ds.map((d) => ({ id: String(d.id), label: d.label, sub: `${d.w}×${d.h}${d.primary ? " · main" : ""}${d.touch ? " · touch" : ""}${d.current ? " · current" : ""}`, icon: d.touch ? "hand" : "app" }))], value: String(S("display.target", "auto")) });
    if (v) { await setSetting("display.target", v); toast("Takes effect the next time Helm starts", ""); }
  },
  theme() {
    sheet({ title: "Your theme", ico: "app", size: "lg", body: (el, close) => {
      const cur = S("display.theme", "helm");
      el.innerHTML = `<div class="th-grid">${Object.entries(THEMES).map(([id, t]) => `<button class="th-c${id === cur ? " on" : ""}" data-id="${id}"><span class="th-v"><i></i><i></i><i></i></span><b>${esc(t.nom)}</b><small>${esc(t.dit)}</small></button>`).join("")}</div>`;
      for (const b of el.querySelectorAll(".th-c")) {
        for (const [k, v] of Object.entries(variables(b.dataset.id))) b.style.setProperty(k, v);
        const a = THEMES[b.dataset.id].acc; if (a) b.style.setProperty("--th", a.join(", "));
      }
      onTap(el, ".th-c", async (b) => { await setSetting("display.theme", b.dataset.id); close(true); draw(); });
    } });
  },
  async idleSec() { const r = await numpad({ title: "Idle delay (seconds)", value: S("nav.idleSec"), min: 5, max: 600, presets: [10, 20, 30, 60] }); if (r) await setSetting("nav.idleSec", Math.round(r.value)); },
  testVoice() { speak("Helm online. Landing gear down, ground detection active.", { force: true }); },
  async nvInstall() {
    if (!(await confirmHold({ title: "Install the natural voice?", ico: "download", label: "Hold to install", danger: false,
      text: "One-time download of about 5.4 GB (7.5 GB on disk, in Helm's folder): Python (official package, nuget.org, 14 MB), PyTorch for your graphics card (pytorch.org, 2.6 GB), the voice modules (pypi.org, 0.2 GB) and the Qwen3-TTS model (Hugging Face, 2.5 GB). After that everything works offline; the old Piper voice is deleted." }))) return;
    toast("Downloading the natural voice: follow the progress here", "");
    const r = await H.nv.install();
    nvInfo = r;
    if (r.installed) { await setSetting("voice.mode", "neural"); speak("Ship voice online. Hello, commander.", { force: true }); toast("Natural voice installed", "ok"); }
    else toast("Installation failed: " + (r.error || "erreur"), "warn");
  },
  async sttFast() {
    if (!(await confirmHold({ title: "Install fast listening?", ico: "download", label: "Hold to install", danger: false,
      text: "One-time download: the whisper.cpp engine for processors (GitHub, about 5 MB) and the “small” model (Hugging Face, 190 MB). Used only while Star Citizen is running; everything stays on this PC." }))) return;
    await H.stt.installFast();
  },
  async sttInstall() {
    if (!(await confirmHold({ title: "Install Whisper?", ico: "download", label: "Hold to install", danger: false,
      text: "One-time download: the whisper.cpp engine (GitHub; 700 MB for the NVIDIA graphics card version, otherwise 9 MB) and the large-v3-turbo model (Hugging Face, 547 MB, if missing). Your voice is then transcribed on this PC, offline." }))) return;
    await H.stt.install();
    draw();
  },
  async aiInstall() {
    if (!(await confirmHold({ title: "Install the local AI?", ico: "download", label: "Hold to install", danger: false,
      text: "One-time download of about 9.5 GB: the Ollama engine (GitHub, 1.7 GB), the Mistral NeMo model (ollama.com, 7 GB) and Whisper to understand your voice (0.5 GB). Everything stays in Helm's folder and runs on this PC, offline from then on." }))) return;
    await H.ai.install();
    toast("Local AI installation started: follow the progress here", "");
    draw();
  },
  async nvVoices() {
    const list = (nvInfo && nvInfo.voiceList) || await H.nv.voices().catch(() => []);
    const id = await choose({ title: "Listen to a voice", ico: "play", items: list.map((v) => ({ id: v.id, label: v.name, sub: v.role, icon: v.id === "iris" ? "heart" : "broadcast" })) });
    if (!id) return;
    const v = list.find((x) => x.id === id), f = v && v.g === "f";
    hearVoice(id, id === "iris" ? "Hello, captain. All systems are green, I'm right here with you." : id === "systeme" ? "System alert. Controller missing." : `Charlie Delta four, this is ${f ? "station control" : "station control"}. You are cleared to land, follow the guide lights.`);
  },
  async sysVoice() {
    const list = (nvInfo && nvInfo.voiceList) || await H.nv.voices().catch(() => []);
    const items = list.map((v) => ({ id: v.id, label: v.id === "systeme" ? v.name + " (recommended)" : v.name, sub: v.id === "systeme" ? "Neutral voice, made for Helm, used by nobody else" : v.role, icon: v.id === "systeme" ? "chip" : v.id === "iris" ? "heart" : "broadcast" }));
    items.sort((a, b) => (b.id === "systeme") - (a.id === "systeme"));
    const id = await choose({ title: "System alert voice", ico: "alert", value: S("voice.system", "systeme"), items });
    if (!id) return;
    await setSetting("voice.system", id);
    speakSystem("System voice active.", { force: true });
  },
  hearSys() { speakSystem("System alert. Graphics card temperature is high.", { force: true }); },
  async irisCall() { const v = await keyboard({ title: "She calls you…", value: S("assistant.callMe"), max: 30, suggest: (x) => ["captain", "commander", "pilot", "sweetheart"].filter((s) => s.startsWith(x.toLowerCase())) }); if (v) await setSetting("assistant.callMe", v.trim()); },
  async irisPseudoSay() {
    const ps = myPseudo();
    const v = await keyboard({ title: `Pronunciation of ${ps}`, value: S("assistant.pseudoSay", "") || ps, placeholder: "The way it sounds in English", max: 60, ico: "bubble" });
    if (v == null) return;
    await setSetting("assistant.pseudoSay", v === ps ? "" : String(v).trim());
    ACTS.hearPseudo();
  },
  hearPseudo() { const ps = myPseudo(); if (ps) hearVoice("iris", `Copy that, ${ps}. I'm right here with you.`); },
  async sayAdd() {
    const w = await keyboard({ title: "Word the voice mispronounces", placeholder: "The way it's written (station name, ship name…)", max: 60, ico: "bubble" });
    if (!w) return;
    const say = await keyboard({ title: `How do you say “${w}”?`, value: w, placeholder: "The way it sounds in English", max: 120, ico: "bubble" });
    if (!say || say === w) return;
    const list = (S("voice.sayAs", []) || []).filter((x) => x.w.toLowerCase() !== w.toLowerCase());
    await setSetting("voice.sayAs", [...list, { w: String(w).trim(), say: String(say).trim() }].slice(-100));
    hearVoice("iris", w);
  },
  async moiApprendre() { await apprendre(); },
  async forceVoix() { await forceVoix(); },
  async histoire() { await ouvreHistoire(); },
  histoireVoix() { HIST.voixSeules().then((v) => v && toast(`${v.faites} of ${v.sur} lines have their voice`, v.faites >= v.sur ? "ok" : "warn")); },
  async histoireOublie() { if (await confirmHold({ title: "Delete your story?", text: "Your answers and what she made of them are deleted from this PC.", ico: "trash" })) { await HIST.effacer(); toast("Story deleted", "ok"); } },
  async confZero() { if (await confirmHold({ title: "Start from scratch with Iris?", text: "The letter becomes unreadable again, and you'll be able to open it all over again. Your choices and her trust are erased. She keeps her flight memories. This is what scares her the most.", ico: "trash" })) { const i = window.HelmApp && window.HelmApp.iris; if (i) await i.deZero(); } },
  async moiOublier() { if (await confirmHold({ title: "Forget my voice?", text: "The voiceprint is deleted from this PC, and Iris obeys every voice again.", ico: "trash" })) { await H.moi.oublie(); toast("Voice forgotten", "ok"); } },
  async rapAdd() {
    const l = rappels(), v = await choose({ title: "Remind me to…", ico: "check", items: [...PROPOSES.filter((x) => !l.includes(x)).map((x) => ({ id: x, label: x.replace(/^./, (c) => c.toUpperCase()), icon: "check" })), { id: "*", label: "Something else…", sub: "Type it, starting with a verb", icon: "keyboard" }] });
    if (!v) return;
    const t = v === "*" ? await keyboard({ title: "Remind me to…", placeholder: "plug in the headset", max: 60, ico: "check" }) : v;
    if (t && t.trim()) await setSetting("session.rappels", [...l.filter((x) => x !== minus(t.trim())), minus(t.trim())].slice(0, 6));
  },
  async mutePad() {
    const r = await choisirBouton("Mute her voice: which button?");
    if (!r) return;
    await setSetting("assistant.mutePad", r);
    toast(`Mute or unmute her voice: ${r.name}, button ${r.button + 1}`, "ok");
  },
  async mutePadClear() { await setSetting("assistant.mutePad", null); },
  async phAction() { const v = await phChoisir(phAction); if (v) phAction = v; },
  async phTexte() { const t = await phSaisir(phTexte); if (t != null) phTexte = minus(t.trim()); },
  async phMic() { const t = await phEntendre("dicter"); if (t) phTexte = minus(t); },
  async phEssai() { const t = await phEntendre("essai"); if (t) phEssai = { t, r: comprend(t, true) }; },
  async phAdd() {
    if (!phAction || !phTexte) return;
    if (await phGarder(phTexte, phAction)) { toast(`“${phTexte}” added`, "ok"); phTexte = ""; }
  },
  async irisPseudo() { const v = await keyboard({ title: "Your in-game handle", value: S("assistant.pseudo", ""), max: 32, ico: "people" }); if (v != null) await setSetting("assistant.pseudo", String(v).trim()); },
  async irisModel() {
    const b = await H.as.brain(true);
    const v = await choose({ title: "Local AI model", items: b.models.map((m) => ({ id: m.name, label: m.name, sub: m.sizeGb ? m.sizeGb + " GB" : "", icon: "chip" })), value: b.model });
    if (v) await setSetting("assistant.model", v);
  },
  irisPlace() { emplacement(); },
  irisHello() { const i = window.HelmApp && window.HelmApp.iris; if (i) i.event("hello"); },
  irisAsk() { const i = window.HelmApp && window.HelmApp.iris; if (i) i.ask(); },
  // ---- suivi de la tête intégré
  async htCamera() {
    let list = [];
    try { list = await HT.cameras(); } catch {}
    const v = await choose({ title: "Tracking camera", ico: "head", value: S("headtrack.camera", ""), empty: "No camera detected",
      items: [{ id: "", label: "Automatic", sub: "the camera from your profile, otherwise the first one", icon: "app" }, ...list.map((c) => ({ id: c.id, label: c.label, icon: "eye" }))] });
    if (v == null) return;
    await setSetting("headtrack.camera", v);
    await setSetting("headtrack.cameraLabel", v ? (list.find((c) => c.id === v) || {}).label || "" : "");
  },
  async holoShields() { const v = await choose({ title: "Shields of the ship in 3D", ico: "shields", value: S("holo.shields", "coque"), items: BOUCLIERS.map(([id, label]) => ({ id, label })) }); if (v) await setSetting("holo.shields", v); },
  async htThreshold() { const r = await numpad({ title: "Brightness threshold (1 to 254)", value: S("headtrack.threshold", 128), min: 1, max: 254, presets: [17, 60, 128, 200] }); if (r) await setSetting("headtrack.threshold", Math.round(r.value)); },
  async htFov() { const r = await numpad({ title: "Diagonal field of view (degrees)", value: S("headtrack.fov", 56), min: 20, max: 150, presets: [56, 60, 75, 90] }); if (r) await setSetting("headtrack.fov", r.value); },
  async htClip() {
    const c = S("headtrack.clip", {}) || {};
    const k = await choose({ title: "Clip measurements", ico: "head", items: [
      { id: "ty", label: "Top LED: height", sub: c.ty + " mm" }, { id: "tz", label: "Top LED: distance back", sub: c.tz + " mm" },
      { id: "by", label: "Bottom LED: height", sub: c.by + " mm" }, { id: "bz", label: "Bottom LED: distance back", sub: c.bz + " mm" }] });
    if (!k) return;
    const r = await numpad({ title: "Distance in mm from the middle LED", value: c[k], min: 0, max: 300 });
    if (r) await setSetting("headtrack.clip", { ...c, [k]: r.value });
  },
  async htSimple() { await setSetting("headtrack.curves", {}); await setSetting("headtrack.imported", ""); toast("Simple sensitivity (multipliers)", "ok"); },
  async htGain_yaw() { return htGain("yaw", "yaw"); },
  async htGain_pitch() { return htGain("pitch", "pitch"); },
  async htGain_roll() { return htGain("roll", "roll"); },
  async htCenter() { const r = await H.ht.center(); toast(r && r.ok === false ? r.msg || "Failed" : "Head centered", r && r.ok === false ? "warn" : "ok"); },
  htRetry() { if (!S("headtrack.enabled")) return toast("Built-in tracking is not on", "warn"); HT.retryNow(); },
  async htPad() {
    const r = await choisirBouton("Center: which button?");
    if (!r) return;
    await setSetting("headtrack.centerPad", r);
    toast(`Center: ${r.name}, button ${r.button + 1}`, "ok");
    draw();
  },
  async htPadClear() { await setSetting("headtrack.centerPad", null); draw(); },
  async demoOn() { await switchDemo(true); },
  async demoOff() { await switchDemo(false); },
  // Micro de l'assistante : celui de ton casque, au choix (par défaut : celui de Windows)
  async extGo() { await EXT.bascule(); },
  async cableSite() { await H.externe.site(); toast("VB-CABLE page opened in your browser", "ok"); },
  async cableOut() {
    let list = [];
    try { list = await EXT.outputs(); } catch {}
    const items = [{ id: "", label: "Automatic detection", sub: "the first virtual cable found", icon: "broadcast" }, ...list.map((m) => ({ id: m.id, label: m.label, icon: "broadcast" }))];
    const v = await choose({ title: "Virtual audio cable", items, value: S("externe.out", ""), ico: "broadcast" });
    if (v == null) return;
    await setSetting("externe.outLabel", v ? (list.find((m) => m.id === v) || {}).label || "" : "");
    await setSetting("externe.out", v);
  },
  async irisMic() {
    let list = [];
    try { list = await microphones(); } catch {}
    const items = [{ id: "", label: "Windows default microphone", sub: "follows the Windows setting", icon: "mic" }, ...list.map((m) => ({ id: m.id, label: m.label, icon: "mic" }))];
    const v = await choose({ title: "Assistant's mic", items, value: S("assistant.mic", ""), ico: "mic" });
    if (v == null) return;
    await setSetting("assistant.micLabel", v ? (list.find((m) => m.id === v) || {}).label || "" : "");
    // La force de ta voix ne vaut que pour le micro qui l'a mesurée
    if (v !== S("assistant.mic", "") && S("assistant.force", 0) > 0) { await setSetting("assistant.proche", false); await setSetting("assistant.force", 0); }
    await setSetting("assistant.mic", v);
    toast("Mic: " + (S("assistant.micLabel", "") || "the Windows one"), "ok");
    draw();
  },
  async htCenterKey() { await combo("“Center the view” key", "headtrack.centerKey", S("headtrack.centerKey")); },
  async enGet() { phInfo = { ...phInfo, travail: "recherche" }; draw(); if (S("modules.phrases") === false) await setSetting("modules.phrases", true); phInfo = await H.enreg.installer(); draw(); if (!phInfo.travail) toast(phInfo.detail || `${nbF(phInfo.n)} lines on this PC`, phInfo.detail ? "warn" : "ok"); },
  async enCheck() { phInfo = await H.enreg.verifier(); draw(); if (phInfo.detail) toast(phInfo.detail, "warn"); else if (!phInfo.nouveau) toast("This is the latest pack", "ok"); },
  async enDel() { await setSetting("modules.phrases", false); phInfo = await H.enreg.retirer(); draw(); toast("Lines removed: Iris generates them herself", "ok"); },

  async raPlay() { const r = await window.HelmApp.iris.radio.maintenant(); if (r.ok === false) toast(r.msg, "warn"); },
  async langue() { const r = await H.app.langue(document.documentElement.lang === "en" ? "fr" : "en").catch(() => null); if (!r || !r.ok) toast((r && r.msg) || "The language could not be changed", "warn"); },
  async spStore() { const r = await H.spotify.store(); if (r && r.ok) toast(r.demo ? "Demo: the Microsoft Store isn't opened" : "Spotify page opened in the Microsoft Store", "ok"); else toast((r && r.msg) || "Couldn't open it", "warn"); },
  dcMute() { return combo("Discord mute shortcut", "discord.muteKey", S("discord.muteKey")); },
  dcDeaf() { return combo("Discord deafen shortcut", "discord.deafKey", S("discord.deafKey")); },
  dcLive() { return combo("Discord Go Live shortcut", "discord.goLiveKey", S("discord.goLiveKey")); },
  dcClip() { return combo("Discord clip shortcut", "discord.clipKey", S("discord.clipKey")); },
  async export() { const r = await H.settings.exportProfile(); if (r && r.ok) toast("Settings exported", "ok"); },
  async import() {
    if (!(await confirmHold({ title: "Import settings?", text: "Your current settings will be replaced (your secrets, modules, mic and paths are kept).", label: "Hold to import", danger: false }))) return;
    const r = await H.settings.importProfile();
    if (r && r.ok) toast("Settings imported", "ok"); else if (r && !r.canceled) toast(r.msg || "File rejected", "warn");
  },
  ...Object.fromEntries(Object.entries(ACTES).map(([k, f]) => [k, () => f(draw)])),
  patchVoir() { bus.emit("patch-voir"); },
  versionVoir() { import("./version.js").then((m) => m.verifieVersion()); },
  donneesMaj() { H.donnees.maj(); toast("Helm is fetching the game data again", "ok"); },
  openData() { H.app.openData(); },
  openLogs() { H.app.openLogs(); },
  aide() { aide("bienvenue"); },
  reload() { H.app.reload(); },
  quit: () => quitter(),
  async rapGo() { if (!(await RAP.previens())) return; await RAP.demarre(); toast("Recording started. You can play", "ok"); },
  rapStop: () => RAP.arrete(),
  async rapVoir() { const r = await RAP.ouvre(); if (r && !r.ok) toast(r.msg || "Report not found", "warn"); },
  async rapGarde() { const r = await RAP.enregistre(); if (r && r.ok) toast("Report saved", "ok"); else if (r && !r.canceled) toast(r.msg || "Could not save it", "warn"); },
};

// Résumé de LICENCE.txt (à la racine du code). Les adresses sont dans main/index.js (SITES)
const SOURCES = [["uex", "uexcorp.space", "Prices and shops"], ["api", "api.star-citizen.wiki", "Blueprints, items and places"], ["wiki", "starcitizen.tools", "Texts, CC BY-SA 4.0 license"], ["fleetyards", "fleetyards.net", "3D ships, CRAFTING recipes, and backup for the wiki"]];
function legal() {
  sheet({ title: "Legal notice", ico: "locks", size: "md", cls: "legal", body: (el) => {
    el.innerHTML = `<p><b>Helm ${esc(store.info.version || "")} · © 2026 Deadspyer. All rights reserved.</b></p>
      <p>Developed thanks to Claude, Anthropic's AI.</p>
      <p>Helm's code may not be copied or reused without its author's permission. Authorized developers have a secret passphrase.</p>
      <p>Free, independent and unofficial project, neither approved nor supported by Roberts Space Industries or Cloud Imperium Games. Star Citizen and its data belong to them.<br><span lang="en">This is an unofficial Star Citizen fan site, not affiliated with the Cloud Imperium group of companies. All content on this site not authored by its host or users are property of their respective owners. © 2012-2026 Cloud Imperium Rights LLC and Cloud Imperium Rights Ltd.</span></p>
      <p>The radio and Iris's story are fan fiction.<br><span lang="en">This is a work of fan fiction. All characters, places, events, ships, and ship designs, and other content originating from Star Citizen, Squadron 42, or other content produced or created by its publishers or developers, are the property of Cloud Imperium Rights LLC and Cloud Imperium Rights Limited.</span></p>
      <p><b>Your hardware.</b> An AI running alongside the game puts load and heat on the graphics card, the processor and the memory. Follow the recommended configurations, and keep an eye on temperatures. Helm is provided as is: within the limits permitted by law, its author is not liable for a failure, hardware damage or data loss, in particular if these configurations are not followed.</p>
      <p>Thanks to those who share their data. Tap a name to open its site.</p>
      <div class="legal-sites">${SOURCES.map(([k, n, q]) => `<button data-site="${k}"><b>${n}</b><small>${q}</small></button>`).join("")}<button data-site="rsi"><b>Star Citizen</b><small>The game's official site</small></button></div>
      <p><button class="legal-contact legal-fy" data-site="fleetyards" lang="en"><img src="images/fleetyards-icon-128.png" width="32" height="32" alt="">Ship data, images and 3D models from FleetYards.net</button></p>
      <p>Scan signatures: cryon.rocks. Fracturing: based on Regolith Co.</p>
      <p>Spotify titles, covers and logo: property of Spotify AB and their rights holders. Spotify doesn't publish Helm.</p>
      <p>ChatGPT, Mistral, Claude and OpenRouter belong to OpenAI, Mistral AI, Anthropic and OpenRouter. None of them publishes or endorses Helm. Linking your account to Iris is a choice, paid and at your own risk.</p>
      <p>A question, a problem: Helm's Discord server.${store.info.contact ? ` <button class="legal-contact" data-site="contact">Open Discord</button>` : ""}</p>
      <p class="dim">Full text and library licenses: LICENCE.txt, in Helm's folder.</p>
      <button class="legal-wiki" aria-label="Helm wiki, for developers">${icon("planet")}</button>`;
    onTap(el, "[data-site]", async (b) => { const r = await H.app.site(b.dataset.site); if (!r || !r.ok) toast("The site won't open", "warn"); });
    tap(el.querySelector(".legal-wiki"), async () => { const r = await H.app.wiki(); toast(r && r.ok ? "Wiki opened in the browser" : (r && r.msg) || "Wiki not found", r && r.ok ? "ok" : "warn"); });
  } });
}

function mount(el) {
  root = el;
  el.innerHTML = `<div class="sp-body set-grid"><nav class="set-nav card">${SECTIONS.map((s, i) => `<button data-n="${i}"${s.nom ? ` class="set-iris"` : ""}>${icon(s.icon)}<span>${s.label}</span>${icon("chevron", "chev")}</button>`).join("")}<button class="set-legal">Legal notice</button></nav>
    <div class="set-cote"><div class="set-tabs seg" hidden></div><div class="set-panel card scroll"></div></div></div>`;
  onTap(q(".set-nav"), "[data-n]", (b) => { const n = Number(b.dataset.n), l = SECTIONS[n].l.filter(la), d = dernier.get(n); vaA(l.some((x) => x.id === d) ? d : l[0].id); });
  onTap(q(".set-tabs"), "[data-sec]", (b) => vaA(b.dataset.sec));
  tap(q(".set-legal"), legal);
  onTap(q(".set-panel"), "[data-fold-h]", (b) => {
    const c = b.closest(".set-fold"), on = !c.classList.contains("open");
    c.classList.toggle("open", on);
    foldState.set(c.dataset.fold, on);
    if (on) setTimeout(() => c.scrollIntoView({ block: "nearest", behavior: "smooth" }), 280);
  });
  onTap(q(".set-panel"), "[data-a]", async (b) => {
    const a = b.dataset.a;
    const f = ACTS[a] || (a.startsWith("atcsys:") ? () => atcSystem(a.slice(7)) : null) || (a.startsWith("hearst:") ? () => hearStation(a.slice(7)) : null)
        || phUne(a)
        || (a.startsWith("tabRetire:") ? () => retireTablette(a.slice(10)) : null)
        || (a.startsWith("eq:") ? () => fiche(a.slice(3)) : null)
        || (a.startsWith("clVoir:") ? () => voirClip(a.slice(7)) : null)
        || (a.startsWith("sayHear:") ? () => { const x = (S("voice.sayAs", []) || [])[+a.slice(8)]; if (x) hearVoice("iris", x.w); } : null)
        || (a.startsWith("rapDel:") ? () => setSetting("session.rappels", rappels().filter((_, i) => i !== +a.slice(7))) : null)
        || (a.startsWith("sayDel:") ? () => setSetting("voice.sayAs", (S("voice.sayAs", []) || []).filter((_, i) => i !== +a.slice(7))) : null);
    if (f) { await f(); draw(); }
  });
  // Les états (connexion, Discord) se rafraîchissent pendant que la rubrique est affichée
  let lastDc = "";
  if (H.donnees) H.donnees.onEtat(() => { if (sec === "profil" && visible) draw(); });
  bus.on("status", drawLien);
  bus.on("actions", drawLien);
  // Progression de l'installation de la voix naturelle (par paliers de 5 %)
  let lastNv = "";
  H.nv.onStatus((s) => {
    nvInfo = { ...s, voiceList: nvInfo && nvInfo.voiceList };
    const k = [s.installed, s.installing, s.step, Math.floor(s.pct / 5), s.error].join("|");
    if (k !== lastNv) { lastNv = k; if (sec === "voix" && visible) draw(); }
  });
  // Progression de l'IA locale (par paliers de 2 %)
  let lastAi = "";
  H.ai.onStatus((s) => {
    const k = [s.ready, s.installing, s.step, Math.floor(s.pct / 2), s.error].join("|");
    if (k !== lastAi) { lastAi = k; if (sec === "iris" && visible) draw(); }
  });
  initIA(() => { if (sec === "iris" && visible) draw(); });
  let lastHi = "";
  bus.on("histoire", (e) => { const k = [e.ecrite, e.n, e.aRefaire, e.attend, e.voix && e.voix.faites, e.cours && e.cours.etape + Math.floor((e.cours.fait / Math.max(1, e.cours.sur)) * 20)].join("|"); if (k !== lastHi) { lastHi = k; if (sec === "iris" && visible) draw(); } });
  let lastStt = "";
  H.stt.onStatus((s) => {
    const k = [s.ready, s.installing, s.step, Math.floor(s.pct / 5), s.error].join("|");
    if (k !== lastStt) { lastStt = k; if (sec === "iris" && visible) draw(); }
  });
  H.enreg.status().then((r) => { phInfo = r; if (sec === "voix" && visible) draw(); });
  H.enreg.onStatus((r) => { phInfo = r; if (sec === "voix" && visible) draw(); });
  H.radio.status().then((r) => { raInfo = r; if (sec === "spotify" && visible) draw(); });
  H.radio.onStatus((r) => { raInfo = r; if (sec === "spotify" && visible) draw(); });
  const spVoir = () => H.spotify.installed().then((v) => { if (v === spApp) return; spApp = v; if (sec === "spotify" && visible) draw(); }).catch(() => {});
  spVoir(); setInterval(() => { if (visible && sec === "spotify") spVoir(); }, 5000); // installé entre-temps : la ligne disparaît
  bus.on("rapport", () => { if (sec === "profil" && visible) draw(); });
bus.on("spotify.lien", () => { if (sec === "spotify" && visible) draw(); });
  bus.on("discord", (v) => { const k = v ? v.status + v.detail : ""; if (k !== lastDc) { lastDc = k; if (sec === "discord" && visible) draw(); } });
  bus.on("tablette", () => { if (sec === "tablette" && visible) draw(); });
  for (const k of ["clips", "clips-liste"]) bus.on(k, () => { if (sec === "clips" && visible) draw(); });
  let extOn = EXT.etat.on; bus.on("externe", (e) => { const change = e.on !== extOn; extOn = e.on; if (visible && (sec === "discord" || (change && sec === "iris"))) draw(); });
  let lastHt = "";
  H.ht.onStatus((s) => {
    htInfo = s;
    const k = [s.enabled, s.writer, s.npclient, s.game, s.keyed, s.error].join("|");
    if (k !== lastHt) { lastHt = k; if (sec === "tete" && visible) draw(); }
  });
}

let visible = false;
export default {
  id: "reglages",
  mount,
  show({ view } = {}) { visible = true; if (MES.proposee.t) { phTexte = minus(MES.proposee.t); phAction = ""; MES.proposee.t = ""; } if (view && view !== "touches" && SECTIONS.some((s) => s.l.some((x) => x.id === view))) sec = view; if (!SECTIONS[entree()].l.some((x) => x.id === sec && la(x))) sec = "jeu"; draw(); },
  hide() { visible = false; },
  frame() {},
};
