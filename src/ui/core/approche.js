// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'approche, calculée une seule fois pour l'écran APPROCHE (modules/bord.js), le téléphone (modules/tel-pages.js) et
// l'affichage tête haute par-dessus le jeu (core/hud.js). Hauteur, descente, dérive, contact : rien que la télémétrie.
import { ralt, isLanded } from "./vaisseau.js";
import { deploy } from "../data/decks.js";
import { HELM } from "./util.js";

// Hauteur sous laquelle la tête haute s'affiche par-dessus le jeu, en mètres
export const PLAFOND = 300;

// Descente admise : 4 m/s au sol (au-delà, l'atterrissage est brutal), davantage tant qu'il reste de la hauteur pour freiner
const admise = (alt) => 4 + alt * 0.25;

// → { alt (du sol), haut (altimètre), vit (vitesse), vs, tc (secondes avant le contact), der (vitesse de côté, m/s), part (descente ÷ descente admise), train, pose, niveau, mot }
export function calcule(v) {
  const ins = v && v.flight && v.flight.instruments, alt = ralt(v), pose = isLanded(v), vs = ins ? ins.vertical_speed_indicator || 0 : 0;
  const d = Math.max(0, -vs), train = deploy(v && v.flight && v.flight.state && v.flight.state.gear), tc = vs < -0.3 && alt != null && !pose ? alt / d : null;
  const der = ins && !pose ? Math.sqrt(Math.max(0, (ins.speed || 0) ** 2 - vs * vs)) : 0, part = alt == null || pose ? 0 : d / admise(alt);
  const rentre = train === "off" && d > 0.3 && alt != null;
  const niveau = alt == null ? "" : pose ? "pose" : part > 1.3 || (rentre && alt < 15) ? "bad" : part > 0.85 || (rentre && alt < 60) ? "warn" : d > 0.3 ? "ok" : "";
  const mot = alt == null ? "" : pose ? "POSÉ" : part > 1.3 ? "TROP VITE" : part > 0.85 ? "FREINE" : rentre && alt < 60 ? "SORS LE TRAIN" : d > 0.3 ? "EN DOUCEUR" : vs > 0.3 ? "MONTÉE" : "STABLE";
  return { la: !!ins, alt, haut: ins && Number.isFinite(ins.altitude) ? ins.altitude : null, vit: ins && !pose ? ins.speed || 0 : 0, vs, tc, der, part, train, pose, niveau, mot };
}

// Le train, en deux états. Pendant qu'il bouge, l'ancien reste affiché jusqu'à ce que le jeu confirme le nouveau
let surQui = "", vuTrain = "na";
export function trainDit(v) {
  const k = (v && (v.class_name || v.name)) || "", g = deploy(v && v.flight && v.flight.state && v.flight.state.gear);
  if (k !== surQui) { surQui = k; vuTrain = "na"; }
  if (g !== "transit") vuTrain = g;
  return vuTrain;
}

// ------------------------------------------------------------------ la scène : ton vaisseau, de face, descend sur l'aire
// Son image vient de FleetYards et reste sur ce PC. Sans elle (modèles éteints, vaisseau inconnu), un anneau descend à sa place.
const HAUT = 300, REP = [0, 5, 10, 30, 100, 300], BAS = 246, X = 176, RX = 92, LARGE = 236, HAUTE = 116; // échelle serrée en haut, large près du sol
const lg = (a) => Math.log10(1 + Math.max(0, Math.min(a, HAUT))) / Math.log10(1 + HAUT);
const ry = (h, rx = RX) => rx * (0.035 + (0.225 * (h - 50)) / (BAS - 50)); // vu d'en haut : plus c'est bas, plus c'est ouvert
const ell = (rx, cls = "") => `<ellipse class="${cls}" cx="${X}" cy="${BAS}" rx="${rx}" ry="${ry(BAS, rx).toFixed(1)}"/>`;
export const SCENE = `<svg class="ap-sc" viewBox="0 0 330 300" aria-hidden="true">
  <defs><linearGradient id="apF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".42"/><stop offset="1" stop-color="currentColor" stop-opacity=".05"/></linearGradient>
  <linearGradient id="apG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".5" stop-color="#fff"/></linearGradient><mask id="apM"><rect y="196" width="330" height="104" fill="url(#apG)"/></mask></defs>
  <g class="gr" mask="url(#apM)">${[-520, -330, -200, -105, -34, 34, 105, 200, 330, 520].map((x) => `<path d="M${X + x * 0.12} 190 ${X + x} 300"/>`).join("")}${[206, 216, 230, 249, 274].map((h) => `<path d="M0 ${h}H330"/>`).join("")}</g>
  <g class="ec"></g><g class="pad">${ell(130)}${ell(RX)}${ell(40, "co")}</g><path class="fx" fill="url(#apF)"/>
  <g class="nv"><image preserveAspectRatio="xMidYMax meet"/><path class="cr"/><path class="tr" d="M${X - 48} 0h22M${X + 26} 0h22"/></g>
  <g class="an"><ellipse class="ha" cx="${X}" rx="${RX}"/><ellipse class="tr" cx="${X}" rx="${RX}"/><path class="cr"/></g></svg>`;
