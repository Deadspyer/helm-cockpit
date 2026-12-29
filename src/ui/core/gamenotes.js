// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Notifications du jeu (lues dans le Game.log par Helm) : traduites quand on les connaît, puis
// affichées en bandeau en haut de l'écran. Iris peut y réagir.
// Les textes reconnus sont dans main/donnees/notifications.json : ils se remplacent sans changer Helm (services/donnees.js).
import { bus, mem, WEB } from "./util.js";

let T = [], PLAN = /blueprint/i, INVITE = /\binvit(e|es|ed|ation)\b/i, FINIE = /accepted|declined|expired|cancell?ed|sent/i;
export function suisNotes(d) {
  T = d.l.map((x) => ({ re: new RegExp(x.si, "i"), dit: x.dit || "", lv: x.niveau || "", ico: x.ico || "bubble" }));
  PLAN = new RegExp(d.plan, "i"); INVITE = new RegExp(d.invitation, "i"); FINIE = new RegExp(d.invitationFinie, "i");
}
const seen = new Map();

export function startGameNotes() {
  if (!window.helm.gamelog) return;
  window.helm.gamelog.onNote((raw) => {
    const now = Date.now();
    // Le jeu répète parfois le même message à la suite
    if (seen.get(raw) > now - 4000) return;
    seen.set(raw, now);
    let txt = raw, lv = "", ico = "bubble";
    // Une invitation attend une réponse : le bandeau montre ACCEPTER et REFUSER
    const ask = INVITE.test(raw) && !FINIE.test(raw);
    for (const x of T) {
      const m = raw.match(x.re);
      if (!m) continue;
      txt = x.dit ? x.dit + (m[1] ? " : " + m[1] : "") : raw; // le nom que le jeu donne suit la traduction
      lv = x.lv; ico = x.ico;
      break;
    }
    bus.emit("notify", { txt, lv, ico, ask, duJeu: true });
    // Plan reçu : gardé pour LOGISTIQUE, qui le coche dès qu'il s'ouvre (modules/fab.js)
    if (!WEB && PLAN.test(raw)) mem.set("bp.notes", [...(mem.get("bp.notes", []) || []), raw].slice(-50));
    bus.emit("gamenote", { raw, txt, lv, plan: PLAN.test(raw) });
  });
}
