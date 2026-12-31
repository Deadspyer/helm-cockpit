// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Réglages de Helm : tables « settings » et « secrets » de la base SQLite helm.db (%APPDATA%\helm-panel).
// L'ancien settings.json est repris une fois ; il reste en place, intact, comme copie de secours.
// Les secrets (passphrase du jeu, secret Discord) sont chiffrés par Windows (DPAPI via
// safeStorage) et ne sortent jamais vers la page : elle ne voit que « renseigné / vide ».
const fs = require("fs");
const path = require("path");
const { EventEmitter } = require("events");
const { safeStorage } = require("electron");

const SECRET_KEYS = ["passphrase", "discordSecret", "discordToken", "spotifyToken", "maVoix", "tablettes", "iaChatgpt", "iaMistral", "iaClaude", "iaOpenrouter"];
// Réglages propres à ce PC : vidés dans un profil exporté, jamais remplacés par ceux d'un profil importé
// (l'adresse du jeu surtout : la phrase de liaison part à cette adresse ; un module allumé, lui, se télécharge)
const LOCAUX = ["game.address", "modules", "scan.display", "binds.file", "binds.dir", "binds.depart", "spotify.clientId", "discord.clientId",
  "display.target", "display.winBounds", "display.startWithWindows", "assistant.mic", "assistant.micLabel", "assistant.maVoix", "assistant.proche", "assistant.force", "assistant.ecart", "externe.out", "externe.outLabel", "headtrack.camera", "headtrack.cameraLabel", "headtrack.centerPad", "assistant.mutePad", "assistant.iaOu", "assistant.iaMachine", "ligne", "position.pad", "position.pingPad", "headtrack.imported", "accueil", "tablette", "hud.ecran", "clips.dossier", "clips.padGarde", "clips.padRec", "veille.fichier", "pc.hwinfoPid"];

