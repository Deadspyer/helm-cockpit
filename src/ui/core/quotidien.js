// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Iris, tous les jours : elle répond tout de suite à ce qu'on dit de tout et de rien, avec des mots qui suivent sa confiance.
//  · Ce qu'elle reconnaît : data/quotidien.js. Ce qu'elle répond : data/quotidien-fr.js ou -en.js, chargé après le démarrage.
//  · Les stades d'après la lettre restent fermés tant que l'histoire n'en est pas là (core/serrure.js).
//  · Rien ici ne commande le jeu : un ordre reconnu passe toujours avant (core/assistant.js).
import { EN } from "./util.js";
import { lis, ouvreAvec } from "./serrure.js";
import { trouve } from "./quotidien-lit.js";
import { SUJETS } from "../data/quotidien.js";
import { CONF } from "./confiance.js";
import { S } from "./store.js";

export const COMPLICE = 0.65; // la confiance à partir de laquelle elle te charrie comme quelqu'un qui te connaît
let jours = null, suite = null, brut = null;
// {beau|belle} : la première forme pour un pilote homme, la seconde pour une femme (Réglages › Iris › Tu es), en anglais aussi
const accorde = (s) => { const n = S("user.gender", "homme") === "femme"; return s.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (m, h, f) => (n ? f : h)); };

// À appeler au démarrage, puis quand la lettre se termine ou repart de zéro
export async function charge() {
  brut = brut || (await import(EN ? "../data/quotidien-en.js" : "../data/quotidien-fr.js"));
  jours = jours || lis(brut.JOURS);
  const c = CONF.cle(), s = c ? await ouvreAvec(c, brut.SUITE).catch(() => null) : null;
  suite = s ? JSON.parse(s) : null;
}
// → { id, coeur } ou null
export const comprend = (texte) => (jours ? trouve(texte, SUJETS, EN) : null);

// Où elle en est avec toi. boude : elle boude ou elle est fâchée
// doux : il vient de lui confier quelque chose de grave (core/detresse.js), elle ne le taquine pas et ne lui tient rigueur de rien
export function stade({ militaire = false, boude = false, doux = false } = {}) {
  if (doux) return "c";
  if (militaire) return "v";
  if (CONF.livree() && !CONF.enTreve()) return CONF.etape() < 2 ? "f" : "g";
  if (CONF.sobre()) return "m";
  if (boude) return "b";
  if (CONF.amoureuse()) return "a";
  if (CONF.attachee()) return "t";
  return CONF.part() >= COMPLICE ? "k" : "c";
}
// Quand elle a fait le tour de ses phrases : celles du stade d'à côté, jamais au-dessus de sa confiance
const VOISIN = { a: "k", k: "c", t: "c", g: "c", f: "m", b: "m", c: "", m: "", v: "" };
function lignes(x, s, piquante) {
  const de = (o) => (o ? [...(o[s] || []), ...(o[s + (piquante ? "p" : "d")] || [])] : []);
  return x(suite) || x(jours) ? [...de(x(jours)), ...de(x(suite))].map(accorde) : [];
}
// fraiches : garde celles qu'elle n'a pas dites depuis longtemps (assistant.js) → la liste où choisir
function choisit(x, s, piquante, fraiches, toujours = true) {
  const siennes = lignes(x, s, piquante), l = fraiches(siennes);
  if (l.length) return l;
  const v = VOISIN[s] ? fraiches(lignes(x, VOISIN[s], piquante)) : [];
  return v.length || !toujours ? v : siennes;
}
export const reponses = (id, etat, fraiches = (l) => l) => choisit((o) => o && o.r[id], stade(etat), etat.piquante, fraiches);
// Ce qu'elle dit d'elle-même : calme, hello, seat, landGood, landHard, dead, qtStart, contract, quitter. Méfiante, elle ne meuble pas
export function moment(quoi, etat, fraiches = (l) => l) {
  const s = stade(etat);
  return s === "m" ? [] : choisit((o) => o && o.moments[quoi], s, etat.piquante, fraiches, false);
}
// Toutes celles que sa voix peut préparer maintenant : son stade, et quand elle boude. tout : pour le pack, tous les stades ouverts
export function dites({ militaire = false, piquante = false, tout = false } = {}) {
  if (!jours) return [];
  const s = stade({ militaire }), garde = (k) => (militaire ? k === "v" : k !== "v" && (!/[dp]$/.test(k) || k.endsWith(piquante ? "p" : "d")) && (tout || k[0] === s || k === "b"));
  const de = (o) => (o ? [...Object.values(o.r), ...Object.values(o.moments)].flatMap((st) => Object.entries(st).filter(([k]) => garde(k)).flatMap(([, l]) => l)) : []);
  return [...new Set([...de(jours), ...de(suite)].map(accorde))];
}
// Son visage pour la phrase : une peine reste une peine, à tous les stades
export const visage = (s, coeur) => (coeur ? "inquiete" : { a: "tendresse", k: "malice", c: "contente", t: "tendresse", g: "moquerie", f: "agacee", b: "boudage-leger" }[s] || "");
