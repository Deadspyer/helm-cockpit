// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Réputations : les échelles de chaque faction, ce que chaque rang ouvre, et ce que rapporte une mission d'après son titre.
// Le jeu ne donne ni rang ni points, seulement « Contract Complete: … » dans son journal. Source : l'API publique du Star Citizen
// Wiki, relue une fois par semaine ou par services/donnees.js, gardée sur ce PC. Rien d'autre n'est envoyé.
// Une faction peut avoir plusieurs échelles (Covalex : transport, courrier, contrats) : chacune a sa clé, « faction|échelle ».
// Wiki en panne et rien de gardé : FleetYards prend le relais (services/secours.js), avec des clés « @Nom de la faction|échelle ». Les points
// d'une mission ne sont alors demandés que pour celles que tu as réussies : « d.fy » dit où les trouver, d'après leur titre.
const fs = require("fs");
const path = require("path");
const { json } = require("./outils"), wiki = require("./wiki");

const API = wiki.API, SEMAINE = 7 * 864e5, FORMAT = 1;
const NOMS = { FactionReputation: "Contracts", Hauling: "Hauling", Courier: "Courier", Security: "Security", Security_MercenaryGuild: "Security", BountyHunter: "Bounties", BountyHunter_BountyHuntersGuild: "Bounties", Assassination: "Assassinations", HiredMuscle: "Hired muscle", Technician: "Technical", Wikelo: "Barter" };
const faux = (n) => !n || /placeholder|^undefined/i.test(n);
const plat = (t) => String(t || "").toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9'[\]|]+/g, " ").trim();
const VARIABLE = /\[[^\]]*\]/;

// Les rangs d'une échelle que le wiki ne décrit pas (Primes, Courrier…), retrouvés dans les rangs demandés par ses missions
function echelles(factions, missions) {
  const connues = {}, vues = {};
  for (const f of factions) {
    const l = f.reputation_ladder || {}, r = (l.standings || []).filter((s) => s.min_reputation >= 0 && !faux(s.display_name)).sort((a, b) => a.min_reputation - b.min_reputation).map((s) => ({ n: s.display_name, min: s.min_reputation }));
    if (l.scope_name && r.length >= 3) connues[l.scope_name] = connues[l.scope_name] || r;
  }
  for (const m of missions) {
    const k = [...new Set((m.reputation_gained || []).filter((g) => g.amount > 0 && g.scope !== "Affinity").map((g) => g.scope))];
    if (k.length !== 1 || connues[k[0]]) continue;
    for (const s of [m.min_standing, m.max_standing]) if (s && s.min_reputation >= 0 && !faux(s.name)) { const v = (vues[k[0]] = vues[k[0]] || {}), c = s.min_reputation + "|" + s.name; v[c] = (v[c] || 0) + 1; }
  }
  const dans = (r, min, n) => r.some((x) => x.min === min && x.n === n), out = { ...connues };
  for (const [k, v] of Object.entries(vues)) {
    const l = Object.entries(v).map(([c, x]) => ({ min: Number(c.split("|")[0]), n: c.slice(c.indexOf("|") + 1), x })), tot = l.reduce((a, y) => a + (y.min ? y.x : 0), 0);
    // La même que celle d'une autre faction, sous un autre nom (Sécurité) : reprise en entier
    const pareille = Object.values(connues).find((r) => l.reduce((a, y) => a + (y.min && dans(r, y.min, y.n) ? y.x : 0), 0) > tot * 0.7);
    if (pareille) { out[k] = pareille; continue; }
    const par = {};
    for (const y of l) if ((!y.min || !Object.values(connues).some((r) => dans(r, y.min, y.n))) && (!par[y.min] || par[y.min].x < y.x)) par[y.min] = y;
    const r = Object.values(par).sort((a, b) => a.min - b.min).map((y) => ({ n: y.n, min: y.min }));
    if (r.length >= 3) out[k] = r;
  }
  return out;
}

const milieu = (l) => { const t = [...l].sort((a, b) => a - b); return t.length ? t[(t.length - 1) >> 1] : 0; };
// Ce qu'une mission rapporte, par échelle : le plus gros montant de chacune (les plus petits sont des lots de consolation).
// Le wiki donne parfois deux identifiants à une faction (Shubin) : c'est son nom qui compte
const gainsDe = (m, id) => { const o = {}; for (const g of m.reputation_gained || []) if (g.amount > 0 && g.scope !== "Affinity" && id[g.faction]) { const k = id[g.faction] + "|" + g.scope; o[k] = Math.max(o[k] || 0, g.amount); } return o; };

