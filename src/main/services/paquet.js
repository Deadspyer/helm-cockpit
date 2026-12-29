// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que Helm télécharge depuis le dossier Drive de l'auteur, partagé par lien : les épisodes de la radio (radio.js) et les
// phrases d'Iris (phrases.js). Lecture seule sur ce dossier : Helm n'y envoie rien, et n'a besoin d'aucun compte.
// Pour chaque pack, deux fichiers : un petit .json (version, taille, empreinte) et un .zip sans compression.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { EventEmitter } = require("events");
const { download } = require("./download");
const { requete } = require("./outils");

const DOSSIER = "1uTJ_nX2Bs7hcf8kUU3EtirH0CMGFKFHi";
const lien = (id) => `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;
async function texte(url) {
  const r = await requete(url, { sauts: 6, delai: 20000, max: 4e6 });
  if (r.status !== 200) throw new Error(r.status === 404 ? "dossier introuvable ou plus partagé" : `HTTP ${r.status}`);
  return r.texte;
}
// Le dossier partagé, tel que Google l'affiche à tout le monde : nom de fichier → identifiant
function lireDossier(html) {
  const out = {};
  for (const m of String(html).matchAll(/id="entry-([\w-]+)"[\s\S]*?class="flip-entry-title">([^<]*)</g)) out[m[2].trim()] = m[1];
  return out;
}

// La table d'un zip (elle est à la fin du fichier). b : tout le fichier, ou sa fin, qui commence alors à l'octet « depuis »
function* table(b, depuis = 0) {
  let f = -1;
  for (let i = b.length - 22; i >= 0 && i > b.length - 65558; i--) if (b.readUInt32LE(i) === 0x06054b50) { f = i; break; }
  if (f < 0) throw new Error("ce fichier n'est pas un pack");
  const n = b.readUInt16LE(f + 10); let p = b.readUInt32LE(f + 16) - depuis;
  for (let i = 0; i < n; i++) {
    if (p < 0 || p + 46 > b.length || b.readUInt32LE(p) !== 0x02014b50) throw new Error("pack abîmé");
    const ln = b.readUInt16LE(p + 28);
    yield { nom: b.toString("utf8", p + 46, p + 46 + ln).split("/").pop(), mode: b.readUInt16LE(p + 10), crc: b.readUInt32LE(p + 16), serre: b.readUInt32LE(p + 20), taille: b.readUInt32LE(p + 24), at: b.readUInt32LE(p + 42) };
    p += 46 + ln + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
}

// Un pack : chaque sorte dit où il est rangé (dir), quelle version est là (versionLa), comment le poser et s'il sert (utile)
class Paquet extends EventEmitter {
  constructor({ dir, zip, version, max, demo = false }) {
    super();
    Object.assign(this, { dir, zip, fichierVersion: version, max, demo });
    this.travail = ""; this.pct = 0; this.detail = ""; this.distant = null; this.vu = 0; // vu : dernière vérification réussie
  }
  suivi() { const v = this.versionLa(); return { travail: this.travail, pct: this.pct, detail: this.detail, distant: this.distant, nouveau: !!(this.distant && this.distant.version !== v) }; }
  dire(travail, detail = "", pct = 0) { this.travail = travail; this.detail = detail; this.pct = pct; this.emit("status", this.status()); return this.status(); }

  // Y a-t-il un pack plus récent ? Deux petites lectures, rien n'est téléchargé.
  async verifier() {
    if (this.travail) return this.status();
    this.dire("recherche");
    try {
      const f = lireDossier(await texte(`https://drive.google.com/embeddedfolderview?id=${DOSSIER}`));
      if (!f[this.zip] || !f[this.fichierVersion]) throw new Error("aucun pack dans le dossier partagé pour l'instant");
      const v = JSON.parse(await texte(lien(f[this.fichierVersion])));
      this.distant = { version: String(v.version || ""), n: Number(v.n) || 0, octets: Number(v.octets) || 0, sha256: String(v.sha256 || ""), id: f[this.zip] };
      this.vu = Date.now();
      return this.dire("");
    } catch (e) { return this.dire("", "Pack en ligne : " + e.message); }
  }
  async installer() {
    if (this.travail) return this.status();
    if (Date.now() - this.vu > 60e3) await this.verifier();
    const d = this.distant;
    if (!d) return this.status();
    if (d.octets > this.max) return this.dire("", "Pack trop gros");
    fs.mkdirSync(path.dirname(this.dir), { recursive: true });
    const tmp = this.dir + ".zip";
    try {
      this.dire("telechargement"); let vu = 0;
      fs.rmSync(tmp + ".part", { force: true }); // un pack remplacé entre-temps ne se reprend pas au milieu
      await download(lien(d.id), tmp, (a, t) => { const p = Math.round(100 * a / (t || d.octets || 1)); if (p !== vu) { vu = p; this.dire("telechargement", "", Math.min(100, p)); } });
      if (d.sha256) {
        const h = crypto.createHash("sha256"); for await (const x of fs.createReadStream(tmp)) h.update(x);
        if (h.digest("hex") !== d.sha256) throw new Error("le fichier reçu n'est pas celui attendu, réessaie");
      }
      this.poser(tmp);
      return this.dire("");
    } catch (e) { this.vu = 0; return this.dire("", "Téléchargement : " + e.message); }
    finally { fs.rmSync(tmp, { force: true }); }
  }
  // Le neuf est prêt à côté (this.dir + ".neuf"), contrôlé : il prend la place de l'ancien
  remplace() {
    const neuf = this.dir + ".neuf", vieux = this.dir + ".vieux";
    fs.rmSync(vieux, { recursive: true, force: true });
    if (fs.existsSync(this.dir)) fs.renameSync(this.dir, vieux);
    try { fs.renameSync(neuf, this.dir); } catch (e) { if (fs.existsSync(vieux)) fs.renameSync(vieux, this.dir); throw e; } // l'ancien pack reprend sa place
    fs.rmSync(vieux, { recursive: true, force: true });
    this.lire();
  }
  retirer() { if (!this.travail) { fs.rmSync(this.dir, { recursive: true, force: true }); this.lire(); } return this.dire(""); }

  // Un pack qui sert, et qui manque ou qui a changé en ligne, est téléchargé. Vrai si ce PC a maintenant un autre pack
  async tour() {
    if (this.demo || this.travail || !this.utile()) return false;
    const avant = this.versionLa();
    if ((await this.verifier()).nouveau) await this.installer();
    return this.versionLa() !== avant;
  }
  // Au lancement (ajour.js), puis deux fois par jour ; dans l'heure si le réseau manquait
  start() { if (!this.demo) this.t = setInterval(() => { if (Date.now() - this.vu > 12 * 3600e3) this.tour().catch(() => {}); }, 3600e3); }
  stop() { clearInterval(this.t); }
}

module.exports = { Paquet, table, lireDossier };
