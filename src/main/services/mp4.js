// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fichiers MP4 des clips : une piste image, une piste son. Rien n'est recodé ici, seulement rangé.
//  · Un clip (retour en arrière) : l'index devant, puis les données.
//  · Un enregistrement en direct : écrit par fragments, lisible même si le PC s'éteint en route. À la fin, l'index complet est posé
//    au bout et les fragments deviennent de simples données : un MP4 ordinaire, que tous les logiciels de montage ouvrent.
// p : { v: { codec, w, h, desc }, a: { rate, ch, desc } }. Échantillon : { o (place dans le fichier), n (octets), t (microsecondes), cle }
const txt = (s) => Buffer.from(s, "latin1");
const u8 = (...a) => Buffer.from(a), u16 = (n) => u8((n >> 8) & 255, n & 255), u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; }, u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b; };
const zeros = (n) => Buffer.alloc(n);
const u32s = (l) => { const b = Buffer.alloc(l.length * 4); for (let i = 0; i < l.length; i++) b.writeUInt32BE(l[i] >>> 0, i * 4); return b; };
const bte = (t, ...p) => { const c = Buffer.concat(p); return Buffer.concat([u32(c.length + 8), txt(t), c]); };
const pleine = (t, v, f, ...p) => bte(t, u32(v * 0x1000000 + f), ...p);
const MAT = u32s([65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000]);
const EV = 90000, ECH = 1024; // horloge de l'image ; échantillons par bloc de son
const tv = (us) => Math.round((us * EV) / 1e6);
const serre = (l) => { const r = []; for (const n of l) { const d = r[r.length - 1]; if (d && d[1] === n) d[0]++; else r.push([1, n]); } return r; };
// La durée de chaque image va jusqu'à la suivante ; la dernière dure comme celle d'avant
const durees = (V) => V.map((x, i) => (i + 1 < V.length ? Math.max(1, tv(V[i + 1].t - V[0].t) - tv(x.t - V[0].t)) : i ? Math.max(1, tv(x.t - V[0].t) - tv(V[i - 1].t - V[0].t)) : EV / 60));

function entree(p, son) {
  if (son) {
    const asc = Buffer.from(p.a.desc), dsi = Buffer.concat([u8(5, asc.length), asc]), dc = Buffer.concat([u8(4, 13 + dsi.length, 0x40, 0x15, 0, 0, 0), u32(192000), u32(160000), dsi]);
    const es = Buffer.concat([u8(3, 3 + dc.length + 3, 0, 2, 0), dc, u8(6, 1, 2)]);
    return bte("mp4a", zeros(6), u16(1), zeros(8), u16(p.a.ch), u16(16), zeros(4), u32(p.a.rate * 65536), pleine("esds", 0, 0, es));
  }
  const nom = p.v.codec.slice(0, 4), boite = { avc1: "avcC", hvc1: "hvcC", av01: "av1C" }[nom];
  return bte(nom, zeros(6), u16(1), zeros(16), u16(p.v.w), u16(p.v.h), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff), bte(boite, Buffer.from(p.v.desc)));
}
// Une piste, avec ses échantillons (vide pour l'en-tête d'un enregistrement en direct)
function piste(p, son, E, dec) {
  const ech = son ? p.a.rate : EV, w = son ? 0 : p.v.w, h = son ? 0 : p.v.h, d = son ? (E.length ? [[E.length, ECH]] : []) : serre(durees(E)), tot = d.reduce((a, [n, k]) => a + n * k, 0), ms = Math.round((tot / ech) * 1000);
  const co = Buffer.alloc(E.length * 8); E.forEach((x, i) => co.writeBigUInt64BE(BigInt(x.o + dec), i * 8));
  const cles = []; if (!son) E.forEach((x, i) => x.cle && cles.push(i + 1));
  const stbl = bte("stbl", pleine("stsd", 0, 0, u32(1), entree(p, son)), pleine("stts", 0, 0, u32(d.length), u32s(d.flat())), ...(son || !E.length ? [] : [pleine("stss", 0, 0, u32(cles.length), u32s(cles))]),
    pleine("stsc", 0, 0, ...(E.length ? [u32(1), u32s([1, 1, 1])] : [u32(0)])), pleine("stsz", 0, 0, u32(0), u32(E.length), u32s(E.map((x) => x.n))), pleine("co64", 0, 0, u32(E.length), co));
  return { ms, b: bte("trak", pleine("tkhd", 0, 3, u32s([0, 0, son ? 2 : 1, 0, ms, 0, 0]), u16(0), u16(son ? 1 : 0), u16(son ? 256 : 0), u16(0), MAT, u32(w * 65536), u32(h * 65536)),
    bte("mdia", pleine("mdhd", 0, 0, u32s([0, 0, ech, tot]), u16(0x55c4), u16(0)), pleine("hdlr", 0, 0, u32(0), txt(son ? "soun" : "vide"), zeros(12), txt(son ? "Son\0" : "Image\0")),
      bte("minf", son ? pleine("smhd", 0, 0, u32(0)) : pleine("vmhd", 0, 1, zeros(8)), bte("dinf", pleine("dref", 0, 0, u32(1), pleine("url ", 0, 1))), stbl))) };
}
// L'index : V et A, les échantillons ; dec : ce qui s'ajoute à leur place
function index(p, V, A, dec = 0, fragments = false) {
  const l = [piste(p, false, V, dec), ...(p.a ? [piste(p, true, A, dec)] : [])];
  return bte("moov", pleine("mvhd", 0, 0, u32s([0, 0, 1000, Math.max(...l.map((x) => x.ms)), 65536]), u16(256), zeros(10), MAT, zeros(24), u32(3)), ...l.map((x) => x.b),
    ...(fragments ? [bte("mvex", ...l.map((x, i) => pleine("trex", 0, 0, u32s([i + 1, 1, i ? ECH : 0, 0, 0]))))] : []));
}
const type = (p) => bte("ftyp", txt("isom"), u32(512), txt("isomiso2" + p.v.codec.slice(0, 4) + "mp41"));
const mdat = (n) => Buffer.concat([u32(1), txt("mdat"), u64(n + 16)]);

