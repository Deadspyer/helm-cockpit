// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les calculs de l'écran CARTE, sans rien à l'écran : jour et nuit, distance et cap sur une planète, et la ligne qu'on se copie.
// « astre » : ses mesures dans main/donnees/carte.json (rayon en km, soleil : [direction, hauteur, heures d'un tour, angle de 2020]).
export const RAD = Math.PI / 180;
export const demi = (x) => ((((x + 180) % 360) + 360) % 360) - 180;
export const tour = (x) => ((x % 360) + 360) % 360;
export const fr = (x, d = 1) => Number(x).toFixed(d).replace(".", ",");
export const milliers = (n) => Math.round(n).toLocaleString("fr-FR").replace(/\s/g, " ");
export const kilometres = (km) => (km < 100 ? fr(km) : milliers(km));
export const COULEURS = ["#5eead4", "#fbbf24", "#f472b6", "#93c5fd", "#c4b5fd", "#fdba74", "#86efac", "#f87171"];

// Une vraie station, où on se pose : pas un relais, une plateforme laser ni un poste de sécurité
export const neufId = () => "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); // celui d'un repère
export const station = (x) => x.g === "En orbite" && !/^Comm Array|SecurityCenter|OLP$/.test(x.n);

// ------------------------------------------------------------------ jour et nuit
// Le point de la planète qui a l'étoile au-dessus de lui, ou null si personne n'a mesuré cet astre
export function soleil(astre, ms = Date.now()) {
  if (!astre || !astre.soleil) return null;
  const [dir, haut, h, depart] = astre.soleil;
  return { lon: demi(dir + 90 - depart - 360 * (((ms - Date.UTC(2020, 0, 1)) / 3600e3 / h) % 1)), lat: haut };
}
// L'heure du lieu, s'il y fait jour, et dans combien d'heures ça change (null : jamais)
export function heure(astre, r, ms) {
  const s = soleil(astre, ms); if (!s) return null;
  const a = demi(r.lon - s.lon), mn = Math.floor(tour(180 + a) * 4), hm = String(Math.floor(mn / 60)).padStart(2, "0") + ":" + String(mn % 60).padStart(2, "0");
  const k = -Math.tan(r.lat * RAD) * Math.tan(s.lat * RAD);
  if (Math.abs(k) >= 1) return { jour: k < 0, hm, reste: null };
  const bord = Math.acos(k) / RAD, jour = Math.abs(a) < bord;
  return { jour, hm, reste: ((jour ? bord - a : tour(-bord - a)) / 360) * astre.soleil[2] };
}
export const duree = (h) => { const m = Math.max(1, Math.round(h * 60)); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0"); };
export const ditReste = (h) => (h.reste === null ? (h.jour ? "Jour permanent" : "Nuit permanente") : `${h.jour ? "Nuit" : "Jour"} dans ${duree(h.reste)}`);

// ------------------------------------------------------------------ d'un point à l'autre, au plus court sur la planète
export function route(de, a, rayon) {
  const x = de.lat * RAD, y = a.lat * RAD, d = (a.lon - de.lon) * RAD;
  return { km: rayon * Math.acos(Math.max(-1, Math.min(1, Math.sin(x) * Math.sin(y) + Math.cos(x) * Math.cos(y) * Math.cos(d)))), cap: tour(Math.atan2(Math.sin(d) * Math.cos(y), Math.cos(x) * Math.sin(y) - Math.sin(x) * Math.cos(y) * Math.cos(d)) / RAD) };
}

// Le point où l'on arrive en partant de « de », sur ce cap, après km (rayon compté à ton altitude)
export function plusLoin(de, cap, km, rayon) {
  const a = km / rayon, x = de.lat * RAD, c = cap * RAD, y = Math.asin(Math.sin(x) * Math.cos(a) + Math.cos(x) * Math.sin(a) * Math.cos(c));
  return { lat: y / RAD, lon: demi(de.lon + Math.atan2(Math.sin(c) * Math.sin(a) * Math.cos(x), Math.cos(a) - Math.sin(x) * Math.sin(y)) / RAD) };
}
// Une distance qui se lit : [nombre, unité]
export const distance = (km) => (km < 1 ? [milliers(km < 0.1 ? km * 1000 : Math.round(km * 100) * 10), "m"] : [kilometres(km), "km"]);

// ------------------------------------------------------------------ ta position exacte
// « /showlocation », dans le chat du jeu, copie « Coordinates: x:… y:… z:… » : des mètres depuis l'étoile. Dans le jeu, l'angle d'un
// astre tourne à l'envers de celui de lieux.json (vérifié le 28/12/2026 sur une position lue en jeu : 100 km près sur 47 millions)
const POSITION = /x:\s*(-?\d+(?:\.\d+)?)\s*,?\s*y:\s*(-?\d+(?:\.\d+)?)\s*,?\s*z:\s*(-?\d+(?:\.\d+)?)/i;
export const lisPosition = (t) => { const m = POSITION.exec(String(t || "")); return m ? [1, 2, 3].map((i) => Number(m[i])) : null; };
const GM = 1e9;
export const centre = (o) => [o.d * GM * Math.cos(o.a * RAD), -o.d * GM * Math.sin(o.a * RAD), 0];
export const ecartGm = (p, o) => { const c = centre(o); return Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) / GM; };

