// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Tours de contrôle : le ton dépend du système où tu te trouves (lu dans la télémétrie : premier niveau
// de ta position). Ambiance seulement : la station simulée ne décide rien et n'envoie rien au jeu ;
// la vraie demande est déjà partie au jeu par ta touche ou ta phrase.
//   uee    : systèmes sous protection de l'UEE (Stanton…) : administratif, réglementaire, militaire
//   pirate : Pyro, sans loi : brut, moqueur ou « on ne pose pas de questions »
//   libre  : Nyx, indépendant et industriel : minage, cargos, entraide
// Jetons : {cs} indicatif, {st} station, {ag} prénom de l'agent, {e} accord (« e » si l'agent est une femme).
// Pas de numéro de hangar inventé : le jeu donne le sien.

export const SYSTEM_KIND = [
  [/pyro/i, "pirate"],
  [/nyx/i, "libre"],
  [/stanton|\bsol\b|terra|magnus|croshaw|ellis|nul\b|kellog|oso/i, "uee"],
];
export const KIND_LABEL = { uee: "système sous protection de l'UEE", pirate: "système sans loi", libre: "système indépendant" };

// Styles possibles par type de système (chaque station garde toujours le même)
export const STYLES = { uee: ["admin", "pro", "sec", "admin", "pro"], pirate: ["brut", "moqueur", "affaires"], libre: ["industriel", "communautaire", "industriel"] };
// Grandes villes de l'UEE : plutôt accueillantes
export const CITY_STYLES = ["accueil", "pro"];

