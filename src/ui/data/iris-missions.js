// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris dit des missions (core/missions.js) et des minuteurs (core/minuteur.js), selon son caractère.
// {c} : comment elle t'appelle. {x} : une durée ou un nombre. {m} : le nom du minuteur.
// Aucune phrase ne suppose si le pilote est un homme ou une femme.

// Avant le titre de la mission, lu tel que le jeu l'écrit
export const INTRO = {
  elegante: ["Nouvelle mission.", "On a une mission, {c}.", "Voilà ce qui nous attend."],
  piquante: ["Nouvelle mission.", "Tiens, du travail.", "Bon, on nous demande quelque chose."],
  militaire: ["Ordre de mission.", "Nouveau contrat.", "Mission enregistrée."],
};
// Après un objectif rempli, avant le suivant
// L'objectif suivant est ailleurs, et Helm connaît l'endroit : comme un GPS. {x} : le lieu
export const VERS = {
  elegante: ["Direction la prochaine destination : {x}.", "Maintenant qu'on a fait ça, direction {x}.", "Prochaine destination : {x}. Je t'y retrouve, {c}."],
  piquante: ["Bon, maintenant qu'on a fait ça, direction {x}.", "Allez, on ne s'endort pas : direction {x}.", "Prochaine destination : {x}. Et on ne se perd pas."],
  militaire: ["Prochaine destination : {x}.", "Objectif suivant à {x}. Mettez le cap.", "Direction {x}. Réglez la route."],
};
export const SUITE = {
  elegante: ["Et maintenant :", "La suite, {c} :", "Prochaine étape :"],
  piquante: ["On ne traîne pas. La suite :", "Bien. Maintenant :", "Et ce n'est pas fini :"],
  militaire: ["Étape suivante :", "Objectif suivant :", "Poursuivez :"],
};
export const AUCUNE = {
  elegante: ["Tu ne suis aucun contrat, {c}. Choisis-en un dans ton mobiGlas.", "Aucune mission suivie. On est libres, profitons-en."],
  piquante: ["Quelle mission ? Tu n'en suis aucune.", "Aucun contrat suivi. Le mobiGlas, ça s'ouvre, tu sais."],
  militaire: ["Aucun contrat suivi. Sélectionnez-en un dans le mobiGlas."],
};

