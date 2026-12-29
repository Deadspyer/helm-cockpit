// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Thème de l'interface : la marque du vaisseau où tu es, ou celui choisi dans Réglages › Écran et démarrage.
// Affichage seulement : le jeu dit dans quel vaisseau tu es, rien ne repart vers lui.
import { bus } from "./util.js";
import { store, S } from "./store.js";
import { veh } from "../data/decks.js";
import { marqueDe } from "../data/marques.js";
import { THEMES } from "../data/themes.js";

const RESTE = 30000; // en quittant le siège, le thème du vaisseau reste une demi-minute : pas de clignotement
const li = (a) => `rgba(var(--lis-rgb), ${a})`;
// Alvéoles : une maille de deux hexagones, dessinée ici (aucune image du jeu). SVG et non dégradés : ils ne savent pas faire
const alveoles = ([r, g, b]) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='56' height='97'><path d='M28 0v16M28 16L56 32v33L28 81L0 65V32zM28 81v16M0 32v0M56 32v0' fill='none' stroke='rgb(${r},${g},${b})' stroke-opacity='.3'/></svg>`)}")`;
const svg = (l, h, d) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${l}' height='${h}'>${d}</svg>`)}")`;
const trace = ([r, g, b], a) => `fill='none' stroke='rgb(${r},${g},${b})' stroke-opacity='${a}'`;
const MOTIFS = {
  mosaique: (t) => svg(72, 72, `<path d='M22 22h28v28H22zM36 16.2L55.8 36 36 55.8 16.2 36zM0 36h16.2M55.8 36H72M36 0v16.2M36 55.8V72' ${trace(t.lis, 0.34)}/>`),
  reperes: (t) => svg(110, 110, `<path d='M55 46v18M46 55h18' ${trace(t.lis, 0.6)}/><circle cx='0' cy='0' r='2' ${trace(t.lis, 0.4)}/>`),
  trait: () => `linear-gradient(112deg, transparent 57%, ${li(0.12)} 61.9%, ${li(0.95)} 62% 62.25%, ${li(0.12)} 62.35%, transparent 67%)`,
  nu: () => "linear-gradient(transparent, transparent)",
  alveoles: (t) => alveoles(t.lis),
  bandeau: () => `linear-gradient(118deg, transparent 58%, ${li(0.1)} 58% 64%, transparent 64% 66%, ${li(0.16)} 66% 69%, transparent 69%)`,
  eclats: () => `linear-gradient(65deg, transparent 49.8%, ${li(0.22)} 50%, transparent 50.2%), linear-gradient(-70deg, transparent 49.8%, ${li(0.16)} 50%, transparent 50.2%), linear-gradient(120deg, transparent 49.8%, ${li(0.12)} 50%, transparent 50.2%)`,
  trajectoire: () => `linear-gradient(55deg, transparent 49.7%, ${li(0.3)} 50%, transparent 50.3%), linear-gradient(-55deg, transparent 49.7%, ${li(0.3)} 50%, transparent 50.3%)`,
  courbe: () => `radial-gradient(ellipse 90% 70% at 10% 100%, ${li(0.09)}, transparent 55%)`,
  nuage: () => "linear-gradient(90deg, transparent 55%, rgba(255, 255, 255, 0.05) 75%, rgba(255, 255, 255, 0.1))",
  colonnes: () => "repeating-linear-gradient(90deg, transparent 0 1.6rem, rgba(0, 0, 0, 0.2) 1.6rem 2.1rem)",
  triangles: () => `linear-gradient(60deg, ${li(0.07)} 25%, transparent 25%), linear-gradient(-60deg, ${li(0.05)} 25%, transparent 25%)`,
  anneaux: () => `radial-gradient(circle at 78% 60%, transparent 21%, ${li(0.1)} 21.2% 22%, transparent 22.2% 30%, ${li(0.07)} 30.2% 31.4%, transparent 31.6%)`,
  pan: () => `linear-gradient(105deg, transparent 72%, ${li(0.35)} 72% 72.15%, rgba(90, 140, 180, 0.14) 72.15%)`,
  vitesse: () => `repeating-linear-gradient(-70deg, ${li(0.1)} 0 1px, transparent 1px 1.8rem)`,
};

function hsl(h, s, l) {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l), k = (n) => (n + h / 30) % 12, c = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return [c(0), c(8), c(4)];
}

