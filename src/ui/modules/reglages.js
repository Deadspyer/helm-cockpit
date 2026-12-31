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
  { label: "Star Citizen", icon: "rocket", l: [{ id: "jeu", label: "JEU" }, { id: "touches", label: "TOUCHES" }, { id: "surjeu", label: "PAR-DESSUS LE JEU" }, { id: "clips", label: "CLIPS" }] },
  { label: "Iris", icon: "heart", nom: true, l: [{ id: "iris", label: "ASSISTANTE" }, { id: "voix", label: "VOIX" }, { id: "alertes", label: "ALERTES" }, { id: "phrases", label: "MES PHRASES" }] },
  { label: "Suivi de la tête", icon: "head", l: [{ id: "tete", mod: "head" }] },
  { label: "Mes applications", icon: "grid", l: [{ id: "discord", label: "DISCORD", mod: "discord" }, { id: "spotify", label: "SPOTIFY", mod: "spotify" }] },
  { label: "Écran et démarrage", icon: "app", l: [{ id: "ecran" }] },
  { label: "Tablette et téléphone", icon: "hand", l: [{ id: "tablette", mod: "tablette" }] },
  { label: "Helm", icon: "cog", l: [{ id: "profil" }] },
];
const la = (x) => !x.mod || S("modules." + x.mod) !== false; // module gardé à l'installation
const entree = () => SECTIONS.findIndex((s) => s.l.some((x) => x.id === sec));
const dernier = new Map(); // entrée → la rubrique qu'on y regardait

let root, sec = "jeu", nvInfo = null, htInfo = {}, diagRes = null, spApp = true, raInfo = {}, phInfo = {};

// État de la sortie vers le jeu du suivi intégré, en clair
function htOut(i, on) {
  if (i.demo) return "Démo : la position n'est envoyée à aucun jeu.";
  if (!on) return "Suivi intégré arrêté.";
  if (!i.npclient) return "Pilote TrackIR non déclaré au jeu : Helm n'a pas pu écrire son emplacement dans le registre (réinstalle Helm).";
  if (i.error) return "Erreur : " + esc(i.error);
  if (i.writer !== "ready") return "Démarrage…";
  return i.game ? `${esc(i.gameName)} lit ta position${i.keyed ? "" : " (jeu sans clé connue)"}.` : "Prête : le jeu la lira dès qu'il démarre.";
}

// Aperçu de la caméra et valeurs en direct (seulement quand la rubrique est affichée)
let htRaf = 0;
const HT_ST = { off: ["", "ARRÊTÉ"], starting: ["warn", "DÉMARRAGE"], lost: ["warn", "RECHERCHE"], live: ["ok", "EN DIRECT"], error: ["bad", "ERREUR"] };
function htLoop() {
  htRaf = 0;
  const cv = root && q(".ht-prev");
  if (sec !== "tete" || !visible || !cv) return;
  HT.drawPreview(cv);
  const hv = q(".ht-head");
  if (hv) HT.drawHead(hv);
  const s = HT.state, p = s.pose || {}, [lvl, lbl] = s.paused && s.status === "live" ? ["warn", "EN PAUSE"] : HT_ST[s.status] || ["", s.status];
  const f = (v, u) => (v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(u === "°" ? 0 : 1) + u);
  setHtml(q(".ht-st"), `<span class="pill ${lvl}">${lbl}</span><small>${esc(s.msg || (s.status === "live" ? `${s.camera} · ${s.fps} i/s` : ""))}</small>`);
  setHtml(q(".ht-vals"), `<div class="kv"><span>Lacet</span><b>${f(p.yaw, "°")}</b></div><div class="kv"><span>Tangage</span><b>${f(p.pitch, "°")}</b></div><div class="kv"><span>Roulis</span><b>${f(p.roll, "°")}</b></div>`
    + `<div class="kv"><span>Côté · haut · avant</span><b>${f(p.x, "")} · ${f(p.y, "")} · ${f(p.z, "")} cm</b></div>${S("headtrack.source", "clip") === "clip" ? `<div class="kv"><span>LED vues</span><b>${s.points} / 3</b></div>` : ""}`);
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
  if (!earState().on) s = S("assistant.wake", true) ? "Whisper n'est pas prêt : la reconnaissance de Windows écoute à sa place (micro par défaut de Windows)." : "Écoute permanente coupée.";
  else if (d.heard && now - d.at < 90000) s = `« ${d.heard} » → ${d.moi === "non" ? "une autre voix que la tienne" : d.moi === "panne" ? "ta voix n'a pas pu être vérifiée" : d.moi === "doute" ? "pas sûre que ce soit toi" : d.forHer ? "pour elle" : `pas pour elle (commence par « ${nm} »)`}`;
  else if (d.err && now - d.errAt < 30000 && !/vide|bruit|taille/.test(d.err)) s = "Problème : " + d.err;
  else s = `Elle écoute. Dis « ${nm} » pour l'appeler.`;
  if (txt.textContent !== s) txt.textContent = s;
}