function compile(factions, missions) {
  const id = Object.fromEntries(factions.map((f) => [f.name, f.uuid])), E = echelles(factions, missions), sorties = missions.filter((m) => m.released && !m.not_for_release && !m.work_in_progress), out = [], a = (r, s) => !!s && r.some((x) => x.min === s.min_reputation && x.n === s.name);
  const M = sorties.map((m) => ({ m, g: gainsDe(m, id) }));
  for (const f of factions) {
    if (!f.has_reputation || faux(f.name)) continue;
    const propre = (f.reputation_ladder || {}).scope_name || "", donne = {};
    for (const { g } of M) for (const k of Object.keys(g)) if (k.startsWith(f.uuid + "|")) donne[k.split("|")[1]] = (donne[k.split("|")[1]] || 0) + 1;
    const siennes = M.filter(({ m, g }) => (m.faction ? m.faction.name === f.name : Object.keys(g).some((k) => k.startsWith(f.uuid + "|"))));
    let l = Object.keys(donne).filter((k) => E[k] && (k === propre || donne[k] >= 3));
    l.sort((x, y) => (donne[y] || 0) - (donne[x] || 0));
    // Une mission compte pour l'échelle où son rang existe ; « Applicant » est partout : c'est alors celle qu'elle fait monter
    const ici = ({ m, g }, k) => a(E[k], m.min_standing) && (!!g[f.uuid + "|" + k] || !l.some((x) => x !== k && g[f.uuid + "|" + x] && a(E[x], m.min_standing)));
    // Une échelle qui n'ouvre aucune mission ne sert à rien si la faction en a une autre
    const utiles = l.filter((k) => siennes.some((x) => ici(x, k))); if (utiles.length) l = utiles;
    for (const k of l) {
      const miennes = siennes.filter((x) => ici(x, k)), gagne = M.filter((x) => x.g[f.uuid + "|" + k]), typique = (y) => { const z = y.filter(({ m }) => !m.once_only); return milieu((z.length ? z : y).map((x) => x.g[f.uuid + "|" + k])); }, tous = gagne.map((x) => x.g[f.uuid + "|" + k]);
      const r = E[k].map((x) => { const y = miennes.filter(({ m }) => m.min_standing.min_reputation === x.min); return { ...x, m: y.length, p: y.filter(({ m }) => m.has_blueprints).length, g: typique(gagne.filter(({ m }) => a(E[k], m.min_standing) && m.min_standing.min_reputation <= x.min && !(a(E[k], m.max_standing) && m.max_standing.min_reputation < x.min))) }; });
      r.forEach((x, i) => { if (!x.g) x.g = i ? r[i - 1].g : milieu(tous); });
      out.push({ k: f.uuid + "|" + k, f: f.uuid, n: f.name, e: NOMS[k] || (/^MissionProvider/.test(k) ? "Contracts" : k.replace(/_/g, " ")), hors: f.faction_type === "Unlawful", hq: /^n\/?a$/i.test(f.headquarters || "") ? "" : f.headquarters || "", focus: f.focus || "", r });
    }
  }
  const affichees = new Set(out.map((x) => x.k)), T = {};
  // Une mission pas encore sortie ne sert que si aucune autre ne porte ce titre
  for (const l of [sorties, missions]) { const deja = new Set(Object.keys(T)); for (const m of l) { const t = plat(m.title); if (!t || deja.has(t)) continue; const g = Object.fromEntries(Object.entries(gainsDe(m, id)).filter(([k]) => affichees.has(k))); (T[t] = T[t] || []).push(g); } }
  return { v: FORMAT, at: Date.now(), version: (missions.find((m) => m.game_version) || {}).game_version || "", ech: out.sort((x, y) => x.n.localeCompare(y.n)), titres: T };
}

