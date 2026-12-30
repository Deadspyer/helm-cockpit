// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Modèles 3D, images et fiches de FleetYards (api.fleetyards.net).
// Rien n'est livré avec Helm : l'index et les modèles sont téléchargés à la demande sur ce PC,
// puis gardés en cache dans le dossier de l'application (userData/fleetyards).
const fs = require("fs");
const path = require("path");
const { UA } = require("./outils");

const API = "https://api.fleetyards.net/v1/models";
const INDEX_TTL = 7 * 24 * 3600 * 1000; // l'index des vaisseaux est rafraîchi une fois par semaine
const INDEX_V = 4; // change quand l'index gagne des champs : l'ancien est alors repris en ligne

// Vues en couleur, droites et cadrées au plus juste : elles donnent ses couleurs au modèle 3D, qui n'en a pas
const VUES = [["dessus", "topViewColored"], ["cote", "portViewColored"], ["face", "frontViewColored"]];

// FleetYards compte par heure et par adresse : 5 000 demandes à l'API, et à part 20 000 images et fichiers (docs.fleetyards.net/api/v1/rate-limits)
const budget = (url) => (/^https:\/\/api\.fleetyards\.net\/v1\//.test(url) ? "api" : "fichiers");
// Sa réponse → l'heure à partir de laquelle on peut redemander, 0 si rien ne presse. Retry-After : des secondes, ou une date
function reprise(r, t = Date.now()) {
  const trop = r.status === 429, a = trop ? r.headers.get("retry-after") : null, fin = Date.parse(r.headers.get("x-ratelimit-reset") || "");
  if (!trop && r.headers.get("x-ratelimit-remaining") !== "0") return 0;
  const h = a && Number.isFinite(Number(a)) ? t + Number(a) * 1000 : Date.parse(a || "");
  return Number.isFinite(h) ? h : Number.isFinite(fin) ? fin : trop ? t + 3600e3 : 0;
}

// "RSI_Aurora_MR" / "RSI Aurora Mk I MR" → ["rsi", "aurora", "mr"]
const tokens = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);

