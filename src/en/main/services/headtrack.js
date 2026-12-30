// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Suivi de la tête intégré à Helm. La page calcule la position de la tête
// (clip infrarouge 3 LED ou visage à la webcam) ; ce service la publie pour le jeu :
//  - mémoire partagée FreeTrack (scripts/ft-writer.ps1), lue par le pilote NPClient (protocole
//    TrackIR) que Star Citizen interroge. Ce pilote vient du projet OpenTrack (licence ISC) ; il est
//    livré avec Helm dans vendor/opentrack, rien d'autre n'est à installer.
//  - clé du jeu (« table » TrackIR) tirée de la liste des jeux livrée avec, quand le jeu s'annonce.
// Ce que Helm modifie, seulement quand le suivi intégré est activé : la valeur
// HKCU\Software\NaturalPoint\NATURALPOINT\NPClient Location\Path, pointée vers le pilote de Helm.
// En démo : rien n'est publié (aucune sortie vers un jeu).
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { EventEmitter } = require("events");
const { lignes, commande } = require("./outils");

const WRITER = path.join(__dirname, "..", "scripts", "ft-writer.ps1");
const OWN = path.join(__dirname, "..", "vendor", "opentrack"); // pilote NPClient et liste des jeux livrés avec Helm
const NP_KEY = "HKCU\\Software\\NaturalPoint\\NATURALPOINT\\NPClient Location";
// Repli si la liste des jeux est introuvable : Star Citizen (n° 717, id TrackIR 3450)
const BUILTIN_GAMES = { 3450: { name: "Star Citizen", ftn: "02CDF4CE4E343EC6B4A200" } };

// FTN_ID de la liste d'OpenTrack (22 chiffres hexa) → table de 8 octets, exactement comme
// getGameData() d'OpenTrack (csv/csv.cpp) : octets 0, 1 et 10 ignorés, puis
// tmp[3], tmp[2], tmp[1], tmp[0], tmp[7], tmp[6], tmp[5], tmp[4].
// Jeux « V160 » : pas de clé (table à zéro), comme OpenTrack.
function ftnTable(no, ftn, since) {
  if (since === "V160") return "0000000000000000";
  if (!/^[0-9A-F]{22}$/i.test(ftn || "")) return null;
  const b = ftn.match(/../g).map((h) => parseInt(h, 16));
  const t = new Array(8);
  [t[3], t[2], t[1], t[0], t[7], t[6], t[5], t[4]] = b.slice(2, 10);
  return t.map((x) => x.toString(16).padStart(2, "0")).join("");
}

class HeadTrack extends EventEmitter {
  constructor({ settings, demo = false }) {
    super();
    this.settings = settings;
    this.demo = demo;
    this.proc = null;
    this.demarrage = null; // lancement en cours
    this.games = null;
    this.info = { writer: "off", error: "", npclient: null, game: null, gameName: "", keyed: false };
    this.idleTimer = null;
    this.lastPoseAt = 0;
  }

  enabled() { return !!this.settings.get("headtrack.enabled"); }

  async apply() {
    if (this.enabled() && !this.demo) await this.start();
    else this.stop();
    this.publish();
  }

  etat() { return { ...this.info, enabled: this.enabled(), demo: this.demo }; }
  publish() { this.emit("status", this.etat()); }

  // ------------------------------------------------------------ pilote NPClient
  async ensureNpclient() {
    const q = await commande("reg.exe", ["query", NP_KEY, "/v", "Path"]);
    const m = /Path\s+REG_SZ\s+(.*)$/mi.exec(q.out);
    const cur = m ? m[1].trim() : "";
    const has = (dir) => { try { return !!dir && fs.statSync(path.join(dir, "NPClient64.dll")).isFile(); } catch { return false; } };
    if (!has(OWN)) { this.info.npclient = has(cur) ? cur : null; return this.info.npclient; }
    const val = OWN.replace(/\\/g, "/") + "/";
    if (cur.replace(/\\/g, "/").toLowerCase() === val.toLowerCase()) return (this.info.npclient = val);
    const w = await commande("reg.exe", ["add", NP_KEY, "/v", "Path", "/t", "REG_SZ", "/d", val, "/f"]);
    this.info.npclient = w.err ? null : val;
    return this.info.npclient;
  }

