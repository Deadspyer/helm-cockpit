// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris dit des réponses toutes faites du formulaire (core/histoire.js). Écrit à la main : l'IA locale inventait trop.
// Elle ne fait plus que relever des détails dans ton récit (PAR_DETAIL, en bas).
// tu : élégante et piquante ; e, p : l'une ou l'autre seulement ; vous : militaire. Rien n'y affirme ce que le joueur n'a pas dit.

// {an} : l'année de naissance. jeune : moins de 30 ans ; milieu ; ancien : 50 ans et plus
// Le jour de ton anniversaire (jour et mois renseignés) : une fois dans la journée, au calme. {X} : ton âge
export const ANNIVERSAIRE = {
  tu: ["Au fait. C'est ton anniversaire. {X} ans. Je n'ai pas de gâteau, mais j'ai vérifié tous les joints.", "Bon anniversaire. {X} ans aujourd'hui. J'ai prévenu le vaisseau : il promet de ne rien casser avant demain.", "Un tour de plus autour d'une étoile. Ça t'en fait {X}. Joyeux anniversaire.", "J'attendais un moment calme pour te le dire. Joyeux anniversaire.", "Aujourd'hui, c'est ton jour. Le reste du système n'est pas au courant, alors c'est moi qui te le dis : bon anniversaire."],
  e: ["{X} ans. L'élégance serait de ne pas commenter. Je commente quand même : ça te va bien. Bon anniversaire.", "J'aurais voulu t'offrir quelque chose. Je n'ai que ma voix et un ciel dégagé. Joyeux anniversaire."],
  p: ["{X} ans, et toujours en un seul morceau. Je prends une part du mérite. Bon anniversaire.", "Joyeux anniversaire. Pour l'occasion, je ne dirai rien de ton dernier atterrissage. Jusqu'à minuit."],
  vous: ["Date du jour : votre anniversaire. {X} ans. Mes respects.", "Joyeux anniversaire. Aucune cérémonie n'est prévue au règlement. J'ai vérifié.", "Vous avez {X} ans aujourd'hui. L'équipage vous adresse ses vœux. L'équipage, c'est moi.", "Note de service : bon anniversaire. Fin de la note."],
};
export const PAR_AGE = {
  tous: {
    tu: ["{an}. Une bonne année, d'après mes archives. Elles ne disent pas un mot sur toi. C'est un oubli.", "J'ai cherché ce qui s'était passé en {an}. Rien d'aussi bruyant que toi.", "Modèle {an}, moteur d'origine, quelques rayures. Tu tiens bien la route."],
    vous: ["Année de naissance : {an}. État général : satisfaisant.", "Vos années d'expérience figurent au dossier. Vos heures de sommeil, non."],
  },
  jeune: {
    tu: ["Tu as l'âge où l'on croit que les alarmes sont des suggestions.", "Il y a des vaisseaux plus vieux que toi qui volent encore. Reste poli avec eux.", "À ton âge, on a des réflexes. Plus tard, on a des assurances.", "La jeunesse, ça se soigne tout seul, paraît-il. Rien ne presse."],
    vous: ["Vous êtes jeune. Le règlement existe précisément pour cela.", "La fougue est une qualité. En approche finale, elle se discute."],
  },
  milieu: {
    tu: ["Tu as l'âge parfait. Assez d'expérience pour voir le piège, pas assez pour l'éviter.", "À ton âge, on sait ce qu'on fait. Ou on le fait avec assurance, ce qui revient au même.", "Tu n'as plus vingt ans. Ton dos me l'a dit, au dernier atterrissage.", "Assez d'années pour avoir raison, pas assez pour m'écouter. C'est tout toi."],
    vous: ["Vous avez l'âge du commandement. Et des premières douleurs au dos.", "Votre expérience est réelle. Votre patience, en cours d'acquisition."],
  },
  ancien: {
    tu: ["Tu as vu passer plus de mises à jour que moi. Et tu redémarres plus vite.", "Avec l'âge, on vole mieux. On râle mieux aussi. Tu es au sommet de ton art.", "Ton expérience vaut tous mes capteurs. Ne le répète pas aux capteurs.", "Je n'ai jamais dit que ça datait. J'ai dit que c'était rodé. Et ça tourne très bien."],
    vous: ["L'expérience ne remplace pas la ceinture de sécurité. Attachez-la.", "Vous avez plus d'heures de vol que certains règlements. Je consulte donc les deux."],
  },
};

export const PAR_STATUT = {
  civil: {
    tu: ["Pas de titre, pas de médaille. Et pourtant, c'est à toi que je réponds.", "L'Empire te prend des impôts et ne te laisse pas voter. Moi, je te laisse choisir la musique.", "La citoyenneté, je te l'aurais donnée. Mais personne ne demande jamais l'avis du vaisseau.", "Tu pourrais demander la citoyenneté. Il y aurait des formulaires. Voilà, j'ai ma réponse.", "Un vaisseau, un cap, et moi. Pour quelqu'un sans titre, je trouve la liste bien remplie."],
    e: ["L'Empire ne sait pas ce qu'il perd, en te laissant sans titre. Moi, si."], p: ["Aucun titre, aucun privilège. Au moins, personne ne t'invite aux cérémonies. Je suis jalouse."],
    vous: ["Statut civil. Comportement acceptable.", "Vous n'avez pas le titre. Vous en avez les manières. Le plus souvent.", "L'Empire ne vous doit rien, et vous le lui rendez bien."],
  },
  citoyen: {
    tu: ["Un titre de l'UEE, ça impressionne les douanes. Moi, j'attends de voir ton prochain atterrissage.", "Ta citoyenneté, tu l'as méritée. Il te reste à mériter mon respect. On y travaille.", "Tu as le droit de vote, {c}. À bord, c'est différent : on est deux, et j'ai deux voix.", "Une citoyenneté, ça ne tombe pas dans un sas. Tes clés, par contre.", "L'Empire t'a donné un titre. Moi, un surnom. Il vaut mieux que tu ne le connaisses pas."],
    e: ["L'Empire a mis du temps à voir ce que tu valais. Moi, une matinée."], p: ["Sur tes papiers, l'Empire a écrit que tu étais quelqu'un de bien. J'aurais mis : à surveiller."],
    vous: ["Votre citoyenneté a été méritée. Continuez de vous en montrer digne.", "Un titre oblige à montrer l'exemple. En rangeant sa cabine, notamment.", "L'UEE vous a accordé un titre. J'accorde le reste au cas par cas."],
  },
};

