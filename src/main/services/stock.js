// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Gestion du stock : moteur de Cargo Stock (db.js, SQLite) utilisé directement.
//  - source "cargostock" : la base de l'application Cargo Stock (%LOCALAPPDATA%\CargoStock\data),
//    partagée : ce que tu changes ici se voit dans Cargo Stock (téléphone compris) et inversement
//  - source "helm" : une base propre à Helm (<données>\stock)
//  - source "auto" : partagée tant que Cargo Stock est installé. Désinstallé, sa base est copiée une fois chez Helm, qui garde
//    ensuite la sienne. L'originale n'est jamais modifiée ni supprimée
//  - démo : base temporaire remplie d'exemples (la vraie base n'est jamais ouverte)
// Le moteur vient de Cargo Stock s'il est installé (même version que l'application), sinon de la
// copie livrée avec Helm (vendor/cargo-db.mjs).
const langue = require("../langue");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const { EventEmitter } = require("events");
const { DatabaseSync } = require("node:sqlite");
const { nativeImage } = require("electron");
const { Marchandises } = require("./marchandises");

const LOCAL = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
const CS_DATA = path.join(LOCAL, "CargoStock", "data");
const CS_APPS = [path.join(process.env.ProgramFiles || "C:\\Program Files", "Cargo Stock")];
const VENDOR = path.join(__dirname, "..", "vendor", "cargo-db.mjs");
const BASE = "cargo-stock.db", REPRISE = "reprise.json"; // REPRISE : la copie a été faite, et quand

const DEMO_LOT = [
  ["Quantainium", "Orison", 974, 24, "minerai_precieux", "ville"],
  ["Quantainium", "Seraphim Station", 762, 12, "minerai_precieux", "station"],
  ["Agricium", "Orison", 852, 18, "minerai_precieux", "ville"],
  ["Laranite", "Seraphim Station", 698, 31, "minerai_precieux", "station"],
  ["Tungsten", "Area18", 530, 46, "metaux", "ville"],
  ["Iron", "Area18", 1000, 10, "metaux", "ville"],
  ["Aluminum", "Cutlass Black", 511, 8, "metaux", "vaisseau"],
  ["Copper", "Area18", 359, 22, "metaux", "ville"],
  ["Medical Supplies", "Cutlass Black", 1000, 4, "consommables", "vaisseau"],
  ["Hydrogen", "Seraphim Station", 1000, 15, "carburant", "station"],
  ["Distilled Spirits", "Orison", 1000, 6.5, "organique", "ville"],
  ["Processed Food", "Cutlass Black", 1000, 2, "agricole", "vaisseau"],
  ["Construction Materials", "Area18", 820, 64, "construction", "ville"],
  ["Scrap", "Cutlass Black", 450, 3.25, "divers", "vaisseau"],
];

class StockService extends EventEmitter {
  constructor({ settings, userData, demo = false, copie = false }) {
    super();
    this.copie = copie; // seul le Helm installé copie : lancé depuis les sources, il laisse la base où elle est
    this.settings = settings;
    this.userData = userData;
    this.demo = demo;
    this.db = null;
    this.error = null;
    this.opening = null;
    this.gen = 0;
    this.imgDir = path.join(userData, "stock-images");
    this.jeu = new Marchandises(userData); // toutes les ressources du jeu
  }

  engineFile() {
    for (const d of CS_APPS) { const f = path.join(d, "db.js"); if (fs.existsSync(f)) return { file: f, from: "Cargo Stock installé" }; }
    return { file: VENDOR, from: "copie livrée avec Helm" };
  }

  dataDir() {
    if (this.demo) return path.join(os.tmpdir(), "helm-demo-cargostock");
    const src = this.settings.get("stock.source"), chez = path.join(this.userData, "stock"), a = (...f) => fs.existsSync(path.join(...f));
    if (src === "helm") return chez;
    if (src === "cargostock") return CS_DATA;
    if ((a(chez, REPRISE) && a(chez, BASE)) || !a(CS_DATA, BASE)) return chez;
    if (!this.copie || CS_APPS.some((d) => a(d, "db.js"))) return CS_DATA;
    return this.reprends(chez) ? chez : CS_DATA;
  }

