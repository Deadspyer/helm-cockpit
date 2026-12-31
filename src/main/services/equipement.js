// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Équipement de tes vaisseaux : les emplacements de chaque vaisseau et les pièces qui y vont, lus sur FleetYards
// (api.fleetyards.net), gardés sur ce PC et repris une fois par semaine. Boutiques et prix : UEX (services/prix.js).
// Le jeu ne dit pas ce qui est monté : c'est toi qui le notes, et rien n'est écrit dans le jeu.
const fs = require("fs");
const path = require("path");

const API = "https://api.fleetyards.net/v1/";
const VIE = 7 * 24 * 3600e3;
const V = 1; // change quand une fiche gardée gagne des champs : l'ancienne est alors reprise

// Type du jeu → sorte d'emplacement. Un emplacement vide n'a pas de type : sa rubrique suffit.
const SORTES = { WeaponMining: "minage", WeaponGun: "arme", Shield: "bouclier", PowerPlant: "generateur", Cooler: "refroidisseur", QuantumDrive: "quantique", JumpDrive: "saut", Radar: "radar", TractorBeam: "tracteur", SalvageHead: "recup", SalvageModifier: "recupmod" };
const RUBRIQUES = { mining_lasers: "minage", weapons: "arme", shieldgenerator: "bouclier", powerplant: "generateur", cooler: "refroidisseur", quantumdrive: "quantique", jumpdrive: "saut", radar: "radar", tractor_beams: "tracteur", salvage_heads: "recup", salvage_modules: "recupmod" };
const CATALOGUE = ["shieldgenerator", "powerplant", "cooler", "quantumdrive", "jumpdrive", "radar", "weapons", "utility"];
const RESERVE = /^(Vanduul )?Mauler |^Main Power|^Radar$/; // pièces de vaisseaux qui ne se pilotent pas

