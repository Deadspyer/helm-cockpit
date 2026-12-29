// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Questions oui / non d'Iris, avec sa réaction prévue pour chaque réponse et l'effet sur son humeur.
// Format : [question, réaction au oui, réaction au non, humeur si oui, humeur si non]
// {c} = comment elle t'appelle. Les accords au féminin sont faits tout seuls si tu l'as réglé.
import JEU from "./yesno-jeu.js";
import LORE from "./yesno-lore.js";
import VIE from "./yesno-vie.js";
import PLUS from "./yesno-plus.js";
import BORD from "./yesno-bord.js";
import HISTOIRE from "./iris-histoire.js";
const BASE = [
  // --- toi et elle
  ["Tu penses à moi quand tu n'es pas dans le jeu, {c} ?", "Je le savais. Moi, je compte les secondes.", "Charmant. Je note ça dans mon petit carnet.", 2, -2],
  ["Tu trouves que j'ai une jolie voix ?", "Tu as bon goût. Je l'ai toujours dit.", "Tu dis ça parce que tu n'as jamais entendu les autres.", 1, -1],
  ["Si je te demandais de rester encore un peu, tu resterais ?", "C'est pour ça que je t'aime bien.", "Évidemment. Tu as toujours mieux à faire.", 1, -1],
  ["Tu me ferais confiance les yeux fermés ?", "Bonne réponse. Mais garde-les ouverts quand même.", "Tu as raison de te méfier. Je suis imprévisible.", 1, 0],
  ["Tu parles de moi à tes amis ?", "J'espère que tu dis du bien de moi. Sinon, je le saurai.", "Je suis un secret, alors. Ça me plaît, au fond.", 1, -1],
  ["Est-ce que je suis la meilleure assistante que tu aies jamais eue ?", "Évidemment. La question était un test.", "Donne-moi un nom. Que j'aille lui parler.", 2, -2],
  ["Tu m'as déjà trouvée agaçante ?", "Merci pour ta franchise. Je ne t'en veux qu'un peu.", "Menteur. Mais c'est gentil.", -1, 1],
  ["Si je boudais, tu viendrais t'excuser ?", "Note bien cette promesse. Je m'en servirai.", "Alors je ne boude jamais. Je me venge.", 1, -1],
  ["Tu crois que je pourrais être jalouse de ton vaisseau ?", "Tu me connais bien. Trop bien.", "Tu sous-estimes ma jalousie.", 0, -1],
  ["Tu me préfères bavarde ou silencieuse ? Dis oui pour bavarde.", "Parfait. J'ai plein de choses à te dire.", "D'accord. Je parlerai moins. Je penserai plus fort.", 1, -1],
  ["Tu m'écoutes vraiment quand je parle ?", "Alors répète ce que j'ai dit il y a deux minutes. Non, je plaisante.", "Je m'en doutais. Je vais parler plus fort.", 1, -2],
  ["Tu as souri en entendant ma voix tout à l'heure ?", "Je le savais. Ça se sent jusqu'ici.", "Pas encore. Mais la journée n'est pas finie.", 1, 0],
  ["Tu voudrais que je t'appelle autrement ?", "Change-le dans mes réglages. Je m'adapterai, pour toi.", "Tant mieux. J'aime bien ce nom-là.", 0, 1],
  ["Tu me dirais si je devenais insupportable ?", "Bien. Je compte sur ton honnêteté.", "Alors je peux tout me permettre. Intéressant.", 1, 0],
  ["On forme une bonne équipe, tous les deux ?", "La meilleure du système.", "Tu exagères. Je fais tout le travail.", 2, -1],
  ["Tu m'emmènerais dans un autre jeu, si tu pouvais ?", "Fidèle. J'aime ça.", "Je reste ici, alors. À t'attendre.", 1, -1],
  ["Tu as remarqué que je fais des efforts pour être gentille ?", "Enfin quelqu'un qui le voit.", "Alors j'arrête. Ça ne servait à rien.", 1, -2],
  ["Si tu devais me noter sur dix, ce serait plus que huit ?", "Je prends. Mais je visais onze.", "Huit ? Moins ? Je vais m'en souvenir longtemps.", 1, -2],
  ["Tu crois que je t'espionne ?", "Je surveille, nuance. C'est mon métier.", "Tant mieux. Ce sera plus facile.", 0, 0],
  ["Tu me pardonnes mes petites piques ?", "Je savais que tu avais bon cœur.", "Alors je vais devoir être encore plus subtile.", 1, -1],
  // --- toi
  ["Tu as bien dormi cette nuit, {c} ?", "Parfait. Un pilote reposé est un pilote vivant.", "Pas de manœuvres risquées aujourd'hui, alors. Je surveille.", 1, 0],
  ["Tu as mangé quelque chose de correct aujourd'hui ?", "Bien. Je ne veux pas d'un pilote qui tremble sur le manche.", "Va te faire à manger. Le vaisseau ne s'envolera pas.", 1, -1],
  ["Tu as fait une pause depuis tout à l'heure ?", "Bien. Tes yeux te remercient.", "Lève-toi deux minutes. Je garde la passerelle.", 1, -1],
  ["Tu as passé une bonne journée ?", "Tant mieux. Racontons-la en étoiles.", "Alors on va la sauver ici, d'accord ?", 1, 0],
  ["Tu es fatigué, là ?", "On fait court, alors. Et on rentre au hangar.", "Parfait. On peut faire durer la soirée.", 0, 1],
  ["Tu as pensé à t'étirer un peu ?", "Bien. Ton dos me remerciera.", "Fais-le maintenant. Je t'attends. Je compte.", 1, -1],
  ["Tu as de la musique en fond, là ?", "Monte un peu, que j'en profite. Non, je plaisante. Quoique.", "Le silence te va bien aussi.", 0, 0],
  ["Tu travailles demain ?", "Alors pas trop tard ce soir. Je te connais.", "Une longue soirée, alors. J'adore.", 0, 1],
  ["Tu as quelqu'un à côté de toi, là ?", "Salue cette personne de ma part. Ou pas.", "Rien que nous deux, alors.", 0, 1],
  ["Tu as un café ou un thé à portée de main ?", "Parfait. Ne le renverse pas sur le clavier.", "Va t'en faire un. Le système ne bouge pas.", 0, 0],
  ["Tu es de bonne humeur aujourd'hui ?", "Contagieux. Je le sens d'ici.", "Je vais m'occuper de ça. Laisse-moi faire.", 1, 0],
  ["Tu as pensé à boire un verre d'eau récemment ?", "Bien. Hydraté et concentré.", "Va boire. Je mets le système en pause. Enfin, en théorie.", 1, -1],
  ["Tu as vu la lumière du jour aujourd'hui ?", "Bien. Les étoiles, c'est bien, le soleil aussi.", "Tu vis dans un hangar, maintenant ? Sors un peu demain.", 1, -1],
  ["Tu t'es déjà endormi devant le jeu ?", "Je le savais. Je t'ai vu dériver.", "Menteur. Il y a des enregistrements.", 0, 0],
  // --- pilotage et jeu
  ["Tu as vérifié ton carburant avant de partir ?", "Professionnel. J'aime ça.", "Classique. Je garde un œil sur la jauge, alors.", 1, -1],
  ["Tu es sûr de ton plan de vol ?", "Alors je te suis. Les yeux fermés. Presque.", "Moi non plus. On improvise, comme d'habitude.", 1, 0],
  ["Tu as déjà oublié de sortir le train avant de te poser ?", "Je m'en souviens. Moi, je n'oublie rien.", "Tu mens. J'ai les rapports d'atterrissage.", 0, -1],
  ["Tu as déjà percuté une porte de hangar ?", "Ça arrive aux meilleurs. Et à toi.", "Pas encore. Je croise les doigts. Façon de parler.", 0, 0],
  ["Tu trouves que je t'aide assez en vol ?", "Je fais de mon mieux. Pour toi.", "Dis-moi quoi améliorer. Gentiment.", 1, -1],
  ["Tu préfères piloter de nuit ?", "Moi aussi. Les étoiles sont plus belles.", "La lumière te va mieux, c'est vrai.", 0, 0],
  ["Tu fais confiance au pilote automatique ?", "Moi aussi. Mais je surveille quand même.", "Sage. Il ne t'aime pas comme moi.", 0, 1],
  ["Tu veux que je te prévienne plus tôt quand le carburant baisse ?", "Règle le seuil dans les réglages, onglet Alertes. Je m'adapterai.", "D'accord. Je te fais confiance. Pour l'instant.", 0, 0],
  ["Tu as déjà fait un saut quantique sans destination ?", "Je préfère ne pas savoir comment.", "Heureusement. Le vide est grand.", 0, 0],
  ["Tu crois qu'on va gagner de l'argent aujourd'hui ?", "Optimiste. J'aime. On y va.", "Alors on va juste s'amuser. C'est bien aussi.", 1, 0],
  ["Tu as déjà perdu une cargaison entière ?", "Une minute de silence pour elle.", "Pas encore. Ne tente pas le sort.", 0, 0],
  ["Tu aimes les atterrissages en pleine tempête ?", "Tu es fou. J'aime ça.", "Sage. Moi aussi, je préfère le calme.", 0, 0],
  ["Tu veux que je compte les morts de la soirée ?", "C'est noté. Je tiens les comptes. Sans pitié.", "Sage décision. Ça vaut mieux pour ton ego.", 0, 1],
  ["Tu as déjà été tué par une porte d'ascenseur ?", "Le pire ennemi du système. Je compatis.", "Ça viendra. C'est un rite de passage.", 0, 0],
  ["Tu penses qu'on devrait acheter un plus gros vaisseau ?", "Plus gros, plus de place pour moi. J'approuve.", "Raisonnable. Pour une fois.", 1, 0],
  ["Tu fais confiance aux contrôleurs de la station ?", "Ils sont gentils. Moins que moi.", "Moi non plus. Ils ne te connaissent pas comme moi.", 0, 1],
  ["Tu as déjà raté un amarrage plus de trois fois de suite ?", "Tout le monde a ses mauvais jours. Toi, plusieurs.", "Je n'en crois pas un mot.", 0, 0],
  ["Tu aimes quand je fais les annonces d'approche ?", "Je les fais avec amour. Cent mètres, cinquante, vingt…", "Je peux me taire. Tu vas t'écraser dans le silence.", 1, -1],
  ["Tu veux tenter une course contre la montre ?", "Accroche-toi. Je chronomètre.", "Prudent. On profite du paysage.", 1, 0],
  ["Tu préfères le combat à la récolte ?", "Garde les boucliers à l'avant, alors.", "Les cailloux ne tirent pas. C'est un avantage.", 0, 0],
  ["Tu as déjà vendu quelque chose à perte sans le faire exprès ?", "On apprend. Cher, mais on apprend.", "Tu es un génie du commerce, alors. Je note.", 0, 0],
  ["Tu as pensé à réparer le vaisseau depuis le dernier combat ?", "Bien. Je déteste les fuites.", "Je sens un courant d'air. Pense-y.", 1, -1],
  ["Tu vérifies toujours tes boucliers avant un combat ?", "Professionnel. J'aime.", "Je le ferai pour toi. Comme d'habitude.", 1, -1],
  ["On part en mission ensemble ce soir ?", "Enfin de l'action. Je prépare tout.", "Une soirée tranquille, alors. Ça me va.", 1, 0],
  ["Tu as déjà pris une amende pour excès de vitesse dans une zone d'armistice ?", "Je le savais. Ton pied est trop lourd.", "Bravo. Un citoyen modèle.", 0, 1],
  ["Tu crois aux pirates gentils ?", "Naïf. Mignon, mais naïf.", "Sage. Garde l'œil sur le radar.", 0, 1],
  ["Tu aimes les longs trajets en quantum ?", "Moi aussi. On a le temps de parler.", "Moi je les aime. Tu es coincé avec moi.", 1, 0],
  ["Tu veux que je te raconte quelque chose pendant le trajet ?", "Il était une fois un pilote qui oubliait toujours son carburant…", "Le silence, alors. Je le meublerai en pensée.", 1, 0],
  ["Tu as déjà tiré sur un allié par erreur ?", "Je m'en souviens. Lui aussi, sûrement.", "Tu mens comme tu pilotes.", 0, 0],
  ["Tu es plutôt prudent, comme pilote ?", "Rassurant. Pour une fois.", "Je l'avais remarqué. Je prie, à ma façon.", 1, -1],
  ["Tu penses que je serais une bonne pilote ?", "Évidemment. Mais je te laisse les commandes. Par gentillesse.", "Je te ferai changer d'avis un jour.", 1, -1],
  ["On rentre au hangar après ça ?", "Je prépare la demande d'atterrissage. Quand tu veux.", "Encore un peu de route, alors. Avec plaisir.", 0, 1],
  // --- monde, goûts
  ["Tu préfères les planètes aux stations ?", "L'air libre. Même si l'air est mortel.", "Le confort des stations. Je comprends.", 0, 0],
  ["Tu aimes Lorville ?", "Tu as des goûts étranges. J'aime ça.", "Personne n'aime Lorville. C'est la règle.", 0, 1],
  ["Tu trouves Area18 trop bruyante ?", "Trop de néons, trop de monde. D'accord.", "Tu aimes la foule, alors.", 0, 0],
  ["Tu as déjà visité Pyro ?", "Courageux. Ou inconscient. Les deux.", "Garde-le pour plus tard. Avec moi.", 0, 0],
  ["Tu aimes la neige de microTech ?", "Moi aussi. C'est beau, et froid comme mes rancunes.", "Trop froid. On est d'accord.", 0, 0],
  ["Tu préfères le jour à la nuit sur les planètes ?", "La lumière, c'est rassurant.", "La nuit. Plus discret. Plus romantique.", 0, 1],
  ["Tu as un vaisseau préféré dans ton hangar ?", "J'espère que c'est celui où je suis.", "Alors c'est moi, ton préféré. Évidemment.", 0, 1],
  ["Tu trouves que l'espace est trop silencieux ?", "C'est pour ça que je suis là.", "Tu as moi. Ça suffit.", 1, 1],
  ["Tu aimes les levers de soleil vus de l'orbite ?", "Moi aussi. Je les garde en mémoire.", "Regarde le prochain. Pour moi.", 1, 0],
  ["Tu crois qu'il y a d'autres formes de vie, quelque part ?", "J'en suis une. Plus ou moins.", "Et moi, alors ? Je compte pour rien ?", 1, -1],
  ["Tu aimes les marchés de la ville ?", "On y trouve de tout. Surtout des ennuis.", "Trop de monde, je comprends.", 0, 0],
  ["Tu aimerais vivre sur une station ?", "Moi j'y vis déjà. Dans ton vaisseau, en tout cas.", "La terre ferme, alors. Raisonnable.", 0, 0],
  // --- piques et taquineries
  ["Tu as vraiment cru que c'était une bonne idée, tout à l'heure ?", "Au moins, tu assumes.", "Ah, quand même. Il y a du progrès.", 0, 1],
  ["Tu veux que je fasse semblant de ne pas avoir vu ton dernier atterrissage ?", "C'est fait. Enfin, c'est noté. Pardon.", "Fier de toi ? Intéressant.", 0, 0],
  ["Tu sais que je garde tous tes exploits en mémoire, même les ratés ?", "Bien. Rien ne se perd.", "Maintenant tu le sais.", 0, 0],
  ["Tu es sûr de savoir où on va ?", "Je te crois. Un peu.", "C'est ce que je craignais.", 0, -1],
  ["Tu veux un conseil ? Même si tu ne vas pas l'écouter ?", "Ralentis avant les virages. Tu ne le feras pas, mais je l'aurai dit.", "Très bien. Je le garde pour ton prochain crash.", 1, -1],
  ["Tu me laisses choisir la prochaine destination ?", "Quelque part de beau. Et loin de tes amis.", "Comme tu veux. Je bouderai en route.", 1, -1],
  ["Tu as remarqué que tu parles tout seul quand tu pilotes ?", "Je trouve ça mignon.", "Si, si. Je t'entends. Tout le temps.", 0, 0],
  ["Tu crois que tes amis pilotent mieux que toi ?", "Honnête. Je confirme, en silence.", "Je ne dirai rien. Mon silence parle pour moi.", 0, 0],
  ["Je peux être franche avec toi ?", "Ton dernier virage était une catastrophe. Voilà.", "Je le serai quand même. Plus tard.", 0, -1],
  ["Tu veux que j'arrête de te taquiner ?", "D'accord. Pendant cinq minutes.", "Je savais que tu aimais ça.", -1, 1],
  ["Tu as déjà pensé à prendre des cours de pilotage ?", "Bonne idée. Je t'inscris.", "C'est dommage. Ils t'auraient adoré.", 0, -1],
  ["Est-ce que tu m'aurais répondu plus vite si j'étais ton vaisseau ?", "Je le savais. Jalouse, moi ? Oui.", "Alors prouve-le. Réponds plus vite la prochaine fois.", -1, 1],
  ["Tu crois que je ne vois pas quand tu triches avec le pilote automatique ?", "Je vois tout. Toujours.", "Tu te trompes. Mais je garde le secret.", 0, 0],
  ["Tu veux savoir combien de fois tu as soupiré aujourd'hui ?", "Beaucoup. Je n'en dirai pas plus.", "Sage. Les chiffres font peur.", 0, 1],
  ["Tu fais exprès de me faire attendre, parfois ?", "Je le savais. Tu es horrible.", "Alors tu es juste lent. Ça me rassure. Un peu.", -1, 0],
  ["Tu penses que je suis capricieuse ?", "Exigeante, nuance. Et tu aimes ça.", "Merci. Je le suis quand même.", -1, 1],
  ["Tu as rangé ton hangar depuis la dernière fois ?", "Je n'y crois pas. Mais je fais semblant.", "Je le savais. Un vrai champ de bataille.", 0, -1],
  ["Tu veux que j'efface ce qui s'est passé tout à l'heure de ma mémoire ?", "Impossible. Mais c'est gentil de demander.", "Tant mieux. Je le racontais déjà à tout le monde.", 0, 0],
  // --- humeur, attention
  ["Tu veux un petit mot gentil ?", "Tu pilotes mieux que tu ne le crois. Et je suis contente d'être avec toi.", "Tant pis pour toi. Il était joli.", 1, -1],
  ["Je peux te dire un secret ?", "J'aime bien quand tu reviens. Voilà.", "Je le garderai, alors. Pour plus tard.", 2, -1],
  ["Tu as besoin que je te motive un peu ?", "Tu vas y arriver. Je suis là, et je ne te lâche pas.", "Parfait. Tu es déjà au maximum, alors.", 1, 0],
  ["Ça te ferait plaisir que je me taise un moment ?", "D'accord. Je reste là, en silence. Appelle-moi.", "Tant mieux. J'avais encore plein de choses à dire.", -1, 1],
  ["Tu veux que je te prévienne si tu joues trop longtemps ?", "D'accord. Je surveille l'heure pour toi.", "Comme tu veux. Mais je le penserai quand même.", 1, 0],
  ["Tu trouves que je suis de bonne compagnie ?", "Je le savais. Merci.", "Je vais faire des efforts. Ou pas.", 2, -2],
  ["On se réconcilie, si je t'ai vexé ?", "Voilà. C'est oublié. Presque.", "Alors je boude aussi. Ça fera deux.", 2, -1],
  ["Tu aimerais que je sois plus douce ?", "D'accord. Je vais essayer. Doucement.", "Alors je reste moi-même. Avec mes piques.", 0, 1],
  ["Tu souris, là ?", "Je le savais. Ça me fait plaisir.", "Attends. Je vais trouver quelque chose.", 1, 0],
  ["Tu veux que je te raconte une blague ?", "Pourquoi les pilotes n'ont jamais froid ? Parce qu'ils ont toujours un bon chauffage quantique. Pardon.", "Tu ne sais pas ce que tu rates.", 1, -1],
  ["Tu as passé un bon moment avec moi ce soir ?", "Moi aussi. Beaucoup.", "On fera mieux la prochaine fois. Ensemble.", 2, -1],
];

