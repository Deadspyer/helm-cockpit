// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que propose le formulaire « Le lore de mon personnage » (ui/modules/histoire.js). Lieux habités et système de chacun :
// Star Citizen Wiki, starcitizen.tools (CC BY-SA 4.0), relevés le 26/12/2026. Un lieu absent s'écrit à la main dans le formulaire.
export const DECALAGE = 930; // 2026 chez nous, 2956 dans le jeu (starcitizen.tools/Lore_timeline)

// [nom, système, comment c'est, en quelques mots, pour l'IA locale]
export const LIEUX = [
  ["Lorville, sur Hurston", "Stanton", "une ville-usine de la famille Hurston, polluée, où tout le monde travaille pour l'entreprise"],
  ["Orison, sur Crusader", "Stanton", "des plateformes qui flottent dans les nuages d'une géante gazeuse, au milieu des chantiers navals"],
  ["Area18, sur ArcCorp", "Stanton", "une planète entièrement couverte de ville, de commerces et d'enseignes"],
  ["New Babbage, sur microTech", "Stanton", "une grande ville moderne sous la neige, sur une planète glacée"],
  ["New York, sur Terre", "Sol", "la capitale de l'UEE, sur le berceau de l'humanité"],
  ["Moscou, sur Terre", "Sol", "une ville ouvrière et directe, sur le berceau de l'humanité"],
  ["La Lune", "Sol", "le premier astre où l'humanité a posé le pied"],
  ["Port Renatus, sur Mars", "Sol", "la première ville fondée par les humains ailleurs que sur Terre"],
  ["Prime, sur Terra", "Terra", "une immense ville au bord d'une baie, la grande rivale de la Terre"],
  ["New Austin, sur Terra", "Terra", "une ville industrielle, pleine de sièges d'entreprises"],
  ["Quasi, sur Terra", "Terra", "une ville du sud froid de la planète, à l'ombre des montagnes"],
  ["Gen", "Terra", "la petite planète sœur de Terra, que tout le monde oublie"],
  ["Bloom", "Pyro", "un monde froid sans loi, refuge de hors-la-loi et de mineurs"],
  ["Ruin Station", "Pyro", "une station de hors-la-loi, où personne ne pose de questions"],
  ["Levski, sur Delamar", "Nyx", "une ville libre creusée dans une ancienne mine, à l'intérieur d'un astéroïde"],
  ["Odyssa, sur Borea", "Magnus", "une ancienne ville de chantiers navals, longtemps abandonnée par l'UEE"],
  ["Sherman, sur Cascom", "Castra", "une ville-forteresse bâtie par les militaires au sommet d'un pic"],
  ["Fujin City, sur Saisei", "Centauri", "la porte d'entrée d'une planète superbe, presque parfaite"],
  ["Yar", "Centauri", "un désert rouge et presque vide"],
  ["Angeli", "Croshaw", "une planète aux grandes étendues d'eau, qui ressemble à la Terre"],
  ["Vann", "Croshaw", "une planète gelée presque partout"],
  ["Jata, sur Cestulus", "Davien", "une ville sous d'énormes dômes, parce que l'air y est trop rare"],
  ["Neo Taurii, sur Kampos", "Ellis", "une ville d'une planète océan, dans un système qui vit pour la course de vaisseaux"],
  ["Green", "Ellis", "une planète transformée depuis peu"],
  ["Noble", "Ellis", "une planète de forêts, tranquille"],
  ["MacArthur", "Kilian", "la planète du quartier général de la Navy"],
  ["Osha", "Kilian", "un petit monde où vivent les familles des militaires"],
  ["Keene", "Kilian", "un monde d'entreprises qui travaillent pour l'armée"],
  ["Corin", "Kilian", "le monde de glace où s'entraînent les Marines"],
  ["Lo", "Corel", "un grand carrefour de commerce entre les espèces"],
  ["Tram, sur Asura", "Ferron", "une mégapole industrielle au milieu des mines"],
  ["Cassel", "Goss", "la planète des vacances de tout l'empire"],
  ["Mariana, sur Tangaroa", "Helios", "la capitale d'un monde océan, connue pour ses vagues"],
  ["Tanys, sur Locke", "Idris", "une ville de montagne, née du tourisme et de l'escalade"],
  ["New Corvo, sur Aremis", "Vega", "une ville au bord de l'eau, réputée pour sa cuisine, sous les anneaux de la planète"],
  ["Titus, sur Selene", "Vega", "une mégapole qui rêve de sa gloire passée"],
  ["Stalford, sur Rytif", "Bremen", "une ville de fermiers, sur la planète grenier de l'empire"],
  ["Spider", "Cathcart", "une ville pirate faite de carcasses de vaisseaux soudées entre elles"],
  ["Olympus, sur Ashana", "Nul", "une ville installée dans l'épave d'un porte-vaisseaux, au milieu du désert"],
  ["Persei", "Rhetor", "une planète qui vit de ses gisements"],
  ["Reisse", "Rhetor", "la planète des grandes écoles"],
  ["Mentor", "Rhetor", "une planète froide où l'on reste à l'intérieur, réputée pour ses universités"],
  ["Carteyna", "Cano", "une planète entièrement couverte d'eau"],
  ["Jalan", "Elysium", "l'ancien monde des Tevarins"],
  ["Reza's Landing, sur Vosca", "Elysium", "une ville close au milieu d'un désert de tempêtes"],
  ["Severus", "Kiel", "une planète aménagée par les militaires pour leurs opérations"],
  ["Kesseli, sur Lorona", "Banshee", "une ville enterrée, à l'abri des radiations"],
  ["Bethor", "Taranis", "une ancienne station de recherche, agrandie morceau par morceau par ses habitants"],
  ["Mya", "Leir", "une planète qui a pris son indépendance"],
  ["Ergo", "Nemo", "une planète océan où l'on vit sur d'anciennes plateformes pétrolières"],
  ["Hyperion", "Fora", "un monde de tempêtes de poussière qui colle à tout"],
];

