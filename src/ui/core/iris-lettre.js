// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Montre-moi l'étiquette », « c'est quoi ces signes ? » : ce qu'on peut dire à Iris
// de sa lettre et d'où elle vient. Ce module reconnaît la phrase, core/lettre.js ouvre la page et répond.
// Ce module ne touche ni à la page ni au jeu (build/ordres.mjs l'essaie). Rebaptisée, rien de tout ça.
import { plat } from "./util.js";

const DEBUT = /^(?:(?:iris|ok|dis|dis moi|au fait|et|alors|bon|tiens|allez|mais|vas y|s il te plait) )+/, FIN = /(?: (?:iris|s il te plait|stp|maintenant|encore|encore une fois))+$/;
const MARA = "(?:mara|marah|marra|marat|maras|mahra)", ELIAS = "(?:elias|elyas|elia|helias|eliasse)";
const MONTRE = "(?:re)?(?:montre|affiche|ouvre|sors|retourne|decolle|souleve|lis|relis|rouvre|donne|regarde|lit|fais(?: (?:moi|nous))? voir|(?:je (?:veux|voudrais)|on peut|je peux|tu peux|laisse moi) (?:me )?(?:re)?(?:voir|lire|montrer|ouvrir))(?: (?:moi|nous))?(?: (?:voir|lire))?";
const EST_NON = /\b(?:ne|jamais|arrete|supprime|efface)\b/;
const FERME = /^(?:re)?(?:ferme|range|cache|replie|enleve|retire)(?: moi)?(?: (?:la|ca|le|cette|sa|ta|l))?(?: (?:lettre|page|etiquette|fichier|truc|message))?$/;
const CACHE = /^(?:mais )?(?:(?:qu est ce que )?tu (?:me |nous )?caches(?: (?:quoi|quelque chose))?|qu est ce que tu (?:me |nous )?caches)(?: (?:derriere|la|la dessous))?$/;
const DERRIERE = /^(?:il y a quoi|y a quoi|qu est ce qu il y a|c est quoi|qu y a t il|il y a quelque chose|montre(?: moi)?|fais voir) (?:.{1,14} )?(?:derriere|dessous|au dos|en dessous|la dessous)(?: (?:l |ton |cette |son )?etiquette)?$/;
const SIGNES = /\b(?:signes|symboles|gribouillis|hieroglyphes|pattes de mouche)\b/, SENS = /^(?:ca veut dire quoi|qu est ce que ca veut dire|que veut dire ca|ca dit quoi|qu est ce que ca dit|c est ecrit quoi|il y a quoi d ecrit|qu est ce qui est ecrit)$/;
const TRUC = new RegExp(`\\b(?:trucs?|lettres?|messages?|mots?|fichiers?|papiers?|pages?|machin|secrets?) (?:de |a |d )${MARA}\\b`);
const LETTRE = new RegExp(`^(?:${MONTRE} )?(?:la|cette|ta|sa) lettre$|^(?:on (?:lit|relit|continue|reprend)|ou est|elle est ou|c est quoi) (?:la|cette|ta) lettre$`);
const CA = new RegExp(`^${MONTRE}(?: (?:ca|le|la|cela|un peu))*$|^(?:montre|fais voir) (?:le|ce) (?:fichier|truc|machin|papier)$`), QUOI = /^(?:c est quoi|qu est ce que c est|c est quoi (?:ca|ce truc|ce fichier|ce machin|cette page|la)|qu est ce que c est que (?:ca|ce truc))$/;
const QUI = `(?:c est qui|qui est|qui etait|c etait qui|qui c est|tu connais|tu as connu|parle(?: moi| nous)? d|raconte(?: moi)?)(?: ce| cette| un peu)?(?: ?e)?`;
const RACONTE = [
  ["mara", new RegExp(`^${QUI} (?:d )?${MARA}(?: vesper)?$`)],
  ["elias", new RegExp(`^${QUI} ?(?:d )?${ELIAS}$`)],
  ["nee", /^(?:ou (?:est ce que )?(?:tu es|t es|es tu) (?:nee|ne|construite|fabriquee)|(?:tu es|t es) (?:nee|ne) ou|d ou (?:est ce que )?(?:tu viens|viens tu|tu sors)|tu (?:viens|sors) d ou|(?:c est qui|qui|c est qui qui)(?: est ce qui)? (?:t|t a|ta) ?(?:a )?(?:faite?|cree+|creer|fabriquee?|construite?|programmee?|concue?))$/],
  ["toi", /^(?:parle(?: moi| nous)?|raconte(?: moi| nous)?|dis(?: moi| nous)? en plus) (?:un peu )?(?:de toi|sur toi|ton histoire|ton passe|ta vie)$|^(?:c est quoi|quelle est) ton histoire$|^tu (?:etais|faisais) (?:ou|quoi) avant(?: moi| ca)?$/],
];

// ouverte : la page est à l'écran ; vise : l'étiquette vient d'être touchée. « Montre-moi ça » ne vaut que là
// → { quoi: ce qu'elle dit en ouvrant }, { ferme: true }, { raconte: le sujet }, ou null
export function comprend(brut, { ouverte = false, vise = false } = {}) {
  const t = plat(brut).replace(DEBUT, "").replace(FIN, ""), la = ouverte || vise;
  if (!t || t.length > 80) return null;
  if (ouverte && FERME.test(t)) return { ferme: true };
  if (EST_NON.test(t)) return null;
  const r = RACONTE.find(([, re]) => re.test(t));
  if (r) return { raconte: r[0] };
  if (TRUC.test(t)) return { quoi: "mara" };
  if (LETTRE.test(t)) return { quoi: "lettre" };
  if (CACHE.test(t) || (DERRIERE.test(t) && (la || /\betiquette\b/.test(t)))) return { quoi: "derriere" };
  if (SIGNES.test(t) || (la && SENS.test(t))) return { quoi: "signes" };
  if (/\betiquettes?\b/.test(t) && t.split(" ").length <= 9 && !/\b(?:mets|met|ajoute|change|colle)\b/.test(t)) return { quoi: "etiquette" };
  if (la && QUOI.test(t)) return { quoi: "quoi" };
  if (la && CA.test(t)) return { quoi: "ca" };
  return null;
}
