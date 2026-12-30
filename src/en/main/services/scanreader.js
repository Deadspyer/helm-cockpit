// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Lecture automatique de la signature radar à l'écran.
// Le jeu n'envoie pas le résultat du scan à l'API : on capture la petite zone de l'écran du jeu où
// il s'affiche, on la prépare (agrandie, contrastée) et l'OCR intégré à Windows lit les chiffres.
// Aucune lecture de la mémoire du jeu, aucune touche envoyée : seulement une capture d'écran locale,
// comme un logiciel de streaming. Rien ne quitte ce PC.
const fs = require("fs");
const { lowPriority } = require("./lowprio");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { EventEmitter } = require("events");
const { desktopCapturer, nativeImage, screen } = require("electron");
const { lignes } = require("./outils");

const SCALE = 3; // l'OCR lit mieux des chiffres agrandis
const LARGE = 1500; // au-delà, une grande zone ne gagne rien à être agrandie
const MARGE = 40; // l'OCR de Windows rate un texte collé au bord de l'image
function grossir(img, k = SCALE) {
  const l = img.getSize().width, z = Math.max(1, Math.min(k, (LARGE * k) / SCALE / l));
  return z === 1 ? img : img.resize({ width: Math.round(l * z), quality: "best" });
}
// L'image dans un cadre uni. ton : gris du cadre, sinon la couleur moyenne du bord
function encadre(img, ton = -1) {
  const { width: w, height: h } = img.getSize(), px = img.toBitmap(), W = w + 2 * MARGE, H = h + 2 * MARGE, out = Buffer.alloc(W * H * 4, 255);
  const c = [ton, ton, ton];
  if (ton < 0) for (let k = 0; k < 3; k++) { let s = 0; for (let x = 0; x < w; x++) s += px[x * 4 + k] + px[((h - 1) * w + x) * 4 + k]; c[k] = Math.round(s / w / 2); }
  for (let i = 0; i < out.length; i += 4) { out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2]; }
  for (let y = 0; y < h; y++) px.copy(out, ((y + MARGE) * W + MARGE) * 4, y * w * 4, (y + 1) * w * 4);
  return nativeImage.createFromBitmap(out, { width: W, height: H });
}

// Ne garde que ce qui est plus clair que son entourage : le texte du viseur en sombre sur fond blanc, que le décor
// derrière soit noir, bleu ou sable. Contraste progressif : un seuil brutal abîme les chiffres fins (un 7 devient un 1).
// rouge : compte aussi ce qui est plus rouge que le décor. Une masse en rouge sur du sable n'est presque pas plus claire que lui.
// part : ce que le texte occupe de l'image, creux : ce qu'on efface du décor
function prepare(img, k, { rouge = 0, part = 0.02, creux = 0.12 } = {}) {
  const { width: w, height: h } = img.getSize(), px = img.toBitmap(); // BGRA
  const W = w + 1, som = new Float64Array(W * (h + 1)), d = new Uint8Array(w * h), nb = new Uint32Array(256);
  const r = Math.max(8, Math.min(24, Math.round(h * 0.35)));
  // Couleur par couleur, on garde le plus grand écart : un texte orange sur un ciel bleu ne se voit que dans le rouge
  if (rouge) for (let p = 0; p < px.length; p += 4) px[p + 3] = Math.max(0, Math.min(255, (px[p + 2] - px[p + 1]) * rouge));
  for (let c = 0; c < (rouge ? 4 : 3); c++) {
    for (let y = 0; y < h; y++) for (let x = 0, s = 0; x < w; x++) { s += px[(y * w + x) * 4 + c]; som[(y + 1) * W + x + 1] = som[y * W + x + 1] + s; }
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1), a = y0 * W, b = y1 * W;
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), i = y * w + x;
        const e = px[i * 4 + c] - (som[b + x1] - som[a + x1] - som[b + x0] + som[a + x0]) / ((y1 - y0) * (x1 - x0));
        if (e > d[i]) d[i] = e;
      }
    }
  }
  for (let i = 0; i < d.length; i++) nb[d[i]]++;
  let haut = 255; // le blanc du texte : dépassé par 2 % des pixels seulement
  for (let n = 0; haut > 12 && (n += nb[haut]) < d.length * part;) haut--;
  for (let i = 0, p = 0; i < d.length; i++, p += 4) { px[p] = px[p + 1] = px[p + 2] = 255 - Math.min(255, Math.round((Math.max(0, d[i] - haut * creux) / (haut * (1 - creux))) * 255)); px[p + 3] = 255; }
  return encadre(grossir(nativeImage.createFromBitmap(px, { width: w, height: h }), k), 255);
}

// Les façons de présenter la zone à l'OCR. Les deux grossissements ratent des cas différents : la boucle alterne
const TELLE = (img) => encadre(grossir(img)), CONTRASTE = [(img) => prepare(img, 3), (img) => prepare(img, 4)];
// Le panneau du rocher : une fois en tenant compte du rouge (la masse d'un rocher impossible), une fois sans
const PANNEAU = [(img) => prepare(img, 3, { rouge: 1.5, part: 0.06, creux: 0.3 }), (img) => prepare(img, 3, { creux: 0.3 })];
// Une seule case du panneau, relue quand elle est illisible, RELIRE fois au plus par rocher
const SEULE = [(img) => repete(prepare(img, 6, { part: 0.04, creux: 0.3 }), 3), (img) => prepare(img, 6, { rouge: 1, part: 0.04 })], RELIRE = 6;
function repete(img, n) {
  const { width: w, height: h } = img.getSize(), px = img.toBitmap(), out = Buffer.alloc(w * n * h * 4);
  for (let y = 0; y < h; y++) for (let i = 0; i < n; i++) px.copy(out, (y * w * n + i * w) * 4, y * w * 4, (y + 1) * w * 4);
  return nativeImage.createFromBitmap(out, { width: w * n, height: h });
}

// Ce que répond le petit programme : chaque ligne de texte et sa place dans l'image
const enLignes = (rep) => String(rep || "").split(" || ").map((l) => { const m = l.match(/^(-?\d+) (-?\d+) (\d+) (\d+) (.*)$/); return m ? { x: +m[1], y: +m[2], w: +m[3], h: +m[4], t: m[5].trim() } : null; }).filter((x) => x && x.t);

