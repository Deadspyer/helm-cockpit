// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Helm V6 : processus principal. Crée la fenêtre du tableau de bord tactile et relie les
// services (jeu, stock, suivi de la tête, PC, Discord, assistante, touches) à la page.
//
// Règle de la licence : une action de jeu (ou une touche envoyée au jeu) ne part que d'un
// appel « …:trigger / keys:* » demandé par la page, et la page ne les appelle que sur un
// appui du joueur. La télémétrie ne fait que de l'AFFICHAGE (écrans, alertes, annonces).
const fs = require("fs");
const path = require("path");
const os = require("os");
const { app, BrowserWindow, ipcMain, screen, protocol, net, dialog, powerSaveBlocker, powerMonitor, shell, globalShortcut } = require("electron");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..", "..");
// Faux jeu : seulement depuis les sources. L'application installée ne connaît pas la démo.
const DEMO = !app.isPackaged && process.argv.includes("--demo");
// Vocabulaire soufflé à Whisper : nom de l'assistante et mots du jeu (utilisé par plusieurs écoutes)
// « N'obéir qu'à ma voix » : activé, et ta voix est apprise
const moiActif = () => S.settings.get("assistant.enabled") !== false && S.settings.get("assistant.maVoix") === true && !!(S.moi && S.moi.moi);
const pcm16k = (wav) => toWav16k(wav).subarray(44);
let externe = false; // communication externe activée (jamais au démarrage)
let trame = null; // la dernière image du jeu : ce qu'on lui souffle suit ce que tu fais (services/souffle.js)
const whisperPrompt = () => souffle(S.settings.get("assistant.name") || "Iris", S.settings.get("assistant.callMe") || "capitaine", trame);

// Helm s'est-il figé ? Une horloge d'une seconde : plus de trois secondes de retard, et le journal le dit avec la durée. La page fait
// la même chose de son côté (ui/core/battement.js). Rien pendant la mise en veille du PC.
let battement = Date.now(), dort = false;
setInterval(() => { const n = Date.now(), r = n - battement - 1000; battement = n; if (r > 3000 && r < 600e3 && !dort) console.warn(`[helm] programme figé ${(r / 1000).toFixed(1)} s`); }, 1000);
// Annonces fixes de Helm (mot pour mot celles de ui/core/context.js) : préparées d'avance en voix naturelle
const VOICE_WARM = ["Train sorti. Détection du sol active.", "Train rentré.", "100 mètres", "50 mètres", "20 mètres", "10 mètres", "Attention, obstacle proche"];

// Même dossier de données que la v5 (cache des modèles 3D, jeton Discord, zone de scan)
app.setName("Helm");
// Démo seulement : --profil=<dossier> isole un essai (deux démos sur la même base se gêneraient)
const PROFIL = DEMO && (process.argv.find((a) => a.startsWith("--profil=")) || "").slice(9);
app.setPath("userData", PROFIL || path.join(app.getPath("appData"), "helm-panel"));
// Essai automatique (--profil ou --capture en démo) : ni Iris, ni voix, ni alertes du PC et des manettes.
// --avec-son les rétablit pour un essai qui porte sur elles. Un lancement normal n'est pas concerné.
const SILENCE = DEMO && (!!PROFIL || process.argv.some((a) => a.startsWith("--capture="))) && !process.argv.includes("--avec-son");
if (SILENCE) app.commandLine.appendSwitch("mute-audio");
// Démo muette (--mute-audio) : la voix de Windows échappe à cette coupure, et le micro resterait ouvert. Les deux sont coupés ici.
const MUETTE = DEMO && (SILENCE || process.argv.includes("--mute-audio"));
// Démo avec un son enregistré à la place du micro : l'écoute reste ouverte, et le vrai micro n'est jamais pris
const FAUX_MICRO = DEMO && !SILENCE && app.commandLine.hasSwitch("use-file-for-fake-audio-capture");
if (MUETTE) app.on("web-contents-created", (_e, wc) => wc.on("dom-ready", () => wc.executeJavaScript("{ const p = window.SpeechSynthesis && SpeechSynthesis.prototype, dit = p && p.speak; if (dit) p.speak = function (u) { u.volume = 0; return dit.call(this, u); }; }").catch(() => {})));
app.setAppUserModelId("local.helm.panel");

// Logs : dossier « logs » des données de Helm. Erreurs, avertissements et grandes étapes, pour diagnostiquer chez soi.
const langue = require("./langue");
const journal = require("./journal");
journal.ouvre(app.getPath("userData"));

if (!DEMO && !process.argv.some((a) => a.startsWith("--capture")) && !app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

protocol.registerSchemesAsPrivileged([
  { scheme: "helm", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

const { Settings } = require("./settings");
const { HelmDb } = require("./services/helmdb");
const { TelemetryClient } = require("./services/telemetry");
const { StockService } = require("./services/stock");
const { Veille } = require("./services/veille");
const { HeadTrack } = require("./services/headtrack");
const MEDIAPIPE_DIR = path.join(__dirname, "..", "ui", "vendor", "mediapipe");
const RNNOISE_DIR = path.join(__dirname, "..", "ui", "vendor", "rnnoise");
const { DiscordVoice } = require("./services/discord");
const { BarreTaches } = require("./services/barre");
const { ScanReader } = require("./services/scanreader");
const { Binds } = require("./services/binds");
const { QwenVoice } = require("./services/qwenvoice");
const { setUserWords, setRomains } = require("./services/pronounce");
const { Listener, WakeListener } = require("./services/listener");
const { Brain } = require("./services/brain");
const { LocalAI } = require("./services/localai");
const { SpeechToText, toWav16k } = require("./services/stt");
const { souffle, recite } = require("./services/souffle");
const { MaVoix } = require("./services/mavoix");
const { AppAudio } = require("./services/appaudio");
const { Clips } = require("./services/clips");
const { Rapport } = require("./services/rapport");
const { reglagesDits } = require("./services/rapport-reglages");
const { FleetYards } = require("./services/fleetyards");
const { Hangar, SITES: SITES_HANGAR } = require("./services/hangar");
const { Equipement } = require("./services/equipement");
const { KeySender, labelCombo, parseCombo, touches } = require("./services/keys");
const { PerfMonitor } = require("./services/perf");
const { AppLauncher, SUIVIS } = require("./services/apps");
const { DeviceCheck } = require("./services/devices");
const { Mixer } = require("./services/mixer");
const { Tablette, PARTAGE, COMMANDES } = require("./services/tablette");
const { Hud } = require("./services/hud");
const { HudVol } = require("./services/hudvol");
const jeu = require("./services/jeu");
const zoneSouris = require("./services/zonesouris");

const DRACO_DIR = path.join(ROOT, "node_modules", "three", "examples", "jsm", "libs", "draco", "gltf");
const arg = (name) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : null; };

let win = null;
const S = {}; // services
const versPage = (channel, data) => { if (win && !win.isDestroyed()) win.webContents.send(channel, data); };
const send = (channel, data) => { versPage(channel, data); if (S.tablette) S.tablette.evenement(channel, data); }; // la page, et les tablettes ouvertes
// Module en service (choisi à l'installation ou dans Réglages)
const actif = (k) => S.settings.get("modules." + k) !== false;
// Arrête un service et annonce son nouvel état
const couper = (s) => { (s.stopAll || s.stop).call(s); s.publish(); };
// Réagit aux réglages dont le chemin correspond ; un profil importé (« * ») donne d'un coup la liste des chemins changés
const quand = (motif, f) => S.settings.on("change", (p, v) => { const l = (p === "*" ? v : [p]).filter((x) => motif.test(x)); if (l.length) f(l); });
// Raccourci Helm (« ctrl+alt+shift+f11 ») → accélérateur Electron (« Ctrl+Alt+Shift+F11 »)
function accelerator(combo) {
  const map = { ctrl: "Ctrl", alt: "Alt", shift: "Shift", win: "Super", pageup: "PageUp", pagedown: "PageDown", delete: "Delete", insert: "Insert", home: "Home", end: "End", pause: "Pause", scrolllock: "Scrolllock", enter: "Enter", space: "Space", tab: "Tab", esc: "Escape", "num+": "numadd", "num-": "numsub", "num*": "nummult", "num/": "numdiv", "num.": "numdec" };
  return touches(combo).map((p) => map[p] || (/^num\d$/.test(p) ? p : p.toUpperCase())).join("+") || null;
}
// Choix d'un fichier à ouvrir : son chemin, ou null si le joueur referme la fenêtre
const choisirFichier = (title, name, extensions) => dialog.showOpenDialog(win, { title, properties: ["openFile"], filters: [{ name, extensions }] }).then((r) => (r.canceled ? null : r.filePaths[0] || null));
const ANNULE = { ok: false, canceled: true };

// ---------------------------------------------------------------------------- fenêtre
function pickDisplay(target) {
  const displays = screen.getAllDisplays();
  if (target !== "auto" && target != null) {
    const d = displays.find((x) => String(x.id) === String(target)) || displays[Number(target)];
    if (d) return d;
  }
  const primaryId = screen.getPrimaryDisplay().id;
  const secondary = displays.filter((d) => d.id !== primaryId);
  if (!secondary.length) return screen.getPrimaryDisplay();
  // Écran tactile d'abord, sinon le plus petit des écrans secondaires (celui sous l'Odyssey G5)
  const touch = secondary.find((d) => d.touchSupport === "available");
  return touch || secondary.sort((a, b) => a.size.width * a.size.height - b.size.width * b.size.height)[0];
}

function releaseTaskbar() {
  try { if (win && !win.isDestroyed()) win.setSkipTaskbar(true); } catch {}
}

// Barre des tâches cachée sur l'écran de Helm : en plein écran seulement (jamais en mode fenêtré ni sur l'écran principal)
function barreDesTaches() {
  if (!S.barre) S.barre = new BarreTaches();
  if (win && !win.isDestroyed() && win.__pleinEcran && S.settings.get("display.hideTaskbar") !== false) S.barre.start(win); else S.barre.stop();
}

// Écran noir au lancement (vu une fois, juste après une réinstallation) : la page tourne, le son part, mais Chromium ne dessine
// rien, comme si la fenêtre était cachée. La page annonce sa première image (« app:peint ») ; sans elle, la fenêtre est réaffichée.
const DESSIN_MS = 3000, DESSIN_ESSAIS = 3;
let peint = false;
function veilleDessin() {
  const t0 = Date.now();
  let n = 0;
  console.log("[écran] fenêtre affichée");
  ipcMain.once("app:peint", () => { peint = true; console.log(`[écran] première image dessinée, ${Date.now() - t0} ms après`); });
  const regarde = () => {
    if (peint || !win || win.isDestroyed()) return;
    if (n === DESSIN_ESSAIS) return console.warn(`[écran] toujours rien de dessiné après ${n} réaffichages`);
    n++;
    console.warn(`[écran] rien n'est dessiné : fenêtre réaffichée (${n})`);
    releaseTaskbar(); win.hide(); win.showInactive(); win.webContents.invalidate();
    setTimeout(() => { if (!win.isDestroyed()) win.setSkipTaskbar(false); }, 50);
    setTimeout(regarde, DESSIN_MS);
  };
  setTimeout(regarde, DESSIN_MS);
}

function createWindow() {
  const disp = S.settings.get("display");
  const display = pickDisplay(disp.target);
  const b = display.bounds;
  const windowed = !!disp.windowed || display.id === screen.getPrimaryDisplay().id || !!arg("size");
  const size = (arg("size") || "1280x720").split("x").map(Number);
  // Fenêtre : on reprend la place et la taille de la dernière fois si elle tombe encore sur un écran
  const wb = disp.winBounds, onScreen = wb && screen.getAllDisplays().some((d) => wb.x + 80 > d.bounds.x && wb.x + 80 < d.bounds.x + d.bounds.width && wb.y + 20 > d.bounds.y && wb.y + 20 < d.bounds.y + d.bounds.height);
  const wpos = windowed && onScreen && !arg("size") ? wb : { x: b.x + 60, y: b.y + 60, width: size[0], height: size[1] };
  win = new BrowserWindow({
    x: windowed ? wpos.x : b.x, y: windowed ? wpos.y : b.y,
    width: windowed ? wpos.width : b.width, height: windowed ? wpos.height : b.height,
    frame: windowed, resizable: windowed, useContentSize: true,
    // focusable:false (WS_EX_NOACTIVATE) : toucher Helm n'active pas sa fenêtre, le jeu garde
    // le clavier, la souris et le premier plan (indispensable pour les touches envoyées au jeu)
    // En mode fenêtré, la fenêtre doit pouvoir prendre le focus : sinon Windows refuse de la déplacer ou de la redimensionner
    focusable: !disp.noFocus || windowed,
    skipTaskbar: false, show: false,
    backgroundColor: "#070a0f", title: "Helm",
    icon: path.join(ROOT, "build", "icon.png"),
    webPreferences: { preload: langue.copie(path.join(__dirname, "..", "preload.js")), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false },
  });
  win.setMenuBarVisibility(false);
  win.__noFocus = !win.isFocusable();
  win.__pleinEcran = !windowed;
  if (!windowed) win.setBounds(b);
  else {
    // Place retenue = fenêtre avec son cadre, alors que la création compte sans lui : sans ce rappel, elle grandit à chaque lancement
    if (wpos === wb) win.setBounds(wb);
    let saveT = null;
    const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (!win.isDestroyed() && !win.isMinimized() && !win.isMaximized()) S.settings.set("display.winBounds", win.getBounds()); }, 600); };
    win.on("moved", save); win.on("resized", save);
  }
  // Sous Windows, focusable:false retire aussi la fenêtre de la barre des tâches : on l'y remet une
  // fois affichée (avant, Windows l'ignore). Bouton Helm visible, clic droit › Fermer la fenêtre.
  // Un seul ajout : chaque appel crée un bouton de plus.
  win.once("show", () => setTimeout(() => { if (!win.isDestroyed()) win.setSkipTaskbar(false); }, 50));
  win.once("show", () => setTimeout(barreDesTaches, 300));
  win.once("show", veilleDessin);
  // … et le retirer avant de fermer : Windows ne le fait pas seul pour un bouton ajouté ainsi
  win.on("close", releaseTaskbar);
  win.on("closed", () => { if (S.hud) S.hud.stop(); if (S.hudvol) S.hudvol.stop(); if (S.hudcap) S.hudcap.stop(); if (S.hudoeil) S.hudoeil.stop(); }); // sinon sa fenêtre cachée garderait Helm ouvert
  // Écrans réorganisés (jeu en plein écran exclusif qui change la résolution, écran rebranché) :
  // Helm se recale sur son écran tactile
  if (!windowed) {
    let refitT = null;
    const refit = () => { clearTimeout(refitT); refitT = setTimeout(() => {
      if (!win || win.isDestroyed()) return;
      const d = pickDisplay(S.settings.get("display").target).bounds, cur = win.getBounds();
      if (cur.x !== d.x || cur.y !== d.y || cur.width !== d.width || cur.height !== d.height) { win.setBounds(d); console.log("[écran] Helm recalé sur son écran", d); }
    }, 900); };
    screen.on("display-metrics-changed", refit); screen.on("display-added", refit); screen.on("display-removed", refit);
  }
  win.on("session-end", releaseTaskbar); // fermeture par Windows (mise à jour, déconnexion)
  // Relais (passage démo ↔ jeu) : on prévient l'ancienne fenêtre une fois la page dessinée
  const takeover = arg("takeover");
  win.once("ready-to-show", () => {
    if (SIM_WINDOW) setTimeout(openSimWindow, 1500);
    if (!takeover) return win.showInactive();
    setTimeout(() => { win.showInactive(); try { fs.writeFileSync(takeover, "ok"); } catch {} }, 1800);
  });
  // Écran de démarrage : pas quand une fenêtre prend le relais d'une autre (démo ↔ jeu), ni pour une capture
  win.loadFile(path.join(__dirname, "..", "ui", "index.html"), { query: takeover || arg("capture") ? {} : { boot: "1" } });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  // Mode développement (« --live », jamais dans l'installeur) : une page modifiée → la fenêtre se
  // recharge ; un fichier du processus principal modifié → Helm redémarre tout seul.
  if (!app.isPackaged && process.argv.includes("--live")) {
    let t = 0, main = false;
    const fire = () => {
      if (main) { quitting = true; stopServices().finally(() => { app.relaunch(); app.exit(0); }); return; }
      if (win && !win.isDestroyed()) win.webContents.reloadIgnoringCache();
    };
    // Windows signale aussi une simple lecture (date de dernier accès) : on compare la date et la taille du fichier
    const seen = new Map(), stamp = (p) => { try { const s = fs.statSync(p); return s.isDirectory() ? "dossier" : s.mtimeMs + ":" + s.size; } catch { return "absent"; } };
    const scan = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) scan(p); else seen.set(p, stamp(p)); } };
    const changed = (p) => { const s = stamp(p); if (s === "dossier" || s === (seen.get(p) || "absent")) return false; seen.set(p, s); return true; };
    const watch = (dir, isMain) => { scan(dir); return fs.watch(dir, { recursive: true }, (ev, f) => {
      if (!f || /\.(log|tmp)$|~$/.test(f) || !changed(path.join(dir, f))) return;
      main = main || isMain;
      clearTimeout(t); t = setTimeout(() => { fire(); main = false; }, 400);
    }); };
    const pre = path.join(__dirname, "..", "preload.js");
    try { watch(path.join(__dirname, "..", "ui"), false); watch(__dirname, true); seen.set(pre, stamp(pre)); fs.watch(pre, () => { if (!changed(pre)) return; main = true; clearTimeout(t); t = setTimeout(fire, 400); }); console.log("[live] rechargement automatique actif"); } catch (e) { console.warn("[live]", e.message); }
  }
  // Page → logs : ses erreurs, et tout ce que Helm y signale lui-même (« [voix] … », « [iris] … »)
  win.webContents.on("console-message", (e, level, message, line, source) => {
    if (arg("capture") || !(level >= 3 || (level >= 1 && /^\[[^\]]{2,20}\]/.test(String(message))))) return;
    const l = `[page] ${message} (${path.basename(String(source || ""))}:${line})`;
    if (level >= 3) console.error(l); else if (level === 2) console.warn(l); else console.log(l);
  });
  win.webContents.on("render-process-gone", (e, d) => console.error(`[page] la page de Helm s'est arrêtée : ${d.reason} (code ${d.exitCode})`));
  let figee = 0;
  win.webContents.on("unresponsive", () => { figee = Date.now(); console.warn("[page] la page ne répond plus"); });
  win.webContents.on("responsive", () => { console.log(`[page] la page répond de nouveau${figee ? `, après ${Math.round((Date.now() - figee) / 1000)} s` : ""}`); figee = 0; });
  win.webContents.on("did-fail-load", (e, code, desc) => console.error(`[page] chargement raté : ${desc} (${code})`));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  // MediaPipe (détection du visage) contient un envoi de statistiques d'usage vers Google : coupé
  // ici en plus de la CSP de la page. Rien ne sort de ce PC.
  win.webContents.session.webRequest.onBeforeRequest({ urls: ["*://*.googleapis.com/*", "*://www.gstatic.com/*"] }, (d, cb) => cb({ cancel: true }));
  // Micro : seulement pour la page de Helm (écoute de l'assistante), en audio seul ; jamais pour
  // une page intégrée (plans des vaisseaux). Les autres autorisations gardent leur comportement.
  const ours = (u) => String(u || "").startsWith("file://");
  win.webContents.session.setPermissionRequestHandler((wc, perm, cb, d) => {
    // Micro (assistante) et caméra (suivi de la tête intégré), pour la page de Helm seulement
    if (perm === "media") return cb(ours(d.requestingUrl) && (d.mediaTypes || []).every((t) => t === "audio" || t === "video"));
    cb(true);
  });
  win.webContents.session.setPermissionCheckHandler((wc, perm, origin, d) => (perm === "media" ? ours((d && d.requestingUrl) || origin) || origin === "file:///" : true));
}

