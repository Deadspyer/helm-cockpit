// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que propose le formulaire « Le lore de mon personnage » (ui/modules/histoire.js). Lieux habités et système de chacun :
// Star Citizen Wiki, starcitizen.tools (CC BY-SA 4.0), relevés le 26/12/2026. Un lieu absent s'écrit à la main dans le formulaire.
export const DECALAGE = 930; // 2026 chez nous, 2956 dans le jeu (starcitizen.tools/Lore_timeline)

// [nom, système, comment c'est, en quelques mots, pour l'IA locale]
export const LIEUX = [
  ["Lorville, on Hurston", "Stanton", "a factory city owned by the Hurston family, polluted, where everyone works for the company"],
  ["Orison, on Crusader", "Stanton", "platforms floating in the clouds of a gas giant, in the middle of the shipyards"],
  ["Area18, on ArcCorp", "Stanton", "a planet entirely covered in city, shops and billboards"],
  ["New Babbage, on microTech", "Stanton", "a large modern city in the snow, on a frozen planet"],
  ["New York, on Earth", "Sol", "the capital of the UEE, in the cradle of humanity"],
  ["Moscow, on Earth", "Sol", "a blunt, working-class city, in the cradle of humanity"],
  ["The Moon", "Sol", "the first celestial body where humanity set foot"],
  ["Port Renatus, on Mars", "Sol", "the first city founded by humans anywhere other than Earth"],
  ["Prime, on Terra", "Terra", "a huge city on a bay, Earth's great rival"],
  ["New Austin, on Terra", "Terra", "an industrial city, full of corporate headquarters"],
  ["Quasi, on Terra", "Terra", "a city in the planet's cold south, in the shadow of the mountains"],
  ["Gen", "Terra", "Terra's little sister planet, the one everybody forgets"],
  ["Bloom", "Pyro", "a cold, lawless world, a refuge for outlaws and miners"],
  ["Ruin Station", "Pyro", "an outlaw station, where nobody asks questions"],
  ["Levski, on Delamar", "Nyx", "a free city dug into an old mine, inside an asteroid"],
  ["Odyssa, on Borea", "Magnus", "a former shipyard city, long abandoned by the UEE"],
  ["Sherman, on Cascom", "Castra", "a fortress city built by the military at the top of a peak"],
  ["Fujin City, on Saisei", "Centauri", "the gateway to a superb, almost perfect planet"],
  ["Yar", "Centauri", "a red and almost empty desert"],
  ["Angeli", "Croshaw", "a planet with great expanses of water, much like Earth"],
  ["Vann", "Croshaw", "a planet frozen almost everywhere"],
  ["Jata, on Cestulus", "Davien", "a city under enormous domes, because the air there is too thin"],
  ["Neo Taurii, on Kampos", "Ellis", "a city on an ocean planet, in a system that lives for ship racing"],
  ["Green", "Ellis", "a recently terraformed planet"],
  ["Noble", "Ellis", "a quiet planet of forests"],
  ["MacArthur", "Kilian", "the planet where the Navy has its headquarters"],
  ["Osha", "Kilian", "a small world where military families live"],
  ["Keene", "Kilian", "a world of companies that work for the military"],
  ["Corin", "Kilian", "the ice world where the Marines train"],
  ["Lo", "Corel", "a great crossroads of trade between species"],
  ["Tram, on Asura", "Ferron", "an industrial megacity in the middle of the mines"],
  ["Cassel", "Goss", "the vacation planet of the entire Empire"],
  ["Mariana, on Tangaroa", "Helios", "the capital of an ocean world, known for its waves"],
  ["Tanys, on Locke", "Idris", "a mountain town, born of tourism and climbing"],
  ["New Corvo, on Aremis", "Vega", "a city by the water, famous for its cooking, under the planet's rings"],
  ["Titus, on Selene", "Vega", "a megacity that dreams of its past glory"],
  ["Stalford, on Rytif", "Bremen", "a farmers' city, on the breadbasket planet of the Empire"],
  ["Spider", "Cathcart", "a pirate city made of ship carcasses welded together"],
  ["Olympus, on Ashana", "Nul", "a city settled in the wreck of a carrier, in the middle of the desert"],
  ["Persei", "Rhetor", "a planet that lives off its ore deposits"],
  ["Reisse", "Rhetor", "the planet of great schools"],
  ["Mentor", "Rhetor", "a cold planet where people stay indoors, known for its universities"],
  ["Carteyna", "Cano", "a planet entirely covered in water"],
  ["Jalan", "Elysium", "the old Tevarin world"],
  ["Reza's Landing, on Vosca", "Elysium", "a sealed city in the middle of a desert of storms"],
  ["Severus", "Kiel", "a planet arranged by the military for its operations"],
  ["Kesseli, on Lorona", "Banshee", "a buried city, sheltered from radiation"],
  ["Bethor", "Taranis", "an old research station, extended one piece at a time by its residents"],
  ["Mya", "Leir", "a planet that took its independence"],
  ["Ergo", "Nemo", "an ocean planet where people live on old oil rigs"],
  ["Hyperion", "Fora", "a world of storms, with dust that sticks to everything"],
];

