import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export class AppError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const THEMES = ["cargo", "quantum", "forge", "glacier", "verdant", "void", "nacre"];
const FORMATS = ["phone", "tablet", "pc"];
const CSCU_PER_SCU = 100;

export const RESSOURCE_CATEGORIES = [
  { id: "minerai_precieux", label: "Minerai précieux" },
  { id: "metaux", label: "Métaux" },
  { id: "agricole", label: "Agricole" },
  { id: "organique", label: "Organique" },
  { id: "electronique", label: "Électronique" },
  { id: "consommables", label: "Consommables" },
  { id: "carburant", label: "Carburant / gaz" },
  { id: "construction", label: "Construction" },
  { id: "armement", label: "Armement" },
  { id: "divers", label: "Divers" },
];

export const LIEU_CATEGORIES = [
  { id: "ville", label: "Ville" },
  { id: "station", label: "Station" },
  { id: "vaisseau", label: "Vaisseau" },
];

const RESSOURCE_CAT_IDS = new Set(RESSOURCE_CATEGORIES.map((item) => item.id));
const LIEU_CAT_IDS = new Set(LIEU_CATEGORIES.map((item) => item.id));

function dataDir() {
  if (process.env.CARGO_DATA_DIR) return process.env.CARGO_DATA_DIR;
  const base = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  return path.join(base, "CargoStock", "data");
}

const dir = dataDir();
fs.mkdirSync(dir, { recursive: true });
const dbPath = path.join(dir, "cargo-stock.db");

const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");
db.exec("PRAGMA busy_timeout = 5000");

db.exec(`
CREATE TABLE IF NOT EXISTS ressources (
  id INTEGER PRIMARY KEY,
  nom TEXT NOT NULL UNIQUE COLLATE NOCASE,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS lieux (
  id INTEGER PRIMARY KEY,
  nom TEXT NOT NULL UNIQUE COLLATE NOCASE,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS stocks (
  id INTEGER PRIMARY KEY,
  ressource_id INTEGER NOT NULL REFERENCES ressources(id),
  lieu_id INTEGER NOT NULL REFERENCES lieux(id),
  qualite INTEGER NOT NULL CHECK (qualite BETWEEN 0 AND 1000),
  quantite_cscu REAL NOT NULL CHECK (quantite_cscu >= 0),
  updated_at TEXT NOT NULL,
  UNIQUE (ressource_id, lieu_id, qualite)
);
CREATE TABLE IF NOT EXISTS preferences (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS historique (
  id INTEGER PRIMARY KEY,
  type TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY,
  ressource_id INTEGER NOT NULL REFERENCES ressources(id),
  lieu_id INTEGER NOT NULL REFERENCES lieux(id),
  qualite INTEGER NOT NULL CHECK (qualite BETWEEN 0 AND 1000),
  quantite_cscu REAL NOT NULL CHECK (quantite_cscu > 0),
  label TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reservations_lookup
  ON reservations (ressource_id, lieu_id, qualite);
`);

