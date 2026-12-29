// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qui se pose par-dessus les dessins de la CARTE : le crâne là où tu es mort, et ta tournée de CARGO, arrêt par arrêt.
// Les astres et les points de l'espace sont là où carte-schema.js vient de les dessiner (touche : [x, y, sorte, quoi, rayon]).
const TOUR = Math.PI * 2, ROUGE = "#ff8a80", LIGNE = "#c4b5fd", ICI = "#ffd27a";

export function crane(c, x, y, k = 1, on = false) {
  c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = "round";
  c.beginPath(); c.arc(0, -2, 11, Math.PI * 0.86, Math.PI * 0.14); c.lineTo(7, 6); c.lineTo(7, 12); c.lineTo(-7, 12); c.lineTo(-7, 6); c.closePath();
  c.lineWidth = 6; c.strokeStyle = "#04121a"; c.stroke(); c.fillStyle = on ? "#fff" : ROUGE; c.fill();
  c.fillStyle = "#04121a"; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 4.4, -1.5, 3.1, 0, TOUR); c.fill(); } c.beginPath(); c.moveTo(0, 2.5); c.lineTo(2, 6); c.lineTo(-2, 6); c.closePath(); c.fill();
  c.lineWidth = 1.6; c.strokeStyle = "#04121a"; c.beginPath(); for (const s of [-2.6, 2.6]) { c.moveTo(s, 8.5); c.lineTo(s, 12); } c.stroke(); c.restore();
}
// cote : de quel côté est écrit le nom du lieu ; une pastille large s'en écarte
export function pastille(c, x, y, n, cours, cote = 0) {
  c.font = "700 19px Rajdhani, sans-serif"; const l = Math.max(13, c.measureText(n).width / 2 + 7); x -= cote * (l - 13);
  c.beginPath(); c.roundRect(x - l, y - 13, l * 2, 26, 13); c.fillStyle = cours ? ICI : "#171431"; c.fill(); c.lineWidth = 2.4; c.strokeStyle = cours ? "#04121a" : LIGNE; c.stroke();
  c.textAlign = "center"; c.fillStyle = cours ? "#04121a" : "#fff"; c.fillText(n, x, y + 6.5); return l;
}
const trouve = (touche, a, h) => (a ? (a.l && touche.find((t) => t[2] === "lieu" && t[3] === a.l)) || touche.find((t) => (a.j ? t[2] === "saut" && t[3] === a.j : a.x ? t[2] === "lieu" && t[3] === a.x : (t[2] === "planete" || t[2] === "astre") && t[3] === h(a.p))) : null);

// L : [{ cle, a: { p } | { x } | { j }, on }]. h : l'astre dessiné sur cette vue pour un astre donné (une lune compte pour sa planète)
export function cranes(c, touche, L, h) {
  const n = new Map(); for (const m of L) { const o = trouve(touche, m.a, h); if (!o) continue; const i = n.get(o) || 0, r = o[2] === "lieu" ? 28 : o[2] === "saut" ? 50 : o[2] === "planete" ? 30 : o[4] - 30, x = Math.min(884, o[0] + r * 0.78), y = o[1] - r * 0.66 + i * 28; n.set(o, i + 1); crane(c, x, y, 1.1, m.on); touche.push([x, y, "mort", m.cle, 18]); }
}
// L : les arrêts qui restent, dans l'ordre : { n, a, cours }. moi : d'où tu pars, ou null
// traits : pendant un saut, les numéros restent mais son trajet est seul à l'écran
export function tournee(c, touche, L, moi, h, t, traits = true) {
  const places = new Map(), suite = []; let avant = moi && trouve(touche, moi, h);
  if (avant) suite.push(avant);
  for (const s of L) { const o = trouve(touche, s.a, h); if (!o) { suite.push(null); continue; } suite.push(o); const p = places.get(o) || { n: [], cours: false }; if (!p.n.includes(s.n)) p.n.push(s.n); p.cours = p.cours || s.cours; places.set(o, p); }
  // Un trait par trajet, du bord d'un astre au bord de l'autre ; sa flèche au milieu
  const bord = (o) => (places.has(o) ? 19 : o[2] === "lieu" ? 14 : o[4] * 0.62), faits = new Map(); c.save(); c.lineCap = "round"; c.globalAlpha = 0.9;
  for (let i = 1; traits && i < suite.length; i++) {
    const [a, b] = [suite[i - 1], suite[i]]; if (!a || !b || a === b) continue; const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d; if (d < bord(a) + bord(b) + 14) continue;
    // Un aller et retour : deux traits côte à côte, pas l'un sur l'autre
    const cle = [a, b].map((o) => o[2] + o[3]).sort().join("|"), k = faits.get(cle) || 0; faits.set(cle, k + 1); const e = k * 9, X = (o, s) => [o[0] + ux * s - uy * e, o[1] + uy * s + ux * e], p = X(a, bord(a)), q = X(b, -bord(b)), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    c.strokeStyle = "#04121a99"; c.lineWidth = 6; c.setLineDash([]); c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); c.strokeStyle = i === 1 && avant ? ICI : LIGNE; c.lineWidth = 3; c.setLineDash([9, 9]); c.lineDashOffset = -t * 16; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); c.setLineDash([]);
    c.save(); c.translate(...m); c.rotate(Math.atan2(uy, ux)); c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(10, 0); c.lineTo(-7, 8); c.lineTo(-7, -8); c.closePath(); c.fill(); c.restore();
  }
  c.restore();
  // Le numéro se pose sur l'endroit même : les noms d'à côté restent lisibles
  for (const [o, p] of places) { pastille(c, o[0], o[1], p.n.join(" · "), p.cours, o[5]); touche.push([o[0], o[1], "arret", p.n[0], 24]); }
}
// Sur le globe : les arrêts de cet astre, là où planete() a posé leurs lieux (T : [x, y, lieu, avance])
export function arrets(c, T, L) {
  for (const s of L) { const o = T.find((t) => t[2].n === s.lieu); if (o) pastille(c, o[0], o[1] - 27, s.nn, s.cours); }
}