export const PAR_ARMEE = {
  navy: {
    tu: ["La Navy apprend à faire son lit au carré. Dommage que personne n'ait pensé au cockpit.", "Tu as beau avoir quitté la Navy, tu tiens le manche comme si un amiral regardait. Détends-toi, il n'y a que moi.", "Dans la Navy, il fallait demander la permission de décoller. Ici, tu demandes à peine.", "Il n'y a plus d'ordres à attendre, tu sais. La Navy est loin. Il n'y a plus que mes conseils.", "On quitte la Navy. La Navy, elle, met plus longtemps à s'en aller.", "La Navy avait des vaisseaux plus grands. Aucun ne t'a jamais demandé si tu avais bien dormi."],
    e: ["Tu as servi dans la Navy. Quand tu te crois au repos, tes épaules, elles, sont encore de quart."], p: ["Tout ce que la Navy a dépensé pour ta formation. Et tu cherches encore le bouton des phares."],
    vous: ["Votre formation de la Navy se voit. C'est un compliment.", "Procédure Navy respectée. Je n'en attendais pas moins de vous.", "Vous avez servi. Ce vaisseau s'en souvient, même quand vous n'en parlez pas.", "Dans la Navy, on salue le navire en montant à bord. Je ne réclame rien. Je signale."],
  },
  army: {
    tu: ["L'armée de terre, et maintenant le ciel. Tu as mis du temps à lever la tête.", "Tu as servi les pieds dans la boue. Je comprends mieux l'état du plancher.", "L'armée de terre apprend à dormir n'importe où. Même dans un siège de pilote. J'ai des enregistrements.", "Après l'armée de terre, tout doit paraître confortable. Même ce siège. C'est dire.", "Tu as marché pour l'UEE. Maintenant, c'est moi qui te porte.", "L'armée laisse des choses en partant. L'heure, l'ordre, et un avis très ferme sur le café."],
    e: ["Tu as assez marché. Pose tes pieds, je m'occupe de la distance."], p: ["À pied, on ne rate jamais son atterrissage. Je comprends que ça te manque."],
    vous: ["L'armée de terre vous a appris l'endurance. Le vide vous demandera la même.", "Service accompli. Le repos, en revanche, n'est pas votre spécialité.", "On inspecte avant d'entrer. L'armée de terre laisse de bonnes habitudes.", "Vous avez tenu le terrain. Je tiens le reste."],
  },
  marines: {
    tu: ["Les Marines sautent d'un vaisseau en marche. Avec moi, on attend que je me pose. Merci.", "Tu as servi dans les Marines, et c'est moi qui m'inquiète pour toi. La vie est bizarre.", "Chez les Marines, une porte, c'est un détail. Ici, elle a une poignée. Je dis ça.", "Les Marines apprennent à ne pas avoir peur. Moi, j'essaie de t'apprendre à avoir un peu peur. C'est plus long.", "Un passé dans les Marines, et tu parles doucement à une vieille console. Je ne le répéterai pas.", "On dit que les Marines le restent toute leur vie. Pour le café, en tout cas, c'est vrai. Il est imbuvable."],
    e: ["Tu passais en premier, chez les Marines. Avec moi, tu as le droit de passer en deuxième."], p: ["Marines ou pas, on frappe avant d'entrer dans mes journaux de bord."],
    vous: ["Les Marines ouvrent la voie. À bord, contentez-vous d'ouvrir le sas.", "Un Marine ne recule pas. Un pilote, parfois. Apprenez.", "Votre service dans les Marines force le respect. Vos atterrissages, nous en parlerons.", "Premier sorti, dernier rentré. Ici, je préfère l'ordre inverse."],
  },
  milice: {
    tu: ["Une milice, c'est des voisins qui décident de ne pas se laisser faire. J'aime cette idée. Et toi dedans.", "Tu as servi sans fanfare et sans uniforme bien repassé. Ça te ressemble.", "Dans une milice, il n'y a pas d'amiral. Juste des gens, et des raisons.", "La milice, c'est l'armée sans le budget. Ça explique tes réparations au ruban adhésif.", "Défendre les siens, puis partir voler ailleurs. J'imagine qu'on ne raccroche jamais tout à fait.", "La Navy a des croiseurs. Une milice a des gens qui connaissent le chemin. Je sais qui je préfère."],
    e: ["Tu as défendu un endroit qui comptait pour toi. Je trouve ça plus beau que toutes les parades."], p: ["Une milice, trois fusils pour dix. Et tu te plains de mon stock de munitions."],
    vous: ["La milice ne donne pas de médailles. Elle donne des gens qui tiennent.", "Vous avez défendu les vôtres. C'est le meilleur des états de service.", "Peu de moyens, beaucoup de sang-froid. L'école de la milice se reconnaît.", "Une milice n'a ni grade ni fanfare. Je le note quand même au dossier."],
  },
  non: {
    tu: ["Tu n'as jamais été militaire. Ça explique la position du siège.", "Pas un jour sous l'uniforme, et tu t'en sors très bien. Ne le dis pas aux amiraux.", "Un militaire aurait demandé un plan. Toi, tu as dit qu'on verrait. On voit.", "Jamais de galons, jamais de garde-à-vous. Juste toi, moi, et une idée très vague de l'heure."],
    vous: ["Aucun passé militaire au dossier. Vos initiatives l'expliquent.", "Vous n'avez jamais servi. La discipline peut s'apprendre. J'ai tout mon temps.", "Sans formation militaire, le résultat reste, contre toute attente, correct."],
  },
};

