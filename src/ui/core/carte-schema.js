// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les dessins de l'écran CARTE autour des planètes : le système vu de trois quarts, une planète et ses lunes, les anneaux, les points de
// Lagrange et les jump points. Tout est posé à son vrai angle ; les distances sont un schéma. Scène de 900 × 631 (LA × HA).
import { RAD, demi } from "./carte-calcul.js";
import { boule } from "./carte-globe.js";

export const LA = 900, HA = 631, X0 = 450, Y0 = 326, PLAT = 0.46;
const TOUR = Math.PI * 2, BORD = 415, VISE = "#58f0d8";
export const mot = (c, x, X, Y, col = "#fff", t = 20) => { c.font = `700 ${t}px Rajdhani, sans-serif`; c.textAlign = "center"; c.lineWidth = 5; c.lineJoin = "round"; c.strokeStyle = "#000c"; c.strokeText(x, X, Y); c.fillStyle = col; c.fillText(x, X, Y); };
const halo = (c, x, y, r0, r1, col) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + "00"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r1, 0, TOUR); c.fill(); };
const rond = (c, x, y, r, fond, trait, l) => { c.beginPath(); c.arc(x, y, r, 0, TOUR); if (fond) { c.fillStyle = fond; c.fill(); } if (trait) { c.strokeStyle = trait; c.lineWidth = l; c.stroke(); } };
export const fond = (c) => { c.clearRect(0, 0, LA, HA); for (let i = 0; i < 90; i++) { c.globalAlpha = 0.1 + ((i * 7) % 10) / 26; c.fillStyle = "#cfeeff"; c.fillRect((i * 211) % LA, (i * 97) % HA, 2, 2); } c.globalAlpha = 1; };
const anneau = (c, o, k, al, l = 2, col = "#39c4ff") => { c.strokeStyle = col; c.globalAlpha = al; c.lineWidth = l; c.beginPath(); c.ellipse(X0, Y0, o, o * k, 0, 0, TOUR); c.stroke(); c.globalAlpha = 1; };
const lieu = (o, a, k = PLAT) => [X0 + Math.cos(a * RAD) * o, Y0 + Math.sin(a * RAD) * o * k, Math.sin(a * RAD)];
export const toi = (c, x, y, t) => { y -= 4 * Math.sin(t * 3); mot(c, "TOI", x, y - 14, "#ffd27a", 20); c.fillStyle = "#ffd27a"; c.beginPath(); c.moveTo(x - 9, y - 8); c.lineTo(x + 9, y - 8); c.lineTo(x, y + 5); c.closePath(); c.fill(); };

