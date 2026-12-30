// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Ne mets rien dans la soute du haut », « cette partie-là, je ne peux pas l'utiliser » : quelle partie d'un vaisseau le joueur
// veut garder vide, ou remplir de nouveau. Rien que du calcul : c'est core/iris-cargo.js qui règle la soute.
import { plat } from "./util.js";

const DEB = "^(?:(?:tiens|bon|alors|et|ok|bah|ben|non|en fait|typiquement|du coup|finalement|je crois que|je veux que tu|il faut que tu|tu peux|peux tu|dis que) )*";
const VIDE = "(?:plus )?(?:rien(?: du tout)?|aucune caisse|pas (?:de|des) caisses?)", MET = "(?:ne |n )?(?:y )?(?:mets?|mettre|mettes|charges?|charger|poses?|poser|ranges?|ranger|veux|veut)(?: moi)?";
const QUI = "(?:(?:je|on|tu|il faut) )?", DANS = "(?:dans|sur|a|au|en|de)", SERT = "(?:utiliser|remplir|charger|me servir (?:de|du|d)|m en servir|se servir (?:de|du|d)|y mettre (?:de |des )?caisses?|y acceder|acceder (?:a|au))";
const FERME = [
  `${QUI}${MET} ${VIDE} (${DANS} .+)$`, `(${DANS} .+?) ${QUI}${MET} ${VIDE}$`, `(.+?) (?:je|on|tu) ${MET} ${VIDE}(?: dedans| dessus)?$`, `rien (${DANS} .+)$`,
  `${QUI}(?:ne |n )?(?:peux|peut|veux|veut|faut)? ?pas ${SERT} (.+)$`, `${QUI}(?:ne |n )?(?:utilises?|utiliser|prends?|remplis|charges?) (?:pas|plus) (.+)$`,
  `(.+?) (?:je|on) (?:ne |n )?(?:peux|peut|veux|veut) pas (?:l |la |les |le )?${SERT}$`, `(.+?) (?:je|on) (?:ne |n )?(?:l |la |les )?utilise pas$`, `(.+?) (?:est|sont) (?:inutilisables?|pas utilisables?|pas accessibles?|inaccessibles?|condamnee?s?)$`,
  `(?:laisses?|laisser|gardes?|garder) (.+?) vides?$`, `(?:laisses?|gardes?) vides? (.+)$`, `(?:evites?|condamnes?|oublies?) (.+)$`,
].map((s) => new RegExp(DEB + s));
const OUVRE = [
  `${QUI}(?:re)?(?:mets?|mettre|charges?) (?:des|les) caisses? (${DANS} .+)$`, `${QUI}(?:peux|peut) (?:de nouveau |maintenant |a nouveau )?(?:re)?utiliser (.+)$`, `(?:re)?(?:utilises?|utiliser|remplis) (?:de nouveau |a nouveau )?(.+)$`, `(?:reprends|remets) (.+)$`,
].map((s) => new RegExp(DEB + s));
// Les mots d'un endroit, ramenés à un seul. Un autre mot dans la phrase : elle ne parle pas de la soute
const DIR = { avant: "avant", devant: "avant", nez: "nez", arriere: "arriere", derriere: "arriere", fond: "arriere", gauche: "gauche", droite: "droite", droit: "droite", milieu: "centre", centre: "centre", centrale: "centre", haut: "haut", haute: "haut", hauteur: "haut", dessus: "haut", superieure: "haut", bas: "bas", basse: "bas", dessous: "bas", inferieure: "bas", elevateur: "elevateur", lift: "elevateur", ascenseur: "elevateur", securise: "securisee", securisee: "securisee", securises: "securisee", securisees: "securisee", secure: "securisee", coffre: "securisee", coffres: "securisee", principale: "principale" };
const CREUX = new Set("la le les l un une de du des d a au aux en sur dans cette ces ce celle celles celui partie parties soute soutes stockage stockages compartiment compartiments grille grilles cote zone section espace est qui sont ci tout toute petit petits petite petites cargo ici dedans bien y il".split(" "));
const PARTIE = /\b(?:soutes?|parties?|stockages?|compartiments?|coffres?|grilles?|elevateur|zone|section)\b/, CETTE = /\b(?:cette|ces|celles?|celui|ici|la dedans|dedans)\b/;
const AXE = { nez: "v", avant: "v", arriere: "v", gauche: "u", droite: "u", haut: "h", bas: "h" };

