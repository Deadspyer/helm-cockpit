// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'écran CARTE : où sont les planètes, les stations, les avant-postes (wiki Star Citizen, relu avec les autres données du jeu), et la
// vue des planètes, sortie du jeu installé sur ce PC (carte-images.js). Les mesures des astres (jour, nuit, anneaux) sont dans
// main/donnees/carte.json. Rien n'est envoyé, et les images ne quittent pas ce PC.
const fs = require("fs");
const path = require("path");
const os = require("os");
const { EventEmitter } = require("events");
const { json, commande } = require("./outils");
const S = require("./lieux-services");

const SOURCE = require("./wiki").API + "locations/positions";
const DEG = 180 / Math.PI, r3 = (x) => Math.round(x * 1000) / 1000;
const plat = (x) => ({ d: r3(Math.hypot(x.x, x.y) / 1e9), a: r3(-Math.atan2(x.y, x.x) * DEG) }); // millions de km de l'étoile, angle à l'écran
const loin = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// Les lieux du wiki (mètres, autour de l'étoile) → les systèmes, et chaque lieu au sol en latitude et longitude
// astres : { nom: { f: "stanton_2b", retourne } } (carte.json)
function range(lignes, astres) {
  const id = new Map(lignes.map((x) => [x.uuid, x])), parent = (x) => id.get(x.parent_uuid), systemes = [], lieux = [];
  const estAstre = (x) => !!x && /^(Planet|Moon)$/.test(x.type), poste = (x) => /^Manmade/.test(x.type) && !x.hidden;
  for (const e of lignes.filter((x) => x.type === "Star")) {
    const ici = lignes.filter((x) => x.system === e.system), pl = ici.filter((x) => x.type === "Planet" && !estAstre(parent(x))).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    const s = { id: e.system, n: e.name, planetes: pl.map((p) => ({ n: p.name, ...plat(p), lunes: ici.filter((m) => estAstre(m) && parent(m) === p).sort((a, b) => loin(a, p) - loin(b, p)).map((m) => ({ n: m.name, a: plat({ x: m.x - p.x, y: m.y - p.y }).a })) })), lagrange: [], sauts: [], espace: [] };
    const pris = new Set(), libres = ici.filter((x) => poste(x) && !estAstre(parent(x)));
    for (const x of ici) {
      if (x.type !== "LagrangePoint") continue;
      const m = /^([A-Z]{3})(\d?) L([1-5])$/.exec(x.name), p = m && pl.find((y) => (m[2] ? ((astres[y.name] || {}).f || "").endsWith("_" + m[2]) : y.name.slice(0, 3).toUpperCase() === m[1])); if (!p) continue;
      const st = libres.find((y) => loin(x, y) < 5e7); if (st) pris.add(st);
      s.lagrange.push({ n: x.name, p: p.name, no: Number(m[3]), ...plat(x), st: st ? st.name.replace(/^[A-Z]{3}-L\d /, "") : "" });
    }
    s.lagrange.sort((a, b) => pl.findIndex((p) => p.name === a.p) - pl.findIndex((p) => p.name === b.p) || a.no - b.no);
    for (const x of libres) {
      const g = / Gateway$/.test(x.name) && lignes.find((y) => y.type === "Star" && y.name === x.name.slice(0, -8));
      if (g) s.sauts.push({ vers: g.system, n: g.name, ...plat(x) }); else if (!pris.has(x) && !/ Gateway$/.test(x.name)) s.espace.push({ n: x.name, g: x.name === "Levski" ? "Ville" : "Station", ...plat(x) });
    }
    for (const x of ici) if (/^Asteroid/.test(x.type) && !x.hidden && parent(x) === e) s.espace.push({ n: x.name, g: /Cluster/.test(x.name) ? "Amas d'astéroïdes" : "Base d'astéroïde", ...plat(x) });
    systemes.push(s);
  }
  const sols = {};
  for (const x of lignes) {
    const p = parent(x); if (!estAstre(p) || estAstre(x) || x.hidden || /^(unknown|LagrangePoint|JumpPoint)$/.test(x.type) || /UNINITIALIZED|RSI Event/.test(x.name)) continue;
    const s = (astres[p.name] || {}).retourne ? -1 : 1, a = (x.x - p.x) * s, b = (x.y - p.y) * s, c = x.z - p.z, r = Math.hypot(a, b, c);
    lieux.push({ n: x.name, p: p.name, lat: r3(Math.asin(c / r) * DEG), lon: r3(Math.atan2(-b, -a) * DEG), r, t: x.type });
    if (x.type === "Outpost") (sols[p.name] = sols[p.name] || []).push(r);
  }
  for (const k in sols) sols[k] = sols[k].sort((a, b) => a - b)[sols[k].length >> 1];
  for (const x of lieux) {
    const f = sols[x.p] ? x.r / sols[x.p] : 1.1, haut = f >= 1.012 || !!(astres[x.p] || {}).gaz; // plus haut que le relief, ou pas de sol : en orbite
    x.g = x.t === "LandingZone" ? "Ville" : /^Asteroid/.test(x.t) ? "Amas d'astéroïdes" : haut ? (f < 1.012 ? "Plateforme" : "En orbite") : /Shelter/.test(x.n) ? "Abri" : /Security Post/.test(x.n) ? "Poste de sécurité" : /Mining/.test(x.n) ? "Mine" : "Avant-poste";
    if (haut) x.o = Math.max(1, Math.min(1.12, r3(f))); delete x.r; delete x.t;
  }
  const rang = (x) => (x.g === "Ville" ? 0 : x.g === "Amas d'astéroïdes" ? 3 : x.o ? 1 : 2);
  lieux.sort((a, b) => rang(a) - rang(b) || a.n.localeCompare(b.n));
  const villes = (s) => s.planetes.reduce((n, p) => n + lieux.filter((x) => x.g === "Ville" && x.p === p.n).length, 0);
  return { systemes: systemes.sort((a, b) => villes(b) - villes(a) || b.planetes.length - a.planetes.length), lieux };
}

