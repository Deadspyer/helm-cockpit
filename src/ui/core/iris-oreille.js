// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Une phrase mal entendue : en jeu, l'écoute tourne sur le processeur avec un petit modèle, et les mots du jeu ne sont pas dans
// son dictionnaire (« cantum », « saut cantique », « mode nave », « ail pour navy »). Ici, les déformations connues redeviennent le
// mot du jeu. Ce n'est qu'un deuxième essai, quand la phrase telle quelle n'a rien donné, et il n'ouvre pas les ordres qui se
// demandent en toutes lettres (« exact » dans data/ordres.js : couper les moteurs, rouvrir le micro…), sauf l'Autoland et « coupe le saut ».
//   t : la phrase mise à plat par aplatit() (sans accents ni majuscules, un « E » pour un « é » final)
const FORMES = [
  // Quantum, saut quantique
  [/\b(?:[ck]an ?t[iy]?(?:um|om|ume|hum|ome)s?|quan ?t(?:i|y)?(?:om|ume|ome|omme)s?|quantiums?|quand t(?:u hum|omme|om|es hum)|kwantum|quintum|content d?um)\b/g, "quantum"],
  [/\b(?:sauts?|seaux?|sceaux?|sot|saute|sow) (?:[ck]an ?ti(?:que|c|k)s?|quanti(?:c|k|ques?)|quand tique|antique|cantine|authentique)\b/g, "saut quantique"],
  [/\b(lanc\w*|fais|engag\w*|coup\w*|arret\w*|activ\w*|enclench\w*|demarr\w*|declench\w*|stopp\w*) (le|un|ce|les) (?:seaux?|sceaux?|sots?|so|sow|sault|sauts|sau)\b/g, (m, v, a) => `${v} ${a === "les" ? "le" : a} saut`],
  [/^(on |un |le )?(?:seau|sceau|sault)$/g, "$1saut"],
  // Modes
  [/\b(mode|en|passe) (?:nave|naf|navre|navy|nab|n'a|naves|navi|nav')(?=$|[ ,;:.!?])/g, "$1 nav"],
  [/\b(mode|en|passe) (?:e?s+ ?c ?m|es+e? c(?:e|é)? ?e?m+e?|s ?m|sem|esm|cem|c ?m|ecm|essaim|esse aime|ses? m|scene|sms|cma?|sc ?em)(?=$|[ ,;:.!?])/g, "$1 scm"],
  [/\bmode (?:scanne[rz]?|skan|scane|scann|scande|sken|scam)(?=$|[ ,;:.!?])/g, "mode scan"],
  [/\bmode (?:minnage|menage|mirage|image|minages|minaj)(?=$|[ ,;:.!?])/g, "mode minage"],
  [/\bmode (?:combats|gomba|kombat|comba)(?=$|[ ,;:.!?])/g, "mode combat"],
  [/\bmode (?:sal ?v(?:age|aj|eche|edge)|sauvage|selvage)(?=$|[ ,;:.!?])/g, "mode salvage"],
  [/\bmode (?:vole|vols|volle)(?=$|[ ,;:.!?])/g, "mode vol"],
  // Train, frein
  [/\b(sors|sort|rentr\w*|entre|descends|remont\w*|relev\w*|sortez|baiss\w*) (?:les? |des |l'|)(?:traits?|trin|trains?|treins?|tres?|ptits trains?|atterris{1,2}ages?)(?: (?:d'|de |des |d)?at+er+is+a?ges?)?(?=$|[ ,;:.!?])/g, (m, v) => `${v === "entre" ? "rentre" : v} le train`],
  [/\b(sers?|sert|cerf|serres?|cere|desser[rst]?|des sert|desserts?) (?:les?|la|du) (?:frein|frain|frin|freins|fran|frais|refrain)\b/g, (m, v) => `${/^des/.test(v) ? "desserre" : "serre"} le frein`],
  [/\b(mets|mode|en) (le )?(?:parc ?king|par ?quin|parkine|parquine|parkings)\b/g, (m, v, a) => `${v} ${a || ""}parking`],
  // Station
  [/\bdemandes? (?:d'|de |des |l'|la |a )?(?:l')?(?:at+er+is+(?:a?ge|ez|e)s?|a ter+is+ages?|la terris+ages?|atteris{1,2}ages?|l'atteri\w*)\b/g, "demande d'atterrissage"],
  [/\bdemandes? (?:de |des |du |d')?(?:de ?collage?s?|des ?collages?|decolages?|deco ?lages?|decouplages?)\b/g, "demande de decollage"],
  [/\bdemandes? (?:d'|de |l'|la )?(?:am+ar+ages?|a marr?ages?|mari ?ages?|amerrissages?)\b/g, "demande d'amarrage"],
  [/\bzones? de (?:charge ?ment|chargements|changements?)\b/g, "zone de chargement"],
  // Boucliers, énergie
  [/\b(?:bouclie|boucliais|bouc liers?|boucle y ai|boucles? liers?|bouclez|boucler)\b(?= (?:avant|arriere|gauche|droite?|a |au))/g, "boucliers"],
  // Autoland, VTOL, mobiGlas, ping
  [/\b(?:auto ?(?:lan|lande?s?|lente|lampe|l'ane|lance|langue|lend)|hotel (?:land|and)|oto ?land)\b/g, "autoland"],
  [/\b(?:v ?tol+e?|ve ?t[oa]l+e?|vitol+e?|vetaul|vitaule|v t o l|vit ol)\b/g, "vtol"],
  [/\b(?:mobil?i?a?s|mob[iy]? ?gla(?:s+|ce|sse)|mobile ?gla(?:s+|ce|sse)|moby ?glas+|mobi ?class?e?|mobiglasse|mobilisasse)\b/g, "mobiglas"],
  [/^(un |le )?(?:pin|pine|pigne|pingue|pinge|bing|pink|pings)$/g, (m, a) => `${a || ""}ping`],
  // Avec le verbe, « envoie un pain » ne peut être que le ping
  [/^(envoies?|lances?|fais|fait|balances?|donne|refais)( moi)? (un |le )(?:petit )?(?:pins?|pains?|peignes?|pintes?|pine|pigne|pingue|pinge|bing|pink|pings|ping ?pong)( radar)?$/g, "$1$2 $3ping$4"],
  // Les mots anglais du jeu, dits à la française
  [/\b(?:de|di|des) ?co(?:y|i|ye|ille|is|ys)\b/g, "decoy"],
  [/\b(lances?|lache|largue|balance|tire|envoie)( un| des| les| le)? (?:leurs?|l'heure|heures?|l'heurt|heurts?)$/g, "$1$2 leurre"],
  [/\b(?:sta(?:g|gu|gg|k|ck)(?:eu|e|u)?r(?:e?d|t|de|s)?|stagueu?rd?e?|tager+ed|stagger d)\b/g, "staggered"],
  [/\b(?:g[uh]?i(?:m|n)b(?:al+e?s?|o+s?|ol+e?s?|els?)|gambles?|jim?bal+e?s?|j[iy]mbos?|gim ?balles?)\b/g, "gimbals"],
  [/\b(?:crou[sz]e?|cruz|cruse|crew?s|crousse)\b/g, "cruise"],
  [/\b(?:spe[iy]?s|space|spece|speace|spaces|spice?u?) ?(?:bre[iy]?c?ks?|brek|braque|brake|break|brec|brick)\b/g, "spacebrake"],
  [/\b(?:do[ck]k?(?:ing|in|ine|ingue)|do quin+g?|dog ?ing)\b/g, "docking"],
  [/\b(lances?|lache|balance|envoie|active)(?: un| an| en| le)? ?(?:an|en|un)? ?no(?:i[sz]e?s?|ise|yse|yze|ix|is)$/g, "$1 un noise"],
  // Starmap
  [/\b(?:stars?|start|stare|starre|stard|stat|star te|ster) ?(?:maps?|mapp?e|mat+e?s?|mape|mab|mac|nap+e?)\b/g, "starmap"],
  [/\b(?:fl(?:y|ail?le?|at|ight|ai) ?r(?:eady|edi|aidi|eddy|edy)|fly ?te? ?ready)\b/g, "flight ready"],
  // Le reste de ce que Whisper écrit à la place
  [/\b(allum\w*|etein\w*|coup\w*) (?:les |tes |)(?:fards?|phare|far[ds]?)\b/g, "$1 les phares"],
  [/\b(ouvr\w*|ferm\w*|verrouill\w*|deverrouill\w*) (?:les |la |)(?:port|ports?|portent|pores?)(?=$|[ ,;:.!?])/g, "$1 les portes"],
  [/\b(recentr\w*|centr\w*) (?:la |ma |)(?:vu|vues|vus|tet|tetes)(?=$|[ ,;:.!?])/g, "$1 la vue"],
];

// Les noms propres du jeu, tels que Whisper les écrit : redressés dès la première lecture, dans la phrase d'origine
const NOMS = [
  [/(?<!\p{L})(?:m[eéè]d+[ie]?|mède|mette|met|made|mad|maide)[ -]?(?:p[eèéê]n+e?s?|peine|paine|penne|pain|pin|pane?)(?!\p{L})/giu, "MedPen"],
  [/(?<!\p{L})(?:qu?|c|k)[aàe]n[dt]?[ -]?t(?:ai|ei|[aàeéèiy])n+(?:i|y|u|é)(?:um|ome?|omme|hum|ium|on)s?(?!\p{L})/giu, "quantainium"],
];
export function noms(brut) { let t = String(brut || ""); for (const [re, par] of NOMS) t = t.replace(re, par); return t; }

// → la phrase redressée, ou "" s'il n'y avait rien à redresser
export function redresse(t) {
  let r = String(t || "");
  for (const [re, par] of FORMES) r = r.replace(re, par);
  r = r.replace(/\s+/g, " ").trim();
  return r === t ? "" : r;
}
