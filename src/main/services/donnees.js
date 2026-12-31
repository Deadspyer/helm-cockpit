// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les données du jeu (prix, plans, vaisseaux, minerais, matériel de minage…) suivent le jeu sans changer Helm : chaque source est
// relue toute seule, dès que le jeu change de version, ou avec le bouton de Réglages › Helm. Celles livrées avec Helm servent sans
// réseau, et tant que la source en ligne n'a pas rattrapé la version du jeu. Rien de personnel n'est envoyé : ce sont des lectures.
// Les textes que Helm reconnaît dans le journal du jeu sont dans main/donnees (journal.json, notifications.json), avec les mesures des
// planètes (carte.json). Un fichier du même nom, plus récent, posé dans %APPDATA%\helm-panel\donnees, les remplace.
const fs = require("fs");
const path = require("path");
const { EventEmitter } = require("events");
const { json } = require("./outils"), leWiki = require("./wiki"), enLangue = require("../langue").donnees; // en anglais, leurs mots sont remplacés

const WIKI = leWiki.API, PAGES = "https://starcitizen.tools/api.php?format=json&formatversion=2&action=parse&prop=wikitext&page=";
const JOUR = 24 * 3600e3, LIVRE = path.join(__dirname, "..", "donnees");
const LIVREE = { minerais: "4.10.3", minage: "4.10.3" }; // versions du jeu des listes livrées avec Helm (src/ui/data)
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const num = (s) => (/(\d+(?:\.\d+)+)/.exec(String(s || "")) || [])[1] || "";
// a est-elle plus récente que b ? « 5.0.0 » > « 4.10.3 »
const plusRecente = (a, b) => { const [x, y] = [num(a), num(b)].map((v) => v.split(".").map(Number)); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

// ------------------------------------------------------------------ minerais : les fiches du wiki → la liste de l'écran « Où miner »
const RANG = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };
const nomMinerai = (n) => n.replace(/\s*\((Ore|Raw|R|Mineral)\)\s*$/i, "").replace(/^Raw\s+/i, "").trim();
const facon = (k) => (/_FPS_/.test(k) ? "m" : /_GroundVehicle_/.test(k) ? "r" : "v");
const genre = (l) => (l.type === "Moon" ? "lune" : l.type === "Planet" ? "planete" : l.type === "Outpost" ? "poste" : /^(Mining Base|RMB-)/.test(l.name) ? "base" : l.type !== "Belt" && /\bL\d\b/.test(l.name) ? "lagrange" : "asteroides");
function minerais(fiches) {
  const tous = new Map();
  for (const o of fiches) {
    if (!o || !o.name) continue;
    const k = nomMinerai(o.name), e = tous.get(k) || { id: k, tier: 0, how: new Set(), res: null, inst: null, sig: null, at: [] };
    e.tier = Math.max(e.tier, RANG[o.tier] || 0);
    if (/Ore|Raw/.test(o.name)) { if (o.resistance != null) e.res = Math.round(o.resistance * 100); if (o.instability != null) e.inst = o.instability; }
    if (o.signature) e.sig = o.signature;
    for (let l of o.locations || []) {
      // « Étoile » : la ceinture d'astéroïdes de Stanton (Aaron Halo) ; les autres ne disent pas où aller
      if (l.type === "Star") { if (!(l.resources || []).some((r) => (r.provider_names || []).some((p) => /AaronHalo/i.test(p)))) continue; l = { ...l, name: "Aaron Halo", type: "Belt", parent_name: "Stanton" }; }
      for (const r of l.resources || []) {
        const m = (r.materials || []).filter((x) => x.name === o.name);
        if (!m.length) continue;
        const w = facon(r.key), haut = Math.max(...m.map((x) => x.max_percentage || 0));
        e.how.add(w);
        // Roche « à lui » : elle porte son nom, ou il en fait le gros
        const lui = w !== "v" || new RegExp("_" + k.replace(/\W/g, ".?") + "$", "i").test(r.key) || haut >= 30;
        const ch = Math.round((m[0].group_probability || 0) * (m[0].relative_probability || 0) * 1e4) / 100;
        e.at.push([l.name, String(l.system || "").replace(/\s*System$/, ""), genre(l), l.parent_name || "", w, lui ? 1 : 0, ch, Math.round(Math.min(...m.map((x) => x.min_percentage || 0))), Math.round(haut)]);
      }
    }
    if (e.at.length) tous.set(k, e);
  }
  // Une ligne par lieu et façon de miner : la meilleure chance. Les bases minières sont comptées, pas listées
  return [...tous.values()].map((e) => {
    const mieux = new Map();
    for (const a of e.at) { const id = a[0] + "|" + a[4] + "|" + a[5], b = mieux.get(id); if (!b || a[6] > b[6]) mieux.set(id, a); }
    const l = [...mieux.values()], at = l.filter((a) => a[2] !== "base").sort((a, b) => b[5] - a[5] || b[6] - a[6] || b[8] - a[8]), lui = at.filter((a) => a[5]);
    return { id: e.id, tier: e.tier, how: [...e.how], res: e.res, inst: e.inst, sig: e.sig, bases: l.length - at.length, at: lui.concat(at.filter((a) => !a[5]).slice(0, 10)) };
  }).filter((o) => o.how.length);
}

