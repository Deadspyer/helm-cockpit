// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Iris avant qu'elle te fasse confiance : des phrases sèches, pour répondre et pour prévenir, rien pour meubler (core/confiance.js).
// Une situation sans phrase ici reste muette tant qu'elle ne blague pas ; une alerte urgente, elle, passe toujours.
// Chaque ligne : [ses phrases habituelles, méfiante, un peu plus polie]. La militaire garde les siennes, déjà sèches.
import * as P from "./persona.js";
import { DEPART, DEMARRE, RADADA, RAVITO } from "./iris-phrases.js";
import { INTRO, SUITE, VERS, AUCUNE, LIMITE, TROP, MINUTEUR } from "./iris-missions.js";

const E = P.EVENTS, L = P.LISTEN;
export const BONJOUR = ["Hello. {n}, listening.", "Good evening. {n}, listening."]; // le jour, le soir
const LIGNES = [
  // En vol
  [E.hit, ["Impact on the hull.", "We're under fire.", "Hit."]],
  [E.missile, ["Missile incoming. Decoys.", "Missile. Evade.", "Missile on us."]],
  [E.shieldsDown, ["Shields at zero.", "No more shields.", "Shields down."]],
  [E.pullUp, ["Pull up.", "The ground. Pull up.", "Too low. Pull on the stick."]],
  [E.prox, ["Obstacle close.", "Too close.", "Careful, obstacle."]],
  [E.hullLow, ["Hull critical.", "Heavy damage to the hull.", "The hull won't hold much longer."]],
  [E.landGood, ["Landing complete.", "Landed."], ["Good landing.", "Landed. That was clean."]],
  [E.landHard, ["Landed. Too fast.", "Hard contact. Check the landing gear."], ["A little fast. Anything broken?", "Hard contact. Check the landing gear."]],
  [E.fuelLow, ["We need to refuel.", "Plan a refuel."]],
  [E.boostEmpty, ["Boost depleted.", "Out of boost."]],
  [E.qtPret, ["Quantum ready.", "Quantum drive ready."]],
  [E.qt30, ["Exit in thirty seconds."]],
  [E.passage, ["Jump point ahead."]],
  [E.systeme, ["{x} system."]],
  [E.freinOublie, ["The handbrake is on.", "Handbrake still on."]],
  [E.sansTouche, ["There's no key for that in the game."]],
  [E.alerteRouge, ["Red alert.", "Red alert. Shields down."]],
  [E.alerteRougeMissile, ["Red alert. Missile."]],
  [E.finAlerte, ["Alert over.", "No more threat."], ["Alert over. Check the hull."]],
  [E.departMoteurs, ["Before we leave: {x}."]],
  // Missions et courses
  [E.contract, ["Objective complete.", "Step complete."], ["Objective complete. Good.", "Step complete."]],
  [E.missionTemps, ["{x} left for the mission."]],
  [E.coursesIci, ["To buy here: {x}."]], [E.coursesSuite, ["Next step: {x}."]], [E.coursesFin, ["The list is complete."]],
  [E.cargoIci, ["Here, {x}."]], [E.cargoSuite, ["Next stop: {x}."]], [E.cargoFin, ["All deliveries complete."]],
  [INTRO, ["New mission."]], [SUITE, ["Next stage:"]], [VERS, ["Next destination: {x}."]], [AUCUNE, ["No contract tracked. Pick one in your mobiGlas."]],
  [LIMITE, ["Time limit: {x}."]], [TROP, ["{x} SCU to deliver, the ship holds {m}. It'll take several trips."]],
  [MINUTEUR.lance, ["{m}: {x}."]], [MINUTEUR.reste, ["{m}: {x} left."]], [MINUTEUR.fini, ["{m}: done."]], [MINUTEUR.danger, ["Quantainium: {x}. Deliver it, or jettison it."]], [MINUTEUR.boum, ["Time's up. Jettison the Quantainium."]],
  // Toi
  [E.dead, ["You're at the clinic."], ["You're at the clinic. Take your time."]],
  [E.downed, ["You're down.", "You're down. Call for help."]],
  [E.hungry, ["You're hungry.", "You need to eat something."]], [E.starving, ["Hunger critical. Eat."]],
  [E.thirsty, ["You're thirsty.", "You need to drink something."]], [E.parched, ["Thirst critical. Drink."]],
  [E.hungryThirsty, ["You're hungry and thirsty."]],
  [E.healthLow, ["Your health is dropping. Heal up."]], [E.healthCrit, ["Health critical. Heal up."]],
  [E.oxygen, ["You're low on oxygen.", "Oxygen low. Slow down."]],
  [E.crime1, ["You have a CrimeStat."]], [E.crime3, ["High CrimeStat. They're looking for you."]], [E.crime5, ["CrimeStat at maximum."]], [E.crimeFin, ["CrimeStat cleared."]],
  [E.radiation, ["Radiations."]], [E.radiationLong, ["Too much radiation. Leave the area."]],
  [E.verreFort, ["You've had too much to drink to fly."]], [E.styloFort, ["Too much in your blood. No more pens."]], [E.produitFort, ["High level. Don't fly."]], [E.overdose, ["Overdose. DetoxPen, now."]],
  [E.airMauvais, ["Air not breathable. Keep your helmet on."]],
  [E.dehorsFroid, ["Extreme cold outside."]], [E.dehorsChaud, ["Extreme heat outside."]],
  [E.corpsFroid, ["Hypothermia. Get somewhere warm."]], [E.corpsChaud, ["Hyperthermia. Get somewhere cool."]],
  // QUITTER
  [E.quitter, ["See you later.", "Shutting everything down."], ["See you later. Get some rest."]], [E.quitterSoir, ["Have a nice evening.", "Have a good evening. Shutting everything down."], ["Have a good evening. See you later."]], [E.reste, ["All right.", "Carrying on."]],
  // Quand tu lui parles
  [L.hear, ["Listening."]], [L.miss, ["Say again.", "I didn't understand."], ["I didn't understand. Can you say that again?"]],
  [L.rien, ["Order not understood. Nothing was sent."]], [L.inconnu, ["I don't know that order. Nothing was sent."]], [L.nie, ["All right. I won't touch anything."]],
  [L.retenir, ["I don't know that phrase. Do you want me to remember it?"]],
  [L.sansReponse, ["I don't know.", "I don't have the answer."]], [L.parle, ["All right."]], [L.noBrain, ["Without local AI, I can't chat."]],
  [P.HUSH, ["Going quiet."]], [P.DOUTE, ["Voice not recognized. Say again."]], [P.NO_ANSWER, ["No answer."]],
  // Départ, démarrage, vol rasant
  [DEPART.bon, ["All systems are OK."]], [DEPART.manque, ["Not yet. {x}"]], [DEPART.eteint, ["{x} Want me to start her up?"]], [DEPART.horsBord, ["You're not at the controls."]],
  [DEMARRE.lance.tout, ["Starting the systems and setting the screens."]], [DEMARRE.lance.energie, ["Starting the systems and setting the power."]], [DEMARRE.lance.rien, ["Starting the systems."]], [DEMARRE.lance.regle, ["Systems already running. Applying your setup."]],
  [DEMARRE.mien.suite, ["Applying your setup."]], [DEMARRE.mien.guide, ["Follow the banner."]], [DEMARRE.mien.deja, ["Your setup is already in place."]], [DEMARRE.mien.vide, ["No setup saved for this mode. You do that in HANGAR."]], [DEMARRE.mien.bord, ["Take the controls first."]],
  [DEMARRE.sol, ["Ground detected. Slow down?"]], [DEMARRE.fini, ["All systems are running."]],
  [RADADA.entre.aides, ["Radada. Assists off."]], [RADADA.entre.seul, ["Radada. Altitude callouts suspended."]], [RADADA.sort.aides, ["End of Radada. Assists back on."]], [RADADA.sort.seul, ["End of Radada. I'm monitoring altitude."]],
  [RAVITO.retenue, ["{x}. To leave anyway, say “{n}, make the request”."]], [RAVITO.encore, ["Still missing: {x}. I'm asking."]], [RAVITO.bon, ["Refuel done. Say “{n}, make the request”."]], [RAVITO.pasEncore, ["Still missing: {x}."]],
];
const DE = new Map(LIGNES.filter(([set]) => set).map(([set, l, poli]) => [set, [l, poli || l]]));
if (DE.size !== LIGNES.length) console.warn("[iris] a situation is missing its wary lines");