const DEFAULTS = {
  version: 6,
  game: { address: "127.0.0.1:2942", enabled: true },
  accueil: { tuto: 0, liaisons: false, images60: false, histoire: 0, jeu: "" }, // déjà vus : « Bien démarrer » (nombre de fois), la fenêtre « Relier Discord et Spotify », le guide des 60 images, la fiche du personnage (nombre de fois), la version du jeu
  maj: { helm: true }, // au démarrage, Helm regarde si une version plus récente est en ligne
  display: { target: "auto", scale: "1", themeShip: true, theme: "helm", windowed: false, noFocus: true, hideTaskbar: true, startWithWindows: false, keepAwake: false, winBounds: null, explain: false, boot: true, bootSound: true, bootVol: 0.8 },
  // Écran de veille : scenes | fichier | rien ; minutes sans toucher Helm ; scènes laissées de côté ; image ou vidéo du joueur
  veille: { quoi: "scenes", min: "10", sans: [], fichier: "" },
  // Navigation automatique : "idle" = seulement si l'écran n'a pas été touché depuis idleSec
  nav: { auto: "idle", idleSec: 20 },
  // mode : off | win (voix Windows) | neural (voix naturelle Qwen3-TTS, locale)
  // Par défaut la voix naturelle ; tant qu'elle n'est pas installée, Helm prend la voix Windows
  // reverb : off | light | medium (salle autour de la voix naturelle) ; radio : filtre « IA de bord »
  // sayAs : tes prononciations [{ w: « écrit », say: « dit » }], pour la voix naturelle
  // jeuLibre : en jeu, ni voix fabriquée ni IA locale, seulement les phrases déjà enregistrées
  voice: { mode: "neural", approachCallouts: true, gearCallout: true, volume: 0.7, radio: false, reverb: "light", reverbAmt: 12, approachBeep: true, beepVol: 0.15, radioVol: 0.7, sayAs: [], system: "systeme", jeuLibre: false },
  // Assistante de bord : caractère, bavardage, questions, réponses à la voix, IA locale (Ollama)
  assistant: { enabled: true, name: "Iris", temper: "elegante", callMe: "capitaine", pseudo: "", pseudoSay: "", chatter: "normal", followSec: 8, sousTitres: true, questions: true, voiceAnswers: true, useBrain: true, voiceCommands: true, model: "", wake: true, mic: "", micLabel: "", muteDiscord: true, aiCommands: true, bulle: "oeil", histoireDiscord: false, feteDiscord: true, maVoix: false, maVoixNiveau: "normal", proche: false, procheNiveau: "normal", force: 0, ecart: 0, bruit: true, bruitNiveau: "normal", mutePad: null, iaOu: "pc", iaMachine: "" }, // iaOu : où tourne son IA, « pc », « machine » (à l'adresse iaMachine, sur le réseau local) ou « ligne »
  // L'IA en ligne du joueur (services/ia-ligne.js) : son fournisseur, l'avertissement accepté, le plafond par jour, le compte du jour ; modele : petit ou gratuit, chez OpenRouter ; client et hote : ce que la connexion ChatGPT demande de garder
  ligne: { qui: "", accord: "", plafond: 30, compte: { jour: "", n: 0 }, modele: "petit", client: "", hote: "" },
  // Ce qu'Iris te rappelle quand tu fermes le jeu (« brancher le casque »)
  session: { rappels: [] },
  // Suivi de la tête intégré : source « clip » (3 LED infrarouges) ou « face » (webcam).
  // Courbes : points [entrée, sortie] en degrés / cm. centerKey, toggleKey : raccourcis valables aussi en jeu.
  headtrack: {
    enabled: false, source: "clip", camera: "", cameraLabel: "", fps: 60, fov: 56,
    threshold: 128, minPoint: 2.5, maxPoint: 15, clip: { ty: 40, tz: 30, by: 70, bz: 80 },
    smooth: "moyen", translation: true, curves: {}, gain: { yaw: 3, pitch: 2.5, roll: 1, x: 1, y: 1, z: 1 },
    invert: { yaw: false, pitch: false, roll: false, x: false, y: false, z: false }, imported: "",
    axes: { yaw: true, pitch: true, roll: true, x: true, y: true, z: true }, centerPad: null, smoothLvl: null,
    centerKey: "ctrl+alt+shift+f11", toggleKey: "ctrl+alt+shift+f12",
  },
  discord: { clientId: "", goLiveKey: "", muteKey: "", deafKey: "", clipKey: "" },
  spotify: { clientId: "", autoLaunch: true, baisse: true, baisseNiv: 0.3 }, // baisse : la musique descend quand Helm parle et en combat, à ce niveau
  // Radio Fréquence Orbite : un passage toutes les « rythme » chansons (« 2-3 » : deux ou trois, au hasard) ; iris : elle réagit parfois ; partie : la radio parle de ce qui vient d'arriver en jeu ; horsJeu : aussi sans le jeu
  radio: { enabled: true, rythme: "2-3", volume: 0.7, iris: true, partie: true, horsJeu: false, panneau: true },
  mixer: { hidden: ["Helm", "electron"] },
  social: { chatKey: "enter", showKey: "", charDelayMs: 14, openDelayMs: 140, favorites: ["/wave1", "/salute1", "/agree", "/point2", "/cheer3"], quick: ["o7", "Merci !", "J'arrive", "Besoin d'aide ?", "Bien joué !", "Je décolle"] },
  // Triangle d'énergie : raccourcis du jeu, utilisés si le jeu ne propose pas la commande lui-même
  power: { ordre: 0, wpn: "f5", eng: "f6", shd: "f7", reset: "f8", wpnDn: "alt+f5", engDn: "alt+f6", shdDn: "alt+f7", wpnMax: "", wpnMin: "", engMax: "", engMin: "", shdMax: "", shdMin: "", qtUp: "", qtDn: "", radUp: "", radDn: "", coolUp: "", coolDn: "", lifeUp: "", lifeDn: "", mineUp: "", mineDn: "", recupUp: "", recupDn: "", tracUp: "", tracDn: "", pips: 4 },
  // Boucliers et missiles : touches du jeu (pas de commande dans la télémétrie). Boucliers : pavé numérique par défaut du jeu.
  shields: { front: "num8", back: "num2", left: "num4", right: "num6", reset: "num5" },
  // Hologramme de COCKPIT : boucliers murs | coque | barrettes | bulle | lignes | points | facettes | plasma | arcs ; inclinaison leger | moyen | fort avec le manche, dans l'atmosphère
  holo: { shields: "coque", follow: true, tilt: "fort", invert: false },
  missiles: { mode: "", type: "", more: "", less: "" },
  // Combat et minage : touches du jeu (commandes absentes de la télémétrie)
  combat: { presetPrev: "", presetNext: "", turretRecenter: "", turretGyro: "", turretEsp: "", precision: "", decoy: "h", noise: "j" }, // decoy, noise : les touches d'origine du jeu
  mining: { pwrUp: "", pwrDn: "", fire: "" },
  // Au démarrage de n'importe quel vaisseau. Ce qui est propre à chacun est dans HANGAR (mémoire « hangar.depart »)
  demarrage: { radio: false, annonces: true },
  // Positions de caméra : la touche tenue, puis le pavé numérique (celles d'origine du jeu). v1 à v9 : y aller, g1 à g9 : l'enregistrer,
  // quand tu leur as donné leur propre touche dans le jeu
  camera: { tient: "f4", base: "f4+num*", ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((n) => [["v" + n, ""], ["g" + n, ""]])) }, // v : aller à la vue, g : la garder. Vide : la touche à tenir, puis le pavé numérique
  // Enchaîner les étapes (core/suite.js) : un ordre, plusieurs commandes du jeu. Coupé d'origine, sauf radada et chat (il faut sa touche, social.showKey)
  enchaine: { on: false, demarrage: true, radada: false, atterrissage: true, chat: false, repris: 0, aides: ["couple", "esp", "prox"] },
  // Écrans du cockpit (HANGAR › Réglages du vaisseau) : choisir l'écran 1 à 10, puis sa page. Le jeu ne les propose pas en direct
  mfd: { e1: "", e2: "", e3: "", e4: "", e5: "", e6: "", e7: "", e8: "", e9: "", e10: "", p: { etat: "", cible: "", comms: "", config: "", vol: "", diag: "", ress: "", scan: "" } },
  // Demandes affichées par le jeu (invitation de groupe…) : touches d'origine du jeu, [ et ] = ^ et $ en AZERTY
  notif: { accept: "^", decline: "$" },
  // Frein à main : touche du jeu gardée enfoncée (« Spacebrake », X d'origine)
  flight: { brake: "x", autoland: "n", esp: "", prox: "", stab: "" },
  fuel: { h2: 15, qt: 20 },
  takeoff: { check: true, fuel: 95, hull: 98 }, // contrôle avant la demande de décollage (%)
  console: { key: "²" },
  // Communication externe (Iris, la radio et la musique dans ton salon Discord) : toujours coupée au démarrage.
  // iris : ce que tes équipiers entendent d'elle : "eux" (quand elle leur parle), "conv" (aussi quand tu lui parles), "tout"
  externe: { out: "", outLabel: "", iris: "conv", radio: true, nivIris: 0.9, nivMusique: 0.65, efface: true, repris: 0, entend: true, retient: true, annonce: true },
  alerts: { edge: true, bandeau: true, rouge: true, missile: true, hit: true, shieldsDown: true, hullLow: true, pullUp: true, prox: true, boostEmpty: true, oxygen: true, hungry: true, thirsty: true, healthLow: true, dehors: true, verres: true, emotes: true, boutons: true, missions: true, courses: true, cargo: true, anecdotes: true, vivres: true, soin: true, munitions: true, outil: true },
  pc: { hwinfoAuto: true, hwinfoPid: 0 }, // hwinfoPid : le HWiNFO lancé par Helm, le seul qu'il referme
  user: { gender: "homme" },
  // Ton des tours de contrôle choisi par toi pour un système (sinon : automatique)
  atc: { systems: {} },
  notify: { on: true },
  binds: { file: "", dir: "", channel: "LIVE", depart: "" },
  axes: { alerte: true }, // prévenir en jeu quand un axe de manette ne revient plus au centre
  pcAlerts: { on: true, voice: true, cpuTemp: 90, gpuTemp: 83, gpuHot: 100, vramTemp: 100, ram: 92, vram: 97, disk: 70 },
  foot: { w1: "1", w2: "2", w3: "3", tool: "5", heal: "4", ranger: "r" }, // ranger : touche gardée enfoncée, un appui bref recharge
  stock: { source: "auto", unit: "both" },
  tablette: { on: false, port: 2960, adresse: "" }, // Helm sur une tablette du réseau de la maison ; adresse vide : la première carte réseau réelle
  // Notifications par-dessus le jeu. pos : place du bloc, de 0 (à gauche, en haut) à 1 ; transparence du fond ; ecran vide : l'écran principal
  hud: { on: false, iris: true, alertes: true, notes: true, pos: { x: 1, y: 0.5 }, transparence: 0.15, taille: "1", ecran: "", approche: false, approchePos: { x: 0.5, y: 0.5 }, approcheTaille: "1", cap: true, capPos: { x: 0.5, y: 0.06 }, capTaille: "1", oeil: false, oeilPos: { x: 0, y: 0.5 }, oeilPlaces: "1", oeilPos2: { x: 1, y: 0.5 }, oeilPos3: { x: 0.5, y: 0 }, oeilTaille: "1", oeilQuand: "toujours", oeilTexte: true },
  // Clips vidéo (core/clips.js). quoi : jeu, ecran ; retour en arrière en secondes, 0 : aucun ; dossier vide : Vidéos\Helm ; taille : origine, ou une hauteur en points
  clips: { on: false, quoi: "jeu", retour: "120", dossier: "", qualite: "haute", ips: "60", taille: "origine", format: "h264", jeu: true, iris: true, radio: true, moi: true, padGarde: null, padRec: null, toucheGarde: "", toucheRec: "" },
  carte: { lire: true }, // ta position, quand tu tapes /showlocation dans le jeu
  position: { touche: "tab", pad: null, ping: true, pingPad: null }, // MA POSITION : une touche du clavier, à pied seulement ; un bouton de manette, partout ; ping : chaque ping du jeu la demande aussi. pingPad : ton ping, si le profil du jeu ne le dit pas
  fleetyards: { enabled: true, quality: "lite" },
  scan: { display: null, intervalMs: 600 },
  // Modules choisis à l'installation (voix, écoute et IA locale aussi dans Réglages ; les autres : relancer l'installeur) :
  // un module absent n'apparaît pas dans l'interface.
  modules: { head: true, voice: true, phrases: true, ear: true, ai: true, discord: true, spotify: true, radio: true, externe: true, hangar: true, tablette: true },
};

