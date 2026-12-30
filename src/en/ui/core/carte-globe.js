// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les planètes de l'écran CARTE, en hologramme. Leur sol vient du jeu installé sur ce PC (services/carte-images.js) ; sans lui (démo,
// jeu absent), un sol inventé le remplace. Chaque point a sa clarté (h) et son ombre (r), un octet chacune.
import { HELM } from "./util.js";
import { RAD, soleil } from "./carte-calcul.js";

export const L = 1080, H = 540, N = L * H, R = 232; // taille d'un sol, et rayon du globe à l'écran
const TOUR = Math.PI * 2, NEUTRE = [[84, 100, 112], [226, 236, 240]];
let astres = {}, images = {}; // mesures (carte.json), et sols sortis du jeu
const sols = new Map(), demandes = new Map(), boules = new Map(); // le plus récent à la fin
export function regle(m, i) { astres = m; images = i; sols.clear(); demandes.clear(); boules.clear(); }
export const teinte = (n) => (astres[n] || {}).t || (images[n] || {}).t || NEUTRE;

// ------------------------------------------------------------------ les sols
let peau = null;
function invente() {
  const h = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 91138233); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; }, l = (a, b, t) => a + (b - a) * t, d = (t) => t * t * (3 - 2 * t);
  const bruit = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = d(x - X), b = d(y - Y), c = d(z - Z); return l(l(l(h(X, Y, Z), h(X + 1, Y, Z), a), l(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), a), b), l(l(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), a), l(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), a), b), c); };
  const cr = Array.from({ length: 34 }, (_, i) => { const la = Math.asin(h(i, 1, 7) * 2 - 1), lo = h(i, 2, 7) * TOUR; return [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo), 0.03 + h(i, 3, 7) ** 3 * 0.17]; }), z = new Float32Array(N);
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) {
    const la = (0.5 - (j + 0.5) / H) * Math.PI, lo = ((i + 0.5) / L) * TOUR, x = Math.cos(la) * Math.cos(lo), y = Math.sin(la), w = Math.cos(la) * Math.sin(lo); let v = 0, a = 0.5, f = 2.2;
    for (let o = 0; o < 6; o++) { v += a * bruit(x * f + 9, y * f + 9, w * f + 9); a *= 0.52; f *= 2.1; }
    for (const c of cr) { const q = Math.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (w - c[2]) ** 2) / c[3]; if (q < 1.35) v += q < 1 ? (q * q - 0.75) * 0.22 : (1.35 - q) * 0.16; }
    z[j * L + i] = v;
  }
  peau = { h: new Uint8ClampedArray(N), r: new Uint8ClampedArray(N) };
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) { const k = j * L + i; peau.h[k] = (z[k] - 0.3) * 2.3 * 255; peau.r[k] = Math.max(0.15, Math.min(1.9, 1 + (z[j * L + ((i + L - 1) % L)] - z[j * L + ((i + 1) % L)]) * 9)) * 127; }
}
// Le même sol inventé pour tous, tourné autrement ; une géante gazeuse a des bandes
function faux(n) {
  if (!peau) invente();
  let g = 7; for (const c of n) g = (g * 31 + c.charCodeAt(0)) >>> 0;
  if (!(astres[n] || {}).gaz) return { ...peau, dec: (g % 997) / 997, sens: g % 2 ? 1 : -1 };
  const h = new Uint8ClampedArray(N), r = new Uint8Array(N).fill(127);
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) h[j * L + i] = (0.5 + 0.5 * Math.sin((0.5 - j / H) * Math.PI * 17 + (peau.h[j * L + i] / 255) * 2.4)) * 255;
  return { h, r, dec: 0, sens: 1 };
}
async function lis(n) {
  const r = await fetch(HELM + "carte/" + images[n].f + ".bin"); if (!r.ok) throw new Error("ground data missing");
  const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()); if (b.length !== N * 2) throw new Error("ground data corrupted");
  return { h: b.subarray(0, N), r: b.subarray(N), dec: 0.25, sens: 1 };
}
const garde = (m, k, v, max) => { m.delete(k); m.set(k, v); if (m.size > max) m.delete(m.keys().next().value); return v; };
// Le sol d'un astre, ou null le temps de le lire : prêt() est appelé quand il est là
export function sol(n, pret = () => {}) {
  if (sols.has(n)) return garde(sols, n, sols.get(n), 12);
  if (!images[n]) return garde(sols, n, faux(n), 12);
  if (!demandes.has(n)) demandes.set(n, lis(n).catch((e) => { console.warn("[carte]", n, e.message); return faux(n); }).then((s) => { demandes.delete(n); garde(sols, n, s, 12); for (const k of boules.keys()) if (k.startsWith(n + "|")) boules.delete(k); pret(); }));
  return null;
}

