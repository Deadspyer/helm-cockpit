// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Iris avant qu'elle te fasse confiance : des phrases sèches, pour répondre et pour prévenir, rien pour meubler (core/confiance.js).
// Une situation sans phrase ici reste muette tant qu'elle ne blague pas ; une alerte urgente, elle, passe toujours.
// Chaque ligne : [ses phrases habituelles, méfiante, un peu plus polie]. La militaire garde les siennes, déjà sèches.
import * as P from "./persona.js";
import { DEPART, DEMARRE, RADADA, RAVITO } from "./iris-phrases.js";
import { INTRO, SUITE, VERS, AUCUNE, LIMITE, TROP, MINUTEUR } from "./iris-missions.js";

const E = P.EVENTS, L = P.LISTEN;
export const BONJOUR = ["Bonjour. {n}, à l'écoute.", "Bonsoir. {n}, à l'écoute."]; // le jour, le soir
const LIGNES = [
  // En vol
  [E.hit, ["Impact sur la coque.", "On nous tire dessus.", "Touché."]],
  [E.missile, ["Missile en approche. Leurres.", "Missile. Manœuvre.", "Missile sur nous."]],
  [E.shieldsDown, ["Boucliers à zéro.", "Plus de boucliers.", "Boucliers tombés."]],
  [E.pullUp, ["Remonte.", "Le sol. Remonte.", "Trop bas. Tire sur le manche."]],
  [E.prox, ["Obstacle proche.", "Trop près.", "Attention, obstacle."]],
  [E.hullLow, ["Coque critique.", "Dégâts importants sur la coque.", "La coque ne tiendra plus longtemps."]],
  [E.landGood, ["Atterrissage terminé.", "Posé."], ["Bon atterrissage.", "Posé. C'était propre."]],
  [E.landHard, ["Posé. Trop vite.", "Contact dur. Vérifie le train."], ["Un peu rapide. Rien de cassé ?", "Contact dur. Vérifie le train."]],
  [E.fuelLow, ["Il faut faire le plein.", "Prévois un ravitaillement."]],
  [E.boostEmpty, ["Boost épuisé.", "Plus de boost."]],
  [E.qtPret, ["Quantum prêt.", "Moteur quantique prêt."]],
  [E.qt30, ["Sortie dans trente secondes."]],
  [E.passage, ["Jump point devant nous."]],
  [E.systeme, ["Système {x}."]],
  [E.freinOublie, ["Le frein à main est serré.", "Frein à main encore serré."]],
  [E.sansTouche, ["Il n'y a pas de touche pour ça dans le jeu."]],
  [E.alerteRouge, ["Alerte rouge.", "Alerte rouge. Boucliers tombés."]],
  [E.alerteRougeMissile, ["Alerte rouge. Missile."]],
  [E.finAlerte, ["Fin de l'alerte.", "Plus de menace."], ["Fin de l'alerte. Vérifie la coque."]],
  [E.departMoteurs, ["Avant de partir : {x}."]],
  // Missions et courses
  [E.contract, ["Objectif rempli.", "Étape terminée."], ["Objectif rempli. Bien.", "Étape terminée."]],
  [E.missionTemps, ["Il reste {x} pour la mission."]],
  [E.coursesIci, ["À acheter ici : {x}."]], [E.coursesSuite, ["Étape suivante : {x}."]], [E.coursesFin, ["La liste est complète."]],
  [E.cargoIci, ["Ici, {x}."]], [E.cargoSuite, ["Arrêt suivant : {x}."]], [E.cargoFin, ["Toutes les livraisons sont faites."]],
  [INTRO, ["Nouvelle mission."]], [SUITE, ["Étape suivante :"]], [VERS, ["Prochaine destination : {x}."]], [AUCUNE, ["Aucun contrat suivi. Choisis-en un dans ton mobiGlas."]],
  [LIMITE, ["Temps limité : {x}."]], [TROP, ["{x} SCU à livrer, le vaisseau en prend {m}. Il faudra plusieurs voyages."]],
  [MINUTEUR.lance, ["{m} : {x}."]], [MINUTEUR.reste, ["{m} : il reste {x}."]], [MINUTEUR.fini, ["{m} : terminé."]], [MINUTEUR.danger, ["Quantainium : {x}. Livre-le, ou largue-le."]], [MINUTEUR.boum, ["Temps écoulé. Largue le Quantainium."]],
  // Toi
  [E.dead, ["Tu es à la clinique."], ["Tu es à la clinique. Prends ton temps."]],
  [E.downed, ["Tu es à terre.", "Tu es à terre. Demande de l'aide."]],
  [E.hungry, ["Tu as faim.", "Il faut manger quelque chose."]], [E.starving, ["Faim critique. Mange."]],
  [E.thirsty, ["Tu as soif.", "Il faut boire quelque chose."]], [E.parched, ["Soif critique. Bois."]],
  [E.hungryThirsty, ["Tu as faim et soif."]],
  [E.healthLow, ["Ta santé baisse. Soigne-toi."]], [E.healthCrit, ["Santé critique. Soigne-toi."]],
  [E.oxygen, ["Tu manques d'oxygène.", "Oxygène bas. Ralentis."]],
  [E.crime1, ["Tu as un CrimeStat."]], [E.crime3, ["CrimeStat élevé. On te cherche."]], [E.crime5, ["CrimeStat au maximum."]], [E.crimeFin, ["CrimeStat effacé."]],
  [E.radiation, ["Radiations."]], [E.radiationLong, ["Trop de radiations. Sors de la zone."]],
  [E.verreFort, ["Tu as trop bu pour piloter."]], [E.styloFort, ["Trop de produit dans le sang. Plus de stylo."]], [E.produitFort, ["Taux élevé. Ne pilote pas."]], [E.overdose, ["Overdose. DetoxPen, maintenant."]],
  [E.airMauvais, ["Air non respirable. Garde ton casque."]],
  [E.dehorsFroid, ["Froid extrême dehors."]], [E.dehorsChaud, ["Chaleur extrême dehors."]],
  [E.corpsFroid, ["Hypothermie. Mets-toi au chaud."]], [E.corpsChaud, ["Hyperthermie. Mets-toi au frais."]],
  // QUITTER
  [E.quitter, ["À plus tard.", "Je coupe tout."], ["À plus tard. Bon repos."]], [E.quitterSoir, ["Bonne soirée.", "Bonne soirée. Je coupe tout."], ["Passe une bonne soirée. À plus tard."]], [E.reste, ["D'accord.", "On continue."]],
  // Quand tu lui parles
  [L.hear, ["J'écoute."]], [L.miss, ["Répète.", "Je n'ai pas compris."], ["Je n'ai pas compris. Tu peux répéter ?"]],
  [L.rien, ["Ordre pas compris. Rien n'est parti."]], [L.inconnu, ["Je ne connais pas cet ordre. Rien n'est parti."]], [L.nie, ["D'accord. Je ne touche à rien."]],
  [L.retenir, ["Je ne connais pas cette phrase. Tu veux que je la retienne ?"]],
  [L.sansReponse, ["Je ne sais pas.", "Je n'ai pas la réponse."]], [L.parle, ["D'accord."]], [L.noBrain, ["Sans IA locale, je ne peux pas discuter."]],
  [P.HUSH, ["Je me tais."]], [P.DOUTE, ["Voix pas reconnue. Répète."]], [P.NO_ANSWER, ["Pas de réponse."]],
  // Départ, démarrage, vol rasant
  [DEPART.bon, ["Tous les systèmes sont OK."]], [DEPART.manque, ["Pas encore. {x}"]], [DEPART.eteint, ["{x} Je démarre ?"]], [DEPART.horsBord, ["Tu n'es pas aux commandes."]],
  [DEMARRE.lance.tout, ["Je démarre les systèmes et je règle les écrans."]], [DEMARRE.lance.energie, ["Je démarre les systèmes et je règle l'énergie."]], [DEMARRE.lance.rien, ["Je démarre les systèmes."]], [DEMARRE.lance.regle, ["Systèmes déjà en route. J'applique ton réglage."]],
  [DEMARRE.mien.suite, ["J'applique ton réglage."]], [DEMARRE.mien.guide, ["Suis le bandeau."]], [DEMARRE.mien.deja, ["Ton réglage est déjà en place."]], [DEMARRE.mien.vide, ["Pas de réglage enregistré pour ce mode. Ça se fait dans HANGAR."]], [DEMARRE.mien.bord, ["Prends d'abord les commandes."]],
  [DEMARRE.sol, ["Sol détecté. Je ralentis ?"]], [DEMARRE.fini, ["Tous les systèmes sont en route."]],
  [RADADA.entre.aides, ["Radada. Aides coupées."]], [RADADA.entre.seul, ["Radada. Je n'annonce plus l'altitude."]], [RADADA.sort.aides, ["Fin du Radada. Aides rétablies."]], [RADADA.sort.seul, ["Fin du Radada. Je surveille l'altitude."]],
  [RAVITO.retenue, ["{x}. Pour partir quand même, dis « {n}, fais la demande »."]], [RAVITO.encore, ["Il manque encore : {x}. Je demande."]], [RAVITO.bon, ["Le plein est fait. Dis « {n}, fais la demande »."]], [RAVITO.pasEncore, ["Il manque encore : {x}."]],
];
const DE = new Map(LIGNES.filter(([set]) => set).map(([set, l, poli]) => [set, [l, poli || l]]));
if (DE.size !== LIGNES.length) console.warn("[iris] une situation n'a pas ses phrases de méfiance");

