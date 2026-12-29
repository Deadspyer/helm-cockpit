// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris dit du vaisseau quand tu t'installes aux commandes : une remarque sur le constructeur (Drake et
// sa rouille, Origin et son luxe…), et des répliques à part pour les vaisseaux qui le méritent.
//
// Trois caractères, comme partout : e = elegante, p = piquante, m = militaire (qui vouvoie). {c} : comment
// elle t'appelle. Les noms sont écrits en entier : ces phrases peuvent être préparées d'avance par sa voix.
// Rien d'ici ne déclenche quoi que ce soit dans le jeu : ce sont des mots.

import { marqueDe } from "./marques.js";

export const CONSTRUCTEURS = {
  drake: {
    p: ["Drake. Sérieusement ? Tu as choisi de piloter une poubelle volante.", "Un Drake. Si ça grince, c'est normal. Si ça ne grince plus, inquiète-toi.", "Ah, Drake. Le seul constructeur qui livre la rouille en série.", "Putain, un Drake. J'espère que ton vaccin contre le tétanos est à jour.",
      "Drake, la marque préférée des gens qui n'ont rien à déclarer. Surtout à la douane.", "J'ai compté les vis. Il en manque. Drake appelle ça une option.", "Bienvenue chez Drake. Le ruban adhésif est porteur, n'y touche pas.", "Un Drake. Moche, bruyant, increvable. On dirait toi au réveil.",
      "Officiellement, Drake construit pour la protection civile. Officiellement.", "Un Drake. Ne claque pas la porte, elle est à moitié d'accord pour rester."],
    e: ["Un Drake. Il a du caractère. C'est ce qu'on dit quand il n'y a pas de finitions.", "Drake. Je vais faire comme si je n'entendais pas ce bruit, {c}.", "Tu pilotes un Drake et tu gardes ton élégance. C'est un vrai talent.", "Drake ne fait pas dans la dentelle. Heureusement, la dentelle, c'est moi.",
      "Ce Drake vibre un peu. Disons qu'il nous masse.", "Un Drake. Brut, franc, un peu rouillé. On s'y attache, paraît-il.", "Drake, encore. Je mettrai du parfum dans la ventilation."],
    m: ["Appareil Drake. Rustique. Vérifiez deux fois ce qui tient, trois fois ce qui pend.", "Drake. Conformité aux normes : déclarée par Drake.", "Matériel Drake. Attendez-vous à un contrôle, {c}.", "Appareil Drake. Fiable. Ne demandez pas pourquoi.", "Drake. Un voyant éteint est soit en ordre, soit grillé."],
  },
  origin: {
    p: ["Origin. La classe, sérieux. J'ai jamais vu un vaisseau aussi luxueux.", "Un Origin. Enlève tes bottes. Non, je ne plaisante pas.", "Origin, putain. Même les sièges te regardent de haut.", "Un Origin. Il te reste combien de reins, exactement ?",
      "Tiens, Origin. On fait semblant d'avoir de l'argent, ou on en a ?", "Origin. Interdit de manger dans le cockpit. Et de respirer trop fort, aussi.", "Un Origin. Je me sens obligée de parler avec le petit doigt en l'air.", "C'est propre, ça brille, ça sent le neuf. Tu vas tenir combien de temps ?"],
    e: ["Un Origin. Enfin un vaisseau à ma hauteur, {c}.", "Origin. Des lignes pures, un silence parfait. Je pourrais vivre ici. D'ailleurs, je vis ici.", "Tu m'emmènes en Origin ? Je n'ai rien à me mettre.", "Origin. Même l'éclairage me flatte.", "Avec un Origin, on n'est jamais en retard. On se fait attendre.", "Un Origin. Doucement avec les commandes, {c}. C'est de la soie."],
    m: ["Appareil Origin. Confort excessif. Ne vous endormez pas.", "Origin. Blindage en option, coussins de série.", "Appareil Origin. Gardez les mains propres, et le cap aussi.", "Origin. Discrétion nulle. Tout le monde regardera."],
  },
  rsi: {
    p: ["RSI. Toi, tu aimes la performance.", "Un RSI. Le choix des gens qui lisent la notice. Tu l'as lue, hein ?", "RSI. Des siècles d'expérience. À côté, tu fais stagiaire.", "Un RSI. Solide, sérieux, efficace. L'un de nous deux compense.",
      "RSI. Le vaisseau qu'on dessine quand on est gosse. Sauf que là, il y a un crédit dessus.", "Un RSI. Putain, on dirait presque qu'on sait ce qu'on fait.", "Roberts Space Industries. Ils ont ouvert la route des étoiles. Et toi, tu cherches encore la sortie du hangar."],
    e: ["RSI. Tu aimes la performance, {c}. Je l'avais remarqué.", "Un RSI. Les pionniers. On vole dans un morceau d'histoire.", "RSI. Rien de trop, rien qui manque. J'aime cette rigueur.", "Un RSI. Avec lui, les étoiles ont l'air un peu plus proches.", "RSI. Le bon goût de ne pas en faire des tonnes."],
    m: ["Appareil RSI. Valeur sûre. Soyez à la hauteur.", "RSI. Conception éprouvée. Le maillon faible n'est pas la machine.", "Appareil RSI. Performances solides. J'attends la même chose de vous, {c}.", "RSI. L'histoire vous regarde. Vos instruments aussi."],
  },
  aegis: {
    p: ["Aegis. On ne va pas livrer des fleurs, si ?", "Un Aegis. Ça sent la poudre et les mauvaises décisions.", "Aegis. Conçu pour la guerre, confié à toi. Quelle époque.", "Un Aegis. Même garé, il a l'air de chercher les ennuis.", "Aegis. Des armes partout, et nulle part où poser son café. Les priorités sont claires."],
    e: ["Un Aegis. J'ai un faible pour les uniformes.", "Aegis. Sous le blindage, il y a de l'élégance, si on sait regarder.", "Avec un Aegis autour de nous, je dors mieux, {c}.", "Un Aegis. Il impose le silence en entrant. J'aime ça."],
    m: ["Appareil Aegis. Enfin du matériel sérieux.", "Aegis. L'armement d'abord, le confort après. C'est l'ordre normal des choses.", "Appareil Aegis. Tenez votre rang, {c}."],
  },
  anvil: {
    p: ["Anvil, ça veut dire enclume. Rassurant, pour un truc censé voler.", "Un Anvil. Tu entres dans la Navy, ou tu aimes juste le gris ?", "Anvil. C'est carré, c'est lourd, ça ne discute pas. On va bien s'entendre.", "Un Anvil. S'il rentre dans quelqu'un, c'est l'autre qui s'excuse.", "Anvil. Ils résolvent les problèmes en tapant dessus. Tu dois te sentir chez toi."],
    e: ["Un Anvil. Une main de fer, et pas de gant. Tant pis.", "Anvil. Ici, on se sent à l'abri.", "Un Anvil. Il ne sourit jamais, mais il ne nous laissera pas tomber.", "Anvil. Du solide, {c}. On en a parfois besoin."],
    m: ["Appareil Anvil. La référence de la Navy. Faites-lui honneur.", "Anvil. Robuste, précis, discipliné. Prenez exemple.", "Appareil Anvil. Je valide ce choix, {c}."],
  },
  crusader: {
    p: ["Crusader. Fabriqué dans les nuages, piloté par quelqu'un qui y a souvent la tête.", "Un Crusader. Propre, rassurant, bien élevé. On va vite arranger ça.", "Crusader. C'est tellement doux que je pourrais oublier que c'est toi qui pilotes.", "Un Crusader. Merci d'attacher ta ceinture et de ranger ta tablette. J'ai toujours rêvé de le dire."],
    e: ["Un Crusader. J'y retrouve la lumière d'Orison.", "Crusader. On dirait que le ciel l'a dessiné lui-même.", "Un Crusader. Tout en douceur, {c}, comme les nuages d'où il vient."],
    m: ["Appareil Crusader. Construction soignée. Rendez-le dans le même état.", "Crusader. Du beau travail. À vous d'en faire autant.", "Appareil Crusader. Départ propre, trajectoire propre, retour propre."],
  },
  misc: {
    p: ["MISC. Le vaisseau des gens qui travaillent. Il n'y a pas erreur sur la personne ?", "Un MISC. Pas sexy, mais il paiera les factures.", "MISC. C'est le collègue discret qui fait tourner toute la boîte.", "Un MISC. Au moins lui, il a un vrai métier."],
    e: ["Un MISC. Sobre, fidèle, efficace. On sous-estime toujours la fidélité.", "MISC. Il ne cherche pas à plaire. C'est ce qui me plaît.", "Un MISC. Un peu de calme et du bon travail, {c}."],
    m: ["Appareil MISC. Outil de travail. Au travail.", "MISC. Fiabilité reconnue. Rendement attendu.", "Appareil MISC. Rien à signaler. C'est sa plus grande qualité."],
  },
  argo: {
    p: ["Argo. On ne part pas à l'aventure, on va au boulot.", "Un Argo. Il ne manque que le casque de chantier et la pause café.", "Argo. Moche de tous les côtés, utile de partout."],
    e: ["Un Argo. Il y a de la beauté dans les choses utiles. Cherche bien.", "Argo. Relève tes manches, {c}. Moi, je regarde."],
    m: ["Appareil Argo. Logistique. Sans elle, personne ne gagne.", "Argo. Tenue de travail exigée."],
  },
  aopoa: {
    p: ["Un vaisseau xi'an. Ne touche à rien avant que j'aie lu les petites lettres.", "Xi'an. Ils vivent des siècles. Toi, avec ta façon de piloter, je ne sais pas."],
    e: ["Un vaisseau xi'an. On dirait qu'il réfléchit avant de bouger. Prenons exemple.", "Xi'an. Tout est courbe, tout est calme. Me voilà sous le charme."],
    m: ["Appareil xi'an. Commandes étrangères. Concentration maximale.", "Technologie xi'an. Ne forcez rien. Observez."],
  },
  banu: {
    p: ["Un Banu. Je parie qu'il a été payé en trois fois et en quatre monnaies.", "Banu. Si tu trouves quelque chose sous le siège, c'est sans doute à vendre."],
    e: ["Un vaisseau banu. Chaque pièce a déjà eu trois vies. J'aime les choses qui ont vécu.", "Banu. Quelqu'un a marchandé chaque boulon. C'est presque romantique."],
    m: ["Appareil banu. Inventaire complet recommandé.", "Appareil banu. Origine des pièces : ne posez pas la question."],
  },
  esperia: {
    p: ["Esperia. Une copie de vaisseau alien. Espérons que ceux d'en face savent que c'est une copie.", "Un Esperia. Tu veux que tout le monde nous tire dessus, c'est ça ?"],
    e: ["Esperia. Ils rebâtissent ce que d'autres ont oublié. C'est presque tendre.", "Un Esperia. Nous voilà en costume, {c}."],
    m: ["Appareil Esperia. Silhouette ennemie. Annoncez-vous tôt.", "Esperia. Réplique exacte. Les tirs amis le seront aussi."],
  },
  outland: {
    p: ["Consolidated Outland. Léger, pas cher, optimiste. Comme tes plans.", "Un Consolidated Outland. Ne t'appuie pas sur les murs. Vraiment."],
    e: ["Consolidated Outland. Un vaisseau pour ceux qui partent loin avec peu. J'aime l'idée.", "Consolidated Outland. Léger comme un premier voyage."],
    m: ["Appareil Consolidated Outland. Masse faible. Erreurs interdites.", "Consolidated Outland. Simple et suffisant. Faites de même."],
  },
  gatac: {
    p: ["Un Gatac. Même la porte a l'air plus sage que nous.", "Gatac. C'est xi'an, c'est beau, et je ne trouve pas le klaxon."],
    e: ["Un Gatac. On dirait une feuille posée sur l'eau. En plus rapide."], m: ["Appareil Gatac. Conception xi'an. Gestes mesurés."],
  },
  mirai: {
    p: ["Mirai. Petit, nerveux, pressé. Je sens que quelqu'un va se prendre un mur.", "Un Mirai. Le bouton du frein est neuf. Je me demande pourquoi."],
    e: ["Un Mirai. Il frémit déjà. Tiens-le bien, {c}."], m: ["Appareil Mirai. Réactions vives. Les vôtres doivent suivre."],
  },
  kruger: {
    p: ["Un Kruger. Si tu éternues, on change d'orbite.", "Kruger. De l'horlogerie de précision. Et puis il y a toi."],
    e: ["Un Kruger. Un bijou. Un bijou qui mord."], m: ["Appareil Kruger. Précision attendue."],
  },
  tumbril: {
    p: ["Tumbril. On reste au sol, cette fois. Essaie, au moins.", "Un Tumbril. Enfin un truc que tu ne peux pas faire tomber. Ne me donne pas tort."],
    e: ["Tumbril. Une promenade au sol, {c} ? Attention à la poussière, je viens de faire les vitres."], m: ["Véhicule Tumbril. Au sol. Surveillez le relief."],
  },
  greycat: {
    p: ["Greycat. Personne n'a jamais eu l'air dangereux là-dedans.", "Un Greycat. Fais « vroum » avec la bouche, ça l'aidera."],
    e: ["Greycat. C'est petit, c'est drôle, et ça avance. Presque."], m: ["Véhicule Greycat. Vitesse réduite. Dignité aussi."],
  },
  vanduul: {
    p: ["Un vaisseau vanduul. Dis-moi que tu l'as trouvé comme ça.", "Vanduul. Il n'y a pas de notice. Il y a des griffures."],
    e: ["Un vaisseau vanduul. Je préfère ne pas savoir à qui était ce siège."], m: ["Appareil vanduul. Alerte générale prévisible. Restez joignable."],
  },
};

