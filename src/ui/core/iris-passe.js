// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Tu sais ce que je faisais avant ? » : des questions sur TON passé, pas sur le sien. L'IA locale les confondait. Ici, pas d'IA :
// la question est reconnue, et la réponse est une phrase écrite à la main, remplie avec ta fiche (Réglages › Iris, « Le lore de mon
// personnage »). Rien n'est inventé : sans l'information, elle le dit. Ce module ne touche ni à la page ni au jeu (build/passe.mjs l'essaie).
import { plat, EN } from "./util.js";
import { ageDe, recitDe, vide } from "./histoire-tri.js";
import { metierSimple, PROCHES as PROCHES_EN, TRAVAIL } from "./histoire-anglais.js";
import { LIEUX, ARMEE_FAIT, JEUX } from "../data/lore.js";

// ------------------------------------------------------------------ la question
const TU_SAIS = "(?:tu (?:sais|te souviens|te rappelles|connais|as retenu)|te souviens tu|tu t en souviens|raconte|rappelle moi|dis moi|parle moi|qu est ce que|c etait|c est|quoi|quel|quelle|qui|comment)";
const PROCHES = { "pere|papa": "p[èe]re|papa", "mere|maman": "m[èe]re|maman", "parents": "parents?|p[èe]re|m[èe]re", "frere|freres|frangin": "fr[èe]res?|frangins?", "soeur|soeurs|frangine": "s(?:œ|oe)urs?|frangines?", "famille": "famille|p[èe]re|m[èe]re|fr[èe]re|s(?:œ|oe)ur|parents?", "femme|copine": "femme|copine|compagne", "mari|copain": "mari|copain|compagnon", "fils": "fils", "fille": "fille", "grand pere|papi": "grand[- ]p[èe]re|papi", "grand mere|mamie": "grand[- ]m[èe]re|mamie", "chien": "chien", "chat": "chat" };
const PROCHE = new RegExp(`\\b(?:mon|ma|mes) (${Object.keys(PROCHES).join("|")})\\b`);
const SUJETS = [
  ["lieu", /\bd ou (?:est ce que )?(?:je (?:viens|suis|venais|sors)|j (?:etais|arrive))\b|\bou (?:est ce que )?(?:je suis nee?|j ai grandi|j habitais|je vivais)\b|\bje (?:viens|venais|sors) d ou\b|\bje suis nee? ou\b|\bj ai grandi ou\b|\b(?:ma (?:planete|ville|terre)|mon (?:pays|monde|coin)) (?:natale?|d origine|d enfance)\b|\bou (?:c est|c etait) chez moi\b/],
  ["age", /\bquel age (?:est ce que )?j ai\b|\bj ai quel age\b|\b(?:en )?quelle annee (?:est ce que )?je suis nee?\b|\bje suis nee? (?:quand|en quelle annee)\b|\bquand (?:est ce que )?je suis nee?\b|\bma date de naissance\b|\bmon annee de naissance\b/],
  ["armee", /\b(?:j ai (?:fait|servi dans|ete a|ete dans) (?:l armee|la navy|les marines|la milice)|j ai servi ou|j etais (?:militaire|soldat|dans (?:l armee|la navy|les marines|la milice))|mon (?:service|passe) militaire|mes annees (?:d armee|dans l armee|dans la navy))\b/],
  ["statut", /\bje suis (?:un |une )?(?:citoyen(?:ne)?|civile?)(?: ou (?:un |une )?(?:citoyen(?:ne)?|civile?))?\b.*(?:deja|uee|ou|moi|sais|hein)?$|\bj ai (?:ma|la) citoyennete\b/],
  ["jeux", /\b(?:ce que|qu est ce que|quoi que) j aime(?: bien)?(?: faire)?\b|\bj aime (?:bien )?(?:faire )?quoi\b|\bmes (?:passions?|gouts|loisirs)\b/],
  ["metier", /\b(?:je f(?:ai|e)sais|j etais|je travaillais|je bossais|je gagnais ma vie)\b.{0,40}\bavant\b|\bavant\b.{0,25}\b(?:je f(?:ai|e)sais|j etais|je travaillais|je bossais)\b|\bje f(?:ai|e)sais quoi\b|\bj etais quoi\b|\bmon (?:ancien|vieux|premier|metier|boulot|travail|job)(?: (?:metier|boulot|travail|job))?(?: d avant| avant)\b|\bmon (?:ancien|vieux|premier) (?:metier|boulot|travail|job)\b|\bma vie d avant\b/],
  ["tout", /\b(?:de|a|sur|connais|raconte(?: moi)?|rappelle(?: moi)?|resume(?: moi)?) (?:mon (?:histoire|passe|lore)|qui je suis|qui j etais|d ou je viens)\b|\bqui (?:je suis|j etais)(?: moi)?\b|\bqui suis je\b|\btu te (?:souviens|rappelles) de moi\b|\b(?:tu sais quoi|qu est ce que tu sais|que sais tu|tu connais quoi) (?:de|sur) moi\b|\bparle moi de moi\b|\bc est quoi mon (?:histoire|passe|lore)\b/],
];
// Ce qui n'est pas une question sur lui : « je suis né pour ça », « je sais d'où je viens »
const PAS_UNE_QUESTION = /^(?:je|j)\b(?!.*\b(?:quoi|ou|quand|quel|quelle|deja|hein)\b)|^je (?:ne )?sais\b/, JAMAIS = /\bnee? pour\b/;
// → { sujet, proche } ou null
export function comprend(brut) {
  const t = plat(brut).replace(/^iris /, "").replace(/\bjsuis\b/g, "je suis").replace(/\bchuis\b/g, "je suis");
  if (!t || t.length > 140) return null;
  const p = PROCHE.exec(t);
  if (p && new RegExp(`\\b${TU_SAIS}\\b`).test(t) && !/^(?:je|j|on) /.test(t)) return { sujet: "proche", proche: PROCHES[Object.keys(PROCHES).find((k) => new RegExp(`^(?:${k})$`).test(p[1]))] };
  if (JAMAIS.test(t) || (PAS_UNE_QUESTION.test(t) && !/\?\s*$/.test(String(brut)))) return null; // « J'ai fait l'armée ? » en est une
  const s = SUJETS.find(([, re]) => re.test(t));
  return s ? { sujet: s[0] } : null;
}

