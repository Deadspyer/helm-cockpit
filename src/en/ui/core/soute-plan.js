// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le plan d'une soute, sans écran : où est chaque grille dans le vaisseau, lesquelles se touchent, par où on les atteint, et comment
// les appeler. Repère du vaisseau : u vers la gauche, v vers l'arrière, h vers le haut, en cases de 1,25 m.
// Repère d'une grille, celui du calcul (soute-calcul.js) : x la largeur, y du fond (0) à son accès, z la hauteur.
import { EN } from "./util.js";
const COLLE = 0.6, LOIN = 8, TROU = 3; // cases : deux grilles collées, une allée au plus, un vide au plus sur le dessin
const PASSAGE = /lift|access|walkway|ladder|ramp/i; // un élévateur, un couloir : remplis en dernier
const SURE = (g) => /secure/i.test(g.n || ""); // le stockage sécurisé : une seule soute, même en plusieurs coffres séparés
const vol = (g) => g.lu * g.lv * g.lh, fin = (g) => ({ u: g.u + g.lu, v: g.v + g.lv, h: g.h + g.lh });
// Entre deux boîtes, le long d'un axe : l'écart, ou en négatif ce qu'elles ont en commun
const ecart = (a, b, k) => Math.max(a[k], b[k]) - Math.min(fin(a)[k], fin(b)[k]);
const commun = (a, b, k) => -ecart(a, b, k);

