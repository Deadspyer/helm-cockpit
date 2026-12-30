// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le ruban de cap : les degrés défilent, un curseur montre où aller. cap et vers en degrés ; l'un des deux peut manquer (null).
import { demi, tour } from "./carte-calcul.js";
const LETTRES = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
export const EN_FACE = 4; // degrés d'écart où l'on est en face
export function ruban(c, l, h, cap, vers) {
  const x0 = l / 2, cy = h - 34, d = l / 2 - 14, trait = (x, y0, y1, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); }; c.clearRect(0, 0, l, h); c.strokeStyle = c.fillStyle = "#eaf6fb"; c.textAlign = "center";
  if (cap != null) for (let a = Math.ceil((cap - 25) / 5) * 5; a <= cap + 25; a += 5) { const x = x0 + (a - cap) * (d / 25), n = tour(a), gros = n % 10 === 0 || n % 45 === 0; c.globalAlpha = Math.max(0, 1 - (Math.abs(x - x0) / d) ** 3); trait(x, cy, cy - (gros ? 18 : 10), 2.5); if (gros) { c.font = "700 24px Rajdhani, sans-serif"; c.fillText(LETTRES[n] || String(n).padStart(3, "0"), x, cy - 27); } }
  c.globalAlpha = cap == null ? 0.3 : 1; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 - d, cy); c.lineTo(x0 + d, cy); c.stroke(); trait(x0, cy + 4, cy + 14, 4); c.globalAlpha = 1;
  if (cap == null || vers == null) return;
  const e = demi(vers - cap), x = x0 + Math.max(-24, Math.min(24, e)) * (d / 25), s = Math.sign(e); c.fillStyle = Math.abs(e) < EN_FACE ? "#58f0b0" : "#ffd27a"; c.beginPath();
  if (Math.abs(e) > 24) { c.moveTo(x + 16 * s, cy + 18); c.lineTo(x - 8 * s, cy + 4); c.lineTo(x - 8 * s, cy + 32); } else { c.moveTo(x, cy + 2); c.lineTo(x + 14, cy + 26); c.lineTo(x - 14, cy + 26); } c.closePath(); c.fill();
}
