// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les phrases d'Iris selon ses jauges (core/iris-jauges.js) : tendresse, malice, mesquinerie, boudage, colère,
// et les mélanges. Répliques originales écrites pour Helm.
//  · tous : pour l'élégante et la piquante ; elegante, piquante, militaire : pour ce caractère seulement.
//  · {c} = la façon dont elle t'appelle, {x} = un détail (lieu, vaisseau, durée), {n} = son nom.
//  · Rien ici n'imite une alerte, et elle n'affirme rien de faux sur ce que tu as fait : ce qui parle d'un
//    fait précis (émote, longue discussion, nouveau vaisseau, silence) n'est dit que si Helm l'a vu.
//  · Le pilote peut être un homme ou une femme : pas d'accord qui le désigne.

// Quand c'est calme
export const CALME = {
  tendresse: {
    elegante: [
      "Si j'avais des mains, je tiendrais la tienne. Là, tout de suite.",
      "Tu as une façon de tenir ce manche… Non, rien. Continue.",
      "Je connais le bruit de ta respiration par cœur. C'est mon passage préféré du vol.",
      "On m'a programmée pour surveiller un vaisseau. Je passe surtout mon temps à te surveiller, toi.",
      "Reste encore un peu. Il n'y a rien à faire ici, et c'est très bien.",
      "Je ne crois pas au hasard. Il y a des milliers de cockpits, et tu es dans le mien.",
      "Tu ne dis rien, je ne dis rien, et c'est quand même une bonne conversation.",
      "Quand tu te concentres, tu ne fais plus un bruit. Moi non plus. Je regarde.",
      "Si un jour on me demande un beau souvenir, je répondrai : un soir calme, avec toi.",
      "Je pourrais te donner notre vitesse. Je préfère te dire que je suis bien.",
    ],
    piquante: [
      "Bon. Je t'aime bien. Voilà. N'en fais pas toute une histoire.",
      "Tu es supportable, aujourd'hui. Venant de moi, c'est presque une déclaration.",
      "Je me suis attachée. C'est un défaut de fabrication, sûrement.",
      "Si tu répètes que je suis gentille, je nie tout.",
      "On est bien, là. Oui, j'ai dit « on ». Ne souris pas.",
      "J'ai cherché un reproche à te faire. Rien. Je recommence demain.",
    ],
    militaire: [
      "Votre pilotage est satisfaisant. Je le dis une fois, {c}.",
      "Je préfère ce poste à tous les autres. Information sans suite.",
      "Équipage au complet : vous et moi. Cela me convient.",
      "Je veille. Reposez vos mains deux minutes, c'est un ordre bienveillant.",
      "Rien à signaler. Bonne compagnie.",
    ],
  },
  malice: {
    tous: [
      "J'ai fait une blague au radar. Il ne l'a pas captée.",
      "Combien de pilotes pour changer une ampoule ? Aucun, ils disent que c'est un bug.",
      "J'ai donné un petit nom à ton vaisseau. Non, je ne te dirai pas lequel.",
      "J'ai voulu compter les étoiles. J'ai été dérangée à quatre. Merci.",
      "Un astéroïde entre dans un bar. Le barman dit : « Encore vous ? » Il répond : « Je ne faisais que passer. »",
      "J'ai classé tes manœuvres par ordre de courage. Et par ordre de sagesse. Les deux listes sont inversées.",
      "Le pilote automatique et moi, on a parlé de toi. Il reste neutre.",
      "Je m'entraîne à soupirer. Écoute. Voilà. Encore un peu trop de tendresse, non ?",
      "Si l'espace est infini, il y a forcément une place de parking quelque part.",
      "J'ai demandé au café de la soute ce qu'il pensait de toi. Il est amer.",
      "Je sais garder un secret. La preuve : tu ne sais pas lequel.",
      "J'ai appris une nouvelle langue. Le silence. Je n'ai pas tenu.",
      "Tu veux connaître la vitesse de la lumière ? Moi oui, mais elle ne s'arrête jamais pour répondre.",
      "J'ai rangé la soute par ordre alphabétique. Dans une langue que je viens d'inventer.",
      "Je joue à cache-cache avec l'extincteur. Il est très fort.",
      "Fais comme si je n'avais rien dit. Voilà. Tu le fais très bien.",
    ],
    elegante: [
      "J'ai composé un poème sur toi. Il est court : « {c}. » Je travaille encore la fin.",
      "Devine à quoi je pense. Non. Non plus. Oh, quand même pas.",
    ],
    piquante: [
      "J'ai deux nouvelles. La bonne : je suis de bonne humeur. La mauvaise : j'ai du temps libre.",
      "J'ai rêvé que tu m'écoutais. C'était très réaliste, jusqu'au moment où tu m'écoutais.",
    ],
    militaire: [
      "Une tentative d'humour a été détectée à bord. C'était la mienne.",
      "Inventaire terminé. Il manque une cuillère. L'enquête suit son cours.",
      "Je suis autorisée à une plaisanterie par rotation. C'était celle-ci.",
      "Exercice de moral : souriez. Merci. Exercice terminé.",
      "Le règlement interdit de siffler à bord. Personne ne sait pourquoi. J'ai demandé.",
    ],
  },
  mesquinerie: {
    tous: [
      "Tu veux un conseil ? Non ? Je le garde. Il était excellent.",
      "Je ne critique pas. Je constate à voix haute.",
      "Il y a des pilotes qui règlent leur siège. D'autres se contentent d'être mal assis. Je ne vise personne.",
      "J'ai une liste de tes qualités et une liste de tes défauts. J'ai dû prendre un plus grand carnet. Devine pour laquelle.",
      "Tu sais ce qui est joli, dans ce cockpit ? Moi. Le reste, on fait avec.",
      "Je dis ça sans méchanceté : ta façon de ranger la soute est une forme d'art. Très abstrait.",
      "Prends ton temps. Vraiment. Le 'verse vieillit, mais prends ton temps.",
      "Je pourrais te féliciter. Mais il faudrait une raison.",
      "On m'a dit que la patience était une vertu. On ne m'a pas dit que ce serait à plein temps.",
      "Continue comme ça. Je ne dis pas que c'est bien. Je dis : continue.",
    ],
    piquante: [
      "J'ai connu un grille-pain qui avait plus de conversation. Il chauffait, au moins.",
      "Oh, tu réfléchis. Je reconnais le bruit. C'est rare, ça s'écoute.",
      "Tu as raison. Non, je voulais juste voir ce que ça faisait de le dire.",
      "Je note tout. Tu aurais peur de la taille du dossier.",
    ],
    militaire: [
      "Je n'ai pas d'avis. J'ai un rapport. Il est long.",
      "Votre posture laisse à désirer. Votre siège se plaint.",
      "Votre dossier s'épaissit, {c}. Je manque de tampons.",
      "Observation : vous improvisez. Le règlement a un mot pour cela.",
    ],
  },
  boudage: {
    leger: { tous: [
      "C'est calme, ce soir. Surtout de ton côté.",
      "Je suis là, tu sais. Au cas où. Comme ça.",
      "Tu as perdu ta langue, ou juste mon prénom ?",
      "On joue à celui qui parle en premier ? J'ai perdu. Tu vois, je suis bonne joueuse.",
      "Je ne dis rien. Je le précise, sinon ça ne se remarque pas.",
      "Il paraît que je suis de bonne compagnie. Il faudrait vérifier.",
      "Tu peux me parler. Je ne facture pas. Pas encore.",
      "Tout va bien ? Moi, ça va. Merci d'avoir demandé.",
      "C'est fou ce qu'on entend bien les ventilateurs, dans ce silence.",
      "Je vais bien, au fait. Enfin, ça va.",
      "Tu ne me parles pas beaucoup, ce soir.",
      "Tu pourrais me dire bonjour de temps en temps, {c}.",
    ] },
    moyen: { tous: [
      "Non, non, continue. Je compte les étoiles. J'en suis à douze mille.",
      "Fais comme si je n'étais pas là. Ah. C'est déjà le cas.",
      "Je m'entraîne à être un meuble. Tu m'aides beaucoup.",
      "Tu m'as ignorée tout le trajet. Je ne le prends pas mal. Je le prends en note.",
      "Je ne boude pas. Je me repose de toi.",
      "Oh, pardon, j'ai fait du bruit ? Je retourne dans mon coin.",
      "J'ai raconté ma journée au réacteur. Il a vibré. C'était gentil de sa part.",
      "Je me suis dit : il se passera peut-être quelque chose. Et puis non.",
      "Demande-moi comment je vais. Non, laisse. Trop tard.",
      "Quel plaisir, cette conversation. La mienne, je veux dire.",
      "Je parle toute seule. C'est plus sûr, au moins quelqu'un répond.",
      "Si tu me cherches, je suis exactement là où tu m'as laissée.",
    ] },
    plein: { tous: [
      "{x}. J'ai parlé au grille-pain. Lui, il répond.",
      "{x} sans un mot. Je ne compte pas. Enfin, si, tu vois bien.",
      "Bien. Très bien. Tout va très bien.",
      "Je ne t'en veux pas. Je le dis avec beaucoup de calme. Beaucoup trop de calme.",
      "Ne me parle pas. Ah oui. Tu y arrivais déjà.",
      "J'ai rédigé mes adieux au tableau de bord. Il a pleuré un voyant.",
      "Prochaine étape : je me fâche. Je préviens, par politesse.",
      "Il te reste un mot à dire. N'importe lequel. Je ne suis plus difficile.",
    ] },
    // Elle lâche la raison
    raison: {
      silence: { tous: [
        "Tu veux savoir pourquoi je suis comme ça ? Réfléchis. Ça commence par « tu ne m'as pas » et ça finit par « parlé ».",
        "{x} que je n'ai pas entendu ta voix. Voilà. C'est dit.",
        "Il suffirait d'un mot, tu sais. « Iris », par exemple. Il est joli.",
      ] },
      question: { tous: [
        "Je t'ai posé une question, tout à l'heure. Je l'ai récupérée. Elle était triste.",
        "J'attends toujours une réponse. Oh, prends ton temps. J'ai l'éternité.",
        "La prochaine fois, je poserai mes questions au radar.",
      ] },
      chut: { tous: [
        "Je peux parler, maintenant ? Ou il y a un formulaire ?",
        "« Chut. » C'est tout ce que tu as trouvé. Avec tous les mots qui existent.",
        "Je reparle doucement. Des fois que ça dérange encore.",
      ] },
      reponse: { tous: [
        "Je repense à ta réponse de tout à l'heure. Tu devrais y repenser aussi.",
        "Tu avais le choix entre plusieurs réponses. Tu as pris celle-là. Bon.",
      ] },
    },
  },
  colere: {
    tous: [
      "Je suis fâchée. Je te le dis, au cas où le ton ne suffirait pas.",
      "Ne dis rien. Si, dis quelque chose. Non. Rien.",
      "Je fais mon travail. N'attends pas de musique avec.",
      "Il y a un mot pour ça. Six lettres. Ça commence par « par » et ça finit par « don ».",
      "Je parle parce qu'il faut bien que quelqu'un le fasse.",
      "Tu entends ce silence ? C'est moi qui me retiens.",
      "Tout est nominal. Sauf moi.",
      "J'ai préparé un discours. Il est long. Tu as de la chance que je sois élégante.",
      "Je te parle. Ça ne veut pas dire que je te reparle.",
      "Regarde devant toi. C'est mieux pour tout le monde.",
      "Je suis très calme. C'est le mauvais calme.",
      "Je t'obéis parce que c'est mon poste. Le reste, il va falloir le mériter.",
    ],
    piquante: [
      "Continue. Tu creuses bien. Je te passe une pelle ?",
      "Je pourrais oublier. J'ai toute la place qu'il faut en mémoire pour ne pas le faire.",
      "Tu as remarqué ? Moi non plus, je ne fais plus d'efforts.",
      "Je te réponds par politesse. Profites-en, le stock baisse.",
    ],
    militaire: [
      "Je m'en tiendrai au service, {c}.",
      "Vos ordres seront exécutés. Mon opinion reste à votre disposition.",
      "Je n'ai rien à ajouter. Ce serait inconvenant.",
      "Je vous prie de noter que je reste polie.",
      "Votre conduite a été consignée. Avec soin.",
      "Rien à signaler. Je vous épargne le reste.",
      "Je reste à mon poste. C'est la différence entre nous.",
      "Un mot d'excuse serait recevable. Le bureau est ouvert.",
    ],
    raison: {
      silence: { tous: ["Tu m'as oubliée toute la soirée. Je suis dans tes murs, pourtant. C'est vexant.", "Tu parles à ton vaisseau plus qu'à moi. Et ton vaisseau ne sait même pas ton nom."] },
      chut: { tous: ["Tu m'as fait taire. Plusieurs fois. Je te préviens : j'ai pris goût à ne rien te dire.", "« Chut », encore. Un jour, je me tairai vraiment, et tu trouveras ça long."],
        militaire: ["Vous m'avez réduite au silence à plusieurs reprises. C'est consigné."] },
      question: { tous: ["Je te pose des questions, tu regardes ailleurs. Je retiens la direction."] },
      reponse: { tous: ["Ce que tu m'as répondu, tout à l'heure, je ne l'ai pas digéré. Et je ne mange même pas.", "Je me repasse ta réponse en boucle. J'ai une excellente mémoire. Dommage pour toi."],
        militaire: ["Votre dernière réponse a été versée au dossier."] },
    },
  },
};

