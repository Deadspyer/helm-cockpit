// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'énergie de chaque vaisseau et les écrans de son cockpit, d'après la base publique du Star Citizen Wiki : la puissance du power
// plant et la hauteur de chaque colonne. Les pièces que tu as montées (HANGAR › Loadout) remplacent celles d'origine.
// Mêmes nombres que dans le jeu sur un MOLE et un Nomad (28/12/2026). Le jeu, lui, ne dit rien de tout ça à Helm.
// Wiki en panne : FleetYards donne la même énergie (services/secours.js), mais pas les écrans du cockpit.
const { json } = require("./outils"), wiki = require("./wiki");

const API = wiki.API;
const COL = { FlightController: "thr", Shield: "shd", QuantumDrive: "qt", Radar: "rad", LifeSupportGenerator: "life", Cooler: "cool", WeaponGun: "wpn", PowerPlant: "pwr" };
const DE = { bouclier: "shd", generateur: "pwr", refroidisseur: "cool", quantique: "qt", radar: "rad", arme: "wpn" }; // sortes de HANGAR › Loadout
const HAUT = 20; // plus de carrés que ça ne se lisent plus
const plat = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
const conso = (e) => { const u = (((e || {}).resource_network || {}).usage || {}).power; return u && u.max > 0 ? { min: Number(u.min) || 0, max: Number(u.max) } : null; };

// « Screen_Left_Upper_RTT » → sa place sur un tableau de cinq colonnes et trois rangées. null : pas un écran à pages
function place(nom) {
  const n = String(nom || "").toLowerCase();
  if (!/mfd|rtt|screen/.test(n) || /radar|annunciator|hud|compass|decal|small|glass|door|comm/.test(n)) return null;
  const g = /left/.test(n), d = /right/.test(n);
  if (!g && !d && !/cent(er|re)/.test(n)) return null;
  const x = g ? (/outer/.test(n) ? 0 : 1) : d ? (/outer/.test(n) ? 4 : 3) : 2;
  return { x, y: /top/.test(n) ? 0 : /upper/.test(n) ? 1 : /lower|bottom/.test(n) ? 2 : 1 };
}
// Fiche brute → { classe, total, l: [{ k, n, min, max }], actifs (boucliers en service), ecrans: [{ x, y }] }
function reduire(v) {
  const l = [], ecrans = new Map(), g = (v.power && v.power.used_segments_grouped) || {};
  const va = (ports, p) => {
    for (const h of ports || []) {
      const e = h.equipped_item, k = e && COL[e.type], c = k && conso(e), ou = p < 2 && place(h.name);
      if (c) l.push({ k, n: String(e.name || ""), ...c });
      if (ou) ecrans.set(ou.x + "/" + ou.y, ou);
      if (p < 6) va(h.ports, p + 1);
    }
  };
  va(v.ports, 0);
  const shd = l.filter((x) => x.k === "shd"), un = Math.max(0, ...shd.map((x) => x.max));
  return { classe: v.class_name || "", total: Number(v.power && v.power.generation_segments) || 0, l, actifs: un ? Math.max(1, Math.min(shd.length, Math.round((g.Shield || un) / un))) : 0, ecrans: [...ecrans.values()] };
}
// → { total, cols: [{ s, max, min }] }, dans l'ordre des colonnes de COCKPIT. Une colonne par cooler, comme dans le jeu
function colonnes(f, l = f.l) {
  const de = (k) => l.filter((x) => x.k === k), somme = (k, c) => de(k).reduce((a, x) => a + x[c], 0), cols = [];
  const met = (s, max, min) => { max = Math.min(HAUT, Math.ceil(max - 0.001)); if (max > 0) cols.push(min == null ? { s, max } : { s, max, min: Math.min(max, Math.ceil(min)) }); };
  met("wpn", somme("wpn", "max")); // le minimum des armes n'est pas dans la base : le jeu en laisse un
  met("thr", somme("thr", "max"), Math.max(1, somme("thr", "min")));
  const b = de("shd").slice(0, f.actifs); // les autres boucliers sont de secours, sans courant
  met("shd", b.reduce((a, x) => a + x.max, 0), b.reduce((a, x) => a + x.min, 0));
  met("qt", somme("qt", "max")); met("rad", somme("rad", "max"), somme("rad", "min")); met("life", somme("life", "max"), somme("life", "min"));
  for (const x of de("cool")) met("cool", x.max, x.min);
  const usine = f.l.filter((x) => x.k === "pwr").reduce((a, x) => a + x.max, 0);
  return { total: Math.max(0, f.total + Math.round(somme("pwr", "max") - usine)), cols };
}

