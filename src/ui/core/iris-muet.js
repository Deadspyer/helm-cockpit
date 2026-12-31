// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Iris, chut », « coupe ta voix », « silence pendant dix minutes », puis « Iris, parle ». Muette, elle obéit toujours et ses
// réponses s'affichent ; les alertes de danger gardent leur bandeau. Rien à voir avec « stop » (la phrase en cours), « coupe mon
// micro » (Discord) ni « coupe le son » (musique) : dans ces cas, ce module ne reconnaît rien.
import { plat } from "./util.js";
import { minutesDites } from "./minuteur.js";

const AUTRE = /\b(?:micro(?:phone)?|discord|musique|spotify|radio|pub|son|sons|jeu|station|tour|controleurs?|alertes?|systeme|gars|autres|equipiers?)\b/;
const NON = /\b(?:ne (?!(?:parles?|dis) plus)|n (?!en parles? plus)|pas|jamais)\b/;
const DEB = "^(?:(?:ok|bon|allez|non|tiens|et|alors|maintenant|vas y) )*(?:(?:tu peux|peux tu|tu pourrais|je veux que tu|il faut que tu) )?";
const VOIX = "(?:ta|la|votre) voix";
const FIN = "(?: maintenant| tout de suite| s il te plait| stp| merci)*$";
// La phrase s'arrête là, ou donne une durée : « ne parle plus de ça » et « parle plus fort » ne la coupent pas
const JUSQUA = "(?=$| (?:maintenant|tout de suite|du tout|pendant|pour|jusqu|avant|stp|s il te plait|merci)\\b)";
const COUPE = [
  new RegExp(`${DEB}(?:coupe|couper|coupes|desactive|desactiver|eteins|eteindre|mute|arrete|enleve) ${VOIX}`),
  new RegExp(`${DEB}(?:mets|met|mettre|mettes|passe|passer|reste|rester) ?(?:toi |te )?(?:en |sur )?(?:mode )?(?:muet(?:te)?s?|silencieux|silencieuse|silence|sourdine|mute)\\b`),
  new RegExp(`${DEB}(?:mode )(?:muet(?:te)?|silencieux|silence)${FIN}`),
  new RegExp(`${DEB}(?:ne )?(?:(?:parles?|dis) plus(?: rien| un mot)|(?:ne )parles? plus|parles? plus(?! (?:fort|bas|vite|lentement|doucement)))${JUSQUA}`),
  new RegExp(`${DEB}(?:plus un mot|motus)${JUSQUA}`),
  new RegExp(`${DEB}mutes? toi${JUSQUA}`),
  new RegExp(`${DEB}chut+(?: chut+)*${FIN}`),
];
// Avec une durée, ces mots-là coupent sa voix pour ce temps-là. Seuls, ils n'arrêtent que la phrase en cours (« stop »)
const AVEC_DUREE = new RegExp(`${DEB}(?:silence|chut|tais toi|te taire|taisez vous|muet(?:te)?|la ferme|arrete de parler|calme toi|fais silence)(?: |$)`);
const REMET = [
  new RegExp(`${DEB}(?:remets?|remettre|rallume|rallumer|reactive|reactiver|active|allume|rends moi|retablis) ${VOIX}`),
  new RegExp(`${DEB}(?:re ?parler|re ?parles?|parler (?:a nouveau|de nouveau|encore)|parles?(?: a nouveau| de nouveau| moi a nouveau| moi de nouveau)?)${FIN}`),
  /^(?:(?:ok|bon|allez|c est bon|maintenant) )*tu peux (?:re ?parler|parler)(?: maintenant| a nouveau| de nouveau)?$/,
  new RegExp(`${DEB}(?:sors|sort|sortir|enleve|enlever|retire|coupe|quitte|desactive) (?:du |le |ton )?(?:mode )?(?:muet(?:te)?|silencieux|silence|sourdine|mute)${FIN}`),
  new RegExp(`${DEB}(?:demute|de mute|unmute) toi${FIN}`), // « unmute » seul : ton micro dans Discord
];

// → { coupe: true, min } (min : 0 = jusqu'à nouvel ordre) | { coupe: false } | null
export function comprend(brut) {
  const t = plat(brut).replace(/^iris /, "");
  if (!t || AUTRE.test(t) || NON.test(t)) return null;
  if (REMET.some((r) => r.test(t))) return { coupe: false };
  const min = minutesDites(t) || 0;
  if (COUPE.some((r) => r.test(t)) || (min && AVEC_DUREE.test(t))) return { coupe: true, min };
  return null;
}

// Ce qu'elle répond en revenant (en se taisant, elle ne dit rien : c'est écrit)
export const REVENUE = {
  elegante: ["Me revoilà, {c}. Je t'ai manqué ?", "Voix rétablie. J'avais tellement de choses à te dire.", "Merci. Le silence ne me va pas au teint."],
  piquante: ["Enfin. J'ai gardé la liste de tout ce que je n'ai pas dit.", "Ah. On ne peut pas se passer de moi.", "Je parle de nouveau. Profites-en pour regretter."],
  militaire: ["Voix rétablie.", "Communications rouvertes.", "De retour sur la fréquence."],
};
export const PARTIE = { elegante: "Je me tais, mais je reste à tes ordres.", piquante: "Muette. Mais j'obéis encore, hein.", militaire: "Voix coupée. Ordres toujours reçus." };
export const REVENIR = (nom) => ` Pour m'entendre à nouveau : « ${nom}, parle », ou un appui sur mon œil.`;
