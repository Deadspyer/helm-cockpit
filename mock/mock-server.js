// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Faux jeu : sert GameTelemetryService sur 127.0.0.1 avec un scénario simulé,
// pour développer le panneau sans lancer Star Citizen.
//   node mock/mock-server.js [--port=2942] [--passphrase=mock-passphrase] [--no-actions]
//
// Scénario en boucle de 150 s :
//   0-15 à pied (hangar)       15-40 décollage          40-52 alignement quantique
//   52-80 saut quantique       80-86 refroidissement    86-104 combat (impacts, missile)
//   104-122 tourelle           122-142 approche (alarme de proximité)   142-150 posé puis à pied
"use strict";
let ANGLAIS = false; // Helm en anglais (index.js) : la mission inventée aussi
const { grpc, pkg } = require("../src/main/services/proto");

const INTERVAL_MS = 50;
const CYCLE_S = 150;

// ---------------------------------------------------------------------------
// État modifié par les actions du joueur
// ---------------------------------------------------------------------------
const ship = {
  gear: "DEPLOYED", gearT: 0, vtol: "RETRACTED", vtolT: 0,
  coupled: true, esp: true, gsafe: true, cruise: false, limiter: true, prox: true,
  stability: true, gravComp: true, wind: true, nightvis: false, hud: true,
  power: true, engines: true, weapons: true, shields: true,
  lights: false, doorsOpen: false, locked: true,
  mode: "NAVIGATION", spoolUntil: 0,
  gimbalsLocked: false, staggered: false, lag: false, fade: true, precLines: true, singlePip: false, magUi: false,
  opMode: "FLIGHT", gPeak: 1, turretNv: false, groupe: 0,
  // Relevé en jeu : en SCM, le poste revient en mode COMBAT ; ESP accepte la commande directe et n'en fait rien ;
  // v_power_set_on laisse les moteurs coupés ; l'état des verrous n'arrive jamais (simulateur : « reel »)
  reel: false, garde: false, // garde : « mode vol » ne referme pas le scan, seule sa propre commande le referme (vu en jeu)
};

function startTransit(part) {
  const s = ship[part];
  ship[part] = s === "DEPLOYED" || s === "DEPLOYING" ? "RETRACTING" : "DEPLOYING";
  ship[part + "T"] = Date.now() + 1800;
}
function finTransits(now) {
  for (const part of ["gear", "vtol"]) {
    if (ship[part + "T"] && now > ship[part + "T"]) { ship[part] = ship[part] === "DEPLOYING" ? "DEPLOYED" : "RETRACTED"; ship[part + "T"] = 0; }
  }
}
function setMode(m) { ship.mode = m; ship.spoolUntil = Date.now() + 2000; if (ship.reel) ship.opMode = m === "SCM" ? "COMBAT" : "FLIGHT"; }
// Vers un état précis : déjà sorti (ou en train de sortir), « sors le train » ne change rien
const vers = (part, sorti) => () => { if (/^DEPLOY/.test(ship[part]) !== sorti) startTransit(part); };
// En marche (enabled), et agit en ce moment (active). L'aide de proximité n'agit que train sorti
const aide = (marche, agit = true) => ({ enabled: marche, active: marche && agit });
const flip = (k) => () => (ship[k] = !ship[k]);
const met = (k, v) => () => (ship[k] = v);
// La commande d'un mode déjà pris le referme (vu en jeu avec SCAN)
const op = (m) => () => { if (ship.garde && m === "FLIGHT" && ship.opMode === "SCANNING") return; const vol = ship.reel && ship.mode === "SCM" ? "COMBAT" : "FLIGHT"; ship.opMode = m === "FLIGHT" || ((ship.reel || ship.garde) && ship.opMode === m && m === "SCANNING") ? vol : m; };