// ------------------------------------------------------------------ matériel de minage : les fiches du wiki → têtes, modules, gadgets
const pct = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : null; };
const CHAMPS = { resistance: "res", laser_instability: "inst", instability: "inst", optimal_charge_window_size: "win", optimal_charge_window: "win", optimal_charge_rate: "rate", overcharge_rate: "over", shatter_damage: "shatter", inert_materials: "inert", cluster_modifier: "cluster", cluster: "cluster" };
function materiel({ lasers, modules, gadgets }, propres) {
  const pose = (o, l, sens = 1) => { for (const [k, v] of l) { const c = CHAMPS[k], n = pct(v); if (c && n) o[c] = c === "inert" ? n * sens : n; } return o; };
  const T = new Map(), M = new Map(), G = new Map();
  for (const x of lasers) {
    const m = x.mining_laser, p = propres[x.class_name] || {};
    if (!m || !x.size || p.non || /test|_Arm$/i.test(x.class_name)) continue;
    const id = p.id || String(x.name).replace(/\s*Mining Laser\s*$/i, "").trim(), o = { id, size: x.size, power: (m.laser_power || {}).max || 0, extr: pct(m.extraction_laser_power) || undefined, min: Math.round((m.throttle_minimum || 0) * 100), opt: m.optimal_range, far: m.maximum_range, slots: m.module_slots || 0 };
    if (o.power > 10 && !T.has(id)) T.set(id, Object.assign(pose(o, Object.entries(m.modifier_map || {})), p.only ? { only: p.only } : {}));
  }
  for (const x of modules) {
    const m = x.mining_module;
    if (!m || /VehicleMod|^Mining_Modules$/.test(x.class_name)) continue;
    const id = String(x.name).replace(/\s*Module\s*$/i, "").trim(), actif = /_Active_/.test(x.class_name), o = { id, active: actif };
    if (actif) { if (pct(m.uses)) o.uses = pct(m.uses); if (pct(m.duration)) o.secs = pct(m.duration); }
    // La fiche écrit « 135 % » pour + 35 %, et compte les matériaux inertes à l'envers
    for (const d of x.description_data || []) { const n = pct(d.value), c = { "Mining Laser Power": "power", "Extraction Laser Power": "extr" }[d.name]; if (c && n && n !== 100) o[c] = Math.round((n - 100) * 100) / 100; }
    M.set(id, pose(o, (m.modifiers || []).map((y) => [y.name, y.value]), -1));
  }
  for (const x of gadgets) { const m = x.mining_gadget || x.mining_module; if (m && /gadget/i.test(m.type || "")) G.set(x.name, pose({ id: x.name }, (m.modifiers || []).map((y) => [y.name, y.value]))); }
  return { heads: [...T.values()], modules: [...M.values()], gadgets: [...G.values()] };
}
// Vaisseau de minage : ses lasers démontables, leur taille et la tête d'origine. Les ROC (taille 0) n'ont rien à équiper
function lasersDe(v) {
  const l = [], w = (o) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach(w);
    const e = o.equipped_item;
    if (e && e.type === "WeaponMining" && e.size > 0) l.push({ size: e.size, tete: String(e.name).replace(/\s*Mining Laser\s*$/i, "").trim() });
    for (const k of Object.keys(o)) if (k !== "equipped_item") w(o[k]); else if (e) w(e.ports);
  };
  w(v.ports);
  return l;
}
const mineur = (v) => { const l = lasersDe(v), nom = String(v.name || "").replace(/^(MISC|Argo|Drake|Greycat)\s+/i, ""); return l.length && nom ? { id: String(v.slug || nom).toLowerCase(), name: nom.toUpperCase(), size: l[0].size, seats: l.length > 1 ? l.map((_, i) => "LASER " + (i + 1)) : [""], stock: l[0].tete } : null; };
// Ce que le jeu a changé depuis la liste livrée. Celle-ci garde ses valeurs vérifiées à la main ; seuls les vrais changements passent
function ecarts(neuf, base) {
  const out = {};
  for (const k of ["heads", "modules", "gadgets"]) {
    const la = new Map(base[k].map((x) => [x.id, x])), vus = new Set(neuf[k].map((x) => x.id)), change = [], ajoute = [];
    for (const x of neuf[k]) {
      const b = la.get(x.id);
      if (!b) { ajoute.push(x); continue; }
      const d = {}; for (const c of new Set([...Object.keys(x), ...Object.keys(b)])) if (x[c] !== b[c]) d[c] = x[c] ?? null;
      if (Object.keys(d).length) change.push({ id: x.id, d });
    }
    out[k] = { ajoute, change, retire: neuf[k].length >= base[k].length * 0.6 ? base[k].filter((x) => !vus.has(x.id)).map((x) => x.id) : [] };
  }
  return out;
}

