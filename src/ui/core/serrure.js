// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les mots de passe de la lettre et ce qu'ils ouvrent. Helm ne connaît pas les réponses : il reconnaît la bonne, c'est tout.
// Chaque mot ouvre une petite clé, rangée avec lui ; celle du dernier passage déchiffre la suite de l'histoire.
// Le même code sert à fabriquer data/lettre.js, hors de l'application. Rien ici n'est un secret du joueur.
const TOURS = 120000, enc = new TextEncoder(), dec = new TextDecoder(), C = () => globalThis.crypto.subtle;
export const b64 = (u) => { let s = ""; const a = new Uint8Array(u); for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
export const de64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// « l'Étoile ! » → « etoile » : ni majuscules, ni accents, ni ponctuation, ni petit mot devant
export function nu(texte) {
  let t = String(texte || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  for (let i = 0; i < 3; i++) t = t.replace(/^(?:l|d|le|la|les|un|une|des|du|de|a|au|aux|en|the|an|to|in|at|on|it s|c est)\s+(?=\S)/, "");
  return t;
}
async function cleDe(mot, sel) {
  const k = await C().importKey("raw", enc.encode(mot), "PBKDF2", false, ["deriveKey"]);
  return C().deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("helm.lettre." + sel), iterations: TOURS }, k, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
}
const parCle = (s) => C().importKey("raw", de64(s), "AES-GCM", false, ["encrypt", "decrypt"]);
export async function ferme(cle, texte, iv) { return b64(iv) + "." + b64(await C().encrypt({ name: "AES-GCM", iv }, cle, enc.encode(texte))); }
export async function ouvre(cle, paquet) {
  const [iv, d] = paquet.split(".");
  try { return dec.decode(await C().decrypt({ name: "AES-GCM", iv: de64(iv) }, cle, de64(d))); } catch { return null; }
}
// Une serrure par mot accepté, qui contient la clé du passage
export const serrure = async (mot, n, contenu, iv) => ferme(await cleDe(nu(mot), n), contenu, iv);
// → la clé du passage n si le mot est bon, sinon null
export async function essaie(texte, n, serrures) {
  const m = nu(texte);
  if (!m) return null;
  const k = await cleDe(m, n);
  for (const s of serrures) { const r = await ouvre(k, s); if (r) return r; }
  return null;
}
export const fermeAvec = async (cle, texte, iv) => ferme(await parCle(cle), texte, iv);
export const ouvreAvec = async (cle, paquet) => ouvre(await parCle(cle), paquet);

// La lettre, elle, n'est pas secrète : ses signes se traduisent à la main. Elle n'est qu'illisible d'un coup d'œil dans le code
const TOUR = [77, 97, 114, 97, 50, 57, 53, 49];
export const brouille = (u) => u.map((x, i) => x ^ TOUR[i % 8] ^ ((i * 31) & 255));
export const range = (o) => b64(brouille(enc.encode(JSON.stringify(o))));
export const lis = (s) => JSON.parse(dec.decode(brouille(de64(s))));