// Acceptées par le jeu, mais absentes de la liste qu'il donne (relevé en jeu)
const HORS_LISTE = new Set(["v_weapon_countermeasure_decoy_launch", "v_weapon_countermeasure_noise_launch"]);
// action -> [catégorie, effet]   (noms repris du plugin StarDeck officiel)
const ACTIONS = {
  v_toggle_landing_system: ["spaceship_general", () => startTransit("gear")],
  v_deploy_landing_system: ["spaceship_general", vers("gear", true)],
  v_retract_landing_system: ["spaceship_general", vers("gear", false)],
  v_vtol_toggle: ["spaceship_general", () => startTransit("vtol")],
  v_vtol_on: ["spaceship_general", vers("vtol", true)],
  v_vtol_off: ["spaceship_general", vers("vtol", false)],
  v_ifcs_vector_decoupling_toggle: ["spaceship_movement", flip("coupled")],
  v_ifcs_toggle_esp: ["spaceship_movement", () => { if (!ship.reel) ship.esp = !ship.esp; }],
  v_ifcs_toggle_gforce_safety: ["spaceship_movement", flip("gsafe")],
  v_ifcs_throttle_swap_mode: ["spaceship_movement", flip("cruise")],
  v_ifcs_speed_limiter_toggle: ["spaceship_movement", flip("limiter")],
  v_ifcs_proximity_assist_toggle: ["spaceship_movement", flip("prox")],
  v_ifcs_proximity_assist_on: ["spaceship_movement", met("prox", true)], v_ifcs_proximity_assist_off: ["spaceship_movement", met("prox", false)],
  v_ifcs_stability_toggle: ["spaceship_movement", flip("stability")],
  v_ifcs_stability_on: ["spaceship_movement", met("stability", true)], v_ifcs_stability_off: ["spaceship_movement", met("stability", false)],
  v_inc_scan_focus_level: ["spaceship_scanning", () => {}], v_dec_scan_focus_level: ["spaceship_scanning", () => {}],
  v_ifcs_gravity_compensation_toggle: ["spaceship_movement", flip("gravComp")],
  v_ifcs_wind_compensation_toggle: ["spaceship_movement", flip("wind")],
  v_ifcs_reset_gmeter_max: ["spaceship_movement", () => (ship.gPeak = 1)],
  v_flightready: ["spaceship_power", () => { const eteint = !ship.power; ship.power = true; if (!eteint) { ship.engines = ship.weapons = ship.shields = true; return; } ship.engines = ship.weapons = ship.shields = false; setTimeout(() => (ship.engines = true), 700); setTimeout(() => { ship.shields = true; ship.monte = Date.now(); }, 1300); setTimeout(() => (ship.weapons = true), 1900); }],
  v_power_toggle: ["spaceship_power", flip("power")],
  v_power_toggle_thrusters: ["spaceship_power", flip("engines")],
  v_power_toggle_weapons: ["spaceship_power", flip("weapons")],
  v_power_toggle_shields: ["spaceship_power", flip("shields")],
  v_lights: ["spaceship_general", flip("lights")],
  v_lights_on: ["spaceship_general", met("lights", true)],
  v_lights_off: ["spaceship_general", met("lights", false)],
  v_toggle_all_doors: ["spaceship_general", flip("doorsOpen")],
  v_toggle_all_doorlocks: ["spaceship_general", flip("locked")],
  v_open_all_doors: ["spaceship_general", () => (ship.doorsOpen = true)],
  v_close_all_doors: ["spaceship_general", () => (ship.doorsOpen = false)],
  v_lock_all_doors: ["spaceship_general", () => (ship.locked = true)],
  v_unlock_all_doors: ["spaceship_general", () => (ship.locked = false)],
  v_toggle_all_portlocks: ["spaceship_general", flip("portsLocked")],
  v_lock_all_ports: ["spaceship_general", met("portsLocked", true)],
  v_unlock_all_ports: ["spaceship_general", met("portsLocked", false)],
  v_power_set_on: ["spaceship_power", () => { ship.power = ship.weapons = ship.shields = true; if (!ship.reel) ship.engines = true; }],
  v_power_set_off: ["spaceship_power", () => { ship.power = false; if (ship.reel) ship.engines = ship.weapons = ship.shields = false; }],
  v_power_set_thrusters_on: ["spaceship_power", met("engines", true)], v_power_set_thrusters_off: ["spaceship_power", met("engines", false)],
  v_power_set_weapons_on: ["spaceship_power", met("weapons", true)], v_power_set_weapons_off: ["spaceship_power", met("weapons", false)],
  v_power_set_shields_on: ["spaceship_power", met("shields", true)], v_power_set_shields_off: ["spaceship_power", met("shields", false)],
  v_light_amplification_toggle: ["spaceship_general", () => { ship.nightvis = !ship.nightvis; ship.turretNv = !ship.turretNv; }],
  v_light_amplification_on: ["spaceship_general", () => { ship.nightvis = ship.turretNv = true; }],
  v_light_amplification_off: ["spaceship_general", () => { ship.nightvis = ship.turretNv = false; }],
  toggle_flashlight: ["player", () => {}],
  toggleEquipHelmet: ["player", () => {}],
  visor_wipe: ["player", () => {}],
  mobiglas: ["player", () => {}],
  v_flight_advanced_hud_toggle: ["spaceship_hud", flip("hud")],
  v_master_mode_set_nav: ["spaceship_general", () => setMode("NAVIGATION")],
  v_master_mode_set_scm: ["spaceship_general", () => setMode("SCM")],
  v_toggle_qdrive_engagement: ["spaceship_quantum", () => {}],
  v_starmap: ["spaceship_general", () => {}],
  v_atc_request: ["spaceship_general", () => {}],
  v_toggle_docking_request: ["spaceship_general", () => {}],
  v_atc_loading_area_request: ["spaceship_general", () => {}],
  v_invoke_ping: ["spaceship_radar", () => {}],
  v_target_hail: ["spaceship_targeting", () => {}],
  v_weapon_gimbals_state_toggle: ["spaceship_weapons", flip("gimbalsLocked")],
  v_weapon_staggered_fire_toggle: ["spaceship_weapons", flip("staggered")],
  v_weapon_pip_toggle_lead_lag: ["spaceship_weapons", flip("lag")],
  v_weapon_pip_fade_toggle: ["spaceship_weapons", flip("fade")],
  v_weapon_pip_prec_line_toggle: ["spaceship_weapons", flip("precLines")],
  v_weapon_pip_combination_type_toggle: ["spaceship_weapons", flip("singlePip")],
  v_weapon_ui_scale_toggle: ["spaceship_weapons", flip("magUi")],
  v_set_flight_mode: ["spaceship_modes", op("FLIGHT")],
  v_set_guns_mode: ["spaceship_modes", op("COMBAT")],
  v_set_scan_mode: ["spaceship_modes", op("SCANNING")],
  v_set_mining_mode: ["spaceship_modes", op("MINING")],
  v_set_salvage_mode: ["spaceship_modes", op("SALVAGE")],
  v_set_quantum_mode: ["spaceship_modes", op("QUANTUM_NAVIGATION")],
  v_set_refuel_mode: ["spaceship_modes", op("REFUEL")],
  v_scanning_trigger_scan: ["spaceship_scanning", () => {}],
  v_toggle_mining_laser_type: ["spaceship_mining", () => {}],
  v_mining_use_consumable1: ["spaceship_mining", () => {}],
  v_mining_use_consumable2: ["spaceship_mining", () => {}],
  v_mining_use_consumable3: ["spaceship_mining", () => {}],
  v_jettison_volatile_cargo: ["spaceship_mining", () => {}],
  v_salvage_focus_all_heads: ["spaceship_salvage", () => {}],
  v_salvage_focus_left: ["spaceship_salvage", () => {}],
  v_salvage_focus_right: ["spaceship_salvage", () => {}],
  v_salvage_focus_fracture: ["spaceship_salvage", () => {}],
  v_salvage_focus_disintegrate: ["spaceship_salvage", () => {}],
  v_salvage_increase_beam_spacing: ["spaceship_salvage", () => {}],
  v_salvage_decrease_beam_spacing: ["spaceship_salvage", () => {}],
  v_salvage_toggle_gimbal_mode: ["spaceship_salvage", () => {}],
  v_emergency_exit: ["spaceship_general", () => {}],
  v_eject: ["spaceship_general", () => {}],
  v_self_destruct: ["spaceship_general", () => {}],
};
const HOLDABLE = new Set(["v_invoke_ping", "v_scanning_trigger_scan"]);

