// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les marques de l'écran CARTE. Helm est la barre d'un navire : la carte se balise comme une carte marine. Chaque lieu est une balise plantée
// sur son mât, son nom écrit sur le pavillon. Un dessin par sorte de lieu, le même sur la carte et dans la liste. Dessins faits pour Helm, sur une grille de 24.
const TOUR = Math.PI * 2, NUIT = "#04121a", VISE = "#58f0d8", ICI = "#ffd27a", CLAIR = "#eaf8ff", FIN = "600 16px Rajdhani, sans-serif";

// p : surfaces pleines, l : traits (e : épaisseur, d : tirets), c : couleur
export const SORTES = {
  ville: { c: "#ffd27a", p: "M9.4 12a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0z", l: "M5.4 12a6.6 6.6 0 1 0 13.2 0a6.6 6.6 0 1 0-13.2 0M12 1.4V22.6M2.8 6.7L21.2 17.3M21.2 6.7L2.8 17.3", e: 2.1 }, // la barre
  station: { c: "#8fdcff", l: "M9 5A7.6 7.6 0 0 1 15 5M19 9A7.6 7.6 0 0 1 19 15M15 19A7.6 7.6 0 0 1 9 19M5 15A7.6 7.6 0 0 1 5 9", e: 5 }, // la bouée couronne
  relais: { c: "#a9c4e6", p: "M9.7 8.8h4.6L16.4 22H7.6zM9.6 3h4.8v4H9.6zM7.6 5L1 1.8v6.4zM16.4 5L23 1.8v6.4z" }, // le phare
  plateforme: { c: "#8fdcff", p: "M1.4 10.4h21.2L18.8 19H5.2zM6 5h3.4v4H6zM14.6 5H18v4h-3.4z" }, // le ponton
  poste: { c: "#d5e6ee", p: "M7.2 2.6L22 8 7.2 13.4z", l: "M5.4 2.4V22", e: 2.4 }, // le fanion
  mine: { c: "#f3b183", p: "M4.4 2.6h15.2v3.6H4.4zM6 8h12l-1.7 4.4H7.7zM8.4 14.2h7.2L12 22.6z" }, // le foret
  garde: { c: "#b3b8ff", l: "M4 11.6L12 5l8 6.6M4 19.4l8-6.6 8 6.6", e: 3.4 }, // les galons
  abri: { c: "#9fe3bd", p: "M6.8 8.6h10.4l1.5 9.8H5.3zM4.6 20h14.8v2.4H4.6z", l: "M8.4 7.4a3.6 4.6 0 0 1 7.2 0", e: 2.2 }, // la lanterne
  roche: { c: "#d8c7a6", p: "M8 3.4l7.6-1 5.8 6-1.4 9-7.4 4.2-8-3.6L2.6 9.8z" },
  ceinture: { c: "#d8c7a6", p: "M1.4 14.6l3.8-4.4 4.6 1.6.2 4.8-4.6 2.6zM8.8 6.6l3.6-3 4.2 1.4-.4 4.2-4.6 1.2zM14.4 13.6l4.2-3 4.2 3-1.2 5-5.4.8z" },
};
export function sorte(x) {
  if (x.cei) return "ceinture"; if (x.g === "Ville") return "ville"; if (/ast/i.test(x.g)) return "roche"; if (x.g === "Station") return "station";
  if (/^Comm Array/.test(x.n)) return "relais"; if (/SecurityCenter|Security Post/.test(x.n) || x.g === "Poste de sécurité") return "garde"; if (/OLP$/.test(x.n) || x.g === "Plateforme") return "plateforme"; if (x.g === "En orbite") return "station";
  return x.g === "Mine" ? "mine" : x.g === "Abri" ? "abri" : "poste";
}
// Un point de Lagrange : une rose des vents, cerclée s'il y a une station. Ton repère : une ancre à ta couleur, posée sur l'endroit exact
const LAG = { p: "M12 .8L14.5 9.5 23.2 12 14.5 14.5 12 23.2 9.5 14.5 .8 12 9.5 9.5z" }, LAG_ST = { ...LAG, l: "M4.8 12a7.2 7.2 0 1 0 14.4 0a7.2 7.2 0 1 0-14.4 0", e: 1.9 };
const ANCRE = { p: "M1.4 17.4L3 11.8l4.4 3.6zM22.6 17.4L21 11.8l-4.4 3.6z", l: "M9.6 4.2a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M12 6.8V22M7.4 10h9.2M4 15c1.2 4.2 4.2 7 8 7s6.8-2.8 8-7", e: 2.3 };
// Là où tu es mort : un crâne, sur le pavillon noir
export const CRANE = "M12 1.4C6 1.4 2.4 5.3 2.4 10.4c0 2.6.9 4.4 2.4 5.6.6.5.8 1.1.9 1.9l2.1.9v3.4h8.4v-3.4l2.1-.9c.1-.8.3-1.4.9-1.9 1.5-1.2 2.4-3 2.4-5.6 0-5.1-3.6-9-9.6-9zM5.4 9.6l5.2 2-.5 3.1c-1.5 1.1-3.7.8-4.5-1.1zM18.6 9.6l-5.2 2 .5 3.1c1.5 1.1 3.7.8 4.5-1.1zM12 14.9l1.5 2.9h-3zM9.9 19.4h.9v2.8h-.9zM13.2 19.4h.9v2.8h-.9z";
// Dans la liste
export function puce(x) {
  if (x.mort) return `<i class="ct-p ct-crane" style="--c:#ffb3ab"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${CRANE}"/></svg></i>`;
  const s = x.id ? ANCRE : x.lag ? (x.st ? LAG_ST : LAG) : SORTES[sorte(x)], c = x.id ? x.c : x.lag ? (x.st ? "#8fdcff" : "#80b0c8") : s.c;
  return `<i class="ct-p" style="--c:${c}"><svg viewBox="0 0 24 24">${s.p ? `<path d="${s.p}"/>` : ""}${s.l ? `<path class="tr" d="${s.l}" stroke-width="${s.e}"/>` : ""}</svg></i>`;
}

