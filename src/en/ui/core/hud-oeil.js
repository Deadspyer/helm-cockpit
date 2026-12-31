// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'œil d'Iris seul, par-dessus le jeu (services/hudvol.js tient la fenêtre, hud-oeil.js le dessine). Réglages › Star Citizen ›
// Par-dessus le jeu. En permanence, ou seulement quand elle parle ; et dessous, ses sous-titres si on les veut. Ils sont à part de ceux
// de sa bulle dans Helm : on peut lire l'un sans l'autre.
// Deux ou trois places réglées : au calme, elle passe de l'une à l'autre toute seule. Jamais quand elle parle, ni quand ça chauffe.
// Au repos, un signe de vie par seconde. Quand elle parle ou regarde ailleurs, trente images par seconde, déjà calculées pour Helm.
import { bus, WEB } from "./util.js";
import { store, S, setSetting } from "./store.js";
import * as OEIL from "./iris-oeil.js";
const H = window.helm.hud, BAT = 1000;
let exclusif = () => false, chaud = () => false, vu = false, bat = 0, essaiFin = 0, dit = null, place = 1, saut = 0, tour = 0;

export const allume = () => !WEB && S("hud.oeil") === true;
const ecrit = () => S("hud.oeilTexte", true) !== false, essai = () => performance.now() < essaiFin;
const la = () => !OEIL.eteint() && // désactivée, il se referme d'abord
   ((!!store.gameUp && !exclusif()) || essai());
const places = () => Number(S("hud.oeilPlaces", "1")) || 1;
const phrase = () => (dit && performance.now() < dit.fin ? dit : null);
const montre = () => allume() && la() && (S("hud.oeilQuand", "toujours") !== "parle" || OEIL.parleEncore() || !!phrase() || essai());
function envoie() {
  if (!montre()) { if (vu) { vu = false; H.oeil(null); } return; }
  vu = true;
  const o = OEIL.lui(), p = ecrit() ? phrase() : null;
  if (place > places()) place = 1;
  H.oeil({ place, i: o && o.instant(), terne: !!document.querySelector(".s-iris:is(.hushed, .voiceoff)"), nom: p ? p.nom : "", texte: p ? p.texte : "", reponses: p ? p.reponses : [] });
}
// Une phrase d'Iris, ou d'une station (son nom est écrit au-dessus)
export function phraseDite(m) { dit = { nom: m.ico === "atc" ? m.titre : "", texte: m.texte, reponses: m.reponses || [], fin: performance.now() + (m.ms || 6000) }; envoie(); }
export function efface() { if (dit) { dit = null; envoie(); } }
// Elle change de place : une autre, au hasard, entre quinze et quarante secondes plus tard
function bouge() {
  clearTimeout(saut);
  if (allume() && places() > 1) saut = setTimeout(() => {
    if (vu && !essai() && !phrase() && !OEIL.parleEncore() && !chaud()) { const l = [1, 2, 3].filter((n) => n <= places() && n !== place); place = l[Math.floor(Math.random() * l.length)]; envoie(); }
    bouge();
  }, 15000 + Math.random() * 25000);
}
// Un exemple : six secondes, tout de suite, même sans le jeu. ou : la place à montrer ; sans elle, l'œil passe par toutes
export function essaiOeil(ms = 6000, ou = 0) {
  if (!allume()) return;
  clearInterval(tour);
  const n = places();
  if (ou) place = ou; else if (n > 1) { place = 1; ms = n * 2600; tour = setInterval(() => { if (place >= n || !essai()) return clearInterval(tour); place++; envoie(); }, 2600); }
  essaiFin = performance.now() + ms;
  dit = { nom: "", texte: "I'm watching you play. And what I say shows up here.", reponses: [], fin: essaiFin };
  envoie(); setTimeout(envoie, ms + 60);
}
// « Iris, tête haute » : le même interrupteur que dans RÉGLAGES, et sa place est celle qui y est réglée. Rend ce qui s'est passé.
// Sans le jeu, elle se montre dix secondes ; en plein écran exclusif, rien ne peut s'afficher par-dessus
export async function demande(oui) {
  const la = allume();
  if (la !== oui) await setSetting("hud.oeil", oui);
  if (!oui) return la ? "part" : "absent";
  if (store.gameUp && exclusif()) return "exclusif";
  if (!store.gameUp) { essaiFin = performance.now() + 10000; envoie(); setTimeout(envoie, 10060); return "sansjeu"; }
  envoie(); return la ? "deja" : "vient";
}
function regle() {
  bouge(); clearInterval(bat); bat = allume() ? setInterval(envoie, BAT) : 0;
  envoie();
}
export const quandChaud = (f) => { chaud = f; };
export function initOeil(plein) {
  exclusif = plein;
  if (WEB) return;
  OEIL.suis({ vu: () => vu, image: envoie });
  bus.on("settings", regle); bus.on("jeu", envoie); bus.on("voix", envoie); regle();
}
