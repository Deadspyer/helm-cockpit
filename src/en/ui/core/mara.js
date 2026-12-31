// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La lettre, côté Iris : ce qu'elle dit de l'étiquette, les phrases qui mettent sur la voie, celles qui reviennent sur tes choix,
// et la suite de l'histoire une fois la lettre finie. La page elle-même : core/lettre.js. Sa confiance : core/confiance.js.
import { EN } from "./util.js";
import { LETTRE, SUITE } from "../data/lettre.js";
import { lis, ouvreAvec } from "./serrure.js";
import { CONF } from "./confiance.js";
import * as JOURS from "./quotidien.js";

export const LANGUE = EN ? "en" : "en", T = lis(LETTRE[LANGUE]);
let suite = null; // la fin de l'histoire : fermée tant que le dernier mot n'est pas trouvé
export async function charge() {
  const c = CONF.cle(), s = c ? await ouvreAvec(c, SUITE[LANGUE]).catch(() => null) : null;
  suite = s ? JSON.parse(s) : null;
  await JOURS.charge().catch((e) => console.warn("[iris] phrases du quotidien :", e.message)); // elles suivent l'histoire
}
export const laSuite = () => suite;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// La voix d'Elias effacée : elle n'en parle plus jamais
const elias = (l) => (CONF.sansElias() ? l.filter((s) => !/Elias/.test(s)) : l);
// Celui qui cherche encore : le passage en cours, sinon n'importe lequel
const cherche = () => CONF.actif() || Math.min(6, CONF.ouverts() + 1);
export const indice = (n = cherche()) => elias(T.indices[n - 1] || []);
// « Où es-tu née ? », « qui est Mara ? », « qui était Elias ? », « parle-moi de toi »
export function raconte(sujet) {
  if (sujet === "elias") return CONF.sansElias() ? [T.oubli] : [...T.indices[3], ...T.indices[4]];
  if (sujet === "nee") return T.indices[0];
  if (sujet === "mara") return [...T.indices[0], ...T.indices[1], ...T.indices[2].slice(1), T.ecriture];
  const l = indice(); return l.length ? l : T.indices[2];
}
// Une question sur elle (core/iris-nom.js) : méfiante, elle répond avec un souvenir plutôt qu'une pirouette. Ensuite, une fois sur deux,
// tant qu'il reste un passage à ouvrir → ses phrases, ou null
export function surElle(sujet, sobre) {
  const l = { sigle: [T.indices[2][0]], papiers: [...T.indices[1], ...T.indices[5]], prototype: T.indices[0], ia: T.indices[0], recherche: T.indices[5].slice(0, 1) }[sujet] || [];
  return elias(l).length && (sobre || (CONF.ouverts() < 6 && Math.random() < 0.5)) ? elias(l) : null;
}
// Bloqué depuis cinq soirées : elle redit d'elle-même la phrase qui contient le mot
export const souffle = () => (CONF.actif() && CONF.ouverts() && CONF.bloque() >= 5 ? indice() : []);
// Trois mauvaises réponses à la même question : un petit indice sous la case (core/lettre.js), et la radio s'en mêle (core/radio.js).
// Un passage de radio qui va avec une question se tait tant qu'on n'y est pas. Ensuite il passe au prochain tour, puis de plus en plus
// souvent à chaque erreur. passe : l'épisode qui vient de partir
export const AIDE = 3;
export const lies = () => T.radio[CONF.actif()] || [];
export function radio(passe = 0) {
  const n = CONF.actif(), la = n || CONF.ouverts(), k = CONF.essais(), dus = k >= AIDE ? lies() : [];
  if (dus.includes(passe)) CONF.une("radio" + n);
  return { tus: Object.entries(T.radio).flatMap(([q, l]) => (Number(q) > la ? l : [])), dus, chance: !dus.length ? 0 : CONF.dite("radio" + n) ? Math.min(0.6, 0.2 + (k - AIDE) * 0.05) : 1 };
}
// Ce qu'elle ressort de tes choix, à partir du lendemain
export function rappels() {
  const l = [];
  for (let n = 1; n <= 5; n++) if (CONF.choix(n) != null && CONF.lendemain(n)) l.push(...(T.rappels[(CONF.choix(n) ? "m" : "b") + n] || []));
  return elias(l);
}

// ------------------------------------------------------------------ la suite de l'histoire
const etat = () => (!suite ? null : CONF.livree() ? "livree" : CONF.amoureuse() ? "aime" : CONF.attachee() ? "attachee" : null);
const CHANCE = { livree: [{ calme: 0.55, fait: 0.5 }, { calme: 0.5, fait: 0.4 }, { calme: 0.4, fait: 0.25 }, { calme: 0.3, fait: 0.15 }], aime: { calme: 0.4, fait: 0.12 }, attachee: { calme: 0.3, fait: 0 } };
const SITU = { livree: [1, 0.9, 0.7, 0.5], aime: 0.5, attachee: 0.4 };
// Ses phrases pour ce moment : hello, landGood, dead, calme, fait, radio… Aucune : elle parle comme d'habitude
export function fin(quoi, toujours = false) {
  const e = etat();
  if (!e || (CONF.enTreve() && quoi !== "radio")) return [];
  const k = CONF.etape(), l = (e === "livree" ? suite.livree[k] : suite[e])[quoi] || [];
  const de = (x) => (Array.isArray(x) ? x[k] : x), c = de(CHANCE[e])[quoi] ?? de(SITU[e]);
  return l.length && (toujours || Math.random() < c) ? l : [];
}
// Toutes celles que sa voix peut préparer maintenant : jamais avant que l'histoire en soit là
export function dites() {
  const l = [...T.indices.flat(), T.ecriture, T.pourquoi, T.oubli, T.pyro, T.lendemain, ...T.commente.filter(Boolean), ...T.non, ...T.nonBlague, ...T.presque.map((p) => p.r), ...Object.values(T.rappels).flat(), ...Object.values(T.dit).flatMap((d) => [...d.d, ...d.b]), ...T.choix.flatMap((c) => [c.avant, ...c.l.map((x) => x[1])]).filter(Boolean), ...T.accueil];
  return [...new Set(l)];
}
export function ditesFin() {
  const e = etat();
  if (!suite) return [];
  const plat = (o) => Object.values(o).flat();
  if (!e) return [...suite.signe, ...suite.froid, ...suite.retour];
  return e === "livree" ? [...suite.retour, ...suite.pardon, ...plat(suite.livree[CONF.etape()])] : plat(suite[e]);
}
export { pick };