// ------------------------------------------------------------------ sur la carte
const chemins = new Map(), chemin = (d) => { let p = chemins.get(d); if (!p) chemins.set(d, (p = new Path2D(d))); return p; };
const lueur = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, col + "88"); g.addColorStop(1, col + "00"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TOUR); c.fill(); };
// Un dessin, d'abord cerné de nuit pour rester lisible sur une planète claire
function trace(c, s, x, y, t, col, bas = 12) {
  c.save(); c.translate(x - t / 2, y - (t * bas) / 24); c.scale(t / 24, t / 24); c.lineCap = c.lineJoin = "round"; c.strokeStyle = NUIT; const b = 84 / t;
  if (s.p) { c.lineWidth = b; c.stroke(chemin(s.p)); } if (s.l) { c.lineWidth = s.e + b; c.stroke(chemin(s.l)); }
  c.fillStyle = c.strokeStyle = col; if (s.p) c.fill(chemin(s.p)); if (s.l) { c.lineWidth = s.e; c.stroke(chemin(s.l)); } c.restore();
}
const trait = (c, x0, y0, x1, y1, col, l) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineCap = "round"; c.strokeStyle = "#04121acc"; c.lineWidth = l + 2.6; c.stroke(); c.strokeStyle = col; c.lineWidth = l; c.stroke(); };
// Le pavillon : la balise puis le nom, vers la droite (cote 1) ou la gauche (-1), posés sur un même filet. m : le demi-côté de la balise. y : le milieu ; le filet est à y + PIED
export const PIED = 13;
export function boiteNom(c, nom, x, y, cote, { police = FIN, m = 11 } = {}) { c.font = police; const w = m * 2 + 12 + c.measureText(nom).width; return [cote > 0 ? x - m : x + m - w, y - 13, w, 29]; }
export function nomme(c, nom, x, y, cote, { police = FIN, m = 11, col = CLAIR, filet = col } = {}) {
  c.font = police; const l = c.measureText(nom).width, a = x - cote * m, b = x + cote * (m + 10 + l), g = c.createLinearGradient(a, 0, b, 0); g.addColorStop(0, filet); g.addColorStop(0.7, filet); g.addColorStop(1, filet + "33"); trait(c, a, y + PIED, b, y + PIED, g, 1.6);
  c.textAlign = cote > 0 ? "left" : "right"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 4.5; c.strokeStyle = "#04121add"; c.strokeText(nom, x + cote * (m + 6), y + 1); c.fillStyle = col; c.fillText(nom, x + cote * (m + 6), y + 1); c.textBaseline = "alphabetic";
}
// Le mât, du lieu exact jusqu'au filet, avec son pied au sol
export function mat(c, x0, y0, x1, y1, col, pied = true) { trait(c, x0, y0, x1, y1, col, 1.6); if (pied) { c.beginPath(); c.ellipse(x0, y0, 6, 2.8, 0, 0, TOUR); c.strokeStyle = col; c.lineWidth = 1.4; c.stroke(); c.beginPath(); c.arc(x0, y0, 2.2, 0, TOUR); c.fillStyle = "#fff"; c.fill(); } }
// La balise d'un lieu, seule ou avec son nom. etat : "vu" (choisi), "ici" (tu y es) ou "". sol : le lieu exact, quand elle est sur un mât
export function balise(c, k, x, y, { nom = "", cote = 1, etat = "", police = FIN, sol = null } = {}) {
  const vu = etat === "vu", col = vu ? VISE : etat === "ici" ? ICI : SORTES[k].c;
  if (vu) lueur(c, x, y, 34, VISE); if (sol) mat(c, sol[0], sol[1], x, y + PIED, col);
  if (nom) nomme(c, nom, x, y, cote, { police, col: etat ? col : CLAIR, filet: col }); trace(c, SORTES[k], x, y, vu ? 26 : 21, col);
}
// Un lieu qui n'a pas la place d'être écrit : un point discret, à sa couleur
export function point(c, k, x, y) { c.beginPath(); c.arc(x, y, 3.4, 0, TOUR); c.fillStyle = SORTES[k].c; c.fill(); c.lineWidth = 2; c.strokeStyle = "#04121acc"; c.stroke(); }
export const lagrange = (c, x, y, st, on = false) => trace(c, st ? LAG_ST : LAG, x, y, on ? 27 : st ? 19 : 14, on ? VISE : st ? "#8fdcff" : "#80b0c8");
// Le pavillon noir : la hampe plantée sur l'endroit exact (x, y), la toile pendue à sa vergue, son crâne au milieu
// n : combien de morts au même endroit
export function pavillonNoir(c, x, y, k = 1, on = false, n = 1) {
  const col = on ? VISE : "#ff8a80", toile = new Path2D("M-13-40H13V-11L0-17.5-13-11z"); c.save(); if (on) lueur(c, x, y - 27 * k, 38 * k, VISE); mat(c, x, y, x, y - 43 * k, col); c.translate(x, y); c.scale(k, k); c.lineJoin = c.lineCap = "round";
  c.lineWidth = 5; c.strokeStyle = "#04121acc"; c.stroke(toile); c.fillStyle = "#17090c"; c.fill(toile); c.lineWidth = 1.7; c.strokeStyle = col; c.stroke(toile); trait(c, -16, -40, 16, -40, col, 2.4);
  c.translate(-9.5, -38); c.scale(19 / 24, 19 / 24); c.fillStyle = on ? "#fff" : "#ffe3df"; c.fill(chemin(CRANE), "evenodd"); c.restore();
  if (n > 1) { const X = x + 14 * k, Y = y - 12 * k; c.beginPath(); c.arc(X, Y, 9.5, 0, TOUR); c.fillStyle = col; c.fill(); c.lineWidth = 2; c.strokeStyle = NUIT; c.stroke(); c.font = "700 16px Rajdhani, sans-serif"; c.textAlign = "center"; c.fillStyle = NUIT; c.fillText(n, X, Y + 5.5); }
}
export function ancre(c, x, y, col, on = false) { if (on) lueur(c, x, y - 12, 34, col.length === 7 ? col : VISE); trace(c, ANCRE, x, y, on ? 32 : 27, on ? "#fff" : col, 22); if (on) trace(c, ANCRE, x, y, 27, col, 22); }
