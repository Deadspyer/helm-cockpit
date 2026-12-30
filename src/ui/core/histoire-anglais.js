// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'histoire du personnage quand Helm est en anglais : la même méthode que histoire-tri.js (l'IA locale relève, elle n'écrit rien, et
// chaque détail est vérifié mot à mot dans le récit), avec les mots et la grammaire de l'anglais. Un détail est une chose (« your sister's
// old compass »), un nom, une peur (« your fear of spiders »), ou une action en -ing (« fixing nets »).
const plat = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']s\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const phrases = (t) => String(t).replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*/g) || [];
const maj = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Les anciens métiers, dans l'ordre de PAR_METIER (data/lore-phrases.js)
export const METIERS = [
  /\bdock ?(?:er|worker|hand)s?\b|longshore|forklift|warehouse|stevedore/, /mechanic|garage|repair|fitter/, /\bmin(?:er|ing)s?\b|\bmines?\b|driller/, /shuttle/,
  /haul|truck|deliver|courier|driver|freight|transport|convoy/, /nurse|medic\b|medical|doctor|paramedic|ambulance|surgeon|physician/, /journalis|reporter|editor|writer/, /\bcook|\bchef\b|baker|pastry|cater|kitchen|restaurant/,
  /security|guard|bouncer|watchman/, /engineer|designer|architect/, /barm|barten|waiter|waitress|innkeeper|\bbar\b/, /scrap|salvag|breaker/, /farm|rancher|breeder|garden|agricult/, /account|banker|financ|treasur|bookkeep/,
  /professor|teach|instruct|trainer|tutor|lecturer/, /smuggl|traffick/, /\bit\b|computer|network|develop|programm|sys ?admin|tech support|software/, /police|\bcops?\b|detective|investigat|advocacy/, /fire ?(?:fighter|man)|rescue|lifeguard/, /sales|\bsell|shop|merchant|trader|vendor|clerk/,
  /electric|plumb|carpent|mason|weld|builder|construction|laborer|labourer|craft|technician/, /lawyer|attorney|judge|notary|paralegal/, /scien|research|biolog|physicist|chemist|astronom|geolog/, /musician|sing(?:er|ing)|artist|paint|actor|actress|comedian|danc|\bdj\b/, /fisher|sailor|deckhand|boatman/,
  /soldier|military|mercenary|gunner|sniper|marine\b|deminer/, /secretar|administrat|clerical|employee|office|insurance|real estate/, /student|apprentice|school|trainee/, /pilot|aviator|flyer/,
];
export const metierSimple = (m) => /^[\p{L}][\p{L}' -]{2,45}$/u.test(m) && m.split(/\s+/).length <= 6 && !/\b(?:i|i'm|you|he|she|we|they|and|but|not|nothing|none)\b/i.test(m);