// ---------------------------------------------------------------------------- démarrage
app.whenReady().then(async () => {
  // Outil de test OCR : --ocr-test=image.png
  const ocrTest = arg("ocr-test");
  if (ocrTest) {
    const r = new ScanReader({}, app.getPath("temp"));
    for (const file of ocrTest.split("|")) {
      const res = await r.readImage(require("electron").nativeImage.createFromPath(file)).catch((e) => ({ text: "ERREUR " + e.message, values: [] }));
      console.log(`[ocr] ${path.basename(file)} → « ${res.text} » → ${JSON.stringify(res.values)}`);
    }
    r.stop();
    return app.quit();
  }

  const userData = app.getPath("userData");
  // Base SQLite de Helm (réglages, mémoire de l'interface, mémoire d'Iris…) ; la démo a la sienne
  S.db = new HelmDb(userData, DEMO ? "helm.demo.db" : "helm.db");
  const demoFresh = DEMO && S.db.readSettings().empty && !fs.existsSync(path.join(userData, "settings.demo.json"));
  S.settings = new Settings(userData, { file: DEMO ? "settings.demo.json" : "settings.json", legacyConfig: DEMO ? null : path.join(ROOT, "config.json"), db: S.db });
  S.db.irisLog("session", DEMO ? "Helm démarré (mode démo)" : "Helm démarré");
  const settings = S.settings;
  journal.cache(() => [...settings.secretsClairs(), S.telemetry && S.telemetry.passphrase].filter(Boolean));
  {
    journal.titre(`Helm ${app.getVersion()} démarre${DEMO ? " (démo)" : ""}`);
    console.log(`[helm] Windows ${os.release()}, ${os.cpus()[0].model.trim()}, ${Math.round(os.totalmem() / 2 ** 30)} Go`);
  }
  if (SILENCE) settings.force({ voice: { mode: "off" }, assistant: { enabled: false }, pcAlerts: { on: false, voice: false } });
  if (MUETTE && !FAUX_MICRO) settings.force({ assistant: { wake: false } });
  const MOCK_PORT = Number(process.env.HELM_MOCK_PORT) || 2942;
  if (DEMO) { settings.data.game.address = "127.0.0.1:" + MOCK_PORT; if (!settings.secret("passphrase")) settings.setSecret("passphrase", "mock-passphrase", false); }
  // Démo : navigation manuelle par défaut (tu choisis l'écran, le simulateur change la situation)
  if (demoFresh) settings.set("nav.auto", "off");

  // helm:// : modèles 3D en cache, décodeur Draco, images de catégories du stock
  S.fleet = new FleetYards(settings.get("fleetyards"), userData);
  S.hangar = new Hangar(userData, { fleet: S.fleet, telechargements: app.getPath("downloads") });
  S.stock = new StockService({ settings, userData, demo: DEMO, copie: app.isPackaged });
  S.veille = new Veille(settings);
  const fichierHelm = async (host, name) => {
    if (host === "models") return S.fleet.resolveModel(name);
    if (host === "vues") return S.fleet.vue(name).catch(() => null);
    if (host === "carte") return S.carte.fichier(name);
    if (host === "draco" && /^draco_[a-z_]+\.(js|wasm)$/.test(name)) return path.join(DRACO_DIR, name);
    if (host === "stock-img") return S.stock.resolveImage(name);
    if (host === "rnnoise" && name === "rnnoise.wasm") return path.join(RNNOISE_DIR, name);
    if (host === "mediapipe" && /^(vision_wasm_internal\.wasm|face_landmarker\.task)$/.test(name)) return path.join(MEDIAPIPE_DIR, name);
    return null;
  };
  protocol.handle("helm", async (req) => {
    const u = new URL(req.url);
    if (u.host === "veille") return S.veille.sert(req); // l'écran de veille du joueur
    const name = path.basename(decodeURIComponent(u.pathname));
    const file = await fichierHelm(u.host, name);
    if (!file || !fs.existsSync(file)) return new Response("introuvable", { status: 404 });
    return net.fetch(pathToFileURL(file).toString()).then((r) => {
      const type = name.endsWith(".wasm") ? "application/wasm" : name.endsWith(".js") ? "text/javascript" : name.endsWith(".jpg") ? "image/jpeg" : name.endsWith(".webp") ? "image/webp" : name.endsWith(".task") ? "application/octet-stream" : "model/gltf-binary";
      return new Response(r.body, { headers: { "Content-Type": type, "Access-Control-Allow-Origin": "*", "Cache-Control": "max-age=86400" } });
    });
  });

  // Faux jeu pour la démo (aucun Star Citizen requis)
  if (DEMO) {
    try {
      const at = arg("mock-at");
      // --mock-at=… rejoue le scénario en boucle ; sinon bac à sable piloté par le simulateur
      S.mock = await require(path.join(ROOT, "mock", "mock-server")).startMock({ port: MOCK_PORT, passphrase: settings.secret("passphrase"), startAt: at ? Number(at) : 0, sandbox: !at, anglais: langue.EN, log: process.env.HELM_MOCK_JOURNAL ? (m) => console.log(m) : () => {} });
    } catch (e) { console.warn("[helm] faux jeu non lancé :", e.message); }
  }

  createWindow();

  // --- services
  S.keys = new KeySender({ demo: DEMO, settings });
  S.perf = new PerfMonitor({ demo: DEMO, suivis: SUIVIS });
  S.perf.start();
  // Rapport de diagnostic : rien n'est lu tant que le joueur ne lance pas la mesure (RÉGLAGES › Helm)
  S.rapport = new Rapport({
    perf: S.perf, dossier: path.join(userData, "rapports"), version: app.getVersion(), demo: DEMO, metriques: () => app.getAppMetrics(),
    ecrans: () => screen.getAllDisplays().map((d) => `${Math.round(d.bounds.width * d.scaleFactor)} × ${Math.round(d.bounds.height * d.scaleFactor)}`),
    reglages: () => reglagesDits({ settings, etats: { ia: S.ai.status(), voix: S.nv.status(), ecoute: S.stt.status() }, capteurs: ((S.perf.last || {}).sensors || {}).source, installe: app.isPackaged }),
    logs: journal.dossier(), noms: () => [settings.get("assistant.pseudo"), settings.get("assistant.pseudoSay"), ...((S.tablette && S.tablette.appareils) || []).map((a) => a.nom)],
  });
  S.rapport.on("etat", (e) => versPage("rapport:etat", e));
  S.rapport.on("fini", (r) => versPage("rapport:fini", r));
  // Une seule voix de synthèse pour tout (Iris, tours de contrôle, stations) : Qwen3-TTS, sur ce PC
  S.nv = new QwenVoice(userData, { packaged: app.isPackaged });
  // « Laisser la carte graphique au jeu » (Réglages › Voix)
  const appliqueLibre = () => S.nv.setLibre(settings.get("voice.jeuLibre") === true);
  appliqueLibre();
  quand(/^voice\.jeuLibre$/, appliqueLibre);
  powerMonitor.on("suspend", () => { dort = true; });
  powerMonitor.on("resume", () => setTimeout(() => { dort = false; battement = Date.now(); }, 3000));
  // Nouvelle voix en place (installée par le bouton ou reprise des essais) : l'ancienne (Piper) s'en va
  if (app.isPackaged) setTimeout(() => { if (S.nv.installed()) S.nv.removeOld(); }, 60e3);
  // Sons de tes phrases pour Whisper : dossier temporaire, chaque fichier effacé dès sa lecture
  const wavDir = path.join(app.getPath("temp"), "helm-ecoute");
  try { fs.rmSync(wavDir, { recursive: true, force: true }); fs.mkdirSync(wavDir, { recursive: true }); } catch {}
  S.ear = new Listener({ wavDir });
  S.wake = new WakeListener({ wavDir });
  S.stt = new SpeechToText(userData);
  S.moi = new MaVoix(S.nv.py);
  // Communication externe : le son de Spotify (pour tes équipiers) et celui de Discord (pour Iris), chacun à part
  S.sonMusique = new AppAudio(["Spotify"], { rate: 48000, channels: 2 });
  S.sonDiscord = new AppAudio(["Discord", "DiscordPTB", "DiscordCanary"], { rate: 16000, channels: 1, ms: 64 });
  for (const [k, s] of [["musique", S.sonMusique], ["discord", S.sonDiscord]]) {
    s.on("pcm", (b) => send("ext:pcm", { k, b }));
    s.on("etat", (e) => send("ext:etat", { k, e }));
  }
  // Clips vidéo, éteints d'origine : la page filme, services/clips.js range. Le son du jeu est pris à part, pour cette page seulement
  S.clips = new Clips({ settings, temp: app.getPath("temp"), videos: (DEMO && process.env.HELM_CLIPS_VIDEOS) || app.getPath("videos"), demo: DEMO, essai: (DEMO && process.env.HELM_CLIPS_FENETRE) || "" });
  S.sonJeu = new AppAudio([(DEMO && process.env.HELM_CLIPS_SON) || "StarCitizen"], { rate: 48000, channels: 2 });
  S.sonJeu.on("pcm", (b) => versPage("clips:jeu", b));
  S.sonJeu.on("etat", (e) => console.log(`[clips] son du jeu : ${{ marche: "pris", attente: "le jeu n'est pas ouvert", arret: "arrêté" }[e] || e}`));
  S.clips.on("souci", (k) => versPage("clips:souci", k));
let clipsRepart = () => {}; // la page se recharge ou s'arrête (posé avec les canaux des clips)
  // La musique arrive-t-elle vraiment ? Une ligne au journal dès le premier son, ou au bout de dix secondes sans rien
  let temoin = 0;
  S.sonMusique.on("etat", (e) => {
    console.log(`[externe] musique de Spotify : ${{ marche: "prise en cours", attente: "Spotify pas ouvert", arret: "arrêtée" }[e] || e}`);
    clearTimeout(temoin); temoin = e === "marche" ? setTimeout(() => { temoin = 0; console.warn("[externe] musique de Spotify : aucun son depuis dix secondes"); }, 10000) : 0;
  });
  S.sonMusique.on("pcm", (b) => {
    if (!temoin || !new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1).some((x) => x > 40 || x < -40)) return;
    clearTimeout(temoin); temoin = 0; console.log("[externe] musique de Spotify : le son arrive");
  });
  S.brain = new Brain(settings);
  // L'IA en ligne du joueur. HELM_LIGNE_ESSAI : un faux service, pour les essais, en démonstration seulement
  S.ligne = new (require("./services/ia-ligne").IaLigne)({ settings, ouvre: (u) => (DEMO && process.env.HELM_LIGNE_ESSAI ? send("ligne:essai", u) : shell.openExternal(u)), essai: DEMO ? process.env.HELM_LIGNE_ESSAI : "", change: (e) => send("ligne:change", e) });
  S.histoire = new (require("./services/histoire").Histoire)(userData);
  S.ai = new LocalAI(userData);
  S.apps = new AppLauncher({ settings, perf: S.perf, demo: DEMO });
  S.dev = new DeviceCheck({ settings, perf: S.perf, demo: DEMO });
  S.binds = new Binds({ settings, demo: DEMO, dossier: userData });
  S.binds.photoAuto();
  S.binds.watch(() => { send("binds:changed", S.binds.info()); if (S.patch) S.patch.suis(); });
  // Jeu installé sur un autre disque : trouvé après coup, sans retarder Helm
  jeu.cherche(settings).then((trouve) => { if (trouve) { S.binds.photoAuto(); S.binds.watch(); send("binds:changed", S.binds.info()); } }).catch((e) => console.warn("[jeu]", e.message));
  S.prix = new (require("./services/prix").Prix)(userData);
  S.equipement = new Equipement(userData, { fleet: S.fleet, prix: S.prix });
  const secours = new (require("./services/secours").Secours)(S.equipement); // FleetYards, quand le wiki est en panne
  S.rep = new (require("./services/reputations").Reputations)({ userData, secours });
  // Le même nom de rang peut valoir deux seuils dans une faction : on ne dit alors rien
  S.bp = new (require("./services/blueprints").Blueprints)(userData, { secours, rang: (faction, nom) => { const l = [...new Set(((S.rep.charge() || {}).ech || []).filter((e) => e.n === faction).flatMap((e) => e.r.filter((r) => r.n === nom).map((r) => r.min)))]; return l.length === 1 ? l[0] : null; } });
  S.energie = new (require("./services/energie").Energie)(S.equipement, S.fleet, secours);
  S.soute = new (require("./services/soute").Soute)(S.equipement, S.fleet, S.energie, () => S.donnees.soutes());
  setTimeout(() => setRomains(S.prix.romains()), 8000); // « Torrent III » se lit « Torrent trois »
  S.spotify = new (require("./services/spotify").Spotify)({ settings, shell, demo: DEMO });
  S.spotify.on("status", (i) => send("spotify:status", i));
  if (actif("spotify")) S.spotify.start(); else S.spotify.set("off", "Module Spotify non installé");
  const sansNet = DEMO && !process.env.HELM_DONNEES_ESSAI; // la démo ne reprend rien en ligne, sauf pour essayer justement ça
  S.radio = new (require("./services/radio").Radio)(userData, { demo: sansNet, settings });
  S.radio.on("status", (i) => send("radio:status", i));
  S.radio.start();
  // Phrases enregistrées d'Iris : un pack téléchargé comme celui de la radio, que sa voix lit avant de fabriquer quoi que ce soit
  S.phrases = S.nv.paquet = new (require("./services/phrases").Phrases)(userData, { demo: sansNet, settings });
  S.phrases.on("status", (i) => { send("enreg:status", i); if (i.installed && !i.travail) S.nv.allege(); });
  S.phrases.start();
  quand(/^spotify\.clientId$/, () => { if (actif("spotify")) { S.spotify.access = null; S.spotify.start(); } });
  S.gamelog = new (require("./services/gamelog").GameLog)({ settings, demo: DEMO });
  // Données du jeu : reprises en ligne toutes seules, sans changer Helm. Le lecteur du journal suit ses textes
  S.carte = new (require("./services/carte").Carte)({ userData, demo: sansNet, fork: require("electron").utilityProcess.fork, mesures: () => S.donnees.astres(), jeu: () => ({ p4k: path.join(jeu.racine(settings), jeu.canal(settings), "Data.p4k"), version: S.maj ? S.maj.version() : "" }) });
  S.donnees = new (require("./services/donnees").Donnees)({ userData, demo: sansNet, jeu: () => (S.maj ? S.maj.version() : ""), s: { prix: S.prix, plans: S.bp, rep: S.rep, stock: S.stock && S.stock.jeu, fleet: S.fleet, equipement: S.equipement, carte: S.carte } });
  S.carte.on("etat", (e) => send("carte:etat", e));
  S.carte.on("change", () => send("carte:change"));
  // /showlocation, tapé dans le jeu : il copie ta position. Seule une copie faite avec le jeu devant est lue, et seule cette ligne-là est gardée
  S.perf.on("presse", async (ms) => {
    if (settings.get("carte.lire") === false) return;
    const t = String((await require("electron").clipboard.readText()) || "").slice(0, 160); if (/^\s*Coordinates:/i.test(t)) send("carte:position", { t, ms });
  });
  S.donnees.on("etat", () => send("donnees:etat", S.donnees.etat()));
  S.donnees.on("change", () => { setRomains(S.prix.romains()); send("donnees:change"); });
  S.inventaire = new (require("./services/inventaire").Inventaire)({ userData, settings, prix: S.prix, gamelog: S.gamelog, regles: () => S.donnees.regles(), demo: DEMO });
  S.inventaire.on("change", () => send("journal:change"));
  S.inventaire.on("achat", (a) => send("journal:achat", a));
  S.inventaire.on("mission", async (m) => { await S.rep.apprend(m.t).catch(() => {}); send("rep:mission", S.rep.complete(m)); });
  S.inventaire.on("rang", (r) => send("rep:rang", r));
  S.inventaire.start();
  S.fret = new (require("./services/fret").Fret)({ userData, settings, gamelog: S.gamelog, regles: () => S.donnees.regles(), demo: DEMO });
  S.fret.on("change", () => send("fret:change"));
  S.fret.start();
  S.donnees.start();
  app.on("will-quit", () => { S.inventaire.stop(); S.fret.stop(); });
  S.gamelog.on("note", (msg) => send("gamelog:note", msg));
  S.gamelog.start();
  S.maj = new (require("./services/majjeu").MajJeu)({ settings, demo: DEMO, plan: () => S.donnees.notifications().plan });
  S.maj.on("maj", (e) => { send("jeu:maj", e); setTimeout(() => S.donnees.rafraichis(true).catch(() => {}), 20e3); }); // nouvelle version : toutes les données sont reprises
  // Ce que la mise à jour change pour toi : le relevé d'avant est mis de côté tout de suite, avant que les données ne soient reprises
  S.patch = new (require("./services/patch").Patch)({ userData, demo: DEMO, version: () => S.maj.version(), profil: () => S.binds.lire(S.binds.profile()), hangar: () => S.hangar.tout(), plans: () => (S.bp.load("blueprints.json", null) || {}).list });
  S.patch.on("change", () => send("jeu:change"));
  S.maj.on("maj", () => S.patch.suis()); S.donnees.on("change", () => S.patch.suis());
  if (!DEMO) setTimeout(() => S.patch.suis(), 15e3);
  // Le nom d'un vaisseau d'après son code : sa fiche, sinon le code sans la marque
  const noms = async () => { const l = await S.fleet.fiches().catch(() => null); return (c) => { const f = l && S.fleet.pilote(l, c, ""); return f ? f.name : c.split("_").slice(1).join(" ") || c; }; };
  S.parcours = new (require("./services/parcours").Parcours)({ userData, settings, regles: () => S.donnees.regles(), noms, demo: DEMO });
  S.parcours.start();
  S.maj.start();
  S.mix = new Mixer({ demo: DEMO, dir: userData });
  S.mix.suit = (n) => send("ext:niv", n);
  app.on("will-quit", () => S.mix.stop());
  if (!SILENCE) S.dev.start();
  const cfgDiscord = () => ({ ...settings.get("discord"), clientSecret: settings.secret("discordSecret") });
  S.discord = new DiscordVoice(cfgDiscord(), userData, DEMO, settings); // settings : son jeton est rangé avec les autres secrets
  S.scan = new ScanReader(settings.get("scan"), userData, DEMO);
  // La passphrase vient du profil du jeu ; celle tapée dans Réglages ne sert que s'il n'y en a pas
  S.telemetry = new TelemetryClient({ address: settings.get("game.address"), passphrase: settings.secret("passphrase"), jeu: DEMO ? () => [] : () => jeu.telemetrie(settings), tourne: () => (!DEMO && S.perf.lus ? S.perf.running("StarCitizen") : null) });

  // Télémétrie → page, au plus 20 images par seconde (les événements de jeu ne sont jamais perdus)
  let pending = null, events = [], flushTimer = null, lastSent = 0;
  const flush = () => {
    flushTimer = null;
    if (!pending) return;
    if (events.length) pending.events = { events };
    send("telemetry:frame", pending);
    pending = null; events = []; lastSent = Date.now();
  };
  let details = null; // détails du contrat suivi : présents dans une seule image, à ne pas perdre
  let lastShip = null;
  // Prononciations (Réglages) : la tienne pour ton pseudo (réglé, sinon celui du jeu), puis ta liste
  let lastPseudo = "";
  const applyWords = () => {
    const say = String(settings.get("assistant.pseudoSay") || "").trim(), ps = String(settings.get("assistant.pseudo") || "").trim() || lastPseudo;
    setUserWords([...(say && ps ? [{ w: ps, say }] : []), ...(settings.get("voice.sayAs") || [])]);
  };
  applyWords();
  quand(/^(assistant\.pseudo(Say)?|voice\.sayAs)$/, applyWords);
  S.telemetry.on("frame", (f) => {
    const pn = f.actor && f.actor.state && f.actor.state.player_name;
    if (pn && pn !== lastPseudo) { lastPseudo = String(pn); applyWords(); }
    if (f.events && f.events.events && f.events.events.length) events.push(...f.events.events);
    const tc = f.actor && f.actor.state && f.actor.state.tracked_contract;
    if (tc && tc.details) details = tc.details;
    else if (tc && details) tc.details = details;
    if (!tc) details = null;
    S.scan.setPoste(!!f.turret || /GUNNER$/.test((f.actor && f.actor.state && f.actor.state.crew_role) || ""));
    // Nouveau vaisseau détecté : son modèle 3D est préparé tout de suite (cache local)
    const vs = f.vehicle && f.vehicle.state;
    const cls = vs ? vs.class_name || vs.name : null;
    if (cls && cls !== lastShip) { lastShip = cls; S.fleet.model(vs.class_name || "", vs.name || "").catch(() => {}); }
    pending = trame = f;
    if (!flushTimer) flushTimer = setTimeout(flush, Math.max(0, 50 - (Date.now() - lastSent)));
  });
  // Mémoire d'Iris : connexions et déconnexions du jeu (seulement les changements, pas chaque tentative)
  let lastLink = "", lastEtat = "";
  S.telemetry.on("status", (s) => {
    // Coupure : l'image en attente part avant l'annonce. Après, elle remplirait de nouveau une page déjà vidée
    if (s.state !== "connected") { clearTimeout(flushTimer); flush(); trame = null; }
    send("telemetry:status", s);
    // Une ligne par changement d'état (les nouveaux essais, toutes les cinq secondes, n'y sont pas)
    if (s.state !== "connecting" && s.state + s.detail !== lastEtat) { lastEtat = s.state + s.detail; console.log(`[jeu] ${{ connected: "connecté", offline: "pas connecté", idle: "coupé", auth: "refusé" }[s.state] || s.state} : ${s.detail}`); }
    const link = s.state === "connected" ? "on" : s.state === "offline" || s.state === "idle" ? "off" : "";
    if (link && link !== lastLink) { if (link === "on" || lastLink === "on") S.db.irisLog("session", link === "on" ? "Connecté au jeu" : "Jeu déconnecté"); lastLink = link; }
  });
  S.telemetry.on("actions", (a) => {
    send("telemetry:actions", a);
    // Liste des commandes proposées par le jeu, gardée pour le diagnostic (noms d'actions seulement)
    if (!DEMO && a && a.available) { try { fs.writeFileSync(path.join(userData, "actions-jeu.json"), JSON.stringify(a.actions, null, 1)); } catch {} }
  });
  const applyJeu = () => S.telemetry.configure({ address: settings.get("game.address"), passphrase: settings.secret("passphrase"), enabled: DEMO ? !!S.mock : settings.get("game.enabled") !== false });
  applyJeu();

  S.perf.on("sample", (s) => { send("perf:sample", s); if (s.gpu) { const vraie = !(s.sensors && s.sensors.source === "demo"); S.nv.setGpuLoad(s.gpu.load, vraie, vraie ? s.gpu.vramTotal : 0); } });
  S.dev.on("result", (r) => send("dev:result", r));
  // Star Citizen lancé / fermé : l'écoute d'Iris change de moteur (processeur en jeu)
  // (un module coupé n'est pas réveillé par le jeu : l'écoute le retient elle-même)
  S.perf.on("procs", () => { const sc = S.perf.running("StarCitizen"); S.telemetry.jeuVu(); S.stt.setGame(sc); if (actif("voice")) S.nv.setGame(sc, settings.get("voice.mode") === "neural" && settings.get("assistant.enabled") !== false); });
  // Suivi de la tête intégré : la page calcule, ce service publie pour le jeu (protocole TrackIR).
  S.ht = new HeadTrack({ settings, demo: DEMO });
  S.ht.on("status", (s) => send("ht:status", s));
  // Raccourcis valables aussi en jeu : le suivi de la tête (centrer, suivre) et les clips (garder, filmer). Une seule liste, reposée en entier
  const raccourcis = () => {
    globalShortcut.unregisterAll();
    const l = [];
    if (settings.get("headtrack.enabled")) l.push(["headtrack.centerKey", () => send("ht:command", "center")], ["headtrack.toggleKey", () => send("ht:command", "toggle")]);
    if (settings.get("clips.on")) l.push(["clips.toucheGarde", () => versPage("clips:touche", "garde")], ["clips.toucheRec", () => versPage("clips:touche", "rec")]);
    for (const [k, fait] of l) {
      const acc = accelerator(settings.get(k));
      try { if (acc && !globalShortcut.register(acc, fait)) console.warn("[touches] raccourci déjà pris :", acc); }
      catch (e) { console.warn("[touches] raccourci refusé :", acc, e.message); }
    }
  };
  const applyHeadtrack = async () => { await S.ht.apply(); raccourcis(); };
  quand(/^headtrack\.(enabled|centerKey|toggleKey)$/, applyHeadtrack);
  quand(/^clips\.(on|toucheGarde|toucheRec)$/, raccourcis);
  applyHeadtrack();
  S.nv.on("status", (s) => send("nv:status", s));
  // Voix naturelle : les annonces fixes sont préparées d'avance, sans délai au premier vol
  const warmVoice = S.warmVoice = () => { if (settings.get("voice.mode") === "neural" && S.nv.installed()) S.nv.prepare(VOICE_WARM.map((text) => ({ text })), 1); };
  setTimeout(warmVoice, 4000);
  quand(/^voice\.mode$/, warmVoice);
  // IA locale embarquée : démarre avec Helm (ou termine son installation), quelques secondes après l'écran
  S.ai.on("status", (s) => {
    S.brain.checkedAt = 0; send("ai:status", s);
    if (s.running && !actif("ai")) couper(S.ai); // coupée pendant son démarrage ou son installation
  });
  // Écoute permanente : « Iris… » réveille l'assistante (elle ne fait que répondre, jamais d'action en jeu)
  // Phrase dite après son nom : Whisper la retranscrit (la reconnaissance Windows n'a servi qu'à repérer le nom)
  S.wake.on("wake", async (w) => {
    // Reconnaissance de Windows (secours) : même filtre, si le son est là
    if (w.wav && moiActif() && !w.alone) {
      let m = null;
      try { m = await S.moi.verifie(pcm16k(fs.readFileSync(w.wav)), settings.get("assistant.maVoixNiveau")); } catch {}
      if (!m || m.v !== "oui") { fs.rm(w.wav, { force: true }, () => {}); return; }
    }
    if (w.wav && !w.alone) {
      const t = await S.stt.transcribe(w.wav, { prompt: whisperPrompt() });
      if (t.ok) {
        const nm = (settings.get("assistant.name") || "Iris").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const text = t.text.replace(new RegExp(`^.{0,12}?${nm}[\\s,.!?]*`, "i"), "").trim();
        if (text) { w.text = text; w.confidence = Math.max(w.confidence, 0.9); }
      }
    } else if (w.wav) fs.rm(w.wav, { force: true }, () => {});
    delete w.wav;
    send("as:wake", w);
  });
  S.wake.on("state", (s) => send("as:wakeState", s));
  S.wake.on("error", (e) => console.warn("[iris] écoute permanente :", e));
  const applyWake = () => {
    // Avec Whisper, c'est la page qui écoute (micro au choix) ; la reconnaissance Windows reste en secours
    const la = !/^(?:vide|trouvee)$/.test(S.db.memAll()["iris.place"] || ""); // pas encore retrouvée (ui/core/absente.js) : personne n'écoute
    if (la && settings.get("assistant.enabled") !== false && settings.get("assistant.wake") !== false && !S.stt.live && !FAUX_MICRO) S.wake.start(settings.get("assistant.name") || "Iris");
    else S.wake.stop();
  };
  setTimeout(applyWake, 3000); S.regleEcoute = applyWake;
  quand(/^assistant\.(wake|enabled|name)$/, applyWake);
  setTimeout(() => {
    const pending = S.ai.installPending();
    if (actif("ai") && (pending || (settings.get("assistant.useBrain") !== false && !S.brain.loin()))) S.ai.boot(); // sur une autre machine : rien à charger ici
    // Whisper fait partie de l'IA locale : installé avec elle, démarré avec Helm
    // Whisper est installé d'office (module « écoute ») : pas de bouton, il s'installe tout seul s'il manque,
    // puis l'écoute rapide pour le jeu (processeur)
    if (actif("ear")) {
      if (!S.stt.installed() && !DEMO) S.stt.install().then(() => { if (!S.stt.fastInstalled()) return S.stt.installFast(); }).catch(() => {});
      else { S.stt.start(); if (!DEMO && !S.stt.fastInstalled()) setTimeout(() => S.stt.installFast().catch(() => {}), 60000); }
    }
  }, 6000);
  // Whisper prêt : c'est la page qui écoute ; Whisper absent ou arrêté : la reconnaissance Windows prend le relais
  S.stt.on("status", (s) => { send("stt:status", s); if (s.ready === S.wake.wanted) applyWake(); });
  // Iris n'obéit qu'à ta voix (Réglages › Iris › Assistante) : l'empreinte reste ici, la page n'en voit que l'état
  const applyMoi = () => {
    if (!S.moi.moi) S.moi.charge(settings.secret("maVoix"));
    if (moiActif()) S.moi.start(); else if (!S.moi.lecon) S.moi.stop();
  };
  setTimeout(applyMoi, 5000);
  quand(/^assistant\.(maVoix|enabled)$/, applyMoi);
  S.discord.on("voice", (v) => { S.lastVoice = v; send("discord:voice", v); });
  if (actif("discord")) S.discord.start(); else S.discord.setStatus("off", "Module Discord non installé");
  S.scan.on("reading", (r) => send("scan:reading", r));
  S.scan.on("rock", (r) => send("scan:rock", r));
  S.stock.on("changed", (why) => send("stock:changed", why));
  // Les deux seuls programmes que Helm ouvre avec lui : Spotify et HWiNFO
  setTimeout(() => S.apps.spotifyAuto().then((r) => { if (r.missing) send("spotify:missing", true); }).catch(() => {}), 5000); // module Spotify : l'appli s'ouvre avec Helm
  setTimeout(() => S.apps.hwinfoAuto().catch(() => {}), 8000); // températures CPU (si activées depuis l'écran PC)

  // Réglages modifiés → services concernés
  quand(/^(game\.(address|enabled)|secret\.passphrase)$/, applyJeu);
  quand(/^display\.hideTaskbar$/, barreDesTaches);
  quand(/^(discord\.|secret\.discordSecret$)/, () => { if (actif("discord")) S.discord.configure(cfgDiscord()); });
  quand(/^fleetyards\./, () => { S.fleet.enabled = settings.get("fleetyards.enabled") !== false; S.fleet.quality = settings.get("fleetyards.quality") === "full" ? "full" : "lite"; });
  quand(/^stock\.source$/, () => S.stock.reopen());
  quand(/^display\.startWithWindows$/, () => applyLogin());
  quand(/^display\.keepAwake$/, () => applyAwake());
  // Version du jeu changée par un profil importé (quand elle l'est dans TOUCHES, cet écran s'en occupe)
  settings.on("change", (p, v) => { if (p === "*" && v.includes("binds.channel")) { S.binds.watch(); send("binds:changed", S.binds.info()); } });
  settings.on("change", () => send("settings:changed", settings.public()));
  // Modules (choisis à l'installation ; voix, écoute et IA locale aussi dans Réglages) : un module coupé
  // disparaît de l'interface et ses services s'arrêtent ; un module ajouté se télécharge et se règle seul.
  function applyModule(k, on) {
    if (k === "head" && !on && settings.get("headtrack.enabled")) settings.set("headtrack.enabled", false);
    if (k === "voice") {
      if (on && !S.nv.installed()) S.nv.install().then((s) => { if (s.installed) { settings.set("voice.mode", "neural"); warmVoice(); } }).catch(() => {});
      if (!on && settings.get("voice.mode") === "neural") settings.set("voice.mode", "win");
    }
    if (k === "ear") {
      if (on && !DEMO && !S.stt.installed()) S.stt.install(); // la démo ne télécharge rien d'elle-même
      if (on && S.stt.installed()) S.stt.start();
      if (!on) {
        if (settings.get("assistant.wake") !== false) settings.set("assistant.wake", false);
        couper(S.stt);
      }
    }
    if (k === "discord") {
      if (on) S.discord.configure(cfgDiscord());
      else { S.discord.stop(); S.discord.setStatus("off", "Module Discord non installé"); }
    }
    if (k === "spotify") {
      if (on) S.spotify.start(); else { S.spotify.stop(); S.spotify.access = null; S.spotify.set("off", "Module Spotify non installé"); }
    }
    if (k === "ai") {
      if (on && !DEMO && !S.ai.runtimeInstalled()) S.ai.requestInstall();
      if (settings.get("assistant.useBrain") !== on) settings.set("assistant.useBrain", on);
      if (on) S.ai.boot(); else couper(S.ai);
    }
    // Radio et phrases enregistrées d'Iris : le pack vient tout seul s'il manque. Décochées, les phrases restent sur le disque sans
    // servir (Réglages › Voix les efface)
    if ((k === "radio" || k === "phrases") && on && !S[k].status().installed) S[k].tour().catch(() => {});
    if (k === "tablette" && S.tablette) S.tablette.applique();
  }
  quand(/^modules\.\w+$/, (l) => { for (const p of l) applyModule(p.slice(8), settings.get(p) !== false); });
  const applyLogin = () => {
    if (!app.isPackaged) return;
    app.setLoginItemSettings({ openAtLogin: !!settings.get("display.startWithWindows"), path: process.execPath, args: [] });
  };
  // Case « Lancer Helm au démarrage de Windows » de l'installeur : appliquée une fois, via le réglage
  // (ainsi Réglages › Écran et démarrage reste le seul endroit qui gère ce lancement).
  const installFlag = path.join(path.dirname(process.execPath), "helm-install.ini");
  if (app.isPackaged && fs.existsSync(installFlag)) {
    try {
      const ini = fs.readFileSync(installFlag, "utf8");
      // Modules cochés dans l'installeur : Helm télécharge et règle seul ceux qui manquent
      const flag = (k) => { const m = ini.match(new RegExp(`^\\s*${k}\\s*=\\s*([01])`, "m")); return m ? m[1] === "1" : null; };
      const mods = { head: flag("head"), voice: flag("voice"), phrases: flag("phrases"), ear: flag("ear"), ai: flag("ai"), discord: flag("discord"), spotify: flag("spotify"), radio: flag("radio"), externe: flag("externe"), hangar: flag("hangar"), tablette: flag("tablette") };
      if (mods.ai == null && /localAI\s*=\s*1/.test(ini)) { mods.ai = true; mods.voice = true; } // ancien installeur
      if (!DEMO) settings.set("modules", { ...settings.get("modules"), ...Object.fromEntries(Object.entries(mods).filter(([, v]) => v != null)) });
      for (const [k, v] of Object.entries(mods)) if (v != null) applyModule(k, v);
      if (!DEMO && flag("iris") === false) settings.set("assistant.enabled", false); // Iris décochée : à rallumer dans Réglages › Iris › Assistante
      if (!DEMO) {
        fs.rmSync(installFlag, { force: true });
        if (/startWithWindows\s*=\s*1/.test(ini)) { settings.set("display.startWithWindows", true); applyLogin(); }
      }
    } catch (e) { console.warn("[helm] option d'installation :", e.message); }
  }
  console.log(`[helm] modules : ${Object.entries(settings.get("modules")).filter(([, v]) => v !== false).map(([k]) => k).join(", ") || "aucun"}`);
  // Packs et données du jeu, vérifiés à chaque lancement
  S.ajour = new (require("./services/ajour").AJour)({ donnees: S.donnees, paquets: [[S.radio, "épisodes de la radio"], [S.phrases, "phrases d'Iris"]] });
  S.ajour.on("etat", (e) => send("ajour:etat", e));
  S.ajour.lance();
  // La version de Helm elle-même : proposée au démarrage, jamais installée toute seule. En développement, HELM_VERSIONS : un fichier à la place de GitHub
  const essaiV = !app.isPackaged && process.env.HELM_VERSIONS;
  S.version = new (require("./services/version").Version)({ version: require(path.join(ROOT, "package.json")).version, dossier: path.join(userData, "maj"), installe: app.isPackaged,
    actif: () => (!DEMO || !!essaiV) && settings.get("maj.helm") !== false, ...(essaiV ? { liste: async () => JSON.parse(fs.readFileSync(essaiV, "utf8")) } : {}) });
  S.version.on("etat", (e) => send("version:etat", e));
  S.version.lance();
  S.carte.start();
  quand(/^radio\.enabled$/, () => { if (!S.radio.status().installed) S.radio.tour().catch(() => {}); });
  let awakeId = null;
  const applyAwake = () => {
    if (settings.get("display.keepAwake") && awakeId == null) awakeId = powerSaveBlocker.start("prevent-display-sleep");
    if (!settings.get("display.keepAwake") && awakeId != null) { powerSaveBlocker.stop(awakeId); awakeId = null; }
  };
  applyAwake();

  // Notifications par-dessus le jeu. HELM_HUD_ECRAN (« x,y,largeur,hauteur ») : essais en démo seulement, hors de la vue
  const ecranEssai = DEMO && /^-?\d+,-?\d+,\d+,\d+$/.test(process.env.HELM_HUD_ECRAN || "") ? process.env.HELM_HUD_ECRAN.split(",").map(Number) : null;
  S.hud = new Hud({ settings, ecran: ecranEssai && { id: 0, bounds: { x: ecranEssai[0], y: ecranEssai[1], width: ecranEssai[2], height: ecranEssai[3] } } });
  S.hudvol = new HudVol({ settings, hud: S.hud }); // l'approche en tête haute
  S.hudcap = new HudVol({ settings, hud: S.hud, quoi: "cap" }); // le cap vers un repère
  S.hudoeil = new HudVol({ settings, hud: S.hud, quoi: "oeil" }); // l'œil d'Iris, et ses sous-titres
quand(/^hud\./, () => { S.hud.applique(); S.hudvol.applique(); S.hudcap.applique(); S.hudoeil.applique(); });

  registerIpc();

  // Helm sur une tablette : les mêmes services que la page, à travers une liste fermée (services/tablette.js).
  // HELM_TABLETTE_HOTE : essais en démo seulement, pour n'écouter que sur ce PC.
  S.tablette = new Tablette({
    settings, version: app.getVersion(), hote: (DEMO && process.env.HELM_TABLETTE_HOTE) || null, fichier: fichierHelm,
    memoire: () => S.db.memAll(),
    ecritMemoire: (k, v, cle) => { S.db.memSet(k, v); versPage("mem:autre", { k, v }); S.tablette.evenement("mem:autre", { k, v }, cle); },
    etatInitial: () => [["telemetry:status", S.telemetry.status], ["telemetry:actions", S.telemetry.actions], ["discord:voice", S.lastVoice], ["keys:brake", { on: S.keys.latched, why: "" }]],
    appelle: async (canal, a, cle) => {
      if (canal === "scan:active") return cle ? scanActif(cle, !!a[0], a[1]) : { ok: false };
      const deja = doublon(canal, a, cle || "tablette");
      if (deja) return deja;
      let r;
      try { r = await SERVICES.get(canal)(...a); } catch (e) { console.warn(`[tablette ${canal}]`, e.message); return { ok: false, error: e.message, msg: e.message }; }
      if (/^refinery:(put|del)$/.test(canal)) versPage("refinery:autre", null);
      return r;
    },
  });
  S.tablette.on("etat", (e) => versPage("tab:etat", e));
  S.tablette.on("ajoute", (nom) => versPage("tab:ajoute", nom));
  S.tablette.on("parti", (cle) => { if (scanVeut.has(cle)) scanActif(cle, false); });
  quand(/^tablette\./, () => S.tablette.applique());
  S.tablette.applique();

  // État initial envoyé à chaque chargement de la page
  win.webContents.on("did-start-navigation", (e) => { if (e.isMainFrame && !e.isSameDocument) clipsRepart(); });
  win.webContents.on("render-process-gone", () => clipsRepart());
  win.webContents.on("did-finish-load", () => {
    send("telemetry:status", S.telemetry.status);
    send("settings:changed", settings.public());
    if (S.lastVoice) send("discord:voice", S.lastVoice);
  });

  if (arg("capture")) captureTool();
}).catch(async (e) => {
  // Démarrage raté : le dire, plutôt qu'une fenêtre vide ou un processus sans fenêtre
  console.error("[helm] démarrage impossible :", e);
  quitting = true;
  await stopServices();
  if (!SILENCE) dialog.showErrorBox("Helm n'a pas pu démarrer", `${e.message}\n\nLe détail est dans ${journal.fichier()}`);
  app.exit(1);
});