// Les cailloux sont un dessin : aucun n'est un vrai astéroïde du jeu
const hasard = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, CAILLOUX = Array.from({ length: 1700 }, (_, i) => [hasard(i, 1) * TOUR, hasard(i, 2), hasard(i, 3), 0.35 + hasard(i, 4) * 0.65]), TEINTES = ["#e9d9b8", "#bda98a", "#8fa3ad"];
export function roches(c, n, r0, r1, k, X, Y, a0, devant, gros, haut = 3) {
  for (let i = 0; i < n; i++) {
    const q = CAILLOUX[i], a = q[0] + a0, z = Math.sin(a); if (devant !== undefined && z > 0 !== devant) continue;
    const r = r0 + (r1 - r0) * q[1], T = gros * (0.6 + q[2] * 0.9) * (1 + z * 0.25);
    c.globalAlpha = q[3] * (0.62 + z * 0.3); c.fillStyle = TEINTES[i % 3]; c.fillRect(X + Math.cos(a) * r - T / 2, Y + z * r * k + (q[2] - 0.5) * haut - T / 2, T, T);
  }
  c.globalAlpha = 1;
}
// La place d'un mot, pour que deux noms ne se marchent pas dessus
const boite = (c, x, X, Y, t) => { c.font = `700 ${t}px Rajdhani, sans-serif`; const l = c.measureText(x).width + 8; return [X - l / 2, Y - t, l, t + 5]; };
const seTouchent = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
// Les stations au-dessus d'un astre : un carré, et leur nom là où c'est libre (pris : les noms déjà écrits). h : le haut de l'astre. Rend la hauteur prise, pour TOI
function stations(c, L, x, h, touche, t, pris) {
  let haut = 0;
  for (const [i, s] of L.entries()) {
    const X = x + (i - (L.length - 1) / 2) * 24, l = boite(c, s.n, 0, 0, t)[2] / 2 + 10, [p, b] = [[X, h - 29], [X + l, h - 9], [X - l, h - 9], [X, h - 49], [X, h - 69]].map((p) => [p, boite(c, s.n, p[0], p[1], t)]).find(([p, b]) => b[0] > 4 && b[0] + b[2] < LA - 4 && !pris.some((q) => seTouchent(b, q))) || [[X, h - 29], boite(c, s.n, X, h - 29, t)];
    c.fillStyle = "#04161f"; c.strokeStyle = "#a9e4ff"; c.lineWidth = 2; c.beginPath(); c.rect(X - 6, h - 20, 12, 12); c.fill(); c.stroke(); mot(c, s.n, p[0], p[1], "#e6faff", t); pris.push(b); touche.push([X, h - 14, "lieu", s.n, 24, Math.sign(p[0] - X)]); haut = Math.max(haut, p[0] === X ? h - p[1] + 13 : 22);
  }
  return haut;
}
function astre(c, nom, x, y, r, e) {
  const g = c.createRadialGradient(x, y, r * 0.8, x, y, r + 16); g.addColorStop(0, "#4cc8ff77"); g.addColorStop(1, "#4cc8ff00"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r + 16, 0, TOUR); c.fill();
  rond(c, x, y, r - 0.5, "#091218"); const b = boule(nom, r > 60 ? 92 : 40, e.nuit, e.ms, e.pret); if (b) c.drawImage(b, x - r, y - r, r * 2, r * 2);
}

// Le trajet quantique, d'un point à l'autre : [x, y, rayon]. saut : { part, cale (0 à 1, avant de partir), dit }
function trajet(c, a, b, saut, t) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < a[2] + b[2] + 20) return;
  const ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, x0 = a[0] + ux * (a[2] + 8), y0 = a[1] + uy * (a[2] + 8), l = d - a[2] - b[2] - 18, k = saut.cale == null ? Math.max(0, Math.min(1, saut.part)) : 0, x = x0 + ux * l * k, y = y0 + uy * l * k;
  c.save(); c.lineCap = "round"; c.strokeStyle = "#04121a"; c.lineWidth = 8; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + ux * l, y0 + uy * l); c.stroke();
  c.strokeStyle = "#ffd27a"; c.lineWidth = 3; c.setLineDash([3, 11]); c.lineDashOffset = -t * 26; c.beginPath(); c.moveTo(x, y); c.lineTo(x0 + ux * l, y0 + uy * l); c.stroke(); c.setLineDash([]); if (k > 0) { c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke(); }
  halo(c, x, y, 3, 24, "#ffd27a99"); c.translate(x, y); c.rotate(Math.atan2(uy, ux)); c.fillStyle = "#fff"; c.strokeStyle = "#04121a"; c.lineWidth = 2; c.beginPath(); c.moveTo(15, 0); c.lineTo(-10, 10); c.lineTo(-5, 0); c.lineTo(-10, -10); c.closePath(); c.fill(); c.stroke(); c.restore();
  const X = Math.max(90, Math.min(LA - 90, x)); mot(c, saut.dit, X, Math.abs(ux) > 0.5 ? y - 20 : y + 6 + (y < Y0 ? 34 : -30), "#ffd27a", 22);
}

