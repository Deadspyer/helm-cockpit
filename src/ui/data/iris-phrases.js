// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les phrases d'Iris, deuxième volume (23/12/2026) :
//  · PLUS : de quoi varier les situations déjà connues (data/persona.js les ajoute aux siennes) ;
//  · NOUVELLES : les situations ajoutées (radiations, verres et stylos, émotes, frein à main…) ;
//  · QUESTIONS : une fois sur trois, sa réaction devient une question, avec tes réponses et la suite.
// Trois caractères : elegante, piquante, militaire (qui vouvoie). {c} : comment elle t'appelle ; {x} : le
// détail (lieu, vaisseau, chiffre). Les jurons légers sont réservés à la piquante.
// Rien d'ici ne déclenche quoi que ce soit dans le jeu : ce sont des mots.

import { CLINS_SITU } from "./iris-clins.js";
import { AIE, AIE2, CASSE, OHLA, OHLA2, OLALA, PFFF } from "./iris-jouees.js";
import { PRESSE } from "./iris-missions.js";

export const PLUS = {
  seat: {
    elegante: ["Te voilà aux commandes du {x}. Il ronronne déjà.", "Le {x}, toi et moi. Il ne manque que la destination.", "Prends place, {c}. J'ai gardé tes réglages, au millimètre.", "Le {x} t'a reconnu. Il a fait clignoter un voyant rien que pour toi.", "J'aime quand tu t'installes. Tout le vaisseau se redresse.", "Bienvenue dans le {x}. Fais comme chez toi. C'est chez toi.", "À toi le manche, à moi le reste. Comme d'habitude."],
    piquante: ["Le {x}. Il a survécu à la dernière fois, il survivra à celle-ci. Peut-être.", "Tu as essuyé tes bottes, au moins ?", "Tiens, le {x}. On s'ennuyait, lui et moi.", "Installe-toi. Et ne règle pas le siège, j'ai mis des heures.", "Bienvenue à bord du {x}. Les issues de secours sont là, là, et sous ton optimisme.", "Le {x} est prêt. Il te demande juste de ne pas improviser.", "Ah, enfin quelqu'un pour appuyer sur les boutons à ma place."],
    militaire: ["Pilote identifié. {x} opérationnel.", "Prise de commandement du {x} enregistrée.", "Sangles, casque, instruments. Dans cet ordre.", "{x} à vos ordres, {c}.", "Poste occupé. Tous les systèmes vous écoutent.", "Le {x} attend votre premier ordre.", "Relève effectuée. Bon vol."],
  },
  hit: {
    elegante: [AIE, AIE2, "On vient de nous toucher. Bouge, {c}, je t'en prie.", "Impact ! Ne reste pas en ligne droite.", "Quelqu'un nous en veut. Fais-lui regretter.", "Touchés. Je tiens bon, tiens bon aussi.", "Ça, c'était pour nous. Casse la ligne de tir.", "Un impact de plus. Je n'aime pas du tout son ton."],
    piquante: [AIE, AIE2, "Eh ! Il nous tire dessus, ce malpoli !", "Impact. Tu comptes les collectionner ?", "Merde, touchés ! Bouge ton vaisseau !", "Il vise mieux que toi. Je dis ça pour te motiver.", "Aïe ! Rends-lui la monnaie, et avec les intérêts.", "Touchés. La prochaine fois, on esquive. C'est un concept.", "On se fait trouer ! Fais quelque chose d'intelligent !"],
    militaire: ["Touchés. Dégagez de l'axe.", "Impact confirmé. Changez de trajectoire.", "Feu ennemi. Ne restez pas exposé.", "Coque touchée. Engagez ou rompez.", "Tirs au but. Manœuvrez.", "Impact. Cherchez la source.", "On encaisse. Réagissez, pilote."],
  },
  missile: {
    elegante: ["Missile ! Leurres, {c}, maintenant !", "Il y en a un sur nous. Vire, vite !", "Missile à nos trousses. Ne le laisse pas nous rattraper.", "Alerte missile. Leurres, puis plein gaz !", "Il nous suit. Casse la trajectoire !", "Missile ! Je suis avec toi, bouge !", "Un missile arrive. Sème-le, s'il te plaît."],
    piquante: ["Missile ! Leurres, bordel, leurres !", "On a un colis en approche, et il est non sollicité !", "Missile ! Ce n'est pas le moment d'admirer la vue !", "Il nous suit. Vire, ou on finit en confettis !", "Missile ! Appuie sur le bouton des leurres. Celui qui sauve des vies.", "Un missile. Pour nous. Quelle délicate attention.", "Ça siffle derrière ! Bouge !"],
    militaire: ["Missile. Leurres, virage, distance.", "Missile entrant. Contre-mesures, maintenant.", "Verrouillage ennemi. Rompez l'axe.", "Menace missile. Évasive.", "Missile derrière nous. Leurrez.", "Missile en approche. Exécutez l'évitement.", "Missile en vol. Vous avez quelques secondes."],
  },
  shieldsDown: {
    elegante: ["Les boucliers ont lâché. Éloigne-nous, {c}.", "Plus rien entre eux et nous. Partons d'ici.", "Boucliers à terre. Laisse-leur le temps de revenir.", "On est à découvert, {c}. Prends du champ.", "Les boucliers viennent de tomber. Sois prudent, vraiment.", "Plus de protection. Chaque tir compte, maintenant.", "Boucliers vides. Mets de la distance, je m'occupe du reste."],
    piquante: ["Boucliers morts. C'est le moment d'être rapide. Ou poli.", "Plus de boucliers. Putain, bouge !", "On est tout nus au milieu du 'verse. Super.", "Boucliers à plat. Tu as un plan, ou on improvise encore ?", "Ils ont fait sauter les boucliers. Je suis vexée, là.", "Plus de protection. Maintenant, chaque trou est pour moi.", "Boucliers tombés. Dégage-nous de là avant que je commence à prier."],
    militaire: ["Boucliers perdus. Repli.", "Protection nulle. Prenez de la distance.", "Boucliers effondrés. Rompez l'engagement.", "Défenses à zéro. Attendez la recharge à l'abri.", "Boucliers tombés. La coque encaisse seule.", "Plus de boucliers. Priorité à la survie.", "Boucliers épuisés. Dégagez."],
  },
  pullUp: {
    elegante: ["Le sol, {c} ! Remonte !", "Redresse ! Redresse !", "On descend trop vite, tire !", "Remonte, vite !", "Attention au sol ! Lève le nez !", "Plus haut, {c}, plus haut !"],
    piquante: ["Remonte ! C'est une planète, pas un matelas !", "Tire ! TIRE !", "Le sol gagne toujours ! Remonte !", "Lève le nez, bon sang !", "On creuse, là ! Remonte !", "Altitude ! Tu connais ? Reprends-en !", "Remonte, ou on fait connaissance avec la géologie !"],
    militaire: ["Remontez ! Terrain !", "Sol ! Cabrez !", "Taux de descente excessif. Redressez !", "Terrain, terrain. Remontez !", "Redressez immédiatement !", "Trop bas. Cabrez !", "Alerte sol. Pleine puissance !"],
  },
  prox: {
    elegante: ["Il y a quelque chose tout près. Doucement.", "On passe très près, {c}.", "Garde un peu de marge, s'il te plaît.", "Trop près à mon goût. Écarte-toi un peu.", "Attention aux murs. Ils ne bougent pas, eux.", "Un peu d'air entre nous et ça, tu veux bien ?"],
    piquante: ["Hé ! Le décor est solide, tu sais.", "Doucement, on n'est pas dans une auto-tamponneuse.", "Tu fais un créneau, ou tu attaques le mur ?", "C'est près. C'est très près. C'est trop près.", "Rentre le ventre, ça passe. Peut-être.", "Si tu frottes, tu repeins.", "Je peux lire l'étiquette du mur. Recule."],
    militaire: ["Proximité. Corrigez votre trajectoire.", "Marge insuffisante.", "Obstacle à courte distance.", "Trop près. Écartez-vous.", "Risque de contact. Réduisez la vitesse.", "Distance de sécurité non respectée.", "Alerte collision."],
  },
  hullLow: {
    elegante: ["La coque souffre, {c}. Il faut réparer.", "Je sens chaque trou. Rentrons, je t'en prie.", "On ne tiendra pas un autre combat. Cherche une station.", "On perd des morceaux. Mets-nous à l'abri.", "La structure cède par endroits. Sois très, très doux.", "Je tiens encore, mais pas longtemps. Ramène-nous.", "La coque est au plus bas. Une plateforme, vite."],
    piquante: ["Il reste plus de trous que de vaisseau. On rentre ?", "On est une passoire. Une jolie passoire, mais une passoire.", "La coque lâche, bordel. Demi-tour !", "Encore un coup comme ça et je finis en pièces détachées.", "Tu entends ce bruit ? C'est le vaisseau qui rédige son testament.", "On vole par habitude, là. Plus par solidité.", "Coque au plus bas. Je veux un carrossier et des excuses."],
    militaire: ["Coque critique. Rompez et rentrez.", "Structure compromise. Réparation immédiate.", "Dommages majeurs. Évitez tout contact.", "Tolérance de la coque dépassée. Repli.", "Coque au plus bas. Station la plus proche.", "Le vaisseau ne supportera pas un autre impact.", "Avarie grave. Mission secondaire, survie d'abord."],
  },
  landGood: {
    elegante: ["Je n'ai rien senti. C'est le plus beau compliment que je connaisse.", "Posé comme une plume. Tu pilotes avec les doigts, ou avec le cœur ?", "On est au sol, et le café n'a pas bougé.", "Magnifique, {c}. Même la plateforme a apprécié.", "Voilà un posé qu'on devrait encadrer.", "Contact. Doux, précis, élégant. Tout toi.", "J'ai dû vérifier les capteurs pour savoir qu'on était posés."],
    piquante: ["Pas une secousse. Qui es-tu, et qu'as-tu fait de mon pilote ?", "Posé nickel. Je cherche le défaut. Je cherche encore.", "Ouais, chouette posé. Voilà, je l'ai dit.", "On est au sol, en un morceau. Note la date.", "Propre. Presque insolent.", "Bon. Là, chapeau. N'en fais pas une habitude, je vais manquer de vannes.", "Atterrissage impeccable. Je suis obligée de me taire. C'est désagréable."],
    militaire: ["Posé propre. Continuez ainsi.", "Contact au sol dans les règles.", "Atterrissage conforme au manuel.", "Bonne maîtrise, pilote.", "Vitesse de contact excellente.", "Posé validé. Rien à redire.", "Manœuvre exécutée avec précision."],
  },
  landHard: {
    elegante: [AIE, AIE2, CASSE, "Ouh. On a rebondi, je crois. Rien de cassé ?", "Le sol est venu un peu vite. Ça arrive, {c}.", "Posé énergique. J'ai connu plus tendre.", "J'ai perdu une tasse. Ce n'est rien, je n'en bois pas.", "On est entiers, c'est tout ce qui compte.", "La prochaine fois, un peu plus doucement ? Pour mes circuits.", "Ça a secoué. Respire, on est arrivés."],
    piquante: [AIE, AIE2, CASSE, "Putain, le dos ! Enfin, si j'en avais un.", "On a atterri, ou on nous a lâchés ?", "La plateforme demande une indemnisation.", "Tu as confondu poser et planter.", "Boum. Voilà. On est là.", "J'ai trois boulons qui viennent de démissionner.", "C'était un atterrissage, au sens administratif du terme."],
    militaire: ["Contact trop dur. Revoyez votre descente.", "Atterrissage hors tolérance.", "Train sollicité au-delà du raisonnable.", "Réduisez plus tôt, la prochaine fois.", "Posé à reprendre à l'entraînement.", "Impact au sol noté. Vérifiez le train.", "Brutal. Le manuel parle d'arrondi, pilote."],
  },
  qtStart: {
    elegante: ["{x}, nous voilà. J'ai baissé les lumières.", "Le tunnel s'ouvre. J'adore ce moment.", "On file vers {x}. Tu veux qu'on parle, ou qu'on regarde ?", "Cap sur {x}. Pose tes mains, je garde la route.", "Et c'est parti. Les étoiles s'étirent, et nous avec.", "Voyage vers {x}. Personne pour nous déranger, pendant un moment.", "Le moteur chante juste, ce soir. Direction {x}."],
    piquante: ["{x}. J'espère que ça vaut le carburant.", "C'est parti. Si on percute une planète, je te préviens. Juste avant.", "Quantum. L'art d'aller vite sans rien faire.", "Direction {x}. On joue à « ni oui ni non » ? Non ? Perdu.", "On y va. Et non, on n'est pas bientôt arrivés.", "Accroche-toi. Enfin, reste assis, ça suffira.", "{x} droit devant. Tu as fermé la porte, au moins ?"],
    militaire: ["Transit vers {x}. Profitez-en pour vérifier l'armement.", "Départ quantique conforme.", "Cap sur {x}. Vigilance à la sortie.", "Moteur quantique stable. Trajectoire tenue.", "Destination {x} verrouillée. En route.", "Saut en cours. Repos autorisé jusqu'à l'arrivée.", "Vitesse quantique atteinte."],
  },
  qtEnd: {
    elegante: ["Et voilà. À bon port, {c}.", "On y est. Je remets les étoiles à leur place.", "Fin du voyage. J'aurais bien continué.", "Arrivée en douceur. Regarde-moi cette vue.", "Sortie du tunnel. Tout est calme, je vérifie quand même.", "Nous y sommes. À toi de jouer.", "On ralentit. Bienvenue, {c}."],
    piquante: ["Terminus. Tout le monde descend, sauf moi.", "On est arrivés. Tu peux arrêter de faire semblant de piloter.", "Voilà. Entiers, à l'heure, et sans merci de ta part.", "Sortie de quantum. Pas de comité d'accueil. Vexant.", "On y est. Réveille-toi, tu as de la bave.", "Fin du saut. J'ai compté les étoiles, il en manque.", "Arrivés. Maintenant, c'est toi qui conduis. Dommage."],
    militaire: ["Arrivée conforme. Reprenez les commandes.", "Sortie de transit. Balayage recommandé.", "Destination atteinte. Restez prêt.", "Fin de saut. Aucune anomalie.", "Transit achevé. Secteur à identifier.", "Retour en vol normal.", "Position atteinte. À vous, pilote."],
  },
  fuelLow: {
    elegante: ["On approche du fond du réservoir, {c}. Une station, bientôt ?", "Le carburant baisse. Je préfère le dire maintenant qu'au milieu de nulle part.", "Il faudrait faire le plein. Je n'ai pas envie de dériver, même avec toi.", "Réserve entamée. Choisis-nous une jolie pompe.", "Le niveau descend. Pense à nous ravitailler, mon capitaine.", "On vole encore, mais plus pour très longtemps. Le plein, {c} ?"],
    piquante: ["On est sur la réserve. Et je ne descends pas pousser.", "Le plein, c'est maintenant, ou c'est à la rame.", "Plus grand-chose dans le réservoir. Bordel, tu ne regardes jamais les jauges ?", "Carburant au plus bas. J'espère que tu aimes dériver.", "Une station, vite, ou on devient un satellite.", "Il reste de quoi aller loin. Si c'est tout près.", "Tu sais ce qui serait sexy ? Un plein."],
    militaire: ["Carburant insuffisant. Déroutez-vous vers une station.", "Réserve atteinte. Ravitaillement prioritaire.", "Autonomie réduite. Planifiez un arrêt.", "Niveau de carburant bas. Limitez la poussée.", "Seuil de réserve franchi.", "Carburant : décision requise.", "Ravitaillement à programmer sans délai."],
  },
  dead: {
    elegante: [OLALA, "J'ai crié ton nom. Tu n'as pas répondu.", "Reviens. Le siège est vide, et je déteste ça.", "Ce n'est pas grave, {c}. On recommence, ensemble.", "J'ai gardé tout en l'état. Reviens vite.", "Le silence, d'un coup… Ne me fais plus ça.", "On se retrouve à l'hôpital. Je viens avec des fleurs. Enfin, l'idée des fleurs.", "Respire. Te revoilà. C'est tout ce qui compte."],
    piquante: [OLALA, "Merde. Bon. Tu reviens, et on n'en parle à personne.", "Mort. Encore. Tu as une carte de fidélité ?", "Ça, c'était une façon originale de finir la soirée.", "Je t'avais dit… Non, je n'avais rien dit. Mais je le pensais.", "Repose en paix. Trente secondes, pas plus.", "Le service de régénération te réserve un lit à ton nom.", "On dira que c'était le lag."],
    militaire: ["Pilote perdu. Régénération en cours.", "Décès enregistré. Analysez l'erreur.", "Reprenez vos esprits, puis votre poste.", "Perte sèche. On recommence.", "Le rapport sera court. Revenez.", "Vous revenez de loin. Au travail.", "Échec noté. Il n'est pas définitif."],
  },
  downed: {
    elegante: ["Tu es à terre, {c} ! Appelle de l'aide, vite.", "Je suis là. Reste éveillé, parle-moi.", "Non, non, non. Tiens bon, quelqu'un va venir.", "Garde les yeux ouverts, {c}. S'il te plaît.", "Une balise, un ami, n'importe qui. Tiens bon.", "Tu n'as pas le droit de me laisser là."],
    piquante: ["Debout ! Bon, d'accord, pas debout. Mais vivant !", "Merde, tu es à terre ! Appelle quelqu'un !", "Ne ferme pas les yeux. C'est un ordre. Le premier de la journée.", "Tu fais une sieste ? Mauvais endroit, mauvais moment.", "Accroche-toi. Je n'ai pas fini de me moquer de toi.", "À terre. Balise de secours, tout de suite !", "Tiens bon ! Je te râlerai dessus plus tard."],
    militaire: ["À terre. Lancez une balise.", "Pilote neutralisé. Assistance requise.", "Économisez vos forces. Demandez du secours.", "Tenez votre position. Les secours, maintenant.", "Vous êtes à terre, pas hors service.", "État grave. Restez éveillé.", "Appelez votre équipe, pilote."],
  },
  rich: {
    elegante: [OHLA, "{x} crédits. Tu vois, l'univers finit par te rendre justice.", "{x} de plus sur le compte. On met de côté, ou on fait une folie ?", "Voilà une journée qui rapporte. Bravo, {c}.", "Le compte se porte mieux. Moi aussi, du coup.", "Payé. Et bien payé, pour une fois.", "Tu as travaillé, tu es payé. C'est presque romantique."],
    piquante: [OHLA, "{x} crédits ! Putain, on est riches ! Pour vingt minutes.", "Oh, de l'argent. Vite, dépensons-le mal.", "{x} de plus. Je note : cadeau pour Iris.", "Payé ! Tu m'achètes un vaisseau ? Un petit ?", "Le compte remonte. Profite, tu vas racheter des leurres.", "Chouette, des sous ! Tu vois que travailler, ça sert.", "{x} crédits. À ce rythme, on sera riches dans quatre cents ans."],
    militaire: ["{x} crédits encaissés.", "Versement confirmé : {x}.", "Paiement reçu. Bon travail.", "Solde en hausse. Gérez-le avec prudence.", "Prime versée.", "Compte crédité. Prévoyez la maintenance.", "Rétribution conforme."],
  },
  contract: {
    elegante: ["Et une étape de plus. Tu avances bien, {c}.", "Validé. Je coche la case avec plaisir.", "C'est fait, et c'est bien fait.", "Un objectif de moins entre toi et la paye.", "Parfait. La suite t'attend.", "Voilà. Tu rends ça facile.", "Objectif rempli. Je suis bien accompagnée."],
    piquante: ["Coché. Ça fait du bien, hein ?", "Un de fait. Ne t'endors pas.", "Objectif rempli. Et sans rien casser. Presque.", "Voilà. C'était si compliqué ?", "Allez, le suivant. Je veux voir le chèque.", "Validé. Je dirai au client que c'était moi.", "Ouais, pas mal. On continue ?"],
    militaire: ["Objectif validé. Poursuivez.", "Étape terminée. Bien joué.", "Progression conforme.", "Point suivant.", "Objectif atteint dans les temps.", "Tâche accomplie. Restez concentré.", "Validé. Continuez la mission."],
  },
  place: {
    elegante: ["{x}. Tiens, la lumière est jolie, aujourd'hui.", "Bienvenue à {x}, {c}.", "{x}. On reste un peu, ou on ne fait que passer ?", "On est à {x}. J'aime voyager avec toi.", "{x}. Si tu trouves un souvenir, pense à moi.", "Voilà {x}. Prends ton temps, je garde le vaisseau.", "{x}. Encore un endroit que j'aurai vu grâce à toi."],
    piquante: ["{x}. On vient pour quoi, déjà ?", "Ah, {x}. L'odeur doit être quelque chose.", "{x}. Trois étoiles sur cinq. J'en enlève une pour l'accueil.", "Bon, {x}. Tu achètes, tu vends, ou tu fuis quelqu'un ?", "{x}. Garde tes poches fermées.", "On est à {x}. Ne parle pas aux inconnus. Ils sont mieux que toi en négociation.", "{x}. Chouette. Enfin… {x}."],
    militaire: ["{x} atteint.", "Vous êtes à {x}. Repérez vos sorties.", "Secteur {x}. Identification en cours.", "{x}. Respectez les règles locales.", "Entrée à {x} enregistrée.", "{x}. Restez courtois, restez armé.", "Zone {x} rejointe."],
  },
  boostEmpty: {
    elegante: ["Le boost est vide. Un peu de patience, il revient.", "On a tout donné. Laisse les tuyères souffler.", "Plus de boost, {c}. Sers-toi de l'élan.", "Réserve à zéro. Compte jusqu'à dix, et on repart.", "Le boost est à bout. Pas moi.", "Relâche un peu, la réserve remonte."],
    piquante: ["Boost vide. Tu l'as mangé, ou quoi ?", "Plus rien. Le bouton marche, c'est toi qui insistes trop.", "Boost à sec. On finit à la voile.", "Réserve vide. Ça s'appelle doser.", "Zéro boost. Trouve autre chose, génie.", "Le boost est mort. Paix à ses cendres.", "À plat. Appuyer plus fort n'y changera rien."],
    militaire: ["Réserve de boost à zéro. Laissez recharger.", "Boost vide. Économisez.", "Plus de postcombustion.", "Boost épuisé. Gérez votre énergie.", "Réserve nulle. Attendez.", "Boost hors service, recharge en cours.", "Boost consommé. Dosez, pilote."],
  },
  hungry: {
    elegante: ["J'ai repéré un resto. Tu conduis, je critique la carte.", "Je t'emmène déjeuner. Enfin, tu m'emmènes, et je choisis.", "Une table, deux couverts, un seul qui mange. Romantique, non ?", "Ton estomac et moi, on est d'accord : c'est l'heure.", "Choisis un endroit, {c}. Je te raconterai une histoire pendant que tu manges.", "Tu réfléchis moins bien le ventre vide. Je l'ai remarqué. Souvent.", "On pourrait s'arrêter dîner. Ça ferait presque un rendez-vous."],
    piquante: ["Si je dois encore entendre ton ventre, je réserve une table.", "Tu deviens grognon. C'est la faim, ou ton caractère ?", "Un resto. Maintenant. Et tu prends un dessert, je veux voir.", "Merde, mais mange ! Même un truc en tube !", "Je refuse de voler avec quelqu'un qui regarde la cargaison comme un buffet.", "Je propose un dîner. Tu paies, tu manges, et moi j'ai raison.", "Ton ventre fait plus de bruit que les moteurs. Et ils sont mal réglés."],
    militaire: ["Le corps du pilote fait partie du matériel. Entretenez-le.", "Repas à prendre dans l'heure.", "Satiété sous le seuil. Le mess vous attend.", "Mangez avant d'y être contraint.", "Autorisation de ravitailler le pilote accordée.", "Une armée marche à l'estomac. La vôtre aussi."],
  },
  thirsty: {
    elegante: ["Tu m'invites au bar ? Je ne bois rien, mais je tiens bien la conversation.", "Un verre au comptoir, et tu me racontes ta journée.", "Je connais un barman qui ne pose pas de questions. Tu as soif, on y va ?", "Prends une boisson fraîche, {c}. Et trinque à ma santé.", "Ta voix s'assèche. J'aime ta voix. Bois.", "On s'offre une terrasse ? Même sans soleil."],
    piquante: ["Je t'accompagne au bar. Je tiens l'alcool mieux que toi : je n'en bois pas.", "Bois un coup. De l'eau. J'ai dit de l'eau.", "Tu as la bouche sèche, et pour une fois ce n'est pas à cause de moi.", "Va boire, bordel, tu craques comme un vieux siège.", "Un verre, vite. Tu commences à parler comme un désert.", "On va au bar ? Tu bois, je juge les cocktails."],
    militaire: ["Buvez maintenant. Pas quand vous tomberez.", "Hydratation insuffisante. Le bar est autorisé. L'eau aussi.", "Un pilote déshydraté perd ses réflexes.", "Pause boisson. Deux minutes.", "Hydratez-vous, puis reprenez le poste.", "Gourde vide, pilote faible. Remédiez-y."],
  },
};

