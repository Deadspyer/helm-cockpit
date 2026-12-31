// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Groupes de boutons. Noms d'actions repris de la liste du plugin StarDeck officiel ;
// un bouton dont l'action n'est pas proposée par le jeu (ListTriggerableActions)
// reste en affichage seul.
//
// state(frame) : "on" | "off" | "transit" | "na"   (absent = bouton momentané)
// guard : "hold"   = appui maintenu 0,6 s (bandes jaunes)
//         "danger" = appui maintenu 1,5 s (bandes rouges)
// suivi  : l'état s'écrit sur le bouton, et Helm vérifie qu'il a changé.  aide : ce que ça fait, au doigt gardé dessus
// touche : passe par une touche du clavier, le jeu ne fait rien de la commande directe
// gris   : (frame) → grisé en ce moment, sans bouger de place.
// pilote : grisé à la tourelle.   holdMs, charge : appui tenu dans le jeu

export const veh = (f) => f && f.vehicle && f.vehicle.state; // f est vide tant que le jeu n'a rien envoyé
// Où est le joueur : tous les noms, du système au lieu précis, ou seulement le dernier. Son contrat suivi
const etatDe = (f) => (f && f.actor && f.actor.state) || {};
export const lieux = (f) => ((etatDe(f).location && etatDe(f).location.hierarchy) || []).map((l) => l && l.display_name).filter(Boolean);
export const lieuDe = (f) => lieux(f).pop() || "";
export const contratDe = (f) => (etatDe(f).tracked_contract && etatDe(f).tracked_contract.details) || null;
export const flight = (f) => veh(f) && veh(f).flight;
export const fstate = (f) => flight(f) && flight(f).state;
export const settings = (f) => flight(f) && flight(f).settings;
export const power = (f) => veh(f) && veh(f).power;
export const wset = (f) => f.weapons && f.weapons.settings;
export const opMode = (f) => f.actor && f.actor.state && f.actor.state.operator_mode;

export const deploy = (s) =>
  s == null || s.endsWith("UNSPECIFIED") ? "na" : s.endsWith("_DEPLOYED") ? "on" : s.endsWith("_RETRACTED") ? "off" : "transit";
// Une aide au pilotage : « enabled » = en marche, « active » = elle agit en ce moment. En marche sans agir : en attente.
// Coupée, elle doit rester touchable : c'est justement là qu'on veut la rallumer.
export const avail = (a) => (!a ? "na" : !a.enabled ? "off" : a.active ? "on" : "veille");
export const bool = (v) => (v == null ? "na" : v ? "on" : "off");
// À bord : aux commandes, ou dans une tourelle (le jeu n'y envoie pas toujours l'état du vaisseau)
export const aBord = (f) => !!f && (!!veh(f) || !!f.turret || /(GUNNER|PILOT)$/.test((f.actor && f.actor.state && f.actor.state.crew_role) || ""));
// À la tourelle : le pilote garde ses commandes (feux…)
export const aLaTourelle = (f) => !!f && (!!f.turret || /GUNNER$/.test((f.actor && f.actor.state && f.actor.state.crew_role) || ""));
export const inVeh = (f) => (aBord(f) ? "off" : "na"); // momentané, seulement à bord
export const masterIs = (f, m) => {
  const mm = veh(f) && veh(f).master_mode;
  if (!mm) return "na";
  if (!mm.mode.endsWith(m)) return "off";
  return mm.spooled ? "on" : "transit";
};
export const opIs = (m) => (f) => (!opMode(f) ? "na" : opMode(f).endsWith("_" + m) ? "on" : "off");
export const wbool = (k, invert) => (f) => (wset(f) ? (!!wset(f)[k] !== !!invert ? "on" : "off") : "na");