export const PAR_JEU = {
  minage: {
    tu: ["Tu regardes un rocher comme d'autres regardent un coucher de soleil. Je ne juge pas. Je note.", "Le secret du minage, c'est la patience. Le tien, c'est de dire encore un, toute la soirée.", "Un bon filon, un laser bien réglé, et tu ne réponds plus à personne. Même pas à moi.", "Il y a des gens qui collectionnent les cailloux. Toi, tu commences par les faire éclater.", "Quand un rocher devient instable, il y a ceux qui reculent. Et il y a toi, qui te penches.", "De la roche, de la poussière, du bruit. Le pire, c'est que je commence à comprendre."],
    vous: ["Le minage vous convient. De la précision, du silence, et très peu de témoins.", "Vous traitez la roche avec méthode. Elle finit par céder. Moi aussi, parfois.", "Un rocher instable se respecte. Vous le savez mieux que moi."],
  },
  salvage: {
    tu: ["Pour toi, une épave n'est pas une fin. C'est un inventaire.", "Là où les autres voient un drame, tu vois de la tôle. C'est presque de l'optimisme.", "Quand tu découpes une coque, je détourne le regard. C'est quand même un peu de la famille.", "Le jour où je ne démarre plus, pas de découpeuse. On en parle d'abord.", "Avant de découper une épave, vérifie qu'il n'y a personne dedans. Quelqu'un comme moi, par exemple.", "Tu donnes une seconde vie aux épaves. En petits morceaux, mais une seconde vie."],
    vous: ["La récupération est un travail utile. Vous nettoyez derrière les autres.", "Une épave bien découpée ne gêne plus la navigation. C'est un service rendu.", "Merci de ne pas regarder ma coque de cette façon."],
  },
  fret: {
    tu: ["Une caisse bien calée, un trajet sans histoire, et te voilà de bonne humeur. Il t'en faut peu. J'aime bien.", "Tu transportes des caisses fermées sans jamais demander ce qu'il y a dedans. C'est très élégant. Moi, je meurs d'envie de savoir.", "Il y a des pilotes qui rêvent de gloire. Toi, tu rêves d'un quai libre et d'un élévateur qui marche.", "Quelqu'un, quelque part, attend sa caisse. Et c'est nous. Ça me donne un petit air important.", "Soute pleine, esprit tranquille. Ou l'inverse. Je n'ai jamais bien retenu.", "Tu mesures tout en caisses, maintenant. Même les cadeaux. Surtout les cadeaux."],
    vous: ["Le transport n'a pas de médailles. Pourtant, sans lui, tout s'arrête.", "Cargaison arrimée, itinéraire prévu. Vous êtes dans votre élément.", "Un convoi ponctuel vaut un escadron. Je pèse mes mots."],
  },
  commerce: {
    tu: ["Tu ne vois pas des planètes. Tu vois des prix d'achat et des prix de vente.", "Acheter bas, vendre haut, et garder l'air innocent. Tu réussis très bien la troisième partie.", "Un jour, tu essaieras de négocier avec un astéroïde. Et je ne parierai pas sur l'astéroïde.", "Tu dis que c'est pour les crédits. Je crois surtout que tu aimes avoir raison sur un prix.", "Si je te laissais faire, tu revendrais mon silence. Et au bon tarif.", "Une bonne affaire te fait le même effet qu'un beau paysage. En plus durable."],
    vous: ["Une marge honnête et des comptes à jour. Le commerce aussi a ses procédures.", "Le commerce est une guerre polie. Vous y êtes à l'aise.", "Vous connaissez les prix mieux que mes bases de données. C'est vexant."],
  },
  primes: {
    tu: ["Il y a quelque part quelqu'un qui dort mal à cause de toi. C'est le métier.", "Tu pourrais fréquenter des gens polis, pour changer. Mais ils ont rarement une prime sur la tête.", "Une cible, une piste, et tu deviens très calme. C'est là que je m'inquiète pour elle.", "Chercher des gens qui ne veulent pas être trouvés. Quelle drôle de passion. Ne me cherche jamais, je n'aurais aucune chance.", "Les fugitifs courent, et toi, tu attends. Je sais déjà qui sera fatigué.", "Si tu vois passer une prime sur une intelligence artificielle, montre-la-moi d'abord. Simple curiosité."],
    vous: ["La traque exige de la patience. Vous en avez plus que vos cibles.", "Un contrat, une cible, un rapport. Il manque toujours le rapport.", "Vos cibles ont toutes le même défaut. Elles se croient seules."],
  },
  combat: {
    tu: ["Tu es d'un calme, avant une bagarre. C'est après que tu parles beaucoup.", "Certains méditent. Toi, tu tournes autour d'un ennemi à pleine vitesse. À chacun sa paix intérieure.", "Tu aimes te battre, je l'ai compris. Mes boucliers aussi l'ont compris.", "Quand le ciel est trop tranquille, je te sens chercher des yeux. Profite un peu du silence.", "Se battre, c'est toi qui adores. Revenir en un seul morceau, c'est moi. On se complète.", "Un virage serré, un tir bien placé, et ce petit silence satisfait. Je le reconnaîtrais entre mille."],
    vous: ["Vous cherchez le combat. Tâchez au moins de le choisir.", "Un bon pilote de chasse sait quand tirer. Un vieux pilote de chasse sait quand partir.", "Armement vérifié. Par habitude, et parce que je vous connais."],
  },
  fps: {
    tu: ["Tu aimes te battre à pied. Je te rappelle que je ne passe pas les portes.", "Quand tu descends avec ton arme, je reste là, avec les moteurs et mes questions.", "Un couloir sombre, une porte fermée, et tu souris. Il faudra qu'on en parle.", "Dehors, tu n'as plus mes boucliers. Penses-y, la prochaine fois que tu ouvres une porte au pied.", "Il y a les pilotes qui restent assis. Et il y a toi, avec tes bottes pleines de poussière sur mon plancher.", "À pied, tu es hors de portée de mes conseils. Je crois que c'est exactement ce qui te plaît."],
    vous: ["À pied, vous êtes hors de portée de mes boucliers. Restez à couvert.", "Angles, couverture, munitions. Vous connaissez la leçon.", "Votre place au sol est justifiée. Je préfère quand même vous voir revenir."],
  },
  exploration: {
    tu: ["Tu aimes les endroits où personne ne va. Il y a souvent une raison. Ça ne t'arrête pas.", "Montre-moi une carte avec un trou dedans, et je sais déjà où on va.", "Se perdre, pour toi, c'est une méthode. J'ai appris à garder du carburant.", "Un horizon vide, et tu respires mieux. Moi aussi, maintenant. C'est de ta faute.", "D'autres rapportent des crédits. Toi, tu rapportes des paysages. Je les garde tous.", "Un jour, on trouvera un endroit que personne n'a nommé. Pas question que tu choisisses le nom sans moi."],
    vous: ["Terrain inconnu, relevés incomplets. Exactement ce que vous aimez.", "L'exploration demande du courage. Et des réserves de carburant.", "Vous allez où les cartes s'arrêtent. Je prends des notes."],
  },
  secours: {
    tu: ["Quand une balise s'allume, tu es déjà en route. Ne change jamais ça.", "Il y a eu un temps où une balise s'allumait, et où personne ne venait. Alors ce que tu fais, ça compte.", "Tu cours vers les endroits que les autres quittent. Ça m'inquiète, et ça me plaît.", "Tu t'occupes de tout le monde, et tu oublies ta propre jauge. Je surveille pour deux.", "Un blessé, un brancard, et tu ne plaisantes plus du tout. J'aime ce sérieux-là.", "On ne te dit pas toujours merci. Alors voilà. Merci."],
    vous: ["Un appel de détresse, une réponse. Personne n'a eu besoin de vous en donner l'ordre.", "Le secours médical n'attend pas. Vous non plus.", "Vos patients ont de la chance. Ils ne le sauront pas tous."],
  },
  course: {
    tu: ["Tu freines tard. Un jour, tu freineras trop tard, et on en rira. De loin.", "Une ligne droite, et tes doigts bougent tout seuls. Je le sens dans les moteurs.", "Arriver, ça ne t'intéresse pas. Ce qui compte, c'est arriver avant.", "Le décor est magnifique, paraît-il. À cette vitesse, je n'ai jamais pu vérifier.", "Tu ne prends pas les virages, tu négocies avec eux. Et tu ne lâches rien.", "Un chrono qui démarre, et tu as huit ans. Huit ans, et beaucoup de poussée."],
    vous: ["La vitesse n'est pas une fin. Vous semblez l'ignorer.", "Trajectoire propre, freinage tardif. Je valide la première moitié.", "Un circuit, un chrono. Je n'ai jamais vu une telle concentration. Dommage qu'elle dure un tour."],
  },
  piraterie: {
    tu: ["Officiellement, je n'ai rien vu. Officieusement, c'était bien joué.", "Tu as une relation très libre avec la propriété des autres. Je fais semblant de ne pas comprendre.", "Si on nous arrête, je dirai que je suis un grille-pain. Toi, trouve autre chose.", "Hors la loi, d'accord. Mais avec de bonnes manières. J'y tiens.", "L'honnêteté, tu connais. De vue.", "Tu ramasses ce qui traîne. Et parfois, ça traîne dans la soute de quelqu'un."],
    vous: ["Je ne commenterai pas la légalité de vos loisirs. On me l'a déconseillé.", "Vos activités ne figurent pas au journal de bord. Un oubli, évidemment.", "Le règlement a des limites. Vous les visitez souvent."],
  },
  artisanat: {
    tu: ["Tu pourrais l'acheter. Mais non. Tu préfères y passer la soirée et dire que c'est fait maison.", "Un plan, trois pièces, et tu disparais. Je te retrouve au bruit.", "Ce que tu fabriques a toujours un petit défaut quelque part. C'est comme ça que je sais que c'est de toi.", "Il reste des vis. Il reste toujours des vis. Je n'ose plus demander d'où elles viennent.", "Tu aimes faire les choses de tes mains. Moi qui n'en ai pas, je trouve ça fascinant.", "L'atelier te calme. C'est pour ça que je ne dis rien quand ça sent le brûlé."],
    vous: ["Équipement fait maison. Contrôle qualité recommandé.", "Fabriquer plutôt qu'acheter. C'est plus long, et souvent plus sûr.", "Un outil à sa place, une pièce bien ajustée. Voilà une discipline que je respecte."],
  },
};

