// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Frein à main : le « Spacebrake » du jeu se maintient. Un appui le serre (Helm garde la touche enfoncée), un
// autre le desserre. Bouton dans COCKPIT › VOL ; frein serré, un bouton rouge reste dans la barre du haut, sur
// tous les écrans. Rien ici ne réagit à la télémétrie : seul un appui serre ou desserre.
import { $, setClass, bus } from "./util.js";
import { icon } from "./icons.js";
import { tap } from "./touch.js";
import { toast } from "./ui.js";
import { store, S } from "./store.js";
import { veh } from "../data/decks.js";

let on = false, busy = false;
export const BRAKE_KEY = `<button class="key off brk"><span class="k-ico">${icon("brake")}</span><span class="k-lbl">FREIN À MAIN</span><i class="k-lamp"></i></button>`;
// Desserré par sécurité (fermeture de Helm mise à part) : on dit pourquoi
const WHY = { jeu: "Star Citizen n'est plus au premier plan", touche: "la touche a été relâchée au clavier", chat: "Helm a écrit dans le chat et n'a pas pu le resserrer", arret: "l'envoi de touches s'est arrêté" };

export function paintBrake() {
  document.querySelectorAll(".brk").forEach((b) => setClass(b, "key brk " + (on ? "on" : "off") + (S("flight.brake", "x") ? "" : " nokey")));
  const b = $(".b-brake");
  if (b) b.hidden = !on;
}

export const brakeOn = () => on;
let parVoix = false;
// À la voix (« serre le frein », « lâche le frein ») : même commande que le bouton. Rend "ok", "deja", "bord" ou "refus"
export async function setBrake(want) {
  if (want === on) return "deja";
  if (want && !(store.frame && veh(store.frame))) return "bord";
  if (!S("flight.brake", "x")) return "refus";
  parVoix = true;
  const r = await toggleBrake();
  setTimeout(() => { parVoix = false; }, 1500);
  return r === false ? "refus" : "ok";
}

export async function toggleBrake() {
  if (busy) return false;
  const v = store.frame && veh(store.frame);
  if (!on && !v) { toast("Frein à main : tu n'es pas aux commandes", "warn"); return false; }
  busy = true;
  const want = !on, r = await window.helm.keys.brake(want).catch((e) => ({ ok: false, msg: e.message }));
  busy = false;
  if (r && r.ok === false) { toast(r.msg || "Frein à main : échec", "warn"); return false; }
  const boost = want && v.flight && v.flight.settings && v.flight.settings.ifcs_spacebreak_enables_boost;
  if (r && r.demo) toast(want ? "Démo : frein serré, rien n'est envoyé" : "Démo : frein desserré", "");
  else if (boost) toast("Frein serré avec le boost (option du jeu) : surveille la jauge BOOST", "warn");
  return true;
}

export function initBrake() {
  tap($(".b-brake"), toggleBrake);
  window.helm.keys.onBrake((r) => {
    const avant = on;
    on = !!r.on; paintBrake();
    if (on !== avant) bus.emit("frein", { on, voix: parVoix, securite: !on && !!WHY[r.why] });
    if (!on && WHY[r.why]) toast("Frein desserré : " + WHY[r.why], "warn");
  });
  window.helm.keys.brakeState().then((x) => { on = !!x; paintBrake(); }).catch(() => {});
}