export const DECKS = {
  vol: { label: "VOL", icon: "nav", items: [
    { label: "TRAIN", icon: "gear", action: "v_toggle_landing_system", state: (f) => deploy(fstate(f) && fstate(f).gear) },
    { label: "VTOL", icon: "vtol", action: "v_vtol_toggle", state: (f) => deploy(fstate(f) && fstate(f).vtol) },
    { label: "COUPLÉ", icon: "coupled", action: "v_ifcs_vector_decoupling_toggle", suivi: true, aide: "allumé, le vaisseau va où pointe le nez. Éteint, il garde son élan pendant que tu tournes", state: (f) => avail(settings(f) && settings(f).ifcs_coupled) },
    { label: "ESP", icon: "esp", action: "v_ifcs_toggle_esp", touche: "flight.esp", suivi: true, aide: "ralentit ton viseur quand il passe sur une cible. En attente : pas de cible devant toi", state: (f) => avail(settings(f) && settings(f).ifcs_esp) },
    { label: "G-SAFE", icon: "gsafe", action: "v_ifcs_toggle_gforce_safety", suivi: true, aide: "limite les virages pour ne pas t'évanouir", state: (f) => avail(settings(f) && settings(f).ifcs_g_safe) },
    { label: "CRUISE", icon: "cruise", action: "v_ifcs_throttle_swap_mode", suivi: true, aide: "garde la vitesse sans tenir les gaz", state: (f) => avail(settings(f) && settings(f).ifcs_cruise_mode) },
    { label: "LIMITEUR", icon: "limiter", action: "v_ifcs_speed_limiter_toggle", suivi: true, aide: "la vitesse ne dépasse pas celle que tu as réglée", state: (f) => avail(settings(f) && settings(f).ifcs_speed_limiter) },
    { label: "PROX.", icon: "prox", action: "v_ifcs_proximity_assist_toggle", touche: "flight.prox", suivi: true, aide: "freine près du sol et des obstacles. En attente : rien autour", state: (f) => avail(settings(f) && settings(f).ifcs_proximity_assist) },
    { label: "STABILITÉ", icon: "stability", action: "v_ifcs_stability_toggle", touche: "flight.stab", suivi: true, aide: "calme les secousses et les dérapages", state: (f) => avail(settings(f) && settings(f).ifcs_stability) },
    { label: "COMP. GRAV", icon: "gravity", action: "v_ifcs_gravity_compensation_toggle", suivi: true, aide: "les moteurs te portent : éteint, le vaisseau tombe", state: (f) => avail(settings(f) && settings(f).ifcs_gravity_compensation) },
    { label: "COMP. VENT", icon: "wind", action: "v_ifcs_wind_compensation_toggle", suivi: true, aide: "les moteurs corrigent le vent", state: (f) => avail(settings(f) && settings(f).ifcs_wind_compensation) },
    { label: "RESET G", icon: "resetg", action: "v_ifcs_reset_gmeter_max", state: inVeh },
  ]},
  sys: { label: "SYSTÈMES", icon: "power", items: [
    { label: "FLIGHT READY", icon: "flightready", action: "v_flightready", guard: "hold", state: inVeh },
    { label: "PUISSANCE", icon: "power", action: "v_power_toggle", guard: "hold", state: (f) => bool(power(f) && power(f).powerplants) },
    { label: "MOTEURS", icon: "engines", action: "v_power_toggle_thrusters", guard: "hold", state: (f) => bool(power(f) && power(f).engines) },
    { label: "ARMES", icon: "weapons", action: "v_power_toggle_weapons", guard: "hold", state: (f) => bool(power(f) && power(f).weapons) },
    { label: "BOUCLIERS", icon: "shields", action: "v_power_toggle_shields", guard: "hold", state: (f) => bool(power(f) && power(f).shield_generators) },
    { label: "FEUX", icon: "lights", action: "v_lights", pilote: true, state: (f) => bool(veh(f) && veh(f).lights_enabled) },
    { label: "PORTES", icon: "doors", action: "v_toggle_all_doors", mots: { on: "OUVERTES", off: "FERMÉES" }, state: (f) => { const d = veh(f) && veh(f).doors; return !d ? "na" : d.open_state.endsWith("OPENED") ? "on" : "off"; } },
    { label: "NIGHT VISION", icon: "nightvis", action: "v_light_amplification_toggle", state: (f) => bool(settings(f) ? settings(f).flight_light_amplification : f.turret ? f.turret.light_amplification : null) },
    { label: "HUD AVANCÉ", icon: "hud", action: "v_flight_advanced_hud_toggle", state: (f) => bool(settings(f) && settings(f).advanced_hud_enabled_nav) },
  ]},
  nav: { label: "NAV / COMMS", icon: "starmap", items: [
    { label: "NAV", icon: "nav", action: "v_master_mode_set_nav", state: (f) => masterIs(f, "NAVIGATION") },
    { label: "SCM", icon: "scm", action: "v_master_mode_set_scm", state: (f) => masterIs(f, "SCM") },
    { label: "SAUT QT", icon: "quantum", action: "v_toggle_qdrive_engagement", state: inVeh },
    { label: "STARMAP", icon: "starmap", action: "v_starmap", state: inVeh },
    { label: "ATC", icon: "atc", action: "v_atc_request", state: inVeh },
    { label: "DOCKING", icon: "dock", action: "v_toggle_docking_request", state: inVeh },
    { label: "CHARGEMENT", icon: "crate", action: "v_atc_loading_area_request", state: inVeh },
    { label: "PING", icon: "ping", action: "v_invoke_ping", charge: 2000, state: inVeh },
    // Scanner demande un appui tenu dans le jeu : un seul appui ici, Helm garde la touche
    { label: "SCAN", icon: "scan", action: "v_scanning_trigger_scan", holdMs: 3000, state: inVeh },
  ]},
  combat: { label: "COMBAT", icon: "weapons", items: [
    { label: "GIMBALS", icon: "gimbals", action: "v_weapon_gimbals_state_toggle", state: wbool("gimbals_locked", true) },
    { label: "STAGGERED", icon: "stagger", action: "v_weapon_staggered_fire_toggle", state: wbool("staggered_fire") },
    { label: "PIP LAG", icon: "leadlag", action: "v_weapon_pip_toggle_lead_lag", state: wbool("use_lag_pips") },
    { label: "PIP FONDU", icon: "fade", action: "v_weapon_pip_fade_toggle", state: wbool("use_fading_pips") },
    { label: "LIGNES PRÉC.", icon: "lines", action: "v_weapon_pip_prec_line_toggle", state: wbool("precision_lines") },
    { label: "PIP UNIQUE", icon: "pip", action: "v_weapon_pip_combination_type_toggle", state: wbool("use_single_pips") },
    { label: "UI ZOOM", icon: "magnify", action: "v_weapon_ui_scale_toggle", state: wbool("magnified_ui") },
    { label: "NIGHT VISION", icon: "nightvis", action: "v_light_amplification_toggle", state: (f) => bool(f.turret ? f.turret.light_amplification : settings(f) ? settings(f).flight_light_amplification : null) },
  ]},
  minage: { label: "MINAGE", icon: "mining", items: [
    { label: "MODE MINAGE", icon: "mining", action: "v_set_mining_mode", state: opIs("MINING") },
    { label: "FRACTURER / EXTRAIRE", icon: "laser", action: "v_toggle_mining_laser_type", state: inVeh },
    { label: "MODULE 1", icon: "canister", action: "v_mining_use_consumable1", state: inVeh },
    { label: "MODULE 2", icon: "canister", action: "v_mining_use_consumable2", state: inVeh },
    { label: "MODULE 3", icon: "canister", action: "v_mining_use_consumable3", state: inVeh },
    { label: "LARGUER CARGO", icon: "jettison", action: "v_jettison_volatile_cargo", guard: "danger", state: inVeh },
  ]},
  salvage: { label: "SALVAGE", icon: "salvage", items: [
    { label: "MODE SALVAGE", icon: "salvage", action: "v_set_salvage_mode", state: opIs("SALVAGE") },
    { label: "TÊTES : TOUTES", icon: "beam", action: "v_salvage_focus_all_heads", state: inVeh },
    { label: "TÊTE GAUCHE", icon: "left", action: "v_salvage_focus_left", state: inVeh },
    { label: "TÊTE DROITE", icon: "right", action: "v_salvage_focus_right", state: inVeh },
    { label: "FRACTURE", icon: "destruct", action: "v_salvage_focus_fracture", state: inVeh },
    { label: "DÉSINTÉGRER", icon: "beam", action: "v_salvage_focus_disintegrate", state: inVeh },
    { label: "ÉCART +", icon: "plus", action: "v_salvage_increase_beam_spacing", state: inVeh },
    { label: "ÉCART −", icon: "minus", action: "v_salvage_decrease_beam_spacing", state: inVeh },
    { label: "MODE GIMBAL", icon: "gimbals", action: "v_salvage_toggle_gimbal_mode", state: inVeh },
  ]},
};

