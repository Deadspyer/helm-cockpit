// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La soute de chaque vaisseau : ses grilles, en cases de 1,25 m (1 SCU), avec leur vraie place dans le vaisseau, et celles que ses
// modules ajoutent. D'après FleetYards ; un vaisseau qu'il ne détaille pas est repris du Star Citizen Wiki, sans la place des grilles.
// Repère : u vers la gauche du vaisseau, v vers l'arrière, h vers le haut.
const CASE = 1.25;
const cases = (m) => Math.round((Number(m) || 0) / CASE), rond = (n) => Math.round((n / CASE) * 100) / 100;
const trois = (l) => Array.isArray(l) && l.length >= 3 && l.every(Number.isFinite);

function tourne([x, y, z], [a, b, c, w]) {
  const t = [2 * (b * z - c * y), 2 * (c * x - a * z), 2 * (a * y - b * x)];
  return [x + w * t[0] + b * t[2] - c * t[1], y + w * t[1] + c * t[0] - a * t[2], z + w * t[2] + a * t[1] - b * t[0]];
}
// Une grille de FleetYards → { n, max, lu, lv, lh, u, v, h }. Sans place connue : ni u, ni v, ni h
function grille(g) {
  const d = g.dimensions || {}, e = [cases(d.x), cases(d.z), cases(d.y)]; if (e.some((n) => n < 1)) return null; // largeur, hauteur, longueur
  const o = { n: String(g.name || "").replace(/hardpoint_/g, "").slice(0, 60), max: Math.min(32, Number((g.maxContainerSize || {}).size) || 1) };
  if (!trois(g.position)) return { ...o, lu: e[0], lv: e[2], lh: e[1] };
  // Posée de travers (les bras d'un Hull) : ramenée à l'axe du vaisseau le plus proche
  const q = Array.isArray(g.orientation) && g.orientation.length === 4 ? g.orientation : [0, 0, 0, 1], s = trois(g.size) ? g.size : e.map((n) => n * CASE), axe = [], paires = [];
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((v, i) => tourne(v, q).forEach((n, k) => paires.push([Math.abs(n), i, k])));
  for (const [, i, k] of paires.sort((a, b) => b[0] - a[0])) if (axe[k] == null && !axe.includes(i)) axe[k] = i;
  const [x, y, z] = g.position, moitie = axe.map((i) => s[i] / 2);
  return { ...o, lu: e[axe[0]], lv: e[axe[2]], lh: e[axe[1]], u: rond(-x - moitie[0]), v: rond(z - moitie[2]), h: rond(y - moitie[1]) };
}
const grilles = (l) => (Array.isArray(l) ? l : []).map(grille).filter(Boolean);
// Fiche du wiki → les mêmes grilles, sans leur place. null : ce vaisseau n'y a pas de soute
const reduire = (v) => { const l = (Array.isArray(v.cargo_grids) ? v.cargo_grids : []).map((g) => ({ n: "", max: Number(g.max_scu_box) || 1, lu: cases(g.width), lv: cases(g.length), lh: cases(g.height) })).filter((g) => g.lu > 0 && g.lv > 0 && g.lh > 0); return { l }; };

// Les portes connues (main/donnees/soutes.json) : { nose: "avant", module: "droite" } → p, le côté par où cette grille se charge
// Un texte vide vaut pour toutes. max : la plus grosse caisse du vaisseau, quand elle est plus petite que ce que ses grilles laissent croire
const avecPortes = (l, p, max) => (p || max ? l.map((g) => { const k = Object.keys(p || {}).find((t) => g.n.toLowerCase().includes(t)); return { ...g, ...(k == null ? {} : { p: p[k] }), ...(max ? { max: Math.min(g.max, max) } : {}) }; }) : l);

class Soute {
  constructor(equipement, fleet, energie, connues = () => ({ portes: {} })) { this.eq = equipement; this.fleet = fleet; this.energie = energie; this.connues = connues; }
  async prend(m) {
    const f = await this.eq.lit("models/" + m.slug), l = grilles(f && f.cargoHolds);
    const r = f && f.hasModules ? await this.eq.lit(`models/${m.slug}/modules`).catch(() => null) : null;
    const modules = (Array.isArray(r) ? r : (r && r.items) || []).map((x) => ({ nom: String(x.name || "").slice(0, 60), lieu: String(x.slot || ""), l: grilles(x.cargoHolds) })).filter((x) => x.nom && x.l.length);
    if (l.length || modules.length) return [{ l, modules }];
    const w = (await this.energie.cherche(m, reduire).catch(() => []))[0];
    return [{ l: (w && w.l) || [], modules: [] }];
  }
  // → { ok, slug, nom, l, modules : [{ nom, lieu, l }] }. Ni grille ni module : ce vaisseau n'a pas de soute
  async lit(slug) {
    if (!/^[a-z0-9-]{1,80}$/.test(slug)) return { ok: false, msg: "vaisseau inconnu" };
    try {
      const m = ((await this.fleet.fiches()) || []).find((x) => x.slug === slug);
      if (!m) return { ok: false, msg: "vaisseau inconnu" };
      const f = (await this.eq.fiche("soutes/" + slug, () => this.prend(m))).l[0];
      const d = this.connues(), p = d.portes[slug], c = (d.caisses || {})[slug]; return { ok: true, slug, nom: m.name, l: avecPortes(f.l, p, c), modules: f.modules.map((x) => ({ ...x, l: avecPortes(x.l, p, c) })) };
    } catch (e) { return { ok: false, msg: e.message }; }
  }
}
module.exports = { Soute, grille, grilles, reduire, avecPortes };