// Correspondance nom de classe du jeu → fiche FleetYards.
// 1) identifiant identique ; 2) sinon même constructeur et meilleur recouvrement de mots.
function match(list, className, name) {
  const cls = String(className || "").toLowerCase();
  if (!cls && !name) return null;
  const exact = list.find((m) => m.sc === cls);
  if (exact) return exact;
  // Préfixe : "aegs_hammerhead" ↔ "aegs_hammerhead_gs" (le plus proche en longueur)
  if (cls) {
    const pre = list
      .filter((m) => m.sc && (m.sc.startsWith(cls + "_") || cls.startsWith(m.sc + "_")))
      .sort((a, b) => Math.abs(a.sc.length - cls.length) - Math.abs(b.sc.length - cls.length));
    if (pre.length) return pre[0];
  }
  const ct = tokens(className);
  const maker = ct[0];
  // Le nom affiché commence par le constructeur ("Aegis Hammerhead") : ce mot n'aide pas
  const want = new Set([...ct.slice(1), ...tokens(name).slice(1)]);
  let best = null, bestScore = 0;
  for (const m of list) {
    const mt = tokens(m.sc);
    if (maker && mt[0] !== maker) continue;
    const have = new Set([...mt.slice(1), ...tokens(m.name)]);
    let common = 0;
    for (const t of want) if (have.has(t)) common++;
    // Jaccard : pénalise les fiches qui ont beaucoup de mots en plus
    const score = common / (want.size + have.size - common || 1);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return bestScore >= 0.34 ? best : null;
}

// Un vaisseau de ton hangar → sa fiche. Le nom d'abord, sans tenir compte de la marque : RSI et FleetYards ne rangent pas
// tout pareil (Khartu-Al, Fury, Razor…). Une édition spéciale prend la fiche du modèle normal.
const EN_TROP = new Set(["edition", "best", "in", "show", "with", "w", "the", "2949", "2950", "2951", "2952"]);
const sansAccent = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function matchNom(list, { code = "", nom = "", marque = "" }) {
  const noms = (s) => tokens(sansAccent(s)), entier = noms(nom).join(" "), c = String(code).toLowerCase();
  const pile = list.find((m) => noms(m.name).join(" ") === entier) || list.find((m) => m.sc && m.sc === c);
  if (pile) return pile;
  const maison = new Set(noms(marque)), want = new Set(noms(String(nom).split(/\s(?:w\/|with )/i)[0]) /* « Carrack w/C8X » : un Carrack */.filter((m) => !EN_TROP.has(m) && !maison.has(m)));
  let best = null, note = 0;
  for (const m of list) {
    const have = new Set(noms(m.name).filter((x) => !EN_TROP.has(x)));
    let commun = 0;
    for (const t of want) if (have.has(t)) commun++;
    const s = commun / (want.size + have.size - commun || 1);
    if (s > note || (s === note && best && s && m.name.length < best.name.length)) { note = s; best = m; } // à égalité, le nom le plus simple
  }
  return note >= 0.3 ? best : match(list, code, `${marque} ${nom}`);
}

class FleetYards {
  constructor(cfg, userData) {
    this.enabled = !cfg || cfg.enabled !== false;
    this.quality = cfg && cfg.quality === "full" ? "full" : "lite";
    this.dir = path.join(userData, "fleetyards");
    this.modelsDir = path.join(this.dir, "models");
    this.vuesDir = path.join(this.dir, "vues");
    fs.mkdirSync(this.modelsDir, { recursive: true });
    this.list = null;
    this.loading = null;
    this.downloads = new Map();
    this.reprise = { api: 0, fichiers: 0 };
  }

  // Budget fini : plus aucune demande avant l'heure donnée par FleetYards
  patiente(b) { const ms = this.reprise[b] - Date.now(); if (ms > 0) throw new Error(`FleetYards demande d'attendre encore ${Math.ceil(ms / 60000)} min`); }
  async va(url, entetes = {}) {
    const b = budget(url); this.patiente(b);
    const r = await fetch(url, { headers: { "User-Agent": UA, ...entetes }, redirect: "follow" });
    this.reprise[b] = Math.max(this.reprise[b], reprise(r));
    if (r.status === 429) this.patiente(b);
    return r;
  }
  async get(url) {
    const r = await this.va(url, { Accept: "application/json" });
    if (!r.ok) throw new Error(`FleetYards ${r.status}`);
    return r;
  }

  // Date de la liste gardée, et liste reprise tout de suite (services/donnees.js). Sans réseau, l'ancienne reste
  date() { try { return fs.statSync(path.join(this.dir, "index.json")).mtimeMs; } catch { return 0; } }
  async refais() { const avant = this.date(); this.list = null; this.force = true; try { await this.index(); } finally { this.force = false; } if (this.date() === avant) { this.patiente("api"); throw new Error("FleetYards ne répond pas"); } }
  // Index réduit : slug, identifiant du jeu, nom, liens des modèles
  async index() {
    if (this.list) return this.list;
    if (this.loading) return this.loading;
    const file = path.join(this.dir, "index.json");
    this.loading = (async () => {
      let cached = null;
      try { cached = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
      if (cached && cached.v === INDEX_V && !this.force && Date.now() - cached.at < INDEX_TTL) return cached.list;
      try {
        const list = [];
        for (let page = 1; page <= 10; page++) {
          const j = await (await this.get(`${API}?perPage=240&page=${page}`)).json();
          for (const m of j.items || []) {
            const md = m.media || {}, vue = md.angledViewColored || md.angledView || md.storeImage, t = m.metrics || {};
            list.push({
              slug: m.slug, sc: String(m.scIdentifier || "").toLowerCase(), name: m.name,
              maker: m.manufacturer && m.manufacturer.name,
              lite: md.holoLite && { url: md.holoLite.url, size: md.holoLite.size },
              full: md.holo && { url: md.holo.url, size: md.holo.size },
              vue: vue && vue.smallUrl, coul: VUES.every(([, k]) => md[k]) ? VUES.map(([, k]) => md[k].largeUrl || md[k].url) : null, usd: m.pledgePrice || null, auec: m.price || null, jeu: !!m.inGame || m.productionStatus === "flight-ready",
              prets: (m.loaners || []).map((l) => l.slug), dim: [t.length || 0, t.beam || 0, t.height || 0], scu: t.cargo || 0, scuMax: Math.max(t.cargo || 0, t.maxCargo || 0) /* avec ses modules */, equipage: (m.crew && m.crew.label) || "", sol: !!t.isGroundVehicle,
            });
          }
          const p = j.meta && j.meta.pagination;
          if (!p || page >= p.totalPages) break;
        }
        fs.writeFileSync(file, JSON.stringify({ v: INDEX_V, at: Date.now(), list }));
        return list;
      } catch (e) {
        if (cached) return cached.list; // hors ligne : on garde l'ancien index
        throw e;
      }
    })();
    try { this.list = await this.loading; return this.list; } finally { this.loading = null; }
  }

  file(slug) {
    return path.join(this.modelsDir, `${slug}-${this.quality}.glb`);
  }

  async download(entry) {
    const f = this.file(entry.slug);
    if (fs.existsSync(f)) return f;
    if (this.downloads.has(f)) return this.downloads.get(f);
    const src = this.quality === "full" ? entry.full || entry.lite : entry.lite || entry.full;
    if (!src) throw new Error("pas de modèle 3D pour ce vaisseau");
    const job = (async () => {
      const r = await this.va(src.url);
      if (!r.ok) throw new Error(`téléchargement ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.toString("ascii", 0, 4) !== "glTF") throw new Error("fichier reçu invalide");
      fs.writeFileSync(f + ".part", buf);
      fs.renameSync(f + ".part", f);
      return f;
    })();
    this.downloads.set(f, job);
    try { return await job; } finally { this.downloads.delete(f); }
  }

  // Modèle du véhicule piloté : { ok, slug, name, url (helm://models/…) } ou { ok:false, reason }
  async model(className, name) {
    if (!this.enabled) return { ok: false, reason: "désactivé" };
    try {
      const entry = match(await this.index(), className, name);
      if (!entry) return { ok: false, reason: "vaisseau introuvable sur FleetYards" };
      const f = await this.download(entry);
      return {
        ok: true, slug: entry.slug, name: entry.name, maker: entry.maker,
        url: `helm://models/${path.basename(f)}`, couleurs: !!entry.coul,
      };
    } catch (e) {
      return { ok: false, reason: e.message };
    }
  }

  // ---------------------------------------------------------------- hangar
  async fiches() { if (!this.enabled) throw new Error("fiches coupées dans les réglages (Modèles holographiques)"); return this.index(); }
  trouve(list, v) { return matchNom(list, v); }
  // Le vaisseau que tu pilotes, comme le jeu le nomme (« Anvil Arrow »), avec son nom de classe quand on l'a → sa fiche
  pilote(list, code, nom) { return (code && match(list, code, nom)) || matchNom(list, { nom, marque: String(nom || "").split(" ").length > 1 ? String(nom).split(" ")[0] : "" }); }
  fiche(m) { return m ? { slug: m.slug, nom: m.name, marque: m.maker, usd: m.usd || null, auec: m.auec || null, jeu: !!m.jeu, prets: m.prets || [], dim: m.dim || null, scu: m.scu || 0, scuMax: m.scuMax || m.scu || 0, equipage: m.equipage || "", sol: !!m.sol, modele: ((this.quality === "full" ? m.full || m.lite : m.lite || m.full) || {}).size || 0 } : null; }
  async modele(slug) {
    try {
      const e = (await this.fiches()).find((m) => m.slug === slug);
      return e ? { ok: true, slug, url: `helm://models/${path.basename(await this.download(e))}`, couleurs: !!e.coul } : { ok: false, reason: "fiche introuvable" };
    } catch (e) { return { ok: false, reason: e.message }; }
  }
  // Image d'un vaisseau (helm://vues/<slug>.webp, ou <slug>.dessus.webp, .cote, .face) : prise en ligne la première fois, puis gardée
  async vue(name) {
    const [, slug, cote] = /^([a-z0-9-]+)(?:\.(dessus|cote|face))?\.webp$/.exec(name) || [], f = slug && path.join(this.vuesDir, path.basename(name));
    if (!f) return null;
    if (fs.existsSync(f)) return f;
    const m = (await this.fiches()).find((x) => x.slug === slug);
    const url = m && (cote ? m.coul && m.coul[VUES.findIndex(([n]) => n === cote)] : m.vue);
    if (!url) return null;
    if (!this.downloads.has(f)) this.downloads.set(f, this.get(url).then(async (r) => {
      const b = Buffer.from(await r.arrayBuffer());
      if (b.toString("ascii", 8, 12) !== "WEBP") throw new Error("image reçue invalide");
      fs.mkdirSync(this.vuesDir, { recursive: true }); fs.writeFileSync(f + ".part", b); fs.renameSync(f + ".part", f);
    }).finally(() => this.downloads.delete(f)));
    await this.downloads.get(f);
    return f;
  }

  // Chemin local d'un fichier servi par helm://models/ (jamais en dehors du cache)
  resolveModel(name) {
    const base = path.basename(decodeURIComponent(name));
    if (!/^[a-z0-9-]+\.glb$/i.test(base)) return null;
    const f = path.join(this.modelsDir, base);
    return fs.existsSync(f) ? f : null;
  }
}

module.exports = { FleetYards, match, matchNom };
