// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les planètes de l'écran CARTE, sorties du jeu installé sur ce PC. Lecture seule : Data.p4k n'est jamais modifié, et seuls ses
// fichiers non chiffrés sont ouverts (la vue de la carte du jeu et le relief). Le résultat reste dans %APPDATA%\helm-panel\carte.
// Travaille dans un processus à part, en priorité basse (carte.js) : Helm et le jeu ne l'attendent pas.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const L = 1080, H = 540, N = L * H; // taille gardée, assez fine pour le globe de l'écran
const VUE = /^Data\\UI\\starmap\\textures\\[^\\]+\\ui_sm_([a-z]+_\d[a-z]?)(?:_[^\\]*)?\.dds(?:\.(\d))?$/i;
const RELIEF = /^Data\\Textures\\planets\\global\\[^\\]+\\([a-z]+)(\d[a-z]?)\\\1\2_(?:global_)?displ\.r16$/i;
const attend = () => new Promise((r) => setImmediate(r));

// Le sommaire de l'archive (près de 500 Mo) est parcouru par morceaux : on ne garde que les lignes utiles
function sommaire(fd) {
  const t = fs.fstatSync(fd).size, q = Math.min(t, 69632), e = Buffer.alloc(q);
  fs.readSync(fd, e, 0, q, t - q);
  const i = e.lastIndexOf(Buffer.from("504b0606", "hex"));
  if (i < 0) throw new Error("Data.p4k can't be read");
  const nombre = Number(e.readBigUInt64LE(i + 32)), taille = Number(e.readBigUInt64LE(i + 40)), debut = Number(e.readBigUInt64LE(i + 48));
  const BLOC = 32 << 20, d = Buffer.allocUnsafe(BLOC), vues = new Map(), reliefs = new Map();
  let lu = 0, plein = 0, o = 0;
  const suite = () => { d.copy(d, 0, o, plein); plein -= o; o = 0; const n = fs.readSync(fd, d, plein, Math.min(BLOC - plein, taille - lu), debut + lu); lu += n; plein += n; };
  for (let k = 0; k < nombre; k++) {
    if (plein - o < 46 || plein - o < 46 + d.readUInt16LE(o + 28) + d.readUInt16LE(o + 30) + d.readUInt16LE(o + 32)) suite();
    if (plein - o < 46 || d.readUInt32LE(o) !== 0x02014b50) throw new Error("Data.p4k index can't be read");
    const nl = d.readUInt16LE(o + 28), xl = d.readUInt16LE(o + 30), cl = d.readUInt16LE(o + 32), c5 = d[o + 51] | 32;
    if (nl > 30 && (c5 === 117 || c5 === 116)) { // « Data\U… » ou « Data\T… »
      const nom = d.toString("latin1", o + 46, o + 46 + nl), v = VUE.exec(nom), r = v ? null : RELIEF.exec(nom);
      if (v || r) {
        const x = { m: d.readUInt16LE(o + 10), c: d.readUInt32LE(o + 20), u: d.readUInt32LE(o + 24), pos: d.readUInt32LE(o + 42), chiffre: 0 };
        for (let p = o + 46 + nl, fin = p + xl; p + 4 <= fin; ) {
          const id = d.readUInt16LE(p), s = d.readUInt16LE(p + 2);
          if (id === 1) { let z = p + 4; if (x.u === 0xffffffff) { x.u = Number(d.readBigUInt64LE(z)); z += 8; } if (x.c === 0xffffffff) { x.c = Number(d.readBigUInt64LE(z)); z += 8; } if (x.pos === 0xffffffff) x.pos = Number(d.readBigUInt64LE(z)); }
          if (id === 0x5002) x.chiffre = d.readUInt16LE(p + 4);
          p += id >= 0x5000 && s >= 4 ? s : s + 4;
        }
        if (v) { const cle = v[1].toLowerCase(); if (!vues.has(cle)) vues.set(cle, {}); vues.get(cle)[v[2] || 0] = x; } else reliefs.set(`${r[1]}_${r[2]}`.toLowerCase(), x);
      }
    }
    o += 46 + nl + xl + cl;
  }
  return { vues, reliefs };
}
function extrait(fd, x) {
  if (x.chiffre) throw new Error("encrypted file");
  const h = Buffer.alloc(30); fs.readSync(fd, h, 0, 30, x.pos);
  const b = Buffer.allocUnsafe(x.c); fs.readSync(fd, b, 0, x.c, x.pos + 30 + h.readUInt16LE(26) + h.readUInt16LE(28));
  return x.m === 100 ? zlib.zstdDecompressSync(b) : x.m === 8 ? zlib.inflateRawSync(b) : b;
}