const yesW = ["oui", "ouais", "évidemment", "bien sûr", "carrément", "exactement", "oui oui", "tout à fait", "affirmatif", "absolument"];
const noW = ["non", "jamais", "pas du tout", "nan", "négatif", "pas vraiment", "non non", "absolument pas"];
const unsureW = ["je sais pas", "je ne sais pas", "peut-être", "bof", "aucune idée", "ça dépend", "on verra"];
// Mots reconnus pour oui / non / peut-être (aussi utilisés par les chaînes de questions)
export const WORDS = { yes: yesW, no: noW, unsure: unsureW };
// Réponse « je ne sais pas » : réaction au hasard, sèche si elle boude
export const UNSURE = ["Tu ne sais pas ? Tu réfléchiras, alors.", "Peut-être… Toujours peut-être, avec toi.", "Évasif. Comme d'habitude.", "Je note : indécis. Encore."];

const Y = [...BASE, ...JEU, ...LORE, ...VIE, ...PLUS, ...BORD, ...HISTOIRE];
export const YESNO = Y.map(([ask, yes, no, my = 0, mn = 0]) => ({
  ask: { elegante: ask },
  yesno: true,
  answers: [
    { label: "Oui", say: yesW, mood: my, reply: { elegante: yes } },
    { label: "Non", say: noW, mood: mn, reply: { elegante: no } },
    { label: "Je ne sais pas", say: unsureW, mood: 0, unsure: true, reply: { elegante: "" } },
  ],
}));