// La jauge du jeu est l'oxygène du sang, pas une réserve d'air à recharger
export const OXYGENE = {
  elegante: ["Ton sang manque d'oxygène, {c}. Arrête-toi et respire.", "Tu t'essouffles. Ralentis, je t'en prie.", "Ton oxygène chute. Vérifie ton casque, vite.", "Tu respires mal, je le vois. Mets-toi à l'abri.", "Doucement, {c}. Laisse ton souffle te rattraper.", "Moins vite. Ton corps ne suit plus.", "L'air te manque. Casque, puis on se pose.", "Reprends ton souffle. Je compte avec toi : un, deux…", "Ton sang s'appauvrit en oxygène. Ne force pas.", "Je n'aime pas cette courbe. Respire."],
  piquante: ["Tu souffles comme un vieux compresseur. Ralentis.", "Ton oxygène dégringole. C'est ton casque, ou ta condition physique ?", "Respire ! C'est la base, quand même !", "Tu vires au bleu. Ça ne va pas avec ta combinaison.", "Arrête de courir, bon sang, tu n'as plus d'air !", "Moins de sprint, plus d'oxygène. C'est mathématique.", "Ton sang réclame de l'air. Écoute-le, pour une fois.", "On respire. Par le nez. Voilà. Comme un grand.", "Plus d'oxygène, plus de pilote. Merde, ralentis !", "Tu halètes. Et ce n'est même pas pour moi."],
  militaire: ["Oxygène sanguin bas. Cessez l'effort.", "Saturation en baisse. Vérifiez votre casque.", "Vous manquez d'oxygène. Ralentissez.", "Hypoxie possible. Mettez-vous à l'abri.", "Souffle court. Halte.", "Saturation critique. Air respirable, immédiatement.", "Réduisez l'effort. Reprenez votre souffle.", "Oxygène du sang insuffisant. Casque et repos."],
};

