// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Prononciation des noms du jeu : ils sont anglais, mais les voix sont françaises et les liraient « à la
// française » (« Everus Harbor » devenait « Évérusse Arbor »). Avant la synthèse seulement, chaque nom
// connu est réécrit comme il se prononce ; le texte affiché à l'écran garde la vraie orthographe.
// Noms propres : la majuscule est exigée, pour ne pas toucher aux mots français (« long », « point »…).
const WORDS = [
  // Systèmes, planètes, lunes
  ["Stanton", "Stanntonne"], ["Pyro", "Païro"], ["Nyx", "Nix"], ["Hurston", "Heurstonne"], ["Crusader", "Crouzéïdeur"],
  ["ArcCorp", "Arc Corp"], ["microTech", "Maïkro-Tèk"], ["MicroTech", "Maïkro-Tèk"], ["Daymar", "Déïmar"], ["Yela", "Iéla"], ["Cellin", "Sèline"],
  ["Aberdeen", "Abeurdine"], ["Arial", "Èrial"], ["Magda", "Magda"], ["Lyria", "Liria"], ["Wala", "Wala"], ["Calliope", "Kalaïopi"],
  ["Clio", "Klio"], ["Euterpe", "Iouteurpi"], ["Delamar", "Dèlamar"], ["Terra", "Tèra"], ["Bloom", "Bloum"], ["Monox", "Monox"],
  // Villes et stations
  ["Lorville", "Lorvil"], ["Orison", "Orissonne"], ["Area18", "Èria dix-huit"], ["Area 18", "Èria dix-huit"], ["New Babbage", "Niou Babidje"],
  ["Everus", "Èvrusse"], ["Harbor", "Harbeur"], ["Seraphim", "Sèrafim"], ["Tressler", "Trèssleur"], ["Baijini", "Baïdjini"],
  ["Grim HEX", "Grim Hèx"], ["Levski", "Lèvski"], ["Ruin", "Rouine"], ["Checkmate", "Tchèkmèït"], ["Orbituary", "Orbitchouèri"],
  ["Patch City", "Patch Siti"], ["Starlight", "Starlaït"], ["Endgame", "Èndguèïm"], ["Gaslight", "Gaslaït"], ["Gateway", "Guèïtwèï"],
  ["Jump Point", "Djeump Poïnnt"], ["Point", "Poïnnt"], ["Outpost", "Aoutpost"], ["Rest Stop", "Rèst Stop"],
  // Stations de raffinerie (Lagrange)
  ["Ambitious", "Ambicheuss"], ["Dream", "Drime"], ["Faithful", "Fèïssfoul"], ["Green", "Grine"], ["Glade", "Glèïd"], ["Wide", "Waïd"],
  ["Forest", "Forèst"], ["Lively", "Laïvli"], ["Pathway", "Passwèï"], ["Faint", "Fèïnnt"], ["Glen", "Glèn"], ["Shallow", "Chalo"],
  ["Frontier", "Frontir"], ["Modern", "Modeurn"], ["Icarus", "Ikareuss"],
  // Constructeurs et vaisseaux
  ["Drake", "Drèïk"], ["Cutlass", "Keutlass"], ["Black", "Blak"], ["Aegis", "Édjisse"], ["Anvil", "Ann-vil"], ["Origin", "Oridjine"],
  ["MISC", "Misk"], ["RSI", "R S I"], ["Prospector", "Prospèkteur"], ["Freelancer", "Frilanceur"], ["Carrack", "Karak"],
  ["Avenger", "Avèndjeur"], ["Gladius", "Glèïdiuss"], ["Arrow", "Aro"], ["Hornet", "Hornètt"], ["Vanguard", "Vanngard"],
  ["Hammerhead", "Hameurhèd"], ["Hercules", "Heurkiouliz"], ["Starfarer", "Starfèreur"], ["Reclaimer", "Riclèïmeur"],
  ["Vulture", "Veultcheur"], ["Cutter", "Keuteur"], ["Pisces", "Païssiz"], ["Corsair", "Korsèr"], ["Caterpillar", "Katerpileur"],
  ["Mercury", "Meurkiouri"], ["Star Runner", "Star Reuneur"], ["Intrepid", "Inntrèpid"], ["Buccaneer", "Beukanir"],
  ["Sabre", "Sèïbeur"], ["Eclipse", "Iklips"], ["Retaliator", "Ritalièïteur"], ["Redeemer", "Ridimeur"], ["Valkyrie", "Valkiri"],
  ["Ironclad", "Aïronnclad"], ["Herald", "Hèrald"], ["Javelin", "Djavlinn"], ["Terrapin", "Tèrapinn"], ["Razor", "Rèïzeur"], ["Merchantman", "Meurtchanntmann"],
  ["Consolidated Outland", "Konsolidèïtid Aoutland"], ["Roberts Space Industries", "Roberts Spèïss Inndeustriz"], ["Greycat", "Grèïkat"], ["Tumbril", "Teumbril"], ["Kruger", "Krougueur"], ["Mirai", "Miraï"],
  ["Hull", "Heul"], ["Jump", "Djeump"], ["Ares", "Arèss"], ["MOLE", "Môl"], ["ROC", "Rok"], ["Cyclone", "Saïklone"], ["Ursa", "Eursa"], ["Golem", "Goleum"], ["Mole", "Môl"], ["Roc", "Rok"],
  // Races et noms aliens (l'apostrophe droite ou courbe)
  ["Vanduuls", "Vanndoules"], ["Vanduul", "Vanndoule"], ["Banu", "Banou"], ["Xi'an", "Chi-anne"], ["Xi’an", "Chi-anne"], ["xi'an", "chi-anne"], ["xi’an", "chi-anne"],
  ["Tevarin", "Tévarine"], ["hareng", "haran"], ["Kr'Thak", "Keur-Tak"], ["Kr’Thak", "Keur-Tak"], ["Rijora", "Ridjora"], ["Souli", "Souli"], ["Gatac", "Gatak"], ["Hyūn", "Hi-youne"], ["Defender", "Difèndeur"], ["Navy", "Nèïvi"], ["Advocacy", "Advocassi"], ["Esperia", "Espéria"],
  // Entre joueurs
  ["Starbugizen", "Star Beuguizène"], ["feature", "fitcheur"], ["30K", "trente K"],
  // La voix avale souvent la dernière consonne : « Discor », « Iri »
  ["Discord", "Discorde"], ["Iris", "Irisse"],
  // … et elle en ajoute une où il n'y en a pas : « avisse de recherche »
  ["avis", "avi"], ["Avis", "Avi"],
  // Alphabet OTAN (indicatifs)
  // (comme à la radio en France : Charlie, Juliett, Hotel… restent à la française)
  ["Mike", "Maïk"], ["November", "Novèmbeur"], ["Uniform", "Iouniform"], ["X-ray", "Ex-rèï"], ["Whiskey", "Wiski"], ["Yankee", "Yanki"], ["Zulu", "Zoulou"],
  // Sigles lus lettre par lettre
  ["aUEC", "a U E C"], ["UEC", "U E C"], ["UEE", "U E E"], ["SCU", "S C U"], ["SCM", "S C M"], ["QT", "Q T"], ["CrimeStat", "Craïm Stat"],
];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Les plus longs d'abord (« Grim HEX » avant « Grim »)
const RULES = WORDS.slice().sort((a, b) => b[0].length - a[0].length).map(([w, say]) => [new RegExp(`(?<![\\p{L}\\d])${esc(w)}(?![\\p{L}\\d])`, "gu"), say]);
// « Station » anglais seulement après un nom propre (« Ruin Station ») ; le mot français reste intact
const STATION = /(?<=\p{Lu}[\p{L}\d'-]*\s)Station\b/gu;
// Codes de Lagrange : « CRU-L1 » → « Crou elle 1 »
const LAGRANGE = { ARC: "Arc", CRU: "Crou", HUR: "Heur", MIC: "Mic" };

// Nombres écrits en lettres, à la française : la voix les lit sinon parfois en anglais (« 4 » → « four »)
const U = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const T = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante"];
function sous100(n) {
  if (n < 20) return U[n];
  const t = Math.floor(n / 10), u = n % 10;
  if (t === 7) return "soixante" + (u === 1 ? " et " : "-") + U[10 + u];
  if (t === 8) return u ? "quatre-vingt-" + U[u] : "quatre-vingts";
  if (t === 9) return "quatre-vingt-" + U[10 + u];
  return T[t] + (u === 0 ? "" : u === 1 ? " et un" : "-" + U[u]);
}
function sous1000(n) {
  const h = Math.floor(n / 100), r = n % 100;
  if (!h) return sous100(r);
  return (h > 1 ? U[h] + " " : "") + (h > 1 && !r ? "cents" : "cent") + (r ? " " + sous100(r) : "");
}
const avant = (s) => s.replace(/(cent|vingt)s$/, "$1"); // « deux cent mille », « quatre-vingt mille »
function nombre(n) {
  if (!Number.isFinite(n) || n < 0 || n >= 1e12) return String(n);
  if (n < 1000) return sous1000(n);
  const parts = [], g = [[1e9, "milliard"], [1e6, "million"], [1e3, "mille"]];
  for (const [v, w] of g) {
    const q = Math.floor(n / v);
    n %= v;
    if (!q) continue;
    if (w === "mille") parts.push(q === 1 ? "mille" : avant(sous1000(q)) + " mille");
    else parts.push(avant(sous1000(q)) + " " + w + (q > 1 ? "s" : ""));
  }
  if (n) parts.push(sous1000(n));
  return parts.join(" ");
}
const decimales = (d) => (/^0/.test(d) || d.length > 2 ? d.split("").map((c) => U[+c]).join(" ") : nombre(Number(d)));
function enLettres(t) {
  return t
    .replace(/(\d)\s?%/g, "$1 pour cent")
    .replace(/(\d)\s?km\/s(?![\p{L}])/gu, "$1 kilomètres par seconde").replace(/(\d)\s?m\/s(?![\p{L}])/gu, "$1 mètres par seconde")
    .replace(/(\d)\s?km(?![\p{L}])/gu, "$1 kilomètres").replace(/(\d)\s?Gm(?![\p{L}])/gu, "$1 gigamètres").replace(/(\d)\s?Mm(?![\p{L}])/gu, "$1 mégamètres").replace(/(\d)\s?m(?![\p{L}'’/])/gu, "$1 mètres")
    .replace(/\b(\d{1,2})\s?h\s?(\d{2})\b/g, (_, h, m) => `${nombre(+h)} heure${+h > 1 ? "s" : ""} ${nombre(+m)}`)
    .replace(/\b(\d{1,2})\s?h\b(?![\p{L}])/gu, (_, h) => `${nombre(+h)} heure${+h > 1 ? "s" : ""}`)
    .replace(/\b1er\b/g, "premier").replace(/\b1re\b/g, "première")
    .replace(/\b1(\s+(?:heure|minute|seconde|fois|tonne|planète|lune|station|semaine|journée|personne)s?\b)/g, "une$1")
    .replace(/(^|[^\d,.])-(\d)/g, "$1moins $2")
    // 4 000 · 4 000 · 12,5 · 3.5 (un point suivi de trois chiffres = séparateur de milliers)
    .replace(/\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?![\d])|\d+(?:\.\d{3})+(?![\d,])|\d+(?:[,.]\d+)?/g, (m) => {
      if (/^\d{1,3}([ \u00a0\u202f]\d{3})+$/.test(m) || /^\d+(\.\d{3})+$/.test(m)) return nombre(Number(m.replace(/[ \u00a0\u202f.]/g, "")));
      const [a, d] = m.split(/[,.]/);
      return nombre(Number(a)) + (d != null ? " virgule " + decimales(d) : "");
    });
}

// Chiffres romains, seulement juste après un nom propre : « Torrent III » → « Torrent trois », « Nyx I » → « Nyx un ».
// À plusieurs lettres (II, III, IV…), après n'importe quel mot en majuscule ; seuls (I, V, X), après un système
// ou un objet connu, pour ne jamais toucher à « force G », « V-G » ou une initiale.
const ROMAINS = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
const ROMAIN_PLUS = /(?<=(?<![\p{L}\d])\p{Lu}[\p{L}\d'’-]*\s)(VIII|VII|III|XII|II|IV|VI|IX|XI)(?![\p{L}\d'’-])/gu;
const SEULS = ["Stanton", "Pyro", "Nyx", "Terra", "Sol", "Castra", "Magnus", "Odin", "Davien", "Goss", "Ellis", "Torrent", "Mark", "MK", "Mk"];
let ROMAIN_SEUL;
const seuls = (noms) => { ROMAIN_SEUL = new RegExp(`(?<=(?<![\\p{L}\\d])(?:${noms.map(esc).join("|")})\\s)(I|V|X)(?![\\p{L}\\d'’-])`, "gu"); };
seuls(SEULS);
// Noms d'objets vus chez les marchands (« Où acheter ») : « Lamprey I » se lit aussi « Lamprey un ». 400 au plus, en plus des
// systèmes, qui restent toujours
function setRomains(noms) {
  const b = (Array.isArray(noms) ? noms : []).map((n) => (/^(.+?)\s+(?:I|V|X)(?:\s|$)/.exec(String(n)) || [])[1]).filter((x) => x && x.length > 2);
  seuls([...SEULS, ...[...new Set(b)].sort((a, z) => z.length - a.length).slice(0, 400)]);
}
const romains = (t) => t.replace(ROMAIN_PLUS, (m) => U[ROMAINS[m]]).replace(ROMAIN_SEUL, (m) => U[ROMAINS[m]]);

// Tes prononciations (Réglages › Iris › Voix, et celle de ton pseudo) : passent avant celles de Helm.
const { EN } = require("../langue");
// Majuscules et minuscules confondues, mot entier seulement.
let USER = [];
function setUserWords(list) {
  USER = (Array.isArray(list) ? list : [])
    .map((x) => [String((x && x.w) || "").trim(), String((x && x.say) || "").trim()])
    .filter(([w, say]) => w && say && w.length <= 60 && say.length <= 120)
    .sort((a, b) => b[0].length - a[0].length)
    .map(([w, say]) => [new RegExp(`(?<![\\p{L}\\d])${esc(w)}(?![\\p{L}\\d])`, "giu"), say]);
}

function pronounce(text) {
  let t = String(text || "");
  // (prononciation libre : pas de $ spéciaux dans le remplacement)
  for (const [re, say] of USER) t = t.replace(re, () => say);
  if (EN) return t; // en anglais, la voix lit déjà bien les chiffres et les noms : ce qui suit est du français
  t = romains(t);
  t = t.replace(/\b(ARC|CRU|HUR|MIC)-L(\d)\b/g, (_, a, n) => `${LAGRANGE[a]} elle ${n}`);
  t = t.replace(STATION, "Stéïcheune");
  for (const [re, say] of RULES) t = t.replace(re, say);
  return enLettres(t);
}

module.exports = { pronounce, setUserWords, setRomains };
