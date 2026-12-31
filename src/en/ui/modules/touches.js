// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Écran TOUCHES : les touches de ton profil Star Citizen (lu seulement, jamais modifié) ou d'un XML
// importé, les raccourcis que Helm envoie (énergie, boucliers, missiles, à pied, console) et l'écriture
// dans le chat du jeu (émotes, phrases).
// Le profil du jeu ne contient que tes changements : les touches d'origine du jeu n'y sont pas.
// MANETTES : la dérive des axes et la zone morte à régler dans le jeu (manettes.js).
// MES BINDS : la liste de tout ce qu'il y a à refaire après une remise à zéro, dans l'ordre du jeu, cochée toute seule.
import { esc, norm, bus, mem, WEB } from "../core/util.js";
import { icon } from "../core/icons.js";
import { tap, onTap } from "../core/touch.js";
import { toast, keyboard, segmented, choose, numpad, sheet } from "../core/ui.js";
import { PAGES_MFD, ECRANS_MAX, choixEcran } from "../core/regle-vaisseau.js";
import { S, setSetting } from "../core/store.js";
import { choisirBouton } from "../core/bouton-manette.js";
import { ACTIONS } from "../data/decks.js";
import { liste, pris } from "../data/binds-ordre.js";
import * as MN from "./manettes.js";
import { relire as relireAxes } from "../core/axes.js";
import * as PING from "../core/ping.js";

const H = window.helm;
let root, setTabUi = null, data = null, info = null, tab = "helm", cat = "all", search = "", only = "";
const q = (s) => root.querySelector(s);

const NEUF = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// [réglage de Helm, nom, commande du jeu (son nom, ou ce qui le reconnaît)]
const HELM_KEYS = [
  ["Power", "power", [
    ["power.wpn", "More power to weapons", "v_engineering_assignment_weapons_increase"], ["power.wpnDn", "Less power to weapons", "v_engineering_assignment_weapons_decrease"],
    ["power.eng", "More power to engines", "v_engineering_assignment_engine_increase"], ["power.engDn", "Less power to engines", "v_engineering_assignment_engine_decrease"],
    ["power.shd", "More power to shields", "v_engineering_assignment_shields_increase"], ["power.shdDn", "Less power to shields", "v_engineering_assignment_shields_decrease"],
    ["power.wpnMax", "Weapons to max", "v_engineering_assignment_weapons_max"], ["power.wpnMin", "Weapons to minimum", "v_engineering_assignment_weapons_min"],
    ["power.engMax", "Engines to max", "v_engineering_assignment_engine_max"], ["power.engMin", "Engines to minimum", "v_engineering_assignment_engine_min"],
    ["power.shdMax", "Shields to max", "v_engineering_assignment_shields_max"], ["power.shdMin", "Shields to minimum", "v_engineering_assignment_shields_min"],
    ["power.qtUp", "More power to quantum"], ["power.qtDn", "Less power to quantum"],
    ["power.radUp", "More power to radar"], ["power.radDn", "Less power to radar"],
    ["power.coolUp", "More power to coolers"], ["power.coolDn", "Less power to coolers"],
    ["power.lifeUp", "More power to life support"], ["power.lifeDn", "Less power to life support"],
    ["power.mineUp", "More power to mining lasers"], ["power.mineDn", "Less power to mining lasers"],
    ["power.recupUp", "More power to salvage"], ["power.recupDn", "Less power to salvage"],
    ["power.tracUp", "More power to tractor beam"], ["power.tracDn", "Less power to tractor beam"],
    ["power.reset", "Default power distribution", "v_engineering_assignment_reset"]]],
  ["Shields and missiles", "shields", [
    ["shields.front", "Shields to front", "v_shield_raise_level_forward"], ["shields.back", "Shields to back", "v_shield_raise_level_back"],
    ["shields.left", "Shields to left", "v_shield_raise_level_left"], ["shields.right", "Shields to right", "v_shield_raise_level_right"],
    ["shields.reset", "Balance shields", "v_shield_reset_level"],
    ["missiles.mode", "Missile mode", "v_toggle_missile_mode"], ["missiles.type", "Missile type", "v_weapon_cycle_missile_fwd"],
    ["missiles.more", "Arm one more missile", "v_weapon_increase_max_missiles"], ["missiles.less", "Arm one less missile", "v_weapon_decrease_max_missiles"]]],
  ["Decoy, noise, weapon groups and turret", "turret", [
    ["combat.decoy", "Decoy", "v_weapon_countermeasure_decoy_launch"], ["combat.noise", "Noise", "v_weapon_countermeasure_noise_launch"],
    ["combat.presetPrev", "Previous weapon group", "v_weapon_preset_prev"], ["combat.presetNext", "Next weapon group", "v_weapon_preset_next"],
    ["combat.turretRecenter", "Recenter turret", "turret_recenter"], ["combat.turretGyro", "Turret gyro mode", "turret_gyromode"],
    ["combat.turretEsp", "Turret ESP", "turret_esp_toggle"]]],
  ["Flight", "limiter", [["flight.brake", "Handbrake (key held down)", "v_space_brake"], ["flight.esp", "ESP (Helm's button uses this key)", "v_ifcs_toggle_esp"],
    ["flight.prox", "PROX. (Helm's button uses this key)", "v_ifcs_proximity_assist_toggle"], ["flight.stab", "STABILITY (Helm's button uses this key)", "v_ifcs_stability_toggle"], ["combat.precision", "Slow speed (the ship slows down, gear down)", "v_auto_precision_mode_toggle"], ["flight.autoland", "Autoland (key held down)", "v_autoland"]]],
  ["Cockpit screens", "app", [
    ...Array.from({ length: ECRANS_MAX }, (_, i) => [`mfd.e${i + 1}`, `Select screen ${i + 1}`, choixEcran(i + 1)]), ...PAGES_MFD.map(([k, n, a]) => [`mfd.p.${k}`, `Page ${n.charAt(0) + n.slice(1).toLowerCase()}`, a])]],
  ["External camera", "eye", [["camera.tient", "Key to hold, then 1 to 9 on the numpad (F4 by default in the game)"], ["camera.base", "Back to the default view", /^view_(?!save|load).*(?:reset|restore)/],
    ...NEUF.flatMap((n) => [["camera.v" + n, `Go to view ${n}`, "view_load_view_" + n], ["camera.g" + n, `Save view ${n}`, "view_save_view_" + n]])]],
  ["Mining", "mining", [
    ["mining.pwrUp", "Laser power +", "v_increase_mining_throttle"], ["mining.pwrDn", "Laser power −", "v_decrease_mining_throttle"],
    ["mining.fire", "Mining laser on/off", "v_toggle_mining_laser_fire"]]],
  ["On foot", "people", [["foot.w1", "Primary weapon"], ["foot.w2", "Secondary weapon"], ["foot.w3", "Sidearm"], ["foot.tool", "Multitool"], ["foot.heal", "Heal yourself"], ["foot.ranger", "Holster weapon (key held)"]]],
  ["Game requests", "bubble", [["notif.accept", "Accept a request", "notification_accept"], ["notif.decline", "Decline a request", "notification_decline"]]],
  ["Game console", "keyboard", [["console.key", "Console key (above Tab)"]]],
];
const MAP_FR = {
  seat_general: "Seat", spaceship_general: "Ship: general", vehicle_mfd: "Screens (MFD)", spaceship_view: "View", spaceship_movement: "Flight",
  spaceship_quantum: "Quantum", spaceship_docking: "Docking", spaceship_targeting: "Targeting", spaceship_targeting_advanced: "Advanced targeting",
  spaceship_target_hailing: "Hailing", spaceship_radar: "Radar", spaceship_scanning: "Scan", spaceship_mining: "Mining (ship)", spaceship_salvage: "Salvage",
  turret_movement: "Turret", turret_advanced: "Advanced turret", spaceship_weapons: "Weapons", spaceship_missiles: "Missiles", spaceship_defensive: "Defense",
  spaceship_auto_weapons: "Auto weapons", spaceship_power: "Power", spaceship_hud: "Interface", lights_controller: "Lights", stopwatch: "Stopwatch",
  player: "On foot", prone: "Prone", mapui: "Starmap", tractor_beam: "Tractor beam", mining: "Mining (on foot)", zero_gravity_eva: "Zero-G (EVA)",
  zero_gravity_traversal: "Zero-G", vehicle_general: "Vehicle: general", vehicle_driver: "Vehicle: driving", spectator: "Spectator", default: "General",
  player_emotes: "Emotes", player_input_optical_tracking: "Head tracking", player_choice: "Choice (interaction)", view_director_mode: "Director mode",
};
const KEY_FR = { "num+": "Num +", "num-": "Num −", "num*": "Num ×", "num/": "Num /", "num.": "Num .", numenter: "Num Enter", tab: "Tab", lalt: "Left Alt", alt: "Left Alt", ralt: "Alt Gr", altgr: "Alt Gr", lctrl: "Left Ctrl", ctrl: "Left Ctrl", rctrl: "Right Ctrl", lshift: "Left Shift", shift: "Left Shift", rshift: "Right Shift", space: "Space", enter: "Enter", escape: "Esc", pgup: "PgUp", pgdn: "PgDn", np_add: "Num +", np_subtract: "Num −", np_multiply: "Num ×", np_divide: "Num /", np_period: "Num .", np_enter: "Num Enter", mouse1: "Left click", mouse2: "Right click", mouse3: "Middle click", mwheel_up: "Wheel ↑", mwheel_down: "Wheel ↓" };
const keyFr = (k) => k.replace(/\bnum\+$/, "np_add").split("+").map((p) => KEY_FR[p] || (/^(?:np_|num)\d$/.test(p) ? "Num " + p.slice(3) : /^button(\d+)$/.test(p) ? "button " + p.slice(6) : p.length <= 3 ? p.toUpperCase() : p)).join(" + ");
const devOf = (b) => (b.dev.startsWith("kb") ? "kb" : b.dev.startsWith("mo") ? "mo" : "js");
// Un seul nom par appareil, dans les trois onglets
const appareil = (dev, devs) => (dev.startsWith("kb") ? "Keyboard" : dev.startsWith("mo") ? "Mouse" : String((devs || {})[dev] || dev).replace(/^(LEFT|RIGHT) VPC Stick WarBRD$/, (m, s) => (s === "LEFT" ? "L stick" : "R stick")).replace(/^VPC MongoosT.*$/, "Throttle").replace(/^R3 Racing Wheel.*$/, "Wheel and pedals"));
function bindFr(b) {
  const name = appareil(b.dev, data && data.devices);
  if (b.cleared) return name + ": removed";
  return (devOf(b) === "kb" ? "" : name + " · ") + keyFr(b.helm || b.key) + (b.tap ? " (×2)" : "");
}
const pretty = (a) => (ACTIONS.get(a) && ACTIONS.get(a).label) || a.replace(/^v_|^pc_/, "").replace(/_/g, " ");
function findAction(name, d = data) {
  if (!d || !d.ok) return null;
  for (const m of d.maps) { const a = m.actions.find((x) => (name.test ? name.test(x.name) : x.name === name)); if (a) return a; }
  return null;
}