export const TOWER = {
  // ---------------------------------------------------------------- UEE
  admin: {
    land: [
      "{cs}, ici contrôle de {st}. Identification vérifiée. Atterrissage autorisé, rejoignez le hangar indiqué. Vitesse limitée dans la zone d'approche, toute infraction sera consignée.",
      "Contrôle {st} pour {cs}. Demande enregistrée et validée. Suivez le balisage. Armes au repos dans le périmètre de la station.",
      "{cs}, autorisation accordée conformément au règlement de la station. Hangar assigné. Toute manœuvre dangereuse fera l'objet d'un signalement.",
      "Bien reçu, {cs}. Transpondeur en règle. Atterrissage autorisé. Respectez le couloir d'approche, merci.",
      "{cs}, ici le contrôle. Votre demande est conforme. Approchez par le couloir balisé, vitesse réduite, armes désactivées.",
    ],
    off: [
      "{cs}, contrôle {st}. Décollage autorisé. Empruntez le couloir de sortie, armes au repos jusqu'à la limite de la zone protégée.",
      "Départ validé, {cs}. Plan de vol enregistré. Respectez les limitations de vitesse en sortie.",
      "{cs}, autorisation de départ accordée. Libérez le hangar sans délai. Contrôle {st}, terminé.",
      "Décollage autorisé, {cs}. La sécurité de la zone est assurée par l'UEE. Bon vol.",
    ],
  },
  pro: {
    land: [
      "Bien compris, {cs}. Demande d'atterrissage acceptée. Veuillez vous diriger vers le hangar assigné.",
      "{cs}, ici contrôle {st}. Autorisation accordée, suivez le balisage jusqu'à votre hangar.",
      "Reçu {cs}. Vous êtes autorisé à atterrir. Réduisez votre vitesse dans la zone d'approche.",
    ],
    off: [
      "{cs}, ici contrôle {st}. Décollage autorisé. Bon vol.",
      "Bien reçu {cs}. Portes ouvertes, vous êtes autorisé à décoller. Attention au trafic en sortie.",
      "{cs}, contrôle {st}. Autorisation accordée, dégagez la zone par le couloir de sortie.",
    ],
  },
  sec: {
    land: ["{cs}. Hangar assigné. Terminé.", "Reçu. Autorisé. Suivez le balisage.", "{cs}, atterrissage autorisé. Ne traînez pas."],
    off: ["{cs}, autorisé. Dégagez.", "Reçu. Décollage autorisé.", "{cs}. Sortie libre. Terminé."],
  },
  accueil: {
    land: [
      "Bonjour {cs}, et bienvenue à {st} ! Ici {ag}, au contrôle. Votre demande est acceptée : un hangar vous attend, suivez simplement le balisage. Ravi{e} de vous recevoir, profitez bien de votre escale.",
      "{cs}, ici {ag}, contrôle {st}. Bienvenue ! Atterrissage autorisé, hangar assigné. Réduisez votre vitesse dans la zone d'approche, et passez une excellente escale parmi nous.",
    ],
    off: [
      "{cs}, ici {ag}, contrôle {st}. C'était un plaisir de vous accueillir. Décollage autorisé, le couloir de sortie est dégagé. Revenez nous voir vite, et bon vol !",
      "Bien reçu {cs}. Ici {ag}. Portes ouvertes, vous êtes autorisé à décoller. Prudence avec le trafic en sortie, et à bientôt à {st} !",
    ],
  },
  // ---------------------------------------------------------------- Pyro
  brut: {
    land: [
      "Ouais, je te vois, {cs}. Pose-toi où il y a de la place, et ne touche à rien.",
      "{cs} ? Jamais entendu parler. Bon, prends le hangar libre. Et pas d'embrouille sur mes pads.",
      "Reçu. Tu poses, tu paies, tu repars. Ici, c'est simple.",
      "Hangar libre, {cs}. Tu tires dans la station, on te sort nous-mêmes. Compris ?",
      "Ouais, ouais. Autorisé. Range tes armes, ici c'est nous qui décidons qui tire.",
    ],
    off: [
      "Dégage, {cs}. Et regarde derrière toi en sortant, il y a du monde qui guette les soutes pleines.",
      "Décollage ? Personne ne te retient. Bonne chance là-dehors.",
      "Vas-y, {cs}. Et si tu croises des ennuis, ne les ramène pas ici.",
      "Porte ouverte. File avant que quelqu'un s'intéresse à ta cargaison.",
    ],
  },
  moqueur: {
    land: [
      "Tiens, un nouveau. Bienvenue à {st}, {cs}. Garde ta cargaison à l'œil, les mains baladeuses ne manquent pas ici.",
      "{cs}, approche autorisée, si tu sais piloter. Les épaves près de la piste, c'étaient ceux qui ne savaient pas.",
      "Ha ! Un vaisseau en un seul morceau. Pose-le vite, avant que quelqu'un le remarque.",
      "Autorisé, {cs}. Joli vaisseau. Ce serait dommage qu'il lui arrive quelque chose.",
    ],
    off: [
      "Déjà ? On commençait à peine à estimer ton vaisseau. Bon vol, {cs}.",
      "Décollage autorisé. Essaie de rester entier jusqu'au prochain saut.",
      "Bon vent, {cs}. On parie déjà sur ton retour, ou pas.",
    ],
  },
  affaires: {
    land: [
      "{cs}, ici {ag}, à {st}. Le hangar est à toi le temps qu'il faut. Ici, on ne pose pas de questions, et on attend la même chose de toi.",
      "Bienvenue à {st}, {cs}. Hangar ouvert. Les affaires se règlent au comptoir, pas sur les pads.",
      "{cs}, c'est {ag}. On t'attend… enfin, on attend tout le monde, tant qu'il paie. Pose-toi.",
    ],
    off: [
      "{cs}, c'est {ag}. Bonnes affaires, et oublie ce que tu as vu ici.",
      "Décollage autorisé, {cs}. Reviens quand tu veux, avec de quoi payer.",
      "La porte est ouverte, {cs}. Discrétion en sortie, c'est meilleur pour tout le monde.",
    ],
  },
  // ---------------------------------------------------------------- Nyx
  industriel: {
    land: [
      "{cs}, ici contrôle {st}. Pad libre au fond, attention aux cargos de minerai en manœuvre.",
      "Reçu, {cs}. On est en pleine rotation de cargos : prends le hangar indiqué et ne coupe pas la file.",
      "{cs}, autorisé. Si tu viens vendre du minerai, ça tourne à plein en ce moment, prévois de patienter.",
      "Bien reçu. Pose-toi au hangar indiqué. Gare aux remorqueurs sur l'approche.",
      "{cs}, contrôle {st}. Atterrissage autorisé. Laisse passer les vaisseaux de minage chargés, ils ont la priorité.",
    ],
    off: [
      "{cs}, départ autorisé. Bonne prospection, et ramène-nous du beau caillou.",
      "Décollage autorisé. Méfie-toi des débris en sortie, ça grouille de rochers par ici.",
      "Libre de partir, {cs}. Que tes lasers restent froids et tes soutes pleines.",
      "{cs}, autorisé. Couloir de sortie dégagé entre deux cargos, profites-en.",
    ],
  },
  communautaire: {
    land: [
      "{cs}, ici {ag}. Bienvenue chez des gens libres. Pas de patrouille de l'UEE par ici, alors on compte sur toi pour te tenir correctement.",
      "Bien reçu, {cs}. Hangar ouvert. Ici on s'entraide : si tu as besoin de quelque chose, demande.",
      "{cs}, autorisé. Personne ne te demandera tes papiers, mais tout le monde se souviendra de toi.",
    ],
    off: [
      "{cs}, départ autorisé. Prends soin de toi, l'espace ne fait pas de cadeau par ici.",
      "Bon vol, {cs}. Les portes de {st} te restent ouvertes.",
      "{cs}, c'est {ag}. File, et reviens nous raconter.",
    ],
  },
};

