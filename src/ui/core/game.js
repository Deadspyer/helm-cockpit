// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Touches d'action de jeu. Licence (section « The player controls each action ») : une action ne
// part QUE de fire(), et fire() n'est appelé que sur un ordre du joueur : un appui, une phrase, ou une suite d'étapes qu'il
// lance lui-même (core/suite.js).
// Les changements automatiques d'écran ne touchent jamais au jeu.
import { icon } from "./icons.js";
import { esc, bus, flash, setText } from "./util.js";
import { tap, hold, longPress } from "./touch.js";
import { toast } from "./ui.js";
import { store, S } from "./store.js";
import { ACTIONS, aBord, aLaTourelle } from "../data/decks.js";
import { retenir, oublier } from "./depart.js";

const HOLD_MS = { hold: 600, danger: 1500 };
const COOLDOWN_MS = 250; // le jeu refuse la même action à moins de 200 ms
const lastFired = new Map(); // action → fin du dernier envoi, appui tenu compris

const WHY = {
  FILTERED: "bloqué par le jeu (menu, cinématique…)", RATE_LIMITED: "trop rapide", MAP_INACTIVE: "indisponible ici",
  HOLD_NOT_ALLOWED: "le jeu refuse l'appui maintenu", UNKNOWN_ACTION: "action inconnue", OFFLINE: "jeu non connecté", ERROR: "erreur", DEJA: "déjà parti d'un autre écran",
};

