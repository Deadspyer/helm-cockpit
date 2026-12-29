// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'histoire du personnage (ui/core/histoire.js) : histoire.json, dans les données de Helm. Hors des réglages, donc jamais dans
// un profil exporté ; hors de la liste des tablettes, donc jamais envoyée ; et rien de ce qu'elle contient ne va dans le journal.
const fs = require("fs");
const path = require("path");

const court = (v, n) => String(v == null ? "" : v).slice(0, n);
class Histoire {
  constructor(dossier) { this.f = path.join(dossier, "histoire.json"); }
  lit() { try { return JSON.parse(fs.readFileSync(this.f, "utf8")); } catch { return {}; } }
  garde(d) {
    d = d && typeof d === "object" ? d : {};
    const f = d.fiche && typeof d.fiche === "object" ? d.fiche : null;
    if (!f && !(d.phrases || []).length) { fs.rmSync(this.f, { force: true }); return { ok: true }; }
    const propre = {
      fiche: f && { annee: Number(f.annee) || 0, jour: Number(f.jour) || 0, mois: Number(f.mois) || 0, lieu: court(f.lieu, 80), statut: court(f.statut, 12), metier: court(f.metier, 60), armee: court(f.armee, 12), jeux: (Array.isArray(f.jeux) ? f.jeux : []).slice(0, 12).map((x) => court(x, 20)), texte: court(f.texte, 1500) },
      phrases: (Array.isArray(d.phrases) ? d.phrases : []).slice(0, 260).map((x) => ({ t: court(x && x.t, 200), th: court(x && x.th, 12) })).filter((x) => x.t),
      cle: court(d.cle, 40), at: Number(d.at) || 0, attend: /^(tout|voix)$/.test(d.attend) ? d.attend : "",
    };
    fs.writeFileSync(this.f + ".neuf", JSON.stringify(propre)); fs.renameSync(this.f + ".neuf", this.f);
    return { ok: true };
  }
}
module.exports = { Histoire };
