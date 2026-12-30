// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le dessin d'une soute, de trois quarts : ses grilles à leur place dans le vaisseau, les caisses dedans, et par où on les atteint.
// Un texte SVG, sans rien toucher à l'écran : modules/cargo.js l'affiche.
import { esc } from "../core/util.js";
import { versVaisseau, nomDit } from "../core/soute-plan.js";

const ENCRE = "#10151a", A = 34, B = 16, C = 30; // une case à l'écran : en travers, en profondeur, en hauteur
const cache = (m, n) => !(m.X <= n.x || m.Y <= n.y || m.Z <= n.z); // m passe devant n
// Du fond vers l'avant : chacune se dessine quand toutes celles de derrière le sont
function trie(l) {
  const avant = l.map((m, i) => l.map((n, j) => j).filter((j) => j !== i && !cache(l[j].b, m.b) && cache(m.b, l[j].b))), reste = avant.map((x) => x.length), suite = l.map(() => []), out = [], fait = l.map(() => false);
  avant.forEach((x, i) => x.forEach((j) => suite[j].push(i)));
  while (out.length < l.length) { let i = reste.findIndex((n, k) => !fait[k] && n <= 0); if (i < 0) i = fait.indexOf(false); fait[i] = true; out.push(l[i]); for (const j of suite[i]) reste[j]--; }
  return out;
}
const dedans = (p, poly) => { let s = 0; for (let i = 0; i < poly.length; i++) { const [a, b] = poly[i], [c, d] = poly[(i + 1) % poly.length], v = (c - a) * (p[1] - b) - (d - b) * (p[0] - a); if (Math.abs(v) < 1e-6) continue; if (s && Math.sign(v) !== s) return false; s = Math.sign(v); } return true; };

// L'angle qui montre le plus de portes, en SCU. 0 : on voit la gauche et l'arrière, puis l'arrière et la droite, la droite et l'avant…
const VUS = [["gauche", "arriere"], ["arriere", "droite"], ["droite", "avant"], ["avant", "gauche"]];
export const angleDe = (S) => { const n = VUS.map((v) => S.reduce((a, s) => a + (v.includes(s.sens) && !s.libre ? s.scu : 0), 0)); return n.indexOf(Math.max(...n)); };