export const GENRES = {
  sauvetage: {
    elegante: ["Un sauvetage. J'aime quand on arrive au bon moment.", "On va sortir quelqu'un d'un mauvais pas. Ça te va bien, {c}.", "Quelqu'un nous attend. Enfin, quelqu'un nous espère.", "Un sauvetage. Moi qui adore les entrées remarquées.", "On part aider. C'est pour ces missions-là que je t'aime bien."],
    piquante: ["Ah, cool, on va faire un sauvetage. Pour une fois, ce n'est pas nous qu'on sauve.", "Un sauvetage ! On arrive, on aide, et on fait semblant que c'était facile.", "Quelqu'un a appelé à l'aide, et il est tombé sur nous. Le pauvre.", "On va sauver du monde. Essaie de ne pas te poser dessus.", "Un sauvetage. Je prépare mon plus beau discours."],
    militaire: ["Mission de sauvetage. Le temps joue contre nous.", "Appel de détresse accepté. En route.", "Assistance demandée. Approchez avec prudence.", "Sauvetage. Vérifiez vos boucliers avant l'arrivée."],
  },
  cargo: {
    elegante: ["Regarde tout ce qu'on a à ramener. J'espère que tu sais bien ranger, {c}.", "Du transport. Une route, des caisses, et toi. Ça me suffit.", "On livre. Attache bien les caisses, je déteste quand ça glisse.", "Une cargaison à porter. Je surveille la route, tu surveilles la soute.", "Du fret. C'est calme, c'est honnête, et ça nous laisse le temps de parler."],
    piquante: ["Ah, regarde, on a tout ça à ramener. Ça ne rentrera jamais dans le vaisseau. Tu as intérêt à bien ranger.", "Du cargo. On joue à empiler des caisses, mais dans l'espace.", "On est livreurs, maintenant. Je veux une casquette.", "Des caisses, encore des caisses. Si l'une d'elles bouge toute seule, je ne la connais pas.", "Du transport. Et on ne perd rien en route, cette fois."],
    militaire: ["Transport de fret. Répartissez la charge.", "Cargaison à livrer. Contrôlez l'arrimage.", "Mission logistique. Vérifiez la place en soute.", "Convoi de marchandises. Restez sur vos gardes, ça attire."],
  },
  minage: {
    elegante: ["Des minerais à trouver. J'aime quand tu prends ton temps.", "On cherche des cailloux précieux. Tu auras l'œil, je le sais.", "De la récolte. Doucement avec le laser, {c}.", "On va creuser un peu. Je te garde les plus brillants."],
    piquante: ["Du minage ! On va encore embêter des cailloux.", "On nous paie pour casser des pierres. Quelle époque.", "Des ressources à ramener. Prends les jolies, laisse les moches.", "Du minage. Dans la zone verte. La VERTE."],
    militaire: ["Mission d'extraction. Contrôlez votre charge.", "Collecte de ressources. Méthode et patience.", "Extraction demandée. Vérifiez votre équipement."],
  },
  salvage: {
    elegante: ["De la récupération. On va redonner une vie à une épave.", "Une épave à dépouiller. Avec respect, {c}.", "On récupère ce que les autres ont laissé. Il y a toujours de belles choses."],
    piquante: ["De la ferraille ! On fait les encombrants.", "Une épave à gratter. Regarde bien, c'est peut-être nous demain.", "Du salvage. Si tu trouves un grille-pain, il est à moi."],
    militaire: ["Mission de récupération. Sécurisez la zone d'abord.", "Récupération de matériaux. Restez en alerte."],
  },
  combat: {
    elegante: ["Du combat. Je préfère quand on danse, mais je te suis.", "Ça va tirer. Reste près de moi, {c}.", "On va faire du bruit. Fais-le avec élégance.", "Des gens à convaincre. À ta manière, je suppose.", "Une mission dangereuse. Reviens entier, c'est tout ce que je demande."],
    piquante: ["De la bagarre ! Je compte les points.", "On va se faire des amis. Enfin, l'inverse.", "Du combat. Le bouton pour tirer, c'est celui que tu préfères.", "Ça sent la poudre. Vérifie que ce n'est pas nos moteurs.", "On va taper sur des gens. C'est mal. J'adore."],
    militaire: ["Mission de combat. Armes et boucliers à vérifier.", "Hostiles attendus. Restez groupés.", "Engagement autorisé. Économisez vos munitions.", "Opération offensive. Repérez avant de tirer."],
  },
  defense: {
    elegante: ["On protège quelqu'un. J'aime ce rôle-là.", "Une escorte. Reste devant, je veille derrière.", "On nous confie quelqu'un, {c}. Prenons-en soin."],
    piquante: ["De la défense. On prend les coups à la place des autres. Génial.", "On joue les gardes du corps. Mets tes lunettes noires.", "Une escorte. Le plus dur, c'est de les empêcher de foncer dans le décor."],
    militaire: ["Mission de protection. Personne ne passe.", "Défense de position. Tenez la ligne.", "Escorte. Restez au contact du convoi."],
  },
  prime: {
    elegante: ["Une chasse. J'aime ta façon de suivre une piste.", "Quelqu'un se cache. Pas pour longtemps, avec toi.", "Une cible. Du calme, de la patience, et un seul passage."],
    piquante: ["Une prime ! Quelqu'un va passer une mauvaise journée. J'espère que ce n'est pas nous.", "On chasse. Essaie d'arriver avant qu'il ait fini son café.", "Un contrat sur une tête. Vérifie bien que c'est la bonne.", "Une cible. Il va courir, tu vas râler, je vais rire."],
    militaire: ["Cible désignée. Identifiez avant d'engager.", "Contrat de prime. La cible peut être escortée.", "Chasse ouverte. Restez discret jusqu'au contact."],
  },
  enquete: {
    elegante: ["Une enquête. Qu'est-ce qu'on va trouver aujourd'hui ?", "Il y a un mystère là-dessous. Ouvre l'œil, {c}.", "On cherche des réponses. J'adore quand tu fronces les sourcils."],
    piquante: ["Ah, cool, on va enquêter. Qu'est-ce qu'on va trouver, aujourd'hui ? Je parie sur un cadavre.", "Une enquête ! Je fais le méchant flic.", "On va fouiller dans les affaires des autres. Enfin une mission faite pour moi.", "Un mystère. Si c'est encore un stagiaire qui a perdu son badge, je démissionne."],
    militaire: ["Mission d'enquête. Relevez tout ce qui sort de l'ordinaire.", "Recherche d'informations. Ne touchez à rien sans regarder.", "Investigation. Avancez avec prudence."],
  },
  livraison: {
    elegante: ["Une livraison. Quelqu'un attend ça avec impatience.", "Un colis à porter. On y va doucement, c'est peut-être fragile.", "On joue les messagers, {c}. C'est romantique, au fond."],
    piquante: ["Une livraison. On sonne, on pose, on s'enfuit.", "Un colis. Ne le secoue pas. Bon, un peu, qu'on sache.", "On est la poste, maintenant. En plus rapide. J'espère."],
    militaire: ["Livraison à effectuer. Protégez le colis.", "Transport de colis. Respectez l'itinéraire."],
  },
  course: {
    elegante: ["Une course. Fais-moi rêver.", "De la vitesse. Je m'accroche, {c}."],
    piquante: ["Une course ! Le décor est solide, je te préviens.", "On fait la course. Le deuxième paie les réparations."],
    militaire: ["Épreuve de vitesse. Trajectoires propres.", "Course. Maîtrisez vos freinages."],
  },
  autre: {
    elegante: ["Ça me plaît bien. On y va quand tu veux.", "Voyons où ça nous mène, {c}.", "Une nouvelle histoire à se raconter."],
    piquante: ["Je ne sais pas ce que c'est, mais ça paie. On y va.", "Pourquoi pas. On a fait pire.", "Mystérieux. J'aime, et je me méfie."],
    militaire: ["Lisez bien les consignes avant de partir.", "Mission acceptée. À vos ordres."],
  },
};