const voile = (j) => 0.34 + 0.66 * Math.max(0, Math.min(1, (j + 0.07) / 0.2)); // du noir de la nuit au plein jour
// Un astre en petit, redessiné toutes les deux minutes pour que la nuit avance
export function boule(n, rayon, nuit, ms, pret) {
  const S = nuit ? soleil(astres[n], ms) : null, cle = `${n}|${rayon}|${S ? Math.floor(ms / 120e3) : ""}`; if (boules.has(cle)) return boules.get(cle);
  const s = sol(n, pret); if (!s) return null;
  const c = rayon * 2 + 2, v = document.createElement("canvas"); v.width = v.height = c; const x2 = v.getContext("2d"), im = x2.createImageData(c, c), D = im.data, [A, B] = teinte(n), T = [90, 205, 255], F = [5, 14, 38];
  for (let j = 0, o = 0; j < c; j++) for (let i = 0; i < c; i++, o += 4) {
    const x = (i + 0.5 - c / 2) / rayon, y = (c / 2 - j - 0.5) / rayon, r2 = x * x + y * y; if (r2 >= 1) continue;
    const z = Math.sqrt(1 - r2), la = Math.asin(y), lo = Math.atan2(x, z), k = Math.min(H - 1, Math.floor((0.5 - (la * s.sens) / Math.PI) * H)) * L + (Math.floor((lo / TOUR + 10.25 + s.dec) * L) % L), h = s.h[k] / 255, tr = j % 4 < 2 ? 1 : 0.7;
    const sl = Math.min(1.1, (0.3 + h * 0.7) * (s.r[k] / 127)) * tr, nu = S ? 0.14 + 0.86 * voile(y * Math.sin(S.lat * RAD) + Math.cos(la) * Math.cos(S.lat * RAD) * Math.cos(lo + (90 - S.lon) * RAD)) : 1, b = 1 - z, to = (b * b * b * 0.95 + 0.05) * tr, t = sl + to;
    for (let e = 0; e < 3; e++) D[o + e] = (((A[e] + (B[e] - A[e]) * h) * sl + T[e] * to) / t) * nu + F[e] * (1 - nu);
    D[o + 3] = Math.min(255, Math.max(t * 250, 235 * (1 - nu))) * Math.min(1, (1 - Math.sqrt(r2)) * rayon);
  }
  x2.putImageData(im, 0, 0);
  return garde(boules, cle, v, 90);
}

