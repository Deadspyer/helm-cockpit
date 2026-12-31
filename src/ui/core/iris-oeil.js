// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'iris d'Iris (core/oeil-dessin.js le dessine). Dans la colonne de droite, et en plus grand dans une scène de l'écran de veille.
// Sa bulle et l'œil par-dessus le jeu montrent le même : une seule image calculée, recopiée là où il s'affiche.
// Dans la colonne, elle regarde où tu touches et jette un coup d'œil de temps en temps : une demi-seconde d'images, puis plus aucun calcul.
// Quand elle parle, trente images par seconde : la pupille s'ouvre, et la lumière court le long des fibres. Sans 3D sur ce PC, un cœur.
// Sa couleur, sa lumière et sa pupille disent son humeur : gris et serré quand elle se méfie, vers le vert et ouvert quand elle a
// confiance, rouge et presque fermé quand elle est fâchée. On devine, aucun chiffre n'est montré.
import { bus } from "./util.js";
import { suitVoix } from "./voice.js";
import { creeOeil as cree, fondDe, REPOS } from "./oeil-dessin.js";

let fond = fondDe(), fondDit = "";
export const creeOeil = (taille) => cree(taille, { voix: suitVoix, fondDuMoment: () => fond });

// ---------------------------------------------------------------- dans la colonne de droite
let petit = null, boucle = 0, parlait = false, eveillee = true;
const R = Math.random, borne = (x) => Math.max(-1, Math.min(1, x));
// Sa carte montre autre chose, sa voix est coupée, ou l'écran de veille est devant : rien à dessiner
const montree = () => petit.c.isConnected && !document.hidden && !document.body.classList.contains("veille") && !petit.c.closest(".hushed, .voiceoff");
export const pret = () => !!petit;
// Ceux qui le montrent aussi : { vu() : affiché en ce moment ?, image(oeil) : une image de plus à recopier }
const temoins = new Set();
export const suis = (x) => { temoins.add(x); };
const recopie = () => { for (const x of temoins) if (x.vu()) x.image(petit); };
const vue = () => { if (montree()) return true; for (const x of temoins) if (x.vu()) return true; return false; };
// Activée, il s'allume depuis le centre ; désactivée, il se referme et reste éteint
export function eveille(oui) { if (oui === eveillee) return; eveillee = oui; if (petit) { petit.ouvre(oui); tourne(); } }
export const eteint = () => !eveillee && (!petit || petit.ferme());
export const parleEncore = () => !!suitVoix();
// L'image du moment pour qui vient de s'afficher, et sa vignette pour une notification
export const lui = () => petit;
export function vignette(cote = 128) {
  if (!petit) return "";
  const c = document.createElement("canvas"); c.width = c.height = cote; c.getContext("2d").drawImage(petit.c, 0, 0, cote, cote);
  return c.toDataURL("image/webp", 0.86);
}
// Une fois Helm ouvert, quand rien ne presse : la carte graphique prépare le dessin, puis le cœur laisse sa place
export function prepare(fait) {
  if (petit) return;
  petit = creeOeil(260);
  if (!petit) return;
  petit.ouvre(false, true); petit.fixe(); petit.ouvre(eveillee); // il s'allume depuis le centre
  bus.on("voix", parle); bus.on("veille", (la) => { if (!la) parle(); }); fait(); tourne();
  // Elle regarde où tu touches, puis revient à ses affaires
  document.addEventListener("pointerdown", (e) => {
    if (!eveillee || !montree()) return;
    const b = petit.c.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
    regarde(Math.hypot(x, y) < b.width / 2 ? 0 : borne(x / innerWidth * 1.9), Math.hypot(x, y) < b.width / 2 ? 0 : borne(-y / innerHeight * 1.9));
  }, { passive: true });
  const seule = () => { if (eveillee && vue() && !boucle) regarde(...(R() < 0.35 ? [0, 0] : [R() * 1.5 - 0.95, R() * 1.1 - 0.55])); setTimeout(seule, 3500 + R() * 6500); };
  setTimeout(seule, 6000);
}
export function petitOeil() { parle(); return petit.c; }
// Son humeur de fond, donnée par core/assistant.js. Un changement se voit en deux secondes, puis plus rien ne se calcule
export function etat(e) {
  const dit = [e.confiance, e.colere].map((x) => Math.round((x || 0) * 50)).join() + !!e.tendre;
  if (dit === fondDit) return;
  fondDit = dit; fond = fondDe(e);
  if (petit) { petit.regarde(...petit.regard); tourne(); }
}
export const humeur = (face) => { if (petit) petit.humeur(face === "alert" ? "alerte" : /tendresse|moquerie|mesquin|contente/.test(face || "") ? "complice" : "calme"); };
// L'œil glisse aussi dans sa carte, sans jamais en sortir : le regard se voit de loin. jeu : la place libre autour de lui, en pixels
let jeu = [0, 0];
const mesure = () => { const b = petit.c.parentElement, d = petit.c.clientWidth / 1.34; jeu = b ? [b.clientWidth, b.clientHeight].map((x) => Math.max(0, (x - d) / 2 - 2)) : [0, 0]; };
const place = () => { petit.c.style.translate = `calc(-50% + ${(petit.regard[0] * jeu[0]).toFixed(1)}px) calc(-50% - ${(petit.regard[1] * jeu[1]).toFixed(1)}px)`; };
function regarde(x, y) { if (suitVoix()) return; petit.regarde(x, y); tourne(); }
function parle() { if (suitVoix()) { petit.regarde(); tourne(); } }
function tourne() {
  if (boucle) return;
  mesure();
  let av = performance.now() - 33;
  const pas = (ms) => {
    boucle = 0;
    if (!vue()) { petit.fixe(); return place(); }
    const voix = suitVoix() || petit.bouge();
    if (ms - av >= 31) { petit.image(voix ? ms / 1000 : REPOS, Math.min(0.1, (ms - av) / 1000)); place(); recopie(); av = ms; }
    if (voix) parlait = true; else if (parlait) { parlait = false; petit.humeur("calme"); }
    if (voix || petit.vers()) boucle = requestAnimationFrame(pas); else petit.regarde(...petit.regard);
  };
  boucle = requestAnimationFrame(pas);
}
