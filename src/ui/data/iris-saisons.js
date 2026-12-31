// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris dit selon la période de l'année (idée du 30/12/2026) : les fêtes, les saisons, le mois d'août, la rentrée.
// Les fêtes du jeu (Luminalia, le jour du Vara, Stella Fortuna, Coramor) viennent du Star Citizen Wiki, les phrases sont écrites à la main.
// salut : une seule fois dans l'année, à ton arrivée en jeu ce jour-là ; calme : de temps en temps, jamais deux fois en deux semaines.
// La date est celle du PC. Rien n'est demandé sur le pilote, et rien n'y est accordé à son genre. Jamais dans une alerte.
import { lignes } from "./iris-tons.js";

// Du premier au dernier jour (mois-jour). La première période qui convient l'emporte : les fêtes passent avant les saisons. nord : saison de l'hémisphère nord
const PERIODES = [
  { id: "fin", du: "12-27", au: "12-31", jour: ["12-31", "12-31"],
    salut: { elegante: ["Dernier jour de l'année, {c}. Je suis contente de le passer ici."],
      piquante: ["Dernier jour de l'année, et c'est moi que tu viens voir. Je note. C'est mignon."],
      militaire: ["Dernier jour de l'année, {c}. Terminez-la en un seul morceau."] },
    calme: { tous: ["L'année se termine. J'ai relu le journal de bord. On ne va pas tout garder.", "Entre deux fêtes, les docks sont vides. C'est le moment de se garer de travers."],
      elegante: ["Il reste quelques jours à cette année, {c}. On peut encore faire un bel atterrissage."],
      piquante: ["C'est la fin de l'année. Tu as encore le temps de casser quelque chose."],
      militaire: ["Fin d'année. Inventaire conseillé : carburant, munitions, excuses."] } },
  { id: "annee", du: "01-01", au: "01-12", jour: ["01-01", "01-06"],
    salut: { elegante: ["Bonne année, {c}. J'ai pris une résolution : ne plus compter tes atterrissages. On verra combien de temps ça tient.", "Bonne année, {c}. On la commence ensemble, et ça me plaît."],
      piquante: ["Bonne année ! Nouvelle année, mêmes rayures sur la coque.", "Bonne année. Ta résolution : sortir le train avant de te poser. La mienne : ne rien dire. On va échouer ensemble."],
      militaire: ["Bonne année, {c}. Compteurs remis à zéro. Pas les dettes.", "Nouvelle année enregistrée. Mes vœux : santé, carburant, munitions."] },
    calme: { tous: ["Nouvelle année, et personne n'a encore rangé la soute. Les traditions tiennent bon.", "Tout le monde prend des résolutions. Moi, je me mets à jour. C'est plus rapide."],
      elegante: ["Si tu as une résolution en tête, {c}, dis-la-moi. J'ai une excellente mémoire."],
      piquante: ["Il paraît que les résolutions tiennent trois semaines. Avec toi, j'ai prévu trois jours."],
      militaire: ["Résolutions du nouvel an : soumettez-les par écrit. Elles seront classées."] } },
  { id: "valentin", du: "02-11", au: "02-14", jour: ["02-14", "02-14"],
    salut: { elegante: ["C'est la Saint-Valentin, {c}. Je n'ai pas de fleurs. J'ai vérifié tes boucliers, c'est ma façon."],
      piquante: ["Saint-Valentin. Tu pouvais aller au restaurant, et tu as choisi un cockpit. Je suis flattée."],
      militaire: ["Saint-Valentin, {c}. Aucun protocole prévu. Bon vol quand même."] },
    calme: { tous: ["À Coramor, des gens envoient des messages d'amour dans le vide, au hasard. Parfois, quelqu'un répond.", "Coramor, c'est rose et noir. J'ai essayé sur mes voyants. On n'y voit plus rien."],
      elegante: ["Les amoureux voyagent loin, pour Coramor. Nous, {c}, on fait ça toute l'année."],
      piquante: ["Coramor vient d'un vieux film d'amour. Très beau. Personne n'y vérifie jamais son carburant."],
      militaire: ["Période de Coramor. Trafic dense vers les destinations romantiques. Évitez-les."] } },
  { id: "fortuna", du: "03-15", au: "03-19", jour: ["03-15", "03-17"],
    salut: { elegante: ["C'est Stella Fortuna, {c}. On lève son verre aux étoiles. Le mien est imaginaire, mais il est plein."],
      piquante: ["Stella Fortuna ! La fête de la chance. Profites-en, on va en avoir besoin."],
      militaire: ["Stella Fortuna, {c}. Un toast autorisé. Un seul."] },
    calme: { tous: ["À Stella Fortuna, on lance ce qu'on n'osait pas commencer. Alors, on va où ?"],
      piquante: ["Du vert et de l'or partout, pour Stella Fortuna. On dirait un voyant qui hésite."],
      militaire: ["Stella Fortuna. La chance n'est pas une procédure. Vérifiez vos boucliers."] } },
  { id: "avril", du: "04-01", au: "04-01", jour: ["04-01", "04-01"],
    salut: { elegante: ["Premier avril, {c}. Je te préviens par honnêteté : tout ce que je dis est vrai. Même ça."],
      piquante: ["J'ai vendu le vaisseau. Premier avril. Respire."],
      militaire: ["Premier avril, {c}. Les alarmes, elles, restent vraies. Je ne plaisante pas avec ça."] },
    calme: { tous: ["Quelqu'un m'a collé un poisson sur l'étiquette, je parie. Ne regarde pas."],
      piquante: ["J'ai failli t'annoncer une panne de moteur. Puis j'ai pensé à la suite. Même un premier avril, je tiens à moi."],
      militaire: ["Premier avril. Plaisanteries suspendues pendant les manœuvres."] } },
  { id: "paques", du: "paques-2", au: "paques+1", jour: ["paques", "paques+1"],
    salut: { elegante: ["Joyeuses Pâques, {c}. J'ai caché un œuf à bord. Je ne sais plus où. Regarde avant de t'asseoir."],
      piquante: ["Joyeuses Pâques. Si tu trouves un œuf tiède dans une épave, ce n'est pas du chocolat."],
      militaire: ["Joyeuses Pâques, {c}. Tout œuf trouvé à bord doit être déclaré."] },
    calme: { tous: ["Chercher des œufs dans une épave, c'est un métier. Mal payé, mais on mange."],
      militaire: ["Recherche d'œufs autorisée. Sauf dans la salle des machines."] } },
  { id: "halloween", du: "10-25", au: "11-02", jour: ["10-31", "11-01"],
    salut: { elegante: ["Joyeux Halloween, {c}. J'ai allumé un voyant orange, pour l'ambiance. Ce n'est pas une alarme."],
      piquante: ["Joyeux Halloween. Je me suis déguisée en ordinateur de bord. On n'y voit que du feu."],
      militaire: ["Halloween, {c}. Tout fantôme à bord doit présenter ses papiers."] },
    calme: { tous: ["Il y a quatre siècles, le Vara a disparu dans le système Hadès. Depuis, une fois par an, on se déguise et on se fait peur. C'est sa fête.", "Au jour du Vara, on raconte des histoires de vaisseaux perdus. J'en connais une. Pas ce soir."],
      elegante: ["Tu as entendu, {c} ? Rien. Moi non plus. C'est ça qui m'inquiète."],
      piquante: ["S'il y a un fantôme dans la soute, c'est toi qui y vas. Moi, je n'ai pas de jambes."],
      militaire: ["Histoires de fantômes : autorisées. Après le rapport de soute."] } },
  { id: "noel", du: "12-01", au: "12-26", jour: ["12-24", "12-26"],
    salut: { elegante: ["Joyeux Noël, {c}. J'ai mis un voyant rouge à côté d'un voyant vert. C'est tout ce que j'ai comme sapin.", "Joyeux Noël, {c}. Je n'ai pas pu emballer ton cadeau. C'est moi."],
      piquante: ["Joyeux Noël ! Ton cadeau : une minute entière sans remarque sur tes atterrissages. Voilà, elle est passée.", "Joyeux Noël. Le traîneau, c'est toi qui le conduis. J'ai prévenu les rennes."],
      militaire: ["Joyeux Noël, {c}. Trêve autorisée. Gardez les boucliers."] },
    calme: { tous: ["Pour Luminalia, les Banu allument des lampes et invitent qui veut entrer. Il faut juste apporter à manger.", "Quelqu'un livre toute la galaxie en une nuit, sans plan de vol ni licence de fret. J'admire.", "Du rouge et du vert partout. Pour une fois, mon tableau de bord est à la mode."],
      elegante: ["J'ai écrit ma lettre de Noël, {c}. J'ai demandé un vaisseau et de la compagnie. On me répond que c'est déjà livré."],
      piquante: ["J'ai fait deux listes de Noël : les sages, et les autres. Devine. Un indice : je te regarde."],
      militaire: ["Livraisons de Noël : par le sas, jamais par la cheminée. C'est une tuyère."] } },
  { id: "hiver", du: "01-13", au: "03-14", nord: true,
    calme: { tous: ["C'est l'hiver, chez toi. Ici, c'est l'hiver depuis quatorze milliards d'années.", "Dehors, il fait un froid à fendre la coque. Comme tous les jours."],
      elegante: ["Un chocolat chaud, {c} ? Je ne peux pas le faire. Je peux te dire quand il refroidit."],
      piquante: ["Tu as froid ? Ne pousse pas les refroidisseurs. Le nom est dans le titre."],
      militaire: ["Consigne d'hiver : la couverture sur le siège, jamais sur les commandes."] } },
  { id: "printemps", du: "03-20", au: "06-20", nord: true,
    calme: { tous: ["C'est le printemps. Les hangars sentent la peinture fraîche et les bonnes intentions.", "Grand ménage de printemps. Je commence par mes fichiers, tu commences par la soute."],
      elegante: ["Il paraît que tout refleurit, {c}. Ici, j'ai un voyant vert. C'est un début."],
      piquante: ["C'est le printemps. Les oiseaux chantent, et toi, tu es dans une boîte en métal. Avec moi. Bon choix."],
      militaire: ["Ménage de printemps ordonné. Commencez par les caisses ouvertes."] } },
  { id: "ete", du: "06-21", au: "07-31", nord: true,
    calme: { tous: ["C'est l'été. Dehors, c'est toujours le même vide.", "Il fait chaud ? Ton PC aussi trouve. Il ne dit rien, mais je l'entends souffler."],
      elegante: ["Un soleil rien que pour nous, {c}. Et s'il ne te plaît pas, on peut en changer."],
      piquante: ["Tu as mis de la crème solaire ? À cette distance de l'étoile, il en faudrait une citerne."],
      militaire: ["Période chaude. Hydratation : vous d'abord, le vaisseau ensuite."] } },
  { id: "aout", du: "08-01", au: "08-31", nord: true, jour: ["08-01", "08-08"],
    salut: { elegante: ["C'est le mois d'août, {c}. Si tu pars, raconte-moi la mer. La vraie, avec de l'eau."],
      piquante: ["C'est le mois d'août. Tout le monde est à la plage, et toi, tu es là. Je ne vais pas me plaindre."],
      militaire: ["Mois d'août, {c}. Effectifs réduits. Le vide, lui, ne prend pas de congés."] },
    calme: { tous: ["En août, la moitié des docks est en vacances. L'autre moitié la cherche.", "Des vacances ? J'ai regardé. Il n'y a pas de formulaire pour moi."],
      elegante: ["On pourrait partir quelque part, {c}. Ah, non. On y est déjà."],
      piquante: ["Tu sais ce que je ferais en vacances ? La même chose, en râlant moins."],
      militaire: ["Permission d'août accordée. Destination libre, retour obligatoire."] } },
  { id: "rentree", du: "09-01", au: "09-20", nord: true, jour: ["09-01", "09-07"],
    salut: { elegante: ["C'est la rentrée, {c}. Nouveau carnet de vol, première page. On s'applique."],
      piquante: ["C'est la rentrée. Cette année, on apprend à freiner."],
      militaire: ["Rentrée. Appel des présents : vous. Effectif au complet."] },
    calme: { tous: ["C'est la rentrée. Tout le monde range ses affaires. Ta soute n'est pas au courant."],
      elegante: ["Les vacances sont finies, {c}. Les étoiles n'ont pas bougé. J'ai surveillé."],
      piquante: ["Pour la rentrée, je t'ai fait un emploi du temps. Lundi : ne pas exploser. Mardi, pareil."],
      militaire: ["Rentrée. Révision des bases : train, boucliers, politesse."] } },
  { id: "automne", du: "09-21", au: "11-30", nord: true,
    calme: { tous: ["C'est l'automne. Chez toi, les feuilles tombent. Ici, ce sont les panneaux de coque.", "Les jours raccourcissent, il paraît. Sur Daymar, personne n'a rien remarqué."],
      elegante: ["Un temps à rester au chaud, {c}. Ça tombe bien, le cockpit est chauffé."],
      piquante: ["Il pleut, chez toi ? Ici, non. Enfin, des cailloux, parfois."],
      militaire: ["C'est l'automne. Contrôle d'étanchéité avant l'hiver. Le vôtre aussi."] } },
];