// plan : { G, S } (core/soute-plan.js). boites : [{ c, e : "la" | "sort" | "bouge" | "entre" | "vise" | "ombre", t : sa couleur, n : son numéro }]
// angle : 0 à 3, un quart de tour à chaque fois. loupe : une seule soute, -1 : toutes. taille : la place à l'écran, en pixels
export function dessine({ G, S }, boites, { angle = 0, loupe = -1, taille = [600, 330] } = {}) {
  const seule = S[loupe] ? loupe : -1, vues = G.map((g, i) => i).filter((i) => seule < 0 || G[i].s === seule), montre = S.map((s, i) => i).filter((i) => seule < 0 || i === seule), une = montre.length === 1;
  const bas = (k) => Math.min(...vues.map((i) => G[i][k])), haut = (k, n) => Math.max(...vues.map((i) => G[i][k] + G[i][n]));
  const ox = bas("du"), oy = bas("dv"), oz = bas("dh"), w0 = haut("du", "lu") - ox, l0 = haut("dv", "lv") - oy;
  const pt = (x, y) => (angle === 0 ? [x, y] : angle === 1 ? [y, w0 - x] : angle === 2 ? [w0 - x, l0 - y] : [l0 - y, x]);
  const X = (x, y) => (y - x) * A, Y = (x, y, z) => (x + y) * B - z * C, P = (l) => l.map(([x, y, z]) => X(x, y).toFixed(1) + "," + Y(x, y, z).toFixed(1)).join(" ");
  const boite = (u, v, h, lu, lv, lh) => { const [x1, y1] = pt(u - ox, v - oy), [x2, y2] = pt(u - ox + lu, v - oy + lv); return { x: Math.min(x1, x2), y: Math.min(y1, y2), z: h - oz, X: Math.max(x1, x2), Y: Math.max(y1, y2), Z: h - oz + lh }; };
  const grilles = G.map((g) => boite(g.du, g.dv, g.dh, g.lu, g.lv, g.h)), tour = montre.map((i) => { const l = S[i].g.map((k) => grilles[k]), m = (k) => Math.min(...l.map((b) => b[k])), M = (k) => Math.max(...l.map((b) => b[k])); return { i, b: { x: m("x"), y: m("y"), z: m("z"), X: M("X"), Y: M("Y"), Z: M("Z") } }; });
  const items = boites.filter((o) => vues.includes(o.c.g)).map((o) => { const g = G[o.c.g], b = versVaisseau(o.c, g); return { ...o, s: g.s, b: boite(g.du + b.u, g.dv + b.v, g.dh + b.h, b.lu, b.lv, b.lh) }; });
  const contour = (b) => [[b.x, b.y, b.Z], [b.x, b.Y, b.Z], [b.x, b.Y, b.z], [b.X, b.Y, b.z], [b.X, b.y, b.z], [b.X, b.y, b.Z]].map(([x, y, z]) => [X(x, y), Y(x, y, z)]);

  // L'image se cadre sur les grilles ; les textes gardent la même taille à l'écran, quelle que soit la soute
  const tous = tour.flatMap((s) => contour(s.b)); let x0 = Math.min(...tous.map((p) => p[0])), x1 = Math.max(...tous.map((p) => p[0])), y0 = Math.min(...tous.map((p) => p[1])), y1 = Math.max(...tous.map((p) => p[1]));
  const marge = une ? [24, 34] : [30, 40], largeur = Math.max(x1 - x0 + 2 * marge[0], 420), hauteur = Math.max(y1 - y0 + 2 * marge[1], 250), titre = seule < 0 ? 0 : 58, pied = seule >= 0 && (S[seule].libre || VUS[angle][0] === S[seule].sens) ? 40 : 0, px = 1 / Math.min(taille[0] / largeur, (taille[1] - titre - pied) / hauteur), police = 17 * px; // une soute en grand : la ligne du haut, et les boutons du bas quand sa porte est de leur côté
  x0 -= (largeur - x1 + x0) / 2; x1 = x0 + largeur; y0 -= (hauteur - y1 + y0) / 2; y1 = y0 + hauteur + pied * px; y0 -= titre * px;

  const pente = (2 * B) / C, cachee = (x, y, z) => items.some(({ b: m, e }) => e !== "ombre" && Math.max(0.01, m.x - x, m.y - y, (m.z - z) / pente) < Math.min(m.X - x, m.Y - y, (m.Z - z) / pente) - 0.01);
  // Le numéro se pose là où aucune autre caisse ne le cache. Trop petite, ou cachée partout : pas de numéro, sa couleur suffit
  const place = (o) => { for (const [i, j] of [[0, 0], [0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [1, -1], [-1, 1], [-1, -1]]) { const x = (o.x + o.X) / 2 + (i * (o.X - o.x)) / 4, y = (o.y + o.Y) / 2 + (j * (o.Y - o.y)) / 4; if ([[0, 0], [0.3, -0.3], [-0.3, 0.3], [0.2, 0.2], [-0.2, -0.2]].every(([u, v]) => !cachee(x + u, y + v, o.Z))) return [X(x, y), Y(x, y, o.Z)]; } return null; };
  const caisse = ({ c, b: o, e, t, n }) => {
    const plein = e === "entre" || e === "vise", f = (pts, op) => `<polygon points="${P(pts)}" fill="${plein ? t : "#1b242b"}" fill-opacity="${plein ? op : e === "ombre" ? 0 : 0.92}" stroke="${e === "vise" ? "#fff" : plein ? ENCRE : t}" stroke-width="${e === "vise" ? 3.4 : e === "ombre" ? 1 : 1.7}"${e === "sort" || e === "bouge" ? ' stroke-dasharray="7 5"' : ""}/>`;
    const dessus = [[o.x, o.y, o.Z], [o.x, o.Y, o.Z], [o.X, o.Y, o.Z], [o.X, o.y, o.Z]], cote = [[o.X, o.y, o.z], [o.X, o.Y, o.z], [o.X, o.Y, o.Z], [o.X, o.y, o.Z]], face = [[o.x, o.Y, o.z], [o.X, o.Y, o.z], [o.X, o.Y, o.Z], [o.x, o.Y, o.Z]];
    const corps = Math.max(police, c.s < 2 ? 18 : c.s < 8 ? 21 : 27), ou = e === "ombre" || corps > (c.s < 2 ? 20 : c.s < 8 ? 27 : 36) ? null : place(o);
    return `<g opacity="${e === "la" ? 0.6 : e === "ombre" ? 0.35 : 1}">${plein ? [dessus, cote, face].map((p) => `<polygon points="${P(p)}" fill="${ENCRE}"/>`).join("") : ""}${f(dessus, 1)}${f(cote, 0.72)}${f(face, 0.5)}${ou ? `<text x="${ou[0].toFixed(1)}" y="${ou[1].toFixed(1)}" fill="${plein ? ENCRE : t}" font-size="${corps.toFixed(1)}">${n}</text>` : ""}</g>`;
  };
  // Le sol d'une grille, case par case, et ses deux murs du fond
  const M = (l) => "M" + l.map(([x, y, z]) => X(x, y).toFixed(1) + " " + Y(x, y, z).toFixed(1)).join("L"), pas = (a, b) => { const l = []; for (let n = a; n <= b + 0.01; n++) l.push(n); return l; };
  const sol = ({ b, vide }) => `<polygon class="cg-fond${vide ? " rien" : ""}" points="${P([[b.x, b.y, b.z], [b.X, b.y, b.z], [b.X, b.Y, b.z], [b.x, b.Y, b.z]])}"/><path class="cg-sol${vide ? " rien" : ""}" d="${pas(b.x, b.X).map((x) => M([[x, b.y, b.z], [x, b.Y, b.z]])).join("")}${pas(b.y, b.Y).map((y) => M([[b.x, y, b.z], [b.X, y, b.z]])).join("")}"/><path class="cg-mur" d="${M([[b.X, b.y, b.z], [b.X, b.y, b.Zg], [b.x, b.y, b.Zg], [b.x, b.Y, b.Zg], [b.x, b.Y, b.z]])}${M([[b.x, b.y, b.z], [b.x, b.y, b.Zg]])}"/>`;
  const seuil = (i) => {
    const s = S[i], l = s.g.map((k) => G[k]), u = [Math.min(...l.map((g) => g.du)), Math.max(...l.map((g) => g.du + g.lu))], v = [Math.min(...l.map((g) => g.dv)), Math.max(...l.map((g) => g.dv + g.lv))], z = Math.min(...l.map((g) => g.dh)) - oz;
    const [a, b, d] = { arriere: [[u[0], v[1]], [u[1], v[1]], [0, 1]], avant: [[u[0], v[0]], [u[1], v[0]], [0, -1]], gauche: [[u[1], v[0]], [u[1], v[1]], [1, 0]], droite: [[u[0], v[0]], [u[0], v[1]], [-1, 0]] }[s.sens], q = (p) => pt(p[0] - ox, p[1] - oy), m = q([(a[0] + b[0]) / 2 + d[0] * 0.9, (a[1] + b[1]) / 2 + d[1] * 0.9]), t = tour.find((x) => x.i === i).b, [mx, my] = s.libre ? [X(t.X, t.Y), Y(t.X, t.Y, t.z) + police * 1.3] : [X(...m), Y(m[0], m[1], z) + 4];
    const trait = s.libre ? s.g.map((k) => { const g = G[k], h = g.dh - oz; return `<polygon class="cg-seuil" points="${P([[g.du, g.dv], [g.du + g.lu, g.dv], [g.du + g.lu, g.dv + g.lv], [g.du, g.dv + g.lv]].map((p) => [...q(p), h]))}"/>`; }).join("") : `<polyline class="cg-seuil" points="${P([[...q(a), z], [...q(b), z]])}"/>`; // atteinte de partout : tout son tour
    return { trait: s.ferme ? "" : trait, mot: une ? `<text class="cg-pt" font-size="${Math.max(18, police).toFixed(1)}" x="${mx.toFixed(1)}" y="${my.toFixed(1)}">${s.libre ? "DE PARTOUT" : s.allee ? "ALLÉE" : "PORTE"}</text>` : "" };
  };
  // Une soute en grand, faite de grilles qui ne prennent pas les mêmes caisses : sur chacune, encore vide, ses SCU et sa plus grosse caisse
  const parts = (s) => { const l = S[s.i].g, mis = []; if (!une || S[s.i].ferme || new Set(l.map((k) => G[k].max)).size < 2) return ""; return l.filter((k) => !items.some((o) => o.c.g === k && o.e !== "ombre")).map((k) => { const b = grilles[k], x = X((b.x + b.X) / 2, (b.y + b.Y) / 2); let y = Y((b.x + b.X) / 2, (b.y + b.Y) / 2, b.z); while (mis.some((p) => Math.abs(p[0] - x) < police * 6 && Math.abs(p[1] - y) < police * 1.1)) y += police * 0.3; mis.push([x, y]); return `<text class="cg-part" font-size="${police.toFixed(1)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${G[k].w * G[k].l * G[k].h} · MAX ${G[k].max}</text>`; }).join(""); };
  // Le nom de chaque soute, là où il ne cache rien
  const formes = tour.map((s) => contour(s.b)), poses = [], remplies = new Set(items.map((o) => o.s)), noms = une ? "" : tour.map((s, k) => {
    if (tour.length > 9 && !remplies.has(s.i)) return "";
    const S1 = S[s.i], mot = `${nomDit(S1.nom).toUpperCase()}${S1.ferme ? " · RIEN" : tour.length > 6 ? "" : ` · ${S1.scu}`}`, w = mot.length * police * 0.6, h = police * 1.15, f = formes[k];
    const choix = [[f[3][0], f[3][1] + h * 0.8], [f[0][0], f[0][1] - h * 0.8], [f[4][0] - w * 0.35, f[4][1] + h * 0.9], [f[2][0] + w * 0.35, f[2][1] + h * 0.9], [f[5][0] - w * 0.3, f[5][1] - h * 0.8], [f[1][0] + w * 0.3, f[1][1] - h * 0.8]].map(([x, y]) => [Math.max(x0 + w / 2 + 4, Math.min(x1 - w / 2 - 4, x)), Math.max(y0 + h / 2, Math.min(y1 - h / 2, y))]);
    const cout = ([x, y]) => { let n = 0; for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) for (const b of [-0.4, 0.4]) for (const p of formes) if (dedans([x + a * w, y + b * h], p)) n++; for (const p of poses) if (Math.abs(p.x - x) < (p.w + w) / 2 + 4 * px && Math.abs(p.y - y) < h) n += 30; return n; };
    const [x, y] = choix.map((p, i) => [p, cout(p) + i * 0.1]).sort((a, b) => a[1] - b[1])[0][0]; poses.push({ x, y, w });
    return `<text class="cg-nom${remplies.has(s.i) ? " on" : ""}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${police.toFixed(1)}">${esc(mot)}</text>`;
  }).join("");
  const bloc = (s) => { const t = seuil(s.i), l = trie([...S[s.i].g.map((k) => ({ sol: true, vide: S[s.i].ferme, b: { ...grilles[k], Z: grilles[k].z, Zg: grilles[k].Z } })), ...items.filter((o) => o.s === s.i)]); return `<g${une ? "" : ` data-cg="loupe:${s.i}"`}><polygon points="${contour(s.b).map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}" fill="#0000" pointer-events="all"/>${t.trait}${l.map((o) => (o.sol ? sol(o) : caisse(o))).join("")}${parts(s)}${t.mot}</g>`; };
  return `<svg viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}">${trie(tour).map(bloc).join("")}${noms}</svg>`;
}
