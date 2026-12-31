// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Plans de fabrication (blueprints) et missions qui les donnent. Les réputations sont dans services/reputations.js.
// Source : l'API publique et documentée du Star Citizen Wiki (api.star-citizen.wiki), données tirées
// des fichiers du jeu par le wiki. Helm télécharge la liste une fois par semaine (9 pages) et le
// détail d'un plan seulement quand tu l'ouvres ; tout est gardé sur ce PC. Rien d'autre n'est envoyé.
// Quand le wiki est en panne, FleetYards prend le relais (services/secours.js) : ses blueprints ont les mêmes identifiants. Les recettes de
// CRAFTING, avec leurs qualités, viennent toujours de lui.
const fs = require("fs");
const path = require("path");
const { json } = require("./outils"), wiki = require("./wiki"), F = require("./secours");

const API = wiki.API.replace(/\/$/, "");
const WEEK = 7 * 24 * 3600e3;

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

class Blueprints {
  // secours : FleetYards ; rang(faction, nom) : les points qu'il faut pour ce rang, ou null
  constructor(userData, { secours = null, rang = () => null } = {}) {
    Object.assign(this, { secours, rang });
    this.dir = path.join(userData, "fabrication");
    this.busy = null;
    this.details = this.load("details.json", {});
  }
  load(f, def) { try { return JSON.parse(fs.readFileSync(path.join(this.dir, f), "utf8")); } catch { return def; } }
  save(f, data) { fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(path.join(this.dir, f), JSON.stringify(data)); }

  // Liste compacte de tous les plans ; rafraîchie si elle a plus d'une semaine
  async list(force = false) {
    const c = this.load("blueprints.json", null);
    if (c && !force && Date.now() - c.at < WEEK && !(await wiki.aReprendre(c))) return c;
    if (this.busy) return this.busy;
    this.busy = wiki.ouSecours(() => this.fetchAll(), () => this.autre(c)).then((d) => { this.save("blueprints.json", d); return d; })
      .catch((e) => (c ? { ...c, error: e.message } : { at: 0, list: [], error: e.message }))
      .finally(() => { this.busy = null; });
    return this.busy;
  }
  // Tout reprendre : la liste, et les détails quand on les ouvrira (services/donnees.js)
  async refais() { const l = await this.list(true); if (!l.error) { this.details = {}; this.save("details.json", {}); } return l; }
  async fetchAll() {
    const list = [];
    let version = "";
    for (let p = 1, last = 1; p <= last && p <= 30; p++) {
      const r = await json(`${API}/blueprints?page[size]=200&page[number]=${p}`);
      last = (r.meta && r.meta.last_page) || 1;
      for (const b of r.data || []) {
        version = version || b.game_version || "";
        const o = b.output || {};
        list.push({
          id: b.uuid, n: b.output_name || o.name || b.key, ty: o.type_label || o.type || "", st: o.sub_type || "", g: o.grade || "",
          t: b.craft_time_label || "", def: !!b.is_available_by_default, m: b.unlocking_missions_count || 0,
          i: (b.ingredients || []).map((x) => ({ n: x.name, scu: x.quantity_scu, q: x.quantity })),
        });
      }
      await pause(250);
    }
    return { at: Date.now(), version, list };
  }

  // La liste de FleetYards. c : la dernière connue, pour ce que FleetYards n'y met pas (sorte, quantités)
  async autre(c) {
    if (!this.secours) throw new Error("pas de secours");
    const avant = (c && c.list) || [], list = await this.secours.plans(avant), la = new Set(list.map((b) => b.id));
    return { at: Date.now(), version: "", fy: true, list: list.concat(c && !c.fy ? avant.filter((b) => !la.has(b.id)) : []) };
  }
  // Un blueprint pour CRAFTING : ses parties, la qualité de chacune, et ce qu'elle change. Ses quantités complètent la liste si besoin
  async recette(id) {
    const c = this.load("blueprints.json", null), b = c && c.list.find((x) => x.id === id);
    if (!b || !this.secours || !/^[\w-]{8,60}$/.test(id)) return { ok: false, msg: "blueprint inconnu" };
    try {
      const r = await this.secours.recette(b), i = F.ingredients(r);
      if (b.i.some((x) => x.scu == null && x.q == null)) { b.i = i; this.save("blueprints.json", c); }
      return { ok: true, id, s: r.s, p: r.p, arme: r.arme || null, i, at: r.at };
    } catch (e) { return { ok: false, msg: e.message }; }
  }

