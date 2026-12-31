// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le calcul de LOGISTIQUE › CARGO, sans écran : l'ordre des arrêts (ramasser avant de livrer, sans dépasser la soute, au plus court) et la
// place de chaque caisse, pour que ce qui sort en premier reste devant, même quand tu ramasses à plusieurs endroits.
// Une case = 1 SCU (1,25 m). x : largeur, y : du fond (0) à son accès, z : hauteur. Les grilles viennent de core/soute-plan.js :
// { w, l, h, max (0 : rien n'y va), libre (on l'atteint de partout), passage (remplie en dernier), vois (ses voisines collées) }.
export const TAILLES = [[32, 2, 8, 2], [24, 2, 6, 2], [16, 2, 4, 2], [8, 2, 2, 2], [4, 2, 2, 1], [2, 1, 2, 1], [1, 1, 1, 1]];
const FORME = new Map(TAILLES.map((t) => [t[0], t]));
export const LOTS_MAX = 28, CAISSES_MAX = 420;
// Les tailles qui entrent vraiment dans une de ces grilles, la plus grosse d'abord
const entre = ([s, w, l, h], g) => s <= g.max && h <= g.h && ((w <= g.w && l <= g.l) || (l <= g.w && w <= g.l));
export const possibles = (G) => TAILLES.filter((t) => G.some((g) => entre(t, g))).map(([s]) => s);
// 47 SCU, en caisses de 16 au plus → [16, 16, 8, 4, 2, 1]
export function caisses(scu, max, ok = null) { const l = []; for (const [s] of TAILLES) while (s <= max && scu >= s && (!ok || ok.includes(s))) { l.push(s); scu -= s; } return l; }
// Ta propre marchandise, où tu choisis tes caisses : les grosses là où elles entrent, les petites dans ce qui reste, pour tout prendre d'un coup.
// D'abord la soute pavée au plus gros, puis ce qu'il en faut : 46 SCU dans un Cutlass → [16, 16, 2, 2, 2, 2, 2, 2, 1, 1]
function pave(w, l, h, max) {
  for (const [s, a, b, c] of TAILLES) if (s <= max && c <= h) {
    let mieux = null;
    for (const [x, y] of a === b ? [[a, b]] : [[a, b], [b, a]]) if (x <= w && y <= l) {
      const i = Math.floor(w / x), j = Math.floor(l / y), k = Math.floor(h / c), p = [...Array(i * j * k).fill(s), ...pave(w - i * x, l, h, max), ...pave(i * x, l - j * y, h, max), ...pave(i * x, j * y, h - k * c, max)];
      if (!mieux || p.length < mieux.length) mieux = p;
    }
    if (mieux) return mieux;
  }
  return [];
}
export function melange(scu, G, max) {
  const l = []; for (const s of G.flatMap((g) => (g.max ? pave(g.w, g.l, g.h, Math.min(g.max, max)) : [])).sort((a, b) => b - a)) if (scu >= s) { l.push(s); scu -= s; }
  return [...l, ...caisses(scu, 4)].sort((a, b) => b - a);
}
// Des caisses comptées à la main : { 32: 15, 16: 1 } ↔ « 15x32 1x16 » ↔ [32, 32…, 16]
export const compte = (l) => { const m = {}; for (const s of l) m[s] = (m[s] || 0) + 1; return m; };
export const ecris = (m) => TAILLES.filter(([s]) => m[s] > 0).map(([s]) => `${m[s]}x${s}`).join(" ");
export const lis = (c) => String(c || "").split(" ").flatMap((x) => { const [n, s] = x.split("x").map(Number); return FORME.has(s) && n > 0 ? Array(Math.min(n, 999)).fill(s) : []; });
const volume = (G) => G.reduce((a, g) => a + (g.max ? g.w * g.l * g.h : 0), 0);