// Les signes autour d'une ligne lue, un par un, de gauche à droite : leur place dans l'image, et leur encre (0 à 1) sur les quatre côtés
// (hg : à gauche en haut… bd : à droite en bas) et au milieu. img : l'image préparée, texte sombre sur clair ; b : la ligne
function glyphes(img, b, marge = 0) {
  const { width, height } = img.getSize(), x = Math.max(0, Math.round(b.x - 2 - marge)), y = Math.max(0, b.y - 2), w = Math.min(width - x, Math.round(b.w + 4 + 2 * marge)), h = Math.min(height - y, b.h + 4), l = [];
  if (w < 6 || h < 8) return l;
  const px = img.crop({ x, y, width: w, height: h }).toBitmap(), noir = (i, j) => px[(j * w + i) * 4] < 128;
  for (let i = 0, plein = false; i < w; i++) {
    let n = 0, haut = h, bas = 0;
    for (let j = 0; j < h; j++) if (noir(i, j)) { n++; haut = Math.min(haut, j); bas = j; }
    if (n < 2) { plein = false; continue; }
    if (!plein) { plein = true; l.push({ de: i, a: i, haut, bas }); }
    const o = l.at(-1); o.a = i; o.haut = Math.min(o.haut, haut); o.bas = Math.max(o.bas, bas);
  }
  for (const o of l) {
    const L = o.a - o.de + 1, H = o.bas - o.haut + 1, encre = (x0, x1, y0, y1) => { let n = 0, t = 0; for (let j = Math.round(o.haut + H * y0); j < o.haut + H * y1; j++) for (let i = Math.round(o.de + L * x0); i < o.de + L * x1; i++) { t++; if (noir(i, j)) n++; } return t ? n / t : 0; };
    o.hg = encre(0.05, 0.28, 0.24, 0.42); o.hd = encre(0.72, 0.95, 0.24, 0.42); o.bg = encre(0.05, 0.28, 0.58, 0.76); o.bd = encre(0.72, 0.95, 0.58, 0.76);
    o.barre = (encre(0.5, 0.7, 0.22, 0.42) - encre(0.3, 0.5, 0.22, 0.42) + encre(0.3, 0.5, 0.58, 0.78) - encre(0.5, 0.7, 0.58, 0.78)) / 2; // penchée : le zéro barré
    o.milieu = encre(0.35, 0.65, 0.44, 0.56);
    o.x = x + o.de; o.w = L; o.h = H;
  }
  return l;
}
// Le chiffre que dessine un signe, "" si ce n'est pas net. L'OCR de Windows confond 6, 8, 9, le zéro barré du jeu, B, G, S, e…
function chiffre(o) {
  if (o.w < o.h * 0.5 || o.w > o.h * 0.95) return "";
  const p = (v) => v > 0.7, v = (x) => x < 0.56, { hg, hd, bg, bd } = o;
  if (p(hg) && p(hd) && p(bg) && p(bd)) return o.barre > 0.18 || o.milieu < 0.2 ? "0" : o.barre < 0.12 && o.milieu > 0.7 ? "8" : "";
  if (p(hg) && p(bd)) return p(hd) && v(bg) ? "9" : p(bg) && v(hd) ? "6" : hd < 0.45 && bg < 0.45 ? "5" : "";
  if (p(hd) && hg < 0.45) return p(bd) && bg < 0.45 ? "3" : p(bg) && bd < 0.3 && hg < 0.36 ? "2" : "";
  return "";
}
// Ce qu'on garde d'un signe : ce que l'OCR a lu, corrigé par sa forme. Une lettre à la forme nette devient ce chiffre, sinon elle reste
// une lettre, donc illisible. « ? » : l'OCR et la forme ne disent pas la même chose, ou un 0, 6, 8 ou 9 dont la forme n'est pas nette
function juge(c, o) {
  const f = o ? chiffre(o) : "";
  if (o && /[\d]/.test(c) && (c === "1") === (o.w > o.h * 0.58)) return "?"; // le 1 est étroit, les autres sont larges
  if (/[0689]/.test(c)) return /[0689]/.test(f) ? f : o ? "?" : c;
  if (/\d/.test(c)) return !f || f === c ? c : "?";
  return f || (c === "s" ? "?" : c); // un petit « s » est un 5 ou un 3
}
// Une ligne du panneau, son dernier nombre vérifié signe par signe → { t, coupe }. coupe : il manque un chiffre au nombre lu, un autre
// signe le touche ; il ne compte pas
const LU = "[\\dSILOZBGAEQCD|]", NOMBRE = new RegExp(`^${LU}{1,7}(?:[.,]${LU}{1,2})?$`, "i"), PART100 = new RegExp(`^(${LU}{1,3}?)(%|[0O°º]\\/.*|0,6)$`, "i");
function formes(img, b) {
  const mot = /^\d{1,3} [^\s%]+$/.test(b.t) && NOMBRE.test(b.t.replace(" ", "")) ? b.t : b.t.split(/\s+/).at(-1), pc = mot === b.t && mot.match(PART100); // « 1 5398 » : un seul nombre
  if (!pc && !NOMBRE.test(mot.replace(" ", ""))) return { t: b.t, coupe: false };
  const tous = glyphes(img, b, b.h), l = tous.filter((o) => o.h > b.h * 0.72), dans = (o) => o.x + o.w / 2 > b.x - 2 && o.x + o.w / 2 < b.x + b.w + 2;
  const de = l.findIndex(dans), a = l.findLastIndex(dans);
  if (de < 0) return { t: b.t, coupe: false };
  // Deux signes du même nombre : presque collés, ou séparés par un point
  const suite = (p, q) => !!p && !!q && (q.x - p.x - p.w < b.h * 0.42 || (q.x - p.x - p.w < b.h * 0.95 && tous.some((o) => o.x > p.x + p.w && o.x < q.x && o.h < b.h * 0.4 && o.w < b.h * 0.4 && o.bas > b.h * 0.7)));
  if (pc) return { t: [...pc[1]].map((c, k) => juge(c, l[de + k])).join("") + pc[2], coupe: suite(l[de - 1], l[de]) };
  const nb = mot.replace(/[ .,]/g, "").length, coupe = suite(l[a], l[a + 1]);
  let n = 1; while (suite(l[a - n], l[a - n + 1])) n++;
  if (n !== nb) return { t: b.t, coupe: coupe || n > nb }; // moins de signes que de chiffres : deux se touchent, pas de contrôle possible
  let k = a - n;
  return { t: b.t.slice(0, -mot.length) + [...mot].map((c) => (/[ .,]/.test(c) ? c : juge(c, l[++k]))).join(""), coupe };
}
// L'icône devant le nombre est parfois lue comme un chiffre collé (« 216,000 » pour 16 000). Un vide la sépare du nombre, bien plus
// large que celui qui sépare deux chiffres : quand c'est net, la ligne est rendue sans elle
function sansIcone(img, b) {
  if (!/^[02-9]/.test(b.t) || b.t.replace(/\D/g, "").length < 5) return b.t; // un vrai 1 est étroit, donc loin du chiffre suivant
  const g = glyphes(img, b), reste = g.slice(1);
  if (reste.length < 4) return b.t;
  const vides = reste.map((o, i) => o.de - g[i].a - 1), taille = Math.max(...reste.map((o) => o.bas)) - Math.min(...reste.map((o) => o.haut)) + 1;
  return vides[0] > taille * 0.28 && vides[0] > Math.max(...vides.slice(1)) * 1.8 ? b.t.slice(1).replace(/^\D+/, "") : b.t;
}