// « la soute avant gauche et la C » → [["avant", "gauche"], ["C"]]. « à l'avant et en hauteur » : un seul endroit
function endroits(x) {
  const l = [];
  for (const bout of x.split(" and ")) {
    const m = /(?:^|\b(?:soutes?|parties?|la) )([a-km-z])$/.exec(bout), t = m ? bout.slice(0, -1) : bout, d = [];
    for (const w of t.split(" ").filter(Boolean)) { if (DIR[w]) d.push(DIR[w]); else if (!CREUX.has(w)) return null; }
    if (t !== bout) d.push(m[1].toUpperCase());
    const p = l[l.length - 1]; if (p && p.length === 1 && d.length === 1 && AXE[p[0]] && AXE[d[0]] && AXE[p[0]] !== AXE[d[0]] && !PARTIE.test(bout)) p.push(d[0]); else if (d.length) l.push(d);
  }
  return l;
}
// navire(mots) : le vaisseau reconnu, ou null. → null, ou { vide, l : les endroits, cette, toutes, x : le vaisseau dit, sur : la phrase parle bien d'une soute }
export function comprend(t, navire) {
  let x = null, s = t; const m = new RegExp(`${DEB}(?:sur|dans|pour) (?:(?:le|la|l|mon|ma) )?(.+?) ((?:je|on|tu|ne|n|mets|rien|cette|la partie|la soute|laisse|garde|evite|utilise) .+|(?:je|on) .+)$`).exec(t); if (m && (x = navire(m[1]))) s = m[2];
  for (const [vide, L] of [[true, FERME], [false, OUVRE]]) for (const re of L) {
    const r = re.exec(s); if (!r) continue; let c = r[1];
    const d = /^(.+) (?:du|de|sur|dans)(?: (?:l|le|la|mon|ma))? (.+)$/.exec(c), n = d && !x && !DIR[d[2]] && navire(d[2]); if (n) { x = n; c = d[1]; }
    if (/^(?:dans |sur )?(?:toutes|tout)\b/.test(c) && !vide) { if (/^(?:dans |sur )?(?:toutes les (?:soutes|parties|grilles)|toute la soute|tout le (?:cargo|stockage))$/.test(c)) return { vide, l: [], toutes: true, x, sur: true }; continue; }
    const l = endroits(c); if (!l) continue; const sur = PARTIE.test(c), cette = !l.length && CETTE.test(c); if (!l.length && !cette) continue;
    if (!sur && !cette && (/^rien/.test(s.replace(new RegExp(DEB), "")) || !vide)) continue; // « rien à gauche », « remets à gauche » : pas assez clair
    return { vide, l, cette, x, sur };
  }
  return null;
}

// Les soutes désignées, par leur numéro. D'abord leur nom, sinon leur place : la partie du haut de l'Ironclad s'appelle « sécurisée »
export function lesquelles(l, S, place) {
  const mi = (s, k) => s[k] + s["l" + k] / 2, bas = Math.min(...S.map((s) => s.h)), V = S.map((s) => mi(s, "v")), a = Math.min(...V), z = Math.max(...V), q = (z - a) / 4;
  const nomme = (s, w) => { const n = plat(s.nom).split(" "); return w.length === 1 ? s.nom === w : n.includes(w) || (w === "centre" && n.includes("milieu")); };
  const la = { nez: (s) => mi(s, "v") === a, avant: (s) => q > 0.5 && mi(s, "v") <= a + q, arriere: (s) => q > 0.5 && mi(s, "v") >= z - q, gauche: (s) => mi(s, "u") > 0.75, droite: (s) => mi(s, "u") < -0.75, centre: (s) => Math.abs(mi(s, "u")) <= 0.75, haut: (s) => s.h > bas + 1, bas: (s) => s.h <= bas + 1 };
  const pris = new Set();
  for (const mots of l) {
    const par = (f) => S.map((s, i) => i).filter((i) => mots.every((w) => f(S[i], w))); let r = par(nomme);
    if (!r.length && place) r = par((s, w) => (la[w] ? la[w](s) : nomme(s, w))); if (r.length === S.length) r = [];
    for (const i of r) pris.add(i);
  }
  return [...pris].sort((x, y) => x - y);
}