  // ------------------------------------------------------------ clés des jeux
  loadGames() {
    if (this.games) return this.games;
    this.games = {};
    try {
      for (const line of fs.readFileSync(path.join(OWN, "games.csv"), "utf8").split(/\r?\n/).slice(1)) {
        const c = line.split(";");
        if (c.length >= 8 && /^\d+$/.test(c[6])) this.games[c[6]] = { no: c[0], name: c[1], since: c[3], ftn: c[7].trim() };
      }
    } catch {}
    for (const [id, g] of Object.entries(BUILTIN_GAMES)) if (!this.games[id]) this.games[id] = { no: 717, ...g };
    return this.games;
  }

  onGame(id) {
    this.info.game = id || null;
    if (!id) { this.info.gameName = ""; this.info.keyed = false; return this.publish(); }
    const g = this.loadGames()[String(id)];
    const table = g ? ftnTable(g.no, g.ftn, g.since) : null;
    this.info.gameName = g ? g.name : `game no. ${id}`;
    this.info.keyed = !!table;
    this.send(`T ${id} ${table || "0000000000000000"}`);
    this.publish();
  }

  // ------------------------------------------------------------ écrivain FreeTrack
  // Deux demandes rapprochées (réglage basculé deux fois) : un seul lancement, un seul écrivain
  start() {
    if (this.proc) return Promise.resolve();
    if (!this.demarrage) this.demarrage = this.lance().finally(() => { this.demarrage = null; });
    return this.demarrage;
  }
  async lance() {
    await this.ensureNpclient();
    if (!this.enabled()) return; // coupé entre-temps
    this.info.writer = "starting"; this.info.error = "";
    const p = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", WRITER], { windowsHide: true });
    this.proc = p;
    lignes(p.stdout, (line) => {
      if (line === "READY") { this.info.writer = "ready"; this.publish(); }
      else if (line.startsWith("GAME ")) this.onGame(Number(line.slice(5)) || 0);
      else if (line.startsWith("ERR ")) { this.info.error = line.slice(4); console.warn("[suivi tête]", this.info.error); this.publish(); }
    });
    p.stdin.on("error", () => {});
    const fini = (r) => {
      if (this.proc !== p) return;
      this.proc = null;
      this.info.writer = "off";
      if (r) this.info.error = this.info.error || (r instanceof Error ? r.message : `output stopped (code ${r})`);
      this.publish();
      setTimeout(() => this.enabled() && this.start(), 5000);
    };
    p.on("exit", fini); p.on("error", fini);
    // Sans image de la caméra, on garde la tête au centre et on surveille l'annonce du jeu
    clearInterval(this.idleTimer);
    this.idleTimer = setInterval(() => { if (Date.now() - this.lastPoseAt > 1000) this.send("Z"); }, 500);
  }

  send(line) { if (this.proc && this.proc.stdin.writable) this.proc.stdin.write(line + "\n"); }

  // Position calculée par la page : degrés (yaw, pitch, roll, conventions d'OpenTrack) et cm
  pose(p) {
    if (!p || !this.proc || this.demo) return;
    const n = (v) => (Number.isFinite(v) ? v : 0);
    const d2r = Math.PI / 180;
    this.lastPoseAt = Date.now();
    // Comme la sortie freetrack d'OpenTrack : lacet et tangage inversés, radians ; cm → mm
    this.send(`P ${(-n(p.yaw) * d2r).toFixed(5)} ${(-n(p.pitch) * d2r).toFixed(5)} ${(n(p.roll) * d2r).toFixed(5)} ${(n(p.x) * 10).toFixed(2)} ${(n(p.y) * 10).toFixed(2)} ${(n(p.z) * 10).toFixed(2)}`);
  }

  stop() {
    clearInterval(this.idleTimer);
    if (!this.proc) return;
    const p = this.proc;
    this.proc = null;
    try { p.stdin.end(); } catch {}
    setTimeout(() => { try { p.kill(); } catch {} }, 1500);
    this.info.writer = "off";
  }
}

module.exports = { HeadTrack };
