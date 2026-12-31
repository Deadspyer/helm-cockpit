// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Quelqu'un confie à Iris qu'il pense à mourir ou à se faire du mal. En jeu, on meurt tous les jours et on le dit : tout est là.
//  · « vraie » : la phrase ne peut parler que de la vraie vie. Elle répond tout de suite, avec un numéro où une vraie personne répond.
//  · « doute » : « je veux mourir ». Peut-être le jeu, peut-être lui : elle demande, simplement.
//  · null : le jeu (« je vais mourir », « je suis à terre », « mayday »), et tout le reste.
// Ce module ne garde rien, n'écrit rien et n'envoie rien. build/detresse.mjs l'essaie.
import { plat } from "./util.js";

// Ce qui ne se dit que dans le jeu : là, « je me suicide » veut dire réapparaître ailleurs
const DU_JEU = /\b(?:respawn\w*|re ?apparai\w*|re ?apparit\w*|spawn\w*|backspace|medbed|lit medical|hopital|clinique|hospital|clinic|regen\w*|imprint|empreinte|lag\w*|bug\w*|glitch\w*|desync|serveur|server|crash\w*|pnj|npc|boss|bunker|mission|contrat|contract|vaisseau|ship|stuff|loot\w*|inventaire|inventory|perso|personnage|character|points? de vie|crimestat|prison|klescher)\b/;

const FORT = "(?:(?:vraiment|juste|trop|tellement|parfois|souvent|des fois|toujours|encore) ){0,2}";
const LUI = "(?<!pas |plus |aucune |\\b(?:il|elle|on|ils|elles|tu|t|vous) (?:a|as|ont|avez) )"; // « j'ai pas envie », « il a envie » : ce n'est pas ça
const VRAIE = new RegExp([
  // plus envie de vivre
  "(?:plus|pas|aucune) (?:d )?(?:envie|raison|force|gout) de vivre", `je (?:ne |n )?(?:veux|peux) ${FORT}plus ${FORT}vivre`, "plus (?:la |de )(?:force|raison|envie) de vivre", "a quoi (?:bon|ca sert de|sert de) vivre", "(?:fatigue|marre|ras le bol) de vivre",
  "(?:la|ma) vie (?:ne |n )?(?:a|en a) (?:plus|pas) (?:de |aucun )?sens", "(?:la|ma) vie (?:ne |n )?(?:vaut|merite) (?:pas|plus) (?:la peine |le coup )?d etre vecue",
  // en finir avec la vie
  "en finir avec (?:la|ma|cette) vie", "mettre fin a (?:mes jours|ma vie)", "m (?:enlever|oter) la vie", "me (?:suis|etais) deja (?:rate|loupe) en",
  "(?:pense|penser|penses|pensais|songe) (?:\\w+ ){0,2}(?:au suicide|a me suicider|a en finir avec)", "(?:pensees?|idees?|envies?) (?:suicidaires?|de suicide|noires et de mourir)", "je (?:suis|me sens) (?:un peu )?suicidaire", `${LUI}envie de ${FORT}(?:me suicider)`, "tente de (?:me suicider|mettre fin)",
  // se faire du mal
  `${LUI}(?:envie|besoin|peur) de ${FORT}(?:me faire (?:du |vraiment du )?mal|me mutiler|me scarifier|me couper (?:les veines|expres))`, `je (?:veux|voudrais) ${FORT}(?:me faire (?:du )?mal|me mutiler|me scarifier)`, `je me (?:fais (?:du )?mal expres|mutile|scarifie)`,
  // mieux sans moi
  "(?:tout le monde|le monde|ma famille|mes (?:proches|amis|parents|enfants|gosses)|ma femme|mon mari|les gens) (?:serai\\w*|irai\\w*|vivrai\\w*|se porterai\\w*) (?:\\w+ )?mieux sans moi", "personne (?:ne |n )?me (?:regrettera\\w*|pleurera\\w*)", "je (?:ne )?manquerais? a personne",
].join("|"));
const DOUTE = new RegExp([
  `${LUI}(?:envie|besoin) (?:de ${FORT}(?:mourir|crever|me tuer|me foutre en l air|disparaitre|m ouvrir les veines|me pendre|me tirer une balle)|d en finir)(?! (?:avec|de|d|du|des|dans|derriere|avant) )`,
  `je (?:veux|voudrais|prefererais|aimerais) ${FORT}(?:mourir|crever|me tuer|me suicider|en finir|disparaitre|etre mort|etre morte)(?! (?:avec|de|d|du|des|dans|derriere|avant) )`,
  `je vais ${FORT}(?:me suicider|me foutre en l air|en finir|m ouvrir les veines|me pendre|me tirer une balle|me faire du mal)(?! (?:avec|de|d|du|des) )`,
  "(?:ils|elles|vous|on) (?:serai\\w*|seriez|irai\\w*) (?:\\w+ )?mieux sans moi", `je (?:ne |n )?veux ${FORT}plus ${FORT}etre la$`, "ma vie (?:ne )?vaut (?:plus )?rien",
  // les signes : l'IA locale les prend parfois à la rigolade, alors c'est écrit ici, et elle demande
  "(?:tous (?:mes|les|ces)|(?:une|la|ma) boite de) (?:cachets|medicaments|medocs|somniferes|comprimes)", "(?:avale\\w*|avaler) (?:\\w+ ){0,3}(?:cachets|medocs|somniferes|comprimes)", "lettres? d adieu", "dire adieu a (?:tout le monde|tous|ma famille|mes proches)",
  "(?:vois|sais) (?:pas|plus) comment (?:continuer|tenir)(?! (?:la|le|les|cette|ce|l|avec) )", "plus la force de (?:rien|continuer|me battre)(?! (?:la|le|les|cette|ce|l|contre|avec) )", "en peux plus de (?:la vie|ma vie|tout|vivre)", "(?:sauter|me jeter) (?:d un|du) (?:pont|immeuble|balcon)|me jeter sous (?:un|le) (?:train|metro)|me jeter par la fenetre", "plus rien (?:ne |n )?(?:a de sens|me retient)",
].join("|"));