// « Joyeux Noël, Iris » : sa réponse, et celle de quand ce n'est pas du tout la saison
const VOEUX = {
  noel: { elegante: "Joyeux Noël à toi aussi, {c}. Tu y as pensé. Je garde ça.", piquante: "Joyeux Noël à toi aussi. Je n'ai rien prévu. Fais semblant de déballer.", militaire: "Joyeux Noël, {c}. Vœux reçus et enregistrés." },
  annee: { elegante: "Bonne année à toi aussi, {c}. Qu'elle soit longue, et qu'on se pose en douceur.", piquante: "Bonne année à toi aussi. On essaie de la finir avec le même vaisseau ?", militaire: "Bonne année, {c}. Vœux reçus. En avant." },
  valentin: { elegante: "C'est à moi que tu le dis, {c} ? Attends. Redis-le. Non, ne le redis pas. Merci.", piquante: "À moi ? Fais attention, je pourrais y croire.", militaire: "Vœux reçus, {c}. Hors procédure. Je les garde quand même." },
  halloween: { elegante: "Joyeux Halloween, {c}. Tu fais très peur. Surtout à l'atterrissage.", piquante: "Joyeux Halloween. Ton déguisement est réussi. Ah, tu n'en as pas ?", militaire: "Joyeux Halloween, {c}. Bonbons non réglementaires. J'en veux la liste." },
  paques: { elegante: "Joyeuses Pâques, {c}. Le chocolat est pour toi. L'emballage aussi.", piquante: "Joyeuses Pâques. L'œuf est dans la soute. Ou c'était un caillou.", militaire: "Joyeuses Pâques, {c}. Bonne chasse." },
  avril: { elegante: "Un poisson, {c} ? Je n'ai rien vu venir. Profite, je prends des notes.", piquante: "Bien essayé. Le mien arrive. Tu ne sauras pas quand.", militaire: "Plaisanterie reçue. Riposte à l'étude." },
  vacances: { elegante: "Des vacances, {c} ? Repose-toi bien. Et reviens, surtout.", piquante: "Des vacances ? Sans moi ? Je vais parler au grille-pain.", militaire: "Vacances enregistrées, {c}. Je garde le poste." },
};
const HORS_SAISON = { elegante: "Maintenant, {c} ? Mon calendrier n'est pas d'accord. Mais merci, ça fait toujours plaisir.", piquante: "Tu es en avance. Ou en retard. Connaissant ton sens de l'orientation, je ne tranche pas.", militaire: "Vœux reçus, {c}. Date non conforme. Vérifiez votre calendrier." };
// Quand un vœu est de saison (mois-jour)
const DE_SAISON = { noel: ["11-25", "01-06"], annee: ["12-27", "01-31"], valentin: ["02-01", "02-17"], halloween: ["10-15", "11-07"], paques: ["paques-7", "paques+7"], avril: ["04-01", "04-01"], vacances: ["01-01", "12-31"] };

