// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Envoi de touches (raccourcis, commandes de chat) par un processus PowerShell persistant
// (scripts/keys.ps1, SendInput en codes de balayage).
//
// Règle de la licence : une touche part UNIQUEMENT parce que le joueur a touché un bouton,
// et un bouton ne fait qu'une chose (un raccourci, ou une ligne de chat). La télémétrie
// n'appelle jamais ce module. En mode démo rien n'est envoyé (journal seulement).
const path = require("path");
const { spawn } = require("child_process");
const { EventEmitter } = require("events");
const { lignesJson } = require("./outils");

const SCRIPT = path.join(__dirname, "..", "scripts", "keys.ps1");

// nom → [code VK, touche étendue]
const KEYS = {
  ctrl: [0x11, 0], shift: [0x10, 0], alt: [0x12, 0], win: [0x5b, 1],
  rctrl: [0x11, 1], ralt: [0x12, 1], altgr: [0x12, 1], rshift: [0xa1, 0],
  enter: [0x0d, 0], numenter: [0x0d, 1], esc: [0x1b, 0], tab: [0x09, 0], space: [0x20, 0], backspace: [0x08, 0],
  insert: [0x2d, 1], delete: [0x2e, 1], home: [0x24, 1], end: [0x23, 1], pageup: [0x21, 1], pagedown: [0x22, 1],
  up: [0x26, 1], down: [0x28, 1], left: [0x25, 1], right: [0x27, 1],
  capslock: [0x14, 0], scrolllock: [0x91, 0], pause: [0x13, 0], printscreen: [0x2c, 1], numlock: [0x90, 1],
  "num*": [0x6a, 0], "num+": [0x6b, 0], "num-": [0x6d, 0], "num.": [0x6e, 0], "num/": [0x6f, 1],
};
for (let i = 1; i <= 24; i++) KEYS["f" + i] = [0x6f + i, 0];
// Lecteur de musique (Spotify…) : touches multimédia de Windows, reçues par le lecteur où qu'il soit
// Touche au-dessus de Tab (console du jeu) : ² sur un clavier français, ` sur un clavier QWERTY
Object.assign(KEYS, { "²": [0xde, 0], oem7: [0xde, 0], "`": [0xc0, 0], oem3: [0xc0, 0] });
// À droite du P sur un clavier français : ^ et $ (les touches [ et ] du jeu)
Object.assign(KEYS, { "^": [0xdd, 0], "$": [0xba, 0] });
// La ponctuation d'un clavier français
Object.assign(KEYS, { ")": [0xdb, 0], "=": [0xbb, 0], "ù": [0xc0, 0], "*": [0xdc, 0], ",": [0xbc, 0], ";": [0xbe, 0], ":": [0xbf, 0], "!": [0xdf, 0], "<": [0xe2, 0] });
Object.assign(KEYS, { media_play: [0xb3, 1], media_next: [0xb0, 1], media_prev: [0xb1, 1], media_stop: [0xb2, 1] });
for (let i = 0; i <= 9; i++) { KEYS[String(i)] = [0x30 + i, 0]; KEYS["num" + i] = [0x60 + i, 0]; }
for (let c = 65; c <= 90; c++) KEYS[String.fromCharCode(c + 32)] = [c, 0];
const ALIAS = { control: "ctrl", ctl: "ctrl", maj: "shift", escape: "esc", entrée: "enter", entree: "enter", return: "enter", suppr: "delete", del: "delete", ins: "insert", espace: "space", pgup: "pageup", pgdn: "pagedown", "début": "home", fin: "end" };
const MODS = new Set(["ctrl", "shift", "alt", "win", "rctrl", "ralt", "altgr", "rshift"]);
const LABEL = { ctrl: "Ctrl gauche", shift: "Maj gauche", alt: "Alt gauche", win: "Win", rctrl: "Ctrl droit", rshift: "Maj droite", ralt: "Alt Gr", altgr: "Alt Gr", enter: "Entrée", esc: "Échap", space: "Espace", backspace: "Retour", delete: "Suppr", insert: "Inser", pageup: "Pg Préc", pagedown: "Pg Suiv", home: "Début", end: "Fin" };

// "Ctrl+num+" → ["ctrl", "num+"]. Le + du pavé numérique contient le séparateur : mis de côté le temps du découpage
function touches(combo) {
  return String(combo || "").toLowerCase().replace(/\bnum\+(?=\s*(\+|$))/g, "num_plus").split("+").map((s) => s.trim()).filter(Boolean).map((s) => (s === "num_plus" ? "num+" : ALIAS[s] || s));
}