// ------------------------------------------------------------------ briques de formulaire
// Tours de contrôle : ton choisi par système (les systèmes visités apparaissent ici, classés automatiquement)
const ATC_KIND = { uee: "UEE : administratif", pirate: "Sans loi : pirate", libre: "Indépendant : industriel" };
function atcRows() {
  const seen = mem.get("atc.seen", {}) || {}, own = S("atc.systems", {}) || {}, names = Object.keys(seen).sort();
  if (!names.length) return row("Tours de contrôle", "Le ton des stations dépend du système : UEE (administratif), sans loi (Pyro, pirate), indépendant (Nyx, industriel). Les systèmes visités apparaîtront ici, et tu pourras changer leur ton.", "", "st") + stationRows();
  return `<h3 class="set-sub2">Ton des tours par système</h3>` + names.map((n) => row(esc(n), own[n] ? "Choisi par toi" : "Automatique (" + esc(seen[n].how || "") + ")", val("atcsys:" + esc(n), ATC_KIND[own[n] || seen[n].kind] || "—"), "st")).join("") + stationRows();
}
// Stations déjà rencontrées : la voix et le contrôleur qu'elles gardent (base de Helm, mémoire « atc.stations »)
function stationRows() {
  const all = mem.get("atc.stations", {}) || {}, names = Object.keys(all).filter((n) => n !== "Contrôle").sort((a, b) => (all[b].at || 0) - (all[a].at || 0));
  if (!names.length) return "";
  if (!voiceNames) { voiceNames = []; H.nv.voices().then((l) => { voiceNames = l || []; if (sec === "iris" && visible) draw(); }).catch(() => {}); }
  const vn = (id) => voiceNames.find((v) => v.id === id);
  return `<h3 class="set-sub2">Stations connues (${names.length})</h3>` + names.slice(0, 16).map((n) => { const s = all[n], v = vn(s.voice);
    return row(esc(n), `${esc(s.sys || "")}${s.sys ? " · " : ""}contrôleur ${esc(s.agent || "")} · voix ${esc(v ? v.name.toLowerCase() : s.voice)}`, btn("hearst:" + esc(n), "Écouter", "play", "ghost"), "st"); }).join("");
}
// Ton pseudo : celui réglé, sinon celui que le jeu envoie
const myPseudo = () => String(S("assistant.pseudo", "") || (store.frame && store.frame.actor && store.frame.actor.state && store.frame.actor.state.player_name) || "").trim();
// Tes prononciations : un nom que la voix dit mal → comment le dire
function sayAsRows() {
  const list = S("voice.sayAs", []) || [];
  return `<h3 class="set-sub">Prononciations${list.length ? ` (${list.length})` : ""}</h3>` +
    list.map((x, i) => row(esc(x.w), `dit « ${esc(x.say)} »`, `${btn("sayHear:" + i, "Écouter", "play", "ghost")}${btn("sayDel:" + i, "Retirer", "trash", "ghost")}`, "st")).join("") +
    row("Ajouter un mot", "Un nom que la voix dit mal (station, vaisseau, pseudo d'un ami…) : écris-le, puis écris comment le dire, à la française. Ta prononciation passe avant celle de Helm.", btn("sayAdd", "Ajouter", "plus"));
}
// L'histoire de ton personnage : l'IA locale sert à l'écrire. Coupée, l'histoire reste gardée, et la ligne le dit
function histoireRows(nm, ia, installee) {
  const e = HIST.etat(), v = e.voix, manque = v && !e.cours && !e.aRefaire ? v.sur - v.faites : 0;
  if (!ia) return row("L'histoire de ton personnage", e.ecrite ? `Ton histoire est gardée, et ${esc(nm)} s'en sert toujours. Rallume l'IA locale, plus bas, pour la changer.` : installee ? "Pour l'écrire, il faut l'IA locale : elle s'allume plus bas." : "Disponible une fois l'IA locale installée, plus bas.", e.ecrite ? btn("histoireOublie", "Effacer", "trash", "ghost") : pill(false, "", installee ? "IA COUPÉE" : "IA PAS INSTALLÉE"), "st");
  return row("L'histoire de ton personnage", e.cours ? (e.cours.etape === "voix" ? `${esc(nm)} enregistre la voix de ses phrases : ${e.cours.fait} sur ${e.cours.sur}. Laisse le jeu fermé.` : `${esc(nm)} la lit en ce moment.`) : e.attend ? `${esc(nm)} s'y mettra toute seule quand tu fermeras le jeu.` : manque > 0 ? `${esc(nm)} la connaît. Il manque la voix de ${manque} de ses ${v.sur} phrases : jeu fermé, elle les enregistre, et s'en sert ensuite même IA locale éteinte.` : e.aRefaire ? "Tu as changé son tempérament ou « Tu es » : valide ton histoire à nouveau pour qu'elle y refasse allusion en vol." : e.ecrite ? `${esc(nm)} la connaît${e.n ? `, et elle y fait allusion quand le vol est calme${v && !manque ? ", même IA locale éteinte : ses phrases sont enregistrées" : ""}.` + " Une phrase te déplaît : « " + esc(nm) + ", ne dis plus ça »" : ""}.` : `D'où tu viens, ton ancien métier, ce que tu cherches : ${esc(nm)} s'en sert quand vous parlez, et y fait allusion en vol. À valider de préférence jeu fermé. Tout reste sur ce PC.`,
    `${e.cours ? `<span class="pill warn">${Math.round((e.cours.fait / Math.max(1, e.cours.sur)) * 100)} %</span>` : e.attend ? `<span class="pill warn">EN ATTENTE</span>` : e.aRefaire ? pill(false, "", "À REFAIRE") : manque > 0 && !store.gameUp ? btn("histoireVoix", "Enregistrer", "mic", "ghost") : ""}${btn("histoire", e.ecrite ? "Modifier" : "Écrire le lore de mon personnage", "heart", e.ecrite ? "ghost" : "")}`, "st")
    + (e.ecrite && S("modules.externe") !== false && S("modules.discord") !== false ? row("Y faire allusion devant tes équipiers", `Quand ${esc(nm)} parle dans ton salon Discord. Coupé : ton histoire reste entre vous, et si tu lui en parles pendant que le salon est ouvert, elle répond que ce n'est pas le moment.${HIST.secret() ? ` <b class="warn">EXTERNE est ouvert : elle garde ton histoire pour elle, même si tu lui poses la question.</b>` : ""}`, sw("assistant.histoireDiscord"), HIST.secret() ? "st" : "") : "");
}
// Ce qu'Iris te rappelle quand tu fermes le jeu (core/rappels.js)
function rappelRows() {
  const l = rappels(), nm = esc(S("assistant.name", "Iris"));
  return `<h3 class="set-sub">Avant de partir${l.length ? ` (${l.length})` : ""}</h3>` +
    l.map((x, i) => row(esc(x.replace(/^./, (c) => c.toUpperCase())), "", btn("rapDel:" + i, "Retirer", "trash", "ghost"), "st")).join("") +
    row("Me le rappeler quand je ferme le jeu", `Brancher ton casque, éteindre une lampe… ${nm} le dit une fois, et c'est écrit dans le bilan de la session. Le clip de suivi de tête s'ajoute tout seul s'il a servi.`, btn("rapAdd", "Ajouter", "plus"));
}
let voiceNames = null;
async function hearStation(n) {
  const s = (mem.get("atc.stations", {}) || {})[n];
  if (s) hearVoice(s.voice, `Charlie Delta quatre, ici ${s.agent}, contrôle ${n}. Atterrissage autorisé, suivez le balisage.`);
}
async function atcSystem(name) {
  const own = { ...(S("atc.systems", {}) || {}) }, seen = (mem.get("atc.seen", {}) || {})[name] || {};
  const v = await choose({ title: "Ton des stations · " + name, value: own[name] || "auto", items: [
    { id: "auto", label: "Automatique", sub: "Actuellement : " + (ATC_KIND[seen.kind] || "—"), icon: "app" },
    { id: "uee", label: "UEE", sub: "Administratif, réglementaire, militaire", icon: "shields" },
    { id: "pirate", label: "Sans loi", sub: "Pirates : brut, moqueur ou « pas de questions »", icon: "weapons" },
    { id: "libre", label: "Indépendant", sub: "Industriel, minage, entraide", icon: "mining" },
  ] });
  if (!v) return;
  if (v === "auto") delete own[name]; else own[name] = v;
  await setSetting("atc.systems", own);
}
// Données du jeu : d'où vient chaque liste et de quand elle date (services/donnees.js)
let dn = null;
const quandDit = (at) => { if (!at) return "livrées avec Helm"; const j = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5); return j <= 0 ? "à jour d'aujourd'hui" : j === 1 ? "reprises hier" : `reprises il y a ${j} jours`; };
async function donneesRows() {
  if (!H.donnees) return "";
  dn = await H.donnees.etat();
  const ch = H.jeu && H.jeu.change ? await H.jeu.change() : null;
  const retard = dn.wiki && dn.jeu && dn.jeu.split(".")[0] !== dn.wiki.split(".")[0];
  return `<h3 class="set-sub" data-badge="${dn.encours ? "EN COURS" : ""}" data-badge-cls="warn">Données du jeu</h3>
    ${row("Mettre à jour les données du jeu", dn.encours ? "En cours : " + esc(dn.etape || "") + "…" : "Prix, blueprints, vaisseaux, ressources, minerais… Helm les vérifie à chaque démarrage, puis chaque jour. Rien à réinstaller.", btn("donneesMaj", dn.encours ? "En cours…" : "Mettre à jour", "refresh"), "st")}
    ${ch ? row("Dernière mise à jour du jeu", `De la ${esc(ch.de)} à la ${esc(ch.vers)} : tes touches, tes vaisseaux, les blueprints.`, btn("patchVoir", "Ce qui a changé", "history"), "st") : ""}
    ${retard ? row("Le wiki n'a pas encore suivi", `Le jeu est en ${esc(dn.jeu)}, le wiki Star Citizen en ${esc(dn.wiki)}. Blueprints et minerais suivront tout seuls dès qu'il sera à jour.`, "", "st") : ""}
    ${dn.panne ? row("Le wiki Star Citizen ne répond pas", "FleetYards prend le relais pour les blueprints, les factions et l'énergie des vaisseaux. Le reste garde ses dernières données.", "", "st") : ""}
    ${dn.l.map((x) => row(esc(x.nom), `${esc(x.source)} · ${quandDit(x.at)}${x.version ? " · version " + esc(x.version) : ""}${x.erreur ? " · <b>pas de réponse la dernière fois</b>" : ""}`, "")).join("")}`;
}
const sw = (path, def) => `<i class="sw" data-sw="${path}"${def ? " data-def=\"1\"" : ""}></i>`;
// Les boucliers du vaisseau en 3D (modules/boucliers3d.js)
const BOUCLIERS = [["murs", "Murs"], ["coque", "Coque"], ["barrettes", "Barrettes"], ["bulle", "Bulle"], ["lignes", "Lignes"], ["points", EN ? "Dots" : "Points"], ["facettes", "Facettes"], ["plasma", "Plasma"], ["arcs", "Arcs"]];
const seg = (path) => `<div class="set-seg" data-seg="${path}"></div>`;
// Curseur : div = 100 quand le réglage est une fraction (0 à 1)
const rng = (path, min, max, v, div = 1) => `<span class="set-rng"><input type="range" data-rng="${path}" data-div="${div}" min="${min}" max="${max}" value="${v}"><b class="num">${v}</b></span>`;
const val = (a, text, ph = "—") => `<button class="set-val" data-a="${a}"><span>${text ? esc(text) : `<i>${ph}</i>`}</span>${icon("chevron")}</button>`;
// Liaison avec le jeu : son voyant et la liste des commandes reçues
const etatJeu = () => pill(store.status.state === "connected", "CONNECTÉ", titreJeu(store.status)[1]);
const cmdsJeu = () => (store.actions.available ? `${store.actions.set.size} commandes : Helm n'affiche que les boutons que le jeu accepte.` : esc(store.actions.reason || "Liste pas encore reçue."));


// Réglages qui montrent ou cachent d'autres lignes : la rubrique est redessinée
const REDRAW = new Set(["clips.on", "clips.quoi", "clips.retour", "clips.qualite", "clips.ips", "clips.taille", "clips.format", "enchaine.on", "veille.quoi", "hud.on", "hud.taille", "hud.approche", "hud.approcheTaille", "hud.cap", "hud.capTaille", "hud.oeil", "hud.oeilTaille", "hud.oeilPlaces", "hud.oeilTexte", "tablette.on", "display.boot", "display.bootSound", "display.explain", "voice.mode", "nav.auto", "fleetyards.enabled", "holo.follow", "externe.entend", "voice.approachBeep", "pcAlerts.on", "assistant.enabled", "assistant.maVoix", "assistant.proche", "assistant.bruit", "assistant.iaOu", "ligne.plafond", "ligne.modele", "modules.ear", "modules.ai", "radio.enabled", "spotify.baisse", "takeoff.check", "display.themeShip"]);
const SEGS = {
  ...SEGS_CLIPS,
  ...SEGS_IA,
  "externe.iris": [["eux", "À eux"], ["conv", "À eux ou à moi"], ["tout", "Toujours"]],
  "nav.auto": [["off", "Jamais"], ["idle", "Si inactif"], ["always", "Toujours"]],
  "veille.quoi": [["scenes", "Les scènes"], ["fichier", "Ton fichier"], ["rien", "Rien"]],
  "veille.min": [["5", "5 min"], ["10", "10 min"], ["20", "20 min"], ["30", "30 min"]],
  "voice.mode": [["off", "Muet"], ["neural", "Naturelle"], ["win", "Windows"]],
  "display.scale": [["0.85", "Compacte"], ["1", "Normale"]],
  "user.gender": [["homme", "Un homme"], ["femme", "Une femme"]],
  "assistant.temper": TEMPERS,
  "assistant.maVoixNiveau": [["souple", "Souple"], ["normal", "Normale"], ["strict", "Stricte"]],
  "assistant.procheNiveau": [["souple", "Souple"], ["normal", "Normal"], ["strict", "Strict"]],
  "assistant.bruitNiveau": [["souple", "Souple"], ["normal", "Normal"], ["strict", "Strict"]],
  "assistant.chatter": [["rare", "Rare"], ["normal", "Normale"], ["bavarde", "Bavarde"]],
  "fleetyards.quality": [["lite", "Léger"], ["full", "Détaillé"]],
  "hud.taille": [["0.85", "Petite"], ["1", "Normale"], ["1.25", "Grande"]],
  "hud.approcheTaille": [["0.8", "Petite"], ["1", "Normale"], ["1.3", "Grande"], ["1.7", "Très grande"]],
  "hud.capTaille": [["0.8", "Petite"], ["1", "Normale"], ["1.3", "Grande"], ["1.7", "Très grande"]],
  "hud.oeilTaille": [["0.6", "Petite"], ["1", "Normale"], ["1.6", "Grande"], ["2.4", "Très grande"]],
  "hud.oeilPlaces": [["1", "1"], ["2", "2"], ["3", "3"]],
  "hud.oeilQuand": [["toujours", "Toujours là"], ["parle", "Quand elle parle"]],
  "assistant.bulle": [["oeil", "Son œil"], ["portrait", "Son portrait"]],
  "radio.rythme": [["2-3", "2 ou 3 chansons"], ["4", "4 chansons"], ["6", "6 chansons"], ["10", "10 chansons"]],
  "holo.tilt": [["leger", "Léger"], ["moyen", "Moyen"], ["fort", "Fort"]],
};

// Phrases enregistrées (rubrique Voix) : un pack à part, comme la radio. Une phrase du pack est lue, elle ne coûte rien à la carte graphique
const nbF = (n) => Number(n || 0).toLocaleString("fr-FR");
function phrasesRow() {
  const p = phInfo || {}, la = !!p.installed, mo = (o) => (o ? ` (${Math.round(o / 1048576)} Mo)` : "");
  const quoi = "Iris, les stations et la voix système répondent tout de suite, sans rien demander à la carte graphique. Les noms et les chiffres se fabriquent toujours sur ton PC.";
  const etat = p.travail === "telechargement" ? `Téléchargement : ${p.pct} %` : p.travail === "recherche" ? "Recherche du pack…" : p.detail ? esc(p.detail)
    : la ? `${nbF(p.n)} phrases${mo(p.octets)}. ${p.nouveau ? "Un pack plus récent est en ligne." : quoi}` : "Pas encore sur ce PC. " + quoi;
  return row("Phrases enregistrées", etat, p.travail ? "" : `${!la || p.nouveau ? btn("enGet", la ? "Mettre à jour" : "Télécharger", "download") : btn("enCheck", "Chercher", "refresh", "ghost")}${la ? btn("enDel", "Retirer", "trash", "ghost") : ""}`, "st");
}

// Radio Fréquence Orbite (rubrique Spotify) : ses épisodes viennent avec l'installeur, puis Helm les tient à jour au lancement
function radioRows() {
  if (S("modules.radio") === false) return "";
  const r = raInfo || {}, la = !!r.installed, oui = S("radio.enabled", true);
  const arrive = r.travail === "telechargement" ? `Ils arrivent : ${r.pct} %` : r.detail ? esc(r.detail) + ". Helm réessaie tout seul." : "Helm les télécharge tout seul.";
  return `<h3 class="set-sub" data-badge="${!oui ? "COUPÉE" : la ? r.n + " ÉPISODES" : r.travail === "telechargement" ? r.pct + " %" : "EN ATTENTE"}" data-badge-cls="${la && oui ? "ok" : "warn"}">Radio Fréquence Orbite</h3>
        ${row("Passer la radio entre deux chansons", "À la fin d'une chanson, Helm met Spotify en pause, passe un épisode, puis relance la musique. Aucun épisode ne démarre en combat ni en approche, et celui qui passe déjà baisse. Pour couper un épisode : PASSER, ou « passe la pub ».", sw("radio.enabled", true))}
        ${!la && oui ? row("Les épisodes", arrive, "", "st") : ""}
        ${la && oui ? row("Un passage toutes les", "", seg("radio.rythme"))
          + row("Volume de la radio, chez toi et chez eux", "", rng("radio.volume", 5, 100, Math.round(S("radio.volume", 0.7) * 100), 100))
          + row("Son panneau à l'écran", "Le titre de l'épisode et la touche PASSER. Sans lui, dis « passe la pub ».", sw("radio.panneau", true))
          + row("La lancer au démarrage du vaisseau", "Un épisode, dès que tout est en ligne.", sw("demarrage.radio"))
          + row("Iris réagit", "De temps en temps, elle commente un épisode, ou coupe le son.", sw("radio.iris", true))
          + (r.parties ? row("La radio suit ta partie", "Une arrivée, un saut, un combat, une mort, un atterrissage raté : elle en parle entre deux chansons, une ou deux fois par heure.", sw("radio.partie", true)) : "")
          + row("Aussi hors du jeu", "Sinon, la radio ne passe que quand tu es dans Star Citizen.", sw("radio.horsJeu")) : ""}
        ${la ? row("Écouter un épisode", "Tout de suite. À la voix, avec son nom devant : « mets Fréquence Orbite », « mets une pub », « mets Fernand et Gaspard », « mets une petite histoire ».", btn("raPlay", "Écouter", "play")) : ""}`;
}

// Mes phrases : une action choisie dans la liste, ta phrase à côté, et la liste dessous (table voice_phrases)
let phAction = "", phTexte = "", phEcoute = "", phEssai = null;
const comprend = (t, large) => { const i = window.HelmApp && window.HelmApp.iris; return i && i.comprend ? i.comprend(t, large) : null; };
// Un exemple de phrase encore libre, quand la tienne est déjà prise
const LIBRES = ["au boulot", "à toi de jouer", "on remballe", "la totale", "fais ton numéro"];
const phLibre = () => LIBRES.find((t) => !MES.defaut(t) && !MES.deja(t) && !comprend(t));
function phrasesBody() {
  const o = ORDRE.get(phAction), l = MES.toutes(), coupe = S("assistant.enabled") === false || S("assistant.voiceCommands", true) === false || S("modules.ear") === false;
  const ecoute = (k) => (phEcoute === k ? " listening" : "");
  const parGroupe = GROUPES.map((n, g) => ({ n, l: l.filter((p) => (ORDRE.get(p.action) || { g: -1 }).g === g) })).filter((x) => x.l.length);
  const perdues = l.filter((p) => !ORDRE.has(p.action));
  const ligne = (p) => { const a = ORDRE.get(p.action);
    return `<div class="ph-row"><button class="ph-txt" data-a="phEdit:${p.id}">« ${esc(p.phrase)} »</button>${icon("chevron", "ph-fl")}<button class="ph-act" data-a="phChange:${p.id}">${a ? icon(a.i) : ""}<span>${a ? esc(a.l) : "Action inconnue"}</span></button><button class="btn small ghost ph-del" data-a="phDel:${p.id}" aria-label="Retirer">${icon("trash")}</button></div>`; };
  return `<h2>Mes phrases</h2>
    ${coupe ? `<p class="note warn">Les ordres à la voix sont coupés (onglet Assistante) : tes phrases sont gardées, mais ne font rien.</p>` : ""}
    <div class="ph-add card2">
      <button class="set-val ph-combo" data-a="phAction"><span>${o ? esc(o.l) : "<i>Choisis une action</i>"}</span>${icon("chevronDown")}</button>
      <button class="set-val ph-champ" data-a="phTexte"><span>${phTexte ? `« ${esc(phTexte)} »` : "<i>Ta phrase</i>"}</span>${icon("keyboard")}</button>
      <button class="btn small ghost ph-mic${ecoute("dicter")}" data-a="phMic">${icon("mic")}<span>${phEcoute === "dicter" ? "Parle…" : "Dicter"}</span></button>
      <button class="btn small" data-a="phAdd"${o && phTexte ? "" : " disabled"}>${icon("plus")}<span>Ajouter</span></button>
    </div>
    <div class="ph-info">${o ? `Déjà compris sans rien ajouter : « ${esc(o.ex)} ».` : `Une phrase = une seule action. Pour la lancer, dis « ${esc(S("assistant.name") || "Iris")} » devant.`}</div>
    <div class="ph-essai"><button class="btn small ghost${ecoute("essai")}" data-a="phEssai">${icon("play")}<span>${phEcoute === "essai" ? "Parle…" : "Essayer une phrase"}</span></button>
      <span>${phEssai ? `« ${esc(phEssai.t)} » ${phEssai.r ? `→ <b>${esc(phEssai.r.label)}</b>${phEssai.r.mienne ? " (ta phrase)" : ""}` : "→ <b class=\"non\">aucun ordre</b>"}` : "Helm dit ce qu'elle déclencherait, sans rien envoyer au jeu."}</span></div>
    ${l.length ? parGroupe.map((x) => `<h3 class="set-sub2">${esc(x.n)}</h3>${x.l.map(ligne).join("")}`).join("") + (perdues.length ? `<h3 class="set-sub2">Sans action</h3>${perdues.map(ligne).join("")}` : "") : `<p class="empty ph-vide">Aucune phrase à toi pour l'instant.</p>`}`;
}
async function phChoisir(value) {
  return choose({ title: "Quelle action ?", ico: "chat", search: true, value, items: ORDRES.map((o) => ({ id: o.id, label: o.l, sub: GROUPES[o.g], icon: o.i, mots: o.ex })) });
}
const minus = (t) => t.replace(/^\p{Lu}(?=\p{Ll}|\s)/u, (c) => c.toLowerCase()); // le clavier met une majuscule au début
const phSaisir = (value) => keyboard({ title: "Ta phrase", value, placeholder: "Comme tu la dirais, sans « Iris »", max: 80, ico: "chat" });
// Une phrase dite au micro : Whisper l'écrit, elle n'est ni gardée ni exécutée
async function phEntendre(quoi) {
  if (phEcoute) return null;
  if (!earState().on) { toast("L'écoute n'est pas active : écris ta phrase au clavier", "warn"); return phSaisir(""); }
  phEcoute = quoi; draw();
  const t = await earNext(8000);
  phEcoute = "";
  if (!t) toast("Je n'ai rien entendu", "warn");
  return t ? String(t).replace(/^\W*iris\W+/i, "").replace(/[.!?…]+\s*$/, "").trim() : null;
}
// Phrase refusée : dit pourquoi. Déjà comprise pour la même action : inutile de l'ajouter.
function phRefus(t, action, sauf = 0) {
  const d = MES.defaut(t, sauf);
  if (d) return d;
  const x = MES.deja(t, sauf);
  if (x) return x.action === action ? "Cette phrase est déjà dans ta liste." : `Trop proche de « ${x.phrase} », qui fait autre chose.`;
  const c = comprend(t);
  if (c && !c.mienne) { const x = phLibre(); return c.id === action ? "Helm la comprend déjà : rien à ajouter." : `Déjà pris : « ${c.label} ».${x ? ` Une phrase libre, par exemple : « ${x} ».` : ""}`; }
  return null;
}
async function phGarder(t, action, id = 0) {
  const non = phRefus(t, action, id);
  if (non) { toast(non, "warn"); return false; }
  const r = await MES.garde(t, action, id);
  if (!r || r.ok === false) { toast((r && r.msg) || "Pas enregistrée", "warn"); return false; }
  return true;
}
function phUne(a) {
  const m = /^ph(Edit|Change|Del):(\d+)$/.exec(a), p = m && MES.toutes().find((x) => x.id === +m[2]);
  if (!p) return null;
  if (m[1] === "Del") return async () => { await MES.retire(p.id); toast(`« ${p.phrase} » retirée`, "ok"); };
  if (m[1] === "Edit") return async () => { const t = await phSaisir(p.phrase); if (t && t.trim() !== p.phrase && await phGarder(t, p.action, p.id)) toast("Phrase changée", "ok"); };
  return async () => { const v = await phChoisir(p.action); if (v && v !== p.action && await phGarder(p.phrase, v, p.id)) toast("Action changée", "ok"); };
}

// Communication externe : ce que tes équipiers entendent dans ton salon, et leurs fiches
async function extRows(relie) {
  if (S("modules.externe") === false) return "";
  const [c, potes] = await Promise.all([EXT.cable().catch(() => null), H.potes.all().catch(() => [])]), e = EXT.etat, sp = S("modules.spotify") !== false;
  return `<h3 class="set-sub" data-open="1" data-badge="${e.on ? "OUVERTE" : "COUPÉE"}" data-badge-cls="${e.on ? "ok" : ""}">Communication externe</h3>
    ${row("Iris dans ton salon vocal", c ? `Bouton EXTERNE, colonne de droite. Tes équipiers entendent ta voix, Iris et la radio${sp ? ", ta musique si tu l'ajoutes" : ""}. Jamais le jeu ni une autre application. Coupée à chaque démarrage de Helm.` : "Il manque le câble audio virtuel, juste en dessous.", `${pill(e.on, "OUVERTE", "COUPÉE")}${btn("extGo", e.on ? "Couper" : "Activer", "broadcast", c ? "" : "ghost")}`, "st")}
    ${c && relie ? row("Tes réglages de Discord", "Tant qu'EXTERNE est activé, Helm change ton micro, ton mode de voix et les filtres de Discord. Tout est remis comme avant quand tu coupes.", "", "st") : ""}
    ${row("Câble audio virtuel", c ? (relie ? "Helm règle le micro de Discord tout seul, et remet le tien en coupant." : `Discord n'est pas relié : choisis toi-même « ${esc(c.micro)} » comme micro dans Discord.`) : "VB-CABLE, gratuit (donation libre), vb-audio.com. À installer une fois, puis redémarrer le PC.", c ? val("cableOut", S("externe.outLabel", "") || c.label) : btn("cableSite", "Ouvrir le site", "app"))}
    ${row("Ils entendent Iris quand elle parle", "À eux : ses réponses à tes équipiers. À eux ou à moi : aussi celles qu'elle te fait quand tu lui parles. Toujours : ses remarques et ses alertes en plus.", seg("externe.iris"))}
    ${row("Iris : volume chez eux", "Elle baisse toute seule quand tu parles.", rng("externe.nivIris", 10, 100, Math.round(S("externe.nivIris", 0.9) * 100), 100))}
    ${sp ? row("Radio Fréquence Orbite", "Ses épisodes passent aussi dans le salon.", sw("externe.radio", true)) : ""}
    ${sp ? row("Ta musique : volume chez eux", "La musique se met avec le bouton ♪, à côté d'EXTERNE. Ce que tu changes chez toi n'y change rien. Un équipier peut la couper : « Hé Iris, coupe la musique ». Spotify réserve l'écoute à l'usage personnel : à toi de juger.", rng("externe.nivMusique", 5, 100, Math.min(100, Math.round(S("externe.nivMusique", 0.65) * 100)), 100))
      + row("Ta musique baisse chez eux quand quelqu'un parle", "Un peu, et elle remonte doucement.", sw("externe.efface", true))
      + row("Musique qui baisse toute seule, chez toi ou chez eux", "L'« Atténuation » de Discord baisse les autres sons quand quelqu'un parle. Pour la couper : Discord, Paramètres, Voix et vidéo, Atténuation à 0 %.", "", "st") : ""}
    ${row("Elle se présente en arrivant", "Une phrase : elle est une IA, et elle entend le salon.", sw("externe.annonce", true))}
    ${row("Elle entend tes équipiers", "Elle leur répond quand ils disent son nom. Transcrit sur ce PC, puis oublié. Ils ne déclenchent jamais rien en jeu.", sw("externe.entend", true))}
    ${S("externe.entend", true) !== false ? row("Elle retient des petites choses sur eux", "Leur vaisseau, leurs exploits, leurs ratages. À relire et effacer dans leur fiche.", sw("externe.retient", true)) : ""}
    <h3 class="set-sub" data-badge="${potes.length || ""}">Équipiers</h3>
    ${potes.length ? `<div class="eq-list">${lignesEquipiers(potes)}</div>` : `<p class="empty">Une fiche s'ouvre pour chaque équipier croisé pendant une communication externe : surnom, vannes, souvenirs.</p>`}`;
}

// Iris n'obéit qu'à ta voix : l'empreinte est chiffrée sur ce PC, jamais montrée ni exportée
function moiRows(m) {
  const actif = m.appris && S("assistant.maVoix") === true;
  return row("N'obéir qu'à ma voix", !m.dispo ? "Il faut la voix naturelle installée (onglet Voix) : elle apporte le moteur nécessaire."
    : !m.appris ? "Elle ignore les ordres dits par quelqu'un d'autre. Tu lis un texte pendant une minute, et elle retient ta voix. Le doigt marche toujours."
    : actif ? "Une autre voix est ignorée. Dans le doute, elle ne fait rien et te demande de répéter. Le doigt marche toujours." : "Ta voix est apprise. Coupé : elle obéit à toutes les voix.",
  !m.dispo ? pill(false, "", "INDISPONIBLE") : !m.appris ? btn("moiApprendre", "Apprendre ma voix", "mic") : sw("assistant.maVoix"), "st")
    + (actif ? row("Exigence", "Souple : elle te refuse moins souvent. Stricte : elle se laisse moins tromper par une voix proche.", seg("assistant.maVoixNiveau")) : "")
    + (m.appris ? row("Ma voix", `Apprise le ${new Date(m.at).toLocaleDateString("fr-FR")}. À refaire si tu changes de micro.`, `${btn("moiApprendre", "Refaire", "refresh", "ghost")}${btn("moiOublier", "Oublier", "trash", "ghost")}`) : "");
}

// Un bruit n'est pas pris pour une phrase (core/bruit.js)
function bruitRows() {
  const on = S("assistant.bruit", true) !== false;
  return row("Filtre de bruit (RNNoise)", on ? "Un clavier, un clic, un ventilateur : elle n'écoute que quand quelqu'un parle." : "Coupé : un clavier ou un clic peut être pris pour une phrase, ou gêner la tienne.", sw("assistant.bruit"), "st")
    + (on ? row("Exigence du filtre", "Souple : si elle rate le début de tes phrases. Strict : si un bruit la réveille encore.", seg("assistant.bruitNiveau")) : "");
}

// Ce qui est nettement moins fort que ta voix n'est pas écouté (core/ear.js)
function loinRows() {
  const f = S("assistant.force", 0) > 0, on = f && S("assistant.proche") === true, k = S("assistant.ecart", 0);
  return row("Ignorer les voix au loin", !f ? "Un téléphone, la télé, quelqu'un dans la pièce à côté : ce qui est nettement moins fort que ta voix n'est plus écouté. Elle mesure d'abord ta voix, une vingtaine de secondes."
    : on ? "Ce qui est nettement moins fort que ta voix n'est pas écouté." : "Coupé : elle écoute tout ce que ton micro entend.", !f ? btn("forceVoix", "Mesurer ma voix", "mic") : sw("assistant.proche"), "st")
    + (on ? row("Tri", "Souple : elle t'entend même si tu parles bas. Strict : elle écarte aussi une voix plus proche.", seg("assistant.procheNiveau")) : "")
    + (f ? row("Force de ma voix", `${k >= 200 ? "Plus de 200" : k} fois plus forte que le reste. À refaire si tu changes ton micro ou si tu le déplaces.`, btn("forceVoix", "Refaire", "refresh", "ghost")) : "");
}

// ------------------------------------------------------------------ rubriques
// Alertes : ce que Helm te signale, à la voix ou à l'écran. Affichage et son
// seulement, rien n'est envoyé au jeu. Assistante coupée, elles s'affichent dans un bandeau (core/bandeau.js).
function alertRows() {
  const beep = S("voice.approachBeep") !== false, pc = S("pcAlerts.on") !== false;
  const AL = [["alerts.missile", "Missile en approche"], ["alerts.hit", "Impacts"], ["alerts.shieldsDown", "Boucliers tombés"], ["alerts.hullLow", "Coque critique"],
    ["alerts.rouge", "Alerte rouge", "Une seule par combat, quand ça devient sérieux. Puis « Fin de l'alerte » après une minute de calme."],
    ["alerts.pullUp", "Sol trop proche (« remonte ! »)", "Descente rapide à moins de 4 secondes du sol, hors posé."], ["alerts.prox", "Obstacle tout proche"], ["alerts.boostEmpty", "Boost vide"], ["alerts.oxygen", "Oxygène bas"]];
  const BODY = [["alerts.hungry", "Faim", "Iris te le dit à 25 % de satiété, puis à 10 %."], ["alerts.thirsty", "Soif", "Iris te le dit à 25 % d'hydratation, puis à 10 %."], ["alerts.healthLow", "Santé basse", "Sous 40 %, puis sous 20 %."],
    ["alerts.dehors", "Dehors", "Radiations, air non respirable, grand froid, forte chaleur."], ["alerts.verres", "Verres et stylos médicaux", "Le jeu ne donne qu'un niveau : elle devine si c'est un verre ou un stylo."],
    ["alerts.anecdotes", "Anecdotes sur les lieux", "En arrivant quelque part, ou pendant un long saut quantique. Jamais deux fois la même en quinze jours."], ["alerts.emotes", "Tes émotes", "Celles envoyées depuis Helm."], ["alerts.boutons", "Frein à main et gros boutons", "RADADA à chaque fois. Train, modes, flight ready : de temps en temps."]];
  return `<h2>Alertes</h2>
    ${row("Bandeau d'alerte à l'écran", "En grand en haut de l'écran, puis il s'efface. Pour les alertes du PC, et pour celles d'Iris quand elle est coupée, muette ou pas installée.", sw("alerts.bandeau", true))}
    ${row("Contour de l'écran qui clignote", "Rouge rapide : missile. Éclair rouge : impact. Rouge lent : coque critique. Orange : voyant majeur.", sw("alerts.edge", true))}
    <h3 class="set-sub">Au posé</h3>
    ${row("Annonces d'approche", "Hauteurs 100, 50, 20 et 10 m en descente.", sw("voice.approachCallouts"))}
    ${row("Annonce du train", "« Train sorti. Détection du sol active. »", sw("voice.gearCallout"))}
    ${row("Bip d'approche", "Bip léger qui s'accélère près du sol.", sw("voice.approachBeep"))}
    ${beep ? row("Volume du bip", "", rng("voice.beepVol", 2, 50, Math.round(S("voice.beepVol", 0.15) * 100), 100)) : ""}
    <h3 class="set-sub">En vol et en combat</h3>
    ${AL.map(([p, l, sub]) => row(l, sub || "", sw(p, true))).join("")}
    <h3 class="set-sub">Missions</h3>
    ${row("Le contrat que tu suis", "Elle lit son titre, réagit selon le genre, annonce l'objectif suivant et prévient quand le temps manque.", sw("alerts.missions", true))}
    <h3 class="set-sub">Courses</h3>
    ${row("Tes courses, étape par étape", "En arrivant dans une station, elle rappelle ce que tu devais y acheter. Une fois acheté, elle annonce la prochaine étape. C'est toi qui règles la destination dans le jeu.", sw("alerts.courses", true))}
      ${row("Ta tournée de cargo", "En arrivant à un arrêt, elle dit ce qu'il y a à décharger et à charger. Une fois fait, elle annonce l'arrêt suivant.", sw("alerts.cargo", true))}
    <h3 class="set-sub">Ce que tu as sur toi avant de partir</h3>
    ${row("De quoi boire et manger", "Moteurs allumés dans une station, Iris te dit ce qui manque, une seule fois par départ. Tu peux répondre « je vais pas loin », « c'est dans mon sac », ou « j'en achèterai là-bas » : ta liste de courses le note.", sw("alerts.vivres", true))}
    ${row("Un MedPen", "", sw("alerts.soin", true))}
    ${row("Des munitions de rechange", "Seulement si tu portes une arme.", sw("alerts.munitions", true))}
    ${row("Un multitool", "", sw("alerts.outil", true))}
    <h3 class="set-sub">Le personnage</h3>
    ${BODY.map(([p, l, sub]) => row(l, sub, sw(p, true))).join("")}
    <h3 class="set-sub">Carburant</h3>
    ${row("Hydrogène sous", "Annonce quand le réservoir passe sous ce niveau (%).", rng("fuel.h2", 5, 40, S("fuel.h2", 15)))}
    ${row("Quantum sous", "Annonce quand le carburant quantique passe sous ce niveau (%).", rng("fuel.qt", 5, 50, S("fuel.qt", 20)))}
    <h3 class="set-sub">Quand tu allumes un vaisseau</h3>
    ${row("Annoncer chaque système", "Power plant, moteurs, boucliers, armes, quand le jeu les confirme. Sinon, elle ne dit que « prêt ».", sw("demarrage.annonces", true))}
    <h3 class="set-sub">Avant de décoller</h3>
    ${row("Vérifier le plein et la coque", "Posé, s'il manque quelque chose, la première demande de décollage est retenue. Redemande, ou dis « " + esc(S("assistant.name") || "Iris") + ", fais la demande » : elle part.", sw("takeoff.check", true))}
    ${S("takeoff.check") === false ? "" : row("Plein demandé (%)", "Hydrogène et quantum.", rng("takeoff.fuel", 50, 100, S("takeoff.fuel", 95))) + row("Coque demandée (%)", "", rng("takeoff.hull", 50, 100, S("takeoff.hull", 98)))}
    <h3 class="set-sub">Températures et mémoire du PC</h3>
    ${row("Surveiller les températures", "Voyant en haut de l'écran quand un seuil est dépassé plus de 10 secondes.", sw("pcAlerts.on", true))}
    ${pc ? `    ${row("Processeur (°C)", "", rng("pcAlerts.cpuTemp", 70, 100, S("pcAlerts.cpuTemp", 90)))}
    ${row("Carte graphique (°C)", "", rng("pcAlerts.gpuTemp", 65, 95, S("pcAlerts.gpuTemp", 83)))}
    ${row("Point chaud de la carte (°C)", "", rng("pcAlerts.gpuHot", 80, 110, S("pcAlerts.gpuHot", 100)))}
    ${row("Mémoire vive (%)", "", rng("pcAlerts.ram", 70, 99, S("pcAlerts.ram", 92)))}
    ${row("Disques (°C)", "", rng("pcAlerts.disk", 50, 80, S("pcAlerts.disk", 70)))}` : ""}`;
}

async function body() {
  const st = store.settings, sec0 = st.secrets || {};
  switch (sec) {
    case "jeu": {
      const demo = !!(store.info && store.info.demo);
      return `<h2>Star Citizen</h2>
        ${demo ? row("Mode démo actif", "Faux jeu intégré : aucune touche n'est envoyée, réglages et stock à part.", `${pill(true, "DÉMO", "")}${btn("demoOff", "Quitter la démo", "stop")}`) : ""}
        <h3 class="set-sub">Connexion au jeu</h3>
        ${row("État", esc(store.status.detail || ""), `${etatJeu()}${btn("teleDiag", diagRes && diagRes.busy ? "Test…" : "Tester", "search", "ghost")}`, "st set-etat")}
        ${diagRes && diagRes.steps ? `<div class="diag">${diagRes.steps.map((x) => `<div class="diag-row ${x.ok ? "ok" : "bad"}">${icon(x.ok ? "check" : "close")}<div><b>${esc(x.label)}</b><small>${esc(x.detail)}</small></div></div>`).join("")}${diagRes.found ? `<div class="diag-act">${btn("teleUsePort", "Utiliser " + esc(diagRes.found), "link")}</div>` : ""}</div>` : ""}
        ${demo || store.status.cle === "jeu" ? "" : row("Passphrase", "Helm ne l'a pas trouvée dans le profil du jeu. Crée-la dans ses options (Comms), ou recopie-la ici : chiffrée sur ce PC, jamais affichée.", `${pill(sec0.passphrase, "RENSEIGNÉE", "INTROUVABLE")}${btn("passphrase", sec0.passphrase ? "Changer" : "Saisir", "keyboard")}`)}
        ${row("Adresse", "À changer seulement si le jeu utilise un autre port (127.0.0.1:2942 par défaut).", val("address", S("game.address")))}
        ${demo ? "" : row("Se connecter au jeu", "Coupé : Helm ne lit plus rien du jeu (les écrans restent vides).", sw("game.enabled"))}
        ${row("Commandes acceptées par le jeu", cmdsJeu(), btn("refreshActions", "Relire", "refresh", "ghost"), "st set-cmds")}
        ${row("Limiter le jeu à 60 images par seconde", "La carte graphique garde de la place pour la voix et l'IA d'Iris. Ça se règle chez NVIDIA ou AMD : Helm te montre où.", btn("images60", "Me montrer", "search", "ghost"))}
        <h3 class="set-sub">Macros</h3>
        ${row("Activer les macros", "", sw("enchaine.on"))}
        ${S("enchaine.on", false) ? row("Démarrage, énergie et écrans", "À la fin de ton FLIGHT READY, avec « protocole de démarrage », et avec MON RÉGLAGE.", sw("enchaine.demarrage", 1))
          + row("Demande d'atterrissage", "Le train sort, sans la vitesse lente. Près du sol, Helm propose de ralentir.", sw("enchaine.atterrissage", 1)) : ""}
        ${row("RADADA coupe les aides", "Un appui coupe celles de la liste, un autre les rallume. Éteint, Helm les encadre seulement.", sw("enchaine.radada"))}
        ${row("Aides à couper pour RADADA", "", val("radadaAides", nomsChoisis()))}
        ${S("social.showKey", "") ? row("Masquage du chat", "", sw("enchaine.chat"))
          : row("Masquage du chat", "Donne d'abord sa touche : Réglages › Touches, « Chat masqué dans le jeu ».", "", "st")}
        <h3 class="set-sub">Vaisseau en 3D (écran COCKPIT)</h3>
        ${row("Modèles holographiques", "Le modèle de ton vaisseau (fleetyards.net), téléchargé à la demande. Usage personnel.", sw("fleetyards.enabled", true))}
        ${S("fleetyards.enabled", true) === false ? "" : row("Qualité des modèles", "Léger : rapide, idéal pour l'écran tactile.", seg("fleetyards.quality"))}
        ${row("Boucliers", "Neuf façons de les dessiner autour du vaisseau.", val("holoShields", (BOUCLIERS.find((x) => x[0] === S("holo.shields", "coque")) || BOUCLIERS[1])[1]))}
        ${row("Suivre le joystick", "Dans l'atmosphère, le vaisseau penche comme ton manche.", sw("holo.follow", true))}
        ${S("holo.follow", true) === false ? "" : row("Inclinaison", "", seg("holo.tilt")) + row("Inverser haut et bas", "", sw("holo.invert"))}`;
    }
    case "ecran": {
      const ds = await H.app.displays();
      const cur = S("display.target", "auto"), d = ds.find((x) => String(x.id) === String(cur));
      const ve = VE.choix(), veF = ve === "fichier" ? await H.veille.infos() : null, veS = ve === "scenes" ? Object.keys(await VE.scenes()) : [], veN = veS.filter((k) => !S("veille.sans", []).includes(k)).length;
      return `<h2>Écran et démarrage</h2>
        ${row("Langue · Language", "Helm redémarre en anglais, en quelques secondes. Tes réglages restent.", btn("langue", "English", "refresh"), "st")}
        <h3 class="set-sub">Affichage</h3>
        ${row("Écran de Helm", "Automatique : l'écran tactile secondaire. Pris en compte au prochain lancement.", val("display", cur === "auto" ? "Automatique" : d ? `${d.label} (${d.w}×${d.h})` : "Écran " + cur))}
        ${row("Taille de l'interface", "Normale : réglée pour la dalle de 12 pouces. Compacte : 10 % plus petit.", seg("display.scale"))}
        ${row("Laisser le clavier et la souris au jeu", "Toucher Helm ne fait pas perdre la main au jeu (recommandé).", sw("display.noFocus"))}
        ${row("Cacher la barre des tâches", "Sur l'écran de Helm seulement, même après un appui sur la touche Windows. Les autres écrans gardent la leur.", sw("display.hideTaskbar", 1))}
    ${row("Garder l'écran allumé", "Pas de mise en veille de l'affichage tant que Helm tourne.", sw("display.keepAwake"))}
        ${row("Mode fenêtré", "Helm dans une fenêtre, pour l'essayer sur l'écran principal.", sw("display.windowed"))}
        ${row("Explications sous les réglages", "Une phrase sous chaque réglage pour dire à quoi il sert.", sw("display.explain"))}
        <h3 class="set-sub">Thème</h3>
        ${row("Thème selon le vaisseau", "Les couleurs suivent la marque du vaisseau où tu es : Drake, Origin, Aegis… À pied, le thème de Helm revient.", sw("display.themeShip", 1))}
        ${S("display.themeShip", true) === false ? row("Ton thème", "", val("theme", (THEMES[S("display.theme", "helm")] || THEMES.helm).nom)) : ""}
        <h3 class="set-sub">Changement d'écran automatique</h3>
        ${row("Suivre ce que tu fais", "Train sorti → approche, saut quantique → quantum, minage → MINAGE… Affichage seulement. « Si inactif » : pas tant que tu viens de toucher l'écran. Une tablette a son propre choix, dans sa fenêtre ÉCRAN.", seg("nav.auto"))}
        ${S("nav.auto", "idle") === "idle" ? row("Inactif depuis", "", val("idleSec", S("nav.idleSec", 20) + " s")) : ""}
        <h3 class="set-sub">Écran de veille</h3>
        ${row("Ce qui s'affiche", "Star Citizen fermé, et rien touché dans Helm. Toujours sans son : seules Iris et Fréquence Orbite parlent encore. Un appui, et Helm revient.", seg("veille.quoi"))}
        ${ve === "rien" ? "" : row("Au bout de", "", seg("veille.min"))}
        ${ve === "scenes" ? row("Les scènes", "Elles passent dans le désordre.", val("veilleScenes", `${veN} sur ${veS.length}`)) : ""}
        ${veF ? row("Ton image ou ta vidéo", veF.perdu ? `${esc(veF.nom)} : introuvable. En attendant, les scènes passent.` : veF.ok ? esc(veF.nom) : "Rien de choisi : les scènes passent.", btn("veilleFichier", "Choisir", "upload", veF.ok ? "ghost" : "")) : ""}
        ${ve === "rien" ? "" : row("Le voir maintenant", "Un autre jeu en plein écran le fige, pour ne rien lui prendre.", btn("veilleVoir", "Voir", "play"))}
        <h3 class="set-sub">Démarrage</h3>
        ${row("Démarrer avec Windows", "Helm se lance à l'ouverture de ta session.", sw("display.startWithWindows"))}
        ${row("Animation de démarrage", "Le logo se dessine à l'ouverture. Un appui la passe.", sw("display.boot", 1))}
        ${S("display.boot", true) ? row("Son du démarrage", "", sw("display.bootSound", 1)) : ""}
        ${S("display.boot", true) && S("display.bootSound", true) ? row("Volume de ce son", "", rng("display.bootVol", 0, 100, Math.round(S("display.bootVol", 0.8) * 100), 100)) : ""}
        ${row("Revoir le démarrage", "", btn("boot", "Revoir", "play"))}`;
    }
    case "voix": {
      const nv = nvInfo || (nvInfo = await H.nv.status());
      if (!nv.voiceList) nv.voiceList = await H.nv.voices().catch(() => []);
      const mode = S("voice.mode", "neural"), natural = mode === "neural";
      const nvCtl = nv.installing ? `<span class="pill warn">${esc({ python: "PYTHON", moteur: "PYTORCH", modules: "MODULES", "modèle": "MODÈLE", essai: "ESSAI" }[nv.step] || "…")} ${nv.pct} %</span>`
        : nv.installed ? pill(true, "INSTALLÉE", "")
        : btn("nvInstall", `${nv.error ? "Réessayer" : "Installer"} (${String(nv.sizeGb).replace(".", ",")} Go)`, "download");
      const nvSub = nv.error ? `Échec : ${esc(nv.error)}` : nv.installing ? `Téléchargement unique, depuis les sources officielles${nv.detail ? " · " + esc(nv.detail) : ""}.`
        : nv.installed ? `${esc(nv.credit)}.${nv.queue ? ` ${nv.queue} phrase${nv.queue > 1 ? "s" : ""} en préparation (jeu fermé, carte graphique libre).` : ""}`
        : "Une seule voix pour Iris et toutes les tours de contrôle, sur ta carte graphique, sans connexion une fois installée. En attendant : voix Windows.";
      const sysV = (nv.voiceList || []).find((x) => x.id === S("voice.system", "systeme")), sysName = sysV ? sysV.name : "Système";
      return `<h2>Voix</h2>
        ${row("Voix de Helm", "Naturelle : Iris et onze contrôleurs, sur ce PC. Windows : la voix de synthèse de Windows. Muet : rien n'est dit.", seg("voice.mode"))}
        ${natural ? row(`Voix naturelle · ${esc(nv.label)}`, nvSub, nvCtl, "st") + phrasesRow() : ""}
        ${row("Essai", "", `${btn("testVoice", "Écouter Iris", "play")}${natural && nv.installed ? btn("nvVoices", "Les autres voix", "broadcast", "ghost") : ""}`)}
        ${natural ? row("Laisser la carte graphique au jeu", "Pendant que Star Citizen tourne, Helm ne fabrique plus de voix et ne lance pas l'IA locale : 3 à 5 Go de mémoire vidéo rendus au jeu. Iris dit ses phrases déjà enregistrées, le reste s'affiche. Tous les ordres à la voix fonctionnent.", sw("voice.jeuLibre")) : ""}
        <h3 class="set-sub">Volume et effets</h3>
        ${row("Volume d'Iris", "Aussi dans la fenêtre SON (colonne de droite).", rng("voice.volume", 5, 100, Math.round(S("voice.volume", 0.7) * 100), 100))}
        ${mode === "off" ? "" : row("Volume des stations", "Les contrôleurs, à la radio.", rng("voice.radioVol", 0, 100, Math.round(S("voice.radioVol", 0.7) * 100), 100))}
        ${row("Réverbération", "0 = voix sèche, comme dans l'oreillette.", rng("voice.reverbAmt", 0, 100, S("voice.reverbAmt", 12)))}
        ${row("Effet « IA de bord »", "Filtre radio et léger écho métallique sur la voix d'Iris (plus robotique).", sw("voice.radio"))}
        <h3 class="set-sub">Voix système</h3>
        ${row("Alertes du PC et manettes", mode === "win" ? "Une autre voix Windows que celle d'Iris, précédée d'un carillon." : "Températures, mémoire, manette absente : pas Iris, une voix à part, précédée d'un carillon. Elle parle même assistante coupée.", `${natural ? val("sysVoice", sysName) : ""}${btn("hearSys", "Écouter", "play", "ghost")}`)}
        ${natural && nv.installed ? sayAsRows() : ""}`;
    }
    case "iris": {
      const [b, ai, stt, moi] = await Promise.all([H.as.brain(true), H.ai.status(), H.stt.status(), H.moi.status()]);
      const sttTxt = stt.installing ? `Installation en cours (${stt.pct} %).` : stt.error ? `Échec : ${esc(stt.error)}` : stt.ready ? (stt.gpu ? "Whisper retranscrit tes phrases sur la carte graphique, sur ce PC (environ 1,5 Go de mémoire vidéo)." : "Whisper retranscrit tes phrases sur le processeur, sur ce PC (environ 3 s par phrase).") : stt.installed ? "Installé, démarrage…" : `S'installe tout seul (${stt.sizeMb} Mo, une fois). En attendant, la reconnaissance Windows prend le relais.`;
      const sttCtl = stt.installing ? `<span class="pill warn">${stt.pct} %</span>` : stt.ready && stt.canGpu ? `${pill(true, "ACTIVE", "")}${btn("sttInstall", "Accélérer (700 Mo)", "download", "ghost")}` : stt.ready ? pill(true, "ACTIVE", "") : stt.installed ? pill(false, "", "ARRÊTÉE") : stt.error ? btn("sttInstall", "Réessayer", "refresh") : `<span class="pill warn">INSTALLATION AUTO</span>`;
      const nm = S("assistant.name", "Iris");
      const STEP = { moteur: "MOTEUR", "décompression": "DÉCOMPRESSION", "démarrage": "DÉMARRAGE", "modèle": "MISTRAL", essai: "ESSAI" };
      const aiTxt = ai.installing ? `Installation en cours${ai.detail ? " · " + esc(ai.detail) : ""}. Tu peux continuer à utiliser Helm.`
        : ai.error ? `Échec : ${esc(ai.error)}. Relance l'installation : elle reprend où elle s'était arrêtée.`
        : b.online && b.model ? `Mistral tourne sur ce PC (${esc(b.model)}). Rien ne sort de la machine.`
        : ai.runtime ? "Moteur installé, modèle absent ou en cours de démarrage."
        : `Pas encore installée : elle utilise ses répliques écrites. Téléchargement unique d'environ ${ai.sizeGb} Go.`;
      const aiCtl = ai.installing ? `<span class="pill warn">${esc(STEP[ai.step] || "…")} ${ai.pct} %</span>`
        : b.online && b.model ? pill(true, "ACTIVE", "")
        : btn("aiInstall", ai.error || ai.runtime ? "Reprendre" : `Installer (${ai.sizeGb} Go)`, "download");
      const active = S("assistant.enabled", true) !== false, seule = active && perdue(), on = active && !seule, ear = S("modules.ear") !== false, brainOn = b.loin || S("modules.ai") !== false, ou = S("assistant.iaOu", "pc");
      return `<h2>Assistante</h2>
        ${row("Activer l'assistante", "Coupée : plus de remarques ni de questions. Ses alertes passent à l'écran, en haut (onglet Alertes).", sw("assistant.enabled"))}
        ${seule ? row("Son emplacement est vide", "Iris n'est pas là. Il faut aller la chercher, puis la raccorder.", btn("irisPlace", "VOIR LES COORDONNÉES", "pin")) : ""}
        ${!on ? rappelRows() : `
        ${ear ? moiRows(moi) + loinRows() + bruitRows() : ""}
        ${row("Essai", "", `${btn("irisHello", "La faire parler", "play")}${btn("irisAsk", "Une question", "bubble", "ghost")}`)}
        ${row("Dans sa bulle", "Son œil, ou son portrait : dix-neuf visages, du fou rire à la colère froide. Quand une station répond, son contrôleur prend sa place.", seg("assistant.bulle"))}
        ${row("Ses sous-titres", "Coupés, sa bulle ne s'ouvre plus quand elle parle. Restent ses questions, les stations, et une réponse qu'elle ne peut pas dire à voix haute. Ceux de l'écran du jeu se règlent à part : Star Citizen, PAR-DESSUS LE JEU.", sw("assistant.sousTitres", true))}
        <h3 class="set-sub">Son caractère</h3>
        ${row("Tempérament", "Élégante : attentionnée et taquine. Piquante : ironique, susceptible, attachée à toi au fond. Militaire : sèche et réglementaire. Négligée ou vexée, elle boude.", seg("assistant.temper"))}
        ${nm === "Iris" ? row("Un petit jeu", "Iris cache un petit jeu : une lettre à déchiffrer, et des choix à faire. Il change vraiment son comportement avec toi, petit à petit : ça se compte en dizaines d'heures de jeu. Méfiante au début, elle peut finir par te faire confiance. Ou pas.", btn("confZero", "REPARTIR DE ZÉRO", "trash", "ghost")) : ""}
        ${row("Bavardage", "Fréquence de ses remarques et de ses questions spontanées.", seg("assistant.chatter"))}
        ${row("Couper sa voix : bouton du joystick", S("assistant.mutePad") ? `${esc(S("assistant.mutePad").name)} · bouton ${S("assistant.mutePad").button + 1}. Un appui la coupe, un autre la remet.` : `Elle obéit toujours, et ses réponses s'affichent. À la voix : « ${esc(nm)}, coupe ta voix », « ${esc(nm)}, remets ta voix », « ${esc(nm)}, silence pendant dix minutes ».`, `${btn("mutePad", "Définir", "target")}${S("assistant.mutePad") ? btn("mutePadClear", "Retirer", "close", "ghost") : ""}`, "st")}
        <h3 class="set-sub">Toi</h3>
        ${row("Elle t'appelle", "", val("irisCall", S("assistant.callMe", "capitaine")))}
        ${row("Tu es", "Pour qu'elle accorde ses phrases (« prêt » ou « prête »).", seg("user.gender"))}
        ${row("Ton pseudo en jeu", "Elle l'emploie de temps en temps à la place de « " + esc(S("assistant.callMe", "capitaine")) + " ». Vide : celui que le jeu envoie.", val("irisPseudo", S("assistant.pseudo", ""), esc(myPseudo() || "—")))}
        ${myPseudo() ? row(`Prononciation de ${esc(myPseudo())}`, "Écris-le comme il se dit, à la française (« Dèd spaïeur »…) : la voix le dira ainsi, l'écran garde la vraie orthographe.", `${val("irisPseudoSay", S("assistant.pseudoSay", ""), "Telle qu'écrite")}${btn("hearPseudo", "Écouter", "play", "ghost")}`) : ""}
        ${histoireRows(nm, brainOn && b.online && !!b.model, !!ai.runtime || (b.online && !!b.model))}
        ${rappelRows()}
        <h3 class="set-sub">Elle t'écoute</h3>
        ${row("Comprendre ta voix (Whisper)", ear ? sttTxt : "Coupé : tu lui parles et réponds au doigt seulement.", `${ear ? sttCtl : ""}${sw("modules.ear", true)}`, "st")}
        ${!ear ? "" : `
        ${row("Écoute permanente", `Dis « ${esc(nm)} » pour lui parler sans toucher l'écran (« ${esc(nm)}, on arrive quand ? »). Sans son nom, aucun ordre ne part. ${ou === "pc" ? "Tout est retranscrit sur ce PC puis oublié ; rien n'est enregistré ni envoyé." : "Tout est retranscrit sur ce PC, et rien n'est enregistré."} Point vert à côté de son œil = elle écoute.`, sw("assistant.wake"))}
        ${row("Micro", "Celui que l'assistante écoute (ton casque, par exemple).", val("irisMic", S("assistant.micLabel", "") || "Micro par défaut de Windows"))}
        ${row("Est-ce qu'elle t'entend ?", "Parle : la barre bouge. Puis dis son nom. La dernière phrase s'affiche ici seulement, elle n'est jamais enregistrée.", `<div class="ear-diag"><i class="ear-bar"><i></i></i><small class="ear-txt">…</small></div>`)}
            ${row("Continuer la conversation", "Secondes après sa réponse pendant lesquelles tu peux lui parler sans redire son nom (0 = jamais). Un ordre, lui, demande toujours son nom.", rng("assistant.followSec", 0, 20, S("assistant.followSec", 8)))}
        ${row("Répondre à ses questions à la voix", "Après une question, elle écoute ta réponse quelques secondes. Tu peux toujours répondre au doigt.", sw("assistant.voiceAnswers"))}
        ${S("modules.discord") === false ? "" : row("Couper ton micro Discord", "Pendant que tu lui parles, puis rétabli.", sw("assistant.muteDiscord", true))}
        ${row("Écoute rapide en jeu", stt.fast ? (stt.fastOn ? "Active : le jeu tourne, elle t'écoute sur le processeur (la carte graphique reste au jeu)." : "Prête : elle prend le relais dès que Star Citizen se lance.") : "En jeu, la carte graphique est saturée et elle mettait jusqu'à 20 s à t'entendre. Ce moteur léger tourne sur le processeur, en moins d'une seconde.", stt.fast ? pill(true, stt.fastOn ? "EN JEU" : "PRÊTE", "") : stt.installing ? `<span class="pill warn">${stt.pct} %</span>` : btn("sttFast", "Installer (195 Mo)", "download"), "st")}`}
        <h3 class="set-sub">Elle te répond librement</h3>
        ${await corpsIA({ b, val, sw, seg, ici: row("IA locale (Mistral)", brainOn ? aiTxt : "Coupée : elle obéit pareil. À une question sans réponse, elle le reconnaît.", `${brainOn ? aiCtl : ""}${sw("modules.ai", true)}`, "st")
          + (brainOn && b.online && b.models.length > 1 ? row("Modèle", "", val("irisModel", b.model)) : "") })}
        ${brainOn || ou === "ligne" ? row("Comprendre un ordre mal dit", `Phrase pas reconnue : l'IA choisit au plus une commande dans la liste autorisée (jamais d'éjection ni d'autodestruction).${ou === "pc" ? " En jeu, un ordre inconnu ne l'attend pas : elle te le dit tout de suite." : ""}`, sw("assistant.aiCommands", true)) : ""}
        <h3 class="set-sub">Tours de contrôle</h3>
        ${row("Demandes à la station", "« " + esc(nm) + ", demande d'atterrissage » ou « de décollage » : la demande part au jeu (une phrase = une commande), puis Iris et le contrôleur échangent à la radio. Aussi avec le bouton Station dans Helm.", sw("assistant.voiceCommands"))}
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
      const AX = { yaw: "lacet", pitch: "tangage", roll: "roulis", x: "côté", y: "haut", z: "avant" };
      const inv = (k) => `<label class="ht-inv"><span>${AX[k]}</span>${sw("headtrack.invert." + k)}</label>`;
      return `<h2>Suivi de la tête</h2>
        ${row("Activer le suivi intégré", "Helm suit ta tête avec la caméra et le dit au jeu. Une caméra ne sert qu'à un logiciel à la fois.", sw("headtrack.enabled"))}
        <div class="ht-live"><canvas class="ht-prev" width="384" height="288"></canvas><canvas class="ht-head" width="288" height="288"></canvas>
          <div class="ht-side"><div class="ht-st"></div><div class="ht-vals"></div>
            <div class="ht-btns">${btn("htCenter", "Centrer", "target")}${btn("htRetry", "Rouvrir la caméra", "refresh", "ghost")}</div></div></div>
        ${row("Sortie vers le jeu", htOut(i, on), pill(on && i.writer === "ready" && !!i.npclient && !i.demo, i.game ? "JEU CONNECTÉ" : "PRÊTE", i.demo ? "DÉMO" : on ? "INDISPONIBLE" : "ARRÊTÉE"), "st")}
        <h3 class="set-sub">Caméra et clip</h3>
        ${row("Caméra", "", val("htCamera", S("headtrack.cameraLabel", ""), "Automatique"))}
        ${src === "clip" ? row("Seuil de luminosité", "Dans l'aperçu, les 3 LED doivent être entourées en vert. Des taches rouges : monte le seuil. Une LED manque : baisse-le.", val("htThreshold", String(S("headtrack.threshold", 128)))) +
          row("Mesures du clip (mm)", `LED haute : ${c.ty} haut, ${c.tz} arrière · LED basse : ${c.by} bas, ${c.bz} arrière (depuis la LED du milieu)`, val("htClip", "Modifier"), "st") : ""}
        ${row("Champ de vision de la caméra", "Diagonal. Il règle surtout l'ampleur des déplacements.", val("htFov", S("headtrack.fov", 56) + "°"))}
        <h3 class="set-sub">Sensibilité et lissage</h3>
        ${row("Lissage", "0 = brut et très réactif ; plus haut = plus stable, un peu moins réactif.", rng("headtrack.smoothLvl", 0, 100, S("headtrack.smoothLvl", { off: 0, faible: 25, moyen: 50, fort: 80 }[S("headtrack.smooth", "moyen")] ?? 50)))}
        ${axes.length ? row("Sensibilité", `Tes courbes (${axes.map((a) => AX[a] || a).join(", ")}). Par exemple, 10° de lacet → ${Math.round(HT.curveValue("yaw", 10))}° en jeu.`, btn("htSimple", "Réglage simple", "refresh", "ghost"), "st")
          : row("Sensibilité : lacet, tangage, roulis", "Degrés en jeu pour un degré de tête.", `${val("htGain_yaw", "×" + (gain.yaw ?? 3))}${val("htGain_pitch", "×" + (gain.pitch ?? 2.5))}${val("htGain_roll", "×" + (gain.roll ?? 1))}`)}
        <h3 class="set-sub">Mouvements</h3>
        ${row("Mouvements pris en compte", "Coupe un mouvement que tu ne veux pas voir en jeu.", `<div class="ht-invs">${["yaw", "pitch", "roll", "x", "y", "z"].map((k) => `<label class="ht-inv"><span>${AX[k]}</span>${sw("headtrack.axes." + k, true)}</label>`).join("")}</div>`)}
        ${row("Inverser un mouvement", "Si un mouvement part à l'envers en jeu.", `<div class="ht-invs">${["yaw", "pitch", "roll", "x", "y", "z"].map(inv).join("")}</div>`)}
        <h3 class="set-sub">Recentrer la vue</h3>
        ${row("Centrer : bouton du joystick", S("headtrack.centerPad") ? `${esc(S("headtrack.centerPad").name)} · bouton ${S("headtrack.centerPad").button + 1}` : "Touche Définir une fois, puis tu as 12 secondes pour appuyer sur le bouton de ton joystick.", `${btn("htPad", "Définir", "target")}${S("headtrack.centerPad") ? btn("htPadClear", "Retirer", "close", "ghost") : ""}`, "st")}
        ${row("Centrer : touche du clavier", "", val("htCenterKey", S("headtrack.centerKey")))}`;
    }
    case "spotify":
    {
      const i = sp.info || {}, on = LIENS.spotify.relie();
      const st = { connected: "RELIÉ", wait: "EN ATTENTE", error: "ERREUR", config: "À RELIER", off: "NON RELIÉ" }[i.status] || "NON RELIÉ";
      return `<h2>Spotify</h2>
        ${row("État", esc(on ? (i.user ? "Compte : " + i.user.name + (i.detail ? " · " + i.detail : "") : "Relié") : i.detail || ""), `<span class="pill ${on ? "ok" : i.status === "error" ? "bad" : "warn"}">${st}</span>`, "st")}
        ${spApp ? "" : row("Spotify n'est pas installé", "Helm ne le trouve pas sur ce PC. Installe-le depuis sa page officielle.", btn("spStore", "Microsoft Store", "app"))}
        ${row("Ouvrir Spotify avec Helm", "Helm trouve l'appli sur ce PC et l'ouvre réduite. Si elle est déjà ouverte, il n'y touche pas.", sw("spotify.autoLaunch", true))}
        ${row("Baisser la musique chez toi quand il le faut", "Quand Iris ou une station parle, et en combat. Elle retrouve ensuite ton volume. Si tu le changes toi-même entre-temps, Helm n'y touche plus.", sw("spotify.baisse", true))}
        ${S("spotify.baisse", true) ? row("Chez toi, elle descend à ce % de ton volume", "30 : elle garde un peu moins d'un tiers de son niveau.", rng("spotify.baisseNiv", 5, 90, Math.round(S("spotify.baisseNiv", 0.3) * 100), 100)) : ""}
        <h3 class="set-sub" data-open="${on ? 0 : 1}" data-badge="${on ? "FAIT" : LIENS.spotify.faites().filter(Boolean).length + "/4 ÉTAPES"}" data-badge-cls="${on ? "ok" : "warn"}">Relier ton compte Spotify</h3>
        ${LIENS.spotify.etapes()}
        ${radioRows()}`;
    }
    case "discord":
    {
      const v = store.voice || {}, on = LIENS.discord.relie();
      const ext = await extRows(on);
      return `<h2>Discord</h2>
        ${row("État", esc(on ? (v.channel ? "Salon : " + v.channel.name : "Relié, pas dans un salon vocal") : v.detail || ""), pill(on, "RELIÉ", v.status === "config" ? "À RELIER" : v.status === "auth" ? "EN ATTENTE" : "NON RELIÉ"), "st")}
        <h3 class="set-sub" data-open="${on ? 0 : 1}" data-badge="${on ? "FAIT" : LIENS.discord.faites().filter(Boolean).length + "/4 ÉTAPES"}" data-badge-cls="${on ? "ok" : "warn"}">Relier Discord</h3>
        ${LIENS.discord.etapes()}
        ${ext}
        <h3 class="set-sub">Raccourcis Discord (facultatif)</h3>
        ${row("Go Live : même raccourci que dans Discord", "Discord ne permet pas de le démarrer autrement.", val("dcLive", S("discord.goLiveKey"), "Non réglé"))}
        ${row("Clip : même raccourci que dans Discord", `À la voix : « ${esc(S("assistant.name") || "Iris")}, clip ».`, val("dcClip", S("discord.clipKey"), "Non réglé"))}
        ${row("Micro", "", val("dcMute", S("discord.muteKey"), "ex. ctrl+shift+m"))}
        ${row("Son (casque)", "", val("dcDeaf", S("discord.deafKey"), "ex. ctrl+shift+d"))}`;
    }
    case "profil": {
      const info = store.info, demo = !!info.demo;
      return `<h2>Helm</h2>
        ${row("Version", `Helm ${esc(info.version)}${demo ? " · démo" : ""}${info.packaged ? "" : " · développement"}`, btn("versionVoir", "Vérifier", "refresh", "ghost"), "st")}
        ${row("Chercher une nouvelle version au démarrage", "Helm lit la liste de ses versions sur GitHub, et te propose la nouvelle. Il n'installe rien tout seul.", sw("maj.helm", true))}
        ${info.packaged ? "" : row("Mode démo", demo ? "Activé : faux jeu intégré, simulateur, aucune touche envoyée, réglages et stock à part." : "Essayer Helm et l'assistante sans le jeu : faux jeu intégré, aucune touche envoyée. Helm se relance.", demo ? `${pill(true, "DÉMO", "")}${btn("demoOff", "Quitter la démo", "stop")}` : btn("demoOn", "Activer", "play", "ghost"))}
        ${row("Aide", "Quel écran fait quoi, comment parler à Iris, et quoi faire si ça ne marche pas. Elle s'ouvre dans ton navigateur. Le logo HELM, en haut à gauche, fait pareil.", btn("aide", "Ouvrir l'aide", "bubble"))}
        ${row("Bien démarrer", "Les premières pages de Helm : le jeu, les boutons, la CARTE, l'énergie.", btn("tuto", "Revoir", "flightready", "ghost"))}
        ${await donneesRows()}
        <h3 class="set-sub">Tes réglages</h3>
        ${row("Exporter", "Un fichier pour un ami : sans tes secrets, ni ce qui est propre à ce PC.", btn("export", "Exporter", "download", "ghost"))}
        ${row("Importer", "Remplace tes réglages (tes secrets, tes modules, ton micro et tes chemins sont gardés).", btn("import", "Importer", "upload", "ghost"))}
        ${row("Dossier des données", esc(info.userData), btn("openData", "Ouvrir", "app", "ghost"), "st")}
        <h3 class="set-sub">Rapport de diagnostic</h3>
        ${row("Un problème avec Helm ?", RAP.etat.enCours ? "La mesure tourne. Joue normalement, puis arrête-la. Elle s'arrête seule au bout d'une heure." : "Ça rame, ça chauffe, ou quelque chose ne va pas ? Lance la mesure et joue : Helm relève l'état du PC, ton matériel et tes réglages, et te dit quoi faire. Il te montre d'abord la liste de ce qu'il lit. Rien n'est envoyé.", RAP.etat.enCours ? btn("rapStop", "Arrêter", "stop") : btn("rapGo", "Démarrer", "gauge"))}
        ${RAP.etat.dernier ? row("Dernier rapport", new Date(RAP.etat.dernier).toLocaleString(EN ? "en-GB" : "fr-FR", { dateStyle: "long", timeStyle: "short" }), btn("rapVoir", "Ouvrir", "app", "ghost") + btn("rapGarde", "Enregistrer", "download", "ghost"), "st") : ""}
        <h3 class="set-sub" data-open="1">Logs</h3>
        ${row("Logs de Helm", "En cas de souci : chaque erreur y est notée, avec l'heure. Le plus récent s'appelle helm.log. Ni tes mots de passe, ni ce que tu dis.", btn("openLogs", "Ouvrir les logs", "app"))}
        <h3 class="set-sub">Helm</h3>
        ${row("Recharger l'interface", "Si un écran s'affiche mal.", btn("reload", "Recharger", "refresh", "ghost"))}
        ${row("Quitter Helm", "", btn("quit", "Quitter", "quit", "danger"))}`;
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
      if (p === "display.windowed" || p === "display.noFocus") toast("Pris en compte au prochain lancement de Helm", "");
      if (REDRAW.has(p)) draw();
    });
  });
  panel.querySelectorAll("[data-rng]").forEach((el) => {
    const out = el.nextElementSibling;
    el.addEventListener("input", () => { out.textContent = el.value; });
    el.addEventListener("change", async () => {
      await setSetting(el.dataset.rng, Number(el.value) / Number(el.dataset.div || 1));
      if (el.dataset.rng.startsWith("hud.")) { exempleNotes(); essaiApproche(); essaiCap(); essaiOeil(); }
      if (el.dataset.rng === "voice.reverbAmt") sayNeural("Réglage de la voix.");
    });
  });
  panel.querySelectorAll("[data-seg]").forEach((el) => {
    const p = el.dataset.seg;
    segmented(el, SEGS[p].map(([id, label]) => ({ id, label })), S(p), async (v) => {
      // Voix naturelle choisie : son module revient s'il avait été décoché à l'installation
      if (p === "voice.mode" && v === "neural" && S("modules.voice") === false) await setSetting("modules.voice", true);
      if (p === "voice.mode" && v === "neural" && nvInfo && !nvInfo.installed && !nvInfo.installing) toast("Installe d'abord la voix naturelle (bouton ci-dessous)", "warn");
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
  const r = await numpad({ title: `Sensibilité du ${name} (×)`, value: g[axis] ?? 1, decimals: 1, min: 0.1, max: 10, presets: [1, 2, 2.5, 3, 4] });
  if (r) await setSetting("headtrack.gain", { ...g, [axis]: r.value });
}

async function combo(title, path, cur) {
  const v = await keyboard({ title, value: cur || "", placeholder: "ex. ctrl+alt+shift+f11", ico: "keyboard", suggest: (x) => ["ctrl+alt+shift+f11", "ctrl+alt+shift+f12", "ctrl+shift+m", "ctrl+shift+d", "f13", "f14"].filter((s) => s.startsWith(x.toLowerCase())) });
  if (v == null) return false;
  if (v === "") { await setSetting(path, ""); return true; }
  const r = await H.keys.check(v);
  if (!r.ok) { toast(r.msg, "warn"); return false; }
  await setSetting(path, v.toLowerCase());
  toast("Raccourci : " + r.label, "ok");
  return true;
}

const ACTS = {
  ...ACTES_TAB, ...ACTES_HUD, ...ACTES_CLIPS, ...ACTES_IA,
  clToucheGarde() { return combo("Garder un clip : quelle touche ?", "clips.toucheGarde", S("clips.toucheGarde")); },
  clToucheRec() { return combo("Filmer, arrêter : quelle touche ?", "clips.toucheRec", S("clips.toucheRec")); },
  boot: () => { demarrage({ seul: true }); },
  veilleVoir: () => { VE.ouvre(); },
  async veilleFichier() { const r = await H.veille.choisir(); if (r && r.ok) { toast("C'est ton écran de veille", "ok"); draw(); } else if (r && !r.canceled) toast(r.msg || "Fichier illisible", "warn"); },
  radadaAides() { choisitAides(() => draw()); },
  async veilleScenes() {
    const l = Object.entries(await VE.scenes());
    sheet({ title: "Les scènes", ico: "app", size: "lg", onClose: () => draw(), body: (el, close) => {
      el.innerHTML = `<div class="vs-choix">${l.map(([k, s]) => row(esc(s.nom), esc(s.dit), `<button class="btn small ghost" data-voir="${k}">${icon("play")}<span>Voir</span></button><i class="sw" data-s="${k}"></i>`)).join("")}</div>`;
      const sans = new Set(S("veille.sans", []));
      for (const n of el.querySelectorAll("[data-s]")) {
        const met = toggle(n, !sans.has(n.dataset.s), async (oui) => {
          if (!oui && sans.size >= l.length - 1) { met(true); return toast("Garde au moins une scène, ou choisis « Rien »", "warn"); }
          sans[oui ? "delete" : "add"](n.dataset.s); await setSetting("veille.sans", [...sans]);
        });
      }
      onTap(el, "[data-voir]", (b) => { close(true); VE.ouvre(b.dataset.voir); });
    } });
  },
  async passphrase() { const v = await keyboard({ title: "Passphrase du jeu", placeholder: "Telle qu'affichée dans le jeu", ico: "keyboard", max: 200 }); if (v) { await H.settings.setSecret("passphrase", v); toast("Passphrase enregistrée (chiffrée)", "ok"); } },
  async address() { const v = await keyboard({ title: "Adresse de la télémétrie", value: S("game.address"), ico: "link" }); if (v && /^[\w.-]+:\d+$/.test(v)) await setSetting("game.address", v); else if (v) toast("Format attendu : hôte:port", "warn"); },
  tuto() { tutoriel(); },
  images60() { guide60().catch((e) => console.error("[60 images]", e)); },
  async teleDiag() {
    if (diagRes && diagRes.busy) return;
    diagRes = { busy: true, steps: diagRes && diagRes.steps };
    draw();
    try { diagRes = await H.telemetry.diag(); } catch (e) { diagRes = { steps: [{ ok: false, label: "Test", detail: e.message }] }; }
    draw();
  },
  async teleUsePort() { if (diagRes && diagRes.found) { await setSetting("game.address", diagRes.found); toast("Adresse changée : " + diagRes.found, "ok"); diagRes = null; draw(); } },
  async refreshActions() {
    const r = (await H.telemetry.refreshActions().catch((e) => ({ reason: e.message }))) || {};
    toast(r.ok ? `${r.count} commandes reçues du jeu` : `Le jeu n'a pas donné sa liste : ${r.reason || "pas de réponse"}`, r.ok ? "ok" : "warn");
  },
  async display() {
    const ds = await H.app.displays();
    const v = await choose({ title: "Écran de Helm", items: [{ id: "auto", label: "Automatique", sub: "Écran tactile secondaire, sinon le plus petit", icon: "app" }, ...ds.map((d) => ({ id: String(d.id), label: d.label, sub: `${d.w}×${d.h}${d.primary ? " · principal" : ""}${d.touch ? " · tactile" : ""}${d.current ? " · actuel" : ""}`, icon: d.touch ? "hand" : "app" }))], value: String(S("display.target", "auto")) });
    if (v) { await setSetting("display.target", v); toast("Pris en compte au prochain lancement de Helm", ""); }
  },
  theme() {
    sheet({ title: "Ton thème", ico: "app", size: "lg", body: (el, close) => {
      const cur = S("display.theme", "helm");
      el.innerHTML = `<div class="th-grid">${Object.entries(THEMES).map(([id, t]) => `<button class="th-c${id === cur ? " on" : ""}" data-id="${id}"><span class="th-v"><i></i><i></i><i></i></span><b>${esc(t.nom)}</b><small>${esc(t.dit)}</small></button>`).join("")}</div>`;
      for (const b of el.querySelectorAll(".th-c")) {
        for (const [k, v] of Object.entries(variables(b.dataset.id))) b.style.setProperty(k, v);
        const a = THEMES[b.dataset.id].acc; if (a) b.style.setProperty("--th", a.join(", "));
      }
      onTap(el, ".th-c", async (b) => { await setSetting("display.theme", b.dataset.id); close(true); draw(); });
    } });
  },
  async idleSec() { const r = await numpad({ title: "Délai d'inactivité (secondes)", value: S("nav.idleSec"), min: 5, max: 600, presets: [10, 20, 30, 60] }); if (r) await setSetting("nav.idleSec", Math.round(r.value)); },
  testVoice() { speak("Helm en ligne. Train sorti, détection du sol active.", { force: true }); },
  async nvInstall() {
    if (!(await confirmHold({ title: "Installer la voix naturelle ?", ico: "download", label: "Maintenir pour installer", danger: false,
      text: "Téléchargement unique d'environ 5,4 Go (7,5 Go sur le disque, dans le dossier de Helm) : Python (paquet officiel, nuget.org, 14 Mo), PyTorch pour ta carte graphique (pytorch.org, 2,6 Go), les modules de la voix (pypi.org, 0,2 Go) et le modèle Qwen3-TTS (Hugging Face, 2,5 Go). Ensuite tout fonctionne sans connexion ; l'ancienne voix Piper est effacée." }))) return;
    toast("Téléchargement de la voix naturelle : suis la progression ici", "");
    const r = await H.nv.install();
    nvInfo = r;
    if (r.installed) { await setSetting("voice.mode", "neural"); speak("Voix de bord en ligne. Bonjour, commandant.", { force: true }); toast("Voix naturelle installée", "ok"); }
    else toast("Installation impossible : " + (r.error || "erreur"), "warn");
  },
  async sttFast() {
    if (!(await confirmHold({ title: "Installer l'écoute rapide ?", ico: "download", label: "Maintenir pour installer", danger: false,
      text: "Téléchargement unique : le moteur whisper.cpp pour processeur (GitHub, environ 5 Mo) et le modèle « small » (Hugging Face, 190 Mo). Utilisé seulement pendant que Star Citizen tourne ; tout reste sur ce PC." }))) return;
    await H.stt.installFast();
  },
  async sttInstall() {
    if (!(await confirmHold({ title: "Installer Whisper ?", ico: "download", label: "Maintenir pour installer", danger: false,
      text: "Téléchargement unique : le moteur whisper.cpp (GitHub ; 700 Mo pour la version carte graphique NVIDIA, sinon 9 Mo) et le modèle large-v3-turbo (Hugging Face, 547 Mo, s'il manque). Ta voix est ensuite retranscrite sur ce PC, sans connexion." }))) return;
    await H.stt.install();
    draw();
  },
  async aiInstall() {
    if (!(await confirmHold({ title: "Installer l'IA locale ?", ico: "download", label: "Maintenir pour installer", danger: false,
      text: "Téléchargement unique d'environ 9,5 Go : le moteur Ollama (GitHub, 1,7 Go), le modèle Mistral NeMo (ollama.com, 7 Go) et Whisper pour comprendre ta voix (0,5 Go). Tout reste dans le dossier de Helm et tourne sur ce PC, sans connexion ensuite." }))) return;
    await H.ai.install();
    toast("Installation de l'IA locale lancée : suis la progression ici", "");
    draw();
  },
  async nvVoices() {
    const list = (nvInfo && nvInfo.voiceList) || await H.nv.voices().catch(() => []);
    const id = await choose({ title: "Écouter une voix", ico: "play", items: list.map((v) => ({ id: v.id, label: v.name, sub: v.role, icon: v.id === "iris" ? "heart" : "broadcast" })) });
    if (!id) return;
    const v = list.find((x) => x.id === id), f = v && v.g === "f";
    hearVoice(id, id === "iris" ? "Bonjour, capitaine. Tous les systèmes sont au vert, je reste avec toi." : id === "systeme" ? "Alerte système. Manette absente." : `Charlie Delta quatre, ici ${f ? "la contrôleuse" : "le contrôleur"} de la station. Atterrissage autorisé, suivez le balisage.`);
  },
  async sysVoice() {
    const list = (nvInfo && nvInfo.voiceList) || await H.nv.voices().catch(() => []);
    const items = list.map((v) => ({ id: v.id, label: v.id === "systeme" ? v.name + " (recommandée)" : v.name, sub: v.id === "systeme" ? "Voix neutre, faite pour Helm, utilisée par personne d'autre" : v.role, icon: v.id === "systeme" ? "chip" : v.id === "iris" ? "heart" : "broadcast" }));
    items.sort((a, b) => (b.id === "systeme") - (a.id === "systeme"));
    const id = await choose({ title: "Voix des alertes système", ico: "alert", value: S("voice.system", "systeme"), items });
    if (!id) return;
    await setSetting("voice.system", id);
    speakSystem("Voix système active.", { force: true });
  },
  hearSys() { speakSystem("Alerte système. Température de la carte graphique élevée.", { force: true }); },
  async irisCall() { const v = await keyboard({ title: "Elle t'appelle…", value: S("assistant.callMe"), max: 30, suggest: (x) => ["capitaine", "commandant", "pilote", "mon cœur"].filter((s) => s.startsWith(x.toLowerCase())) }); if (v) await setSetting("assistant.callMe", v.trim()); },
  async irisPseudoSay() {
    const ps = myPseudo();
    const v = await keyboard({ title: `Prononciation de ${ps}`, value: S("assistant.pseudoSay", "") || ps, placeholder: "Comme il se dit, à la française", max: 60, ico: "bubble" });
    if (v == null) return;
    await setSetting("assistant.pseudoSay", v === ps ? "" : String(v).trim());
    ACTS.hearPseudo();
  },
  hearPseudo() { const ps = myPseudo(); if (ps) hearVoice("iris", `Bien reçu, ${ps}. Je reste avec toi.`); },
  async sayAdd() {
    const w = await keyboard({ title: "Mot que la voix prononce mal", placeholder: "Tel qu'il s'écrit (nom de station, de vaisseau…)", max: 60, ico: "bubble" });
    if (!w) return;
    const say = await keyboard({ title: `Comment dire « ${w} » ?`, value: w, placeholder: "Comme il se dit, à la française", max: 120, ico: "bubble" });
    if (!say || say === w) return;
    const list = (S("voice.sayAs", []) || []).filter((x) => x.w.toLowerCase() !== w.toLowerCase());
    await setSetting("voice.sayAs", [...list, { w: String(w).trim(), say: String(say).trim() }].slice(-100));
    hearVoice("iris", w);
  },
  async moiApprendre() { await apprendre(); },
  async forceVoix() { await forceVoix(); },
  async histoire() { await ouvreHistoire(); },
  histoireVoix() { HIST.voixSeules().then((v) => v && toast(`${v.faites} phrases sur ${v.sur} ont leur voix`, v.faites >= v.sur ? "ok" : "warn")); },
  async histoireOublie() { if (await confirmHold({ title: "Effacer ton histoire ?", text: "Tes réponses et ce qu'elle en a tiré sont supprimés de ce PC.", ico: "trash" })) { await HIST.effacer(); toast("Histoire effacée", "ok"); } },
  async confZero() { if (await confirmHold({ title: "Repartir de zéro avec Iris ?", text: "La lettre redevient illisible, tu pourras la rouvrir. Tes choix et sa confiance sont effacés. Elle garde ses souvenirs de vol. C'est ce qui lui fait le plus peur.", ico: "trash" })) { const i = window.HelmApp && window.HelmApp.iris; if (i) await i.deZero(); } },
  async moiOublier() { if (await confirmHold({ title: "Oublier ma voix ?", text: "L'empreinte est effacée de ce PC, et Iris obéit à nouveau à toutes les voix.", ico: "trash" })) { await H.moi.oublie(); toast("Voix oubliée", "ok"); } },
  async rapAdd() {
    const l = rappels(), v = await choose({ title: "Me rappeler de…", ico: "check", items: [...PROPOSES.filter((x) => !l.includes(x)).map((x) => ({ id: x, label: x.replace(/^./, (c) => c.toUpperCase()), icon: "check" })), { id: "*", label: "Autre chose…", sub: "Écris-le, en commençant par un verbe", icon: "keyboard" }] });
    if (!v) return;
    const t = v === "*" ? await keyboard({ title: "Me rappeler de…", placeholder: "brancher le casque", max: 60, ico: "check" }) : v;
    if (t && t.trim()) await setSetting("session.rappels", [...l.filter((x) => x !== minus(t.trim())), minus(t.trim())].slice(0, 6));
  },
  async mutePad() {
    const r = await choisirBouton("Couper sa voix : quel bouton ?");
    if (!r) return;
    await setSetting("assistant.mutePad", r);
    toast(`Couper ou remettre sa voix : ${r.name}, bouton ${r.button + 1}`, "ok");
  },
  async mutePadClear() { await setSetting("assistant.mutePad", null); },
  async phAction() { const v = await phChoisir(phAction); if (v) phAction = v; },
  async phTexte() { const t = await phSaisir(phTexte); if (t != null) phTexte = minus(t.trim()); },
  async phMic() { const t = await phEntendre("dicter"); if (t) phTexte = minus(t); },
  async phEssai() { const t = await phEntendre("essai"); if (t) phEssai = { t, r: comprend(t, true) }; },
  async phAdd() {
    if (!phAction || !phTexte) return;
    if (await phGarder(phTexte, phAction)) { toast(`« ${phTexte} » ajoutée`, "ok"); phTexte = ""; }
  },
  async irisPseudo() { const v = await keyboard({ title: "Ton pseudo en jeu", value: S("assistant.pseudo", ""), max: 32, ico: "people" }); if (v != null) await setSetting("assistant.pseudo", String(v).trim()); },
  async irisModel() {
    const b = await H.as.brain(true);
    const v = await choose({ title: "Modèle de l'IA locale", items: b.models.map((m) => ({ id: m.name, label: m.name, sub: m.sizeGb ? m.sizeGb + " Go" : "", icon: "chip" })), value: b.model });
    if (v) await setSetting("assistant.model", v);
  },
  irisPlace() { emplacement(); },
  irisHello() { const i = window.HelmApp && window.HelmApp.iris; if (i) i.event("hello"); },
  irisAsk() { const i = window.HelmApp && window.HelmApp.iris; if (i) i.ask(); },
  // ---- suivi de la tête intégré
  async htCamera() {
    let list = [];
    try { list = await HT.cameras(); } catch {}
    const v = await choose({ title: "Caméra du suivi", ico: "head", value: S("headtrack.camera", ""), empty: "Aucune caméra détectée",
      items: [{ id: "", label: "Automatique", sub: "la caméra de ton profil, sinon la première", icon: "app" }, ...list.map((c) => ({ id: c.id, label: c.label, icon: "eye" }))] });
    if (v == null) return;
    await setSetting("headtrack.camera", v);
    await setSetting("headtrack.cameraLabel", v ? (list.find((c) => c.id === v) || {}).label || "" : "");
  },
  async holoShields() { const v = await choose({ title: "Boucliers du vaisseau en 3D", ico: "shields", value: S("holo.shields", "coque"), items: BOUCLIERS.map(([id, label]) => ({ id, label })) }); if (v) await setSetting("holo.shields", v); },
  async htThreshold() { const r = await numpad({ title: "Seuil de luminosité (1 à 254)", value: S("headtrack.threshold", 128), min: 1, max: 254, presets: [17, 60, 128, 200] }); if (r) await setSetting("headtrack.threshold", Math.round(r.value)); },
  async htFov() { const r = await numpad({ title: "Champ de vision diagonal (degrés)", value: S("headtrack.fov", 56), min: 20, max: 150, presets: [56, 60, 75, 90] }); if (r) await setSetting("headtrack.fov", r.value); },
  async htClip() {
    const c = S("headtrack.clip", {}) || {};
    const k = await choose({ title: "Mesures du clip", ico: "head", items: [
      { id: "ty", label: "LED haute : hauteur", sub: c.ty + " mm" }, { id: "tz", label: "LED haute : recul", sub: c.tz + " mm" },
      { id: "by", label: "LED basse : hauteur", sub: c.by + " mm" }, { id: "bz", label: "LED basse : recul", sub: c.bz + " mm" }] });
    if (!k) return;
    const r = await numpad({ title: "Distance en mm depuis la LED du milieu", value: c[k], min: 0, max: 300 });
    if (r) await setSetting("headtrack.clip", { ...c, [k]: r.value });
  },
  async htSimple() { await setSetting("headtrack.curves", {}); await setSetting("headtrack.imported", ""); toast("Sensibilité simple (multiplicateurs)", "ok"); },
  async htGain_yaw() { return htGain("yaw", "lacet"); },
  async htGain_pitch() { return htGain("pitch", "tangage"); },
  async htGain_roll() { return htGain("roll", "roulis"); },
  async htCenter() { const r = await H.ht.center(); toast(r && r.ok === false ? r.msg || "Échec" : "Tête centrée", r && r.ok === false ? "warn" : "ok"); },
  htRetry() { if (!S("headtrack.enabled")) return toast("Le suivi intégré n'est pas activé", "warn"); HT.retryNow(); },
  async htPad() {
    const r = await choisirBouton("Centrer : quel bouton ?");
    if (!r) return;
    await setSetting("headtrack.centerPad", r);
    toast(`Centrer : ${r.name}, bouton ${r.button + 1}`, "ok");
    draw();
  },
  async htPadClear() { await setSetting("headtrack.centerPad", null); draw(); },
  async demoOn() { await switchDemo(true); },
  async demoOff() { await switchDemo(false); },
  // Micro de l'assistante : celui de ton casque, au choix (par défaut : celui de Windows)
  async extGo() { await EXT.bascule(); },
  async cableSite() { await H.externe.site(); toast("Page de VB-CABLE ouverte dans ton navigateur", "ok"); },
  async cableOut() {
    let list = [];
    try { list = await EXT.outputs(); } catch {}
    const items = [{ id: "", label: "Détection automatique", sub: "le premier câble virtuel trouvé", icon: "broadcast" }, ...list.map((m) => ({ id: m.id, label: m.label, icon: "broadcast" }))];
    const v = await choose({ title: "Câble audio virtuel", items, value: S("externe.out", ""), ico: "broadcast" });
    if (v == null) return;
    await setSetting("externe.outLabel", v ? (list.find((m) => m.id === v) || {}).label || "" : "");
    await setSetting("externe.out", v);
  },
  async irisMic() {
    let list = [];
    try { list = await microphones(); } catch {}
    const items = [{ id: "", label: "Micro par défaut de Windows", sub: "suit le réglage de Windows", icon: "mic" }, ...list.map((m) => ({ id: m.id, label: m.label, icon: "mic" }))];
    const v = await choose({ title: "Micro de l'assistante", items, value: S("assistant.mic", ""), ico: "mic" });
    if (v == null) return;
    await setSetting("assistant.micLabel", v ? (list.find((m) => m.id === v) || {}).label || "" : "");
    // La force de ta voix ne vaut que pour le micro qui l'a mesurée
    if (v !== S("assistant.mic", "") && S("assistant.force", 0) > 0) { await setSetting("assistant.proche", false); await setSetting("assistant.force", 0); }
    await setSetting("assistant.mic", v);
    toast("Micro : " + (S("assistant.micLabel", "") || "celui de Windows"), "ok");
    draw();
  },
  async htCenterKey() { await combo("Touche « Centrer la vue »", "headtrack.centerKey", S("headtrack.centerKey")); },
  async enGet() { phInfo = { ...phInfo, travail: "recherche" }; draw(); if (S("modules.phrases") === false) await setSetting("modules.phrases", true); phInfo = await H.enreg.installer(); draw(); if (!phInfo.travail) toast(phInfo.detail || `${nbF(phInfo.n)} phrases sur ce PC`, phInfo.detail ? "warn" : "ok"); },
  async enCheck() { phInfo = await H.enreg.verifier(); draw(); if (phInfo.detail) toast(phInfo.detail, "warn"); else if (!phInfo.nouveau) toast("C'est le pack le plus récent", "ok"); },
  async enDel() { await setSetting("modules.phrases", false); phInfo = await H.enreg.retirer(); draw(); toast("Phrases retirées : Iris les fabrique elle-même", "ok"); },

  async raPlay() { const r = await window.HelmApp.iris.radio.maintenant(); if (r.ok === false) toast(r.msg, "warn"); },
  async langue() { const r = await H.app.langue(document.documentElement.lang === "en" ? "fr" : "en").catch(() => null); if (!r || !r.ok) toast((r && r.msg) || "La langue n'a pas pu être changée", "warn"); },
  async spStore() { const r = await H.spotify.store(); if (r && r.ok) toast(r.demo ? "Démo : le Microsoft Store n'est pas ouvert" : "Page de Spotify ouverte dans le Microsoft Store", "ok"); else toast((r && r.msg) || "Ouverture impossible", "warn"); },
  dcMute() { return combo("Raccourci micro de Discord", "discord.muteKey", S("discord.muteKey")); },
  dcDeaf() { return combo("Raccourci casque de Discord", "discord.deafKey", S("discord.deafKey")); },
  dcLive() { return combo("Raccourci Go Live de Discord", "discord.goLiveKey", S("discord.goLiveKey")); },
  dcClip() { return combo("Raccourci clip de Discord", "discord.clipKey", S("discord.clipKey")); },
  async export() { const r = await H.settings.exportProfile(); if (r && r.ok) toast("Réglages exportés", "ok"); },
  async import() {
    if (!(await confirmHold({ title: "Importer des réglages ?", text: "Tes réglages actuels seront remplacés (tes secrets, tes modules, ton micro et tes chemins sont gardés).", label: "Maintenir pour importer", danger: false }))) return;
    const r = await H.settings.importProfile();
    if (r && r.ok) toast("Réglages importés", "ok"); else if (r && !r.canceled) toast(r.msg || "Fichier refusé", "warn");
  },
  ...Object.fromEntries(Object.entries(ACTES).map(([k, f]) => [k, () => f(draw)])),
  patchVoir() { bus.emit("patch-voir"); },
  versionVoir() { import("./version.js").then((m) => m.verifieVersion()); },
  donneesMaj() { H.donnees.maj(); toast("Helm reprend les données du jeu", "ok"); },
  openData() { H.app.openData(); },
  openLogs() { H.app.openLogs(); },
  aide() { aide("bienvenue"); },
  reload() { H.app.reload(); },
  quit: () => quitter(),
  async rapGo() { if (!(await RAP.previens())) return; await RAP.demarre(); toast("Mesure lancée. Tu peux jouer", "ok"); },
  rapStop: () => RAP.arrete(),
  async rapVoir() { const r = await RAP.ouvre(); if (r && !r.ok) toast(r.msg || "Rapport introuvable", "warn"); },
  async rapGarde() { const r = await RAP.enregistre(); if (r && r.ok) toast("Rapport enregistré", "ok"); else if (r && !r.canceled) toast(r.msg || "Enregistrement impossible", "warn"); },
};

// Résumé de LICENCE.txt (à la racine du code). Les adresses sont dans main/index.js (SITES)
const SOURCES = [["uex", "uexcorp.space", "Prix et boutiques"], ["api", "api.star-citizen.wiki", "Plans, objets et lieux"], ["wiki", "starcitizen.tools", "Textes, licence CC BY-SA 4.0"], ["fleetyards", "fleetyards.net", "Vaisseaux en 3D, recettes de CRAFTING, et secours du wiki"]];
function legal() {
  sheet({ title: "Mentions légales", ico: "locks", size: "md", cls: "legal", body: (el) => {
    el.innerHTML = `<p><b>Helm ${esc(store.info.version || "")} · © 2026 Deadspyer. Tous droits réservés.</b></p>
      <p>Développé grâce à Claude, l'IA d'Anthropic.</p>
      <p>Le code de Helm ne peut être ni copié ni réutilisé sans l'accord de son auteur. Les développeurs autorisés ont une phrase secrète.</p>
      <p>Projet gratuit, indépendant et non officiel, ni approuvé ni soutenu par Roberts Space Industries ou Cloud Imperium Games. Star Citizen et ses données leur appartiennent.<br><span lang="en">This is an unofficial Star Citizen fan site, not affiliated with the Cloud Imperium group of companies. All content on this site not authored by its host or users are property of their respective owners. © 2012-2026 Cloud Imperium Rights LLC and Cloud Imperium Rights Ltd.</span></p>
      <p>La radio et l'histoire d'Iris sont des fictions de fan.<br><span lang="en">This is a work of fan fiction. All characters, places, events, ships, and ship designs, and other content originating from Star Citizen, Squadron 42, or other content produced or created by its publishers or developers, are the property of Cloud Imperium Rights LLC and Cloud Imperium Rights Limited.</span></p>
      <p><b>Ton matériel.</b> Une IA à côté du jeu fait travailler et chauffer la carte graphique, le processeur et la mémoire. Suis les configurations conseillées, et surveille les températures. Helm est fourni tel quel : dans les limites permises par la loi, son auteur n'est pas responsable d'une panne, d'un dégât matériel ou d'une perte de données, en particulier si ces configurations ne sont pas respectées.</p>
      <p>Merci à ceux qui partagent leurs données. Touche un nom pour ouvrir son site.</p>
      <div class="legal-sites">${SOURCES.map(([k, n, q]) => `<button data-site="${k}"><b>${n}</b><small>${q}</small></button>`).join("")}<button data-site="rsi"><b>Star Citizen</b><small>Le site officiel du jeu</small></button></div>
      <p><button class="legal-contact legal-fy" data-site="fleetyards" lang="en"><img src="images/fleetyards-icon-128.png" width="32" height="32" alt="">Ship data, images and 3D models from FleetYards.net</button></p>
      <p>Signatures de scan : cryon.rocks. Fracturation : d'après Regolith Co.</p>
      <p>Titres, pochettes et logo Spotify : à Spotify AB et à leurs ayants droit. Spotify n'édite pas Helm.</p>
      <p>ChatGPT, Mistral, Claude et OpenRouter appartiennent à OpenAI, Mistral AI, Anthropic et OpenRouter. Aucun n'édite ni ne soutient Helm. Relier ton compte à Iris est un choix, payant et à tes risques.</p>
      <p>Une question, un souci : le serveur Discord de Helm.${store.info.contact ? ` <button class="legal-contact" data-site="contact">Ouvrir Discord</button>` : ""}</p>
      <p class="dim">Texte complet et licences des bibliothèques : LICENCE.txt, dans le dossier de Helm.</p>
      <button class="legal-wiki" aria-label="Wiki de Helm, pour les développeurs">${icon("planet")}</button>`;
    onTap(el, "[data-site]", async (b) => { const r = await H.app.site(b.dataset.site); if (!r || !r.ok) toast("Le site ne s'ouvre pas", "warn"); });
    tap(el.querySelector(".legal-wiki"), async () => { const r = await H.app.wiki(); toast(r && r.ok ? "Wiki ouvert dans le navigateur" : (r && r.msg) || "Wiki introuvable", r && r.ok ? "ok" : "warn"); });
  } });
}

function mount(el) {
  root = el;
  el.innerHTML = `<div class="sp-body set-grid"><nav class="set-nav card">${SECTIONS.map((s, i) => `<button data-n="${i}"${s.nom ? ` class="set-iris"` : ""}>${icon(s.icon)}<span>${s.label}</span>${icon("chevron", "chev")}</button>`).join("")}<button class="set-legal">Mentions légales</button></nav>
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