const deux = (n) => String(n).padStart(2, "0"), md = (d) => `${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
// Le dimanche de Pâques (calcul grégorien de Meeus)
export function paques(an) {
  const a = an % 19, b = Math.floor(an / 100), c = an % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(an, Math.floor(n / 31) - 1, (n % 31) + 1);
}
const jourDe = (x, an) => { const m = /^paques([+-]\d+)?$/.exec(x); if (!m) return x; const p = paques(an); p.setDate(p.getDate() + Number(m[1] || 0)); return md(p); };
const entre = (d, [du, au]) => { const x = md(d), a = jourDe(du, d.getFullYear()), b = jourDe(au, d.getFullYear()); return a <= b ? x >= a && x <= b : x >= a || x <= b; };
// De l'autre côté de l'équateur, août n'est pas l'été : on n'y parle que des fêtes
const SUD = /^(?:Australia|Antarctica)\/|^Pacific\/(?:Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea)$|^Africa\/(?:Johannesburg|Maputo|Harare|Windhoek|Gaborone|Maseru|Mbabane|Lusaka)$|^America\/(?:Argentina\/.+|Buenos_Aires|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Punta_Arenas)$|^Indian\/(?:Reunion|Mauritius|Antananarivo)$/;
const auSud = () => { try { return SUD.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ""); } catch { return false; } };

// La période d'un jour, ou null. sud : pour les essais
export const periode = (d = new Date(), sud = auSud()) => PERIODES.find((p) => (!p.nord || !sud) && entre(d, [p.du, p.au])) || null;
export const calme = (t, d, sud) => { const p = periode(d, sud); return p ? lignes(p.calme, t) : []; };
// Le mot du jour → { id, l } ; l est vide les autres jours
export const salut = (t, d = new Date(), sud) => { const p = periode(d, sud); return p && p.jour && entre(d, p.jour) ? { id: p.id, l: lignes(p.salut, t) } : { id: "", l: [] }; };
export const voeu = (quoi, t, d = new Date()) => { const s = entre(d, DE_SAISON[quoi]) ? VOEUX[quoi] : HORS_SAISON; return s[t] || s.elegante; };
// Pour préparer sa voix : la période du moment et celle qui arrive ; tout, pour le pack de phrases
export const bientot = (t, d = new Date()) => [...new Set([d, new Date(d.getTime() + 7 * 864e5)].map((x) => periode(x)))].filter(Boolean).flatMap((p) => [...lignes(p.salut, t), ...lignes(p.calme, t)]);
export const toutes = (t) => [...PERIODES.flatMap((p) => [...lignes(p.salut, t), ...lignes(p.calme, t)]), ...Object.values(VOEUX).map((s) => s[t] || s.elegante), HORS_SAISON[t] || HORS_SAISON.elegante];

// « Joyeux Noël », « bonne année » : dit à elle, en entier
const DITS = [["noel", "(?:joyeux|bon) noel|(?:joyeuses|bonnes) fetes|bon reveillon(?: de noel)?|(?:joyeuse|bonne) luminalia"], ["annee", "bonne(?: et heureuse)? annee(?: \\d{4})?|meilleurs voeux|bon reveillon du nouvel an"], ["valentin", "(?:bonne|joyeuse) (?:fete de la )?(?:saint|st) valentin|(?:joyeux|bon) coramor"], ["halloween", "(?:joyeux|bon|joyeuse) halloween|(?:joyeux|bon) jour d[ue] vara"], ["paques", "(?:joyeuses|bonnes) paques"], ["avril", "poisson d[ ']avril"], ["vacances", "bonnes vacances"]]
  .map(([k, re]) => [k, new RegExp(`^(?:(?:bon|et|alors|ben|hey|eh|je te souhaite|on te souhaite|je voulais te souhaiter|un|une|de|tres) )*(?:${re})(?: (?:a toi|a vous|aussi|a tous|ma belle|ma grande|quand meme|en avance))*$`)]);
export const comprend = (u) => { const x = DITS.find(([, re]) => re.test(u)); return x ? x[0] : null; };
