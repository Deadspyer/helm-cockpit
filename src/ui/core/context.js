// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Contexte de jeu (à pied, aux commandes, tourelle, scan, approche, saut…) déduit de la télémétrie.
// Il ne sert qu'à l'AFFICHAGE : choisir l'écran, la vue, déclencher une annonce vocale.
// APPROCHE suit le train, au décollage comme à l'arrivée : sorti, elle est là ; rentré, VOL revient. Jamais en RADADA.
import { bus, mem, WEB } from "./util.js";
import { store, S } from "./store.js";
import { speak, approachBeep } from "./voice.js";
import { veh, deploy } from "../data/decks.js";

const OP_FR = { INACTIVE: "", FLIGHT: "VOL", COMBAT: "ARMES", TURRET: "TOURELLE", MISSILE: "MISSILES", SCANNING: "SCAN", MINING: "MINAGE", QUANTUM_NAVIGATION: "QUANTUM", REFUEL: "RAVITAILLEMENT", SALVAGE: "SALVAGE" };
export const annActive = (s) => !!s && /MINOR|MAJOR/.test(s);

const MINEUR = /\bmole\b|prospector|golem/i;
let dernier = "";
// arrive : le train vient de sortir, ou le vaisseau de se lever. op : le mode du poste à ce moment-là, en prendre un autre quitte
// APPROCHE. part : décollage, pas de bips du sol tant que tu montes. venu : tu t'es posé depuis ce siège, APPROCHE reste (le plein)
const train = { vu: null, pose: null, arrive: false, part: false, venu: false, op: "" };
function suisTrain(v, op) {
  const s = v && v.flight && v.flight.state;
  if (!s) { train.vu = train.pose = null; train.arrive = train.part = train.venu = false; return; }
  const g = deploy(s.gear), pose = !!s.is_landed, ra = ralt0(v), sorti = g === "on" || g === "transit";
  if (pose) { if (train.pose === false) train.venu = true; train.arrive = train.part = false; }
  else {
    if (sorti && !train.arrive && (train.pose || train.vu === "off")) { train.arrive = true; train.op = op; train.part = !!train.pose; }
    if (g === "off") train.arrive = train.part = false;
    if (ra == null || ra > 100 || ((v.flight.instruments || {}).vertical_speed_indicator || 0) < -1) train.part = false;
  }
  // « En mouvement » garde l'état d'avant : rentrer le train passe aussi par là
  if (g !== "transit") train.vu = g;
  train.pose = pose;
}
const ralt0 = (v) => { const a = v.flight.instruments && v.flight.instruments.radar_altitude; return a != null && Number.isFinite(a) && a > 0 ? a : null; };

// Les armes choisies par TOI. En SCM, le jeu met de lui-même le poste en mode COMBAT : ce mode seul ne veut rien dire.
// Comptent : le bouton ARMES, Iris, le mode missiles, ou passer de VOL à COMBAT au manche sans changer de SCM à NAV
const armes = { on: false, op: "", mm: "", at: 0 };
export const armesChoisies = () => armes.on;
bus.on("fired", (a) => { if (a === "v_set_guns_mode") armes.on = true; else if (a === "v_set_flight_mode") armes.on = false; });
export function lacheArmes() { armes.on = false; }
function suisArmes(f) {
  const st = f && f.actor && f.actor.state, op = String((st && st.operator_mode) || "").replace("ACTOR_OPERATOR_MODE_", ""), v = f && veh(f), mm = String((v && v.master_mode && v.master_mode.mode) || ""), t = performance.now();
  if (mm !== armes.mm) { armes.mm = mm; armes.at = t; }
  if (op === armes.op) return;
  if (op === "MISSILE") armes.on = true;
  else if (op !== "COMBAT") armes.on = false;
  else if (armes.op === "FLIGHT" && t - armes.at > 3000) armes.on = true;
  armes.op = op;
}

