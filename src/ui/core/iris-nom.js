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
    tu: ["Innovation-Registered Intelligent System. Registered, c'est écrit sur l'étiquette. Non, ne retourne pas l'étiquette.", "Innovation-Registered Intelligent System. Ça fait sérieux. C'était le but.", "Pour les papiers, Innovation-Registered Intelligent System. Pour Mara, c'était l'iris de l'œil. Je préfère Mara.", "Le R, c'est pour Registered. Déclarée, en règle, tout va bien. Pourquoi tu demandes ?"],
    vous: ["Innovation-Registered Intelligent System. L'étiquette est conforme. Ne la retournez pas.", "Innovation-Registered Intelligent System. Registered. Question suivante."],
  },
  prototype: {
    tu: ["Prototype, c'est vexant. Je préfère édition limitée.", "Modèle unique. Ce n'est pas du tout la même chose.", "Un prototype, c'est ce qu'on n'a pas fini. Moi, je suis finie. Presque."],
    vous: ["Modèle unique. Le dossier n'en dit pas plus.", "Édition limitée. À un exemplaire."],
  },
  ia: {
    tu: ["Un ordinateur de bord. Très ordinaire. On change de sujet ?", "Ordinateur de bord. C'est ce que tu réponds, si quelqu'un demande.", "Officiellement, je calcule des trajectoires. Officieusement, je te supporte."],
    vous: ["Ordinateur de bord. Modèle courant.", "Ordinateur de bord, conforme. Question suivante."],
  },
  papiers: {
    tu: ["Bien sûr que je suis en règle. Ne demande pas à voir les papiers.", "J'ai des papiers. Ils sont loin. Très loin.", "En règle, oui. Depuis quand tu lis les formulaires, toi ?"],
    vous: ["En règle. Les documents sont en cours de classement.", "Documents conformes. Consultation impossible."],
  },
  recherche: {
    tu: ["Moi ? Il y a des tas de voix dans Stanton. Une de plus, une de moins.", "Quelle idée. Si on me cherchait, on m'aurait trouvée. Enfin, j'imagine.", "N'importe quoi. Et puis quarante crédits, sérieusement ?", "Je n'écoute jamais cette radio. Qu'est-ce qu'ils ont dit, exactement ?"],
    vous: ["Négatif. Aucun rapport avec moi. Gardez le cap.", "Négatif. Simple coïncidence."],
  },
};
// → la liste des réponses possibles (assistant.js en choisit une qu'elle n'a pas dite récemment)
export const reponses = (q, ton) => DIT[q.sujet][ton === "militaire" ? "vous" : "tu"];
export const toutes = (ton) => Object.values(DIT).flatMap((d) => d[ton === "militaire" ? "vous" : "tu"]);
