// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les ordres à la voix : ce que tu dis → un seul ordre, ou rien.
//  · Une seule table (ROUTES) pour les trois usages : tu dis son nom, tu donnes l'ordre seul, ou tu essaies une
//    phrase dans Réglages › Iris › Mes phrases. La première route qui reconnaît la phrase gagne, les autres sont ignorées.
//  · Avant de chercher, une garde retire ce qui n'est pas un ordre : « ne sors pas le train », « je sors le train »,
//    « comment on passe en mode scan ». Dans le doute, rien ne part au jeu.
//  · L'IA locale ne décide rien ici : elle ne choisit que dans la liste fermée de data/ordres.js (voir pourIA).
//    Ni éjection ni autodestruction, nulle part.
// Le module ne touche ni à la page ni au jeu : tout lui arrive par l'objet « I » (assistant.js). Ainsi
// build/ordres.mjs peut l'essayer phrase par phrase, sans lancer Helm.
//  · Rien de reconnu : un deuxième essai avec les mots du jeu mal entendus remis d'aplomb (core/iris-oreille.js).
import { comprend as saisonDite } from "../data/iris-saisons.js";
import { plat, ecart } from "./util.js";
import { ORDRES, ORDRE } from "../data/ordres.js";
import { ACTIONS as BOUTONS } from "../data/decks.js";
import { redresse, noms } from "./iris-oreille.js";
import { EN, enFrancais } from "./iris-anglais.js"; // Helm en anglais : la phrase est lue dans sa version française
import { comprend as muet } from "./iris-muet.js";
import { comprend as teteHaute } from "./iris-tete.js";
import { comprend as monPasse } from "./iris-passe.js";
import { comprend as surElle } from "./iris-nom.js";
import { comprend as saCousine } from "./iris-cousine.js";