function merge(base, over) {
  if (!over || typeof over !== "object" || Array.isArray(over)) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over)) {
    out[k] = base && typeof base[k] === "object" && !Array.isArray(base[k]) && base[k] !== null ? merge(base[k], over[k]) : over[k];
  }
  return out;
}

// Réglages d'anciennes versions : ceux qui servent encore changent de place, les autres partent (VoiceAttack, OpenTrack,
// programmes lancés avec Helm)
function modernise(d) {
  for (const k of ["centerKey", "toggleKey"]) if (d.opentrack && d.opentrack[k]) d.headtrack[k] = String(d.opentrack[k]).toLowerCase();
  delete d.opentrack; delete d.apps; delete d.voiceattack;
  delete d.assistant.commandsNoName; // depuis la 6.3.0, un ordre demande toujours son nom
  if (d.voice.mode === "va") d.voice.mode = "neural"; // VoiceAttack : voix naturelle à la place
  if (d.foot && d.foot.tool === "4" && d.foot.heal === "c") Object.assign(d.foot, { tool: "5", heal: "4" }); // touches d'origine du jeu actuel
  return d;
}

// Valeur au bout d'un chemin (« voice.mode »), et son écriture
const lit = (o, p) => p.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o);
function pose(o, p, v) { const k = p.split("."), fin = k.pop(); for (const x of k) o = o[x]; o[fin] = v; }
// Chemins des réglages qui diffèrent entre deux états ; une liste compte d'un bloc
function ecarts(a, b, base = "") {
  const objet = (x) => x && typeof x === "object" && !Array.isArray(x);
  if (objet(a) && objet(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => ecarts(a[k], b[k], base ? base + "." + k : k));
  return JSON.stringify(a) === JSON.stringify(b) ? [] : [base];
}

// ChatGPT : un seul secret, plusieurs jetons dedans
const jetonsDe = (t) => { try { const j = JSON.parse(t); return [j.acces, j.renouvelle]; } catch { return [t]; } };

class Settings extends EventEmitter {
  // db : base SQLite de Helm (table settings + table secrets). Sans base : ancien fichier JSON.
  constructor(dir, { file = "settings.json", legacyConfig = null, db = null } = {}) {
    super();
    this.file = path.join(dir, file);
    this.db = db;
    this.data = structuredClone(DEFAULTS); // une copie : DEFAULTS doit rester intact
    this.setMaxListeners(40); // chaque service écoute les siens (dix par défaut : Node croyait à une fuite)
    this.secrets = {};
    this.load(legacyConfig);
  }

  load(legacyConfig) {
    let raw = null, fromJson = false;
    if (this.db) {
      const r = this.db.readSettings();
      if (!r.empty) { raw = { ...r.data, secrets: r.secrets }; this.db.primeSettings(r.data, r.secrets); }
    }
    if (!raw) { try { raw = JSON.parse(fs.readFileSync(this.file, "utf8")); fromJson = !!this.db; } catch { raw = null; } }
    if (raw) {
      this.secrets = raw.secrets || {};
      delete raw.secrets;
      this.data = modernise(merge(structuredClone(DEFAULTS), raw));
    if (this.data.assistant) this.data.assistant.callMe = require("./langue").appel(this.data.assistant.callMe);
      // Touches d'énergie du jeu (4.10) : F5 armes, F6 moteurs, F7 boucliers, F8 par défaut, Alt + la même pour baisser. Helm avait
      // l'ordre d'avant (F7, F5, F6), et le remettait à chaque démarrage. Repris une seule fois, et seulement s'il n'a pas été changé
      const pw = this.data.power;
      if (pw && !pw.ordre) {
        if (pw.wpn === "f7" && pw.eng === "f5" && pw.shd === "f6") Object.assign(pw, { wpn: "f5", eng: "f6", shd: "f7" });
        for (const [k, t] of [["wpn", "f5"], ["eng", "f6"], ["shd", "f7"]]) if (!pw[k + "Dn"] && pw[k] === t) pw[k + "Dn"] = "alt+" + t;
        pw.ordre = 1;
      }
      // Musique chez les équipiers : 35 % d'origine, trop bas. Repris une seule fois ; une valeur choisie reste
      // RADADA et le chat masqué : éteints au départ depuis la 0.6.26.1. Un Helm déjà installé garde ce qu'il faisait
      const en = this.data.enchaine, eu = raw.enchaine || {};
      if (!en.repris) { for (const k of ["radada", "chat"]) en[k] = eu[k] !== false; en.repris = 1; }
      const ex = this.data.externe;
      if (ex && !ex.repris) { if (ex.nivMusique === 0.35) ex.nivMusique = 0.65; ex.repris = 1; }
      if (fromJson) {
        // Passage au SQLite : réglages repris du JSON. Le JSON reste en place, intact (copie de secours ;
        // un ancien Helm encore installé le lit toujours), mais n'est plus utilisé par celui-ci.
        this.save();
        console.log("[settings] réglages repris de", this.file, "dans la base SQLite");
      }
      return;
    }
    this.data.externe.repris = 1; this.data.enchaine.repris = 1; // réglages neufs : rien à reprendre
    // Premier lancement de la V6 : reprise de l'ancien config.json (v5) s'il existe
    if (legacyConfig && fs.existsSync(legacyConfig)) {
      try {
        const c = JSON.parse(fs.readFileSync(legacyConfig, "utf8"));
        if (c.address) this.data.game.address = c.address;
        if (typeof c.display === "number") this.data.display.target = c.display;
        if (c.windowed) this.data.display.windowed = true;
        if (c.opentrack && c.opentrack.centerKey) this.data.headtrack.centerKey = String(c.opentrack.centerKey).toLowerCase();
        if (c.discord && c.discord.clientId) this.data.discord.clientId = c.discord.clientId;
        if (c.fleetyards) this.data.fleetyards = merge(this.data.fleetyards, c.fleetyards);
        if (c.passphrase) this.setSecret("passphrase", c.passphrase, false);
        if (c.discord && c.discord.clientSecret) this.setSecret("discordSecret", c.discord.clientSecret, false);
        console.log("[settings] réglages v5 repris de", legacyConfig);
      } catch (e) { console.warn("[settings] config v5 illisible :", e.message); }
    }
    this.save();
  }

  save() {
    if (this.db) { this.db.writeSettings(this.data, this.secrets); return; }
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify({ ...this.data, secrets: this.secrets }, null, 2));
    fs.renameSync(tmp, this.file);
  }

  get(p) { return lit(this.view(), p); }

  // Essais : valeurs imposées le temps de la session, jamais écrites dans la base
  force(over) { this.forced = over; }
  view() { return this.forced ? merge(this.data, this.forced) : this.data; }

  // p = "voice.mode" ; refuse les chemins inconnus (pas de clés inventées par la page)
  set(p, value) {
    const keys = String(p).split(".");
    let def = DEFAULTS;
    for (const k of keys) {
      if (def == null || typeof def !== "object" || !(k in def)) throw new Error("Réglage inconnu : " + p);
      def = def[k];
    }
    pose(this.data, String(p), value);
    this.save();
    this.emit("change", p, value);
    return this.public();
  }

  setSecret(name, value, emit = true) {
    if (!SECRET_KEYS.includes(name)) throw new Error("Secret inconnu");
    this.clairs = null;
    if (!value) delete this.secrets[name];
    else if (safeStorage.isEncryptionAvailable()) this.secrets[name] = "enc:" + safeStorage.encryptString(String(value)).toString("base64");
    else this.secrets[name] = "raw:" + Buffer.from(String(value)).toString("base64");
    this.save();
    if (emit) this.emit("change", "secret." + name, !!value);
    return this.public();
  }

  secret(name) {
    const v = this.secrets[name];
    if (!v) return "";
    try {
      if (v.startsWith("enc:")) return safeStorage.decryptString(Buffer.from(v.slice(4), "base64"));
      if (v.startsWith("raw:")) return Buffer.from(v.slice(4), "base64").toString();
    } catch (e) { console.warn("[settings] secret illisible :", name); }
    return "";
  }

  // Pour les logs seulement : de quoi effacer un secret qu'un message d'erreur citerait
  secretsClairs() {
    // (gardés en mémoire : un déchiffrement par ligne de log serait du gâchis ; setSecret les oublie)
    if (!this.clairs) this.clairs = Object.keys(this.secrets).filter((k) => k !== "maVoix" && k !== "tablettes").flatMap((k) => (k === "iaChatgpt" ? jetonsDe(this.secret(k)) : [this.secret(k)])).filter(Boolean);
    return this.clairs;
  }

  // Ce que la page a le droit de voir
  public() {
    return { ...JSON.parse(JSON.stringify(this.view())), secrets: Object.fromEntries(SECRET_KEYS.map((k) => [k, !!this.secrets[k]])) };
  }

  // Profil partageable (amis) : jamais de secret, ni ce qui est propre à ce PC (LOCAUX)
  exportProfile() {
    const d = JSON.parse(JSON.stringify(this.data));
    for (const p of LOCAUX) pose(d, p, structuredClone(lit(DEFAULTS, p)));
    return { helmProfile: 6, settings: d };
  }

  importProfile(obj) {
    if (!obj || obj.helmProfile !== 6 || !obj.settings || typeof obj.settings !== "object") throw new Error("Ce fichier n'est pas un profil Helm V6");
    const avant = this.data;
    delete obj.settings.secrets;
    const d = modernise(merge(structuredClone(DEFAULTS), merge(avant, obj.settings)));
    for (const p of LOCAUX) pose(d, p, structuredClone(lit(avant, p)));
    this.data = d; // en dernier : un fichier abîmé ne laisse pas des réglages à moitié faits
    this.save();
    // « * » : la liste des chemins qui ont changé, pour que chaque service réagisse aux siens
    this.emit("change", "*", ecarts(avant, this.data));
    return this.public();
  }
}

module.exports = { Settings, DEFAULTS, LOCAUX, ecarts, lit };