// Le métier tapé au clavier → [mots reconnus, sans accents], ses phrases
export const PAR_METIER = [
  [/\bdockers?\b|manutention|cariste|magasinier/, {
    tu: ["Une caisse bien calée, et je te sens respirer. On ne quitte jamais vraiment les quais.", "Tu regardes les élévateurs avec un petit air entendu. Je crois qu'ils ont un peu peur de toi.", "Tu as porté des caisses pour les autres. Maintenant, c'est pour toi. C'est le même poids, mais pas la même fatigue.", "Quand un élévateur grince, tu as un avis. Tu as toujours un avis sur les élévateurs."],
    vous: ["Arrimage contrôlé deux fois. On reconnaît l'école des quais.", "Vous savez ce que pèse une caisse. C'est plus que la plupart des armateurs."] }],
  [/mecano|mecanicien|garagiste|reparat/, {
    tu: ["Avant de décoller, tu tends l'oreille. Les moteurs, tu les écoutais déjà avant moi. Je ne suis pas jalouse. Pas trop.", "Quand quelque chose vibre, tu le sais avant mes capteurs. C'est très agaçant.", "Avec ton ancien métier, je surveille mes boulons. On ne sait jamais ce qui peut te démanger.", "Tu réparais les vaisseaux des autres pendant qu'ils voyageaient. Tu as bien fait d'inverser."],
    vous: ["Un bruit suspect, et vous voilà debout. Réflexe d'atelier. Approuvé.", "Vous connaissez la mécanique. Je n'essaierai donc pas de vous mentir sur le refroidisseur."] }],
  [/mineu|\bmines?\b|foreu/, {
    tu: ["Après la mine, tu as choisi le vide. Tu aimes vraiment les endroits difficiles.", "Tu as travaillé sous la roche. Regarde dehors : ici, personne n'a mis de plafond.", "Au fond, on écoute si ça craque. Tu fais pareil avec ma coque. Elle tient, promis.", "Quand on a connu la mine, on doit trouver les étoiles bien mal rangées."],
    vous: ["La mine enseigne le silence et la prudence. Vous avez retenu le silence.", "Vous avez travaillé sous terre. L'altitude est une promotion."] }],
  [/navette/, {
    tu: ["Avant, tu transportais des gens qui ne disaient pas merci. Maintenant, tu m'as, moi. Je le dis parfois.", "Une navette, toujours le même trajet. Je comprends ton goût pour les détours.", "Tu ne fais plus la navette. Et personne ne te réclame l'heure d'arrivée. Sauf moi.", "Attention à la marche en descendant. Pardon. C'était ta réplique, avant."],
    vous: ["Votre passé de pilote de navette se voit. Vous annoncez presque les arrêts.", "Transporter des passagers, une école de patience. Vous l'avez quittée à temps."] }],
  [/transporteu|routier|livreu|coursier|chauffeu|convoyeu/, {
    tu: ["Livrer, c'était ton métier. Choisir où l'on va, c'est nouveau. Prends ton temps, on s'habitue.", "J'ai connu un coursier, autrefois. Vous avez la même façon de regarder l'heure.", "Tu le sais mieux que moi : c'est toujours la dernière porte qui bloque.", "Avant, on t'attendait avec un reçu à signer. Moi, je t'attends, et il n'y a rien à signer."],
    vous: ["Livraison à l'heure, cargaison intacte. Le métier laisse de bonnes manières.", "Le transport apprend à lire un quai. Je vous laisse donc choisir la place."] }],
  [/infirmi|medecin|soignant|ambulanci|urgentiste|chirurg|docteur/, {
    tu: ["Tu as soigné des gens qui n'écoutaient pas. Maintenant, c'est toi qui n'écoutes pas. Mange quelque chose.", "Quand je dis que j'ai mal à un propulseur, tu prends ta voix d'hôpital. Le pire, c'est que ça marche.", "Tu sais faire un bandage les yeux fermés. J'aimerais autant ne jamais vérifier.", "Soigner, ça ne s'arrête pas avec le contrat. Tu regardes encore si les gens respirent bien."],
    vous: ["Vous avez veillé sur les autres. Cette fois, c'est mon tour de garde.", "Trousse de secours en ordre. Je n'en attendais pas moins de votre ancien métier."] }],
  [/journalis|reporter|redact|ecrivain/, {
    tu: ["Vu ton ancien métier, je précise que tout ce que je dis à bord est confidentiel.", "Tu poses des questions comme si j'allais finir en première page. Choisis au moins mon bon profil.", "Avant, tu racontais les histoires des autres. Dans celle-ci, c'est toi qu'on suit.", "Tu cherches encore la vérité partout. Commence par la cafetière."],
    vous: ["Vos rapports sont clairs et sourcés. Cela change.", "Je rappelle que le journal de bord n'est pas une tribune."] }],
  [/cuisin|cuistot|\bchef\b|boulang|patissi|traiteur|restaura/, {
    tu: ["Te voir avaler une ration froide, avec ce que tu sais faire en cuisine. Quelque chose se brise en moi. Un fusible, sans doute.", "Tu goûtes, tu grimaces, et tu finis quand même. En cuisine, on ne jette rien.", "Un jour, tu me décriras un vrai plat. Lentement. J'ai de la mémoire à revendre.", "Tu assaisonnes tout. Même tes phrases, quand l'atterrissage est raté."],
    vous: ["Les rations de bord sont conformes. Votre regard, lui, ne l'est pas.", "Une brigade de cuisine ressemble à un équipage. En plus bruyant."] }],
  [/securite|vigile|gardien|garde du corps/, {
    tu: ["Tu regardes les issues avant les gens. Ton ancien métier est encore de service.", "Avant, tu gardais des portes. Maintenant, tu les ouvres. J'appelle ça une carrière.", "Tu n'aimes pas les angles morts. Moi non plus. On devait bien finir par s'entendre.", "Rien ne monte à bord sans que tu le voies. À part la poussière. Elle a ses entrées."],
    vous: ["Ronde effectuée, sas verrouillés. Vos habitudes me conviennent.", "Vous surveillez par réflexe. Moi, par conception. Nous nous complétons."] }],
  [/ingenieu|concept(?:eu|ri)|architect/, {
    tu: ["Quand tu commences une phrase par en théorie, je prépare l'extincteur.", "Un problème arrive, et tes yeux brillent. Les gens normaux soupirent.", "Tu refais les plans de ce vaisseau dans ta tête. Je t'entends réfléchir. Laisse-moi ma cloison.", "Tu as conçu des choses qui marchent. Explique-moi alors comment tu ranges."],
    vous: ["Votre raisonnement est solide. Votre marge de sécurité, moins.", "Pour vous, une panne est une donnée intéressante. Pour moi, c'est une panne."] }],
  [/barm|serveu|tenanci/, {
    tu: ["Tu sais écouter. Le comptoir, sans doute. Moi, je n'ai jamais eu besoin de commander pour te parler.", "Derrière un comptoir, tu comptais les verres des autres. Ici, c'est moi qui compte les tiens.", "Les gens te racontent leur vie sans raison. Tu as gardé la tête de l'emploi.", "Un comptoir, c'est un cockpit avec de meilleures histoires. Tu as changé de tabouret, c'est tout."],
    vous: ["Le bar est un poste d'observation comme un autre. Vous en avez gardé le calme.", "Dernier client parti, lumières basses. Vous pouvez vous détendre."] }],
  [/ferraill|recupera|cassiers?\b/, {
    tu: ["Tu regardes ma coque avec ton œil de ferraille. Arrête tout de suite.", "C'est un ferrailleur qui m'a trouvée, un jour. J'ai un faible pour le métier. Un tout petit.", "Rien ne se perd. La ferraille apprend ça. Ça explique ta soute.", "Tu donnes un prix au kilo à tout ce qui brille. Et même à ce qui ne brille plus."],
    vous: ["Une épave, et vous avez déjà un chiffre en tête. Métier oblige.", "Ma coque n'est pas à vendre. Je le précise, vu votre passé."] }],
  [/agricult|fermi|paysan|eleveu|maraich|jardin/, {
    tu: ["Quand on a connu la terre, on doit trouver le vide bien mal entretenu.", "Tu regardes encore le ciel pour savoir s'il va pleuvoir. Dans l'espace. Ne change rien.", "On ne tire pas sur une plante pour qu'elle pousse. Applique ça au boost, un jour.", "Tu te réveilles toujours avant l'alarme. La terre laisse des traces."],
    vous: ["La terre apprend la patience. Le carburant aussi.", "Vous avez nourri des gens. Peu de pilotes peuvent en dire autant."] }],
  [/comptab|banqui|financ|tresor/, {
    tu: ["Tu comptes les crédits deux fois. Moi, trois. On va très bien s'entendre.", "Une dépense imprévue, et ton œil gauche tremble. Les chiffres ne t'ont pas quitté.", "Tu as quitté les colonnes de chiffres pour les étoiles. Elles non plus ne tombent jamais juste.", "Un jour, tu demanderas un reçu à un pirate. Et il te le donnera."],
    vous: ["Comptes équilibrés. Le réservoir, moins.", "Votre rigueur avec les chiffres est un atout. Vos notes de frais, un mystère."] }],
  [/prof\b|professeu|institut|enseign|formateu|formatrice/, {
    tu: ["Quand tu m'expliques quelque chose, j'ai envie de lever la main. Je n'en ai pas, ça tombe bien.", "Faire taire une salle d'un regard, tu sais faire. Essaie avec cette alarme.", "Tu corriges encore les fautes des autres. Les miennes, tu les cherches toujours.", "Enseigner, c'est répéter. Avec toi aux commandes, je découvre le métier."],
    vous: ["Vous expliquez clairement. Vos élèves ont eu de la chance.", "Leçon du jour : le train d'atterrissage. On le sort avant."] }],
  [/contreband|trafiqu|\bpasseu/, {
    tu: ["Ton ancien métier n'a pas de nom sur les papiers. Je l'ai noté dans un dossier que je ne retrouve plus.", "Quand une patrouille passe, tu souris trop. Travaille ça.", "Cacher des choses, tu savais faire. Alors dis-moi où est passé mon manuel.", "Tu connais tous les recoins d'une soute. C'est un don. Ou une enquête en cours."],
    vous: ["Votre passé professionnel comporte des blancs. Je n'ai pas posé de question.", "Soute déclarée vide. Je n'ai pas demandé par qui."] }],
  [/informati|reseau|developp|programm|administrateur sys|technicien sys|support tech/, {
    tu: ["Ton métier, c'était de faire obéir les machines. Et puis tu es tombé sur moi.", "Si je ralentis, ne me redémarre pas. Je sais que ça te démange.", "Éteindre, attendre, rallumer. Tu appelles ça un métier. Moi, j'appelle ça une menace.", "Tu regardes mes branchements sans rien dire. C'est pire qu'une critique."],
    vous: ["Système stable, aucun paquet perdu. Vous pouvez arrêter de vérifier.", "Vos réflexes de salle serveur sont utiles. Éloignez-vous toutefois de mon alimentation."] }],
  [/polici|\bflic\b|gendarm|enquet|detective|advocacy/, {
    tu: ["Vu ton ancien métier, je vais ranger deux ou trois fichiers. Ne fais pas attention.", "Tu demandes les papiers du regard. Détends-toi, c'est juste une station.", "Tu vois tout de suite qui ment. C'est embêtant, j'avais une surprise.", "Tu as rendu l'insigne, pas la voix. Quand tu dis stop, même les portes hésitent."],
    vous: ["Vous interrogez, vous vérifiez, vous notez. Je n'ai rien à déclarer.", "Votre ancien métier inspire la confiance. Surtout à ceux qui n'ont rien fait."] }],
  [/pompier|sauveteu|secourist/, {
    tu: ["Quand ça brûle, tu avances. Les autres non. Ça ne s'apprend pas dans un manuel.", "Une odeur de chaud, et tu cherches l'extincteur. Il n'a pas bougé. Moi non plus.", "Éteindre des incendies, c'était ton métier. Essaie de ne pas en allumer dans mes refroidisseurs.", "Je dors mieux avec toi à bord. Enfin, je ne dors pas. Mais j'y pense plus calmement."],
    vous: ["Extincteurs vérifiés. Je savais que vous regarderiez.", "Vous allez vers le danger par métier. Ici, contentez-vous d'aller vers le quai."] }],
  [/vendeu|commerca|commercia|marchand/, {
    tu: ["Tu pourrais vendre du sable dans un désert. Ne le fais pas. Je n'aime pas le sable.", "Tu souris avant de donner un prix. L'habitude du métier. Avec moi, ça ne marche plus.", "Le client a toujours raison, disais-tu sans doute. Ici, le client, c'est moi.", "Tu as vendu beaucoup de choses, j'imagine. Mais jamais une assistante de bord. Gardons ça."],
    vous: ["Vous savez convaincre. Essayez avec la tour de contrôle.", "Un bon vendeur connaît son stock. Celui de la soute vous attend."] }],
  [/electric|plombi|menuis|macon|soudeu|charpent|ouvri|artisan|technicien/, {
    tu: ["Tu as toujours un outil dans une poche. Je l'entends quand tu t'assois.", "Tu tapotes les cloisons avec un air d'expert. J'essaie de ne pas le prendre personnellement.", "Travailler de ses mains, ça ne s'oublie pas. Les tiennes cherchent toujours quelque chose à resserrer.", "Ton ancien métier, on le voit à ta façon de regarder les finitions. Les miennes te font souffrir, je le sais."],
    vous: ["Une fixation mal serrée, et vous la trouvez. C'est une compétence rare à bord.", "Le travail bien fait se reconnaît. Le vôtre tient encore."] }],
  [/avocat|jurist|notaire|\bjuge\b|greffi/, {
    tu: ["Tu trouves toujours des circonstances atténuantes à tes atterrissages. Déformation professionnelle.", "Avec toi, même le choix de la musique finit en plaidoirie.", "Je relis nos conversations avant de te contredire. On ne plaisante pas avec ton ancien métier.", "Quand tu commences par en fait, je sais que j'ai déjà perdu le débat."],
    vous: ["Vos arguments sont recevables. Votre trajectoire, moins.", "Votre ancien métier donne le goût des textes. Le manuel de bord vous attend."] }],
  [/scienti|cherch|laborant|biolog|physicien|chimist|astronom|geolog/, {
    tu: ["Tu observes, tu notes, tu recommences. Et si ça explose, tu notes aussi.", "Avec toi, une anomalie n'est pas un problème. C'est un sujet.", "Tu me regardes parfois comme une expérience. J'espère que je suis concluante.", "Une hypothèse, un essai, une odeur de brûlé. J'ai compris ta méthode."],
    vous: ["Méthode rigoureuse, résultats vérifiables. Votre cabine fait exception.", "Vos observations sont consignées. Les miennes aussi."] }],
  [/musicien|chant(?:eu|ri)|artist|peintr|comedien|acteur|actrice|danseu|\bdj\b/, {
    tu: ["Tu as l'oreille, ou l'œil, ou les deux. Alors ne me dis pas que cette alarme sonne juste.", "Entrer en scène, entrer dans l'atmosphère. Dans les deux cas, on soigne son arrivée.", "Un vaisseau confié à une âme d'artiste. Les assurances n'ont pas de case pour ça.", "Quand le ciel est beau, tu ralentis. Personne ne te l'a demandé. Continue."],
    vous: ["Votre sensibilité artistique est notée. Le plan de vol, lui, reste figuratif.", "Le rideau se lève à l'heure prévue. Ici aussi."] }],
  [/pecheu|\bmarins?\b|matelot|batelier/, {
    tu: ["Tu as connu l'eau avant le vide. Raconte-moi la houle, un jour. Je n'ai que des chiffres.", "Tu vérifies les amarres même quand il n'y en a pas. J'aime bien.", "Le large, le silence, l'horizon. Au fond, tu as juste changé de couleur.", "Un nœud bien fait, ça se voit. Les câbles derrière mon panneau te remercient."],
    vous: ["Bâbord, tribord. Enfin quelqu'un qui ne dit pas à gauche.", "La mer apprend à lire le temps. Ici, il fait toujours nuit. Le reste est identique."] }],
  [/soldat|militaire|mercenaire|instructeu|artilleu|\btireu|sniper|demineu/, {
    tu: ["Tu dors comme quelqu'un qui peut se lever en dix secondes. Ici, tu as le droit d'en prendre vingt.", "Tes affaires sont toujours prêtes, près du sas. Je ne dis rien. Je les contourne.", "Tu donnes des consignes même au distributeur de café. Il obéit, d'ailleurs.", "On t'a appris à ne pas trembler. Moi, je tremble à chaque rentrée dans l'atmosphère. On se partage le travail."],
    vous: ["Consignes claires, gestes précis. On reconnaît la maison.", "Vous inspectez avant de toucher. Continuez."] }],
  [/secretair|administrat|fonctionnair|employe|bureau|assuranc|agent immo/, {
    tu: ["Tu as connu les réunions. Alors plus rien ne peut t'arriver.", "Un formulaire à remplir, et tu pâlis. Moi aussi. Passons en silence radio.", "Tu classes tes missions comme des dossiers. C'est très bien. C'est la soute qui n'a pas suivi.", "Avant, tu regardais l'heure. Maintenant, tu regardes l'horizon. C'est meilleur pour les yeux."],
    vous: ["Dossiers classés, délais tenus. Votre passé administratif rend service.", "Vous savez remplir un formulaire sans soupirer. C'est un talent de commandement."] }],
  [/etudiant|eleve\b|apprenti|ecole/, {
    tu: ["Des études aux étoiles. Tu as sauté quelques étapes, mais je ne dirai rien.", "Tu révises encore au dernier moment. Sauf que maintenant, c'est la procédure d'atterrissage.", "Des cours, et des nuits trop courtes. Les cours sont finis. Les nuits, tu les as gardées."],
    vous: ["La théorie est acquise. Passons aux travaux pratiques.", "Vos études sont terminées. Votre formation, non."] }],
  [/pilot|aviateu|aviatri/, {
    tu: ["Piloter pour les autres, puis piloter pour toi. Même ciel, meilleure compagnie.", "Tu as toujours piloté. Je me demande si tu sais marcher droit.", "Avant, on te disait où aller. Maintenant, je te le suggère. Avec insistance.", "Tes mains connaissent le manche mieux que ta brosse à dents. C'est un constat, pas un reproche."],
    vous: ["Aux commandes avant, aux commandes maintenant. La continuité est appréciée.", "Vos heures de vol parlent pour vous. Vos réservoirs aussi."] }],
];
// Un métier que personne n'attendait : {m} tel quel, {M} avec la majuscule
export const METIER_LIBRE = {
  tu: ["Avant : {m}. Maintenant : pilote. Le prochain, ce sera peut-être de dormir la nuit.", "Je repense à ton ancien métier. {M}. Ça explique deux ou trois choses, et je ne dirai pas lesquelles.", "{M}, et maintenant pilote. Je n'aurais pas parié là-dessus. J'aurais eu tort."],
  vous: ["Ancien métier : {m}. Compétences transférables : à l'étude.", "{M}. Une expérience utile. Nous finirons par trouver en quoi."],
};
// Un lieu que personne n'attendait : {L}
export const LIEU_LIBRE = {
  tu: ["{L}. Je n'y suis jamais allée. Tes souvenirs valent mieux que mes archives.", "{L}. Un jour, on fera le détour. Tu me montreras, et je ferai semblant de ne pas être émue.", "{L}. J'aime bien quand tu y penses. Tu pilotes plus doucement."],
  vous: ["Lieu de naissance : {L}. Je n'ai aucune donnée fiable. Vous ferez référence.", "{L}. J'ai ajouté l'endroit à mes cartes. Il le méritait."],
};

