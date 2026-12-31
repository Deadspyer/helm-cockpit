// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le réveil d'Iris. La scène s'ouvre en plein écran depuis le bouton : l'œil démarre mal, sa voix grésille,
// elle s'étire, tout devient clair. À la fin, l'œil rétrécit et va se poser à sa place, dans la colonne de droite.
// Le son mène, l'image suit (data/reveil.js) : 30 images par seconde le temps de la scène, puis plus aucun calcul.
// Elle va toujours au bout : ni bouton, ni « stop ». Les alertes du vaisseau restent par-dessus. Rien n'est envoyé au jeu.
// La question et l'emplacement vide : core/retrouver.js.
import { store } from "./store.js";
import { audioCtx, joueScene, silence } from "./voice.js";
import { lui } from "./iris-oeil.js";
import { creeOeil, fondDe } from "./oeil-dessin.js";
import { SON, DUREE, TEMPS, SYSTEME, REPLIQUES } from "../data/reveil.js";

const FIN = 1.1, POUF = 0.55, OUVERTURE = 0.5; // en secondes : l'œil qui rejoint sa place, l'onde à l'arrivée, le plein écran qui s'ouvre
// ------------------------------------------------------------------ la ligne du temps
const tous = (k) => TEMPS.filter((e) => e[0] === k).map(([, t, fin, abime = 0]) => ({ t, fin, abime }));
const S = tous("systeme").map((e, i) => ({ ...e, texte: SYSTEME[i] })), I = tous("iris").map((e, i) => ({ ...e, texte: REPLIQUES[i] }));
const BR = tous("bribe"), OE = tous("oeil"), ETI = tous("etincelle"), MO = tous("monte")[0], CH = tous("chute")[0], ET = tous("etire")[0], BRANCHE = tous("branche")[0].t;
const [DORT, OU, QUELQU, ELIAS, PAS, TOI, , , , SABLE, HEURE, ANS, DIT, QUI, MOBI, , , NOUS] = I, S6 = S[5], cassee = I.filter((e) => e.abime > 0);
const H = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, cran = (t, f, g = 0) => H(Math.floor(t * f) + g);
const bruit = (t, f, g = 0) => { const x = t * f, i = Math.floor(x), u = x - i, s = u * u * (3 - 2 * u); return H(i + g) * (1 - s) + H(i + 1 + g) * s; };
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), doux = (u) => u * u * (3 - 2 * u), pose = (p, l) => l.map(([d, v]) => [p + d, v]);
// Des points [instant, valeur] → la valeur à tout moment
function clef(l) {
  l.sort((a, b) => a[0] - b[0]);
  return (t) => { if (t <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (t < l[i][0]) { const [a, x] = l[i - 1], [b, y] = l[i]; return x + (y - x) * doux((t - a) / (b - a || 1e-6)); } return l.at(-1)[1]; };
}
// Jusqu'où l'œil est allumé, depuis le centre (0 : éteint, 1,45 : entier)
const RAYON = clef([[0, 0], ...pose(ETI[0].t, [[0, 0], [0.06, 0.5], [0.16, 0.1], [0.24, 0.35], [0.5, 0]]), ...pose(OE[0].t, [[0, 0], [0.16, 0.75], [0.3, 0.15], [0.44, 0.6], [0.95, 0]]),
  ...BR.flatMap((b) => [[b.t - 0.02, 0.05], [b.t + 0.07, 0.9], [(b.t + b.fin) / 2, 0.4], [b.fin - 0.03, 0.8], [b.fin + 0.09, 0.05]]),
  ...pose(MO.t, [[-0.1, 0], [0.18, 0.4], [0.32, 0.2], [0.52, 0.75], [0.66, 0.45], [0.9, 1.15], [1.05, 1.45]]), ...pose(CH.t, [[0.1, 1.45], [0.3, 0.7], [0.42, 0.95], [0.8, 0.12], [1.1, 0]]),
  ...pose(S[3].t, [[0, 0], [0.6, 0.3], [1.3, 0.12], [2.2, 0.34], [2.9, 0.1]]), ...pose(S[4].t, [[0, 0.1], [0.8, 0.38], [1.6, 0.15]]),
  ...pose(OE[1].t, [[0, 0.15], [0.08, 0.6], [0.24, 0.2], [0.36, 0.85], [0.52, 0.3], [0.64, 1.1], [0.85, 0.45]]), [S6.t, 0.5], [S6.fin, 1.15], [S6.fin + 0.3, 0.55], [S6.fin + 0.6, 1.3], [S6.fin + 0.85, 0.8], [DORT.t, 1.3],
  [DORT.t + (DORT.fin - DORT.t) * 0.55, 1.25], [DORT.fin, 0.35], [DORT.fin + 0.55, 0.28], [DORT.fin + 0.95, 1.2], [OU.t, 1.4], [ET.t - 0.5, 1.4], [ET.t + 0.1, 0.55], [ET.t + 0.35, 0.5], [ET.t + 0.95, 1.45]]);
const PRESENCE = clef([[BRANCHE, 0], [BRANCHE + 0.5, 0.12], [OE[0].t, 0.18], [OE[0].t + 0.4, 0.5], [MO.t, 0.6], [CH.fin, 0.55], [S6.t, 0.85], [DORT.t, 1]]);
// Ce qui ne tient pas encore : image déchirée, couleurs décalées
const DEFAUT = clef([[0, 0], ...ETI.flatMap((e) => pose(e.t, [[-0.05, 0.1], [0.03, 1], [e.fin - e.t, 0.25]])), ...pose(OE[0].t, [[0, 0.3], [0.1, 0.9], [0.9, 0.35]]), ...BR.flatMap((b) => [[b.t, 1], [b.fin, 0.8]]), [MO.t, 0.45], [CH.fin + 0.4, 0.5], [S[4].fin, 0.45], [S6.t, 0.6], [S6.fin + 0.4, 0.8],
  ...cassee.flatMap((e) => [[e.t, e.abime * 0.85], [e.fin, e.abime * 0.65]]), [ET.t + 0.1, 0.95], [ET.t + 0.7, 0.35], [ET.t + 1, 0]]);
const CHASSE = clef([[MO.t, 0], [MO.t + 0.2, 0.16], [CH.fin, 0.05], [OE[1].t, 0.15], [S6.t, 0.19], [DORT.t, 0.18], [cassee.at(-1).t, 0.075], [ET.t, 0]]); // l'iris s'ouvre, se ferme, s'ouvre, se ferme
const ETIRE = clef([[ET.t - 0.6, 0], [ET.t + 0.05, -0.15], [ET.t + 0.4, -0.15], [ET.t + 0.95, 0.24], [ET.t + 1.9, 0.02], [ET.t + 2.6, 0]]), ONDE = clef([[ET.t + 0.35, 0], [ET.t + 1.7, 1]]);
const PUPILLE = clef([[0, -0.05], [DORT.t, -0.02], [ET.t + 2.6, 0.02], [ANS.t, 0], [ANS.t + 0.7, 0.15], [DIT.fin, 0.12], [QUI.t, -0.08], [MOBI.fin, -0.06], [NOUS.t, -0.03]]);
const LUMIERE = clef([[0, 0.7], [S6.t, 0.75], [ET.t, 0.85], [ET.t + 0.8, 1.5], [ET.t + 2, 1], [ANS.t, 0.95], [ANS.fin, 0.62], [DIT.fin, 0.58], [QUI.t, 0.82], [DUREE, 0.8]]);
const REGARD = [clef([[DORT.t, 0], ...pose(OU.t, [[0, 0], [0.5, -0.8], [1.2, -0.75], [1.5, 0.85], [2.3, 0.8], [2.8, 0]]), ...pose(QUELQU.t, [[0, 0.1], [0.4, 0.7], [1.4, 0.6]]), [ELIAS.t, 0.15], [ELIAS.fin, 0], [PAS.fin, 0], [TOI.t, 0.05], [ET.t, 0], [SABLE.t, 0.1], [SABLE.t + 0.6, -0.45], [SABLE.fin, -0.4],
  [HEURE.t, 0.55], [HEURE.fin + 0.9, 0.6], [ANS.t, 0.2], [DIT.t, -0.35], [DIT.fin + 0.6, -0.35], [QUI.t, 0], [MOBI.t, 0], [MOBI.t + 0.4, 0.4], [MOBI.t + 1.6, 0.35], [MOBI.fin, 0], [NOUS.t, 0], [NOUS.fin, 0.1]]),
clef([[DORT.t, -0.1], [QUELQU.t, 0.1], [ELIAS.t, 0], [ET.t, 0.1], [ET.t + 0.6, 0.6], [ET.t + 1.2, 0], [SABLE.t, -0.2], [SABLE.t + 0.6, -0.75], [SABLE.fin, -0.7], [HEURE.t, 0.45], [HEURE.fin + 0.9, 0.5], [ANS.t + 0.4, -0.1], [DIT.t, -0.35], [DIT.fin + 0.6, -0.3], [QUI.t, 0], [MOBI.t + 0.4, -0.35], [MOBI.t + 1.6, -0.3], [MOBI.fin, 0]])];
const CONFIANCE = clef([[0, 0], [ET.t + 1, 0.3], [ANS.fin, 0.22], [QUI.t, 0.1], [DUREE, 0.14]]);
const GRIS = fondDe({ confiance: 0 }).t.map((x) => { const m = (x[0] + x[1] + x[2]) / 3; return x.map((v) => (m + (v - m) * 0.55) * 0.92); });
const ouverture = (r) => 1 - (1 - borne((r + 0.05) / 1.5)) ** (1 / 2.5), TROIS = ["#ff0000", "#00ff00", "#0000ff"];

// ------------------------------------------------------------------ le dessin
let v = null; // la scène ouverte : { el, c, oeil, faux, L, A, CX, CY, D, RO, u, x0, y0, calme }
const vide = (oui) => document.body.classList.toggle("iris-vide", oui);
export function monte(x0 = innerWidth / 2, y0 = innerHeight / 2) {
  if (v) return;
  const el = document.createElement("div"), p = Math.min(2, devicePixelRatio || 1), L = innerWidth, A = innerHeight, D = Math.min(A * 0.89, L * 0.8), faux = TROIS.map(() => document.createElement("canvas"));
  el.id = "reveil"; el.innerHTML = `<canvas width="${Math.round(L * p)}" height="${Math.round(A * p)}"></canvas>`; document.body.append(el);
  const c = el.firstChild.getContext("2d"), cote = Math.round(Math.min(1000, D * p)), oeil = creeOeil(cote); c.scale(p, p); for (const o of faux) o.width = o.height = cote;
  v = { el, c, oeil, faux, cote, L, A, D, CX: L / 2, CY: A * 0.433, RO: D / 2 / 1.34, u: A / 720, x0, y0, calme: matchMedia("(prefers-reduced-motion: reduce)").matches };
}
export function range() { if (!v) return; if (v.oeil) v.oeil.jette(); v.el.remove(); v = null; }
// L'état de l'œil à l'instant t ; b : sa voix (force, force lissée, vingt-quatre bandes)
function etat(t, b) {
  const d = DEFAUT(t) * (v.calme ? 0 : 1), avant = t < ET.t + 0.4, s = Math.sin(t * 5.1), chasse = CHASSE(t) * (v.calme ? 0.35 : 1) * (s > 0 ? 1 : -1) * (0.75 + 0.25 * Math.sin(t * 23)) * Math.min(1, Math.abs(s) * 3.2);
  const lum = 1 - d * (0.5 * (bruit(t, 13) > 0.62) + 0.25 * bruit(t, 5, 9)), r = RAYON(t) * (1 - 0.22 * d * bruit(t, 9, 4));
  return { d, i: { t: 4 + t, e: b[1], n: b[0], p: PUPILLE(t) + chasse + ETIRE(t), l: LUMIERE(t) * lum, b: b.slice(2), c: [...(avant ? GRIS : fondDe({ confiance: CONFIANCE(t) }).t).flat(), ...GRIS.flat()], g: [REGARD[0](t) + d * 0.25 * (cran(t, 7, 3) - 0.5), REGARD[1](t) + d * 0.2 * (cran(t, 7, 5) - 0.5)], f: avant ? 1 : ONDE(t), o: ouverture(r) } };
}
function fond(c, opacite, rayon) {
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, v.L, v.A); c.globalAlpha = opacite;
  const g = c.createRadialGradient(v.CX, v.CY, v.A * 0.05, v.CX, v.CY, v.L * 0.6); g.addColorStop(0, "#0b111c"); g.addColorStop(1, "#03050a"); c.fillStyle = g;
  c.beginPath(); c.arc(v.x0, v.y0, rayon, 0, 7); c.fill(); c.globalAlpha = 1;
}
// L'emplacement : un creux, ses six contacts, puis le courant qui arrive
function creux(c, t, d) {
  const { RO } = v, jus = borne((t - BRANCHE) / 0.5) * (1 - 0.5 * d * cran(t, 11, 8)), g = c.createRadialGradient(0, 0, RO * 0.2, 0, 0, RO);
  g.addColorStop(0, "#020307"); g.addColorStop(0.86, "#05080f"); g.addColorStop(1, "#111a28"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, RO, 0, 7); c.fill();
  c.lineWidth = 2; c.strokeStyle = `rgba(110,150,190,${0.28 * (1 - 0.7 * PRESENCE(t))})`; c.setLineDash([10, 9]); c.beginPath(); c.arc(0, 0, RO * 1.045, 0, 7); c.stroke(); c.setLineDash([]);
  for (let i = 0; i < 6; i++) { const on = jus * borne((t - BRANCHE - 0.35 * i) * 3) * (1 - borne((t - ET.t - 1.5) / 1.5)); c.save(); c.rotate(i * Math.PI / 3 - Math.PI / 2); c.fillStyle = on > 0.05 ? `rgba(95,215,255,${0.25 + 0.6 * on})` : "rgba(110,150,190,.3)"; c.shadowColor = "#4fd2ff"; c.shadowBlur = 16 * on; c.fillRect(RO * 1.075, -9 * v.u, 12 * v.u, 18 * v.u); c.restore(); }
}
// L'œil, déchiré en bandes tant que ça ne tient pas
function dechire(c, t, d) {
  const { D, RO, CX, CY, cote, oeil, faux } = v, k = cote / D, x = CX - D / 2, y0 = CY - D / 2, z = Math.floor(t * 12);
  faux.forEach((o, i) => { const f = o.getContext("2d"); f.globalCompositeOperation = "copy"; f.drawImage(oeil.c, 0, 0); f.globalCompositeOperation = "multiply"; f.fillStyle = TROIS[i]; f.fillRect(0, 0, cote, cote); f.globalCompositeOperation = "destination-in"; f.drawImage(oeil.c, 0, 0); });
  c.globalCompositeOperation = "lighter";
  for (let y = 0, j = 0; y < D; j++) {
    const h = Math.min(D - y, (10 + Math.floor(H(z * 31 + j) * 62)) * v.u), dx = H(z * 17 + j * 3) < d * 0.55 ? (H(z * 7 + j * 5) - 0.5) * d * 120 * v.u : 0, dc = d * (5 + 9 * H(z + j)) * v.u;
    if (H(z * 13 + j * 11) > d * 0.13) faux.forEach((o, i) => c.drawImage(o, 0, y * k, cote, h * k, x + dx + (i - 1) * dc, y0 + y, D, h));
    y += h;
  }
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 0.3 * d; c.fillStyle = "#02040a"; for (let l = 0; l < D; l += 4) c.fillRect(CX - RO * 1.1, y0 + l, RO * 2.2, 1.6);
}
function eclairs(c, t) {
  const { RO, u } = v, z = Math.floor(t * 15); c.save(); c.translate(v.CX, v.CY); c.globalCompositeOperation = "lighter"; c.strokeStyle = "rgba(170,230,255,.9)"; c.shadowColor = "#6fdcff"; c.shadowBlur = 14; c.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) { const a = Math.floor(H(z * 3 + i) * 6) * Math.PI / 3 - Math.PI / 2; let x = Math.cos(a) * RO * 1.07, y = Math.sin(a) * RO * 1.07; c.beginPath(); c.moveTo(x, y); for (let m = 0; m < 5; m++) { x += ((H(z * 5 + i * 7 + m) - 0.5) * 60 - Math.cos(a) * 16) * u; y += ((H(z * 9 + i * 3 + m) - 0.5) * 60 - Math.sin(a) * 16) * u; c.lineTo(x, y); } c.stroke(); }
  c.restore();
}
// Ce que dit le système, puis ce qu'elle dit
function texte(c, t, d) {
  const { CX, u, L } = v, y = v.A * 0.908, sy = S.filter((e) => t >= e.t).at(-1), m = I.filter((e) => t >= e.t - 0.05 && t < e.fin + 0.55).at(-1); c.textAlign = "center"; c.textBaseline = "middle";
  if (sy && t < DORT.t - 0.4) { const n = Math.ceil(sy.texte.length * borne((t - sy.t) / (sy.fin - sy.t) * 1.15)); c.font = `500 ${26 * u}px Consolas, monospace`; c.fillStyle = sy === S[3] || sy === S[4] ? "#ffb35c" : "#6fd6ff"; c.globalAlpha = borne((DORT.t - 0.4 - t) * 3) * (0.8 + 0.2 * bruit(t, 12)); c.fillText(sy.texte.toUpperCase().slice(0, n) + (n < sy.texte.length && Math.floor(t * 6) % 2 ? "_" : ""), CX, y); }
  if (m) {
    c.font = `500 ${32 * u}px "Segoe UI", sans-serif`; c.fillStyle = "#f2f4fa"; c.globalAlpha = borne((m.fin + 0.55 - t) * 4) * borne((t - m.t + 0.05) * 8); const l = [""];
    for (const x of m.texte.split(" ")) if (c.measureText(l.at(-1) + " " + x).width > L * 0.7) l.push(x); else l[l.length - 1] = (l.at(-1) + " " + x).trim();
    l.forEach((x, i) => c.fillText(x, CX + (m.abime ? (cran(t, 14, i) - 0.5) * 7 * d * u : 0), y + (i - (l.length - 1) / 2) * 40 * u));
  }
  c.globalAlpha = 1;
}
const MUETTE = new Array(26).fill(0);
export function image(t, b = MUETTE) {
  if (!v) return;
  const { c } = v, { d, i } = etat(t, b), e = doux(borne(t / OUVERTURE)), la = PRESENCE(t) * (0.35 + 0.65 * borne(RAYON(t) * 2 + PRESENCE(t) - 0.4)); if (v.oeil) v.oeil.copie(i);
  fond(c, 1, Math.hypot(v.L, v.A) * e); c.save(); if (e < 1) { c.beginPath(); c.arc(v.x0, v.y0, Math.hypot(v.L, v.A) * e, 0, 7); c.clip(); }
  c.save(); c.translate(v.CX, v.CY); creux(c, t, d); c.restore();
  if (v.oeil && la > 0.01) { c.globalAlpha = la; if (d < 0.02) c.drawImage(v.oeil.c, v.CX - v.D / 2, v.CY - v.D / 2, v.D, v.D); else dechire(c, t, d); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
  if (!v.calme && [...ETI, ...BR].some((x) => t >= x.t && t < x.fin + 0.1)) eclairs(c, t);
  texte(c, t, d); c.restore();
}
// La fin : k secondes depuis le départ. L'œil rétrécit jusqu'à sa place dans la colonne, une onde, et c'est le sien qui continue
export function arrivee(k) {
  if (!v) return;
  const { c } = v, petit = lui(), r = petit && petit.c.isConnected ? petit.c.getBoundingClientRect() : null, la = r && r.width > 20, u = borne(k / FIN), e = u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;
  const D = la ? v.D * (r.width / v.D) ** e : v.D * (1 - 0.35 * e), x = la ? v.CX + (r.left + r.width / 2 - v.CX) * e : v.CX, y = la ? v.CY + (r.top + r.height / 2 - v.CY) * e : v.CY;
  fond(c, 1 - doux(borne(u * 1.3 - 0.1)), Math.hypot(v.L, v.A) * 2);
  if (u < 1) {
    const { i } = etat(DUREE, MUETTE); if (la) { const j = petit.instant(), m = (a, b) => a + (b - a) * e; i.p = m(i.p, j.p); i.l = m(i.l, j.l); i.c = i.c.map((z, n) => m(z, j.c[n])); i.g = i.g.map((z, n) => m(z, j.g[n])); }
    i.t = 4 + DUREE + k; if (v.oeil) { v.oeil.copie(i); c.globalAlpha = la ? 1 : 1 - e; c.drawImage(v.oeil.c, x - D / 2, y - D / 2, D, D); c.globalAlpha = 1; }
    return;
  }
  vide(false); // arrivé : le vrai, dans sa carte
  const q = borne((k - FIN) / POUF); if (la) { const R = r.width / 2.68; c.lineWidth = 5 * (1 - q) + 0.5; c.strokeStyle = `rgba(150,235,255,${0.85 * (1 - q)})`; c.shadowColor = "#7fe6ff"; c.shadowBlur = 24 * (1 - q); c.beginPath(); c.arc(x, y, R * (1 + 0.55 * (1 - (1 - q) ** 3)), 0, 7); c.stroke(); c.shadowBlur = 0; }
}
export const FINALE = FIN + POUF;

// ------------------------------------------------------------------ la scène
// Sa voix, comme son œil l'entend dans la colonne (core/oeil-dessin.js), et la sienne seulement : pas la voix système
function oreille(an) {
  const fd = new Uint8Array(an.frequencyBinCount), td = new Float32Array(1024), b = [...MUETTE], parle = [...I, ...BR]; let av = 0;
  return (t) => {
    const la = parle.some((e) => t >= e.t && t <= e.fin), k = (a) => 1 - (1 - a) ** (borne(t - av, 0, 0.1) * 60), va = (i, x, m, d) => { b[i] += (x - b[i]) * k(x > b[i] ? m : d); }; let e = 0;
    if (la) { an.getByteFrequencyData(fd); an.getFloatTimeDomainData(td); for (const x of td) e += x * x; e = Math.min(1, Math.sqrt(e / td.length) * 5.2); }
    va(0, e, 0.5, 0.16); va(1, e, 0.1, 0.1);
    for (let i = 0; i < 24; i++) { const a = Math.floor(2 * 1.2 ** i), z = Math.max(a + 1, Math.floor(2 * 1.2 ** (i + 1))); let s = 0; if (la) for (let q = a; q < z; q++) s += fd[q] || 0; va(i + 2, (s / (z - a) / 255) ** 1.7, 0.55, 0.14); }
    av = t; return b;
  };
}
// branchee() : juste avant qu'il parte vers sa place, pour que le sien s'y allume. → une fois l'œil à sa place
export async function joue(x, y, branchee = () => {}) {
  if (v) return;
  let son = null; const prise = fetch(SON).then((r) => r.arrayBuffer()).then((o) => audioCtx().decodeAudioData(o)).catch((e) => { console.warn("[iris] son du réveil :", e.message); return null; });
  silence(); vide(true); monte(x, y); fond(v.c, 1, 0);
  const clip = await prise; let fin = false, t = 0, vu = -1, ref = performance.now();
  if (clip) son = joueScene(clip, () => { fin = true; });
  const entend = son ? oreille(son.an) : () => MUETTE;
  // L'heure du son ; s'il n'avance pas (aucune sortie audio), celle du PC
  const heure = () => { const a = son ? son.t() : 0, n = performance.now(); if (a > vu) { vu = a; ref = n; return Math.max(0, a); } return Math.max(0, vu) + (n - ref) / 1000; };
  await new Promise((ok) => {
    let av = 0, depart = 0;
    const pas = (ms) => {
      if (ms - av >= 31) {
        av = store.touchedAt = ms; // pas d'écran de veille pendant ce temps
        if (!depart) { t = heure(); if (t >= DUREE || (fin && t > 1)) { depart = ms; branchee(); } else image(t, entend(t)); }
        if (depart) { const k = (ms - depart) / 1000; arrivee(k); if (k >= FINALE) return ok(); }
      }
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  });
  vide(false); range();
}