const TYPES = { OBJECT: "objet", PERSON: "personne", PET: "personne", SHIP: "vaisseau", FEAR: "peur", DREAM: "reve", RULE: "principe", WORK: "action", HABIT: "manie", NICKNAME: "surnom", PLACE: "endroit" };
const RECIT1 = "I grew up with my sister Maelle in a lighthouse, in Port Brume. I still carry her old compass. I fixed nets for ten years, at the docks they called me the Seagull. My first ship, the Penguin, only ever turned left. I'm terrified of spiders. One day I'll open a bookshop on a station. I never fly on Sundays. I talk to myself when I'm tired. My dog Biscuit snores.";
const RECIT2 = "well i was born on a mining station, my mom ran the canteen, never been good with paperwork, some guy sold me his old Mustang and it leaked everywhere, im scared of elevators but dont go telling people";
const QUESTIONS = [
  ["PERSON: the first name of a relative or a friend.\nPET: the name of their pet.\nSHIP: the name of a ship they had.\nNICKNAME: the nickname people gave them.\nPLACE: the proper name of a place where they lived.", "PERSON | Maelle\nPET | Biscuit\nSHIP | the Penguin\nNICKNAME | the Seagull\nPLACE | Port Brume", "SHIP | the old Mustang"],
  ["FEAR: what scares them, written as “your fear of…”.\nDREAM: what they would like to have or do one day.\nRULE: what they refuse to do or never do, with a verb in -ing.\nHABIT: a habit or a small weakness, with a verb in -ing.", "FEAR | your fear of spiders\nDREAM | opening a bookshop on a station\nRULE | never flying on Sundays\nHABIT | talking to yourself", "FEAR | your fear of elevators"],
  ["OBJECT: a thing they still keep with them.\nWORK: a job they did themselves, with a verb in -ing.", "OBJECT | your sister's old compass\nWORK | fixing nets", "NONE"],
];
export const releves = (passage) => QUESTIONS.map(([types, un, deux]) => [
  { role: "system", content: `You pick out details from a person's story, without inventing anything and without commenting. One line per detail: TYPE | detail. Only these types:\n${types}\nReuse the words of the story. “my” becomes “your”, “myself” becomes “yourself”. Pick out everything the story clearly says, and nothing else. If nothing fits, write NONE.` },
  { role: "user", content: `One person's story:\n${RECIT1}` }, { role: "assistant", content: un },
  { role: "user", content: `Another person's story:\n${RECIT2}` }, { role: "assistant", content: deux },
  { role: "user", content: `Another person's story:\n${String(passage).trim()}` },
]);

// Le radical d'un mot : « fixing », « fixed », « fixes » → « fix »
const IRREG = Object.fromEntries("sold sell,taught teach,built build,bought buy,ran run,drove drive,driven drive,flew fly,flown fly,wrote write,written write,sang sing,caught catch,fought fight,made make,kept keep,spoke speak,slept sleep,ate eat,drank drink,stole steal,found find,grew grow,swam swim,told tell,bit bite,won win,dug dig,hid hide,drew draw,rode ride,led lead,went go,did do,gave give,took take,wore wear,left leave,lost lose,brought bring,sent send,spent spend,stood stand,read read,forgot forget,sewn sew,talked talk,lied lie,lying lie,dying die".split(",").map((x) => x.split(" ")));
const radical = (m) => { const k = IRREG[m] || m, r = k.replace(/(?:ies|ied)$/, "y").replace(/(?:ing|ed|es|s)$/, "").replace(/([b-df-hj-np-tv-z])\1$/, "$1").replace(/e$/, ""); return (r.length < 2 ? k : r).slice(0, 6); };
const CREUX = new Set("the a an of to in on at for with and or but my your his her their its our never always not no still when while than that this from into out up down off over about being having yourself myself".split(" "));
const racines = (t) => [...new Set(plat(t).split(" ").filter((m) => m.length > 2 && !CREUX.has(m)).map(radical))];
const proche2 = (a, b) => a === b || (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a)));

const EN_ING = /^(?:(?:never|not|always|only|secretly) )?\p{L}+ing\b/iu;
const GARDE_SUR_SOI = /\b(?:keep|kept|carry|carries|wear|always|still|never (?:left|leaves)|on me|with me|my pocket|around my neck)\b/i;
// Ni ce qui arrive malgré soi, ni ce qui fait mal
const PAS_UNE_ACTION = /^(?:never|not|being|having|losing|leaving|fleeing|dying|killing|finishing|stealing|flying|staying|growing|living|taking|buying|paying|receiving|keeping|hurting|getting|wanting)\b/i;
const PAS_UN_NOM = /^(?:vanduuls?|uee|navy|marines?|army|advocacy|empire|humans?|tevarins?|xi ?ans?|banus?|hurston|crusader|arccorp|microtech|stanton|pyro|terra|earth|sol|captain|pilot|iris|commander|sergeant|mom|mum|dad|god)$/;
const cestMoi = (p, r) => { const m = plat(p).split(" "), i = m.findIndex((x) => proche2(radical(x), r)); for (let k = i; k >= 0; k--) { if (/^(?:i|im|ive|id|ill|we|me|my)$/.test(m[k])) return true; if (/^(?:he|she|they|who)$/.test(m[k])) return false; } return i >= 0 && !/\b(?:he|she|they)\b/.test(plat(p)); };

