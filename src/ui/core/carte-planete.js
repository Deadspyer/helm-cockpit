// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Une planète vue de près sur l'écran CARTE : le globe, son socle, son anneau, les lieux du jeu, tes repères et toi.
import { RAD, demi } from "./carte-calcul.js";
import { R } from "./carte-globe.js";
import { LA, HA, roches } from "./carte-schema.js";
import { crane } from "./carte-marques.js";

export const GX = 470, GY = 277, SOCLE = 567; // centre du globe, et pied du projecteur
const TOUR = Math.PI * 2, TXT = "'Segoe UI', sans-serif";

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
  for (const { x, p, on } of [...sol].reverse()) {
    const T = on ? 9 : x.g === "Ville" ? 8 : 5.5; c.globalAlpha = e.lieuxDevant || on ? 1 : 0.45; c.save(); c.translate(p[0], p[1]); if (!x.o) c.rotate(Math.PI / 4);
    c.lineWidth = on ? 3 : 2; c.fillStyle = on ? "#58f0d8" : x.o ? "#04161fcc" : x.c; c.strokeStyle = on ? "#fff" : x.o ? x.c : "#04121a"; c.beginPath(); c.rect(-T, -T, T * 2, T * 2); c.fill(); c.stroke(); c.restore(); c.globalAlpha = 1; touche.push([p[0], p[1], x, 0]);
  }
  // Les noms : tes repères d'abord, puis ceux qui ne se marchent pas dessus
  const boites = [];
  const nom = (x, p, on) => {
    c.font = (on ? "700 20px " : "600 17px ") + TXT; const l = c.measureText(x.n).width, X = p[0] > GX + R * 0.35 ? p[0] - l - 14 : p[0] + 14; if (X < 4 || X + l > LA - 4) return false;
    // Une station est juste au-dessus de sa ville (Seraphim Station et Orison) : son nom se décale, il ne disparaît pas
    for (const d of [0, 27, -27]) {
      const b = [X - 4, p[1] - 17 + d, l + 8, 26, x], pris = on ? [] : boites.filter((q) => q[0] < b[0] + b[2] && b[0] < q[0] + q[2] && q[1] < b[1] + b[3] && b[1] < q[1] + q[3]);
      if (pris.length) { if (pris.every((q) => q[4] === e.chez || q[4] === vu || q[4].g === "Ville")) continue; return false; }
      boites.push(b); c.lineWidth = 5; c.strokeStyle = "#000d"; c.strokeText(x.n, X, p[1] + 6 + d); c.fillStyle = on ? "#9ff5e6" : x === e.chez ? "#ffd27a" : x.id ? "#fff" : "#e6faff"; c.fillText(x.n, X, p[1] + 6 + d); return true;
    }
    return false;
  };
  for (const { x, p, on } of rep) { if (x.mort) { crane(c, p[0], p[1] - 15, on ? 1.3 : 1.1, on); touche.push([p[0], p[1] - 12, x, 10]); continue; } c.fillStyle = x.c; c.beginPath(); c.arc(p[0], p[1], on ? 9 : 6.5, 0, TOUR); c.fill(); c.lineWidth = 2; c.strokeStyle = on ? "#fff" : "#04121a"; c.stroke(); touche.push([p[0], p[1], x, 6]); }
  for (const l of [...sol, ...rep]) if (l.on) nom(l.x, l.p, true);
  for (const l of sol) if (!l.on && l.x === e.chez) nom(l.x, l.p, false); // là où tu es : toujours écrit
  for (const l of rep) if (!l.on) nom(l.x, l.p, false);
  if (e.lieuxDevant) { let n = 0; for (const l of sol) if (!l.on && l.x !== e.chez && nom(l.x, l.p, false) && ++n > 7) break; }
  const m = e.moi && place(e.moi);
  if (m) {
    c.save(); c.translate(m[0], m[1]); c.fillStyle = "#ffd27a"; c.strokeStyle = "#04120f"; c.lineWidth = 2; c.beginPath();
    if (e.moi.cap == null) c.arc(0, 0, 8, 0, TOUR); else { c.rotate((e.moi.cap - demi(e.moi.lon - lon) * s) * RAD); c.moveTo(0, -14); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); }
    c.fill(); c.stroke(); c.restore();
  }
  return touche;
}