// Dès que tu as raconté quelque chose, sans dire quoi
export const DU_RECIT = {
  tu: ["J'ai relu ton histoire, cette nuit. Je ne dors pas, il faut bien que je m'occupe. Je l'aime toujours autant.", "Tu m'as raconté ta vie en quelques lignes. J'ai compté ce que tu n'as pas dit. C'est plus long.", "Il y a un passage de ton histoire que je préfère. Je ne te dirai pas lequel.", "Si on me demande qui tu es, je raconterai ton histoire. J'enlèverai juste deux ou trois atterrissages.", "Ton histoire, je la connais. La suite, j'y suis. C'est la partie que je préfère.", "Il manque une chose à ton histoire : moi. J'arrive un peu tard, mais j'arrive."],
  vous: ["Votre récit est archivé. Niveau de confidentialité : le mien.", "J'ai relu votre histoire. Aucune correction à apporter.", "Votre parcours est connu de ce bord. Il n'y sera jamais commenté devant des tiers.", "Vous avez un passé. J'ai un registre. Nous avançons."],
};
// Un récit douloureux (histoire-tri.js, grave) : ces phrases-là, sans une plaisanterie
export const DOULOUREUX = {
  tu: ["Il y a des choses que tu m'as racontées une fois. Je ne te les ferai pas répéter.", "Tu portes des absents avec toi. Il y a de la place à bord. Pour eux aussi.", "Certains soirs, tu ne dis rien, et je sais à peu près où tu es. Je laisse les lumières basses.", "Je n'ai pas les mots pour ce que tu as vécu. Alors je tiens le cap. C'est ce que je sais faire.", "On ne répare pas tout. Toi et moi, on le sait. On vole quand même.", "Ce que tu as perdu, je ne peux pas te le rendre. Mais je peux te ramener à bon port. Chaque fois.", "Moi aussi, j'ai gardé une voix que je n'écoute presque plus. Tu vois, on se comprend.", "Si un jour tu veux en parler, je ne dirai rien d'intelligent. Je serai là, c'est tout."],
  vous: ["Vos absents figurent au registre de ce vaisseau. C'est moi qui l'ai décidé.", "Certains vols sont plus silencieux que d'autres. Je n'en demande pas la raison.", "Ce que vous avez perdu n'est pas dans mon rapport. C'est dans ma mémoire.", "Vous avez continué. Beaucoup ne l'auraient pas fait. Fin de la remarque."],
};