// Un système prêt à dessiner : la distance à l'étoile (millions de km) devient un rayon à l'écran, les planètes à intervalles égaux
// vue : de combien de degrés le système est tourné à l'ouverture
export function prepare(s, astres, ceintures, paliers, vue = 0) {
  const n = s.planetes.length, max = Math.max(1, ...s.planetes.map((p) => p.d)), pas = [[0, 0], ...(paliers || s.planetes.map((p, i) => [p.d, n > 1 ? 118 + (i * 254) / (n - 1) : 245])), [max * 1.43, 440]];
  const ech = (d) => { let i = 1; while (i < pas.length - 1 && d > pas[i][0]) i++; const [a, b] = [pas[i - 1], pas[i]]; return Math.min(440, a[1] + ((d - a[0]) / (b[0] - a[0] || 1)) * (b[1] - a[1])); };
  return { ...s, ech, vue, planetes: s.planetes.map((p) => ({ ...p, o: ech(p.d), t: 17 + 4 * Math.log2(1 + ((astres[p.n] || {}).rayon || 400) / 600) })), ceintures: ceintures.filter((x) => x.s === s.id) };
}

// Un jump point : l'entonnoir d'un trou de ver, vu de trois quarts, qui s'enfonce loin de l'étoile
function porte(c, nom, p, t) {
  const [x, y] = p, bas = p[2] > 0, u = Math.atan2(y - Y0, x - X0), ux = Math.cos(u), uy = Math.sin(u), ray = (s) => 3 + 25 * Math.pow(1 - s, 1.9), prof = (s) => 46 * Math.pow(s, 0.85), pt = (s, a) => { const r = ray(s), e = prof(s) + Math.cos(a) * r * 0.5, w = Math.sin(a) * r; return [x + ux * e - uy * w, y + uy * e + ux * w]; }, cercle = (s) => { c.beginPath(); c.ellipse(x + ux * prof(s), y + uy * prof(s), ray(s) * 0.5, ray(s), u, 0, TOUR); };
  halo(c, x, y, 6, 46, "#39c4ff77");
  c.beginPath(); for (let k = 0; k <= 20; k++) c.lineTo(...pt(k / 20, TOUR / 4)); for (let k = 20; k >= 0; k--) c.lineTo(...pt(k / 20, -TOUR / 4)); c.closePath(); const g = c.createLinearGradient(x, y, x + ux * 46, y + uy * 46); g.addColorStop(0, "#062233"); g.addColorStop(0.55, "#1779a8"); g.addColorStop(1, "#d3f4ff"); c.fillStyle = g; c.fill(); cercle(0); c.fillStyle = "#030e17"; c.fill();
  c.lineWidth = 1.1; for (let b = 0; b < 10; b++) { c.strokeStyle = b % 2 ? "#4cc8ff99" : "#d9f5ffaa"; c.beginPath(); for (let k = 0; k <= 16; k++) c.lineTo(...pt(k / 16, (b * TOUR) / 10 + t * 0.5 + (k / 16) * 2.6)); c.stroke(); }
  for (let k = 0; k < 6; k++) { const s = (k / 6 + t * 0.07) % 1; c.globalAlpha = Math.min(1, s * 5) * (0.35 + 0.5 * s); c.strokeStyle = "#8fdcff"; c.lineWidth = 1.2; cercle(s); c.stroke(); } c.globalAlpha = 1;
  halo(c, x + ux * 46, y + uy * 46, 0, 15, "#e6f9ffee");
  c.shadowColor = "#4cc8ff"; c.shadowBlur = 12; c.strokeStyle = "#d9f5ff"; c.lineWidth = 2.4; cercle(0); c.stroke(); c.shadowBlur = 0;
  const X = Math.max(56, Math.min(LA - 56, x + ux * 14)), Y = bas ? y + Math.max(26, uy * 46 + 10) : y + Math.min(-32, uy * 46 - 14); mot(c, nom.toUpperCase(), X, bas ? Y + 18 : Y - 22, "#fff", 21); mot(c, "JUMP POINT", X, bas ? Y + 36 : Y - 4, "#8fdcff", 16);
}
// L'étiquette du point choisi dans l'espace
function etiquette(c, x, y, titre, sous, haut, cote = 0) {
  halo(c, x, y, 4, 26, "#58f0d877"); rond(c, x, y, 7, "#06141d", VISE, 2.4);
  c.font = "600 17px Rajdhani, sans-serif"; const ls = sous ? c.measureText(sous).width : 0; c.font = "700 21px Rajdhani, sans-serif"; const w = Math.max(ls, c.measureText(titre).width) + 26, h = sous ? 52 : 32, bx = Math.max(12, Math.min(LA - 12 - w, cote ? (cote < 0 ? x + 14 - w : x - 14) : x - w / 2)), by = haut ? y - 26 - h : y + 26;
  c.strokeStyle = VISE; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y + (haut ? -16 : 16)); c.lineTo(x, haut ? by + h : by); c.stroke(); c.fillStyle = "#06161df2"; c.beginPath(); c.roundRect(bx, by, w, h, 5); c.fill(); c.strokeStyle = "#58f0d899"; c.stroke();
  c.textAlign = "left"; c.fillStyle = "#fff"; c.fillText(titre, bx + 13, by + 23); if (sous) { c.font = "600 17px Rajdhani, sans-serif"; c.fillStyle = "#a9e4ff"; c.fillText(sous, bx + 13, by + 43); }
}