// ------------------------------------------------------------------ qualités : la table de la page « Ore quality » du wiki
function qualites(texte) {
  const out = {};
  for (const bloc of String(texte).split(/\n\|-/)) {
    const m = /\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/.exec(bloc); if (!m) continue;
    const l = [...bloc.slice(m.index + m[0].length).matchAll(/\|\s*(\d{2,4})\b/g)].map((x) => Number(x[1])).filter((n) => n <= 1000).slice(0, 8);
    if (l.length === 8 && l[7] === 1000 && l.every((n, i) => !i || n >= l[i - 1])) out[m[1].trim()] = l;
  }
  return out;
}

class Donnees extends EventEmitter {
  // s : les services qui tiennent déjà leur propre source (prix, plans, rep, stock, fleet, equipement), jeu : version installée
  constructor({ userData, s = {}, jeu = () => "", demo = false }) {
    super();
    Object.assign(this, { s, jeu, demo });
    this.dir = path.join(userData, "donnees");
    this.cache = {}; this.erreurs = {}; this.job = null; this.etape = ""; this.neuf = []; this.lourd = false; // neuf : ce que le dernier passage a repris ; lourd : une longue liste est en cours
    this.vu = this.charge("suivi.json") || {}; // { wiki: version, le: dernier passage }
    this.r = null;
  }
  charge(f) { try { return JSON.parse(fs.readFileSync(path.join(this.dir, f), "utf8")); } catch { return null; } }
  garde(f, d) { fs.mkdirSync(this.dir, { recursive: true }); const c = path.join(this.dir, f); fs.writeFileSync(c + ".tmp", JSON.stringify(d)); fs.renameSync(c + ".tmp", c); }
  start() {
    if (this.demo || this.timer) return;
    setTimeout(() => this.rafraichis().catch(() => {}), 90e3);
    this.timer = setInterval(() => this.rafraichis().catch(() => {}), 3600e3);
  }
  stop() { clearInterval(this.timer); this.timer = null; }

  // ---------------------------------------------------------------- textes du journal et des notifications
  // Le fichier posé à la main l'emporte s'il est plus récent et entièrement lisible ; sinon celui de Helm
  textes(nom, verifie) {
    const livre = JSON.parse(fs.readFileSync(path.join(LIVRE, nom), "utf8")), mien = this.charge(nom);
    if (mien && String(mien.date || "") > String(livre.date || "")) try { return enLangue({ ...verifie(mien), date: mien.date, perso: true }); } catch (e) { console.warn(`[donnees] ${nom} ignoré : ${e.message}`); }
    return enLangue({ ...verifie(livre), date: livre.date, perso: false });
  }
  regles() {
    return (this.r = this.r || this.textes("journal.json", (d) => {
      const r = Object.fromEntries(["utile", "lieu", "coffre", "geste", "achat", "porte", "reponse"].map((k) => { if (typeof d.lignes[k] !== "string") throw new Error("il manque « " + k + " »"); return [k, new RegExp(d.lignes[k])]; }));
      // Facultatives. « reputation » est vide : le jeu n'écrit pas encore ton rang. S'il s'y met, un fichier plus récent suffit, avec
      // les groupes faction, rang et points, sans oublier « utile »
      for (const k of ["mission", "reputation", "contrat", "livraison", "transport"]) r[k] = d.lignes[k] ? new RegExp(d.lignes[k]) : null;
      const S = Object.fromEntries(["boire", "manger", "soin", "arme", "chargeur", "outil", "tenue"].map((k) => { if (!d[k]) throw new Error("il manque « " + k + " »"); return [k, new RegExp(d[k], "i")]; }));
      // Les anciens journaux résumés (services/parcours.js) : une ligne qui manque, un chiffre de moins
      const parcours = Object.fromEntries(Object.entries(d.parcours || {}).map(([k, v]) => [k, new RegExp(v)]));
        return { ...r, ...S, parcours, lieux: d.lieux || {}, villes: Object.entries(d.villes || {}).map(([k, v]) => [new RegExp(k, "i"), v]), date: d.date || "" };
    }));
  }
  notifications() { return this.textes("notifications.json", (d) => { d.l.forEach((x) => new RegExp(x.si, "i")); [d.plan, d.invitation, d.invitationFinie].forEach((x) => new RegExp(x, "i")); return d; }); }