const nb = (n) => (Math.round(n * 10) / 10).toLocaleString("fr-FR");
const ARMES = { BallisticCannon: "canon balistique", BallisticGatling: "gatling balistique", BallisticRepeater: "répéteur balistique", LaserCannon: "canon laser", LaserRepeater: "répéteur laser", LaserGatling: "gatling laser", DistortionCannon: "canon à distorsion", DistortionRepeater: "répéteur à distorsion", DistortionScatterGun: "dispersion à distorsion", ScatterGun: "canon à dispersion", MassDriver: "canon de masse", NeutronCannon: "canon à neutrons", TachyonCannon: "canon à tachyons", PlasmaCannon: "canon à plasma" };
// Les chiffres qui comptent pour choisir, en une ligne
function detail(k, t) {
  if (!t) return "";
  const l = [];
  const met = (v, f) => { if (Number.isFinite(v) && v > 0 && v < 1e12) l.push(f(v)); };
  if (k === "arme") {
    if (ARMES[t.weaponClass]) l.push(ARMES[t.weaponClass]);
    met(Object.values(t.damagePerShot || {}).reduce((a, b) => a + (b || 0), 0) * (t.pelletsPerShot || 1) * ((t.fireRate || 0) / 60), (v) => `${nb(Math.round(v))} dégâts/s`);
    met(t.range, (v) => `${nb(Math.round(v))} m`);
  } else if (k === "bouclier") { met(t.maxHealth, (v) => `${nb(Math.round(v))} points`); met(t.maxRegen, (v) => `recharge ${nb(Math.round(v))}/s`); }
  else if (k === "generateur") met(t.powerBase, (v) => `énergie ${nb(v)}`);
  else if (k === "refroidisseur") met(t.coolingRate, (v) => `refroidit ${nb(v)}`);
  else if (k === "quantique") { met(t.driveSpeed / 1e6, (v) => `${nb(Math.round(v))} Mm/s`); met(t.spoolUpTime, (v) => `démarre en ${nb(v)} s`); }
  else if (k === "tracteur") { met(t.maxForce / 1000, (v) => `${nb(Math.round(v))} kN`); met(t.maxDistance, (v) => `${nb(Math.round(v))} m`); }
  else if (k === "recupmod") { met(t.radius, (v) => `rayon ${nb(v)} m`); met(t.extractionEfficiency * 100, (v) => `rendement ${nb(Math.round(v))} %`); }
  return l.join(" · ");
}
// Les mêmes, en nombres, pour les stats du vaisseau (ui/core/stats.js). c : courant demandé, em et ir : signatures
function chiffres(k, t) {
  if (!t) return null;
  const n = (x, d = 1) => (Number.isFinite(x) && x < 1e12 ? Math.round(x * 10 ** d) / 10 ** d : 0), r = (q) => { const x = (t.resistance || {})[q] || {}; return [n(x.min, 3), n(x.max, 3)]; }, o = { c: n(t.powerConsumption, 3), em: n(t.signatureEm, 0), ir: n(t.signatureIr, 0) };
  if (k === "arme") { const a = Object.values(t.damagePerShot || {}).reduce((x, y) => x + (y || 0), 0) * (t.pelletsPerShot || 1); if (!a) return null; /* une variante sans fiche */ return { ...o, a: n(a, 2), d: n((a * (t.fireRate || 0)) / 60), r: n(t.range, 0) }; }
  if (k === "bouclier") return { ...o, p: n(t.maxHealth, 0), g: n(t.maxRegen), ph: r("physical"), en: r("energy"), di: r("distortion"), t: n(t.damagedRegenDelay) };
  if (k === "generateur") return { ...o, e: n(t.powerBase) };
  if (k === "refroidisseur") return { ...o, f: n(t.coolingRate) };
  if (k === "quantique") return { ...o, v: n(t.driveSpeed / 1e6), s: n(t.spoolUpTime), a: n(t.cooldownTime), q: n(t.quantumFuelConsumption, 2) };
  return k === "radar" || k === "vie" || k === "poussee" ? o : null;
}
// La fiche et les emplacements bruts → ce que le vaisseau a de fixe, ses pièces qui ne se changent pas et les chiffres de celles d'origine
const FIXES = { ...SORTES, LifeSupportGenerator: "vie", FlightController: "poussee" };
function base(m, brut) {
  const s = m.speeds || {}, t = m.metrics || {}, sec = t.signatureCrossSection || {}, slots = new Map(reduire(brut).map((e) => [e.id, e])), fixes = [], orig = {}, ids = new Set(); let ar = {};
  const va = (h, chemin) => {
    const c = [...chemin, h], o = h.component, k = o && FIXES[o.type], d = o && o.typeData;
    if (o && o.type === "Armor" && d) ar = d;
    if (k && d) {
      let id = c.map((x) => texte(x.name).replace(/^hardpoint_/, "")).join("/"); for (let i = 2, b = id; ids.has(id); i++) id = `${b}#${i}`;
      const v = chiffres(k, d), e = h.editable && slots.get(id); if (h.editable || k === "minage") ids.add(id);
      if (v && e) orig[k + "|" + e.o] = v; else if (v) fixes.push({ k, n: texte(o.name), v, tour: TOURELLE.test(id) });
    }
    for (const e of h.hardpoints || []) va(e, c);
  };
  for (const h of brut) if (h && h.source === "game_files") va(h, []);
  const f = (x, sinon = 0) => (Number.isFinite(x) ? x : sinon), S = ["x", "y", "z"].map((a) => f(sec[a])).filter(Boolean);
  return { coque: f(t.hullHealth), masse: f(t.mass), scm: f(s.scmSpeed), boost: f(s.scmSpeedBoosted), max: f(s.maxSpeed), tangage: f(s.pitch), lacet: f(s.yaw), roulis: f(s.roll), section: S.length ? [Math.min(...S), Math.max(...S)] : null, claim: f((t.insurance || {}).claimMinutes),
    armure: { em: f(ar.signalElectromagnetic, 1), ir: f(ar.signalInfrared, 1), cs: f(ar.signalCrossSection, 1), ph: f(ar.damagePhysical, 1), en: f(ar.damageEnergy, 1), di: f(ar.damageDistortion, 1) }, fixes, orig };
}
const TOURELLE = /turret|pdc|remote/;
const texte = (v) => String(v || "").replace(/[\s\u00a0]+/g, " ").trim().slice(0, 80);
const sorteDe = (h) => (h.component && SORTES[h.component.type]) || (h.component ? "" : RUBRIQUES[h.category]) || "";