// ------------------------------------------------------------------ la réponse
const maj = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s), min = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const de = (n) => (EN ? `from ${n}` : /^La /.test(n) ? "de la " + n.slice(3) : /^Le /.test(n) ? "du " + n.slice(3) : /^[aeiouyhéèêâîôAEIOUYHÉÈ]/.test(n) && !/^(?:Hurston|Hyperion|Helios)/.test(n) ? "d'" + n : "de " + n);
const simple = (m) => (EN ? metierSimple(m) : /^[\p{L}][\p{L}' -]{2,45}$/u.test(m) && m.split(/\s+/).length <= 5 && !/(?<!\p{L})(?:je|j'|tu|il|elle|on|et|mais|pas|rien|aucun)(?!\p{L})/iu.test(m));
const liste = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l[l.length - 1]);
const phrases = (t) => (String(t).replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*/g) || []).map((x) => x.trim()).filter(Boolean);

// tu / vous : le caractère militaire vouvoie. Jetons : {L} lieu, {dL} « de Lorville », {N} ce que c'est, {M} métier, {A} année, {X} âge,
// {e} accord, {F} fait d'armée, {G} ce que tu aimes, {C} tes mots
const DIT = {
  lieu: {
    tu: ["Tu viens {dL}. Tu me l'as raconté, et je n'oublie rien.", "{L}. C'est là que tout a commencé pour toi.", "Tu es né{e} à {L}. Ça s'entend encore, quand tu râles.", "Tu as grandi à {L}. Et tu as fini ici, avec moi. Belle progression.", "{L}. Un jour, tu m'y emmènes ?"],
    note: ["Tu viens {dL}. {N}.", "{L} : {n}. Je comprends mieux certaines choses."],
    vous: ["Origine : {L}.", "Vous venez {dL}. C'est dans votre dossier.", "Vous avez grandi à {L}.", "Lieu de naissance : {L}. Information confirmée par vous."],
  },
  age: {
    tu: ["Tu es né{e} en {A}. Ça te fait {X} ans, et tu les portes bien.", "{X} ans. Tu es de {A}, j'ai bonne mémoire.", "Né{e} en {A}. Fais le calcul… non, laisse, je l'ai fait : {X} ans.", "{X} ans. Je ne le dirai à personne."],
    vous: ["Né{e} en {A}. {X} ans.", "{X} ans, d'après votre dossier.", "Année de naissance : {A}."],
  },
  armee: {
    tu: ["Tu {F}. Ça explique ta façon de donner des ordres.", "Tu {F}. Tu me l'as dit.", "Tu {F}. Je m'en souviens très bien.", "Bien sûr que je m'en souviens : tu {F}."],
    non: ["Toi ? Tu n'as jamais été militaire. Tu me l'as dit.", "Jamais. L'armée s'est passée de toi, et moi je t'ai gardé{e}.", "Non, tu n'as jamais porté l'uniforme."],
    vous: ["Vous {F}.", "États de service : vous {F}.", "C'est au dossier. Vous {F}."],
    nonv: ["Aucun service militaire à votre dossier.", "Négatif. Vous n'avez jamais servi."],
  },
  statut: {
    citoyen: ["Citoyen{ne} de l'UEE. Ça se mérite, et toi, tu l'as mérité.", "Tu es citoyen{ne}. Avec le droit de vote, et celui de te plaindre."],
    civil: ["Civil{e}. Pas de citoyenneté, pas de comptes à rendre.", "Tu es civil{e}, d'après ce que tu m'as dit. Ça me va très bien."],
    citoyenv: ["Statut : citoyen{ne} de l'UEE."], civilv: ["Statut : civil{e}. Pas de citoyenneté enregistrée."],
  },
  jeux: {
    tu: ["Tu aimes {G}. Tu me l'as dit, et je l'ai vu.", "Ce que tu aimes ? {G2}. Et moi, j'espère.", "{G2}. Je te connais par cœur."],
    vous: ["Activités préférées : {G}.", "Vous aimez {G}. C'est noté au dossier."],
  },
  metier: {
    tu: ["Avant, tu étais {m}. Tu me l'as raconté.", "{M}. C'était ton métier, avant moi.", "Tu étais {m}. Il t'en reste des réflexes.", "Avant ? {M}. Et regarde-toi, maintenant.", "Tu étais {m}. Je n'ai pas oublié, tu vois."],
    vous: ["Ancien métier : {m}.", "Vous étiez {m}. C'est dans votre dossier.", "Activité précédente : {m}."],
  },
  mots: {
    tu: ["Je te cite : « {C} »", "Ce sont tes mots : « {C} » Je n'ai rien changé.", "Tu m'as dit ça, un jour : « {C} »", "Je m'en souviens. « {C} »"],
    vous: ["Votre déclaration : « {C} »", "Je vous cite : « {C} »"],
  },
  rien: {
    tu: ["Ça, tu ne me l'as jamais raconté. C'est dans les réglages, à mon nom, si l'envie te prend.", "Je n'en sais rien. Tu ne m'en as pas parlé.", "Tu gardes tes secrets, alors je ne peux pas deviner. Raconte-moi, dans les réglages.", "Aucune idée. Et ce n'est pas faute d'écouter."],
    vous: ["Information absente de votre dossier.", "Aucune donnée. À compléter dans les réglages.", "Vous ne m'en avez rien dit."],
  },
  secret: {
    tu: ["On n'est pas seuls, là. Ton histoire, je la garde pour nous deux.", "Pas devant eux. Redemande-moi quand le salon sera coupé.", "Ils nous écoutent. Ça reste entre toi et moi."],
    vous: ["Canal ouvert. Information personnelle, je ne la donne pas ici.", "Pas sur cette fréquence. Coupez d'abord la communication externe."],
  },
};

