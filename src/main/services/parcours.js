// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Tes chiffres depuis toujours, tirés des journaux que le jeu garde (Game.log et logbackups) : temps, vaisseaux, sauts, contrats…
// Chaque journal est lu une fois et résumé, puis seul le résumé est gardé : le jeu efface les plus vieux, pas Helm. Lecture seule ; aucun
// nom de joueur n'est repris. La façon de reconnaître les lignes est dans main/donnees/journal.json (« parcours »).
// Le jeu n'écrit pas tes morts, et avant la 4.6 ni tes vaisseaux ni tes sauts : ces chiffres-là sont un minimum.
const fs = require("fs");
const path = require("path");
const jeu = require("./jeu");

const HEURE = /<(\d{4}-\d\d-\d\dT[\d:.]+Z)>/, VERSION = /sc-alpha-(\d+)(?:\.(\d+))?/;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// « 5.0.0 » ou « 4100 » → « 5.0 », « 4.10 »
const versionDe = (t) => { const m = VERSION.exec(t); return !m ? "" : m[2] != null ? `${m[1]}.${m[2]}` : m[1].length > 2 ? `${m[1][0]}.${m[1].slice(1, -1)}` : ""; };
// « RSI_Hermes_7238… » → « RSI_Hermes »
const classeDe = (s) => String(s || "").replace(/_\d{6,}$/, "");
const COMPTES = ["accepte", "fait", "objectif", "plan", "hangar", "lit"];

// Un journal entier → son résumé, ou null s'il n'a pas d'heure
function resume(t, r) {
  const debut = (HEURE.exec(t.slice(0, 4000)) || [])[1], bout = [...t.slice(-20000).matchAll(new RegExp(HEURE, "g"))].pop();
  if (!debut) return null;
  const o = { v: versionDe(t.slice(0, 60000)), s: Math.max(0, Math.round((Date.parse(bout ? bout[1] : debut) - Date.parse(debut)) / 1000)), fini: !!(r.fin && r.fin.test(t.slice(-200000))), ships: {}, sauts: {} };
  for (const k of COMPTES) o[k] = 0;
  const compte = (l, m) => { const c = classeDe((m.groups || {}).code); if (c) l[c] = (l[c] || 0) + 1; };
  for (const x of t.split("\n")) {
    if (x.length < 40) continue;
    let m;
    if (r.vaisseau && (m = r.vaisseau.exec(x))) compte(o.ships, m); else if (r.saut && (m = r.saut.exec(x))) compte(o.sauts, m); else for (const k of COMPTES) if (r[k] && r[k].test(x)) { o[k]++; break; }
  }
  return { debut, o };
}

class Parcours {
  // noms() : donne de quoi nommer un vaisseau d'après son code
  constructor({ userData, settings, regles, noms = async () => (c) => c, demo = false }) {
    Object.assign(this, { settings, regles, noms, demo, job: null });
    this.fichier = path.join(userData, "journal", "parcours.json"); this.d = { v: 1, l: {}, fichiers: {} };
    if (!demo) try { const d = JSON.parse(fs.readFileSync(this.fichier, "utf8")); if (d && d.v === 1) this.d = d; } catch {}
  }
  start() { if (!this.demo) setTimeout(() => this.lit().catch((e) => console.warn("[parcours]", e.message)), 60e3); }
  lit() { return (this.job = this.job || this.passe().finally(() => { this.job = null; })); }
  async passe() {
    const r = this.regles().parcours || {}, courant = jeu.journal(this.settings), dos = path.join(path.dirname(courant), "logbackups"), l = [];
    try { for (const n of await fs.promises.readdir(dos)) if (/\.log$/i.test(n)) l.push(path.join(dos, n)); } catch {}
    let lus = 0;
    for (const f of [...l, courant]) {
      const n = f === courant ? "" : path.basename(f); let st, t;
      try { st = await fs.promises.stat(f); if (this.d.fichiers[n] === st.size) continue; t = await fs.promises.readFile(f, "utf8"); } catch { continue; }
      const x = resume(t, r); this.d.fichiers[n] = st.size;
      if (x) { this.d.l[x.debut] = n ? x.o : { ...x.o, cours: !x.o.fini }; lus++; } // celui en cours est relu à chaque fois, et remplacé quand le jeu le range
      await pause(5);
    }
    if (!lus) return;
    console.log(`[parcours] ${lus} journaux résumés, ${Object.keys(this.d.l).length} en tout`);
    try { fs.mkdirSync(path.dirname(this.fichier), { recursive: true }); fs.writeFileSync(this.fichier + ".tmp", JSON.stringify(this.d)); fs.renameSync(this.fichier + ".tmp", this.fichier); } catch (e) { console.warn("[parcours]", e.message); }
  }
  async tout() {
    if (this.demo) return EXEMPLE;
    await this.lit();
    const nomme = await this.noms(), l = Object.entries(this.d.l).sort((a, b) => (a[0] < b[0] ? -1 : 1)), v = new Map(), s = new Map(), o = { ok: l.length > 0, depuis: l.length ? Date.parse(l[0][0]) : 0, n: l.length, s: 0, long: 0, brutal: 0, sauts: 0 };
    for (const k of COMPTES) o[k] = 0;
    const bateau = (c) => { const nom = nomme(c); if (!s.has(nom)) s.set(nom, { nom, n: 0, sauts: 0 }); return s.get(nom); };
    for (const [, x] of l) {
      o.s += x.s; o.long = Math.max(o.long, x.s); if (!x.fini && !x.cours) o.brutal++;
      for (const k of COMPTES) o[k] += x[k] || 0;
      const p = v.get(x.v) || { v: x.v, n: 0, s: 0 }; p.n++; p.s += x.s; v.set(x.v, p);
      for (const [c, n] of Object.entries(x.ships)) bateau(c).n += n;
      for (const [c, n] of Object.entries(x.sauts)) { bateau(c).sauts += n; o.sauts += n; }
    }
    return { ...o, versions: [...v.values()].filter((x) => x.v), vaisseaux: [...s.values()].sort((a, b) => b.n - a.n || b.sauts - a.sauts) };
  }
}
// La démo n'ouvre pas les journaux du jeu
const EXEMPLE = { ok: true, depuis: Date.UTC(2026, 2, 14, 19), n: 64, s: 512000, long: 21600, brutal: 2, sauts: 143, accepte: 96, fait: 71, objectif: 118, plan: 22, hangar: 104, lit: 9,
  versions: [{ v: "4.7", n: 12, s: 81000 }, { v: "4.8", n: 15, s: 118000 }, { v: "4.9", n: 9, s: 64000 }, { v: "4.10", n: 17, s: 139000 }, { v: "5.0", n: 11, s: 110000 }],
  vaisseaux: [{ nom: "Cutlass Black", n: 58, sauts: 49 }, { nom: "Prospector", n: 41, sauts: 37 }, { nom: "C1 Spirit", n: 27, sauts: 31 }, { nom: "Pisces C8X", n: 16, sauts: 14 }, { nom: "Vulture", n: 12, sauts: 12 }] };

module.exports = { Parcours, resume, versionDe };