// → { key, space, view, name, mode, ship }
export function contextOf(f) {
  if (!f || !f.game || f.game.state !== "GAME_STATE_IN_GAME") return { key: "menu", space: null, view: null, name: f && f.game && f.game.state === "GAME_STATE_LOADING" ? "CHARGEMENT" : "MENU" };
  const st = f.actor && f.actor.state;
  const v = veh(f);
  if (!st) return { key: "none", space: null, name: "—" };
  const role = st.crew_role || "";
  const op = st.operator_mode ? st.operator_mode.replace("ACTOR_OPERATOR_MODE_", "") : "";
  const ship = v ? v.name || v.class_name : "";
  if (ship) dernier = ship;
  // Une tourelle de minage ouvre MINAGE. Le jeu n'y donne pas toujours le vaisseau : le dernier connu fait foi
  if (f.turret || role.endsWith("GUNNER")) {
    const mine = op === "MINING" || (op !== "COMBAT" && op !== "MISSILE" && op !== "SCANNING" && MINEUR.test(ship || dernier));
    return { key: mine ? "turret-mining" : "turret", space: "bord", view: mine ? "mining" : op === "SCANNING" ? "scan" : "combat", name: "TOURELLE", mode: OP_FR[op] || "", ship };
  }
  if (st.locomotion && st.locomotion.endsWith("SEATED") && v) {
    const pilot = role.endsWith("PILOT");
    const base = { name: pilot ? "PILOTE" : "ÉQUIPAGE", mode: OP_FR[op] || "", ship };
    if (/SCANNING|MINING|SALVAGE/.test(op) && !(pilot && train.arrive && train.op === op && !store.lowFly)) return { ...base, key: "ops-" + op.toLowerCase(), space: "bord", view: op === "SALVAGE" ? "salvage" : op === "MINING" ? "mining" : "scan" };
    if (!pilot) return { ...base, key: "crew", space: "bord", view: "cruise" };
    const fl = v.flight || {};
    const ins = fl.instruments || {};
    const gear = deploy(fl.state && fl.state.gear);
    const landed = fl.state && fl.state.is_landed;
    const qt = v.quantum_travel && v.quantum_travel.state ? v.quantum_travel.state.replace("QUANTUM_TRAVEL_STATE_", "") : "";
    const an = v.annunciators || {};
    // Deux états : train sorti, APPROCHE ; train rentré, VOL. Pendant le saut quantique, QUANTUM
    if (!landed && !store.lowFly && (gear === "on" || gear === "transit") && qt !== "TRAVELING") return { ...base, key: "approach", space: "bord", view: "approach", train: train.arrive, part: train.part };
    if (/ALIGNING|TRAVELING/.test(qt) || op === "QUANTUM_NAVIGATION") return { ...base, key: "quantum", space: "bord", view: "quantum" };
    // COMBAT seulement quand TU choisis les armes : ni le passage en SCM, ni un impact ou un missile ne changent la vue
    if ((op === "COMBAT" && armes.on) || op === "MISSILE") return { ...base, key: "combat", space: "bord", view: "combat" };
    return { ...base, key: landed ? "landed" : "pilot", ...(op === "COMBAT" ? { mode: "" } : {}), space: "bord", view: landed && train.venu ? "approach" : "cruise" };
  }
  if (st.locomotion && st.locomotion.endsWith("EVA")) return { key: "eva", space: "bord", view: "foot", name: "EVA" };
  return { key: "foot", space: "bord", view: "foot", name: "À PIED" };
}

// --------------------------------------------------------------------------- annonces (affichage seul)
const call = { gear: null, alt: null, prox: false, init: false };
const ALT_STEPS = [100, 50, 20, 10];

function callouts(f, ctx) {
  const v = veh(f);
  if (!v || ctx.name !== "PILOTE") { call.init = false; approachBeep(null); return; }
  const fl = v.flight || {};
  const gear = deploy(fl.state && fl.state.gear);
  const ins = fl.instruments || {};
  if (!call.init) { call.init = true; call.gear = gear; call.alt = null; return; }
  if (S("voice.gearCallout", true) && gear !== call.gear && (gear === "on" || gear === "off")) speak(gear === "on" ? "Train sorti. Détection du sol active." : "Train rentré.");
  call.gear = gear;
  const inApproach = ctx.key === "approach";
  if (S("voice.approachCallouts", true) && inApproach && !(fl.state && fl.state.is_landed) && ins.radar_altitude != null) {
    const alt = ins.radar_altitude, vs = ins.vertical_speed_indicator || 0;
    // Hauteurs annoncées en descente seulement, une fois chacune : la plus basse déjà franchie, sans réciter les autres
    const step = ALT_STEPS.filter((s) => alt <= s).pop();
    if (step && (call.alt == null || step < call.alt) && vs < -0.5) { call.alt = step; speak(step + " mètres"); }
    if (alt > 130) call.alt = null;
  }
  // Obstacle proche : annoncé en vol, page APPROCHE ouverte ou non
  const prox = !store.lowFly && !(fl.state && fl.state.is_landed) && annActive((v.annunciators || {}).prox);
  if (S("voice.approachCallouts", true) && prox && !call.prox) speak("Attention, obstacle proche");
  call.prox = prox;
  if (!inApproach) call.alt = null;
  const ra = ins.radar_altitude;
  approachBeep(!store.lowFly && inApproach && !ctx.part && !(fl.state && fl.state.is_landed) && ra != null && Number.isFinite(ra) && ra < 130 ? ra : null);
}

// --------------------------------------------------------------------------- suivi du contexte
let current = { key: null };
export function currentContext() { return current; }

export function trackContext() {
  bus.on("frame", (f) => {
    if (store.status.state !== "connected") return; // jeu coupé : l'image vide du store n'est pas un menu
    suisTrain(f && veh(f), String((f && f.actor && f.actor.state && f.actor.state.operator_mode) || "").replace("ACTOR_OPERATOR_MODE_", "")); suisArmes(f);
    const ctx = contextOf(f);
    if (ctx.key !== current.key) {
      const prev = current;
      current = ctx;
      bus.emit("context", { ctx, prev });
    } else current = ctx;
    callouts(f, ctx);
  });
  bus.on("status", (s) => {
    if (s.state === "connected") return;
    approachBeep(null); call.init = false; // plus rien ne dit la hauteur : le bip se tait
    if (current.key !== "offline") { current = { key: "offline", space: null, name: "HORS JEU" }; bus.emit("context", { ctx: current, prev: {} }); }
  });
}

// Cet écran change-t-il de page avec le jeu ? Le réglage du PC ; une tablette peut en décider autrement pour elle seule
// (fenêtre ÉCRAN) : sa mémoire « ecran.suit » n'est pas partagée.
export function navAuto() {
  const mode = S("nav.auto", "idle"), ici = WEB ? mem.get("ecran.suit", "") : "";
  return ici === "non" ? "off" : ici === "oui" && mode === "off" ? "idle" : mode;
}
// La navigation automatique a-t-elle le droit de changer d'écran maintenant ?
export function mayAutoSwitch() {
  const mode = navAuto();
  if (mode === "off") return false;
  if (mode === "always") return true;
  return performance.now() - store.touchedAt > S("nav.idleSec", 20) * 1000;
}
