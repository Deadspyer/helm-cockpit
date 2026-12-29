// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Touches de Star Citizen : lit le profil du jeu (actionmaps.xml) ou un fichier XML exporté par le
// joueur. Lecture seule : aucun fichier du jeu n'est jamais modifié.
// Le profil ne contient que TES changements par rapport aux touches d'origine du jeu.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const jeu = require("./jeu"); // dossier du jeu ; chaque version (LIVE, PTU…) a son propre profil de touches

const PAS_PROFIL = "Ce fichier n'est pas un profil de touches de Star Citizen";
const estProfil = (xml) => /<ActionMaps|<actionmap/i.test(xml);
// Le profil exporté sous le nom « Helm » est celui que Helm utilise
const HELM_LAYOUT = /^layout_helm_exported\.xml$/i;

// Nom de touche du jeu → nom compris par Helm (null : touche que Helm ne sait pas envoyer). Le jeu nomme une touche par sa place sur
// un clavier américain : ce qu'il appelle « semicolon », c'est le M d'un clavier français
const KB = { lalt: "alt", lctrl: "ctrl", lshift: "shift", rshift: "rshift", rctrl: "rctrl", ralt: "ralt", pgup: "pageup", pgdn: "pagedown", escape: "esc",
  np_add: "num+", np_subtract: "num-", np_multiply: "num*", np_divide: "num/", np_period: "num.", np_enter: "numenter", lbracket: "^", rbracket: "$" };
const FRANCAIS = { a: "q", q: "a", z: "w", w: "z", m: ",", semicolon: "m", apostrophe: "ù", backslash: "*", comma: ";", period: ":", slash: "!", minus: ")", equals: "=", oem_102: "<", tilde: "²" };
const OK = /^([a-z0-9]|f\d{1,2}|alt|ctrl|shift|rshift|rctrl|ralt|space|enter|tab|backspace|insert|delete|home|end|pageup|pagedown|up|down|left|right|esc|num[0-9]|num[+\-*/.]|numenter|[\^$ù*;:!)=<²,])$/;
// Clavier français ou belge, d'après Windows. Illisible : français
let azerty = null;
function francais() {
  if (azerty == null) try { azerty = /[0-9a-f]*[48]0c\b/i.test(execFileSync("reg.exe", ["query", "HKCU\\Keyboard Layout\\Preload", "/v", "1"], { encoding: "utf8", windowsHide: true, timeout: 3000 })); } catch { azerty = true; }
  return azerty;
}
function kbToHelm(s) {
  const fr = francais() ? FRANCAIS : {}, parts = String(s || "").split("+").map((p) => KB[p] || fr[p] || (/^np_\d$/.test(p) ? "num" + p.slice(3) : p));
  return parts.length && parts.every((p) => OK.test(p)) ? parts.join("+") : null;
}

function parse(xml) {
  // ids : fabricant et produit de chaque manette (le numéro du profil commence par produit + fabricant)
  const devices = {}, ids = {};
  const reDev = /<options\s+type="(keyboard|joystick|gamepad)"\s+instance="(\d+)"(?:\s+Product="([^"]*)")?/g;
  let m;
  while ((m = reDev.exec(xml))) {
    const id = { keyboard: "kb", joystick: "js", gamepad: "gp" }[m[1]] + m[2];
    if (m[3]) devices[id] = m[3].replace(/\s*\{[^}]*\}\s*$/, "").trim();
    const g = /\{([0-9a-f]{4})([0-9a-f]{4})-/i.exec(m[3] || "");
    if (g) ids[id] = { vendor: g[2].toLowerCase(), product: g[1].toLowerCase() };
  }
  // Réglages d'axe du jeu (zone morte, saturation), manche par manche
  const zones = {}, reOpt = /<deviceoptions\s+name="([^"]*)"[^>]*>([\s\S]*?)<\/deviceoptions>/g;
  while ((m = reOpt.exec(xml))) {
    const g = /\{([0-9a-f]{4})([0-9a-f]{4})-/i.exec(m[1]); if (!g) continue;
    const z = zones[g[2].toLowerCase() + ":" + g[1].toLowerCase()] = {}, reO = /<option\s+input="([^"]+)"([^>]*)>/g;
    let o;
    while ((o = reO.exec(m[2]))) { const v = (n) => { const r = new RegExp(n + '="([\\d.]+)"').exec(o[2]); return r ? Number(r[1]) : null; }, d = v("deadzone"), s = v("saturation"); z[o[1]] = { ...(z[o[1]] || {}), ...(d != null ? { mort: d } : {}), ...(s != null ? { sat: s } : {}) }; }
  }
  const maps = [];
  const reMap = /<actionmap\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/actionmap>/g;
  while ((m = reMap.exec(xml))) {
    const actions = [];
    const reAct = /<action\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/action>/g;
    let a;
    while ((a = reAct.exec(m[2]))) {
      const binds = [];
      const reIn = /<rebind\b[^>]*?\binput="([^"]*)"([^>]*)>/g;
      let r;
      while ((r = reIn.exec(a[2]))) {
        const raw = r[1].trim(), mm = raw.match(/^([a-z]+)(\d+)_(.*)$/);
        if (!mm) continue;
        const dev = mm[1] + mm[2], key = mm[3].trim();
        const tap = /multiTap="2"/.test(r[2]);
        binds.push({ dev, key, cleared: !key, tap, helm: mm[1] === "kb" && key ? kbToHelm(key) : null });
      }
      actions.push({ name: a[1], binds });
    }
    if (actions.length) maps.push({ name: m[1], actions });
  }
  return { devices, ids, maps, zones };
}