export const STATUTS = [{ id: "", label: "SKIP" }, { id: "civil", label: "CIVILIAN" }, { id: "citoyen", label: "CITIZEN" }];
export const ARMEES = [{ id: "", label: "SKIP" }, { id: "non", label: "NEVER" }, { id: "navy", label: "NAVY" }, { id: "army", label: "ARMY" }, { id: "marines", label: "MARINES" }, { id: "milice", label: "MILITIA" }];
export const ARMEE_FAIT = { navy: "served in the UEE Navy", army: "served in the UEE Army", marines: "served in the UEE Marines", milice: "served in a local militia", non: "never served in the military" };

// Ce qu'on aime faire en jeu : [id, bouton, comment l'IA le lit, les mots qu'on attend dans une phrase qui en parle]
export const JEUX = [
  ["minage", "Mining", "miner", "mine miner mineur mineuse minerai roche rocher caillou laser filon gisement pierre poussiere foreuse"], ["salvage", "Salvage", "salvaging wrecks", "epave ferraille recuperer decouper carcasse coque tole debris recup"], ["fret", "Hauling", "hauling boxes", "caisse cargaison soute fret livrer livraison transport charger quai"], ["commerce", "Trading", "buying and selling", "vendre revendre acheter commerce marchand prix marge affaire credits negocier"],
  ["primes", "Bounties", "hunting bounties", "prime chasse chasseur contrat traque cible fugitif gibier"], ["combat", "Space combat", "fighting in a ship", "combat bagarre tir canon ennemi battre missile bouclier duel virage"], ["fps", "Ground combat", "fighting on foot, gun in hand", "arme fusil bottes tir couloir combat battre armure pied chargeur"], ["exploration", "Exploration", "exploring places nobody goes", "explorer carte inconnu decouvrir horizon loin voyage etoile perdu chemin"],
  ["secours", "Medical rescue", "rescuing the wounded", "secours blesse soigner sauver medical bandage vie infirmier secourir brancard"], ["course", "Racing", "racing ships", "course vitesse virage chrono ligne arrivee podium vite moteur"], ["piraterie", "Piracy", "living a little outside the law", "pirate loi butin hors scrupule police avocat honnete legal"], ["artisanat", "Crafting", "crafting your own gear", "fabriquer atelier plan outil piece bricoler main etabli"],
];
export const METIERS = ["dock worker", "shipyard mechanic", "deep miner", "shuttle pilot", "hauler", "ship's medic", "journalist", "station cook", "security guard", "engineer", "bartender", "scrap dealer", "farmer", "accountant", "teacher", "smuggler"];
