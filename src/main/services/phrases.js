// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les phrases enregistrées d'Iris, des stations et de la voix système : tout ce qu'elles disent sans rien savoir de toi, déjà
// fabriqué avec les mêmes voix (outils/voix-iris). Une phrase du pack ne demande rien à la carte graphique, elle est lue.
// Le reste (ton pseudo, un chiffre, une réponse de l'IA) est toujours fabriqué sur ton PC par qwenvoice.js.
//
// %APPDATA%\helm-panel\phrases\phrases.zip : un seul fichier, lu sans être déballé. Chaque phrase y porte le nom que
// qwenvoice.js lui donne dans son cache, calculé d'après la voix et le texte : une phrase changée depuis n'est pas trouvée, et
// elle est fabriquée comme avant.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { Paquet, table, deLaLangue } = require("./paquet");

const MAX = 400 * 1048576;
const NOM_SUR = /^[0-9a-f]{24}\.ogg$/;

// La fin du zip suffit pour savoir où est chaque phrase
function sommaire(fichier) {
  const fd = fs.openSync(fichier, "r");
  try {
    const taille = fs.fstatSync(fd).size, fin = Buffer.alloc(22);
    if (taille < 22 || taille > MAX) throw new Error("ce fichier n'est pas un pack");
    fs.readSync(fd, fin, 0, 22, taille - 22);
    const depuis = fin.readUInt32LE(0) === 0x06054b50 ? fin.readUInt32LE(16) : taille;
    if (depuis > taille - 22) throw new Error("ce fichier n'est pas un pack");
    const b = Buffer.alloc(taille - depuis); fs.readSync(fd, b, 0, b.length, depuis);
    const sons = new Map(); let info = null;
    for (const e of table(b, depuis)) {
      if (e.mode !== 0 || e.at + e.taille > taille) throw new Error("pack abîmé");
      if (e.nom === "pack.json") info = e; else if (NOM_SUR.test(e.nom)) sons.set(e.nom, e);
    }
    if (!info || !sons.size) throw new Error("pack incomplet");
    const { version = "", date = "", langue = "fr" } = JSON.parse(lire(fd, info).toString("utf8"));
    return { version: String(version), date: String(date), langue, octets: taille, sons };
  } finally { fs.closeSync(fd); }
}
function extrait(entete, corps, e) { if (entete.readUInt32LE(0) !== 0x04034b50 || (zlib.crc32(corps) >>> 0) !== e.crc) throw new Error(`pack abîmé (${e.nom})`); return corps; }
const debut = (h, e) => e.at + 30 + h.readUInt16LE(26) + h.readUInt16LE(28);
function lire(fd, e) { const h = Buffer.alloc(30), x = Buffer.alloc(e.taille); fs.readSync(fd, h, 0, 30, e.at); fs.readSync(fd, x, 0, e.taille, debut(h, e)); return extrait(h, x, e); }

class Phrases extends Paquet {
  constructor(userData, { demo = false, settings = null } = {}) {
    super({ release: "phrases", dir: path.join(userData, "phrases"), zip: "Phrases_Iris.zip", version: "version-phrases.json", max: MAX, demo });
    this.fichier = path.join(this.dir, "phrases.zip"); this.settings = settings;
    this.lire();
  }
  lire() {
    this.cat = null;
    if (fs.existsSync(this.fichier)) try { const c = sommaire(this.fichier); if (deLaLangue(c)) this.cat = c; } catch (e) { console.warn("[phrases]", e.message); }
  }
  versionLa() { return this.cat ? this.cat.version : ""; }
  coche() { return !this.settings || this.settings.get("modules.phrases") !== false; } // module gardé à l'installation
  utile() { const s = this.settings; return !!s && this.coche() && s.get("modules.voice") !== false && s.get("voice.mode") === "neural"; }

  status() { const c = this.cat; return { installed: !!c, n: c ? c.sons.size : 0, version: this.versionLa(), date: c ? c.date : "", octets: c ? c.octets : 0, ...this.suivi() }; }
  a(nom) { return !!this.cat && this.cat.sons.has(nom) && this.coche(); }
  // Le son d'une phrase, ou null : elle est alors fabriquée
  async son(nom) {
    if (!this.a(nom)) return null;
    const e = this.cat.sons.get(nom);
    let f = null;
    try {
      f = await fs.promises.open(this.fichier, "r");
      const h = Buffer.alloc(30), x = Buffer.alloc(e.taille);
      await f.read(h, 0, 30, e.at); await f.read(x, 0, e.taille, debut(h, e));
      return extrait(h, x, e);
    } catch (err) { console.warn("[phrases] lecture :", err.message); return null; }
    finally { if (f) await f.close().catch(() => {}); }
  }
  poser(zip) {
    const neuf = this.dir + ".neuf";
    if (!deLaLangue(sommaire(zip))) throw new Error("pack d'une autre langue");
    fs.rmSync(neuf, { recursive: true, force: true }); fs.mkdirSync(neuf, { recursive: true });
    fs.renameSync(zip, path.join(neuf, "phrases.zip"));
    this.remplace();
    console.log(`[phrases] pack posé : ${this.cat ? this.cat.sons.size : 0} phrases, version ${this.versionLa()}`);
  }
}

module.exports = { Phrases, sommaire };
