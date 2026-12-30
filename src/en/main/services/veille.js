// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'image ou la vidéo du joueur pour l'écran de veille : lue là où elle est, jamais copiée ni envoyée.
const fs = require("fs");
const path = require("path");
const { Readable } = require("stream");

const TYPES = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif", ".bmp": "image/bmp",
  ".mp4": "video/mp4", ".m4v": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime",
};

class Veille {
  constructor(settings) { this.settings = settings; }
  static extensions() { return Object.keys(TYPES).map((e) => e.slice(1)); }

  fichier() {
    const f = String(this.settings.get("veille.fichier") || ""), type = TYPES[path.extname(f).toLowerCase()];
    if (!f || !type) return null;
    try { const s = fs.statSync(f); return s.isFile() ? { f, type, taille: s.size, date: Math.round(s.mtimeMs) } : null; } catch { return null; }
  }
  infos() {
    const x = this.fichier(), choisi = String(this.settings.get("veille.fichier") || "");
    if (!x) return { ok: false, nom: choisi ? path.basename(choisi) : "", perdu: !!choisi };
    return { ok: true, nom: path.basename(x.f), video: x.type.startsWith("video/"), url: `helm://veille/fichier?v=${x.date}-${x.taille}` };
  }
  choisis(f) {
    if (!TYPES[path.extname(f).toLowerCase()]) return { ok: false, msg: "This type of file can't be displayed" };
    this.settings.set("veille.fichier", f);
    return this.infos();
  }

  // Une vidéo se lit par morceaux : sans ça, elle ne reprend pas au début toute seule
  sert(req) {
    const x = this.fichier();
    if (!x) return new Response("introuvable", { status: 404 });
    const h = { "Content-Type": x.type, "Accept-Ranges": "bytes", "Cache-Control": "no-store" }, m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") || "");
    const de = m ? Number(m[1]) : 0, a = m && m[2] ? Math.min(Number(m[2]), x.taille - 1) : x.taille - 1;
    if (de > a) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${x.taille}` } });
    const flux = fs.createReadStream(x.f, { start: de, end: a });
    flux.on("error", () => {});
    return new Response(Readable.toWeb(flux), { status: m ? 206 : 200, headers: { ...h, "Content-Length": String(a - de + 1), ...(m ? { "Content-Range": `bytes ${de}-${a}/${x.taille}` } : {}) } });
  }
}
module.exports = { Veille };