// « hardpoint_manned_turret_right > turret_left » → « TOURELLE DROITE · GAUCHE »
const MOTS = { left: "GAUCHE", right: "DROITE", front: "AVANT", rear: "ARRIÈRE", back: "ARRIÈRE", top: "DESSUS", bottom: "DESSOUS", upper: "HAUT", lower: "BAS", nose: "NEZ", wing: "AILE", center: "CENTRE", centre: "CENTRE", mid: "CENTRE", tail: "QUEUE", turret: "TOURELLE", remote: "À DISTANCE", interior: "INTÉRIEURE", rail: "RAIL" };
const NOMS = ["TOURELLE", "À DISTANCE", "RAIL", "AILE", "NEZ", "QUEUE"]; // dits avant le côté : « AILE DROITE »
const rangNom = (s) => (NOMS.includes(s) ? NOMS.indexOf(s) : 99);
function poste(chemin) {
  const vus = new Set();
  return chemin.map((h) => texte(h.name).toLowerCase().split("_").map((m) => {
    const s = MOTS[m] || (/^\d{1,2}$/.test(m) ? String(Number(m)) : /^[a-h]$/.test(m) ? m.toUpperCase() : "");
    if (!s || (s === "TOURELLE" && vus.has(s)) || (/^\d$/.test(s) && /class/.test(h.name))) return "";
    vus.add(s); return s;
  }).filter(Boolean).sort((a, b) => rangNom(a) - rangNom(b)).join(" ")).filter((s, i, l) => s && s !== l[i - 1] && (!i || (s !== "TOURELLE" && s !== "À DISTANCE"))).join(" · ");
}

// Emplacements bruts → { id, k (sorte), p (poste), min, max, o (pièce d'origine), t (étiquettes exigées), fixe }
function reduire(brut) {
  const out = [], ids = new Set();
  const va = (h, chemin) => {
    const c = [...chemin, h], k = sorteDe(h);
    if (k && (h.editable || k === "minage")) {
      let id = c.map((x) => texte(x.name).replace(/^hardpoint_/, "")).join("/");
      for (let i = 2, base = id; ids.has(id); i++) id = `${base}#${i}`;
      ids.add(id);
      const o = h.component, max = Number(h.maxSize) || (o && Number(o.size)) || 0;
      out.push({ id, k, p: poste(c), min: Number(h.minSize) || max, max, o: o ? texte(o.name) : "", t: (o && o.requiredTags) || [], fixe: !h.editable });
    }
    for (const e of h.hardpoints || []) va(e, c);
  };
  for (const h of brut) if (h && h.source === "game_files") va(h, []);
  // Deux emplacements du même nom : un numéro les sépare
  const noms = new Map();
  for (const e of out) { const c = e.k + "|" + e.p; noms.set(c, (noms.get(c) || 0) + 1); }
  const rang = new Map();
  for (const e of out) { const c = e.k + "|" + e.p; if (noms.get(c) > 1) { const n = (rang.get(c) || 0) + 1; rang.set(c, n); e.p = (e.p + " " + n).trim(); } }
  return out.sort((a, b) => a.p.localeCompare(b.p, "fr", { numeric: true }));
}
// Catalogue brut → { n (nom), k, s (taille), g (classe A à D), c (genre), m (marque), d (chiffres), t (étiquettes), x (d'origine seulement) }
function pieces(brut) {
  const out = new Map();
  for (const p of brut) {
    const k = SORTES[p.type], n = texte(p.name);
    if (!k || !n || p.hidden || p.retired || (p.subType === "Rocket")) continue;
    const t = p.requiredTags || [], cle = [k, n, p.size, t.join()].join("|");
    const v = chiffres(k, p.typeData);
    if (out.has(cle) && (out.get(cle).v || !v)) continue; // plusieurs fiches du même nom : la première qui a des chiffres
    out.set(cle, { n, k, s: Number(p.size) || 0, g: ["arme", "minage", "tracteur", "recup", "recupmod"].includes(k) ? "" : texte(p.gradeLabel), c: texte(p.itemClass), m: texte(p.manufacturer && p.manufacturer.name), d: detail(k, p.typeData), v, t, x: RESERVE.test(n) || !!(p.typeData && p.typeData.mountable === false) });
  }
  return [...out.values()];
}

