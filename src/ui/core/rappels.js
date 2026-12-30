// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « À faire avant de partir » : ta petite liste (Réglages › Star Citizen), dite une fois par Iris quand tu fermes le jeu, et écrite
// dans le bilan de la session. Vide au départ. Le clip du suivi de tête s'y ajoute tout seul s'il a servi pendant la session.
import { bus, plat } from "./util.js";
import { S, store } from "./store.js";
import { state as tete } from "./headtrack.js";

export const PROPOSES = ["brancher le casque", "brancher la manette", "éteindre la lumière du bureau", "éteindre la webcam", "remettre l'écran en veille"];
const TETE = "éteindre le suivi de tête";
let servie = false, aLaFin = false;
export const liste = () => (S("session.rappels", []) || []).map(String).filter(Boolean);

const regarde = () => { if (store.gameUp && tete.status === "live" && tete.source === "clip") servie = true; };
setInterval(regarde, 30e3);
bus.on("jeu", (la) => { if (la) servie = false; else regarde(); aLaFin = servie; });

export function aFaire() {
  const l = liste();
  if (aLaFin && !l.some((x) => /\b(?:tete|head|delanclip|clip|trackir)\b/.test(plat(x)))) l.push(TETE);
  return l;
}
export const enPhrase = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l[l.length - 1]);

// {x} : la liste
export const RAPPEL = {
  elegante: ["Avant de partir, {c}, pense à {x}.", "La session est finie. N'oublie pas : {x}.", "Je te libère. Juste une chose : {x}.", "Beau vol, {c}. Il te reste à {x}."],
  piquante: ["Tu vas encore oublier, alors je le dis : {x}.", "Avant de t'enfuir : {x}. Oui, maintenant.", "C'est fini. Enfin presque : {x}.", "Range derrière toi : {x}."],
  militaire: ["Fin de session. Avant de quitter le poste : {x}.", "Consignes de fin de service : {x}.", "Dernière tâche : {x}. Exécution."],
};