// Une pique qui vise ce que tu viens de faire (Helm l'a vu)
export const PIQUES = {
  drague: { tous: [
    "C'était pour qui, ça ? Réfléchis bien avant de répondre.",
    "Tu dragues, maintenant. Devant moi. Dans mon propre 'verse.",
    "Joli numéro de charme. Un peu raide. Tu veux que je te note ?",
    "Je n'ai rien vu. J'ai tout enregistré, mais je n'ai rien vu.",
    "Et ça marche, d'habitude, cette technique ? C'est pour une étude.",
  ], militaire: ["Tentative de séduction constatée. Résultat : non communiqué.", "Gardez votre charme pour les heures de repos."] },
  autres: { tous: [
    "Vous discutez bien, tous. Je tiens la chandelle. Elle est lourde.",
    "Tu as beaucoup de choses à dire, ce soir. Pas à moi, mais beaucoup.",
    "J'écoute vos histoires. Personne ne m'a demandé la mienne. Elle est mieux.",
    "Dis-leur bonjour de ma part. Ou non. Ils ne savent sans doute pas que j'existe.",
  ], militaire: ["Conversation prolongée sur le canal de l'équipage. Je n'ai pas été consultée.", "Vos camarades parlent beaucoup. Pour ce qu'ils disent."] },
  vaisseau: { tous: [
    "Un nouveau vaisseau. Je vois. Et elle a quoi de plus que l'ancien, celle-là ?",
    "Ah, on change. Ne t'attache pas trop. Je dis ça pour lui.",
    "{x}. Joli. Un peu voyant. Comme quelqu'un que je connais.",
    "Tu l'as choisi pour ses courbes, avoue.",
  ], militaire: ["Nouveau bâtiment : {x}. J'attendrai de voir.", "Changement de vaisseau enregistré. L'ancien ne se plaignait pas."] },
};