// « ◆ 12,680 » → [12680]. L'icône devant le nombre peut être lue comme un chiffre, séparée (« 9 12 680 ») ou collée
// (« 26,800 » pour 6 800) : on propose aussi le nombre sans son début ; le panneau garde celui que la table reconnaît.
function parseSignature(text) {
  const out = [], garde = (n) => { if (n >= 1000 && n <= 999999 && !out.includes(n)) out.push(n); };
  for (const run of text.match(/\d[\d\s.,\u00a0\u202f]*\d|\d/g) || []) {
    const groups = run.split(/[\s\u00a0\u202f]+/);
    for (let i = 0; i < groups.length; i++) garde(Number(groups.slice(i).join("").replace(/\D/g, "")));
    const c = run.replace(/\D/g, "");
    if (c.length === 5 || c.length === 6) garde(Number(c.slice(1)));
  }
  return out;
}

// Les nombres vus au moins deux fois dans les dernières lectures, le plus récent d'abord
const FENETRE = 4;
function accord(lectures, mini = 2) {
  const n = new Map();
  lectures.forEach((l, i) => l.forEach((v, rang) => { const x = n.get(v) || { v, fois: 0 }; x.fois++; x.i = i; x.rang = rang; n.set(v, x); }));
  return [...n.values()].filter((x) => x.fois >= mini).sort((a, b) => b.i - a.i || a.rang - b.rang).map((x) => x.v);
}