class Energie {
  constructor(equipement, fleet, secours = null) { this.eq = equipement; this.fleet = fleet; this.secours = secours; }
  // Un vaisseau pas encore sorti n'a pas de colonnes
  vaisseau(m) {
    const autre = async () => { const f = this.secours && await this.secours.energie(m); return f ? [f] : []; };
    return wiki.ouSecours(async () => { const l = await this.cherche(m, (v) => { const f = reduire(v); return f.total && f.l.length ? f : null; }); return l.length ? l : autre(); }, autre);
  }
  // La fiche d'un vaisseau, et ce que « garde » en retient (aussi pour services/soute.js) : [ça], ou [] si rien ne va
  async cherche(m, garde) {
    // Son identifiant dans le jeu d'abord, son nom ensuite
    for (const q of [m.sc, m.name].filter(Boolean)) {
      const r = await json(`${API}vehicles/${encodeURIComponent(q)}?include=ports`, { delai: 20000 }).catch((e) => { if (/404/.test(e.message)) return null; throw e; });
      const f = r && r.data && garde(r.data);
      if (f) return [f];
    }
    // Nom rangé autrement (« Constellation Mk IV Andromeda ») : une recherche, et tous ses mots doivent y être
    const mots = String(m.name || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), long = mots.reduce((a, b) => (b.length > a.length ? b : a), "");
    if (long.length < 4) return [];
    const c = ((await json(`${API}vehicles?filter[name]=${encodeURIComponent(long)}`, { delai: 20000 })).data || []).filter((x) => x.class_name && mots.every((w) => String(x.name).toLowerCase().includes(w))).sort((a, b) => a.name.length - b.name.length)[0];
    const r = c && await json(`${API}vehicles/${encodeURIComponent(c.class_name)}?include=ports`, { delai: 20000 }), f = r && r.data && garde(r.data);
    return f ? [f] : [];
  }
  piece(n) {
    return wiki.ouSecours(async () => {
      const r = await json(API + "items/" + encodeURIComponent(n), { delai: 15000 }), c = r && r.data && conso(r.data);
      if (!c) throw new Error("pièce inconnue");
      return [{ k: COL[r.data.type] || "", n, ...c }];
    }, async () => { const c = this.secours && await this.secours.conso(n); return c ? [{ n, ...c }] : []; });
  }
  // change : les pièces montées à la place de celles d'origine [{ k, o, n }] → { ok, classe, total, cols, ecrans, sans: [pièces inconnues] }
  async lit(slug, change = []) {
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) return { ok: false, msg: "vaisseau inconnu" };
    try {
      const m = ((await this.fleet.fiches()) || []).find((x) => x.slug === slug);
      if (!m) return { ok: false, msg: "vaisseau inconnu" };
      // Reprise chez FleetYards pendant une panne : redemandée au wiki dès qu'il revient, pour les écrans du cockpit
      const revenu = await wiki.aReprendre({ fy: true, at: 0 }), f = (await this.eq.fiche("energie/" + slug, () => this.vaisseau(m), undefined, (d) => !(revenu && d.l[0].fy && Date.now() - d.at > 6 * 3600e3))).l[0], l = f.l.map((x) => ({ ...x })), sans = [];
      for (const c of change.filter((x) => DE[x.k]).slice(0, 40)) {
        const i = l.findIndex((x) => !x.neuf && x.k === DE[c.k] && plat(x.n) === plat(c.o)); if (i < 0) continue;
        const p = await this.eq.fiche("conso/" + plat(c.n), () => this.piece(c.n)).then((d) => d.l[0]).catch(() => null);
        if (p) l[i] = { ...p, k: DE[c.k], neuf: true }; else sans.push(c.n);
      }
      return { ok: true, classe: f.classe, actifs: f.actifs, ...colonnes(f, l), ecrans: f.ecrans, sans };
    } catch (e) { return { ok: false, msg: e.message }; }
  }
}
module.exports = { Energie, reduire, colonnes };
