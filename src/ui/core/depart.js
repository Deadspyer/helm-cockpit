// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Contrôle avant la demande de décollage. Posé, avec un plein pas fait ou une coque abîmée, la première
// demande à la station est RETENUE et Helm dit ce qui manque. Rien ne part tout seul ensuite : il faut une
// nouvelle demande de ta part (un appui, ou « fais la demande »). Une demande = une commande.
// Oubliée au bout de dix minutes, ou dès que tu as décollé. Seuils : Réglages › Iris › Alertes.
import { bus } from "./util.js";
import { store, S } from "./store.js";
import { veh } from "../data/decks.js";

const GARDE_MS = 10 * 60e3, DOUBLE_MS = 1200; // DOUBLE_MS : deux appuis collés ne valent pas une confirmation
let retenue = 0; // heure de la demande retenue, 0 : aucune
const pose = (f) => { const v = f && veh(f), s = v && v.flight && v.flight.state; return !!(s && s.is_landed); };

// Centrale ou moteurs coupés, ou rallumés depuis moins de dix secondes : le jeu donne alors des jauges à zéro, qui ne disent
// rien du plein. Lu à chaque image (alertes de carburant, app.js)
let coupeLe = 0;
export function jaugesFiables(v) {
  const p = (v && v.power) || {};
  if (p.powerplants === false || p.engines === false) coupeLe = Date.now();
  return Date.now() - coupeLe > 10e3;
}

// Ce qui n'est pas au niveau demandé → [{ nom, court, pct }]
export function manques(f = store.frame) {
  if (!pose(f)) return [];
  const v = veh(f), ins = v.flight.instruments || {}, plein = S("takeoff.fuel", 95), coque = S("takeoff.hull", 98), L = [];
  const voir = (x, mini, nom, court) => { if (x != null && Number.isFinite(x) && x * 100 < mini) L.push({ nom, court, pct: Math.min(Math.round(x * 100), Math.ceil(mini) - 1) }); }; // jamais « 95 » quand il en faut 95
  if (jaugesFiables(v)) {
    voir(ins.hydrogen_fuel, plein, "l'hydrogène", "Hydrogène");
    voir(ins.quantum_fuel, plein, "le carburant quantique", "Quantum");
  }
  voir(v.health, coque, "la coque", "Coque");
  return L;
}
// « l'hydrogène est à 62 pour cent, le carburant quantique à 71 et la coque à 80 »
export const enPhrase = (L) => L.map((m, i) => (i ? `${i === L.length - 1 ? " et " : ", "}${m.nom} à ${m.pct}` : `${m.nom} est à ${m.pct} pour cent`)).join("");
export const enCourt = (L) => L.map((m) => `${m.court} ${m.pct} %`).join("  ·  ");

export const enAttente = () => !!retenue && Date.now() - retenue < GARDE_MS && pose(store.frame);
export const oublier = () => { retenue = 0; };
// Appelé par fire() juste avant d'envoyer la demande → true : elle ne part pas
export function retenir(via) {
  if (S("takeoff.check", true) === false) return false;
  const L = manques();
  if (!L.length) { retenue = 0; return false; }
  if (enAttente()) {
    if (Date.now() - retenue < DOUBLE_MS) return true;
    retenue = 0;
    return false; // tu redemandes : elle part
  }
  retenue = Date.now();
  bus.emit("depart-retenu", { manque: L, via: via || "touche" });
  return true;
}