// ------------------------------------------------------------------ l'ordre des arrêts
// lots : [{ de, vers, scu, abord }], des numéros de lieux. gm[a][b] et depuis[b] : les distances. serres : [{ place, n : les SCU de chaque
// lot }], les grosses caisses que toutes les grilles n'acceptent pas. → les meilleures routes
export function routes(lots, gm, depuis, place, combien = 24, serres = []) {
  const n = lots.length, m = gm.length, plein = 2 ** n - 1, dep = Array(m).fill(0), arr = Array(m).fill(0), out = [];
  lots.forEach((l, i) => { if (!l.abord) dep[l.de] |= 1 << i; arr[l.vers] |= 1 << i; });
  let vus = 0, borne = Infinity;
  const bits = (x) => { const r = []; for (let i = 0; i < n; i++) if (x & (1 << i)) r.push(i); return r; };
  const va = (ou, pris, livres, charge, long, chemin) => {
    if (long >= borne || ++vus > 60000) return;
    if (livres === plein) { out.push({ gm: long, arrets: chemin }); out.sort((a, b) => a.gm - b.gm); if (out.length > combien) out.length = combien; if (out.length === combien) borne = out[combien - 1].gm; return; }
    const suite = [];
    for (let s = 0; s < m; s++) {
      if (s === ou) continue;
      const poses = pris & ~livres & arr[s], dispo = dep[s] & ~pris; if (!poses && !dispo) continue;
      let c = charge, montes = 0; for (const i of bits(poses)) c -= lots[i].scu;
      const la = serres.map((z) => bits(pris & ~livres & ~poses).reduce((a, i) => a + z.n[i], 0));
      for (const i of bits(dispo)) if (c + lots[i].scu <= place && serres.every((z, k) => la[k] + z.n[i] <= z.place)) { c += lots[i].scu; montes |= 1 << i; serres.forEach((z, k) => { la[k] += z.n[i]; }); }
      if (poses || montes) suite.push({ s, poses, montes, c, d: ou < 0 ? depuis[s] : gm[ou][s] });
    }
    suite.sort((a, b) => a.d - b.d);
    for (const x of suite) va(x.s, pris | x.montes, livres | x.poses, x.c, long + x.d, [...chemin, { ou: x.s, gm: x.d, poses: bits(x.poses), montes: bits(x.montes) }]);
  };
  const deja = lots.reduce((a, l, i) => (l.abord ? a | (1 << i) : a), 0);
  va(-1, deja, 0, lots.reduce((a, l) => a + (l.abord ? l.scu : 0), 0), 0, []);
  return out;
}