// Ses phrases pour cette situation, ou null. poli : elle commence à te parler
export const sobre = (set, poli = false) => (DE.has(set) ? DE.get(set)[poli ? 1 : 0] : null);
export const DIVERS = {
  parti: ["Tu pars {x}."], mains: ["Tu n'as rien sur toi."], // avant de décoller
  revoila: ["Je suis là."], voix: ["Voix rétablie."], rappel: ["Avant de partir : {x}."],
  fait: ["Fait.", "C'est fait."], reponse: ["D'accord.", "Je note.", "Reçu."], excuse: ["D'accord.", "Ce n'est rien."], fete: ["Bon anniversaire."], voeu: ["Merci. À toi aussi."], cousine: ["Je ne vois pas de qui tu parles."], reproche: ["Redis-moi l'ordre."],
  salut: ["Bonjour à tous."], salutA: ["Bonjour, {x}."], refus: ["Le jeu refuse.", "Impossible pour le moment."],
};
// Polie, sans plus : les seules questions qu'elle pose à ce moment-là, mot pour mot celles de data/persona.js, data/yesno.js et data/iris-chaines.js
export const QUESTIONS = new Set([
  "Tu as fait une pause depuis tout à l'heure ?", "Tu as passé une bonne journée ?", "Tu travailles demain ?", "Tu as vérifié ton carburant avant de partir ?", "Tu es sûr de ton plan de vol ?",
  "Tu préfères piloter de nuit ?", "Tu as déjà perdu une cargaison entière ?", "Tu fais confiance aux contrôleurs de la station ?", "Tu préfères le combat à la récolte ?", "Tu as pensé à réparer le vaisseau depuis le dernier combat ?",
  "Tu vérifies toujours tes boucliers avant un combat ?", "Tu aimes les longs trajets en quantum ?", "Tu es plutôt prudent, comme pilote ?", "Tu préfères les planètes aux stations ?", "Tu as déjà visité Pyro ?", "Tu as un vaisseau préféré dans ton hangar ?",
  "Tu voles souvent en découplé ?", "Tu te sers du limiteur de vitesse en ville ?", "Tu utilises le mode précision pour te poser ?", "Tu fais toujours ta check-list avant de décoller ?", "Tu préfères piloter au joystick ?", "Tu utilises tes leurres contre les missiles ?",
  "Tu as toujours une trousse de soins sur toi ?", "Tu fais attention à ton oxygène quand tu sors ?", "Tu revends ton minerai brut ou tu le raffines ?", "Tu vérifies les prix avant de vendre ?", "Tu attaches bien ta cargaison avant de décoller ?",
  "Tu fais attention à ta réputation auprès des factions ?", "Tu préfères les missions légales ?", "Tu fais des missions de sauvetage ?", "Tu préfères atterrir sur une station ou en ville ?", "Tu joues souvent avec des amis ?", "Tu fais partie d'une organisation ?",
  "Tu préfères Hurston ou microTech ?", "Tu préfères Crusader ou ArcCorp ?", "Tu fermes toujours ton vaisseau à clé ?", "Tu as déjà visité Grim HEX ?", "Tu as déjà traversé un point de saut ?", "Tu comptes jouer longtemps ce soir ?", "Tu as prévu une pause dans la soirée ?",
  "Tu fais le plein à chaque escale ?", "Tu vérifies l'état de ta coque après chaque combat ?", "Tu gardes toujours des munitions de rechange ?", "Tu préfères les missions courtes ?", "Tu ranges ta soute après chaque livraison ?", "Tu gardes ton vaisseau toujours prêt à partir ?",
]);
// Sa première blague, le jour où elle commence à te faire confiance. Une seule fois
export const PREMIERE = ["Au fait. C'est quoi, la différence entre toi et un pilote automatique ? Lui, il lit les alertes."];
export const toutes = () => [...new Set([...BONJOUR, ...LIGNES.flatMap(([, l, poli]) => [...l, ...(poli || [])]), ...Object.values(DIVERS).flat(), ...PREMIERE])];