  // Copie la base de Cargo Stock dans le dossier de Helm. Elle ne sert que si elle est entière : même nombre de lignes partout.
  // Au moindre doute, rien ne change et le prochain lancement réessaie
  reprends(chez) {
    const vers = path.join(chez, BASE), neuf = vers + ".neuf", ouvertes = [];
    const ouvre = (f) => { const db = new DatabaseSync(f, { readOnly: true }); ouvertes.push(db); db.exec("PRAGMA busy_timeout = 5000"); return db; };
    const lignes = (db) => Object.fromEntries(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((t) => [t.name, db.prepare(`SELECT COUNT(*) AS n FROM "${t.name}"`).get().n]));
    try {
      fs.mkdirSync(chez, { recursive: true });
      fs.rmSync(neuf, { force: true });
      const de = ouvre(path.join(CS_DATA, BASE));
      de.prepare("VACUUM INTO ?").run(neuf);
      const la = ouvre(neuf), n = lignes(de);
      if (la.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" || JSON.stringify(lignes(la)) !== JSON.stringify(n)) throw new Error("copie incomplète");
      while (ouvertes.length) ouvertes.pop().close();
      // Une base de Helm restée là d'avant : gardée à côté, jamais écrasée
      const avant = `avant-${Date.now()}-`;
      for (const s of ["", "-wal", "-shm"]) if (fs.existsSync(vers + s)) fs.renameSync(vers + s, path.join(chez, avant + BASE + s));
      fs.renameSync(neuf, vers);
      fs.writeFileSync(path.join(chez, REPRISE), JSON.stringify({ le: new Date().toISOString(), lignes: n }));
      console.log(`[stock] base de Cargo Stock copiée chez Helm : ${n.stocks} lignes de stock, ${n.historique} d'historique`);
      return true;
    } catch (e) {
      console.warn("[stock] copie de la base de Cargo Stock :", e.message);
      return false;
    } finally {
      for (const db of ouvertes) try { db.close(); } catch {}
      try { fs.rmSync(neuf, { force: true }); } catch {}
    }
  }

  open() {
    // Ouverture ratée (base occupée, disque absent) : pas retenue, la prochaine demande réessaie
    if (!this.opening) { const o = this.opening = this._open().then(() => { if (!this.db && this.opening === o) this.opening = null; }); }
    return this.opening;
  }

  async _open() {
    try {
      const dir = this.dataDir();
      if (this.demo) fs.rmSync(dir, { recursive: true, force: true });
      process.env.CARGO_DATA_DIR = dir; // lu par db.js à l'import
      const eng = this.engineFile();
      // ?g=N : nouvelle instance du module à chaque changement de base
      this.db = await import(pathToFileURL(eng.file).href + "?g=" + ++this.gen);
      this.engine = eng.from;
      this.dir = dir;
      if (this.demo) {
        this.db.applyLot("add", DEMO_LOT.map(([nom, lieu, qualite, qte, cr, cl]) => ({ nom, lieu, qualite, unite: "scu", qte, categorie_ressource: cr, categorie_lieu: cl })));
        const r = this.db.listStock().ressources.find((x) => x.nom === "Quantainium");
        if (r) this.db.createReservation({ nom: "Quantainium", lieu: "Orison", qualite: 974, unite: "scu", qte: 6, label: "Vente TDD" });
      }
      this.watch();
      this.error = null;
    } catch (e) {
      this.db = null;
      this.error = e.message;
      console.warn("[stock]", e.message);
    }
  }

  // Cargo Stock (ou le téléphone) a modifié la base : la page se met à jour
  watch() {
    if (this.watched) fs.unwatchFile(this.watched);
    this.watched = path.join(this.dir, BASE + "-wal");
    let last = 0;
    fs.watchFile(this.watched, { interval: 1500 }, (cur) => {
      if (cur.mtimeMs !== last && Date.now() - (this.selfWriteAt || 0) > 1200) this.emit("changed", "externe");
      last = cur.mtimeMs;
    });
  }

  async reopen() {
    try { if (this.db) this.db.closeDb(); } catch {}
    this.db = null;
    this.opening = null;
    await this.open();
    this.emit("changed", "source");
    return this.info();
  }

  async info() {
    await this.open();
    return {
      ok: !!this.db, error: this.error, demo: this.demo, engine: this.engine, dir: this.dir,
      file: this.db ? this.db.dbFilePath() : null, shared: this.dir === CS_DATA,
      cargoStockData: fs.existsSync(path.join(CS_DATA, BASE)), source: this.settings.get("stock.source"),
    };
  }

  // Appel protégé : les erreurs métier de Cargo Stock (stock insuffisant…) reviennent en clair
  async call(fn, write = false) {
    await this.open();
    if (!this.db) return { error: this.error || "Base de stock indisponible" };
    try {
      const r = fn(this.db);
      if (write) { this.selfWriteAt = Date.now(); setTimeout(() => this.emit("changed", "helm"), 10); }
      return r;
    } catch (e) {
      return { error: langue.donnees(e.message) };
    }
  }

  all() {
    if (!this.demo) this.jeu.rafraichis().then((neuf) => { if (neuf) this.emit("changed", "jeu"); });
    return this.call((db) => {
      const s = db.listStock();
      return { ressources: s.ressources, catalogue: this.jeu.complete(s.catalogue, s.categories.ressources), lieux: s.lieux, lieuxDetail: s.lieuxDetail, categories: langue.donnees(s.categories), reservations: db.listReservations() };
    });
  }

  historique(n) { return this.call((db) => { const l = db.listHistorique(n || 200); return langue.EN ? l.map((x) => ({ ...x, action: langue.donnees(x.action), detail: String(x.detail).replace(/ligne\(s\) de stock/, "stock line(s)").replace(/ligne\(s\)/, "line(s)").replace(/ressource\(s\)/, "resource(s)").replace(/(\d),(\d)/g, "$1.$2").replace(/(\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, "$1,") })) : l; }); }
  applyLot(mode, lines) { return this.call((db) => db.applyLot(mode, lines), true); }
  update(id, cscu) { return this.call((db) => db.updateStock(id, cscu), true); }
  remove(id) { return this.call((db) => db.deleteStock(id), true); }
  inventaire(lieu, lines, cat) { return this.call((db) => db.applyInventaire(lieu, lines, cat), true); }
  transfert(src, dst, lines, cat) { return this.call((db) => db.applyTransfert(src, dst, lines, cat), true); }
  reserve(input) { return this.call((db) => db.createReservation(input), true); }
  unreserve(id) { return this.call((db) => db.deleteReservation(id), true); }
  validate(ids) { return this.call((db) => db.validateSortie(ids), true); }
  exportCsv() { return this.call((db) => db.exportCsv()); }
  importCsv(text) { return this.call((db) => db.importCsv(text), true); }

  // Images de catégories de Cargo Stock, réduites une fois puis gardées ici : elles restent si Cargo Stock est désinstallé
  images() {
    const out = {};
    const src = CS_APPS.map((d) => path.join(d, "public", "categories")).find((d) => fs.existsSync(d));
    fs.mkdirSync(this.imgDir, { recursive: true });
    for (const f of src ? fs.readdirSync(src) : []) {
      if (!/\.(jpe?g|png)$/i.test(f)) continue;
      const name = path.parse(f).name.toLowerCase().replace(/[^a-z0-9_-]/g, "");
      const dest = path.join(this.imgDir, name + ".jpg");
      if (!fs.existsSync(dest)) {
        const img = nativeImage.createFromPath(path.join(src, f));
        if (img.isEmpty()) continue;
        fs.writeFileSync(dest, img.resize({ width: 480 }).toJPEG(74));
      }
    }
    for (const f of fs.readdirSync(this.imgDir)) if (this.resolveImage(f)) out[path.parse(f).name] = `helm://stock-img/${f}`;
    return out;
  }

  resolveImage(name) {
    if (!/^[a-z0-9_-]+\.jpg$/.test(name)) return null;
    const f = path.join(this.imgDir, name);
    return fs.existsSync(f) ? f : null;
  }

  stop() { if (this.watched) fs.unwatchFile(this.watched); try { if (this.db) this.db.closeDb(); } catch {} }
}

module.exports = { StockService };