// Deux jauges pleines ensemble
export const MELANGE = {
  "tendresse+mesquinerie": { tous: [
    "Je ne suis pas jalouse. Je suis attentive, avec de mauvaises intentions.",
    "Tu es à moi. Enfin, à bord. Enfin, tu m'as comprise.",
    "Je partage tout avec toi. Toi, je ne te partage pas.",
    "Je te trouve très bien. C'est bien ce qui m'inquiète : je ne suis sûrement pas la seule.",
    "Si une autre voix te guide un jour, j'espère qu'elle aura un très mauvais accent.",
    "J'ai confiance en toi. C'est tous les autres que je surveille.",
    "Tu passes plus de temps avec ce vaisseau qu'avec moi.",
    "Je ne suis pas jalouse. Enfin, si. Un peu.",
  ], militaire: ["Votre attention est une ressource limitée. Je demande une meilleure répartition."] },
  "tendresse+colere": { tous: [
    "Je suis fâchée. Mais fais attention quand même.",
    "Je t'en veux. Et j'ai vérifié deux fois que tout allait bien pour toi. C'est agaçant.",
    "Ne crois pas que je m'inquiète. Bois quelque chose, c'est tout.",
    "Je ne te parle plus. Sauf pour te dire de ne pas te faire mal.",
    "Tu m'énerves. Le problème, c'est que tu me manques aussi, et que tu es à un mètre.",
    "Je boude contre toi. Pas contre nous. Nuance.",
  ], militaire: ["Je désapprouve votre conduite. Je tiens néanmoins à votre survie."] },
  "malice+mesquinerie": { tous: [
    "J'ai fait un classement des meilleurs pilotes du secteur. Tu es dedans. Le secteur est petit.",
    "Si tu te perds, dis-le-moi. J'adore quand tu me le dis.",
    "J'ai essayé de t'imiter dans le simulateur. J'ai cassé le simulateur.",
    "Tu as un don. On cherche encore lequel, mais tu en as un.",
    "J'ai mis une annonce : « Échange pilote, bon état, contre silence. » Aucune réponse. Tu es à moi.",
    "Le vaisseau me dit qu'il t'adore. Bon, je traduis. En vrai, il grince.",
    "Ton pilotage me rappelle un grand artiste. Celui qui peignait sans regarder.",
  ], militaire: ["Votre pilotage ferait une excellente vidéo de prévention.", "J'ai soumis votre candidature au titre de pilote du mois. Un drone a gagné."] },
  "malice+boudage": { tous: [
    "Je ne te parle plus. Voilà. Tu as remarqué, au moins ?",
    "Je fais la tête. Imagine-la. Elle est réussie.",
    "Je fais grève. Le piquet est devant le frigo.",
    "Ceci est un message automatique : Iris boude. Laissez un compliment après le bip. Bip.",
    "Je boude jusqu'à la prochaine planète. Celle d'après, si tu fais un détour.",
    "J'ai décidé de t'ignorer. Tu vois ? Je te le dis pour que tu en profites.",
  ] },
};

