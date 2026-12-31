// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// FleetYards (api.fleetyards.net) en secours du wiki : blueprints, missions, factions et énergie des vaisseaux, rendus dans la même forme que
// celle du wiki, pour que le reste de Helm n'y voie pas de différence. Et les recettes de CRAFTING, que lui seul donne avec leurs qualités.
// Tout passe par services/equipement.js : gardé sur ce PC, repris une fois par semaine, et ses limites de demandes sont respectées.
const { chiffres } = require("./equipement");

const COL = { FlightController: "thr", Shield: "shd", QuantumDrive: "qt", Radar: "rad", LifeSupportGenerator: "life", Cooler: "cool", WeaponGun: "wpn", PowerPlant: "pwr" };
const plat = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
// « Clear ~mission(Location|Address) of Salvage » → « Clear [Location] of Salvage », comme l'écrit le wiki
const titre = (t) => String(t || "").replace(/~mission\(([^)|]*)[^)]*\)/g, "[$1]").replace(/<\/?EM\d*>/gi, "").replace(/\s+/g, " ").trim().slice(0, 160);
// 5160 secondes → « 1 hour 26 minutes », comme le wiki (relu par ui/core/craft.js)
const temps = (s) => [[86400, "day"], [3600, "hour"], [60, "minute"], [1, "second"]].map(([d, m]) => { const n = Math.floor(s / d); s -= n * d; return n ? `${n} ${m}${n > 1 ? "s" : ""}` : ""; }).filter(Boolean).slice(0, 2).join(" ");

// La sorte d'un objet, d'après le nom de son blueprint dans le jeu. La liste de FleetYards ne la donne pas ; les mots sont ceux du wiki
const SORTES = [[/_mag(?:_|$)|_optics_|_u?barrel_/, "Weapon Attachment"], [/^mining_gadget/, "Gadget"], [/^shld_/, "Shield"], [/^cool_/, "Cooler"], [/^powr_/, "Power Plant"], [/^qdrv_/, "Quantum Drive"], [/^radr_/, "Radar"], [/^salvage_modifier/, "Salvage Modifier"], [/^mining_modules/, "Mining Modifier"], [/^mining_laser/, "Weapon Mining"],
  [/_pod_/, "Container"], [/^nozzle_/, "Docking Collar"], [/tractorbeam_s3/, "Salvage Head"], [/tractorbeam_s\d/, "Tractor Beam"], [/_backpack_/, "Backpack (Armor)"], [/_helmet_/, "Helmet (Armor)"], [/_arms_/, "Arms (Armor)"], [/_core_/, "Torso (Armor)"], [/_legs_/, "Legs (Armor)"], [/undersuit|flightsuit|superheavy_suit/, "Undersuit (Armor)"],
  [/_jacket_/, "Jacket"], [/_shirt_/, "Shirt"], [/_pants_/, "Legs"], [/_shoes_/, "Shoes"], [/^carryable/, "Misc"], [/_(?:ballistic|laser|distortion|neutron|plasma|tachyon|mass)?(?:cannon|repeater|gatling|scattergun|driver)\w*_s\d/, "Weapon Gun"], [/_(?:pistol|smg|rifle|sniper|lmg|hmg|shotgun|glauncher|launcher|crossbow|melee|knife|medgun|multitool|tool|tractor)_/, "FPS Weapon"]];
const sorte = (cle) => { const k = String(cle || "").toLowerCase().replace(/^bp_craft_/, "") + (/_$/.test(cle) ? "" : "_"), x = SORTES.find(([r]) => r.test(k) || r.test(k.slice(0, -1))); return x ? x[1] : "Misc"; };
// Ceux que tout le monde a dès le départ
const DEPART = /^(?:S-38 (?:Pistol|Magazine)|P4-AR (?:Rifle|Magazine)|Field Recon Suit )/;

// Une ligne de la liste de FleetYards → un blueprint comme le wiki les donne. a : le même, déjà connu du wiki, garde ce que FleetYards ne dit pas
function plan(x, a) {
  const i = (x.materials || []).map((m) => ({ n: m.name }));
  return { id: String(x.scRef || "").toLowerCase(), fy: x.slug, n: x.name || (a && a.n) || "", ty: a ? a.ty : sorte(x.scKey), st: a ? a.st : "", g: a ? a.g : "", t: temps(x.craftTime || 0), def: a ? a.def : !!x.sourceUnknown && DEPART.test(x.name), m: a && a.m ? a.m : x.sourceUnknown ? 0 : 1, i: a && a.i.length ? a.i : i };
}

