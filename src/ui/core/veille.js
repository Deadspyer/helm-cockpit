// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'écran de veille : quand il s'ouvre, ce qu'il montre, et comment il s'en va. Les scènes sont dans core/veille-scenes.js.
// Jeu fermé et Helm pas touché depuis un moment. Jamais de son : ni les scènes, ni la vidéo du joueur. Iris et la radio
// parlent quand même, elles ne passent pas par ici. Une autre application en plein écran : l'image se fige.
import { bus, WEB } from "./util.js";
import { store, S } from "./store.js";

const MARGE = 5000; // le temps d'afficher la première image avant de la figer
let hote = null, moteur = null, media = null, depuis = 0, vuA = performance.now(), plein = false, gele = false, file = [], derniere = "";

export const choix = () => S("veille.quoi", "scenes");
export const scenes = async () => (moteur = moteur || (await import("./veille-scenes.js")).VEILLE).SCENES;
const delai = () => Math.max(1, Number(S("veille.min", "10")) || 10) * 60e3;

// La prochaine scène : toutes passent, dans le désordre, avant qu'une revienne
function prochaine() {
  const sans = S("veille.sans", []) || [], ids = Object.keys(moteur.SCENES), l = ids.filter((k) => !sans.includes(k));
  file = file.filter((k) => l.includes(k));
  if (!file.length) {
    file = (l.length ? l : ids).map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    if (file.length > 1 && file[0] === derniere) file.push(file.shift());
  }
  return (derniere = file.shift());
}

// L'image ou la vidéo du joueur, lue sur ce PC. Illisible : les scènes prennent la place
function sien(h, f, secours) {
  media = document.createElement(f.video ? "video" : "img");
  media.className = "vs-sien";
  media.addEventListener("error", () => { if (hote === h) { media?.remove(); media = null; secours(); } });
  if (f.video) { media.muted = true; media.defaultMuted = true; media.volume = 0; media.loop = true; media.playsInline = true; media.disablePictureInPicture = true; }
  media.src = f.url;
  h.append(media);
  if (f.video) media.play().catch(() => {});
}

// seule : une scène précise, pour la regarder depuis RÉGLAGES
export async function ouvre(seule = "") {
  if (hote || WEB) return;
  const h = hote = document.createElement("div");
  h.id = "veille";
  h.addEventListener("pointerdown", (e) => { e.preventDefault(); ferme(); });
  document.body.append(h);
  depuis = performance.now(); gele = false;
  requestAnimationFrame(() => h.classList.add("on"));
  // Helm s'arrête derrière une fois caché : son vaisseau en 3D ne tourne plus
  setTimeout(() => { if (hote === h) { document.body.classList.add("veille"); bus.emit("veille", true); } }, 900);
  const joue = async () => { await scenes(); if (hote !== h) return; moteur.monte(h, () => moteur.lance(seule || prochaine())); moteur.lance(seule || prochaine()); };
  const f = choix() === "fichier" && !seule ? await window.helm.veille.infos().catch(() => null) : null;
  if (hote !== h) return;
  if (f && f.ok) sien(h, f, joue); else joue();
}
export function ferme() {
  vuA = performance.now();
  if (!hote) return;
  const h = hote;
  hote = null; media = null;
  if (moteur) moteur.arrete();
  h.classList.remove("on");
  setTimeout(() => h.remove(), 320); // le temps du fondu, il garde l'appui : aucun bouton de Helm ne part avec
  const caches = document.body.classList.contains("veille");
  document.body.classList.remove("veille");
  if (caches) bus.emit("veille", false);
}
export const ouverte = () => !!hote;

function gel() {
  const v = plein && !!hote && performance.now() - depuis > MARGE;
  if (v === gele) return;
  gele = v;
  if (moteur) moteur.gel(v);
  if (media && media.pause) { if (v) media.pause(); else media.play().catch(() => {}); }
}
function regarde() {
  if (hote) return gel();
  if (choix() === "rien" || store.gameUp || !document.body.classList.contains("ready")) return;
  if (performance.now() - Math.max(store.touchedAt, vuA) > delai()) ouvre();
}

export function initVeille() {
  if (WEB) return;
  setInterval(regarde, 5000);
  bus.on("perf", (p) => { plein = !!(p.plein || p.exclusive); if (hote) gel(); });
  bus.on("jeu", (la) => { if (la) ferme(); });
  bus.on("reveil", ferme); // un ordre à Iris, une fenêtre qui s'ouvre, un écran demandé
  addEventListener("keydown", () => { if (hote) ferme(); else vuA = performance.now(); }, true);
}
