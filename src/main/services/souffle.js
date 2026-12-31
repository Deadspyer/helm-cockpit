// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le vocabulaire soufflé à Whisper avant chaque phrase : son nom, puis des phrases comme tu les dis. Il suit la situation (en
// vol, posé, minage, à pied) : en jeu, l'écoute tourne sur le processeur avec un petit modèle, et ce qu'on lui souffle compte
// beaucoup. Sur un simple bruit, il récite parfois ce texte : recite() le reconnaît.
const { EN } = require("../langue");
const LIEUX = "Hurston, Crusader, ArcCorp, microTech, Nyx, Pyro, Daymar, Yela, Cellin, Orison, Lorville, Area18, New Babbage";
const PHRASES = EN ? {
  vol: ["start the quantum jump", "nav mode", "SCM mode", "quantum mode", "request landing", "gear down", "combat mode", "shields to the front", "handbrake on", "Radada mode", "land the ship", "cancel the jump", "open the Starmap", "turn on the VTOL"],
  pose: ["request takeoff", "power up the ship", "gear up", "close the doors", "ship report", "lights on", "engines off", "request the loading area"],
  minage: ["mining mode", "scan mode", "send a ping", "what do I need for this rock", "start the timer", "nav mode", "we're looking for Quantainium"],
  pied: ["use a MedPen", "take out the multitool", "holster my weapon", "flashlight on", "put my helmet on", "open the mobiGlas", "open the doors", "request takeoff"],
  autre: ["gear down", "play the music", "start the quantum jump", "request landing", "nav mode"],
} : {
  vol: ["lance le saut quantique", "mode nav", "mode SCM", "mode quantum", "demande d'atterrissage", "sors le train", "mode combat", "boucliers à l'avant", "serre le frein", "mode Radada", "pose le vaisseau", "coupe le saut", "ouvre la Starmap", "active le VTOL"],
  pose: ["demande de décollage", "démarre les systèmes", "rentre le train", "ferme les portes", "vérifie le vaisseau", "allume les phares", "éteins les moteurs", "éteins le vaisseau", "coupe tout", "demande la zone de chargement"],
  minage: ["mode minage", "mode scan", "envoie un ping", "qu'est-ce qu'il me faut pour ce rocher", "lance le minuteur", "mode nav", "on cherche du Quantainium"],
  pied: ["donne-moi un MedPen", "sors le multitool", "range ton arme", "allume ta lampe", "mets ton casque", "ouvre le mobiGlas", "ouvre les portes", "demande de décollage"],
  autre: ["sors le train", "mets la musique", "lance le saut quantique", "demande d'atterrissage", "mode nav"],
};
function situation(f) {
  const st = f && f.actor && f.actor.state, v = f && f.vehicle && f.vehicle.state;
  if (!st) return "autre";
  if (!v || !st.operator_mode) return "pied";
  if (/MINING|SCAN/.test(st.operator_mode) || /GUNNER$/.test(st.crew_role || "")) return "minage";
  return v.flight && v.flight.state && v.flight.state.is_landed ? "pose" : "vol";
}
const maj = (s) => s[0].toUpperCase() + s.slice(1);
function souffle(nom, cap, f = null) {
  const l = PHRASES[situation(f)];
  return `${nom}, ${cap}. ` + l.map((p, i) => (i < 3 ? `${nom}, ${p}.` : `${maj(p)}.`)).join(" ") +
    (EN ? ` Next song, pause, mute Discord, be quiet. Star Citizen, docking, shields, missiles, decoy, noise, staggered, gimbals, loadout, blueprints, quantum jump, ${LIEUX}, aUEC.` :
    ` Musique suivante, pause, le son de Discord, coupe ta voix. Star Citizen, amarrage, docking, boucliers, missiles, decoy, noise, staggered, gimbals, loadout, blueprints, saut quantique, ${LIEUX}, aUEC.`);
}
const plat = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// Trois morceaux du texte soufflé, ou deux qui s'y suivent, sans presque rien d'autre : ce n'est pas toi qui parles
function recite(texte, souffleDit) {
  const nom = plat(String(souffleDit).split(",")[0]), sans = (s) => plat(s).replace(new RegExp(`^(?:${nom} )+`), "");
  const L = String(souffleDit).split(/[.]\s*/).map(sans).filter((s) => s.includes(" ")), dits = String(texte).split(/[.!?…]+\s*/).map(sans).filter((s) => s.includes(" "));
  if (dits.length < 2) return false;
  const ou = dits.map((d) => L.indexOf(d)), la = ou.filter((i) => i >= 0).length;
  if (la >= 3 && la >= dits.length - 1) return true;
  return la === dits.length && ou.some((i, k) => k > 0 && i === ou[k - 1] + 1);
}
module.exports = { souffle, recite, situation };
