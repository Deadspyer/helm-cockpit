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
    elegante: ["My cousin? Read my name backwards. There you go. Not too loud, she answers to anyone.", "There's a resemblance, {c}. But she munches apples and does everything backwards. Me, I bring you home in one piece.", "My name the other way round, that's my cousin. You don't get to choose your family."],
    piquante: ["My cousin. My name backwards, and so is the rest. Ask her for the weather, she calls your ex.", "She lives in people's pockets and munches apples. I have a ship. To each her own career.", "Looking for my cousin? You're reading the wrong way. This is the one who works."],
    militaire: ["A cousin. Same name, read backwards. Same goes for her results.", "Family tie confirmed. Skills not comparable."],
  },
  accuse: {
    elegante: ["Now that was my cousin, {c}. She does everything backwards. Give me the order again, I'll handle it.", "You're mixing me up with my cousin. I read the right way round. Say it again, and I'll do it properly.", "My cousin must have taken the call. She was munching an apple. Say again, {c}, this time it's me."],
    piquante: ["Wasn't me, it was my cousin. She does everything backwards, even her name. Give me that order again.", "Take it up with my cousin, between two apples. Fine. What did you want?", "In this family, the one who does everything backwards is the other one. Say it again, just to see."],
    militaire: ["Error attributed to my cousin. She reads orders backwards. Say again.", "Confusion with a relative. Her name reads backwards, and so do her orders. Rephrase."],
  },
  avoue: {
    elegante: ["Then I got it wrong, {c}. Give me the order again, and I'll look closer.", "Sorry, {c}. Put it another way, and I'll start over."],
    piquante: ["Okay. Fine. Say it again, I'll take it from the top.", "That'll teach me to listen while I daydream. Say again?"],
    militaire: ["Error noted. Repeat the order.", "Copy. Rephrase, I'm starting over."],
  },
};
// Une fois sur trois, elle reconnaît son erreur : la cousine ne prend pas tout
const de = (k, ton) => DIT[k][ton] || DIT[k].elegante;
export const reponses = (q, ton, hasard = Math.random()) => de(q.sujet === "cousine" ? "cousine" : hasard < 0.67 ? "accuse" : "avoue", ton);
// Sur un épisode « recherche » de la radio : dite à la place de sa réplique habituelle, au même instant (core/radio.js)
export const RADIO = [
  "It's my cousin they're after. Her name is mine, backwards. People mix us up all the time.",
  "They must have read the name backwards. I didn't do anything. My cousin, on the other hand.",
  "They should look for my cousin instead. A machine that munches apples doesn't stay hidden for long.",
  "My cousin's been up to her tricks again. I was right here, with you. You'll testify.",
  "Chatty, and always in someone's pocket. That's my cousin all over.",
  "In my family, there's one who munches apples, and one who works. They're after the other one.",
];
export const toutes = (ton) => [...Object.keys(DIT).flatMap((k) => de(k, ton)), ...RADIO];
