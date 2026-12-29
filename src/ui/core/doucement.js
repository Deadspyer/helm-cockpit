// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La musique de Spotify baisse quand Helm parle (Iris, une station, une annonce) et en combat, puis retrouve le volume
// d'avant. C'est le volume de Spotify dans le mélangeur de Windows : ni le jeu, ni ton compte Spotify, ni une autre
// application. Tu le changes toi-même pendant ce temps ? Helm le laisse où tu l'as mis (services/mixer.js).
import { bus } from "./util.js";
import { S, store } from "./store.js";
import { currentContext } from "./context.js";
import { voixEnCours } from "./voice.js";

const H = window.helm;
const TENUE = { voix: 700, combat: 4000 }; // silence, puis calme, avant de remonter (ms)
// Au plus : une voix qui ne finit jamais (son perdu en route), et l'écran ARMES ouvert sans aucun danger
const PLAFOND = { voix: 180e3, armes: 60e3 };
let parole = -1e9, combat = -1e9, calme = 0, horsArmes = 0, danger = () => false, demande = 100, envoi = -1e9, pret = false;

export const active = () => S("modules.spotify") !== false && S("spotify.baisse", true) !== false;
export const etat = () => ({ demande, voix: voixEnCours(), combat: performance.now() - combat < TENUE.combat });

function voir() {
  const t = performance.now(), jeu = store.status.state === "connected";
  if (!voixEnCours()) calme = t; else if (t - calme < PLAFOND.voix) parole = t;
  if (!jeu || currentContext().key !== "combat") horsArmes = t;
  if (jeu && (danger() || (horsArmes !== t && t - horsArmes < PLAFOND.armes))) combat = t;
  const bas = active() && (t - parole < TENUE.voix || t - combat < TENUE.combat);
  const but = bas ? Math.round(100 * Math.max(0.05, Math.min(0.9, Number(S("spotify.baisseNiv", 0.3)) || 0.3))) : 100;
  // Redite toutes les cinq secondes tant qu'elle est baissée : si la page s'arrête, le mélangeur la remonte de lui-même
  if (but === demande && (but === 100 || t - envoi < 5000)) return;
  if (demande == null && t - envoi < 3000) return; // refusée à l'instant : nouvel essai un peu plus tard
  demande = but; envoi = t;
  H.mix.doucement(but).catch((e) => { demande = null; console.warn("[musique]", e.message); });
}
// enDanger : missile, boucliers ou coque au plus bas il y a moins de vingt secondes (assistant.js)
export function initDoucement(enDanger) {
  danger = enDanger;
  H.mix.doucement(100).catch(() => {}); // page rechargée en plein combat : on repart du volume normal
  bus.on("voix", voir);
  bus.on("settings", voir);
  setInterval(voir, 200);
  // Le mélangeur se lance d'avance : sinon, la première phrase d'Iris passerait par-dessus la musique
  const lancer = () => { if (!pret && active()) { pret = true; H.mix.preparer().catch(() => { pret = false; }); } };
  setTimeout(lancer, 12000); bus.on("settings", lancer);
}