// Sans place connue : côte à côte. Deux grilles l'une dans l'autre (la base se trompe) : la petite s'écarte
function pose(l) {
  const G = l.map((g) => ({ ...g, passage: PASSAGE.test(g.n || "") })).sort((a, b) => a.passage - b.passage || vol(b) - vol(a)), place = G.every((g) => g.u != null);
  if (!place) { let u = 0; for (const g of G) { u -= g.lu; Object.assign(g, { u, v: 0, h: 0 }); u -= 2; } return { G, place }; }
  for (let i = 1; i < G.length; i++) for (let tours = 0; tours < 6; tours++) {
    const b = G[i], a = G.slice(0, i).find((x) => ["u", "v", "h"].every((k) => commun(x, b, k) > 0.3)); if (!a) break;
    const k = ["u", "v", "h"].reduce((m, x) => (commun(a, b, x) < commun(a, b, m) - 0.01 ? x : m)); b[k] = a[k] + fin(a)[k] <= b[k] + fin(b)[k] ? fin(a)[k] : a[k] - b["l" + k];
  }
  return { G, place };
}
// Les grilles collées forment une seule soute, les coffres du stockage sécurisé aussi
function soutes(G) {
  const de = G.map((_, i) => i), racine = (i) => (de[i] === i ? i : (de[i] = racine(de[i])));
  G.forEach((a, i) => G.forEach((b, j) => { if (j > i && ((SURE(a) && SURE(b)) || (["u", "v", "h"].every((k) => ecart(a, b, k) <= COLLE) && ["u", "v", "h"].filter((k) => commun(a, b, k) > 0.3).length >= 2))) de[racine(j)] = racine(i); }));
  const S = []; G.forEach((g, i) => { const r = racine(i); let s = S.find((x) => x.r === r); if (!s) S.push((s = { r, g: [] })); s.g.push(i); g.s = S.indexOf(s); });
  for (const s of S) { const l = s.g.map((i) => G[i]); for (const k of ["u", "v", "h"]) { s[k] = Math.min(...l.map((g) => g[k])); s["l" + k] = Math.max(...l.map((g) => fin(g)[k])) - s[k]; } s.scu = l.reduce((a, g) => a + vol(g), 0); s.lift = l.every((g) => /lift/i.test(g.n || "")); s.passage = l.every((g) => g.passage); s.sure = l.length > 1 && l.every(SURE); }
  return S;
}
// Des rangées le long d'un axe : celles qui se recouvrent n'en font qu'une
function rangees(S, k) {
  const R = []; for (const s of [...S].sort((a, b) => a[k] + a["l" + k] / 2 - b[k] - b["l" + k] / 2)) { const r = R.find((x) => x.some((y) => commun(s, y, k) > 0.3 * Math.min(s["l" + k], y["l" + k]))); if (r) r.push(s); else R.push([s]); }
  return (s) => { const i = R.findIndex((r) => r.includes(s)); return { i, n: R.length }; };
}
// Le nom de chaque soute, avec juste ce qu'il faut pour les distinguer : « gauche », « avant droite », « C » (la troisième en partant de
// l'avant : les numéros sont ceux des arrêts)
const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
function nomme(S, place) {
  const sure = place && S.length > 1 && S.find((s) => s.sure); if (sure) { sure.nom = "sécurisée"; S = S.filter((s) => s !== sure); }
  if (S.length < 2) { for (const s of S) s.nom = sure ? "principale" : ""; return; }
  if (!place) return S.forEach((s, i) => { s.nom = LETTRES[i]; });
  const long = rangees(S, "v"), haut = rangees(S, "h"), trois = (r, l) => (r.n < 2 ? "" : r.n === 2 ? [l[0], l[2]][r.i] : r.n === 3 ? l[r.i] : LETTRES[r.i]);
  const milieu = (s) => Math.abs(s.u + s.lu / 2) < Math.max(0.75, s.lu / 4), F = [(s) => trois(long(s), ["avant", "milieu", "arrière"]), (s) => (milieu(s) ? "centre" : s.u + s.lu / 2 > 0 ? "gauche" : "droite"), (s) => trois(haut(s), ["bas", "à mi-hauteur", "haut"]), (s) => (haut(s).n > 1 && milieu(s) ? F[2](s) : F[1](s))]; // la dernière, autour d'un axe : haut, bas, gauche, droite
  const essai = (l) => S.map((s) => l.map((i) => F[i](s)).filter(Boolean).join(" ")), unique = (l) => l.every((n, i) => n && l.indexOf(n) === i);
  const bon = [[1], [0], [2], [3], [0, 1], [0, 3], [1, 2], [0, 2], [0, 1, 2]].map(essai).find(unique) || essai([0, 3]).map((n, i, l) => {
    const memes = S.filter((_, j) => l[j] === n), [a, b] = memes, rang = memes.indexOf(S[i]); if (memes.length < 2) return n;
    return memes.length === 2 && commun(a, b, "u") <= 0 ? `${n} ${(a.u > b.u) === !rang ? "gauche" : "droite"}` : `${n} ${rang + 1}`;
  });
  const lifts = S.filter((s) => s.lift).length; S.forEach((s, i) => { s.nom = s.lift && lifts === 1 ? "élévateur" : bon[i]; });
}
// Par où on l'atteint : sa porte quand elle est connue (p). Sinon l'allée entre deux soutes, la plus courte à traverser, sinon la porte. À égalité : l'allée du milieu, l'arrière, l'avant
const SENS = [["gauche", "u", 1], ["droite", "u", -1], ["arriere", "v", 1], ["avant", "v", -1]];
function acces(s, S) {
  const allees = SENS.filter(([, k, vers]) => {
    const j = k === "u" ? "v" : "u", l = S.filter((o) => o !== s && (vers > 0 ? o[k] - fin(s)[k] : s[k] - fin(o)[k]) > COLLE && commun(s, o, "h") > 0 && commun(s, o, j) >= 0.5 * Math.min(s["l" + j], o["l" + j])).map((o) => (vers > 0 ? o[k] - fin(s)[k] : s[k] - fin(o)[k]));
    return l.length && Math.min(...l) <= (k === "u" ? 40 : LOIN);
  }).map(([n]) => n);
  const prof = (n) => (n === "gauche" || n === "droite" ? s.lu : s.lv), l = [...new Set([...allees, "arriere"])].sort((a, b) => prof(a) - prof(b) || SENS.findIndex((x) => x[0] === a) - SENS.findIndex((x) => x[0] === b));
  return { sens: l[0], allee: allees.includes(l[0]) };
}
const pres = (n) => (Math.abs(n - Math.round(n)) < 0.35 ? Math.round(n) : n);
// Un vide de dix mètres prend trois cases sur le dessin : le trou se voit, sans rapetisser le reste
function serre(G, k) {
  const l = G.map((g) => [g[k], fin(g)[k]]).sort((a, b) => a[0] - b[0]), sauts = []; let bout = l.length ? l[0][1] : 0;
  for (const [a, b] of l) { if (a - bout > TROU) sauts.push([a, a - bout - TROU]); bout = Math.max(bout, b); }
  const zero = l.length ? l[0][0] : 0; return (n) => n - zero - sauts.reduce((t, [a, d]) => t + (n >= a - 0.001 ? d : 0), 0);
}