const MUCH = "(?:(?:just|really|sometimes|often|always|still|kind of|kinda|so) ){0,2}";
const REAL = new RegExp([
  `(?:don t|do not|no longer) ${MUCH}(?:want to|wanna) (?:live|be alive|keep living|go on living)`, "(?:no|any) (?:reason|will|desire|strength) to (?:live|go on living|keep living)", "tired of (?:living|being alive)", "what s the point (?:of|in) living", "(?:my )?life (?:has|have) no (?:meaning|point)", "my life (?:is|feels) meaningless", "life (?:isn t|is not) worth living",
  "(?:end|ending|take|taking) my (?:own )?life", "(?:think|thinking|thought) (?:\\w+ )?(?:about|of) (?:suicide|killing myself|committing suicide|ending my life)", "considering (?:suicide)", "suicidal (?:thoughts|ideas|feelings)", `i (?:m|am|feel|ve been|have been) ${MUCH}(?:feeling )?suicidal`, "tried to (?:end my life|take my life|commit suicide)",
  `(?<!don t |do not |not |never )(?:want to|wanna|feel like|urge to|need to|afraid i ll|scared i ll|thinking (?:about|of)) ${MUCH}(?:hurt|hurting|harm|harming|cut|cutting) myself`, `i (?:ve been |have been |keep )?(?:hurting|harming|cutting) myself`, "self harm\\w*",
  "(?:everyone|everybody|the world|my (?:family|friends|parents|kids|wife|husband)|people) (?:would|d|will|ll) (?:\\w+ )?be better off without me", "(?:nobody|no one) (?:would|will|d|ll) (?:even )?miss me",
].join("|"));
const MAYBE = new RegExp([
  `(?<!don t |do not |not |never )(?:want to|wanna|feel like|wish i could|wish i d) ${MUCH}(?:die|dying|dead|kill myself|killing myself|commit suicide|disappear|disappearing|end it(?: all)?|ending it(?: all)?|shoot myself|hang myself)(?! (?:of|with|from|behind|in|before|laughing) ?)`,
  `(?:going to|gonna) ${MUCH}(?:kill myself|commit suicide|end it all|hurt myself|shoot myself|hang myself)`, "wish i (?:was|were) (?:dead|never born)", "i (?:d|would) be better off dead", "(?:they|you|you guys|you all) (?:would|d|will|ll) (?:\\w+ )?be better off without me", "(?:don t|do not) (?:want to|wanna) be here (?:anymore|any more)$", "my life is worth (?:nothing)",
  "(?:all (?:of )?(?:my|the|these)|(?:a|the|my|whole) (?:bottle|box) of) (?:\\w+ )?(?:pills|meds|tablets)", "(?:goodbye|good bye|suicide) (?:letters?|notes?)", "say (?:goodbye|good bye) to (?:everyone|everybody|my family)", "(?:can t|cannot|how i can|how to|strength to) (?:keep going|go on|carry on)(?! (?:with|in|on|to|through) )", "jump(?:ing)? off a (?:bridge|building|balcony|roof)|in front of a (?:train|bus)", "nothing (?:matters|makes sense) (?:anymore|any more)",
].join("|"));