// Ses phrases pour cette situation, ou null. poli : elle commence à te parler
export const sobre = (set, poli = false) => (DE.has(set) ? DE.get(set)[poli ? 1 : 0] : null);
export const DIVERS = {
  parti: ["You're leaving {x}."], mains: ["You have nothing on you."], // avant de décoller
  revoila: ["I'm here."], voix: ["Voice restored."], rappel: ["Before we leave: {x}."],
  fait: ["It's done.", "Done."], reponse: ["All right.", "Noted.", "Copy."], excuse: ["All right.", "It's nothing."], fete: ["Happy birthday."], voeu: ["Thank you. You too."], cousine: ["I don't know who you mean."], reproche: ["Give me the order again."],
  salut: ["Hello, everyone."], salutA: ["Hello, {x}."], refus: ["The game won't allow it.", "Not possible right now."],
};
// Polie, sans plus : les seules questions qu'elle pose à ce moment-là, mot pour mot celles de data/persona.js, data/yesno.js et data/iris-chaines.js
export const QUESTIONS = new Set([
  "Have you taken a break in the last little while?", "Did you have a good day?", "Are you working tomorrow?", "Did you check your fuel before leaving?", "Are you sure about your flight plan?",
  "Do you prefer flying at night?", "Have you ever lost an entire cargo?", "Do you trust the station controllers?", "Do you prefer combat to harvesting?", "Did you remember to repair the ship after the last fight?",
  "Do you always check your shields before a fight?", "Do you like long quantum trips?", "Would you say you're a careful pilot?", "Do you prefer planets to stations?", "Have you ever visited Pyro?", "Do you have a favorite ship in your hangar?",
  "Do you often fly decoupled?", "Do you use the speed limiter in cities?", "Do you use precision mode to land?", "Do you always run your checklist before takeoff?", "Do you prefer flying with a joystick?", "Do you use your decoys against missiles?",
  "Do you always carry a medkit?", "Do you watch your oxygen when you go outside?", "Do you refine your ore rather than sell it raw?", "Do you check prices before you sell?", "Do you secure your cargo properly before takeoff?",
  "Do you look after your reputation with the factions?", "Do you prefer legal missions?", "Do you run rescue missions?", "Would you rather land at a station than in a city?", "Do you often play with friends?", "Are you part of an organization?",
  "Do you prefer Hurston to microTech?", "Do you prefer Crusader to ArcCorp?", "Do you always lock your ship?", "Have you ever visited Grim HEX?", "Have you ever gone through a jump point?", "Are you planning to play long tonight?", "Have you planned a break this evening?",
  "Do you refuel at every stop?", "Do you check your hull after every fight?", "Do you always carry spare ammo?", "Do you prefer short missions?", "Do you tidy your cargo hold after every delivery?", "Do you always keep your ship ready to go?",
]);
// Sa première blague, le jour où elle commence à te faire confiance. Une seule fois
export const PREMIERE = ["By the way. What's the difference between you and an autopilot? The autopilot reads the alerts."];
export const toutes = () => [...new Set([...BONJOUR, ...LIGNES.flatMap(([, l, poli]) => [...l, ...(poli || [])]), ...Object.values(DIVERS).flat(), ...PREMIERE])];
