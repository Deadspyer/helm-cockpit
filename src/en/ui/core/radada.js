// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// RADADA : voler au ras du sol (clin d'œil au streamer Seb de Cormédia). Helm se tait sur l'altitude, et s'occupe des aides que tu
// as choisies : il les coupe d'un appui et rallume les mêmes en sortant (core/suite.js) ; réglage éteint, il les encadre seulement.
import { bus } from "./util.js";
import { toast, sheet, toggle } from "./ui.js";
import { store, S, setSetting } from "./store.js";
import { fire, keyFor } from "./game.js";
import { shipKey } from "./vaisseau.js";
import { pilote } from "./regle-vaisseau.js";
import { enchaine, lance } from "./suite.js";

export const AIDES = [["couple", "v_ifcs_vector_decoupling_toggle", "When it's off, the ship keeps its momentum while you turn."], ["esp", "v_ifcs_toggle_esp", "The crosshair no longer slows down on a target."],
  ["prox", "v_ifcs_proximity_assist_toggle", "No more braking near the ground and obstacles."], ["gsafe", "v_ifcs_toggle_gforce_safety", "Unlimited turns: you can black out."],
  ["stab", "v_ifcs_stability_toggle", "Jolts and skids are no longer smoothed out."], ["vent", "v_ifcs_wind_compensation_toggle", "The wind pushes you around."],
  ["grav", "v_ifcs_gravity_compensation_toggle", "Careful: the engines no longer hold you up, the ship falls."]];
const ORIGINE = ["couple", "esp", "prox"];
const choisies = () => { const l = S("enchaine.aides", ORIGINE); return Array.isArray(l) ? l : ORIGINE; };
export const aCouper = () => AIDES.filter(([k]) => choisies().includes(k)).map(([, a]) => a);
export const nomsChoisis = () => aCouper().map((a) => keyFor(a).label).join(", ") || "None";

const etat = (d) => (store.frame && d.state ? d.state(store.frame) : "na"), marche = (d) => /^(on|veille)$/.test(etat(d));
let coupees = [], a = ""; // ce que Helm a coupé lui-même, et sur quel vaisseau : rien d'autre n'est rallumé
const pas = (action, allume) => {
  const d = keyFor(action), sans = !!d.touche && !S(d.touche, "");
  return { nom: `${d.label} ${allume ? "ON" : "OFF"}`, sans: sans ? d.label : "", libre: true, utile: () => marche(d) !== allume && etat(d) !== "na", fait: async () => {
    if (sans) return false; // ESP, PROX. : le jeu n'écoute que leur touche
    const r = await fire({ ...d, via: "suite" });
    if (!r || r.status !== "OK") return false;
    coupees = allume ? coupees.filter((x) => x !== action) : [...coupees, action];
    return true;
  } };
};
// → "coupe" ou "rend" : les aides changent aussi ; "" : seulement l'affichage et les alertes
export function radada(on = !store.lowFly) {
  if (on === !!store.lowFly) return "";
  store.lowFly = on; bus.emit("radada", on);
  if (a !== shipKey()) { a = shipKey(); coupees = []; }
  const l = !enchaine("radada") || !pilote(store.frame) ? [] : on ? aCouper().map((x) => pas(x, false)) : [...coupees].reverse().map((x) => pas(x, true)), reste = l.filter((p) => p.utile());
  if (!reste.length) {
    const encore = on ? aCouper().map((x) => keyFor(x)).filter(marche).map((d) => d.label) : [];
    toast(on ? `RADADA: “pull up” alert off.${encore.length ? ` Turn off ${encore.join(", ")} (in orange)` : ""}` : "RADADA off: altitude alerts are back", "ok");
    return "";
  }
  lance(on ? "RADADA" : "RADADA OFF", l).then((m) => { const n = l.filter((p) => p.sans && m.sautees.includes(p.nom)).map((p) => p.sans); if (n.length) toast(`${n.join(", ")}: that one's up to you, on your stick. For Helm to handle it, set a keyboard key in the game, then TAKE in Settings › Keybinds`, "warn"); });
  return on ? "coupe" : "rend";
}

export function choisitAides(fini = () => {}) {
  sheet({ title: "RADADA: assists to turn off", ico: "planet", size: "lg", onClose: fini, body: (el) => {
    el.innerHTML = `<p class="note">${enchaine("radada") ? "One tap on RADADA turns them off. A second tap turns back on the ones it turned off." : "Helm outlines them in orange, and you turn them off. To turn them all off in one tap: turn on RADADA in Settings › Star Citizen."}</p>
      <div class="vs-choix ra-choix">${AIDES.map(([k, x, dit]) => { const d = keyFor(x); return `<div class="set-row"><div class="set-l"><b>${d.label}</b><small>${dit}</small></div><div class="set-c"><i class="sw" data-s="${k}"></i></div></div>`; }).join("")}</div>`;
    for (const n of el.querySelectorAll("[data-s]")) toggle(n, choisies().includes(n.dataset.s), async (oui) => { await setSetting("enchaine.aides", AIDES.map(([k]) => k).filter((k) => (k === n.dataset.s ? oui : choisies().includes(k)))); bus.emit("radada", !!store.lowFly); });
  } });
}