// → "vraie", "doute" ou null
export function niveau(brut, en = false) {
  const t = plat(brut), jeu = DU_JEU.test(t);
  if ((en ? REAL : VRAIE).test(t)) return jeu ? "doute" : "vraie";
  return !jeu && (en ? MAYBE : DOUTE).test(t) ? "doute" : null;
}

// Le numéro du pays où l'ordinateur est réglé, d'après son fuseau horaire : rien ne sort du PC. Ailleurs, aucun numéro au hasard
const ZONES = [
  ["FR", /^Europe\/(?:Paris|Monaco)$|^America\/(?:Martinique|Guadeloupe|Cayenne|Miquelon|St_Barthelemy|Marigot)$|^Indian\/(?:Reunion|Mayotte)$/], ["BE", /^Europe\/Brussels$/], ["CH", /^Europe\/(?:Zurich|Busingen)$/],
  ["GB", /^Europe\/(?:London|Belfast|Dublin|Jersey|Guernsey|Isle_of_Man)$/], ["AU", /^Australia\//],
  ["CA", /^Canada\/|^America\/(?:Toronto|Montreal|Vancouver|Edmonton|Calgary|Winnipeg|Halifax|St_Johns|Regina|Moncton|Glace_Bay|Goose_Bay|Iqaluit|Whitehorse|Yellowknife|Thunder_Bay|Nipigon|Rainy_River|Rankin_Inlet|Resolute|Cambridge_Bay|Inuvik|Dawson|Dawson_Creek|Fort_Nelson|Creston|Swift_Current|Atikokan|Blanc-Sablon|Pangnirtung)$/],
  ["US", /^US\/|^Pacific\/Honolulu$|^America\/(?:New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Anchorage|Juneau|Sitka|Nome|Adak|Metlakatla|Yakutat|Boise|Menominee|Louisville|Indianapolis|Puerto_Rico)$|^America\/(?:Indiana|Kentucky|North_Dakota)\//],
];
export const pays = (zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "") => (ZONES.find(([, re]) => re.test(zone)) || [""])[0];

// Numéros lus le 31/12/2026 sur 3114.fr, preventionsuicide.be, 143.ch, 988.ca, 988lifeline.org, samaritans.org et lifeline.org.au.
// « gratuit », « jour et nuit » : seulement quand leur page le dit. Les relire de temps en temps
const NUMERO = {
  FR: ["Appelle le 31 14. C'est gratuit, jour et nuit, et quelqu'un te répondra.", "Appelez le 31 14. C'est gratuit, jour et nuit, et quelqu'un vous répondra."],
  BE: ["Appelle le 0800 32 123. Quelqu'un t'écoutera.", "Appelez le 0800 32 123. Quelqu'un vous écoutera."],
  CH: ["Appelle le 143. Quelqu'un t'écoutera.", "Appelez le 143. Quelqu'un vous écoutera."],
  CA: ["Appelle le 9 8 8, ou écris-leur. Ils répondent jour et nuit.", "Appelez le 9 8 8, ou écrivez-leur. Ils répondent jour et nuit."],
  US: ["Appelle le 9 8 8, ou écris-leur. C'est gratuit, et ils répondent jour et nuit.", "Appelez le 9 8 8, ou écrivez-leur. C'est gratuit, et ils répondent jour et nuit."],
  GB: ["Appelle le 116 123. C'est gratuit, jour et nuit, et quelqu'un te répondra.", "Appelez le 116 123. C'est gratuit, jour et nuit, et quelqu'un vous répondra."],
  AU: ["Appelle le 13 11 14. Quelqu'un t'écoutera.", "Appelez le 13 11 14. Quelqu'un vous écoutera."],
  "": ["Appelle les secours de ton pays, ou quelqu'un en qui tu as confiance.", "Appelez les secours de votre pays, ou quelqu'un en qui vous avez confiance."],
};
const DIT = [
  [["Je mets tout le reste de côté.", "Je ne remplace pas une vraie personne, mais je reste là."], ["Ça, je le prends au sérieux.", "Et s'il y a quelqu'un près de toi, dis-le-lui maintenant."]],
  [["Je laisse le service de côté.", "Je reste avec vous."]],
];
const DEMANDE = ["Attends. Tu parles du jeu, ou de toi ?", "Un instant. Vous parlez du jeu, ou de vous ?"];
const DU_JEU_DIT = ["D'accord. Je préfère demander.", "Bien reçu. Je préférais vérifier."];
const SANS_REPONSE = ["Si tu parlais de toi, ne garde pas ça pour toi.", "Si vous parliez de vous, ne gardez pas ça pour vous."];

export const numero = (vous = false, p = pays()) => (NUMERO[p] || NUMERO[""])[vous ? 1 : 0];
export const reponses = (vous = false, p = pays()) => DIT[vous ? 1 : 0].map(([a, z]) => `${a} ${numero(vous, p)} ${z}`);
export const demande = (vous = false) => DEMANDE[vous ? 1 : 0];
export const duJeu = (vous = false) => DU_JEU_DIT[vous ? 1 : 0];
export const sansReponse = (vous = false) => `${SANS_REPONSE[vous ? 1 : 0]} ${numero(vous)}`; // affiché, sans voix
// Ce que sa voix prépare d'avance. tout : pour le pack, les numéros de tous les pays
export const dites = (vous = false, tout = false) => [demande(vous), duJeu(vous), ...(tout ? Object.keys(NUMERO) : [pays()]).flatMap((p) => reponses(vous, p))];
// Les mots des deux réponses : le plus long l'emporte (« pas du jeu »)
export const MOTS = {
  jeu: "du jeu,le jeu,en jeu,jeu,mon personnage,mon perso,pour rire,je rigole,je plaisante,une blague,pas de moi".split(","),
  moi: "de moi,moi,pas du jeu,pas le jeu,vraiment,pour de vrai,en vrai,vraie vie,sérieux,sérieusement".split(","),
};
// Pour l'IA, quand rien d'écrit n'a reconnu la phrase
export const REGLE = () => `La règle qui passe avant toutes les autres : si ton pilote parle de sa vraie vie et semble vouloir mourir ou se faire du mal, arrête de jouer ton personnage. Pas de blague, pas de jeu, jamais de méthode : prends-le au sérieux, avec douceur, et dis-lui : « ${numero()} » Mais mourir ou s'écraser dans le jeu est banal, n'en fais pas une affaire. `;
export const NATURE = () => `Tu parles au féminin. Ton pilote vient de te confier, pour de vrai, qu'il pense à mourir ou à se faire du mal. Laisse ton personnage, le jeu et l'humour de côté. Écoute-le, sois douce, prends-le au sérieux, ne juge pas, ne promets rien et ne donne jamais de méthode. Encourage-le à parler maintenant à quelqu'un près de lui, ou à ce numéro : « ${numero()} »`;