// Réponses courtes, sans nom ni indicatif, enregistrées d'avance dans chaque voix : dites quand la vraie n'est pas prête à temps
export const SECOURS = {
  uee: { land: "Atterrissage autorisé. Suivez le balisage.", off: "Décollage autorisé. Bon vol." },
  pirate: { land: "C'est bon, pose-toi. Et pas de bêtises.", off: "C'est bon, file." },
  libre: { land: "C'est bon pour l'atterrissage, on t'attend.", off: "C'est bon pour le départ. Bonne route." },
};

// Ta demande, dite par Iris, selon le système
export const REQUEST = {
  uee: {
    land: ["{st}, ici {ship}, indicatif {cs}. Demande d'autorisation d'atterrissage.", "Contrôle {st}, {cs} en approche. Demandons un hangar pour atterrir.", "{st}, ici {cs}. Requête d'atterrissage, s'il vous plaît."],
    off: ["{st}, ici {cs}, prêt au départ. Demande d'autorisation de décollage.", "{st}, {cs}. Moteurs chauds, demandons à décoller."],
  },
  pirate: {
    land: ["{st}, ici {cs}. On cherche un endroit où se poser, sans histoires.", "{st}, {cs}. Demande à atterrir. On vient en paix, et avec de quoi payer.", "Contrôle de {st}, ici {cs}. Un pad libre pour nous ?"],
    off: ["{st}, ici {cs}. On s'en va, sans faire de vagues.", "{st}, {cs}. Demande de départ. Merci pour… l'accueil."],
  },
  libre: {
    land: ["Contrôle {st}, {cs} en approche. Demande d'atterrissage.", "{st}, ici {cs}. On aimerait se poser, si un pad est libre.", "{st}, {cs}. On arrive, soute à remplir."],
    off: ["{st}, ici {cs}. Prêt au départ, on retourne aux rochers.", "{st}, {cs}. Demande de décollage."],
  },
};

// Ce qu'Iris en pense ensuite, selon le système et son caractère ({c} = comment elle t'appelle)
export const AFTER = {
  uee: {
    elegante: { land: ["Hangar assigné. Je te guide, mon capitaine.", "Ils sont plutôt aimables aujourd'hui.", "Tout est en règle. J'aime quand c'est carré."], off: ["On s'envole, mon capitaine.", "Le ciel est à nous."] },
    piquante: { land: ["Essaie de ne pas rayer la peinture, cette fois.", "Un hangar rien que pour toi. Ne le rate pas.", "Quel enthousiasme administratif. J'en frissonne."], off: ["Allez, on file avant qu'ils changent d'avis.", "Essaie de ne pas accrocher la porte en sortant."] },
    militaire: { land: ["Autorisation reçue. Approche finale quand vous voulez."], off: ["Départ autorisé. Exécution."] },
  },
  pirate: {
    elegante: { land: ["Garde la main près des boucliers, {c}. Ici, on ne sait jamais.", "Charmant accueil. Je verrouille les portes dès qu'on est posés."], off: ["Quittons cet endroit, {c}. Je surveille nos arrières.", "Je respire mieux quand on s'éloigne d'ici."] },
    piquante: { land: ["Ils ont l'air aussi aimables que leurs prix.", "Pose-toi, et ne laisse rien traîner dans la soute."], off: ["Enfin. J'ai cru qu'ils allaient nous démonter le vaisseau.", "Personne ne nous suit ? Je vérifie quand même."] },
    militaire: { land: ["Zone non sécurisée. Vigilance maximale."], off: ["Sortie de zone hostile. Radar actif."] },
  },
  libre: {
    elegante: { land: ["Des gens simples et travailleurs. Ça me plaît.", "On est bien, ici. Ça sent le travail honnête."], off: ["Bonne prospection à nous, {c}.", "Allons remplir cette soute."] },
    piquante: { land: ["Ça sent le minerai et le café froid. J'adore.", "Ici, personne ne regarde ta tenue. Tant mieux pour toi."], off: ["Allez, on va leur montrer ce qu'est un vrai chargement.", "Les rochers n'ont qu'à bien se tenir."] },
    militaire: { land: ["Station indépendante. Aucune autorité de l'UEE sur place."], off: ["Départ. Cap sur les zones d'extraction."] },
  },
};