// ------------------------------------------------------------------ la place des caisses
const touche = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;
// b empêche-t-elle de sortir a ? Posée dessus, ou entre a et son accès à la même hauteur, dans sa grille ou dans une voisine collée
export function gene(a, b, G) {
  if (a === b) return false;
  const g = G[a.g], d = a.g === b.g ? [0, 0, 0] : g.vois && g.vois[b.g]; if (!d) return false;
  const x = b.x + d[0], y = b.y + d[1], z = b.z + d[2];
  return touche(a.x, a.x + a.w, x, x + b.w) && ((touche(a.y, a.y + a.l, y, y + b.l) && z >= a.z + a.h) || (!g.libre && y >= a.y + a.l && touche(a.z, a.z + a.h, z, z + b.h)));
}
// Ce qu'il faut sortir pour atteindre ces caisses, et remettre ensuite
export function devant(pars, a, G) {
  const vus = new Set(), file = [...pars];
  while (file.length) { const c = file.pop(); for (const b of a) if (!pars.includes(b) && !vus.has(b) && gene(c, b, G)) { vus.add(b); file.push(b); } }
  return [...vus];
}
function place(c, a, G, sortie, R, alea) {
  const [, w0, l0, h] = FORME.get(c.s); let mieux = null;
  for (let i = 0; i < G.length; i++) {
    const g = G[i]; if (c.s > g.max || h > g.h) continue;
    const la = a.filter((b) => b.g === i), autour = g.vois ? a.filter((b) => b.g === i || g.vois[b.g]) : la; let tient = false;
    for (const [w, l] of w0 === l0 ? [[w0, l0]] : [[w0, l0], [l0, w0]]) for (let z = 0; z + h <= g.h; z++) for (let x = 0; x + w <= g.w; x++) for (let y = 0; y + l <= g.l; y++) {
      const p = { g: i, x, y, z, w, l, h, s: c.s, lot: c.lot };
      if (la.some((b) => touche(x, x + w, b.x, b.x + b.w) && touche(y, y + l, b.y, b.y + b.l) && touche(z, z + h, b.z, b.z + b.h))) continue;
      if (z) { let port = 0; for (const b of la) if (b.z + b.h === z) port += Math.max(0, Math.min(x + w, b.x + b.w) - Math.max(x, b.x)) * Math.max(0, Math.min(y + l, b.y + b.l) - Math.max(y, b.y)); if (port < w * l) continue; } // posée sur du plein
      let mal = 0, passe = true;
      for (const b of autour) { if (gene(p, b, G)) { passe = false; break; } if (gene(b, p, G) && sortie[b.lot] < sortie[c.lot]) mal++; } // on ne traverse pas ce qui est déjà là
      if (!passe) continue; tient = true;
      const n = mal * 1000 + y * R.fond + z * R.haut + (x % 2) * 0.4 + Math.abs(x - (sortie[c.lot] % 2 ? 0 : g.w - w)) * R.file + (w !== w0 ? R.travers : 0) + i * R.grille + (g.passage ? R.passage : 0) + (R.juste && g.max > c.s ? R.juste * Math.log2(g.max / c.s) : 0) + alea() * R.bruit;
      if (!mieux || n < mieux.n) mieux = { n, p };
    }
    if (tient && !la.length && !g.passage && !R.juste) break; // la première soute vide vaut les suivantes
  }
  return mieux && mieux.p;
}
function charge(route, lots, G, bord, R, alea) {
  const sortie = lots.map((_, i) => route.arrets.findIndex((r) => r.poses.includes(i))), etapes = []; let a = bord.map((c) => ({ ...c })), bouge = 0;
  for (const r of route.arrets) {
    const sort = a.filter((c) => r.poses.includes(c.lot)), gener = devant(sort, a, G); bouge += gener.length;
    a = a.filter((c) => !sort.includes(c));
    // Ce qui part le plus tard d'abord, et le plus gros
    const l = r.montes.flatMap((i) => lots[i].boites.map((s) => ({ lot: i, s }))).sort((p, q) => (R.gros ? q.s - p.s || sortie[q.lot] - sortie[p.lot] : sortie[q.lot] - sortie[p.lot] || q.s - p.s)), entre = [];
    for (const c of l) { const p = place(c, a, G, sortie, R, alea); if (!p) return null; a.push(p); entre.push(p); }
    etapes.push({ sort, bouge: gener, entre });
  }
  return { bouge, etapes };
}
const souffle = () => new Promise((r) => setTimeout(r, 0));
async function range(route, lots, G, bord, fin, suite) {
  let g = 7, mieux = null, t = performance.now(); const alea = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let e = 0; e < 240; e++) {
    const r = charge(route, lots, G, bord, e ? { fond: 0.4 + alea() * 3, haut: alea() * 3, file: alea() * 4, bruit: alea() * 2, travers: alea() * 4, grille: alea() * (e % 3 === 1 ? 1.5 : 12), gros: e % 4 === 0, passage: e % 3 === 1 ? 0 : 80, juste: e % 3 === 1 ? 20 + alea() * 60 : 0 } : { fond: 2, haut: 1, file: 0, bruit: 0, travers: 1, grille: 6, passage: 80, juste: 0 }, alea); // juste : les petites caisses vont là où les grosses n'entrent pas
    if (r && (!mieux || r.bouge < mieux.bouge)) mieux = r;
    if ((mieux && !mieux.bouge) || performance.now() > fin) break;
    if (performance.now() - t > 12) { await souffle(); if (!suite()) return null; t = performance.now(); } // l'écran reste fluide
  }
  return mieux;
}
const grosses = (l, s) => l.reduce((a, x) => a + (x >= s ? x : 0), 0);
// Un lot plus gros que la place : en plusieurs voyages. etroit : [{ s, place }], la place qu'ont les caisses de s SCU et plus
function coupe(lots, place, etroit) {
  return lots.flatMap((l) => {
    if (l.abord || (l.scu <= place && etroit.every((z) => grosses(l.boites, z.s) <= z.place))) return [l];
    const out = []; let b = [], n = 0; for (const s of l.boites) { if (b.length && (n + s > place || etroit.some((z) => s >= z.s && grosses(b, z.s) + s > z.place))) { out.push(b); b = []; n = 0; } b.push(s); n += s; } if (b.length) out.push(b);
    return out.map((boites) => ({ ...l, boites, scu: boites.reduce((a, s) => a + s, 0) }));
  });
}
// lots : [{ de, vers, scu, max, plaf, fixe, abord }] (max : la taille choisie, plaf : la plus grosse que le comptoir vend, fixe : ses caisses, comptées à la main), bord : les caisses déjà posées. budget : le temps de calcul, en millisecondes.
// → { lots (coupés au besoin), arrets, etapes, gm, bouge, cap }, ou { non : "trop" | "place" }. null : arrêté en route
// cap : la plus grosse caisse retenue pour les livraisons dont tu n'as pas donné la taille. De grosses caisses qui demandent des
// voyages en plus (une seule soute les accepte) : la taille d'en dessous est essayée
export async function tournee(lots, o) {
  const ok = possibles(o.G), libre = lots.some((l) => !l.abord && !l.max && !l.fixe), tout = volume(o.G); let r = { non: "place" }, mieux = null, peu = 0;
  for (const cap of libre ? ok.slice(0, 4) : [32]) {
    r = await essaie(lots, { budget: 600, bord: [], suite: () => true, ...o }, ok, cap); if (!r) return r; if (r.non === "trop") break; if (r.non) continue;
    if (!mieux || r.arrets.length < mieux.arrets.length - 1) mieux = { ...r, cap: libre ? cap : 0 };
    // Le moins d'arrêts possible, si toute la soute prenait toutes les caisses
    if (!peu) { const c = coupe(lots.map((l) => ({ ...l, boites: caisses(l.scu, 8) })), tout, []), R = c.length > LOTS_MAX ? [] : routes(c, o.gm, o.depuis, tout); peu = R.length ? Math.min(...R.map((x) => x.arrets.length)) : 99; }
    if (mieux.arrets.length <= peu + 1) break;
  }
  if (r.non !== "trop" && (!mieux || mieux.arrets.length > peu || mieux.cap < ok[0]) && lots.some(aMoi)) {
    const m = await essaie(lots, { budget: 600, bord: [], suite: () => true, ...o }, ok, ok[0], true); if (!m) return m;
    const nb = (x) => x.lots.reduce((n, l) => n + l.boites.length, 0), d = mieux && !m.non ? m.arrets.length - mieux.arrets.length : 0;
    if (!m.non && (!mieux || d < 0 || (!d && nb(m) < nb(mieux)))) return { ...m, cap: ok[0], mix: true };
  }
  return mieux || r;
}
export const aMoi = (l) => !l.id && !l.abord && !l.max && !l.fixe; // achetée au comptoir : tu en choisis les caisses, un contrat les impose
async function essaie(lots, { G, gm, depuis, bord, budget, suite }, ok, cap, mix = false) {
  const tout = volume(G), L = lots.map((l) => ({ ...l, boites: l.abord ? [] : l.fixe || (mix && aMoi(l) ? melange(l.scu, G, Math.min(cap, l.plaf || 32)) : caisses(l.scu, l.max || Math.min(cap, l.plaf || 32), ok)) }));
  if (L.length > LOTS_MAX || L.reduce((a, l) => a + l.boites.length, 0) > CAISSES_MAX) return { non: "trop" };
  if (!tout) return { non: "place" };
  const fin = performance.now() + budget, etroit = TAILLES.map((t) => ({ s: t[0], place: G.reduce((a, g) => a + (entre(t, g) ? g.w * g.l * g.h : 0), 0) })).filter((z) => z.place && z.place < tout);
  // Des caisses hautes de deux cases ne remplissent pas une soute de trois : au besoin, on compte moins de place, donc plus d'arrêts
  for (const f of [1, 0.85, 0.7, 0.55, 0.4]) {
    const E = etroit.map((z) => ({ s: z.s, place: z.place * f })), l = coupe(L, Math.floor(tout * f), E); if (l.length > LOTS_MAX) return { non: "trop" };
    let mieux = null;
    const R = routes(l, gm, depuis, tout * f, 24, E.map((z) => ({ place: z.place, n: l.map((x, i) => grosses(x.abord ? bord.filter((c) => c.lot === i).map((c) => c.s) : x.boites, z.s)) })).filter((z) => z.n.reduce((a, n) => a + n, 0) > z.place));
    for (const r of R) {
      if (mieux && (r.gm > mieux.gm * 1.35 || performance.now() > fin)) break;
      const s = await range(r, l, G, bord, Math.min(fin, performance.now() + budget / 4), suite);
      if (!suite()) return null;
      // La route la plus courte, sauf si une route à peine plus longue évite de bouger des caisses
      if (s) { const x = { lots: l, ...r, ...s, cout: r.gm * (1 + 0.02 * s.bouge) + s.bouge * 0.5 }; if (!mieux || x.cout < mieux.cout) mieux = x; if (!s.bouge) break; }
      else if (performance.now() > fin) break;
    }
    if (mieux) return mieux;
  }
  return { non: "place" };
}