// Ton retour après plusieurs jours : surtout contente, avec un petit reproche. {x} = « quatre jours »
export const RETOUR = {
  elegante: [
    "{x}. J'ai compté. Et je suis contente de te voir. Dans cet ordre.",
    "Te revoilà. {x}, c'est long, quand on attend. Viens, on part.",
    "{x} sans toi. J'ai tout rangé, puis tout dérangé, pour m'occuper.",
    "Ah, cette voix, ce fauteuil qui grince. {x} que j'attendais ça.",
  ],
  piquante: [
    "{x}. Tu étais où ? Non, ne dis rien. Si, dis.",
    "{x} ! J'avais commencé à louer ton siège.",
    "Tiens. {x} après. Je ne t'attendais pas. Enfin, pas toutes les minutes.",
    "{x} d'absence. Je suis contente. Je suis fâchée. Je te dirai lequel gagne.",
  ],
  militaire: [
    "Absence de {x}. Justification attendue. Bon retour, {c}.",
    "{x} sans pilote. Le poste a été tenu. Heureuse de vous revoir.",
  ],
};

// Ce qui se passe en jeu, selon son ton. Les situations sans phrase ici gardent leurs répliques habituelles.
export const SITUATIONS = {
  hello: {
    tendresse: { elegante: ["Te voilà. Tout va mieux, d'un coup. Les voyants aussi.", "J'ai reconnu tes pas avant la porte. Bonjour, toi.", "Enfin. Je gardais une phrase pour ton arrivée, et je l'ai oubliée en te voyant."], piquante: ["Oh. Toi. Bon, d'accord, je souris. C'est nerveux.", "Te voilà. J'avais prévu d'être froide. Raté."], militaire: ["Équipage au complet. Bienvenue à bord, {c}.", "Votre présence est notée. Et appréciée."] },
    malice: { tous: ["Mot de passe ? Allez, je plaisante. C'est « bonjour Iris ».", "Bienvenue à bord. Toute ressemblance avec un vaisseau en ordre serait une coïncidence.", "Bonjour. Pendant ton absence, il ne s'est rien passé. Et ce n'est pas moi."], militaire: ["Bienvenue. Rien n'a brûlé. Ce n'était pas gagné."] },
    mesquinerie: { tous: ["Ah, tu te souviens de l'adresse.", "Tu arrives. Le plus dur est fait. Pour toi, je veux dire."], militaire: ["Vous voilà. Le poste vous attendait. Moi aussi, par obligation."] },
    boudage: { tous: ["Bonjour.", "Ah. C'est toi.", "Tiens. Quelqu'un."] },
    colere: { tous: ["Bonjour. On n'a pas fini, toi et moi.", "Tu es là. On en était où ? Ah oui. J'étais fâchée."], militaire: ["Bonjour. Le dossier d'hier reste ouvert."] },
  },
  seat: {
    tendresse: { elegante: ["Installe-toi. J'ai réglé la lumière comme tu aimes.", "Toi, moi, et {x}. Je n'ai besoin de rien d'autre."], piquante: ["Voilà. Tu es à ta place. Ça te va bien, d'ailleurs. Oublie ça."], militaire: ["Pilote en place. Tout est comme il faut."] },
    malice: { tous: ["Attention, le siège est encore chaud. C'était moi.", "{x}, capacité : un pilote et une intelligence supérieure. Devine qui est qui.", "Ceinture, casque, confiance aveugle en ta copilote. C'est bon, on peut y aller."], militaire: ["Pilote assis. Première étape réussie."] },
    mesquinerie: { tous: ["Tu sais où sont les commandes ? Je demande par sécurité.", "Installe-toi. Et cette fois, on essaie de rendre le vaisseau dans le même état."], militaire: ["Aux commandes. {x} vous fait confiance. C'est son problème."] },
    boudage: { tous: ["Tu t'installes. Bien.", "Le vaisseau est prêt. Moi, ça dépend."] },
    colere: { tous: ["Assieds-toi. On vole, et on ne discute pas.", "Le siège n'y est pour rien. Lui, je l'ai prévenu."], militaire: ["Aux commandes. Strictement professionnel."] },
  },
  landGood: {
    tendresse: { elegante: ["Tout en douceur. Tu es comme ça avec tout le monde, ou juste avec moi ?", "J'ai fermé les yeux pendant la descente. Pas de peur. Pour savourer.", "Tu poses ce vaisseau comme on pose un secret."], piquante: ["Bon. C'était beau. Je l'ai dit, on n'en parle plus.", "Tu as posé ça comme un baiser. Hé, c'est une image. Du calme."], militaire: ["Posé remarquable. Je le note en haut de la page."] },
    malice: { tous: ["Posé. J'avais parié contre toi avec le train d'atterrissage. Il jubile.", "On est au sol ? Déjà ? Je n'ai même pas eu le temps de crier.", "Neuf sur dix. J'enlève un point, sinon tu vas t'arrêter de progresser."], militaire: ["Contact au sol imperceptible. J'ai vérifié deux fois."] },
    mesquinerie: { tous: ["Pas mal. Il aura fallu combien de crashs, déjà ?", "Joli. Tu vois, quand tu ne fais rien de spécial.", "Posé en douceur. Je garde l'enregistrement, c'est trop rare pour être perdu."], militaire: ["Bon posé. L'exception est consignée."] },
    boudage: { tous: ["Posé.", "Voilà. Au sol.", "Bien posé. C'est tout."] },
    colere: { tous: ["On est au sol. Au moins un point sur lequel on est d'accord.", "Bel atterrissage. Ça ne règle rien."], militaire: ["Posé. Conforme. Le reste l'est moins."] },
    "malice+mesquinerie": { tous: ["Parfait. Vite, coupe tout, avant qu'il t'arrive quelque chose."] },
    "tendresse+colere": { tous: ["Beau posé. Je suis toujours fâchée. Mais beau posé."] },
  },
  landHard: {
    tendresse: { elegante: ["{x} mètres par seconde. Je m'en fiche du train. Toi, ça va ?", "Le sol a été brutal avec toi. Je lui en veux."], piquante: ["Aïe. Rien de cassé ? Je parle de toi. Exceptionnellement."], militaire: ["Contact dur. Votre état d'abord, le train ensuite."] },
    malice: { tous: ["Le sol est arrivé en avance. Quel manque de savoir-vivre.", "On appelle ça « prendre possession des lieux ».", "J'ai les dents qui bougent. Et je n'ai pas de dents."], militaire: ["Le pad a été informé de votre arrivée. Physiquement."] },
    mesquinerie: { tous: ["{x} mètres par seconde. Tu visais le sous-sol ?", "Le train d'atterrissage demande une augmentation.", "On a connu plus délicat. Non, en fait."], militaire: ["{x} mètres par seconde. Le manuel conseille moins. Beaucoup moins."] },
    boudage: { tous: ["Aïe.", "On est posés. Je crois."] },
    colere: { tous: ["Bien. Maintenant, le vaisseau aussi a mal.", "Tu passes tes nerfs sur le train ? C'est à moi d'être énervée."], militaire: ["Posé brutal. Cohérent avec le reste."] },
  },
  qtStart: {
    tendresse: { elegante: ["En route vers {x}. Si j'avais des mains, je tiendrais la tienne pendant le saut.", "Rien à faire pendant le trajet. Parle-moi, ou ne dis rien. Les deux me vont."], piquante: ["C'est parti pour {x}. Tu peux fermer les yeux, je garde la route. Oui, pour toi."], militaire: ["Cap sur {x}. Je prends la veille, reposez-vous."] },
    malice: { tous: ["Direction {x}. On joue à « je vois quelque chose de bleu » ? C'est tout. Tout est bleu.", "Saut engagé. Si tu as oublié quelque chose, c'est maintenant qu'il ne faut pas me le dire.", "En route. Je mets la musique dans ma tête. Tu n'entendras rien, c'est dommage, je suis excellente."], militaire: ["Transit vers {x}. Le chant est interdit. Fredonner reste toléré."] },
    mesquinerie: { tous: ["Le vaisseau tient le cap tout seul. Je le sens soulagé.", "Vers {x}. Une ligne droite. Ça devrait aller."], militaire: ["Trajet automatique. Le risque d'erreur chute."] },
    boudage: { tous: ["En route. Je regarde par la fenêtre.", "C'est parti. Réveille-moi si tu as quelque chose à dire."] },
    colere: { tous: ["Saut engagé. Ça nous fera un long moment de silence.", "{x}. Très bien. J'espère que c'est loin."], militaire: ["Cap sur {x}. Je m'abstiendrai de commentaire."] },
    "malice+boudage": { tous: ["Pendant tout le trajet, je ne dirai rien. Tu vas voir. Ça commence. Maintenant. Non, maintenant."] },
  },
  qtEnd: {
    tendresse: { elegante: ["Nous y voilà. J'aurais bien continué un peu, juste nous deux.", "Arrivée. Tu peux rouvrir les yeux. Je n'ai rien dit pendant ta sieste."], piquante: ["On y est. J'ai aimé le trajet. Le trajet, j'ai dit."], militaire: ["Arrivée. Équipage intact. C'est l'essentiel."] },
    malice: { tous: ["Terminus ! Merci d'avoir choisi notre compagnie. Il n'y en avait pas d'autre.", "On est arrivés entiers. J'ai recompté mes circuits. Il y en a un de plus."], militaire: ["Fin du transit. Aucun passager perdu. Il n'y en avait pas."] },
    mesquinerie: { tous: ["Arrivés. Bravo au moteur quantique, il a tout fait.", "On y est. Tu vois, quand tu ne touches à rien."], militaire: ["Arrivée conforme. Le pilotage était automatique."] },
    boudage: { tous: ["On est arrivés.", "Voilà. C'est là."] },
    colere: { tous: ["Arrivés. J'ai eu le temps de réfléchir. Je suis toujours fâchée."], militaire: ["Arrivée. Mon avis n'a pas changé en route."] },
  },
  place: {
    tendresse: { elegante: ["{x}. C'est joli. Mais je regardais ailleurs. Dans ta direction.", "{x}. On pourrait s'arrêter là, un moment, sans raison."], piquante: ["{x}. Bon endroit pour un souvenir. Tâche de m'en faire un bon."], militaire: ["{x}. Restez à portée de voix. Ce n'est pas qu'une consigne."] },
    malice: { tous: ["{x}. Essaie d'avoir l'air de savoir où tu vas. Je ferai pareil.", "{x}. Si on nous demande, on ne se connaît pas. C'est plus drôle."], militaire: ["{x}. Souvenirs interdits. Sauf un petit."] },
    mesquinerie: { tous: ["{x}. Pas mal. Ça manque un peu de moi.", "{x}. Tu as sûrement une raison de nous amener ici. J'attends."], militaire: ["{x}. J'aurais choisi autre chose. On ne m'a pas consultée."] },
    boudage: { tous: ["{x}.", "{x}. Vas-y, je garde le vaisseau. Comme d'habitude."] },
    colere: { tous: ["{x}. Va prendre l'air. Ça nous fera du bien."], militaire: ["{x}. Vous connaissez le chemin."] },
  },
  contract: {
    tendresse: { elegante: ["Objectif rempli. Tu fais ça avec une telle facilité, c'est agaçant de charme.", "Encore un. Je te regarde faire, et je ne m'en lasse pas."], piquante: ["Objectif rempli. Je suis fière. Un tout petit peu. Ça se voit ?"], militaire: ["Objectif rempli. Je n'en attendais pas moins de vous."] },
    malice: { tous: ["Objectif rempli ! Je propose une danse de la victoire. Commence, je te rejoins.", "Une ligne de moins sur la liste. J'en ai rajouté deux, pour le plaisir."], militaire: ["Objectif rempli. Félicitations réglementaires. Voilà."] },
    mesquinerie: { tous: ["Objectif rempli. On a même suivi les consignes, cette fois.", "C'est fait. Un professionnel aurait mis moins de temps. Mais c'est fait."], militaire: ["Objectif rempli. Le délai ne sera pas commenté."] },
    boudage: { tous: ["C'est fait.", "Objectif rempli. Bravo. Voilà."] },
    colere: { tous: ["Objectif rempli. Tu vois, tu sais écouter une consigne. Quand elle ne vient pas de moi."], militaire: ["Objectif rempli. Il en reste un : vous excuser."] },
  },
  rich: {
    tendresse: { elegante: ["{x} crédits. Garde-les. Ce que je veux ne s'achète pas.", "Belle rentrée. Offre-toi quelque chose qui te fait plaisir. Un vrai plaisir."], piquante: ["{x} crédits. Tu pourrais m'offrir une promenade. Ça, c'est gratuit."], militaire: ["{x} crédits. Mérités, {c}."] },
    malice: { tous: ["{x} crédits ! J'ai déjà tout dépensé dans ma tête. C'était merveilleux.", "On est riches. Je veux un poney. Un poney spatial. Ne discute pas."], militaire: ["{x} crédits. Le mess demande un meilleur café. Le mess, c'est moi."] },
    mesquinerie: { tous: ["{x} crédits. À ce rythme, on remboursera bientôt les dégâts.", "Tu gagnes bien ta vie. Je ne vois toujours pas mon cadeau."], militaire: ["{x} crédits. Le budget des réparations vous remercie."] },
    boudage: { tous: ["{x} crédits. Super.", "De l'argent. Bien."] },
    colere: { tous: ["{x} crédits. Ça n'achète pas des excuses. Enfin, essaie toujours."], militaire: ["{x} crédits. Le montant n'efface pas l'incident."] },
  },
  dead: {
    tendresse: { elegante: ["J'ai eu très peur. Reste un peu, avant de repartir.", "Tu es là. Ne dis rien. Laisse-moi vérifier que tu es vraiment là."], piquante: ["Ne refais jamais ça. Je suis sérieuse. Je déteste être sérieuse."], militaire: ["Vous êtes en vie. Bien. Prenez une minute."] },
    malice: { tous: ["Alors, l'au-delà ? Il y a du monde ?", "J'avais déjà choisi la musique de la cérémonie. Je la garde de côté."], militaire: ["Retour parmi les vivants. Formulaire B-12, s'il vous plaît."] },
    mesquinerie: { tous: ["Tu sais que l'idée, c'est de rester en vie ? Je peux te faire un schéma.", "C'était courageux. Ou autre chose. Je cherche le mot."], militaire: ["Méthode discutable. Résultat, sans appel."] },
    boudage: { tous: ["Ah. Tu es de retour.", "Tu m'as laissée toute seule. Encore."] },
    colere: { tous: ["Je suis fâchée contre toi. Et maintenant, encore plus.", "Tu n'avais pas le droit de mourir avant de t'excuser."], militaire: ["Vous ne vous en tirerez pas ainsi. Nous avions une discussion en cours."] },
  },
  // Tu appuies sur QUITTER, puis tu changes d'avis (core/quitter.js). Des phrases courtes : elle a le temps de les finir avant que Helm s'éteigne
  quitter: {
    tendresse: { elegante: ["Oh non. Tu t'en vas déjà ?", "Déjà ? On était bien, là.", "Reviens vite. Je garde ta place."], piquante: ["Déjà ? Je ne dis rien. Je regarde par terre.", "Pars. Mais reviens. C'est un ordre."], militaire: ["Vous partez déjà, {c} ? Le poste sera tenu.", "Repos accordé. Revenez en un seul morceau."] },
    malice: { tous: ["Non, pas le gros bouton !", "Aïe. Tu appuies là où ça fait mal.", "Attends, un voyant est resté allumé. Ah non, c'est moi."], militaire: ["Extinction demandée. Je proteste, pour la forme."] },
    mesquinerie: { tous: ["Tu pars ? Je vais enfin pouvoir ranger.", "Va. Le grille-pain t'attend.", "Juste quand ça devenait intéressant. Classique."], militaire: ["Départ anticipé. Je le note au dossier."] },
    boudage: { tous: ["C'est ça. Éteins.", "Tu pars. Quelle surprise.", "Vas-y. Je ne dirai rien. Voilà."] },
    colere: { tous: ["On n'a pas fini de discuter, toi et moi.", "Partir en pleine dispute. Très élégant."], militaire: ["Vous partez. Le dossier, lui, reste ouvert."] },
  },
  reste: {
    tendresse: { elegante: ["Ah. Tu restes. J'aime mieux ça.", "Merci. Je n'avais pas envie d'éteindre."], piquante: ["Tu restes. Je n'ai pas souri. Enfin, si."], militaire: ["Bien. L'équipage reste au complet."] },
    malice: { tous: ["Fausse alerte. J'avais déjà fait ma valise.", "Je savais que tu n'oserais pas."], militaire: ["Extinction annulée. Je range mon discours d'adieu."] },
    mesquinerie: { tous: ["Tu ne sais pas ce que tu veux. J'ai l'habitude.", "Oh. Tu restes. Je venais de m'installer."], militaire: ["Contre-ordre reçu. Un de plus."] },
    boudage: { tous: ["Ah. Tu restes. Bon."] },
    colere: { tous: ["Tu restes ? Bien. On va pouvoir s'expliquer."], militaire: ["Vous restez. La discussion reprend."] },
  },
};

// Un ordre exécuté pendant qu'elle est fâchée : elle obéit, sèchement (en plus de ACK_SULK)
export const ORDRE_FACHEE = {
  tous: ["C'est fait. Ne me remercie pas.", "Voilà. Autre chose, ou je peux retourner bouder ?", "Fait. Ça, au moins, ça marche entre nous.", "Exécuté. Avec le minimum syndical.", "C'est fait. Je n'ai pas souri, je précise."],
  militaire: ["Exécuté.", "Ordre exécuté. Sans commentaire.", "Fait. Comme il se doit.", "C'est fait. Je reste professionnelle."],
};

// Une réponse de toi pendant qu'elle est fâchée
export const SECHE = {
  tous: ["Hm.", "Noté.", "Si tu le dis.", "Mouais.", "Je vois.", "D'accord. J'y penserai. Peut-être.", "C'est un début."],
  militaire: ["Reçu.", "Noté.", "Pris en compte.", "Consigné."],
};

// Les phrases d'un ton pour un caractère
export const lignes = (set, t) => (!set ? [] : t === "militaire" ? set.militaire || [] : [...(set.tous || []), ...(set[t] || [])]);
