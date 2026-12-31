// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La version de Helm : à chaque lancement, il lit la liste de ses versions en ligne (GitHub, Deadspyer/helm-cockpit, public) et la
// compare à la sienne. Une plus récente ? Helm la propose, rien de plus : c'est toujours le joueur qui la télécharge et qui l'installe.
// Lecture seule, sans compte : Helm n'envoie rien, à part demander la page. Sans réseau, il ne dit rien.
// L'installeur n'est ouvert que si son empreinte est celle que GitHub annonce.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");
const { EventEmitter } = require("events");
const { download } = require("./download");
const { json } = require("./outils");
const { EN } = require("../langue");

const LISTE = "https://api.github.com/repos/Deadspyer/helm-cockpit/releases?per_page=10";
const FICHIERS = "https://github.com/Deadspyer/helm-cockpit/releases/download/";
const MAX = 1.5e9; // octets

const nombres = (v) => String(v || "").replace(/^v/i, "").split(".").map(Number);
// Plus grand que zéro : a est plus récente que b. « 0.6.31.10 » passe après « 0.6.31.9 »
function compare(a, b) {
  const x = nombres(a), y = nombres(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
}
// La note de version en ligne est en français, puis en anglais, séparés par une ligne « --- » : [{ titre, points }]
function notes(corps, en = EN) {
  const p = String(corps || "").replace(/\r/g, "").split(/^\s*---\s*$/m), t = (en ? p[1] : p[0]) || p[0], l = [];
  for (const x of t.split("\n")) {
    const titre = /^\*\*([^*]+)\*\*\s*$/.exec(x), point = /^\s*-\s+(.+)$/.exec(x);
    if (titre) l.push({ titre: titre[1], points: [] });
    else if (point) { if (!l.length) l.push({ titre: "", points: [] }); l[l.length - 1].points.push(point[1].replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*`]/g, "")); }
  }
  return l.filter((b) => b.points.length);
}
// La plus récente de la liste, avec un installeur à la bonne adresse et son empreinte. Un brouillon ne compte pas
function derniere(liste) {
  let m = null;
  for (const r of Array.isArray(liste) ? liste : []) {
    const v = /^v?(\d+(?:\.\d+){1,3})$/.exec(String(r.tag_name || ""));
    if (!v || r.draft) continue;
    const a = (r.assets || []).find((x) => /^Helm-Setup-[\d.]+\.exe$/i.test(x.name) && String(x.browser_download_url).startsWith(FICHIERS)), sha = a && /^sha256:([0-9a-f]{64})$/i.exec(a.digest || "");
    if (!a || !sha || !(a.size > 0 && a.size < MAX)) continue;
    if (!m || compare(v[1], m.version) > 0) m = { version: v[1], url: a.browser_download_url, nom: path.basename(a.name), octets: a.size, sha256: sha[1].toLowerCase(), notes: notes(r.body) };
  }
  return m;
}
async function empreinte(f) { const h = crypto.createHash("sha256"); for await (const x of fs.createReadStream(f)) h.update(x); return h.digest("hex"); }

class Version extends EventEmitter {
  // liste, prend : remplacés dans les essais
  constructor({ version, dossier, actif = () => true, installe = false, liste = () => json(LISTE, { delai: 8000 }), prend = download }) {
    super();
    Object.assign(this, { version, dossier, actif, installe, liste, prend });
    this.neuf = null; this.travail = ""; this.pct = 0; this.detail = ""; this.vu = 0; this.pret = ""; this.cours = null;
  }
  etat() {
    const n = this.neuf;
    return { version: this.version, actif: this.actif(), installe: this.installe, vu: this.vu, travail: this.travail, pct: this.pct, detail: this.detail, pret: !!this.pret, neuf: n && { version: n.version, octets: n.octets, notes: n.notes } };
  }
  dire(travail, detail = "", pct = 0) { Object.assign(this, { travail, detail, pct }); const e = this.etat(); this.emit("etat", e); return e; }
  // Au lancement, si le réglage le permet
  lance() { return this.actif() ? this.verifier() : Promise.resolve(this.etat()); }
  // Une seule lecture à la fois : qui demande pendant ce temps attend la même réponse
  verifier() {
    if (this.travail === "telechargement") return Promise.resolve(this.etat());
    return this.cours ||= (async () => {
      this.dire("recherche");
      try {
        const d = derniere(await this.liste());
        this.neuf = d && compare(d.version, this.version) > 0 ? d : null; this.vu = Date.now();
        if (!this.neuf) { this.pret = ""; fs.rmSync(this.dossier, { recursive: true, force: true }); } // l'installeur de la fois d'avant ne sert plus
        console.log(`[version] Helm ${this.version}, ${this.neuf ? `la ${this.neuf.version} est en ligne` : "à jour"}`);
        return this.dire("");
      } catch (e) { console.log("[version] pas de réponse :", e.message); return this.dire("", "pas de réponse"); } finally { this.cours = null; }
    })();
  }
  // Le joueur l'a demandé : l'installeur est téléchargé, puis contrôlé. Il ne s'ouvre pas encore
  async telecharge() {
    const d = this.neuf;
    if (!d || this.travail) return this.etat();
    const f = path.join(this.dossier, d.nom);
    try {
      this.dire("telechargement"); fs.mkdirSync(this.dossier, { recursive: true });
      for (const n of fs.readdirSync(this.dossier)) if (!n.startsWith(d.nom)) fs.rmSync(path.join(this.dossier, n), { force: true });
      if (!(fs.existsSync(f) && (await empreinte(f)) === d.sha256)) {
        let vu = -1;
        await this.prend(d.url, f, (a, t) => { const p = Math.min(100, Math.round(100 * a / (t || d.octets))); if (p !== vu) { vu = p; this.dire("telechargement", "", p); } });
        if ((await empreinte(f)) !== d.sha256) { fs.rmSync(f, { force: true }); throw new Error("le fichier reçu n'est pas celui attendu, réessaie"); }
      }
      this.pret = f;
      return this.dire("");
    } catch (e) { this.pret = ""; return this.dire("", e.message); }
  }
  // Ouvre l'installeur ; Helm se ferme ensuite (index.js). Contrôlé une dernière fois : le fichier a pu changer entre-temps
  async ouvre() {
    const d = this.neuf, f = this.pret;
    if (!this.installe || !d || !f) return false;
    if ((await empreinte(f).catch(() => "")) !== d.sha256) { this.pret = ""; return false; }
    return new Promise((ok) => {
      const p = spawn(f, [], { detached: true, stdio: "ignore" });
      p.once("error", (e) => { console.warn("[version] installeur :", e.message); ok(false); });
      p.once("spawn", () => { p.unref(); ok(true); });
    });
  }
}

module.exports = { Version, compare, notes, derniere };