export const STATUTS = [{ id: "", label: "JE PASSE" }, { id: "civil", label: "CIVIL" }, { id: "citoyen", label: "CITOYEN" }];
export const ARMEES = [{ id: "", label: "JE PASSE" }, { id: "non", label: "JAMAIS" }, { id: "navy", label: "NAVY" }, { id: "army", label: "ARMY" }, { id: "marines", label: "MARINES" }, { id: "milice", label: "MILICE" }];
export const ARMEE_FAIT = { navy: "a servi dans la Navy de l'UEE", army: "a servi dans l'armée de terre de l'UEE", marines: "a servi dans les Marines de l'UEE", milice: "a servi dans une milice locale", non: "n'a jamais été militaire" };

// Ce qu'on aime faire en jeu : [id, bouton, comment l'IA le lit, les mots qu'on attend dans une phrase qui en parle]
export const JEUX = [
  ["minage", "Minage", "miner", "mine miner mineur mineuse minerai roche rocher caillou laser filon gisement pierre poussiere foreuse"], ["salvage", "Salvage", "découper et récupérer des épaves", "epave ferraille recuperer decouper carcasse coque tole debris recup"], ["fret", "Transport", "transporter des caisses", "caisse cargaison soute fret livrer livraison transport charger quai"], ["commerce", "Commerce", "acheter et revendre", "vendre revendre acheter commerce marchand prix marge affaire credits negocier"],
  ["primes", "Primes", "chasser des primes", "prime chasse chasseur contrat traque cible fugitif gibier"], ["combat", "Combat spatial", "se battre en vaisseau", "combat bagarre tir canon ennemi battre missile bouclier duel virage"], ["fps", "Combat au sol", "se battre à pied, arme en main", "arme fusil bottes tir couloir combat battre armure pied chargeur"], ["exploration", "Exploration", "explorer des endroits où personne ne va", "explorer carte inconnu decouvrir horizon loin voyage etoile perdu chemin"],
  ["secours", "Secours médical", "aller secourir des blessés", "secours blesse soigner sauver medical bandage vie infirmier secourir brancard"], ["course", "Course", "faire la course", "course vitesse virage chrono ligne arrivee podium vite moteur"], ["piraterie", "Piraterie", "vivre un peu hors la loi", "pirate loi butin hors scrupule police avocat honnete legal"], ["artisanat", "Artisanat", "fabriquer son équipement", "fabriquer atelier plan outil piece bricoler main etabli"],
];
export const METIERS = ["docker", "mécano sur un chantier naval", "mineur de fond", "pilote de navette", "transporteur", "infirmier de bord", "journaliste", "cuisinier de station", "agent de sécurité", "ingénieur", "barman", "ferrailleur", "agriculteur", "comptable", "professeur", "contrebandier"];