// l : les grilles (services/soute.js). porte : "auto", un sens, ou "partout". sans : les noms des soutes où rien ne va
// → { G, S, total, place }. G : { w, l, h : ses cases vues de son accès, max, libre, vois, passage, s : sa soute, sens, du, dv, dh : sa place sur le dessin }
export function plan(l, porte = "auto", sans = []) {
  const { G, place } = pose(l), S = soutes(G); nomme(S, place);
  // De partout : tu l'as dit, c'est connu (un plateau, des bras dehors), des coffres séparés, ou un élévateur, qui descend avec ses caisses
  for (const s of S) {
    const connue = s.g.map((i) => G[i].p).find(Boolean); s.ferme = sans.includes(s.nom) && S.length > 1; s.libre = porte === "partout" || s.sure || (porte === "auto" && (connue === "partout" || (!connue && s.lift)));
    Object.assign(s, s.libre ? { sens: "arriere", allee: false } : porte !== "auto" ? { sens: porte, allee: false } : connue ? { sens: connue, allee: false } : place ? acces(s, S) : { sens: "arriere", allee: false });
  }
  const [du, dv, dh] = ["u", "v", "h"].map((k) => serre(G, k)), cote = (g) => S[g.s].sens === "gauche" || S[g.s].sens === "droite";
  const R = G.map((g) => { const s = S[g.s]; return { ...g, w: cote(g) ? g.lv : g.lu, l: cote(g) ? g.lu : g.lv, h: g.lh, sol: g.h, max: s.ferme ? 0 : g.max, sens: s.sens, libre: s.libre, passage: g.passage, du: du(g.u), dv: dv(g.v), dh: dh(g.h) }; });
  // Les voisines dans la même soute : de combien décaler leurs caisses pour les lire dans le repère de celle-ci
  R.forEach((a, i) => { const s = S[a.s], A = G[i]; for (const j of s.g) if (j !== i) { const B = G[j], [x, y] = { arriere: [B.u - A.u, B.v - A.v], avant: [fin(A).u - fin(B).u, fin(A).v - fin(B).v], gauche: [fin(A).v - fin(B).v, B.u - A.u], droite: [B.v - A.v, fin(A).u - fin(B).u] }[s.sens]; (a.vois ||= {})[j] = [pres(x), pres(y), pres(B.h - A.h)]; } });
  return { G: R, S, total: R.reduce((a, g) => a + (g.max ? g.w * g.l * g.h : 0), 0), place };
}
// Une caisse dans le vaisseau, depuis le coin de sa grille, et retour
export function versVaisseau(c, g) {
  const p = { arriere: [c.x, c.y, c.w, c.l], avant: [g.w - c.x - c.w, g.l - c.y - c.l, c.w, c.l], gauche: [c.y, g.w - c.x - c.w, c.l, c.w], droite: [g.l - c.y - c.l, c.x, c.l, c.w] }[g.sens];
  return { u: p[0], v: p[1], h: c.z, lu: p[2], lv: p[3], lh: c.h };
}
export function versGrille(b, g) {
  const p = { arriere: [b.u, b.v, b.lu, b.lv], avant: [g.w - b.u - b.lu, g.l - b.v - b.lv, b.lu, b.lv], gauche: [g.w - b.v - b.lv, b.u, b.lv, b.lu], droite: [b.v, g.l - b.u - b.lu, b.lv, b.lu] }[g.sens];
  return { x: p[0], y: p[1], w: p[2], l: p[3] };
}
// Où elle est dans sa soute : du fond à l'accès, puis en travers. Gauche, droite, avant, arrière : ceux du vaisseau
export function endroit(c, { G, S }) {
  const g = G[c.g], s = S[g.s], b = versVaisseau(c, g), u = g.u + b.u + b.lu / 2 - s.u, v = g.v + b.v + b.lv / 2 - s.v, cote = s.sens === "gauche" || s.sens === "droite";
  const P = cote ? s.lu : s.lv, L = cote ? s.lv : s.lu, y = { arriere: v, avant: s.lv - v, gauche: u, droite: s.lu - u }[s.sens], x = cote ? s.lv - v : u; // x : vers la gauche, ou vers l'avant
  const [fond, devant] = s.libre ? ["toward the front", "toward the rear"] : ["at the back", s.allee ? "on the aisle side" : "near the door"], prof = c.l >= P * 0.8 ? "" : P >= 6 ? (y < P / 3 ? fond : y < (P * 2) / 3 ? "in the middle" : devant) : y < P / 2 ? fond : devant;
  const [un, deux] = cote ? ["toward the front", "toward the rear"] : ["on the left", "on the right"], large = c.w >= L * 0.8 ? "" : L >= 6 ? (x > (L * 2) / 3 ? un : x > L / 3 ? "in the center" : deux) : Math.abs(x - L / 2) < 0.1 ? "in the center" : x > L / 2 ? un : deux;
  return [prof, large].filter(Boolean).join(prof && cote ? ", " : " ");
}
// « soute gauche », « soute du centre », « élévateur »
const ANGLAIS = { "sécurisée": "secure", principale: "main", avant: "front", milieu: "middle", "arrière": "rear", centre: "center", gauche: "left", droite: "right", bas: "lower", "mi-hauteur": "mid-level", haut: "upper", "élévateur": "elevator" };
export const nomDit = (n) => (EN ? n.replace("à mi-hauteur", "mi-hauteur").split(" ").map((m) => ANGLAIS[m] || m).join(" ") : n);
export const appelle = (s) => (EN ? (!s.nom || s.nom === "élévateur" ? nomDit(s.nom) : s.nom.length === 1 ? "hold " + s.nom : nomDit(s.nom) + " hold") : !s.nom || s.nom === "élévateur" ? s.nom : `soute ${/^(milieu|centre|bas|haut)$/.test(s.nom) ? "du " : ""}${s.nom}`);