// Une position lue → { p: l'astre, lat, lon, alt (m), r (km du centre), th (angle vu du centre) }, ou null dans l'espace. Le centre et la
// rotation des astres sont dans carte.json ; lon est null si personne n'a mesuré sa rotation. recal : { astre: secondes }, la rotation
// calée sur un lieu où tu étais. haut : ton altitude en km ; de deux centres publiés, le bon est celui qui te met à cette altitude.
// Vérifié à Seraphim Station le 28/12/2026 : latitude à 0,001°, longitude à moins de 1° (une demi-minute de rotation)
const PRES = 1.35; // rayons de l'astre : au-delà, tu es dans l'espace
export function surAstre(pos, astres, noms, ms = Date.now(), recal = {}, haut = 0) {
  let b = null;
  for (const p of noms) {
    const a = astres[p]; if (!a || !a.centre) continue; const R = a.rayon || 1000;
    const [q] = [a.centre, a.centre2].filter(Boolean).map((c) => { const v = pos.map((x, i) => x / 1000 - c[i]), r = Math.hypot(...v); return { p, a, v, r }; }).sort((x, y) => Math.abs(x.r - R - haut) - Math.abs(y.r - R - haut));
    if (q.r < R * PRES && (!b || q.r / R < b.r / (b.a.rayon || 1000))) b = q;
  }
  if (!b) return null;
  const s = soleil(b.a, ms + (recal[b.p] || 0) * 1000), th = Math.atan2(b.v[1], b.v[0]) / RAD;
  return { p: b.p, lat: Math.asin(b.v[2] / b.r) / RAD, lon: s ? demi(s.lon + th - b.a.soleil[0]) : null, alt: b.a.rayon ? (b.r - b.a.rayon) * 1000 : 0, r: b.r, th };
}
// La rotation d'un astre, d'après deux lectures au même endroit : { h (heures d'un tour), soleil } comme dans carte.json, ou null.
// lon : la longitude de cet endroit si on la connaît ; sinon le méridien 0 est posé là où tu es
export function rotation(a, b, astre, lon = 0) {
  const dth = tour(b.th - a.th), h = Math.round((((b.ms - a.ms) / 3600e3) * 360) / dth * 100) / 100; if (!(h > 0.5 && h < 100)) return null;
  const jour = 360 * (((b.ms - Date.UTC(2020, 0, 1)) / 3600e3 / h) % 1), r3 = (x) => Math.round(x * 1000) / 1000;
  return { h, soleil: [r3(Math.atan2(-astre.centre[1], -astre.centre[0]) / RAD), 0, h, r3(tour(90 + b.th - jour - lon))] };
}

