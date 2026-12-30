// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'histoire du personnage, la partie qui ne touche à rien. Deux sources :
//  1. les réponses toutes faites (lieu, armée, ce que tu aimes…) : des phrases écrites à la main (data/lore-lieux.js, lore-phrases.js) ;
//  2. ton récit : l'IA locale y relève des détails (un objet, un nom, une peur, une manie), sans rien rédiger ; chacun est vérifié
//     mot à mot dans ton texte, puis glissé dans des phrases écrites à la main.
// Pourquoi elle ne rédige pas : essayé sur huit personnages, relu en entier. Elle glissait de l'anglais, faisait mourir un frère vivant,
// ou prenait ton récit pour le sien. Or le joueur ne voit jamais ces phrases (c'est une surprise) : rien ne rattrape une mauvaise.
import { EN } from "./util.js";
import * as A from "./histoire-anglais.js"; // Helm en anglais : la grammaire change, pas la méthode
import { DECALAGE, LIEUX, ARMEE_FAIT, JEUX } from "../data/lore.js";
import { PAR_LIEU } from "../data/lore-lieux.js";
import { ANNIVERSAIRE, PAR_AGE, PAR_STATUT, PAR_ARMEE, PAR_JEU, PAR_METIER, METIER_LIBRE, LIEU_LIBRE, PAR_DETAIL, DU_RECIT, DOULOUREUX } from "../data/lore-phrases.js";

export const TEXTE_MAX = 1500;
export const anneeJeu = () => new Date().getFullYear() + DECALAGE;
// Année tapée → celle du jeu : 1992 devient 2922, 2922 reste. { a, age } ou { non: pourquoi }
export function annee(v) {
  const n = Number(v); if (!Number.isInteger(n) || n < 1000) return { non: "Une année, par exemple 1992 ou 2922" };
  const a = n < 2200 ? n + DECALAGE : n, age = anneeJeu() - a;
  return age < 18 ? { non: "Ton personnage doit avoir au moins 18 ans" } : age > 150 ? { non: `On est en ${anneeJeu()} : personne n'est aussi vieux` } : { a, age };
}
// Le jour et le mois sont facultatifs : sans eux, l'âge est celui de l'année, comme avant
export const MOIS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(" ");
export const jourOk = (j, m) => Number.isInteger(j) && Number.isInteger(m) && m >= 1 && m <= 12 && j >= 1 && j <= new Date(2000, m, 0).getDate();
export const leJour = (f) => (f && jourOk(f.jour, f.mois) ? (EN ? `${MOIS[f.mois - 1]} ${f.jour}` : `${f.jour === 1 ? "1er" : f.jour} ${MOIS[f.mois - 1]}`) : "");
// Né un 29 février : fêté le 28 les années sans 29
const fete = (f, an) => (f.jour === 29 && f.mois === 2 && new Date(an, 2, 0).getDate() === 28 ? 28 : f.jour);
export function ageDe(f, le = new Date()) {
  const n = le.getFullYear() + DECALAGE - f.annee; if (!leJour(f)) return n;
  const m = le.getMonth() + 1; return m < f.mois || (m === f.mois && le.getDate() < fete(f, le.getFullYear())) ? n - 1 : n;
}
export const estAnniversaire = (f, le = new Date()) => !!leJour(f) && le.getMonth() + 1 === f.mois && le.getDate() === fete(f, le.getFullYear());
// Ses phrases pour ce jour-là ; sans l'année, celles qui ne disent pas ton âge
export const anniversaire = (f, ton, le = new Date()) => pour(ANNIVERSAIRE, ton).filter((s) => f.annee || !s.includes("{X}")).map((s) => s.replaceAll("{X}", f.annee ? ageDe(f, le) : ""));
export const vide = (f) => !f || !(f.annee || f.lieu || f.statut || (f.metier || "").trim() || f.armee || (f.jeux || []).length || (f.texte || "").trim());

const plat = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").trim();
const phrases = (t) => String(t).replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*/g) || [];
const ditLieu = (f) => { const l = LIEUX.find(([n]) => n === f.lieu); return l ? { nom: `${l[0]} (système ${l[1]})`, note: l[2] } : { nom: f.lieu, note: "" }; };

