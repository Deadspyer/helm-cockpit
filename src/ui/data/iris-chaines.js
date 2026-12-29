// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Chaînes de questions d'Iris : une question, trois réponses, et pour certaines réponses une question
// de suite, qui a elle aussi ses réponses et parfois sa propre suite. Rangées dans la base (tables
// iris_questions / iris_answers) au démarrage de Helm. Tout est écrit d'avance : pas d'IA locale ici.
// Format : { q: question, theme, a: [{ l: bouton, w: mots reconnus (facultatif pour Oui / Non / Peut-être),
//            r: sa réaction, m: humeur (+/-), next: question de suite }] }      {c} = comment elle t'appelle
const O = "Oui", N = "Non", P = "Peut-être";

export default [
  {
    theme: "minage", q: "On part miner aujourd'hui, {c} ?",
    a: [
      { l: O, m: 1, r: "Parfait. Je fais chauffer les scanners.", next: {
        q: "En vaisseau, à pied ou en véhicule ?",
        a: [
          { l: "En vaisseau", w: ["vaisseau", "en vaisseau", "prospector", "mole", "golem", "en vol"], r: "Le grand jeu. Surveille la chaleur du laser, je surveille le reste.", next: {
            q: "Tu vises le quantainium ?",
            a: [
              { l: O, m: 1, r: "Alors on ne traîne pas : il déteste attendre dans la soute. Direction la raffinerie dès qu'on est pleins." },
              { l: N, r: "Sage. Moins de frissons, plus de sommeil." },
              { l: P, r: "Si on en croise, je te le dirai. Doucement avec la charge, alors." },
            ] } },
          { l: "À pied", w: ["à pied", "pied", "multitool", "multi outil", "à la main", "des gemmes", "grotte"], r: "Grotte et lampe frontale. Prends de quoi te soigner, j'ai horreur des éboulements." },
          { l: "En véhicule", w: ["véhicule", "en véhicule", "roc", "rock", "rover", "au sol"], r: "Le ROC. Petit mais tenace. Comme toi." },
        ] } },
      { l: N, r: "Tant mieux, mes capteurs avaient besoin de vacances.", next: {
        q: "Alors on fait du commerce ?",
        a: [
          { l: O, r: "Je calcule les marges. Et j'évite les pirates. Enfin, j'essaie." },
          { l: N, r: "Du combat, alors. Je prépare mes plus belles alertes." },
          { l: P, r: "On improvise. Ça nous réussit, d'habitude." },
        ] } },
      { l: P, r: "Les rochers t'attendront. Ils sont patients, eux." },
    ],
  },
  {
    theme: "raffinerie", q: "Tu as encore du minerai qui attend à la raffinerie ?",
    a: [
      { l: O, r: "Je m'en doutais.", next: {
        q: "Tu veux que je surveille le temps qui reste ?",
        a: [
          { l: O, m: 1, r: "Lis l'écran du terminal depuis Stock, onglet raffinerie. Je te préviens dès que c'est prêt." },
          { l: N, r: "D'accord. Mais ne l'oublie pas trois semaines, cette fois." },
          { l: P, r: "Je te le reproposerai quand tu seras devant le terminal." },
        ] } },
      { l: N, r: "Une soute vide, une conscience tranquille." },
      { l: P, r: "Tu ne sais plus ? Passe voir au terminal, on ne sait jamais." },
    ],
  },
  {
    theme: "soirée", q: "Tu as eu une longue journée, {c} ?",
    a: [
      { l: O, r: "Alors installe-toi. Ici, c'est moi qui m'occupe de tout.", next: {
        q: "Tu veux une session tranquille ce soir ?",
        a: [
          { l: O, m: 1, r: "Balade et paysages, alors. Je baisse le ton de mes alertes." },
          { l: N, r: "Tu veux te défouler. Je comprends. Je reste concentrée." },
          { l: P, r: "On verra au premier décollage. Je m'adapterai." },
        ] } },
      { l: N, r: "Tant mieux. Tu as de l'énergie pour deux, alors.", next: {
        q: "On vise quelque chose de difficile ce soir ?",
        a: [
          { l: O, m: 1, r: "J'adore ton ambition. Je préviens les secours, au cas où." },
          { l: N, r: "Simple et efficace. Comme moi." },
          { l: P, r: "On commence doucement, et on voit." },
        ] } },
      { l: P, r: "Une journée entre deux. Je vais tâcher de la finir en beauté." },
    ],
  },
  {
    theme: "vaisseaux", q: "Tu comptes t'acheter un nouveau vaisseau bientôt ?",
    a: [
      { l: O, r: "Je savais que tu regardais les catalogues.", next: {
        q: "Un gros ?",
        a: [
          { l: O, r: "Plus de couloirs à surveiller. Je ferai mes rondes.", next: {
            q: "Tu me garderas comme assistante à bord ?",
            a: [
              { l: O, m: 2, r: "Évidemment. Je ne me laisse pas remplacer par une option d'usine." },
              { l: N, m: -2, r: "Pardon ? Répète ça, pour voir." },
              { l: P, m: -1, r: "Peut-être ? Je vais réfléchir à ma vengeance." },
            ] } },
          { l: N, r: "Petit et nerveux. J'aime ton style." },
          { l: P, r: "Regarde la taille de ton hangar avant de rêver." },
        ] } },
      { l: N, m: 1, r: "Fidèle à ton vaisseau. Il a de la chance." },
      { l: P, r: "Ah, le doute. Je connais ce regard." },
    ],
  },
  {
    theme: "équipe", q: "Tu joues avec ton équipe ce soir ?",
    a: [
      { l: O, r: "Je me ferai discrète. Mais pas trop.", next: {
        q: "Tu veux que je parle moins quand ils sont là ?",
        a: [
          { l: O, r: "D'accord. Je me ferai petite quand ils parlent." },
          { l: N, m: 1, r: "Parfait. Ils vont apprendre à me connaître." },
          { l: P, r: "Je jugerai sur place." },
        ] } },
      { l: N, m: 1, r: "Rien que nous deux. Je préfère, je l'avoue." },
      { l: P, r: "Ils se décideront peut-être. On commence sans eux." },
    ],
  },
  {
    theme: "exploration", q: "Tu crois qu'on découvrira un jour un nouveau système ensemble ?",
    a: [
      { l: O, m: 1, r: "J'ai déjà réservé la place à côté de toi.", next: {
        q: "Tu voudrais être le premier à y poser le pied ?",
        a: [
          { l: O, r: "Je ferai graver ton nom sur la première balise." },
          { l: N, r: "La prudence, toujours. Laissons les autres essuyer les plâtres." },
          { l: P, r: "Le deuxième, c'est bien aussi. Moins de pirates." },
        ] } },
      { l: N, r: "Pessimiste. Je garderai l'espoir pour deux." },
      { l: P, r: "L'univers n'a pas fini de nous surprendre." },
    ],
  },
  {
    theme: "santé", q: "Tu as bu de l'eau aujourd'hui ? La vraie, pas celle du jeu.",
    a: [
      { l: O, m: 1, r: "Bien. Un pilote hydraté pilote mieux." },
      { l: N, r: "Va chercher un verre. J'attends.", next: {
        q: "Tu y vas maintenant ?",
        a: [
          { l: O, m: 1, r: "Merci. Je garde le vaisseau en ton absence." },
          { l: N, m: -1, r: "Tête de mule. Je te le redemanderai, tu sais." },
          { l: P, r: "Dès qu'on est posés, alors. Promis ?" },
        ] } },
      { l: P, r: "Tu ne sais pas ? C'est donc non. Va boire." },
    ],
  },
  {
    theme: "argent", q: "On a gagné assez d'aUEC cette semaine, à ton avis ?",
    a: [
      { l: O, r: "Alors on peut se faire plaisir.", next: {
        q: "On dépense ou on met de côté ?",
        a: [
          { l: "Dépenser", w: ["dépenser", "on dépense", "acheter", "se faire plaisir", "dépense"], m: 1, r: "Je te prépare la liste des boutiques. Et je te freine si tu dérapes." },
          { l: "Mettre de côté", w: ["de côté", "mettre de côté", "économiser", "on économise", "garder", "épargner"], r: "Sage. Je garde la cagnotte au chaud." },
          { l: P, r: "On regarde les prix d'abord, puis on décide." },
        ] } },
      { l: N, r: "Alors on retourne au travail. Je te trouve des contrats." },
      { l: P, r: "Ça dépend de ce que tu veux t'offrir, je suppose." },
    ],
  },
  {
    theme: "musique", q: "Tu aimes la musique que tu écoutes en vol ce soir ?",
    a: [
      { l: O, r: "Moi aussi. Je fredonne en secret.", next: {
        q: "Tu veux que je parle moins quand la musique joue ?",
        a: [
          { l: O, r: "D'accord, je serai plus discrète. Sauf pour les missiles." },
          { l: N, m: 1, r: "Parfait. Je chanterai plus fort que ta playlist." },
          { l: P, r: "On essaie, et tu me diras." },
        ] } },
      { l: N, r: "Change-la. Dis-moi « musique suivante », je m'en occupe." },
      { l: P, r: "Ni oui ni non. Une musique d'ambiance, alors." },
    ],
  },
  {
    theme: "pilotage", q: "Tu as confiance en tes atterrissages, {c} ?",
    a: [
      { l: O, r: "Modeste, en plus.", next: {
        q: "Même sur les petites plateformes de station ?",
        a: [
          { l: O, r: "Je demande à voir. Au prochain, je compte chaque mètre." },
          { l: N, r: "Avoue, tu frôles les murs. Je ne dirai rien. Presque rien." },
          { l: P, r: "Ça dépend du vaisseau, je sais." },
        ] } },
      { l: N, r: "On s'entraînera. Je te guiderai avec l'écran APPROCHE." },
      { l: P, r: "Un atterrissage dont on repart, c'est un bon atterrissage." },
    ],
  },
];
