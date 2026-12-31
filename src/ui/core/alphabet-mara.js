// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'écriture de la lettre, dessinée à la volée.
// Principe repris de l'écriture banu du jeu (la voyelle entoure la consonne), dessin entièrement à nous : aucun signe ni police de CIG.
// Le texte se traduit vraiment, lettre par lettre. Les accents et les majuscules se perdent.
const T = Math.PI / 180, R = 8.6, n = (x) => Math.round(x * 10) / 10;
const point = (x, y) => `M${n(x - 0.1)} ${n(y)}h.2`;
// Un anneau, ouvert de 100° autour de chaque angle donné
const anneau = (...trous) => {
  if (!trous.length) return `M${R} 0A${R} ${R} 0 1 1 ${-R} 0A${R} ${R} 0 1 1 ${R} 0`;
  const l = trous.sort((a, b) => a - b); let d = "";
  l.forEach((t, k) => { const a = t + 50, b = (k + 1 < l.length ? l[k + 1] : l[0] + 360) - 50; d += `M${n(R * Math.cos(a * T))} ${n(R * Math.sin(a * T))}A${R} ${R} 0 ${b - a > 180 ? 1 : 0} 1 ${n(R * Math.cos(b * T))} ${n(R * Math.sin(b * T))}`; });
  return d;
};
// Angles vus à l'écran : 0 à droite, 90 en bas, 180 à gauche, 270 en haut
export const VOYELLES = { a: anneau(), e: anneau(0), i: anneau(270), o: anneau(180), u: anneau(90), y: anneau(0, 180) };
// Cinq traits, et quatre façons de les marquer : seul, un point, deux points, un pied
const TRAITS = [
  { d: "M0 -4.4V4.4", p: [[-3.4, 0], [3.4, 0]], pied: "M-2.8 4.4H2.8" },
  { d: "M-4.4 0H4.4", p: [[0, -3.4], [0, 3.4]], pied: "M4.4 -2.8V2.8" },
  { d: "M-3.3 3.3L3.3 -3.3", p: [[-2.7, -2.7], [2.7, 2.7]], pied: "M1.2 -5.2L5.2 -1.2" },
  { d: "M-3.3 -3.3L3.3 3.3", p: [[2.7, -2.7], [-2.7, 2.7]], pied: "M1.2 5.2L5.2 1.2" },
  { d: "M-4.2 -2A4.4 4.4 0 0 0 4.2 -2", p: [[0, -2.2], [0, 5.4]], pied: "M0 2.2V6" },
];
export const CONSONNES = {};
[..."bcdfghjklmnpqrstvwxz"].forEach((c, k) => { const t = TRAITS[Math.floor(k / 4)], m = k % 4; CONSONNES[c] = t.d + (m === 1 ? point(...t.p[0]) : m === 2 ? point(...t.p[0]) + point(...t.p[1]) : m === 3 ? t.pied : ""); });
// Les chiffres : un montant, des encoches à droite pour 1 à 4, une à gauche pour 5, un point en haut pour 0
export const CHIFFRES = {};
for (let c = 0; c < 10; c++) CHIFFRES[c] = "M-1 -8V8" + (c ? "" : "M2.6 -7.9h.2") + (c >= 5 ? "M-1 0H-6" : "") + [0, 1, 2, 3].slice(0, c % 5).map((k) => `M-1 ${-6 + k * 4}H5`).join("");
// Les guillemets par leur numéro : la copie anglaise de Helm remplace les autres
const OUVRE = String.fromCharCode(171), FERME = String.fromCharCode(187);
const PONCT = { ".": "M0 6.9h.2", ",": "M1.2 5L-.6 9", "'": "M.6 -8.6V-4.6", ":": "M0 -2.9h.2M0 5.9h.2", "?": "M-2 -5A2.6 2.6 0 1 1 .6 -1.6V1.5M.5 6.9h.2", [OUVRE]: "M1.5 -4L-2 0L1.5 4", [FERME]: "M-1.5 -4L2 0L-1.5 4", "-": "M-2.4 0H2.4", "!": "M0 -7V2M0 6.9h.2" };

export const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[’]/g, "'").replace(/“ ?/g, OUVRE).replace(/ ?”/g, FERME).replace(/\s+/g, " ").trim();
// Un mot → ses signes : { t: ce qu'il dit, d: son dessin, l: sa largeur }
export function signes(mot) {
  const s = simple(mot), r = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (CONSONNES[c]) { const v = VOYELLES[s[i + 1]] ? s[++i] : ""; r.push({ t: c + v, d: CONSONNES[c] + (v ? VOYELLES[v] : ""), l: v ? 21 : 14 }); }
    else if (VOYELLES[c]) r.push({ t: c, d: VOYELLES[c], l: 21 });
    else if (CHIFFRES[c]) r.push({ t: c, d: CHIFFRES[c], l: 15 });
    else if (PONCT[c]) r.push({ t: c, d: PONCT[c], l: 8 });
    else throw new Error("pas de signe pour « " + c + " »");
  }
  return r;
}
// Dessin → texte, pour vérifier qu'une page se traduit
export const LIRE = new Map();
for (const c in CONSONNES) { LIRE.set(CONSONNES[c], c); for (const v in VOYELLES) LIRE.set(CONSONNES[c] + VOYELLES[v], c + v); }
for (const L of [VOYELLES, CHIFFRES, PONCT]) for (const c in L) LIRE.set(L[c], c);