// Ce qu'on sait du pilote, une phrase par réponse du formulaire. e : accord au féminin
export function faits(f, femme = false) {
  const e = femme && !EN ? "e" : "", l = [];
  if (f.annee) l.push(`né${e} ${leJour(f) ? `le ${leJour(f)}` + (EN ? "," : "") : "en"} ${f.annee}, ${ageDe(f)} ans`); else if (leJour(f)) l.push(`né${e} un ${leJour(f)}`);
  if (f.lieu) { const x = ditLieu(f); l.push(`a grandi à ${x.nom}${x.note ? ` : ${x.note}` : ""}`); }
  if (f.statut) l.push(f.statut === "citoyen" ? `citoyen${e ? "ne" : ""} de l'UEE, un titre qui se mérite` : `civil${e} : n'a pas la citoyenneté de l'UEE`);
  if ((f.metier || "").trim()) l.push(`ancien métier : ${f.metier.trim()}`);
  if (f.armee) l.push(ARMEE_FAIT[f.armee]);
  if ((f.jeux || []).length) l.push(`aime ${JEUX.filter(([id]) => f.jeux.includes(id)).map((x) => x[2]).join(", ")}`);
  return l;
}
// Pour la consigne d'Iris quand on lui parle : n caractères au plus, coupés à la fin d'une phrase
export function resume(f, femme, n = TEXTE_MAX) {
  if (vide(f)) return "";
  let s = faits(f, femme).join(" ; "); s = s ? `${s}. ` : "";
  for (const p of phrases((f.texte || "").trim())) { if (s.length + p.length > n) break; s += p; }
  return s.slice(0, n).trim();
}

const SENS_VIDES = new Set("dans pour mais sans avec sous plus elle nous vous tout toute tous cette leur leurs comme quand encore jamais toujours etait etais avait avais".split(" "));
const racines = (t) => [...new Set(plat(t).split(" ").filter((m) => m.length > 3 && !SENS_VIDES.has(m)).map((m) => m.slice(0, 5)))];
const maj = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
// Les phrases d'une fiche écrite à la main pour ce caractère : tu (élégante, piquante), plus la sienne ; vous (militaire)
const pour = (x, ton) => (!x ? [] : ton === "militaire" ? x.vous || [] : [...(x.tu || []), ...((ton === "piquante" ? x.p : x.e) || [])]);
const metierConnu = (m) => (EN ? PAR_METIER[A.METIERS.findIndex((re) => re.test(plat(m)))] : PAR_METIER.find(([re]) => re.test(plat(m))));
const metierSimple = (m) => (EN ? A.metierSimple(m) : /^[\p{L}][\p{L}' -]{2,45}$/u.test(m) && m.split(/\s+/).length <= 5 && !/(?<!\p{L})(?:je|j'|tu|il|elle|on|et|mais|pas|rien|aucun)(?!\p{L})/iu.test(m));

// Ce qu'il a raconté, avec l'ancien métier quand il tient en une vraie phrase (« je vendais des trucs volés »)
export const recitDe = (f) => { const m = (f.metier || "").trim(); return [m && !metierConnu(m) && !metierSimple(m) ? m.replace(/[.!?…]*$/, ".") : "", (f.texte || "").trim()].filter(Boolean).join(" "); };