function ensureColumn(table, column, sqlType) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some((col) => col.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${sqlType}`);
  }
}

ensureColumn("ressources", "categorie", "TEXT");
ensureColumn("lieux", "categorie", "TEXT");

function guessRessourceCategorie(nom) {
  const n = String(nom || "").toLowerCase();
  if (/quantanium|hadanite|aphorite|dolivine|jaconium|diamond|beryl|corundum|borase|laranite/.test(n)) return "minerai_precieux";
  if (/tungsten|aluminum|aluminium|titanium|iron|steel|tin|gold|silver|scrap metal|metal/.test(n)) return "metaux";
  if (/agricium|agricultural|grain|seed|fertilizer/.test(n)) return "agricole";
  if (/livestock|distilled|waste|organic|meat|protein/.test(n)) return "organique";
  if (/copper|computer|circuit|electronic|processor|chip|board/.test(n)) return "electronique";
  if (/stim|medpen|food|water|medical|drug|antidote|hemp/.test(n)) return "consommables";
  if (/hydrogen|neon|fluorine|oxygen|gas|fuel|deuterium/.test(n)) return "carburant";
  if (/building|construction|scrap|concrete|polymer|plastic|inert/.test(n)) return "construction";
  if (/ammo|weapon|missile|grenade|armament|ballistic/.test(n)) return "armement";
  return "divers";
}

function guessLieuCategorie(nom) {
  const n = String(nom || "").toLowerCase();
  if (/cargo|c2|freelancer|cutlass|carrack|mole|prospector|ship|vaisseau|hull|caterpillar|merchantman|corsair|nomad|razor|gladius|arrow|mercury|starfarer/.test(n)) {
    return "vaisseau";
  }
  if (/station|tressler|port|olisar|grim|hex|rest|outpost|refinery|mining claim|lagrange|armitage|bae/.test(n)) {
    return "station";
  }
  if (/orison|area18|new babbage|lorville|city|ville|hangar|landing|planet|moon|microtech|hurston|arccorp|crusader/.test(n)) {
    return "ville";
  }
  return "station";
}

// Migration douce des lignes existantes sans catégorie
{
  const ressources = db.prepare("SELECT id, nom, categorie FROM ressources").all();
  const updR = db.prepare("UPDATE ressources SET categorie = ? WHERE id = ?");
  for (const row of ressources) {
    if (!RESSOURCE_CAT_IDS.has(row.categorie)) {
      updR.run(guessRessourceCategorie(row.nom), row.id);
    }
  }
  const lieux = db.prepare("SELECT id, nom, categorie FROM lieux").all();
  const updL = db.prepare("UPDATE lieux SET categorie = ? WHERE id = ?");
  for (const row of lieux) {
    if (!LIEU_CAT_IDS.has(row.categorie)) {
      updL.run(guessLieuCategorie(row.nom), row.id);
    }
  }
}

const numFmt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 4 });

function nowIso() {
  return new Date().toISOString();
}

function roundCscu(n) {
  return Math.round(Number(n) * 10000) / 10000;
}

function transaction(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try { db.exec("ROLLBACK"); } catch { /* déjà annulée */ }
    throw err;
  }
}

function cleanName(value, label) {
  if (typeof value !== "string") throw new AppError(`${label} manquant.`);
  const nom = value.trim().replace(/\s+/g, " ");
  if (!nom) throw new AppError(`${label} manquant.`);
  if (nom.length > 120) throw new AppError(`${label} trop long (120 caractères max).`);
  return nom;
}

function cleanQualite(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 1000) {
    throw new AppError("La qualité doit être un entier entre 0 et 1000.");
  }
  return n;
}

function cleanUnite(value) {
  if (value !== "scu" && value !== "cscu") throw new AppError("Unité invalide (scu ou cscu).");
  return value;
}

function cleanQte(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new AppError("La quantité doit être supérieure à 0.");
  return n;
}

function toCscu(qte, unite) {
  return roundCscu(unite === "scu" ? qte * CSCU_PER_SCU : qte);
}

function formatLogQty(cscu) {
  const scu = Math.round((cscu / CSCU_PER_SCU) * 10000) / 10000;
  return `${numFmt.format(scu)} SCU (${numFmt.format(cscu)} cSCU)`;
}

function log(type, action, detail) {
  db.prepare("INSERT INTO historique (type, action, detail, at) VALUES (?, ?, ?, ?)").run(type, action, detail, nowIso());
  db.prepare(`
    DELETE FROM historique
    WHERE id NOT IN (SELECT id FROM historique ORDER BY id DESC LIMIT 1000)
  `).run();
}

function cleanRessourceCategorie(value, { required = false } = {}) {
  if (value == null || value === "") {
    if (required) throw new AppError("Catégorie de ressource obligatoire.");
    return null;
  }
  const id = String(value).trim();
  if (!RESSOURCE_CAT_IDS.has(id)) throw new AppError("Catégorie de ressource inconnue.");
  return id;
}

function cleanLieuCategorie(value, { required = false } = {}) {
  if (value == null || value === "") {
    if (required) throw new AppError("Catégorie de lieu obligatoire.");
    return null;
  }
  const id = String(value).trim();
  if (!LIEU_CAT_IDS.has(id)) throw new AppError("Catégorie de lieu inconnue.");
  return id;
}

function getOrCreateRessource(nom, categorie = null, { allowGuess = false } = {}) {
  const existing = db.prepare("SELECT id, nom, categorie FROM ressources WHERE nom = ? COLLATE NOCASE").get(nom);
  if (existing) {
    if (categorie && existing.categorie !== categorie) {
      db.prepare("UPDATE ressources SET categorie = ? WHERE id = ?").run(categorie, existing.id);
      existing.categorie = categorie;
    }
    return existing;
  }
  let cat = cleanRessourceCategorie(categorie);
  if (!cat) {
    if (!allowGuess) throw new AppError("Catégorie de ressource obligatoire pour une nouvelle ressource.");
    cat = guessRessourceCategorie(nom);
  }
  const info = db.prepare(
    "INSERT INTO ressources (nom, created_at, categorie) VALUES (?, ?, ?)"
  ).run(nom, nowIso(), cat);
  return { id: Number(info.lastInsertRowid), nom, categorie: cat };
}

function getOrCreateLieu(nom, categorie = null, { allowGuess = false } = {}) {
  const existing = db.prepare("SELECT id, nom, categorie FROM lieux WHERE nom = ? COLLATE NOCASE").get(nom);
  if (existing) {
    if (categorie && existing.categorie !== categorie) {
      db.prepare("UPDATE lieux SET categorie = ? WHERE id = ?").run(categorie, existing.id);
      existing.categorie = categorie;
    }
    return existing;
  }
  let cat = cleanLieuCategorie(categorie);
  if (!cat) {
    if (!allowGuess) throw new AppError("Catégorie de lieu obligatoire pour un nouveau lieu.");
    cat = guessLieuCategorie(nom);
  }
  const info = db.prepare(
    "INSERT INTO lieux (nom, created_at, categorie) VALUES (?, ?, ?)"
  ).run(nom, nowIso(), cat);
  return { id: Number(info.lastInsertRowid), nom, categorie: cat };
}

function findStock(nom, lieu, qualite) {
  return db.prepare(`
    SELECT s.id, s.quantite_cscu, s.qualite,
           r.id AS ressource_id, r.nom AS ressource,
           l.id AS lieu_id, l.nom AS lieu
    FROM stocks s
    JOIN ressources r ON r.id = s.ressource_id
    JOIN lieux l ON l.id = s.lieu_id
    WHERE r.nom = ? COLLATE NOCASE AND l.nom = ? COLLATE NOCASE AND s.qualite = ?
  `).get(nom, lieu, qualite);
}

function addQty(nom, lieu, qualite, cscu, categorieRessource = null, categorieLieu = null, opts = {}) {
  const ressource = getOrCreateRessource(nom, categorieRessource, opts);
  const place = getOrCreateLieu(lieu, categorieLieu, opts);
  const existing = db.prepare(
    "SELECT id, quantite_cscu FROM stocks WHERE ressource_id = ? AND lieu_id = ? AND qualite = ?"
  ).get(ressource.id, place.id, qualite);
  if (existing) {
    db.prepare("UPDATE stocks SET quantite_cscu = ?, updated_at = ? WHERE id = ?").run(
      roundCscu(existing.quantite_cscu + cscu),
      nowIso(),
      existing.id
    );
    return;
  }
  db.prepare(
    "INSERT INTO stocks (ressource_id, lieu_id, qualite, quantite_cscu, updated_at) VALUES (?, ?, ?, ?, ?)"
  ).run(ressource.id, place.id, qualite, roundCscu(cscu), nowIso());
}

function subQty(nom, lieu, qualite, cscu) {
  const stock = findStock(nom, lieu, qualite);
  if (!stock) {
    throw new AppError(`Pas de stock « ${nom} » à ${lieu} (qualité ${qualite}).`, 409);
  }
  if (stock.quantite_cscu + 1e-9 < cscu) {
    throw new AppError(
      `Stock insuffisant pour « ${stock.ressource} » à ${stock.lieu} (qualité ${qualite}) : ${formatLogQty(stock.quantite_cscu)} disponible.`,
      409
    );
  }
  const left = roundCscu(stock.quantite_cscu - cscu);
  if (left <= 0) {
    db.prepare("DELETE FROM stocks WHERE id = ?").run(stock.id);
  } else {
    db.prepare("UPDATE stocks SET quantite_cscu = ?, updated_at = ? WHERE id = ?").run(left, nowIso(), stock.id);
  }
}

function normalizeLine(raw) {
  const nom = cleanName(raw?.nom, "Ressource");
  const lieu = raw?.lieu == null ? null : cleanName(raw.lieu, "Lieu");
  const qualite = cleanQualite(raw?.qualite);
  const unite = cleanUnite(raw?.unite);
  const qte = cleanQte(raw?.qte);
  const categorieRessource = cleanRessourceCategorie(raw?.categorie_ressource ?? raw?.categorieRessource);
  const categorieLieu = cleanLieuCategorie(raw?.categorie_lieu ?? raw?.categorieLieu);
  return {
    nom,
    lieu,
    qualite,
    unite,
    qte,
    cscu: toCscu(qte, unite),
    categorieRessource,
    categorieLieu,
  };
}

function groupLines(lines, withLieu) {
  if (!Array.isArray(lines) || lines.length === 0) throw new AppError("Aucune ligne.");
  if (lines.length > 500) throw new AppError("Lot trop long (500 lignes max).");
  const grouped = new Map();
  for (const raw of lines) {
    const line = normalizeLine(raw);
    if (withLieu && !line.lieu) throw new AppError("Lieu manquant.");
    const key = `${line.nom.toLowerCase()}|${(line.lieu || "").toLowerCase()}|${line.qualite}`;
    const prev = grouped.get(key);
    if (prev) {
      prev.cscu = roundCscu(prev.cscu + line.cscu);
      if (!prev.categorieRessource && line.categorieRessource) prev.categorieRessource = line.categorieRessource;
      if (!prev.categorieLieu && line.categorieLieu) prev.categorieLieu = line.categorieLieu;
    } else grouped.set(key, { ...line });
  }
  return [...grouped.values()];
}

function detailOf(nom, lieu, qualite, cscu) {
  const place = lieu ? ` · ${lieu}` : "";
  return `${nom}${place} · Q${qualite} · ${formatLogQty(cscu)}`;
}

export function dbFilePath() {
  return dbPath;
}

export function closeDb() {
  db.close();
}

function reservedFor(ressourceId, lieuId, qualite) {
  const row = db.prepare(`
    SELECT COALESCE(SUM(quantite_cscu), 0) AS total
    FROM reservations
    WHERE ressource_id = ? AND lieu_id = ? AND qualite = ?
  `).get(ressourceId, lieuId, qualite);
  return roundCscu(row?.total || 0);
}

function availableCscu(stock) {
  const reserved = reservedFor(stock.ressource_id, stock.lieu_id, stock.qualite);
  return roundCscu(Math.max(0, stock.quantite_cscu - reserved));
}

export function listStock() {
  const rows = db.prepare(`
    SELECT r.id AS ressource_id, r.nom AS ressource, r.categorie AS ressource_categorie,
           s.id AS stock_id, s.qualite, s.quantite_cscu,
           l.id AS lieu_id, l.nom AS lieu, l.categorie AS lieu_categorie
    FROM stocks s
    JOIN ressources r ON r.id = s.ressource_id
    JOIN lieux l ON l.id = s.lieu_id
    WHERE s.quantite_cscu > 0
    ORDER BY r.nom COLLATE NOCASE, s.qualite DESC, l.nom COLLATE NOCASE
  `).all();

  const map = new Map();
  for (const row of rows) {
    let item = map.get(row.ressource_id);
    if (!item) {
      item = {
        id: row.ressource_id,
        nom: row.ressource,
        categorie: row.ressource_categorie || "divers",
        lignes: [],
      };
      map.set(row.ressource_id, item);
    }
    const reservedCscu = reservedFor(row.ressource_id, row.lieu_id, row.qualite);
    item.lignes.push({
      id: row.stock_id,
      qualite: row.qualite,
      lieu: row.lieu,
      lieuId: row.lieu_id,
      lieuCategorie: row.lieu_categorie || "station",
      cscu: row.quantite_cscu,
      reservedCscu,
      availableCscu: roundCscu(Math.max(0, row.quantite_cscu - reservedCscu)),
    });
  }

  const ressources = [...map.values()].map((item) => {
    const totalCscu = roundCscu(item.lignes.reduce((sum, line) => sum + line.cscu, 0));
    const reservedCscu = roundCscu(item.lignes.reduce((sum, line) => sum + line.reservedCscu, 0));
    const lieux = new Set(item.lignes.map((line) => line.lieu.toLowerCase())).size;
    const qualites = new Set(item.lignes.map((line) => line.qualite)).size;
    return {
      ...item,
      totalCscu,
      reservedCscu,
      availableCscu: roundCscu(Math.max(0, totalCscu - reservedCscu)),
      lieux,
      qualites,
      nbLignes: item.lignes.length,
    };
  });

  const catalogue = db.prepare(
    "SELECT id, nom, categorie FROM ressources ORDER BY nom COLLATE NOCASE"
  ).all();
  const lieux = db.prepare(
    "SELECT id, nom, categorie FROM lieux ORDER BY nom COLLATE NOCASE"
  ).all();
  return {
    ressources,
    catalogue,
    lieux,
    lieuxDetail: listLieux().lieux,
    categories: {
      ressources: RESSOURCE_CATEGORIES,
      lieux: LIEU_CATEGORIES,
    },
  };
}

export function listLieux() {
  const rows = db.prepare(`
    SELECT l.id AS lieu_id, l.nom AS lieu, l.categorie AS lieu_categorie,
           s.id AS stock_id, s.qualite, s.quantite_cscu,
           r.id AS ressource_id, r.nom AS ressource, r.categorie AS ressource_categorie
    FROM lieux l
    JOIN stocks s ON s.lieu_id = l.id
    JOIN ressources r ON r.id = s.ressource_id
    WHERE s.quantite_cscu > 0
    ORDER BY l.nom COLLATE NOCASE, r.nom COLLATE NOCASE, s.qualite DESC
  `).all();

  const map = new Map();
  for (const row of rows) {
    let item = map.get(row.lieu_id);
    if (!item) {
      item = {
        id: row.lieu_id,
        nom: row.lieu,
        categorie: row.lieu_categorie || "station",
        lignes: [],
      };
      map.set(row.lieu_id, item);
    }
    const reservedCscu = reservedFor(row.ressource_id, row.lieu_id, row.qualite);
    item.lignes.push({
      id: row.stock_id,
      ressourceId: row.ressource_id,
      nom: row.ressource,
      categorie: row.ressource_categorie || "divers",
      qualite: row.qualite,
      cscu: row.quantite_cscu,
      reservedCscu,
      availableCscu: roundCscu(Math.max(0, row.quantite_cscu - reservedCscu)),
    });
  }

  const lieux = [...map.values()].map((item) => {
    const totalCscu = roundCscu(item.lignes.reduce((sum, line) => sum + line.cscu, 0));
    const reservedCscu = roundCscu(item.lignes.reduce((sum, line) => sum + line.reservedCscu, 0));
    const ressources = new Set(item.lignes.map((line) => line.nom.toLowerCase())).size;
    return {
      ...item,
      totalCscu,
      reservedCscu,
      availableCscu: roundCscu(Math.max(0, totalCscu - reservedCscu)),
      ressources,
      nbLignes: item.lignes.length,
    };
  });

  return { lieux };
}

export function applyLot(mode, lines) {
  if (mode !== "add" && mode !== "remove") throw new AppError("Mode invalide.");
  const grouped = groupLines(lines, true);
  return transaction(() => {
    if (mode === "remove") {
      for (const line of grouped) {
        const stock = findStock(line.nom, line.lieu, line.qualite);
        const dispo = stock ? availableCscu(stock) : 0;
        if (!stock || dispo + 1e-9 < line.cscu) {
          throw new AppError(
            `Stock disponible insuffisant pour « ${line.nom} » à ${line.lieu} (qualité ${line.qualite}) : ${formatLogQty(dispo)} libre (hors réservations). Rien n’a été modifié.`,
            409
          );
        }
      }
    }
    for (const line of grouped) {
      if (mode === "add") {
        addQty(
          line.nom,
          line.lieu,
          line.qualite,
          line.cscu,
          line.categorieRessource,
          line.categorieLieu
        );
      } else subQty(line.nom, line.lieu, line.qualite, line.cscu);
      log(
        mode === "add" ? "add" : "remove",
        mode === "add" ? "Ajout" : "Retrait",
        detailOf(line.nom, line.lieu, line.qualite, line.cscu)
      );
    }
    return { ok: true, lignes: grouped.length };
  });
}

export function updateStock(id, quantiteCscu) {
  const stockId = Number(id);
  if (!Number.isInteger(stockId) || stockId <= 0) throw new AppError("Ligne de stock introuvable.", 404);
  const qty = Number(quantiteCscu);
  if (!Number.isFinite(qty) || qty < 0) throw new AppError("Quantité invalide.");
  return transaction(() => {
    const stock = db.prepare(`
      SELECT s.id, s.quantite_cscu, s.qualite, s.ressource_id, s.lieu_id,
             r.nom AS ressource, l.nom AS lieu
      FROM stocks s
      JOIN ressources r ON r.id = s.ressource_id
      JOIN lieux l ON l.id = s.lieu_id
      WHERE s.id = ?
    `).get(stockId);
    if (!stock) throw new AppError("Ligne de stock introuvable.", 404);
    const before = stock.quantite_cscu;
    const next = roundCscu(qty);
    if (next <= 0) {
      db.prepare("DELETE FROM reservations WHERE ressource_id = ? AND lieu_id = ? AND qualite = ?")
        .run(stock.ressource_id, stock.lieu_id, stock.qualite);
      db.prepare("DELETE FROM stocks WHERE id = ?").run(stockId);
      log("remove", "Suppression", detailOf(stock.ressource, stock.lieu, stock.qualite, before));
      return { ok: true, deleted: true };
    }
    const reserved = reservedFor(stock.ressource_id, stock.lieu_id, stock.qualite);
    if (reserved > next + 1e-9) {
      db.prepare("DELETE FROM reservations WHERE ressource_id = ? AND lieu_id = ? AND qualite = ?")
        .run(stock.ressource_id, stock.lieu_id, stock.qualite);
    }
    db.prepare("UPDATE stocks SET quantite_cscu = ?, updated_at = ? WHERE id = ?").run(next, nowIso(), stockId);
    log(
      "edit",
      "Modification",
      `${stock.ressource} · ${stock.lieu} · Q${stock.qualite} · ${formatLogQty(before)} → ${formatLogQty(next)}`
    );
    return { ok: true, deleted: false };
  });
}

export function deleteStock(id) {
  const stockId = Number(id);
  if (!Number.isInteger(stockId) || stockId <= 0) throw new AppError("Ligne de stock introuvable.", 404);
  return transaction(() => {
    const stock = db.prepare(`
      SELECT s.id, s.quantite_cscu, s.qualite, s.ressource_id, s.lieu_id,
             r.nom AS ressource, l.nom AS lieu
      FROM stocks s
      JOIN ressources r ON r.id = s.ressource_id
      JOIN lieux l ON l.id = s.lieu_id
      WHERE s.id = ?
    `).get(stockId);
    if (!stock) throw new AppError("Ligne de stock introuvable.", 404);
    db.prepare("DELETE FROM reservations WHERE ressource_id = ? AND lieu_id = ? AND qualite = ?")
      .run(stock.ressource_id, stock.lieu_id, stock.qualite);
    db.prepare("DELETE FROM stocks WHERE id = ?").run(stockId);
    log("remove", "Suppression", detailOf(stock.ressource, stock.lieu, stock.qualite, stock.quantite_cscu));
    return { ok: true };
  });
}

export function applyInventaire(lieuNom, lines, categorieLieu = null) {
  const lieu = cleanName(lieuNom, "Lieu");
  const catLieu = cleanLieuCategorie(categorieLieu);
  const grouped = Array.isArray(lines) && lines.length ? groupLines(lines, false) : [];
  return transaction(() => {
    const place = getOrCreateLieu(lieu, catLieu);
    const before = db.prepare(`
      SELECT r.nom AS nom, s.qualite AS qualite, s.quantite_cscu AS cscu
      FROM stocks s JOIN ressources r ON r.id = s.ressource_id
      WHERE s.lieu_id = ?
    `).all(place.id);

    db.prepare("DELETE FROM reservations WHERE lieu_id = ?").run(place.id);
    db.prepare("DELETE FROM stocks WHERE lieu_id = ?").run(place.id);
    for (const line of grouped) {
      addQty(line.nom, place.nom, line.qualite, line.cscu, line.categorieRessource, place.categorie);
    }

    const afterKeys = new Set(grouped.map((line) => `${line.nom.toLowerCase()}|${line.qualite}`));
    let added = 0;
    let updated = 0;
    let removed = 0;
    for (const line of grouped) {
      const prev = before.find((row) => row.nom.toLowerCase() === line.nom.toLowerCase() && row.qualite === line.qualite);
      if (!prev) added += 1;
      else if (Math.abs(prev.cscu - line.cscu) > 1e-6) updated += 1;
    }
    for (const row of before) {
      if (!afterKeys.has(`${row.nom.toLowerCase()}|${row.qualite}`)) removed += 1;
    }

    log("inventaire", "Inventaire", `${place.nom} · ${grouped.length} ligne(s) · +${added} / ~${updated} / -${removed}`);
    for (const line of grouped) {
      log("inventaire", "Inv. ligne", `${place.nom} · ${detailOf(line.nom, null, line.qualite, line.cscu)}`);
    }
    return { ok: true, added, updated, removed };
  });
}

export function applyTransfert(sourceNom, destNom, lines, categorieDest = null) {
  const source = cleanName(sourceNom, "Lieu source");
  const dest = cleanName(destNom, "Lieu destination");
  if (source.toLowerCase() === dest.toLowerCase()) {
    throw new AppError("La source et la destination doivent être différentes.");
  }
  const catDest = cleanLieuCategorie(categorieDest);
  const grouped = groupLines(lines, false);
  return transaction(() => {
    for (const line of grouped) {
      const stock = findStock(line.nom, source, line.qualite);
      const dispo = stock ? availableCscu(stock) : 0;
      if (!stock || dispo + 1e-9 < line.cscu) {
        throw new AppError(
          `Stock source disponible insuffisant pour « ${line.nom} » (qualité ${line.qualite}) : ${formatLogQty(dispo)} libre (hors réservations). Rien n’a été transféré.`,
          409
        );
      }
    }
    const place = getOrCreateLieu(dest, catDest);
    for (const line of grouped) {
      subQty(line.nom, source, line.qualite, line.cscu);
      addQty(line.nom, place.nom, line.qualite, line.cscu, null, place.categorie);
    }
    log("transfert", "Transfert", `${source} → ${place.nom} · ${grouped.length} ligne(s)`);
    for (const line of grouped) {
      log("transfert", "Tr. ligne", `${line.nom} · Q${line.qualite} · ${formatLogQty(line.cscu)} · ${source} → ${place.nom}`);
    }
    return { ok: true, lignes: grouped.length };
  });
}

function parseCsv(text) {
  const src = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const headerLine = src.split("\n", 1)[0] || "";
  const sep = (headerLine.match(/;/g) || []).length >= (headerLine.match(/,/g) || []).length ? ";" : ",";
  const lines = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === sep) {
      row.push(field.trim());
      field = "";
      continue;
    }
    if (ch === "\n") {
      row.push(field.trim());
      field = "";
      if (row.some((cell) => cell !== "")) lines.push(row);
      row = [];
      continue;
    }
    field += ch;
  }
  if (field.length || row.length) {
    row.push(field.trim());
    if (row.some((cell) => cell !== "")) lines.push(row);
  }
  if (lines.length < 2) throw new AppError("CSV vide.");

  const header = lines[0].map((cell) => cell.trim().toLowerCase());
  const idx = {
    ressource: header.findIndex((h) => h.includes("ressource") || h === "nom"),
    lieu: header.findIndex((h) => h.includes("lieu")),
    qualite: header.findIndex((h) => h.includes("qualit")),
    qte: header.findIndex((h) => h.includes("cscu") || h.includes("quant")),
  };
  if (idx.ressource < 0 || idx.lieu < 0 || idx.qualite < 0 || idx.qte < 0) {
    throw new AppError("Colonnes attendues : ressource;lieu;qualite;quantite_cscu");
  }

  const grouped = new Map();
  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i];
    const nom = cleanName(cols[idx.ressource] || "", "Ressource");
    const lieu = cleanName(cols[idx.lieu] || "", "Lieu");
    const qualite = cleanQualite(cols[idx.qualite]);
    const cscu = Number(String(cols[idx.qte] ?? "").replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(cscu) || cscu < 0) throw new AppError(`Quantité invalide à la ligne ${i + 1}.`);
    if (cscu === 0) continue;
    const key = `${nom.toLowerCase()}|${lieu.toLowerCase()}|${qualite}`;
    grouped.set(key, { nom, lieu, qualite, cscu: roundCscu(cscu) });
  }
  if (!grouped.size) throw new AppError("Aucune ligne de stock dans le CSV.");
  return [...grouped.values()];
}

export function exportCsv() {
  const rows = db.prepare(`
    SELECT r.nom AS ressource, l.nom AS lieu, s.qualite AS qualite, s.quantite_cscu AS quantite_cscu
    FROM stocks s
    JOIN ressources r ON r.id = s.ressource_id
    JOIN lieux l ON l.id = s.lieu_id
    WHERE s.quantite_cscu > 0
    ORDER BY r.nom COLLATE NOCASE, l.nom COLLATE NOCASE, s.qualite DESC
  `).all();
  const cells = (value) => {
    const text = String(value);
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = ["ressource;lieu;qualite;quantite_cscu"];
  for (const row of rows) lines.push([row.ressource, row.lieu, row.qualite, row.quantite_cscu].map(cells).join(";"));
  return lines.join("\n");
}

export function importCsv(text) {
  const rows = parseCsv(text);
  return transaction(() => {
    db.exec("DELETE FROM reservations");
    db.exec("DELETE FROM stocks");
    db.exec("DELETE FROM ressources");
    db.exec("DELETE FROM lieux");
    for (const row of rows) addQty(row.nom, row.lieu, row.qualite, row.cscu, null, null, { allowGuess: true });
    log("import", "Import CSV", `${new Set(rows.map((row) => row.nom.toLowerCase())).size} ressource(s) · ${rows.length} ligne(s) de stock`);
    return { ok: true, lignes: rows.length };
  });
}

export function listReservations() {
  const rows = db.prepare(`
    SELECT rv.id, rv.quantite_cscu AS cscu, rv.qualite, rv.label, rv.created_at AS at,
           r.id AS ressource_id, r.nom AS ressource,
           l.id AS lieu_id, l.nom AS lieu
    FROM reservations rv
    JOIN ressources r ON r.id = rv.ressource_id
    JOIN lieux l ON l.id = rv.lieu_id
    ORDER BY rv.created_at DESC, rv.id DESC
  `).all();
  const totalCscu = roundCscu(rows.reduce((sum, row) => sum + row.cscu, 0));
  return {
    reservations: rows.map((row) => ({
      id: row.id,
      nom: row.ressource,
      ressourceId: row.ressource_id,
      lieu: row.lieu,
      lieuId: row.lieu_id,
      qualite: row.qualite,
      cscu: row.cscu,
      label: row.label || "",
      at: row.at,
    })),
    totalCscu,
    count: rows.length,
  };
}

export function createReservation(input = {}) {
  const nom = cleanName(input.nom, "Ressource");
  const lieu = cleanName(input.lieu, "Lieu");
  const qualite = cleanQualite(input.qualite);
  const unite = cleanUnite(input.unite || "scu");
  const cscu = toCscu(cleanQte(input.qte), unite);
  const label = typeof input.label === "string" ? input.label.trim().slice(0, 80) : "";

  return transaction(() => {
    const stock = findStock(nom, lieu, qualite);
    if (!stock) throw new AppError("Ligne de stock introuvable.", 404);
    const dispo = availableCscu(stock);
    if (dispo + 1e-9 < cscu) {
      throw new AppError(
        `Disponible insuffisant pour réserver : ${formatLogQty(dispo)} libre.`,
        409
      );
    }
    const info = db.prepare(`
      INSERT INTO reservations (ressource_id, lieu_id, qualite, quantite_cscu, label, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(stock.ressource_id, stock.lieu_id, qualite, cscu, label || null, nowIso());
    log("reservation", "Réservation", `${detailOf(stock.ressource, stock.lieu, qualite, cscu)}${label ? ` · ${label}` : ""}`);
    return { ok: true, id: Number(info.lastInsertRowid) };
  });
}