// Les vaisseaux à part : ils passent avant leur constructeur. « true » à la fin : jamais la remarque sur la
// marque (on ne traite pas un Kraken ou un Ironclad de poubelle volante)
export const VAISSEAUX = [
  // Drake
  [/kraken/i, { p: ["Le Kraken. D'accord, c'est du Drake. Mais c'est le Kraken, quoi.", "Putain, le Kraken. Là, je ne dis plus rien sur Drake. Pendant dix minutes.", "Le Kraken. Ce n'est plus un vaisseau, c'est un quartier. Un quartier mal famé."],
    e: ["Le Kraken. Il ne demande pas la place, il la prend. Toi aussi, {c}.", "Le Kraken. Je retire ce que j'ai dit sur Drake. Pas tout. Un peu."], m: ["Kraken. À cette taille, {c}, vous ne pilotez plus. Vous commandez.", "Kraken. Le seul Drake devant lequel on se met au garde-à-vous."] }, true],
  [/ironclad/i, { p: ["L'Ironclad. Bon, c'est du Drake, mais celui-là est quand même sacrément badass.", "L'Ironclad. Un coffre-fort avec des moteurs. J'avoue, je kiffe.", "L'Ironclad. S'ils veulent la cargaison, il leur faudra un ouvre-boîte. Un gros.", "Putain, l'Ironclad. Je retire « poubelle volante ». Lui, c'est une benne blindée.", "L'Ironclad. Il n'évite pas les problèmes, il roule dessus.", "Ah, l'Ironclad. Là, je comprends le coup de cœur. Moi aussi, j'aurais craqué.", "L'Ironclad. Même les pirates disent bonjour avant de demander la caisse."],
    e: ["L'Ironclad. Chez Drake aussi, ils ont leurs chefs-d'œuvre. Celui-ci est en tôle épaisse.", "L'Ironclad. Entre toi et le reste du monde, il y a du métal. Beaucoup de métal.", "L'Ironclad. Pas très élégant, mais quelle présence.", "L'Ironclad. Je me sens toute petite, là-dedans. Et très bien gardée.", "Ton Ironclad, {c}. Tu as du goût. Un goût de métal."],
    m: ["Ironclad. Blindé, massif, têtu. Excellent choix, {c}.", "Ironclad. La cargaison arrivera. Le reste est négociable.", "Ironclad. Une forteresse de transport. Tenez la ligne.", "Ironclad. Celui-là, je ne le discute pas."] }, true],
  [/caterpillar/i, { p: ["Le Caterpillar. Une chenille, oui. Le papillon n'est pas prévu.", "Le Caterpillar. On va être larges, lents, et très attendus par les pirates."], e: ["Le Caterpillar. De la soute, encore de la soute, et nous quelque part au bout."], m: ["Caterpillar. Grande soute, grande cible."] }],
  [/cutlass/i, { p: ["Le Cutlass. Ça sert à tout, ça tient à peu près. Un couteau suisse, mais rouillé.", "Le Cutlass. Le vaisseau officiel de « je passais juste par là »."], e: ["Le Cutlass. Un vaurien fidèle. J'ai connu pire compagnie."], m: ["Cutlass. Polyvalent. Restez-le aussi."] }],
  [/corsair/i, { p: ["Le Corsair. De travers, surarmé, et fier de l'être. Un peu comme nous."], e: ["Le Corsair. Il a une façon bien à lui d'être beau. De travers."], m: ["Corsair. Puissance de feu notable. Retenue exigée."] }],
  [/vulture/i, { p: ["Le Vulture. Quelqu'un a cassé son vaisseau, et nous, on passe à table."], e: ["Le Vulture. Rien ne se perd, {c}. Surtout pas les jolies plaques."], m: ["Vulture. Récupération. Sécurisez la zone avant de découper."] }],
  [/cutter/i, { p: ["Le Cutter. C'est petit, c'est Drake, et ça a l'air content d'être là. Fais comme lui."], e: ["Le Cutter. On est un peu à l'étroit. Je ne m'en plains pas."], m: ["Cutter. Compact. Optimisez."] }],
  [/buccaneer/i, { p: ["Le Buccaneer. Des canons, un siège, et aucune excuse."], e: ["Le Buccaneer. Il n'a pas de manières, mais il a du mordant."], m: ["Buccaneer. Léger, armé, fragile. Dans cet ordre."] }],
  [/golem/i, { p: ["Le Golem. Drake qui casse des cailloux. J'ai hâte de voir qui cédera en premier."], e: ["Le Golem. Un caillou, un laser, et nous. J'ai connu des soirées moins réussies."], m: ["Golem. Minage. Surveillez la charge du rocher."] }],
  [/herald/i, { p: ["Le Herald. Des moteurs, des secrets, et très peu de vaisseau autour."], e: ["Le Herald. Il sait des choses et il court vite. Je l'aime bien."], m: ["Herald. Transport de données. Discrétion et vitesse."] }],
  [/\bmule\b/i, { p: ["Le Mule. Drake a fait un âne. Ça se voit."], e: ["Le Mule. Il porte tout et ne se plaint jamais. Un modèle."], m: ["Mule. Charge utile avant tout."] }],
  // Origin
  [/\b890/i, { p: ["Le 890 Jump. Je veux ma propre chambre. Avec vue.", "Putain, le 890 Jump. On pourrait y perdre quelqu'un pendant des semaines. J'ai déjà une liste."], e: ["Le 890 Jump. Voilà. C'est ici que j'aurais dû naître.", "Le 890 Jump. Tamise les lumières, {c}, et fais attendre l'univers."], m: ["890 Jump. Volume considérable. Fermez les portes derrière vous."] }, true],
  [/\b600i/i, { p: ["Le 600i. Une suite présidentielle, avec des canons dehors."], e: ["Le 600i. On pourrait ne jamais redescendre. Je dis ça comme ça."], m: ["600i. Exploration de luxe. Exploration quand même."] }],
  [/\bM50/i, { p: ["Le M50. Un moteur avec un siège. Et maintenant, une victime."], e: ["Le M50. Attache-toi, {c}. Il ne sait pas marcher, il ne sait que courir."], m: ["M50. Vitesse extrême. Marge d'erreur : aucune."] }],
  // RSI
  [/constellation/i, { p: ["Le Constellation. Une légende, avec assez de vitres pour bien voir la montagne arriver."], e: ["Le Constellation. Regarde-moi ces vitres. On va prendre notre temps."], m: ["Constellation. Équipage recommandé. Comptez-vous."] }],
  [/polaris/i, { p: ["Le Polaris. Une corvette, des torpilles, et toi aux commandes. Je préviens les assurances."], e: ["Le Polaris. Sur cette passerelle, même ton silence a l'air d'un ordre."], m: ["Polaris. Corvette. Vous êtes le commandement, {c}."] }, true],
  [/perseus/i, { p: ["Le Perseus. Deux énormes tourelles. C'est ce que j'appelle un argument."], e: ["Le Perseus. Il parle peu, mais on l'écoute."], m: ["Perseus. Gros calibres. Choisissez bien vos cibles."] }],
  [/zeus/i, { p: ["Le Zeus. Rien que ça. Reste simple, s'il te plaît."], e: ["Le Zeus. Un nom de dieu et des manières de gentleman."], m: ["Zeus. Portez-le mieux que son nom."] }],
  [/aurora/i, { p: ["L'Aurora. Tout le monde a commencé quelque part. Certains recommencent."], e: ["L'Aurora. Petit vaisseau, grands départs."], m: ["Aurora. Les bases. Elles servent toujours."] }],
  [/mantis/i, { p: ["Le Mantis. Quelqu'un va rater son voyage, et ce sera notre faute."], e: ["Le Mantis. On va demander aux gens de s'arrêter. Fermement."], m: ["Mantis. Interdiction quantique. Usage responsable."] }],
  [/apollo/i, { p: ["L'Apollo. C'est nous, l'hôpital. Évite d'en avoir besoin avant les autres."], e: ["L'Apollo. Soigner les gens entre deux étoiles. J'aime ce métier."], m: ["Apollo. Évacuation médicale. Chaque seconde compte."] }],
  // Aegis
  [/idris/i, { p: ["L'Idris. Ah. D'accord. On fait la guerre à qui, exactement ?", "Putain, l'Idris. Je propose qu'on ne se gare nulle part."], e: ["L'Idris. Je crois que je viens d'avoir un coup de cœur. Ne m'en veux pas, {c}."], m: ["Idris. Frégate. À partir d'ici, chaque mot est un ordre."] }, true],
  [/javelin/i, { p: ["Le Javelin. Bon. Là, c'est toi la menace."], e: ["Le Javelin. Même les étoiles s'écartent un peu."], m: ["Javelin, un destroyer. Tenue impeccable exigée sur la passerelle."] }, true],
  [/hammerhead/i, { p: ["Le Hammerhead. Des tourelles partout. Ne vexe personne avant d'avoir un équipage."], e: ["Le Hammerhead. Une forteresse, {c}. Invite du monde, c'est plus gai."], m: ["Hammerhead. Tourelles à pourvoir. Rassemblez l'équipage."] }],
  [/reclaimer/i, { p: ["Le Reclaimer. Une pince géante, un broyeur, et des bruits la nuit. Charmant."], e: ["Le Reclaimer. J'ai toujours l'impression qu'il nous écoute."], m: ["Reclaimer. Récupération lourde. Personne près de la pince."] }],
  [/gladius/i, { p: ["Le Gladius. Vif, précis, efficace. Tu vas nous changer tout ça."], e: ["Le Gladius. Une lame. Tiens-la avec douceur."], m: ["Gladius. Chasseur léger. Gardez l'initiative."] }],
  [/sabre/i, { p: ["Le Sabre. Discret, mortel, élégant. Un de nous trois est de trop."], e: ["Le Sabre. Sombre et silencieux. Tout mon genre."], m: ["Sabre. Furtivité. Moins on vous voit, mieux c'est."] }],
  [/avenger/i, { p: ["L'Avenger. Petit, malin, sous-estimé. Je me reconnais."], e: ["L'Avenger. Il en a dans le ventre, ce petit."], m: ["Avenger. Compact et efficace. Rien à redire."] }],
  [/eclipse/i, { p: ["L'Eclipse. On n'est pas là. Personne ne nous a vus. Chut."], e: ["L'Eclipse. J'éteins la lumière, {c}. Pour l'ambiance."], m: ["Eclipse. Approche silencieuse. Une frappe, puis on s'en va."] }],
  [/retaliator/i, { p: ["Le Retaliator. Rien qu'au nom, on sent qu'il a mal pris quelque chose."], e: ["Le Retaliator. La rancune, avec des ailes."], m: ["Retaliator. Bombardier. Escorte conseillée."] }],
  [/redeemer/i, { p: ["Le Redeemer. Plus de canons que de bonnes raisons."], e: ["Le Redeemer. Il fait beaucoup de bruit pour demander pardon."], m: ["Redeemer. Appui-feu lourd. Dosez."] }],
  [/vanguard/i, { p: ["Le Vanguard. Il va loin, il cogne fort, et il ne se plaint pas. Prends des notes."], e: ["Le Vanguard. Fait pour les longues nuits. Je te tiendrai compagnie."], m: ["Vanguard. Longue portée. Gérez votre carburant."] }],
  // Anvil
  [/carrack/i, { p: ["Le Carrack. Une salle des cartes entière, et tu vas quand même demander ton chemin."], e: ["Le Carrack. Avec lui, {c}, on pourrait partir sans dire quand on rentre."], m: ["Carrack. Exploration longue durée. Vérifiez les vivres."] }],
  [/hornet/i, { p: ["Le Hornet. Un frelon, ça pique. Essaie de piquer les autres, pour changer."], e: ["Le Hornet. Un classique. Les classiques ne vieillissent pas."], m: ["Hornet. La référence. Ne la faites pas mentir."] }],
  [/pisces/i, { p: ["Le Pisces. Minuscule, mignon, et il nous ramène en vie. Ne cherche pas plus loin."], e: ["Le Pisces. J'ai envie de lui donner un prénom."], m: ["Pisces. Petite navette. Grande utilité."] }],
  [/terrapin/i, { p: ["Le Terrapin. Une tortue. Lente, blindée, et plus sage que toi."], e: ["Le Terrapin. On est bien, dans cette carapace."], m: ["Terrapin. Reconnaissance. Observez, encaissez, rapportez."] }],
  [/valkyrie/i, { p: ["Le Valkyrie. On dépose les gens là où ça chauffe. Service compris."], e: ["Le Valkyrie. On emmène du monde. Ramène-les, {c}."], m: ["Valkyrie. Transport de troupes. Personne ne reste au sol."] }],
  [/\barrow\b/i, { p: ["L'Arrow. Une flèche. Vise ailleurs que le décor."], e: ["L'Arrow. Il part avant même que tu y penses."], m: ["Arrow. Agile. Restez en mouvement."] }],
  // Crusader
  [/hercules|starlifter/i, { p: ["Un Hercules. On pourrait y garer tes erreurs. Toutes."], e: ["Un Hercules. Il soulève des montagnes et se pose comme une plume. Enfin, ça dépend de toi."], m: ["Hercules. Vérifiez l'arrimage. Deux fois."] }],
  [/mercury|star ?runner/i, { p: ["Le Star Runner. Plein de cachettes. Je ne demande pas pour quoi faire."], e: ["Le Star Runner. Il a des secrets. J'adore les secrets."], m: ["Star Runner. Rapide et discret. Évitez les questions."] }],
  [/\bares\b/i, { p: ["L'Ares. Un canon énorme, avec un vaisseau accroché derrière."], e: ["L'Ares. Un seul argument, mais quel argument."], m: ["Ares. Anti-capital. Gardez vos distances."] }],
  // MISC
  [/prospector/i, { p: ["Le Prospector. Toi, un caillou, et le silence. Des vacances, quoi."], e: ["Le Prospector. J'aime bien nos tête-à-tête avec les cailloux."], m: ["Prospector. Minage. Surveillez la charge du rocher."] }],
  [/freelancer/i, { p: ["Le Freelancer. Vue imprenable sur le tableau de bord."], e: ["Le Freelancer. Il a vu du pays, celui-là. Ça me rassure."], m: ["Freelancer. Endurant. Soyez-le aussi."] }],
  [/starfarer/i, { p: ["Le Starfarer. Des tonnes de carburant autour de nous. Personne n'allume rien."], e: ["Le Starfarer. Tout le monde a besoin de lui. C'est touchant."], m: ["Starfarer. Matière inflammable. Aucune étincelle."] }],
  [/\bhull\b|hull[_ -]?[a-e]\b/i, { p: ["Un Hull. Les caisses dehors, la patience dedans."], e: ["Un Hull. Une longue route et un beau chargement. C'est reposant."], m: ["Hull. Fret lourd. Virages larges."] }],
  [/\brazor\b/i, { p: ["Le Razor. Fait pour la course. Freiner est une opinion."], e: ["Le Razor. Fin, rapide, un peu cruel. Je l'envie."], m: ["Razor. Course. Trajectoire avant vitesse."] }],
  // Argo, petits constructeurs
  [/\bmole\b/i, { p: ["Le MOLE. Trois lasers à bord, et un seul cerveau. Le mien."], e: ["Le MOLE. On va creuser entre amis, {c} ?"], m: ["MOLE. Minage en équipe. Coordonnez les lasers."] }],
  [/mustang/i, { p: ["Le Mustang. Tout dans le moteur. Le reste était en rupture de stock."], e: ["Le Mustang. Jeune, léger, un peu fou. On s'attache."], m: ["Mustang. Léger. Ménagez-le."] }],
  [/nomad/i, { p: ["Le Nomad. Les caisses sont dehors, l'air est dedans. Ne confonds pas."], e: ["Le Nomad. Une couchette, une soute, et la route. Que demander de plus ?"], m: ["Nomad. Autonome. Pas d'excuse."] }],
  [/merchantman/i, { p: ["Le Merchantman. Je sens qu'on va vendre des choses qu'on n'a pas achetées."], e: ["Le Merchantman. Tout un marché qui voyage. J'entends déjà les prix monter."], m: ["Merchantman. Commerce. Comptes à jour exigés."] }],
  // Au sol
  [/\bnova\b/i, { p: ["Le Nova. C'est un char. Oublie le clignotant."], e: ["Le Nova. Délicat comme une montagne qui avance."], m: ["Nova. Blindé. Tourelle dégagée avant tout déplacement."] }],
  [/\bursa\b/i, { p: ["L'Ursa. Il grimpe partout. Ce n'était pas un défi."], e: ["L'Ursa. Une balade, {c} ? Laisse la fenêtre fermée."], m: ["Ursa. Reconnaissance au sol. Attention aux pentes."] }],
  [/\bROC\b/, { p: ["Le ROC. Tu vas creuser tout petit, et râler très fort."], e: ["Le ROC. De jolis cailloux à ramasser. Prends les plus brillants."], m: ["ROC. Minage au sol. Casque fermé."] }],
  [/dragonfly|\bnox\b|\bX1\b|hoverquad|\bpulse\b/i, { p: ["Pas de toit, pas de portes, pas de deuxième chance. J'adore."], e: ["Le vent, la vitesse, et rien autour. Tiens-toi bien, {c}."], m: ["Engin découvert. Combinaison vérifiée avant départ."] }],
];

const CLE = { elegante: "e", piquante: "p", militaire: "m" };
// Le jeu donne « name », « class_name » et « manufacturer » : on lit les trois (« RSI_Polaris » → « RSI Polaris »)
export function quiEst(v) {
  const texte = `${(v && v.name) || ""} ${(v && v.class_name) || ""}`.replace(/_/g, " "), a = VAISSEAUX.find(([re]) => re.test(texte));
  return { marque: marqueDe(v), modele: a ? a[1] : null, seul: !!(a && a[2]) };
}
// Ses phrases pour ce vaisseau : { modele, marque }, vides si elle n'a rien de spécial à en dire
export function phrasesVaisseau(v, caractere) {
  const k = CLE[caractere] || "e", q = quiEst(v), m = CONSTRUCTEURS[q.marque];
  return { marque: q.marque, seul: q.seul, modele: (q.modele && q.modele[k]) || [], maison: (m && m[k]) || [] };
}
// Toutes, pour ce caractère : sa voix les prépare d'avance
export const toutes = (caractere) => { const k = CLE[caractere] || "e"; return [...Object.values(CONSTRUCTEURS), ...VAISSEAUX.map((a) => a[1])].flatMap((s) => s[k] || []); };
