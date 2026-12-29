// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Journal de la session : ce qui change autour de toi, déduit de la télémétrie.
// Gardé en mémoire tant que Helm tourne (jamais écrit sur le disque). Chaque entrée peut aussi
// s'afficher en notification en haut de l'écran (affichage seul, aucune commande envoyée au jeu).
import { bus } from "./util.js";
import { S } from "./store.js";
import { veh, lieuDe, contratDe } from "../data/decks.js";

const log = [], prev = {};
const DRUG = ["Plus rien dans le sang", "Légère intoxication", "Intoxiqué", "OVERDOSE"];
export const entries = () => log;

// kind : event (ce qui arrive autour de toi) ou flight (à bord, décollage, saut…) : la mémoire d'Iris les range à part
export function add(txt, lv = "", { notify = true, ico = "bubble", kind = "event" } = {}) {
  log.unshift({ t: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }), txt, lv, kind });
  if (log.length > 60) log.pop();
  bus.emit("journal", log);
  if (notify && S("notify.on", true) !== false) bus.emit("notify", { txt, lv, ico });
}

const EV = {
  ACTOR_DEAD: ["Tu es mort", "bad", "alert"], ACTOR_DOWNED: ["À terre : soins nécessaires", "bad", "heart"],
  ACTOR_RESPAWN: ["Réapparition", "", "refresh"], ACTOR_SPAWN: ["Personnage en jeu", "ok", "people"],
};

// État de vol déduit de la télémétrie, après 4 s de stabilité : posé, en vol, en saut quantique
const FL = { st: "", since: 0, where: "", cand: "", candAt: 0 };
export const flight = () => ({ st: FL.st, since: FL.since, where: FL.where });
function flightState(v) {
  if (!v) return "";
  if (/TRAVELING/.test(String((v.quantum_travel && v.quantum_travel.state) || ""))) return "quantum";
  const fl = v.flight || {}, ins = fl.instruments || {};
  if (fl.state && typeof fl.state.is_landed === "boolean") return fl.state.is_landed ? "landed" : "flying";
  return (ins.speed || 0) < 1.5 && (ins.radar_altitude || 0) < 6 ? "landed" : "flying";
}
function watchFlight(v, loc) {
  const s = flightState(v), now = Date.now();
  if (s === FL.st) { FL.cand = ""; return; }
  if (s !== FL.cand) { FL.cand = s; FL.candAt = now; return; }
  if (now - FL.candAt < 4000) return;
  const was = FL.st;
  FL.st = s; FL.since = FL.candAt; FL.cand = "";
  const dest = v && v.quantum_travel && v.quantum_travel.destination ? v.quantum_travel.destination.display_name : "";
  const o = { notify: false, ico: "ship", kind: "flight" };
  if (!s) { FL.where = ""; return; }
  if (!was) { FL.where = loc; return; } // première image à bord : déjà noté par « À bord »
  if (was === "landed" && s === "flying") add("Décollage" + (FL.where ? " de " + FL.where : ""), "", o);
  else if (s === "landed") add("Atterrissage" + (loc ? " à " + loc : ""), "", o);
  else if (s === "quantum") add("Saut quantique" + (dest ? " vers " + dest : ""), "", o);
  else if (was === "quantum") add("Fin du saut quantique" + (loc ? " près de " + loc : ""), "", o);
  FL.where = loc || FL.where;
}

export function watch(f) {
  if (!f) return;
  for (const e of (f.events && f.events.events) || []) {
    const k = String(e.type || "").replace("GAME_EVENT_TYPE_", "");
    if (EV[k]) add(...EV[k].slice(0, 2), { ico: EV[k][2] });
  }
  if (!f.actor) return;
  const st = f.actor.state || {}, env = f.actor.environment, vit = f.actor.vitals, v = veh(f);
  const loc = lieuDe(f);
  const chk = (k, val, fn) => { if (prev[k] !== undefined && prev[k] !== val) fn(val, prev[k]); prev[k] = val; };
  chk("loc", loc, (x, o) => { if (x) add("Arrivée : " + x, "", { ico: "pin", notify: false }); else if (o) add("Quitté " + o, "", { notify: false }); });
  chk("arm", !!(st.location && st.location.armistice_zone), (x) => add(x ? "Entrée en zone d'armistice" : "Sortie de la zone d'armistice", x ? "ok" : "warn", { ico: "shields" }));
  chk("air", env ? !!env.breathable_atmosphere : null, (x) => { if (x != null && !v) add(x ? "Air respirable" : "Atmosphère non respirable : casque !", x ? "ok" : "warn", { ico: "wind" }); });
  chk("cs", st.crime_stat || 0, (x, o) => { if (x > o) add("CrimeStat " + x, "bad", { ico: "alert" }); else if (x) add("CrimeStat " + x); else add("CrimeStat effacé", "ok"); });
  chk("drug", vit ? vit.intoxication_level || 0 : 0, (x) => add(DRUG[x] || "Drogue", x >= 2 ? "bad" : x ? "warn" : "ok", { notify: x >= 2 }));
  chk("ship", v ? v.name || v.class_name || "?" : "", (x, o) => add(x ? "À bord : " + x : "Sorti du " + o, "", { ico: "ship", notify: false, kind: "flight" }));
  watchFlight(v, loc);
  const c = contratDe(f), ct = c ? c.contract_id || c.title : "", faits = Number(c && c.objectives_completed) || 0;
  // Rempli : le compte monte sur le même contrat. Un texte qui change (2/5, autre contrat suivi) ne suffit pas
  if (c && ct === prev.ct && faits > prev.faits && prev.obj) add("Objectif rempli : " + prev.obj, "ok", { ico: "check" });
  prev.faits = faits; prev.obj = c && c.current_objective ? c.current_objective.text : "";
  chk("ct", ct, (x, o) => { if (x) add("Contrat suivi : " + (c.title || "?"), "", { ico: "target" }); else if (o) add("Contrat terminé ou abandonné", "", { ico: "target" }); });
}