  // Le jeu livre parfois une mission dont le nom n'est pas rempli (« <= UNINITIALIZED => ») : le donneur et le rang restent bons
  nomme(d) { return { ...d, missions: d.missions.map((m) => (!m.title || /UNINITIALIZED|PLACEHOLDER/i.test(m.title) ? { ...m, title: "Mission sans nom" } : m)) }; }
  // Détail d'un plan : missions qui le donnent, avec la faction, le donneur et le rang demandé
  async detail(id) {
    const g = this.details[id]; if (g && g.v === 2 && Date.now() - g.at < WEEK) return this.nomme(this.avecRangs(g));
    return this.nomme(await wiki.ouSecours(() => this.duWiki(id), () => this.deFleetYards(id)));
  }
  // Les points de chaque rang viennent de services/reputations.js, lu parfois après
  avecRangs(d) { return d.fy ? { ...d, missions: d.missions.map((m) => ({ ...m, rankRep: m.rank ? this.rang(m.faction, m.rank) : null })) } : d; }
  // Gardé un jour seulement : le wiki dit aussi la chance et le donneur
  async deFleetYards(id) {
    const c = this.load("blueprints.json", null), b = c && c.list.find((x) => x.id === id); if (!b || !this.secours) throw new Error("blueprint inconnu");
    const r = await this.secours.recette(b), d = { v: 2, fy: true, at: Date.now() - WEEK + 864e5, id, time: b.t, returns: [], missions: r.src.slice(0, 12).map((s) => ({ title: s.t || "Événement", chance: null, kind: "", faction: s.f, giver: "", rank: s.r, rankRep: null, systems: s.y })) };
    this.details[id] = d; this.save("details.json", this.details);
    return this.avecRangs(d);
  }
  async duWiki(id) {
    const r = await json(`${API}/blueprints/${encodeURIComponent(id)}`);
    const b = r.data || {};
    const missions = [];
    let manque = false;
    for (const m of (b.unlocking_missions || []).slice(0, 12)) {
      const mid = String(m.web_url || "").split("/").pop();
      let md = {};
      if (mid) { try { md = (await json(`${API}/missions/${encodeURIComponent(mid)}`)).data || {}; } catch (e) { if (e.message !== "HTTP 404") manque = true; } await pause(200); }
      const pre = md.reputation_prerequisite || {}, min = md.min_standing || pre.min_standing, pour = (md.reputation_gained || []).find((g) => g.faction) || {};
      missions.push({
        title: m.title || md.title || "", chance: m.chance, kind: m.reward_scope || "",
        faction: (md.faction && md.faction.name) || pre.faction || pour.faction || "",
        giver: (md.mission_giver && (md.mission_giver.name || md.mission_giver)) || "",
        rank: min && !/placeholder/i.test(min.name || "") ? min.name || "" : "", rankRep: min ? min.min_reputation : null,
        systems: (md.star_systems || []).map((s) => s.name || s).filter(Boolean),
      });
    }
    const d = { v: 2, at: Date.now(), id, missions, time: b.craft_time_label || "", returns: (b.dismantle_returns || []).map((x) => ({ n: x.name, scu: x.quantity_scu })) };
    // Une mission n'a pas pu être lue (réseau) : le détail est montré, mais redemandé à la prochaine ouverture
    if (!manque) { this.details[id] = d; this.save("details.json", this.details); }
    return d;
  }
}

module.exports = { Blueprints };