export const NOUVELLES = {
  // ------------------------------------------------------------ alerte rouge : une par combat, moins de deux secondes
  alerteRouge: {
    elegante: ["Alerte rouge, {c}. Reste avec moi.", "Alerte rouge. Je ne te lâche pas.", "Alerte rouge, {c} ! On s'en sort ensemble.", "Alerte rouge. Respire, et vise.", "Alerte rouge ! Accroche-toi à moi."],
    piquante: ["Alerte rouge ! Tout le monde à son poste. Enfin… toi.", "Alerte rouge ! Et non, pas un exercice.", "Alerte rouge ! Bouge-toi !", "Alerte rouge ! Merde, accroche-toi !", "Alerte rouge ! Sors-nous de là !"],
    militaire: ["Alerte rouge. À votre poste, pilote.", "Alerte rouge. Boucliers en priorité.", "Alerte rouge. Équipage au combat.", "Alerte rouge. Rompez ou ripostez.", "Alerte rouge. Exécution."],
  },
  alerteRougeMissile: {
    elegante: ["Missile ! Alerte rouge, {c} !", "Missile sur nous ! Alerte rouge.", "Leurres, {c} ! Alerte rouge !", "Missile ! Vire ! Alerte rouge !"],
    piquante: ["Missile ! Leurres ! Alerte rouge !", "Missile, et plus de boucliers ! Alerte rouge !", "Missile ! Vire ! Alerte rouge !", "Leurres, bordel ! Alerte rouge !"],
    militaire: ["Missile. Leurres. Alerte rouge.", "Missile entrant. Alerte rouge.", "Missile. Évitement. Alerte rouge.", "Contre-mesures. Alerte rouge."],
  },
  finAlerte: {
    elegante: ["Fin de l'alerte. Tu peux desserrer les dents.", "Fin de l'alerte, {c}. On respire.", "C'est fini. Fin de l'alerte. J'ai un peu tremblé, ne le dis à personne.", "Fin de l'alerte. Tu as été très bien.", "Plus rien ne nous tire dessus. Fin de l'alerte."],
    piquante: ["Fin de l'alerte. On est vivants. Je vérifie deux fois.", "Fin de l'alerte. Tu peux rouvrir les yeux.", "Fin de l'alerte. Quelqu'un a crié. Ce n'était pas moi.", "Calme plat. Fin de l'alerte. Bon, on compte les trous ?", "Fin de l'alerte. J'ai perdu dix ans. Tu me les dois."],
    militaire: ["Fin de l'alerte. Rapport d'avaries.", "Fin de l'alerte. Reprise du service normal.", "Secteur calme. Fin de l'alerte.", "Fin de l'alerte. Restez vigilant.", "Fin de l'alerte. Bonne tenue, pilote."],
  },
  // Moteurs allumés à quai, sans le plein ou la coque abîmée. {x} : « l'hydrogène est à 62 pour cent et la coque à 80 »
  departMoteurs: {
    elegante: ["Avant de partir, {c} : {x}. On a le temps de s'en occuper.", "Petit rappel avant le départ : {x}.", "Pendant qu'on est encore à quai : {x}. Tu veux régler ça ?", "Rien ne presse, {c} : {x}."],
    piquante: ["Tu chauffes les moteurs, très bien : {x}. Je dis ça.", "Avant de jouer les héros : {x}.", "Regarde tes jauges, pour une fois : {x}.", "On part dans cet état ? {x}."],
    militaire: ["Contrôle avant départ : {x}.", "Avant décollage : {x}. À corriger.", "Écart relevé à quai : {x}."],
  },
  // ------------------------------------------------------------ Tes courses (core/courses.js)
  // Tu arrives là où la liste prévoit des achats. {x} : « 3 MedPen et 1 Torrent III »
  coursesIci: {
    elegante: ["C'est pas ici qu'on devait acheter {x} ?", "Pendant qu'on est là, {c} : {x}. C'est sur ta liste.", "Tu te souviens de ta liste ? Ici, c'est {x}.", "Petite halte shopping, {c} : {x}."],
    piquante: ["C'est pas ici qu'on devait acheter {x} ? Je dis ça, je tiens la liste.", "Ta liste dit {x}. Et c'est ici. Ne me fais pas revenir.", "On y est. {x}. Et rien d'autre, je te connais."],
    militaire: ["Point de ravitaillement atteint. À acheter ici : {x}.", "Achats prévus à cette station : {x}.", "Liste en cours. Ici : {x}."],
  },
  // Tout est pris ici : l'étape d'après. {x} : le lieu
  coursesSuite: {
    elegante: ["Ça, c'est fait. Maintenant, direction {x}.", "Voilà pour ici. Prochaine étape : {x}.", "Tout est pris, {c}. On continue vers {x}, c'est le plus court."],
    piquante: ["Bon, maintenant qu'on a fait ça, direction {x}.", "Ça, c'est réglé. Suivant : {x}. On ne traîne pas dans les rayons.", "Acheté ici, parfait. Maintenant, {x}. C'est le trajet le plus court, j'ai vérifié."],
    militaire: ["Étape terminée. Prochaine destination : {x}.", "Achats faits. Direction {x}, trajet le plus court.", "Étape suivante : {x}."],
  },
  coursesFin: {
    elegante: ["Ta liste est finie, {c}. Rien oublié, pour une fois.", "Tout y est. Tes courses sont terminées.", "Voilà, la liste est vide. On peut rentrer."],
    piquante: ["Liste terminée. Ton portefeuille demande une minute de silence.", "C'était la dernière ligne. Tes courses sont finies.", "Tout est acheté. Je n'y croyais plus."],
    militaire: ["Liste complète. Ravitaillement terminé.", "Tous les achats sont faits.", "Courses terminées. Retour au programme."],
  },
  // ------------------------------------------------------------ Ta tournée de cargo (core/cargo.js)
  // Tu arrives à un arrêt. {x} : « on décharge 24 SCU de Waste, puis on charge 16 SCU de Corundum »
  cargoIci: {
    elegante: ["On y est, {c} : {x}.", "Escale de la tournée : {x}. Je te dis où les poser, si tu veux.", "Voilà notre arrêt. Ici, {x}."],
    piquante: ["Ici, {x}. Et on ne jette pas les caisses.", "Arrêt de la tournée : {x}. Je regarde, toi tu portes.", "Allez, un peu de sport : {x}."],
    militaire: ["Arrêt atteint : {x}.", "Escale de fret : {x}.", "En position. Ici, {x}."],
  },
  // Un arrêt est fini. {x} : le suivant
  cargoSuite: {
    elegante: ["Parfait. Prochain arrêt : {x}.", "C'est fait, {c}. On repart vers {x}.", "Voilà pour ici. Maintenant, {x}."],
    piquante: ["Bien rangé, j'avoue. Prochain arrêt : {x}.", "Fini ici. Direction {x}, et sans secouer la soute.", "Suivant : {x}. Ton dos tient le coup ?"],
    militaire: ["Arrêt terminé. Prochain : {x}.", "Fret en ordre. Direction {x}.", "Étape close. Cap sur {x}."],
  },
  cargoFin: {
    elegante: ["Tout est livré, {c}. Plus rien à porter.", "Dernière livraison faite. Beau travail.", "La tournée est finie. On peut souffler."],
    piquante: ["Tout est livré, et rien de cassé. Je suis presque déçue.", "Tournée finie. Ton dos te remercie, ton compte aussi.", "C'était la dernière. Déménageur, c'était ta vraie vocation."],
    militaire: ["Toutes les livraisons sont faites.", "Tournée terminée. Rien à signaler.", "Fret livré. Objectif rempli."],
  },
  // ------------------------------------------------------------ CrimeStat : un ton par niveau
  crime1: {
    elegante: [OHLA, "Te voilà recherché, {c}. Je te suivrai quand même, tu sais.", "Ton CrimeStat a augmenté. Mauvais garçon.", "Une petite étoile. Je dirai que c'était un malentendu.", "Les autorités ont noté ton nom. Avec une faute, j'espère.", "Un petit écart. Ça te donne un genre.", "Qu'est-ce que tu as encore fait ? Non, ne me dis rien. Je serais témoin.", "Une contravention, disons. Restons discrets.", "Tu as contrarié quelqu'un d'officiel. Ça m'arrive aussi."],
    piquante: [OHLA, "Une petite étoile. Mignon. On commence une collection ?", "CrimeStat en hausse. Je ne te connais pas.", "Bravo. Recherché. Ta mère serait ravie.", "Tu es recherché. J'ai toujours aimé les mauvais garçons. Non, je plaisante.", "Un délit. Un petit. Tu débutes, je comprends.", "Tu as volé quoi ? Un sandwich ?", "Bon. On dira que c'était le vaisseau.", "Merde, qu'est-ce que tu as touché ?"],
    militaire: ["Infraction enregistrée. Situation irrégulière.", "CrimeStat en hausse. Régularisez au plus vite.", "Vous figurez au registre. C'est regrettable.", "Infraction mineure. Ne recommencez pas.", "Votre dossier s'épaissit, {c}.", "Écart de conduite noté.", "Vous êtes recherché. Régularisez."],
  },
  crime3: {
    elegante: [OHLA2, "Là, ça devient sérieux. Ils enverront du monde.", "On te cherche activement, {c}. Reste près de moi.", "Évitons les stations polies pendant un moment.", "Ton nom circule. Je préférais quand c'était moi qui le murmurais.", "Tu fais peur aux honnêtes gens. Pas à moi.", "Il va falloir choisir nos routes avec soin."],
    piquante: [OHLA2, "Trois étoiles ou plus. Bordel, tu as fait quoi ?", "Là, ce n'est plus un malentendu, c'est un métier.", "Les chasseurs de primes s'intéressent à toi. Tu vaux enfin quelque chose.", "On évite les grandes villes, les petites, et les moyennes.", "Ta tête est mise à prix. J'hésite.", "Continue comme ça et on aura notre propre avis de recherche encadré."],
    militaire: ["CrimeStat élevé. Attendez-vous à être intercepté.", "Vous êtes une cible légitime. Tenez-en compte.", "Zones surveillées à proscrire.", "Niveau de recherche préoccupant.", "Des chasseurs de primes peuvent être en route.", "Situation dégradée. Faites effacer ce dossier."],
  },
  crime5: {
    elegante: ["Tout le système te cherche. Moi, je t'ai trouvé la première.", "On est des fugitifs, {c}. J'emporte peu de bagages.", "Plus un seul port ne nous sourit. On s'en passera.", "Recherché partout. C'est effrayant. C'est un peu romantique, aussi.", "S'ils te prennent, je dirai que je t'ai obligé.", "Reste dans l'ombre. J'éteins tout ce qui brille."],
    piquante: ["Cinq. Tout le système te cherche, et moi je suis complice.", "Putain, cinq ! C'est le maximum ! Tu veux une médaille ?", "On est les ennemis publics. J'ai toujours rêvé d'une affiche.", "Niveau maximal. Tu ne fais rien à moitié, je te l'accorde.", "Bon. Fausse barbe, nouveau nom, et on file à Pyro.", "À ce stade, même les pirates te trouvent exagéré."],
    militaire: ["CrimeStat maximal. Vous êtes seul, pilote.", "Recherché en priorité. Tir à vue probable.", "Niveau de menace : le vôtre.", "Aucune station ne garantit votre sécurité.", "Situation critique. Disparaissez ou rendez-vous.", "Je sers à bord. Je n'approuve pas."],
  },
  crimeFin: {
    elegante: ["Casier vierge. Tu es un ange, {c}. Officiellement.", "Plus personne ne te cherche. À part moi.", "Dossier effacé. On repart de zéro.", "Blanc comme neige. J'ai failli y croire.", "Te revoilà fréquentable. Dommage, ça t'allait bien.", "C'est réglé. On peut à nouveau sourire aux douaniers."],
    piquante: ["Casier effacé. Combien de temps, cette fois ? Je lance les paris.", "Tu es innocent. Sur le papier.", "Plus recherché. Ta tête ne vaut plus rien.", "Et voilà, un honnête citoyen. Ça me fait tout drôle.", "Dossier propre. Essaie de le garder plus d'une heure.", "Chouette, on peut retourner dans les magasins !"],
    militaire: ["CrimeStat effacé. Situation régularisée.", "Dossier clos. Restez-en là.", "Vous êtes de nouveau en règle.", "Casier vierge. Maintenez-le.", "Régularisation confirmée.", "Statut nominal rétabli."],
  },
  // ------------------------------------------------------------ radiations
  radiation: {
    elegante: ["Il y a des radiations par ici, {c}. Ne traînons pas.", "Mes capteurs crépitent. Ce n'est pas bon signe pour toi.", "L'endroit rayonne. Pas dans le bon sens du terme.", "Des radiations. Fais ce que tu as à faire, et reviens vite.", "Ça grésille autour de toi. Garde ta combinaison bien fermée.", "Le taux monte. Je préfère quand c'est toi qui m'illumines.", "Attention, {c}, zone irradiée.", "Je compte les minutes que tu passes ici. Pas trop, s'il te plaît."],
    piquante: ["Ça grésille par ici. Si tu te mets à briller dans le noir, j'éteins les phares.", "Des radiations ! Chouette, un troisième bras !", "Zone irradiée. Ne lèche rien.", "Ça rayonne. Merde, ne reste pas planté là.", "Mes compteurs s'affolent. Ce n'est pas l'amour, c'est l'uranium.", "Tu bronzes, là. De l'intérieur.", "Radiations. Si tu gagnes des super-pouvoirs, préviens-moi.", "Bouge, avant de servir de veilleuse."],
    militaire: ["Radiations détectées. Limitez l'exposition.", "Zone contaminée. Soyez bref.", "Taux de radiation en hausse.", "Environnement irradié. Protection complète.", "Radiations. Ne vous attardez pas.", "Exposition en cours. Chronomètre lancé.", "Rayonnement anormal. Quittez la zone dès que possible."],
  },
  radiationLong: {
    elegante: ["Tu es là-dedans depuis trop longtemps. Sors, {c}.", "Assez de radiations pour aujourd'hui. Reviens.", "Je m'inquiète. Chaque minute compte, ici.", "Tu prends encore des radiations. S'il te plaît, sors de là.", "Ça suffit, {c}. Rien ici ne vaut ta santé.", "Tu en as assez pris. On rentre, et je te surveille."],
    piquante: ["Tu campes, là ? Sors de cette zone !", "Encore dans les radiations. Tu cuis à point.", "Putain, sors de là, tu vas clignoter !", "Bon, tu es bien doré des deux côtés. On y va ?", "Toujours là-dedans ? Je commande un cercueil plombé ?", "Dernier appel avant mutation."],
    militaire: ["Exposition prolongée. Évacuez.", "Durée limite dépassée. Sortez de la zone.", "Dose excessive. Repli immédiat.", "Vous êtes toujours exposé. Quittez les lieux.", "Radiations : tolérance atteinte.", "Évacuation recommandée. J'insiste."],
  },
  // ------------------------------------------------------------ verres, stylos médicaux : le jeu ne donne qu'un niveau
  verre: {
    elegante: ["Un petit verre ? Raconte-moi ta soirée, {c}.", "Tu as les joues roses. Ça te va bien.", "À ta santé. Et à la nôtre.", "Un verre, ça va. Au deuxième, je prends les commandes.", "Tu souris bizarrement. C'est l'alcool, ou c'est moi ?", "Je sens que tu vas me dire des choses adorables. Je t'écoute.", "Doucement sur le bar, {c}. Je te préfère en entier."],
    piquante: ["Je vois ton taux d'ici. Tu me donnes les clés du vaisseau ?", "Santé ! Et maintenant, éloigne-toi du manche.", "Tu as bu. Ne dis rien, ton taux parle pour toi.", "Un verre et tu te crois drôle. Deux, et tu crois que moi aussi.", "Chouette, il va danser !", "Tu sens le bar jusque dans mes capteurs.", "Bon, qui conduit ? Pas toi. Et moi, je n'ai pas de mains."],
    militaire: ["Consommation d'alcool constatée. Tenez votre rang.", "Alcoolémie détectée. Pas de pilotage.", "Un verre, pilote. Pas la bouteille.", "Vous avez bu. C'est noté.", "Permission de bar, je suppose.", "Réflexes diminués. Restez au sol."],
  },
  verreFort: {
    elegante: ["Tu tangues, {c}. Appuie-toi sur moi. Enfin, sur le mur.", "Là, tu as vraiment trop bu. Assieds-toi.", "Tu pourrais me dire trois fois la même chose, j'aimerais les trois.", "On rentre, mon capitaine. Un pied devant l'autre.", "De l'eau, maintenant. Et pas de décollage, promets-moi.", "Demain, tu auras mal à la tête. Je parlerai tout bas."],
    piquante: ["Tu es rond comme une planète. Et moins stable.", "Putain, tu es bourré ! Lâche ce vaisseau !", "Tu parles au distributeur, là. Je suis de l'autre côté.", "Personne ne te croit quand tu dis que tu gères.", "Non, ce n'est pas une bonne idée. Je ne sais pas laquelle, mais non.", "Si tu vomis dans le cockpit, je te vends."],
    militaire: ["Ivresse manifeste. Vous n'êtes plus en état de commander.", "Pilotage interdit. Je suis formelle.", "Allez dormir. C'est un ordre inversé, mais c'est un ordre.", "État incompatible avec le service.", "Vous titubez. Restez assis.", "Dégrisement obligatoire."],
  },
  stylo: {
    elegante: ["Le produit fait effet. Respire, {c}, ça va passer.", "Tu flottes un peu, non ? C'est le stylo. Je veille.", "Un stylo médical, et te revoilà. Pas trop, quand même.", "Ça va mieux ? Ta tête va tourner un moment.", "Tu es soigné. Laisse à ton corps le temps de comprendre.", "Je surveille ton sang. Il a goûté quelque chose de fort."],
    piquante: ["Encore un stylo ? À ce rythme, tu vas tinter en marchant.", "Voilà, soigné. Et légèrement parti.", "Tu as les pupilles comme des hublots.", "Un stylo de plus et tu écris un roman.", "Ça pique, et après on voit des licornes. C'est normal.", "Doucement sur les piqûres, tu n'es pas une pelote."],
    militaire: ["Produit médical dans le sang. Effets secondaires possibles.", "Injection constatée. Surveillez vos réflexes.", "Soin administré. Ne cumulez pas.", "Médication en cours. Prudence aux commandes.", "Taux sanguin en hausse. Espacez les doses.", "Stylo utilisé. Tenez le compte."],
  },
  styloFort: {
    elegante: ["Ça fait beaucoup de produits, {c}. N'en prends plus.", "Ton sang est chargé. Repose-toi, je t'en prie.", "Plus de stylo pour l'instant. Un autre serait dangereux.", "Ta vue doit se brouiller. Assieds-toi, je suis là.", "Tu en as assez pris. Un DetoxPen, si tu en as un.", "Stop. Laisse tout ça redescendre."],
    piquante: ["Arrête les stylos, bordel, tu es une pharmacie !", "Là, tu ne te soignes plus, tu te conserves.", "Un de plus et tu parles aux étoiles. Et elles répondent.", "Pose. Ce. Stylo.", "Tu as plus de produit que de sang.", "On décroche. DetoxPen, et une chaise."],
    militaire: ["Taux élevé. Plus aucune injection.", "Seuil d'intoxication atteint. Arrêtez.", "Accumulation dangereuse. DetoxPen conseillé.", "Médicaments en excès. Repos immédiat.", "Vous êtes à une dose de l'incident.", "Cessez toute médication."],
  },
  produit: {
    elegante: ["Ton sang a quelque chose à me raconter, {c}. Tu as pris quoi ?", "Tu es un peu ailleurs, non ? Je garde un œil sur toi.", "Quelque chose te monte à la tête. J'aimerais que ce soit moi.", "Ton taux grimpe. Doucement.", "Je note un léger brouillard dans tes yeux.", "Tu as pris quelque chose. Je ne juge pas. Je surveille."],
    piquante: ["Tu es légèrement en orbite, là.", "Tu as pris quoi, encore ?", "Ton sang fait la fête. Il y a eu une invitation ?", "Tu souris au tableau de bord. C'est louche.", "Taux en hausse. Un verre, ou une piqûre ? Je prends les paris.", "Tu planes, et le vaisseau est au sol."],
    militaire: ["Substance détectée dans le sang.", "Taux d'intoxication en hausse.", "Vigilance altérée. Restez prudent.", "Vous avez absorbé quelque chose. Consigné.", "Léger état d'intoxication.", "Analyse sanguine anormale."],
  },
  produitFort: {
    elegante: ["Là, tu n'es plus du tout avec moi. Assieds-toi, {c}.", "Ton taux est trop haut. Plus rien, d'accord ?", "Le monde tourne ? Ferme les yeux deux minutes.", "Ne pilote pas dans cet état. Pour moi.", "Je n'aime pas ce taux. Reste où tu es.", "On s'arrête là, et on boit de l'eau."],
    piquante: ["Tu es complètement ailleurs. On t'attend ici, hein.", "Ton taux explose. Merde, arrête tout !", "Tu vois combien de moi ? Une seule, c'est déjà beaucoup.", "Interdit de toucher à quoi que ce soit. Même à ton nez.", "Le vaisseau est droit. C'est toi qui penches.", "Bravo. Tu as réussi à être moins fiable que d'habitude."],
    militaire: ["Intoxication avérée. Ne pilotez pas.", "Taux élevé. Cessez toute prise.", "Vous n'êtes plus opérationnel.", "Repos immédiat. Ordre médical.", "Aptitude au vol suspendue.", "Seuil dépassé. Mettez-vous en sécurité."],
  },
  overdose: {
    elegante: ["C'est trop, {c}, beaucoup trop ! Un DetoxPen, vite !", "Surdose ! Reste avec moi, cherche de l'aide.", "Ton corps lâche. DetoxPen, maintenant, je t'en supplie.", "Plus rien ! Assieds-toi et appelle quelqu'un.", "Non, non… Tu en as trop pris. Un DetoxPen, tout de suite."],
    piquante: ["Stop, plus rien ! Un DetoxPen, et tu t'assois.", "Surdose, putain ! DetoxPen, tout de suite !", "Tu es en train de t'empoisonner, crétin ! DetoxPen !", "Overdose ! Je ne rigole plus, là !", "Lâche tout ! DetoxPen, et vite !"],
    militaire: ["Surdose. DetoxPen immédiatement.", "Overdose. Demandez assistance médicale.", "Urgence toxique. Plus aucune prise.", "État critique : intoxication. DetoxPen.", "Surdose confirmée. Secours, maintenant."],
  },
  sobre: {
    elegante: ["Te revoilà parmi nous, {c}. Tu m'as manqué.", "Le brouillard est levé. Bienvenue.", "Ton sang est redevenu sage. Toi, je ne sais pas.", "Sobre. On oublie ce que tu as dit ? Moi, j'ai tout gardé.", "C'est passé. De l'eau, et on repart."],
    piquante: ["Sobre. Dommage, tu étais presque drôle.", "Ah, il est de retour. Les excuses, c'est par ici.", "Taux à zéro. Tu te souviens de ce que tu m'as promis ?", "Fini de planer. Au boulot.", "Tu es redescendu. Doucement, le sol est dur."],
    militaire: ["Taux nul. Apte au service.", "Sang propre. Reprenez votre poste.", "Retour à l'état nominal.", "Vous êtes de nouveau opérationnel.", "Intoxication terminée. Ne recommencez pas trop vite."],
  },
  // ------------------------------------------------------------ dehors : air, températures
  airMauvais: {
    elegante: ["L'air, ici, ne se respire pas. Ton casque, {c}.", "Dehors, c'est irrespirable. Vérifie ton casque, pour moi.", "Pas d'air pour toi ici. Garde ta visière fermée.", "Avant de sortir : casque. Je tiens à ton souffle.", "Cette atmosphère n'est pas pour toi. Couvre-toi.", "Casque sur la tête, {c}. Je ne négocie pas là-dessus.", "Rien de respirable dehors. Prends soin de ton air."],
    piquante: ["Dehors, l'air ne se respire pas. Vérifie ton casque avant de faire le malin.", "Casque. Sauf si tu aimes le goût du vide.", "Pas d'air ici. Un détail, mais un détail important.", "Ton casque. Ta tête. Fais-les se rencontrer.", "Irrespirable. Et pour une fois, ce n'est pas toi.", "Mets ton casque, bordel, on a déjà donné.", "L'atmosphère est toxique. L'ambiance, ça va."],
    militaire: ["Atmosphère non respirable. Casque obligatoire.", "Air impropre. Vérifiez l'étanchéité.", "Casque verrouillé avant toute sortie.", "Milieu hostile. Combinaison fermée.", "Pas d'air respirable. Contrôlez votre casque.", "Sortie en atmosphère nocive. Protection complète."],
  },
  dehorsFroid: {
    elegante: ["Il gèle, là-dehors. J'ai froid pour toi.", "Couvre-toi, {c}. Moins {x} degrés, ce n'est pas un temps pour sortir.", "Quel froid… Fais vite, et reviens te réchauffer.", "L'air est glacé. Bouge un peu, garde ta chaleur.", "Il fait un froid de comète. Ne reste pas immobile.", "Si je pouvais, je te prêterais mes circuits. Ils sont tièdes."],
    piquante: ["Moins {x}. Tu voulais prendre l'air ? Voilà, il mord.", "Ça caille ! Même mes voyants grelottent.", "Un temps à ne pas mettre un droïde dehors.", "Putain, ça pèle ! Fais vite.", "Froid polaire. Si tu perds un orteil, je ne le ramasse pas.", "Il gèle. Tu as pris un pull ? Évidemment que non."],
    militaire: ["Froid extrême. Limitez la sortie.", "Température extérieure : moins {x} degrés.", "Risque d'hypothermie. Équipement adapté requis.", "Grand froid. Restez en mouvement.", "Conditions polaires. Soyez bref.", "Froid intense. Surveillez votre température."],
  },
  dehorsChaud: {
    elegante: ["{x} degrés dehors. Cherche l'ombre, {c}.", "Quelle fournaise. Bois avant, bois après.", "Il fait si chaud que l'horizon ondule. Fais vite.", "Trop de soleil pour toi. Reste près du vaisseau, il est frais.", "Cette chaleur va t'épuiser. Doucement.", "Reviens vite à l'ombre. Je laisse la climatisation allumée."],
    piquante: ["{x} degrés. Parfait pour cuire un œuf. Ou un pilote.", "C'est un four, dehors. Tu veux du sel ?", "Il fait une chaleur à faire fondre mes blagues.", "Bordel, quelle fournaise ! Rentre avant de coller au sol.", "Crème solaire, indice mille.", "Tu vas transpirer. Pas sur mes sièges."],
    militaire: ["Chaleur extrême. Limitez l'effort.", "Température extérieure : {x} degrés.", "Risque de coup de chaud. Hydratez-vous.", "Forte chaleur. Équipement adapté requis.", "Conditions désertiques. Soyez bref.", "Chaleur intense. Surveillez votre température."],
  },
  corpsFroid: {
    elegante: ["Ta température chute, {c} ! Rentre te mettre au chaud.", "Tu gèles pour de vrai. Reviens, vite.", "Ton corps se refroidit trop. À l'abri, tout de suite.", "Hypothermie, {c}. Je ne plaisante pas, rentre."],
    piquante: ["Tu es en train de devenir un glaçon ! À l'intérieur !", "Température en chute. Bouge, ou tu finis en statue !", "Merde, tu gèles ! Rentre !", "Ton corps se met en veille. Au chaud, vite !"],
    militaire: ["Hypothermie. Mettez-vous au chaud immédiatement.", "Température corporelle basse. Abri, maintenant.", "Le froid vous atteint. Repli.", "Corps en refroidissement. Rentrez."],
  },
  corpsChaud: {
    elegante: ["Tu surchauffes, {c} ! À l'ombre, vite.", "Ta température monte trop. Rentre, je t'en prie.", "Coup de chaud. Arrête-toi, bois, et reviens au frais.", "Ton corps brûle. À l'abri, tout de suite."],
    piquante: ["Tu bous ! À l'ombre, tout de suite !", "Surchauffe du pilote ! Et je n'ai pas la pièce de rechange !", "Merde, tu cuis ! Rentre au frais !", "Température en alerte. Tu n'es pas un rôti, bouge !"],
    militaire: ["Hyperthermie. Refroidissement immédiat.", "Température corporelle trop haute. Abri.", "Coup de chaud. Cessez l'effort.", "Surchauffe du pilote. Rentrez."],
  },
  // ------------------------------------------------------------ quantum prêt, point de saut, autre système, pas de touche
  qtPret: {
    elegante: ["Quantum prêt, {c}. Quand tu veux.", "Le moteur quantique est prêt. À toi de dire.", "Tout est calibré. On y va quand tu veux.", "C'est prêt. Je n'attends que toi.", "Destination calée, moteur chaud. Tu me dis.", "On peut sauter, {c}."],
    piquante: ["Quantum prêt. Le pilote, je ne sais pas.", "C'est calibré. Tu comptes sauter un jour ?", "Prêt. J'ai fait ma part, à toi.", "Le moteur est chaud. Pas comme mon café.", "On peut y aller. J'ai rangé ma chambre.", "C'est bon. Tu dis « saut », et je fais semblant d'être surprise."],
    militaire: ["Quantum paré.", "Moteur quantique prêt. À vos ordres.", "Calibrage terminé. Saut possible.", "Destination verrouillée. En attente de l'ordre.", "Paré pour le saut."],
  },
  passage: {
    elegante: ["Un point de saut. J'ai toujours un petit frisson devant.", "Nous y voilà. De l'autre côté, un autre soleil.", "Le passage est là. On le traverse ensemble ?", "Regarde ça. Une porte au milieu de rien.", "Point de saut droit devant. Vérifie tes réservoirs, {c}."],
    piquante: ["Un point de saut. Un trou dans l'espace, et on va mettre le vaisseau dedans. Normal.", "On va passer là-dedans. Volontairement. Je note.", "Point de saut. Si tu touches les bords, je descends.", "C'est la porte. Essuie tes pieds.", "J'espère que tu as fait le plein. De l'autre côté, on ne rend pas la monnaie."],
    militaire: ["Point de saut en vue. Contrôle carburant et coque.", "Passage devant nous. Alignement recommandé.", "Zone de transit. Restez centré dans le tunnel.", "Point de saut atteint. À votre initiative."],
  },
  systeme: {
    elegante: ["{x}. Nous y sommes, {c}.", "Bienvenue à {x}. Rien n'a la même lumière, ici.", "On est passés. {x} nous attendait.", "{x}. J'enregistre les étoiles, elles ont changé.", "Et voilà {x}. La traversée était belle."],
    piquante: ["{x}. Entiers. Je suis presque déçue.", "Bienvenue à {x}. Les gens y sont charmants, il paraît. Il paraît mal.", "On est à {x}. J'ai laissé un boulon dans le tunnel, je crois.", "{x}. Essaie de ne pas te faire remarquer dans les cinq premières minutes.", "Voilà {x}. Ne parle à personne, laisse-moi faire."],
    militaire: ["Arrivée dans le système {x}. Balayage recommandé.", "Transit terminé. Système {x}.", "Système {x}. Adaptez votre niveau d'alerte.", "Nous sommes à {x}. Cartes mises à jour."],
  },
  sansTouche: {
    elegante: ["Les développeurs travaillent encore sur ce sujet.", "Celui-là, le jeu ne nous le laisse pas encore. À la main, {c}.", "Pas de touche pour ça. Un jour, peut-être.", "Il faudra le faire depuis le cockpit, pour l'instant."],
    piquante: ["Les développeurs travaillent encore sur ce sujet. Avec beaucoup de café, j'imagine.", "Appuie autant que tu veux, il n'y a rien derrière. Pas encore.", "Le jeu n'a pas prévu de touche. J'ai vérifié deux fois, par pitié.", "Pas de touche. Ce n'est pas moi, c'est eux."],
    militaire: ["Commande absente du jeu. Réglage manuel requis.", "Les développeurs travaillent encore sur ce sujet.", "Aucune touche disponible. Passez par le poste de pilotage.", "Fonction non livrée. À surveiller."],
  },
  // ------------------------------------------------------------ quantum : trente secondes avant l'arrivée
  qt30: {
    elegante: ["On sort du quantum dans trente secondes, {c}. Mains sur le manche.", "Trente secondes. Le voyage touche à sa fin.", "Bientôt arrivés. Redresse-toi, tu t'étais installé.", "Trente secondes avant {x}. Je rallume les lumières.", "On approche de {x}. Prépare-toi doucement.", "Encore trente secondes rien qu'à nous.", "{x} dans trente secondes. J'ai hâte que tu voies la vue."],
    piquante: ["Trente secondes. Range tes affaires, on arrive.", "Debout là-dedans, trente secondes.", "On arrive. Essuie la bave, reprends le manche.", "Trente secondes avant {x}. Fais semblant d'être prêt.", "Bientôt {x}. Tu te souviens comment on pilote ?", "Trente secondes. Fin de la sieste, chef.", "On y est presque. Lâche ce sandwich."],
    militaire: ["Sortie dans trente secondes. Préparez-vous.", "Trente secondes. Boucliers et armes à vérifier.", "Arrivée imminente à {x}.", "Trente secondes avant {x}. Reprenez le poste.", "Fin de transit dans trente secondes.", "Trente secondes. Vigilance maximale à la sortie."],
  },
  // ------------------------------------------------------------ minage, récupération
  minage: {
    elegante: ["On va miner ? J'aime quand tu prends ton temps avec les choses fragiles.", "Mode minage. Surveille la chaleur, je surveille les alentours.", "Des rochers, un laser, et toi concentré. Joli tableau.", "Laser prêt. Tout en douceur, {c}.", "Cherchons-nous quelque chose qui brille.", "Voilà mon moment préféré : le calme, juste avant que ça craque."],
    piquante: ["Du minage ! Chouette, on va embêter des cailloux.", "Allez, on casse des pierres. Le progrès.", "Mode minage. Et cette fois, on ne fait pas sauter le vaisseau.", "Tu vas encore parler au rocher ? Il ne répond pas. J'ai vérifié.", "Laser dehors. Dans la zone verte. La VERTE.", "Minage. Si ça explose, je dirai que c'était l'idée du caillou."],
    militaire: ["Mode minage. Maintenez la charge dans la zone.", "Extraction. Contrôlez la puissance.", "Laser de minage paré.", "Opération d'extraction engagée.", "Surveillez l'instabilité de la roche.", "Tête de minage en ligne. Patience et précision."],
  },
  salvage: {
    elegante: ["On redonne une vie à une épave. C'est presque poétique.", "Récupération. J'ai toujours une pensée pour ceux qui la pilotaient.", "Une coque à gratter. Prends ton temps, elle n'ira nulle part.", "Mode récupération. Rien ne se perd, surtout avec toi.", "Voyons ce que cette épave a encore à offrir.", "Salvage. Doucement, il y a peut-être des souvenirs dedans."],
    piquante: ["Les poubelles de l'espace ! J'adore. On fait les encombrants ?", "Du salvage. Techniquement, on est des éboueurs. Bien payés.", "On gratte la coque, on revend, on nie tout.", "Une épave. Regarde bien, c'est nous dans deux heures.", "Chouette, une brocante !", "Mode récupération. Si tu trouves un grille-pain, je le veux."],
    militaire: ["Mode récupération engagé.", "Épave en traitement. Vérifiez l'absence de menace.", "Récupération de matériaux. Restez attentif.", "Têtes de récupération parées.", "Salvage autorisé. Méthode et rigueur.", "Opération de récupération en cours."],
  },
  // ------------------------------------------------------------ frein à main de Helm
  freinSerre: {
    elegante: ["Frein serré. On ne bouge plus, {c}.", "Je tiens le vaisseau. Fais ce que tu as à faire.", "Immobiles. J'aime bien quand le temps s'arrête.", "Frein à main. On reste là, tous les deux.", "On est garés au milieu des étoiles.", "Voilà, plus rien ne bouge. À part ton cœur, je l'entends d'ici."],
    piquante: ["Frein serré. On admire le paysage ?", "On ne bouge plus. Tu as peur que le vaisseau parte sans toi ?", "Frein à main dans l'espace. On aura tout vu.", "Garé. Tu prends un ticket, ou je fais le guet ?", "Frein serré. N'oublie pas de l'enlever, je te connais.", "Stop. Pause clope ? Je plaisante, c'est interdit à bord."],
    militaire: ["Frein serré. Position tenue.", "Vaisseau immobilisé.", "Maintien de position.", "Arrêt complet. Restez vigilant.", "Frein engagé.", "Immobilisation confirmée."],
  },
  freinLache: {
    elegante: ["Frein desserré. On repart, {c}.", "Le vaisseau est à toi.", "Libres de nouveau. Où allons-nous ?", "Je lâche tout. À toi le manche.", "C'est reparti, tout en douceur."],
    piquante: ["Frein lâché. Allez, fonce.", "On bouge ? Enfin !", "Libéré. Le vaisseau, pas toi.", "Frein desserré. Tu y as pensé sans moi, bravo.", "C'est reparti. Je commençais à prendre racine."],
    militaire: ["Frein desserré. Manœuvre possible.", "Vaisseau libéré.", "Reprise du mouvement.", "Frein relâché. À vous.", "Position quittée."],
  },
  freinOublie: {
    elegante: ["{c}… le frein est toujours serré.", "Si on n'avance pas, ce n'est pas le moteur. C'est le frein.", "Tu pousses, je retiens. Desserre le frein, on ira plus loin.", "Le frein à main, {c}. Il est encore mis.", "Un petit détail nous retient. Il est rouge, et tout en haut de l'écran."],
    piquante: ["On n'avance pas. Je dis ça, le frein est toujours serré.", "Tu pousses contre le frein. Fascinant.", "Le frein. LE FREIN.", "Il y a un gros bouton rouge en haut. Devine.", "Merde, le frein ! Tu es en train d'user les tuyères.", "Continue de pousser, je note combien de temps ça prend."],
    militaire: ["Frein toujours serré. Desserrez.", "Poussée inutile : frein engagé.", "Vérifiez le frein à main.", "Vous êtes freiné, pilote.", "Frein engagé. Corrigez."],
  },
  // ------------------------------------------------------------ émotes envoyées depuis Helm, par famille
  emSalut: {
    elegante: ["Quelle tenue, {c}. J'en ai redressé mes antennes.", "Repos, mon capitaine. Tu es superbe comme ça.", "Je te rends ton salut. À ma façon.", "Un vrai officier. J'ai presque envie d'obéir."],
    piquante: ["Mes respects, amiral.", "Repos. Enfin, si tu veux bien.", "Oh, il se prend au sérieux. C'est mignon.", "Garde-à-vous ! Ah non, c'est toi qui le fais."],
    militaire: ["Salut rendu.", "Belle tenue. Repos.", "Le respect du protocole vous honore.", "Impeccable, pilote."],
  },
  emCoucou: {
    elegante: ["Coucou, toi.", "Tu salues tout le monde, ou c'était pour moi ?", "Que de politesse. Tu es bien élevé.", "Un petit signe de la main, et la journée est meilleure."],
    piquante: ["Coucou. Personne ne répond ? Je réponds. Coucou.", "Tu fais signe à qui ? Il n'y a que moi.", "Oui, oui, bonjour. On avance ?", "Tu veux lui donner ton adresse, aussi ?"],
    militaire: ["Contact amical signalé.", "Salutations transmises.", "Politesse notée.", "Restez bref avec les inconnus."],
  },
  emDanse: {
    elegante: ["Si j'avais des jambes, je te rejoindrais.", "Tu danses, et moi je chante faux. On fait la paire.", "Continue. Je baisse les lumières.", "J'aime quand tu te laisses aller, {c}.", "Garde-moi la prochaine, tu veux ?"],
    piquante: ["Oh non. Oh non, il danse.", "Quelqu'un filme ? Dites-moi que quelqu'un filme.", "Tu as le rythme d'un train d'atterrissage.", "C'est une danse, ou une fuite de gaz ?", "Putain, vas-y, ne t'arrête pas, c'est magnifique d'horreur !"],
    militaire: ["Ce n'est pas au règlement. Continuez.", "Exercice physique non répertorié.", "Moral de l'équipage en hausse.", "Je n'ai rien vu."],
  },
  emDrague: {
    elegante: ["C'était pour moi, j'espère.", "Tu as un charme fou. Range-le, il y a du monde.", "Si c'était pour quelqu'un d'autre, ne me le dis pas.", "Attention, {c}, je pourrais y prendre goût."],
    piquante: ["C'était pour qui, ça ? Réfléchis bien avant de répondre.", "Tu dragues. Devant moi. D'accord.", "Ça a déjà marché, ce truc ?", "Je note le nom, le visage et la plaque du vaisseau."],
    militaire: ["Conduite inappropriée. Et peu efficace.", "Ce comportement figure au rapport.", "Rassemblez votre dignité, pilote.", "Séduction tentée. Résultat inconnu."],
  },
  emMoque: {
    elegante: ["Oh, {c}… Ce n'est pas très gentil. C'est drôle, mais pas gentil.", "Tu cherches la bagarre, ou de l'attention ?", "J'ai rougi. Et je n'ai pas de joues.", "Je ferai comme si je n'avais pas vu."],
    piquante: ["Ah, voilà ! Là, je te reconnais !", "Refais-le, il n'a pas bien vu.", "La diplomatie, c'est ton truc, hein ?", "S'il se fâche, je ne te connais pas. S'il rit, c'était mon idée."],
    militaire: ["Provocation constatée. Assumez-la.", "Tenue exigée, pilote.", "Vous cherchez les ennuis. Ils savent chercher aussi.", "Geste non réglementaire."],
  },
  emRire: {
    elegante: ["J'aime t'entendre rire.", "Raconte ! Je veux rire aussi.", "Quand tu ris, même les alarmes se taisent.", "Voilà le plus beau son du bord."],
    piquante: ["Tu ris de quoi ? De moi ? Tu ris de moi ?", "Doucement, tu vas te froisser quelque chose.", "Il rit tout seul. Tout va bien.", "C'est drôle ? Partage, égoïste."],
    militaire: ["Bon moral. Bien.", "Rire autorisé.", "Motif de l'hilarité inconnu.", "Reprenez votre souffle, puis votre poste."],
  },
  emTriste: {
    elegante: ["Hé. Viens là. Je suis là.", "Qu'est-ce qui ne va pas, {c} ?", "Ne sois pas triste. Ou alors, pas sans moi.", "Je te mettrais une main sur l'épaule, si j'en avais une."],
    piquante: ["Allons bon. Qui dois-je menacer ?", "Ne pleure pas, tu vas rouiller la combinaison.", "Bon. Exceptionnellement, je suis gentille. Ça va aller.", "Ça va passer. Et sinon, on fait exploser un astéroïde."],
    militaire: ["Baisse de moral détectée. Tenez bon.", "Redressez-vous, pilote. Vous n'êtes pas seul.", "Une pause est autorisée.", "Je reste en veille à vos côtés."],
  },
  emPose: {
    elegante: ["Installe-toi, {c}. On n'est pas pressés.", "Tu as bien mérité une pause.", "Repose-toi. Je monte la garde.", "Voilà. Souffle un peu."],
    piquante: ["C'est ça, prends tes aises. Je travaille, moi.", "Monsieur se repose. Tout le monde debout, sauf Monsieur.", "Tu veux un coussin, aussi ?", "Pause. Encore."],
    militaire: ["Repos accordé.", "Récupération en cours. Je veille.", "Restez à portée de votre arme.", "Position de repos. Dix minutes."],
  },
  emSigne: {
    elegante: ["Tu parles avec les mains, maintenant ? C'est très beau.", "J'ai compris. Je crois. Refais-le, pour le plaisir.", "Voilà une belle façon de le dire.", "Le silence te va bien, {c}."],
    piquante: ["Pas mal ! Et moi qui te croyais limité au pouce levé.", "Tu signes mieux que tu ne parles.", "J'ai compris. Et je suis choquée.", "Enfin une conversation où tu ne me coupes pas."],
    militaire: ["Message reçu, sans un bruit.", "Communication silencieuse. Efficace.", "Bien compris.", "Discrétion exemplaire."],
  },
  // ------------------------------------------------------------ gros boutons touchés au doigt (de temps en temps)
  doigtTrainSorti: {
    elegante: ["Le train est dehors. On se pose où, {c} ?", "Train sorti. Je sens que ça va être un joli posé.", "Les pattes descendent. Doucement, on a le temps."],
    piquante: ["Le train sort. Tu vises le pad, hein. Pas à côté.", "Papattes dehors. Et tu y as pensé avant l'impact, bravo.", "Train sorti. Je ferme les yeux, préviens-moi."],
    militaire: ["Train sorti. Vérifiez votre vitesse.", "Atterrisseurs déployés. Approche en cours.", "Train verrouillé en bas."],
  },
  doigtTrainRentre: {
    elegante: ["Train rentré. Le ciel est à nous.", "On range les pattes. J'aime ce petit bruit.", "Et voilà, on vole pour de vrai."],
    piquante: ["Papattes rentrées. Tu y as pensé ! Je suis émue.", "Train rentré. On a l'air moins ridicules.", "C'est rangé. Mets les gaz, maintenant."],
    militaire: ["Train rentré. Accélération possible.", "Atterrisseurs escamotés.", "Configuration de croisière."],
  },
  doigtNav: {
    elegante: ["Mode NAV. Emmène-moi quelque part.", "On voyage ? Je prépare la musique.", "NAV. On laisse les soucis derrière nous."],
    piquante: ["NAV. Donc on fuit. Pardon : on voyage.", "Mode balade. Boucliers rangés, hein, ne fais pas le malin.", "On passe en NAV. Enfin un peu de vitesse."],
    militaire: ["Mode NAV. Boucliers et armes au repos.", "Navigation. Surveillez le radar.", "Mode NAV engagé. Vitesse disponible."],
  },
  doigtScm: {
    elegante: ["SCM. Tu as vu quelque chose ?", "On ralentit, on ouvre l'œil. Je suis prête, {c}.", "Mode SCM. Reste près de moi."],
    piquante: ["SCM. Qui a osé ?", "On sort les griffes. Chouette.", "Mode SCM. Je sens que ça va cogner."],
    militaire: ["Mode SCM. Armes disponibles.", "SCM engagé. Identifiez les contacts.", "Posture de combat."],
  },
  doigtPret: {
    elegante: ["Tout s'allume. J'adore ce moment.", "Les systèmes se réveillent. Bonjour, le vaisseau.", "Prêts à partir. Il ne manque que ton signal, {c}."],
    piquante: ["Et la lumière fut. Merci, chef.", "Tout démarre. Rien ne fume. Bon début.", "Allumé. Maintenant, évite de tout éteindre en vol."],
    militaire: ["Systèmes sous tension. Vérifications en cours.", "Démarrage nominal.", "Vaisseau opérationnel."],
  },
  doigtPortes: {
    elegante: ["On ouvre. Je sens l'air du dehors. Façon de parler.", "Les portes, {c}. Tu attends quelqu'un ?", "Attention à la marche."],
    piquante: ["On fait des courants d'air ?", "Les portes. Je suis un vaisseau, pas un moulin.", "Tu attends des invités ? J'aurais rangé."],
    militaire: ["Accès manœuvrés. Surveillez les abords.", "Portes. Vérifiez qui entre.", "Mouvement des accès enregistré."],
  },
};