// ------------------------------------------------------------------ dessin
const vue = () => [tab, cat, only, search, tSec, tVue].join("|");
let vueAvant = "";
function draw() {
  if (!root) return;
  // La position de défilement est gardée d'un dessin à l'autre ; celle de la liste, tant qu'elle montre la même chose
  const keep = [".tc-helm", ".tc-cats", ".tc-plist", ".mn-list", ...(vue() === vueAvant ? [".tc-list"] : [])].map((s) => [s, q(s) ? q(s).scrollTop : 0]);
  const g = tab === "helm" ? { nav: "", main: drawHelm() } : tab === "tour" ? drawTour() : tab === "axes" ? { nav: "", main: MN.dessin() } : drawGame();
  q(".tc-navx").innerHTML = (tab === "tour" || tab === "axes" ? "" : drawStat()) + g.nav;
  q(".tc-main").innerHTML = g.main;
  q(".tc-fill").hidden = tab !== "helm";
  for (const [s, top] of keep) if (top && q(s)) q(s).scrollTop = top;
  vueAvant = vue(); // après le dessin : MES BINDS a pu choisir sa section
}
// Raccourcis Helm en cartes repliables, comme dans Réglages : fermées d'office, état gardé pendant la session.
// L'en-tête : le nom et un voyant (touches réglées, ou touches à reprendre du profil).
const tcOpen = new Map();
const pill = (t, c = "") => `<span class="pill ${c}">${esc(t)}</span>`;
function tcCard(id, ico, title, rows, { badge = "", cols = false } = {}) {
  return `<section class="set-fold tc-fold${tcOpen.get(id) ? " open" : ""}" data-tcf="${id}">
    <button class="set-fold-h" data-tcf-h><span class="tc-fi">${icon(ico)}</span><b>${esc(title)}</b><span class="grow"></span><span class="set-fold-s">${badge}</span>${icon("chevron")}</button>
    <div class="set-fold-b"><div class="set-fold-in${cols ? " tc-cols" : ""}">${rows}</div></div></section>`;
}
const curKey = (k) => S(k, k === "console.key" ? "²" : ""), nomIris = () => S("assistant.name", "Iris") || "Iris";
const gameKb = (act) => { const a = act && findAction(act); return a && a.binds.find((b) => b.helm); };
// Quantum, radar, froid, vie, minage… : le jeu n'a pas encore de touche pour cette énergie. La ligne reste, et compte dès
// qu'une touche est saisie ici.
// À fond et au minimum : sans touche à elles, Helm garde enfoncée celle de « Plus » ou de « Moins ». Rien à régler
const vueOrigine = ([k]) => { const m = /^camera\.[vg](\d)$/.exec(k); return m && !curKey(k) && curKey("camera.tient") ? `${curKey("camera.tient")}+num${m[1]}` : ""; };
const tenue = ([k]) => { const m = /^power\.(wpn|eng|shd)(Max|Min)$/.exec(k); return m && !curKey(k) ? curKey("power." + m[1] + (m[2] === "Min" ? "Dn" : "")) : ""; };
const pasEncore = ([k, , act]) => /^power\./.test(k) && !act && !curKey(k);
// Vide dans Helm, mais déjà sur une manette ou la souris : une touche de clavier est un plus
const ailleurs = (act) => { const a = act && findAction(act); return !!a && a.binds.some((b) => !b.cleared && devOf(b) !== "kb"); };
const facultative = (row) => !curKey(row[0]) && (!!vueOrigine(row) || ailleurs(row[2]));
function keyRow(row) {
  const [k, label, act] = row, garde = tenue(row), vue = vueOrigine(row), cur = curKey(k), a = act && findAction(act), kb = gameKb(act);
  // Ce que le jeu fait d'autre de cette action (manette, autre touche) ; les touches retirées ne disent rien
  const other = a ? a.binds.filter((b) => !b.cleared && !(b.helm && b.helm === cur)).map(bindFr) : [];
  const dit = garde ? "The same key, held down by Helm. Nothing to set" : vue ? (kb ? "You gave it its own key in the game: TAKE" : "Default in the game. Nothing to set") : pasEncore(row) ? "No key in the game yet" : facultative(row) ? `Already on ${other.join(" · ")}. On the keyboard, ${nomIris()} and Helm's buttons could use it` : other.length ? "Game: " + other.join(" · ") : cur ? "" : `${nomIris()} and Helm's buttons need it`;
  return `<div class="tc-row"><span class="tc-l"><b>${esc(label)}</b>${dit ? `<small>${esc(dit)}</small>` : ""}</span>
    <span class="tc-v${cur || garde ? "" : " none"}">${esc(cur ? keyFr(cur.replace(/^num(\d)$/, "np_$1")) : garde ? keyFr(garde) + " held" : vue ? keyFr(vue) + (k[7] === "g" ? " held" : "") : pasEncore(row) ? "—" : facultative(row) ? "optional" : "none")}</span>
    ${kb && kb.helm !== cur ? `<button class="btn small ghost" data-take="${k}" data-v="${esc(kb.helm)}">${icon("download")}<span>TAKE</span></button>` : ""}
    <button class="btn small" data-edit="${k}" data-label="${esc(label)}">${icon("edit")}</button></div>`;
}
function keyCard([title, ico, rows]) {
  const compte = rows.filter((r) => !pasEncore(r) && !facultative(r)), set = rows.filter((r) => curKey(r[0]) || tenue(r)).length, diff = rows.filter(([k, , act]) => { const kb = gameKb(act); return kb && kb.helm !== curKey(k); }).length;
  const badge = diff ? pill(diff + " TO TAKE", "warn") : pill(`${set}/${compte.length}`, set === compte.length ? "ok" : "");
  return tcCard("k:" + title, ico, title, rows.map(keyRow).join(""), { badge, cols: rows.length > 2 });
}
const CHAT_KEY = { enter: "Enter", f12: "F12" }, SHOW_KEY = { "": "No, it stays visible", f12: "F12 (the game's own)", f10: "F10", f11: "F11" };
const tcRow = (label, sub, value, btns = "") => `<div class="tc-row"><span class="tc-l"><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</span>${value != null ? `<span class="tc-v${value ? "" : " none"}">${esc(value || "none")}</span>` : ""}${btns}</div>`;
const tcBtn = (a, ic, label = "") => `<button class="btn small${label ? " ghost" : ""}" data-tact="${a}">${icon(ic)}${label ? `<span>${label}</span>` : ""}</button>`;
// Ton profil du jeu (où Helm lit tes touches) et l'écriture dans le chat du jeu
function drawProfile() {
  const i = info || {};
  if (!i.dir) return "";
  const src = { import: "the imported file (GAME PROFILE tab)", helm: "your “Helm” profile exported from the game", game: "the game's active profile (actionmaps.xml)" }[i.source] || "—";
  const badge = i.source === "import" ? pill("IMPORTED FILE") : i.helm ? pill("“HELM” PROFILE", "ok") : pill("ACTIVE PROFILE");
  return tcCard("profil", "layers", "Your Star Citizen profile", `
    ${tcRow("Keys read from", esc(src), null)}
    ${tcRow("“Helm” profile", i.helm ? "" : "In the game: Options › Keybindings, set your keys, then save the profile under the name “Helm”.", i.helm ? "found" : "")}
    ${tcRow("Exported profiles folder", esc(i.dir) + (i.exists ? "" : " (not found)"), null, `${i.custom ? tcBtn("dirReset", "refresh", "DEFAULT") : ""}${tcBtn("dir", "search", "CHOOSE")}`)}`, { badge });
}
// Le ping que Helm voit, en toutes lettres (« Bien démarrer » s'en sert aussi)
export function pingDit() { const v = PING.vus(); return { vu: v.length > 0, dit: v.map((x) => (x.kb ? keyFr(x.kb) : `${x.nom ? appareil(x.dev, { [x.dev]: x.nom }) : "Controller"} · ${keyFr(x.cle)}`)).join(" / ") || "not found" }; }
// MA POSITION sans quitter le jeu des yeux : une touche du clavier à pied, ton ping, un bouton de manette partout
function drawPosition() {
  const t = S("position.touche", "tab"), p = S("position.pad", null), v = PING.vus(), ping = pingDit().dit, mien = S("position.pingPad", null), auPing = S("position.ping", true);
  return tcCard("position", "map", "My position", `
    ${tcRow("On foot: a keyboard key", "One press, and Helm asks the game for your position. The key keeps its effect in the game. At the controls or with chat open, it doesn't count.", t ? keyFr(t) : "", `<button class="btn small" data-edit="position.touche" data-label="MY POSITION, on foot">${icon("edit")}</button>`)}
    ${tcRow("On every in-game ping", "One ping, and Helm asks for your position. Each time, a line is written in the game chat.", null, `<button class="switch${auPing ? " on" : ""}" data-tact="ping" role="switch" aria-checked="${auPing}" aria-label="${esc("On every in-game ping")}"><i></i></button>`)}
    ${auPing ? tcRow("Your ping", "Helm reads it from your game profile. If it isn't there, show it your button.", ping, `${tcBtn("pingPad", "target", "SET")}${mien ? tcBtn("pingPadClear", "close") : ""}`) : ""}
    ${tcRow("Anywhere: a button on your controller", "To ask for it without pinging. Pick a free one.", p ? `${esc(p.name)} · button ${p.button + 1}` : "", `${tcBtn("posPad", "target", "SET")}${p ? tcBtn("posPadClear", "close") : ""}`)}`, { badge: pill([t && keyFr(t).toUpperCase(), auPing && "PING", p && "BUTTON " + (p.button + 1)].filter(Boolean).join(" · ") || "NONE", t || p || auPing ? "ok" : "") });
}
function drawChat() {
  // Explications seulement si « Explications sous les réglages » est allumé (Réglages › Écran et démarrage)
  const ex = (t) => (S("display.explain", false) ? t : "");
  return tcCard("chat", "chat", "Game chat", `
    ${tcRow("Key that opens the chat", ex("The one from your game controls. If the game isn't in the foreground, Helm brings it back to the front before typing."), CHAT_KEY[S("social.chatKey", "enter")] || S("social.chatKey"), tcBtn("chatKey", "edit"))}
    ${tcRow("Chat hidden in the game", ex("If you keep it hidden: Helm shows it with this key, types, then hides it again."), SHOW_KEY[S("social.showKey", "")] || S("social.showKey"), tcBtn("showKey", "edit"))}
    ${tcRow("Wait after opening", ex("Time for the chat to open."), S("social.openDelayMs", 140) + " ms", tcBtn("openDelay", "edit"))}
    ${tcRow("Delay between letters", "", S("social.charDelayMs", 14) + " ms", tcBtn("charDelay", "edit"))}
    ${tcRow("Test", ex("Types “o7” in the game chat."), null, tcBtn("testChat", "chat", "TRY IT"))}`, { badge: pill("KEY " + (CHAT_KEY[S("social.chatKey", "enter")] || S("social.chatKey")).toUpperCase()), cols: true });
}
const TACT = {
  async posPad() { const r = await choisirBouton("MY POSITION: which button?"); if (r) { await setSetting("position.pad", r); toast(`MY POSITION: ${r.name}, button ${r.button + 1}`, "ok"); } },
  async posPadClear() { await setSetting("position.pad", null); },
  async ping() { await setSetting("position.ping", !S("position.ping", true)); },
  async pingPad() { const r = await choisirBouton("Your ping: which button?"); if (r) { await setSetting("position.pingPad", r); toast(`Ping: ${r.name}, button ${r.button + 1}`, "ok"); } },
  async pingPadClear() { await setSetting("position.pingPad", null); },
  async dir() { const r = await H.binds.chooseDir(); if (r && r.ok) { toast(r.helm ? "“Helm” profile found: Helm is using it" : "Folder saved (no “Helm” profile in it yet)", r.helm ? "ok" : "warn"); load(); } },
  async dirReset() { await H.binds.resetDir(); toast("The game's default folder", "ok"); load(); },
  async chatKey() { const v = await choose({ title: "Key that opens the chat", ico: "chat", value: S("social.chatKey", "enter"), items: Object.entries(CHAT_KEY).map(([id, label]) => ({ id, label, icon: "keyboard" })) }); if (v) await setSetting("social.chatKey", v); },
  async showKey() { const v = await choose({ title: "Hidden chat: key to show it", ico: "chat", value: S("social.showKey", ""), items: Object.entries(SHOW_KEY).map(([id, label]) => ({ id, label, icon: "keyboard" })) }); if (v != null) await setSetting("social.showKey", v); },
  async openDelay() { const r = await numpad({ title: "Wait after opening the chat (ms)", value: S("social.openDelayMs", 140), min: 40, max: 1000, presets: [100, 140, 200, 300] }); if (r) await setSetting("social.openDelayMs", Math.round(r.value)); },
  async charDelay() { const r = await numpad({ title: "Delay between letters (ms)", value: S("social.charDelayMs", 14), min: 0, max: 100, presets: [8, 14, 25, 40] }); if (r) await setSetting("social.charDelayMs", Math.round(r.value)); },
  async testChat() { const r = await H.keys.chat("o7"); toast(r && r.ok === false ? r.msg : r && r.demo ? "Demo: nothing is sent" : "“o7” sent", r && r.ok === false ? "warn" : "ok"); },
};
function drawHelm() {
  return `<div class="tc-helm scroll">${drawProfile()}${HELM_KEYS.map(keyCard).join("")}${drawPosition()}${drawChat()}</div>`;
}
// Profil du jeu, façon tableau : à gauche version + sections + filtres, au centre la recherche et les touches
// (clavier / souris / manettes), à droite les périphériques et les profils à lire. Rien n'est écrit dans le jeu.
const ONLY = [["kb", "With a keyboard key"], ["js", "With a controller"], ["cl", "Removed keys"], ["clash", "Conflicts"]];
// Conflit : la même touche (même appareil, même double appui) sur deux actions d'une même section du jeu
function clashes() {
  const seen = new Map(), id = (mn, b) => mn + "|" + b.dev + ":" + b.key + (b.tap ? ":2" : "");
  for (const m of data.maps) for (const a of m.actions) for (const b of a.binds) if (!b.cleared) seen.set(id(m.name, b), (seen.get(id(m.name, b)) || 0) + 1);
  const one = (mn, b) => !b.cleared && seen.get(id(mn, b)) > 1;
  return { act: (a, mn) => a.binds.some((b) => one(mn, b)), bind: one };
}
const fmtDate = (t) => (t ? new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");
function drawGame() {
  const i = info || {};
  const chs = (i.channels && i.channels.length ? i.channels : ["LIVE"]).map((c) => `<button class="${c === (i.channel || "LIVE") ? "on" : ""}" data-ch="${c}">${c}</button>`).join("");
  const left0 = `<div class="tc-ch">${chs}</div>`;
  if (!data || !data.ok) return { nav: left0, main: `<div class="tc-gamev"><div class="card empty-card">${icon("keyboard")}<p>${esc((data && data.msg) || "Reading…")}</p></div>${drawSide()}</div>` };
  const s = norm(search), cl = clashes();
  const keep = (a, mn) => (!s || norm(pretty(a.name) + " " + a.name + " " + a.binds.map(bindFr).join(" ")).includes(s))
    && (!only || (only === "clash" ? cl.act(a, mn) : only === "cl" ? a.binds.some((b) => b.cleared) : a.binds.some((b) => !b.cleared && devOf(b) === only)));
  const maps = data.maps.map((m) => ({ ...m, actions: m.actions.filter((a) => keep(a, m.name)) })).filter((m) => m.actions.length);
  const all = data.maps.flatMap((m) => m.actions);
  const cnt = { kb: all.filter((a) => a.binds.some((b) => !b.cleared && devOf(b) === "kb")).length, js: all.filter((a) => a.binds.some((b) => !b.cleared && devOf(b) === "js")).length, cl: all.filter((a) => a.binds.some((b) => b.cleared)).length, clash: data.maps.reduce((n, m) => n + m.actions.filter((a) => cl.act(a, m.name)).length, 0) };
  const cats = `<div class="tc-cats scroll"><small class="tc-sh">SHOW ONLY</small>${ONLY.map(([id, l]) => `<button class="tc-only${only === id ? " on" : ""}${id === "clash" && cnt.clash ? " warn" : ""}" data-only="${id}"><i class="tc-box"></i><span>${l}</span><b>${cnt[id]}</b></button>`).join("")}
    <small class="tc-sh">SECTIONS</small><button class="${cat === "all" ? "on" : ""}" data-cat="all"><span>All</span><b>${maps.reduce((n, m) => n + m.actions.length, 0)}</b></button>${maps.map((m) => `<button class="${cat === m.name ? "on" : ""}" data-cat="${esc(m.name)}"><span>${esc(MAP_FR[m.name] || m.name)}</span><b>${m.actions.length}</b></button>`).join("")}</div>`;
  const cell = (a, d, mn) => a.binds.filter((b) => devOf(b) === d).map((b) => `<i class="${b.cleared ? "cl" : d}${cl.bind(mn, b) ? " clash" : ""}">${esc(b.cleared ? "removed" : (d === "js" ? appareil(b.dev, data.devices) + " · " : "") + keyFr(b.key) + (b.tap ? " ×2" : ""))}</i>`).join("") || `<span class="dim">—</span>`;
  const shown = maps.filter((m) => cat === "all" || m.name === cat);
  const list = shown.map((m) => `<h4>${esc(MAP_FR[m.name] || m.name)}<small>${m.actions.length}</small></h4>${m.actions.map((a) => `<div class="tc-act${cl.act(a, m.name) ? " clash" : ""}"><span class="tc-an"><b>${esc(pretty(a.name))}</b><small>${esc(a.name)}</small></span>
    <span class="tc-c">${cell(a, "kb", m.name)}</span><span class="tc-c">${cell(a, "mo", m.name)}</span><span class="tc-c">${cell(a, "js", m.name)}</span></div>`).join("")}`).join("")
    || `<p class="dim">Nothing matches${search ? ` “${esc(search)}”` : ""}.</p>`;
  return { nav: left0 + cats, main: `<div class="tc-gamev">
    <div class="card tc-mid"><div class="tc-sbar"><button class="tc-sfield${search ? " on" : ""}">${icon("search")}<span>${esc(search || "Search for an action or a key: gear, button 12, Alt…")}</span></button>${search ? `<button class="btn small ghost tc-sclear">${icon("close")}</button>` : ""}<b class="num tc-n">${maps.reduce((n, m) => n + m.actions.length, 0)} actions</b></div>
      <div class="tc-th"><span>ACTION</span><span>KEYBOARD</span><span>MOUSE</span><span>CONTROLLERS</span></div><div class="tc-list scroll">${list}</div></div>
    ${drawSide()}</div>` };
}
// ------------------------------------------------------------------ mes binds : tout refaire sans rien oublier
// Le départ (une photo de ton profil, prise par Helm, ou un profil exporté) dit ce qu'il y a à refaire. Le profil
// actif du jeu dit ce qui est déjà refait : Helm le relit dès que le jeu l'enregistre.
let tour = null, tSec = mem.get("binds.section", ""), tVue = mem.get("binds.vue", "faire"), tCherche = "";
const VUES = [["faire", "TO REDO"], ["idees", "IDEAS"], ["tout", "ALL"]];
const marques = () => mem.get("binds.marques", {}) || {};
const touchesHelm = () => { const o = {}; for (const [, , rows] of HELM_KEYS) for (const [k, , act] of rows) if (typeof act === "string" && S(k, "")) o[act] = S(k, ""); return o; };
const tourListe = () => (tour ? liste({ avant: tour.avant, jeu: tour.jeu, marques: marques(), helm: touchesHelm() }) : []);
const deVue = (r) => (tVue === "tout" ? true : tVue === "idees" ? r.genre === "idee" && !r.etat : r.genre === "refaire" && !r.etat);
const chapeau = (k) => k.replace(/^hat(\d)_(up|down|left|right)$/, (m, n, s) => `hat ${n} ${{ up: "up", down: "down", left: "left", right: "right" }[s]}`);
const toucheTxt = (b) => MN.AXE[b.key] || chapeau(keyFr(b.key));
export const boutonTxt = (b, devs) => (devOf(b) === "kb" ? "" : appareil(b.dev, devs) + " · ") + toucheTxt(b) + (b.tap ? " ×2" : "");
const puce = (b, devs) => `<i class="${devOf(b)}">${esc(boutonTxt(b, devs))}</i>`;
const quand = (t) => (t ? new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
const departNom = () => (!tour ? "" : tour.depart ? tour.depart.replace(/^layout_|_exported\.xml$/gi, "") : "Snapshot from " + (tour.photoAt ? new Date(tour.photoAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—"));
const depuis = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} day${m >= 2880 ? "s" : ""} ago`; };
// Le bouton d'avant est maintenant sur une autre commande de la même section : c'est peut-être la même, sous un autre nom
function parti(r, rows) {
  if (r.auto) return "";
  for (const b of r.avant) for (const o of rows) if (o.cle !== r.cle && o.jeu.some((x) => x.key === b.key && (tour.jeu.devices || {})[x.dev] === (tour.avant.devices || {})[b.dev])) return `${toucheTxt(b)} is now on “${o.fr || pretty(o.nom)}”`;
  return "";
}
function ligneTour(r, rows = []) {
  const av = r.avant.map((b) => puce(b, tour.avant.devices)).join("") + (r.helm && !r.avant.some((b) => b.helm === r.helm) ? `<i class="helm">Helm · ${esc(keyFr(r.helm.replace(/num(\d)/, "np_$1")))}</i>` : "");
  const mt = r.jeu.map((b) => puce(b, tour.jeu.devices)).join("");
  return `<div class="tb-row ${r.etat}${r.auto ? " auto" : ""}"><button class="tb-ok" data-tfait="${esc(r.cle)}" aria-label="Redone">${r.etat === "fait" ? icon("check") : ""}</button>
    <span class="tb-n"><b>${esc(r.fr || pretty(r.nom))}</b><small>${r.sec ? `<u>${esc(r.sec)}</u> · ` : ""}${esc(r.en || r.nom)}</small></span>
    <span class="tc-c">${av || `<span class="dim">${r.genre === "idee" ? (r.axe ? "never set · an axis" : "never set · a button") : r.genre === "rien" ? "never set" : "—"}</span>`}</span>
    <span class="tc-c">${mt || (!r.etat && parti(r, rows) ? "" : `<span class="dim">${r.etat === "non" ? "not needed" : r.etat === "fait" ? "ticked by you" : "—"}</span>`)}${r.jeu.length && !r.helmOk ? (r.auto ? `<span class="dim">${esc(keyFr(r.helm.replace(/num(\d)/, "np_$1")))} as well, on the keyboard, for ${esc(nomIris())}</span>` : `<i class="clash">${esc(keyFr(r.helm.replace(/num(\d)/, "np_$1")))} is missing for Helm</i>`) : ""}${parti(r, rows) ? `<span class="dim">${esc(parti(r, rows))}</span>` : ""}</span>
    ${r.auto || r.genre === "rien" ? "<span></span>" : `<button class="btn small ghost" data-tnon="${esc(r.cle)}">${r.etat === "non" ? "PUT BACK" : "NOT NEEDED"}</button>`}</div>`;
}
function drawTour() {
  const L = tourListe();
  if (!L.length) return { nav: "", main: `<div class="card empty-card">${icon("keyboard")}<p>Game profile not found: start Star Citizen once, then tap RELOAD.</p></div>` };
  const s = L.find((x) => x.id === tSec) || L.find((x) => x.rows.some(deVue)) || L[0], total = L.reduce((n, x) => n + x.total, 0), faits = L.reduce((n, x) => n + x.faits, 0), rows = s.rows.filter(deVue);
  tSec = s.id;
  // Recherche : dans toutes les sections, réglées ou non, par nom français, nom du jeu ou bouton
  const mot = norm(tCherche), vus = mot ? L.flatMap((x) => x.rows.map((r) => ({ ...r, sec: x.fr }))).filter((r) => norm([r.fr, r.en, r.nom, ...[...r.avant, ...r.jeu].map(toucheTxt)].join(" ")).includes(mot)) : [];
  const idees = tVue === "faire" ? s.rows.filter((r) => r.genre === "idee" && !r.etat).length : 0;
  const nav = `<div class="tc-cats scroll">${L.filter((x) => tVue === "tout" || x.id === s.id || (tVue === "idees" ? x.rows.some(deVue) : x.total)).map((x) => { const fini = x.total && x.faits === x.total; return `<button class="${x.id === s.id && !mot ? "on" : ""}${fini && tVue !== "idees" ? " fini" : ""}" data-tsec="${esc(x.id)}"><span>${esc(x.fr)}</span><b>${tVue === "idees" ? x.rows.filter(deVue).length : fini ? icon("check") : x.total ? x.faits + "/" + x.total : ""}</b></button>`; }).join("")}</div>`;
  const occupe = [...pris(s)].filter(([d]) => !/^(kb|mo)/.test(d)).map(([d, k]) => `<b>${esc(appareil(d, tour.jeu.devices))}</b> ${esc([...k].map((x) => x.replace(/^button/, "")).map((x) => MN.AXE[x] || chapeau(x)).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).join(", "))}`).join(" · ");
  const vide = tVue === "idees" ? "No more ideas in this section." : "Everything is redone in this section.";
  return { nav, main: `<div class="card tb-main">
    <div class="tb-top"><div class="tb-prog"><span><b class="num">${faits} / ${total}</b> keys redone</span><span class="bar"><i style="width:${total ? ((faits / total) * 100).toFixed(1) : 0}%"></i></span></div>
      <div class="tb-vues">${VUES.map(([id, l]) => `<button class="${tVue === id ? "on" : ""}" data-tvue="${id}">${l}</button>`).join("")}</div>
      <button class="btn small ghost" data-tch>${icon("search")}<span>${mot ? esc(tCherche) : "SEARCH"}</span></button>${mot ? `<button class="btn small ghost" data-tch="x" aria-label="Clear search">${icon("close")}</button>` : ""}
      <button class="btn small ghost" data-tdep>${icon("history")}<span>FROM: ${esc(departNom())}</span></button></div>
    ${mot ? `<div class="tb-sec"><h3>“${esc(tCherche)}”</h3><small>${vus.length} command${vus.length > 1 ? "s" : ""}, all sections</small></div>` : `<div class="tb-sec"><h3>${esc(s.fr)}</h3>${s.en ? `<small>In the game: ${esc(s.en)}</small>` : ""}<span class="grow"></span>${occupe ? `<span class="tb-pris">Already taken here: ${occupe}</span>` : ""}</div>`}
    <div class="tb-row tb-th"><span></span><span>ACTION</span><span>BEFORE</span><span>NOW</span><span></span></div>
    <div class="tc-list scroll">${mot ? vus.slice(0, 80).map((r) => ligneTour(r)).join("") || `<p class="tb-vide">${icon("search")}No command by that name.</p>` : (rows.map((r) => ligneTour(r, s.rows)).join("") || `<p class="tb-vide">${icon("check")}${vide}</p>`) + (idees ? `<p class="tb-plus"><button class="btn small ghost" data-tvue="idees">${icon("star")}<span>${idees} MORE IDEA${idees > 1 ? "S" : ""} HERE</span></button></p>` : "")}</div>
    <div class="tb-pied"><small>Set the key in the game, switch menus: it gets ticked here.${tour.jeu.at ? ` Last saved by the game: ${depuis(tour.jeu.at)}.` : ""} Keyboard and mouse share the same slot: a key there replaces the wheel or the click.</small><button class="btn ghost" data-tpas="-1">${icon("back")}<span>PREVIOUS</span></button><button class="btn primary" data-tpas="1"><span>NEXT SECTION</span>${icon("chevron")}</button></div></div>` };
}
function marquer(cle, v) { const m = { ...marques() }; if (m[cle] === v) delete m[cle]; else m[cle] = v; mem.set("binds.marques", m); draw(); }
async function choisirDepart() {
  const v = await choose({ title: "What needs redoing, based on…", ico: "history", value: tour.depart || "photo", items: [
    { id: "photo", label: "The snapshot of your profile" + (tour.photoAt ? " (" + quand(tour.photoAt) + ")" : ""), icon: "history" },
    ...tour.layouts.map((l) => ({ id: l.name, label: "Exported profile “" + l.name.replace(/^layout_|_exported\.xml$/gi, "") + "” (" + fmtDate(l.at) + ")", icon: "layers" })),
    { id: "+", label: "Retake the snapshot with the current profile", icon: "refresh" }] });
  if (!v) return;
  if (v === "+") { const r = await H.binds.photo(); if (r && r.ok === false) return toast(r.msg, "warn"); mem.set("binds.marques", {}); await H.binds.depart(""); toast("Snapshot taken: this is the new starting point", "ok"); }
  else await H.binds.depart(v === "photo" ? "" : v);
  load();
}
// Profil que Helm lit en ce moment (sous le menu de gauche)
function drawStat() {
  return `<div class="tc-stat ${data && data.ok ? "ok" : "bad"}"><b>${esc(!data ? "Reading…" : !data.ok ? data.msg : data.source === "helm" ? "“Helm” profile" : data.imported ? data.file.split(/[\\/]/).pop().replace(/^layout_|_exported\.xml$/gi, "") : "The game's active profile")}</b><small>${data && data.at ? fmtDate(data.at) : ""}</small></div>`;
}
// À droite, une seule carte ouverte à la fois : les profils d'office, les périphériques en touchant leur titre
let sideOpen = "prof";
function drawSide() {
  const i = info || {}, devs = data && data.ok ? Object.entries(data.devices) : [];
  const cur = data && data.file ? data.file.split(/[\\/]/).pop().toLowerCase() : "";
  const prof = [{ name: "", label: "The game's active profile", sub: (i.channel || "LIVE") + (i.profileAt ? " · " + fmtDate(i.profileAt) : ""), on: data && data.source === "game" },
    ...(i.layouts || []).map((l) => ({ name: l.name, label: l.name.replace(/^layout_|_exported\.xml$/gi, ""), sub: (/^layout_helm_exported\.xml$/i.test(l.name) ? "used by Helm · " : "") + fmtDate(l.at), on: cur === l.name.toLowerCase() }))];
  const head = (id, ic, t, n) => `<button class="card-h tc-sideh" data-side="${id}">${icon(ic)}<h3>${t}</h3><span class="grow"></span><b class="num">${n || ""}</b>${icon("chevron")}</button>`;
  return `<div class="tc-side ${sideOpen}"><section class="card tc-devs${sideOpen === "devs" ? " open" : ""}">${head("devs", "grid", "Devices", devs.length)}
      <div class="tc-sideb scroll">${devs.length ? devs.map(([id, n]) => `<div class="tc-dev"><b>${esc(id.replace(/^kb\d+$/, "Keyboard").replace(/^js/, "Joystick ").replace(/^gp/, "Gamepad "))}</b><span>${esc(n)}</span></div>`).join("") : `<p class="dim">No controller in this profile.</p>`}</div></section>
    <section class="card tc-profs${sideOpen === "prof" ? " open" : ""}">${head("prof", "layers", "Profiles", prof.length)}
      <div class="tc-sideb"><div class="tc-plist scroll">${prof.map((p) => `<div class="tc-prof${p.on ? " on" : ""}"><span><b>${esc(p.label)}</b><small>${esc(p.sub)}</small></span>${p.on ? `<em>IN USE</em>` : `<button class="btn small" data-layout="${esc(p.name)}">READ</button>`}</div>`).join("")}</div>
      <div class="tc-pbtn"><button class="btn small ghost tc-open"><span>OPEN FOLDER</span></button><button class="btn small ghost tc-import"><span>OTHER FILE</span></button></div></div></section></div>`;
}

// ------------------------------------------------------------------ actions
// Une vraie touche du clavier → son nom dans Helm. Le code de Windows (keyCode) suit la disposition, comme l'envoi des touches
const VK = { 13: "enter", 27: "esc", 9: "tab", 32: "space", 8: "backspace", 45: "insert", 46: "delete", 36: "home", 35: "end", 33: "pageup", 34: "pagedown", 38: "up", 40: "down", 37: "left", 39: "right", 20: "capslock", 145: "scrolllock", 19: "pause", 144: "numlock", 106: "num*", 107: "num+", 109: "num-", 110: "num.", 111: "num/", 221: "^", 186: "$", 222: "²", 192: "`", 219: ")", 187: "=", 220: "*", 188: ",", 190: ";", 191: ":", 223: "!", 226: "<" };
const MODIF = { ControlLeft: "ctrl", ControlRight: "rctrl", ShiftLeft: "shift", ShiftRight: "rshift", AltLeft: "alt", AltRight: "ralt" };
export function nomTouche(e) {
  if (MODIF[e.code]) return MODIF[e.code];
  const c = e.keyCode;
  if (c === 192 && e.code === "Quote") return "ù";
  if (c === 13 && e.code === "NumpadEnter") return "numenter";
  if (c >= 96 && c <= 105) return "num" + (c - 96);
  if (/^Numpad\d$/.test(e.code)) return "num" + e.code.slice(6); // verrouillage numérique éteint
  if (c >= 112 && c <= 135) return "f" + (c - 111);
  if ((c >= 48 && c <= 57) || (c >= 65 && c <= 90)) return String.fromCharCode(c).toLowerCase();
  return VK[c] || "";
}
// Saisir un raccourci : on appuie dessus, Helm l'écrit. → la touche, "" (aucune), null (fermé) ou « * » (la taper en lettres)
function capter(label, actuelle) {
  return new Promise((ok) => {
    let combo = "", tenus = new Set(), rep = null;
    const peint = (el, t, bas = "") => { el.querySelector(".cap-t").textContent = t; el.querySelector("small").textContent = bas; };
    const mod = () => ["ctrl", "rctrl", "shift", "rshift", "alt", "ralt"].filter((m) => tenus.has(m) && !(m === "ctrl" && tenus.has("ralt"))); // Alt Gr envoie aussi Ctrl
    const bas = (e) => {
      e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
      const n = nomTouche(e); if (!n) return peint(f.body, "?", `Helm can't send this key (${e.key || e.code})`);
      if (Object.values(MODIF).includes(n)) { tenus.add(n); combo = mod().join("+"); } else combo = [...mod(), n].join("+");
      peint(f.body, keyFr(combo.replace(/num(\d)/g, "np_$1")), "CONFIRM to keep this key");
    };
    const haut = (e) => { e.preventDefault(); e.stopPropagation(); tenus.delete(MODIF[e.code]); };
    const f = sheet({ title: label, ico: "keyboard", size: "sm", cls: "cap-sheet",
      body: (el) => { el.innerHTML = `<p>Press the key, or the combination, as you would in game.</p><b class="cap-t">${esc(actuelle ? keyFr(actuelle.replace(/^num(\d)$/, "np_$1")) : "…")}</b><small>${actuelle ? "Current key" : "No key for now"}</small>`; },
      actions: [{ label: "NONE", kind: "ghost", onTap: (c) => { rep = ""; c(); } }, { label: "TYPE THE NAME", kind: "ghost", onTap: (c) => { rep = "*"; c(); } }, { label: "CONFIRM", kind: "primary", icon: "check", onTap: (c) => { rep = combo || null; c(); } }],
      onClose: () => { window.removeEventListener("keydown", bas, true); window.removeEventListener("keyup", haut, true); H.app.textFocus(false); ok(rep); } });
    window.addEventListener("keydown", bas, true); window.addEventListener("keyup", haut, true);
    H.app.textFocus(true).then((pris) => { if (pris === false) peint(f.body, "…", "The game is keeping the keyboard (exclusive fullscreen): tap TYPE THE NAME"); });
  });
}
async function edit(k, label) {
  let v = WEB ? "*" : await capter(label, S(k, ""));
  if (v === "*") v = await keyboard({ title: label, value: S(k, ""), placeholder: "e.g. f7, ctrl+num8, alt+r (empty = none)", ico: "keyboard", max: 40 });
  if (v == null) return;
  if (v === "") { await setSetting(k, ""); return draw(); }
  const r = await H.keys.check(v);
  if (!r.ok) return toast(r.msg, "warn");
  await setSetting(k, v.toLowerCase());
  toast("Shortcut: " + r.label, "ok");
  draw();
}
// Prend au profil d chaque touche clavier qu'il donne à une action de Helm → les noms de celles qui ont changé.
// L'écran attend la fin pour se redessiner : sinon, un dessin par touche.
let enBloc = false;
async function reprend(d) {
  const reprises = [];
  enBloc = true;
  try {
    for (const [, , rows] of HELM_KEYS) for (const [k, label, act] of rows) {
      const a = act && findAction(act, d), kb = a && a.binds.find((b) => b.helm);
      if (kb && kb.helm !== S(k, "")) { await setSetting(k, kb.helm); reprises.push(label); }
    }
  } finally { enBloc = false; }
  return reprises;
}
async function fillAll() {
  const n = (await reprend(data)).length;
  const neuf = !n && data && data.ok && !(data.maps || []).length && data.source === "game";
  toast(n ? `${n} shortcut(s) taken from your profile` : neuf ? "Your game profile is brand new: redo your keys in MY BINDS first" : HELM_KEYS.some(([, , rows]) => rows.some(([, , act]) => ailleurs(act))) ? "Nothing to take for the keyboard: your keys are on your controllers, that's normal" : "Nothing to take: your profile has no keyboard key for these actions", n ? "ok" : "");
  draw();
}
async function load() { [data, info, tour] = await Promise.all([H.binds.read().catch((e) => ({ ok: false, msg: e.message })), H.binds.info().catch(() => null), H.binds.tour().catch(() => null)]); draw(); }

function mount(el) {
  root = el;
  el.innerHTML = `
  <div class="sp-body tc-body"><nav class="tc-nav"><button class="btn ghost tc-retour">${icon("back")}<span>SETTINGS</span></button><div class="tc-tabs"></div><div class="tc-navx"></div>
      <div class="tc-navb"><button class="btn ghost tc-fill">${icon("download")}<span>TAKE FROM PROFILE</span></button>
        <button class="btn ghost tc-reload">${icon("refresh")}<span>RELOAD</span></button></div></nav>
    <div class="tc-main"></div></div>`;
  setTabUi = segmented(q(".tc-tabs"), [{ id: "helm", label: "HELM", icon: "keyboard" }, { id: "tour", label: "MY BINDS", icon: "check" }, { id: "axes", label: "CONTROLLERS", icon: "gauge" }, { id: "game", label: "GAME PROFILE", icon: "grid" }], tab, (v) => { tab = v; draw(); });
  tap(q(".tc-retour"), () => bus.emit("go", { id: "reglages", view: "jeu", manual: true }));
  tap(q(".tc-reload"), () => { relireAxes(); load(); });
  tap(q(".tc-fill"), fillAll);
  const body = q(".tc-body");
  onTap(body, ".tc-import", async () => { const r = await H.binds.import(); if (r && r.ok) { toast("File read", "ok"); load(); } else if (r && !r.canceled) toast(r.msg || "Couldn't read the file", "warn"); });
  onTap(body, ".tc-open", async () => { const r = await H.binds.openDir(); if (r && r.ok === false) toast(r.msg || "Folder not found", "warn"); });
  onTap(body, "[data-layout]", async (b) => { const r = b.dataset.layout ? await H.binds.useLayout(b.dataset.layout) : await H.binds.game(); if (r && r.ok === false) toast(r.msg, "warn"); load(); });
  onTap(body, "[data-ch]", async (b) => { const r = await H.binds.setChannel(b.dataset.ch); if (r && r.ok === false) toast(r.msg, "warn"); else toast("Keys from " + b.dataset.ch, "ok"); load(); });
  onTap(body, "[data-side]", (b) => { sideOpen = b.dataset.side === sideOpen ? (sideOpen === "prof" ? "devs" : "prof") : b.dataset.side; draw(); });
  onTap(body, "[data-only]", (b) => { only = only === b.dataset.only ? "" : b.dataset.only; draw(); });
  onTap(body, ".tc-sclear", () => { search = ""; draw(); });
  onTap(body, ".tc-sfield", async () => {
    const r = await keyboard({ title: "Search for an action or a key", value: search, ico: "search", okLabel: "Search", placeholder: "gear, button 12, alt, shields…" });
    if (r != null) { search = r; draw(); }
  });
  onTap(q(".tc-body"), "[data-edit]", (b) => edit(b.dataset.edit, b.dataset.label));
  onTap(q(".tc-body"), "[data-take]", async (b) => { await setSetting(b.dataset.take, b.dataset.v); toast("Shortcut taken from the game", "ok"); draw(); });
  onTap(q(".tc-body"), "[data-cat]", (b) => { cat = b.dataset.cat; draw(); });
  onTap(q(".tc-body"), "[data-tcf-h]", (b) => { const c = b.closest(".set-fold"), on = !c.classList.contains("open"); c.classList.toggle("open", on); tcOpen.set(c.dataset.tcf, on); });
  onTap(q(".tc-body"), "[data-tact]", async (b) => { const f = TACT[b.dataset.tact]; if (f) { await f(); draw(); } });
  onTap(body, "[data-mn]", (b) => MN.agir(b.dataset.mn, draw));
  onTap(body, "[data-mtype]", (b) => MN.type(b.dataset.mtype));
  bus.on("axes", () => { if (tab === "axes" && root.offsetParent) draw(); });
  setInterval(() => { if (tab === "axes" && root.offsetParent) MN.vivant(root); }, 100);
  onTap(body, "[data-tch]", async (b) => {
    if (b.dataset.tch === "x") { tCherche = ""; return draw(); }
    const r = await keyboard({ title: "Search for a game command", value: tCherche, ico: "search", okLabel: "Search", placeholder: "doors, limiter, button 12, lock…" });
    if (r != null) { tCherche = r.trim(); draw(); if (q(".tc-list")) q(".tc-list").scrollTop = 0; }
  });
  onTap(body, "[data-tsec]", (b) => { tCherche = ""; tSec = b.dataset.tsec; mem.set("binds.section", tSec); draw(); q(".tc-list").scrollTop = 0; });
  onTap(body, "[data-tvue]", (b) => { tCherche = ""; tVue = b.dataset.tvue; mem.set("binds.vue", tVue); draw(); });
  onTap(body, "[data-tdep]", choisirDepart);
  onTap(body, "[data-tnon]", (b) => marquer(b.dataset.tnon, "non"));
  onTap(body, "[data-tfait]", (b) => { if (b.closest(".auto")) return toast("Already set in the game", "ok"); marquer(b.dataset.tfait, "fait"); });
  // Section suivante : la prochaine où il reste quelque chose, en suivant l'ordre du jeu
  onTap(body, "[data-tpas]", (b) => {
    const L = tourListe(), d = +b.dataset.tpas, i = L.findIndex((x) => x.id === tSec);
    let j = i + d; while (L[j] && !L[j].rows.some(deVue)) j += d;
    if (!L[j]) return toast(d > 0 ? "That was the last section" : "This is the first section", "ok");
    tSec = L[j].id; mem.set("binds.section", tSec); draw(); q(".tc-list").scrollTop = 0;
    const on = q(".tc-cats .on"); if (on) on.scrollIntoView({ block: "nearest" });
  });
  bus.on("settings", () => { if (!enBloc && tab !== "game" && root.offsetParent) draw(); });
}

// Ton profil du jeu fait foi : au démarrage et dès que le profil change, chaque raccourci de Helm prend
// la touche CLAVIER que le profil donne à la même action (lu seulement, jamais modifié). Une action sans
// touche clavier dans le profil garde ce que tu as réglé dans Helm.
export async function autoTake() {
  const d = await H.binds.read().catch(() => null);
  if (!d || !d.ok) return 0;
  const taken = await reprend(d);
  const from = d.source === "helm" ? "your “Helm” profile" : d.source === "import" ? "your imported file" : "your game profile";
  if (taken.length) toast(taken.length === 1 ? `Key taken from ${from}: ${taken[0]}` : `${taken.length} keys taken from ${from}`, "ok");
  if (root && data) load();
  return taken.length;
}
export default { id: "touches", mount, show(o) { if (o && setTabUi && (o.view === "binds" || o.view === "manettes")) { tab = o.view === "binds" ? "tour" : "axes"; setTabUi(tab); } load(); }, hide() { MN.arrete(); }, frame() {} };
