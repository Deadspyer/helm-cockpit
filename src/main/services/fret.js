// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Tes missions de transport, lues dans le journal du jeu : leur titre, et quand il l'écrit, la marchandise, les SCU et la
// destination. Plus d'une sur deux n'a que son titre (25 contrats sur 41 relus le 28/12/2026) : elle est gardée, à compléter.
// Lecture seule, rien n'est envoyé. Le lieu de ramassage et la taille des caisses n'y sont jamais : c'est toi qui les donnes, dans
// LOGISTIQUE › CARGO. Les lignes à reconnaître sont dans main/donnees/journal.json (« contrat », « livraison », « transport »).
const fs = require("fs");
const path = require("path");
const { EventEmitter } = require("events");
const jeu = require("./jeu");
const { decoupe } = require("./gamelog");

const HEURE = /^<(\d{4}-\d\d-\d\dT[\d:.]+Z)>/, HEURE_MS = 3600e3;
const VIE = 48 * HEURE_MS, FINIE = 2 * HEURE_MS; // une mission dont le jeu ne parle plus, une mission finie

class Fret extends EventEmitter {
  constructor({ userData, settings, gamelog, regles, demo = false }) {
    super();
    Object.assign(this, { settings, gamelog, regles, demo });
    this.fichier = path.join(userData, "journal", "fret.json");
    this.m = []; this.titres = new Map(); this.sale = null; this.dit = null;
    if (!demo) try { const d = JSON.parse(fs.readFileSync(this.fichier, "utf8")); if (d && d.v === 1 && Array.isArray(d.m)) this.m = d.m; } catch {}
  }
  start() {
    if (this.demo) return this.exemple();
    this.gamelog.on("ligne", (l) => this.lit(l));
    // Helm ouvert au milieu d'une partie : le journal en cours est relu une fois
    fs.promises.readFile(jeu.journal(this.settings), "utf8").then((t) => { for (const l of decoupe(t)) this.lit(l); }).catch(() => {});
  }
  stop() { clearTimeout(this.dit); if (this.sale) { clearTimeout(this.sale); this.sale = null; this.ecrit(); } }
  ecrit() { try { fs.mkdirSync(path.dirname(this.fichier), { recursive: true }); fs.writeFileSync(this.fichier + ".tmp", JSON.stringify({ v: 1, m: this.m })); fs.renameSync(this.fichier + ".tmp", this.fichier); } catch (e) { console.warn("[fret]", e.message); } }
  change() {
    if (!this.demo && !this.sale) this.sale = setTimeout(() => { this.sale = null; this.ecrit(); }, 1500);
    clearTimeout(this.dit); this.dit = setTimeout(() => this.emit("change"), 150); // un contrat arrive en plusieurs lignes
  }

  // « NB Int. Spaceport » est à New Babbage : la ville, comme sur les autres écrans
  ville(nom) { const v = (this.regles().villes || []).find(([re]) => re.test(nom)); return v ? v[1] : nom; }
  lit(l) {
    if (!l.includes("Added notification")) return;
    const r = this.regles(), at = Date.parse((HEURE.exec(l) || [])[1]) || Date.now();
    let m = r.livraison && r.livraison.exec(l);
    if (m) {
      const g = m.groups, fini = /Complete/.test(g.quoi); let x = this.m.find((y) => y.id === g.id);
      if (!x) { if (fini) return; this.m.push((x = { id: g.id, t: this.titres.get(g.id) || "", at, l: [] })); }
      let o = x.l.find((y) => y.k === g.lot);
      if (!o) x.l.push((o = { k: g.lot, q: "", scu: 0, vers: "", fait: 0 }));
      Object.assign(o, { q: g.q.trim(), scu: Number(g.scu), vers: this.ville(g.vers.trim()), fait: fini ? Number(g.scu) : Number(g.fait) });
      x.at = Math.max(x.at, at);
      return this.change();
    }
    m = r.contrat && r.contrat.exec(l);
    if (!m) return;
    const g = m.groups, i = this.m.findIndex((y) => y.id === g.id);
    if (g.quoi === "Accepted") {
      const t = g.titre.trim(); this.titres.set(g.id, t);
      if (i >= 0) this.m[i].t = t; else if (r.transport && r.transport.test(t)) this.m.push({ id: g.id, t, at, l: [] }); else return;
      return this.change();
    }
    if (i < 0) return;
    if (/^Complete/.test(g.quoi)) { this.m[i].fini = at; for (const o of this.m[i].l) o.fait = o.scu; } else this.m.splice(i, 1); // abandonnée ou ratée
    this.change();
  }
  // → [{ id, t (titre), fini, l : [{ k, q (marchandise), scu, vers, fait }] }], la plus récente en dernier
  etat() {
    const t = Date.now(), avant = this.m.length;
    if (!this.demo) this.m = this.m.filter((x) => t - x.at < VIE && !(x.fini && t - x.fini > FINIE));
    if (this.m.length !== avant) this.change();
    return this.m.map(({ id, t, fini, l }) => ({ id, t, fini: !!fini, l }));
  }
  retire(id) { const n = this.m.length; this.m = this.m.filter((x) => x.id !== id); if (this.m.length !== n) this.change(); return true; }

  // ------------------------------------------------------------------ démonstration
  exemple() {
    const m = (id, t, ...l) => ({ id, t, at: Date.now(), l: l.map(([q, scu, vers], i) => ({ k: "dropoff_" + i, q, scu, vers, fait: 0 })) });
    this.m = [m("demo-1", "Rookie Rank - Small Cargo Haul", ["Titanium", 12, "Baijini Point"], ["Medical Supplies", 8, "Port Tressler"]), m("demo-2", "Alliance Aid: Interstellar Small Cargo Haul (Filters)", ["Molina Ventilation Filters", 6, "Nyx System"]), m("demo-3", "Rookie Rank - Direct Small Cargo Haul")];
  }
  essai(ligne) { if (this.demo) for (const l of decoupe(String(ligne || ""))) this.lit(l); return this.demo; }
}

module.exports = { Fret };
