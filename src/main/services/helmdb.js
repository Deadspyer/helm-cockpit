// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Base de données de Helm (SQLite, sur ce PC seulement) : une table par usage, jamais une table fourre-tout.
//   settings   : réglages de l'application, une ligne par rubrique (game, power, binds…)
//   secrets    : passphrase et jetons, chiffrés par Windows (DPAPI) ; jamais envoyés à la page
//   ui_memory  : petite mémoire de l'interface (onglets choisis, réglages d'énergie par vaisseau…)
//   pupitre    : ancienne disposition du pupitre (gardée, plus utilisée)
//   iris_memory: mémoire d'Iris sur 4 jours (démarrages, connexions, vols, conversations, demandes)
//   iris_questions / iris_answers : ses questions (oui, non, peut-être…) et ses réactions ; une réponse
//                peut mener à une question de suite, qui a ses propres réponses, et ainsi de suite
//   iris_souvenirs: ses souvenirs marquants, gardés pour toujours (crashs, morts, disputes, réconciliations…)
//   iris_profil  : ce qu'elle sait de toi, gardé pour toujours (tes réponses à ses questions)
//   voice_phrases: tes phrases à toi pour donner un ordre à Iris (Réglages › Iris › Mes phrases)
//   discord_potes: fiches des équipiers du vocal (pseudo, surnom, vannes), écrites par toi, effaçables
//   discord_faits: petites choses qu'Iris retient sur eux, effaçables une par une
//   flight_logs  : journaux de vol, un par vol, gardés pour toujours (~1 Ko chacun)
//   refinery_jobs: travaux de raffinerie suivis (lus à l'écran du terminal ou notés à la main)
//   map_markers  : tes repères de l'écran CARTE (un point au sol, ou dans l'espace : x, y, z)
// Le stock reste dans la base de Cargo Stock (ses propres tables : ressources, lieux, stocks…).
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const IRIS_DAYS = 4;
const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  section    TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS secrets (
  name       TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ui_memory (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS pupitre (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS iris_memory (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      INTEGER NOT NULL,
  kind    TEXT NOT NULL,      -- talk (conversation), event (jeu), session (démarrage, connexion), flight (décollage, saut…)
  role    TEXT,               -- talk : user ou assistant
  content TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS iris_memory_at ON iris_memory (at);
CREATE TABLE IF NOT EXISTS iris_questions (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  after_answer   INTEGER REFERENCES iris_answers (id) ON DELETE CASCADE, -- vide : question de départ ; sinon suite de cette réponse
  theme          TEXT,
  text           TEXT NOT NULL,     -- ton élégant (et ton par défaut)
  text_piquante  TEXT,
  text_militaire TEXT,
  source         TEXT NOT NULL DEFAULT 'helm', -- helm : fournie avec Helm ; perso : ajoutée par toi
  asked_at       INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS iris_questions_after ON iris_questions (after_answer);
CREATE TABLE IF NOT EXISTS iris_answers (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id     INTEGER NOT NULL REFERENCES iris_questions (id) ON DELETE CASCADE,
  position        INTEGER NOT NULL,
  label           TEXT NOT NULL,    -- bouton à l'écran (Oui, Non, Peut-être…)
  words           TEXT NOT NULL,    -- JSON : ce que tu peux dire pour cette réponse
  reply           TEXT,             -- sa réaction (vide + unsure : une réaction « indécis » au hasard)
  reply_piquante  TEXT,
  reply_militaire TEXT,
  mood            INTEGER NOT NULL DEFAULT 0,
  unsure          INTEGER NOT NULL DEFAULT 0,
  chatter         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS iris_answers_q ON iris_answers (question_id);
CREATE TABLE IF NOT EXISTS iris_souvenirs (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  at             INTEGER NOT NULL,
  kind           TEXT NOT NULL,     -- crash, mort, atterrissage, dispute, reconciliation…
  content        TEXT NOT NULL,
  place          TEXT,
  ship           TEXT,
  recalled_at    INTEGER NOT NULL DEFAULT 0,  -- dernière fois qu'elle t'en a reparlé
  times_recalled INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS iris_souvenirs_kind ON iris_souvenirs (kind, at);
CREATE TABLE IF NOT EXISTS iris_profil (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS voice_phrases (
  id         INTEGER PRIMARY KEY,
  phrase     TEXT NOT NULL UNIQUE COLLATE NOCASE,
  action     TEXT NOT NULL,         -- identifiant d'un ordre de la liste fermée (ui/data/ordres.js)
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS discord_potes (
  id         TEXT PRIMARY KEY,      -- identifiant Discord
  pseudo     TEXT NOT NULL,
  surnom     TEXT,
  vannes     TEXT,                  -- JSON : une vanne par élément
  vu_at      INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS discord_faits (
  id         INTEGER PRIMARY KEY,
  pote       TEXT NOT NULL REFERENCES discord_potes(id) ON DELETE CASCADE,
  fait       TEXT NOT NULL,
  at         INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS discord_faits_pote ON discord_faits (pote, at);
CREATE TABLE IF NOT EXISTS flight_logs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at  INTEGER NOT NULL,
  ended_at    INTEGER NOT NULL,
  ship        TEXT,
  from_place  TEXT,
  to_place    TEXT,
  duration_s  INTEGER NOT NULL,
  distance_km REAL,
  max_speed   REAL,             -- m/s, hors saut quantique
  qt_jumps    INTEGER NOT NULL DEFAULT 0,
  data        TEXT,             -- JSON : lieux traversés, activités (s), impacts, stock rentré, destinations
  summary     TEXT              -- une phrase, pour toi et pour Iris
);
CREATE INDEX IF NOT EXISTS flight_logs_start ON flight_logs (started_at);
CREATE TABLE IF NOT EXISTS sessions (
  started_at INTEGER PRIMARY KEY,   -- première image en jeu (ms)
  ended_at   INTEGER NOT NULL,      -- dernière image en jeu (ms)
  data       TEXT NOT NULL          -- JSON : solde, gains, vols, activités, vaisseaux (core/session.js)
);
CREATE TABLE IF NOT EXISTS map_markers (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  body       TEXT NOT NULL,     -- planète ou lune
  lat        REAL NOT NULL,     -- degrés, nord positif
  lon        REAL NOT NULL,     -- degrés, est positif
  alt        REAL NOT NULL DEFAULT 0, -- mètres au-dessus du sol
  dist       REAL,              -- km du centre de l'astre, pour un point dans l'espace ; vide au sol
  color      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS refinery_jobs (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,         -- minerais (« Bexalite + Laranite ») ou nom donné
  place      TEXT,                  -- station de raffinerie
  work_order TEXT,                  -- numéro de commande lu au terminal
  yield_scu  REAL,                  -- rendement attendu
  method     TEXT,
  end_at     INTEGER NOT NULL,      -- fin prévue (ms)
  alert      INTEGER NOT NULL DEFAULT 1,
  said       INTEGER NOT NULL DEFAULT 0,
  src        TEXT,                  -- ocr ou main
  materials  TEXT,                  -- JSON : minerais et quantités (cSCU) lus au terminal
  created_at INTEGER NOT NULL
);
`;

class HelmDb {
  constructor(dir, file = "helm.db") {
    fs.mkdirSync(dir, { recursive: true });
    this.file = path.join(dir, file);
    this.db = new DatabaseSync(this.file);
    this.db.exec("PRAGMA journal_mode = WAL");
    this.db.exec("PRAGMA synchronous = NORMAL"); // WAL + NORMAL : sûr et beaucoup moins d'écritures disque
    this.db.exec("PRAGMA busy_timeout = 3000");
    this.db.exec("PRAGMA foreign_keys = ON"); // suites de questions supprimées avec leur réponse
    this.db.exec(SCHEMA);
    // Colonnes ajoutées après coup (bases déjà créées)
    for (const sql of ["ALTER TABLE refinery_jobs ADD COLUMN materials TEXT", ...["x", "y", "z"].map((c) => `ALTER TABLE map_markers ADD COLUMN ${c} REAL`)]) { try { this.db.exec(sql); } catch {} }
    const p = (sql) => this.db.prepare(sql);
    this.q = {
      setAll: p("SELECT section, value FROM settings"),
      setPut: p("INSERT INTO settings (section, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(section) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"),
      setDel: p("DELETE FROM settings WHERE section = ?"),
      secAll: p("SELECT name, value FROM secrets"),
      secPut: p("INSERT INTO secrets (name, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"),
      secDel: p("DELETE FROM secrets WHERE name = ?"),
      memAll: p("SELECT key, value FROM ui_memory"),
      memPut: p("INSERT INTO ui_memory (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"),
      memDel: p("DELETE FROM ui_memory WHERE key = ?"),
      irisAdd: p("INSERT INTO iris_memory (at, kind, role, content) VALUES (?, ?, ?, ?)"),
      irisSince: p("SELECT at, kind, role, content FROM iris_memory WHERE at >= ? ORDER BY at, id"),
      irisPurge: p("DELETE FROM iris_memory WHERE at < ?"),
      qAll: p("SELECT * FROM iris_questions ORDER BY id"),
      aAll: p("SELECT * FROM iris_answers ORDER BY question_id, position"),
      qAdd: p("INSERT INTO iris_questions (after_answer, theme, text, text_piquante, text_militaire, source, asked_at) VALUES (?, ?, ?, ?, ?, ?, ?)"),
      aAdd: p("INSERT INTO iris_answers (question_id, position, label, words, reply, reply_piquante, reply_militaire, mood, unsure, chatter) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"),
      qAsked: p("UPDATE iris_questions SET asked_at = ? WHERE id = ?"),
      qHelmAsked: p("SELECT text, asked_at FROM iris_questions WHERE source = 'helm' AND asked_at > 0"),
      qHelmDel: p("DELETE FROM iris_questions WHERE source = 'helm' AND after_answer IS NULL"),
      qCount: p("SELECT COUNT(*) AS n, SUM(after_answer IS NOT NULL) AS follow FROM iris_questions"),
      svAdd: p("INSERT INTO iris_souvenirs (at, kind, content, place, ship) VALUES (?, ?, ?, ?, ?)"),
      svAll: p("SELECT * FROM iris_souvenirs ORDER BY at DESC LIMIT 600"),
      svRecalled: p("UPDATE iris_souvenirs SET recalled_at = ?, times_recalled = times_recalled + 1 WHERE id = ?"),
      pfPut: p("INSERT INTO iris_profil (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"),
      pfAll: p("SELECT key, value, updated_at FROM iris_profil ORDER BY updated_at DESC"),
      phAll: p("SELECT id, phrase, action FROM voice_phrases ORDER BY created_at, id"),
      phAdd: p("INSERT INTO voice_phrases (phrase, action, created_at, updated_at) VALUES (?, ?, ?, ?)"),
      phSet: p("UPDATE voice_phrases SET phrase = ?, action = ?, updated_at = ? WHERE id = ?"),
      phDel: p("DELETE FROM voice_phrases WHERE id = ?"),
      phCount: p("SELECT COUNT(*) AS n FROM voice_phrases"),
      ptAll: p("SELECT * FROM discord_potes ORDER BY vu_at DESC LIMIT 200"),
      ptVu: p("INSERT INTO discord_potes (id, pseudo, vu_at, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET pseudo = excluded.pseudo, vu_at = excluded.vu_at"),
      ptSet: p("UPDATE discord_potes SET surnom = ?, vannes = ?, updated_at = ? WHERE id = ?"),
      ptDel: p("DELETE FROM discord_potes WHERE id = ?"),
      ftAll: p("SELECT id, pote, fait, at FROM discord_faits ORDER BY at"),
      ftAdd: p("INSERT INTO discord_faits (pote, fait, at) VALUES (?, ?, ?)"),
      ftDel: p("DELETE FROM discord_faits WHERE id = ?"),
      ftVieux: p("DELETE FROM discord_faits WHERE pote = ? AND id NOT IN (SELECT id FROM discord_faits WHERE pote = ? ORDER BY at DESC LIMIT 12)"),
      flAdd: p("INSERT INTO flight_logs (started_at, ended_at, ship, from_place, to_place, duration_s, distance_km, max_speed, qt_jumps, data, summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"),
      flRecent: p("SELECT * FROM flight_logs ORDER BY started_at DESC LIMIT ?"),
      flBetween: p("SELECT * FROM flight_logs WHERE started_at BETWEEN ? AND ? ORDER BY started_at"),
      flCount: p("SELECT COUNT(*) AS n FROM flight_logs"),
      flVaisseaux: p("SELECT ship, MAX(json_extract(data, '$.code')) AS code, COUNT(*) AS vols, SUM(duration_s) AS s, SUM(distance_km) AS km, SUM(json_extract(data, '$.end') = 'crash') AS crashs, MAX(ended_at) AS vu FROM flight_logs WHERE ship IS NOT NULL AND ship <> '' GROUP BY ship"),
      ssPut: p("INSERT INTO sessions (started_at, ended_at, data) VALUES (?, ?, ?) ON CONFLICT(started_at) DO UPDATE SET ended_at = excluded.ended_at, data = excluded.data"),
      ssRecent: p("SELECT * FROM sessions ORDER BY started_at DESC LIMIT ?"),
      ssAll: p("SELECT data FROM sessions"),
      rfAll: p("SELECT * FROM refinery_jobs ORDER BY end_at"),
      rfPut: p("INSERT INTO refinery_jobs (id, name, place, work_order, yield_scu, method, end_at, alert, said, src, created_at, materials) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, place = excluded.place, work_order = excluded.work_order, yield_scu = excluded.yield_scu, method = excluded.method, end_at = excluded.end_at, alert = excluded.alert, said = excluded.said, materials = excluded.materials"),
      rfDel: p("DELETE FROM refinery_jobs WHERE id = ?"),
      mmAll: p("SELECT * FROM map_markers ORDER BY created_at DESC"),
      mmPut: p("INSERT INTO map_markers (id, name, body, lat, lon, alt, dist, x, y, z, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, body = excluded.body, lat = excluded.lat, lon = excluded.lon, alt = excluded.alt, dist = excluded.dist, x = excluded.x, y = excluded.y, z = excluded.z, color = excluded.color, updated_at = excluded.updated_at"),
      mmDel: p("DELETE FROM map_markers WHERE id = ?"),
    };
    this.purgeIris();
  }
  tx(fn) {
    this.db.exec("BEGIN");
    try { const r = fn(); this.db.exec("COMMIT"); return r; } catch (e) { try { this.db.exec("ROLLBACK"); } catch {} throw e; }
  }

  // ---------------------------------------------------------------- réglages
  readSettings() {
    const data = {}, secrets = {};
    for (const r of this.q.setAll.all()) { try { data[r.section] = JSON.parse(r.value); } catch {} }
    for (const r of this.q.secAll.all()) secrets[r.name] = r.value;
    return { data, secrets, empty: !Object.keys(data).length };
  }
  // N'écrit que les rubriques qui ont changé depuis la dernière écriture
  writeSettings(data, secrets) {
    const now = Date.now();
    this._last = this._last || {};
    this._lastSec = this._lastSec || {};
    this.tx(() => {
      for (const [k, v] of Object.entries(data)) {
        const s = JSON.stringify(v);
        if (this._last[k] !== s) { this.q.setPut.run(k, s, now); this._last[k] = s; }
      }
      for (const k of Object.keys(this._last)) if (!(k in data)) { this.q.setDel.run(k); delete this._last[k]; }
      for (const [k, v] of Object.entries(secrets)) if (this._lastSec[k] !== v) { this.q.secPut.run(k, v, now); this._lastSec[k] = v; }
      for (const k of Object.keys(this._lastSec)) if (!(k in secrets)) { this.q.secDel.run(k); delete this._lastSec[k]; }
    });
  }
  primeSettings(data, secrets) {
    this._last = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)]));
    this._lastSec = { ...secrets };
  }

  // ---------------------------------------------------------------- mémoire de l'interface
  memAll() { const o = {}; for (const r of this.q.memAll.all()) { try { o[r.key] = JSON.parse(r.value); } catch {} } return o; }
  memSet(key, value) {
    const k = String(key).slice(0, 120);
    if (value === undefined || value === null) this.q.memDel.run(k);
    else this.q.memPut.run(k, JSON.stringify(value), Date.now());
  }
  memImport(obj) { this.tx(() => { for (const [k, v] of Object.entries(obj || {})) if (v != null) this.q.memPut.run(String(k).slice(0, 120), JSON.stringify(v), Date.now()); }); }

  // ---------------------------------------------------------------- mémoire d'Iris (4 jours)
  irisLog(kind, content, role = null, at = Date.now()) {
    if (!content) return;
    this.q.irisAdd.run(Math.round(at), String(kind).slice(0, 12), role ? String(role).slice(0, 12) : null, String(content).slice(0, 600));
  }
  irisSince(ms = IRIS_DAYS * 86400e3) { return this.q.irisSince.all(Date.now() - ms); }
  purgeIris() { try { this.q.irisPurge.run(Date.now() - IRIS_DAYS * 86400e3); } catch {} }

  // ---------------------------------------------------------------- questions d'Iris (arbre)
  // Remplace les questions fournies avec Helm (les tiennes, source « perso », ne sont jamais touchées).
  // list : [{ theme, text:{elegante,piquante,militaire}, asked, answers:[{ label, words, reply:{…}, mood, unsure, chatter, next:[question…] }] }]
  dlgSeed(list) {
    const now = Date.now();
    return this.tx(() => {
      const asked = new Map(this.q.qHelmAsked.all().map((r) => [r.text, r.asked_at]));
      this.q.qHelmDel.run();
      let nq = 0, na = 0;
      const addQ = (q, after) => {
        const t = q.text || {};
        const at = Math.max(Number(q.asked) || 0, asked.get(t.elegante) || 0);
        const id = Number(this.q.qAdd.run(after, q.theme || null, String(t.elegante || ""), t.piquante || null, t.militaire || null, "helm", at).lastInsertRowid);
        nq++;
        (q.answers || []).forEach((a, i) => {
          const r = a.reply || {};
          const aid = Number(this.q.aAdd.run(id, i, String(a.label || "?"), JSON.stringify(a.words || []), r.elegante || null, r.piquante || null, r.militaire || null, a.mood | 0, a.unsure ? 1 : 0, a.chatter | 0).lastInsertRowid);
          na++;
          for (const n of a.next || []) addQ(n, aid);
        });
      };
      for (const q of list || []) addQ(q, null);
      return { ok: true, questions: nq, answers: na, at: now };
    });
  }
  dlgAll() {
    const a = this.q.aAll.all().map((r) => { let w = []; try { w = JSON.parse(r.words); } catch {} return { ...r, words: w }; });
    return { questions: this.q.qAll.all(), answers: a };
  }
  dlgAsked(id) { this.q.qAsked.run(Date.now(), Number(id)); }
  dlgCount() { const r = this.q.qCount.get(); return { questions: r.n || 0, followUps: r.follow || 0 }; }

  // ---------------------------------------------------------------- souvenirs et profil (pour toujours)
  souvAdd(kind, content, place = null, ship = null) {
    return Number(this.q.svAdd.run(Date.now(), String(kind).slice(0, 20), String(content).slice(0, 300), place ? String(place).slice(0, 80) : null, ship ? String(ship).slice(0, 80) : null).lastInsertRowid);
  }
  souvAll() { return this.q.svAll.all(); }
  souvRecalled(id) { this.q.svRecalled.run(Date.now(), Number(id)); }
  profilSet(key, value) { this.q.pfPut.run(String(key).slice(0, 200), String(value).slice(0, 200), Date.now()); }
  profilAll() { return this.q.pfAll.all(); }

  // ---------------------------------------------------------------- tes phrases (Réglages › Iris › Mes phrases)
  phrasesAll() { return this.q.phAll.all(); }
  phrasePut({ id = 0, phrase, action } = {}) {
    const p = String(phrase || "").trim().slice(0, 80), a = String(action || "");
    if (p.length < 2 || !/^(jeu|energie|touche|helm):[\w.=]{2,60}$/.test(a)) return { ok: false, msg: "Phrase ou action invalide" };
    if (!id && this.q.phCount.get().n >= 200) return { ok: false, msg: "200 phrases, c'est le maximum" };
    const t = Date.now();
    try { if (id) this.q.phSet.run(p, a, t, Number(id)); else this.q.phAdd.run(p, a, t, t); } catch (e) { return { ok: false, msg: /UNIQUE/.test(e.message) ? "Cette phrase est déjà dans ta liste" : e.message }; }
    return { ok: true };
  }
  phraseDel(id) { this.q.phDel.run(Number(id)); return { ok: true }; }

  // ---------------------------------------------------------------- équipiers du vocal Discord
  potesAll() {
    const f = this.q.ftAll.all();
    return this.q.ptAll.all().map((p) => { let v = []; try { v = JSON.parse(p.vannes || "[]"); } catch {} return { id: p.id, pseudo: p.pseudo, surnom: p.surnom || "", vannes: v, vu: p.vu_at, faits: f.filter((x) => x.pote === p.id).map((x) => ({ id: x.id, fait: x.fait })) }; });
  }
  poteVu(id, pseudo) { const t = Date.now(); this.q.ptVu.run(String(id).slice(0, 40), String(pseudo || "?").slice(0, 60), t, t); }
  poteSet(id, { surnom = "", vannes = [] } = {}) {
    const v = (Array.isArray(vannes) ? vannes : []).map((x) => String(x).trim().slice(0, 160)).filter(Boolean).slice(0, 20);
    this.q.ptSet.run(String(surnom || "").trim().slice(0, 40) || null, JSON.stringify(v), Date.now(), String(id));
    return { ok: true };
  }
  poteDel(id) { this.q.ptDel.run(String(id)); return { ok: true }; }
  faitAdd(pote, fait) { const t = String(fait || "").trim().slice(0, 160); if (t.length < 4) return { ok: false }; this.q.ftAdd.run(String(pote), t, Date.now()); this.q.ftVieux.run(String(pote), String(pote)); return { ok: true }; }
  faitDel(id) { this.q.ftDel.run(Number(id)); return { ok: true }; }

  // ---------------------------------------------------------------- journaux de vol (pour toujours)
  flAdd(r) {
    return Number(this.q.flAdd.run(Math.round(r.started_at), Math.round(r.ended_at), r.ship || null, r.from_place || null, r.to_place || null, Math.round(r.duration_s) | 0,
      r.distance_km != null ? Math.round(r.distance_km * 10) / 10 : null, r.max_speed != null ? Math.round(r.max_speed) : null, r.qt_jumps | 0, JSON.stringify(r.data || {}).slice(0, 4000), String(r.summary || "").slice(0, 600)).lastInsertRowid);
  }
  flLogs(rows) { return rows.map((r) => { let d = {}; try { d = JSON.parse(r.data || "{}"); } catch {} return { ...r, data: d }; }); }
  // Pour Iris : derniers vols, les 7 derniers jours, et la même période l'an dernier (± 7 jours)
  flContext() {
    const now = Date.now(), D = 864e5;
    return {
      count: this.q.flCount.get().n,
      recent: this.flLogs(this.q.flRecent.all(5)),
      week: this.flLogs(this.q.flBetween.all(now - 7 * D, now)),
      yearAgo: this.flLogs(this.q.flBetween.all(now - 372 * D, now - 358 * D)),
    };
  }

  flVaisseaux() { return this.q.flVaisseaux.all(); }

  // ---------------------------------------------------------------- sessions de jeu (pour toujours)
  ssPut(s) {
    const { started_at: a, ended_at: b, ...d } = s || {}, t = JSON.stringify(d);
    if (!(a > 0) || !(b >= a) || t.length > 60000) return { ok: false, msg: "session illisible" };
    this.q.ssPut.run(Math.round(a), Math.round(b), t);
    return { ok: true };
  }
  ssListe(n = 40) { return this.q.ssRecent.all(Math.max(1, Math.min(200, n | 0))).map((r) => { let d = {}; try { d = JSON.parse(r.data); } catch {} return { ...d, started_at: r.started_at, ended_at: r.ended_at }; }); }
  // Les vols d'une session, du premier au dernier
  ssVols(a, b) { return this.flLogs(this.q.flBetween.all(Math.round(a) - 1000, Math.round(b) + 1000)); }
  // aUEC gagnés avec chaque vaisseau, toutes sessions confondues → [[nom, { gagne, code }]]
  ssGains() {
    const m = new Map();
    for (const r of this.q.ssAll.all()) { let d = {}; try { d = JSON.parse(r.data); } catch {} for (const [n, v] of Object.entries(d.ships || {})) { const o = m.get(n) || { gagne: 0, code: "" }; o.gagne += Number(v.gagne) || 0; o.code = v.code || o.code; m.set(n, o); } }
    return [...m];
  }

  // ---------------------------------------------------------------- travaux de raffinerie
  rfAll() { return this.q.rfAll.all().map((r) => { let m = []; try { m = JSON.parse(r.materials || "[]"); } catch {} return { ...r, alert: !!r.alert, said: !!r.said, materials: m }; }); }
  rfPut(j) {
    this.q.rfPut.run(String(j.id), String(j.name || "Travail").slice(0, 80), j.place || null, j.work_order || null, j.yield_scu != null ? Number(j.yield_scu) : null, j.method || null,
      Math.round(Number(j.end_at) || Date.now()), j.alert === false ? 0 : 1, j.said ? 1 : 0, j.src || null, Math.round(Number(j.created_at) || Date.now()),
      Array.isArray(j.materials) && j.materials.length ? JSON.stringify(j.materials.slice(0, 12)) : null);
  }
  rfDel(id) { this.q.rfDel.run(String(id)); }

  // ------------------------------------------------------------------ repères de la carte
  mmAll() { return this.q.mmAll.all().map((r) => ({ id: r.id, n: r.name, p: r.body, lat: r.lat, lon: r.lon, alt: r.alt, dist: r.dist, xyz: r.x == null ? null : [r.x, r.y, r.z], c: r.color, at: r.created_at })); }
  // Un repère incomplet ou hors de la planète n'entre pas. xyz : sa place exacte dans l'espace, en mètres depuis l'étoile
  mmPut(r) {
    const n = String((r && r.n) || "").trim().slice(0, 60), p = String((r && r.p) || "").slice(0, 40), [lat, lon, alt, dist] = [r.lat, r.lon, r.alt || 0, r.dist == null ? null : r.dist].map((v) => (v === null ? null : Number(v)));
    const [x, y, z] = Array.isArray(r.xyz) && r.xyz.length === 3 && r.xyz.every((v) => Number.isFinite(v) && Math.abs(v) < 1e14) ? r.xyz : [null, null, null];
    if (!n || !p || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180) || !Number.isFinite(alt) || (dist !== null && !(dist > 0))) return false;
    this.q.mmPut.run(String(r.id).slice(0, 40), n, p, lat, lon, alt, dist, x, y, z, /^#[0-9a-f]{6}$/i.test(r.c) ? r.c : "#5eead4", Number(r.at) || Date.now(), Date.now());
    return true;
  }
  mmDel(id) { this.q.mmDel.run(String(id)); }

  close() { try { this.db.close(); } catch {} }
}

module.exports = { HelmDb, IRIS_DAYS };