class Equipement {
  constructor(userData, { fleet, prix } = {}) { this.dir = path.join(userData, "fleetyards"); this.fleet = fleet; this.prix = prix; this.jobs = new Map(); this.garde = new Map(); }

  // Une fiche gardée sur le disque : reprise en ligne quand elle a plus d'une semaine, l'ancienne sert sans réseau
  // bonne(fiche) : une raison de plus de la reprendre
  async fiche(cle, prendre, version = V, bonne = () => true) {
    const vieux = this.garde.get(cle), frais = (x) => x && x.v === version && x.at > (this.depuis || 0) && Date.now() - x.at < VIE && bonne(x);
    if (frais(vieux)) return vieux;
    if (this.jobs.has(cle)) return this.jobs.get(cle);
    const f = path.join(this.dir, cle + ".json");
    const job = (async () => {
      let d = null;
      try { d = JSON.parse(fs.readFileSync(f, "utf8")); } catch {}
      if (!frais(d)) {
        try {
          const l = await prendre();
          if (!l.length) throw new Error("liste vide");
          d = { v: version, at: Date.now(), l };
          fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + ".tmp", JSON.stringify(d)); fs.renameSync(f + ".tmp", f);
        } catch (e) { if (!d || !Array.isArray(d.l)) throw e; console.warn("[equipement]", e.message); }
      }
      this.garde.set(cle, d);
      return d;
    })();
    this.jobs.set(cle, job);
    try { return await job; } finally { this.jobs.delete(cle); }
  }
  lit(url) { if (!this.fleet.enabled) throw new Error("fiches coupées dans les réglages (Modèles holographiques)"); return this.fleet.get(API + url).then((r) => r.json()); }

  async emplacements(slug) {
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) return { ok: false, msg: "vaisseau inconnu" };
    try { const d = await this.fiche(path.join("emplacements", slug), async () => reduire(await this.lit(`models/${slug}/hardpoints`))); return { ok: true, slug, at: d.at, l: d.l }; }
    catch (e) { return { ok: false, msg: e.message }; }
  }
  // Ce que le vaisseau vaut sans ses pièces, et les chiffres de celles d'origine (ui/core/stats.js)
  async chiffres(slug) {
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) return { ok: false, msg: "vaisseau inconnu" };
    try { const d = await this.fiche(path.join("chiffres", slug), async () => { const [m, h] = await Promise.all([this.lit("models/" + slug), this.lit(`models/${slug}/hardpoints`)]); return [base(m, h)]; }); return { ok: true, slug, at: d.at, ...d.l[0] }; }
    catch (e) { return { ok: false, msg: e.message }; }
  }
  // Tout reprendre : les pièces maintenant, les emplacements d'un vaisseau quand on l'ouvre (services/donnees.js)
  async refais() { this.depuis = Date.now() - 1; const r = await this.pieces(); if (!r.ok) throw new Error(r.msg); }
  async pieces() {
    try {
      const d = await this.fiche("pieces", async () => {
        const q = CATALOGUE.map((c) => `&q[categoryIn][]=${c}`).join(""), page = (n) => this.lit(`components?perPage=240&page=${n}${q}`);
        const un = await page(1), total = Math.min(10, (un.meta && un.meta.pagination && un.meta.pagination.totalPages) || 1);
        const suite = await Promise.all(Array.from({ length: total - 1 }, (_, i) => page(i + 2)));
        return pieces([un, ...suite].flatMap((j) => j.items || []));
      }, 2);
      return { ok: true, at: d.at, l: d.l };
    } catch (e) { return { ok: false, msg: e.message }; }
  }
  // Où acheter ces pièces : { nom: fiche de prix } ; une pièce absente ne se vend pas en boutique
  async boutiques(noms, ici = []) {
    if (!(await this.prix.pretes())) return { ok: false, msg: "prix indisponibles, UEX ne répond pas" };
    return { ok: true, at: this.prix.status().at, l: this.prix.exacts(noms, ici) };
  }
}

module.exports = { Equipement, reduire, pieces, base, chiffres };