// 1. Les phrases écrites à la main → [{ t, th }]. th "ici" : à dire en arrivant là où ton personnage est né
export function ecrites(f, ton) {
  const l = [], met = (th, x) => { for (const t of x) l.push({ t, th }); };
  if (f.annee) { const age = ageDe(f); met("age", [...pour(PAR_AGE.tous, ton), ...pour(PAR_AGE[age < 30 ? "jeune" : age < 50 ? "milieu" : "ancien"], ton)].map((s) => s.replaceAll("{an}", f.annee))); }
  const lieu = PAR_LIEU[f.lieu];
  if (lieu) { met("lieu", pour(lieu, ton)); met("ici", (ton === "militaire" ? lieu.iciV : lieu.ici) || []); } else if (/^[\p{L}\d][\p{L}\d' ,.-]{1,60}$/u.test(f.lieu || "")) met("lieu", pour(LIEU_LIBRE, ton).map((s) => s.replaceAll("{L}", maj(f.lieu))));
  if (f.statut) met("statut", pour(PAR_STATUT[f.statut], ton));
  if (f.armee) met("armee", pour(PAR_ARMEE[f.armee], ton));
  for (const j of f.jeux || []) met("jeux", pour(PAR_JEU[j], ton));
  const m = (f.metier || "").trim().replace(/[.!]+$/, "");
  if (m) { const c = metierConnu(m); if (c) met("metier", pour(c[1], ton)); else if (metierSimple(m)) met("metier", pour(METIER_LIBRE, ton).map((s) => s.replaceAll("{m}", m[0].toLowerCase() + m.slice(1)).replaceAll("{M}", maj(m)))); }
  const recit = recitDe(f); if (recit.length > 60) met("recit", pour(DU_RECIT, ton)); if (grave(recit)) met("recit", pour(DOULOUREUX, ton));
  return l;
}

// Le lieu de la fiche est-il celui où tu es ? lieux : la liste du jeu, du système à la ville (« Area 18 », « Lorville »…)
export function memeLieu(lieu, lieux) {
  const serre = (s) => plat(s).replace(/ /g, ""), ville = serre(String(lieu || "").split(/,\s*(?:sur|on)\s/)[0]);
  return ville.length > 2 && (lieux || []).some((x) => serre(x) === ville);
}

// 2. Le relevé : l'IA cite, elle n'écrit rien. Un passage à la fois
const TYPES = { OBJET: "objet", PERSONNE: "personne", ANIMAL: "personne", VAISSEAU: "vaisseau", PEUR: "peur", REVE: "reve", "RÊVE": "reve", PRINCIPE: "principe", ACTION: "action", MANIE: "manie", SURNOM: "surnom", ENDROIT: "endroit" };
const BOUT = 420;
export function bouts(texte) {
  const l = []; let b = "";
  for (const p of phrases(String(texte || "").trim())) { if (b && b.length + p.length > BOUT) { l.push(b.trim()); b = ""; } b += p; }
  if (b.trim()) l.push(b.trim());
  return l;
}
// Trois petites questions par passage : une seule avec les onze types, et elle s'arrêtait au premier trouvé
const RECIT1 = "J'ai grandi avec ma sœur Maëlle dans un phare, à Port Brume. Je porte toujours sa vieille boussole. J'ai réparé des filets pendant dix ans, au port on m'appelait la Mouette. Mon premier vaisseau, le Pingouin, ne tournait qu'à gauche. J'ai une peur bleue des araignées. Un jour j'ouvrirai une librairie sur une station. Je ne vole jamais le dimanche. Je parle tout seul quand je suis fatigué. Mon chien Biscuit ronfle.";
const RECIT2 = "bah moi jsuis née dans une station minière, ma mère elle tenait la cantine, jai jamais été douée pour les papiers, un type m'a filé sa vieille Mustang qui fuyait de partout, jai peur des ascenseurs mais ça faut pas le répéter";
const QUESTIONS = [
  ["PERSONNE : le prénom d'un proche ou d'un ami.\nANIMAL : le nom de son animal.\nVAISSEAU : le nom d'un vaisseau qu'elle a eu.\nSURNOM : le surnom qu'on lui donnait.\nENDROIT : le nom propre d'un lieu où elle a vécu.", "PERSONNE | Maëlle\nANIMAL | Biscuit\nVAISSEAU | le Pingouin\nSURNOM | la Mouette\nENDROIT | Port Brume", "VAISSEAU | la vieille Mustang"],
  ["PEUR : ce qui lui fait peur, sous la forme « la peur de… ».\nREVE : ce qu'elle voudrait avoir ou faire un jour.\nPRINCIPE : ce qu'elle refuse ou s'interdit de faire, avec un verbe à l'infinitif.\nMANIE : une habitude ou une petite faiblesse, avec un verbe à l'infinitif.", "PEUR | la peur des araignées\nREVE | ouvrir une librairie sur une station\nPRINCIPE | ne jamais voler le dimanche\nMANIE | parler tout seul", "PEUR | la peur des ascenseurs"],
  ["OBJET : une chose qu'elle garde encore avec elle.\nACTION : un travail qu'elle a fait elle-même, avec un verbe à l'infinitif.", "OBJET | la vieille boussole de ta sœur\nACTION | réparer des filets", "RIEN"],
];
export const releves = (passage) => (EN ? A.releves(passage) : QUESTIONS.map(([types, un, deux]) => [
  { role: "system", content: `Tu relèves des détails dans le récit d'une personne, sans rien inventer et sans rien commenter. Une ligne par détail : TYPE | détail. Seulement ces types :\n${types}\nReprends les mots du récit. « mon » devient « ton », « ma » devient « ta », « mes » devient « tes ». Relève tout ce que le récit dit clairement, et rien d'autre. Si rien ne convient, écris RIEN.` },
  { role: "user", content: `Récit d'une personne :\n${RECIT1}` }, { role: "assistant", content: un },
  { role: "user", content: `Récit d'une autre personne :\n${RECIT2}` }, { role: "assistant", content: deux },
  { role: "user", content: `Récit d'une autre personne :\n${String(passage).trim()}` },
]));
const GARDE_SUR_SOI = /(?<!\p{L})(?:gard\p{L}*|porte|conserv\p{L}*|toujours|encore|jamais quitté|sur moi|avec moi|ma poche|autour du cou)(?!\p{L})/iu;
const INFINITIF = /^(?:(?:ne|n')\s?(?:pas|jamais|plus|rien)?\s?)?(?:(?:mal|bien|trop|toujours) )?(?:s'|se |l'|d'|en |y )?\p{L}+(?:er|ir|re|oir)(?!\p{L})/iu;
// Ni ce qui arrive malgré soi, ni ce qui fait mal : « perdre deux doigts, tu sais faire », non
const PAS_UNE_ACTION = /^(?:ne |n'|être|avoir|perdre|quitter|partir|fuir|naître|mourir|devoir|pouvoir|vouloir|rendre|tuer|finir|voler|piloter|rester|grandir|vivre|prendre|acheter|payer|recevoir|garder|faire (?:mal|du mal))(?!\p{L})/iu;
const PAS_UN_NOM = /^(?:vanduuls?|uee|navy|marines?|army|advocacy|empire|humains?|tevarins?|xi ?ans?|banus?|hurston|crusader|arccorp|microtech|stanton|pyro|terra|terre|sol|capitaine|pilote|iris|commandant|sergent)$/;
const VIDES = new Set("je tu il elle on nous vous le la les un une des mais donc alors avec sans comme quand mon ma mes ton ta tes".split(" "));
const deD = (d) => (/^les?\s/i.test(d) ? d.replace(/^les\s/i, "des ").replace(/^le\s/i, "du ") : /^[aâàeéèêiîoôuyœ]/i.test(d) ? "d'" + d : "de " + d), aD = (d) => (/^les?\s/i.test(d) ? d.replace(/^les\s/i, "aux ").replace(/^le\s/i, "au ") : "à " + d);
// Qui fait quoi : le dernier « je, il, elle… » avant ce mot, dans la phrase. « Elle vendait des nouilles », ce n'est pas toi
const cestMoi = (p, debut) => { const m = plat(p).split(" "), i = m.findIndex((x) => x.startsWith(debut)); for (let k = i; k >= 0; k--) { if (/^(?:je|j|jai|jsuis|on|nous|moi)$/.test(m[k])) return true; if (/^(?:il|elle|ils|elles|qui)$/.test(m[k])) return false; } return false; };
const VILLES = new Set(LIEUX.flatMap(([n, s]) => [...n.split(/,\s*(?:sur|on)\s/), s]).map(plat));
// l : ce qui est déjà relevé dans les passages d'avant
export function detailsLus(brut, passage, f = {}, l = []) {
  if (EN) return A.detailsLus(brut, passage, f, l, { memeLieu, estVille: (m) => VILLES.has(m) });
  const su = new Set(racines(passage)), nu = ` ${plat(passage)} `, ph = phrases(passage), avec = (re, d) => ph.some((p) => re.test(p) && racines(d).some((r) => racines(p).includes(r)));
  const deuil = grave(passage), pris = (d) => l.some((y) => plat(y.d) === plat(d) || (y.type === "vaisseau" && plat(d).endsWith(plat(y.d).replace(/^(?:le|la|l) /, ""))));
  const propre = (n) => new RegExp(`(?<=[\\p{L},;'’] ?)${n.replace(/[^\p{L} '-]/gu, "")}(?!\\p{L})`, "u").test(passage); // écrit avec sa majuscule, pas seulement en début de phrase
  for (const s of String(brut || "").replace(/[’´]/g, "'").split(/\r?\n+/)) {
    const [, T, x] = s.match(/^\W*([A-ZÊ]+)\s*[|:]\s*(.+)$/u) || []; let type = TYPES[T]; if (!type) continue;
    let d = x.replace(/[«»"“”.]/g, "").replace(/\s*[|(].*$/, "").trim(); const n = d.split(/\s+/).length;
    if (type === "vaisseau") d = d.split(",").pop().trim(); // « l'Avenger, la Plaidoirie »
    d = d.replace(/(?<!\p{L})je suis(?!\p{L})/giu, "tu es").replace(/(?<!\p{L})j'ai(?!\p{L})/giu, "tu as").replace(/^ne (\p{L}+(?:er|ir|re)) jamais (?=\p{L})/iu, "ne jamais $1 ");
    // « la clé de mon casier », « ronger ses ongles » (tu as écrit « mes ongles ») → ton casier, tes ongles
    d = d.replace(/(?<!\p{L})(mon|ma|mes)(?= )/giu, (a) => ({ mon: "ton", ma: "ta", mes: "tes" })[a.toLowerCase()]).replace(/(?<!\p{L})(son|sa|ses) (\p{L}+)/giu, (a, b, c) => { const k = { son: "mon", sa: "ma", ses: "mes" }[b.toLowerCase()]; return nu.includes(` ${k} ${plat(c)} `) ? k.replace("m", "t") + " " + c : a; });
    if (!d || n > 12 || d.length > 80 || /[?!;:\d]/.test(d) || /(?<!\p{L})(?:mon|ma|mes|je|j'|moi|me|m'|rien|aucune?|détail)(?!\p{L})/iu.test(d)) continue;
    // Le verbe a changé de forme (« je dors » → dormir) : trois lettres suffisent pour lui, cinq pour le reste
    const verbeNu = plat((d.match(/(?<!\p{L})\p{L}+(?:er|ir|re|oir)(?!\p{L})/iu) || [""])[0]);
    if (!racines(d).every((r) => su.has(r) || (verbeNu && verbeNu.startsWith(r) && INFINITIF.test(d) && nu.includes(" " + r.slice(0, 3))) || su.has(r.slice(0, 4)) || [...su].some((y) => y.slice(0, 4) === r.slice(0, 4)) || /^peur/.test(r))) continue; // un mot que le récit ne contient pas
    if ((d.match(/(?<!\p{L})\p{Lu}[\p{L}-]*/gu) || []).slice(/^\p{Lu}/u.test(d) ? 1 : 0).some((m) => !nu.includes(` ${plat(m)} `))) continue; // un nom propre se recopie tel quel
    if (type === "personne" || type === "endroit") {
      const nom = maj(d.split(",")[0].trim()), mm = plat(nom);
      if (nom.split(" ").length > 3 || !nu.includes(` ${mm} `) || PAS_UN_NOM.test(mm) || (type === "personne" && VILLES.has(mm)) || VIDES.has(mm) || pris(nom) || !propre(nom)) continue;
      if (type === "endroit" && f.lieu && (memeLieu(f.lieu, [nom]) || plat(f.lieu).split(" ").includes(mm))) continue; // déjà dit par la fiche
      if (l.filter((y) => y.type === type).length < 3) l.push({ type, d: nom }); continue;
    }
    if (type === "reve") { d = d.replace(/ un jour$/i, "").replace(/^(?:avoir|acheter|posséder) (?=(?:une?|ton|ta|le|la) )/i, ""); if (INFINITIF.test(d)) type = "projet"; } // « une maison » ou « racheter la ferme »
    const verbe = ["principe", "action", "manie", "projet"].includes(type), le = /^(?:ton|ta|tes|le|la|les)\s|^l'/i;
    if (verbe ? !INFINITIF.test(d) : type === "peur" ? !/^la peur d/i.test(d) : type === "surnom" ? !le.test(d) && !/^\p{Lu}/u.test(d) : !(type === "vaisseau" ? le : /^(?:ton|ta|tes|le|la|les|une?)\s|^l'/i).test(d)) continue;
    if (type === "action" && (PAS_UNE_ACTION.test(d) || (f.metier && plat(d).includes(plat(f.metier))) || !ph.some((p) => cestMoi(p, plat(d).slice(0, 4))))) continue;
    if (type === "principe" && (racines(d).length < 2 || !avec(/jamais|refus|pas|plus|toujours|interdi|personne|rien/iu, d))) continue;
    if (type === "peur" && !avec(/peur|crai\p{L}+|phobi|terrifi|angoiss|redout|effrai/iu, d)) continue;
    if (type === "manie" && /^(?:être|avoir|mourir|tuer|perdre)(?!\p{L})/i.test(d)) continue;
    if (type === "reve" && /^(?:les|tes)\s/i.test(d)) continue;
    if (type === "vaisseau" && /vaisseau|(?<!\p{L})qui(?!\p{L})/iu.test(d)) continue; // « le premier vaisseau qui partait » n'est pas un nom
    if (type === "surnom" && !avec(/appel\p{L}*|surnom\p{L}*|baptis\p{L}*/iu, d)) continue;
    if (type === "objet" && !ph.some((p) => { const g = p.match(GARDE_SUR_SOI); return g && racines(d).some((r) => racines(p).includes(r)) && (/moi|poche|cou/i.test(g[0]) || cestMoi(p, plat(g[0]).split(" ")[0])); })) continue; // il en parle, il ne l'a plus
    if (deuil && !["objet", "vaisseau", "principe", "reve", "projet"].includes(type)) continue; // ici, rien de léger
    if (pris(d) || l.filter((y) => y.type === type).length >= 2) continue;
    l.push({ type, d: /^\p{Lu}/u.test(d) && (type !== "surnom" || le.test(d)) ? d[0].toLowerCase() + d.slice(1) : d });
  }
  return l;
}
// Un proche sans son nom : pas besoin de l'IA pour le lire
const PARENTS = /(?<!\p{L})(mon|ma|mes) (père|mère|frère|sœur|soeur|parents|grand-père|grand-mère|grands-parents|oncle|tante|cousin|cousine|fils|fille|femme|mari)(?!\p{L})/giu;
export const proches = (texte) => (EN ? A.proches(texte) : grave(texte) ? [] : [...new Map([...String(texte || "").matchAll(PARENTS)].map(([, a, b]) => [plat(b), { type: "proche", d: `${a.toLowerCase().replace("m", "t")} ${b.toLowerCase()}` }])).values()].slice(0, 1));

// « ta sœur » → « votre sœur », « se ronger les ongles » → « te ronger » ou « vous ronger »
const aToi = (d, vous) => (vous ? d.replace(/(?<!\p{L})(?:ton|ta)(?= )/giu, "votre").replace(/(?<!\p{L})tes(?= )/giu, "vos").replace(/(?<!\p{L})tu es(?!\p{L})/giu, "vous êtes").replace(/(?<!\p{L})tu as(?!\p{L})/giu, "vous avez").replace(/(?<!\p{L})toi(?!\p{L})/giu, "vous").replace(/(?<!\p{L})(?:se |s')/iu, "vous ") : d.replace(/(?<!\p{L})se /iu, "te ").replace(/(?<!\p{L})s'(?=\p{L})/iu, "t'"));
// Deux prénoms, deux vaisseaux : ils se partagent les tournures, pour ne pas entendre deux fois la même avec un autre nom
export const parDetail = (details, ton) => details.flatMap(({ type, d: d0 }, i) => {
  const freres = details.filter((y) => y.type === type), rang = freres.indexOf(details[i]);
  const nom = type === "personne" || type === "endroit", d = nom || EN ? d0 : aToi(d0, ton === "militaire").replace(/(?<!\p{L})vieux (?=[aeiouyhéèê])/giu, "vieil ");
  return pour(PAR_DETAIL[type], ton).filter((s, k) => k % freres.length === rang).map((s) => ({ th: "recit", t: EN ? maj(s.replace(/\{(?:de|a|d|n)\}/g, () => d).replace(/\{[DN]\}/g, () => maj(d))) : nom ? s.replace(/(?<!\p{L})de \{n\}/gu, () => (/^[AÂEÉÈIÎOUYH]/.test(d) ? "d'" : "de ") + d).replace(/\{[nN]\}/g, () => d) : maj(s.replaceAll("{de}", deD(d)).replaceAll("{a}", aD(d)).replaceAll("{d}", d).replaceAll("{D}", maj(d))) }));
}).filter((x) => x.t.length <= 200);

// Un récit douloureux : ses phrases à lui (DOULOUREUX), et rien de léger autour
const PERDU = "femme|mari|fils|fille|père|mère|frère|sœur|famille|parents|enfants?|amie?s?|équipage|équipier|équipière|compagne|compagnon|maison|proches";
export const grave = (t) => (EN ? A.grave(t) : new RegExp(`(?<!\\p{L})(?:mort|morte|morts|tué|tuée|tués|décéd\\p{L}*|décès|deuil|enterr\\p{L}*|tout perdu|perdu (?:(?:ma|mon|mes|notre|nos|sa|son|ses) )?(?:${PERDU})|massacr\\p{L}*|orphelin\\p{L}*|veuf|veuve|vanduuls?|cancer|suicid\\p{L}*|noyée?s?|viol|violée?s?)(?!\\p{L})`, "iu").test(String(t || "")));