// "ctrl+shift+m" → [[0x11,0],[0x10,0],[0x4d,0]] (modificateurs d'abord)
function parseCombo(combo) {
  const parts = touches(combo);
  if (!parts.length) throw new Error("Raccourci vide");
  for (const p of parts) if (!KEYS[p]) throw new Error(`Touche inconnue : « ${p} »`);
  const mods = parts.filter((p) => MODS.has(p));
  const rest = parts.filter((p) => !MODS.has(p));
  // Seule exception, un raccourci du jeu à deux touches : F4 tenue, puis un chiffre (positions de caméra)
  if (rest.length > 1 && !(rest.length === 2 && /^f\d+$/.test(rest[0]))) throw new Error("Une seule touche principale par raccourci");
  return [...mods, ...rest].map((p) => KEYS[p]);
}

function labelCombo(combo) {
  try { parseCombo(combo); } catch { return ""; }
  return touches(combo).map((p) => LABEL[p] || p.toUpperCase()).join(" + ");
}

// Refus du processus de touches, dits en clair
function enClair(r) {
  if (r.ok) return r;
  if (r.msg === "nogame") return { ok: false, msg: "Star Citizen n'est pas lancé" };
  if (/^fg:/.test(r.msg || "")) return { ok: false, msg: "Windows a refusé de remettre Star Citizen au premier plan : clique une fois dans le jeu, puis réessaie" };
  return r;
}

class KeySender extends EventEmitter {
  constructor({ demo = false, settings } = {}) {
    super();
    this.demo = demo;
    this.settings = settings;
    this.proc = null;
    this.seq = 0;
    this.wait = new Map();
    this.busy = Promise.resolve();
    this.latched = false; // frein à main serré (touche gardée enfoncée)
    this.guettee = ""; // la touche regardée : à pied, MA POSITION ; aux commandes, le ping
  }

  ensure() {
    if (this.demo || this.proc) return;
    // Lancé à travers cmd : Windows tue les processus de Helm en même temps que lui, mais pas les leurs. PowerShell
    // survit donc à un plantage le temps de relâcher la touche du frein à main, puis se ferme (fin de son entrée).
    const p = this.proc = spawn("cmd.exe", ["/d", "/s", "/c", `"powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${SCRIPT}""`], { windowsHide: true, windowsVerbatimArguments: true });
    lignesJson(p.stdout, (r) => {
      if (r.ev === "latch") return this.setLatch(!!r.on, r.why || "");
      if (r.ev === "touche") return this.emit("touche");
      if (r.ev === "rendu") return console.log("[keys] frein : le jeu est revenu devant, relâchement renvoyé");
      const w = r.id != null && this.wait.get(r.id);
      if (w) { this.wait.delete(r.id); w(r); }
    });
    p.stderr.on("data", (d) => console.warn("[keys]", d.toString().trim()));
    const fini = (e) => {
      if (this.proc !== p) return;
      if (e instanceof Error) console.warn("[keys]", e.message);
      this.proc = null;
      for (const w of this.wait.values()) w({ ok: false, msg: "processus arrêté" });
      this.wait.clear();
      if (this.guettee && !this.stopping) { this.guettee = ""; setTimeout(() => this.guette(...(this.voulue || [false])), 5000).unref(); }
      // Arrêt imprévu frein serré : la touche serait restée enfoncée, un nouveau processus la relâche
      if (this.latched && !this.stopping) { this.setLatch(false, "arret"); this.run({ op: "latch", on: false, keys: this.latchKeys }); }
    };
    p.on("exit", fini); p.on("error", fini);
    p.stdin.on("error", () => {}); // processus mort entre-temps : « exit » s'en charge
  }

  // Les commandes passent une par une (une ligne de chat ne doit pas se mélanger à un raccourci)
  run(cmd, timeout = 6000) {
    const job = this.busy.then(() => new Promise((resolve) => {
      if (this.demo) { console.log("[keys] démo, non envoyé :", JSON.stringify(cmd)); return resolve({ ok: true, demo: true }); }
      this.ensure();
      const id = ++this.seq;
      const t = setTimeout(() => { this.wait.delete(id); resolve({ ok: false, msg: "délai dépassé" }); }, timeout);
      this.wait.set(id, (r) => { clearTimeout(t); resolve(r); });
      this.proc.stdin.write(JSON.stringify({ id, ...cmd }) + "\n");
    }));
    this.busy = job.catch(() => {});
    return job;
  }

  // À pied, la touche que le joueur a choisie pour MA POSITION ; aux commandes, celle de son ping, dite une fois relâchée. Helm
  // la voit passer sans la prendre au jeu. La page dit quand la regarder et quoi en faire. Rien n'est lu d'autre, rien n'est gardé
  guette(on, ping = "") {
    this.voulue = [on, ping];
    let keys = [], chat = 0x0d;
    const s = this.settings, combo = on && s ? s.get("position.touche") || "" : ping;
    try { if (combo) keys = parseCombo(combo); } catch {}
    try { chat = parseCombo((s && s.get("social.chatKey")) || "enter").pop()[0]; } catch {}
    const fin = !on, mot = keys.length ? JSON.stringify([keys, chat, fin]) : "";
    if (mot === this.guettee) return;
    this.guettee = mot;
    if (!this.demo && (mot || this.proc)) this.run({ op: "guette", keys, chat, fin });
  }