class Binds {
  constructor({ settings, demo = false, dossier = "" }) { this.settings = settings; this.demo = demo; this.dossier = dossier; }
  channel() { return jeu.canal(this.settings); }
  profile() { return jeu.profil(this.settings); }
  dir() { return this.settings.get("binds.dir") || jeu.exportes(this.settings); }
  setChannel(c) {
    if (!jeu.CANAUX.includes(c)) return { ok: false, msg: "Version inconnue" };
    this.settings.set("binds.channel", c); this.settings.set("binds.file", ""); this.watch();
    return this.read();
  }
  // Lire un des profils exportés du dossier (lecture seule : rien n'est copié dans le jeu)
  useLayout(name) {
    const f = path.join(this.dir(), path.basename(String(name || "")));
    if (!/^layout_.*\.xml$/i.test(path.basename(f)) || !fs.existsSync(f)) return { ok: false, msg: "Profil introuvable" };
    this.settings.set("binds.file", f);
    return this.read();
  }
  openDir() { const { shell } = require("electron"); return shell.openPath(this.dir()).then((e) => (e ? { ok: false, msg: e } : { ok: true })); }
  // layout_Helm_exported.xml dans le dossier choisi (null s'il n'y est pas)
  helmLayout() {
    try { const n = fs.readdirSync(this.dir()).find((x) => HELM_LAYOUT.test(x)); return n ? path.join(this.dir(), n) : null; } catch { return null; }
  }
  // Ordre : fichier importé à la main, sinon le profil « Helm » exporté, sinon le profil actif du jeu
  file() { return this.settings.get("binds.file") || this.helmLayout() || this.profile(); }
  source() { return this.settings.get("binds.file") ? "import" : this.helmLayout() ? "helm" : "game"; }
  info() {
    const d = this.dir(); let exists = false, layouts = [];
    try { layouts = fs.readdirSync(d).filter((x) => /^layout_.*\.xml$/i.test(x)); exists = true; } catch {}
    const at = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
    return { dir: d, custom: !!this.settings.get("binds.dir"), exists, layouts: layouts.map((n) => ({ name: n, at: at(path.join(d, n)) })), helm: this.helmLayout(), source: this.source(), file: this.file(),
      channel: this.channel(), channels: jeu.canaux(this.settings), profileAt: at(this.profile()) };
  }
  async chooseDir(win) {
    const { dialog } = require("electron");
    const r = await dialog.showOpenDialog(win, { title: "Dossier des profils de touches exportés (controls\\mappings)", defaultPath: this.dir(), properties: ["openDirectory"] });
    if (r.canceled || !r.filePaths[0]) return { ok: false, canceled: true };
    this.settings.set("binds.dir", r.filePaths[0]);
    this.watch();
    return { ok: true, ...this.info() };
  }
  resetDir() { this.settings.set("binds.dir", ""); this.watch(); return { ok: true, ...this.info() }; }
  // Prévient quand le profil change (export « Helm », profil actif du jeu) : Helm reprend les touches.
  // Sans argument : mêmes prévenus, dossiers relus (autre canal, autre dossier)
  watch(cb = this.onChange) {
    this.onChange = cb;
    for (const w of this.watchers || []) try { w.close(); } catch {}
    this.watchers = [];
    let t = 0;
    const fire = (ev, name) => { if (name && !/\.xml$/i.test(name)) return; clearTimeout(t); t = setTimeout(() => cb && cb(), 1500); };
    for (const d of [this.dir(), path.dirname(this.profile())]) { try { this.watchers.push(fs.watch(d, fire)); } catch {} }
  }
  read() {
    const file = this.file(), imported = !!this.settings.get("binds.file"), source = this.source();
    let xml;
    try { xml = fs.readFileSync(file, "utf8"); } catch (e) { return { ok: false, file, imported, source, msg: imported ? "Fichier importé introuvable" : "Profil de touches du jeu introuvable" }; }
    if (!estProfil(xml)) return { ok: false, file, imported, msg: PAS_PROFIL };
    const r = parse(xml);
    let at = 0;
    try { at = fs.statSync(file).mtimeMs; } catch {}
    return { ok: true, file, imported, source, at, channel: this.channel(), ...r };
  }
  // Aide aux touches (TOUCHES › MES BINDS). Helm garde une photo du profil actif du jeu avant que tu le
  // remettes à zéro : c'est elle qui dit ce qu'il y a à refaire. La photo reste chez Helm, le jeu n'est pas touché.
  photoFile() { return path.join(this.dossier, `touches-depart-${this.channel()}.json`); }
  photo() { try { return JSON.parse(fs.readFileSync(this.photoFile(), "utf8")); } catch { return null; } }
  lire(file) {
    try { const xml = fs.readFileSync(file, "utf8"); return { ok: true, at: fs.statSync(file).mtimeMs, ...parse(xml) }; } catch { return { ok: false, at: 0, devices: {}, ids: {}, maps: [], zones: {} }; }
  }
  photographier() {
    const p = this.lire(this.profile());
    if (!p.ok || !p.maps.length || !this.dossier) return { ok: false, msg: "Profil du jeu introuvable ou vide" };
    try { fs.writeFileSync(this.photoFile(), JSON.stringify({ ...p, pris: Date.now() })); return { ok: true }; } catch { return { ok: false, msg: "Écriture impossible" }; }
  }
  // Au démarrage de Helm : la première photo se prend toute seule
  photoAuto() { if (this.dossier && !fs.existsSync(this.photoFile())) this.photographier(); }
  tour() {
    this.photoAuto();
    const photo = this.photo(), i = this.info(), nom = path.basename(String(this.settings.get("binds.depart") || ""));
    const l = nom && i.layouts.find((x) => x.name === nom), avant = l ? this.lire(path.join(this.dir(), l.name)) : photo || { ok: false, at: 0, devices: {}, maps: [] };
    return { ok: true, jeu: this.lire(this.profile()), avant, depart: l ? l.name : "", photoAt: photo ? photo.at : 0, layouts: i.layouts, channel: this.channel() };
  }
  // TOUCHES › MANETTES : les commandes réglées sur un axe, dans le profil actif du jeu et dans tes profils exportés
  axes() {
    const jeu = this.lire(this.profile()), i = this.info();
    const sur = (p) => p.maps.flatMap((m) => m.actions.flatMap((a) => a.binds.filter((b) => b.dev.startsWith("js") && /^(x|y|z|rot[xyz]|slider\d)$/.test(b.key)).map((b) => ({ carte: m.name, action: a.name, dev: b.dev, axe: b.key }))));
    return { ok: jeu.ok, axes: sur(jeu), devices: jeu.devices, ids: jeu.ids, zones: jeu.zones || {}, autres: i.layouts.map((l) => ({ nom: l.name.replace(/^layout_|_exported\.xml$/gi, ""), at: l.at, axes: sur(this.lire(path.join(this.dir(), l.name))) })) };
  }
  setDepart(nom) { this.settings.set("binds.depart", /^layout_.*\.xml$/i.test(String(nom || "")) ? path.basename(nom) : ""); return this.tour(); }
  importe(f) {
    let xml = "";
    try { xml = fs.readFileSync(f, "utf8"); } catch { return { ok: false, msg: "Lecture impossible" }; }
    if (!estProfil(xml)) return { ok: false, msg: PAS_PROFIL };
    this.settings.set("binds.file", f);
    return this.read();
  }
  useGame() { this.settings.set("binds.file", ""); return this.read(); }
}

module.exports = { Binds, parse };
