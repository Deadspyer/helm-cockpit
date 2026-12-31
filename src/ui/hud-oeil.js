// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'œil d'Iris par-dessus le jeu : il redessine l'image reçue de Helm (core/hud-oeil.js), et écrit dessous ce qu'elle dit. Rien d'autre.
import { creeOeil, OUVRE, FERME } from "./core/oeil-dessin.js";
import { icon } from "./core/icons.js";
const $ = (id) => document.getElementById(id), st = document.documentElement.style;
let oeil = null, cote = 0, dernier = null, ecrit = "";

// Il apparaît : un point de lumière, un anneau qui s'écarte (styles/hud-oeil.css), et l'œil s'ouvre depuis la pupille. Il part : l'inverse.
// ouvert : 0 à 1, en plus de ce que Helm envoie. Une seconde d'images, puis plus rien ne se calcule ici
let ouvert = 1, vers = 1, boucle = 0, av = 0;
const peins = () => { if (oeil && dernier) oeil.copie(ouvert === 1 ? dernier : { ...dernier, o: Math.min(dernier.o, ouvert) }); };
function pas(ms) {
  const dt = Math.min(0.1, (ms - av) / 1000); av = ms;
  ouvert = vers > ouvert ? Math.min(1, ouvert + dt / OUVRE) : Math.max(vers, ouvert - dt / FERME);
  peins(); boucle = ouvert === vers ? 0 : requestAnimationFrame(pas);
}
function anime(la) {
  vers = la ? 1 : 0;
  const c = document.body.classList; c.remove("entre", "part"); void document.body.offsetWidth; c.add(la ? "entre" : "part");
  if (!boucle) { av = performance.now(); boucle = requestAnimationFrame(pas); }
}
$("oeil").addEventListener("animationend", (e) => { if (e.animationName === "onde") document.body.classList.remove("entre"); });

function taille(px) {
  const n = Math.round(px * devicePixelRatio);
  if (!n || n === cote) return;
  cote = n; if (oeil) oeil.jette();
  oeil = creeOeil(n);
  if (oeil) $("oeil").replaceChildren(oeil.c); else $("oeil").innerHTML = icon("heart"); // sans 3D sur ce PC, un cœur
  peins();
}
window.hud.surAllure((a) => {
  st.setProperty("--opacite", (1 - a.transparence).toFixed(3)); st.setProperty("--fond", ((1 - a.transparence) * 0.72).toFixed(3));
  st.fontSize = a.rem + "px"; st.setProperty("--oeil", a.oeil + "px"); taille(a.oeil);
});
window.hud.surOeil((e) => {
  if (e.part) { $("dit").hidden = true; ecrit = ""; return anime(false); }
  if (e.i) { dernier = e.i; st.setProperty("--teinte", `rgb(${e.i.c.slice(0, 3).map((v) => Math.round(Math.min(1, Math.sqrt(v)) * 255)).join(" ")})`); }
  if (e.entre) { ouvert = 0; anime(true); }
  if (!boucle) peins();
  document.body.classList.toggle("terne", e.terne);
  const t = JSON.stringify([e.nom, e.texte, e.reponses]);
  if (t === ecrit) return;
  ecrit = t; $("dit").hidden = !e.texte;
  $("nom").textContent = e.nom; $("nom").hidden = !e.nom; $("texte").textContent = e.texte;
  $("reponses").replaceChildren(...e.reponses.map((x) => { const s = document.createElement("span"); s.textContent = x; return s; }));
});