// Une image réduite par moyenne des points qu'elle recouvre. lit(x, y) rend la valeur d'un point
function reduit(l, h, lit) {
  const poids = (a, b) => Array.from({ length: b }, (_, i) => { const d = (i * a) / b, f = ((i + 1) * a) / b, w = []; for (let p = Math.floor(d); p < Math.min(a, Math.ceil(f)); p++) w.push([p, (Math.min(p + 1, f) - Math.max(p, d)) / (f - d)]); return w; });
  const px = poids(l, L), py = poids(h, H), m = new Float32Array(L * h), s = new Float32Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < L; x++) { let v = 0; for (const [p, w] of px[x]) v += lit(p, y) * w; m[y * L + x] = v; }
  for (let y = 0; y < H; y++) for (const [p, w] of py[y]) for (let x = 0; x < L; x++) s[y * L + x] += m[p * L + x] * w;
  return s;
}
// Blocs DXT1 → rouge, vert, bleu
function dxt1(b, l, h) {
  const s = new Uint8Array(l * h * 3), c = new Uint8Array(12);
  for (let by = 0, o = 0; by < h; by += 4) for (let bx = 0; bx < l; bx += 4, o += 8) {
    const a = b.readUInt16LE(o), z = b.readUInt16LE(o + 2), t = b.readUInt32LE(o + 4);
    for (const [v, i] of [[a, 0], [z, 3]]) { c[i] = ((v >> 11) * 527 + 23) >> 6; c[i + 1] = (((v >> 5) & 63) * 259 + 33) >> 6; c[i + 2] = ((v & 31) * 527 + 23) >> 6; }
    for (let e = 0; e < 3; e++) { c[6 + e] = a > z ? (2 * c[e] + c[3 + e]) / 3 : (c[e] + c[3 + e]) / 2; c[9 + e] = a > z ? (c[e] + 2 * c[3 + e]) / 3 : 0; }
    for (let i = 0; i < 16; i++) { const q = ((t >>> (i * 2)) & 3) * 3, d = ((by + (i >> 2)) * l + bx + (i & 3)) * 3; s[d] = c[q]; s[d + 1] = c[q + 1]; s[d + 2] = c[q + 2]; }
  }
  return s;
}
const centile = (a, p) => { const t = Float32Array.from(a).sort(); return t[Math.min(t.length - 1, Math.round((t.length - 1) * p))]; };

// Pour chaque point : sa clarté (h) et son ombre (r), un octet chacune. Et deux teintes : celle du sombre, celle du clair
function astre(vue, l, h, relief) {
  const [R, G, B] = [0, 1, 2].map((e) => reduit(l, h, (x, y) => vue[(y * l + x) * 3 + e])), C = new Float32Array(N);
  for (let i = 0; i < N; i++) C[i] = R[i] * 0.299 + G[i] * 0.587 + B[i] * 0.114;
  const bas = centile(C, 0.02), haut = Math.max(centile(C, 0.98), bas + 12), q1 = centile(C, 0.25), q3 = centile(C, 0.75);
  const teinte = (garde, k) => { const s = [0, 0, 0]; for (let i = 0; i < N; i++) if (garde(C[i])) { s[0] += R[i]; s[1] += G[i]; s[2] += B[i]; } const m = Math.max(...s) || 1; return s.map((v) => Math.round((v * k) / m)); };
  let z = C, borne = 1.5, force = 0.12, p = 0.98;
  if (relief) { const c = Math.round(Math.sqrt(relief.length / 2)), d = c >> 2; z = reduit(c, c, (x, y) => relief.readUInt16BE((y * c + ((x + d) % c)) * 2)); borne = 1.6; force = 0.34; p = 0.96; }
  const g = new Float32Array(N), s = Buffer.allocUnsafe(N * 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) g[y * L + x] = z[y * L + ((x + L - 1) % L)] - z[y * L + ((x + 1) % L)];
  const m = centile(g.map(Math.abs), p) + 1e-6;
  for (let i = 0; i < N; i++) { s[i] = Math.max(0, Math.min(255, ((C[i] - bas) / (haut - bas)) * 255)); s[N + i] = Math.min(255, (1 + Math.max(-borne, Math.min(borne, g[i] / m)) * force) * 127); }
  return { s, t: [teinte((v) => v <= q1, 105), teinte((v) => v >= q3, 240)] };
}

// astres : { nom: { f: "stanton_1", gaz } }. dit(fait, total) : l'avancée
async function fabrique({ p4k, dossier, version, astres }, dit = () => {}) {
  fs.mkdirSync(dossier, { recursive: true });
  const fd = fs.openSync(p4k, "r"), out = {}, rates = [];
  try {
    const { vues, reliefs } = sommaire(fd), l = Object.entries(astres).filter(([, a]) => a.f);
    for (const [i, [nom, a]] of l.entries()) {
      dit(i, l.length); await attend();
      try {
        const v = vues.get(a.f); if (!v) throw new Error("not in the game");
        const tete = extrait(fd, v[0]), dx = tete.toString("latin1", 84, 88);
        if (dx !== "DXT1") throw new Error("format " + dx);
        // Les grandes images sont à part (.dds.7 pour la plus grande) : la deuxième suffit
        const plus = Math.max(...Object.keys(v).map(Number)), k = plus > 1 && v[plus - 1] ? 1 : 0, larg = tete.readUInt32LE(16) >> k, haut = tete.readUInt32LE(12) >> k;
        const brut = plus ? extrait(fd, v[plus - k]) : tete.subarray(128);
        if (brut.length < (larg * haut) / 2) throw new Error("incomplete image");
        let relief = null; if (!a.gaz && reliefs.has(a.f)) try { relief = extrait(fd, reliefs.get(a.f)); } catch {}
        const { s, t } = astre(dxt1(brut, larg, haut), larg, haut, relief), f = path.join(dossier, a.f + ".bin");
        fs.writeFileSync(f + ".tmp", zlib.deflateSync(s, { level: 6 })); fs.renameSync(f + ".tmp", f);
        out[nom] = { f: a.f, t };
      } catch (e) { rates.push(`${nom} (${e.message})`); }
    }
  } finally { fs.closeSync(fd); }
  const f = path.join(dossier, "planetes.json");
  if (Object.keys(out).length) { fs.writeFileSync(f + ".tmp", JSON.stringify({ version, at: Date.now(), l: L, h: H, astres: out })); fs.renameSync(f + ".tmp", f); }
  return { n: Object.keys(out).length, rates };
}

module.exports = { fabrique };
if (process.parentPort) process.parentPort.once("message", ({ data }) => fabrique(data, (i, n) => process.parentPort.postMessage({ i, n })).then((r) => process.parentPort.postMessage({ fini: true, ...r }), (e) => process.parentPort.postMessage({ fini: true, n: 0, rates: [e.message] })));