// Le contrat a une fin. {x} : le temps qu'il reste
export const LIMITE = {
  elegante: ["Attention, celle-là a un temps limité : {x}. Je te préviens si ça devient juste.", "On a {x}, pas plus. Je garde un œil sur l'heure."],
  piquante: ["Attention, on a un temps limité pour celle-là : {x}. Je te préviendrai si on est juste.", "Il y a un chronomètre : {x}. Donc on ne s'arrête pas pour regarder le paysage."],
  militaire: ["Temps limité : {x}. Je vous préviendrai.", "Délai : {x}. Le décompte est lancé."],
};
export const PRESSE = {
  elegante: ["Il reste {x} pour la mission, {c}. Ça devient juste.", "Plus que {x} pour finir. Je sais que tu peux."],
  piquante: ["Il reste {x} pour la mission. C'est le moment d'arrêter de flâner.", "Plus que {x}. On va être justes, et j'avais promis de le dire."],
  militaire: ["Il reste {x} pour la mission. Accélérez.", "Délai restant : {x}."],
};
// Plus de caisses que de place. {x} : à livrer ; {m} : la soute
export const TROP = {
  elegante: ["{x} SCU à livrer, et le vaisseau en prend {m}. Il faudra plusieurs voyages, {c}."],
  piquante: ["{x} SCU, et on a de la place pour {m}. Ça ne rentrera jamais. Même en poussant.", "{x} SCU dans un vaisseau qui en prend {m}. Je te laisse réfléchir."],
  militaire: ["{x} SCU à livrer pour {m} de capacité. Prévoyez plusieurs rotations."],
};

// ------------------------------------------------------------------ minuteurs
export const MINUTEUR = {
  lance: {
    elegante: ["{m} : c'est parti pour {x}. Je veille sur l'heure.", "{m}, {x}. Je te préviens, {c}."],
    piquante: ["{m}, {x}. Le compte à rebours, c'est ma partie préférée.", "{m} : c'est parti pour {x}. Tic, tac."],
    militaire: ["Minuteur {m} : {x}. Décompte lancé.", "{m} : {x}. Je vous préviendrai."],
  },
  reste: {
    elegante: ["{m} : il te reste {x}.", "{m} : encore {x}, {c}."],
    piquante: ["{m} : {x}. Je dis ça, je ne dis rien.", "{m} : il reste {x}. On accélère ?"],
    militaire: ["{m} : il reste {x}.", "{m}, temps restant : {x}."],
  },
  fini: {
    elegante: ["C'est l'heure, {c}. {m}, le temps est écoulé."],
    piquante: ["Ding. {m}, c'est fini."],
    militaire: ["{m} : temps écoulé."],
  },
  // Le Quantainium : lui, il explose
  danger: {
    elegante: ["Quantainium : plus que {x}. Pose-toi, ou largue-le. Je tiens à nous."],
    piquante: ["Quantainium : {x}. Après, on devient un feu d'artifice."],
    militaire: ["Quantainium : {x}. Livrez ou larguez la cargaison."],
  },
  boum: {
    elegante: ["Le temps est écoulé pour le Quantainium. S'il en reste à bord, largue-le maintenant."],
    piquante: ["Temps écoulé. S'il reste du Quantainium à bord, on ne discute plus, on le largue."],
    militaire: ["Temps écoulé. Larguez le Quantainium immédiatement."],
  },
};