  astres() { return (this.as = this.as || this.textes("carte.json", (d) => { if (!d.astres || !d.astres.Daymar || !Array.isArray(d.ceintures)) throw new Error("mesures incomplètes"); return d; })); }

  // Les soutes, ce que les fiches ne disent pas. portes : { vaisseau : { texte du nom de la grille : côté } }. caisses : { vaisseau : sa plus grosse, en SCU }
  soutes() { return this.textes("soutes.json", (d) => { for (const v of Object.values(d.portes)) if (Object.values(v).some((x) => !["avant", "arriere", "gauche", "droite", "partout"].includes(x))) throw new Error("porte inconnue"); if (Object.values(d.caisses || {}).some((n) => !(n > 0))) throw new Error("caisse inconnue"); return d; }); }

  // ---------------------------------------------------------------- ce que la page reprend
  lit() {
    const m = this.charge("minerais.json"), g = this.charge("minage.json"), q = this.charge("qualites.json");
    return { notifications: this.notifications(), minerais: m && plusRecente(m.version, LIVREE.minerais) ? m : null, minage: g && plusRecente(g.version, LIVREE.minage) ? g : null, qualites: q && q.l };
  }
  etat() {
    const d = (f) => this.charge(f) || {}, m = d("minerais.json"), g = d("minage.json"), q = d("qualites.json"), p = this.s, e = this.erreurs, pr = p.prix ? p.prix.status() : {}, bp = p.plans ? p.plans.load("blueprints.json", null) || {} : {}, rp = (p.rep && p.rep.charge()) || {};
    const wiki = "wiki Star Citizen", L = LIVREE, relais = "FleetYards, en secours du wiki", w = leWiki.enPanne() || !!e.wiki;
    return {
      panne: w,
      encours: !!this.job, etape: this.etape, le: this.vu.le || 0, jeu: this.jeu() || "", wiki: this.vu.wiki || "", journal: this.regles().date, notifications: this.notifications().date,
      l: [
        { id: "prix", nom: "Prix, boutiques, distances", source: "UEX", at: pr.at || 0, erreur: e.prix },
        { id: "plans", nom: "Blueprints", source: bp.fy ? relais : wiki, at: bp.at || 0, version: num(bp.version), erreur: e.plans },
        { id: "reputations", nom: "Missions, factions, rangs", source: rp.fy ? relais : wiki, at: rp.at || 0, version: num(rp.version), erreur: e.reputations },
        { id: "carte", nom: "Lieux de la carte", source: wiki, at: (p.carte && p.carte.at) || 0, version: num(p.carte && p.carte.version), erreur: e.carte },
        { id: "services", nom: "Services des lieux", source: "UEX, " + wiki, at: (p.carte && p.carte.atServices) || 0, erreur: e.services },
        { id: "ressources", nom: "Ressources", source: "UEX", at: (p.stock && p.stock.at) || 0, erreur: e.ressources },
        { id: "vaisseaux", nom: "Vaisseaux et équipement", source: "FleetYards", at: p.fleet ? p.fleet.date() : 0, erreur: e.vaisseaux },
        { id: "minerais", nom: "Minerais et lieux de minage", source: wiki, at: m.at || 0, version: plusRecente(m.version, L.minerais) ? m.version : L.minerais, erreur: e.minerais },
        { id: "minage", nom: "Têtes, modules et gadgets", source: wiki, at: g.at || 0, version: plusRecente(g.version, L.minage) ? g.version : L.minage, erreur: e.minage },
        { id: "qualites", nom: "Qualités des minerais", source: wiki, at: q.at || 0, erreur: e.qualites },
      ],
    };
  }

