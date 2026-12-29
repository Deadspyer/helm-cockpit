// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Contour d'alerte : tout le tour de l'écran clignote quand le vaisseau est en danger.
//   missile en approche → rouge, clignotement rapide (tant que le voyant MISSILE est allumé)
//   impact              → rouge, double éclair bref
//   coque critique      → rouge, pulsation lente (santé du vaisseau sous 25 %)
//   voyant MAJEUR       → orange, pulsation lente (énergie, refroidissement, propulseurs, boucliers…)
// Affichage seul : rien n'est envoyé au jeu. Une seule couche, animée en opacité (coût quasi nul).
import { S, store } from "./store.js";
import { veh } from "../data/decks.js";
import { annActive } from "./context.js";

let el = null, lv = "", hitUntil = 0, prevHit = false, timer = 0;
const MAJOR_KEYS = ["pwr", "cool", "thr", "shld", "wpn", "qdrv"];

function apply(next) {
  if (next === lv) return;
  lv = next;
  if (!el) { el = document.createElement("div"); el.id = "edge"; el.setAttribute("aria-hidden", "true"); document.body.append(el); }
  if (lv) el.dataset.lv = lv; else delete el.dataset.lv;
}

export function watch(f) {
  if (S("alerts.edge", true) === false) return apply("");
  const live = store.status && store.status.state === "connected" && f;
  const v = live && veh(f);
  if (!v) { prevHit = false; return apply(""); }
  const an = v.annunciators || {}, now = performance.now();
  const hit = annActive(an.hit);
  if (hit && !prevHit) hitUntil = now + 900;
  prevHit = hit;
  let next = "";
  if (annActive(an.misl)) next = "misl";
  else if (now < hitUntil) next = "hit";
  else if (v.health != null && v.health < 0.25) next = "crit";
  else if (MAJOR_KEYS.some((k) => /MAJOR/.test(an[k] || ""))) next = "warn";
  apply(next);
  // Le double éclair d'impact s'éteint tout seul, même si plus aucune image n'arrive
  if (next === "hit") { clearTimeout(timer); timer = setTimeout(() => { if (lv === "hit") watch(store.frame); }, 950); }
}

// Jeu perdu ou plus de données : on éteint
export function off() { prevHit = false; apply(""); }
