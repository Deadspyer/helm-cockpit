// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Téléchargement HTTPS (GitHub, Hugging Face, PyPI… passent par leur CDN) : redirections suivies, et un
// gros fichier interrompu reprend là où il s'était arrêté (le morceau déjà reçu reste dans « .part »).
const fs = require("fs");
const https = require("https");
const { UA } = require("./outils");

const JOUR = 24 * 3600e3;

// mouvant : l'adresse donne toujours la dernière version. Un morceau de plus d'un jour, ou d'un fichier d'une autre taille
// (notée dans « .part.total »), est jeté : repris, il mélangerait deux versions.
function download(url, dest, onProgress, { mouvant = false, sauts = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const part = dest + ".part", note = part + ".total";
    const jeter = () => { fs.rmSync(part, { force: true }); fs.rmSync(note, { force: true }); };
    const encore = (u) => resolve(download(u, dest, onProgress, { mouvant, sauts: sauts + 1 }));
    let have = 0;
    try { const s = fs.statSync(part); if (mouvant && (Date.now() - s.mtimeMs > JOUR || !fs.existsSync(note))) jeter(); else have = s.size; } catch {}
    const headers = { "User-Agent": UA };
    if (have > 0) headers.Range = `bytes=${have}-`;
    const req = https.get(url, { headers }, (res) => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        if (sauts > 6) return reject(new Error("trop de redirections"));
        return encore(new URL(res.headers.location, url).toString());
      }
      // Morceau déjà reçu refusé par le serveur : on repart de zéro
      if (res.statusCode === 416 && sauts < 7) { res.resume(); jeter(); return encore(url); }
      const resumed = res.statusCode === 206 && have > 0;
      if (res.statusCode !== 200 && !resumed) { res.resume(); return reject(new Error(`HTTP ${res.statusCode}`)); }
      if (!resumed) have = 0;
      // Reprise : « Content-Range: bytes 100-999/1000 » donne la taille complète
      const range = /\/(\d+)\s*$/.exec(String(res.headers["content-range"] || ""));
      const total = range ? Number(range[1]) : (Number(res.headers["content-length"]) || 0) + have;
      try {
        if (mouvant && resumed && fs.readFileSync(note, "utf8") !== String(total)) { res.on("error", () => {}); res.destroy(); jeter(); return encore(url); }
        if (mouvant) fs.writeFileSync(note, String(total));
      } catch (e) { req.destroy(); return reject(e); }
      // Progression : quatre fois par seconde au plus, et toujours la dernière
      let got = have, dit = 0;
      const avance = (fin) => { const t = Date.now(); if (onProgress && (fin || t - dit >= 250)) { dit = t; onProgress(got, total); } };
      const out = fs.createWriteStream(part, { flags: resumed ? "a" : "w" });
      out.on("error", (e) => { req.destroy(); reject(e); }); // disque plein, fichier verrouillé
      res.on("data", (c) => { got += c.length; avance(); });
      res.pipe(out);
      out.on("finish", () => out.close(() => {
        avance(true);
        if (total && got < total) return reject(new Error("téléchargement interrompu (il reprendra au prochain essai)"));
        if (total && got > total) { jeter(); return reject(new Error("téléchargement incomplet")); }
        try { fs.rmSync(dest, { force: true }); fs.renameSync(part, dest); fs.rmSync(note, { force: true }); } catch (e) { return reject(e); }
        resolve(dest);
      }));
      res.on("error", (e) => { out.destroy(); reject(e); });
    });
    req.setTimeout(30000, () => req.destroy(new Error("délai dépassé")));
    req.on("error", reject);
  });
}

module.exports = { download };