// Le système. e : { s (prepare), t, rot, vu (point choisi), roches, nuit, ms, pret, reperes(planete), stations(planete), moi: { p, x },
// saut : { de, a : { p } une planète, { x } un point de l'espace ou { j } un jump point, … } }
// Rend ce qui se touche : [x, y, sorte, quoi]
export function systeme(c, e) {
  const { s, t, rot, vu } = e, touche = [], P = s.planetes.map((p) => lieu(p.o, p.a + rot)), rayon = (i) => s.planetes[i].t * (1 + P[i][2] * 0.16);
  fond(c); c.strokeStyle = "#39c4ff"; c.lineWidth = 1; c.globalAlpha = 0.13; for (let a = 0; a < 360; a += 30) { const p = lieu(BORD, a + rot); c.beginPath(); c.moveTo(X0, Y0); c.lineTo(p[0], p[1]); c.stroke(); }
  anneau(c, BORD, PLAT, 0.5); for (const p of s.planetes) anneau(c, p.o, PLAT, 0.5);
  if (e.roches) for (const r of s.ceintures) { const on = vu && vu.n === r.n, [a, b] = r.r.map(s.ech); if (on) for (const o of [a, b]) anneau(c, o, PLAT, 0.9, 2, VISE); roches(c, 1100, a, b, PLAT, X0, Y0, rot * RAD + t * 0.01, undefined, 2.3); mot(c, r.n.toUpperCase(), X0 - 12, Y0 - b * PLAT - 9, on ? "#9ff5e6" : "#e9d9b8", on ? 21 : 18); }
  const g = c.createRadialGradient(X0, Y0, 4, X0, Y0, 66); g.addColorStop(0, "#fff6d8"); g.addColorStop(0.28, "#ffd27a"); g.addColorStop(0.34, "#ffb84a55"); g.addColorStop(1, "#ffb84a00"); c.fillStyle = g; c.beginPath(); c.arc(X0, Y0, 66, 0, TOUR); c.fill();
  for (const x of s.sauts) { const p = lieu(BORD, x.a + rot); porte(c, x.n, p, t); touche.push([p[0], p[1], "saut", x.vers, 46]); }
  let toiEn = null; const pris = [];
  for (const i of s.planetes.keys().toArray().sort((a, b) => P[a][2] - P[b][2])) {
    const p = s.planetes[i], [x, y] = P[i], r = rayon(i), k = e.reperes(p.n); astre(c, p.n, x, y, r, e); mot(c, p.n.toUpperCase(), x, y + r + 26, "#fff", 21); if (k) mot(c, k, x, y + r + 46, "#5eead4", 17);
    touche.push([x, y, "planete", p.n, 70]); pris.push(boite(c, p.n.toUpperCase(), x, y + r + 26, 21)); if (e.moi && e.moi.p === p.n && !e.moi.x) toiEn = [x, y - r - 12];
  }
  // Points de Lagrange : L1 et L2 de part et d'autre de leur planète, plus loin qu'en vrai, sinon elle les cacherait
  const fam = vu && vu.lag ? vu.p : null, places = new Map();
  for (const x of s.lagrange) { const i = s.planetes.findIndex((p) => p.n === x.p), p = P[i], pres = x.no < 3, a = (s.planetes[i].a + rot) * RAD, sens = x.no === 1 ? -1 : 1, dx = Math.cos(a) * sens, dy = Math.sin(a) * 0.14 * sens, r = (rayon(i) + 17) / Math.hypot(dx, dy); places.set(x.n, [...(pres ? [p[0] + dx * r, p[1] + dy * r] : lieu(s.planetes[i].o, x.a + rot)), pres, dx < 0 ? -1 : 1, i]); }
  for (const x of s.lagrange) {
    const [X, Y, pres] = places.get(x.n); touche.push([X, Y, "lieu", x.n, 22]); if (e.moi && e.moi.x === x.n) toiEn = [X, Y - 14]; if (vu && vu.lag && vu.n === x.n) continue;
    c.globalAlpha = fam && fam !== x.p ? 0.28 : 1; halo(c, X, Y, 3, 15, "#4cc8ff66"); rond(c, X, Y, 6, "#06141d", "#a9e4ff", 1.8); if (x.st) rond(c, X, Y, 2.4, "#fff"); if (!fam || fam === x.p) mot(c, "L" + x.no, X, Y + (pres ? -13 : 24), "#b9dff0", 16); c.globalAlpha = 1; pris.push([X - 11, Y - (pres ? 27 : 9), 22, 36]);
  }
  for (const [i, p] of s.planetes.entries()) { const [x, y] = P[i], k = stations(c, e.stations(p.n), x, y - rayon(i), touche, 17, pris); if (e.moi && e.moi.p === p.n && !e.moi.x) toiEn[1] -= k; }
  // Stations et villes hors des planètes. Les bases d'astéroïdes, trop nombreuses, ne se montrent que choisies
  for (const x of s.espace) { const on = vu && vu.n === x.n && vu.g === x.g; if (/ast/.test(x.g) && !on) continue; let [X, Y] = lieu(Math.min(405, s.ech(x.d)), x.a + rot); const c0 = P.findIndex((p, j) => Math.hypot(p[0] - X, p[1] - Y) < rayon(j) + 8); if (c0 >= 0) { [X, Y] = P[c0]; Y -= rayon(c0) + 12; if (toiEn && toiEn[0] === X) toiEn[1] -= 16; } if (e.moi && e.moi.x === x.n) toiEn = [X, Y - 14]; if (on) { etiquette(c, X, Y, x.n, x.g, Y < Y0); continue; } touche.push([X, Y, "lieu", x.n, 22]); const v = x.g === "Ville"; c.save(); c.translate(X, Y); if (v) c.rotate(Math.PI / 4); c.fillStyle = v ? "#ffd27a" : "#04161f"; c.strokeStyle = v ? "#04121a" : "#a9e4ff"; c.lineWidth = 2; c.beginPath(); c.rect(-6, -6, 12, 12); c.fill(); c.stroke(); c.restore(); if (v) mot(c, x.n.toUpperCase(), X, Y + 26, "#ffd27a", 18); }
  if (vu && vu.lag && places.has(vu.n)) {
    const [X, Y, pres, cote, i] = places.get(vu.n);
    if (!pres) { const p = s.planetes[i], a1 = (p.a + rot) * RAD, d = demi(vu.a - p.a), b = (p.t + 9) / p.o; c.save(); c.strokeStyle = VISE; c.lineWidth = 3; c.lineCap = "round"; c.setLineDash([1, 9]); c.lineDashOffset = -t * 14; c.beginPath(); c.ellipse(X0, Y0, p.o, p.o * PLAT, 0, a1 + Math.sign(d) * b, a1 + d * RAD - Math.sign(d) * 0.05, d < 0); c.stroke(); c.restore(); }
    etiquette(c, X, Y, vu.n, vu.st, pres || Y < Y0, pres ? cote : 0); if (vu.st) rond(c, X, Y, 2.8, "#fff");
    c.strokeStyle = VISE; c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(X, Y, 14, k * (TOUR / 4) + 0.35 + t * 0.25, k * (TOUR / 4) + 1.22 + t * 0.25); c.stroke(); }
  }
  if (toiEn) toi(c, toiEn[0], toiEn[1], t);
  if (e.saut) {
    const ou = (q) => { if (q.d != null) { const p = lieu(Math.min(405, s.ech(q.d)), q.a + rot); return [p[0], p[1], 8]; } if (q.j) { const x = s.sauts.find((y) => y.vers === q.j), p = x && lieu(BORD, x.a + rot); return p && [p[0], p[1], 30]; } if (q.x) { const l = places.get(q.x), x = !l && s.espace.find((y) => y.n === q.x), p = l || (x && lieu(Math.min(405, s.ech(x.d)), x.a + rot)); return p && [p[0], p[1], 8]; } const i = s.planetes.findIndex((p) => p.n === q.p); return i >= 0 ? [P[i][0], P[i][1], rayon(i)] : null; }, a = ou(e.saut.de), b = ou(e.saut.a);
    if (a && b) trajet(c, a, b, e.saut, t);
  }
  return touche;
}

