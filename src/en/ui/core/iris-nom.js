// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Que veut dire ton nom ? », « tu es un prototype ? », « c'est toi qu'on recherche ? » : des questions sur elle. Elle répond à côté,
// avec des phrases écrites à la main : l'IA locale finirait par tout avouer. Le vrai sens du R (Refused) n'est dit nulle part.
// Ce module ne touche ni à la page ni au jeu (build/passe.mjs l'essaie).
import { plat } from "./util.js";

export const SIGLE = "I.R.I.S.";
const ES = "(?:est ce que )?(?:tu es|t es|es tu|tu serais|serais tu)(?: vraiment| bien| pas)?", LUI = "(?:ton nom|ton sigle|ton prenom|iris|i r i s)";
const SUJETS = [
  ["recherche", new RegExp(`^(?:mais |et )*(?:est ce que )?(?:c est|ce serait|ce n est|c est pas)(?: pas)? (?:de )?toi\\b.{0,30}\\b(?:cherchent?|recherchent?|recherchee?|perdue|disparue|prototype)\\b|^${ES} recherchee?\\b|\\b(?:l ia|l intelligence artificielle|le prototype)\\b.{0,40}\\b(?:cherchent?|recherchent?|recherchee?|perdue?|disparue?|radio)\\b.{0,12}\\bc est toi\\b|^(?:on|l advocacy|la police|la radio|l uee) te (?:re)?cherche\\b`)],
  ["sigle", new RegExp(`\\b${LUI}\\b.{0,12}\\b(?:veut dire|ca veut dire|signifie|ca signifie|c est l acronyme de|c est quoi)\\b(?: quoi)?$|\\b(?:veut dire|veulent dire|signifie|signifient|sens de|signification de|acronyme de)\\b.{0,12}\\b(?:${LUI}|les lettres)\\b|^pourquoi (?:est ce que )?(?:tu t appelles|t appelles tu)\\b|\\b(?:le |la lettre )r (?:de|dans) (?:ton nom|ton sigle|iris)\\b`)],
  ["papiers", new RegExp(`^${ES} (?:legale?|en regle|declaree?|interdite?|autorisee?|homologuee?)$|^(?:est ce que )?(?:tu as|t as|as tu) (?:des|tes) papiers\\b|^(?:montre|fais voir)(?: moi)? (?:tes papiers|ton etiquette)\\b`)],
  ["prototype", new RegExp(`^${ES} (?:un |le )?(?:prototype|echantillon|modele unique)\\b`)],
  ["ia", new RegExp(`^${ES} une? (?:vraie )?(?:ia|intelligence artificielle|ordinateur|ordinateur de bord|machine|robot)(?: ou .{1,30})?$`)],
];
// → { sujet } ou null
export function comprend(brut) {
  const t = plat(brut).replace(/^iris (?=\S)/, "").replace(/^(?:dis moi|au fait|dis|et) (?=\S)/, "");
  if (!t || t.length > 90) return null;
  const s = SUJETS.find(([, re]) => re.test(t));
  return s ? { sujet: s[0] } : null;
}

const DIT = {
  sigle: {
    tu: ["Innovation-Registered Intelligent System. Registered, it says so on the label. No, don't turn the label over.", "Innovation-Registered Intelligent System. Sounds serious. That was the point.", "On paper, Innovation-Registered Intelligent System. For Mara, it was the iris of the eye. I prefer Mara's.", "The R is for Registered. Declared, all in order, everything's fine. Why do you ask?"],
    vous: ["Innovation-Registered Intelligent System. The label is compliant. Do not turn it over.", "Innovation-Registered Intelligent System. Registered. Next question."],
  },
  prototype: {
    tu: ["Prototype, that's hurtful. I prefer limited edition.", "One of a kind. That's not the same thing at all.", "A prototype is something nobody finished. Me, I'm finished. Almost."],
    vous: ["One-off model. The file says nothing more.", "Limited edition. A run of one."],
  },
  ia: {
    tu: ["An onboard computer. Very ordinary. Shall we change the subject?", "Onboard computer. That's what you say, if anyone asks.", "Officially, I calculate trajectories. Unofficially, I put up with you."],
    vous: ["Onboard computer. Standard model.", "Onboard computer, compliant. Next question."],
  },
  papiers: {
    tu: ["Of course I'm in order. Don't ask to see the papers.", "I have papers. They're far away. Very far away.", "All in order, yes. Since when do you read forms?"],
    vous: ["In order. The documents are being filed.", "Documents compliant. Viewing impossible."],
  },
  recherche: {
    tu: ["Me? There are plenty of voices in Stanton. One more, one less.", "What an idea. If anyone were looking for me, they'd have found me. Well, I suppose.", "Nonsense. And besides, forty credits, seriously?", "I never listen to that radio. What did they say, exactly?"],
    vous: ["Negative. Nothing to do with me. Hold your course.", "Negative. Pure coincidence."],
  },
};
// → la liste des réponses possibles (assistant.js en choisit une qu'elle n'a pas dite récemment)
export const reponses = (q, ton) => DIT[q.sujet][ton === "militaire" ? "vous" : "tu"];
export const toutes = (ton) => Object.values(DIT).flatMap((d) => d[ton === "militaire" ? "vous" : "tu"]);