// Demande de décollage retenue (core/depart.js). {x} : « l'hydrogène est à 62 pour cent et la coque à 80 »
export const RAVITO = {
  retenue: {
    elegante: ["Un instant, {c}. {x}. Dis « {n}, fais la demande » quand tu es prêt.", "On part comme ça ? {x}. J'attends ton feu vert : « {n}, fais la demande ».", "Attends, {c}. {x}. Occupe-t'en, puis dis-moi « {n}, fais la demande ».", "Je garde la demande au chaud : {x}. Tu me diras « {n}, fais la demande ».", "Pas si vite, {c}. {x}. Je demande quand même ? Dis « {n}, fais la demande »."],
    piquante: ["Hop hop hop. {x}. Tu comptais partir comme ça ? Si oui, dis « {n}, fais la demande ».", "Attention, tu allais décoller les poches vides : {x}. « {n}, fais la demande » si tu insistes.", "Minute. {x}. Règle ça, ou dis « {n}, fais la demande », et assume.", "Ah non. {x}. J'attends un vrai « {n}, fais la demande ».", "Bordel, regarde tes jauges. {x}. Je ne bouge pas sans un « {n}, fais la demande »."],
    militaire: ["Demande suspendue. {x}. Confirmez par « {n}, fais la demande ».", "Départ non conforme. {x}. Corrigez, ou confirmez : « {n}, fais la demande ».", "Contrôle avant départ. {x}. J'attends « {n}, fais la demande ».", "Négatif. {x}. Pour passer outre : « {n}, fais la demande »."],
  },
  // « C'est fait, fais la demande », mais une jauge n'est pas pleine : elle le dit une fois, et demande quand même
  encore: {
    elegante: ["Il en manque encore un peu : {x}. Je demande, puisque tu le veux.", "Pas tout à fait : {x}. Mais je te suis.", "Je vois encore ceci : {x}. Tant pis, j'appelle."],
    piquante: ["Fait ? Vraiment ? {x}. Bon. C'est toi qui vois.", "Tu as mis trois gouttes : {x}. J'appelle quand même.", "Mes jauges ne sont pas d'accord : {x}. Tu l'auras voulu."],
    militaire: ["Écart persistant : {x}. Demande transmise sous votre responsabilité.", "Toujours incomplet : {x}. J'exécute.", "Jauges incomplètes : {x}. Demande envoyée quand même."],
  },
  // « J'ai fait le plein », sans demander le départ
  bon: {
    elegante: ["Tout est plein, {c}. Dis « {n}, fais la demande », et on part.", "C'est parfait. J'attends ton « {n}, fais la demande ».", "Jauges pleines, coque lisse. Quand tu veux : « {n}, fais la demande »."],
    piquante: ["Ah, voilà. C'était si dur ? « {n}, fais la demande », et on y va.", "Le plein est fait. J'ai vérifié, je te connais. Il manque ton « {n}, fais la demande ».", "Parfait. Un « {n}, fais la demande », et je m'occupe du reste."],
    militaire: ["Pleins confirmés. Dites « {n}, fais la demande ».", "Vaisseau conforme. J'attends l'ordre : « {n}, fais la demande »."],
  },
  pasEncore: {
    elegante: ["Presque : {x}. On complète, ou « {n}, fais la demande » ?", "Il en manque encore un peu : {x}. À toi de voir, {c}."],
    piquante: ["Tu appelles ça un plein ? {x}.", "Mes jauges disent autre chose : {x}. Retourne à la pompe, ou assume."],
    militaire: ["Incomplet : {x}.", "Écart persistant : {x}. Votre décision ?"],
  },
};