// Une planète et ses lunes. e : { p (planète), astres, t, rot, roches, nuit, ms, pret, reperes(nom), stations(nom), loin (repères dans l'espace), moi }
export function lunes(c, e) {
  const { p, t, rot } = e, n = p.lunes.length, g = n > 5 ? 28 : 38, touche = []; fond(c);
  const o = p.lunes.map((m, i) => { const d = 222 + (i * 170) / Math.max(1, n - 1), q = lieu(d, m.a + rot, 0.42); anneau(c, d, 0.42, 0.6); return { n: m.n, x: q[0], y: q[1], z: q[2], r: g * (1 + q[2] * 0.16) }; }); o.push({ n: p.n, x: X0, y: Y0, z: 0, r: 92 });
  for (const m of o.sort((a, b) => a.z - b.z)) {
    const a = e.astres[m.n] || {}, an = a.anneau && e.roches, k = e.reperes(m.n), ro = (d) => roches(c, 420, (m.r * a.anneau[0]) / a.rayon, (m.r * a.anneau[1]) / a.rayon, 0.3, m.x, m.y, rot * RAD + t * 0.02, d, 1.9, 2);
    if (an) ro(false); astre(c, m.n, m.x, m.y, m.r, e); if (an) ro(true); mot(c, m.n.toUpperCase(), m.x, m.y + m.r + 26, "#fff", 22); if (k) mot(c, k, m.x, m.y + m.r + 46, "#5eead4", 17);
    touche.push([m.x, m.y, "astre", m.n, m.r + 30]);
    // Un repère dans l'espace, près de cet astre
    for (const [i, y] of e.loin(m.n).entries()) { const X = m.x + 105 + i * 26, Y = m.y - 72 - i * 30; c.setLineDash([6, 6]); c.strokeStyle = "#5fd2ff"; c.lineWidth = 2; c.beginPath(); c.moveTo(m.x + m.r * 0.85, m.y - m.r * 0.6); c.lineTo(X - 10, Y + 7); c.stroke(); c.setLineDash([]); rond(c, X, Y, 8 + Math.sin(t * 3), y.c, "#fff", 2); mot(c, y.n, X, Y - 18, "#fff", 18); touche.push([X, Y, "repere", y.id, 28]); }
  }
  // Par-dessus les astres : une lune ne cache pas le nom d'une station
  const pris = o.map((m) => boite(c, m.n.toUpperCase(), m.x, m.y + m.r + 26, 22));
  for (const m of o) { const k = stations(c, e.stations(m.n), m.x, m.y - m.r, touche, 18, pris); if (e.moi && e.moi.p === m.n) toi(c, m.x, m.y - m.r - 14 - k, t); }
  if (e.saut) { const [a, b] = [e.saut.de, e.saut.a].map((q) => o.find((m) => m.n === q.p)); if (a && b) trajet(c, [a.x, a.y, a.r], [b.x, b.y, b.r], e.saut, t); }
  return touche;
}
