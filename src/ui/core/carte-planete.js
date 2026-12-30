// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Une planète vue de près sur l'écran CARTE : le globe, son socle, son anneau, les lieux du jeu, tes repères et toi.
import { RAD, demi } from "./carte-calcul.js";
import { R } from "./carte-globe.js";
import { LA, HA, roches } from "./carte-schema.js";
import { sorte, balise, boiteNom, nomme, point, ancre, pavillonNoir, mat, PIED } from "./carte-icones.js";

export const GX = 470, GY = 277, SOCLE = 567; // centre du globe, et pied du projecteur
const TOUR = Math.PI * 2, TXT = "'Segoe UI', sans-serif", police = (on) => (on ? "600 19px " : "600 16px ") + TXT;

// e : { image, astre (mesures), lon, lat, t, sol (lieux du jeu), rep (tes repères), vu, lieuxDevant, roches, moi: { lat, lon, o, cap }, chez (le lieu où tu es), route }
// Rend ce qui se touche : [x, y, lieu, avance donnée au plus petit]
export function planete(c, e) {
  const { t, lon, lat, vu } = e, s = Math.sin(lat * RAD), k = Math.cos(lat * RAD), touche = [];
  const proj = (p) => { const a = p.lat * RAD, o = (p.lon - lon) * RAD, X = Math.cos(a) * Math.sin(o), Y = Math.sin(a), Z = Math.cos(a) * Math.cos(o); return [GX + X * R, GY - (Y * k - Z * s) * R, Z * k + Y * s]; };
  // En orbite : un peu plus loin que le bord, donc visible même en passant derrière
  const place = (x) => { const p = proj(x), f = x.o || 1, q = [GX + (p[0] - GX) * f, GY + (p[1] - GY) * f]; return p[2] > 0.05 || (x.o && Math.hypot(q[0] - GX, q[1] - GY) > R) ? [q[0], q[1], p[2]] : null; };
  c.clearRect(0, 0, LA, HA);
  let g = c.createLinearGradient(0, SOCLE, 0, GY); g.addColorStop(0, "#39c4ff40"); g.addColorStop(1, "#39c4ff00"); c.fillStyle = g; c.beginPath(); c.moveTo(GX - 96, SOCLE); c.lineTo(GX - R, GY); c.lineTo(GX + R, GY); c.lineTo(GX + 96, SOCLE); c.fill();
  c.strokeStyle = "#5fd2ff"; for (const [l, o] of [[96, 0.9], [150, 0.4], [205, 0.18]]) { c.globalAlpha = o; c.lineWidth = 2; c.beginPath(); c.ellipse(GX, SOCLE, l, l * 0.2, 0, 0, TOUR); c.stroke(); }
  c.globalAlpha = 1; c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(GX, SOCLE, 150, 30, 0, t * 0.5 + (i * TOUR) / 3, t * 0.5 + (i * TOUR) / 3 + 0.5); c.stroke(); }
  const a = e.astre || {}, an = a.anneau && a.rayon && e.roches ? a.anneau.map((x) => (R * x) / a.rayon) : null, ro = (d) => an && roches(c, 1700, an[0], an[1], Math.sin(lat * RAD), GX, GY, -lon * RAD + t * 0.012, d, 4.2, 9);
  ro(false); if (e.image) c.drawImage(e.image, GX - R, GY - R);
  g = c.createRadialGradient(GX, GY, R * 0.96, GX, GY, R + 26); g.addColorStop(0, "#4cc8ff66"); g.addColorStop(1, "#4cc8ff00"); c.fillStyle = g; c.beginPath(); c.arc(GX, GY, R + 26, 0, TOUR); c.moveTo(GX + R - 1, GY); c.arc(GX, GY, R - 1, 0, TOUR, true); c.fill();
  ro(true); if (!e.image) return touche;
  // Le chemin le plus court, d'ici au lieu choisi
  if (e.route) {
    const V = e.route.map((p) => [Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)]); let trait = false; c.setLineDash([7, 6]); c.lineWidth = 3; c.strokeStyle = "#fff"; c.beginPath();
    for (let i = 0; i <= 40; i++) { const m = V[0].map((v, j) => v + ((V[1][j] - v) * i) / 40), l = Math.hypot(m[0], m[1], m[2]) || 1, p = proj({ lat: Math.asin(m[2] / l) / RAD, lon: Math.atan2(m[1], m[0]) / RAD }); if (p[2] < 0) { trait = false; continue; } if (trait) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); trait = true; }
    c.stroke(); c.setLineDash([]);
  }
  c.lineJoin = "round"; c.textAlign = "left";
  const rang = (x) => (x.g === "Ville" ? 2 : x.sta ? 1 : 0); // les villes, les stations, puis le reste : l'ordre dans lequel les noms prennent la place
  const pose = (x) => ({ x, p: place(x), on: vu === x }), sol = e.sol.map(pose).filter((l) => l.p).sort((l, m) => m.on - l.on || rang(m.x) - rang(l.x) || m.p[2] - l.p[2]), rep = e.rep.map(pose).filter((l) => l.p && l.p[2] > 0.05);
  // Les noms cherchent leur place : tes repères d'abord, puis ceux qui ne se marchent pas dessus. Un lieu au sol se dresse sur un mât, penché vers le bord du globe ;
  // une station est déjà en l'air ; une ancre porte son nom à sa hauteur. h : la hauteur du mât, plus grande quand la place est prise
  const boites = [], ecrits = new Map(), mats = (x) => (x.id || x.o ? [0, 30, 58] : [27, 55, 83]), tete = (x, p, h = mats(x)[0]) => (x.id ? [p[0], p[1] - (x.mort ? 28 : 14) - h] : [p[0] + ((p[0] - GX) / R) * 0.45 * h, p[1] - h]), marge = (x) => (x.mort ? 17 : x.id ? 14 : 11);
  const nom = ({ x, p, on }) => {
    const pref = p[0] > GX + R * 0.35 ? -1 : 1, fort = on || x.id || x.sta || x.g === "Ville" || x === e.chez;
    // Une station est juste au-dessus de sa ville (Seraphim Station et Orison) : son mât grandit, son nom ne disparaît pas
    for (const h of mats(x)) for (const cote of [pref, -pref]) {
      const b = [...boiteNom(c, x.n, ...tete(x, p, h), cote, { police: police(on), m: marge(x) }), x]; if (b[0] < 4 || b[0] + b[2] > LA - 4 || (b[1] < 205 && b[0] + b[2] > 730)) continue; // en haut à droite, les boutons
      const pied = [p[0] - 7, p[1] - 4, 14, 8, x], pris = on ? [] : boites.filter((q) => [b, pied].some((z) => q[0] < z[0] + z[2] && z[0] < q[0] + q[2] && q[1] < z[1] + z[3] && z[1] < q[1] + q[3]));
      if (pris.length) { if (fort || pris.every((q) => q[4] === e.chez || q[4] === vu || q[4].g === "Ville")) continue; if (cote === pref) continue; return false; }
      boites.push(b, pied); ecrits.set(x, { cote, h, police: police(on) }); return true;
    }
    return false;
  };
  for (const l of [...sol, ...rep]) if (l.on) nom(l);
  for (const l of sol) if (!l.on && l.x === e.chez) nom(l); // là où tu es : toujours écrit
  for (const l of rep) if (!l.on) nom(l);
  if (e.lieuxDevant) { let n = 0; for (const l of sol) if (!l.on && l.x !== e.chez && nom(l) && ++n > 7) break; }
  // Un lieu écrit, une ville ou une station a sa balise ; les autres, un point : la planète reste lisible
  const etat = (l) => (l.on ? "vu" : l.x === e.chez ? "ici" : ""), grand = (l) => l.on || ecrits.has(l.x) || rang(l.x) > 0, bas = [...sol].reverse();
  const touches = (l) => { const n = ecrits.get(l.x), [X, Y] = tete(l.x, l.p, n && n.h), a = l.x.id ? 8 : 0; touche.push([X, Y, l.x, a]); if (grand(l) && !l.x.o && !l.x.id) touche.push([l.p[0], l.p[1], l.x, 0]); if (n) { const b = boites.find((q) => q[4] === l.x); touche.push([b[0] + b[2] / 2, b[1] + 13, l.x, 4]); } };
  for (const l of bas) if (!grand(l)) { c.globalAlpha = e.lieuxDevant ? 1 : 0.5; point(c, sorte(l.x), l.p[0], l.p[1]); touche.push([l.p[0], l.p[1], l.x, 0]); }
  for (const l of bas) if (grand(l)) { c.globalAlpha = e.lieuxDevant || l.on || l.x === e.chez ? 1 : 0.6; const n = ecrits.get(l.x), h = n ? n.h : mats(l.x)[0]; balise(c, sorte(l.x), ...tete(l.x, l.p, h), { ...n, nom: n ? l.x.n : "", etat: etat(l), sol: h ? l.p : null }); touches(l); }
  c.globalAlpha = 1;
  for (const l of [...rep].reverse()) { const n = ecrits.get(l.x), [X, Y] = tete(l.x, l.p), f = l.x.mort ? "#ff8a80" : l.x.c; if (n) { const q = tete(l.x, l.p, n.h); if (n.h) mat(c, X, Y - 8, q[0], q[1] + PIED, f, false); nomme(c, l.x.n, q[0], q[1], n.cote, { ...n, m: marge(l.x), col: l.on ? "#58f0d8" : "#fff", filet: l.on ? "#58f0d8" : f }); } if (l.x.mort) pavillonNoir(c, l.p[0], l.p[1], l.on ? 1.15 : 1, l.on); else ancre(c, l.p[0], l.p[1], f, l.on); touches(l); }
  c.textAlign = "left";
  const m = e.moi && place(e.moi);
  if (m) {
    c.save(); c.translate(m[0], m[1]); c.fillStyle = "#ffd27a"; c.strokeStyle = "#04120f"; c.lineWidth = 2; c.beginPath();
    if (e.moi.cap == null) c.arc(0, 0, 8, 0, TOUR); else { c.rotate((e.moi.cap - demi(e.moi.lon - lon) * s) * RAD); c.moveTo(0, -14); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); }
    c.fill(); c.stroke(); c.restore();
  }
  return touche;
}