  setLatch(on, why) { if (this.latched === on) return; this.latched = on; this.emit("latch", { on, why }); }

  // Frein à main (« Spacebrake » du jeu, à maintenir) : un appui du joueur enfonce la touche, un autre la relâche.
  // Une seule touche peut être gardée, celle du réglage. La télémétrie n'appelle jamais cette fonction.
  async brake(on) {
    const combo = (this.settings && this.settings.get("flight.brake")) || "";
    let keys;
    if (on && !combo) return { ok: false, msg: "Frein à main : touche à régler dans Réglages › Touches, carte Pilotage" };
    try { keys = on ? parseCombo(combo) : this.latchKeys || parseCombo(combo || "x"); } catch (e) { return { ok: false, msg: "Touche du frein : " + e.message }; }
    if (this.demo) { this.setLatch(!!on, "appui"); return { ok: true, demo: true }; }
    if (!on && !this.proc) { this.setLatch(false, "appui"); return { ok: true }; }
    if (on) this.latchKeys = keys;
    const r = await this.run({ op: "latch", on: !!on, keys });
    if (r.ok || !on) return r;
    if (r.msg === "délai dépassé") this.run({ op: "latch", on: false, keys }); // dans le doute, on relâche
    return enClair(r);
  }

  // Pour le jeu : il passe devant d'abord, sinon rien ne part. libre : pour un autre programme (Discord, musique), où qu'il soit
  async combo(combo, hold = 40, { libre = false } = {}) {
    let keys;
    try { keys = parseCombo(combo); } catch (e) { return { ok: false, msg: e.message }; }
    const deux = touches(combo).filter((p) => !MODS.has(p)).length > 1; // la première bien tenue avant la seconde
    return enClair(await this.run({ op: "combo", keys, hold: Math.max(20, Math.min(2500, hold | 0)), avance: deux ? 160 : 0, game: !libre }));
  }

  // Une ligne dans le chat du jeu : ouvre le chat, tape, valide. Refusé si Star Citizen
  // n'est pas au premier plan (sinon les lettres partiraient dans une autre application).
  // Console du jeu : seulement des commandes connues, sur ton appui ou ton ordre vocal.
  // pp_resortdevices joystick 1 2 : échange les numéros de deux manettes (js1 ↔ js2) ; r_DisplayInfo : infos à l'écran.
  async console(cmd) {
    const clean = String(cmd || "").trim().replace(/\s+/g, " ");
    if (!/^(pp_resortdevices (joystick|gamepad) [1-8] [1-8]|r_DisplayInfo [0-4])$/i.test(clean)) return { ok: false, msg: "Commande console non autorisée" };
    const s = this.settings ? this.settings.get("console") || {} : {};
    let key;
    try { key = parseCombo(s.key || "²"); } catch (e) { return { ok: false, msg: "Touche de la console : " + e.message }; }
    return enClair(await this.run({ op: "text", show: key, open: null, text: clean, submit: true, game: true, openDelay: 0, charDelay: s.charDelayMs || 16 }, 15000));
  }
  async chat(text, tabs = 0) {
    const s = this.settings ? this.settings.get("social") : {};
    const clean = String(text || "").replace(/[\r\n]+/g, " ").trim().slice(0, 200);
    if (!clean) return { ok: false, msg: "Texte vide" };
    let open;
    try { open = parseCombo(s.chatKey || "enter"); } catch (e) { return { ok: false, msg: "Touche du chat : " + e.message }; }
    // Chat masqué (F12 par défaut dans le jeu) : on l'affiche avant d'écrire, on le recache après
    let show = null;
    if (s.showKey) { try { show = parseCombo(s.showKey); } catch (e) { return { ok: false, msg: "Touche d'affichage du chat : " + e.message }; } }
    return enClair(await this.run({ op: "text", show, open, text: clean, submit: true, game: true, tabs: Math.max(0, Math.min(3, tabs | 0)), openDelay: s.openDelayMs || 140, charDelay: s.charDelayMs || 14 }, 15000));
  }

  // Frein serré : on laisse le processus lire la fin de son entrée, relâcher la touche et se fermer seul
  stop() { this.stopping = true; if (this.proc) { try { this.proc.stdin.end(); } catch {} if (!this.latched) this.proc.kill(); } }
}

module.exports = { KeySender, parseCombo, labelCombo, touches };