// La fiche d'un blueprint → { s : secondes, p : [les parties], src : [les missions] }
// Une partie : { n, m : matériau, scu ou q, min : qualité minimale, e : [{ k, n, d, f, a, b, plus, base, u }] }. De la qualité d à f, l'effet va de a à b :
// il multiplie, ou il s'ajoute (plus)
function recette(d) {
  const nb = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
  const p = (d.costSlots || []).slice().sort((a, b) => (a.position || 0) - (b.position || 0)).map((s) => {
    const o = (s.options || [])[0] || {}, q = nb(o.quantity) || 0;
    return { n: String(s.name || "").slice(0, 60), m: String((o.commodity || o.item || {}).name || "").slice(0, 60), ...(o.type === "item" ? { q } : { scu: q }), min: o.minQuality > 1 ? nb(o.minQuality) : 0,
      e: (s.modifiers || []).map((m) => ({ k: String(m.propertyKey || m.name || ""), n: String(m.name || ""), d: nb(m.startQuality) || 0, f: nb(m.endQuality) ?? 1000, a: nb(m.modifierAtStart), b: nb(m.modifierAtEnd), plus: /additive/.test(m.ramp || ""), base: nb(m.baseValue), u: String(m.unit || "") })).filter((m) => m.k && m.a != null && m.b != null) };
  }).filter((x) => x.m);
  const vus = new Set(), src = [];
  for (const s of d.sources || []) {
    const t = titre(s.missionName), k = s.orgName + "|" + t; if ((!t && !s.minPoints) || vus.has(k)) continue; vus.add(k);
    src.push({ t, f: s.orgName || "", r: s.minStanding || "", points: s.minPoints || 0, y: [...new Set((s.missions || []).flatMap((m) => (m.systems || []).map((z) => String(z.name || "").replace(/ System$/, ""))))].filter(Boolean) });
  }
  return { s: d.craftTime || 0, p, src };
}
// Quand deux parties demandent la même ressource, la liste du wiki en fait deux lignes : pareil ici
const ingredients = (r) => r.p.map((x) => ({ n: x.m, ...(x.q != null ? { q: x.q } : { scu: x.scu }) }));

// Les emplacements d'un vaisseau → la même fiche d'énergie que services/energie.js. FleetYards ne connaît ni les écrans du cockpit, ni le nombre de
// boucliers que le jeu alimente : deux, sauf si le vaisseau en a moins
function energie(m, brut) {
  const l = []; let total = 0;
  const va = (h, p) => {
    const c = h.component, t = (c && c.typeData) || {}, k = c && COL[c.type];
    if (k === "pwr" && t.powerBase > 0) { total += t.powerBase; l.push({ k, n: String(c.name || ""), min: t.powerBase, max: t.powerBase }); }
    else if (k && t.powerConsumption > 0) l.push({ k, n: String(c.name || ""), min: t.powerConsumption * (t.powerMinimumFraction || 0), max: t.powerConsumption });
    if (p < 6) for (const e of h.hardpoints || []) va(e, p + 1);
  };
  for (const h of brut || []) if (h && h.source === "game_files") va(h, 0);
  return total && l.length ? { classe: m.sc || "", total, l, actifs: Math.min(2, l.filter((x) => x.k === "shd").length), ecrans: [], fy: true } : null;
}

// Les échelles de réputation, sous le nom que leur donne le wiki
const ECHELLES = { factionreputationscope: "FactionReputation", reputationscope_hauling: "Hauling", reputationscope_courier: "Courier", reputationscope_security: "Security", reputationscope_bounty: "BountyHunter", reputationscope_bounty_bountyhuntersguild: "BountyHunter_BountyHuntersGuild", reputationscope_assassination: "Assassination", reputationscope_hiredmuscle: "HiredMuscle", reputationscope_technician: "Technician", reputationscope_wikelo: "Wikelo", missionproviderreputationscope_battaglia: "MissionProviderReputation_Battaglia" };
// Factions et missions → { ech, fy : { titre : [fiches des missions] } }. La clé d'une échelle porte le nom de la faction : FleetYards a ses propres identifiants
function reputations(factions, missions, noms, cle) {
  const ech = [], sorties = missions.filter((m) => m.released && !m.retired);
  for (const f of factions) {
    const l = (f.ladders || []).filter((x) => x.missionCount > 0 && !/affinity/.test(x.key)).map((x) => ({ x, r: (x.ranks || []).filter((r) => r.minReputation >= 0).map((r) => ({ n: r.name, min: r.minReputation, m: 0, p: 0, g: 0 })) })).filter((y) => y.r.length >= 3).sort((a, b) => b.x.missionCount - a.x.missionCount);
    for (const m of sorties) {
      if (!m.org || m.org.name !== f.name) continue;
      const y = l.find((z) => z.r.some((r) => r.n === m.minStanding)), r = y && y.r.find((z) => z.n === m.minStanding);
      if (r) { r.m++; if ((m.rewardKinds || []).includes("blueprint")) r.p++; }
    }
    for (const { x, r } of l) { const k = ECHELLES[x.key] || x.key.replace(/^reputationscope_/, ""); ech.push({ k: "@" + f.name + "|" + k, f: "@" + f.name, n: f.name, e: noms[k] || (/^MissionProvider/.test(k) ? "Contrats" : k.replace(/_/g, " ")), hors: f.alignment === "outlaw", hq: /^(?:n\/?a|tbd)$/i.test(f.headquarters || "") ? "" : f.headquarters || "", focus: /^(?:n\/?a|tbd)$/i.test(f.focus || "") ? "" : f.focus || "", r }); }
  }
  const fy = {}; for (const m of sorties) { if (!(m.rewardKinds || []).includes("reputation")) continue; const t = cle(titre(m.name)); if (!t) continue; const l = (fy[t] = fy[t] || []); if (l.length < 3) l.push(m.slug); }
  return { ech: ech.sort((a, b) => a.n.localeCompare(b.n)), fy };
}

