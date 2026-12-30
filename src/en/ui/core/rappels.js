// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « À faire avant de partir » : ta petite liste (Réglages › Star Citizen), dite une fois par Iris quand tu fermes le jeu, et écrite
// dans le bilan de la session. Vide au départ. Le clip du suivi de tête s'y ajoute tout seul s'il a servi pendant la session.
import { bus, plat } from "./util.js";
import { S, store } from "./store.js";
import { state as tete } from "./headtrack.js";

export const PROPOSES = ["plug in the headset", "plug in the controller", "turn off the desk lamp", "turn off the webcam", "put the screen back to sleep"];
const TETE = "turn off head tracking";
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
export const enPhrase = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1]);

// {x} : la liste
export const RAPPEL = {
  elegante: ["Before you leave, {c}, remember to {x}.", "The session is over. Don't forget: {x}.", "You're free to go. Just one thing: {x}.", "Nice flying, {c}. You still have to {x}."],
  piquante: ["You're going to forget again, so I'm saying it: {x}.", "Before you run off: {x}. Yes, now.", "That's it. Well, almost: {x}.", "Clean up after yourself: {x}."],
  militaire: ["End of session. Before you leave your post: {x}.", "End-of-duty instructions: {x}.", "Last task: {x}. Get it done."],
};