// ---------------------------------------------------------------------------
// Scénario
// ---------------------------------------------------------------------------
const DEST = [
  { id: "ArcCorp", display_name: "ArcCorp" },
  { id: "Hurston", display_name: "Hurston" },
  { id: "microTech", display_name: "microTech" },
];
const LOC_ORISON = [{ id: "Stanton", display_name: "Stanton" }, { id: "Crusader", display_name: "Crusader" }, { id: "Orison", display_name: "Orison" }];
const LOC_SPACE = [{ id: "Stanton", display_name: "Stanton" }];

function phaseOf(c) {
  if (c < 15 || c >= 146) return "foot";
  if (c >= 104 && c < 122) return "turret";
  return "pilot";
}

// Tests : HELM_MOCK_SHIP="AEGS_Idris_P|Aegis Idris-P" change le vaisseau simulé
const MOCK_SHIP = process.env.HELM_MOCK_SHIP
  ? [...process.env.HELM_MOCK_SHIP.split("|"), "", ""].slice(0, 3)
  : ["DRAK_Cutlass_Black", "Drake Cutlass Black", "Drake Interplanetary"];

// ---------------------------------------------------------------------------
// Bac à sable : un monde stable qui ne change que par les boutons du simulateur
// (et les actions du joueur). Pour essayer Helm et l'assistante sans le jeu.
// ---------------------------------------------------------------------------
// Tests : HELM_MOCK_LIEU="Stanton|Crusader|Seraphim Station" change le lieu de départ
const PLACES = [
  process.env.HELM_MOCK_LIEU ? process.env.HELM_MOCK_LIEU.split("|").map((n) => ({ id: n.replace(/\s/g, ""), display_name: n })) : LOC_ORISON,
  [{ id: "Stanton", display_name: "Stanton" }, { id: "Hurston", display_name: "Hurston" }, { id: "Lorville", display_name: "Lorville" }],
  [{ id: "Stanton", display_name: "Stanton" }, { id: "ArcCorp", display_name: "ArcCorp" }, { id: "Area18", display_name: "Area18" }],
  [{ id: "Stanton", display_name: "Stanton" }, { id: "microTech", display_name: "microTech" }, { id: "NewBabbage", display_name: "New Babbage" }],
];

// Contrats de la démo. done : l'étape en cours, à partir de 1 ; min : durée limitée
const CONTRATS = [
  { id: "mock_delivery_01", get title() { return ANGLAIS ? "Priority Delivery" : "Livraison prioritaire"; }, qui: "Covalex Shipping", n: 5, obj: (d) => (ANGLAIS ? `Deliver ${d}/5 boxes to Area18` : `Livrer ${d}/5 caisses à Area18`) },
  { id: "mock_rescue", title: "Alliance Aid: Ship Under Attack", qui: "Alliance Aid", n: 3, min: null, obj: (d) => ["Go to the distress signal near Yela", "Defend the ship from attackers", "Escort the ship to Port Tressler"][d - 1] },
  { id: "mock_cargo", title: "Rookie Rank - Direct Medium Cargo Haul", qui: "Covalex Shipping", n: 3, min: 50, obj: (d) => ["Collect 0/96 SCU of Titanium from Everus Harbor", "Deliver 0/96 SCU of Titanium to Port Tressler", "Return to Everus Harbor"][d - 1] },
  { id: "mock_mining", title: "Small Purchase Order: Hand Mined Materials", qui: "Shubin Interstellar", n: 2, min: null, obj: (d) => ["Collect 0/12 Hadanite", "Deliver the Hadanite to Lorville"][d - 1] },
  { id: "mock_inquiry", title: "Jorrit Dossier: Access Engineering Files", qui: "Hockrow Agency", n: 2, min: null, obj: (d) => ["Find the terminal", "Upload the files"][d - 1] },
  { id: "mock_combat", title: "Destroy Outlaw Data Servers", qui: "Citizens for Prosperity", n: 2, min: 55, obj: (d) => ["Destroy 0/4 data servers", "Leave the area"][d - 1] },
];
const contratDe = (c) => { const k = CONTRATS[c.m || 0]; return { contract_id: k.id, title: k.title, giver_name: k.qui, current_objective: { text: k.obj(Math.min(c.done, k.n)) }, objectives_completed: c.done - 1, objectives_total: k.n, ends_at_unix_ms: k.min === null ? undefined : c.endsAt }; };

