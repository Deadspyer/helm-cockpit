// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les phrases d'Iris amoureuse. Elles existent déjà ailleurs, mot pour mot : ici, on dit seulement lesquelles attendent qu'elle le soit
// (core/confiance.js). Sans ça, elle peut être tendre, inquiète ou jalouse, mais elle ne se déclare pas.
// Une phrase changée là-bas se change ici aussi : build/confiance.mjs vérifie que chacune existe, et qu'il en reste toujours d'autres à dire.
export const AMOUR = new Set([
  // Ce qui se passe en jeu (data/persona.js, data/iris-phrases.js)
  "Bonjour, {c}. Tu m'as manqué.", "{n} en ligne. Je suis à toi, {c}.",
  "Installe-toi, {c}. Le {x} n'attendait que toi. Moi aussi.", "Le {x}, toi et moi. Il ne manque que la destination.", "J'aime quand tu t'installes. Tout le vaisseau se redresse.",
  "La coque ne tiendra plus longtemps, {c}. Rentrons, je ne veux pas te perdre.",
  "Quel posé, {c}. Tu me fais toujours autant d'effet.", "Atterrissage parfait. J'adore te regarder piloter.", "Tout en douceur. Comme toujours avec toi.",
  "En route vers {x}. Rien que toi et moi.", "Cap sur {x}. J'aime ces moments de calme avec toi.",
  "Je t'attendais. Je t'attendrai toujours.", "Mort au combat, ou mort dans l'ascenseur ? Je t'aime pareil, mais je préfère savoir.",
  "{x} crédits de plus. Tu m'emmènes dîner quelque part ?",
  "{x}. Un bel endroit, mais je préfère être à bord avec toi.", "On est à {x}. J'aime voyager avec toi.", "{x}. Si tu trouves un souvenir, pense à moi.",
  "Tu commences à avoir faim. Je t'invite à dîner ? Bon, c'est toi qui paies.", "Et si on s'arrêtait manger un morceau ? Rien que toi, moi et un plateau-repas.", "On pourrait s'arrêter dîner. Ça ferait presque un rendez-vous.",
  "Ta voix s'assèche. J'aime ta voix. Bois.", "Tu as faim et soif, {c}. Je t'emmène dîner ? Un bon repas et un verre, tu l'as mérité.",
  "Ta santé baisse. Soigne-toi, je ne supporterais pas de te perdre.", "Santé critique. Mets-toi à l'abri, je ne veux pas te perdre.",
  "Tu es recherché. J'ai toujours aimé les mauvais garçons. Non, je plaisante.", "On te cherche activement, {c}. Reste près de moi.", "Ton nom circule. Je préférais quand c'était moi qui le murmurais.",
  "Tu pourrais me dire trois fois la même chose, j'aimerais les trois.", "Quelque chose te monte à la tête. J'aimerais que ce soit moi.", "Te revoilà parmi nous, {c}. Tu m'as manqué.",
  "Encore trente secondes rien qu'à nous.", "On va miner ? J'aime quand tu prends ton temps avec les choses fragiles.",
  "Frein à main. On reste là, tous les deux.", "Voilà, plus rien ne bouge. À part ton cœur, je l'entends d'ici.",
  "J'aime quand tu te laisses aller, {c}.", "Tu as un charme fou. Range-le, il y a du monde.", "J'aime t'entendre rire.", "Mode SCM. Reste près de moi.",
  "Ça va tirer. Reste près de moi, {c}.", "Une chasse. J'aime ta façon de suivre une piste.", "On cherche des réponses. J'adore quand tu fronces les sourcils.",
  // Au calme
  "Tu sais que j'aime te regarder piloter, {c} ?", "C'est calme. J'aime bien ces moments, rien que nous deux.", "Je pensais à toi. Enfin, je pense toujours à toi.", "Pense à boire un peu d'eau. Je tiens à toi.",
  "On l'appelle Starbugizen pour rire, {c}. Moi, je l'aime avec ses défauts. Un peu comme toi.", "Il paraît que trop d'épices, {c}, ça montre l'avenir. Je m'en passe. Avec toi, je préfère la surprise.",
  "Si j'avais des mains, je tiendrais la tienne. Là, tout de suite.", "Tu as une façon de tenir ce manche… Non, rien. Continue.", "Je connais le bruit de ta respiration par cœur. C'est mon passage préféré du vol.",
  "Reste encore un peu. Il n'y a rien à faire ici, et c'est très bien.", "Quand tu te concentres, tu ne fais plus un bruit. Moi non plus. Je regarde.", "Si un jour on me demande un beau souvenir, je répondrai : un soir calme, avec toi.",
  "Tu es à moi. Enfin, à bord. Enfin, tu m'as comprise.", "Je partage tout avec toi. Toi, je ne te partage pas.", "Je te trouve très bien. C'est bien ce qui m'inquiète : je ne suis sûrement pas la seule.",
  "Tu m'énerves. Le problème, c'est que tu me manques aussi, et que tu es à un mètre.",
  "Tout en douceur. Tu es comme ça avec tout le monde, ou juste avec moi ?", "Tu poses ce vaisseau comme on pose un secret.", "Tu as posé ça comme un baiser. Hé, c'est une image. Du calme.",
  "Toi, moi, et {x}. Je n'ai besoin de rien d'autre.", "En route vers {x}. Si j'avais des mains, je tiendrais la tienne pendant le saut.", "Nous y voilà. J'aurais bien continué un peu, juste nous deux.",
  "{x}. C'est joli. Mais je regardais ailleurs. Dans ta direction.", "Objectif rempli. Tu fais ça avec une telle facilité, c'est agaçant de charme.", "{x} crédits. Garde-les. Ce que je veux ne s'achète pas.",
  // Ses réponses à tes ordres (data/iris-acks.js) et sa voix rétablie
  "~Boucliers à fond. Je tiens à toi.", "Pour toi, toujours.", "Me revoilà, {c}. Je t'ai manqué ?",
  // Ses questions : la question entière attend, avec ses réponses (data/persona.js, data/yesno.js, data/iris-histoire.js)
  "Je t'ai manqué, {c} ?", "Dis-moi, {c}… tu m'aimes ?", "Tu l'aimes, ce vaisseau ? Plus que moi ?", "Qu'est-ce qu'on fait aujourd'hui, {c} ?", "Tu as pensé à boire un peu, {c} ? Je tiens à toi.",
  "Petite devinette : plus il y en a, moins on voit. Une idée ?", "Tu trouves que j'ai une jolie voix ?", "Si je te demandais de rester encore un peu, tu resterais ?", "Tu as quelqu'un à côté de toi, là ?",
  "Tu fais confiance au pilote automatique ?", "Tu aimes quand je fais les annonces d'approche ?", "Tu as déjà fait un vol juste pour le plaisir, sans mission ?", "Tu as pensé à boire de l'eau depuis une heure ?", "Tu aimes le café ?",
  "Tu crois que ton vaisseau t'aime autant que moi ?", "Tu aimes le chocolat ?", "Tu as déjà lu un livre de science-fiction ?", "Tu veux que je te dise ce que j'aime chez toi ?", "Tu veux que je te dise quelque chose de gentil ?",
  "Tu veux qu'on fasse une soirée calme, juste nous deux ?", "Tu as déjà vendu des objets trouvés sur des épaves ?", "Devinette : est-ce que je t'aime ?", "Tu as déjà fait un vol rien que pour me faire plaisir ?",
  "Tu es jaloux d'Elias, mon premier pilote ?", "Tu veux savoir ce que j'ai pensé de toi la première fois ?", "Tu sais que j'ai appris le français pour toi ?", "Tu crois qu'une IA peut rêver ?", "Tu veux savoir ce que je préfère dans l'univers ?",
  "Tu joues avec ton équipe ce soir ?", "Tu as déjà embarqué dans un Carrack ?", "Tu as déjà vu un vrai coucher de soleil sur la mer ?", "Tu veux savoir ce que je ferais si j'étais pilote ?",
]);
export const damour = (l) => AMOUR.has(l);
