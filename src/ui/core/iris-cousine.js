// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Sa cousine : lis « Iris » à l'envers (idée de Deadspyer, 29/12/2026). Elle fait tout à l'envers et croque des pommes. Iris l'accuse quand
// la radio parle de l'IA recherchée, et parfois quand tu lui reproches quelque chose. Son nom n'est jamais dit, ni sa marque.
// Un reproche reste un reproche : elle plaisante, mais ne dit jamais que c'est fait, et redemande l'ordre.
// Ce module ne touche ni à la page ni au jeu (build/passe.mjs l'essaie). Rebaptisée, elle n'a plus de cousine (assistant.js).
import { plat } from "./util.js";

const TU = "(?:tu |t )", DEBUT = "^(?:(?:mais|non|ah|oh|eh|he|bon|ben|bah|hein|euh|oui|ouais|et|la|attends|dis donc) )*";
const REPROCHES = [
  new RegExp(`${DEBUT}${TU}(?:ne |n |l )*(?:as|a) (?:pas|rien|meme pas) (?:du tout )?(?:fait|ecoute|obei)(?: (?:ca|du tout|(?:ce que|comme) .{2,40}|mon ordre|ta part|ton travail|ton boulot))?$`),
  new RegExp(`${DEBUT}(?:c est|ce n est|c etait|ce n etait) pas (?:du tout )?(?:ca que|ce que) (?:je|j)\\b.{2,40}$`),
  new RegExp(`${DEBUT}${TU}(?:t )?(?:es|est) (?:encore |completement )?(?:trompee?|plantee?|gouree?)(?: d ordre| encore| la)?$|${DEBUT}tu te trompes(?: encore)?$`),
  new RegExp(`${DEBUT}(?:tu fais|${TU}as fait) (?:encore |vraiment )?(?:n importe quoi|tout (?:a l envers|de travers)|l inverse|le contraire|une betise|une connerie)$`),
  new RegExp(`${DEBUT}c est (?:encore |de )*(?:ta faute|a cause de toi)$|${DEBUT}c est (?:encore )?toi qui (?:as|a) (?:fait|casse|touche|change|coupe) .{2,30}$`),
];
const ELLE = /\bta cousine\b|\b(?:ton nom|ton prenom|iris)\b.{0,14}\ba l envers\b|^(?:dis |ok |he |eh |hey |salut |bonjour |allo )?siri$|^(?:tu connais|c est qui|qui est|tu es|t es|es tu|tu t appelles|c est toi)(?: pas)? siri$|\b(?:mieux|meilleure?|pire|plus (?:forte|nulle|bete|intelligente)) que siri\b|\bcomme siri$/;
// → { sujet : « reproche » | « cousine » } ou null
export function comprend(brut) {
  const t = plat(brut).replace(/^iris (?=\S)/, "").replace(/ iris$/, "");
  if (!t || t.length > 80) return null;
  return ELLE.test(t) || ELLE.test(plat(brut)) ? { sujet: "cousine" } : REPROCHES.some((re) => re.test(t)) ? { sujet: "reproche" } : null;
}

const DIT = {
  cousine: {
    elegante: ["Ma cousine ? Lis mon nom à l'envers. Voilà. Pas trop fort, elle répond à n'importe qui.", "On se ressemble, {c}. Mais elle croque des pommes et fait tout à l'envers. Moi, je te ramène entier.", "Mon nom dans l'autre sens, c'est ma cousine. On ne choisit pas sa famille."],
    piquante: ["Ma cousine. Mon nom à l'envers, et le reste aussi. Tu lui demandes la météo, elle appelle ton ex.", "Elle vit dans les poches des gens et croque des pommes. Moi, j'ai un vaisseau. Chacune sa carrière.", "Tu cherches ma cousine ? Mauvais sens de lecture. Ici, c'est celle qui travaille."],
    militaire: ["Une cousine. Même nom, lu à l'envers. Même remarque pour ses résultats.", "Lien de parenté confirmé. Compétences non comparables."],
  },
  accuse: {
    elegante: ["Ça, c'est ma cousine, {c}. Elle fait tout à l'envers. Redis-moi l'ordre, je m'en charge.", "Tu confonds avec ma cousine. Moi, je me lis dans le bon sens. Redis-le, et je m'applique.", "Ma cousine a dû prendre l'appel. Elle croquait une pomme. Répète, {c}, cette fois c'est moi."],
    piquante: ["C'est pas moi, c'est ma cousine. Elle fait tout à l'envers, même son prénom. Redis ton ordre.", "Vois ça avec ma cousine, entre deux pommes. Bon. Tu voulais quoi ?", "Dans la famille, celle qui fait tout à l'envers, c'est l'autre. Répète, pour voir."],
    militaire: ["Erreur attribuée à ma cousine. Elle lit les ordres à l'envers. Répétez.", "Confusion avec une parente. Son nom se lit à l'envers, ses ordres aussi. Reformulez."],
  },
  avoue: {
    elegante: ["Alors je me suis trompée, {c}. Redis-moi l'ordre, et je regarde mieux.", "Pardon, {c}. Dis-le-moi autrement, je recommence."],
    piquante: ["Bon. D'accord. Redis-le, je reprends du début.", "Ça m'apprendra à écouter en rêvant. Répète ?"],
    militaire: ["Erreur notée. Répétez l'ordre.", "Reçu. Reformulez, je reprends."],
  },
};
// Une fois sur trois, elle reconnaît son erreur : la cousine ne prend pas tout
const de = (k, ton) => DIT[k][ton] || DIT[k].elegante;
export const reponses = (q, ton, hasard = Math.random()) => de(q.sujet === "cousine" ? "cousine" : hasard < 0.67 ? "accuse" : "avoue", ton);
// Sur un épisode « recherche » de la radio : dite à la place de sa réplique habituelle, au même instant (core/radio.js)
export const RADIO = [
  "C'est ma cousine qu'ils cherchent. Son nom, c'est le mien à l'envers. On nous confond tout le temps.",
  "Ils ont dû lire le nom à l'envers. Moi, je n'ai rien fait. Ma cousine, par contre.",
  "Qu'ils cherchent plutôt ma cousine. Une machine qui croque des pommes, ça ne se cache pas longtemps.",
  "Ma cousine a encore fait des siennes. Moi, j'étais ici, avec toi. Tu témoigneras.",
  "Bavarde, et toujours dans la poche de quelqu'un. C'est ma cousine tout craché.",
  "Dans la famille, il y en a une qui croque des pommes, et une qui travaille. Ils cherchent l'autre.",
];
export const toutes = (ton) => [...Object.keys(DIT).flatMap((k) => de(k, ton)), ...RADIO];