// { l : déjà relevé, lieu : celui de la fiche, metier, estVille, grave }
export function detailsLus(brut, passage, f, l, { memeLieu, estVille }) {
  const ph = phrases(passage), nu = ` ${plat(passage)} `, su = racines(passage), dans = (r) => su.some((x) => proche2(x, r)), avec = (re, d) => ph.some((p) => re.test(p) && racines(d).some((r) => racines(p).some((x) => proche2(x, r))));
  const deuil = grave(passage), pris = (d) => l.some((y) => plat(y.d) === plat(d) || (y.type === "vaisseau" && plat(d).endsWith(plat(y.d).replace(/^the /, ""))));
  const propre = (n) => new RegExp(`(?<=[\\p{L},;'’] ?)${n.replace(/[^\p{L} '-]/gu, "")}(?!\\p{L})`, "u").test(passage);
  for (const s of String(brut || "").replace(/[’´]/g, "'").split(/\r?\n+/)) {
    const [, T, x] = s.match(/^\W*([A-Z]+)\s*[|:]\s*(.+)$/) || []; let type = TYPES[T]; if (!type) continue;
    let d = x.replace(/[«»"“”.]/g, "").replace(/\s*[|(].*$/, "").trim(); const n = d.split(/\s+/).length;
    d = d.replace(/\b(?:i am|i'm)\b/gi, "you're").replace(/\bmyself\b/gi, "yourself").replace(/\bmy\b/gi, "your").replace(/\b(?:his|her|their) (\p{L}+)/giu, (a, c) => (nu.includes(` my ${plat(c)} `) ? "your " + c : a));
    if (!d || n > 13 || d.length > 90 || /[?!;:\d]/.test(d) || /\b(?:i|me|mine|none|nothing|detail)\b/i.test(d)) continue;
    if (type === "peur") d = "your fear of " + d.replace(/^(?:(?:your|the|a) )?fear of /i, "").replace(/^being (?:afraid|scared|terrified) of /i, "");
    if (!racines(type === "peur" ? d.slice(13) : d).every(dans)) continue; // un mot que le récit ne contient pas
    if ((d.match(/(?<!\p{L})\p{Lu}[\p{L}-]*/gu) || []).slice(/^\p{Lu}/u.test(d) ? 1 : 0).some((m) => !nu.includes(` ${plat(m)} `))) continue;
    if (type === "personne" || type === "endroit") {
      const nom = maj(d.split(",")[0].trim()), mm = plat(nom);
      if (nom.split(" ").length > 3 || !nu.includes(` ${mm} `) || PAS_UN_NOM.test(mm) || (type === "personne" && estVille(mm)) || CREUX.has(mm) || pris(nom) || !propre(nom)) continue;
      if (type === "endroit" && f.lieu && (memeLieu(f.lieu, [nom]) || plat(f.lieu).split(" ").includes(mm))) continue;
      if (l.filter((y) => y.type === type).length < 3) l.push({ type, d: nom }); continue;
    }
    if (type === "reve") { d = d.replace(/ (?:one|some) ?day$/i, "").replace(/^(?:having|buying|owning|getting) (?=(?:an?|your|the) )/i, ""); if (EN_ING.test(d)) type = "projet"; }
    const verbe = ["principe", "action", "manie", "projet"].includes(type), le = /^(?:your|the)\s/i;
    if (verbe ? !EN_ING.test(d) : type === "surnom" ? !le.test(d) && !/^\p{Lu}/u.test(d) : type === "vaisseau" ? !le.test(d) && !/^\p{Lu}/u.test(d) : type !== "peur" && !/^(?:your|the|an?)\s/i.test(d)) continue;
    if (type === "action" && (PAS_UNE_ACTION.test(d) || (f.metier && plat(d).includes(plat(f.metier))) || !ph.some((p) => cestMoi(p, racines(d)[0])))) continue;
    if (type === "principe" && (racines(d).length < 2 || !avec(/\b(?:never|refuse\w*|not|don'?t|won'?t|no|always|nobody|no one|nothing)\b/i, d))) continue;
    if (type === "peur" && !avec(/fear|afraid|scared|terrif|phobi|dread|anxi/i, d.slice(13))) continue;
    if (type === "manie" && /^(?:being|having|dying|killing|losing)\b/i.test(d)) continue;
    if (type === "reve" && /^(?:the|your)\s/i.test(d) && !/^(?:the|your) \p{L}+/iu.test(d)) continue;
    if (type === "vaisseau" && /\bships?\b|\b(?:that|which|who)\b/i.test(d)) continue;
    if (type === "surnom" && !avec(/\bcall\w*|nickname\w*|known as|name\w*/i, d)) continue;
    if (type === "objet" && !ph.some((p) => GARDE_SUR_SOI.test(p) && racines(d).some((r) => racines(p).some((y) => proche2(y, r))))) continue;
    if (deuil && !["objet", "vaisseau", "principe", "reve", "projet"].includes(type)) continue;
    if (pris(d) || l.filter((y) => y.type === type).length >= 2) continue;
    l.push({ type, d: /^(?:The|Your|An?|\p{Lu}\p{L}*ing)\b/u.test(d) ? d[0].toLowerCase() + d.slice(1) : d });
  }
  return l;
}
const PARENTS = /\bmy (father|mother|dad|mom|mum|brother|sister|parents|grandfather|grandmother|grandpa|grandma|grandparents|uncle|aunt|cousin|son|daughter|wife|husband)\b/gi;
export const proches = (texte) => (grave(texte) ? [] : [...new Map([...String(texte || "").matchAll(PARENTS)].map(([, b]) => [b.toLowerCase(), { type: "proche", d: `your ${b.toLowerCase()}` }])).values()].slice(0, 1));
const PERDU = "wife|husband|son|daughter|father|mother|dad|mom|mum|brother|sister|family|parents|child(?:ren)?|kids?|friends?|crew|partner|home|loved ones";
export const grave = (t) => new RegExp(`\\b(?:died|dead|death|killed|deceased|mourning|grief|buried|funeral|lost everything|lost (?:(?:my|our|his|her) )?(?:${PERDU})|massacr\\w*|orphan\\w*|widow\\w*|vanduuls?|cancer|suicid\\w*|drown\\w*|rape\\w*)\\b`, "i").test(String(t || ""));

// Un proche, dans ce que le joueur a écrit : la version anglaise des mots cherchés par iris-passe.js
export const PROCHES = { "p[èe]re|papa": "fathers?|dads?|daddy", "m[èe]re|maman": "mothers?|moms?|mums?", "parents?|p[èe]re|m[èe]re": "parents?|father|mother|dad|mom|mum", "fr[èe]res?|frangins?": "brothers?", "s(?:œ|oe)urs?|frangines?": "sisters?", "famille|p[èe]re|m[èe]re|fr[èe]re|s(?:œ|oe)ur|parents?": "family|father|mother|dad|mom|mum|brother|sister|parents?", "femme|copine|compagne": "wife|girlfriend|partner", "mari|copain|compagnon": "husband|boyfriend|partner", "fils": "sons?", "fille": "daughters?", "grand[- ]p[èe]re|papi": "grandfather|grandpa", "grand[- ]m[èe]re|mamie": "grandmother|grandma", "chien": "dogs?", "chat": "cats?" };
export const TRAVAIL = /\b(?:work\w*|job|earn\w*|made a living|repair\w*|sold|drove|flew for|hired)\b/i;