// Sélecteur de mode opérateur (bandeau au-dessus des boutons, comme un MFD)
export const OPERATOR_MODES = [
  { mode: "FLIGHT", label: "VOL", icon: "nav", action: "v_set_flight_mode", deck: "vol" },
  { mode: "COMBAT", label: "COMBAT", icon: "weapons", action: "v_set_guns_mode", deck: "combat", needMm: "SCM" },
  { mode: "SCANNING", label: "SCAN", icon: "scan", action: "v_set_scan_mode", deck: "nav" },
  { mode: "QUANTUM_NAVIGATION", label: "QUANTUM", icon: "quantum", action: "v_set_quantum_mode", deck: "nav", needMm: "NAVIGATION" },
  { mode: "MINING", label: "MINAGE", icon: "mining", action: "v_set_mining_mode", deck: "minage" },
  { mode: "SALVAGE", label: "SALVAGE", icon: "salvage", action: "v_set_salvage_mode", deck: "salvage" },
  { mode: "REFUEL", label: "RAVITAIL.", icon: "refuel", action: "v_set_refuel_mode", deck: "sys" },
];

// ---------------------------------------------------------------------------
// Écran INGÉNIERIE
// ---------------------------------------------------------------------------
export const ENG_MASTER = [
  { label: "FLIGHT READY", icon: "flightready", action: "v_flightready", guard: "hold", state: inVeh },
  { label: "TOUT COUPER", icon: "power", action: "v_power_set_off", guard: "danger", state: inVeh },
];