// ------------------------------------------------------------------ l'arrivée d'un saut que le jeu ne nomme pas
// Sans route posée, le jeu donne la distance restante, jamais le nom. Vus de ton départ, les lieux à cette distance sont rares ; et une
// position lue pendant le saut donne la direction, donc le point. Tout en mètres, depuis l'étoile.
// de : { x, flou, long } ton départ, à flou près (long : dans le sens du trajet seulement) ; total : la distance au départ ; lu : une position pendant le saut, ou null ;
// cibles : [{ n, f, x, r, ast }] (f : la planète dont il dépend, r : son rayon, ast : un astéroïde, il y en a partout).
// → { f, n (si un seul convient), x (le point), doute (un astéroïde est à la même distance) } ou null
export const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const JEU = 1.5e6, ARRIVE = 2.2; // l'erreur de fond, et jusqu'à combien de rayons du centre un saut s'arrête
export function arrivee(de, total, lu, cibles) {
  if (!de || !(total > 0)) return null; const d = lu ? loin(lu, de.x) : 0; let bons, x = null;
  if (d > de.flou * 3 + JEU) {
    const u = lu.map((v, i) => (v - de.x[i]) / d), large = JEU + de.flou * (1 + total / d), long = JEU + de.flou + (de.long || 0); x = de.x.map((v, i) => v + u[i] * total);
    bons = cibles.map((c) => { const v = c.x.map((y, i) => y - de.x[i]), le = v.reduce((t, y, i) => t + y * u[i], 0), cote = Math.sqrt(Math.max(0, v.reduce((t, y) => t + y * y, 0) - le * le)), k = c.r * ARRIVE; return [c, Math.max(cote / (large + k), Math.abs(le - total) / (long + k)), 1]; });
  }
  else bons = cibles.map((c) => [c, Math.abs(loin(c.x, de.x) - total), JEU + de.flou + c.r * ARRIVE]);
  bons = bons.filter(([, e, t]) => e <= t).sort((a, b) => a[1] - b[1]).map(([c]) => c);
  const vrais = bons.filter((c) => !c.ast), doute = !x && bons.length > vrais.length; if (!x && vrais.length) bons = vrais;
  if (new Set(bons.map((c) => c.f)).size > 1 && !x) return null;
  return bons.length ? { f: bons[0].f, n: bons.length === 1 ? bons[0].n : "", x, doute } : x ? { f: "", n: "", x } : null;
}

// ------------------------------------------------------------------ dans l'espace
// Rien n'y donne l'orientation du vaisseau. Une direction se dit donc d'après ce que le jeu montre autour de toi (planètes, lunes,
// stations), et d'après ta route entre deux positions lues. En mètres depuis l'étoile ; une direction est un vecteur de longueur 1.
const dirige = (a, b) => { const d = loin(a, b) || 1; return b.map((v, i) => (v - a[i]) / d); };
const scal = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const angle = (u, v) => Math.acos(Math.max(-1, Math.min(1, scal(u, v)))) / RAD;
const cote = (u, v) => { const k = scal(u, v), w = v.map((y, i) => y - k * u[i]), l = Math.hypot(...w); return l > 1e-5 ? w.map((y) => y / l) : null; }; // de quel côté de u se trouve v
const PROCHE = 1e6, ROUTE = 300, SENS = 0.9; // un point plus près change de côté dès que tu bouges ; de quoi lire ta route ; du même côté, à 25° près
// Le point connu le plus proche : { c, m } ou null. C : [{ x, … }]
export const plusPres = (x, C) => C.map((c) => ({ c, m: loin(x, c.x) })).sort((a, b) => a.m - b.m)[0] || null;
// En regardant u, vers quel point tourner pour trouver t : le premier au-delà de t, sinon le plus loin avant lui. "" s'il n'y en a pas de ce côté
function tourner(u, t, A) {
  const w = cote(u, t), k = angle(u, t); if (!w) return "";
  const b = A.map((c) => { const q = cote(u, c.u), a = angle(u, c.u); return q && a > 2 && a < 120 && scal(w, q) > SENS ? { n: c.n, a } : null; }).filter(Boolean).sort((x, y) => (y.a >= k) - (x.a >= k) || (x.a >= k ? x.a - y.a : y.a - x.a))[0];
  return b ? b.n : "";
}
// De toi (moi) à x. C : [{ n, x }] ce qui se voit d'ici ; traces : tes positions d'avant, la plus récente en premier.
// → { m, axe (degrés entre ta route et lui, ou null), tourne (vers quoi corriger), pres : { n, a, vers, et } le point du ciel le plus proche de lui ;
// et : { n, a } un deuxième point, d'un autre côté, quand aucun n'est dans la bonne direction }
export function versPoint(moi, x, C, traces = []) {
  const t = dirige(moi, x), A = C.filter((c) => loin(moi, c.x) > PROCHE).map((c) => ({ n: c.n, u: dirige(moi, c.x) })), p = A.map((c) => ({ ...c, a: angle(c.u, t) })).sort((a, b) => a.a - b.a)[0];
  const de = traces.find((o) => loin(o, moi) > ROUTE), v = de ? dirige(de, moi) : null, sens = p ? tourner(p.u, t, A.filter((c) => c.n !== p.n)) : "", b = p && !sens ? A.map((c) => ({ n: c.n, u: c.u, a: angle(c.u, t) })).filter((c) => angle(c.u, p.u) > 10 && c.a < 100).sort((x, y) => x.a - y.a)[0] : null;
  return { m: loin(moi, x), axe: v ? angle(v, t) : null, tourne: v ? tourner(v, t, A) : "", pres: p ? { n: p.n, a: p.a, vers: sens, et: b ? { n: b.n, a: b.a } : null } : null };
}
// Sa place sur le dessin du système : millions de km de l'étoile, et l'angle comme dans lieux.json
export const polaire = (x) => ({ d: Math.hypot(x[0], x[1]) / GM, a: -Math.atan2(x[1], x[0]) / RAD });
// Une distance dans l'espace, en mètres : [nombre, unité], comme le jeu l'écrit ; et dite par Iris
// Une distance estimée : deux chiffres suffisent
export const arrondi = (m) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, m))) - 1); return Math.round(m / p) * p; };
export const espaceDit = (m) => (m < 1e8 ? distance(m / 1000) : [fr(m / GM, 2), "Gm"]);
export const espaceVoix = (m) => (m < 1000 ? `${Math.round(m)} mètres` : m < 1e9 ? `${Math.round(m / 1000)} kilomètres` : `${fr(m / GM)} millions de kilomètres`);