// ------------------------------------------------------------------ le globe
// Ce qui ne dépend que du point de l'écran est calculé une fois ; ce qui dépend de l'inclinaison, quand elle change
export function globe() {
  const D = R * 2, v = document.createElement("canvas"); v.width = v.height = D; const c = v.getContext("2d"), im = c.createImageData(D, D), px = new Uint32Array(im.data.buffer), debut = new Int32Array(D + 1); let n = 0;
  const Q = [], X = [], Y = []; for (let j = 0; j < D; j++) { debut[j] = n; for (let i = 0; i < D; i++) { const x = (i + 0.5 - R) / R, y = (R - j - 0.5) / R; if (x * x + y * y < 1) { Q.push(j * D + i); X.push(x); Y.push(y); n++; } } } debut[D] = n;
  const q = Int32Array.from(Q), x = Float32Array.from(X), y = Float32Array.from(Y), z = Float32Array.from(X, (a, i) => Math.sqrt(1 - a * a - Y[i] * Y[i])), bord = Float32Array.from(z, (a) => (1 - a) ** 3), py = new Float32Array(n), pz = new Float32Array(n), col = new Float32Array(n), rang = new Int32Array(n), ton = new Float32Array(768); let pente = null, sens = 0, dit = "";
  const penche = (lat, se) => { pente = lat; sens = se; const s = Math.sin(lat * RAD), k = Math.cos(lat * RAD); for (let i = 0; i < n; i++) { const a = Math.max(-1, Math.min(1, y[i] * k + z[i] * s)), b = z[i] * k - y[i] * s; py[i] = a; pz[i] = b; rang[i] = Math.min(H - 1, Math.floor((0.5 - (Math.asin(a) * se) / Math.PI) * H)) * L; col[i] = (Math.atan2(x[i], b) / TOUR + 1) * L; } };
  // e : { nom, lat, lon, nuit, ms, passe (ligne de balayage), vie (0 → 1 à l'ouverture) }. Rend l'image du globe, ou null si son sol arrive
  return (e, pret) => {
    const s = sol(e.nom, pret); if (!s) return null;
    if (pente !== e.lat || sens !== s.sens) penche(e.lat, s.sens);
    if (dit !== e.nom) { dit = e.nom; const [A, B] = teinte(e.nom); for (let h = 0; h < 256; h++) for (let k = 0; k < 3; k++) ton[h * 3 + k] = A[k] + ((B[k] - A[k]) * h) / 255; }
    const S = e.nuit ? soleil(astres[e.nom], e.ms) : null, sd = S ? Math.sin(S.lat * RAD) : 0, cd = S ? Math.cos(S.lat * RAD) : 0, ck = S ? cd * Math.cos((e.lon - S.lon) * RAD) : 0, sk = S ? cd * Math.sin((e.lon - S.lon) * RAD) : 0, dec = ((((e.lon / 360 + s.dec) % 1) + 1) % 1) * L, h = s.h, r = s.r;
    for (let j = 0; j < D; j++) {
      const tr = j % 4 < 2 ? 1 : 0.62, pas = Math.max(0, 1 - Math.abs(j - e.passe) / 46) * 0.4, f = ((1 + pas) * tr * e.vie) / 127, g = 1 + pas * 0.5;
      for (let i = debut[j]; i < debut[j + 1]; i++) {
        let u = (col[i] + dec) | 0; while (u >= L) u -= L;
        const k = rang[i] + u, a = h[k], b = bord[i], to = (b * 0.95 + 0.05) * tr; let sl = (0.2 + a * 0.0028235) * r[k] * f; if (sl > 1.12) sl = 1.12;
        const t = sl + to, m = 1 / t, w = sl * g * m, o = to * m, a3 = a * 3; let cr = ton[a3] * w + 90 * o, cv = ton[a3 + 1] * w + 205 * o, cb = ton[a3 + 2] * w + 255 * o, op = t * 235;
        if (S) {
          const J = py[i] * sd + pz[i] * ck - x[i] * sk, nu = J > 0.13 ? 1 : J < -0.07 ? 0.34 : 0.34 + 3.3 * (J + 0.07);
          if (nu < 1) { const d = nu + (1 - nu) * b * 0.55, p = 1 - d; cr = cr * d + 5 * p; cv = cv * d + 14 * p; cb = cb * d + 38 * p; if (op < 225 * p) op = 225 * p; }
          if (J < 0.014 && J > -0.014) { const l = (1 - Math.abs(J) / 0.014) * 0.6 * tr; cr += (255 - cr) * l; cv += (205 - cv) * l; cb += (120 - cb) * l; }
        }
        px[q[i]] = ((op > 255 ? 255 : op) << 24) | ((cb > 255 ? 255 : cb) << 16) | ((cv > 255 ? 255 : cv) << 8) | (cr > 255 ? 255 : cr);
      }
    }
    c.putImageData(im, 0, 0);
    return v;
  };
}
