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
const liste = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1]);
const phrases = (t) => (String(t).replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*/g) || []).map((x) => x.trim()).filter(Boolean);

// tu / vous : le caractère militaire vouvoie. Jetons : {L} lieu, {dL} « de Lorville », {N} ce que c'est, {M} métier, {A} année, {X} âge,
// {e} accord, {F} fait d'armée, {G} ce que tu aimes, {C} tes mots
const DIT = {
  lieu: {
    tu: ["You're {dL}. You told me, and I don't forget a thing.", "{L}. That's where it all began for you.", "You were born in {L}. I can still hear it when you grumble.", "You grew up in {L}. And you ended up here, with me. Quite the promotion.", "{L}. Will you take me there someday?"],
    note: ["You're {dL}. {N}.", "{L}: {n}. That explains a few things."],
    vous: ["Origin: {L}.", "You are {dL}. It's in your file.", "You grew up in {L}.", "Place of birth: {L}. Information confirmed by you."],
  },
  age: {
    tu: ["You were born in {A}. That makes you {X}, and you wear it well.", "{X} years old. Born in {A}, my memory is good.", "Born in {A}. Do the math… no, never mind, I did it: {X} years old.", "{X} years old. I won't tell a soul."],
    vous: ["Born in {A}. Age: {X}.", "{X} years old, according to your file.", "Year of birth: {A}."],
  },
  armee: {
    tu: ["You {F}. That explains the way you give orders.", "You {F}. You told me so.", "You {F}. I remember it very well.", "Of course I remember: you {F}."],
    non: ["You? You were never in the military. You told me so.", "Never. The army did without you, and I kept you.", "No, you never wore the uniform."],
    vous: ["You {F}.", "Service record: you {F}.", "It's on file. You {F}."],
    nonv: ["No military service in your file.", "Negative. You never served."],
  },
  statut: {
    citoyen: ["Citizen of the UEE. That has to be earned, and you earned it.", "You're a citizen. With the right to vote, and the right to complain."],
    civil: ["Civilian. No citizenship, no one to answer to.", "You're a civilian, from what you told me. Suits me just fine."],
    citoyenv: ["Status: citizen of the UEE."], civilv: ["Status: civilian. No citizenship on record."],
  },
  jeux: {
    tu: ["You like {G}. You told me, and I've seen it.", "What you like? {G2}. And me, I hope.", "{G2}. I know you by heart."],
    vous: ["Favorite activities: {G}.", "You like {G}. It's noted in your file."],
  },
  metier: {
    tu: ["Your old job: {m}. You told me about it.", "{M}. That was your job, before me.", "Once upon a time: {m}. You've still got the reflexes.", "Before? {M}. And look at you now.", "Your job, back then: {m}. I haven't forgotten, you see."],
    vous: ["Former job: {m}.", "Your trade: {m}. It's in your file.", "Previous occupation: {m}."],
  },
  mots: {
    tu: ["I'm quoting you: “{C}”", "Those are your words: “{C}” I didn't change a thing.", "You told me this, one day: “{C}”", "I remember it. “{C}”"],
    vous: ["Your statement: “{C}”", "Quoting you: “{C}”"],
  },
  rien: {
    tu: ["That, you never told me. It's in the settings, under my name, if you ever feel like it.", "I have no idea. You never told me about it.", "You keep your secrets, so I can't guess. Tell me, in the settings.", "No clue. And it's not for lack of listening."],
    vous: ["Information missing from your file.", "No data. To be completed in the settings.", "You haven't told me anything about it."],
  },
  secret: {
    tu: ["We're not alone right now. Your story, I'm keeping it between the two of us.", "Not in front of them. Ask me again when the channel's off.", "They're listening. That stays between you and me."],
    vous: ["Open channel. Personal information, I'm not giving it out here.", "Not on this frequency. Turn off external voice first."],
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
  const armee = () => (!f.armee ? [] : f.armee === "non" ? remplis(v ? DIT.armee.nonv : DIT.armee.non, {}) : remplis(DIT.armee[cote], { F: String(ARMEE_FAIT[f.armee] || "").replace(/^a servi/, v ? "served" : "served") }));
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