// Le haut de l'échelle laisse la place du vaisseau : elle est redessinée quand il change
function echelle(svg, haut) {
  svg.__y = (a) => BAS - (BAS - 46 - haut) * lg(a);
  svg.querySelector(".ec").innerHTML = REP.map((a) => { const h = svg.__y(a).toFixed(1); return `<path d="M42 ${h}h12"/>${haut && a === 5 ? "" : `<text x="36" y="${(+h + 4.5).toFixed(1)}" text-anchor="end">${a}</text>`}`; }).join("");
}
export async function vaisseau(svg, v) {
  const cle = (v && (v.class_name || v.name)) || "", t = Date.now();
  if (svg.__qui === cle && (svg.__ok || t - svg.__vu < 60e3)) return;
  svg.__qui = cle; svg.__vu = t; svg.__ok = false; svg.classList.remove("img"); echelle(svg, 0);
  const r = cle && window.helm ? await window.helm.fleet.model(v.class_name, v.name).catch(() => null) : null;
  if (!r || !r.ok || !r.couleurs || svg.__qui !== cle) return;
  const im = new Image(); im.src = `${HELM}vues/${r.slug}.face.webp`;
  try { await im.decode(); } catch { return; }
  if (svg.__qui !== cle) return;
  const l = Math.min(LARGE, (HAUTE * im.naturalWidth) / im.naturalHeight), h = (l * im.naturalHeight) / im.naturalWidth, n = svg.querySelector(".nv image");
  for (const [k, x] of [["href", im.src], ["x", X - l / 2], ["y", -h], ["width", l], ["height", h]]) n.setAttribute(k, x);
  svg.querySelector(".nv .cr").setAttribute("d", `M${X - LARGE / 2 - 8} 0H${X + LARGE / 2 + 8}`);
  svg.__ok = true; svg.classList.add("img"); echelle(svg, h);
}
export function peins(svg, e) {
  if (!svg.__y) echelle(svg, 0);
  const h = svg.__y(e.alt == null ? HAUT : e.pose ? 0 : e.alt), r = ry(h), H = h.toFixed(1), pose = e.pose || e.alt == null, f = svg.querySelector(".fx");
  svg.classList.toggle("vide", e.alt == null);
  if (svg.__ok) {
    svg.querySelector(".nv").style.transform = `translateY(${H}px)`;
    svg.querySelector(".nv .tr").style.opacity = e.train === "on" ? 1 : e.train === "transit" ? 0.4 : 0;
    f.setAttribute("d", pose ? "" : `M${X - 60} ${H}H${X + 60}L${X + RX} ${BAS}H${X - RX}Z`);
    return;
  }
  for (const n of svg.querySelectorAll(".an ellipse")) { n.style.cy = H + "px"; n.style.ry = r.toFixed(1) + "px"; }
  svg.querySelector(".an .cr").setAttribute("d", `M${X - RX - 16} ${H}h22M${X + RX - 6} ${H}h22`);
  const b = ry(BAS).toFixed(1);
  f.setAttribute("d", pose ? "" : `M${X - RX} ${H}A${RX} ${r.toFixed(1)} 0 0 0 ${X + RX} ${H}V${BAS}A${RX} ${b} 0 0 1 ${X - RX} ${BAS}Z`);
}