class Secours {
  constructor(equipement) { this.eq = equipement; }
  // Toute une liste, quatre pages à la fois
  async tout(quoi) {
    const page = (n) => this.eq.lit(`${quoi}?perPage=100&page=${n}`), un = await page(1), n = Math.min(60, ((un.meta || {}).pagination || {}).totalPages || 1), l = [un.items || []], q = Array.from({ length: n - 1 }, (_, i) => i + 2);
    await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) { const k = q.shift(); l[k - 1] = (await page(k)).items || []; } }));
    return l.flat();
  }
  async plans(connus = []) {
    const par = new Map(connus.map((b) => [b.id, b])), l = (await this.tout("blueprints")).filter((x) => x.scRef && x.name && !x.retired).map((x) => plan(x, par.get(String(x.scRef).toLowerCase())));
    if (l.length < 500) throw new Error("liste incomplète");
    return l;
  }
  // Une recette, demandée quand on ouvre un blueprint. b : { id, n, fy : son adresse chez FleetYards, quand on la connaît }
  async recette(b) {
    const d = await this.eq.fiche("recettes/" + b.id, async () => {
      let slug = b.fy;
      if (!slug) { const l = (await this.eq.lit("blueprints?perPage=100&q[nameIn][]=" + encodeURIComponent(b.n))).items || []; slug = (l.find((x) => String(x.scRef).toLowerCase() === b.id) || {}).slug; }
      if (!slug) slug = ((await this.tout("blueprints")).find((x) => String(x.scRef).toLowerCase() === b.id) || {}).slug; // un nom écrit autrement
      if (!slug) throw new Error("FleetYards ne connaît pas ce blueprint");
      const brut = await this.eq.lit("blueprints/" + slug), r = recette(brut); if (!r.p.length) throw new Error("recette vide");
      if (r.p.some((p) => p.e.some((e) => e.k === "gpp_weapon_damage"))) r.arme = await this.arme(brut.craftable).catch(() => null);
      return [r];
    });
    return { ...d.l[0], at: d.at };
  }
  // Une arme : ses dégâts par seconde, et sa vraie cadence. Celle de la fiche compte parfois un autre mode de tir (FS-9 : 800, alors qu'elle tire à 650)
  async arme(c) {
    if (!c || !c.slug) return null;
    const f = await this.eq.lit((c.type === "Equipment" ? "equipment/" : "components/") + c.slug);
    if (c.type === "Equipment") return f.dps > 0 && f.alphaDamage > 0 ? { d: f.dps, c: Math.round((f.dps * 60) / f.alphaDamage) } : null;
    const v = chiffres("arme", f.typeData); return v && v.d ? { d: v.d, c: 0 } : null;
  }
  async energie(m) { return energie(m, await this.eq.lit(`models/${m.slug}/hardpoints`)); }
  // Ce que demande une pièce → { type, min, max }
  async conso(n) {
    const c = ((await this.eq.lit("components?perPage=20&q[nameIn][]=" + encodeURIComponent(n))).items || []).find((x) => plat(x.name) === plat(n) && x.typeData && COL[x.type]), t = c && c.typeData; if (!t) return null;
    if (c.type === "PowerPlant") return t.powerBase > 0 ? { k: "pwr", min: t.powerBase, max: t.powerBase } : null;
    return t.powerConsumption > 0 ? { k: COL[c.type], min: t.powerConsumption * (t.powerMinimumFraction || 0), max: t.powerConsumption } : null;
  }
  async reputations(noms, cle) {
    const l = (await this.eq.lit("factions")).filter((f) => f.missionCount > 0), out = [], q = [...l];
    await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) out.push(await this.eq.lit("factions/" + q.shift().slug)); }));
    const missions = await this.tout("missions"); if (out.length < 10 || missions.length < 200) throw new Error("liste incomplète");
    return reputations(out, missions, noms, cle);
  }
  // Ce que rapporte une mission → { « @Faction|échelle » : points }
  async gains(slug) {
    const o = {}, m = await this.eq.lit("missions/" + slug);
    for (const r of m.rewards || []) if (r.kind === "reputation" && r.amount > 0 && r.outcome !== "not_completed" && !/affinity/.test(r.ladderKey || "")) { const k = "@" + r.orgName + "|" + (ECHELLES[r.ladderKey] || String(r.ladderKey || "").replace(/^reputationscope_/, "")); o[k] = Math.max(o[k] || 0, r.amount); }
    return o;
  }
}
module.exports = { Secours, plan, recette, ingredients, energie, reputations, sorte, temps, titre };