function createSandbox() {
  const T0 = Date.now();
  let seq = 0;
  const w = {
    phase: "pilot", atPlanet: true, ralt: 0, vsi: 0, speed: 0, anim: null,
    q: { state: "IDLE", until: 0, dest: null, from: 0 },
    hitUntil: 0, misUntil: 0, lastHit: 0, shields: 1, health: 0.96, fuel: 0.78, qfuel: 0.64, boost: 1, oxygen: 1,
    uec: 1284350, crime: 0, place: 0, contract: { revision: 1, done: 1 }, events: [],
    rad: 0.02, ext: null, breath: null, body: null, tox: 0, vie: 100, soif: null,
  };
  ship.gear = "DEPLOYED"; ship.opMode = "FLIGHT";
  const ev = (type) => w.events.push(type);
  const ease = (k) => k * k * (3 - 2 * k);

  // Commandes du simulateur → { ok, msg }
  const SIM = {
    foot() { if (w.phase !== "foot") { ev("GAME_EVENT_TYPE_ACTOR_LEAVE_SEAT"); w.phase = "foot"; } w.anim = null; w.ralt = 0; w.vsi = 0; w.speed = 0; w.atPlanet = true; return "À pied"; },
    seat() { if (w.phase !== "pilot") ev("GAME_EVENT_TYPE_ACTOR_ENTER_SEAT"); w.phase = "pilot"; w.anim = null; w.ralt = 0; w.vsi = 0; w.speed = 0; w.atPlanet = true; ship.gear = "DEPLOYED"; return "Aux commandes, posé"; },
    takeoff() { SIM.seat(); w.anim = { kind: "climb", t0: Date.now(), from: 0, to: 900, dur: 16000 }; setTimeout(() => { if (ship.gear === "DEPLOYED") { ship.gear = "RETRACTING"; ship.gearT = Date.now() + 1800; } }, 4000); return "Décollage"; },
    space() { if (w.phase !== "pilot") SIM.seat(); w.anim = null; w.atPlanet = false; w.ralt = 0; w.vsi = 0; w.speed = 220; ship.gear = "RETRACTED"; return "Dans l'espace"; },
    landSoft() { return land(1.2); },
    landHard() { return land(7.5); },
    quantum() {
      if (w.phase !== "pilot") SIM.seat();
      if (w.q.state !== "IDLE") return "Saut déjà en cours";
      w.anim = null; w.atPlanet = false; w.ralt = 0; w.vsi = 0; ship.gear = "RETRACTED"; ship.opMode = "QUANTUM_NAVIGATION";
      const next = (w.place + 1) % PLACES.length;
      w.q = { state: "ALIGNING", until: Date.now() + 5000, dest: PLACES[next][1], next };
      return "Saut quantique vers " + PLACES[next][1].display_name;
    },
    hit() { w.hitUntil = Date.now() + 2500; w.lastHit = Date.now(); w.shields = Math.max(0, w.shields - 0.3); w.health = Math.max(0.05, w.health - 0.04); return "Impact"; },
    missile() { w.misUntil = Date.now() + 4500; return "Missile en approche"; },
    shieldsDown() { w.lastHit = Date.now(); w.shields = 0; return "Boucliers à zéro"; },
    hullCritical() { w.lastHit = Date.now(); w.health = 0.22; return "Coque critique"; }, // sous 0,25 : le contour rouge de Helm part
    repair() { w.health = 1; w.shields = 1; w.fuel = 1; w.qfuel = 1; w.boost = 1; w.oxygen = 1; ship.opMode = "FLIGHT"; return "Réparé, plein fait"; },
    renforce() { ship.renforce = !ship.renforce; return ship.renforce ? "Bouclier avant renforcé" : "Boucliers équilibrés"; },
    reel() { ship.reel = !ship.reel; return ship.reel ? "Comme le vrai jeu" : "Jeu simple"; },
  garde() { ship.garde = !ship.garde; return ship.garde ? "Le scan reste ouvert" : "Le scan se referme"; },
    groupe() { ship.groupe = ship.groupe ? 0 : 1; return "Groupe " + (ship.groupe + 1); },
    train() { startTransit("gear"); return "Train"; },
    menu() { w.menu = !w.menu; return w.menu ? "Menu ouvert" : "Menu fermé"; },
    hauteur() { w.anim = null; w.atPlanet = true; w.ralt = w.ralt > 100 ? 12 : 400; w.vsi = 0; return "À " + w.ralt + " m"; },
    pointSansNom() { const m = SIM.quantum(); w.q.dest = null; return m; },
    fuelLow() { w.fuel = 0.12; return "Carburant bas"; },
    boostEmpty() { w.boost = 0; return "Boost à sec"; },
    pay() { w.uec += 25000; return "Paye : 25 000 aUEC"; },
    crime() { w.crime = Math.min(5, w.crime + 1); return "CrimeStat " + w.crime; },
    crimeClear() { w.crime = 0; return "CrimeStat effacé"; },
    radiation() { w.rad = 2.4; return "Radiations"; },
    badAir() { if (w.phase === "pilot") SIM.foot(); w.breath = false; return "Air irrespirable"; },
    cold() { if (w.phase === "pilot") SIM.foot(); w.ext = -64; return "Moins 64 degrés"; },
    heat() { if (w.phase === "pilot") SIM.foot(); w.ext = 71; return "71 degrés"; },
    bodyCold() { w.body = 33.8; return "Hypothermie"; },
    weather() { w.rad = 0.02; w.ext = w.breath = w.body = null; return "Beau temps"; },
    pen() { w.vie = 60; setTimeout(() => { w.vie = 100; w.tox = Math.min(3, w.tox + 1); }, 2500); return "Stylo médical"; },
    drink() { w.soif = 40; setTimeout(() => { w.soif = 70; w.tox = Math.min(3, w.tox + 1); }, 2500); return "Un verre"; },
    overdose() { w.tox = 3; return "Overdose"; },
    sober() { w.tox = 0; w.soif = null; return "Sobre"; },
    longQuantum() { const m = SIM.quantum(); w.q.long = true; return m + " (75 s)"; },
    mission() { const m = ((w.contract.m || 0) + 1) % CONTRATS.length, k = CONTRATS[m]; w.contract = { ...w.contract, m, done: 1, endsAt: k.min ? Date.now() + k.min * 60e3 : null, revision: w.contract.revision + 1 }; return "Contrat : " + k.title; },
    presse() { w.contract.endsAt = Date.now() + 15 * 60e3 + 4000; w.contract.revision++; return "Fin du contrat dans 15 minutes"; },
    objective() { w.contract.done = (w.contract.done % CONTRATS[w.contract.m || 0].n) + 1; w.contract.revision++; return "Objectif rempli"; },
    oxygen() { if (w.phase === "pilot") SIM.foot(); w.oxygen = 0.15; return "Oxygène bas"; },
    place() { w.place = (w.place + 1) % PLACES.length; w.atPlanet = true; return "Lieu : " + PLACES[w.place][2].display_name; },
    downed() { if (w.phase === "pilot") SIM.foot(); w.vie = 0; ev("GAME_EVENT_TYPE_ACTOR_DOWNED"); return "À terre"; },
    zero() { w.vie = 0; return "Santé à zéro, sans annonce du jeu"; },
    dead() {
      w.vie = 0; ev("GAME_EVENT_TYPE_ACTOR_DEAD");
      setTimeout(() => { SIM.foot(); w.vie = 100; w.health = 0.96; w.oxygen = 1; w.place = 0; ev("GAME_EVENT_TYPE_ACTOR_RESPAWN"); }, 4000);
      return "Mort (réapparition dans 4 s)";
    },
  };
  function land(finalVs) {
    if (w.phase !== "pilot") SIM.seat();
    w.atPlanet = true; w.q.state = "IDLE"; ship.opMode = "FLIGHT";
    const from = w.ralt > 50 ? w.ralt : 320;
    w.anim = { kind: "land", t0: Date.now(), from, dur: 22000, finalVs };
    setTimeout(() => { if (ship.gear !== "DEPLOYED" && ship.gear !== "DEPLOYING") { ship.gear = "DEPLOYING"; ship.gearT = Date.now() + 1800; } }, 2500);
    return finalVs > 4 ? "Approche, posé brutal" : "Approche, posé en douceur";
  }

  function step(now) {
    // Animation d'altitude (décollage, approche)
    const a = w.anim;
    if (a) {
      const k = Math.min(1, (now - a.t0) / a.dur);
      if (a.kind === "climb") {
        const prev = w.ralt;
        w.ralt = a.from + (a.to - a.from) * ease(k);
        w.vsi = (w.ralt - prev) / (INTERVAL_MS / 1000);
        w.speed = 20 + 160 * k;
        if (k >= 1) { w.anim = null; w.vsi = 0; w.speed = 180; }
      } else {
        // Approche : descente qui ralentit, puis contact à la vitesse voulue
        const prev = w.ralt;
        w.ralt = Math.max(0, a.from * Math.pow(1 - k, a.finalVs > 4 ? 1.6 : 3));
        w.vsi = k < 0.97 ? (w.ralt - prev) / (INTERVAL_MS / 1000) : -a.finalVs;
        if (k > 0.9) w.vsi = Math.min(w.vsi, -a.finalVs);
        w.speed = 8 + w.ralt / 6;
        if (k >= 1) { w.anim = null; w.ralt = 0; w.vsi = 0; w.speed = 0; }
      }
    }
    // Saut quantique : alignement → voyage → refroidissement → arrivée
    const q = w.q;
    if (q.state === "ALIGNING" && now > q.until) { q.state = "TRAVELING"; q.from = now; q.until = now + (q.long ? 75000 : 18000); }
    else if (q.state === "TRAVELING" && now > q.until) { q.state = "COOLDOWN"; q.until = now + 4000; w.place = q.next; ship.opMode = "FLIGHT"; }
    else if (q.state === "COOLDOWN" && now > q.until) { q.state = "IDLE"; q.dest = null; }
    // Récupérations lentes
    if (now - w.lastHit > 5000) w.shields = Math.min(1, w.shields + 0.004);
    w.boost = Math.min(1, w.boost + 0.0015);
    if (w.oxygen < 1 && w.oxygen >= 0.15) w.oxygen = Math.min(1, w.oxygen + 0.0008);
    finTransits(now);
  }

  function buildFrame(sent) {
    const now = Date.now();
    const t = (now - T0) / 1000;
    step(now);
    const landed = w.phase === "pilot" && w.atPlanet && w.ralt < 0.5 && !w.anim;
    const hit = now < w.hitUntil, missile = now < w.misUntil;
    const q = w.q;
    const travel = q.state === "TRAVELING";
    const p = {
      t, now, seq: ++seq, menu: w.menu, phase: w.phase, atPlanet: w.atPlanet, ralt: w.atPlanet ? w.ralt : 0, vsi: w.vsi, landed,
      speed: travel ? 0 : w.speed, hit, missile,
      proxState: w.anim && w.anim.kind === "land" && w.ralt < 30 ? "ANNUNCIATOR_STATE_MAJOR_FLASHING" : w.anim && w.anim.kind === "land" && w.ralt < 100 ? "ANNUNCIATOR_STATE_MINOR_FLASHING" : "ANNUNCIATOR_STATE_NOMINAL",
      coolState: null, qState: ship.power ? q.state : "OFF", spool: q.state === "COOLDOWN" ? 1 - (q.until - now) / 4000 : 1,
      calib: q.state === "ALIGNING" ? 1 - (q.until - now) / 5000 : travel ? 1 : 0, dest: q.state === "ALIGNING" || travel ? q.dest : null,
      eta: travel ? (q.until - now) / 1000 : null, dist: travel ? ((q.until - now) / 1000) * 2.3e8 : null,
      shields: w.shields, health: w.health, fuel: w.fuel, qfuel: w.qfuel, boost: w.boost, uec: w.uec, crime: w.crime, oxygen: w.oxygen,
      hierarchy: w.atPlanet || q.state === "COOLDOWN" ? PLACES[w.place] : PLACES[w.place].slice(0, 1),
      armistice: w.phase === "foot" && w.atPlanet,
      contract: { revision: w.contract.revision, done: w.contract.done, m: w.contract.m, endsAt: w.contract.endsAt || T0 + 45 * 60 * 1000 },
      events: w.events.splice(0),
      rad: w.rad, ext: w.ext, breath: w.breath, body: w.body, tox: w.tox, vie: w.vie, soif: w.soif,
    };
    return makeFrame(p, sent);
  }

  return { buildFrame, sim: (cmd) => (SIM[cmd] ? { ok: true, msg: SIM[cmd]() } : { ok: false, msg: "Commande inconnue" }), state: () => ({ phase: w.phase, alt: Math.round(w.ralt), q: w.q.state, place: PLACES[w.place][2].display_name }) };
}

