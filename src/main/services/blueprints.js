// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Plans de fabrication (blueprints) et missions qui les donnent. Les réputations sont dans services/reputations.js.
// Source : l'API publique et documentée du Star Citizen Wiki (api.star-citizen.wiki), données tirées
// des fichiers du jeu par le wiki. Helm télécharge la liste une fois par semaine (9 pages) et le
// détail d'un plan seulement quand tu l'ouvres ; tout est gardé sur ce PC. Rien d'autre n'est envoyé.
const fs = require("fs");
const path = require("path");
const { json } = require("./outils");

const API = "https://api.star-citizen.wiki/api";
const WEEK = 7 * 24 * 3600e3;

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

class Blueprints {
  constructor(userData) {
    this.dir = path.join(userData, "fabrication");
    this.busy = null;
    this.details = this.load("details.json", {});
  }
  load(f, def) { try { return JSON.parse(fs.readFileSync(path.join(this.dir, f), "utf8")); } catch { return def; } }
  save(f, data) { fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(path.join(this.dir, f), JSON.stringify(data)); }

  // Liste compacte de tous les plans ; rafraîchie si elle a plus d'une semaine
  async list(force = false) {
    const c = this.load("blueprints.json", null);
    if (c && !force && Date.now() - c.at < WEEK) return c;
    if (this.busy) return this.busy;
    this.busy = this.fetchAll().then((d) => { this.save("blueprints.json", d); return d; })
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

  // Détail d'un plan : missions qui le donnent, avec la faction, le donneur et le rang demandé
  async detail(id) {
    if (this.details[id] && this.details[id].v === 2 && Date.now() - this.details[id].at < WEEK) return this.details[id];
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