// Panneau SCAN RESULTS du jeu → { mass, res, inst } : « MASS: 15398 », « RESISTANCE: 27% », « INSTABILITY: -35%  38.98 » (le -35% est
// l'effet du laser). Le jeu en français (MASSE, RÉSISTANCE, INSTABILITÉ) passe aussi. En tourelle, deux autres blocs l'entourent : à
// gauche le laser, qui a ses propres RESISTANCE et INSTABILITY, à droite la composition et ses pourcentages. Un nombre ne compte donc
// que dans la colonne du bloc. Dans le doute, rien : un chiffre faux est pire que pas de chiffre.
const NOMS = [["res", /R[EÉ][S5][I1L]|S[I1L]STA|[TI][AÀÂ]NC[EÉ]/], ["inst", /[I1L]N[S5][TF]|[TF][AÀÂ]B[I1L]|B[I1L]L[I1L]T/], ["mass", /^\W*(?:M[AÀ4]S{1,2}|[AÀ4]SS)[E1I]?(?![A-ZÀ-Ý])/]];
const TITRE = /\bSC[AÀÌ4]N\b|R[EÉ]S(?:U|O|[IL1]?J)[IL1J]{0,2}[T1]/, LASER = /FRACTUR|OPTIM|OVERCH|WINDOW|SHATT|MINING/;
const COMPO = /C[O0].{0,2}P[O0].{0,2}[ST]|P[O0]S[I1L]T/, CASSE = /MP[O0]SS|EXTR[EÊ]ME|^\W*(?:HARD|MEDIUM|EASY|DIFFICILE|MOYEN|FACILE)\W*$/;
const PART = /^\W*[\dA-Z]{1,3}[.,]\s?[\dA-Z]{1,3}\s*(?:%|[0O]\s*\/)/; // « 40.57% » : la composition. La résistance est toujours un nombre entier
const POURCENT = "(?:%|[0O°º]\\s*\\/|7\\.(?!\\d)|9[6\\/])"; // le signe % est souvent mal lu : « 270/0 », « 277. », « 2796 »
// Une lettre qui ne peut être qu'un chiffre dans un nombre. B (6 ou 8), A, E, G : on ne devine pas
const chiffres = (s) => s.replace(/[SILOZ|]/g, (c) => ({ S: 5, I: 1, L: 1, O: 0, Z: 2, "|": 1 })[c]);
const VALEUR = {
  mass(s) {
    const t = s.replace(/^[^\dA-ZÀ-Ý|]+|[^\dA-ZÀ-Ý|]+$/g, "").replace(/\s+(?:KG|[4<])$/, ""); // le repère « ◂ », à droite de la masse, est lu 4
    const m = (t.match(/\d/g) || []).length < 2 ? null : chiffres(t).match(/^(\d{1,3}(?:[ ,.]\d{3})+|\d \d{3,6}|\d{1,7})(?:[ .,][0CDQÛ]{0,2})?$/), n = m ? Number(m[1].replace(/\D/g, "")) : 0;
    return n >= 200000 && n % 100 === 0 ? n / 100 : n >= 10 ? n : null; // « 891300 » : 8913.00 sans son point
  },
  // Sans signe %, pas de valeur : « 27. » peut être 2 %. Un signe devant : c'est l'effet du laser
  res(s) { const m = s.match(new RegExp(`^[^\\dA-Z+\\-–—−]{0,3}(\\d{1,3})\\s*${POURCENT}(?!.*\\d{2})`)) || s.match(/^[^\dA-Z+\-–—−]{0,3}(\d{2})0\W*$/); return m && /^(?:0|[1-9]\d?|100)$/.test(m[1]) ? Number(m[1]) : null; },
  // Toujours deux décimales à l'écran : « 30060 », c'est 300,60 dont le point n'a pas été lu
  inst(s) {
    const mots = chiffres(s.replace(/[^\dA-ZÀ-Ý%]+$/, "")), m = mots.match(/(?:^\W*|[\s%"/])(\d{1,5})[.,]\s?(\d{2})$/) || mots.match(/^[^\dA-Z+\-–—−%]{0,3}(\d{2,5}?)[ ,.]{0,2}(\d{2})$/);
    return m ? Number(m[1] + "." + m[2]) : null;
  },
};
// Un « ? » collé au nombre : un de ses chiffres est douteux, le reste ne vaut rien (« ?5398 » n'est pas 5398)
for (const k in VALEUR) { const f = VALEUR[k]; VALEUR[k] = (s) => (/\?[\dA-Z.,?]|[\dA-Z.,]\?/.test(s) ? null : f(s)); }
const milieu = (b) => b.y + b.h / 2, fin = (b) => b.x + b.w;
// Où est le bloc : son bord gauche, la largeur d'une lettre, sa limite à droite, et ses noms. Sans titre ni MASS, les noms du bloc du
// laser ne servent pas ; s'il reste un doute, null
function colonne(boxes) {
  const l = boxes.map((b) => ({ ...b, u: b.t.toUpperCase() })), titre = l.find((b) => TITRE.test(b.u) && b.t.length < 24);
  const noms = l.flatMap((b) => { const n = NOMS.find(([, re]) => re.test(b.u)); return n && !TITRE.test(b.u) ? [{ ...b, k: n[0] }] : []; }), laser = l.filter((b) => LASER.test(b.u));
  let x0, lettre, ancre = true;
  if (titre) { const s = titre.u.search(/SC[AÀÌ4]N/), i = s >= 0 ? s : titre.u.search(/R[EÉ]S/) - 5; lettre = titre.w / titre.t.length; x0 = titre.x + i * lettre; }
  else {
    const libres = noms.filter((b) => b.k === "mass" || !laser.some((o) => Math.abs(o.x - b.x) < b.h * 4)), n = libres.find((b) => b.k === "mass") || libres[0];
    if (!n || libres.some((b) => Math.abs(b.x - n.x) > b.h * 4)) return null;
    x0 = n.x; ancre = n.k === "mass"; lettre = n.w / n.t.length;
  }
  const siens = noms.filter((b) => Math.abs(b.x - x0) < lettre * 5), centre = l.find((b) => CASSE.test(b.u) && b.x > x0 + lettre * 3 && fin(b) < x0 + lettre * 24);
  let droite = x0 + lettre * (titre ? 35.5 : 38);
  if (centre) droite = Math.min(droite, 2 * (centre.x + centre.w / 2) - x0 + lettre * 3); // le bandeau du verdict a la largeur du bloc
  for (const b of l) if (b.x > x0 + lettre * 14 && (PART.test(b.u) || COMPO.test(b.u))) droite = Math.min(droite, b.x);
  const bas = Math.min(...l.filter((b) => b !== titre && Math.abs(b.x - x0) < lettre * 5 && (COMPO.test(b.u) || PART.test(b.u)) || b === centre).map((b) => b.y));
  return { x0, lettre, droite, haut: titre ? milieu(titre) + titre.h * 0.5 : -Infinity, bas, noms: siens, titre, ancre };
}
function parseRock(boxes) {
  const out = { mass: 0, res: null, inst: null, lines: boxes.map((b) => b.t), rond: false, cases: null };
  const c = colonne(boxes);
  if (!c) return out;
  const pose = (k, v) => { if (v != null && (k === "mass" ? !out.mass : out[k] == null)) out[k] = v; }, y = {};
  for (const n of c.noms) if (y[n.k] == null) {
    y[n.k] = milieu(n);
    // Le nom et son nombre d'un seul tenant
    const u = n.t.toUpperCase(), i = u.search(NOMS.find(([k]) => k === n.k)[1]), reste = u.slice(i).replace(/^\W*[A-ZÀ-Ý1|\\{}!]+/, "").replace(/^[\s:;.•'*]+/, "");
    if (/\d/.test(reste) && !n.coupe) pose(n.k, VALEUR[n.k](reste));
  }
  // La hauteur des trois lignes : d'après les noms lus, sinon d'après le titre. pas : l'écart entre deux lignes
  const rang = { mass: 0, res: 1, inst: 2 }, lus = Object.keys(y), noms = lus.length;
  const pas = noms > 1 ? Math.abs((y[lus[0]] - y[lus.at(-1)]) / (rang[lus[0]] - rang[lus.at(-1)])) : c.lettre * (noms ? 3 : 2.7);
  if (!noms && !c.titre) return out;
  for (const k in rang) if (!lus.includes(k)) y[k] = noms ? y[lus[0]] + (rang[k] - rang[lus[0]]) * pas : milieu(c.titre) + pas * (2.48 + rang[k]);
  const nombres = boxes.map((b) => ({ ...b, u: b.t.toUpperCase() })).filter((b) => /\d|%/.test(b.u) && !c.noms.some((n) => n.x === b.x && n.y === b.y) && b.x > c.x0 + c.lettre * 6 && fin(b) <= c.droite && !PART.test(b.u) && !/SCU|\/\s*\d{2}/.test(b.u));
  // Dans un cockpit le panneau est penché : la bonne pente est celle qui met le plus de nombres en face de leur nom
  let best = null;
  for (let p = -14; p <= 14; p++) {
    const pente = p / 100, l = [];
    for (const k in rang) {
      let m = null;
      for (const v of nombres) {
        const h = milieu(v) - pente * (v.x + v.w / 2 - c.x0 - c.lettre * 5), e = Math.abs(h - y[k]) / pas;
        // Le plus à droite de sa ligne : à gauche de l'instabilité s'affiche l'effet du laser, « -35% »
        if (e < (lus.includes(k) ? 0.38 : 0.32) && h > c.haut && h < c.bas && (!m || fin(v) > fin(m.b))) m = { k, e, b: v, v: v.coupe ? null : VALEUR[k](v.u) };
      }
      if (m) l.push(m);
    }
    const note = l.reduce((s, x) => s + (x.v != null ? 2 : 0.5) - x.e, 0) - Math.abs(pente) * 2;
    if (!best || note > best.note) best = { note, l, pente };
  }
  // Les trois nombres finissent au même endroit, à droite : un nombre qui s'arrête avant a perdu son dernier chiffre. La masse ne sert de
  // repère que seule : son « ◂ » est parfois lu avec elle. Sans aucun nom lu, il faut deux nombres pour y croire
  const reperes = best.l.filter((x) => x.k !== "mass"), bord = Math.max(...(reperes.length ? reperes : best.l).map((x) => fin(x.b))), bons = best.l.filter((x) => bord - fin(x.b) < c.lettre * 0.75);
  if (noms || bons.filter((x) => x.v != null).length > 1) for (const x of bons) pose(x.k, x.v);
  if (!c.ancre && !out.mass) out.res = out.inst = null;
  // Où relire ce qui manque : la place des trois nombres, au bord droit
  const d = Number.isFinite(bord) ? bord : null;
  if (d != null) out.cases = Object.fromEntries(Object.keys(rang).map((k) => { const x = d - c.lettre * 10, h = y[k] + best.pente * (d - c.lettre * 3 - c.x0 - c.lettre * 5); return [k, { x, y: h - pas * 0.5, w: c.lettre * 11.5, h: pas }]; }));
  out.rond = bons.some((x) => x.k === "res" && ROND.test(x.b.u));
  return out;
}
const complet = (r) => !!r && r.mass > 0 && r.res != null;
// La case du % relue seule → la résistance ou null
const ROND = new RegExp(`^[^\\dA-Z+\\-–—−]{0,3}[AOECQD]\\s*${POURCENT}\\W*$`);
const caseRes = (t) => { const u = t.toUpperCase(), v = VALEUR.res(u); return v != null ? v : ROND.test(u) ? 0 : null; };

// Le rocher devant toi, lecture après lecture. e : { lus, rk } d'avant, p : ce que parseRock vient de rendre → le nouvel état.
// Une AUTRE masse lue deux fois depuis la dernière de l'ancien : c'est un autre rocher, l'ancien s'efface en entier. Une valeur compte
// à partir de deux lectures ; vue trois fois et seule dans ce cas, elle est sûre, et peut en remplacer une autre à l'écran.
// Une masse coupée (« 54 » pour 5480) ou sans son point (« 548000 ») ne compte pas quand la bonne est là, et 15396 est le même rocher
// que 15398 : un chiffre pris pour son sosie
const SUR = 3;
const sosie = (a, b) => { const x = String(a), y = String(b), d = [...x].flatMap((c, i) => (c === y[i] ? [] : [c + y[i]])); return x.length === y.length && d.length === 1 && /^[03689]{2}$/.test(d[0]); };
const coupe = (m, d) => d > m && String(d).startsWith(String(m));
const meme = (rk, m) => !!rk && m > 0 && (m === rk.mass || sosie(m, rk.mass));
function suisRocher(e, p) {
  const lus = [...e.lus, p].slice(-FENETRE - 2);
  const fausse = (m) => lus.some((r) => r.mass && (coupe(m, r.mass) || r.mass * 100 === m)) || (!!e.rk && (e.rk.mass * 100 === m || (coupe(m, e.rk.mass) && lus.filter((r) => r.mass === m).length < SUR)));
  const masse = (r) => (r.mass && !fausse(r.mass) ? r.mass : 0), depuis = lus.findLastIndex((r) => meme(e.rk, masse(r))) + 1;
  const neuve = accord(lus.slice(depuis).map((r) => (masse(r) ? [r.mass] : [])))[0] || 0;
  let rk = e.rk, siens = [];
  if (neuve) {
    rk = { n: rk ? rk.n + 1 : 1, mass: neuve, avant: 0, res: null, inst: null, lus: [], vus: { mass: {}, res: {}, inst: {} } };
    siens = lus.slice(lus.findIndex((r, i) => i >= depuis && masse(r) === neuve)).filter((r) => !masse(r) || meme(rk, r.mass));
  } else if (rk && depuis && !lus.slice(depuis).some(masse)) siens = [p]; // sans masse lisible : au rocher de la dernière masse lue
  if (!siens.length) return { lus, rk, vu: false };
  const vus = { mass: { ...rk.vus.mass }, res: { ...rk.vus.res }, inst: { ...rk.vus.inst } }, l = [...rk.lus, ...siens].slice(-FENETRE - 2);
  for (const r of siens) for (const k in vus) if (k === "mass" ? masse(r) : r[k] != null) vus[k][r[k]] = (vus[k][r[k]] || 0) + 1;
  const lu = (k) => { const v = accord(l.map((r) => (r[k] != null ? [r[k]] : [])))[0]; return v == null ? rk[k] : v; };
  const mass = Number(Object.keys(vus.mass).reduce((m, x) => ((vus.mass[x] || 0) > (vus.mass[m] || 0) ? x : m), String(rk.mass)));
  return { lus, vu: true, rk: { n: rk.n, mass, avant: mass !== rk.mass ? rk.mass : rk.avant, res: lu("res"), inst: lu("inst"), lus: l, vus } };
}
const sure = (rk, k) => rk[k] != null && rk.vus[k][rk[k]] >= SUR && !Object.entries(rk.vus[k]).some(([v, n]) => Number(v) !== rk[k] && n >= SUR);
class ScanReader extends EventEmitter {
  constructor(cfg = {}, dataDir, demo = false) {
    super();
    // Démo : lit une fausse scène dessinée par HELM (mock/scan-demo.png) au lieu de l'écran
    this.demo = demo;
    this.dossier = dataDir;
    this.poste = "cockpit"; // le jeu ne dessine pas ses panneaux au même endroit aux commandes et en tourelle : une zone par place
    this.zones = { cockpit: {}, tourelle: {} };
    this.fov = null; // champ de vision du jeu, noté avec chaque zone : quand il change, les panneaux bougent
    this.seq = 0;
    this.intervalMs = (cfg && cfg.intervalMs) || 600;
    this.displayId = cfg && cfg.display; // écran du jeu : principal par défaut
    for (const poste of ["cockpit", "tourelle"]) for (const quoi of ["scan", "rock"]) try { this.zones[poste][quoi] = JSON.parse(fs.readFileSync(this.fichier(quoi, poste), "utf8")); } catch {}
    if (!this.zones.cockpit.scan && demo) this.zones.cockpit.scan = { x: 0.648, y: 0.551, w: 0.04, h: 0.027 };
    // Deuxième zone : la liste des commandes du terminal de raffinerie
    this.rfFile = path.join(dataDir, demo ? "refinery-zone-demo.json" : "refinery-zone.json");
    try { this.rfZone = JSON.parse(fs.readFileSync(this.rfFile, "utf8")); } catch { this.rfZone = null; }
    this.rock = 0; this.turn = 0; this.rkLast = "";
    this.lus = []; this.suivi = { lus: [], rk: null }; // les dernières lectures : signature, panneau du rocher
    this.relus = 0; // relectures de la case du % pour ce rocher
    this.vide = 0; this.rkVide = 0; this.calme = 0; // lectures de suite sans rien, tours sans rien de neuf
    this.secours = false; this.uni = 0;
    this.bilan = null;
    this.ocrQueue = Promise.resolve();
    this.active = false;
    this.tour = 0; // numéro de la boucle de lecture en cours
    this.lecture = Promise.resolve();
    this.proc = null;
    this.waiting = null;
    this.last = null;
  }

  // Signature du radar, et panneau SCAN RESULTS (masse, résistance, instabilité du rocher). Pas de zone à elle en tourelle : celle des commandes
  fichier(quoi, poste) { return path.join(this.dossier, `${quoi}-zone${poste === "tourelle" ? "-tourelle" : ""}${this.demo ? "-demo" : ""}.json`); }
  get zone() { return this.zones[this.poste].scan || this.zones.cockpit.scan || null; }
  get rkZone() { return this.zones[this.poste].rock || this.zones.cockpit.rock || null; }
  zoneDe(kind) { return kind === "refinery" ? this.rfZone : kind === "rock" ? this.rkZone : this.zone; }
  oublie() { this.last = null; this.lus = []; this.rkLast = ""; this.suivi = { lus: [], rk: null }; this.relus = 0; }
  setPoste(tourelle) { const p = tourelle ? "tourelle" : "cockpit"; if (p !== this.poste) { this.poste = p; this.oublie(); } }
  // Le champ de vision a changé depuis le tracé : la zone n'est sans doute plus au bon endroit
  decalee(kind) { const z = this.zoneDe(kind); return !!(z && z.fov && this.fov && Math.abs(z.fov - this.fov) >= 1); }

  gameDisplay() {
    const all = screen.getAllDisplays();
    return (typeof this.displayId === "number" && all[this.displayId]) || screen.getPrimaryDisplay();
  }

  // Le rectangle de l'écran du jeu, en vrais pixels, réduit à la zone si on en donne une
  pixels(zone) {
    const d = this.gameDisplay(), e = screen.dipToScreenRect ? screen.dipToScreenRect(null, d.bounds) : d.bounds;
    const z = zone || { x: 0, y: 0, w: 1, h: 1 };
    return { x: Math.round(e.x + z.x * e.width), y: Math.round(e.y + z.y * e.height), w: Math.max(8, Math.round(z.w * e.width)), h: Math.max(8, Math.round(z.h * e.height)) };
  }

  // La photo de la zone, et d'elle seule. Avant, chaque lecture photographiait tous les écrans du PC en taille réelle.
  // Si la petite copie ne rend qu'une couleur (jeu en plein écran exclusif), l'ancienne façon prend le relais, au ralenti.
  async photo(zone) {
    if (this.demo) return decoupe(nativeImage.createFromPath(path.join(__dirname, "..", "..", "..", "mock", "scan-demo.png")), zone);
    if (!this.secours) {
      const r = this.pixels(zone), file = this.tmpFile("zone"), t0 = Date.now();
      const { img, uni } = await this.aLaFile(async () => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        try {
          const rep = await this.demande(`@${r.x} ${r.y} ${r.w} ${r.h}|${file}`);
          return { img: nativeImage.createFromBuffer(fs.readFileSync(file)), uni: rep === "uni" };
        } finally { try { fs.rmSync(file, { force: true }); } catch {} }
      });
      if (this.bilan) this.bilan.photo += Date.now() - t0;
      this.uni = uni ? this.uni + 1 : 0;
      if (this.uni < 3) return img;
      const autre = decoupe(await this.toutLEcran(), zone);
      if (!uneCouleur(autre)) { this.secours = true; console.warn("[lecture] la copie de la zone est vide: retour à la photo de tout l'écran, au ralenti"); }
      this.uni = 0;
      return autre;
    }
    return decoupe(await this.toutLEcran(), zone);
  }

  async toutLEcran() {
    const d = this.gameDisplay();
    const size = { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) };
    // Sans réponse au bout de 5 s, on laisse tomber cette lecture : la suivante repart, au lieu d'attendre pour toujours
    let fin;
    const trop = new Promise((_, ko) => { fin = setTimeout(() => ko(new Error("no response from the capture")), 5000); });
    const sources = await Promise.race([desktopCapturer.getSources({ types: ["screen"], thumbnailSize: size }), trop]).finally(() => clearTimeout(fin));
    const src = sources.find((s) => String(s.display_id) === String(d.id)) || sources[0];
    if (!src) throw new Error("Game screen not found");
    return src.thumbnail;
  }

  // Image réduite de l'écran du jeu, pour tracer la zone au doigt
  async snapshot(kind = null) {
    const img = await this.photo(null);
    return { image: this.reduite(img), zone: this.zoneDe(kind), poste: this.poste, reglees: this.reglees(kind), decalee: this.decalee(kind) };
  }
  reduite(img) { return img.resize({ width: 1600 }).toDataURL(); }
  // Les postes qui ont leur propre zone : en tourelle, sans zone à elle, c'est celle du pilote qui sert
  reglees(kind) { const quoi = kind === "rock" ? "rock" : "scan"; return { cockpit: !!this.zones.cockpit[quoi], tourelle: !!this.zones.tourelle[quoi] }; }

  setZone(zone, kind = null, poste = null) {
    if (!["cockpit", "tourelle"].includes(poste)) poste = this.poste;
    const c = (v) => Math.max(0, Math.min(1, Number(v)));
    const z = { x: c(zone.x), y: c(zone.y), w: c(zone.w), h: c(zone.h) };
    // Tracée autour d'un nombre de quatre chiffres, elle doit garder la place d'un nombre de six : on élargit à droite
    if (!kind) { const p = this.pixels(null); z.w = Math.min(1 - z.x, Math.max(z.w, (2.6 * z.h * p.h) / p.w)); }
    if (this.fov) z.fov = this.fov;
    const quoi = kind === "rock" ? "rock" : "scan", file = kind === "refinery" ? this.rfFile : this.fichier(quoi, poste);
    if (kind === "refinery") this.rfZone = z; else { this.zones[poste][quoi] = z; this.oublie(); }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(z));
    return z;
  }

  // Lecture d'un écran de texte (terminal de raffinerie, panneau du rocher) : chaque ligne avec sa position dans la zone,
  // pour que le panneau sépare les colonnes (une commande par colonne). Une seule lecture, à la demande.
  async readText(kind = "refinery", apercu = true) {
    const zone = this.zoneDe(kind);
    if (!zone) return { error: "nozone" };
    const crop = await this.photo(zone);
    const rocher = kind === "rock", vues = kind === "refinery" ? [TELLE, CONTRASTE[0]] : rocher ? PANNEAU : CONTRASTE, a = await this.lignesDe(crop, vues[0], rocher);
    let b = [];
    try { b = await this.lignesDe(crop, vues[1], rocher); } catch {}
    const score = (l) => l.reduce((s, x) => s + (x.t.match(/[A-Za-z0-9]/g) || []).length, 0);
    const best = score(b) > score(a) * 1.15 ? b : a;
    const preview = apercu ? crop.resize({ width: Math.min(480, crop.getSize().width) }).toDataURL() : "";
    // Panneau du rocher : chacune des deux lectures peut rater une valeur, on prend chaque valeur là où elle est. Deux réponses : aucune
    let rock, lu;
    if (rocher) {
      const [p, q] = [parseRock(b), parseRock(a)], une = (x, y) => (x == null || x === y ? y : y == null ? x : null);
      lu = { mass: une(p.mass || null, q.mass || null) || 0, res: une(p.res, q.res), inst: une(p.inst, q.inst) };
      if (p.res == null && q.res == null && lu.mass) lu.res = await this.relis(crop, p.cases ? { ...p, rond: p.rond || q.rond } : q);
      rock = complet(lu) ? lu : null;
    }
    return { lines: best.map((x) => x.t), boxes: best, width: crop.getSize().width, height: crop.getSize().height, text: best.map((x) => x.t).join(" · "), preview, rock, lu };
  }
  // Une lecture avec les positions
  async lignesDe(crop, vue, verifie = false) {
    const img = vue(crop), k = (img.getSize().width - 2 * MARGE) / crop.getSize().width;
    return enLignes(await this.ocrImage(img, true)).map((b) => ({ x: (b.x - MARGE) / k, y: (b.y - MARGE) / k, w: b.w / k, h: b.h / k, ...(verifie ? formes(img, b) : { t: b.t }) }));
  }

  // Le texte de la signature, sans l'icône qui la précède
  async nombre(img) { return enLignes(await this.ocrImage(img, true)).map((b) => sansIcone(img, b)).join(" || "); }

  // Le bouton « Tester la lecture » : les deux façons de lire, avec l'image préparée
  async readOnce(apercu = false) {
    if (!this.zone) return { error: "Zone not set" };
    return this.readImage(await this.photo(this.zone), apercu);
  }
  async readImage(crop, apercu = false) {
    const ready = CONTRASTE[0](crop);
    const t1 = await this.nombre(ready);
    const t2 = await this.nombre(CONTRASTE[1](crop));
    const values = [...new Set([...parseSignature(t1), ...parseSignature(t2)])];
    return { text: t1 === t2 ? t1 : `${t1} / ${t2}`, values, preview: apercu ? ready.resize({ width: Math.min(360, ready.getSize().width) }).toDataURL() : "" };
  }

  // Fichiers temporaires en rotation (l'OCR peut garder le précédent ouvert un instant),
  // toujours les mêmes noms : rien ne s'accumule d'un lancement à l'autre
  tmpFile(i) { return path.join(os.tmpdir(), "helm-scan", `${i}.png`); }

  // Les lectures passent une par une (la lecture auto du scan et celle du terminal peuvent se croiser)
  ocrImage(img, boxes = false) {
    return this.aLaFile(async () => {
      const file = this.tmpFile(this.seq++ % 4);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, img.toPNG());
      try { return await this.demande((boxes ? "*" : "") + file); } finally { try { fs.rmSync(file, { force: true }); } catch {} }
    });
  }
  aLaFile(run) {
    const p = this.ocrQueue.then(run, run);
    this.ocrQueue = p.catch(() => {});
    return p;
  }

  // Une ligne au petit programme de lecture (photo d'une zone ou texte d'une image), une réponse
  demande(ligne) {
    return new Promise((resolve, reject) => {
      this.startOcr();
      this.waiting = { resolve, reject };
      const send = () => { this.proc.stdin.write(ligne + "\n"); this.compte(5000); };
      // Premier lancement : PowerShell et l'OCR de Windows peuvent mettre plusieurs secondes à arriver, jeu ouvert
      if (this.ocrReady) send(); else { this.onReady = send; this.compte(30000); }
    });
  }
  // Pas de réponse à temps : l'OCR est relancé à la lecture suivante, sinon sa réponse en retard passerait pour celle d'après
  compte(ms) {
    clearTimeout(this.ocrTimer);
    this.ocrTimer = setTimeout(() => { const p = this.proc; this.finOcr(new Error("no response from OCR")); if (p) p.kill(); }, ms);
  }
  // Fin de l'OCR (délai, arrêt) : la lecture en attente est rendue en erreur
  finOcr(e) {
    clearTimeout(this.ocrTimer);
    const w = this.waiting;
    this.proc = this.waiting = this.onReady = null;
    this.ocrReady = false;
    if (w) w.reject(e);
  }

  startOcr() {
    if (this.proc) return;
    this.ocrReady = false;
    const p = this.proc = lowPriority(spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
      "-File", path.join(__dirname, "..", "scripts", "ocr.ps1")], { windowsHide: true }));
    lignes(p.stdout, (line) => {
      if (this.proc !== p) return;
      if (line === "READY") { this.ocrReady = true; const f = this.onReady; this.onReady = null; if (f) f(); return; }
      const w = this.waiting;
      this.waiting = null;
      clearTimeout(this.ocrTimer);
      if (!w) return;
      if (line === "T" || line.startsWith("T ")) w.resolve(line.slice(2));
      else w.reject(new Error(line.slice(2) || "OCR"));
    });
    const fini = (e) => { if (this.proc === p) this.finOcr(e instanceof Error ? e : new Error("OCR stopped")); };
    p.on("exit", fini); p.on("error", fini);
    p.stdin.on("error", () => {}); // processus mort entre-temps : « exit » s'en charge
  }

  // Lecture en continu tant que le panneau la demande (mode SCAN / MINAGE, lecture auto activée).
  // Une valeur n'est annoncée que si deux lectures donnent le même nombre.
  // rock : lire aussi le panneau SCAN RESULTS. 1 : un tour sur trois (page SCAN) ; 2 : deux tours sur trois (page MINAGE)
  setActive(on, rock = 0) {
    this.rock = Number(rock) || 0;
    this.calme = 0;
    if (on === this.active) return;
    this.active = on;
    clearTimeout(this.timer);
    if (on) { this.bilan = { debut: Date.now(), tours: 0, ms: 0, pire: 0, photo: 0, vu: 0, rate: 0 }; this.lus = []; this.suivi = { lus: [], rk: null }; this.relus = 0; this.loop(++this.tour); } else this.noteBilan();
  }
  // Dans le journal : des durées et des comptes, jamais ce qui a été lu
  noteBilan() {
    const b = this.bilan;
    this.bilan = null;
    if (b && b.tours) console.log(`[lecture] ${Math.round((Date.now() - b.debut) / 1000)} s de lecture à l'écran: ${b.tours} lectures, ${Math.round(b.ms / b.tours)} ms chacune (photo ${Math.round(b.photo / b.tours)} ms, la plus longue ${b.pire} ms), ${b.vu} valeur(s), ${b.rate} échec(s)`);
  }

  // Rocher. Ce qui est lu est annoncé sans attendre le reste : res et inst valent null tant qu'ils ne le sont pas
  async readRock() {
    if (!this.rkZone) { this.emit("rock", { state: "nozone" }); return; }
    const crop = await this.photo(this.rkZone), l = await this.lignesDe(crop, PANNEAU[this.rkSens = ((this.rkSens || 0) + 1) % PANNEAU.length], true);
    const p = parseRock(l), text = l.map((x) => x.t).join(" · "), connu = this.suivi.rk;
    if (p.mass && p.res == null && !(meme(connu, p.mass) && connu.res != null) && this.relus < RELIRE) { this.relus++; p.res = await this.relis(crop, p); }
    this.suivi = suisRocher(this.suivi, p);
    this.rkVide = p.mass || p.res != null || p.inst != null ? 0 : this.rkVide + 1;
    if (this.rkVide > FENETRE) this.rkLast = "";
    const { rk, vu } = this.suivi;
    if (rk && (!connu || connu.n !== rk.n)) this.relus = 0;
    const sur = rk && { mass: sure(rk, "mass"), res: sure(rk, "res"), inst: sure(rk, "inst") }, key = vu ? [rk.mass, rk.res, rk.inst, sur.mass, sur.res, sur.inst].join("|") : "";
    if (key && key !== this.rkLast) { this.rkLast = key; this.vuUn(); this.emit("rock", { state: "value", mass: rk.mass, res: rk.res, inst: rk.inst, avant: rk.avant, sur, text }); }
    else this.emit("rock", { state: "watch", text, vide: this.rkVide, lu: { mass: !!p.mass, res: p.res != null, inst: p.inst != null } });
  }
  // La case du % toute seule, très agrandie, avec deux contrastes. Répétée côte à côte la première fois : l'OCR de Windows voit mal un texte de deux signes.
  // Une seule lettre ronde devant le % est un zéro ; deux réponses différentes : pas de réponse
  async relis(crop, p) {
    if (!p.cases) return null;
    const { width, height } = crop.getSize(), c = p.cases.res, x = Math.max(0, Math.round(c.x)), y = Math.max(0, Math.round(c.y)), w = Math.min(width - x, Math.round(c.w)), h = Math.min(height - y, Math.round(c.h));
    if (w < 12 || h < 8) return null;
    const petite = crop.crop({ x, y, width: w, height: h }), vus = [];
    for (const vue of SEULE) {
      const img = vue(petite), l = enLignes(await this.ocrImage(img, true)).flatMap((b) => { const f = formes(img, b), v = f.coupe ? null : caseRes(f.t); return v == null ? [] : [v]; });
      if (l.length) vus.push(l.every((v) => v === l[0]) ? l[0] : null);
    }
    return vus.length ? (vus.every((v) => v === vus[0]) ? vus[0] : null) : p.rond ? 0 : null;
  }
  vuUn() { this.calme = 0; if (this.bilan) this.bilan.vu++; }

  // Une seule boucle à la fois : coupée puis rallumée pendant une lecture, l'ancienne finit sa lecture et s'arrête (son numéro
  // n'est plus le bon), la nouvelle l'attend.
  // La pause suit le temps pris : jamais plus d'un cinquième du temps à lire, même si le PC est chargé. Rien de neuf : deux fois moins souvent.
  async loop(n) {
    await this.lecture;
    if (!this.active || n !== this.tour) return;
    const t0 = Date.now(), tiers = this.turn++ % 3 === 2, rocher = this.rock === 2 ? !tiers : this.rock === 1 && tiers;
    this.calme++;
    await (this.lecture = rocher ? this.lireRocher() : this.lireRadar());
    const ms = Date.now() - t0, b = this.bilan;
    if (b) { b.tours++; b.ms += ms; b.pire = Math.max(b.pire, ms); }
    const pause = Math.max(this.intervalMs * (this.calme > 12 ? 2 : 1), ms * 4, this.secours ? 4000 : 0);
    if (this.active && n === this.tour) this.timer = setTimeout(() => this.loop(n), pause);
  }
  async lireRocher() { try { await this.readRock(); } catch (e) { this.rate("rock", e); } }
  async lireRadar() {
    try {
      if (!this.zone) return void this.emit("reading", { state: "nozone" });
      const crop = await this.photo(this.zone);
      this.sens = this.sens ? 0 : 1;
      const text = await this.nombre(CONTRASTE[this.sens](crop)), vus = parseSignature(text);
      this.lus = [...this.lus, vus].slice(-FENETRE);
      this.vide = vus.length ? 0 : this.vide + 1;
      if (this.vide >= FENETRE) this.last = null; // plus rien à l'écran : la même valeur pourra être réannoncée
      const values = accord(this.lus), key = values.join(",");
      if (key && key !== this.last) { this.last = key; this.vuUn(); this.emit("reading", { state: "value", values, text }); }
      else this.emit("reading", { state: "watch", text, vide: this.vide, values });
    } catch (e) { this.rate("reading", e); }
  }
  rate(quoi, e) {
    if (this.bilan && this.bilan.rate++ < 3) console.warn(`[lecture] ${quoi === "rock" ? "rocher" : "signature"}: ${e.message}`);
    this.emit(quoi, { state: "error", text: e.message });
  }

  stop() {
    this.active = false;
    clearTimeout(this.timer); clearTimeout(this.ocrTimer);
    if (this.proc) this.proc.kill();
    this.noteBilan();
    for (const i of [0, 1, 2, 3, "zone"]) { try { fs.rmSync(this.tmpFile(i), { force: true }); } catch {} }
  }
}

// La zone (en parts de l'image) découpée dans une image de tout l'écran
function decoupe(img, zone) {
  if (!zone) return img;
  const { width, height } = img.getSize();
  return img.crop({ x: Math.round(zone.x * width), y: Math.round(zone.y * height), width: Math.max(8, Math.round(zone.w * width)), height: Math.max(8, Math.round(zone.h * height)) });
}
function uneCouleur(img) { const p = img.toBitmap(); for (let i = 4; i < p.length; i += 4) if (p[i] !== p[0] || p[i + 1] !== p[1] || p[i + 2] !== p[2]) return false; return true; }

module.exports = { ScanReader, parseSignature, parseRock, suisRocher, caseRes, prepare, accord, glyphes, chiffre, formes, sansIcone, enLignes, PANNEAU, CONTRASTE };
