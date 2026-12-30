// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Combien de temps ton oxygène tient encore. Le jeu ne donne que l'oxygène de ton sang, jamais la réserve de la combinaison : tant que
// la jauge ne bouge pas, Helm ne peut rien en dire. Quand elle descend, sa vitesse donne le moment où elle sera vide, à ce rythme.
import { bus, plat } from "./util.js";
import { store } from "./store.js";

const FENETRE = 12, SUR = 5, LENT = 0.12, MAX = 900; // secondes regardées, secondes avant d'y croire, % par seconde, secondes au plus
let pts = [], reste = null, niveau = null;

// La pente des derniers points (droite des moindres carrés), en % par seconde
export function pente(l) {
  const n = l.length, mt = l.reduce((a, p) => a + p[0], 0) / n, mv = l.reduce((a, p) => a + p[1], 0) / n, d = l.reduce((a, p) => a + (p[0] - mt) ** 2, 0);
  return d ? l.reduce((a, p) => a + (p[0] - mt) * (p[1] - mv), 0) / d : 0;
}
// Un relevé de plus : t en secondes, v en %. → les secondes qui restent, ou null
export function releve(t, v) {
  const d = pts[pts.length - 1]; if (d && t - d[0] < 0.9) return reste;
  if (d && (t - d[0] > 5 || v > d[1] + 0.5)) pts = []; // une coupure, ou elle remonte : on repart de rien
  pts.push([t, v]); while (pts.length && t - pts[0][0] > FENETRE) pts.shift();
  if (pts.length < 4 || t - pts[0][0] < SUR || !(v > 0)) return (reste = null);
  const p = -pente(pts), s = v / p; return (reste = p > LENT && s < MAX ? s : null);
}
export const oublie = () => { pts = []; reste = null; };
export const restant = () => reste;
export const enTemps = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
// À la voix, arrondi : « quarante secondes », « deux minutes »
export const enMots = (s) => { const r = s < 60 ? Math.max(5, Math.round(s / 5) * 5) : Math.round(s / 30) * 30, m = Math.floor(r / 60), x = r % 60; return r < 60 ? `${r} seconds` : `${m} minute${m > 1 ? "s" : ""}${x ? " " + x : ""}`; };

const Q = /\b(?:oxygene|o2|air)\b/, COMBIEN = /\b(?:combien|quel(?:le)?|il (?:me|nous) reste|j en suis ou|ou j en suis|j ai encore|niveau|reserve|c est quoi)\b/, PAS = /\b(?:conditionne|bord|vaisseau|planete|atmosphere|respirable)\b/;
export const comprend = (brut) => { const t = plat(brut); return t.length < 70 && Q.test(t) && COMBIEN.test(t) && !PAS.test(t); };
export function repond() {
  if (niveau == null) return "The game isn't giving me your oxygen right now.";
  const n = Math.round(niveau); if (reste != null) return `${n}%, and dropping. At this rate, you have ${enMots(reste)} left.`;
  return n >= 95 ? "Your blood is full of oxygen. As for the reserve in your suit, the game doesn't give it to me." : `Your oxygen is at ${n}%, and it isn't dropping.`;
}

export function initOxygene() {
  bus.on("frame", () => {
    const f = store.frame || {}, g = f.actor && f.actor.vitals && f.actor.vitals.oxygen; if (!g || !(g.max > 0)) { niveau = null; return oublie(); }
    niveau = (g.current / g.max) * 100; releve(performance.now() / 1000, niveau);
  });
}
