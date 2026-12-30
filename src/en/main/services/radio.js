// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Radio Fréquence Orbite : le pack d'épisodes (un zip sans compression : episodes.json + les MP3), rangé dans
// %APPDATA%\helm-panel\radio. Il n'est pas dans Helm : l'installeur le télécharge quand la radio est cochée, et Helm le tient à
// jour tout seul (paquet.js).
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { Paquet, table, deLaLangue } = require("./paquet");

const NOM_SUR = /^(episodes\.json|[A-Za-z0-9_-]+\.mp3)$/; // rien d'autre ne sort du zip, aucun sous-dossier
const MAX = 400 * 1048576;

// Petit lecteur de zip (stocké ou compressé), avec contrôle de chaque fichier
function dezipper(b) {
  const out = new Map(); let total = 0;
  for (const { nom, mode, crc, serre, taille, at } of table(b)) {
    if (!NOM_SUR.test(nom)) continue;
    if ((total += taille) > MAX) throw new Error("pack too big");
    const d = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), brut = b.subarray(d, d + serre);
    const x = mode === 0 ? Buffer.from(brut) : mode === 8 ? zlib.inflateRawSync(brut, { maxOutputLength: MAX }) : null;
    if (!x || x.length !== taille || (zlib.crc32(x) >>> 0) !== crc) throw new Error(`damaged pack (${nom})`);
    out.set(nom, x);
  }
  return out;
}

class Radio extends Paquet {
  constructor(userData, { demo = false, settings = null } = {}) {
    super({ release: "radio", dir: path.join(userData, "radio"), zip: "Frequence_Orbite.zip", version: "version.json", max: MAX, demo });
    this.settings = settings; this.cat = null;
    this.lire();
  }
  versionLa() { return this.cat ? this.cat.version : ""; }
  utile() { const s = this.settings; return !!s && s.get("radio.enabled") !== false && s.get("modules.spotify") !== false && s.get("modules.radio") !== false; }
  lire() {
    this.cat = null;
    try {
      const c = JSON.parse(fs.readFileSync(path.join(this.dir, "episodes.json"), "utf8"));
      const la = (e) => e && Number.isInteger(e.no) && NOM_SUR.test(e.fichier) && fs.existsSync(path.join(this.dir, e.fichier));
      c.episodes = c.episodes.filter(la);
      // Petites phrases à glisser avant ou après un épisode (absentes des premiers packs)
      c.transitions = (Array.isArray(c.transitions) ? c.transitions : []).filter(la).map((e) => ({ ...e, genre: "transition" }));
      // Annonces à poser devant un épisode (dans les anciens packs, l'annonce est déjà dans l'épisode)
      c.ouvertures = (Array.isArray(c.ouvertures) ? c.ouvertures : []).filter(la).map((e) => ({ ...e, genre: "ouverture" }));
      // Épisodes gardés pour ce qui arrive en jeu : « pour » dit la situation (mort, combat, lieu lorville…)
      c.parties = (Array.isArray(c.parties) ? c.parties : []).filter(la).map((e) => ({ ...e, genre: "partie" }));
      if (c.episodes.length && deLaLangue(c)) this.cat = c;
    } catch {}
  }
  status() {
    const c = this.cat;
    return { installed: !!c, n: c ? c.episodes.length : 0, parties: c ? c.parties.length : 0, minutes: c ? Math.round(c.episodes.reduce((a, e) => a + (e.duree || 0), 0) / 60) : 0, version: this.versionLa(), date: c ? c.date || "" : "", ...this.suivi() };
  }
  liste() { return this.cat ? [...this.cat.episodes, ...this.cat.transitions, ...this.cat.ouvertures, ...this.cat.parties] : []; }
  son(no) {
    const e = this.liste().find((x) => x.no === Number(no));
    if (!e) return null;
    try { return fs.readFileSync(path.join(this.dir, e.fichier)); } catch { return null; }
  }

  // Le pack que l'installeur vient de télécharger (build\helm.iss) : déballé au premier lancement. Abîmé, Helm le reprend en ligne
  start() {
    const z = path.join(this.dir, "pack.zip");
    if (!this.demo && fs.existsSync(z)) try { this.poser(z); console.log(`[radio] pack de l'installeur posé, version ${this.versionLa()}`); } catch (e) { console.warn("[radio] pack de l'installeur :", e.message); fs.rmSync(z, { force: true }); }
    super.start();
  }
  // Le nouveau pack est écrit à côté, contrôlé, puis prend la place de l'ancien
  poser(zip) {
    const m = dezipper(fs.readFileSync(zip)), c = JSON.parse((m.get("episodes.json") || Buffer.from("{}")).toString("utf8")), neuf = this.dir + ".neuf";
    if (!Array.isArray(c.episodes) || !c.episodes.length || c.episodes.some((e) => !m.has(e.fichier))) throw new Error("incomplete pack");
    if (!deLaLangue(c)) throw new Error("pack in another language");
    fs.rmSync(neuf, { recursive: true, force: true }); fs.mkdirSync(neuf, { recursive: true });
    for (const [n, x] of m) fs.writeFileSync(path.join(neuf, n), x);
    this.remplace();
  }
}

module.exports = { Radio, dezipper };