// ------------------------------------------------------------------ la ligne copiée
export const nord = (r) => `${fr(Math.abs(r.lat), 2)} ${r.lat < 0 ? "S" : "N"}`;
export const est = (r) => `${fr(Math.abs(r.lon), 2)} ${r.lon < 0 ? "O" : "E"}`;
export const altitude = (r) => (r.dist != null ? `à ${milliers(r.dist)} km` : r.alt ? `${milliers(r.alt)} m` : "");
export const ligne = (r) => (r.xyz ? [r.n, r.p, "XYZ " + r.xyz.map((v) => Math.round(v)).join(" ")] : [r.n, r.p, nord(r), est(r), altitude(r)]).filter(Boolean).join(" · ");
const ESPACE = /^\s*(.+?)\s*[·|;]\s*([^·|;]+?)\s*[·|;]\s*XYZ\s+(-?\d{1,14})\s+(-?\d{1,14})\s+(-?\d{1,14})\s*$/i;
const LIGNE = /^\s*(.+?)\s*[·|;]\s*([^·|;]+?)\s*[·|;]\s*(\d+(?:[.,]\d+)?)\s*°?\s*([NS])\s*[·|;]\s*(\d+(?:[.,]\d+)?)\s*°?\s*([EOW])(?:\s*[·|;]\s*(à\s*)?(-?[\d\s]+(?:[.,]\d+)?)\s*(k?m)\b(\s*away)?)?/i;
// Une ligne collée → un repère, ou null. astres : les noms connus
export function lisLigne(texte, astres) {
  const e = ESPACE.exec(String(texte || "").split(/\r?\n/).find((l) => ESPACE.test(l)) || ""), a = e && astres.find((y) => y.toLowerCase() === e[2].toLowerCase()); if (a) return { n: e[1].slice(0, 60), p: a, xyz: [3, 4, 5].map((i) => Number(e[i])) };
  const m = LIGNE.exec(String(texte || "").split(/\r?\n/).find((l) => LIGNE.test(l)) || ""); if (!m) return null;
  const n = (s) => Number(String(s).replace(/\s/g, "").replace(",", ".")), p = astres.find((a) => a.toLowerCase() === m[2].toLowerCase()); if (!p) return null;
  const r = { n: m[1].slice(0, 60), p, lat: n(m[3]) * (/s/i.test(m[4]) ? -1 : 1), lon: n(m[5]) * (/e/i.test(m[6]) ? 1 : -1), alt: 0, dist: null };
  if (m[8]) { const v = n(m[8]), km = /^km$/i.test(m[9]); if ((m[7] || m[10]) && km) r.dist = v; else r.alt = km ? v * 1000 : v; }
  return Math.abs(r.lat) <= 90 && Math.abs(r.lon) <= 180 ? r : null;
}
