// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La consigne d'Iris pour l'IA locale, à l'intérieur de la place disponible. brain.js coupe un message trop long par la fin :
// avant la 6.9, une mémoire bien remplie effaçait ses règles. Ici ce sont les souvenirs qui se serrent, et les règles passent d'abord.
export const MAX = 5800; // sous la limite de brain.js (SYSTEME_MAX)

// Les derniers éléments qui tiennent dans n caractères, dans leur ordre ; premiers : pareil, en partant du début
export function derniers(l, n, sep = " ; ") { const r = []; let c = 0; for (let i = l.length - 1; i >= 0; i--) { c += l[i].length + sep.length; if (c > n) break; r.unshift(l[i]); } return r.join(sep); }
export function premiers(l, n, sep = " ; ") { const r = []; let c = 0; for (const x of l) { c += x.length + sep.length; if (c > n) break; r.push(x); } return r.join(sep); }

// debut, regles, fin : toujours entiers. histoire, jour, vie : (place) => texte, chacun respecte la place qu'on lui donne
export function compose({ debut, regles, fin, histoire, jour, vie }) {
  let reste = MAX - debut.length - regles.length - fin.length;
  const prend = (f, part) => { const s = f ? String(f(Math.max(0, Math.floor(reste * part))) || "") : ""; reste -= s.length; return s; };
  const h = prend(histoire, 0.45), j = prend(jour, 0.55), v = prend(vie, 1);
  return debut + regles + h + v + j + fin;
}
