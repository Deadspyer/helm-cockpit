// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// QR code (norme ISO 18004), écrit pour Helm : texte court en octets, correction moyenne (M), versions 1 à 6.
// Sert à montrer l'adresse de Helm à une tablette (Réglages › Tablette et téléphone). Rien n'est demandé à un site.

// Par version : [octets de données, octets de correction par bloc, nombre de blocs]
const VERSIONS = [null, [16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2], [108, 16, 4]];

// Corps fini à 256 éléments (polynôme 0x11D), pour la correction de Reed-Solomon
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x & 0x80 ? 0x11d : 0); }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function correction(data, n) {
  let g = [1]; // (x − 1)(x − 2)(x − 4)…
  for (let i = 0; i < n; i++) { const h = new Array(g.length + 1).fill(0); g.forEach((c, k) => { h[k] ^= c; h[k + 1] ^= mul(c, EXP[i]); }); g = h; }
  const r = [...data, ...new Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const c = r[i]; if (c) for (let k = 1; k <= n; k++) r[i + k] ^= mul(g[k], c); }
  return r.slice(data.length);
}

// Octets du message, complétés, corrigés et entrelacés
function mots(octets, v) {
  const [total, ec, blocs] = VERSIONS[v], bits = [];
  const met = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  met(4, 4); met(octets.length, 8);
  for (const o of octets) met(o, 8);
  met(0, Math.min(4, total * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const d = [];
  for (let i = 0; i < bits.length; i += 8) d.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let i = 0; d.length < total; i++) d.push(i % 2 ? 0x11 : 0xec);
  const t = total / blocs, bl = Array.from({ length: blocs }, (_, i) => d.slice(i * t, (i + 1) * t)), co = bl.map((b) => correction(b, ec)), out = [];
  for (let i = 0; i < t; i++) for (const b of bl) out.push(b[i]);
  for (let i = 0; i < ec; i++) for (const c of co) out.push(c[i]);
  return out;
}

const MASQUES = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

// Lisibilité d'une grille : moins il y a de points, mieux c'est (suites, carrés, faux repères, déséquilibre)
function penalite(m) {
  const n = m.length; let p = 0, noirs = 0;
  for (const lit of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < n; a++) {
    let suite = 1, s = "";
    for (let b = 0; b < n; b++) { s += lit(a, b) ? 1 : 0; if (b && lit(a, b) === lit(a, b - 1)) suite++; else { if (suite >= 5) p += suite - 2; suite = 1; } }
    if (suite >= 5) p += suite - 2;
    for (let b = 0; b + 11 <= n; b++) { const x = s.slice(b, b + 11); if (x === "10111010000" || x === "00001011101") p += 40; }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (m[y][x]) noirs++; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3; }
  return p + Math.floor(Math.abs(noirs * 20 - n * n * 10) / (n * n)) * 10;
}

// Grille de vrais et de faux (vrai = noir). masque : imposé pour les essais, sinon le meilleur des huit
export function qr(texte, masque = null) {
  const octets = [...new TextEncoder().encode(texte)];
  const v = VERSIONS.findIndex((x) => x && octets.length <= x[0] - 2);
  if (v < 0) throw new Error("Texte trop long pour ce QR code");
  const n = 17 + 4 * v, m = Array.from({ length: n }, () => new Array(n).fill(false)), fixe = Array.from({ length: n }, () => new Array(n).fill(false));
  const pose = (x, y, noir) => { m[y][x] = !!noir; fixe[y][x] = true; };
  for (let i = 0; i < n; i++) { pose(6, i, i % 2 === 0); pose(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
    if (x >= 0 && y >= 0 && x < n && y < n) pose(x, y, d !== 2 && d !== 4);
  }
  if (v > 1) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pose(n - 7 + dx, n - 7 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  // Niveau de correction et masque, écrits deux fois
  const format = (k) => {
    let r = k; // niveau M = 00
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
    const b = ((k << 10) | r) ^ 0x5412, bit = (i) => (b >> i) & 1;
    for (let i = 0; i <= 5; i++) pose(8, i, bit(i));
    pose(8, 7, bit(6)); pose(8, 8, bit(7)); pose(7, 8, bit(8));
    for (let i = 9; i < 15; i++) pose(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) pose(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) pose(8, n - 15 + i, bit(i));
    pose(8, n - 8, 1);
  };
  format(0);
  // Les données montent et descendent par colonnes de deux, en partant d'en bas à droite
  const w = mots(octets, v); let i = 0;
  for (let droite = n - 1; droite >= 1; droite -= 2) {
    if (droite === 6) droite = 5;
    const monte = ((droite + 1) & 2) === 0;
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
      const x = droite - j, y = monte ? n - 1 - k : k;
      if (!fixe[y][x] && i < w.length * 8) { m[y][x] = !!((w[i >> 3] >> (7 - (i & 7))) & 1); i++; }
    }
  }
  const applique = (k) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixe[y][x] && MASQUES[k](x, y) === 0) m[y][x] = !m[y][x]; };
  let mieux = masque;
  if (mieux == null) {
    let min = Infinity;
    for (let k = 0; k < 8; k++) { applique(k); format(k); const p = penalite(m); if (p < min) { min = p; mieux = k; } applique(k); }
  }
  applique(mieux); format(mieux);
  return m;
}

// Dessin : noir sur blanc quel que soit le thème, avec la marge blanche que demandent les lecteurs
export function qrSvg(texte) {
  const m = qr(texte), n = m.length + 8;
  const d = m.map((l, y) => l.map((noir, x) => (noir ? `M${x + 4} ${y + 4}h1v1h-1z` : "")).join("")).join("");
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path d="M0 0h${n}v${n}H0z" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