export function deleteReservation(id) {
  const reservationId = Number(id);
  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    throw new AppError("Réservation introuvable.", 404);
  }
  return transaction(() => {
    const row = db.prepare(`
      SELECT rv.id, rv.quantite_cscu, rv.qualite, r.nom AS ressource, l.nom AS lieu
      FROM reservations rv
      JOIN ressources r ON r.id = rv.ressource_id
      JOIN lieux l ON l.id = rv.lieu_id
      WHERE rv.id = ?
    `).get(reservationId);
    if (!row) throw new AppError("Réservation introuvable.", 404);
    db.prepare("DELETE FROM reservations WHERE id = ?").run(reservationId);
    log("reservation", "Libération", detailOf(row.ressource, row.lieu, row.qualite, row.quantite_cscu));
    return { ok: true };
  });
}

export function validateSortie(ids = null) {
  return transaction(() => {
    let rows;
    if (Array.isArray(ids) && ids.length) {
      const placeholders = ids.map(() => "?").join(",");
      rows = db.prepare(`
        SELECT rv.id, rv.quantite_cscu, rv.qualite, rv.ressource_id, rv.lieu_id,
               r.nom AS ressource, l.nom AS lieu
        FROM reservations rv
        JOIN ressources r ON r.id = rv.ressource_id
        JOIN lieux l ON l.id = rv.lieu_id
        WHERE rv.id IN (${placeholders})
        ORDER BY rv.id
      `).all(...ids.map(Number));
    } else {
      rows = db.prepare(`
        SELECT rv.id, rv.quantite_cscu, rv.qualite, rv.ressource_id, rv.lieu_id,
               r.nom AS ressource, l.nom AS lieu
        FROM reservations rv
        JOIN ressources r ON r.id = rv.ressource_id
        JOIN lieux l ON l.id = rv.lieu_id
        ORDER BY rv.id
      `).all();
    }
    if (!rows.length) throw new AppError("Aucune réservation à valider.");

    for (const row of rows) {
      const stock = db.prepare(`
        SELECT id, quantite_cscu FROM stocks
        WHERE ressource_id = ? AND lieu_id = ? AND qualite = ?
      `).get(row.ressource_id, row.lieu_id, row.qualite);
      if (!stock || stock.quantite_cscu + 1e-9 < row.quantite_cscu) {
        throw new AppError(
          `Stock insuffisant pour valider « ${row.ressource} » à ${row.lieu} (Q${row.qualite}).`,
          409
        );
      }
    }

    for (const row of rows) {
      subQty(row.ressource, row.lieu, row.qualite, row.quantite_cscu);
      db.prepare("DELETE FROM reservations WHERE id = ?").run(row.id);
      log("remove", "Sortie", detailOf(row.ressource, row.lieu, row.qualite, row.quantite_cscu));
    }
    log("reservation", "Validation sortie", `${rows.length} ligne(s)`);
    return { ok: true, lignes: rows.length };
  });
}

export function getPreferences() {
  const rows = db.prepare("SELECT key, value FROM preferences").all();
  const map = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  const theme = THEMES.includes(map.theme) ? map.theme : "cargo";
  const format = FORMATS.includes(map.format) ? map.format : "phone";
  return { theme, format };
}

export function setPreference(key, value) {
  if (key === "theme") {
    if (!THEMES.includes(value)) throw new AppError("Thème inconnu.");
  } else if (key === "format") {
    if (!FORMATS.includes(value)) throw new AppError("Format inconnu.");
  } else {
    throw new AppError("Préférence inconnue.");
  }
  db.prepare(`
    INSERT INTO preferences (key, value, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `).run(key, value, nowIso());
  return getPreferences();
}

export function listHistorique(limit = 200) {
  const n = Math.min(1000, Math.max(1, Number(limit) || 200));
  return db.prepare(
    "SELECT id, type, action, detail, at FROM historique ORDER BY id DESC LIMIT ?"
  ).all(n);
}