  // ---------------------------------------------------------------- mise à jour
  // À chaque lancement (ajour.js, délai 0) puis une fois par jour, ou tout reprendre avec force. Une source en panne ne bloque pas les autres
  rafraichis(force = false, delai = JOUR) {
    if (this.job) return force && !this.jobForce ? this.job.then(() => this.rafraichis(true)) : this.job;
    if (!force && Date.now() - (this.vu.le || 0) < delai) return Promise.resolve(false);
    this.jobForce = force; this.neuf = [];
    this.job = this.passe(force).finally(() => { this.job = null; this.etape = ""; this.lourd = false; this.emit("etat"); });
    return this.job;
  }
  async passe(force) {
    this.r = this.as = null;
    // date : quand la source a été reprise pour la dernière fois ; si elle change, il y a du neuf. Sans elle, l'étape est une longue liste
    const fait = async (id, nom, f, date = null) => {
      const avant = date && date();
      this.etape = nom; this.lourd = !date; this.emit("etat");
      try { await f(); delete this.erreurs[id]; if (id !== "wiki" && (!date || date() !== avant)) this.neuf.push(nom.toLowerCase()); return true; } catch (e) { this.erreurs[id] = e.message; console.warn(`[donnees] ${id} : ${e.message}`); return false; }
    };
    const s = this.s;
    let wiki = "";
    const joint = await fait("wiki", "Version du wiki", async () => { const e = await leWiki.etat(true); if (!e.ok) throw new Error(e.erreur); wiki = e.version; }, () => 0);
    if (s.prix) await fait("prix", "Prix et boutiques", async () => { const at = s.prix.status().at; await s.prix.pretes(force); if (force && s.prix.status().at === at) throw new Error("UEX ne répond pas"); }, () => s.prix.status().at);
    if (s.stock) await fait("ressources", "Ressources", () => s.stock.rafraichis(force), () => s.stock.at);
    if (s.fleet && s.fleet.enabled) await fait("vaisseaux", "Vaisseaux et équipement", async () => { if (force) { await s.fleet.refais(); if (s.equipement) await s.equipement.refais(); } else await s.fleet.index(); }, () => s.fleet.date());
    if (s.carte) { const v = s.carte.services(); if (force || Date.now() - v.at > 7 * JOUR || (wiki && v.version && num(v.version) !== wiki)) await fait("services", "Services des lieux", () => s.carte.refaisServices(wiki || v.version || ""), () => s.carte.atServices); }
    if (joint) {
      const plans = s.plans && s.plans.load("blueprints.json", null);
      if (s.plans && (force || (plans && num(plans.version) !== wiki))) await fait("plans", "Blueprints", async () => { const r = await s.plans.refais(); if (r.error) throw new Error(r.error); });
      const rep = s.rep && s.rep.charge();
      if (s.rep && (force || (rep && num(rep.version) !== wiki))) await fait("reputations", "Missions et factions", () => s.rep.refais());
      if (s.carte && (force || num(s.carte.version) !== wiki)) await fait("carte", "Lieux de la carte", () => s.carte.refais(wiki), () => s.carte.at);
      const m = this.charge("minerais.json") || {}, g = this.charge("minage.json") || {};
      if (plusRecente(wiki, LIVREE.minerais) && (force || m.version !== wiki)) await fait("minerais", "Minerais", () => this.prendMinerais(wiki));
      if (plusRecente(wiki, LIVREE.minage) && (force || g.version !== wiki)) await fait("minage", "Matériel de minage", () => this.prendMinage(wiki));
      const q = this.charge("qualites.json") || {};
      if (force || Date.now() - (q.at || 0) > 7 * JOUR) await fait("qualites", "Qualités", async () => {
        const r = await json(PAGES + "Ore_quality"), l = qualites(r.parse && r.parse.wikitext);
        if (Object.keys(l).length < 20) throw new Error("table illisible");
        this.garde("qualites.json", { at: Date.now(), l });
      }, () => (this.charge("qualites.json") || {}).at);
    }
    // Wiki en panne : FleetYards donne les blueprints, et les factions à qui n'en a pas encore (services/secours.js). Rien d'autre ne change
    else {
      const plans = s.plans && s.plans.load("blueprints.json", null), jeu = num(this.jeu());
      if (s.plans && (force || (plans && (Date.now() - plans.at > 7 * JOUR || (jeu && !plans.fy && num(plans.version) !== jeu))))) await fait("plans", "Blueprints", async () => { const r = await s.plans.refais(); if (r.error) throw new Error(r.error); });
      const rep = s.rep && s.rep.charge(); if (s.rep && rep && rep.fy && (force || Date.now() - rep.at > 7 * JOUR)) await fait("reputations", "Missions et factions", () => s.rep.refais());
    }
    // Sans aucune réponse, on réessaie dans l'heure ; sinon demain
    const rate = Object.keys(this.erreurs).length, tout = !joint && !!this.erreurs.prix;
    this.vu = { wiki: wiki || this.vu.wiki || "", le: tout ? this.vu.le || 0 : Date.now() };
    try { this.garde("suivi.json", this.vu); } catch (e) { console.warn("[donnees]", e.message); }
    console.log(`[donnees] sources relues${rate ? `, ${rate} sans réponse` : ""} ; wiki en ${this.vu.wiki || "?"}`);
    if (this.neuf.length) this.emit("change");
    return this.neuf.length > 0;
  }
  async prendMinerais(version) {
    const l = [], fiches = [];
    for (let p = 1, n = 1; p <= n && p <= 6; p++) { const r = await json(`${WIKI}commodities?page[size]=200&page[number]=${p}`, { delai: 60000 }); n = (r.meta && r.meta.last_page) || 1; l.push(...(r.data || [])); }
    const slugs = [...new Set(l.filter((x) => x.slug && (x.is_mineable || (x.locations || []).length)).map((x) => x.slug))];
    for (const [i, s] of slugs.entries()) { this.etape = `Minerais (${i + 1} sur ${slugs.length})`; if (i % 5 === 0) this.emit("etat"); fiches.push((await json(WIKI + "commodities/" + encodeURIComponent(s), { delai: 60000 })).data); await pause(200); }
    const o = minerais(fiches);
    if (o.length < 20) throw new Error("liste incomplète");
    this.garde("minerais.json", { version, at: Date.now(), l: o });
  }
  async prendMinage(version) {
    const de = async (t) => (await json(`${WIKI}items?filter[type]=${t}&page[size]=100`, { delai: 60000 })).data || [], base = JSON.parse(fs.readFileSync(path.join(LIVRE, "minage.json"), "utf8"));
    const neuf = materiel({ lasers: await de("WeaponMining"), modules: await de("MiningModifier"), gadgets: await this.gadgets(await de("Gadget")) }, base.propres);
    if (neuf.heads.length < 8 || neuf.modules.length < 12) throw new Error("liste incomplète");
    let vaisseaux = []; try { vaisseaux = await this.mineurs(base.vaisseaux); } catch (e) { console.warn("[donnees] vaisseaux de minage : " + e.message); }
    this.garde("minage.json", { version, at: Date.now(), ...ecarts(neuf, base), vaisseaux });
  }
  // Vaisseaux de minage que Helm ne connaît pas encore, sans leurs variantes de couleur
  async mineurs(connus) {
    const l = (await json(WIKI + "vehicles?filter[career]=Industrial&page[size]=100", { delai: 60000 })).data || [], pris = connus.map((x) => new RegExp(x, "i")), out = [];
    for (const v of l.filter((x) => /mining/i.test(x.role || "") && x.is_spaceship !== false).sort((x, y) => String(x.name).length - String(y.name).length)) {
      if (pris.some((r) => r.test(v.name))) continue;
      const m = mineur((await json(WIKI + "vehicles/" + encodeURIComponent(v.slug), { delai: 60000 })).data || {});
      pris.push(new RegExp(String(v.name).replace(/[^\w ]/g, "."), "i"));
      if (m) out.push(m); await pause(150);
    }
    return out;
  }
  // La liste ne donne pas toujours les chiffres d'un gadget : sa fiche, oui
  async gadgets(l) { const out = []; for (const x of l.filter((y) => /^Mining_Gadget/i.test(y.class_name || ""))) { out.push(x.mining_gadget || x.mining_module ? x : (await json(WIKI + "items/" + encodeURIComponent(x.class_name))).data); await pause(150); } return out.filter(Boolean); }
}

module.exports = { Donnees, minerais, materiel, ecarts, qualites, mineur, plusRecente };