// ---------------------------------------------------------------------------- IPC
// Mode développement en démo : le simulateur s'ouvre dans sa propre fenêtre, à côté de Helm
const SIM_WINDOW = !app.isPackaged && process.argv.includes("--live") && process.argv.includes("--demo");
let simWin = null;
function openSimWindow() {
  if (simWin && !simWin.isDestroyed()) { simWin.show(); simWin.focus(); return; }
  const b = win && !win.isDestroyed() ? win.getBounds() : { x: 100, y: 100, width: 0, height: 0 };
  // À droite de Helm si l'écran a la place, sinon contre le bord droit du même écran
  const wa = screen.getDisplayMatching(b).workArea, W = 520, Hh = Math.min(780, wa.height);
  const x = b.x + b.width + 12 + W <= wa.x + wa.width ? b.x + b.width + 12 : Math.max(wa.x, wa.x + wa.width - W);
  const y = Math.max(wa.y, Math.min(b.y, wa.y + wa.height - Hh));
  simWin = new BrowserWindow({
    x, y, width: W, height: Hh, title: "Simulateur Helm", backgroundColor: "#0b0f16", autoHideMenuBar: true,
    webPreferences: { preload: langue.copie(path.join(__dirname, "..", "preload.js")), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  simWin.loadFile(path.join(__dirname, "..", "ui", "sim.html"));
  simWin.webContents.on("console-message", (e, level, message, line, source) => { if (level >= 2) console.warn(`[simulateur] ${message} (${path.basename(String(source || ""))}:${line})`); });
  simWin.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  simWin.on("closed", () => { simWin = null; });
  if (win && !win.isDestroyed()) win.once("closed", () => { if (simWin && !simWin.isDestroyed()) simWin.destroy(); });
}

// Le PC est le seul à parler au jeu : la page, la voix et les tablettes passent toutes par ici.
// Le même ordre, venu d'un AUTRE écran dans la foulée, ne part pas : sinon TRAIN touché sur deux écrans sort puis rentre.
const DOUBLON_MS = 700, SANS_DOUBLON = new Set(["mix:set"]); // un curseur qu'on glisse n'est pas un ordre
const partis = new Map(); // ordre → { qui, t }
function doublon(canal, a, qui) {
  if (!COMMANDES.includes(canal) || SANS_DOUBLON.has(canal)) return null;
  const k = canal + JSON.stringify(a), t = Date.now(), avant = partis.get(k);
  if (avant && avant.qui !== qui && t - avant.t < DOUBLON_MS) return { ok: false, status: "DEJA", message: "déjà parti d'un autre écran", msg: "Déjà parti d'un autre écran" };
  if (partis.size > 100) partis.clear();
  partis.set(k, { qui, t });
  return null;
}

const SERVICES = new Map(); // canal → service : la tablette passe par là aussi
function handle(channel, fn) {
  SERVICES.set(channel, fn);
  ipcMain.handle(channel, async (_e, ...a) => {
    const deja = doublon(channel, a, "pc");
    if (deja) return deja;
    try { return await fn(...a); } catch (e) { console.warn(`[ipc ${channel}]`, e.message); return { ok: false, error: e.message, msg: e.message }; }
  });
}

const TITRES_ZONE = { scan: "Trace un rectangle autour du nombre, juste après l'icône.", rock: "Trace un rectangle autour du panneau SCAN RESULTS, noms et nombres compris.", refinery: "Trace un rectangle autour de la liste des travaux." };
// L'image figée dit de quelle zone il s'agit, et si celle de l'autre poste est déjà faite
function lieuZone(k, poste, reglees) {
  if (k === "refinery") return { lieu: "TERMINAL DE RAFFINERIE", autre: "" };
  const tourelle = poste === "tourelle", autre = reglees[tourelle ? "cockpit" : "tourelle"];
  return { lieu: `ZONE ${tourelle ? "DE LA TOURELLE" : "DU PILOTE"} · ${k === "rock" ? "SCAN RESULTS" : "SIGNATURE"}`, autre: `Zone ${tourelle ? "du pilote" : "de la tourelle"} : ${autre ? "déjà réglée" : "pas encore réglée"}` };
}
// Lecture de l'écran pendant le minage : demandée par la page de Helm, par une tablette, ou par les deux
const scanVeut = new Map();
function scanActif(qui, on, rock = 0) { // rock : 0 non, 1 aussi, 2 d'abord (page MINAGE)
  if (on) scanVeut.set(qui, rock === 2 ? 2 : rock ? 1 : 0); else scanVeut.delete(qui);
  if (on) S.scan.fov = DEMO ? S.scan.fov : jeu.champ(S.settings);
  S.scan.setActive(scanVeut.size > 0, Math.max(0, ...scanVeut.values()));
  return { zone: S.scan.zone, rock: S.scan.rkZone, decalee: S.scan.decalee(rock === 2 ? "rock" : null) };
}

function registerIpc() {
  const { settings } = S;

  handle("app:info", () => ({ version: require(path.join(ROOT, "package.json")).version, demo: DEMO, simWindow: SIM_WINDOW, packaged: app.isPackaged, userData: app.getPath("userData"), logs: journal.dossier(), platform: os.release(), contact: !!require(path.join(ROOT, "package.json")).contact }));
  handle("app:quit", () => app.quit());
  // Saisie de texte : la fenêtre (normalement sans clavier, pour ne pas le prendre au jeu) accepte
  // le clavier physique et Ctrl+V le temps de la saisie, puis redevient comme avant.
  handle("app:textFocus", (on) => {
    if (!win || win.isDestroyed() || !win.__noFocus) return true;
    // Jeu en plein écran exclusif : prendre le clavier le ferait sortir (comme Alt+Tab). On reste au
    // clavier tactile de Helm, le jeu garde le premier plan.
    if (on && S.perf && S.perf.fs === 3) return false;
    if (on) { win.setFocusable(true); win.focus(); win.webContents.focus(); }
    else {
      win.setFocusable(false);
      // setFocusable(false) retire aussi la fenêtre de la barre des tâches : on l'y remet
      setTimeout(() => { if (!win.isDestroyed()) win.setSkipTaskbar(false); }, 50);
    }
    return true;
  });
  // Mode démo (depuis les sources seulement) : Helm se relance avec (ou sans) le faux jeu. Réglages séparés
  // (settings.demo.json), aucune touche envoyée, base de stock temporaire.
  // Passage démo ↔ jeu sans fermer la fenêtre : la page affiche un écran de chargement, Helm arrête
  // ses services, lance la nouvelle instance cachée derrière, et ne se retire qu'une fois qu'elle est
  // affichée au même endroit (marqueur écrit par la nouvelle).
  handle("app:demo", async (on) => {
    if (app.isPackaged) return { ok: false, msg: "Pas de démo dans l'application installée" };
    const args = process.argv.slice(2).filter((a) => a !== "--demo" && !/^--(mock-at|capture|takeover|eval|click|wait|delay)=/.test(a));
    const marker = path.join(app.getPath("temp"), `helm-relais-${process.pid}.ok`);
    try { fs.rmSync(marker, { force: true }); } catch {}
    quitting = true; // l'arrêt est fait ici
    await stopServices();
    try { app.releaseSingleInstanceLock(); } catch {}
    const full = [process.argv[1], ...args, ...(on ? ["--demo"] : []), `--takeover=${marker}`];
    require("child_process").spawn(process.execPath, full, { detached: true, stdio: "ignore", cwd: process.cwd() }).unref();
    const t0 = Date.now();
    const wait = setInterval(() => {
      if (fs.existsSync(marker) || Date.now() - t0 > 45000) { clearInterval(wait); try { fs.rmSync(marker, { force: true }); } catch {} releaseTaskbar(); app.exit(0); }
    }, 200);
    return { ok: true };
  });
  // Langue de Helm : lue sans rien donner, changée avec « fr » ou « en ». Helm redémarre, et charge l'autre copie de ses textes
  handle("app:langue", (l) => {
    if (l == null) return { ok: true, code: langue.code };
    if (l === langue.code) return { ok: true, code: l };
    if (!langue.garde(l)) return { ok: false, msg: "La langue n'a pas pu être gardée" };
    quitting = true;
    stopServices().finally(() => { app.relaunch({ args: process.argv.slice(1).filter((a) => !/^--(langue|takeover)=/.test(a)) }); app.exit(0); });
    return { ok: true, code: l };
  });
  handle("app:reload", async () => { await S.clips.finit(() => versPage("clips:touche", "fin")); win.reload(); }); // un enregistrement en cours se termine d'abord
  // --- fabrication (plans, missions, réputations)
  // --- Spotify
  handle("spotify:info", () => S.spotify.info());
  handle("spotify:connect", () => S.spotify.connect().catch((e) => ({ ok: false, msg: e.message })));
  handle("spotify:disconnect", () => S.spotify.disconnect());
  handle("spotify:test", () => S.spotify.test());
  handle("spotify:state", () => S.spotify.state());
  handle("spotify:lists", (force) => S.spotify.lists(!!force));
  handle("spotify:cmd", (a, arg) => S.spotify.cmd(String(a), arg));
  handle("spotify:ouvre", (uri) => S.spotify.ouvre(String(uri || "")));
  handle("enreg:status", () => S.phrases.status());
  handle("enreg:verifier", () => S.phrases.verifier());
  handle("enreg:installer", () => S.phrases.installer());
  handle("enreg:retirer", () => S.phrases.retirer());
  handle("radio:status", () => S.radio.status());
  handle("radio:liste", () => S.radio.liste());
  handle("radio:son", (no) => S.radio.son(no));
  handle("ajour:etat", () => S.ajour.etat());
  handle("carte:tout", () => S.carte.tout());
  handle("carte:reperes", () => S.db.mmAll());
  handle("carte:pose", (r) => { const ok = !!r && S.db.mmPut(r); if (ok) send("carte:reperes"); return ok; });
  handle("carte:retire", (id) => { S.db.mmDel(id); send("carte:reperes"); return true; });
  handle("carte:copie", async (t) => { await require("electron").clipboard.writeText(String(t || "").slice(0, 300)); return true; });

  handle("spotify:installed", () => S.apps.spotifyInstalled());
  handle("spotify:store", () => S.apps.spotifyStore());
  handle("spotify:portal", () => shell.openExternal("https://developer.spotify.com/dashboard"));
  handle("bp:list", (force) => S.bp.list(!!force));
  handle("version:attend", async () => { if (S.version.cours) await S.version.cours; return S.version.etat(); });
  handle("version:verifier", () => S.version.verifier());
  handle("version:telecharge", () => S.version.telecharge());
  handle("version:ouvre", async () => { const ok = await S.version.ouvre(); if (ok) setTimeout(() => app.quit(), 600); return ok; });
  handle("jeu:maj", () => S.maj.etat());
  handle("jeu:vue", () => S.maj.vue());
  handle("jeu:plans", () => S.maj.plans());
  handle("jeu:change", () => S.patch.etat());
  handle("jeu:changeDit", (quoi) => S.patch.dit(String(quoi || "")));
  // « Où acheter, où vendre » : tables d'UEX gardées sur ce PC, recherche locale. Ni la question ni la position ne partent.
  handle("prix:status", () => S.prix.status());
  handle("prix:pretes", async (force) => { const avant = S.prix.status().at, ok = await S.prix.pretes(!!force); if (S.prix.status().at !== avant) setRomains(S.prix.romains()); return ok; });
  const { routes } = require("./services/routes");
  const noms = (l, n = 8) => (Array.isArray(l) ? l.slice(0, n).map((x) => String(x).slice(0, 80)) : []);
  handle("prix:cherche", (q, ici, vente) => S.prix.cherche(String(q || "").slice(0, 200), noms(ici), !!vente));
  handle("prix:partout", async (q, ici) => ((await S.prix.pretes()) ? S.prix.partout(String(q || "").slice(0, 200), noms(ici)) : { ok: false }));
  handle("prix:noms", async (vente) => { await S.prix.pretes(); return S.prix.noms(!!vente); });
  handle("prix:ressources", async (l, ici) => ((await S.prix.pretes()) ? { ok: true, at: S.prix.status().at, l: S.prix.ressources(noms(l, 100), noms(ici)) } : { ok: false, msg: "prix indisponibles, UEX ne répond pas" }));
  handle("prix:vaisseau", async (nom, ici) => ((await S.prix.pretes()) ? { ok: true, at: S.prix.status().at, f: S.prix.vaisseau(String(nom || "").slice(0, 80), noms(ici)) } : { ok: false, msg: "prix indisponibles, UEX ne répond pas" }));
  handle("prix:trajet", async (l, ici) => {
    if (!(await S.prix.pretes())) return { ok: false, msg: "prix indisponibles, UEX ne répond pas" };
    return S.prix.trajet((Array.isArray(l) ? l.slice(0, 40) : []).filter((x) => x && typeof x === "object").map((x) => ({ n: String(x.n || "").slice(0, 80), q: Number(x.q) || 1, vivres: !!x.vivres, k: Number(x.k) || 0 })), noms(ici));
  });
  handle("prix:routes", async (o, ici) => {
    if (!(await S.prix.pretes())) return { ok: false, msg: "prix indisponibles, UEX ne répond pas" };
    const x = o && typeof o === "object" ? o : {};
    const m = x.qt && Number(x.qt.v) > 0 ? { v: Number(x.qt.v), s: Math.max(0, Number(x.qt.s) || 0) } : null;
    return routes(S.prix, { scu: Math.min(100000, Number(x.scu) || 0), qt: m, tri: x.tri === "gain" ? "gain" : "min", boucle: !!x.boucle, budget: x.budget == null ? null : Number(x.budget) || 0, pres: !!x.pres, illegal: !!x.illegal, depuis: String(x.depuis || "").slice(0, 80), systeme: String(x.systeme || "").slice(0, 40) }, noms(ici));
  });
  handle("prix:distances", async (noms, ici) => ((await S.prix.pretes()) ? S.prix.distances((Array.isArray(noms) ? noms : []).slice(0, 80).map((x) => String(x).slice(0, 80)), (Array.isArray(ici) ? ici : []).slice(0, 8).map((x) => String(x).slice(0, 80))) : { ok: false }));
  handle("prix:places", async () => ((await S.prix.pretes()) ? S.prix.places() : []));
  // Ce que le journal du jeu dit de tes achats et de tes rangements (services/inventaire.js)
  handle("journal:etat", () => S.inventaire.etat());
  handle("journal:vivres", () => S.inventaire.vivres());
  handle("journal:regle", (code, classe, n) => S.inventaire.regle(String(code || "").slice(0, 80), String(classe || "").slice(0, 120), n));
  handle("journal:oublie", (code) => S.inventaire.oublie(String(code || "").slice(0, 80)));
  handle("journal:mort", () => S.inventaire.mort());
  handle("fret:etat", () => S.fret.etat());
  handle("fret:retire", (id) => S.fret.retire(String(id || "")));
  if (DEMO) handle("fret:essai", (l) => S.fret.essai(l));
  if (DEMO) handle("journal:essai", (o) => S.inventaire.essai(o || {}));
  // Données du jeu en ligne (services/donnees.js)
  handle("donnees:lit", () => S.donnees.lit());
  handle("donnees:etat", () => S.donnees.etat());
  handle("donnees:maj", () => { S.donnees.rafraichis(true).catch(() => {}); return S.donnees.etat(); });
  handle("bp:recette", (id) => S.bp.recette(String(id)));
  handle("bp:detail", (id) => S.bp.detail(String(id)).catch((e) => ({ error: e.message })));
  handle("rep:etat", (force) => S.rep.etat(S.inventaire.d, !!force).catch((e) => ({ error: e.message })));
  handle("app:openData", () => shell.openPath(app.getPath("userData")));
  // Logs : l'Explorateur s'ouvre sur le dossier, le fichier du jour déjà sélectionné
  handle("app:openLogs", () => { console.log("[helm] logs ouverts depuis Réglages"); shell.showItemInFolder(journal.fichier()); return { ok: true, file: journal.fichier() }; });
  ipcMain.on("app:logErreur", (_e, t) => console.error("[page]", String(t || "").slice(0, 3000)));
  // Aide (faite par build/aide.mjs), dans le navigateur du PC. Windows perd le « #page » d'une adresse de fichier : une petite page par sujet y mène
  handle("app:aide", (id) => {
    const f = langue.copie(path.join(__dirname, "..", "aide", "p", `${/^[a-z0-9-]{1,60}$/.test(id) ? id : "bienvenue"}.html`));
    return fs.existsSync(f) ? shell.openPath(f).then((e) => (e ? { ok: false, msg: "Aide : " + e } : { ok: true })) : { ok: false, msg: "Aide introuvable" };
  });
  // Wiki des développeurs (page faite par build/wiki.mjs), dans le navigateur du PC
  // Les sites cités dans les mentions légales : cette liste, rien d'autre. Le contact est l'invitation du serveur Discord de Helm
// (« contact » dans package.json, repris par l'installeur) ; vide, le bouton n'est pas montré
const CONTACT = String(require(path.join(ROOT, "package.json")).contact || ""), SITES = { contact: CONTACT, uex: "https://uexcorp.space", api: "https://api.star-citizen.wiki", wiki: "https://starcitizen.tools", fleetyards: "https://fleetyards.net", rsi: "https://robertsspaceindustries.com",
  // L'IA en ligne du joueur : où faire sa clé, et où poser une limite de dépense
  iaMistral: "https://console.mistral.ai/api-keys", iaMistralLimite: "https://admin.mistral.ai/organization/spending-limits", iaClaude: "https://platform.claude.com/keys/api-keys", iaClaudeLimite: "https://platform.claude.com/spending/billing", iaOpenrouterLimite: "https://openrouter.ai/settings/keys", iaChatgptLimite: "https://chatgpt.com/#settings/Usage", iaOllama: "https://ollama.com/download" };
handle("app:site", (k) => (Object.hasOwn(SITES, k) && /^https:\/\//.test(SITES[k]) ? shell.openExternal(SITES[k]).then(() => ({ ok: true })) : { ok: false }));
// La marque de la carte graphique, pour le guide des 60 images (NVIDIA d'abord : à côté d'une puce AMD ou Intel, c'est elle qui joue)
handle("app:carte", async () => { const l = ((await app.getGPUInfo("basic").catch(() => null)) || {}).gpuDevice || [], a = (n) => l.some((g) => g.vendorId === n); return { marque: a(0x10de) ? "nvidia" : a(0x1002) ? "amd" : "" }; });
handle("app:wiki", () => shell.openPath(langue.copie(path.join(__dirname, "..", "wiki", "index.html"))).then((e) => (e ? { ok: false, msg: "Wiki : " + e } : { ok: true })));
  handle("app:displays", () => screen.getAllDisplays().map((d, i) => ({ id: d.id, index: i, label: d.label || `Écran ${i + 1}`, w: d.size.width, h: d.size.height, primary: d.id === screen.getPrimaryDisplay().id, touch: d.touchSupport === "available", current: win && screen.getDisplayMatching(win.getBounds()).id === d.id })));

  // --- jeu
  // Refusée par le jeu : son nom et la raison vont dans le journal, on la retrouve après coup
  handle("telemetry:trigger", async (action, holdMs) => {
    const r = await S.telemetry.trigger(String(action), holdMs | 0);
    if (r.status !== "OK") console.log(`[jeu] commande refusée : ${String(action).slice(0, 60)} (${r.status}${r.message ? ", " + r.message : ""})`);
    return r;
  });
  handle("telemetry:refreshActions", () => S.telemetry.refreshActions());
  // État courant (la page peut s'abonner après les premiers envois)
  handle("telemetry:diag", () => S.telemetry.diagnose({ demo: DEMO }));
  handle("telemetry:state", () => ({ status: S.telemetry.status, actions: S.telemetry.actions || null }));

  // --- par-dessus le jeu
  ipcMain.on("hud:montre", (_e, m) => S.hud.montre(m));
  ipcMain.on("hud:retire", (_e, t) => S.hud.retire(t));
  ipcMain.on("hud:suit", (_e, p) => S.hud.suit(p));
  handle("hud:etat", () => S.hud.etat());
ipcMain.on("hud:vol", (_e, d) => S.hudvol.montre(d && typeof d === "object" ? d : null));
ipcMain.on("hud:vol:suit", (_e, p) => S.hudvol.suit(p));
handle("hud:vol:etat", () => S.hudvol.etat());
  ipcMain.on("hud:cap", (_e, d) => S.hudcap.montre(d && typeof d === "object" ? d : null));
  ipcMain.on("hud:cap:suit", (_e, p) => S.hudcap.suit(p));
  handle("hud:cap:etat", () => S.hudcap.etat());
ipcMain.on("hud:oeil", (_e, d) => S.hudoeil.montre(d && typeof d === "object" ? d : null));
ipcMain.on("hud:oeil:suit", (_e, p) => S.hudoeil.suit(p));
handle("hud:oeil:etat", () => S.hudoeil.etat());

  // --- clips vidéo
  handle("clips:source", (quoi) => S.clips.source(quoi === "ecran" ? "ecran" : "jeu"));
  // On filme, ou plus : le son du jeu suit. L'écran seulement : la tête haute de Helm, d'habitude absente des captures, y est
  const filme = (on, quoi, son) => {
    if (on && son && (!DEMO || process.env.HELM_CLIPS_SON)) S.sonJeu.start(); else S.sonJeu.stop();
    for (const h of [S.hud, S.hudvol, S.hudcap, S.hudoeil]) h.expose(!!on && quoi === "ecran");
    return { ok: true };
  };
  handle("clips:filme", filme);
  clipsRepart = () => { filme(false); S.clips.repart(); };
  ipcMain.on("clips:lot", (_e, b) => { try { S.clips.recoit(b); } catch (err) { console.warn("[clips] lot :", err.message); } });
  handle("clips:garde", (sec) => S.clips.garde(Math.max(5, Math.min(600, Number(sec) || 0))));
  handle("clips:demarre", () => S.clips.demarre());
  handle("clips:arrete", () => S.clips.arrete());
  handle("clips:etat", () => S.clips.etat());
  handle("clips:ouvre", async (n) => { const f = S.clips.fichier(String(n)); if (!f || !fs.existsSync(f)) return { ok: false, msg: "Ce clip n'est plus là" }; const e = await shell.openPath(f); return e ? { ok: false, msg: e } : { ok: true }; });
  // Son dossier, la vidéo déjà choisie dedans
  handle("clips:montre", (n) => { const f = S.clips.fichier(String(n)); if (!f || !fs.existsSync(f)) return { ok: false, msg: "Ce clip n'est plus là" }; shell.showItemInFolder(f); return { ok: true }; });
  handle("clips:dossier", async () => {
    const r = await dialog.showOpenDialog(win, { title: "Où ranger tes clips", defaultPath: S.clips.dossier(), properties: ["openDirectory", "createDirectory"] });
    return r.canceled || !r.filePaths[0] ? ANNULE : S.clips.choisit(r.filePaths[0]);
  });
  handle("clips:dossierOuvre", async () => { const d = await S.clips.pret(); if (!d.ok) return d; const e = await shell.openPath(d.d); return e ? { ok: false, msg: e } : { ok: true, repli: d.repli }; });

  // --- réglages
  handle("settings:get", () => settings.public());
  handle("settings:set", (p, v) => settings.set(String(p), v));
  handle("settings:setSecret", (name, v) => settings.setSecret(String(name), String(v || "")));
  handle("settings:export", async () => {
    const r = await dialog.showSaveDialog(win, { title: "Exporter le profil Helm", defaultPath: "helm-profil.json", filters: [{ name: "Profil Helm", extensions: ["json"] }] });
    if (r.canceled || !r.filePath) return ANNULE;
    fs.writeFileSync(r.filePath, JSON.stringify(settings.exportProfile(), null, 2));
    return { ok: true, file: r.filePath };
  });
  // Rapport de diagnostic : une copie part là où le joueur le dit, nulle part ailleurs
  handle("rapport:etat", () => S.rapport.etat());
  handle("rapport:demarre", () => S.rapport.demarre());
  handle("rapport:arrete", () => S.rapport.arrete());
  handle("rapport:vu", (nom) => S.rapport.vu(nom));
  handle("rapport:ouvre", () => shell.openPath(S.rapport.fichier()).then((e) => (e ? { ok: false, msg: e } : { ok: true })));
  handle("rapport:enregistre", async () => {
    const jour = new Date(S.rapport.etat().dernier || Date.now()).toLocaleDateString("sv-SE");
    const r = await dialog.showSaveDialog(win, { title: "Enregistrer le rapport", defaultPath: `helm-rapport-${jour}.html`, filters: [{ name: "Page web", extensions: ["html"] }] });
    if (r.canceled || !r.filePath) return ANNULE;
    fs.copyFileSync(S.rapport.fichier(), r.filePath);
    return { ok: true };
  });
  handle("settings:import", async () => {
    const f = await choisirFichier("Importer un profil Helm", "Profil Helm", ["json"]);
    return f ? { ok: true, settings: settings.importProfile(JSON.parse(fs.readFileSync(f, "utf8"))) } : ANNULE;
  });
  // Mémoire de l'interface (table ui_memory) : lue d'un coup au chargement de la page, écrite au fil de l'eau
  ipcMain.on("mem:all", (e) => { try { e.returnValue = S.db.memAll(); } catch { e.returnValue = {}; } });
  ipcMain.on("mem:set", (_e, k, v) => { try { if (typeof k !== "string") return; S.db.memSet(k, v); if (k === "iris.place" && S.regleEcoute) S.regleEcoute(); if (S.tablette && PARTAGE.has(k)) S.tablette.evenement("mem:autre", { k, v }); } catch (err) { console.warn("[mem]", err.message); } });
  ipcMain.on("mem:import", (_e, obj) => { try { if (obj && typeof obj === "object") S.db.memImport(obj); } catch (err) { console.warn("[mem]", err.message); } });
  // Mémoire d'Iris (table iris_memory, 4 jours)
  handle("iris:history", () => S.db.irisSince());
  // Questions d'Iris (tables iris_questions / iris_answers) et travaux de raffinerie (table refinery_jobs)
  handle("iris:dlgAll", () => S.db.dlgAll());
  handle("iris:dlgCount", () => S.db.dlgCount());
  handle("iris:dlgSeed", (list) => S.db.dlgSeed(Array.isArray(list) ? list : []));
  ipcMain.on("iris:dlgAsked", (_e, id) => { try { S.db.dlgAsked(id); } catch {} });
  // Souvenirs marquants et profil d'Iris : gardés pour toujours (tables iris_souvenirs, iris_profil)
  handle("iris:souvAll", () => S.db.souvAll());
  handle("iris:souvAdd", (kind, content, place, ship) => ({ id: S.db.souvAdd(kind, content, place, ship) }));
  ipcMain.on("iris:souvRecalled", (_e, id) => { try { S.db.souvRecalled(id); } catch {} });
  handle("iris:profilAll", () => S.db.profilAll());
  ipcMain.on("iris:profilSet", (_e, k, v) => { try { if (k && v != null) S.db.profilSet(k, v); } catch {} });
  // L'histoire du personnage : lue et écrite par la page du PC seulement
  handle("histoire:lit", () => S.histoire.lit());
  handle("histoire:garde", (d) => S.histoire.garde(d));
  // Tes phrases à toi (table voice_phrases)
  handle("phrases:all", () => S.db.phrasesAll());
  handle("phrases:put", (p) => S.db.phrasePut(p || {}));
  handle("phrases:del", (id) => S.db.phraseDel(id));
  // Équipiers du vocal (tables discord_potes, discord_faits)
  handle("potes:all", () => S.db.potesAll());
  handle("potes:set", (id, p) => S.db.poteSet(id, p || {}));
  handle("potes:del", (id) => S.db.poteDel(id));
  handle("potes:faitAdd", (id, t) => S.db.faitAdd(id, t));
  handle("potes:faitDel", (id) => S.db.faitDel(id));
  // Communication externe : sur appui (ou ordre) du joueur, jamais au démarrage. Seule exception, s'il l'a permise : le jour de son
  // anniversaire, une demi-minute (ui/core/anniversaire.js)
  const noterPotes = (v) => { if (!externe || !v || !v.channel) return; for (const m of v.members) if (m.id !== v.moi) { try { S.db.poteVu(m.id, m.name); } catch {} } };
  S.discord.on("voice", (() => { let k = ""; return (v) => { const n = externe && v.channel ? v.channel.id + v.members.map((m) => m.id).join() : ""; if (n !== k) { k = n; noterPotes(v); } }; })());
  handle("ext:start", async ({ cable = "", entend = true } = {}) => {
    externe = true;
    noterPotes(S.lastVoice);
    if (entend && !DEMO) S.sonDiscord.start();
    return S.discord.micro(true, String(cable));
  });
  handle("ext:stop", () => { externe = false; S.sonMusique.stop(); S.sonDiscord.stop(); return S.discord.micro(false); });
  handle("ext:site", () => shell.openExternal("https://vb-audio.com/Cable/"));
  handle("ext:musique", (on) => { if (on && externe && !DEMO) S.sonMusique.start(); else S.sonMusique.stop(); return { ok: true, etat: S.sonMusique.etat }; });
  // Journaux de vol (table flight_logs, pour toujours)
  handle("flightlog:add", (r) => ({ id: r && r.started_at ? S.db.flAdd(r) : null }));
  handle("flightlog:context", () => S.db.flContext());
handle("session:garde", (s) => S.db.ssPut(s));
handle("session:liste", (n) => S.db.ssListe(Number(n) || 40));
handle("session:vols", (a, b) => S.db.ssVols(Number(a) || 0, Number(b) || 0));
  handle("session:toujours", () => S.parcours.tout());
  handle("refinery:all", () => S.db.rfAll());
  const suite = () => { S.tablette.evenement("refinery:autre", null); return { ok: true }; }; // les tablettes relisent la liste
  handle("refinery:put", (j) => { if (j && j.id) S.db.rfPut(j); return suite(); });
  handle("refinery:del", (id) => { S.db.rfDel(id); return suite(); });
  // --- Helm sur une tablette (Réglages › Tablette et téléphone)
  handle("tab:etat", () => S.tablette.etat());
  handle("tab:code", () => S.tablette.nouveauCode());
  handle("tab:annule", () => S.tablette.annuleCode());
  handle("tab:retire", (id) => S.tablette.retire(String(id)));
  ipcMain.on("iris:log", (_e, kind, content, role) => { try { if (["talk", "event", "session", "flight"].includes(kind)) S.db.irisLog(kind, content, role); } catch {} });

  // --- touches (appui du joueur uniquement)
  handle("pc:hwinfo", () => S.apps.hwinfoStatus());
  handle("pc:hwinfoSetup", () => S.apps.hwinfoSetup());
  handle("keys:combo", (combo, hold, libre) => S.keys.combo(String(combo), hold, { libre: libre === true || /^media_/.test(combo) }));
  handle("keys:console", (cmd) => S.keys.console(String(cmd)));
  handle("keys:chat", async (text, tabs) => {
    const r = await S.keys.chat(String(text), tabs);
    // En démo rien ne part : HELM_MOCK_POSITION tient lieu de ce que le jeu aurait copié (essais)
    if (DEMO && process.env.HELM_MOCK_POSITION && text === "/showlocation") setTimeout(() => send("carte:position", { t: process.env.HELM_MOCK_POSITION, ms: Date.now() }), 200);
    return r;
  });
  handle("keys:brake", (on) => S.keys.brake(!!on));
  handle("keys:brakeState", () => S.keys.latched);
  S.keys.on("latch", (r) => send("keys:brake", r));
  handle("keys:guette", (on, ping) => S.keys.guette(on === true, typeof ping === "string" ? ping.slice(0, 40) : ""));
  S.keys.on("touche", () => send("keys:touche"));
  handle("keys:check", (combo) => { try { parseCombo(combo); return { ok: true, label: labelCombo(combo) }; } catch (e) { return { ok: false, msg: e.message }; } });

  // --- PC
  handle("perf:snapshot", () => S.perf.snapshot());
  handle("dev:check", () => S.dev.check());
  handle("mix:list", () => S.mix.list());
  handle("mix:doucement", (pct) => S.mix.doucement(Number(pct)));
  handle("mix:preparer", () => S.mix.preparer());
  handle("mix:set", (name, vol, garde) => S.mix.set(String(name), Number(vol), !!garde));
  handle("mix:mute", (name, on) => S.mix.mute(String(name), !!on));
  handle("mix:lecteur", (quoi) => (S.spotify.demo ? S.spotify.lecteurDemo(String(quoi)) : S.mix.lecteur(String(quoi))));
  handle("mix:mic", (vol) => S.mix.mic(Number(vol)));
  handle("mix:micMute", (on) => S.mix.micMute(!!on));
  handle("dev:last", () => S.dev.last);
  handle("binds:read", () => S.binds.read());
  handle("binds:import", async () => {
    const f = await choisirFichier("Profil de touches de Star Citizen", "Profil XML", ["xml"]);
    return f ? S.binds.importe(f) : ANNULE;
  });
  handle("binds:game", () => S.binds.useGame());
  handle("binds:info", () => S.binds.info());
  handle("binds:chooseDir", () => S.binds.chooseDir(win));
  handle("binds:resetDir", () => S.binds.resetDir());
  handle("binds:setChannel", (c) => S.binds.setChannel(c));
  handle("binds:useLayout", (n) => S.binds.useLayout(n));
  handle("binds:openDir", () => S.binds.openDir());
  handle("binds:tour", () => S.binds.tour());
  handle("binds:axes", () => S.binds.axes());
  handle("binds:depart", (n) => S.binds.setDepart(n));
  handle("binds:photo", () => S.binds.photographier());

  // --- suivi de la tête
  handle("ht:center", () => (S.ht.enabled() ? (send("ht:command", "center"), { ok: true }) : { ok: false, msg: "le suivi de la tête est arrêté" }));
  handle("ht:status", () => S.ht.etat());
  ipcMain.on("ht:pose", (_e, p) => { if (p && typeof p === "object") S.ht.pose(p); });

  // --- Discord
  handle("discord:get", () => S.lastVoice || (S.discord && { status: S.discord.status }));
  // voulu : true pour couper, false pour rétablir ; absent, l'état s'inverse (boutons)
  handle("discord:toggle", async (which, voulu) => {
    if (which !== "mute" && which !== "deaf") return { ok: false };
    if (typeof voulu === "boolean" && (S.discord.status === "connected" || DEMO) && S.discord.settings[which] === voulu) return { ok: true, deja: true };
    // RPC si autorisé, sinon le raccourci clavier de Discord réglé dans Helm
    if (S.discord.status === "connected" || DEMO) return S.discord.toggle(which);
    const key = settings.get(which === "mute" ? "discord.muteKey" : "discord.deafKey");
    return key ? { ...(await S.keys.combo(key, 40, { libre: true })), touche: true } : { ok: false, msg: "Discord non connecté et aucun raccourci réglé" };
  });
  handle("discord:guilds", () => S.discord.guilds());
  handle("discord:channels", (gid) => (/^[\w-]{1,30}$/.test(String(gid)) ? S.discord.channels(String(gid)) : { ok: false }));
  handle("discord:join", (id) => (id === null || /^[\w-]{1,30}$/.test(String(id)) ? S.discord.join(id) : { ok: false }));
  // Mise en place guidée : le portail s'ouvre dans ton navigateur
  handle("discord:portal", () => shell.openExternal("https://discord.com/developers/applications"));
  // Bouton « Coller » du clavier de Helm (la fenêtre ne prend jamais le clavier : Ctrl+V n'y arrive pas)
  handle("clipboard:text", async () => String((await require("electron").clipboard.readText()) || "").slice(0, 2000)); // une promesse depuis Electron 45
  handle("discord:golive", () => {
    const key = settings.get("discord.goLiveKey");
    return key ? S.keys.combo(key, 40, { libre: true }) : { ok: false, msg: "Raccourci « Go Live » non réglé (Réglages › Mes applications › Discord)" };
  });

  // Simulateur de la démo (uniquement en démo, jamais avec le vrai jeu)
  handle("sim:open", () => { if (SIM_WINDOW) openSimWindow(); return { ok: SIM_WINDOW }; });
  handle("sim:relay", (cmd) => { if (win && !win.isDestroyed()) win.webContents.send("sim:run", String(cmd)); return { ok: true }; });
  handle("demo:sim", (cmd) => (DEMO && S.mock ? langue.donnees(S.mock.sim(String(cmd))) : { ok: false, msg: "Démo seulement" }));
  handle("demo:state", () => (DEMO && S.mock ? S.mock.simState() : null));
  handle("nv:status", () => S.nv.status());
  handle("nv:install", () => S.nv.install().then((s) => { if (s.installed) S.warmVoice(); return s; }));
  // who : Iris (rien), « atc » (contrôleur par défaut) ou « atc:pirate » (voix d'une station). prio : 0 tout de
  // suite, 1 bientôt (préparé d'avance), 2 quand le PC est libre (jeu fermé)
  handle("nv:say", async (text, who, prio) => {
    const r = await S.nv.say(String(text), who, prio === 1 ? 1 : 0); if (!r.ok && r.reason !== "voix non installée") console.warn("[voix] échec :", r.reason); return r;
  });
  handle("nv:prepare", (list, prio) => S.nv.prepare(Array.isArray(list) ? list.map((x) => ({ text: String((x && x.text) || ""), who: x && x.who ? String(x.who) : undefined })) : [], prio === 1 ? 1 : 2));
  handle("nv:has", (text, who) => S.nv.has(String(text), who));
  handle("nv:fabrique", (text) => S.nv.fabrique(String(text)));
  handle("nv:voices", () => S.nv.voices());
  // Assistante : écoute (après une question, ou quand tu touches son bouton) et IA locale
  let listening = null;
  // Pendant une écoute ponctuelle, l'écoute permanente rend le micro (une seule pause par écoute)
  handle("as:prepare", (words, sec) => {
    const l = S.ear.prepare(words, sec);
    listening = l;
    S.wake.pause();
    l.result.finally(() => S.wake.resume());
    return { ok: true };
  });
  handle("as:go", () => { if (listening) listening.go(); return { ok: !!listening }; });
  handle("as:result", async () => {
    const l = listening;
    if (!l) return { ok: false, reason: "inactif" };
    const r = await l.result;
    if (listening === l) listening = null;
    // Dictée : Whisper réécrit fidèlement ce que Windows a entendu (le son n'est jamais envoyé à la page)
    if (r.wav) {
      const t = await S.stt.transcribe(r.wav, { prompt: whisperPrompt() });
      if (t.ok) { r.text = t.text; r.confidence = Math.max(r.confidence || 0, 0.9); r.whisper = true; }
      delete r.wav;
    }
    return r;
  });
  handle("as:cancel", () => { listening = null; S.ear.cancel(); return { ok: true }; });
  handle("as:brain", (force) => S.brain.status(!!force));
  handle("ai:status", () => S.ai.status());
  // L'IA en ligne du joueur (services/ia-ligne.js). Aucune de ces portes n'est ouverte aux tablettes
  handle("ligne:etat", () => S.ligne.etat());
  handle("ligne:accord", (qui, plafond) => S.ligne.accord(String(qui), plafond));
  handle("ligne:plafond", (n) => S.ligne.regle(n));
  handle("ligne:pose", (qui, cle) => S.ligne.pose(String(qui), cle));
  handle("ligne:connecte", (qui) => (qui === "openrouter" ? S.ligne.connecteOpenrouter() : S.ligne.connecte()).catch((e) => ({ ok: false, msg: e.message })));
  handle("ligne:annule", () => S.ligne.annule());
  handle("ligne:oublie", (qui) => S.ligne.oublie(String(qui)));
  handle("ligne:demande", (quoi, o) => S.ligne.demande(String(quoi), o || {}));
  // Une autre machine, ou retour sur ce PC : l'IA est cherchée au bon endroit tout de suite
  quand(/^assistant\.ia(Ou|Machine)$/, () => {
    S.brain.stop(); S.brain.checkedAt = 0; S.brain.online = false; S.ligne.stop();
    if (!S.brain.loin() && actif("ai") && settings.get("assistant.useBrain") !== false) S.ai.boot();
    send("ai:status", S.ai.status());
  });
  handle("ai:install", () => { S.ai.install(); if (actif("ear") && !S.stt.installed()) S.stt.install(); return S.ai.status(); });
  handle("stt:status", () => S.stt.status());
  // Phrase captée par l'écoute de la page → Whisper → texte (le son n'est jamais écrit sur le disque)
  handle("stt:hear", async (pcm, from, t0, t1) => {
    if (!(pcm instanceof ArrayBuffer || ArrayBuffer.isView(pcm))) return { ok: false, reason: "format" };
    // Est-ce ta voix ? Vérifié en même temps que la transcription. Ce qui vient de Discord a sa propre règle.
    const dit = whisperPrompt();
    const [r, moi] = await Promise.all([S.stt.transcribePcm(pcm, { prompt: dit }), moiActif() && from !== "discord" ? S.moi.verifie(pcm, settings.get("assistant.maVoixNiveau")).catch(() => ({ v: "panne" })) : null]);
    if (moi) r.moi = moi.v;
    if (from === "discord" && r.ok) r.qui = S.discord.quiParlait(Number(t0) || 0, Number(t1) || Date.now());
    // Phrases fantômes de Whisper sur du bruit (génériques de vidéos)
    if (r.ok && /amara|sous-titr|merci d'avoir regardé|abonnez-vous/i.test(r.text)) return { ok: false, reason: "bruit" };
    // Sur un simple bruit, il récite parfois le vocabulaire qu'on lui souffle
    if (r.ok && recite(r.text, dit)) return { ok: false, reason: "bruit" };
    return r;
  });
  handle("moi:status", () => ({ ...S.moi.status(), actif: moiActif() }));
  handle("moi:debut", () => S.moi.debut());
  handle("moi:annule", () => { const r = S.moi.annule(); if (!moiActif()) S.moi.stop(); return r; });
  handle("moi:ajoute", (pcm) => (pcm instanceof ArrayBuffer || ArrayBuffer.isView(pcm) ? S.moi.ajoute(pcm) : S.moi.status()));
  handle("moi:finir", () => {
    const r = S.moi.finir();
    if (r.ok) { settings.setSecret("maVoix", S.moi.texte()); settings.set("assistant.maVoix", true); }
    return { ok: r.ok, msg: r.msg || "" };
  });
  handle("moi:oublie", () => { S.moi.oublie(); settings.setSecret("maVoix", ""); settings.set("assistant.maVoix", false); S.moi.stop(); return S.moi.status(); });
  handle("stt:install", () => { S.stt.install(); return S.stt.status(); });
  handle("stt:installFast", () => { S.stt.installFast(); return S.stt.status(); });
  handle("as:chat", (messages, opts) => S.brain.chat(messages, opts || {}));
  ipcMain.on("as:chatStop", (_e, id) => { S.ligne.stop(id); if (id == null) S.brain.couper(); else S.brain.stop(id); }); // sans n° : « stop », tout s'éteint
  ipcMain.on("as:prechauffe", (e, voix) => { if (!voix && !S.ligne.pret() && (S.brain.loin() || !S.nv.econome)) S.brain.prechauffe(); if (S.nv.econome) return; if (actif("voice") && settings.get("voice.mode") === "neural") S.nv.prechauffe(); });

  // --- stock
  handle("stock:info", () => S.stock.info());
  handle("stock:all", () => S.stock.all());
  handle("stock:historique", (n) => S.stock.historique(n));
  handle("stock:lot", (mode, lines) => S.stock.applyLot(mode, lines));
  handle("stock:update", (id, cscu) => S.stock.update(Number(id), Number(cscu)));
  handle("stock:remove", (id) => S.stock.remove(Number(id)));
  handle("stock:inventaire", (lieu, lines, cat) => S.stock.inventaire(lieu, lines, cat));
  handle("stock:transfert", (src, dst, lines, cat) => S.stock.transfert(src, dst, lines, cat));
  handle("stock:reserve", (input) => S.stock.reserve(input));
  handle("stock:unreserve", (id) => S.stock.unreserve(Number(id)));
  handle("stock:validate", (ids) => S.stock.validate(Array.isArray(ids) ? ids.map(Number) : null));
  handle("stock:images", () => S.stock.images());
  handle("stock:export", async () => {
    const csv = await S.stock.exportCsv();
    if (csv && csv.error) return csv;
    const r = await dialog.showSaveDialog(win, { title: "Exporter le stock (CSV)", defaultPath: `stock-${new Date().toISOString().slice(0, 10)}.csv`, filters: [{ name: "CSV", extensions: ["csv"] }] });
    if (r.canceled || !r.filePath) return ANNULE;
    fs.writeFileSync(r.filePath, "\uFEFF" + csv);
    return { ok: true, file: r.filePath };
  });
  handle("stock:pickCsv", async () => {
    const f = await choisirFichier("Importer un stock (CSV)", "CSV", ["csv", "txt"]);
    if (!f) return ANNULE;
    const text = fs.readFileSync(f, "utf8");
    return { ok: true, name: path.basename(f), text, lines: text.split(/\r?\n/).filter((l) => l.trim()).length - 1 };
  });
  handle("stock:import", (text) => S.stock.importCsv(String(text)));

  // --- modèles 3D, scan
  handle("fy:model", (className, name) => S.fleet.model(String(className || ""), String(name || "")));
  // --- écran de veille : l'image ou la vidéo du joueur
  handle("veille:infos", () => S.veille.infos());
  handle("veille:choisir", async () => { const f = await choisirFichier("Ton écran de veille", "Image ou vidéo", Veille.extensions()); return f ? S.veille.choisis(f) : ANNULE; });
  // --- mon hangar (fichier exporté par toi, jamais le site RSI)
  handle("hangar:etat", () => S.hangar.etat());
  handle("hangar:tout", () => S.hangar.tout());
  handle("hangar:joindre", async () => { const f = await choisirFichier("Joindre ton hangar (shiplist.json)", "Hangar XPLORer", ["json"]); return f ? S.hangar.joindre(f) : ANNULE; });
  handle("hangar:prendre", () => S.hangar.prendre());
  handle("hangar:oublier", () => S.hangar.oublier());
handle("hangar:modeles", () => S.hangar.modeles());
handle("hangar:bilan", () => S.hangar.bilan(S.db.flVaisseaux(), S.db.ssGains()));
handle("hangar:acheter", (slug, prix) => S.hangar.acheter(String(slug || ""), prix));
handle("hangar:payer", (id, prix) => S.hangar.payer(Number(id), prix));
handle("hangar:retirer", (id) => S.hangar.retirer(Number(id)));
handle("hangar:refuser", (slug) => S.hangar.refuser(String(slug || "").slice(0, 80)));
  handle("hangar:soute", async (code, nom) => { const l = await S.fleet.fiches().catch(() => null), m = l && S.fleet.pilote(l, String(code || ""), String(nom || "")); return m ? m.scuMax || m.scu || 0 : 0; }); // place en soute du vaisseau piloté, ses modules compris : le jeu ne dit pas lequel est monté
  handle("hangar:pilote", async (code, nom) => { const l = await S.fleet.fiches().catch(() => null), m = l && S.fleet.pilote(l, String(code || ""), String(nom || "")); return m ? { slug: m.slug, nom: m.nom } : null; }); // quel modèle tu pilotes : son réglage de démarrage
  handle("hangar:modele", (slug) => S.fleet.modele(String(slug || "")));
  handle("hangar:grilles", (slug) => S.soute.lit(String(slug || ""))); // sa soute, case par case
  handle("hangar:energie", (slug, change) => S.energie.lit(String(slug || ""), (Array.isArray(change) ? change : []).slice(0, 40).map((x) => ({ k: String((x && x.k) || ""), o: String((x && x.o) || "").slice(0, 80), n: String((x && x.n) || "").slice(0, 80) })))); // colonnes d'énergie et écrans du cockpit
  handle("hangar:emplacements", (slug) => S.equipement.emplacements(String(slug || "")));
  handle("hangar:pieces", () => S.equipement.pieces());
  handle("hangar:chiffres", (slug) => S.equipement.chiffres(String(slug || "")));
  handle("hangar:boutiques", (noms, ici) => S.equipement.boutiques((Array.isArray(noms) ? noms : []).slice(0, 300).map((x) => String(x).slice(0, 80)), (Array.isArray(ici) ? ici : []).slice(0, 8).map((x) => String(x).slice(0, 80))));
  handle("hangar:site", (k) => (SITES_HANGAR[k] ? shell.openExternal(SITES_HANGAR[k]).then(() => ({ ok: true })) : { ok: false }));
  handle("scan:snapshot", (kind) => S.scan.snapshot(kind ? String(kind) : null));
  handle("scan:setZone", (z, kind, poste) => S.scan.setZone(z, kind ? String(kind) : null, poste));
  // Le rectangle tracé à la souris, sur une image figée de l'écran du jeu. Dans mes essais, la fenêtre reste cachée.
  // La zone va au poste de la photo, même si tu en changes pendant le tracé. La photo revient avec : c'est elle que la dalle montre
  handle("scan:souris", async (kind) => {
    const k = kind ? String(kind) : null, poste = S.scan.poste, photo = await S.scan.photo(null);
    if (!DEMO) S.scan.fov = jeu.champ(settings);
    const z = await zoneSouris.trace({ ecran: DEMO ? S.hud.ecran() : S.scan.gameDisplay(), image: photo.toDataURL(), zone: S.scan.zoneDe(k), titre: TITRES_ZONE[k] || TITRES_ZONE.scan, ...lieuZone(k, poste, S.scan.reglees(k)), montree: !(DEMO && process.env.HELM_HUD_ECRAN) });
    if (!z) return { annule: true };
    const zone = S.scan.setZone(z, k, poste);
    console.log(`[zone] enregistrée (${k || "signature"}, ${poste})`);
    return { zone, poste, reglees: S.scan.reglees(k), image: S.scan.reduite(photo) };
  });
  handle("scan:readText", (kind) => S.scan.readText(String(kind || "refinery")));
  handle("scan:test", () => S.scan.readOnce(true));
  handle("scan:active", (on, rock) => scanActif("pc", !!on, rock));
}

// ---------------------------------------------------------------------------- outil de capture (tests)
// --capture=fichier.png [--space=stock] [--click=A|B] [--wait=ms] [--eval=js]
function captureTool() {
  const out = arg("capture");
  win.webContents.on("console-message", (e) => { if (e.level === "error" || e.level === "warning") console.log(`[page ${e.level}] ${e.message}`); });
  setTimeout(async () => {
    const js = (code) => win.webContents.executeJavaScript(code).catch((e) => console.warn("[capture]", e.message));
    const space = arg("space");
    if (space) { await js(`window.HelmApp && window.HelmApp.go(${JSON.stringify(space)}, { manual: true })`); await new Promise((r) => setTimeout(r, 700)); }
    for (const label of (arg("click") || "").split("|").filter(Boolean)) {
      const r = await js(`(() => {
        const L = ${JSON.stringify(label)};
        const vis = (x) => x.offsetParent !== null && getComputedStyle(x).visibility !== "hidden";
        const all = [...document.querySelectorAll("button, [data-tap], .tap")].filter(vis);
        const b = all.find(x => x.textContent.trim() === L) || all.find(x => (x.getAttribute("aria-label") || "") === L) || all.find(x => x.textContent.trim().startsWith(L)) || all.find(x => x.textContent.includes(L));
        if (!b) return null; const r = b.getBoundingClientRect();
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`);
      if (r) {
        console.log(`[capture] clic « ${label} » (${r.x}, ${r.y})`);
        win.webContents.sendInputEvent({ type: "mouseDown", x: r.x, y: r.y, button: "left", clickCount: 1 });
        await new Promise((ok) => setTimeout(ok, 60));
        win.webContents.sendInputEvent({ type: "mouseUp", x: r.x, y: r.y, button: "left", clickCount: 1 });
      } else console.warn("[capture] bouton introuvable :", label);
      await new Promise((ok) => setTimeout(ok, 650));
    }
    if (arg("eval")) { await js(arg("eval")); await new Promise((r) => setTimeout(r, 500)); }
    if (arg("evalb64")) { await js(Buffer.from(arg("evalb64"), "base64").toString("utf8")); await new Promise((r) => setTimeout(r, 500)); }
    await new Promise((ok) => setTimeout(ok, Number(arg("wait")) || 0));
    for (let i = 0; i < 4; i++) {
      try { win.showInactive(); fs.writeFileSync(out, (await win.webContents.capturePage()).toPNG()); break; }
      catch (e) { console.warn("[capture] nouvel essai :", e.message); await new Promise((ok) => setTimeout(ok, 800)); }
    }
    app.quit();
  }, Number(arg("delay")) || 3500);
}

// ---------------------------------------------------------------------------- arrêt
let quitting = false;
async function stopServices() {
  try { globalShortcut.unregisterAll(); } catch {}
  // Un enregistrement en cours : la page rend ce qu'elle tient encore, et le fichier est terminé proprement
  try { if (S.clips) { await S.clips.finit(() => versPage("clips:touche", "fin")); await S.clips.stop(); } } catch {}
  try { if (S.apps) await S.apps.hwinfoStop(); } catch {}
  for (const k of ["rapport", "tablette", "hud", "hudvol", "hudcap", "hudoeil", "barre", "telemetry", "discord", "scan", "keys", "perf", "stock", "nv", "ear", "wake", "stt", "moi", "sonMusique", "sonDiscord", "sonJeu", "ai", "ht", "gamelog", "maj", "spotify", "radio", "phrases", "mix"]) { try { if (S[k]) (S[k].stopAll || S[k].stop).call(S[k]); } catch {} }
  try { if (S.mock && S.mock.forceShutdown) S.mock.forceShutdown(); } catch {}
  try { if (S.db) { S.db.irisLog("session", "Helm fermé"); S.db.close(); } } catch {}
  console.log("[helm] fermé");
}
app.on("before-quit", async (e) => {
  if (quitting) return;
  quitting = true;
  e.preventDefault();
  releaseTaskbar(); // app.exit() ne passe pas par l'événement « close » de la fenêtre
  await stopServices();
  app.exit(0);
});
app.on("window-all-closed", () => app.quit());
app.on("second-instance", () => { if (win) win.showInactive(); });