// → la liste des réponses possibles (assistant.js en choisit une qu'elle n'a pas dite récemment). dites : ses phrases préparées
export function reponses(q, f, { femme = false, ton = "elegante", secret = false, dites = [] } = {}) {
  const v = ton === "militaire", cote = v ? "vous" : "tu", e = femme ? "e" : "";
  if (secret) return DIT.secret[cote];
  if (vide(f)) return DIT.rien[cote];
  const remplis = (l, o) => l.map((s) => s.replace(/\{(\w+)\}/g, (m, k) => (k === "e" ? e : k === "ne" ? (femme ? "ne" : "") : o[k] ?? "")));
  const cite = (re) => {
    const l = phrases(recitDe(f)).filter((p) => (!re || re.test(p)) && p.length >= 12 && p.length <= 170).slice(0, 6);
    return l.flatMap((C) => remplis(DIT.mots[cote], { C: maj(C.replace(/["«»]/g, "").trim()) }));
  };
  const lieu = () => {
    if (!f.lieu) return [];
    const la = LIEUX.find(([n]) => n === f.lieu), L = la ? la[0] : maj(f.lieu), o = { L, dL: de(L), N: la ? maj(la[2]) : "", n: la ? la[2] : "" };
    return remplis([...DIT.lieu[cote], ...(la && !v ? DIT.lieu.note : [])].filter((s) => !/^(?:La Lune|The Moon)/.test(L) || !/ (?:à|in) \{L\}/.test(s)), o);
  };
  const armee = () => (!f.armee ? [] : f.armee === "non" ? remplis(v ? DIT.armee.nonv : DIT.armee.non, {}) : remplis(DIT.armee[cote], { F: String(ARMEE_FAIT[f.armee] || "").replace(/^a servi/, v ? "avez servi" : "as servi") }));
  const metier = () => { const m = String(f.metier || "").trim().replace(/[.!]+$/, ""); return !m ? [] : simple(m) ? remplis(DIT.metier[cote], { m: min(m), M: maj(m) }) : cite(new RegExp(m.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")); };
  const age = () => (f.annee ? remplis(DIT.age[cote], { A: f.annee, X: ageDe(f) }) : []);
  const statut = () => (f.statut ? remplis(DIT.statut[f.statut + (v ? "v" : "")] || [], {}) : []);
  const jeux = () => { const l = JEUX.filter(([id]) => (f.jeux || []).includes(id)).map((x) => x[2]).slice(0, 4), G = liste(l); return l.length ? remplis(DIT.jeux[cote], { G, G2: maj(G) }) : []; };
  const proche = () => { const re = new RegExp(`(?<!\\p{L})(?:${(EN && PROCHES_EN[q.proche]) || q.proche})(?!\\p{L})`, "iu"); return [...cite(re), ...dites.filter((t) => re.test(t))]; };
  const un = (l) => (l.length ? [l[Math.floor(Math.random() * l.length)]] : []);
  // « Tu te souviens de mon histoire ? » : deux ou trois faits à la suite, jamais les mêmes
  const tout = () => {
    const l = [un(lieu()), un(metier()), un(f.armee === "non" ? [] : armee()), un(cite()), un(statut())].flat();
    if (!l.length) return [...age(), ...jeux()];
    const deux = l.sort(() => Math.random() - 0.5).slice(0, 2).join(" ");
    return [deux, ...l];
  };
  const L = { lieu, age, armee, statut, jeux, metier: () => { const m = metier(); return m.length ? m : f.armee && f.armee !== "non" ? armee() : cite(EN ? TRAVAIL : /(?<!\p{L})(?:travaill|boss|métier|boulot|gagn|réparais|vendais|conduisais|pilotais)/iu); }, proche, tout }[q.sujet];
  const r = L ? L() : [];
  return r.length ? r : DIT.rien[cote];
}