const ann = (on, major) => (on ? (major ? "ANNUNCIATOR_STATE_MAJOR_FLASHING" : "ANNUNCIATOR_STATE_MINOR_ON") : "ANNUNCIATOR_STATE_NOMINAL");

// Construit une image de télémétrie à partir d'un état simple (scénario ou bac à sable).
// Propres au scénario, facultatifs : gAmp, shldState, shHit, boostState, arme3, stress, jurisdiction
function makeFrame(p, sent) {
  const { t, now, phase, atPlanet, ralt, vsi, landed, speed, hit, missile } = p;
  const sh = ship.shields && ship.power ? p.shields : 0, avant = sh * (p.shHit != null ? p.shHit : 1);
  const arme3 = p.arme3 || { prete: true, groupe: true };
  const g = landed ? 1 : 1 + Math.abs(Math.sin(t / 2.3)) * (p.gAmp || (hit ? 4 : 1.2));
  ship.gPeak = Math.max(ship.gPeak, g);
  const turretPhase = phase === "turret";
  const seated = phase === "pilot" || turretPhase;
  const vehicle = {
    state: {
      name: MOCK_SHIP[1], class_name: MOCK_SHIP[0], manufacturer: MOCK_SHIP[2],
      type: "VEHICLE_TYPE_SPACESHIP", lights_enabled: ship.lights,
      doors: {
        open_state: ship.doorsOpen ? "DOOR_OPEN_STATE_OPENED" : "DOOR_OPEN_STATE_CLOSED",
        lock_state: ship.reel ? "DOOR_LOCK_STATE_UNSPECIFIED" : ship.locked ? "DOOR_LOCK_STATE_LOCKED" : "DOOR_LOCK_STATE_UNLOCKED",
      },
      annunciators: {
        pwr: ship.power ? ann(false) : "ANNUNCIATOR_STATE_OFF",
        wpn: ship.weapons ? ann(false) : "ANNUNCIATOR_STATE_OFF",
        thr: ship.engines ? ann(false) : "ANNUNCIATOR_STATE_OFF",
        shld: ship.shields ? p.shldState || ann(hit || sh < 0.05, sh < 0.05) : "ANNUNCIATOR_STATE_OFF",
        cool: !ship.power ? "ANNUNCIATOR_STATE_OFF" : p.coolState || ann(false),
        qdrv: p.qState === "OFF" ? "ANNUNCIATOR_STATE_OFF" : ann(false), radr: ann(false),
        prox: p.proxState, hit: ann(hit, true), misl: ann(missile, true),
      },
      flight: {
        state: { is_landed: landed, gear: `VEHICLE_COMPONENT_DEPLOYMENT_STATE_${ship.gear}`, vtol: `VEHICLE_COMPONENT_DEPLOYMENT_STATE_${ship.vtol}` },
        settings: {
          ifcs_coupled: aide(ship.coupled), ifcs_esp: aide(ship.esp),
          ifcs_gravity_compensation: aide(ship.gravComp), ifcs_g_safe: aide(ship.gsafe),
          ifcs_cruise_mode: aide(ship.cruise), ifcs_speed_limiter: aide(ship.limiter),
          ifcs_proximity_assist: aide(ship.prox, ship.gear === "DEPLOYED"), ifcs_stability: aide(ship.stability),
          ifcs_core: aide(ship.power), ifcs_wind_compensation: aide(ship.wind),
          advanced_hud_enabled_nav: ship.hud, advanced_hud_enabled_scm: ship.hud,
          flight_light_amplification: ship.nightvis,
        },
        instruments: {
          speed, hydrogen_fuel: p.fuel, quantum_fuel: p.qfuel != null ? p.qfuel : 0.64,
          g_meter: { current: g, max: ship.gPeak },
          boost: p.boostState || { engaged: false, output: 0.4, reserves: p.boost, critical: p.boost < 0.1 },
          altitude: atPlanet ? 300 + ralt : null, radar_altitude: ralt, vertical_speed_indicator: vsi,
          atmospheric_density: atPlanet ? 0.8 : 0, heading: (t * 8) % 360,
        },
      },
      power: {
        powerplants: ship.power, engines: ship.engines && ship.power, weapons: ship.weapons && ship.power, coolers: ship.power,
        life_support: ship.power, gravity_generators: ship.power, sensors: ship.power,
        shield_generators: ship.shields && ship.power, shield_emitters: ship.shields && ship.power,
      },
      shields: (() => { const l = [avant * (ship.renforce ? 1.6 : 1), sh, sh * (hit ? 0.65 : 1), sh].map((x, i) => (ship.renforce && i ? x * 0.8 : x)); const m = ship.monte ? Math.min(1, (Date.now() - ship.monte) / 6000) : 1; return { level: (l.reduce((a, b) => a + b, 0) / 4) * m, faces: l.map((x) => Math.min(1, x) * m) }; })(),
      health: p.health,
      master_mode: { mode: `VEHICLE_MASTER_MODE_${ship.mode}`, spooled: now > ship.spoolUntil },
      quantum_travel: { state: `QUANTUM_TRAVEL_STATE_${p.qState}`, spool_ratio: p.spool, calibration_ratio: p.calib, destination: p.dest, eta_seconds: p.eta, remaining_distance_m: p.dist },
    },
  };
  const weapons = {
    settings: {
      gimbals_locked: ship.gimbalsLocked, staggered_fire: ship.staggered, use_lag_pips: ship.lag, use_fading_pips: ship.fade,
      precision_lines: ship.precLines, use_single_pips: ship.singlePip, magnified_ui: ship.magUi,
    },
    preset_index: turretPhase ? 0 : ship.groupe, preset_name: turretPhase ? "Turret Guns" : ship.groupe ? "Panther" : "All Weapons",
    weapons: turretPhase
      ? [{ name: "CF-227 Badger Repeater", is_powered: ship.weapons, ready_to_fire: ship.weapons && !hit, contained_in_preset: true },
         { name: "CF-227 Badger Repeater", is_powered: ship.weapons, ready_to_fire: ship.weapons, contained_in_preset: true }]
      : [{ name: "M5A Laser Cannon", is_powered: ship.weapons, ready_to_fire: ship.weapons, contained_in_preset: true },
         { name: "M5A Laser Cannon", is_powered: ship.weapons, ready_to_fire: ship.weapons, contained_in_preset: true },
         { name: "CF-337 Panther Repeater", is_powered: ship.weapons, ready_to_fire: ship.weapons && arme3.prete, contained_in_preset: arme3.groupe }].filter((x) => !ship.groupe || /Panther/.test(x.name)),
    countermeasures: turretPhase ? [] : [{ type: "COUNTERMEASURE_TYPE_DECOY", amount: p.decoys != null ? p.decoys : 24 }, { type: "COUNTERMEASURE_TYPE_NOISE", amount: 12 }],
  };
  const c = p.contract;
  const frame = {
    header: { sequence: p.seq, game_time_unix_ms: now },
    game: {
      state: "GAME_STATE_IN_GAME", menu_open: !!p.menu, game_mode: "SC_Default",
      debug: {
        fps: 58 + 6 * Math.sin(t / 3), frame_time_ms: 16.8, main_thread_ms: 12.1, render_thread_ms: 9.4, gpu_ms: 14.2,
        vram: { used_mb: 9100, budget_mb: 12000 },
        network: { ping_ms: 38 + 6 * Math.sin(t), packet_loss_percent: 0.2, bits_per_second_in: 420000, bits_per_second_out: 90000 },
        server: { fps: 28.5, min_frame_time_ms: 30, max_frame_time_ms: 48, hitch_count: 2 },
        universe_time_unix_ms: now, shard_id: "mock-eu-01", shard_name: "Mock EU 01",
      },
    },
    // Comme le vrai jeu : vehicle seulement aux commandes, turret seulement en tourelle
    vehicle: phase === "pilot" ? vehicle : null,
    turret: turretPhase ? { light_amplification: ship.turretNv } : null,
    weapons: seated ? weapons : null,
    actor: {
      vitals: {
        health: { current: hit ? 86 : p.vie != null ? p.vie : 100, max: 100 }, oxygen: { current: Math.round(p.oxygen * 100), max: 100 },
        hunger: { current: 100 - (t % 900) / 9, max: 100 }, thirst: { current: p.soif != null ? p.soif : 100 - (t % 600) / 6, max: 100 },
        body_temperature: { current: p.body != null ? p.body : 36.8 + 0.3 * Math.sin(t / 20), max: 42 },
        heart_rate: 72 + (hit || missile ? 45 : 0) + ((p.stress != null ? p.stress : phase === "pilot" && ralt > 0 && ralt < 100) ? 20 : 0) + 6 * Math.sin(t / 5),
        gravity: atPlanet ? 1 : 0, pressure: 1, intoxication_level: p.tox || 0,
      },
      state: {
        locomotion: seated ? "ACTOR_LOCOMOTION_STATE_SEATED" : "ACTOR_LOCOMOTION_STATE_ON_FOOT",
        crew_role: phase === "pilot" ? "ACTOR_CREW_ROLE_PILOT" : turretPhase ? "ACTOR_CREW_ROLE_GUNNER" : "ACTOR_CREW_ROLE_UNSPECIFIED",
        seat_name: phase === "pilot" ? "Pilot Seat" : turretPhase ? "Rear Turret" : "",
        uec_balance: p.uec,
        operator_mode: phase === "pilot" ? `ACTOR_OPERATOR_MODE_${ship.opMode}` : turretPhase ? "ACTOR_OPERATOR_MODE_TURRET" : null,
        location: {
          hierarchy: p.hierarchy,
          jurisdiction: atPlanet ? p.jurisdiction || { id: "local", display_name: (p.hierarchy[1] || p.hierarchy[0]).display_name } : null,
          armistice_zone: p.armistice,
        },
        tracked_contract: {
          revision: c.revision,
          details: sent.value !== c.revision ? contratDe(c) : null,
        },
        crime_stat: p.crime, player_name: "MockPilot",
      },
      environment: { external_temperature: p.ext != null ? p.ext : atPlanet ? 18 : -270, ambient_radiation_rate: p.rad != null ? p.rad : 0.02, breathable_atmosphere: p.breath != null ? p.breath : atPlanet },
    },
    events: { events: p.events.map((type) => ({ type })) },
  };
  sent.value = c.revision;
  return frame;
}

