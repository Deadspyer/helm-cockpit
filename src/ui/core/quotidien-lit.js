// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Je rentre du travail », « tu t'ennuies ? », « j'ai froid » : reconnaître ce que tu lui dis de tous les jours.
// Une phrase entière, courte, et rien d'autre autour : au moindre doute, c'est null, et l'IA du PC prend la suite.
// Ce module ne touche ni à la page ni au jeu (Fabrication/Quotidien/verifie.mjs l'essaie).
import { plat } from "./util.js";

// Les petits mots qu'on met devant et derrière sans y penser
const DEVANT = [/^(?:iris|dis moi|dis|au fait|bon|ben|bah|eh|he|hey|oh|ah|ouh|pff+|euh|et|mais|alors|sinon|franchement|honnetement|non mais|tu sais quoi|tu sais|bon ben|en vrai|ecoute|allez|voila|ouais|oui|non|ma belle|la|du coup) (?=\S)/,
  /^(?:iris|tell me|say|by the way|well|so|hey|oh|ah|hm+|uh|um|and|but|honestly|you know what|you know|look|listen|okay|ok|yeah|yes|no|man|damn|anyway) (?=\S)/];
const DERRIERE = [/(?<=\S) (?:iris|hein|tu sais|du coup|en fait|la|quand meme|maintenant|en ce moment|aujourd hui|ce soir|s il te plait|stp|moi|toi|ma belle|je crois|je pense|un peu|vraiment|quoi)$/,
  /(?<=\S) (?:iris|you know|now|right now|today|tonight|please|though|then|actually|i think|i guess|a bit|really|too|huh|right)$/];
const MOTS = 14;

// Toutes les façons de lire la phrase : telle quelle, puis sans ce qui l'entoure
export function lectures(brut, en = false) {
  const t = plat(brut), out = [t], d = DEVANT[en ? 1 : 0], f = DERRIERE[en ? 1 : 0];
  let a = t; for (let i = 0; i < 4 && d.test(a); i++) { a = a.replace(d, ""); out.push(a); }
  for (const x of [...out]) { let b = x; for (let i = 0; i < 3 && f.test(b); i++) { b = b.replace(f, ""); out.push(b); } }
  return [...new Set(out)];
}
// sujets : [{ id, f, e }] → le sujet, ou null
export function trouve(brut, sujets, en = false) {
  if (!brut || plat(brut).split(" ").length > MOTS) return null;
  for (const t of lectures(brut, en)) { const s = sujets.find((x) => (en ? x.e : x.f).test(t)); if (s) return s; }
  return null;
}
