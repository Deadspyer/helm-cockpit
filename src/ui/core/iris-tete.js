// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Iris, tête haute », « passe en tête haute », puis « quitte la tête haute » : son œil par-dessus le jeu (core/hud-oeil.js).
// La phrase entière doit ne dire que ça : « affiche l'approche en tête haute » parle d'autre chose, et n'est pas reconnue ici.
import { plat } from "./util.js";

const DEB = "^(?:(?:ok|bon|allez|tiens|et|alors|maintenant|vas y|hop) )*(?:(?:tu peux|peux tu|tu pourrais|je veux que tu|il faut que tu) )?(?:(?:te|t) )?";
const TETE = "tetes? (?:hautes?|hauts?|autes?|hotes?|hottes?)"; // comme Whisper l'écrit parfois
const OU = "(?:(?:de|du|d|en|sur|a|dans|la|ma|ta|le|l|mode|affichage|ton oeil) )*", FIN = "(?: maintenant| tout de suite| s il te plait| stp| merci)*$";
const VIENS = new RegExp(`${DEB}(?:(?:re)?(?:active[rsz]?|affiche[rsz]?|allume[rsz]?|mets?|mettre|passe[rsz]?|viens|vient|venir|va|montre[rsz]?|apparais|ouvre|lance)(?: (?:toi|moi))? )?${OU}${TETE}${FIN}`);
const PARS = new RegExp(`${DEB}(?:(?:coupe[rsz]?|enleve[rsz]?|retire[rsz]?|desactive[rsz]?|quitte[rsz]?|ferme[rsz]?|eteins|eteindre|arrete[rsz]?|efface[rsz]?|stoppe|sors|sort|sortir)(?: toi)?|fin|plus) ${OU}${TETE}${FIN}`);

// → "on", "off", ou null
export function comprend(brut) {
  const t = plat(brut).replace(/^iris /, "");
  return PARS.test(t) ? "off" : VIENS.test(t) ? "on" : null;
}