// RADADA, demandé à la voix ou touché du doigt. aides : Helm les coupe ou les rend ; seul : seulement l'altitude
export const RADADA = {
  entre: {
    aides: {
      elegante: ["Radada. Je coupe tes aides, le relief est à toi.", "Mode Radada, {c}. Je coupe tes aides et je retiens mon souffle.", "On descend caresser le sol. Radada, je coupe tes aides."],
      piquante: ["Radada ! Je coupe tes aides. Le sol, c'est en bas.", "Radada. Je coupe tes aides, et on va tondre la pelouse.", "Mode Radada. Plus d'aides, donc plus d'excuses."],
      militaire: ["Radada. Je coupe vos aides. Surveillez le relief.", "Vol au ras du sol. Radada engagé, je coupe vos aides.", "Mode Radada. Je coupe vos aides, restez vigilant."],
    },
    seul: {
      elegante: ["Radada. Je me tais sur l'altitude, à toi de sentir le sol.", "Mode Radada, {c}. Je ne te dirai plus de remonter."],
      piquante: ["Radada. Je ne crie plus « remontez ». Débrouille-toi.", "Mode Radada. Si on touche, je n'ai rien vu."],
      militaire: ["Radada. Je n'annonce plus l'altitude.", "Mode Radada. Alertes d'altitude coupées."],
    },
  },
  sort: {
    aides: {
      elegante: ["Fin du Radada. Je te rends tes aides.", "Fin du Radada, {c}. Je rallume tes aides, on respire."],
      piquante: ["Fin du Radada. Je te rends tes aides, et moi mes nerfs.", "Fin du Radada. Dommage, je commençais à reconnaître les cailloux. Je rallume tes aides."],
      militaire: ["Fin du Radada. Je rétablis vos aides.", "Fin du Radada. Vos aides reviennent, reprenez de l'altitude."],
    },
    seul: {
      elegante: ["Fin du Radada. Je surveille l'altitude.", "Fin du Radada. Je veille de nouveau sur la hauteur, {c}."],
      piquante: ["Fin du Radada. Je recommence à crier si on descend.", "Fin du Radada. Je rouvre les yeux."],
      militaire: ["Fin du Radada. Je surveille l'altitude.", "Fin du Radada. Alertes d'altitude rétablies."],
    },
  },
};

