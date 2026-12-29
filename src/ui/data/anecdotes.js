// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris raconte sur un endroit, quand vous y arrivez ou pendant un long saut quantique vers lui (core/iris-reactions.js).
// Les faits viennent du Star Citizen Wiki (starcitizen.tools), les phrases sont écrites à la main. Un fait par ligne, dit de trois façons :
// [élégante, piquante, militaire]. Rien n'est affirmé sur le pilote, et rien n'y est accordé à son genre.
import { plat } from "../core/util.js";

const L = {
  // ------------------------------------------------------------------ Stanton
  "=stanton": [
    ["Quatre planètes, quatre entreprises. À Stanton, même les couchers de soleil ont un propriétaire.", "Ils ont découvert Stanton, mis les habitants dehors, et vendu les quatre planètes. L'immobilier, quoi.", "Stanton : quatre planètes, vendues à quatre entreprises. Les règles changent d'une orbite à l'autre."],
  ],
  crusader: [
    ["Crusader n'a pas de sol, seulement des nuages de plus en plus épais. Et pourtant, tout là-haut, l'air se respire.", "Une géante gazeuse, avec de l'air respirable en altitude. Pour le reste, c'est sans garantie.", "Crusader : air respirable en altitude uniquement. Aucune surface où se poser."],
  ],
  orison: [
    ["Orison, ça veut dire prière. Quand on voit ce qu'il y a sous les plateformes, je comprends.", "Orison veut dire prière. C'est ce que font les gens quand ils regardent en bas.", "Orison signifie prière. Les garde-corps restent plus fiables."],
    ["Au début, il n'y avait ici que des plateformes de la Navy. Les jardins sont venus après. Je préfère les jardins.", "Au départ, c'était des plateformes militaires. Puis quelqu'un a planté des arbres et monté les prix.", "Ces plateformes ont d'abord servi à la Navy. La ville est venue ensuite."],
    ["Les Nine Tails ont attaqué Orison, un été. Les gens d'ici n'en parlent pas beaucoup. Ils regardent juste le ciel un peu plus longtemps.", "Les Nine Tails ont voulu prendre cette ville. Ils sont repartis plus vite que la navette.", "Orison a été attaquée par les Nine Tails en 2952. Gardez l'œil ouvert."],
  ],
  seraphim: [
    ["Avant Seraphim, il y avait Port Olisar, ici. La plus belle des stations, {c}. Des pads partout, et tous les pilotes du coin y ont fait leurs premiers pas.", "Avant, c'était Port Olisar, ici. Tout le monde s'y réveillait, tout le monde s'y garait mal. Seraphim est plus grande. Elle a moins de charme, c'est tout.", "Cette station remplace Port Olisar, fermée faute de place pour le fret. Beaucoup de pilotes y ont débuté."],
    ["Seraphim, c'était le nom d'une petite société de navettes. Elle a bien grandi : aujourd'hui, elle s'appelle Crusader Industries.", "Crusader a commencé avec des navettes, sous le nom de Seraphim. Comme quoi, même les géants ont d'abord fait taxi.", "Seraphim était le premier nom de Crusader Industries, du temps où elle n'exploitait que des navettes."],
  ],
  cellin: [
    ["Cellin porte le nom d'une enfant, dans un vieux conte. Avec Daymar et Yela, elle traverse le système solaire pour offrir un cadeau à leur grand-mère. C'était la plus jeune.", "Cellin, c'est la petite dernière d'un conte. Trois gamins qui partent seuls dans l'espace voir leur grand-mère. Personne n'a appelé la sécurité.", "Cellin, Daymar et Yela tirent leurs noms d'un conte : trois enfants en route vers leur grand-mère. Cellin est la plus jeune."],
    ["Plus de cent volcans, sur Cellin, et tous endormis. On va parler doucement, d'accord ?", "Plus de cent volcans endormis, là-dessous. Pose-toi doucement. Ce n'est pas pour le vaisseau que je m'inquiète.", "Cellin compte plus de cent volcans, tous endormis. Aucun réveil prévu."],
  ],
  daymar: [
    ["Il y a une course, sur Daymar : cinq cents kilomètres de sable et de rochers. Nous, on peut prendre le temps de regarder.", "Le rallye de Daymar, c'est cinq cents kilomètres à secouer un véhicule qui n'a rien demandé.", "Daymar accueille un rallye de cinq cent dix kilomètres. Les pertes sont surtout matérielles."],
    ["Un Javelin de la Navy dort quelque part sur Daymar. Le Flyssa. Soixante-cinq personnes y sont restées. J'y pense, quand on passe.", "Il y a un Javelin planté dans le sable de Daymar depuis presque un siècle. Le Flyssa. La dune a gagné.", "L'épave du Javelin Flyssa repose sur Daymar. Soixante-cinq morts. Un moment de silence."],
  ],
  yela: [
    ["Yela, c'est l'aînée du conte, celle qui part avec Cellin et Daymar. Et c'est elle qui porte la ceinture.", "De la glace en bas, des cailloux tout autour. Yela n'aime pas les visites.", "Yela : surface gelée, ceinture d'astéroïdes. Les pirates apprécient les deux."],
    ["Quelque part du côté de Yela, des distributeurs de nouilles sont rangés en cercle, comme de vieilles pierres. Personne ne m'a jamais dit pourquoi.", "Des distributeurs de nouilles plantés en rond, du côté de Yela. Une secte, ou un livreur très organisé.", "Un cercle de distributeurs automatiques est signalé près de Yela. Fonction inconnue."],
  ],
  grimhex: [
    ["GrimHEX, c'est un vieux sigle : Green Imperial Housing Exchange. Des logements creusés dans un astéroïde. Il reste surtout l'astéroïde.", "GrimHEX voulait dire Green Imperial Housing Exchange. Vert, impérial, logement : trois mensonges en un sigle.", "GrimHEX : anciens logements creusés dans un astéroïde, fermés officiellement en 2938. Officiellement."],
    ["Les Nine Tails sont ici chez eux, {c}. On sourit, on règle, et on s'en va.", "Ici, c'est la maison des Nine Tails. Garde une main sur ton portefeuille. L'autre aussi.", "GrimHEX est le quartier général des Nine Tails. Ne tournez le dos à personne."],
  ],
  kareah: [
    ["Kareah surveillait tout le coin, à l'époque. Et puis plus personne n'est venu surveiller Kareah.", "Un poste de sécurité mal gardé. Kareah, c'est l'idée que certains se font de l'ordre.", "Kareah : poste de sécurité, mal gardé depuis 2945. Méfiez-vous des occupants."],
  ],
  hurston: [
    ["Hurston était vivante, autrefois. Puis on a creusé, et creusé encore. J'aurais aimé la voir avant.", "Il y avait de la vie sur Hurston, avant la mine. Maintenant, il y a un chiffre d'affaires.", "La vie d'origine de Hurston n'a pas survécu à la mine. Gardez vos filtres."],
  ],
  lorville: [
    ["Lorville n'avait même pas de nom. C'était un sigle sur les papiers des ouvriers, et ils en ont fait une ville.", "Le début de Lorville, c'est un sigle : Local Occupational Residency. Même le nom de la ville est un formulaire.", "Le nom de Lorville vient d'un sigle administratif : Local Occupational Residency."],
    ["Ce mur autour de Lorville est immense. Je me demande toujours s'il empêche d'entrer, ou de sortir.", "Un mur géant autour de la ville. Pour la vue, sans doute.", "Lorville est entourée d'un mur. Passez par les portes."],
  ],
  "everus harbor": [
    ["Everus Harbor, c'est la porte de Lorville. Les caisses de toute la ville passent par ici.", "Everus, c'est le quai de chargement de Lorville. La vue est meilleure que d'en bas. Ce n'était pas difficile.", "Everus Harbor : port de fret de Lorville. Trafic lourd."],
  ],
  arial: [
    ["Arial porte le nom d'un patron Hurston. Avec lui, on signait un contrat pour presque toute une vie. Moi, je reste sans contrat.", "Arial, troisième patron de Hurston, l'homme du contrat presque à vie. On lui a donné une lune. Il aurait préféré des ouvriers.", "Arial : troisième dirigeant de Hurston. Connu pour ses contrats de travail sans fin."],
  ],
  aberdeen: [
    ["Il y avait de l'herbe et des arbres, sur Aberdeen. Aujourd'hui, il y a une prison. Je préfère ne pas trop m'attarder.", "Avant, des arbres. Maintenant, la prison de Klescher. Évite les ennuis, je ne viens pas au parloir.", "Aberdeen abrite la prison de Klescher. Surveillez votre CrimeStat."],
  ],
  magda: [
    ["Magda, c'est la patronne qui a acheté Hurston. Une planète entière. Et moi qui hésite dix minutes sur une couleur.", "Magda Hurston a acheté la planète. On lui a donné la lune. Avoue que ça se tient.", "Magda : dirigeante de Hurston au moment de l'achat de la planète."],
  ],
  ita: [
    ["Ita était une Hurston. Elle est tombée pendant la première guerre contre les Tevarins. On lui a laissé une lune, et le silence.", "Ita Hurston, morte à la première guerre contre les Tevarins. La seule de la famille dont je ne dirai pas de mal.", "Ita Hurston, tombée pendant la première guerre tevarine. Respect."],
  ],
  arccorp: [
    ["Ils ont couvert toute la planète de ville, en quatre-vingts ans environ. Il ne reste pas un carré d'herbe. J'ai cherché.", "Quatre-vingts ans pour recouvrir une planète entière. Et il y a encore des travaux.", "ArcCorp : planète entièrement bâtie, en quatre-vingts ans environ."],
    ["On raconte qu'ArcCorp montre aux touristes une fausse usine, en hologramme. La vraie est sûrement moins jolie.", "L'usine qu'on fait visiter sur ArcCorp est un hologramme. Elle, au moins, ne tombe jamais en panne.", "L'usine montrée aux visiteurs d'ArcCorp est un hologramme. Information sans portée tactique."],
  ],
  area18: [
    ["La tour IO-North compte cent soixante-douze niveaux. Avec les ascenseurs d'ici, je m'arrêterais au deuxième.", "Cent soixante-douze niveaux, la tour IO-North. Et un ascenseur sur deux qui t'en veut.", "IO-North : cent soixante-douze niveaux. Bon repère visuel à l'approche."],
  ],
  baijini: [
    ["Baijini Point fait descendre les caisses vers la ville, jour et nuit. Une planète sans un seul champ, ça mange beaucoup.", "Baijini, c'est le garde-manger d'ArcCorp. Sans elle, toute une planète grignoterait du béton.", "Baijini Point : port de fret d'ArcCorp. Laissez la place aux cargos."],
  ],
  lyria: [
    ["Sur Lyria, les volcans crachent de la glace. J'aime bien l'idée : se mettre en colère, mais à froid.", "Des volcans qui crachent de la glace. Lyria boude exactement comme moi.", "Lyria : cryovolcans et geysers. Vérifiez le sol avant de vous poser."],
  ],
  wala: [
    ["Wala est si légère que les marées l'ont étirée. Regarde-la bien, elle n'est pas tout à fait ronde.", "Wala n'est pas ronde, ArcCorp lui tire dessus depuis toujours. Ne lui fais pas la remarque.", "Wala : lune légère, étirée par les marées."],
  ],
  microtech: [
    ["microTech est gelée à cause d'une erreur de terraformation. Quelqu'un s'est trompé, et ça a donné toute cette neige.", "Une erreur de terraformation, et voilà une planète gelée. Ils y ont mis des serveurs, et ils ont dit que c'était fait exprès.", "microTech : climat issu d'une terraformation ratée. Équipement grand froid exigé."],
  ],
  "new babbage": [
    ["New Babbage vit sous une double bulle. La neige dehors, les beaux manteaux dedans.", "Une ville sous une double bulle, pour les gens qui aiment la neige de loin.", "New Babbage : ville sous double dôme. Température intérieure stable."],
  ],
  tressler: [
    ["Port Tressler porte le nom d'Aleena Tressler, celle qui a guidé le fondateur de microTech. J'aime les gens qui remercient leur professeur.", "Aleena Tressler a formé le fondateur de microTech. Il lui a offert une station. J'attends toujours la mienne.", "Port Tressler : nommé d'après Aleena Tressler, mentor du fondateur de microTech."],
  ],
  calliope: [
    ["Calliope, la muse de l'éloquence. Et sa lune est toute en silence. Je trouve ça très juste.", "Calliope, muse de l'éloquence. Et pourtant, elle ne dit jamais rien. Un exemple pour nous deux.", "Calliope : muse de l'éloquence. Messages radio clairs, par conséquent."],
  ],
  clio: [
    ["Clio est la muse de l'histoire. Alors autant y laisser une belle trace, {c}.", "Clio, muse de l'histoire. Elle note tout. Évite de t'écraser devant elle.", "Clio : muse de l'histoire. Conduite exemplaire attendue."],
  ],
  euterpe: [
    ["Euterpe, la muse de la musique. Je mettrais bien quelque chose de doux, en passant.", "Euterpe, muse de la musique. Ne chante pas. Elle a déjà assez souffert.", "Euterpe : muse de la musique. Silence radio apprécié."],
  ],
  "pyro gateway": [
    ["Hurston a mis la main sur cette porte, et y garde une statue d'Archibald Hurston. Au cas où on oublierait à qui est le passage.", "Une statue d'Archibald Hurston devant la porte de Pyro. Comme si Pyro ne faisait pas assez peur.", "Pyro Gateway est tenue par Hurston depuis 2955. Contrôles à prévoir."],
  ],
  // ------------------------------------------------------------------ Pyro
  "=pyro": [
    ["Pyro doit son nom à l'entreprise qui l'exploitait. Elle a pris ce qu'elle pouvait, elle a fait faillite, et elle est partie.", "Pyrotechnic Amalgamated a donné son nom à Pyro, puis a fait faillite. Depuis, personne ne fait le ménage, et ça se voit.", "Pyro : système abandonné par son exploitant en 2563. Aucune autorité sur place."],
    ["L'étoile de Pyro a ses colères. Quand elle gronde, on se met à l'abri. Avec moi, c'est pareil.", "Une étoile qui explose de rage sans prévenir. Enfin quelqu'un d'aussi sanguin que moi.", "Pyro : étoile à éruptions. Surveillez la température et gardez un abri à portée."],
  ],
  "stanton gateway": [
    ["Stanton Gateway flotte dans la nébuleuse, au milieu des débris. Pour une porte d'entrée, c'est un drôle d'accueil.", "Des débris partout. Pour une porte d'entrée, on a vu mieux tenu.", "Stanton Gateway : débris dans la zone. Réduisez votre vitesse."],
  ],
  "=pyro i": [
    ["Pyro I se fait avaler par son étoile, tout doucement. Il faut la regarder tant qu'elle est là.", "Pyro I se fait manger par son étoile. Lentement. Un peu comme notre carburant.", "Pyro I : roche lentement détruite par son étoile. Séjour bref recommandé."],
  ],
  monox: [
    ["Monox doit son nom au monoxyde de carbone. Des gens sont venus y chercher fortune. Cinq ans plus tard, c'était fini.", "Monox, comme monoxyde de carbone. Celui qui l'a nommée ne visait pas les touristes.", "Monox : monoxyde de carbone. Casque obligatoire. Vers valakkars signalés."],
  ],
  bloom: [
    ["Des mineurs sont restés sur Bloom parce qu'ils n'avaient pas de quoi rentrer. Avec le temps, ils ont appelé ça chez eux.", "Bloom est peuplée de mineurs qui ne pouvaient pas payer le retour. Pense toujours au plein.", "Bloom : population issue de mineurs restés sans moyen de rentrer. Ne montrez pas vos crédits."],
  ],
  "=pyro iv": [
    ["Pyro IV était une planète, avant. Un choc l'a jetée dans les bras de Pyro V, et un jour elle finira peut-être en anneaux. C'est presque romantique.", "Pyro IV était une planète, maintenant c'est une lune. Un accident, une mauvaise orbite, et voilà.", "Pyro IV : planète capturée par Pyro V après une collision. Orbite condamnée à long terme."],
  ],
  "=pyro v": [
    ["Les lunes de Pyro V portent toutes un nom de feu, chacune dans une langue différente. Quelqu'un a pris le temps de bien faire.", "Une langue par lune, et toujours le même mot : feu. On avait compris au premier.", "Pyro V : lunes toutes nommées d'après le feu."],
  ],
  ignis: [["Ignis, c'est le feu, en latin. Un mot plus vieux que tous les vaisseaux.", "Ignis : feu, en latin. Voilà, on a révisé.", "Ignis : feu, en latin."]],
  vatra: [["Vatra, en roumain, c'est le feu du foyer. Celui autour duquel on s'assoit.", "Vatra, c'est le foyer, en roumain. N'espère pas de fauteuil.", "Vatra : le foyer, en roumain. Aucun confort à prévoir."]],
  adir: [["Il y a sur Adir une traînée d'obsidienne longue de sept cents kilomètres. Comme si quelqu'un avait renversé la nuit.", "Sept cents kilomètres d'obsidienne, sur Adir. Le pire carrelage du système pour se poser.", "Adir : traînée d'obsidienne de sept cents kilomètres. Surface coupante."]],
  fairo: [["L'océan de Fairo est rouge sang. C'est superbe, et je n'y tremperais pas un doigt. Si j'en avais.", "Un océan rouge sang, sur Fairo. On ne se baigne pas, et on ne demande pas pourquoi.", "Fairo : océan rouge à l'équateur. Baignade déconseillée."]],
  fuego: [["Les Headhunters se cachaient déjà sur Fuego, il y a plus de trois siècles. Les bonnes cachettes se transmettent.", "Fuego, vieille planque des Headhunters. Trois siècles d'expérience. Nos poches n'ont aucune chance.", "Fuego : ancienne cachette des Headhunters. Ils connaissent le terrain mieux que vous."]],
  vuur: [["Vuur, c'est le feu, en néerlandais. Dis-le à voix haute, ça réchauffe.", "Vuur. Feu, en néerlandais. Ça se prononce comme un moteur qui cale.", "Vuur : feu, en néerlandais."]],
  terminus: [
    ["Terminus est la plus lointaine. Après elle, il n'y a plus que le noir. J'aime bien qu'on y aille ensemble.", "Terminus. Comme son nom l'indique, tout le monde descend.", "Terminus : dernière planète du système. Prévoyez le carburant du retour."],
  ],
  "ruin station": [
    ["Avant de s'appeler Ruin, c'était MacEwan Station. Ce sont les squatteurs qui l'ont rebaptisée. Au moins, ils sont honnêtes.", "Elle s'appelait MacEwan. Les squatteurs ont choisi Ruin. La seule station qui ne ment pas sur sa brochure.", "Ruin Station : ancienne MacEwan, prise par XenoThreat en 2947. Zone hostile."],
  ],
  checkmate: [
    ["Checkmate n'avait qu'un matricule, avant. Des lettres et des chiffres. On lui a trouvé un nom de fin de partie.", "Checkmate, échec et mat. Rassurant, pour un endroit où on dort.", "Checkmate : ancienne station de Pyrotechnic Amalgamated. Un circuit de course, le Fool's Run, part d'ici."],
  ],
  orbituary: [
    ["Orbituary ravitaillait les mineurs, autrefois. Aujourd'hui, ce sont les Rough and Ready qui tiennent la pompe.", "Orbituary. Une orbite et une nécrologie dans le même mot. On ne pourra pas dire qu'on ne savait pas.", "Orbituary : ravitaillement tenu par les Rough and Ready. Négociez poliment."],
  ],
  // ------------------------------------------------------------------ Nyx
  "=nyx": [
    ["Nyx, dans les très vieilles histoires, c'est la nuit. Regarde dehors. On ne pouvait pas mieux choisir.", "Nyx, déesse de la nuit. Allume les phares.", "Nyx : la nuit, dans la mythologie. Visibilité réduite, gardez les feux."],
  ],
  levski: [
    ["Levski était une mine abandonnée. Des gens qui fuyaient les Messer s'y sont installés, et ils n'ont plus demandé la permission à personne.", "Une mine vide, des opposants aux Messer, et trois siècles plus tard, toujours personne pour obéir. Je les aime bien.", "Levski : ancienne mine, occupée en 2655 par des opposants aux Messer. L'Empire n'y est pas aimé."],
    ["J'ai encore de vieilles cartes où Delamar tourne dans Stanton. On m'a dit de ne pas poser de questions.", "Avant, on allait à Levski sans quitter Stanton. Puis Delamar est partie. On ne déménage pas un astre sans raison.", "D'anciennes cartes placent Delamar dans Stanton. Elles sont fausses. Officiellement."],
  ],
  "=nyx i": [
    ["On a vidé cette planète, puis on l'a abandonnée. Et Genesis est revenu lui rendre la vie. J'aime les deuxièmes chances.", "Nyx I, on l'a vidée, abandonnée, et maintenant on la répare. Toujours dans cet ordre.", "Nyx I : abandonnée vers 2630, terraformation reprise par Genesis en 2954."],
  ],
  "people s service": [
    ["Cette station, c'est la People's Alliance qui la tient. Pas de grand patron derrière le comptoir. Ça change de Stanton.", "Une station-service du peuple. Le peuple encaisse quand même.", "Station tenue par la People's Alliance. Restez courtois."],
  ],
};
const AUTRES = { "grim hex": "grimhex", "area 18": "area18", delamar: "levski", "baijini point": "baijini", "port tressler": "tressler" };
const TONS = { elegante: 0, piquante: 1, militaire: 2 };

// « =nom » : le nom exact, système ou planète numérotée. Les plus longs d'abord : « Pyro Gateway » n'est pas « Pyro »
const CLES = [...Object.keys(L).map((k) => [k.replace(/^=/, ""), k[0] === "=", k]), ...Object.entries(AUTRES).map(([k, c]) => [k, false, c])].sort((a, b) => b[0].length - a[0].length);
const cleDe = (nom) => { const n = plat(nom).replace(/ system$/, ""); const c = CLES.find(([k, exact]) => (exact ? n === k : ` ${n} `.includes(` ${k} `))); return c ? c[2] : ""; };

// Ce qu'elle peut dire d'un endroit, dans ce caractère : [phrases du plus précis, puis de l'astre, puis du système]
export const pour = (lieux, ton) => [...new Set([...lieux].reverse().map(cleDe).filter(Boolean))].map((k) => L[k].map((x) => x[TONS[ton] ?? 0]));
// Toutes, pour ce caractère : sa voix les prépare d'avance
export const toutes = (ton) => Object.values(L).flatMap((l) => l.map((x) => x[TONS[ton] ?? 0]));
export const LIEUX = Object.keys(L);