// « Track Down Hanbal Yakamoto » se lit « Track Down [TargetName] » dans le wiki : le motif qui a le plus de mots sûrs l'emporte
function motifs(T) {
  return Object.keys(T).filter((t) => VARIABLE.test(t)).map((t) => { const p = t.split(/\[[^\]]*\]/); return { t, fixe: p.join("").replace(/\s/g, "").length, re: new RegExp("^" + p.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^|]+?") + "$") }; }).filter((x) => x.fixe >= 6).sort((a, b) => b.fixe - a.fixe);
}
// Les gains possibles d'un titre : une entrée par faction servie. Une seule : c'est sûr ; plusieurs : le joueur choisit
// Le jeu ajoute parfois une précision au bout, « (Small Multicrew Craft, Average Support) » : relu sans elle si besoin
function gains(T, M, titre) { return cherche(T, M, plat(titre)) || cherche(T, M, plat(String(titre).replace(/\s*\([^()]*\)\s*$/, ""))); }
function cherche(T, M, t) {
  const m = T[t] ? null : M.find((x) => x.re.test(t)), l = T[t] || (m ? M.filter((x) => x.fixe === m.fixe && x.re.test(t)).flatMap((x) => T[x.t]) : null);
  if (!l) return null;
  const par = {};
  for (const g of l) { const c = Object.keys(g).sort().join(" "); if (c) (par[c] = par[c] || []).push(g); }
  return Object.values(par).map((v) => Object.keys(v[0]).map((k) => ({ k, a: milieu(v.map((g) => g[k])) })));
}

class Reputations {
  constructor({ userData, secours = null }) { this.secours = secours; this.fichier = path.join(userData, "fabrication", "reputations.json"); this.d = null; this.busy = null; this.motifs = null; this.vus = new Map(); }
  charge() { if (!this.d) try { const d = JSON.parse(fs.readFileSync(this.fichier, "utf8")); if (d.v === FORMAT) this.met(d); } catch {} return this.d; }
  met(d) { this.d = d; this.motifs = motifs(d.titres); this.vus.clear(); }
  async lit(force = false) {
    const d = this.charge();
    if (d && !force && Date.now() - d.at < SEMAINE && !(await wiki.aReprendre(d))) return d;
    this.busy = this.busy || wiki.ouSecours(() => this.prend(), () => this.autre()).finally(() => { this.busy = null; });
    try { return await this.busy; } catch (e) { if (d && !force) return d; throw e; }
  }
  async refais() { return this.lit(true); }
  // Quatre demandes à la fois, au plus
  async prend() {
    const page = (u) => json(API + u, { delai: 60000 }), lot = async (l, f) => { const out = new Array(l.length); let i = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (i < l.length) { const n = i++; out[n] = await f(l[n]); } })); return out; };
    const suite = async (u) => { const un = await page(u + "&page[number]=1"), n = Math.min(40, (un.meta && un.meta.last_page) || 1), l = [...(un.data || [])]; for (const r of await lot(Array.from({ length: n - 1 }, (_, i) => i + 2), (p) => page(`${u}&page[number]=${p}`))) l.push(...(r.data || [])); return l; };
    const [liste, missions] = [await suite("factions?page[size]=100"), await suite("missions?page[size]=100")];
    const factions = await lot(liste.filter((f) => f.has_reputation && !faux(f.name)), async (f) => (await page("factions/" + encodeURIComponent(f.uuid))).data || f);
    const d = compile(factions, missions);
    if (d.ech.length < 10 || missions.length < 200) throw new Error("incomplete list");
    return this.ecrit(d);
  }
  ecrit(d) {
    fs.mkdirSync(path.dirname(this.fichier), { recursive: true }); fs.writeFileSync(this.fichier + ".tmp", JSON.stringify(d)); fs.renameSync(this.fichier + ".tmp", this.fichier);
    this.met(d);
    return d;
  }
  // La liste de FleetYards. Celle du wiki, même ancienne, en dit plus : elle reste
  async autre() {
    const d = this.charge(); if (!this.secours || (d && !d.fy)) throw new Error("the saved list is enough");
    return this.ecrit({ v: FORMAT, at: Date.now(), version: "", titres: (d && d.titres) || {}, ...(await this.secours.reputations(NOMS, plat)) });
  }
  // Ce que rapporte une mission que FleetYards n'a pas encore détaillée : trois fiches au plus, une seule fois par titre
  async apprend(titre) {
    const d = this.charge(), t = plat(titre); if (!d || !d.fy || !t || gains(d.titres, this.motifs, titre)) return;
    const l = d.fy[t] || (motifs(d.fy).find((x) => x.re.test(t)) || { t: null }).t, slugs = Array.isArray(l) ? l : l ? d.fy[l] : [];
    const g = []; for (const s of slugs) { const o = await this.secours.gains(s), a = Object.fromEntries(Object.entries(o).filter(([k]) => d.ech.some((e) => e.k === k))); if (Object.keys(a).length) g.push(a); }
    d.titres[t] = g; this.ecrit(d);
  }
  // missions : celles que le journal dit réussies, chacune avec ce qu'elle rapporte
  gains(titre) { if (!this.vus.has(titre)) this.vus.set(titre, gains(this.d.titres, this.motifs, titre)); return this.vus.get(titre); }
  complete(m) { return { ...m, g: (this.charge() && this.gains(m.t)) || [] }; }
  // rangs : ceux que le jeu aurait écrits lui-même
  async etat({ missions, rangs }, force = false) {
    const d = await this.lit(force);
    if (d.fy) for (const t of [...new Set(missions.map((m) => m.t))].slice(0, 40)) await this.apprend(t).catch((e) => console.warn("[reputations]", e.message));
    return { at: d.at, version: d.version, ech: d.ech, missions: missions.map((m) => this.complete(m)), rangs: Object.values(rangs || {}) };
  }
}

module.exports = { Reputations, compile, gains, motifs };