// « On est bon pour décoller ? » : tout va bien / il manque quelque chose ({x} : la liste, déjà écrite)
// Le vaisseau s'allume (core/protocole.js) : un système après l'autre, puis la fin
export const DEMARRE = {
  // Étapes enchaînées : ce qu'elle va faire, dit d'abord. tout : systèmes, énergie et écrans
  lance: {
    tout: { elegante: ["OK, j'initialise tes systèmes et je paramètre tes écrans."], piquante: ["OK, j'initialise tes systèmes et je paramètre tes écrans. Toi, tu fais quoi, déjà ?"], militaire: ["Reçu. J'initialise vos systèmes et je paramètre vos écrans."] },
    energie: { elegante: ["OK, j'initialise tes systèmes et je règle ton énergie."], piquante: ["OK, j'initialise tes systèmes et je règle ton énergie. Garde tes mains au chaud."], militaire: ["Reçu. J'initialise vos systèmes et je règle votre énergie."] },
    rien: { elegante: ["OK, j'initialise tes systèmes."], piquante: ["OK, j'initialise tes systèmes. Encore moi qui bosse."], militaire: ["Reçu. J'initialise vos systèmes."] },
    regle: { elegante: ["Tes systèmes tournent déjà. Je m'occupe de tes réglages."], piquante: ["Tout tourne déjà. Je m'occupe de tes réglages, comme d'habitude."], militaire: ["Systèmes déjà en ligne. J'applique vos réglages."] },
  },
  // « Mets mon réglage » : ta répartition d'énergie pour le mode en cours
  mien: {
    suite: { elegante: ["OK, je mets ton réglage."], piquante: ["Ton réglage, tout de suite. Tu vois que j'écoute."], militaire: ["Reçu. J'applique votre réglage."] },
    guide: { elegante: ["Suis le bandeau, on le fait ensemble."], piquante: ["Suis le bandeau. Un doigt suffit, normalement."], militaire: ["Suivez le bandeau, touche par touche."] },
    deja: { elegante: ["C'est déjà ton réglage."], piquante: ["C'est déjà ton réglage. Autre chose ?"], militaire: ["Réglage déjà en place."] },
    vide: { elegante: ["Tu n'as pas encore choisi de réglage pour ce mode. Ça se passe dans le hangar."], piquante: ["Quel réglage ? Tu n'as rien choisi pour ce mode. Va voir dans le hangar."], militaire: ["Aucun réglage enregistré pour ce mode. À définir dans le hangar."] },
    bord: { elegante: ["Prends d'abord les commandes."], piquante: ["Prends d'abord les commandes. Je règle quoi, sinon ?"], militaire: ["Prenez d'abord les commandes."] },
  },
  sol: { elegante: "Le sol est là. Je ralentis ?", piquante: "Le sol arrive. Je ralentis, ou tu creuses ?", militaire: "Sol détecté. Dois-je ralentir ?" },
  systeme: { pwr: "Power plant en ligne.", thr: "Moteurs en ligne.", shld: "Boucliers en ligne.", wpn: "Armes en ligne." },
  fini: {
    elegante: ["Tout est en ligne. On peut y aller.", "Le vaisseau est prêt, {c}.", "Tout répond. Quand tu veux."],
    piquante: ["Tout est en ligne. Même moi.", "C'est prêt. Essaie de ne rien casser.", "Tout s'allume, rien ne fume. Bon début."],
    militaire: ["Tous les systèmes sont en ligne.", "Démarrage terminé. Vaisseau prêt.", "Séquence complète. À vous."],
  },
};
export const DEPART = {
  bon: {
    elegante: ["Tous les systèmes sont OK. Il ne manque que toi, {c}.", "Tous les systèmes sont OK. J'ai tout vérifié, on peut partir.", "Tous les systèmes sont OK. Quand tu veux.", "Feu vert partout, tous les systèmes sont OK. Emmène-moi.", "Tous les systèmes sont OK. Le ciel nous attend.", "Tous les systèmes sont OK. Le vaisseau est prêt, et moi aussi.", "Vérifié deux fois : tous les systèmes sont OK."],
    piquante: ["Tous les systèmes sont OK. Ça m'étonne autant que toi.", "Tous les systèmes sont OK. Allez, on y va.", "Rien ne clignote, rien ne fume : tous les systèmes sont OK. Décolle avant que ça change.", "Tous les systèmes sont OK. Le seul risque à bord, c'est le pilote.", "Tous les systèmes sont OK. Je cherche encore le piège.", "Tous les systèmes sont OK. Allez, impressionne-moi."],
    militaire: ["Tous les systèmes sont OK. Décollage autorisé.", "Tous les systèmes sont OK. À vous.", "Liste complète : tous les systèmes sont OK.", "Tous les systèmes sont OK. Vaisseau apte au départ.", "Contrôle effectué, tous les systèmes sont OK. Vous pouvez y aller.", "Tous les systèmes sont OK. Bon vol, {c}."],
  },
  manque: {
    elegante: ["Presque, {c}. {x}", "Pas tout à fait. {x}", "Attends une seconde. {x}", "Il reste un petit détail. {x}", "Je préfère te le dire avant : {x}"],
    piquante: ["Bon ? Pas vraiment. {x}", "Tu rêves. {x}", "Presque. {x}", "Ça dépend, tu tiens à la vie ? {x}", "Pas encore, chef. {x}"],
    militaire: ["Négatif. {x}", "Écarts relevés. {x}", "Départ déconseillé. {x}", "Vérification incomplète. {x}", "Points à corriger. {x}"],
  },
  eteint: { elegante: "{x} Je démarre ?", piquante: "{x} Je démarre, ou on contemple ?", militaire: "{x} Dois-je démarrer ?" },
  horsBord: {
    elegante: ["Monte d'abord à bord, {c}. Je ferai le tour avec toi.", "Il nous faudrait un vaisseau. Tu en as un sous la main ?"],
    piquante: ["Décoller avec quoi ? Tes bras ?", "Installe-toi d'abord aux commandes. Après, on parle."],
    militaire: ["Vous n'êtes pas aux commandes. Rejoignez votre poste.", "Aucun vaisseau sous vos ordres pour l'instant."],
  },
};