// Un réglage qu'on tapote (angle, écart, modules…) : l'appui trop rapproché attend son tour. Une bascule, elle, le refuse et
// le montre : deux appuis collés sont une erreur. Jamais d'appui perdu en silence.
const TAPOTE = /focus_level|beam_spacing|_cycle|_increase|_decrease|consumable/;
export async function fire(def, el) {
  // Ce que la commande a de particulier (appui tenu, touche du clavier) vaut aussi quand Iris la demande
  const cat = ACTIONS.get(def.action) || {}; def = { ...(cat.holdMs ? { holdMs: cat.holdMs } : {}), ...(cat.touche ? { touche: cat.touche, state: cat.state, suivi: !!cat.suivi } : {}), ...def };
  const now = performance.now(), libre = (lastFired.get(def.action) || -1e9) + COOLDOWN_MS, fin = def.holdMs || 0;
  if (now < libre) {
    if (!TAPOTE.test(def.action) || libre - now > 1200) {
      flash(el, "refused");
      if (libre - now > COOLDOWN_MS) toast(`${def.label} : déjà en cours`, "");
      return { status: "TROP_VITE" };
    }
    lastFired.set(def.action, libre + fin);
    await new Promise((r) => setTimeout(r, libre - now));
  } else lastFired.set(def.action, now + fin);
  const refus = def.refus && def.refus();
  if (refus) { toast(refus, "warn"); flash(el, "refused"); return { status: "REFUS" }; }
  // Le jeu refuse la commande directe, ou n'en fait rien (ESP, PROX., DECOY…) : on passe par sa touche du clavier
  if (def.touche) return parTouche(def, el);
  const avant = def.suivi ? etatDe(def) : null;
  // Décollage sans le plein ou coque abîmée : la première demande est retenue, la suivante part (core/depart.js)
  if (def.action === "v_atc_request" && !def.confirme && retenir(def.via)) {
    flash(el, "refused");
    return { status: "RETENU" };
  }
  // Mode réservé à SCM ou à NAV : le jeu le refuserait, on le dit tout de suite (une touche = une commande)
  const mm = def.needMm && store.frame && store.frame.vehicle && store.frame.vehicle.state && store.frame.vehicle.state.master_mode;
  if (mm && !mm.mode.endsWith(def.needMm)) {
    toast(def.needMm === "SCM" ? `${def.label} : passe d'abord en SCM (interrupteur SCM | NAV de COCKPIT)` : `${def.label} : passe d'abord en NAV`, "warn");
    flash(el, "refused");
    return { status: "MODE" };
  }
  flash(el, "sent");
  const res = await window.helm.telemetry.trigger(def.action, def.holdMs || 0);
  if (res.status === "OK" && def.action === "v_atc_request") oublier();
  if (res.status === "OK" && def.action === "v_atc_request") bus.emit("atc", { via: def.via || "touche" });
  if (res.status === "OK") { bus.emit("fired", def.action); if (def.via !== "voix" && def.via !== "suite") bus.emit("doigt", def.action); if (def.suivi) verifie(def, avant); }
  if (res.status !== "OK") {
    toast(`${def.label} : ${WHY[res.status] || res.message || res.status}`, "warn");
    flash(el, "refused");
    console.log(`[jeu] ${def.action} refusée : ${res.status}`);
  }
  return res;
}
async function parTouche(def, el) {
  const combo = S(def.touche, "");
  if (!combo) {
    toast(`${def.label} : le jeu n'écoute que sa touche. Donne-lui une touche du clavier dans le jeu, puis PRENDRE dans Réglages › Touches`, "warn");
    flash(el, "refused");
    return { status: "TOUCHE" };
  }
  if (store.frame && store.frame.game && store.frame.game.menu_open) { toast(`${def.label} : le menu du jeu est ouvert, ferme-le d'abord`, "warn"); flash(el, "refused"); return { status: "FILTERED" }; }
  const avant = def.suivi ? etatDe(def) : null, r = await window.helm.keys.combo(combo, 60);
  if (r && (r.ok === false || r.error)) { toast(r.msg || r.error, "warn"); flash(el, "refused"); return { status: "ERROR" }; }
  flash(el, "sent"); bus.emit("fired", def.action); if (def.via !== "voix" && def.via !== "suite") bus.emit("doigt", def.action);
  if (r && r.demo) toast("Démo : rien n'est envoyé", ""); else if (def.suivi) verifie(def, avant);
  return { status: "OK" };
}
// Une aide au pilotage doit changer d'état après la commande. Sinon Helm le dit, et le note dans le journal
const etatDe = (def) => (store.frame && def.state ? def.state(store.frame) : null);
const coupee = (e) => (e === "off" ? "éteint" : e === "on" || e === "veille" ? "allumé" : "inconnu");
function verifie(def, avant) {
  setTimeout(() => {
    const apres = etatDe(def), a = coupee(avant), b = coupee(apres);
    console.log(`[jeu] ${def.label} : ${a} puis ${b}`);
    if (a !== "inconnu" && a === b) toast(`${def.label} : le jeu n'a rien changé, c'est resté ${b}`, "warn");
  }, 1500);
}

