// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Mes phrases : tes propres façons de donner un ordre (« sors les papattes »), rangées dans la base de Helm
// (table voice_phrases). Une phrase = une action, prise dans la liste fermée des ordres de Helm : on ajoute
// des mots, jamais une commande nouvelle ni une suite de commandes. La phrase entière doit correspondre.
import { bus, plat, ecart, EN } from "./util.js";

const H = window.helm;
export const MAX = 200; // phrases gardées
let liste = []; // { id, phrase, action, cle }
export const proposee = { t: "" }; // « Tu veux que je la retienne ? » : la phrase à mettre dans la page

// ------------------------------------------------------------------ comparaison souple
// Whisper n'écrit pas toujours pareil (« sors », « sort », « papattes », « papates ») : on compare une forme
// simplifiée, sans accents, sans petits mots, avec les sons proches ramenés à la même écriture.
const PETITS = new Set("le la les l un une des du de d mon ma mes ton ta tes son sa ses ce cet cette ces moi toi me te m t s il elle on y en et bon alors allez hop vas va euh heu hein stp svp plait please iris merci peux tu veux".split(" "));
const CHIFFRES = { deux: "2", trois: "3", quatre: "4", cinq: "5", six: "6", sept: "7", huit: "8", neuf: "9", dix: "10", vingt: "20", trente: "30", cent: "100", ...(EN && { one: "1", two: "2", three: "3", four: "4", five: "5", seven: "7", eight: "8", nine: "9", ten: "10", twenty: "20", thirty: "30" }) };
const sans = (x, re, min) => { const y = x.replace(re, ""); return y.length >= min ? y : x; };
function son(m) {
  if (CHIFFRES[m]) return CHIFFRES[m];
  if (/\d/.test(m)) return m;
  let x = m.replace(/ph/g, "f").replace(/qu/g, "k").replace(/c(?=[eiy])/g, "s").replace(/ch/g, "§").replace(/[cq]/g, "k").replace(/§/g, "ch").replace(/y/g, "i")
    .replace(/eau|au/g, "o").replace(/ai|ei/g, "e").replace(/(.)\1+/g, "$1");
  // Terminaisons muettes : « sors, sort », « rentre, rentrer, rentrez », « pied, pieds »
  return sans(sans(sans(x, /[sx]$/, 2), /(ent|ez|er|e)$/, 3), /[td]$/, 2) || m;
}
// Mots utiles d'une phrase, sous leur forme simplifiée (rien d'utile : on garde tout)
export function mots(texte) {
  const tous = plat(texte).split(" ").filter(Boolean), l = tous.filter((m) => !PETITS.has(m));
  return (l.length ? l : tous).map(son);
}
export const cle = (texte) => mots(texte).join(" ");
// Même phrase à une lettre près, sur les mots assez longs seulement : « avant » et « arrière » ne se confondent
// jamais, et une négation (« ne sors pas… ») ne correspond pas.
function proche(a, b) {
  if (a.length !== b.length) return 99;
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    if (Math.min(a[i].length, b[i].length) < 5 || a[i][0] !== b[i][0]) return 99;
    const e = ecart(a[i], b[i]);
    if (e > 1) return 99;
    n += e;
  }
  return n > 1 ? 99 : n;
}

// ------------------------------------------------------------------ recherche
// strict : la même phrase, aux petits mots près. Sinon : une lettre d'écart admise.
export function trouve(texte, strict = false) {
  if (!liste.length) return null;
  const m = mots(texte), k = m.join(" ");
  if (!k) return null;
  const x = liste.find((p) => p.cle === k);
  if (x || strict) return x || null;
  const l = liste.map((p) => ({ p, n: proche(p.cle.split(" "), m) })).filter((y) => y.n < 99).sort((a, b) => a.n - b.n);
  // Deux phrases aussi proches pour deux actions différentes : dans le doute, rien
  if (!l.length || (l[1] && l[1].n === l[0].n && l[1].p.action !== l[0].p.action)) return null;
  return l[0].p;
}

// Une phrase peut-elle être ajoutée ? null, ou ce qui ne va pas, en clair
const INTERDITS = /^(oui|ouais|non|ok|okay|stop|chut|merci|salut|bonjour|bonsoir|iris|silence|pause|attends?)$/;
export function defaut(texte, sauf = 0) {
  const p = plat(texte), m = mots(texte);
  if (p.length < 3) return "Écris au moins un mot.";
  if (p.length > 80 || p.split(" ").length > 7) return "Trop long : sept mots au plus, sinon elle la prendra pour une conversation.";
  if (INTERDITS.test(p)) return "Ce mot revient trop souvent en parlant : ajoute un deuxième mot.";
  if (m.length === 1 && m[0].length < 4) return "Un seul mot aussi court partirait tout seul : ajoute un deuxième mot.";
  if (liste.length >= MAX && !sauf) return `${MAX} phrases, c'est le maximum : retire-en une.`;
  return null;
}
export const deja = (texte, sauf = 0) => { const k = cle(texte); return liste.find((p) => p.id !== sauf && (p.cle === k || proche(p.cle.split(" "), k.split(" ")) < 99)) || null; };

// ------------------------------------------------------------------ base
export const toutes = () => liste;
export async function charge() {
  try { liste = ((await H.phrases.all()) || []).map((p) => ({ id: p.id, phrase: p.phrase, action: p.action, cle: cle(p.phrase) })); }
  catch (e) { console.warn("[phrases]", e.message); }
  bus.emit("phrases");
  return liste;
}
export async function garde(phrase, action, id = 0) {
  const r = await H.phrases.put({ id, phrase: String(phrase).trim().replace(/\s+/g, " "), action });
  await charge();
  return r;
}
export async function retire(id) { const r = await H.phrases.del(id); await charge(); return r; }