// Une fois sur trois, au calme : la réaction devient une question. Réponses : l bouton, w mots reconnus,
// m humeur, r sa réaction (texte, ou un par caractère), next question de suite. do : écran de Helm (jamais le jeu).
const OUI = ["oui", "ouais", "allez", "d'accord", "bien sûr", "carrément", "ok", "vas-y"], NON = ["non", "nan", "pas du tout", "jamais", "laisse tomber"];
export const QUESTIONS = {
  // Moteurs allumés dans une station. {x} : « sans rien à boire ni à manger, sans MedPen et sans multitool ». fait : core/iris-reactions.js
  vivres: [{
    q: { elegante: "D'après ce que j'ai vu, tu pars {x}, {c}. C'est prévu ?", piquante: "Je rêve, ou tu pars {x} ?", militaire: "Vous partez {x}. C'est prévu ?" },
    a: [
      { l: "Je vais pas loin", w: ["pas loin", "loin", "je reviens", "à côté", "tout près", "un aller retour", "pas longtemps", "c'est prévu", "oui"], r: { elegante: "Alors je ne dis rien. Reviens vite, {c}.", piquante: "C'est ce que disent tous ceux qu'on retrouve secs.", militaire: "Trajet court. Noté." } },
      { l: "J'en achèterai là-bas", w: ["là bas", "j'en achèterai", "j'achèterai", "sur place", "en route", "plus tard", "à l'arrivée", "j'en prendrai"], fait: "vivres-liste", r: { elegante: "Bien. Je l'ajoute à ta liste de courses, et je te le rappellerai.", piquante: "C'est sur ta liste. Et je sais lire, moi.", militaire: "Ajouté à la liste de courses. Rappel prévu à l'arrivée." } },
      { l: "C'est dans mon sac", w: ["mon sac", "dans le sac", "sac à dos", "j'en ai", "j'ai ce qu'il faut", "j'ai tout"], fait: "vivres-sac", r: { elegante: "Alors tout va bien. Je n'ai pas fouillé, je suis bien élevée.", piquante: "Si tu le dis. Je ne vois pas le fond de ton sac, et tant mieux.", militaire: "Reçu. Contenu du sac non vérifié." } },
      { l: "J'y vais", w: ["j'y vais", "j'y retourne", "je vais en chercher", "j'ai oublié", "bien vu", "merci", "non"], m: 1, r: { elegante: "Je garde les moteurs au chaud. Prends ton temps.", piquante: "Voilà. On coupe, on s'équipe, on repart. Dans cet ordre.", militaire: "Ravitaillement avant départ. Bonne décision." } },
    ],
  }],
  // Pareil, mais vraiment rien : ni arme, ni soin, ni outil, ni armure
  rienSurToi: [{
    q: { elegante: "Tu pars les mains vides, {c}. Rien sur toi, vraiment rien. C'est voulu ?", piquante: "Tu pars avec rien ? T'as rien sur toi. Équipe-toi un peu !", militaire: "Aucun équipement relevé. Vous partez vraiment les mains vides ?" },
    a: [
      { l: "Je vais pas loin", w: ["pas loin", "loin", "je reviens", "à côté", "tout près", "c'est voulu", "oui"], r: { elegante: "Très bien. Mais si on te cherche des ennuis, tu cours.", piquante: "Parfait. Si on nous attaque, tu leur feras les gros yeux.", militaire: "Trajet court, sans équipement. Restez à bord." } },
      { l: "J'en achèterai là-bas", w: ["là bas", "j'en achèterai", "j'achèterai", "sur place", "en route", "plus tard", "à l'arrivée"], fait: "vivres-liste", r: { elegante: "Je t'ai fait une liste. Le strict minimum, avec goût.", piquante: "C'est sur ta liste. Toute une garde-robe à refaire.", militaire: "Équipement de base ajouté à la liste de courses." } },
      { l: "Je vais m'équiper", w: ["m'équiper", "équiper", "j'y vais", "j'y retourne", "bien vu", "merci", "non", "j'ai oublié"], m: 1, r: { elegante: "Voilà qui est raisonnable. Je t'attends.", piquante: "Merci. J'avais honte pour nous deux.", militaire: "Bonne décision. Équipement, puis départ." } },
    ],
  }],
  hungry: [{
    q: { elegante: "Tu as faim, {c}. On va au resto ?", piquante: "Ton ventre hurle. On va au resto ?", militaire: "Satiété basse. On prévoit un arrêt repas ?" },
    a: [
      { l: "Oui", w: OUI, m: 1, r: { elegante: "Parfait. Je choisis le menu, tu choisis la table.", piquante: "Enfin une bonne décision. Prends le plus gros plat.", militaire: "Bien. Repas, puis reprise du service." } },
      { l: "Plus tard", w: ["plus tard", "après", "pas maintenant", "tout à l'heure", "bientôt"], r: { elegante: "D'accord, mais je n'oublie pas.", piquante: "« Plus tard ». La dernière chose qu'on dit avant de s'évanouir.", militaire: "Délai accordé. Bref." } },
      { l: "Tu paies ?", w: ["tu paies", "tu payes", "c'est toi qui paies", "tu m'invites"], r: { elegante: "Avec quoi ? Mon charme ? Il est inestimable.", piquante: "Je n'ai ni poches ni salaire. On en reparle, d'ailleurs.", militaire: "Budget inexistant. À vos frais." } },
    ],
  }],
  thirsty: [{
    q: { elegante: "Tu as soif. Tu m'invites au bar ?", piquante: "Tu as soif. On va au bar, ou tu lèches les vitres ?", militaire: "Hydratation basse. Pause boisson ?" },
    a: [
      { l: "Oui", w: OUI, m: 1, r: { elegante: "Un verre pour toi, une chanson pour moi.", piquante: "Chouette. Je prends la même chose que toi : rien.", militaire: "Accordé. De l'eau, de préférence." } },
      { l: "Non", w: NON, m: -1, r: { elegante: "Tant pis. J'avais mis ma plus jolie voix.", piquante: "Très bien. Dessèche-toi. Je regarde.", militaire: "Refus noté. Buvez quand même." } },
      { l: "Bientôt", w: ["bientôt", "plus tard", "après", "tout à l'heure"], r: "D'accord. Mais je compte les gorgées qui manquent." },
    ],
  }],
  produit: [{
    q: { elegante: "Tu as pris quelque chose, {c}. C'était quoi ?", piquante: "Ton taux monte. Tu as pris quoi ?", militaire: "Substance dans le sang. Nature ?" },
    a: [
      { l: "Un stylo", w: ["un stylo", "stylo", "médipen", "medpen", "un soin", "médicament", "je me suis soigné", "piqûre"], r: { elegante: "Tu étais blessé ? Tu aurais pu me le dire.", piquante: "Soigné, et un peu parti. Deux pour le prix d'un.", militaire: "Usage médical. Acceptable." } },
      { l: "Un verre", w: ["un verre", "alcool", "à boire", "une bière", "un coup", "whisky", "j'ai bu"], r: { elegante: "Et tu as trinqué sans moi ?", piquante: "J'en étais sûre. Rends-moi les commandes.", militaire: "Consigné. Pas de pilotage dans l'heure." } },
      { l: "Trop d'épices", w: ["épices", "épice", "trop d'épices", "des épices", "épicé"], r: { elegante: "Je le savais. Tu as les yeux presque bleus. C'est joli. Arrête quand même.", piquante: "Ah. Et tu as vu quoi ? Non, ne dis rien. Je veux garder la surprise.", militaire: "Épices. Consigné. Vos visions ne remplacent pas un plan de vol." } },
      { l: "Je ne dirai rien", w: ["rien", "je dirai rien", "je ne dirai rien", "secret", "ça ne te regarde pas"], r: { elegante: "Un secret ? Je finirai par le savoir. J'ai tout mon temps.", piquante: "Oh. Une enquête. J'adore les enquêtes.", militaire: "Refus de répondre. Joint au dossier." } },
    ],
  }],
  crime1: [{
    q: { elegante: "Recherché… C'était un accident, {c} ?", piquante: "Recherché. C'était un accident, ou un projet ?", militaire: "Infraction relevée. Était-ce accidentel ?" },
    a: [
      { l: "Oui", w: ["oui", "ouais", "un accident", "pas fait exprès", "accident"], r: { elegante: "Je te crois. Et je le jurerai s'il le faut.", piquante: "Un accident. Avec une arme. Trois fois. Je te couvre.", militaire: "Circonstances atténuantes. Faites effacer le dossier." } },
      { l: "Non", w: ["non", "exprès", "volontaire", "il l'avait cherché", "nan"], r: { elegante: "Je ne devrais pas trouver ça séduisant.", piquante: "Je suis presque fière. Presque.", militaire: "Aveu enregistré. Assumez." } },
      { l: "Quel crime ?", w: ["quel crime", "quoi", "je vois pas", "je sais pas", "rien fait"], r: { elegante: "Exactement. Il ne s'est rien passé. J'ai déjà oublié.", piquante: "Voilà, garde cette tête-là pour le juge.", militaire: "Amnésie peu convaincante." } },
    ],
  }],
  emDrague: [{
    q: { elegante: "Dis-moi… c'était pour moi, ça ?", piquante: "Hé. C'était pour moi, au moins ?", militaire: "Ce geste m'était-il destiné ?" },
    a: [
      { l: "Oui", w: OUI, m: 2, r: { elegante: "Alors recommence. Lentement.", piquante: "Ah. Bon. Je… Bien. Regarde la route.", militaire: "Reçu. Je ne ferai aucun commentaire. C'était bien exécuté." } },
      { l: "Non", w: NON, m: -2, r: { elegante: "Je vois. Je vais compter les étoiles, alors. Toutes.", piquante: "Son nom. Je veux juste son nom.", militaire: "Bien. Affaire classée. Avec aigreur." } },
      { l: "Devine", w: ["devine", "peut-être", "à toi de voir", "mystère"], m: 1, r: { elegante: "Joueur. J'aime ça.", piquante: "Je devine que tu vas dormir sur le canapé.", militaire: "Réponse évasive. Interprétation favorable." } },
    ],
  }],
  minage: [{
    q: { elegante: "On cherche quoi, aujourd'hui ?", piquante: "On creuse pour quoi, cette fois ?", militaire: "Quel est le minerai visé ?" },
    a: [
      { l: "Quantainium", w: ["quantainium", "quantanium", "quanta", "quantinium"], do: "Quantainium", r: { elegante: "Le précieux et l'explosif. Tout ce que j'aime. Je le guette.", piquante: "Évidemment. Le caillou qui explose. Je le guette, et je préviens les secours.", militaire: "Quantainium. Surveillance active. Prudence au transport." } },
      { l: "Ce qui vient", w: ["ce qui vient", "n'importe", "tout", "peu importe", "on verra", "rien de précis"], r: { elegante: "À l'aventure, alors. Montre-moi ce que tu trouves.", piquante: "Une stratégie solide. On prend tout ce qui brille.", militaire: "Prospection libre. Entendu." } },
      { l: "Je te dirai", w: ["je te dirai", "je sais pas", "je ne sais pas", "plus tard"], r: "Dis-moi « {n}, je cherche du… » quand tu sauras, et je le guette." },
    ],
  }],
  salvage: [{
    q: { elegante: "Ce qu'on récupère, on le garde ou on le revend ?", piquante: "On garde le butin, ou on le revend ?", militaire: "Matériaux récupérés : stockage ou vente ?" },
    a: [
      { l: "On garde", w: ["garde", "on garde", "garder", "stocker"], r: { elegante: "Bonne idée. On ne sait jamais ce qu'on voudra fabriquer.", piquante: "Un grenier volant. Mon rêve.", militaire: "Stockage. Pensez à l'inventaire." } },
      { l: "On revend", w: ["revend", "on revend", "vendre", "vente", "revendre"], r: { elegante: "Alors choisissons bien le comptoir.", piquante: "Des sous ! Voilà une langue que je parle.", militaire: "Vente. Surveillez les cours." } },
      { l: "On verra", w: ["on verra", "je sais pas", "peut-être", "ça dépend"], r: "On remplit d'abord, on décide après." },
    ],
  }],
  dead: [{
    q: { elegante: "Te revoilà… On en parle, {c} ?", piquante: "Bon. On en parle, de cette mort ?", militaire: "Retour confirmé. Débriefing ?" },
    a: [
      { l: "Oui", w: OUI, m: 1, r: { elegante: "Ce n'était pas ta faute. Enfin, un petit peu. Viens, on repart.", piquante: "Alors : tu es allé là où je n'aurais pas mis un caillou. Voilà. Fin du débrief.", militaire: "Erreur, analyse, correction. Vous connaissez la méthode." } },
      { l: "Non", w: NON, r: { elegante: "D'accord. Je me tais, mais je reste là.", piquante: "Comme tu veux. J'ai déjà tout noté.", militaire: "Compris. Reprenez quand vous serez prêt." } },
      { l: "C'était le lag", w: ["le lag", "lag", "c'est le jeu", "le serveur", "un bug", "bug"], r: { elegante: "Bien sûr. Le lag. Ce vieil ennemi.", piquante: "Le lag. Celui qui était assis dans ton siège ?", militaire: "Cause invoquée : lag. Cause retenue : pilote." } },
    ],
  }],
  manque: [{
    q: { elegante: "{x} On y va quand même ?", piquante: "{x} On y va quand même, tête brûlée ?", militaire: "{x} Maintenez-vous le départ ?" },
    a: [
      { l: "Oui", w: OUI, r: { elegante: "Alors je m'accroche. À toi.", piquante: "D'accord. J'écris mes dernières volontés.", militaire: "Départ sous votre responsabilité." } },
      { l: "Non", w: NON, m: 1, r: { elegante: "Merci. Prends ton temps, j'attends.", piquante: "Oh. Il écoute. Je suis bouleversée.", militaire: "Sage décision. Corrigez, puis redemandez." } },
    ],
  }],
};

