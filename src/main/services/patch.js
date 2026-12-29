// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'une mise à jour du jeu a changé pour toi : tes touches, les fiches de tes vaisseaux, les blueprints. Helm garde un relevé tant
// que le jeu reste à la même version ; à la suivante il le met de côté, et compare. Les touches se comparent une fois, quand le jeu
// réécrit ton profil : ce que tu changes ensuite toi-même ne compte pas. Les fiches des vaisseaux suivent un patch avec du retard :
// elles sont comparées à chaque reprise, pendant un mois. Lecture seule, et rien ne quitte ce PC.
const fs = require("fs");
const path = require("path");
const { EventEmitter } = require("events");

const MOIS = 30 * 86400e3;
// Un bouton se reconnaît au nom de sa manette : après un patch, le jeu peut lui donner un autre numéro. Deux manettes du même nom gardent le leur
function nommeur(devices) {
  const n = {}; for (const x of Object.values(devices || {})) n[x] = (n[x] || 0) + 1;
  return (dev) => { const x = (devices || {})[dev]; return x ? (n[x] > 1 ? x + " " + dev : x) : dev.replace(/^(kb|mo)\d+$/, "$1"); };
}
function touches(p) {
  const l = {}; for (const m of p.maps || []) for (const a of m.actions) { const b = a.binds.filter((x) => !x.cleared).map(({ dev, key, tap }) => ({ dev, key, tap: !!tap })); if (b.length) l[m.name + "/" + a.name] = b; }
  return { l, devices: p.devices || {} };
}
// { perdues, changees : [{ cle, avant : [boutons qui n'y sont plus] }], gardees, numeros : [{ nom, de, a }] }
function compareTouches(A, J) {
  const na = nommeur(A.devices), nj = nommeur(J.devices), id = (n, b) => n(b.dev) + "|" + b.key + "|" + (b.tap ? 2 : 1), o = { perdues: [], changees: [], gardees: 0, numeros: [], devices: A.devices };
  for (const [cle, av] of Object.entries(A.l)) {
    const la = J.l[cle] || [], vus = new Set(la.map((b) => id(nj, b))), manque = av.filter((b) => !vus.has(id(na, b)));
    if (!manque.length) o.gardees++; else (la.length ? o.changees : o.perdues).push({ cle, avant: manque });
  }
  if (o.perdues.length + o.changees.length) for (const [dev, nom] of Object.entries(A.devices)) { const l = Object.entries(J.devices).filter(([, x]) => x === nom).map(([d]) => d); if (l.length === 1 && l[0] !== dev) o.numeros.push({ nom, de: dev, a: l[0] }); }
  return o;
}
const CHAMPS = ["scu", "scuMax", "auec", "equipage", "jeu", "prets"];
function compareVaisseaux(A, J) {
  const out = [];
  for (const [slug, a] of Object.entries(A)) {
    const j = J[slug]; if (!j) continue;
    const d = CHAMPS.filter((k) => JSON.stringify(a[k] ?? null) !== JSON.stringify(j[k] ?? null) && !(k === "scuMax" && a.scuMax === a.scu && j.scuMax === j.scu)).map((k) => ({ quoi: k, avant: a[k] ?? null, apres: j[k] ?? null }));
    if (d.length) out.push({ slug, nom: j.nom, d });
  }
  return out;
}
// Une liste vide ou tronquée (source en panne) ne dit rien
function comparePlans(A, J) {
  const a = Object.keys(A), j = Object.keys(J); if (!a.length || j.length < a.length * 0.6) return { neufs: [], partis: [] };
  return { neufs: j.filter((k) => !A[k]).map((k) => ({ id: k, nom: J[k] })), partis: a.filter((k) => !J[k]).map((k) => ({ id: k, nom: A[k] })) };
}