// Une touche d'action : <button class="key"> icône + libellé + voyant
export function actionKey(def, cls = "") {
  const el = document.createElement("button");
  el.className = `key ${cls} na` + (def.guard ? " guard-" + def.guard : "");
  el.innerHTML = `<span class="k-ico">${icon(def.icon)}</span><span class="k-lbl">${esc(def.label)}${def.suivi || def.mots ? `<small class="k-et"></small>` : ""}</span><i class="k-lamp"></i><i class="k-fill"></i>`;
  const ms = HOLD_MS[def.guard];
  const can = () => !el.classList.contains("na") && !el.classList.contains("locked");
  if (def.aide) el.addEventListener("pointerdown", () => { el._long = false; });
  if (def.aide) longPress(el, 700, () => { el._long = true; toast(`${def.label} : ${def.aide}`, ""); });
  if (def.charge) {
    // Appui bref : la commande simple. Doigt gardé : la même, tenue dans le jeu (ping chargé)
    hold(el, 600, () => can() && fire({ ...def, holdMs: def.charge }, el));
    tap(el, (e, n, s) => { if (!can()) pourquoi(def, el); else if (performance.now() - s.t < 600) fire(def, el); });
  } else if (ms) {
    hold(el, ms, () => can() && fire(selon(def, el), el));
    tap(el, (e, n, s) => { if (!can()) pourquoi(def, el); else if (performance.now() - s.t < ms) toast(`${def.label} : maintiens le bouton`, ""); });
  } else tap(el, () => { if (el._long) { el._long = false; return; } can() ? fire(selon(def, el), el) : pourquoi(def, el); });
  return el;
}
// Allumer ou couper : une commande pour chaque sens. Sens inconnu, ou commande absente de la liste : la bascule.
// La centrale se rallume avec FLIGHT READY : c'est la seule commande du jeu qui relance aussi les moteurs
export function marcheArret(act, allume) {
  if (act === "v_power_toggle" && allume === false) return "v_flightready";
  const set = act.replace("_toggle", "_set") + (allume ? "_off" : "_on");
  return allume == null || (store.actions.available && !store.actions.set.has(set)) ? act : set;
}
const selon = (def, el) => {
  const on = /\b(on|veille)\b/.test(el.className), off = /\boff\b/.test(el.className);
  if (!on && !off) return def;
  return /^v_power_toggle/.test(def.action) ? { ...def, action: marcheArret(def.action, on) } : def;
};
// Un bouton grisé dit toujours pourquoi, et la liste des commandes est redemandée au jeu
let relu = -1e9;
function pourquoi(def, el) {
  flash(el, "refused");
  if (!store.frame) return toast(`${def.label} : Helm ne reçoit rien du jeu`, "warn");
  if (def.pilote && aLaTourelle(store.frame)) return toast(`${def.label} : c'est une commande du pilote, pas de la tourelle`, "warn");
  if (el.classList.contains("na")) return toast(`${def.label} : à bord d'un vaisseau seulement`, "warn");
  console.log(`[jeu] ${def.action} : absente de la liste du jeu à ce poste`);
  toast(`${def.label} : le jeu ne propose pas cette commande à ce poste`, "warn");
  if (performance.now() - relu > 5000) { relu = performance.now(); window.helm.telemetry.refreshActions().catch(() => {}); }
}

export const keyFor = (action, extra = {}) => ({ ...(ACTIONS.get(action) || { label: action, icon: "generic", action }), ...extra });

// Met à jour l'état visible des touches (allumé, éteint, en mouvement, indisponible, verrouillé)
const MOTS = { on: "ALLUMÉ", veille: "EN ATTENTE", off: "ÉTEINT" };
export function paint(keys, f) {
  // Sans liste reçue du jeu, rien n'est bloqué : c'est lui qui répondra. État inconnu à bord : touchable aussi, sans voyant
  const bloque = store.actions.available ? store.actions.set : null, bord = aBord(f), tour = aLaTourelle(f);
  for (const k of keys) {
    let s = f && k.def.state ? k.def.state(f) : f ? "off" : "na";
    if (k.def.pilote && tour) s = "na";
    else if (s === "na" && bord) s = "flou";
    if (k.def.suivi || k.def.mots) setText(k.el.querySelector(".k-et"), (k.def.mots || MOTS)[s] || "");
    const cls = `key ${k.cls || ""} ${s}${bloque && !k.def.touche && !bloque.has(k.def.action) && s !== "na" ? " locked" : ""}${(k.def.touche && !S(k.def.touche, "")) || (k.def.gris && k.def.gris(f)) ? " nokey" : ""}${k.def.guard ? " guard-" + k.def.guard : ""}`;
    if (k.el.className.replace(/ (sent|refused|holding|pressing|tapped)/g, "") !== cls) {
      const keep = ["sent", "refused", "holding", "pressing"].filter((c) => k.el.classList.contains(c));
      k.el.className = cls + (keep.length ? " " + keep.join(" ") : "");
    }
  }
}

// Construit une rangée de touches dans un conteneur → [{el, def}]
export function keyRow(container, defs, cls = "") {
  container.innerHTML = "";
  return defs.map((def) => { const el = actionKey(def, cls); container.appendChild(el); return { el, def, cls }; });
}