// Le début d'un clip : tout ce qui passe avant les données. o est compté depuis la première donnée
function tete(p, V, A, octets) {
  const f = type(p), n = index(p, V, A).length;
  return Buffer.concat([f, index(p, V, A, f.length + n + 16), mdat(octets)]);
}

// ------------------------------------------------------------------ en direct
// La place gardée après le type (16 octets « free ») devient, à la fin, l'en-tête de données qui recouvre tous les fragments
const ouvre = (p) => Buffer.concat([type(p), bte("free", zeros(8)), index(p, [], [], 0, true)]);
// Un fragment : l'en-tête devant les données (les images d'abord, le son ensuite). t0 : l'heure de la première image ; na : blocs de son déjà écrits
function fragment(no, V, A, suivante, t0, na) {
  const traf = (id, base, lignes, dec, cle) => bte("traf", pleine("tfhd", 0, 0x20000, u32(id)), pleine("tfdt", 1, 0, u64(base)), pleine("trun", 0, cle ? 0x701 : 0x301, u32(lignes.length), u32(dec), u32s(lignes.flat())));
  const nv = V.reduce((a, x) => a + x.n, 0), na2 = A.reduce((a, x) => a + x.n, 0);
  const lv = V.map((x, i) => { const s = i + 1 < V.length ? V[i + 1].t : suivante, d = s != null ? tv(s - t0) - tv(x.t - t0) : EV / 60; return [Math.max(1, d), x.n, x.cle ? 0x2000000 : 0x1010000]; }), la = A.map((x) => [ECH, x.n]);
  const fait = (dec) => bte("moof", pleine("mfhd", 0, 0, u32(no)), ...(V.length ? [traf(1, Math.max(0, tv(V[0].t - t0)), lv, dec, true)] : []), ...(A.length ? [traf(2, na * ECH, la, dec + nv, false)] : []));
  const n = fait(0).length;
  return Buffer.concat([fait(n + 8), u32(nv + na2 + 8), txt("mdat")]);
}
// Ce qui change à la fin : l'index au bout, et l'en-tête à écrire sur la place gardée → { index, place, octets }
function ferme(p, V, A, taille) { const place = type(p).length; return { index: index(p, V, A), place, octets: Buffer.concat([u32(1), txt("mdat"), u64(taille - place)]) }; }

module.exports = { tete, ouvre, fragment, ferme };