class Carte extends EventEmitter {
  // jeu : () => { p4k, version } du jeu installé ; mesures : () => carte.json (donnees.js) ; fork : utilityProcess.fork
  constructor({ userData, jeu = () => ({}), mesures, fork = null, demo = false }) {
    super();
    Object.assign(this, { jeu, mesures, fork, demo });
    this.dir = path.join(userData, "carte"); this.job = null; this.pas = null; this.erreur = "";
  }
  lis(f) { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } }
  // La plus récente des deux : celle relue en ligne, ou celle livrée avec Helm
  services() { const l = [path.join(this.dir, "services.json"), path.join(__dirname, "..", "donnees", "services.json")].map((f) => this.lis(f)).filter((x) => x && x.l); return l.sort((a, b) => b.at - a.at)[0] || { at: 0, l: {} }; }
  lieux() {
    if (this.l) return this.l;
    const l = this.lis(path.join(this.dir, "lieux.json")) || this.lis(path.join(__dirname, "..", "donnees", "lieux.json")) || { systemes: [], lieux: [] }, v = this.services().l, sys = new Map(l.systemes.flatMap((s) => s.planetes.flatMap((p) => [p, ...p.lunes].map((x) => [x.n, s.id]))));
    // sv : ce qu'on y trouve, une lettre par service (lieux-services.js)
    const note = (x, s, n) => { const r = S.de(v, s, n); if (r) x.sv = r; }; for (const x of l.lieux) note(x, sys.get(x.p), x.n);
    for (const s of l.systemes) { for (const x of s.lagrange) if (x.st) note(x, s.id, x.st); for (const x of s.espace) note(x, s.id, x.n); for (const x of s.sauts) note(x, s.id, x.n + " Gateway"); }
    return (this.l = require("../langue").donnees(l));
  }
  images() { return (this.im = this.im || (this.demo ? null : this.lis(path.join(this.dir, "planetes.json"))) || { astres: {} }); }
  get at() { return this.lieux().at || 0; }
  get version() { return this.lieux().version || ""; }
  tout() { const m = this.mesures(), i = this.images(); return { ...this.lieux(), mesures: m, images: i.astres, taille: [i.l || 1080, i.h || 540], etat: this.etat() }; }
  etat() { return { encours: this.pas, images: Object.keys(this.images().astres).length, erreur: this.erreur }; }
  fichier(nom) { return !this.demo && /^[a-z]+_\d[a-z]?\.bin$/.test(nom) ? path.join(this.dir, nom) : null; }

  // Les lieux, relus quand le wiki change de version (donnees.js)
  async refais(version) {
    const r = await json(SOURCE, { delai: 60000 }), l = range(r.data || r, this.mesures().astres);
    if (l.systemes.length < 3 || l.lieux.length < 200) throw new Error("liste incomplète");
    fs.mkdirSync(this.dir, { recursive: true });
    const f = path.join(this.dir, "lieux.json"); fs.writeFileSync(f + ".tmp", JSON.stringify({ version, at: Date.now(), ...l })); fs.renameSync(f + ".tmp", f);
    this.l = null; this.emit("change");
  }

  // Les services des lieux : une fois par semaine, et quand le jeu change de version (donnees.js)
  get atServices() { return this.services().at; }
  async refaisServices(version) {
    const l = await S.prends(this.services().l); fs.mkdirSync(this.dir, { recursive: true });
    const f = path.join(this.dir, "services.json"); fs.writeFileSync(f + ".tmp", JSON.stringify({ version, at: Date.now(), l })); fs.renameSync(f + ".tmp", f);
    this.l = null; this.emit("change");
  }

  // Jamais pendant que le jeu tourne : on repasse toutes les dix minutes
  start(attente = 30e3) {
    if (this.demo || this.timer) return;
    const passe = async () => { const { out } = await commande("tasklist.exe", ["/FI", "IMAGENAME eq StarCitizen.exe", "/FO", "CSV", "/NH"]).catch(() => ({ out: "" })); if (/StarCitizen\.exe/i.test(out) || !out) this.timer = setTimeout(passe, 600e3); else await this.prepare(); };
    this.timer = setTimeout(passe, attente);
  }
  // Les planètes, sorties une fois du jeu installé, puis à chaque nouvelle version. Une douzaine de secondes, à part et en priorité basse
  prepare() {
    if (this.job || this.demo || !this.fork) return this.job || Promise.resolve(false);
    const { p4k, version } = this.jeu();
    if (!p4k || !version || this.images().version === version || !fs.existsSync(p4k)) return Promise.resolve(false);
    const t = Date.now();
    this.pas = { i: 0, n: 0 }; this.erreur = "";
    this.job = new Promise((fini) => {
      const p = this.fork(path.join(__dirname, "carte-images.js"), [], { serviceName: "Helm, planètes de la carte" });
      p.once("spawn", () => { try { os.setPriority(p.pid, os.constants.priority.PRIORITY_LOW); } catch {} p.postMessage({ p4k, dossier: this.dir, version, astres: this.mesures().astres }); });
      p.on("message", (m) => { if (m.fini) { fini(m); p.kill(); } else { this.pas = m; this.emit("etat", this.etat()); } });
      p.once("exit", () => fini({ n: 0, rates: ["le processus s'est arrêté"] }));
    }).then(({ n, rates }) => {
      this.im = null; this.erreur = n ? "" : rates[0] || "aucune planète trouvée";
      console.log(`[carte] ${n} planètes sorties du jeu ${version} en ${((Date.now() - t) / 1000).toFixed(0)} s${rates.length ? " ; sans : " + rates.join(", ") : ""}`);
      return n > 0;
    }).finally(() => { this.job = this.pas = null; this.emit("etat", this.etat()); this.emit("change"); });
    return this.job;
  }
}

module.exports = { Carte, range };
