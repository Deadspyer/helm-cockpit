// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Demande d'atterrissage, étapes enchaînées (core/suite.js) : ta demande part à la station, puis le train sort, et la vitesse lente
// est coupée pour ne pas te traîner jusqu'à la piste. Le sol détecté, Helm PROPOSE de la remettre, au bandeau et par Iris : la
// licence du jeu interdit qu'une donnée du jeu déclenche une commande. Rien ne part sans ton appui ou ton « oui ».
import { bus, WEB } from "./util.js";
import { store, S } from "./store.js";
import { deploy } from "../data/decks.js";
import { shipKey, isLanded, ralt, lenteOn, metLente } from "./vaisseau.js";
import { pilote } from "./regle-vaisseau.js";
import { fire } from "./game.js";
import { enchaine, enCours, lance } from "./suite.js";
import { propose } from "./protocole.js";

const SOL = 100, GARDE_MS = 15 * 60e3; // la hauteur où Helm ouvre APPROCHE ; au-delà d'un quart d'heure, la demande est oubliée
let arrivee = null; // { ship, t }
const train = () => { const v = pilote(store.frame), s = v && v.flight.state; return s ? deploy(s.gear) : "na"; };

function demande() {
  const v = pilote(store.frame);
  arrivee = null;
  if (!enchaine("atterrissage") || !v || isLanded(v)) return;
  arrivee = { ship: shipKey(), t: performance.now() };
  const pas = [
    { nom: "GEAR DOWN", utile: () => train() === "off", fait: async () => ((await fire({ action: "v_deploy_landing_system", label: "GEAR", via: "suite" })) || {}).status === "OK" },
    // Train rentré, le jeu ne tient pas compte de cette touche : on attend qu'il soit sorti
    { nom: "SLOW SPEED OFF", libre: true, max: 15000, utile: () => lenteOn(), attend: () => train() === "on", fait: async () => !!S("combat.precision", "") && metLente(false) },
  ];
  if (pas.some((p) => p.utile())) lance("LANDING", pas);
}
function sol(f) {
  if (!arrivee) return;
  const v = pilote(f), t = performance.now() - arrivee.t;
  if (!v || shipKey() !== arrivee.ship || t > GARDE_MS || isLanded(v) || (t > 20000 && train() === "off")) { arrivee = null; return; }
  const h = ralt(v);
  if (h == null || h > SOL || train() !== "on" || enCours()) return;
  arrivee = null;
  if (lenteOn() || !S("combat.precision", "")) return;
  let fait = false;
  const ralentis = () => { if (fait || lenteOn()) return; fait = true; bus.emit("sol-fini"); metLente(true); };
  propose("LANDING", `The ground is ${Math.round(h)} m away`, "SLOW SPEED", ralentis);
  bus.emit("sol-en-vue", ralentis);
}
export function initAtterrissage() {
  if (WEB) return;
  bus.on("atc", demande);
  bus.on("frame", sol);
}
