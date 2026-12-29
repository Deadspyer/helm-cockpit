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

export const AIDES = [["couple", "v_ifcs_vector_decoupling_toggle", "Coupé, le vaisseau garde son élan pendant que tu tournes."], ["esp", "v_ifcs_toggle_esp", "Le viseur ne ralentit plus sur une cible."],
  ["prox", "v_ifcs_proximity_assist_toggle", "Plus de freinage près du sol et des obstacles."], ["gsafe", "v_ifcs_toggle_gforce_safety", "Virages sans limite : tu peux t'évanouir."],
  ["stab", "v_ifcs_stability_toggle", "Les secousses et les dérapages ne sont plus calmés."], ["vent", "v_ifcs_wind_compensation_toggle", "Le vent te pousse."],
  ["grav", "v_ifcs_gravity_compensation_toggle", "Attention : les moteurs ne te portent plus, le vaisseau tombe."]];
const ORIGINE = ["couple", "esp", "prox"];
const choisies = () => { const l = S("enchaine.aides", ORIGINE); return Array.isArray(l) ? l : ORIGINE; };
export const aCouper = () => AIDES.filter(([k]) => choisies().includes(k)).map(([, a]) => a);
export const nomsChoisis = () => aCouper().map((a) => keyFor(a).label).join(", ") || "Aucune";

const etat = (d) => (store.frame && d.state ? d.state(store.frame) : "na"), marche = (d) => /^(on|veille)$/.test(etat(d));
let coupees = [], a = ""; // ce que Helm a coupé lui-même, et sur quel vaisseau : rien d'autre n'est rallumé
const pas = (action, allume) => {
  const d = keyFor(action), sans = !!d.touche && !S(d.touche, "");
  return { nom: `${d.label} ${allume ? "ALLUMÉ" : "COUPÉ"}`, sans: sans ? d.label : "", libre: true, utile: () => marche(d) !== allume && etat(d) !== "na", fait: async () => {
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
    toast(on ? `RADADA : alerte « remontez » coupée.${encore.length ? ` Coupe ${encore.join(", ")} (en orange)` : ""}` : "RADADA coupé : alertes d'altitude rétablies", "ok");
    return "";
  }
  lance(on ? "RADADA" : "RADADA COUPÉ", l).then((m) => { const n = l.filter((p) => p.sans && m.sautees.includes(p.nom)).map((p) => p.sans); if (n.length) toast(`${n.join(", ")} : à toi de le faire sur ton manche. Pour que Helm s'en charge, une touche du clavier dans le jeu, puis PRENDRE dans Réglages › Touches`, "warn"); });
  return on ? "coupe" : "rend";
}

export function choisitAides(fini = () => {}) {
  sheet({ title: "RADADA : les aides à couper", ico: "planet", size: "lg", onClose: fini, body: (el) => {
    el.innerHTML = `<p class="note">${enchaine("radada") ? "Un appui sur RADADA les coupe. Un deuxième rallume celles qu'il a coupées." : "Helm les encadre en orange, à toi de les couper. Pour tout couper d'un appui : allume RADADA dans Réglages › Star Citizen."}</p>
      <div class="vs-choix ra-choix">${AIDES.map(([k, x, dit]) => { const d = keyFor(x); return `<div class="set-row"><div class="set-l"><b>${d.label}</b><small>${dit}</small></div><div class="set-c"><i class="sw" data-s="${k}"></i></div></div>`; }).join("")}</div>`;
    for (const n of el.querySelectorAll("[data-s]")) toggle(n, choisies().includes(n.dataset.s), async (oui) => { await setSetting("enchaine.aides", AIDES.map(([k]) => k).filter((k) => (k === n.dataset.s ? oui : choisies().includes(k)))); bus.emit("radada", !!store.lowFly); });
  } });
}