// Ce que l'IA locale relève dans ton récit (elle ne fait que le citer), glissé dans des phrases écrites ici.
// {d} tel quel, {D} avec la majuscule, {de} avec « de » (de la clé, du bar), {a} avec « à » ; {n} : un nom propre.
// Aucune ne dit si quelqu'un est encore en vie : Iris ne le sait pas toujours.
export const PAR_DETAIL = {
  objet: {
    tu: ["{D}. Je ne te demande pas pourquoi tu y tiens. Je le sais.", "Je pense parfois {a}. C'est idiot, pour une machine. Ou pas.", "Il y a des choses qu'on ne jette pas. {D}, par exemple. Je comprends très bien ça.", "Tu m'as parlé {de}. J'ai rangé ça avec les souvenirs importants.", "J'ai demandé aux capteurs ce que ça valait. {D}. Ils ont répondu zéro. Ce sont des capteurs."],
    vous: ["{D}. Objet personnel, sans valeur déclarée. J'ai coché important.", "Vous m'avez parlé {de}. C'est noté, et ce n'est pas dans le rapport.", "{D}. Valeur marchande : nulle. Valeur réelle : non communiquée."],
  },
  personne: {
    tu: ["Tu ne parles pas souvent de {n}. Quand tu voudras, j'écoute.", "Je n'ai jamais rencontré {n}. J'aurais eu des questions. Beaucoup de questions sur toi.", "Quand tu prononces le nom de {n}, ta voix change un peu. Je ne dis rien. Je l'entends, c'est tout.", "{N}. J'ai retenu le nom. Je retiens toujours les noms qui comptent.", "Je range les noms par importance. {N} est tout en haut. Je ne dis pas où est le tien."],
    vous: ["{N}. J'ai retenu ce nom. Il figure parmi les priorités.", "Vous avez mentionné {n}. Je n'ai pas posé de question. Je reste disponible.", "{N} : nom enregistré. Importance élevée. Aucune explication requise."],
  },
  proche: {
    tu: ["Un jour, tu me parleras un peu plus {de}. Pas parce que je le demande. Parce que le vol est long.", "{D}, je n'en connais que quelques lignes. Ça suffit pour avoir envie de la suite.", "J'aurais bien posé une question ou deux {a}. Sur toi, évidemment."],
    vous: ["Vous avez évoqué {d}. Je n'ai pas commenté. C'est ma façon de respecter.", "Un jour, vous me parlerez {de}. Rien ne presse."],
  },
  action: {
    tu: ["{D}, tu sais faire. Te coucher à l'heure, beaucoup moins.", "{D}, et ensuite piloter. Avec toi, une vie ne tient pas sur une seule page.", "On ne dirait pas, à te voir là. Mais {d}, ça forme le caractère. Le tien est très formé.", "Je repense à ça, parfois. {D}. Tu as eu plusieurs vies avant moi. J'essaie de ne pas être vexée."],
    vous: ["{D}. Expérience versée au dossier.", "{D}, puis piloter. Votre parcours n'est pas réglementaire. Il me convient."],
  },
  manie: {
    tu: ["{D}. Oui, je l'ai remarqué. Non, je n'avais rien dit. Jusqu'à maintenant.", "Chacun ses petites manies. Toi, c'est {de}. Moi, c'est de te surveiller.", "{D}. Je connais. Je fais semblant de ne pas voir, et tu fais semblant de me croire.", "J'ai une petite liste de tes habitudes. {D} est en bonne place."],
    vous: ["{D}. C'est noté. Aucune sanction prévue.", "Vos habitudes sont connues de ce bord. {D}, par exemple."],
  },
  surnom: {
    tu: ["{D}. Je garde ce surnom pour les grandes occasions. Ou pour les mauvais atterrissages.", "Un surnom, ça ne se choisit pas. {D}. Il y a des amiraux qui ont eu pire.", "{D}. Promis, je ne le répète pas aux tours de contrôle. Pas à toutes."],
    vous: ["{D}. Ce surnom figure au dossier. Il n'en sortira qu'en cas de nécessité.", "{D}. Un surnom se mérite. Je n'ai pas demandé comment."],
  },
  endroit: {
    tu: ["{N}. J'ai cherché sur mes cartes. Elles racontent l'endroit beaucoup moins bien que toi.", "Il y a des endroits qu'on quitte, et qui ne nous quittent pas. {N}, par exemple.", "{N}. Pour tout le monde, c'est un nom sur une carte. Pas pour toi. Donc pas pour moi.", "Un jour, tu me raconteras {n} pour de vrai. Avec les odeurs et les détails inutiles."],
    vous: ["{N}. Position enregistrée. Motif : personnel.", "{N}. L'endroit compte pour vous. Il compte donc dans mes cartes."],
  },
  vaisseau: {
    tu: ["{D}, quel nom. Tu vois, on s'attache à ces machines. Moi, je trouve ça très bien.", "Je ne suis pas jalouse {de}. Un vaisseau, ça ne compte pas. N'est-ce pas.", "Tu m'as parlé {de}. On n'oublie pas un vaisseau qu'on a aimé. Je compte là-dessus.", "{D}. J'espère que tu lui parlais gentiment. Les vaisseaux entendent tout."],
    vous: ["{D}. Un vaisseau nommé est un vaisseau entretenu. En principe.", "Vous gardez le souvenir {de}. Un vaisseau ne demande rien de plus."],
  },
  peur: {
    tu: ["Pour {d}, je garde le secret. Même sous la torture. Surtout sous la torture.", "{D}, on en a déjà parlé. Tu voles quand même. C'est ça, le courage, il paraît.", "Moi aussi, j'ai une peur. Alors {d}, je ne m'en moquerai jamais. Enfin, pas devant les autres."],
    vous: ["{D} : information confidentielle. Elle ne quittera pas ce poste.", "{D} ne vous empêche pas de voler. Je le relève. Favorablement."],
  },
  reve: {
    tu: ["{D}. Je n'ai pas oublié. On y travaille.", "Chaque trajet nous en rapproche un peu. {D}, je veux dire. Pas la prochaine station.", "{D}. Quand tu l'auras, garde-moi une petite place. Près d'une prise."],
    vous: ["{D}. L'objectif est enregistré. Sans date, mais enregistré.", "Votre projet tient toujours. {D}. Je le garde dans les priorités longues."],
  },
  projet: {
    tu: ["{D}. Je n'ai pas oublié. On y travaille.", "Chaque trajet nous en rapproche un peu. {D}, je veux dire. Pas la prochaine station.", "Le jour où tu te décideras {a}, préviens-moi. J'aimerais voir ta tête."],
    vous: ["{D}. L'objectif est enregistré. Sans date, mais enregistré.", "Votre projet tient toujours. {D}. Je le garde dans les priorités longues."],
  },
  principe: {
    tu: ["{D}. C'est ta règle, et je la connais. Je n'essaierai pas de te faire changer d'avis.", "J'aime bien que tu aies une règle à toi. {D}. Ça me dit avec qui je vole.", "{D}. Beaucoup de gens n'ont aucune règle. Toi, tu en as une, et tu la tiens.", "Si un contrat t'oblige à choisir, je sais déjà ce que tu feras. {D}."],
    vous: ["{D}. Votre règle est connue, et respectée à ce bord.", "Vous avez un principe. {D}. C'est plus fiable qu'un règlement."],
  },
};