class Patch extends EventEmitter {
  // version : celle du jeu installé ; profil() : { ok, at, maps, devices } ; hangar() : tes vaisseaux et leur fiche ; plans() : la liste des blueprints
  constructor({ userData, version, profil, hangar, plans, demo = false }) {
    super(); Object.assign(this, { version, profil, hangar, plans, demo, job: null, encore: false });
    this.fichier = path.join(userData, "journal", "patch.json"); this.d = {};
    if (!demo) try { this.d = JSON.parse(fs.readFileSync(this.fichier, "utf8")) || {}; } catch {}
  }
  ecrit() { try { fs.mkdirSync(path.dirname(this.fichier), { recursive: true }); fs.writeFileSync(this.fichier + ".tmp", JSON.stringify(this.d)); fs.renameSync(this.fichier + ".tmp", this.fichier); } catch (e) { console.warn("[patch]", e.message); } }
  // Une seule lecture à la fois ; demandée pendant une lecture, elle repart après
  suis() {
    if (this.demo) return Promise.resolve();
    if (this.job) { this.encore = true; return this.job; }
    return (this.job = this.passe().catch((e) => console.warn("[patch]", e.message)).finally(() => { this.job = null; if (this.encore) { this.encore = false; this.suis(); } }));
  }
  async releve() {
    const r = {}, p = this.profil(); if (p && p.ok && p.maps.length) { r.touches = touches(p); r.profil = p.at; }
    const h = await this.hangar().catch(() => null);
    if (h && h.ok && !h.erreur) { const noms = new Map(h.prets.map((x) => [x.f.slug, x.f.nom])); r.vaisseaux = {}; for (const { f } of h.vaisseaux) if (f) r.vaisseaux[f.slug] = { nom: f.nom, scu: f.scu, scuMax: f.scuMax, auec: f.auec, equipage: f.equipage, jeu: f.jeu, prets: f.prets.map((s) => noms.get(s) || s).sort() }; }
    const l = this.plans(); if (l && l.length) r.plans = Object.fromEntries(l.map((b) => [b.id, b.n]));
    return r;
  }
  async passe() {
    const v = this.version(); if (!v) return;
    const d = this.d, neuf = !!d.version && d.version !== v, r = await this.releve();
    if (neuf) { d.avant = { de: d.version, vers: v, at: Date.now(), ref: d.ref || {}, dit: {} }; d.bilan = {}; console.log(`[patch] ${d.version} → ${v} : relevé mis de côté`); }
    d.version = v; d.ref = { ...(d.ref || {}), ...r };
    const a = d.avant, b = d.bilan || {};
    if (a && Date.now() - a.at < MOIS) {
      // Le profil a été réécrit depuis le relevé : le jeu est passé par là
      if (!b.touches && a.ref.touches && r.touches && r.profil > (a.ref.profil || 0)) { b.touches = compareTouches(a.ref.touches, r.touches); console.log(`[patch] touches : ${b.touches.gardees} gardées, ${b.touches.perdues.length} perdues, ${b.touches.changees.length} changées`); }
      if (a.ref.vaisseaux && r.vaisseaux) b.vaisseaux = compareVaisseaux(a.ref.vaisseaux, r.vaisseaux);
      if (a.ref.plans && r.plans) b.plans = comparePlans(a.ref.plans, r.plans);
      d.bilan = b;
    }
    this.ecrit();
    if (this.aDire().length) this.emit("change");
  }
  // Ce qui n'a pas encore été annoncé. Un vaisseau dont la fiche bouge encore se redit
  aDire() {
    const a = this.d.avant, b = this.d.bilan || {}; if (!a) return [];
    return [b.touches && b.touches.perdues.length + b.touches.changees.length && !a.dit.touches ? "touches" : "", b.vaisseaux && b.vaisseaux.length && a.dit.vaisseaux !== JSON.stringify(b.vaisseaux) ? "vaisseaux" : ""].filter(Boolean);
  }
  dit(quoi) { const a = this.d.avant, b = this.d.bilan || {}; if (a && quoi === "touches") a.dit.touches = true; else if (a && quoi === "vaisseaux") a.dit.vaisseaux = JSON.stringify(b.vaisseaux || []); else return false; this.ecrit(); return true; }
  etat() { const a = this.d.avant, b = this.d.bilan || {}; return a ? { de: a.de, vers: a.vers, at: a.at, touches: b.touches || null, vaisseaux: b.vaisseaux || [], plans: b.plans || { neufs: [], partis: [] }, aDire: this.aDire() } : null; }
}

module.exports = { Patch, touches, compareTouches, compareVaisseaux, comparePlans };