function createScenario(startAt = 0) {
  const T0 = Date.now() - startAt * 1000;
  let seq = 0;
  let lastPhase = null;
  const contract = { revision: 1, done: 1, lastBump: T0 };

  return function buildFrame(sent) {
    const now = Date.now();
    const t = (now - T0) / 1000;
    const c = t % CYCLE_S;
    const loop = Math.floor(t / CYCLE_S);
    const phase = phaseOf(c);
    const events = [];

    if (phase !== lastPhase) {
      if (lastPhase === null) events.push("GAME_EVENT_TYPE_ACTOR_SPAWN");
      if (lastPhase === "pilot" || lastPhase === "turret") events.push("GAME_EVENT_TYPE_ACTOR_LEAVE_SEAT");
      if (phase === "pilot" || phase === "turret") events.push("GAME_EVENT_TYPE_ACTOR_ENTER_SEAT");
      if (phase === "pilot" && lastPhase !== "turret") { ship.opMode = "FLIGHT"; setMode("NAVIGATION"); }
      lastPhase = phase;
    }
    if (c >= 86 && c < 86.06) { setMode("SCM"); ship.opMode = "COMBAT"; }
    if (c >= 122 && c < 122.06) { setMode("NAVIGATION"); ship.opMode = "FLIGHT"; }
    finTransits(now);

    // --- Quantique
    let qState = "IDLE", spool = 1, calib = 0, eta = null, dist = null, dest = null;
    if (c >= 40 && c < 52) { qState = "ALIGNING"; calib = (c - 40) / 12; dest = DEST[loop % 3]; }
    else if (c >= 52 && c < 80) { qState = "TRAVELING"; calib = 1; dest = DEST[loop % 3]; eta = 80 - c; dist = eta * 2.3e8; }
    else if (c >= 80 && c < 86) { qState = "COOLDOWN"; spool = (c - 80) / 6; }
    if (!ship.power) qState = "OFF";

    // --- Altitude : décollage 15-40, approche 122-142, posé 142-150
    let atPlanet = false, ralt = 0, vsi = 0;
    if (c < 15 || c >= 142) { atPlanet = true; ralt = 0; }
    else if (c < 40) { atPlanet = true; ralt = Math.pow((c - 15) / 25, 1.6) * 6000; vsi = 6000 * 1.6 * Math.pow((c - 15) / 25, 0.6) / 25; }
    else if (c >= 122) { atPlanet = true; const k = (142 - c) / 20; ralt = 900 * Math.pow(k, 1.7); vsi = -(900 * 1.7 * Math.pow(Math.max(k, 0.001), 0.7)) / 20; }
    const landed = atPlanet && ralt < 0.5;
    const speed = qState === "TRAVELING" ? 0 : landed ? 0 : c >= 122 ? 20 + ralt / 8 : Math.max(0, 180 + 120 * Math.sin(t / 6));

    // --- Combat
    const hit = (c > 94 && c < 98) || (c > 110 && c < 113);
    const missile = (c > 96 && c < 100) || (c > 111 && c < 115);

    // Proximité : alerte mineure sous 100 m, majeure clignotante sous 30 m (pendant l'approche)
    const proxState = c >= 122 && c < 142 && ralt < 30 ? "ANNUNCIATOR_STATE_MAJOR_FLASHING"
      : c >= 122 && c < 142 && ralt < 100 ? "ANNUNCIATOR_STATE_MINOR_FLASHING" : "ANNUNCIATOR_STATE_NOMINAL";

    if (now - contract.lastBump > 25000) {
      contract.lastBump = now;
      contract.done = (contract.done % 5) + 1;
      contract.revision++;
    }

    return makeFrame({
      t, now, seq: ++seq, phase, atPlanet, ralt, vsi, landed, speed, hit, missile, proxState, events,
      // Panne de refroidissement simulée pendant le combat
      coolState: c > 90 && c < 104 ? (c > 98 ? "ANNUNCIATOR_STATE_MAJOR_FLASHING" : "ANNUNCIATOR_STATE_MINOR_ON") : null,
      qState, spool, calib, dest, eta, dist,
      gAmp: c >= 86 && c < 104 ? 5 : 2,
      shields: 1, shHit: hit ? 0.3 + 0.2 * Math.sin(t * 3) : 1, shldState: ann(hit, false),
      health: hit ? 0.74 : 0.86, fuel: 0.82 - (t % 600) / 1500, qfuel: 0.64 - (qState === "TRAVELING" ? (c - 52) / 300 : 0),
      boostState: { engaged: Math.sin(t / 4) > 0.8, output: 0.4, reserves: 0.5 + 0.5 * Math.cos(t / 7), critical: Math.cos(t / 7) < -0.9 },
      arme3: { prete: c % 7 > 1, groupe: c < 95 }, decoys: Math.max(0, 24 - Math.floor(Math.max(0, c - 96))),
      stress: phase === "pilot" && c >= 122 && ralt < 100, oxygen: 0.97, uec: 1284350, crime: 0,
      hierarchy: atPlanet ? LOC_ORISON : LOC_SPACE, jurisdiction: { id: "crusader", display_name: "Crusader Industries" }, armistice: phase === "foot",
      contract: { revision: contract.revision, done: contract.done, endsAt: T0 + 45 * 60 * 1000 },
    }, sent);
  };
}