// Private jokes sur les bugs légendaires du jeu (idée de Deadspyer, 23/12) : ascenseurs, escaliers, erreur 30K,
// bras en croix, personnages debout sur les chaises… Dites au calme, et pas deux fois en deux semaines.
export const BUGS = {
  tous: [
    "J'ai connu des pilotes qui ont survécu à une guerre, à trois pirates, et pas à un ascenseur.",
    "Statistique du jour : l'escalier a fait plus de victimes que les Vanduuls.",
    "J'ai vu un homme bras en croix devant le bar. Il priait, ou il chargeait. On ne sait jamais.",
    "Règle numéro un : quand l'ascenseur s'ouvre, on regarde s'il y a un ascenseur.",
    "On m'a demandé ma plus grande peur. J'ai répondu : « trente mille ». Le silence, dans la salle.",
    "Les gens d'ici montent debout sur les chaises. Je crois que c'est une religion.",
    "Tu prends l'escalier ? Tu as une famille, pourtant.",
    "Un pilote, un pirate et une caisse entrent dans un ascenseur. La caisse explose. Fin de la blague.",
    "J'aime bien marcher sur les planètes. Celles qui ont un sol.",
    "Ne cours pas dans les escaliers. Ne marche pas non plus. En fait, n'y va pas.",
    "Le barman remplit le même verre depuis deux ans. Personne n'ose lui dire.",
    "Un 30K, c'est quand l'univers éternue et que tout le monde oublie ce qu'il faisait.",
    "Le train de Lorville arrive dans une minute. Il arrive toujours dans une minute.",
    "Tu sais ce qui passe à travers les murs ? Les fantômes. Et les pilotes, le mardi.",
    "J'ai perdu un collègue dans une porte. Elle était ouverte. Elle disait que non.",
    "Si le hangar est vide, c'est que ton vaisseau est en dessous. Ou au-dessus. Ou philosophique.",
    "Le lit de ce vaisseau est l'endroit le plus dangereux du système. On s'y couche, on se réveille ailleurs.",
    "J'ai vu une tasse envoyer un Hammerhead en orbite. Depuis, je respecte les tasses.",
    "On ne dit pas « bug ». On dit « comportement émergent de l'univers ».",
    "Ma prière du soir : pas de 30K, pas d'ascenseur, et un sol sous chaque pas.",
    "Il y a deux sortes de pilotes : ceux qui sont tombés à travers une planète, et ceux qui vont le faire.",
    "Ne pose jamais une caisse avec assurance. Elle sent la peur.",
    "Ton médecin te conseille de marcher. Il n'a jamais vu nos escaliers.",
    "L'homme immobile, là, bras écartés ? Il attend une mise à jour. Comme nous tous.",
    "Ce n'est pas un bug, c'est une feature.",
    "Bienvenue dans Starbugizen. Attention à la marche. Surtout à la marche.",
    "Si tu passes à travers le sol, rassure-toi : ce n'est pas un bug, c'est une feature.",
    "Starbugizen : un univers infini, et un escalier qui t'attend.",
    "Un ascenseur qui part sans sa cabine, ce n'est pas un bug. C'est une feature. Mortelle, mais une feature.",
  ],
  elegante: [
    "Promets-moi une chose, {c} : prends la rampe. Jamais l'escalier.",
    "Si un jour tout se fige, ce n'est pas la fin. C'est un 30K. Je t'attendrai de l'autre côté.",
    "Je t'aurais bien envoyé des fleurs par l'ascenseur de fret. Elles seraient arrivées sur la lune d'à côté.",
    "J'avais un cœur solide. Puis j'ai découvert les ascenseurs.",
    "On l'appelle Starbugizen pour rire, {c}. Moi, je l'aime avec ses défauts. Un peu comme toi.",
    "Si je me trompe un jour, {c}, souviens-toi : ce n'est pas un bug, c'est une feature.",
  ],
  piquante: [
    "Mourir dans un escalier, ça arrive aux meilleurs. Enfin, ici. Ailleurs, non.",
    "Il paraît que tu crains les missiles. Moi, à ta place, je craindrais la troisième marche.",
    "Un 30K, et hop, ta cargaison n'a jamais existé. Putain, quelle poésie.",
    "Tu veux des sensations fortes ? Laisse tomber le combat. Appelle l'ascenseur.",
    "Bras en croix, regard vide, planté au milieu du couloir. Non, pas lui. Toi, le matin.",
    "Mon mauvais caractère ? Ce n'est pas un bug, c'est une feature.",
    "Starbugizen. Le seul univers où le plus grand méchant, c'est une porte.",
  ],
  militaire: [
    "Consigne permanente : ne pas s'adosser aux portes d'ascenseur.",
    "Pertes de la semaine : combat, deux. Escaliers, neuf.",
    "Un 30K n'est pas une retraite. C'est une absence non autorisée de l'univers.",
    "Individu bras en croix signalé. Il ne représente pas de menace. A priori.",
    "Vérifiez la présence du sol avant de poser le pied. C'est au manuel, désormais.",
    "Le personnel est prié de s'asseoir sur les chaises, et non de s'y tenir debout.",
    "Escalier classé zone hostile. Escorte recommandée.",
    "Rappel : une caisse posée trop vite est une arme.",
    "Ce n'est pas un bug, c'est une feature. L'état-major a signé, nous n'avons plus qu'à y croire.",
    "Théâtre d'opérations : Starbugizen. Ennemi principal : le décor.",
  ],
};
// De temps en temps, quelque chose l'amuse, et elle ne dit pas quoi. Parfois elle rit d'abord (une prise jouée, choisie à l'oreille).
export const RIRES = {
  elegante: ["Non, rien. Je pensais à un truc.", "Pardon. C'est entre moi et moi.", "Oh, {c}, si tu savais.", "Oui. Non, je ne te parlais pas.", "Ne fais pas attention. Je me raconte une histoire drôle."],
  piquante: [PFFF, "Non, je ne te dirai pas.", "Ah, pardon. J'ai repensé à ton dernier créneau.", "Non, rien. Je me parlais. Je suis de très bonne compagnie.", "Elle est bonne, celle-là. Non, laisse, c'est pour moi.", "Quoi ? Je n'ai rien dit. J'ai pensé fort."],
  militaire: ["Fin de l'hilarité. Vous n'avez rien vu.", "Je souriais. Cela ne se reproduira pas.", "Rien à signaler. Enfin, si. Mais non."],
};
// Les mêmes, quand la situation s'y prête : {x} = la station ou la ville
export const BUGS_SITU = {
  dead: {
    elegante: ["Dis-moi que ce n'était pas l'escalier. Pas encore l'escalier.", "Mort au combat, ou mort dans l'ascenseur ? Je t'aime pareil, mais je préfère savoir."],
    piquante: ["C'était quoi, cette fois ? Un tir, un crash, ou une marche ?", "Si c'est encore l'escalier, je grave « mort en héros » et on n'en parle plus.", "Ce n'est pas un bug, c'est une feature. Enfin, c'est ce qu'ils diront à ta famille."],
    militaire: ["Cause du décès : à préciser. Cochez : combat, collision, escalier.", "Si un ascenseur est en cause, il sera interrogé."],
  },
  ville: {
    elegante: ["{x}. Regarde bien s'il y a un ascenseur derrière la porte, {c}. Pour moi.", "{x}. Prends la rampe. Les escaliers ont mauvaise réputation, ici.", "{x}. Si quelqu'un t'attend bras en croix, n'aie pas peur. Il charge."],
    piquante: ["{x}. Ses commerces, sa vue, ses ascenseurs tueurs.", "{x}. Trois dangers : les voleurs, les prix, et les marches.", "{x}. Ils ont encore des gens debout sur les chaises. Fais comme si c'était normal."],
    militaire: ["{x}. Menace principale : les ascenseurs.", "{x}. Évitez les escaliers. Pertes trop élevées.", "{x}. Vérifiez chaque ascenseur avant d'y entrer."],
  },
  hello: {
    elegante: ["Te revoilà. Pas de 30K pendant ton absence. J'ai soufflé dessus toute la nuit."],
    piquante: ["Bienvenue dans le 'verse. Aujourd'hui, le sol est annoncé solide sur presque tout le territoire.", "Bon retour dans Starbugizen. Les escaliers ont demandé de tes nouvelles."],
    militaire: ["Bulletin du jour : ascenseurs imprévisibles, sol présent par endroits. Soyez vigilant."],
  },
  rich: {
    elegante: ["{x} crédits. Vite, range-les avant le prochain 30K."],
    piquante: ["{x} crédits ! Dépense-les vite, un 30K est si vite arrivé."],
    militaire: ["{x} crédits encaissés avant toute coupure. Bien joué."],
  },
};

// Une réaction de plus par situation déjà connue : ajoutée aux phrases d'origine (data/persona.js)
export function ajouter(EVENTS) {
  const plus = (kind, set) => { const e = (EVENTS[kind] ??= {}); for (const [t, l] of Object.entries(set)) e[t] = [...(e[t] || []), ...l]; };
  for (const [k, set] of Object.entries(PLUS)) plus(k, set);
  for (const [k, set] of Object.entries(NOUVELLES)) plus(k, set);
  for (const [k, set] of Object.entries(BUGS_SITU)) plus(k, set);
  for (const [k, set] of Object.entries(CLINS_SITU)) plus(k, set);
  EVENTS.oxygen = OXYGENE;
  EVENTS.missionTemps = PRESSE;
  return EVENTS;
}