// Le jeu ne commande que TOUTES les portes à la fois (aucune action porte par porte).
export const doorsOf = (f) => veh(f) && veh(f).doors;
export const DOOR_CONTROLS = [
  { label: "OUVRIR", icon: "doorOpen", action: "v_open_all_doors", state: (f) => (!doorsOf(f) ? "na" : doorsOf(f).open_state.endsWith("OPENED") ? "on" : "off") },
  { label: "FERMER", icon: "doors", action: "v_close_all_doors", state: (f) => (!doorsOf(f) ? "na" : doorsOf(f).open_state.endsWith("CLOSED") ? "on" : "off") },
  // Le jeu ne dit pas si les portes sont verrouillées : l'écran montre le dernier ordre (core/vaisseau.js)
  { label: "VERROUILLER", icon: "locks", action: "v_lock_all_doors", state: inVeh },
  { label: "DÉVERROUILLER", icon: "unlock", action: "v_unlock_all_doors", state: inVeh },
  { label: "VERR. COMPOS.", icon: "portlock", action: "v_toggle_all_portlocks", state: inVeh },
];

// ---------------------------------------------------------------------------
// Catalogue des actions de jeu (pupitre, recherche) : action → définition + groupe
// ---------------------------------------------------------------------------
// Le jeu connaît ces deux-là, mais les refuse à Helm (UNKNOWN_ACTION, relevé en jeu le 29/12/2026) : elles passent par leur touche
const LEURRES = [{ label: "DECOY", icon: "rocket", action: "v_weapon_countermeasure_decoy_launch", touche: "combat.decoy", state: inVeh }, { label: "NOISE", icon: "broadcast", action: "v_weapon_countermeasure_noise_launch", touche: "combat.noise", state: inVeh }];
export const ACTIONS = new Map();
for (const [gid, g] of Object.entries(DECKS)) for (const d of g.items) if (!ACTIONS.has(d.action)) ACTIONS.set(d.action, { ...d, group: g.label });
for (const m of OPERATOR_MODES) if (!ACTIONS.has(m.action)) ACTIONS.set(m.action, { label: "MODE " + m.label, icon: m.icon, action: m.action, state: opIs(m.mode), group: "MODES" });
for (const d of LEURRES) ACTIONS.set(d.action, { ...d, group: "COMBAT" });
for (const d of [...ENG_MASTER, ...DOOR_CONTROLS]) if (!ACTIONS.has(d.action)) ACTIONS.set(d.action, { ...d, group: "INGÉNIERIE" });