// ---------------------------------------------------------------------------
// Service gRPC
// ---------------------------------------------------------------------------
// sandbox: true → monde stable piloté par sim(commande) ; sinon scénario en boucle de 150 s
function startMock({ port = 2942, passphrase = "mock-passphrase", actionsEnabled = true, startAt = 0, sandbox = false, log = console.log, anglais = false } = {}) {
  ANGLAIS = anglais;
  const box = sandbox ? createSandbox() : null;
  const buildFrame = box ? box.buildFrame : createScenario(startAt);
  const authOk = (call) => call.metadata.get("authorization")[0] === `Bearer ${passphrase}`;
  const unauth = { code: grpc.status.UNAUTHENTICATED, details: "invalid passphrase" };
  const disabled = { code: grpc.status.FAILED_PRECONDITION, details: "trigger actions disabled" };
  const lastTrigger = new Map();
  // Un seul scénario partagé ; chaque client reçoit les frames à 20 Hz.
  // Les détails du contrat sont construits à chaque frame puis retirés pour les
  // clients qui ont déjà reçu cette révision (comme le vrai jeu).
  const clients = new Set();
  setInterval(() => {
    const frame = buildFrame({ value: -1 });
    for (const cl of clients) {
      const f = { ...frame, actor: { ...frame.actor, state: { ...frame.actor.state } } };
      const tc = f.actor.state.tracked_contract;
      if (cl.rev === tc.revision) f.actor.state.tracked_contract = { revision: tc.revision, details: null };
      cl.rev = tc.revision;
      cl.call.write(f);
    }
  }, INTERVAL_MS).unref();

  const impl = {
    TelemetryStream(call) {
      if (!authOk(call)) return call.emit("error", unauth);
      const cl = { call, rev: -1 };
      clients.add(cl);
      log("[mock] client connecté");
      const bye = () => { if (clients.delete(cl)) log("[mock] client déconnecté"); };
      call.on("cancelled", bye);
      call.on("close", bye);
    },
    ListTriggerableActions(call, cb) {
      if (!authOk(call)) return cb(unauth);
      if (!actionsEnabled) return cb(disabled);
      cb(null, { actions: Object.entries(ACTIONS).map(([action_name, [category]]) => ({ action_name, category, holdable: HOLDABLE.has(action_name) })) });
    },
    TriggerGameAction(call, cb) {
      if (!authOk(call)) return cb(unauth);
      if (!actionsEnabled) return cb(disabled);
      const name = call.request.action_name;
      const a = ACTIONS[name];
      if (!a && !HORS_LISTE.has(name)) return cb(null, { status: "TRIGGER_GAME_ACTION_STATUS_UNKNOWN_ACTION", message: name });
      if (call.request.hold_ms && !HOLDABLE.has(name)) return cb(null, { status: "TRIGGER_GAME_ACTION_STATUS_HOLD_NOT_ALLOWED", message: "" });
      const now = Date.now();
      if (now - (lastTrigger.get(name) || 0) < 200) return cb(null, { status: "TRIGGER_GAME_ACTION_STATUS_RATE_LIMITED", message: "" });
      lastTrigger.set(name, now);
      if (a) a[1]();
      log(`[mock] action ${name}${call.request.hold_ms ? ` tenue ${call.request.hold_ms} ms` : ""}`);
      cb(null, { status: "TRIGGER_GAME_ACTION_STATUS_OK", message: "" });
    },
  };

  const server = new grpc.Server();
  server.addService(pkg.GameTelemetryService.service, impl);
  return new Promise((resolve, reject) => {
    server.bindAsync(`127.0.0.1:${port}`, grpc.ServerCredentials.createInsecure(), (err) => {
      if (err) return reject(err);
      log(`[mock] faux jeu sur 127.0.0.1:${port} — passphrase « ${passphrase} »${actionsEnabled ? "" : " — actions désactivées"}${box ? " — bac à sable" : ""}`);
      server.sim = box ? box.sim : () => ({ ok: false, msg: "Scénario en boucle : simulateur indisponible" });
      server.simState = box ? box.state : () => null;
      resolve(server);
    });
  });
}

module.exports = { startMock };

if (require.main === module) {
  const arg = (name, def) => {
    const a = process.argv.find((x) => x.startsWith(`--${name}=`));
    return a ? a.split("=").slice(1).join("=") : def;
  };
  startMock({
    port: Number(arg("port", 2942)),
    passphrase: arg("passphrase", "mock-passphrase"),
    actionsEnabled: !process.argv.includes("--no-actions"),
  }).catch((e) => { console.error("[mock] impossible d'écouter :", e.message); process.exit(1); });
  setInterval(() => {}, 1 << 30); // garde le processus en vie
}