// Les variables CSS d'un thème. Celui de Helm : ses couleurs viennent de base.css, lues une fois au démarrage (aperçu dans Réglages)
let origine = {};
const rgb = (c) => c.join(", "), hex = (c) => "#" + c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
export function variables(id) {
  const t = THEMES[id];
  if (!t || !t.acc) return origine;
  const f = (l, k = 1) => hsl(t.h, t.s * k, l * (t.l || 1)), texte = (l, k) => hsl(t.h, Math.min(30, t.s * k), l), acc = (k) => hex(t.acc.map((x) => x * k));
  return {
    "--bg": hex(f(4.2)), "--bg2": hex(f(6.5)), "--bg2-rgb": rgb(f(6.5)), "--panel": hex(f(8.4)), "--panel-rgb": rgb(f(8.4)), "--panel2": hex(f(11.6)), "--panel2-rgb": rgb(f(11.6)), "--panel3": hex(f(15.2)), "--key2": hex(f(9.2)), "--press": hex(f(21)),
    "--bar1": hex(t.acc.map((x) => x + (255 - x) * 0.35)), "--bar2": acc(0.86), "--bar3": acc(0.55), "--acc-ink": hex(hsl(t.h, t.s, 6)),
    "--line-rgb": rgb(texte(70, 1)), "--text": hex(texte(95, 0.8)), "--dim": hex(texte(t.l > 1.3 ? 74 : 68, 0.4)), "--mute": hex(texte(t.l > 1.3 ? 57 : 48, 0.35)),
    "--r": t.r + "rem", "--r-sm": Math.min(t.r, t.r * 0.4 + 0.3).toFixed(2) + "rem",
    "--lis-rgb": rgb(t.lis), "--bord": li(0.5), "--marque": `rgb(${rgb(t.nomc || t.lis)})`, "--motif": MOTIFS[t.motif](t),
    "--bande": t.bande ? `repeating-linear-gradient(-45deg, rgb(${rgb(t.lis)}) 0 0.55rem, #0b0b0b 0.55rem 1.1rem)` : `linear-gradient(90deg, ${li(0.9)}, ${li(0.25)})`,
  };
}
export const accent = (id = actuel) => (THEMES[id] && THEMES[id].acc ? THEMES[id].acc.join(", ") : null);
export const parVaisseau = () => S("display.themeShip", true) !== false;

let actuel = "helm", cle = null, vu = "", quitte = 0;
const NOMS = Object.keys(variables("drake"));
function poser(id) {
  if (id === actuel) return;
  actuel = id;
  const v = id === "helm" ? {} : variables(id), st = document.documentElement.style;
  for (const n of NOMS) if (v[n]) st.setProperty(n, v[n]); else st.removeProperty(n);
  document.documentElement.dataset.theme = id;
  bus.emit("theme", id);
}
const choisi = () => { const id = S("display.theme", "helm"); return THEMES[id] ? id : "helm"; };

// Vaisseau quitté (ou jeu coupé) : sa marque reste encore un moment, une minuterie ramène le thème de Helm
const oublier = () => { clearTimeout(quitte); quitte = 0; vu = ""; cle = null; };
function suivre(f) {
  if (!parVaisseau()) return;
  const v = f && veh(f);
  if (!v) { if (vu && !quitte) quitte = setTimeout(() => { oublier(); if (parVaisseau()) poser("helm"); }, RESTE); return; }
  clearTimeout(quitte); quitte = 0;
  const k = `${v.manufacturer}|${v.class_name}|${v.name}`;
  if (k === cle) return;
  cle = k; vu = marqueDe(v);
  poser(THEMES[vu] ? vu : "helm");
}

export function initTheme() {
  const cs = getComputedStyle(document.documentElement), a = cs.getPropertyValue("--acc-rgb");
  origine = { ...Object.fromEntries(NOMS.map((n) => [n, cs.getPropertyValue(n).trim()]).filter(([, v]) => v)), "--bande": `linear-gradient(90deg, rgba(${a}, 0.9), rgba(${a}, 0.25))` };
  bus.on("frame", suivre);
  bus.on("settings", () => { cle = null; if (parVaisseau()) { if (store.frame && veh(store.frame)) suivre(store.frame); else if (!vu) poser("helm"); } else { oublier(); poser(choisi()); } });
  if (!parVaisseau()) poser(choisi());
}