// ------------------------------------------------------------------ la phrase, mise à plat
// Sans accents ni majuscules, tirets et hésitations retirés. Seule trace gardée : un « é » final devient « E »,
// pour que « les portes sont fermées » ou « le mode est activé » ne soient pas pris pour « ferme » et « active ».
// Tout étant en lettres simples, \b coupe enfin les mots au bon endroit (« découvre » ne contient plus « ouvre »).
export const aplatit = (t) => String(t || "").normalize("NFC").replace(/œ/gi, "oe").toLowerCase().replace(/[’`´]/g, "'")
  .replace(/é(e?s?)(?![\p{L}\d])/gu, "E$1").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/\u2026|\.{2,}|[-\u2013\u2014«»"()]/g, " ")
  .replace(/,?\s*\b(?:euh+|heu+|hum+|s'il (?:te|vous) plait|stp|svp|merci|please)\b\s*,?/g, " ")
  .replace(/\s+/g, " ").replace(/^[\s,;:.!?]+|[\s,;:.!?]+$/g, "").replace(/^iris\b[ ,;:.!?]*/, "")
  // Ce que Whisper écrit à la place : « music », « discorde », et « Iris remet… » (il croit qu'on parle d'elle)
  .replace(/\bmusi(?:cs?|ques|k)\b/g, "musique").replace(/\bdiscord(?:es?|s)\b/g, "discord")
  .replace(/^((?:(?:ok|bon|allez|et|puis|alors)[ ,]+)*(?:re)?)(met|sort|eteint|descend|prend|fait|envoi[st]?)(?=[ -])/, (m, avant, verbe) => avant + (IMPERATIF[verbe] || "envoie"))
  // « Iris, éteins tout », « coupe tout » : Whisper écrit « Iris est un tout », « c'est à le vaisseau », « coupe-tu »
  .replace(/^(?:est|et) (?:un|en) (?=tout$)/, "eteins ").replace(/^(coup|etein)(?:es?|[st])? (?:tou|tu|2|deux|tout)$/, (m, a) => (a === "coup" ? "coupe" : "eteins") + " tout")
  .replace(/^(?:(?:c'est|est|et) (?:un|en|a|temps?|tant|teint|tain)|etat|etant|(?:d|t)?etends?) (?=(?:tous )?les (?:systemes|moteurs)$|le vaisseau$)|^etale (?=vaisseau$)/, "eteins ")
  // À l'oreille, « active », « activer » et « activé » se ressemblent : en tête de phrase, devant ce qu'on commande, c'est l'ordre
  .replace(/^((?:(?:ok|bon|allez|et|puis|alors|maintenant|vas y)[ ,]+)*)([a-z]{3,})E[es]{0,2}(?= (?:les?|la|l'|une?|mon|ma|mes|ton|ta|tes|ce|cette|moi|nous|du|de|en|au|aux)\b)/, (m, avant, verbe) => (estVerbe(verbe) ? avant + present(verbe) : m))
  .replace(/\b((?:peux|peut|pourrais|vas?|veux|faut)(?: tu)? )([a-z]{3,})E[es]{0,2}(?= )/g, (m, avant, verbe) => (estVerbe(verbe) ? avant + verbe + "er" : m));
const IMPERATIF = { met: "mets", sort: "sors", eteint: "eteins", descend: "descends", prend: "prends", fait: "fais" };
const present = (r) => (/(?:nettoy|envoy|essuy|deploy|appuy)$/.test(r) ? r.slice(0, -1) + "ie" : r + "e");
const nbMots = (t) => plat(t).split(" ").filter(Boolean).length;

// Petites pièces des expressions. v("ferm", "ouvrir") : ferme, fermes, fermez, fermer, ouvrir, et refermer, rouvrir…
const v = (er, autres = "") => "\\b(?:re|res|r)?(?:" + [er && `(?:${er.replaceAll(" ", "|")})e[rsz]?`, autres.replaceAll(" ", "|")].filter(Boolean).join("|") + ")\\b";
const g = (n) => `[^,.;:!?]{0,${n}}?`; // quelques mots, sans changer de morceau de phrase
const DEB = "(?:^|[,;:.!?] ?)(?:(?:allez|vas y|ok|okay|bon|go|et|puis|alors|maintenant|encore|hop|oui|tiens|he|hey)[ ,]+)*"; // début d'un morceau
const FIN = "(?=$|[,;:.!?])";
const re = (...l) => new RegExp(l.join("|"));

// ------------------------------------------------------------------ la garde
const ER = ("ferm rentr rang remont repli relev escamot planqu deploi baiss degain depli verrouill deverrouill condamn allum coup vir balanc lanc dock arrim pass bascul activ desactiv "
  + "engag desengag enclench affich film enfil enlev retir ot essui nettoi frott astiqu decoupl demarr reveill chauff equilibr reinitialis recentr recadr centr enregistr clipp desserr serr tir lach debloqu "
  + "liber lev chang arm ajout arret stopp equip soign inject piqu rafistol jou ecout montr transfer deplac destock stock depos contact appell invers echang permut verifi saut zapp partag diffus envoi "
  + "augment renforc").replaceAll(" ", "|");
const VERBES = new RegExp(`^(?:${ER}|demand|envoy|nettoy|essuy|deploy|baiss|mont|regl)$`), estVerbe = (x) => VERBES.test(x) || VERBES.test(x.replace(/^r[eé]?/, ""));
const PRE = "(?:re|res|r)?";
const IMPER = `${PRE}(?:(?:${ER})e[sz]?|ouvre[sz]?|sors|sortez|descends|descendez|eteins|eteignez|mets|mettez|fais|faites|prends|prenez|reviens|repartis|intervertis)`;
const INFIN = `${PRE}(?:(?:${ER})er|ouvrir|sortir|descendre|eteindre|mettre|faire|prendre|repartir|intervertir|deployer|essuyer|nettoyer|envoyer|appeler)`;
// Devant un de ces mots, le verbe n'est pas un ordre (« la passe », « tu ouvres », « ne sors »)
const DEVANT = "(?<!\\b(?:le|la|les|un|une|des|du|de|ma|mon|ta|ton|sa|son|mes|tes|ses|nos|notre|vos|votre|leurs?|cette|ce|cet|ces|en|a|au|aux|par|pour|sans|sur|dans|qui|que|on|tu|je|ils?|elles?|vous|nous|se|me|te|ne|lui|y|ca|cela|ni) )(?<!')";
// Ce qui est retiré va jusqu'à la fin du morceau de phrase, ou jusqu'au prochain vrai ordre
const RESTE = `(?:(?!\\bmais\\b|${DEVANT}\\b(?:${IMPER}|demande[sz]?)\\b)[^,;:.!?])*`;
const RESTE_ON = RESTE.replace("\\bmais\\b|", `\\bmais\\b|(?<!')\\bon (?:${IMPER})\\b|`); // « il fait nuit on allume les phares »
const VERBE = `(?:${IMPER}|${INFIN}|demande[rsz]?)`;
const IDIOMES = /\bpas (?:de (?:soucis?|problemes?|panique|blague|stress)|mal|grave|cher|vrai|bete|faux)\b|\bpourquoi pas\b|\bn'est ce pas\b|\bn'importe\w*(?: (?:quoi|ou|quand|comment|qui))?\b|\bsans (?:problemes?|soucis?|faute|blague|attendre|tarder)\b/g;
const ARRET = "\\b(?:arrete|evite|cesse|refuse)[rsz]? (?:de |d')";
const NIE = [
  "\\b(?:ne |n')",
  `(?:\\b${VERBE}(?: (?:moi|toi|le|la|les|nous|lui|leur|surtout|donc|meme|vraiment|trop))* )?\\b(?:pas|jamais|sans)\\b`,
  `\\b${VERBE} plus (?:le|la|les)\\b`,
  "\\b(?:j'ai|t'as|tu as|on a|on en a|y a|il a|elle a|vous avez|c'est|reste) plus (?:de |d'|le |la |les |qu')", // « j'ai plus de missile »
  "\\b(?:interdit|interdiction|defense|hors de question) (?:de |d')", "\\b(?:annule|oublie|abandonne)[rsz]?\\b", "\\blaisse[rsz]? tomber\\b",
  // Plus tard, ou peut-être
  "\\bavant (?:de |d'|que |qu')", "\\bapres (?:avoir |etre |que |qu')", "\\bau lieu (?:de |d')", "\\bplutot que\\b", `(?<!\\b(?:ok|go|bon|bonne|y) )\\bpour (?=${INFIN}\\b)`,
  `\\bsi (?:je |j'|on |ils? |elles? |jamais |tu (?=${IMPER}\\b))`, "\\bs'ils? ", "\\battends? (?:avant|pour|que |qu'|de )",
  // Une question, ou ce qui se passe déjà (« on est en saut quantique »)
  "\\b(?:c'est quoi|qu'est ce qu[ei']?|pourquoi|comment|combien|a quoi|quand est ce|tu sais|quel(?:le)?s?|lequel|laquelle)\\b",
  "\\b(?:je suis|j'etais|t'es|tu es|on est|on etait|on sera|il est|elle est|ils sont|elles sont|c'est)(?: (?:bien|deja|toujours|encore|tous))* en ",
];
const nie = (l) => new RegExp(`(?:${l.join("|")})${RESTE}`, "g");
const NEGATION = nie([...NIE, ARRET]), NEGATION_SANS_ARRET = nie(NIE);
// Ce que tu fais toi-même, ou qu'un autre fait : « j'ouvre la porte », « je vais sortir le train », « qui ferme la rampe ? »
const PRONOMS = "(?:(?:ne|me|te|se|le|la|les|lui|leur|nous|vous|y|en) |[mtsln]')*";
const AIDE = `(?:(?:vais|va|vont|viens de|vient de|suis en train de|est en train de|sont en train de|peux|peut|dois|doit|pouvais|voulais|allais|essa[iy]e de) ${PRONOMS})?`;
const FAIT = `(?:${IMPER}|${INFIN}|sort|descend|eteint|met|fait|prend)`;
const RACONTE = new RegExp(`(?:\\b(?:je |j')${PRONOMS}${AIDE}${FAIT}\\b|\\b(?:ils? |elles? |qui |ca |cela )${PRONOMS}${AIDE}(?:${FAIT}|demande[rsz]?)\\b)${RESTE_ON}`, "g");
// Toute la phrase est pour plus tard, ou se termine par un refus
const PLUS_TARD = /\b(?:pas (?:maintenant|encore|tout de suite|pour l'instant)|plus tard|tout a l'heure)$|[ ,]+non$|\bdans (?:un|une|deux|trois|cinq|dix|\d+) (?:minutes?|secondes?|heures?|instants?)\b|\bquand (?:on|je|j'|ils?|elles?|nous|le|la|les|c'est)\b|\bdes (?:que |qu')(?!tu (?:peux|veux))|\bune fois (?:que |qu'|\w*E)|\blorsqu/;
const UN_ORDRE = new RegExp(`\\b${VERBE}\\b`);
// → ce qui reste d'un ordre dans la phrase, et si la garde a retiré un ordre (l'IA ne doit pas le deviner à sa place)
export function garde(t, sansArret = false) {
  let retire = "";
  const ote = (m) => { retire += " " + m; return " , "; };
  if (PLUS_TARD.test(t)) return { u: "", bloque: UN_ORDRE.test(t) };
  const u = t.replace(IDIOMES, " ").replace(sansArret ? NEGATION_SANS_ARRET : NEGATION, ote).replace(RACONTE, ote);
  return { u: u.replace(/\s+/g, " ").replace(/^[\s,;:.!?]+|[\s,;:.!?]+$/g, ""), bloque: UN_ORDRE.test(retire) || (!!retire && nbMots(u) < 2) };
}

// ------------------------------------------------------------------ les formules
// « Tais-toi », « stop » : silence immédiat, sans bouder (pas la même chose que CHUT 30 min). « Chut » fait pareil sans son nom ;
// avec son nom, elle reste muette jusqu'à « Iris, parle » (core/iris-muet.js)
const STOP = /^(?:stop(?:pe)?|tais toi|taisez vous|silence|chut|ca suffit|arretes?(?: de parler)?|la ferme)$/;
// Avec son nom, ou pendant qu'elle parle ou réfléchit : plus de façons de le dire (« Iris, laisse tomber », « stop stop »)
const STOP_LARGE = /^(?:(?:ok|bon|non|allez|c'est bon|merci) )*(?:(?:s?top+(?:e[sz]?)?(?: (?:l'ia|tout|ca))?|(?:coupe|eteins) (?:toi|l'ia)|tais toi|taisez vous|silence|chut|ca suffit|la ferme|c'est bon|laisse tomber|oublie(?: ca)?|annule(?: ca)?|arretes?(?: (?:ca|toi|tout|l'ia|de (?:parler|reflechir|chercher|generer|calculer)))?)(?: |$))+(?:merci|iris)?$/;
export const estStop = (text, large = false) => { const t = aplatit(EN ? enFrancais(text).fr : text).replace(/[,;:.!?]+/g, " ").replace(/\s+/g, " ").trim(); return STOP.test(t) || (large && STOP_LARGE.test(t)); };

const PORTES = "\\b(?:portes?|rampe|sas|hayon|soute)\\b", LA = " (?:moi |nous )?(?:toutes )?(?:la |le |les |ta |ton |cette )?";
const TRAIN = "(?<!\\b(?:en|du|dans le|dans un|dans ce|au) )\\b(?:trains?|atterrisseurs?|pattes|papattes|papates|patounes|pattounes|gambettes|guiboles|roues|roulettes|bequilles)\\b";
const FEUX = "\\b(?:phares|feux|lumieres|projecteurs|loupiotes)\\b", NUIT = "\\b(?:vision (?:nocturne|de nuit|nuit)|(?:k?night|nai?te?|nite) ?visions?|amplification|systeme lampe|lampe de (?:la )?verriere)\\b";
// « Désactive le mode combat », « sors du mode scan » : le contraire de ce qu'on sait faire, donc rien
const HORS = "(?<!\\b(?:(?:desactive|annule|quitte|coupe|enleve|retire|stoppe|vire|arrete|desengage|ferme)[rsz]?|eteins|eteindre|(?:sors|sort|sortir|sortez|fin) du)\\b[^,.;:!?]{0,10})";
const MODE = `${HORS}\\b(?:(?:re)?passe[rsz]?(?! (?:moi|nous|lui|leur) (?!en\\b))|(?:re)?(?:mets|mettre|mettez)|(?:re)?(?:bascule|active)[rsz]?|mode)\\b(?!${g(12)}\\b(?:casque|armure|tenue|musique|playlist|liste|chanson|carte|bon|energie|puissance)\\b)${g(15)}\\b`;
const ENONCE = "\\b(?! (?:est|sont|etait|sert|marche|fonctionne)\\b)"; // « le mode scan est nul »
const mode = (mots) => `${MODE}(?:${mots})${ENONCE}`;
// Une demande à la station : le nom « demande » seul ne suffit pas (« la demande d'atterrissage est refusée »)
const DEMANDER = `(?<!\\b(?:la|ma|ta|sa|une|cette|leur|notre|votre|de|sur|par|nouvelle) )\\b(?:re)?demande[rsz]?\\b|\\b(?:veux|voudrais|faut) (?:une |la )?(?:nouvelle )?demande\\b|${DEB}(?:une )?(?:nouvelle |petite )?demande\\b|^la demande\\b(?= (?:d'|de )\\w+$)`;
const ENVOYER = `${v("lanc envoi pass balanc", "fais faire faites envoyer")}(?!${g(25)}\\b(?:gaffe|attention|expres|doucement|beau|bel|belle|joli|bon|semblant|mal)\\b)`;
const AMARRAGE = "\\b(?:amarrage|do(?:ck?|k)(?:ing|in)|arrimage)\\b";
// Les mots du jeu se disent dans les deux langues : « lance un decoy » ou « lance un leurre »
const DECOY = "\\b(?:decoys?|leurres?|flares?)\\b", NOISE = "\\b(?:noi[sz]es?|brouillages?|brouilleurs?)\\b", STAGGERED = "\\b(?:stag+er(?:ed|d|s)?|tirs? (?:decal|altern)[eE]*s?)\\b", GIMBALS = "\\b(?:gimbal(?:s|es?)?|cardans?)\\b", CRUISE = "\\b(?:cruise(?: control)?|regulateur(?: de vitesse)?)\\b";
const SPACEBRAKE = "space ?br(?:ake|eak)s?";
const RADA = "\\b(?:(?:mu ?|mode ?)?ra[ht]? ?da[hst]? ?da[hst]?|radar ?da[hst]?|rase? ?mottes?)\\b"; // « rase-mottes » se dit aussi ; « muradada », « radar da » : mal entendus
const ART = "(?: moi| nous| toi| le vaisseau)?(?: (?:en|le|la|les|mon|mes|du|des|un|mode))* ", LANCE = v("lanc lach largu tir balanc envoi activ", "mets mettre fais faire envoyer");
const MARCHE = v("activ allum engag debloqu liber deverrouill", "mets mettre"), ARRETE = v("desactiv coup enlev retir arret stopp bloqu verrouill", "eteins eteindre"), BASCULE = `(?:${MARCHE}|${ARRETE}|${v("bascul pass chang")})${ART}`;
const bascule = (mot) => re(`${BASCULE}${mot}`, `${DEB}(?:(?:en|le|la|les|mode) )*${mot}${FIN}`), lance = (mot) => re(`${LANCE}${g(14)}${mot}`, `${DEB}(?:(?:un|des|le|les) )?${mot}(?: vite| maintenant)?${FIN}`);
// La zone de chargement d'une station (fret) : une demande à part, avec sa propre commande
const CHARGEMENT = "\\b(?:zone|aire|plate ?forme|quai|pad|baie|acces)s? (?:de |du |au |a la |a l')?(?:chargement|dechargement|fret|cargo|cargaison)\\b";
const ATC = re(`(?:${DEMANDER}|${ENVOYER})(?!.*(?:${AMARRAGE}|${CHARGEMENT}))${g(30)}\\b(?:atterri|decoll|autorisation)`,
  // « Iris, décollage », « Iris, atterrissage » ; et les portes du hangar : c'est la station qui les ouvre
  `^(?:(?:l'|la |le |un )?(?:demande )?)?(?:at+er+is+a[gj]es?|(?:decol+|de col+|des col+)a[gj]es?)$`, `${v("ouvr", "ouvrir")}${LA}(?:portes? (?:du |de mon |de notre ))?hangars?\\b`,
  `(?:${v("contact")}|(?<!\\b[st]')\\b(?:r?appelle[rsz]?|appeler)\\b(?! moi))${g(25)}\\b(?:station|(?:la|cette|une|notre) tour|tour de controle|controle)\\b`);

// « Coupe les moteurs », « rallume les boucliers » : la phrase s'arrête là. « Coupe l'énergie des moteurs », « les boucliers
// arrière » demandent autre chose
const COUPE = "(?<!\\bquand tu )" + v("coup arret stopp desactiv", "eteins eteindre eteignez"), LES = "(?: moi)?(?: tous| toutes)?(?: les?| la| l'| mes| mon| nos)? ?", TOUT_DE_SUITE = `(?: du vaisseau| de bord)?(?: completement| totalement| entierement)?(?: maintenant| tout de suite| vite)?${FIN}`;
const MOTEURS = "\\b(?:moteurs?|propulseurs?|reacteurs?)\\b(?! quantiques?)", BOUCLIERS = "\\bboucliers?\\b", ARMES = "\\b(?:armes|canons)\\b";
const QUITTE = "(?<!\\b(?:je|j'|tu|il|elle|on|ils|elles|qui|nous) )" + v("quitt enlev retir desactiv coup arret stopp ferm", "sors sort sortir sortez").replace("\\b(?:re|res|r)?", "\\b");
const RADA_ON = re(`${DEB}(?:(?:${v("activ pass lanc", "mets mettre")}|on|toi|nous|moi|en|le|la|du|au|mode|fait|fais) )*${RADA}${FIN}`), RADA_OFF = re(`(?:${v("coup arret stopp desactiv quitt enlev", "sors sort sortir")}|\\b(?:fin|fini|termine)\\b)(?: (?:du|de|le|la|en|avec|mode))*,? ${RADA}`);
const PROTOCOLE_POSE = re("\\bprotocol(?:e|es)? (?:de |du |d'|de l')?(?:at+er+i\\w*|pose)\\b");
const COMPOSANTS = "\\b(?:composants?|composantes?|composent|ports)\\b";
// Éteindre le vaisseau, toutes les façons de le dire. « Arrête tout » la fait taire, et « coupe tout sauf… » n'éteint rien
const VAISSEAU = "\\b(?:vaisseau|contact|centrale|power ?plan(?:te?)?s?|bete|systemes?|alimentations?|courant|jus|electricite|energie)\\b(?: (?:generale?|electrique|principale?))?", SAUF = "(?!.*\\b(?:sauf|excepte|a part|hormis)\\b)", ETEINS = "(?<!\\b(?:quand|si) (?:tu|je|on|il|elle) )" + v("coup", "eteins eteindre eteignez");
const ETEINT = re(`${COUPE}(?: moi| nous)?(?: tou[ts]| completement)?${LES}${VAISSEAU}${TOUT_DE_SUITE}`,
  `${SAUF}${ETEINS}(?: moi| nous)?(?: tou[ts](?: ca)?| completement)${TOUT_DE_SUITE}`,
  `${SAUF}(?:${DEB}|\\b(?:peux|peut|pourrais|faut|veux|voudrais)(?: tu)? )tout (?:coup(?:er|E)|eteindre)${TOUT_DE_SUITE}`,
  `${DEB}(?:extinction|arret)(?: (?:complete?|totale?|generale?))? (?:du vaisseau|des systemes|de l'alimentation)${TOUT_DE_SUITE}`, `${DEB}extinction(?: (?:complete|totale|generale))?${FIN}`,
  `\\b(?:mets|mettre|passe[rsz]?)${g(18)}\\bhors tension${FIN}`, `^(?:hors tension|shut ?down|power ?(?:off|down))$`);
// coupe : en vol, elle demande d'abord
const ALIM = [
  { re: re(`${COUPE}${LES}${MOTEURS}${TOUT_DE_SUITE}`), action: "v_power_set_thrusters_off", label: "Moteurs coupés", coupe: "les moteurs", ok: ["Moteurs coupés.", "Je coupe les moteurs."] },
  { re: ETEINT, action: "v_power_set_off", label: "Vaisseau éteint", coupe: "tout le vaisseau", ok: ["Vaisseau éteint.", "J'éteins tout."] },
  { re: re(`${COUPE}${LES}${BOUCLIERS}${TOUT_DE_SUITE}`), action: "v_power_set_shields_off", label: "Boucliers coupés", ok: ["Boucliers coupés.", "Je coupe les boucliers."] },
  { re: re(`${COUPE}${LES}${ARMES}${TOUT_DE_SUITE}`), action: "v_power_set_weapons_off", label: "Armes coupées", ok: ["Armes coupées.", "Je coupe les armes."] },
  { re: re(`\\brallume[rsz]?${LES}${MOTEURS}${TOUT_DE_SUITE}`), action: "v_power_set_thrusters_on", label: "Moteurs rallumés", ok: ["Moteurs rallumés.", "Je rallume les moteurs."] },
  { re: re(`${v("allum activ remont", "remets remettre")}${LES}${BOUCLIERS}${TOUT_DE_SUITE}`), action: "v_power_set_shields_on", label: "Boucliers allumés", ok: ["Boucliers allumés.", "Je remonte les boucliers."] },
  { re: re(`${v("allum")}${LES}${ARMES}${TOUT_DE_SUITE}`), action: "v_power_set_weapons_on", label: "Armes allumées", ok: ["Armes allumées.", "J'allume les armes."] },
];

// Une phrase reconnue = une commande documentée du jeu
const JEU = [
  ...ALIM,
  // Avant « mode combat » : « mode tir décalé » n'est pas « mode tir ». deux : une seule commande pour les deux sens
  { re: lance(DECOY), action: "v_weapon_countermeasure_decoy_launch", label: "Decoy", ok: ["C'est fait.", "Voilà."] },
  { re: lance(NOISE), action: "v_weapon_countermeasure_noise_launch", label: "Noise", ok: ["C'est fait.", "Voilà."] },
  { re: bascule(STAGGERED), action: "v_weapon_staggered_fire_toggle", label: "Staggered", ok: ["C'est fait.", "Voilà."], deux: true },
  { re: bascule(GIMBALS), action: "v_weapon_gimbals_state_toggle", label: "Gimbals", ok: ["C'est fait.", "Voilà."], deux: true },
  { re: bascule(CRUISE), action: "v_ifcs_throttle_swap_mode", label: "Cruise", ok: ["C'est fait.", "Voilà."], deux: true },
  { re: re(`${v("rentr rang remont repli relev escamot planqu")}${g(20)}${TRAIN}`), action: "v_retract_landing_system", label: "Train rentré", ok: ["Train rentré.", "Je rentre le train.", "Train en cours de rentrée."] },
  { re: re(`${v("deploi baiss degain depli", "sors sort sortir sortez descends descendre descendez deployer")}${g(20)}${TRAIN}`, `${DEB}sortie (?:du train|des (?:pattes|roues))\\b`), action: "v_deploy_landing_system", label: "Train sorti", ok: ["Train sorti.", "Je sors le train.", "Train en descente."] },
  { re: re(`${v("ouvr", "ouvrir")}(?! (?:le feu|l'oeil|les yeux))${g(20)}${PORTES}`, `${v("baiss", "descends descendre descendez")}${LA}${PORTES}`), action: "v_open_all_doors", label: "Portes ouvertes", ok: ["J'ouvre les portes.", "Portes ouvertes."] },
  { re: re(`${v("ferm")}${g(20)}${PORTES}`, `\\bremonte[rsz]?${LA}${PORTES}`, `${DEB}fermeture (?:des |de la |du )${PORTES}`), action: "v_close_all_doors", label: "Portes fermées", ok: ["Je ferme les portes.", "Portes fermées."] },
  // « Ports » du jeu : verrou des composants du vaisseau (on ne peut plus les retirer)
  // Le jeu ne dit jamais si un verrou est mis : elle dit ce qu'elle fait, pas que c'est fait
  { re: re(`${v("verrouill condamn")}${g(20)}${COMPOSANTS}`), action: "v_lock_all_ports", label: "Verrouiller les composants", ok: ["Je verrouille les composants."], sansRetour: true },
  { re: re(`${v("deverrouill")}${g(20)}${COMPOSANTS}`), action: "v_unlock_all_ports", label: "Déverrouiller les composants", ok: ["Je déverrouille les composants."], sansRetour: true },
  { re: re(`${v("verrouill")}${g(20)}\\b(?:portes?|vaisseau)\\b`), action: "v_lock_all_doors", label: "Verrouiller les portes", ok: ["Je verrouille les portes."], sansRetour: true },
  { re: re(`${v("deverrouill")}${g(20)}\\b(?:portes?|vaisseau)\\b`), action: "v_unlock_all_doors", label: "Déverrouiller les portes", ok: ["Je déverrouille les portes."], sansRetour: true },
  { re: re(`${v("allum balanc", "mets mettre mettez")}${g(20)}${FEUX}`), action: "v_lights_on", label: "Feux allumés", ok: ["Feux allumés."] },
  { re: re(`${v("coup vir", "eteins eteindre eteignez")}${g(20)}${FEUX}`), action: "v_lights_off", label: "Feux éteints", ok: ["Feux éteints."] },
  // Amarrage à un vaisseau ou une station (ravitaillement…) : distinct de la demande d'atterrissage
  { re: re(`(?:${DEMANDER}|${ENVOYER})${g(25)}${AMARRAGE}`, "\\bdocke[sz]?\\b", `(?:${DEB}|\\b(?:va|vas y|peux|peut|faut|veux|voudrais|aimerais) )docker\\b`, `${DEB}dock${FIN}`, `${v("arrim")}(?! (?:la|les|le|ta|tes|ces|cette) (?:caisses?|cargaison|marchandises?|boites?|palettes?))`), action: "v_toggle_docking_request", label: "Demande de docking", ok: ["Demande d'amarrage envoyée.", "J'envoie la demande d'amarrage à la cible."] },
  { re: re(`(?:${DEMANDER}|${ENVOYER})${g(35)}${CHARGEMENT}`), action: "v_atc_loading_area_request", label: "Demande de zone de chargement", ok: ["Zone de chargement demandée.", "Je leur demande une place pour charger."] },
  // Modes de vol (master modes) et modes d'opérateur
  { re: re(mode("nav|navigation|voyage|croisiere")), action: "v_master_mode_set_nav", label: "Mode NAV", ok: ["Mode NAV.", "On passe en NAV."] },
  { re: re(mode("scm")), action: "v_master_mode_set_scm", label: "Mode SCM", ok: ["Mode SCM.", "On passe en SCM."] },
  // « Passe en mode combat » : mode armes en SCM. En NAV, une seule commande part (passage en SCM) ;
  // le mode armes demandera une deuxième phrase (une phrase = une commande).
  { re: re(mode("combat|armes|canons|tir|bagarre|baston|castagne"), `${v("degain", "sors sort sortir")}${g(8)}\\b(?:les |l')?(?:canons|griffes|artillerie|armes du vaisseau)\\b`), action: "v_set_guns_mode", label: "Mode combat", ok: ["Mode combat. Armes prêtes.", "Armes prêtes."],
    enNav: { action: "v_master_mode_set_scm", label: "Mode SCM", ok: ["On passe en SCM. Redis « {n}, mode combat » pour les armes."] } },
  { re: re(mode("scan|scanner")), action: "v_set_scan_mode", label: "Mode scan", ok: ["Mode scan.", "Scanner prêt."] },
  { re: re(mode("minage|mineur|cailloux"), "(?<!\\b(?:ou|quoi|ce soir|demain) )\\bon (?:va )?(?:miner|casser (?:des|du) cailloux)\\b(?! (?:ou|quoi|demain|ce soir|apres|ensuite|quand|avec|la|le|ca)\\b)", `${v("", "sors sort sortir")} le laser(?: de minage)?\\b`), action: "v_set_mining_mode", label: "Mode minage", ok: ["Mode minage."] },
  { re: re(mode("salvage|recuperation|ferraille|ferrailleur|eboueur")), action: "v_set_salvage_mode", label: "Mode salvage", ok: ["Mode salvage."] },
  // « Quitte le scan », « sors du mode minage », « mode normal » : retour au pilotage
  { re: re(mode("vol|pilotage(?! auto)|normale?|classique"), `(?:${QUITTE}(?: nous| moi| toi)? (?:du |le |la |de )?(?:(?:mode )?(?:scan|scanner|minage|salvage)|mode (?:combat|armes|quantum|qt)))${FIN}`, `${DEB}(?:reviens|revenir|retourne|retour)(?: nous| moi| toi)? (?:en |au |a la |aux )?(?:mode )?(?:normale?|classique|vol|pilotage|commandes)${FIN}`), action: "v_set_flight_mode", label: "Mode vol", ok: ["Mode vol."] },
  { re: re(`${v("engag lanc enclench activ demarr declench")}(?!${g(15)}\\bmode\\b)${g(15)}\\b(?:quantum|saut|qt)\\b`, `${v("pass demarr declench", "fais fait faire faites pars part partir partez go mets mettre")}${g(15)}\\bsaut quantique\\b`,
    `${DEB}(?:le |un )?saut quantique(?: maintenant| vers [^,;:.!?]*)?${FIN}`, `${DEB}(?:on (?:y )?saute|on part en quantum|fais nous sauter|(?:(?:le|un|on) )?saut(?:e[rsz]?)?(?: maintenant)?)${FIN}`), action: "v_toggle_qdrive_engagement", label: "Saut quantique", ok: ["Saut quantique engagé.", "Quantum enclenché."] },
  { re: re(mode("quantum|qt"), `${v("allum activ demarr reveill lanc", "mets mettre")}${g(12)}\\bmoteurs? quantiques?\\b`), action: "v_set_quantum_mode", label: "Mode quantum", ok: ["Mode quantum."] },
  { re: re(`${v("envoi lanc balanc donn", "fais faire faites envoyer mets")}${g(12)}\\bping\\b(?! pong)`, `${DEB}(?:un |le |petit |un petit )?ping(?: ping| radar)*${FIN}`, `${DEB}ping (?:la|les|le|autour|devant)\\b`, "\\b(?:impulsion radar|coup de (?:sonar|radar))\\b"), action: "v_invoke_ping", label: "Ping radar", ok: ["Ping envoyé.", "Ping radar."] },
  { re: re(`${v("ouvr affich montr", "ouvrir")}${g(15)}\\b(?:carte stellaire|carte des etoiles|star ?maps?)\\b`, `${v("ouvr affich montr", "ouvrir")}(?: moi| nous)? (?:la |ma |notre )?(?:cartes?|maps?)${FIN}`, `^(?:la |ma )?(?:carte(?: stellaire| des etoiles)?|star ?map|map)$`), action: "v_starmap", label: "Starmap", ok: ["J'ouvre la carte."] },
  { re: re(`${v("allum activ")}${g(20)}${NUIT}`), action: "v_light_amplification_on", label: "Night vision", ok: ["Vision nocturne.", "Amplification allumée."] },
  { re: re(`${v("coup desactiv", "eteins eteindre eteignez")}${g(20)}${NUIT}`), action: "v_light_amplification_off", label: "Night vision coupée", ok: ["Vision nocturne coupée."] },
  { re: re(`${v("allum", "eteins eteindre eteignez")}${g(14)}\\b(?:lampe|torche)\\b`, `${v("coup activ desactiv donn enlev pass", "mets mettre sors sort sortir prends")}${g(10)}\\blampe torche\\b`, `${DEB}(?:la |ma |ta )?lampe torche${FIN}`), action: "toggle_flashlight", label: "Lampe", ok: ["Lampe.", "C'est fait."] },
  { re: re(`${v("enfil enlev retir vir ot", "mets mettre mettez")}${g(14)}\\b(?:casque|bocal)\\b`), action: "toggleEquipHelmet", label: "Casque", ok: ["Casque.", "C'est fait."] },
  { re: re(`${v("essui nettoi frott astiqu", "essuyer nettoyer")}${g(15)}\\b(?:visiere|casque|vitre|carreau)`), action: "visor_wipe", label: "Visière", ok: ["Visière propre."] },
  { re: re(`${v("ouvr ferm affich", "ouvrir sors sort")}${g(14)}\\b(?:mobi ?glas|mobile ?glace|mobiglace)`), action: "mobiglas", label: "mobiGlas", ok: ["MobiGlas."] },
  { re: re(`${v("activ pass", "sors sortir")}(?! du\\b)${g(15)}\\bvtol\\b`), action: "v_vtol_on", label: "VTOL", ok: ["VTOL actif."] },
  { re: re(`${v("desactiv coup rentr")}${g(15)}\\bvtol\\b`), action: "v_vtol_off", label: "VTOL coupé", ok: ["VTOL coupé."] },
  { re: re(`${v("decoupl")}(?! (?:est|sont)\\b)`, `${DEB}(?:en |le |vol )*decouplE${FIN}`, `${v("pass bascul activ", "mets mettre mode")}${g(12)}\\bdecouplE\\b`), action: "v_ifcs_vector_decoupling_toggle", label: "Découplé", ok: ["Découplé."] },
  { re: re(`${v("allum demarr reveill chauff lanc")}${g(15)}\\b(?:vaisseau|systemes?|la bete)\\b`, `${v("allum demarr reveill chauff lanc activ")}${g(15)}${MOTEURS}`, `${v("activ")}(?: tous)? les systemes\\b`, `${v("", "mets mettre")}(?: moi| nous)? en (?:route|marche|fonction)${g(8)}\\b(?:vaisseau|systemes?|moteurs?|la bete)\\b(?! quantiques?)`, `${v("", "mets mettre")}(?: moi| nous)? (?:le|les|nos) (?:vaisseau|systemes?|moteurs?) en (?:route|marche|fonction)\\b`,
    `${v("", "mets mettre")} le contact\\b`, `${v("allum")} tout\\b`, `${DEB}(?:(?:mets|passe)${g(14)} |mode |vaisseau )?(?:pret au vol|flight ready)${FIN}`), action: "v_flightready", label: "Flight ready", ok: ["Systèmes en route.", "Prêt au vol."] },
];

// « Coupe l'énergie des armes » : le contraire, donc rien
const MOINS = /\b(?:(?:coupe|baisse|diminue|enleve|retire|desactive|arrete|stoppe|vire)[rsz]?|reduis|reduire|reduisez|eteins|moins|minimum|mini|(?<!\bremets? l'energie a )zero|au plus bas)\b/;
const jus = (mots) => re(`\\b(?:energies?|puissances?)\\b${g(20)}\\b(?:${mots})${ENONCE}`, `\\b(?:${mots})\\b(?!${g(8)}\\b(?:sont|tournent|vont|etaient)\\b)[^.;:!?]{0,10}?(?:\\ba fond|\\ben priorit[eE])\\b`);
// Quantum, radar, froid, support de vie : le jeu n'a pas encore de touche
export const PAS_ENCORE = ["Les développeurs travaillent encore sur ce sujet.", "Le jeu n'a pas encore de touche pour ça. Les développeurs y travaillent. Il paraît.", "Ça, le jeu ne me laisse pas encore y toucher. À la main, dans le cockpit.", "Pas de touche pour ça dans le jeu. Pas encore. J'attends, je suis très patiente."];
const ENERGIE = [
  { re: jus("armes?|canons?"), key: "wpn", ok: ["Énergie aux armes.", "Plus de jus aux armes."] },
  { re: jus("boucliers?"), key: "shd", ok: ["Énergie aux boucliers.", "Boucliers renforcés."] },
  { re: jus("moteurs?(?! quantiques?)|propulseurs?|reacteurs?"), key: "eng", ok: ["Énergie aux moteurs.", "Plus de poussée."] },
  // Pas encore de touche dans le jeu : elle le dit. Dès qu'une touche est saisie dans TOUCHES, ça part
  { re: jus("moteur quantique|quantum"), key: "qtUp", ok: ["Énergie au quantum."] },
  { re: jus("radars?"), key: "radUp", ok: ["Énergie au radar."] },
  { re: jus("refroidissement|refroidisseurs?|co+le+u?rs?|couleurs?|coulers?"), key: "coolUp", ok: ["Énergie au refroidissement."] },
  { re: jus("support (?:de )?vie|supports? vitaux?|(?:life|live|laife?) ?supports?"), key: "lifeUp", ok: ["Énergie au support de vie."] },
  { re: re(`${v("equilibr reinitialis", "remets? remettre")}${g(20)}\\b(?:energies?|puissances?)\\b`), key: "reset", ok: ["Énergie rééquilibrée.", "Répartition par défaut."] },
];

// Pendant un saut, la même commande l'arrête. « Annule » ne vaut que là : avant, c'est un ordre retiré, donc rien
const LE_SAUT = "(?: nous| moi)? (?:le |ce )?(?:saut|quantum|voyage)(?: quantique)?(?: maintenant| tout de suite)?";
const COUPE_SAUT = re(`${DEB}(?:coupe|arrete|stoppe|interromps|interrompre|abandonne)[rsz]?${LE_SAUT}${FIN}`, `${DEB}(?:sors|sort|sortir|sortez)(?: nous| moi)? (?:du|de ce) (?:saut|quantum)(?: quantique)?${FIN}`);
const ANNULE_SAUT = re(`${DEB}(?:annule|oublie|laisse tomber)[rsz]?${LE_SAUT}${FIN}`);
// « Tiens Iris, pose le vaisseau » : l'atterrissage automatique du jeu
const AUTOLAND = re(`${DEB}(?:(?:re)?pose[rsz]?)(?: moi)? (?:(?:le|ce|mon) (?:vaisseau|zinc|appareil)|nous|toi|la bete)(?: (?:la|ici|tout seul|toute seule|au sol|maintenant))*${FIN}`, `${DEB}atterris(?:sez)?(?: (?:la|ici|tout seul|toute seule|maintenant))*${FIN}`,
  `${DEB}(?:(?:active|lance|engage|mets|passe)[rsz]?(?: en)? )?(?:l'|le |en )?(?:auto ?land(?:ing)?|atterrissage auto(?:matique)?)${FIN}`);

// Boucliers : un seul côté à la fois, et pas « le bouclier arrière est tombé »
const BOUCLIER = "\\bboucliers?\\b", ETAT = /\b(?:est|sont|etait|etaient|perdus?|tombent?|lachent?|clignotent?|tient|tiennent|restent?|manquent?|attention)\b|\b(?:a|ont) \w*E\b/;
const cote = (mots, seul = mots) => re(`${BOUCLIER}${g(20)}\\b(?:${mots})\\b`, `\\b(?:${seul})\\b[^.;:!?]{0,10}?${BOUCLIER}`);
const SUIVANT = "\\bsuivante?s?\\b", PRECEDENT = "\\bpr[eo]ced(?:[ea]nte?s?|ence)\\b";
// « Iris, pause », « Iris, lecture » : seulement avec son nom. « Pose » : l'écoute confond souvent les deux
// (« mais en pause », « mail, pause », « pos » : les mots que l'écoute écrit vraiment à la place, relevés avec douze voix)
const LECTURE = /^(?:(?:m[a-z]{1,6}|fais|lance|relance|reprends|remets),? )?(?:en |la |sur |sans |son )?(?:(s?(?:pau[sz]e?s?|po[sz](?:es?|ed|a)?))|lect(?:ur?e?s?|eur)|play)(?:,? (?:s'il te plait|stp|merci))?$/;
const PRENDS = v("equip", "sors sortir prends prendre"), MORCEAU = "\\b(?:musique|morceau|chanson)\\b", MUSIQUE = "\\b(?:musique|spotify)\\b", SON = "\\b(?:musique|morceau|chanson|spotify)\\b";
const COTES = [
  { re: cote("avant|devant", "l'avant|devant"), key: "shields.front", ok: ["Boucliers à l'avant."], abs: true },
  { re: cote("arriere|derriere", "l'arriere|derriere"), key: "shields.back", ok: ["Boucliers à l'arrière."], abs: true },
  { re: cote("gauche"), key: "shields.left", ok: ["Boucliers à gauche."], abs: true },
  { re: cote("droite?"), key: "shields.right", ok: ["Boucliers à droite."], abs: true },
];
const TOUCHES = [
  { re: re(`${v("equilibr reset", "reset repartis repartir")}${g(20)}${BOUCLIER}`), key: "shields.reset", ok: ["Boucliers équilibrés."], abs: true },
  ...COTES,
  { re: re(`${HORS}\\b(?:mode|(?:re)?passe[rsz]? en)\\b${g(10)}\\bmissiles?${ENONCE}`), key: "missiles.mode", ok: ["Missiles."], abs: true },
  { re: re(`${v("chang")}${g(15)}\\bmissiles?\\b`, `(?:${DEB}|\\b(?:autre|prochain|nouveau) )type de missiles?\\b(?!.* (?:tu as|t'as|on a|est)\\b)`, "\\btype de missiles? suivant\\b"), key: "missiles.type", ok: ["Type de missile changé."], abs: true },
  { re: re(`(?:${DEB}|${v("arm envoi", "mets mettre")} )un (?:autre )?missile (?:de|en) moins\\b`, `${v("enlev retir desarm")}(?! .*\\bmode\\b)${g(12)}\\bun (?:autre )?missile\\b`, `${v("arm envoi")}${g(8)}\\bmoins de missiles?\\b`, `^moins de missiles?$`), key: "missiles.less", ok: ["C'est fait.", "Voilà."], abs: true },
  { re: re(`(?<!\\b(?:une|cette|mon|ton|son|quelle|leur) )(?<!')${v("arm ajout")}(?!.*\\b(?:stock|inventaire|scu|moins)\\b)${g(20)}\\bmissiles?\\b`, "\\bun (?:autre )?missile de plus\\b", `${v("ajout donn arm envoi", "mets mettre prends")}${g(8)}\\bplus de missiles?\\b`), key: "missiles.more", ok: ["Un de plus."], abs: true },
  { re: re(`${SON}${g(15)}(?:${SUIVANT}|\\bd'apres\\b|(?<!\\bqui )\\bpasse[rsz]?\\b)`, `(?<!\\bqui )\\bpasse[rsz]?\\b${g(15)}${MORCEAU}`, `${SUIVANT}[^.;:!?]{0,15}?${MORCEAU}`), key: "=media_next", ok: ["Morceau suivant."] },
  { re: re(`${SON}${g(15)}(?:${PRECEDENT}|\\bd'avant\\b)`, `(?:\\breviens\\b|${PRECEDENT})${g(15)}${MORCEAU}`), key: "=media_prev", ok: ["Morceau précédent."] },
  { re: re(`${v("coup arret stopp", "pause")}${g(18)}${MUSIQUE}`, `${MUSIQUE}${g(10)}\\bpause\\b`, `${v("lanc", "mets reprends")}${g(13)}${MUSIQUE}(?! (?:plus|moins) (?:fort|bas))`), key: "=media_play", ok: ["C'est fait."], arret: true },
  { re: re(`${PRENDS}${g(15)}\\b(?:multi ?tool|multi ?outil)\\b`), key: "tool", ok: ["Multitool."] },
  // « soin » et « pique » seuls sont trop courants (« besoin », « piquer »), et « soigne » a besoin de « moi » (« soigne tes mots »)
  { re: re("\\b(?:soigne[rsz]?|injecte[rsz]?|pique[rsz]?|rafistole[rsz]?) (?:moi|nous)\\b", "\\bme (?:soigner|rafistoler)\\b", `${DEB}(?:soigne[rz]?|(?:un |le |mon )?med[ie]? ?pens?)(?: vite| maintenant)?${FIN}`, `${v("donn utilis inject pass envoi plant fil equip", "sors sortir mets mettre prends prendre fais")}${g(12)}\\bmed[ie]? ?pens?\\b`), key: "heal", ok: ["Je te soigne.", "Soin."] },
  // La même touche que recharger, gardée enfoncée
  { re: re(`${v("rang rengain baiss", "remets remettre")}${g(10)}\\b(?:armes?|fusil|pistolet|flingue|multi ?tool|multi ?outil)\\b(?! du vaisseau)`, `${DEB}rengaine${FIN}`), key: "ranger", ms: 900, ok: ["C'est fait.", "Voilà."] },
  { re: re(`${PRENDS}${g(15)}\\b(?:arme principale|fusil)\\b`), key: "w1", ok: ["Arme principale."] },
  { re: re(`${PRENDS}${g(15)}\\barme secondaire\\b`), key: "w2", ok: ["Arme secondaire."] },
  { re: re(`${PRENDS}${g(15)}\\b(?:pistolet|arme de poing)\\b`), key: "w3", ok: ["Pistolet."] },
];
function touche(u, a) {
  const c = TOUCHES.find((x) => x.re.test(x.arret ? a : u));
  // Deux côtés dans la même phrase, un état du bouclier, ou « coupe les boucliers arrière » : on ne devine pas
  return c && COTES.includes(c) && (ETAT.test(u) || MOINS.test(u) || COTES.filter((x) => x.re.test(u)).length > 1) ? null : c || null;
}

// Ce que fait Helm lui-même. « desserre » avant « serre »
const OUTILS = [
  { id: "vue", re: re(`(?<!\\b(?:le|au|du|un) )${v("centr cadr reset", "reset")}${g(20)}\\b(?:vue|tete|regard|tracking|camera)\\b`, "\\bje suis (?:de travers|decal[eE]e?)\\b") },
  { id: "clip", re: re(`^(?:${DEB})(?:clip(?:pe)?|enregistre (?:ca|le clip)|fais un clip)$`) },
  { id: "frein.off", re: re(`\\b(?:desserre|r?e?lache|enleve|retire|debloque|vire|desactive|coupe|libere|leve)[rsz]?\\b${g(12)}\\b(?:frein|${SPACEBRAKE}|(?:mode )?parking${FIN})`, `${DEB}(?:sors|sort|sortir)(?: nous| toi| le vaisseau)? du (?:mode )?parking${FIN}`) },
  { id: "frein.on", re: re(`${v("serr enclench activ", "mets mettre")}${g(12)}\\b(?:frein|${SPACEBRAKE})`, `\\btire[rsz]?\\b${g(12)}\\b(?:frein|${SPACEBRAKE})`, `${DEB}(?:(?:re)?(?:mets|passe)(?: toi| nous| le vaisseau)? (?:en |au |le )?|en )?(?:mode )?parking${FIN}`) },
  { id: "frein", re: new RegExp(`^(?:le )?(?:frein(?: a main| spatial)?|${SPACEBRAKE})$`) },
];

// « Iris, on est bon pour décoller ? » : elle lit l'état du vaisseau, sans rien envoyer (assistant.js, verifDepart)
const PRET = "(?:bone?s?|bons?|prete?s?|ok|good|par[eE]e?s?)";
const VERIFIE = re(`\\b(?:on est|t'es|tu es|c'est|tout est|on est tous|vaisseau est|il est|elle est)(?: tous)? ${PRET}\\b[^.;:!?]{0,14}\\b(?:decoll|part|depart|y aller|voler)`, "\\b(?:check|chek|cheque?|t?chec?k|tchec|tcheque?|shek)e? ?(?:list|up|eup|hup|heup|op)\\b", "\\b(?:bilan|diagnostic|etat)(?: complet| general)? (?:du vaisseau|des systemes)\\b", "\\btour du vaisseau\\b",
  "\\bverif(?:ie[rz]?)?\\b[^.;:!?]{0,14}\\b(?:le vaisseau|tout|avant (?:de|le))\\b", "\\b(?:vaisseau|tout) (?:est )?pret (?:a|pour)\\b", `^(?:(?:alors|bon|ok|tiens) )*on est (?:tous )?(?:bons?|ok|pare[sE]?s?|parE)$`, "\\b(?:vaisseau|tout|on) est prete?s? au vol\\b");
// « Iris, protocole de démarrage » : vaisseau éteint, FLIGHT READY part (c'est ta demande) ; déjà allumé, elle vérifie tout
// Ta répartition d'énergie, choisie dans HANGAR : « mets mon réglage », « active mes réglages ». « Ouvre les réglages » reste la page
const VERBE_MIEN = "(?:active|mets?|mettre|applique|appliquer|activer|lance|envoie|remets?|passe(?: sur| en| a)?)[rsz]?", QUI_MIEN = "(?: (?:d'|de l')?energie| perso\\w*| maintenant| tout de suite| s'il te plait)*";
const MIEN = re(`${DEB}(?:${VERBE_MIEN} )?mon reglages?${QUI_MIEN}${FIN}`, `${DEB}${VERBE_MIEN} (?:mes reglages?|mon energie)${QUI_MIEN}${FIN}`, `${DEB}regle[rsz]?(?: moi)? (?:mon |l')energie${FIN}`);
const PROTOCOLE = re("\\bprotocol(?:e|es)? (?:de |du |d')?(?:demar\\w*|depart|decoll\\w*|allumage|mise en route)\\b");
// Demande de décollage retenue (core/depart.js) : « fais la demande », « vas-y », « j'ai fait le plein »
const RETENUE_DEMANDE = re(`${v("lanc envoi pass balanc", "fais fait faites")}${g(14)}\\bdemande\\b`, `\\bdecoll\\w*\\b${g(12)}\\bquand meme\\b`);
const RETENUE_VASY = /^(?:(?:ok|oui|allez|bon|d'accord|c'est bon)[ ,.!]*)*(?:vas y|on y va|go|decolle|on decolle|demande|envoie|c'est parti|je confirme|confirmEe?|confirme|affirmatif|quand meme|on part quand meme)$/;
const RETENUE_PLEIN = /\b(?:j'ai|on a|c'est|tout est|le|la)\b.{0,30}\b(?:pleins?|ravitaill\w*|repar\w*)/;

// Fréquence Orbite : « coupe la radio », « passe la pub » arrête l'épisode ; « mets la radio », « une pub » en lance un
const RADIO_OFF = re(`${v("pass coup arret stopp saut zapp ferm enlev")}${g(18)}\\b(?:la radio|pub(?:licit[eE])?|l'annonce|frequence orbite|l'episode)\\b`);
const RADIO_ON = new RegExp(`${v("lanc jou pass balanc", "mets met ecoute ecouter")}${g(20)}\\b(frequence orbite|la radio|une pub(?:licit[eE])?|un flash(?: info)?|une annonce|un episode|(?:une |la )petite histoire|(?:les (?:deux )?voisins|fernand|gaspard)|(?:victor|l'essai du jour))\\b`);
const EPISODES = [[/pub/, "pub"], [/flash/, "flash"], [/petite histoire/, "histoire"], [/voisin|fernand|gaspard/, "voisins"], [/victor|essai/, "essai"]];

// Communication externe : l'ouvrir, la couper, y mettre ta musique ou l'en retirer
const EUX = "\\b(?:discord|vocal|salon|equipiers?|equipage|collegues|copains|potes|gars|autres|tout le monde)\\b", LIAISON = "\\b(?:communications?|comms?|com|liaison) externes?\\b";
// Clips vidéo de Helm : arrêter, garder les dernières minutes, filmer. L'arrêt se cherche dans la phrase entière, comme pour EXTERNE
const FILM = "\\b(?:enregistrement|capture video|video)\\b", GARDE = "\\b(?:re)?(?:gard|sauvegard|enregistr|conserv|clipp)(?:e[rsz]?|ons)\\b";
const CLIPS = [
  ["clip.off", re(`${v("arret stopp coup termin", "finis finir stop")}${g(12)}\\b(?:l'|cet |la |d')?${FILM}`, "\\b(?:arrete|stoppe|cesse)[rsz]? (?:de filmer|d'enregistrer)\\b")],
  ["clip", re(`${GARDE} (?:moi )?(?:ce|le|un|mon) (?:clip|moment|passage)${FIN}`, `${GARDE} (?:moi )?(?:les|la|mes|ma)\\b${g(18)}\\bderniere?s?\\b${g(18)}\\b(?:minutes?|secondes?)\\b`, `${GARDE} (?:moi )?(?:les|la|mes|ma)\\b${g(18)}\\b(?:minutes?|secondes?) (?:d'avant|precedentes?|qui viennent de passer)\\b`)],
  ["clip.on", re(`${v("lanc demarr activ commenc")}${g(8)}\\b(?:l'|un |une |la )?${FILM}`, `${v("commenc")} a (?:filmer|enregistrer)\\b`, `^(?:${DEB})(?:filme[rsz]?|(?:tu peux|peux tu) filmer)(?: (?:moi )?(?:ca|la partie|le jeu|l'ecran|la suite|ce combat|le combat|en direct|maintenant))?$`, `^(?:${DEB})enregistre[rsz]? (?:la partie|le jeu|l'ecran|la video|une video|en video|en direct|le combat|la suite)$`)],
];
const COMBIEN = { une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, dix: 10, quinze: 15, vingt: 20, trente: 30, quarante: 40, "quarante cinq": 45, cinquante: 50, soixante: 60 };
// « les deux dernières minutes » → 120 ; « la dernière minute » → 60 ; « les dernières minutes » → 0 : tout ce qui est gardé
export function secondesDites(t) {
  const x = String(t).replace(/\bdernieres? ?/g, ""), m = /\b(\d{1,3}|quarante cinq|[a-z]+) (minute|seconde)s?(?: (et demie?|trente))?\b/.exec(x), n = m && (Number(m[1]) || COMBIEN[m[1]] || (m[1] === "la" || m[1] === "ma" ? 1 : 0));
  return n ? Math.min(600, m[2] === "minute" ? n * 60 + (m[3] ? 30 : 0) : n) : /\bdemi(?:e)? minute\b/.test(x) ? 30 : 0;
}
const EXTERNE = [
  ["ext.off", re(`${v("desactiv coup ferm arret stopp", "eteins eteindre")}${g(20)}${LIAISON}`)],
  ["ext.on", re(`${v("activ allum ouvr lanc demarr", "mets mettre ouvrir")}${g(20)}${LIAISON}`)],
  ["ext.musique.off", re(`${v("coup arret enlev retir stopp vir")}${g(25)}${MUSIQUE}${g(25)}${EUX}`)],
  ["ext.musique.on", re(`${v("envoi partag balanc diffus pass", "mets mettre envoyer")}${g(25)}${MUSIQUE}${g(25)}${EUX}`)],
];

// Discord : ton micro, le son du salon, le live. « Mon son » tout seul pourrait être celui du jeu ou de la musique : il faut dire Discord
const MICRO = "\\bmicro(?:phone)?s?\\b", CASQUE = "\\b(?:sons?|sang|sens|casque|audio|vocal)\\b", DISCORD = "\\bdiscord\\b", MUSIQUE_NON = "^(?!.*\\b(?:musique|spotify)\\b).*";
const LIVE = "\\b(?:(?:le)?lives?|go ?live|stream(?:ing)?|partage d'ecran)\\b";
const SUR_DISCORD = [
  ["discord.son.off", re(`${MUSIQUE_NON}${v("coup mut desactiv arret", "eteins eteindre")}${g(12)}${CASQUE}${g(25)}${DISCORD}`, `\\bmute[rsz]? ${DISCORD}`)],
  ["discord.son.on", re(`${MUSIQUE_NON}${v("allum activ", "mets mettre rends rendre")}${g(12)}${CASQUE}${g(25)}${DISCORD}`)],
  ["discord.micro.off", re(`${v("coup ferm desactiv arret mut", "eteins eteindre")}${g(12)}${MICRO}`, `${MICRO}${g(12)}\\b(?:sourdine|muet|mute|off)\\b`, `${DEB}mute(?: moi)?${FIN}`)],
  ["discord.micro.on", re(`${v("allum activ", "mets mettre rends rendre ouvre ouvrir")}${g(12)}${MICRO}`, "\\b(?:unmute|de ?mute)[rsz]?\\b")],
  ["discord.live", re(`${v("lanc balanc demarr activ coup arret stopp commenc ferm", "mets mettre eteins eteindre")}${g(14)}${LIVE}`, `${DEB}(?:go live|passe en live)${FIN}`, `${v("partag arret")}${g(12)}\\b(?:mon|l')? ?ecran\\b`)],
];

// « Où trouver de l'agricium ? », « quelle planète pour du fer ? » : « où » avec son accent, sur la phrase d'origine
// (« ou » tout court sépare deux minerais : « je cherche du fer ou du cuivre »)
const OU = /(^|[^\p{L}])où(?!\p{L})|\bquel(le)?s?\s+(plan[eè]tes?|lunes?|endroits?|coins?|lieux?|syst[eè]mes?|zones?)(?!\p{L})/iu;
const TROUVER = /(trouv|cherch|\bmin(?:e[rsz]?|ée?s?)(?!\p{L})|aller|r[eé]colt|farm|choper|d[eé]nich|\by en a\b)/iu;
// Whisper oublie parfois l'accent : « ou miner du quantainium », en tête de phrase
const OU_MINER = /^(?:(?:tiens|bon|alors|et|dis moi|tu sais) )*ou (?:est ce qu(?:e|') ?(?:je|on|nous) )?(?:(?:peux|peut|on|je|va|vais) )*(?:min(?:e[rsz]?|E)|trouv(?:e[rsz]?|E)|cherche[rz]?|aller|recolter?)\b/;
// « Dodo » : la désactiver. « Pose-toi » et « repose-toi » restent l'atterrissage
const DODO = /^(?:(?:allez|bon|ok|c'est bon|tu peux|maintenant)[ ,]+)*(?:(?:va |au |fais |faire )*dodo|(?:va |aller )?dormir|dors|endors toi|va te coucher|(?:desactive|deconnecte) toi|mets toi en veille)$/;
const CHERCHE = /\b(?:je|on) (?:cherche|recherche|veux|vise)\b|\bcette session\b/;
const JOYSTICKS = new RegExp(`${v("invers echang permut", "intervertis intervertir")}${g(25)}(?:joystick|manette|js)s?\\D{0,15}([1-8])\\D{1,12}([1-8])`);

// Spotify : « lance ma playlist Flyby », « volume de la musique à 40 », « ouvre Spotify »
const LISTE = /(?<!\p{L})(?:re)?(?:lance|mets|met|joue|démarre|demarre|passe|écoute|ecoute)s?(?:[\s-]+moi)?\s+(?:à )?(?:ma |la |une |mon )?(?:playlist|play list|liste)\s+(.+)$/iu;
const SUR_SPOTIFY = /(?<!\p{L})(?:re)?(?:lance|mets|met|joue)(?:[\s-]+moi)?\s+(.+?)\s+sur spotify\W*$/iu;

const SPOTIFY = re(`${v("ouvr affich montr", "ouvrir")} ${g(12)}\\bspotify\\b`);
const titre = (s) => s.replace(/\s+(sur|dans)\s+spotify.*$/i, "").replace(/\s*(s'il te pla[iî]t|stp|merci)\W*$/i, "").replace(/[.!?,]+$/, "").trim();
// Le nom d'une liste peut contenir une négation (« Ne me quitte pas ») : seul le début de la phrase passe la garde
function musique(brut) {
  const m = LISTE.exec(brut) || SUR_SPOTIFY.exec(brut);
  if (!m) return null;
  const tete = aplatit(brut.slice(0, m.index) + " mets " + (/^(?:pas|plus|jamais)\s/i.exec(m[1]) || [""])[0] + "x");
  return /\bmets x\b/.test(garde(tete).u) ? titre(m[1]) : null;
}

// Ce que tu entends : « monte la musique », « baisse un peu le son du jeu », « coupe le son du PC », « mets la musique à 50 »
const SONS = [["iris", /\bta voix\b|\b(?:ton|votre) (?:volume|son)\b|(?<!\b(?:je|tu|ils?|elles?|on|qui|me|te|lui) )\bparle[rsz]? (?:beaucoup |un (?:petit )?peu |bien )?(?:plus|moins) (?:fort|bas|doucement)\b/], ["discord", /\bdiscord\b|\bsons? (?:des|du) (?:copains|equipiers|gars|collegues|potes|autres|salon|vocal)\b/], ["radio", /\b(?:radio|frequence orbite)\b/],
  ["musique", /\b(?:musique|spotify|chanson|morceau)\b/], ["jeu", /\b(?:jeu|star citizen)\b/], ["pc", /\b(?:pc|ordinateur|ordi|windows)\b|\b(?:son|volume) general\b|\btout le son\b/]];
export const NOM_SON = { pc: "Son du PC", jeu: "Jeu", musique: "Musique", discord: "Discord", radio: "Radio", iris: "Ma voix" };
const SON_DIT = /\b(?:sons?|volumes?)\b/, FORCE = /\b(?:plus|moins) (?:fort|bas|doucement)\b/, REGLE = /^(?:(?:(?:allez|vas y|ok|okay|bon|et|puis|alors|maintenant|encore|tiens|he|hey|tu peux|peux tu|tu pourrais|il faut)[ ,]+)*)(?:re)?(?:monte|baisse|augmente|diminue|pousse|hausse|reduis|reduire|descends|mets|mettre|regle|passe|joue|parle)[rsz]?\b/;
const MONTE = re(v("mont augment pouss hauss"), "\\bplus fort\\b", "\\bmoins (?:bas|doucement)\\b"), BAISSE = re(v("baiss diminu", "descends descendre reduis reduire"), "\\bmoins fort\\b", "\\bplus (?:bas|doucement)\\b");
const MUET_SON = re(v("coup desactiv arret mut", "eteins eteindre")), REMET_SON = re(v("activ allum", "remets remettre remet retablis retablir rends rendre"));
const NB = { zero: 0, dix: 10, quinze: 15, vingt: 20, "vingt cinq": 25, trente: 30, quarante: 40, cinquante: 50, soixante: 60, "soixante dix": 70, "quatre vingts?": 80, "quatre vingt dix": 90, cent: 100 };
const NBS = "(\\d{1,3}|" + Object.keys(NB).sort((a, b) => b.length - a.length).join("|") + ")", NB_A = new RegExp(`\\b(?:a|sur) (?:environ )?${NBS}\\b(?! (?:minutes?|heures?|secondes?))`), NB_DE = new RegExp(`\\bde ${NBS}\\b`), NB_FIN = new RegExp(`\\b${NBS}(?: pour cent)?$`);
const nombre = (r, t) => { const m = r.exec(t), n = m ? (/^\d/.test(m[1]) ? Number(m[1]) : NB[m[1]] ?? 80) : null; return n != null && n <= 100 ? n : null; };
// → { cible, a, de, coupe } ou null ; cible vide : « monte le son », sans dire lequel
export function sonDit(u) {
  const cible = (SONS.find(([, x]) => x.test(u)) || [""])[0], dit = SON_DIT.test(u), monte = MONTE.test(u), baisse = BAISSE.test(u);
  // Ta musique chez les autres, c'est la communication externe
  if ((!cible && !dit) || (/\b(?:musique|spotify)\b/.test(u) && new RegExp(EUX).test(u))) return null;
  const ordre = REGLE.test(u), a = nombre(NB_A, u);
  if (!ordre && !dit && !(FORCE.test(u) && nbMots(u) <= 6)) return null;
  if ((ordre || dit) && /\b(?:a fond|au max(?:imum)?)\b/.test(u)) return { cible, a: 100 };
  if ((ordre || dit) && /\bau min(?:imum)?\b/.test(u)) return { cible, a: 10 };
  if (a != null) return { cible, a };
  const pas = nombre(NB_DE, u) ?? (/\b(?:peu|legerement|un poil|un chouia)\b/.test(u) ? 5 : /\b(?:beaucoup|bien|vraiment|largement|nettement)\b/.test(u) ? 20 : 10);
  if (monte !== baisse && (ordre || FORCE.test(u))) return { cible, de: monte ? pas : -pas };
  if (!dit || monte || baisse) return null;
  if (nombre(NB_FIN, u) != null) return { cible, a: nombre(NB_FIN, u) };
  return MUET_SON.test(u) ? { cible, coupe: true } : REMET_SON.test(u) ? { cible, coupe: false } : null;
}

// Écrans de Helm : « affiche le stock », « cockpit », « PC ». Les pages de COCKPIT et les onglets veulent un verbe : « énergie » seul
// n'ouvre rien, et « passe en scan » change le mode du jeu
const ECRANS = { pc: "pc", ordinateur: "pc", bord: "bord", cockpit: "bord", stock: "stock", logistique: "logistique", atelier: "logistique", "gestion cargo": "cargo", social: "social", sociale: "social", discord: "social", reglages: "reglages", parametres: "reglages" };
const ECRAN = new RegExp(`^(?:(?:affiche|montre|ouvre|va|passe|retour)(?: (?:sur|a|au|en))? )?(?:(?:la|le|les) |l')?(?:(?:vue|ecran|page|menu) )?(?:du |de la |des )?(${Object.keys(ECRANS).join("|")})$`);
const PAGES = [["bord.cruise", "vol|pilotage"], ["bord.energy", "energies?|puissances?"], ["bord.shields", "boucliers?"], ["bord.combat", "armes?|armement|combat"], ["bord.systems", "systemes?"], ["bord.quantum", "quantum|quantique|saut(?: quantique)?"], ["bord.approach", "approches?"], ["bord.scan", "scans?|scanner"], ["bord.mining", "minages?"], ["bord.salvage", "salvages?|recuperations?"], ["bord.foot", "a pied"],
  ["stock", "stocks?|fiche (?:de |du )stock"], ["logistique.courses", "courses"], ["logistique.routes", "(?:meilleures? |bonnes? )?(?:routes?|trajets?)(?: (?:commercia(?:les?|ux)|(?:de |du )?commerce|rentables?))?|commerce|trading"], ["logistique.plans", "plans?|(?:mes )?bl(?:ue?|eu|ou) ?prints?|[ck]raft(?:ing|in|e)?|fabrication"], ["logistique.plan", "planifier|planification"], ["logistique.raffinerie", "raffineries?|raffinage"], ["logistique.reputation", "reputations?"], ["cargo.missions", "(?:missions?|contrats?) de (?:transport|cargo|fret)|livraisons"], ["cargo", "(?<=(?:ecran|page|onglet|affiche|affiche le|montre|montre le|montre moi le) )cargo|gestion (?:de |du |des |de la |de l')?(?:cargo|cargaisons?|soute|fret)|tourn[eE]e(?: de (?:cargo|livraison))?"], ["hangar", "hangars?|flotte"], ["carte.reperes", "reperes?"], ["carte", "carte (?:de |d')?(?:helm|iris|des planetes)|(?<=ecran |page |ecran de la |page de la )carte|planetes"], ["touches.binds", "binds?|baindes?|touches|raccourcis"], ["touches.manettes", "manettes?|manches?|joysticks?"],
  ["volumes", "volumes|melangeur|table de mixage|mixage"], ["minuteurs", "minuteurs?|timers?"], ["ouminer", "ou miner|ou mine[rsz]?"], ["aide", "aides?"]].map(([k, m]) => [k, new RegExp(`^(?:(?:tu peux|peux tu|tu pourrais|tiens|allez|bon|ok) )*(?:re)?(?:affiche|montre|ouvre|voir|vois|va|retourne)[rsz]?(?: moi| nous)?(?: (?:sur|a|au|dans))? (?:(?:la|le|les|mes|mon|ma|nos|notre) |l')?(?:(?:vue|ecran|page|menu|onglet) )?(?:des? |du |de la |d'|de l')?(?:${m})$`)]);
const REGL = [["iris", "iris|ton caractere"], ["voix", "la voix|ta voix|le son|les voix"], ["alertes", "alertes"], ["phrases", "(?:mes |les )?phrases"], ["discord", "discord"], ["spotify", "spotify"], ["tablette", "(?:la )?tablette|(?:le )?telephone"], ["jeu", "(?:le )?jeu|star citizen"], ["touches", "(?:les )?touches"], ["surjeu", "par dessus le jeu"], ["ecran", "(?:l')?ecran"], ["profil", "(?:mon )?profil"]].map(([k, m]) => [k, new RegExp(`^(?:affiche|montre|ouvre|va)(?: moi)?(?: (?:sur|dans|a))? (?:les |aux )?(?:reglages?|parametres?) (?:de |des |du |d'|pour )?(?:la |le |les |l')?(?:${m})$`)]);
const OUVRE_LE = /\bouvre[rsz]? le hangar$/; // celui de la station
const SANS_MODULE = { hangar: "hangar", discord: "discord", spotify: "spotify", tablette: "tablette" }; // module décoché à l'installation
// « Quelle est la meilleure route commerciale ? », « trouve-moi une route rentable »
const ROUTE = /\b(?:quelles? (?:est|sont)|c'est quoi|(?:affiche|montre|ouvre|trouve|donne|cherche|propose|dis)(?:[- ]moi)?|(?:il y a|t'as|tu as|je veux|je cherche))\b.*\b(?:(?:routes?|trajets?) (?:commercia(?:les?|ux)|(?:de |du )commerce|rentables?|qui rapport\w+)|meilleure?s? (?:routes?|trajets?)(?! (?:vers|pour|jusqu|entre)))\b/;
const page = (t) => { const x = REGL.find(([, r]) => r.test(t)); return x ? "reglages." + x[0] : (PAGES.find(([, r]) => r.test(t)) || [""])[0]; };
// Sa réponse à une question d'Iris (« Dis-moi lequel ») : le premier, tous, aucun
const RANG = [/\b(?:premiere?|1(?:er|ere)?)\b/, /\b(?:deuxieme|seconde?|2(?:e|eme)?)\b/, /\b(?:troisieme|3(?:e|eme)?)\b/, /\b(?:quatrieme|4(?:e|eme)?)\b/, /\b(?:cinquieme|5(?:e|eme)?)\b/];
const VIDE_SON = /\b(?:euh|bah|ben|oui|non|alors|plutot|c'est|celui|celle|les?|la|du|de|des|ton|ta|mon|ma|son|volume|pour|dans|sur|juste|seulement|et|stp|merci|s'il te plait)\b|\b[ld]'|[ ,]/g;
const QUEL_SON = { discord: "discord", copains: "discord", equipiers: "discord", radio: "radio", frequenceorbite: "radio", musique: "musique", spotify: "musique", chanson: "musique", morceau: "musique", jeu: "jeu", starcitizen: "jeu", pc: "pc", ordinateur: "pc", ordi: "pc", windows: "pc", general: "pc", tout: "pc", toi: "iris", voix: "iris", iris: "iris" };
const UNE_PHRASE = /\b(?:j'|t'|n'|(?:je|tu|ils?|elles?|on|ne|pas|sont|etait|ont|peux|peut)\b)|(?<!c')\best\b/; // une phrase entière : ce n'est pas une réponse à sa question
const TOUS = /\b(?:tous|toutes|les deux|les trois|les quatre|tout)\b/, AUCUN = /^(?:non|aucune?|rien|personne|laisse(?: tomber)?|annule|oublie|ni l'un ni l'autre|pas (?:ca|celui la|celle la|maintenant|la peine|besoin))$/;
// Stock : une fiche préparée dans l'écran Stock, à valider au doigt. Le verbe seul ne suffit pas (« ajoute », « dépose »
// reviennent tout le temps en parlant) : il faut un mot du stock, ou une quantité avec une ressource connue.
const STOCK = [
  { re: re(v("transfer deplac")), mode: "transfer" },
  { re: re(v("retir enlev destock"), "\\bsors du stock\\b"), mode: "remove" },
  { re: re(v("ajout rajout stock depos enregistr")), mode: "add" },
];
const DU_STOCK = /\b(?:stocks?|inventaire|c?scu|entrepots?)\b/;

// ------------------------------------------------------------------ son nom
// Une phrase entendue s'adresse-t-elle à elle ? « Iris… », « dis Iris… » → la suite (ou "" si son nom seul)
// Whisper écrit parfois son nom à une lettre près (« Irisse », « Hiris », « Iriss ») : on tolère une lettre de
// différence, sauf pour un vrai mot (« pris », « gris », l'Idris…), et quelques mots d'appel avant (« dis », « hé »…).
const APPEL = new Set(["hi", "and", "hello", "please", "so", "well", "now", "tiens", "bah", "ben", "dis", "he", "hey", "eh", "ok", "okay", "alors", "bon", "euh", "oh", "allo", "salut", "bonjour", "coucou", "yo", "et", "ah"]);
const VRAIS_MOTS = new Set(["pris", "gris", "cris", "bris", "tris", "kris", "ris", "iras", "irais", "ibis", "idris", "paris", "prix"]);
// « Dis bonjour, Iris » : ces mots d'appel-là sont la demande, ils restent
const DIS_BONJOUR = /\bdis (?:bonjour|salut|coucou)$/;
// Parler d'elle n'est pas lui parler : « les sous-titres d'Iris », « je parle à Iris », « Iris elle m'a dit… ». Une virgule avant
// son nom, et c'est bien à elle. elision : « d'Iris », « l'Iris », « Iris's »
const DEVANT_ELLE = new Set((EN ? "of to in for with by on about without from that when if because the an our your like while and" : "de a dans pour avec par sur sans chez que quand si comme vers entre contre une notre votre cette car lorsque puisque").split(" "));
const elision = (brut) => /^\W*(?:d|l|c|s|qu|jusqu|lorsqu|puisqu|quoiqu)['’]/i.test(brut) || (EN && /['’]s\W*$/i.test(brut));
const D_ELLE = EN ? /^(?:she\b|told\b|said\b|was (?!that|it|there|this|the|i|my|our|he|she|they|a|an|any)|has (?:said|told|answered|been|done|just)\b|(?:does|did|has|is|was|wo|ca|could|would)n'?t\b|(?:never|always|just) \w+(?:ed|s)\b|(?:says|answers|speaks|talks|listens|thinks|hears|understands|keeps|starts|started|answered|heard|listened|replied)\b)/
  : /^(?:elle (?:m'|s'|n'|ne |me |se |a (?:dit|repond|parl|compris|entend|ecout|fait|pas|rien|encore|tout|bien|deja|fini|commence)|(?:repond|parle|comprend|ecoute|entend|dit|croit|bug)\w*\b)|(?:m'a|m'avait|n'a|n'est|n'avait|s'est|s'etait|nous a|t'a)\b|(?:a|avait|aurait) (?:dit|repond|parl|compris|entend|ecout|fait|pas|rien|encore|tout|bien|deja|fini|commence)|ne (?:m'|me |se |repond|parle|comprend|ecoute|entend|dit|fait|marche|fonctionne))/;
// Sans virgule après son nom, seulement : « Iris, elle fait combien de SCU ? » reste une question
const D_ELLE_SANS_VIRGULE = EN ? /^is (?:here|there$|great|good|bad|broken|talking|listening|speaking|not)\b/ : /^(?:elle (?:est (?!ou\b|a quel|dans combien|a combien)|fait|sait|peut|va|veut|doit|fonctionne|marche|reste|devrait|avait|etait)\b|est (?:la|pas|plus|muette|partie|perdue|vexee|bien|deja|encore|vraiment|trop|en train)(?= |$)(?! (?:radio|musique|lampe|nuit|night))|(?:repond|fonctionne|marche|comprend|entend|devrait|pourrait|croit|sait|etait|va (?:me\b(?! cherch| trouv)|te|se|nous|pas)|veut|doit)\b(?![- ](?:t[- ])?on\b))/;
const A_ELLE = EN ? /\b(?:you|your|please|thanks?)\b/ : /\b(?:tu|toi|te|t'\w+|ton|ta|tes|peux|pourrais|merci|s'il te plait)\b/;
export function adresse(text, nom) {
  const n = plat(nom).replace(/ /g, "");
  if (!n) return null;
  const leNom = (w) => w === n || (!VRAIS_MOTS.has(w) && ((n.length >= 4 && Math.abs(w.length - n.length) < 2 && ecart(w, n) <= 1) || w === "h" + n || w === n + "e" || w === n + "se" || w === n + "s" || (n === "iris" && /^(iri[sz]+e?s?|yri[sz]|hiri[sz]+|irish|irisse|iries)$/.test(w))));
  // Plus loin de son nom, mais aucun mot français : admis en tout début de phrase seulement (l'écoute légère, en jeu, les écrit souvent)
  const presque = (w) => n === "iris" && /^(?:a[iy]ri(?:e|s|es)?|eer(?:ie|y)|er(?:ie|y|is|ys)|[iy]r[eoy]s?|yoris|hyris)$/.test(w);
  // Mots d'origine (accents, ponctuation gardés) et leur forme simplifiée, alignés
  const mots = String(text).split(/\s+/).map((brut) => ({ brut, n: plat(brut).replace(/ /g, "") })).filter((x) => x.n);
  const estNom = (w, i) => leNom(w) && !elision(mots[i].brut) && !parleDElle(i), simple = (a) => a.map((x) => x.brut).join(" ").normalize("NFC").replace(/(?<!\p{L})à(?!\p{L})/giu, "_").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`´]/g, "'").toLowerCase().replace(/^[^a-z_]+/, ""); // « à » reste à part de « a »
  const parleDElle = (i) => {
    const avant = mots[i - 1], apres = simple(mots.slice(i + 1)), virgule = /[,;:.!?…]$/.test(mots[i].brut);
    if (avant && !/[,;:.!?…]$/.test(avant.brut) && DEVANT_ELLE.has(avant.n) && !(EN && avant.n === "and" && i === 1)) return true;
    return D_ELLE.test(apres) || (!virgule && D_ELLE_SANS_VIRGULE.test(apres));
  };
  const colle = (a) => a.map((x) => x.brut).join(" ").replace(/^[\s,.!?:;…-]+|[\s,.!?:;…-]+$/g, "").trim();
  // Au début (après « dis », « hé »…) : le plus courant
  for (let i = 0; i < Math.min(mots.length, 4); i++) {
    if (estNom(mots[i].n, i) || (presque(mots[i].n) && !parleDElle(i))) return colle(DIS_BONJOUR.test(mots.slice(0, i).map((x) => x.n).join(" ")) ? [...mots.slice(0, i), ...mots.slice(i + 1)] : mots.slice(i + 1));
    if (!APPEL.has(mots[i].n)) break;
  }
  // À la fin : « sors le train, Iris »
  if (mots.length > 1 && estNom(mots[mots.length - 1].n, mots.length - 1)) return colle(mots.slice(0, -1));
  // Dans une phrase courte : « bon Iris tu peux sortir le train ». Une virgule, un « tu » ou un ordre : « je mets Iris en route » n'est pas pour elle
  const pourElle = (i) => /[,;:.!?…]$/.test(mots[i].brut) || (i > 0 && /[,;:.!?…]$/.test(mots[i - 1].brut)) || A_ELLE.test(simple(mots)) || EN || new RegExp(`^(?:${IMPER}|dis|dites|joue)\\b`).test(aplatit(mots.map((x) => x.brut).join(" ")));
  if (mots.length <= 8 && n.length >= 4) for (let i = 0; i < mots.length; i++) if (estNom(mots[i].n, i) && pourElle(i)) return colle([...mots.slice(0, i).filter((x) => !APPEL.has(x.n)), ...mots.slice(i + 1)]);
  return null;
}

// ------------------------------------------------------------------ « dis bonjour »
// « Ne dis plus ça », « je ne veux plus que tu dises ça » : sa dernière phrase ne revient plus. « Dis pas ça » reste une conversation
const PLUS_CA = /^(?:(?:s'il te plait|bon|ok|hey|he|non) )*(?:(?:ne |n')?(?:me |nous )?(?:dis|redis|repete|ressors) (?:plus jamais|plus|jamais) (?:ca|cela|cette phrase|celle la)|(?:je )?(?:ne )?veux plus (?:t'entendre (?:me )?(?:dire|redire)|que tu (?:me )?(?:dises|redises|repetes|ressortes)|entendre) (?:ca|cela|cette phrase|celle la)|arrete de (?:me )?(?:dire|redire|repeter|ressortir) (?:ca|cette phrase|celle la)|oublie cette phrase)\b/;
const SALUE = /^(?:(?:tiens|allez|alors|bon|et|ben|bah|eh|he|hey|ok|vas y|tu peux|tu veux bien|peux tu|il faut que tu|faut que tu|je veux que tu|j'aimerais que tu)[ ,]+)*(?:dis(?:es)?|dit|dire|fais|souhaites?)(?: (?:moi|nous|leur|lui|un|le|donc|voir|gentiment))* (bonjour|bonsoir|salut|coucou)\b/;
// → { soir, x } : x = le prénom, s'il n'y en a qu'un (« à Thomas ») ; « à tout le monde », « aux gars » : personne en particulier
export function salue(u, brut) {
  const m = SALUE.exec(u);
  if (!m) return null;
  const a = /\b(?:bonjour|bonsoir|salut|coucou)\b[\s,]*[àa]\s+([^,.!?;:]+)/i.exec(String(brut)), x = a ? a[1].replace(/\s+s'il te pla[iî]t.*$/i, "").trim() : "", n = plat(x);
  return { soir: m[1] === "bonsoir", x: x && n.split(" ").length <= 2 && !/^(?:tous|toutes|tout|toute|la|le|les|l'|mes|mon|ma|nos|notre|ces|cette|ce|ton|ta|tes|eux|elles?|lui|moi|nous|vous|ceux)\b/.test(n) && !/^l['’]/i.test(x) ? x[0].toUpperCase() + x.slice(1) : "" };
}

// ------------------------------------------------------------------ les actions et la table des routes
// I : S (réglages), trame() (télémétrie), emet (bus), H (Helm : touches, Spotify, suivi de tête), feu (commande au jeu),
// dire, parole() (dire, sauf si on l'a fait taire entre-temps), montre, retient (mémoire), remplis ({c}…), ack et refuse
// (ses réponses), MISSION (le contrat suivi), COURSES (ta liste de courses), CARGO (ta tournée), SOUTE (son vaisseau, ses livraisons), CARTE (l'écran CARTE), MINUTEUR, MES (tes phrases), HANGAR (tes vaisseaux), ACHAT, EXT (communication externe), RADIO, son(cible, …) (un volume), autoland({ parti, dit }),
// dodo() (la désactiver), aide() (ouvrir l'aide), ensuite(question, à faire si c'est oui) (demandé quand elle a fini de parler), souffle(clé) (vrai la première fois), retenue() (demande de décollage en
// attente), decolle(oui, plein), verifie, pose() (posé au sol), confirme(question, à faire si c'est oui), tour (demande à la station), suite(jusqu'à : elle attend une précision), frein(oui), freinSerre(), minerai (texte → minerai), signal (minerai → son nom au radar), ouMiner, fiche
export function creerOrdres(I) {
  const { S, H } = I, tire = (a) => a[Math.floor(Math.random() * a.length)];
  const etiquette = (id, label) => { const o = ORDRE.get(id); return o ? { id, label: o.l } : { id: "", label: label || id }; };

  // Elle a posé une question : ta réponse est attendue, avec ou sans son nom. fait(phrase) → vrai si c'en était une
  let attente = { fin: 0, fait: null };
  const attends = (fait, apres = false) => { attente = { fin: Date.now() + 20000, fait, apres }; I.suite(attente.fin); };
  const attendue = () => Date.now() < attente.fin && attente.fait;

  // Le mode où tu en es, d'après le jeu : « NAVIGATION » ou « SCM », et celui de ton poste
  const mmLa = () => String((((((I.trame() || {}).vehicle || {}).state || {}).master_mode || {}).mode) || "").replace(/^.*MASTER_MODE_/, "");
  const opLa = () => String(((((I.trame() || {}).actor || {}).state || {}).operator_mode) || "").replace("ACTOR_OPERATOR_MODE_", "");
  const MODES = { v_master_mode_set_nav: [mmLa, "NAVIGATION"], v_master_mode_set_scm: [mmLa, "SCM"], v_set_scan_mode: [opLa, "SCANNING"], v_set_mining_mode: [opLa, "MINING"], v_set_salvage_mode: [opLa, "SALVAGE"], v_set_quantum_mode: [opLa, "QUANTUM_NAVIGATION"] };
  // Refusé : une de ses réponses à voix haute, et la vraie raison à l'écran
  const RAISON = { FILTERED: "Le jeu est dans un menu ou une cinématique.", RATE_LIMITED: "Trop vite : redis-le dans un instant.", TROP_VITE: "C'est déjà en cours.", MAP_INACTIVE: "Le jeu ne le permet pas ici.", OFFLINE: "Le jeu n'est pas relié à Helm.", TOUCHE: "Il manque la touche du jeu : Réglages, Touches.", MODE: "Pas dans ce mode de vol." };
  const refus = (r, dire) => { const p = I.refuse(), t = r && RAISON[r.status]; return dire(p, t ? { ecrit: `${p} ${t}` } : undefined); };

  // Gimbals, staggered, cruise : le jeu n'a qu'une bascule. « Coupe le staggered » alors qu'il l'est déjà : rien ne part
  function deja(c, u) {
    const b = BOUTONS.get(c.action), s = b && b.state ? b.state(I.trame() || {}) : "na";
    return new RegExp(ARRETE).test(u) ? s === "off" : new RegExp(MARCHE).test(u) && (s === "on" || s === "veille");
  }
  async function auJeu(c, sur = false) {
    const veh = ((I.trame() || {}).vehicle || {}).state || {}, mm = (veh.master_mode || {}).mode || "", p = veh.power;
    if (c.coupe && !sur && !I.pose()) return I.confirme(`On est en l'air. Je coupe vraiment ${c.coupe} ?`, () => auJeu(c, true));
    // Rallumer les moteurs seuls ne sert que si le reste tourne. « Allume les moteurs » : toujours la mise en route complète
    if (p && c.action === "v_power_set_thrusters_on" && p.powerplants === false) c = JEU.find((x) => x.action === "v_flightready");
    const dire = I.parole(), alt = c.enNav && mm.endsWith("NAVIGATION") ? c.enNav : null, x = alt || c, M = MODES[x.action];
    if (M && M[0]() === M[1]) return dire(tire(["On y est.", "C'était déjà fait."]), { ecrit: `On y est déjà : ${c.label.replace(/^M/, "m")}.` });
    if (x.action === "v_set_flight_mode") return enVol(c, dire);
    const r = await I.feu({ action: x.action, label: x.label, via: "voix" });
    if (!r || r.status !== "OK") { console.warn("[iris] ordre vocal refusé :", x.action, r && r.status, (r && r.message) || ""); return refus(r, dire); }
    // Consigne (« redis mode combat… ») : dite telle quelle ; sinon une des réponses de la commande
    if (alt) return dire(I.remplis(tire(x.ok)), { keep: true });
    const a = I.ack(x.action, x.ok);
    if (x.sansRetour) return dire(a, { ecrit: `${a} Le jeu ne dit pas si c'est fait.` });
    if (x.action === "v_set_scan_mode" && I.souffle("scan")) dire(`${a} Pour revenir, dis « quitte le scan ».`, { keep: true, sinon: [a] }); else dire(a);
    // NAV et SCM mettent quelques secondes à s'échanger
    if (M && M[0]() && !(await jusque(() => M[0]() === M[1], M[0] === mmLa ? 8000 : 2500))) { console.warn("[iris] mode pas suivi :", x.action, M[0]()); dire("Le jeu n'a pas suivi.", { keep: true, ecrit: `Le jeu n'a pas suivi : on n'est pas en ${c.label.replace(/^M/, "m")}.`, sinon: ["Ça ne passe pas, le jeu refuse."] }); }
  }
  // Retour au pilotage. Le jeu garde parfois son mode : redit, c'est la commande de ce mode qui le referme (une phrase = une commande)
  const SORT = { SCANNING: ["v_set_scan_mode", "le scan"], MINING: ["v_set_mining_mode", "le minage"], SALVAGE: ["v_set_salvage_mode", "le salvage"], QUANTUM_NAVIGATION: ["v_set_quantum_mode", "le quantum"] };
  let colle = "", colleLe = 0;
  async function enVol(c, dire) {
    const avant = opLa(), s = SORT[avant], encore = s && colle === avant && Date.now() - colleLe < 30000;
    colle = "";
    const r = await I.feu({ action: encore ? s[0] : c.action, label: encore ? "Quitter " + s[1] : c.label, via: "voix" });
    if (!r || r.status !== "OK") return refus(r, dire);
    if (!s) return dire(I.ack(c.action, c.ok));
    if (await jusque(() => opLa() !== avant, 2500)) return dire(I.ack(c.action, c.ok));
    if (!encore) { colle = avant; colleLe = Date.now(); }
    return dire(encore ? "Le jeu ne veut pas." : `Le jeu a gardé ${s[1]}. Redis-le, et je le referme autrement.`, { keep: true, sinon: ["Ça ne passe pas, le jeu refuse."] });
  }
  const jusque = async (vrai, ms) => { for (let t = 0; t < (I.attente == null ? ms : I.attente); t += 250) { if (vrai()) return true; await new Promise((r) => setTimeout(r, 250)); } return vrai(); };
  // Le saut quantique. Prêt : la commande part, et elle attend que le jeu parte vraiment. Pas prêt : elle dit ce qui manque,
  // et préviendra (réaction « qtPret »). Elle ne saute jamais d'elle-même. Redit dans les vingt secondes : elle l'envoie quand même.
  let redis = -1e9;
  const etatQt = () => { const x = ((I.trame() || {}).vehicle || {}).state || {}, qt = x.quantum_travel; return qt ? { s: String(qt.state || "").replace("QUANTUM_TRAVEL_STATE_", ""), route: qt.spool_ratio, cal: qt.calibration_ratio, nav: !/SCM/.test((x.master_mode || {}).mode || "") } : null; };
  const jusqua = async (vrai, ms) => { for (let t = 0; t < ms; t += 250) { if (vrai(etatQt() || {})) return true; await new Promise((r) => setTimeout(r, 250)); } return vrai(etatQt() || {}); };
  const pourcent = (r) => Math.floor(r * 100) + " pour cent";
  async function saut(c) {
    const e = etatQt(), dire = I.parole(), encore = Date.now() - redis < 20000;
    if (!e) return auJeu(c, true);
    const envoie = async (action, label, dit) => { const r = await I.feu({ action, label, via: "voix" }); return r && r.status === "OK" ? dire(dit) : refus(r, dire); };
    if (e.s === "TRAVELING") return dire("On est déjà en saut. Dis « coupe le saut » si tu veux l'arrêter.");
    if (!e.nav) return envoie("v_master_mode_set_nav", "Mode NAV", "On est en SCM. Je passe en NAV : redis « saut » dans un instant.");
    if (e.s === "OFF") return envoie("v_set_quantum_mode", "Mode quantum", "Le moteur quantique dormait. Je l'allume, et je te dis quand c'est prêt.");
    if (e.s === "COOLDOWN" && !encore) { redis = Date.now(); return dire("Le moteur quantique refroidit encore. Je te dis quand c'est prêt."); }
    if (!encore && e.route != null && e.route < 0.995) { redis = Date.now(); return dire(`Le moteur quantique se met en route : ${pourcent(e.route)}. Je te dis quand c'est prêt.`); }
    if (!encore && e.cal != null && e.cal < 0.995) { redis = Date.now(); return dire(e.cal > 0 ? `Calibrage à ${pourcent(e.cal)}. Garde le nez sur la destination.` : "Pas de calibrage. Vise ta destination, et je te dis quand c'est prêt."); }
    redis = -1e9;
    const r = await I.feu({ action: c.action, label: c.label, via: "voix" });
    if (!r || r.status !== "OK") { console.warn("[iris] saut refusé :", r && r.status, (r && r.message) || ""); return refus(r, dire); }
    if (!(await jusqua((x) => /ALIGNING|TRAVELING/.test(x.s), I.attente == null ? 6000 : I.attente))) return dire("Le saut n'est pas parti. Vise bien la destination, et redis-le.", { keep: true });
    if ((etatQt() || {}).s === "ALIGNING") dire(I.ack(c.action, c.ok)); // déjà en route : sa réaction au départ suffit
  }
  async function coupeSaut() {
    const e = etatQt(), dire = I.parole();
    if (!e || e.s !== "TRAVELING") return dire("On n'est pas en saut quantique.");
    const r = await I.feu({ action: "v_toggle_qdrive_engagement", label: "Couper le saut", via: "voix" });
    if (!r || r.status !== "OK") return refus(r, dire);
    dire((await jusqua((x) => x.s !== "TRAVELING", I.attente == null ? 5000 : I.attente)) ? tire(["Saut coupé. On est au milieu de nulle part.", "C'est coupé. On ressort ici."]) : "Je l'ai demandé, mais le saut continue.");
  }
  // Le même atterrissage que la touche AUTOLAND de COCKPIT (core/vaisseau.js) : elle dit s'il descend, s'il est trop haut, ou s'il refuse
  async function autoland() {
    const dire = I.parole();
    if (!S("flight.autoland", "")) return dire("Il me faut la touche du jeu pour ça, dans les réglages.");
    const r = await I.autoland({ parti: () => dire(I.ack("flight.autoland", ["Atterrissage automatique demandé.", "Je demande l'atterrissage automatique. Garde un œil dessus."])), dit: (t) => dire(t, { keep: true }) });
    if (r === "touche") dire(I.refuse());
  }
  // Une touche du jeu, réglée dans Réglages › Star Citizen › Touches
  async function appuie(k, cle, ok, ms = 60) {
    const dire = I.parole();
    if (!k) return dire("Il me faut la touche du jeu pour ça, dans les réglages.");
    const r = await H.keys.combo(k, ms);
    if (r && (r.ok === false || r.error)) { console.warn("[iris] touche refusée :", cle, r.msg || r.error); return dire(I.refuse()); }
    if (cle.startsWith("pw.")) I.emet("energie-voix", cle.slice(3)); // l'écran ÉNERGIE suit
    dire(I.ack(cle, ok));
  }
  const energie = (c) => {
    const k = S("power." + c.key, "");
    if (!k && /Up$/.test(c.key)) return I.parole()(tire(PAS_ENCORE));
    return appuie(k, "pw." + c.key, c.ok);
  };
  // La musique à la voix passe par Windows, jamais par le compte Spotify : ses conditions l'interdisent depuis le 7 janvier 2027.
  // Si Windows ne connaît aucun lecteur, ou ne répond pas : sa touche multimédia
  const lecteur = (quoi) => H.mix.lecteur(quoi).catch(() => null);
  async function aLaTouche(c, t = "") {
    if (!c.key.startsWith("=")) return appuie(S(c.abs ? c.key : "foot." + c.key, ""), c.key, c.ok, c.ms);
    const a = { "=media_next": "next", "=media_prev": "prev" }[c.key] || (/\b(?:pause|coupe|arrete|stoppe)/.test(t) ? "pause" : /\b(?:mets|re?lance|reprends|remets)/.test(t) ? "play" : "toggle");
    if (a === "pause" || a === "play") return lecture(a === "pause");
    const dire = I.parole(), r = await lecteur(a);
    return r && r.fait ? dire(I.ack(c.key, c.ok)) : appuie(c.key.slice(1), c.key, c.ok);
  }
  // Pause ou lecture, jamais l'inverse : la touche de Windows, elle, relancerait une musique déjà en pause. Un épisode de la
  // radio en cours : la pause l'arrête et laisse le silence.
  async function lecture(pause) {
    const cle = pause ? "musique.pause" : "musique.lecture", ok = pause ? ["En pause."] : ["C'est reparti."];
    if (I.RADIO.enCours()) { if (!pause) return I.RADIO.passer(true); const dire = I.parole(); I.RADIO.taire(); return dire(I.ack(cle, ok)); }
    const dire = I.parole(), r = await lecteur(pause ? "pause" : "play");
    if (r && r.fait) return dire(I.ack(cle, ok));
    if (pause && r && r.ok) return dire(tire((r.etat === "rien" ? ["Rien ne joue."] : ["C'est déjà en pause.", "Déjà en pause, {c}.", "Rien ne joue."]).map(I.remplis)));
    if (r && r.ok && r.etat === "joue") return dire(tire(["Ça joue déjà.", "La musique tourne déjà, {c}."].map(I.remplis)));
    return appuie("media_play", cle, ok);
  }
  // Frein à main (touche « Spacebrake » gardée enfoncée par Helm) : une phrase = serrer, ou desserrer
  async function frein(oui) {
    const dire = I.parole(), r = await I.frein(oui);
    if (r === "ok" && oui) { const a = I.ack("brake.on"); return dire(a, { ecrit: `${a} Pour le lâcher : « ${S("assistant.name") || "Iris"}, desserre le frein ».` }); }
    dire(r === "ok" ? I.ack("brake.off") : r === "deja" ? I.remplis(tire(oui ? ["Il est déjà serré.", "Déjà serré, {c}.", "Il l'est déjà."] : ["Il n'est pas serré.", "Le frein est déjà lâché, {c}.", "Rien à desserrer."]))
      : r === "bord" ? "Tu n'es pas aux commandes." : I.refuse());
  }
  // Les clips de Helm. sec : ce qu'il faut garder, 0 : tout ce que les réglages gardent
  const enMots = (s) => { const m = Math.floor(s / 60), r = s % 60, u = (n, x) => `${n === 1 ? (EN ? "one" : "une") : n} ${x}${n > 1 ? "s" : ""}`; return [m && u(m, "minute"), (r || !m) && u(r, EN ? "second" : "seconde")].filter(Boolean).join(" et "); };
  async function film(quoi, sec = 0) {
    const dire = I.parole(), C = I.CLIPS, r = await (quoi === "clip" ? C.garde(sec) : quoi === "clip.on" ? C.demarre() : C.arrete());
    if (!r.ok) return dire(r.msg + ".");
    if (quoi === "clip.on") return dire(r.deja ? "Je filme déjà." : tire(["Je filme.", "Ça tourne.", "Silence… on tourne. Enfin, pas toi : moi.", "Enregistrement lancé."]));
    const ou = r.repli ? " Ton dossier ne répond pas, il est dans Vidéos, Helm." : "";
    dire(quoi === "clip" ? I.ack("util.clip") + (sec && r.sec < sec - 5 ? ` Il n'y avait que ${enMots(r.sec)}.` : "") + ou : `Coupé. ${enMots(r.sec)[0].toUpperCase() + enMots(r.sec).slice(1)} de film.${ou}`);
  }
  // « Clip » : celui de Helm si ses clips sont allumés, sinon celui de Discord
  async function clip(sec = 0) {
    if (I.CLIPS.actif()) return film("clip", sec);
    const dire = I.parole(), k = S("discord.clipKey", "");
    if (!k) return dire("Allume les clips dans les réglages, ou donne-moi le raccourci de clip de Discord.");
    const r = await H.keys.combo(k, 60, true); // Discord : pas besoin du jeu devant
    dire(r && (r.ok === false || r.error) ? "Le clip n'est pas parti." : I.ack("util.clip"));
  }
  // Ta liste de courses : elle la lit, dit l'étape d'après, note ou raye une ligne
  async function courses(m) {
    if (m.montre) va("logistique", { view: "courses" });
    const dire = I.parole(), r = await I.COURSES.repond(m).catch((e) => { console.warn("[courses]", e.message); return { dit: "Je n'arrive pas à lire ta liste de courses." }; });
    if (r.montre && !m.montre) va("logistique", { view: "courses" });
    dire(r.dit, { keep: true });
  }
  // Ta tournée de cargo : quoi charger, où poser la caisse, l'arrêt d'après. Elle parle et montre ; c'est toi qui portes
  function cargo(m) {
    const dire = I.parole(), r = I.CARGO.repond(m);
    if (r.montre) va("cargo", { view: "tour" });
    return dire(r.dit, { keep: true });
  }
  // Le vaisseau, le module, la porte, une livraison en plus
  async function regleCargo(m) {
    const dire = I.parole(), r = await I.SOUTE.repond(m).catch((e) => { console.warn("[cargo]", e.message); return { dit: "Je n'arrive pas à régler ta tournée." }; });
    if (r.fiche) I.SOUTE.prepare(r.fiche);
    va("cargo", { view: "tour" }); dire(r.dit, { keep: true });
  }
  // L'écran CARTE de Helm : un astre, un lieu, un repère
  async function carte(m) {
    const dire = I.parole(), r = await I.CARTE.repond(m).catch((e) => { console.warn("[carte]", e.message); return { dit: "Je n'arrive pas à lire la carte." }; });
    if (r.vue) va("carte", { view: r.vue });
    dire(r.dit, { keep: true });
  }
  // Plusieurs minuteurs, ou une durée qu'elle ne connaît pas : elle demande, et ta phrase suivante répond
  // Une position de caméra du jeu : y aller, ou y garder la vue. Le jeu ne dit rien de sa caméra
  async function camera(m) {
    const dire = I.parole();
    if (m.quoi === "base") return dire((await I.CAMERA.base()) ? "Vue de base." : I.refuse(), { sinon: ["C'est fait.", "Voilà."] });
    if (!I.CAMERA.prete()) return dire("Il me faut la touche du jeu pour ça, dans les réglages.");
    if (!m.n) {
      attends((t) => { if (AUCUN.test(t)) { I.dire("D'accord."); return true; } const n = I.CAMERA.numero(t); if (!n) return false; camera({ ...m, n }); return true; });
      return dire("En quelle position ? De un à neuf.", { keep: true, sinon: ["Laquelle ?"] });
    }
    if (!(await (m.quoi === "garde" ? I.CAMERA.garde(m.n) : I.CAMERA.rappelle(m.n)))) return dire(I.refuse());
    if (m.quoi !== "garde") return dire(`Position ${m.n}.`, { sinon: ["C'est fait.", "Voilà."] });
    dire(`C'est gardé en position ${m.n}.`, { ecrit: `Position ${m.n} envoyée au jeu, il ne me répond pas. Dis « position ${m.n} » pour vérifier.`, sinon: ["C'est fait."] });
  }
  function rada(oui) {
    const dire = I.parole();
    if (I.basVol() === oui) return dire(oui ? "On y est déjà." : "On n'est pas en Radada.", { sinon: ["C'était déjà fait."] });
    dire(I.motRadada(oui, !!I.radada(oui)), { sinon: ["C'est fait."] });
  }
  function minuteur(m) {
    const r = I.MINUTEUR.fait(m) || {}, dit = typeof r === "string" ? r : r.dit;
    if (r.choix) attends((t) => {
      if (AUCUN.test(t)) { I.dire("D'accord."); return true; }
      if (TOUS.test(t)) { minuteur({ ...m, nom: "", tous: true }); return true; }
      const mots = plat(t).split(" "), i = RANG.findIndex((x) => x.test(t)), x = r.choix.find((n) => plat(n).split(" ").some((k) => k.length > 2 && !/^(?:minuteur|minute|timer)$/.test(k) && mots.some((a) => a === k || (k.length > 4 && ecart(a, k) <= 1)))) || r.choix[i];
      if (!x) return false;
      minuteur({ ...m, nom: x });
      return true;
    });
    if (r.duree) attends((t, brut) => { const p = I.MINUTEUR.minutes(brut); if (!p) return false; minuteur({ quoi: "lance", nom: r.duree, min: p }); return true; });
    return I.dire(dit, { keep: true });
  }
  const va = (id, plus) => I.emet("go", { id, manual: true, ...plus });
  // Une page de Helm : « bord.energy », « logistique.courses », « volumes »
  function ouvre(k) {
    const [id, view] = k.split(".");
    if (k === "minuteurs") return I.MINUTEUR.ouvre();
    if (k === "aide") return I.aide();
    if (k === "ouminer") { va("bord", { view: "mining" }); return setTimeout(() => I.emet("ore-where", { id: null }), 400); }
    return va(id, view ? { view } : undefined);
  }
  // Un volume : ton ordre passe avant la baisse automatique de Helm (core/mixer.js)
  async function son(m) {
    const dire = I.parole();
    if (!m.cible) {
      attends((t) => { if (AUCUN.test(t)) { I.dire("D'accord."); return true; } const c = QUEL_SON[t.replace(VIDE_SON, "")]; if (!c) return false; son({ ...m, cible: c }); return true; });
      return dire("Quel son ? Le jeu, la musique, Discord, la radio, ma voix, ou tout le PC ?", { keep: true, sinon: ["Lequel ?"] });
    }
    const r = await I.son(m.cible, m);
    if (!r || !r.ok) return dire(((r && r.msg) || "Je n'ai pas pu changer ce son") + ".");
    dire(r.coupe && m.cible !== "radio" ? `${NOM_SON[m.cible]} : coupé.` : `${NOM_SON[m.cible]} à ${r.v}.`, { sinon: ["C'est fait.", "Voilà."] });
  }
  // Les actions de Helm (« helm:… » dans data/ordres.js)
  const HELM = {
    rocher: () => { const r = I.ROCHER.repond(); I.dire(r.dit, { keep: true }); if (r.montre) { va("bord", { view: "mining" }); I.ROCHER.ouvre(); } },
    depart: () => I.verifie(), reglage: () => I.monReglage(), atc: () => I.tour(), clip: () => clip(), "clip.on": () => film("clip.on"), "clip.off": () => film("clip.off"), acheter: () => I.ACHAT.ouvre(), session: async (quoi) => { const dire = I.parole(), t = await I.SESSION.raconte(quoi); I.emet("revoir-session", quoi === "toujours" ? { toujours: true } : undefined); dire(t, { keep: true }); }, spotify: () => I.emet("go", { id: "spotify" }),
    vue: async () => { const dire = I.parole(), r = await H.ht.center(); dire(r && r.ok === false ? "Je n'arrive pas à recentrer." : I.ack("util.center")); },
    mission: (quoi = "lire") => I.dire(I.MISSION.lit(quoi), { keep: true }),
    courses: () => courses({ quoi: "liste" }), "courses.suite": () => courses({ quoi: "suite" }),
    cargo: () => cargo({ quoi: "quoi" }), "cargo.ou": () => cargo({ quoi: "ou" }), "cargo.apres": () => cargo({ quoi: "apres" }), "cargo.arret": () => cargo({ quoi: "arret" }), "cargo.reste": () => cargo({ quoi: "reste" }), "cargo.fini": () => cargo({ quoi: "fini" }),
    "minuteur.on": () => minuteur({ quoi: "lance" }), "minuteur.combien": () => minuteur({ quoi: "combien" }), "minuteur.off": () => minuteur({ quoi: "stop" }),
    "voix.off": () => I.voix(false), "voix.on": () => I.voix(true), dodo: () => I.dodo(), "tete.on": () => I.tete(true), "tete.off": () => I.tete(false),
    "son.plus": () => son({ cible: "", de: 10 }), "son.moins": () => son({ cible: "", de: -10 }),
    "saut.coupe": coupeSaut, autoland, "frein.on": () => frein(true), "frein.off": () => frein(false), frein: () => frein(!I.freinSerre()),
    "ext.on": async () => { if (I.EXT.etat.on) return I.dire("Elle est déjà ouverte. Ils t'entendent, et moi aussi."); await I.EXT.demarre(); },
    "ext.off": async () => { if (!I.EXT.etat.on) return I.dire("Elle est déjà coupée. On est entre nous."); const dire = I.parole(); await I.EXT.arrete(); dire(tire(["Coupée. On est de nouveau entre nous.", "Voilà, ils ne m'entendent plus. On peut parler d'eux.", "Communication externe coupée."])); },
    "ext.musique.on": async () => { const dire = I.parole(); if (await I.EXT.musique(true)) dire(tire(["Ta musique part dans le salon. Je décline toute responsabilité.", "C'est parti. Ils vont enfin savoir ce que je supporte.", "Musique envoyée à l'équipage."])); },
    "ext.musique.off": async () => { const dire = I.parole(); await I.EXT.musique(false); dire(tire(["Ils ne l'entendent plus. Toi, si.", "Retirée du salon. Tu la gardes pour toi.", "C'est coupé chez eux."])); },
  };
  // Discord : relié, Helm demande l'état voulu (jamais l'inverse par erreur) ; sinon il envoie le raccourci réglé
  const surDiscord = (quoi, voulu, ok, deja) => async () => {
    const dire = I.parole(), r = await I.discord(quoi, voulu);
    if (!r || r.ok === false || r.error) { console.warn("[iris] Discord :", (r && (r.msg || r.error)) || "pas de réponse"); return dire(r && r.msg ? r.msg + "." : I.refuse()); }
    dire(r.deja ? tire(deja) : r.touche || quoi === "live" ? tire(["Raccourci envoyé à Discord.", "C'est parti chez Discord."]) : tire(typeof ok === "function" ? ok() : ok));
  };
  Object.assign(HELM, {
    "discord.micro.off": surDiscord("mute", true, () => (I.EXT.etat.on ? ["Micro coupé. Ils ne m'entendent plus non plus.", "Coupé, pour toi comme pour moi."] : ["Micro coupé.", "Ils ne t'entendent plus. Moi, si.", "Coupé. Tu peux dire du mal d'eux."]), ["Il est déjà coupé.", "Déjà fait, ils ne t'entendent pas."]),
    "discord.micro.on": surDiscord("mute", false, ["Micro ouvert. Ils t'entendent.", "C'est ouvert, fais attention à ce que tu dis."], ["Il est déjà ouvert.", "Ils t'entendent déjà."]),
    "discord.son.off": surDiscord("deaf", true, ["Le son de Discord est coupé.", "Tu ne les entends plus. Profite du silence."], ["Il est déjà coupé.", "Tu ne les entends déjà plus."]),
    "discord.son.on": surDiscord("deaf", false, ["Le son de Discord est revenu.", "Tu les entends de nouveau. Désolée."], ["Tu les entends déjà.", "Le son est déjà là."]),
    "discord.live": surDiscord("live"),
  });
  Object.assign(HELM, { "radada.on": () => rada(true), "radada.off": () => rada(false), cameras: () => { I.CAMERA.ouvre(); I.dire("Voilà.", { sinon: ["Voilà."] }); } });
  for (let n = 1; n <= 9; n++) HELM["camera." + n] = () => camera({ quoi: "rappelle", n });
  HELM["camera.base"] = () => camera({ quoi: "base" });
  // La liste fermée, avec ce que fait chaque ordre : tes phrases à toi et l'IA locale ne peuvent rien lancer d'autre
  const ACTIONS = new Map(ORDRES.map(({ id }) => {
    const k = id.indexOf(":"), sorte = id.slice(0, k), n = id.slice(k + 1);
    const c = sorte === "jeu" ? JEU.find((x) => x.action === n) : sorte === "energie" ? ENERGIE.find((x) => x.key === n) : sorte === "touche" ? TOUCHES.find((x) => x.key === n) : null;
    const fait = sorte === "helm" ? HELM[n] || (n.startsWith("go.") ? () => ouvre(n.slice(3)) : null) : c && { jeu: () => (n === "v_toggle_qdrive_engagement" ? saut(c) : auJeu(c)), energie: () => energie(c), touche: () => aLaTouche(c) }[sorte];
    if (!fait) console.warn("[iris] ordre sans action :", id);
    return [id, fait];
  }).filter(([, fait]) => fait));

  // « Où acheter un Torrent trois ? » : le prix, la boutique, la plus proche ; la fiche s'ouvre avec toutes les autres.
  // Elle a demandé « lequel ? » : la phrase suivante précise, si ce n'est pas un ordre
  function achat(texte) {
    const dire = I.parole();
    return I.ACHAT.repond(texte).then(({ dit, r, vide }) => {
      if (r && r.objets && r.objets.length) I.ACHAT.ouvre(r, r.objets[0] && r.mots.length ? r.objets[0].nom : r.sorte);
      if (/(?:Lequel |Which one)\?$/.test(dit) || vide) attends((t, brut) => {
        if (AUCUN.test(t)) { I.dire("D'accord."); return true; }
        const i = RANG.findIndex((x) => x.test(t)), o = !vide && r && r.objets && r.objets[i];
        achat(o ? texte + " " + o.nom : ((vide ? "" : texte) + " " + brut).trim());
        return true;
      }, true);
      dire(dit, { keep: true });
    }).catch((e) => { console.warn("[prix]", e.message); dire("Je n'ai pas réussi à lire les prix."); });
  }
  const minerais = (t) => [...new Map(plat(t).split(" ").map((m) => I.minerai(m)).filter((o) => o && I.signal(o)).map((o) => [o.id, o])).values()];
  const article = (n) => (EN ? "" : /^[aeiouyhé]/i.test(n) ? "l'" : /ite$|^glace/i.test(n) ? "la " : "le ") + n.toLowerCase();
  function guette(l, t) {
    I.emet("ore-target", { names: l.map((o) => I.signal(o)), add: /\b(?:aussi|en plus|ajoute)/.test(t) });
    I.dire(l.length === 1 ? `Compris, je guette ${article(l[0].fr)}.` : `Compris, je guette ${l.length} minerais.`);
  }
  function ouTrouver(o) {
    va("bord", { view: "mining" });
    setTimeout(() => I.emet("ore-where", { id: o.id }), 400);
    I.dire(I.ouMiner(o));
  }
  async function episode(quoi) { const dire = I.parole(), r = await I.RADIO.maintenant(quoi, true); if (!r.ok) dire(r.msg + "."); }
  async function inverse([, a, b]) { const dire = I.parole(), r = await H.keys.console(`pp_resortdevices joystick ${a} ${b}`); dire(r && r.ok === false ? r.msg : `Joysticks ${a} et ${b} échangés.`); }
  // Une playlist ne se lance plus à la voix (conditions de Spotify) : elle ouvre la fenêtre, et ton doigt choisit
  const playlist = () => { HELM.spotify(); I.dire(tire(["Les playlists se lancent au doigt. Je te les ouvre.", "Choisis-la du doigt, {c}. Elles sont là."].map(I.remplis))); };

  // « C'est quoi le prêt de mon Orion ? », « combien vaut mon hangar ? » : elle répond, et l'écran suit
  function hangar(m) {
    if (m.quoi === "ouvre") return va("hangar");
    const dire = I.parole();
    return I.HANGAR.repond(m).then((t) => dire(t, { keep: true })).catch((e) => { console.warn("[hangar]", e.message); dire("Je n'arrive pas à lire ton hangar."); });
  }
  const mienne = (strict) => ({ brut }) => { const p = I.MES.trouve(brut, strict); return p && ACTIONS.has(p.action) ? p : null; };
  const deMoi = { fait: (p) => ACTIONS.get(p.action)(), dit: (p) => ({ ...etiquette(p.action), mienne: p.id }) };

  // Les routes, dans l'ordre. voit(d) → ce qui est reconnu, ou null ; fait : l'action ; dit : son nom dans la page.
  // d : brut (ta phrase), t (mise à plat), u (après la garde), a (pareil, mais « arrête de… » compte comme « arrête »),
  // essai (page Mes phrases : rien ne part). Une phrase n'arrive ici que si elle est pour elle : son nom devant, ou sa carte
  // touchée. C'est entendu() qui trie, dans assistant.js.
  const ROUTES = [
    // Demande de décollage retenue : la phrase peut être longue (« ok, j'ai fait le plein, fais la demande »)
    { id: "plusca", toujours: true, ms: 0, voit: ({ t }) => PLUS_CA.test(t), fait: () => I.plusCa(), dit: () => etiquette("Ne plus redire sa dernière phrase") },
    { id: "retenue", voit: ({ u }) => {
      if (!u || !I.retenue()) return null;
      const plein = RETENUE_PLEIN.test(u) || /\bc'est (?:fait|bon)\b/.test(u), oui = RETENUE_DEMANDE.test(u) || ATC.test(u) || RETENUE_VASY.test(u);
      return oui || plein ? { oui, plein } : null;
    }, fait: (m) => I.decolle(m.oui, m.plein), dit: (m) => etiquette(m.oui ? "helm:atc" : "Relire les jauges") },
    // Avant la radio, Discord et la musique : « baisse le son de Discord », « mets la musique à 50 ». « Coupe le son de Discord » reste à Discord
    { id: "son", ms: 3000, voit: ({ u }) => { const m = sonDit(u); return m && !(m.cible === "discord" && m.coupe != null) && !(m.cible === "iris" && m.coupe != null) ? m : null; }, fait: son, dit: (m) => etiquette(m.cible ? `Volume : ${NOM_SON[m.cible]}` : m.de > 0 ? "helm:son.plus" : m.de < 0 ? "helm:son.moins" : "Volume : elle demande lequel") },
    { id: "radio", ms: 0, voit: ({ u, a, essai }) => {
      if ((essai || I.RADIO.enCours()) && RADIO_OFF.test(a)) return { coupe: true };
      const m = S("modules.spotify") !== false && S("modules.radio") !== false && RADIO_ON.exec(u);
      return m ? { quoi: (EPISODES.find(([x]) => x.test(m[1])) || [, ""])[1] } : null;
    }, fait: (m) => (m.coupe ? I.RADIO.passer(true) : episode(m.quoi)), dit: () => etiquette("La radio") },
    { id: "mienne", voit: mienne(true), ...deMoi }, // ta phrase à toi, mot pour mot : elle passe avant la garde
    // « Coupe ta voix » : elle obéit toujours, et ses réponses s'affichent (core/iris-muet.js). Avant Discord et le minuteur
    { id: "voix", toujours: true, ms: 0, voit: ({ brut }) => muet(brut), fait: (m) => I.voix(!m.coupe, m.min || 0), dit: (m) => etiquette("helm:voix." + (m.coupe ? "off" : "on")) },
    // « Iris, dodo » : elle se désactive, et plus rien de dit ne la réveille
    { id: "dodo", toujours: true, ms: 0, voit: ({ u }) => DODO.test(u), fait: () => I.dodo(), dit: () => etiquette("helm:dodo") },
    // « Iris, tête haute » : son œil apparaît par-dessus le jeu, à la place réglée
    { id: "tete", voit: ({ brut }) => teteHaute(brut), fait: (k) => HELM["tete." + k](), dit: (k) => etiquette("helm:tete." + k) },

    // « Montre-moi l'étiquette », « le truc de Mara », « qui était Elias ? » (core/iris-lettre.js) : avant les pages et la carte, qui ont les mêmes verbes
    { id: "lettre", toujours: true, ms: 0, voit: ({ brut }) => I.LETTRE.comprend(brut), fait: (m) => I.LETTRE.fait(m), dit: () => etiquette("Une question sur elle") },
    { id: "clips", voit: ({ u, a }) => { const c = CLIPS.find(([k, x]) => x.test(k === "clip.off" ? a : u)); return c ? { k: c[0], sec: secondesDites(u) } : null; }, fait: ({ k, sec }) => (k === "clip" ? clip(sec) : HELM[k]()), dit: ({ k }) => etiquette("helm:" + k) },
    { id: "externe", voit: ({ u, a }) => S("modules.discord") !== false && S("modules.externe") !== false && (EXTERNE.find(([k, x]) => x.test(k.endsWith("off") ? a : u)) || null), fait: ([k]) => HELM[k](), dit: ([k]) => etiquette("helm:" + k) },
    { id: "discord", voit: ({ u, a }) => S("modules.discord") !== false && (SUR_DISCORD.find(([k, x]) => x.test(k.endsWith("on") ? u : a)) || null), fait: ([k]) => HELM[k](), dit: ([k]) => etiquette("helm:" + k) },
    { id: "minuteur", ms: 3000, voit: ({ brut }) => { const o = I.minerai(brut); return I.MINUTEUR.comprend(brut, o ? o.fr : null); }, fait: minuteur, dit: (m) => etiquette("helm:minuteur." + ({ stop: "off", combien: "combien" }[m.quoi] || "on")) },
    // « Position 3 », « sauvegarde cette vue en position 2 » : avant les pages et les repères de la carte
    { id: "camera", voit: ({ brut, u }) => (CAMERAS.test(u) ? { quoi: "ouvre" } : I.CAMERA.comprend(brut)), fait: (m) => (m.quoi === "ouvre" ? HELM.cameras() : camera(m)), dit: (m) => etiquette(m.quoi === "ouvre" ? "helm:cameras" : m.quoi === "garde" ? "Garder une position de caméra" : "helm:camera." + (m.n || "base")) },
    { id: "radada", voit: ({ u, a }) => (RADA_OFF.test(a) ? "off" : RADA_ON.test(u) ? "on" : null), fait: (k) => rada(k === "on"), dit: (k) => etiquette("helm:radada." + k) },
    { id: "routes", toujours: true, ms: 3000, voit: ({ t }) => ROUTE.test(t) && !/\b(?:ne |n'|pas\b|arrete|annule)/.test(t) && "logistique.routes", fait: ouvre, dit: () => etiquette("helm:go.logistique.routes") },
    // « Affiche l'énergie », « montre les plans » : une page de Helm, avant les commandes du jeu qui ont les mêmes mots
    { id: "page", ms: 3000, oubli: true, voit: ({ u }) => { const k = page(u.replace(/^(?:allez|bon|ok|tiens)[ ,]+/, "")), m = SANS_MODULE[k.replace(/^reglages\./, "")]; return k && !(m && S("modules." + m) === false) && !(k === "hangar" && OUVRE_LE.test(u)) ? k : null; }, fait: ouvre, dit: (k) => etiquette("helm:go." + k, "Changer d'écran") },
    // « Montre-moi Daymar », « mets un repère ici » : avant la carte du jeu, qui a les mêmes mots
    { id: "carte", ms: 3000, voit: ({ brut }) => I.CARTE.comprend(brut), fait: carte, dit: (m) => etiquette(m.quoi === "repere" ? "Poser un repère sur la carte de Helm" : m.quoi === "vers" ? "Donner le cap vers un lieu" : m.quoi === "fini" ? "Arrêter le suivi d'un repère" : m.quoi === "ici" ? "Dire où tu es" : "Montrer un lieu sur la carte de Helm") },
    // Avant le stock, qui dit aussi « ajoute douze SCU »
    { id: "soute", ms: 3000, voit: ({ brut }) => I.SOUTE.comprend(brut), fait: regleCargo, dit: () => etiquette("Préparer la tournée de cargo") },
    // Avant tes courses et ta mission : une tournée en cours, « on va où » parle d'elle
    { id: "cargo", ms: 3000, voit: ({ brut, essai }) => I.CARGO.comprend(brut, essai), fait: cargo, dit: (m) => etiquette(m.quoi === "quoi" ? "helm:cargo" : "helm:cargo." + m.quoi) },
    { id: "courses", ms: 3000, voit: ({ brut }) => I.COURSES.comprend(brut), fait: courses, dit: (m) => etiquette(m.quoi === "liste" ? "helm:courses" : m.quoi === "suite" ? "helm:courses.suite" : "Modifier ma liste de courses") },
    { id: "mission", ms: 3000, voit: ({ brut }) => I.MISSION.comprend(brut), fait: (quoi) => HELM.mission(quoi), dit: () => etiquette("helm:mission") },
    { id: "hangar", ms: 3000, voit: ({ brut }) => S("modules.hangar") !== false && I.HANGAR.comprend(brut), fait: hangar, dit: (m) => etiquette(m.quoi === "ouvre" ? "helm:go.hangar" : "Une question sur ton hangar") },
    { id: "session", ms: 3000, voit: ({ brut }) => I.SESSION.comprend(brut), fait: (quoi) => HELM.session(quoi), dit: (quoi) => etiquette(quoi === "toujours" ? "Tes chiffres depuis toujours" : "helm:session") },
    { id: "patch", toujours: true, ms: 3000, voit: ({ brut }) => I.PATCH.comprend(brut), fait: async () => { const dire = I.parole(), t = await I.PATCH.repond(); dire(t, { keep: true }); }, dit: () => etiquette("Ce que la mise à jour du jeu a changé") },
    { id: "achat", voit: ({ brut }) => I.ACHAT.estAchat(brut) && brut, fait: achat, dit: () => etiquette("helm:acheter") },
    // Elle ne fait que lire : marche aussi quand les ordres à la voix sont coupés
    { id: "protocole", toujours: true, voit: ({ t, u }) => (PROTOCOLE.test(u) || PROTOCOLE.test(t)) && !/\b(?:ne |n'|pas\b|arrete|annule)/.test(t), fait: () => I.protocole(), dit: () => etiquette("helm:depart") },
    { id: "mien", voit: ({ u }) => MIEN.test(u), fait: () => I.monReglage(), dit: () => etiquette("helm:reglage") },
    { id: "verifie", toujours: true, voit: ({ t, u }) => VERIFIE.test(u) || (VERIFIE.test(t) && !/\b(?:ne |n'|pas\b|arrete)/.test(t)), fait: () => I.verifie(), dit: () => etiquette("helm:depart") },
    { id: "oxygene", toujours: true, ms: 3000, voit: ({ brut }) => I.OXY.comprend(brut), fait: () => I.dire(I.OXY.repond(), { keep: true }), dit: () => etiquette("Une question sur ton oxygène") },
    { id: "bonjour", toujours: true, voit: ({ u, brut }) => salue(u, brut), fait: (m) => I.salue(m), dit: () => etiquette("Dire bonjour") },
    // « Joyeux Noël, Iris », « bonne année » (data/iris-saisons.js)
    { id: "voeu", toujours: true, voit: ({ brut }) => saisonDite(plat(brut)), fait: (q) => I.voeu(q), dit: () => etiquette("Un vœu, une fête") },
    // « Tu sais ce que je faisais avant ? » : ton passé à toi, d'après ta fiche, sans IA (core/iris-passe.js)
    { id: "passe", toujours: true, voit: ({ brut }) => monPasse(brut), fait: (q) => I.passe(q), dit: () => etiquette("Une question sur ton passé") },
  // « Que veut dire ton nom ? », « c'est toi qu'on recherche ? » : elle répond à côté, sans IA (core/iris-nom.js). Rebaptisée, rien de tout ça
  { id: "elle", toujours: true, voit: ({ brut }) => (I.sienne() ? surElle(brut) : null), fait: (q) => I.elle(q), dit: () => etiquette("Une question sur elle") },
  // « T'as pas fait ça », « tu fais n'importe quoi », « c'est qui ta cousine ? » (core/iris-cousine.js)
  { id: "cousine", toujours: true, voit: ({ brut }) => (I.sienne() ? saCousine(brut) : null), fait: (q) => I.cousine(q), dit: () => etiquette("Une question sur elle") },
    { id: "autoland", voit: ({ u }) => AUTOLAND.test(u), fait: () => autoland(), dit: () => etiquette("helm:autoland") },
    { id: "tour", voit: ({ u }) => ATC.test(u) || PROTOCOLE_POSE.test(u), fait: () => I.tour(), dit: () => etiquette("helm:atc") },
    { id: "coupesaut", voit: ({ t }) => COUPE_SAUT.test(t) || (ANNULE_SAUT.test(t) && (etatQt() || {}).s === "TRAVELING"), fait: () => coupeSaut(), dit: () => etiquette("helm:saut.coupe") },
    { id: "jeu", voit: ({ u }) => JEU.find((c) => c.re.test(u)), fait: (c, d) => (c.action === "v_toggle_qdrive_engagement" ? saut(c) : c.deux && deja(c, d.u) ? I.dire("C'était déjà fait.") : auJeu(c)), dit: (c) => etiquette("jeu:" + c.action, c.label) },
    { id: "energie", voit: ({ u }) => !MOINS.test(u) && ENERGIE.find((c) => c.re.test(u)), fait: energie, dit: (c) => etiquette("energie:" + c.key) },
    { id: "outil", voit: ({ u }) => OUTILS.find((c) => c.re.test(u)), fait: (c) => HELM[c.id](), dit: (c) => (c.id === "frein" ? { ...etiquette("helm:frein.on"), label: "Serrer ou desserrer le frein à main" } : etiquette("helm:" + c.id)) },
    { id: "rocher", ms: 3000, voit: ({ t }) => I.ROCHER.comprend(t), fait: () => HELM.rocher(), dit: () => etiquette("helm:rocher") },
    { id: "systeme", ms: 3000, voit: ({ t }) => I.minerai(t) ? null : I.SYSTEME.dit(t) || null, fait: (s) => { va("bord", { view: "mining" }); setTimeout(() => I.emet("ore-where", { id: s }), 400); I.dire(I.SYSTEME.phrase(s)); }, dit: () => etiquette("Chercher un minerai") },
    { id: "ou", voit: ({ brut, t }) => (OU.test(brut) || OU_MINER.test(t)) && TROUVER.test(brut) && I.minerai(brut), fait: ouTrouver, dit: () => etiquette("Chercher un minerai") },
    { id: "ouminer", ms: 3000, voit: ({ t }) => /^(?:(?:tiens|bon|alors|dis moi) )*ou (?:est ce qu'on )?(?:peut )?min(?:e[rsz]?|E)$/.test(t), fait: () => ouvre("ouminer"), dit: () => etiquette("helm:go.ouminer") },
    { id: "minerai", voit: ({ u }) => { const l = CHERCHE.test(u) ? minerais(u) : []; return l.length ? l : null; }, fait: (l, d) => guette(l, d.t), dit: () => etiquette("Chercher un minerai") },
    { id: "joysticks", voit: ({ u }) => { const m = JOYSTICKS.exec(u); return m && m[1] !== m[2] ? m : null; }, fait: inverse, dit: () => etiquette("Inverser deux joysticks") },
    { id: "spotify", voit: ({ u }) => S("modules.spotify") !== false && SPOTIFY.test(u), fait: () => { HELM.spotify(); I.dire(tire(["Spotify.", "Voilà ta musique."])); }, dit: () => etiquette("helm:spotify") },
    { id: "liste", voit: ({ brut }) => S("modules.spotify") !== false && musique(brut), fait: playlist, dit: () => etiquette("Choisir une playlist") },

    { id: "morceau", voit: ({ u }) => { const m = /^(?:la |le |l')?(?:(suivante?)|(precedente?|d'avant))$/.exec(u); return m && TOUCHES.find((c) => c.key === (m[1] ? "=media_next" : "=media_prev")); }, fait: (c, d) => aLaTouche(c, d.t), dit: (c) => etiquette("touche:" + c.key) },
    { id: "lecture", voit: ({ u }) => S("modules.spotify") !== false && LECTURE.exec(u), fait: (m) => lecture(!!m[1]), dit: () => etiquette("touche:=media_play") },
    { id: "touche", voit: ({ u, a }) => touche(u, a), fait: (c, d) => aLaTouche(c, d.t), dit: (c) => etiquette("touche:" + c.key) },
    { id: "ecran", ms: 3000, oubli: true, voit: ({ u }) => ECRAN.exec(u), fait: (m) => va(ECRANS[m[1]]), dit: (m) => etiquette("helm:go." + ECRANS[m[1]], "Changer d'écran") },
    { id: "stock", voit: ({ u }) => {
      const s = STOCK.find((x) => x.re.test(u));
      return s && (DU_STOCK.test(u) || (/\d/.test(u) && minerais(u).some((o) => o.id !== "Gold" && o.id !== "Iron"))) ? s : null;
    }, fait: (s, d) => { I.fiche(s.mode, d.brut); I.dire(tire(["Je te prépare la fiche, vérifie et valide.", "Fiche prête, tu n'as plus qu'à valider.", "Voilà, vérifie avant de valider."])); }, dit: () => etiquette("Préparer une fiche de stock") },
    // La lettre attend un mot : aucun ordre ne correspond, c'est ta réponse
    { id: "mot", toujours: true, ms: 0, voit: ({ brut, essai }) => !essai && I.LETTRE.mot(brut), fait: (m) => I.LETTRE.fait(m), dit: () => etiquette("Ta réponse à sa question") },
    { id: "proche", voit: (d) => !d.bloque && mienne(false)(d), ...deMoi }, // ta phrase, à une lettre près
    // « Montre-moi des marques » : rien d'autre ne convient, et ça sonne comme Daymar
    { id: "cartebis", ms: 3000, voit: ({ brut }) => I.CARTE.comprend(brut, true), fait: carte, dit: (m) => etiquette(m.quoi === "vers" ? "Donner le cap vers un lieu" : "Montrer un lieu sur la carte de Helm") },
    { id: "lequel", ms: 0, voit: (d) => !d.bloque && reponse(d), fait: () => {}, dit: () => etiquette("Ta réponse à sa question") },
  ];

  const pese = (t) => { const { u, bloque } = garde(t); return { t, u, a: garde(t, true).u, bloque }; };
  function lit(brut, plus = {}) { const e = EN ? enFrancais(brut) : null, b = noms(e ? e.fr : String(brut || "")), d = { brut: b, ...pese(aplatit(b)), ...plus }; if (e && e.nie) d.bloque = true; return d; }
  function reponse({ t, brut, essai }) {
    if (essai || !attendue()) return false;
    const a = attente;
    if (!a.apres && !AUCUN.test(t) && (nbMots(t) > 6 || UNE_PHRASE.test(t))) return false;
    attente = { fin: 0, fait: null };
    if (a.fait(t, brut)) return true;
    if (!attente.fait) attente = a;
    return false;
  }
  const seTaire = (d) => STOP.test(d.t) && !muet(d.brut); // « Iris, chut » : muette, et pas seulement la phrase en cours
  // « Coupe tout le son sauf la musique » : elle couperait justement la musique. Rien ne part
  const excepte = (d) => MOINS.test(d.t) && /\b(?:sauf|excepte|hormis|a part)\b/.test(d.t);
  function trouve(d) {
    if (!d.t || seTaire(d)) return null;
    const sauf = excepte(d);
    if (attendue() && !attente.apres && nbMots(d.t) <= 4 && !UN_ORDRE.test(d.t) && reponse(d)) return { r: ROUTES.find((x) => x.id === "lequel"), m: null };
    const voix = d.essai || S("assistant.voiceCommands", true);
    for (const r of ROUTES) {
      if ((!voix && !r.toujours) || (sauf && ENCHAINE.has(r.id))) continue;
      const m = r.voit(d);
      if (m) return { r, m: m === true ? null : m };
    }
    return null;
  }
  // Rien reconnu : la même phrase, les mots du jeu mal entendus remis d'aplomb. Jamais si la garde a retiré un ordre, et jamais
  // un ordre « exact » (sauf l'Autoland et « coupe le saut ») : couper les moteurs ne se devine pas
  const REDRESSABLES = new Set(["jeu", "tour", "energie", "outil", "touche", "autoland", "coupesaut"]);
  function deuxieme(d) {
    const t = d.bloque ? "" : redresse(d.t);
    if (!t) return null;
    const d2 = { ...d, ...pese(t) }, x = d2.bloque ? null : trouve(d2);
    if (!x || !REDRESSABLES.has(x.r.id)) return null;
    const o = ORDRE.get(x.r.dit(x.m, d2).id);
    return o && o.exact && x.r.id !== "autoland" && x.r.id !== "coupesaut" ? null : { d: d2, x };
  }
  // « Sors le train et mets les boucliers devant » : le premier dit part, elle demande pour le suivant. Une phrase = une commande
  const ENCHAINE = new Set(["jeu", "energie", "outil", "touche", "tour", "autoland", "coupesaut", "externe", "clips", "discord", "son", "morceau", "lecture", "page", "ecran", "minuteur", "radio"]);
  const SORTIE = new Set(["jeu:v_set_flight_mode"]), CHANGE = /^jeu:v_(?:master_mode|set_\w+_mode)/;
  function ordresDits(d) {
    const L = []; let avant = ""; L.tout = true; // tout : chaque bout de la phrase est un ordre
    if (!d.essai && !S("assistant.voiceCommands", true)) return L;
    for (const s of d.brut.split(/\s*[,;.!?]+\s*(?:et |puis |ensuite )*|\s+(?:et(?: puis)?(?: apr[èe]s)?|puis|ensuite)\s+/i)) {
      if (!s || !s.trim()) continue;
      // « Énergie aux armes et aux boucliers »
      const e = lit(avant === "energie" && /^(?:aux?|à|a|sur) /i.test(s) ? "énergie " + s : s, { essai: true }), x = e.bloque ? null : trouve(e);
      if (!x || !ENCHAINE.has(x.r.id)) { L.tout = false; continue; }
      avant = x.r.id; e.essai = d.essai;
      const o = x.r.dit(x.m, e), cle = o.id || o.label;
      if (L.some((y) => y.cle === cle)) continue;
      L.push({ d: e, x, cle, nom: o.label });
    }
    // « Quitte le scan et passe en nav » : le deuxième suffit
    if (L.length > 1 && SORTIE.has(L[0].cle) && CHANGE.test(L[1].cle)) L.shift();
    return L;
  }
  function lis(d) {
    const x = trouve(d);
    if (x && !ENCHAINE.has(x.r.id)) return { d, x, reste: [] };
    const L = !d.t || seTaire(d) || PLUS_TARD.test(d.t) ? [] : ordresDits(d);
    if (L.length > 1 || (!x && L.length && L.tout)) return { d: L[0].d, x: L[0].x, reste: L.slice(1) };
    return x ? { d, x, reste: [] } : null;
  }
  const lance = ({ d, x }) => { if (I.note) { const o = x.r.dit(x.m, d); I.note(o.id || o.label); } x.r.fait(x.m, d); };
  function demandeReste(l) {
    if (!l.length) return;
    const [a, ...apres] = l, nom = a.nom[0].toLowerCase() + a.nom.slice(1);
    I.ensuite(`Et je fais aussi « ${nom} » ?`, () => { lance(a); demandeReste(apres); });
  }
  return {
    // Un ordre au plus part → vrai si la phrase était un ordre
    fait(brut) {
      let e = lis(lit(brut));
      if (!e) { const y = deuxieme(lit(brut)); if (!y) return false; e = { ...y, reste: [] }; }
      const { d, x, reste } = e;
      if (x.r.ms !== 0) I.montre(`« ${brut} »`, { ms: x.r.ms || 4000, parle: true });
      if (!x.r.oubli) I.retient(brut);
      lance({ d, x });
      demandeReste(reste);
      return true;
    },
    // « Lequel ? » : ta réponse complète la recherche en cours, sans son nom → vrai si c'en était une
    precise(brut) { const x = attendue() ? trouve(lit(brut)) : null; return !!x && x.r.id === "lequel"; },
    // Ce que cette phrase déclencherait, sans rien faire → { id, label } ou null. large : avec le deuxième essai
    comprend(brut, large = false) {
      const d = lit(brut, { essai: true });
      if (seTaire(d)) return etiquette("Se taire");
      const e = lis(d) || (large && deuxieme(d));
      return e ? e.x.r.dit(e.x.m) : null;
    },
    // Les ordres d'une même phrase, dans l'ordre où ils sont dits
    plusieurs: (brut) => ordresDits(lit(brut, { essai: true })).map((x) => x.cle),
    // Un ordre de la liste, lancé après ton oui (« Je démarre ? »)
    lance: (id) => ACTIONS.get(id)(),
    // Ce que l'IA locale a le droit de choisir pour cette phrase. Rien si la garde a retiré un ordre ; et pour « coupe »,
    // « baisse », « enlève »… seulement ce qui se coupe : elle ne peut pas répondre l'inverse de ce que tu demandes.
    pourIA(brut) {
      const d = lit(brut);
      if (d.bloque || excepte(d)) return [];
      const moins = MOINS.test(d.t);
      return ORDRES.filter((o) => ACTIONS.has(o.id) && !o.exact && (!moins || SE_COUPE.has(o.id))).map((o, i) => ({ id: "c" + i, desc: o.l.toLowerCase(), run: ACTIONS.get(o.id) }));
    },
    // La garde a retiré un ordre : « ne sors pas le train », « annule le saut »
    nie: (brut) => lit(brut).bloque,
    // « On cherche quoi ? » : le nom d'un minerai suffit → vrai s'il y en a un
    guette(brut) { const { t, u } = lit(brut), l = minerais(u); if (l.length) guette(l, t); return !!l.length; },
    reponses: () => [...JEU, ...ENERGIE, ...TOUCHES].flatMap((c) => c.ok), // pour les fabriquer d'avance
  };
}
const CAMERAS = re(`${v("ouvr affich montr", "ouvrir")}${LA}(?:positions? de )?(?:la )?cameras?${FIN}`);
const SE_COUPE = new Set(["helm:radada.off", "jeu:v_retract_landing_system", "jeu:v_lights_off", "jeu:v_power_set_off", "jeu:v_power_set_thrusters_off", "jeu:v_power_set_shields_off", "jeu:v_power_set_weapons_off", "jeu:v_light_amplification_off", "jeu:v_vtol_off", "jeu:toggle_flashlight", "jeu:toggleEquipHelmet", "helm:frein.off", "helm:minuteur.off", "helm:clip.off", "helm:ext.off", "helm:ext.musique.off", "helm:discord.micro.off", "helm:discord.son.off", "touche:=media_play"]);
