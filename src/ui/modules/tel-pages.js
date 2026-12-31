// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les pages du téléphone. Chacune a une partie à lire (infos), et de gros boutons que tel.js range à la taille de
// l'écran. Un appui = une commande. Changer de page n'envoie jamais rien au jeu : ses modes ont leurs propres boutons.
import { esc, setText, setClass, setHtml, setHidden, bus, mem, fmt, flash, pageSpotify } from "../core/util.js";
import { icon } from "../core/icons.js";
import { tap, onTap, hold, longPress } from "../core/touch.js";
import { toast, refus, bar, setBar, numpad, choose } from "../core/ui.js";
import { actionKey, keyFor, paint, fire } from "../core/game.js";
import { annActive } from "../core/context.js";
import { store, S } from "../core/store.js";
import { BRAKE_KEY, toggleBrake, brakeOn } from "../core/frein.js";
import { DECKS, veh, power, deploy, lieuDe, contratDe } from "../data/decks.js";
import * as MINUTEUR from "../core/minuteur.js";
import { matchSignal, bonneSignature, oreIcon, oreName, TIER_FR } from "../data/signals.js";
import { EMOTE_CATS, tapCommand, findEmote } from "../data/emotes.js";
import { shipOf, shipFromName, cleanFit, verdict } from "../core/fracture-calc.js";
import * as ROCHER from "./rocher.js";
import * as V from "../core/vaisseau.js";
import * as C from "../core/craft.js";
import * as AP from "../core/approche.js";

const H = window.helm;
const d1 = (x) => fmt.n(x, 1).replace(".", ","), pct = (r) => (r == null ? "—" : Math.round(r * 100) + " %"), lv = (r, w = 0.5, b = 0.25) => (r == null ? "" : r < b ? "bad" : r < w ? "warn" : "ok");
const ins = (v) => v && v.flight && v.flight.instruments;

// ------------------------------------------------------------------ boutons
// jeu : une commande du jeu ; clavier : une touche réglée dans Helm ; helm : un geste propre à Helm. n(f) : un compte à la place de l'icône
const jeu = (action, plus) => ({ jeu: keyFor(action, plus) });
const deck = (d, i, plus) => ({ jeu: { ...DECKS[d].items[i], ...plus } });
const clavier = (reg, nom, ico) => ({ clavier: [reg, nom, ico] });
const helm = (nom, ico, fait, etat) => ({ helm: { nom, ico, fait, etat } });
const dansVaisseau = (f) => (veh(f) ? "off" : "na");
const sorte = (re) => DECKS.vol.items.findIndex((d) => re.test(d.action));

const bouton = (nom, ico, cls = "off") => { const b = document.createElement("button"); b.className = "key " + cls; b.innerHTML = `<span class="k-ico">${icon(ico)}</span><span class="k-lbl">${esc(nom)}</span><i class="k-lamp"></i><i class="k-fill"></i>`; return b; };
const garde = (el, cls) => { const g = ["sent", "refused", "holding", "pressing"].filter((c) => el.classList.contains(c)); setClass(el, [cls, ...g].join(" ")); };
// Fabrique un bouton → { el, peint(f) }
export function fabrique(x) {
  if (x.el) return x;
  if (x.jeu) {
    const el = actionKey(x.jeu), k = [{ el, def: x.jeu, cls: "" }];
    if (x.jeu.n) el.querySelector(".k-ico").innerHTML = `<b class="num t-n">—</b>`;
    return { el, peint(f) { paint(k, f); if (x.jeu.n) setText(el.querySelector(".t-n"), x.jeu.n(f)); } };
  }
  if (x.clavier) {
    const [reg, nom, ico] = x.clavier, el = bouton(nom, ico);
    tap(el, () => V.sendKey(reg, nom, el));
    return { el, peint() { el.classList.toggle("nokey", !S(reg, "")); } };
  }
  const { nom, ico, fait, etat } = x.helm, el = bouton(nom, ico);
  tap(el, () => fait(el));
  return { el, peint(f) { if (etat) garde(el, "key " + etat(f, el)); } };
}
// SCM ou NAV, d'un seul bouton
function modeMaitre() {
  const el = document.createElement("button");
  el.innerHTML = `<span class="mm-o mm-scm">SCM</span><span class="mm-o mm-nav">NAV</span><i class="k-lamp"></i>`;
  tap(el, () => V.basculeMm(el));
  return { el, peint(f) { const mm = veh(f) && veh(f).master_mode, m = mm ? mm.mode.replace("VEHICLE_MASTER_MODE_", "") : ""; garde(el, `key mmsw ${!mm ? "na" : mm.spooled ? "on" : "transit"} ${m === "SCM" ? "is-scm" : m === "NAVIGATION" ? "is-nav" : ""}`); } };
}
// Le saut quantique : pendant le saut, le même bouton le coupe (pas dans les deux secondes du départ)
const enSaut = (f) => { const v = veh(f), q = v && v.quantum_travel; return !!q && q.state.endsWith("TRAVELING"); };
function saut(coupe) {
  const x = jeu("v_toggle_qdrive_engagement", coupe ? { label: "COUPER LE SAUT", icon: "close", refus: V.refusCoupe } : { label: "SAUT QUANTIQUE" }), el = actionKey(x.jeu), k = [{ el, def: x.jeu, cls: "" }];
  return { el, peint(f) { paint(k, f); el.style.display = enSaut(f) === coupe ? "" : "none"; } };
}
function frein() {
  const b = document.createElement("div"); b.innerHTML = BRAKE_KEY;
  const el = b.firstChild; tap(el, toggleBrake);
  return { el, peint() { garde(el, "key brk " + (brakeOn() ? "on" : "off") + (S("flight.brake", "x") ? "" : " nokey")); } };
}
function pose_() { const el = bouton("AUTOLAND", "atc", "off guard-hold"); hold(el, 600, () => V.autoland(el)); return { el, peint(f) { const h = V.ralt(veh(f)); garde(el, "key off guard-hold" + (V.sansAutoland() || (h != null && h > V.AUTOLAND_M) ? " nokey" : "")); } }; }
// VITESSE LENTE : doigt gardé dessus, le voyant se corrige sans rien envoyer
function lente() {
  const el = bouton("VITESSE LENTE", "limiter"); let corrige = false;
  el.addEventListener("pointerdown", () => { corrige = false; });
  longPress(el, 700, () => { corrige = true; V.corrigeLente(); bus.emit("tel-peint"); });
  tap(el, async () => { if (corrige) return; await V.vitesseLente(el); bus.emit("tel-peint"); });
  return { el, peint() { garde(el, "key " + (V.trainRentre() ? "off nokey" : V.lenteOn() ? "on" : "off")); } };
}
const groupe = (sens, nom, ico) => { const el = bouton(nom, ico); tap(el, () => V.groupe(sens, el)); return { el, peint() { el.classList.toggle("nokey", !S(sens > 0 ? "combat.presetNext" : "combat.presetPrev", "")); } }; };
// Verrous : le dernier ordre donné, le jeu n'envoie pas l'état
const verrou = (action, nom, ico, quoi, oui) => jeu(action, { label: nom, icon: ico, state: (f) => (!veh(f) ? "na" : V.verrous()[quoi] === oui ? "on" : "off") });
const phares = () => jeu("v_lights"), train = () => jeu("v_toggle_landing_system"), atc = () => jeu("v_atc_request"), nuit = () => jeu("v_light_amplification_toggle");
const vol = (re, plus) => deck("vol", sorte(re), plus);

// ------------------------------------------------------------------ ce qu'on lit
const tuile = (k, nom, cls = "") => `<div class="ti ${cls}" data-t="${k}"><span>${nom}</span><b class="num">—</b></div>`;
const pose = (el, k, txt, cls = "") => { const t = el.querySelector(`[data-t="${k}"]`); setText(t.lastElementChild, txt); setClass(t.lastElementChild, "num " + cls); };
const jauge = (k, nom) => `<div class="tj" data-j="${k}"><span>${nom}</span>${bar(null)}<b class="num">—</b></div>`;
const verse = (el, k, r, niveau) => { const j = el.querySelector(`[data-j="${k}"]`); setBar(j.querySelector(".bar"), r, niveau === undefined ? lv(r) : niveau); setText(j.lastElementChild, pct(r)); };
const bouclier = (v) => { const s = V.shieldFaces(v); return Object.values(s.val).some((x) => x != null) ? s.total : null; };

function infosVol(el, f, v) {
  const i = ins(v), mm = v && v.master_mode, m = mm ? mm.mode.replace("VEHICLE_MASTER_MODE_", "") : "", ra = V.ralt(v), g = i && i.g_meter, vs = i ? i.vertical_speed_indicator || 0 : null;
  setText(el.querySelector(".tv-v"), i && i.speed != null ? fmt.int(V.coupe(i.speed, 1)) : "—");
  setText(el.querySelector(".tv-m"), mm ? (V.MM_FR[m] || m) + (mm.spooled ? "" : " …") : "—"); setClass(el.querySelector(".tv-m"), "tv-m " + (m === "SCM" ? "warn" : m ? "acc" : ""));
  pose(el, "alt", ra == null ? "—" : (ra < 100 ? d1(ra) : fmt.int(ra)) + " m", ra != null && !V.isLanded(v) ? (ra < 30 ? "bad" : ra < 100 ? "warn" : "") : "");
  pose(el, "vs", vs == null ? "—" : (vs > 0.05 ? "+" : "") + d1(vs));
  pose(el, "g", g ? d1(g.current) : "—", g && g.current > 7.5 ? "bad" : g && g.current > 5 ? "warn" : "");
  verse(el, "bcl", bouclier(v)); verse(el, "coque", v && v.health != null ? v.health : null, lv(v && v.health, 0.6, 0.35));
  verse(el, "h2", i ? V.coupe(i.hydrogen_fuel) : null); verse(el, "qt", i && i.quantum_fuel != null ? V.coupe(i.quantum_fuel) : null);
}
const VOL = `<div class="tv"><div class="tv-g"><b class="num tv-v">—</b><small>m/s</small><em class="tv-m">—</em></div><div class="ti-l">${tuile("alt", "ALTITUDE")}${tuile("vs", "MONTÉE")}${tuile("g", "G")}</div></div>
  <div class="tj-l">${jauge("bcl", "BOUCLIERS")}${jauge("coque", "COQUE")}${jauge("h2", "HYDROGÈNE")}${jauge("qt", "QUANTUM")}</div>`;

// ------------------------------------------------------------------ énergie et boucliers
let choisie = mem.get("power.sel", 0) || 0;
bus.on("mem", (k) => { if (k === "power.sel") choisie = mem.get(k, 0) || 0; });
const colonne = (cfg, bcl) => (bcl ? cfg.cols.findIndex((c) => c.s === "shd") : Math.max(0, Math.min(cfg.cols.length - 1, choisie)));
const visee = (cfg, bcl) => { const i = colonne(cfg, bcl); return i < 0 ? V.SYS.shd : V.pwSys(cfg, i); };
async function regle(d, bcl, el, redessine) {
  const cfg = V.pwCfg(), i = colonne(cfg, bcl);
  if (!(await V.pwEnvoie(visee(cfg, bcl), d, el)) || i < 0) return;
  V.pwPose(V.pwSuite(cfg, V.pwLevels(cfg), i, d)); redessine();
}
const allume = (f, s) => { const p = f && power(f), an = (veh(f) || {}).annunciators || {}, st = V.AN_ST(an[s.ann]); return !p ? null : s.sys ? !!p[s.sys] : st ? st !== "off" : null; };
function energieBoutons(bcl) {
  const redessine = () => bus.emit("tel-peint");
  const b = (d, nom, ico) => { const el = bouton(nom, ico); tap(el, () => regle(d, bcl, el, redessine)); return { el, peint() { el.classList.toggle("nokey", !V.pwTouche(visee(V.pwCfg(), bcl), d).combo); } }; };
  // COUPER : maintenu. Le système visé est pris au début de l'appui
  const c = bouton("COUPER", "power", "off guard-hold"); let s = null;
  hold(c, 600, () => { if (s && s.act) fire({ action: V.marcheArret(s.act, store.frame ? allume(store.frame, s) : null), label: s.name + " : marche/arrêt" }, c); }, { onStart() { s = visee(V.pwCfg(), bcl); if (!s.act) toast(`${s.name} : le jeu n'a pas de commande marche/arrêt pour ce système`, "warn"); } });
  const coupe = { el: c, peint(f) { const x = visee(V.pwCfg(), bcl), on = allume(f, x); garde(c, "key guard-hold off" + (x.act ? "" : " nokey") + (on === false ? " t-rallume" : "")); setText(c.querySelector(".k-lbl"), on === false ? "RALLUMER" : "COUPER"); } };
  return [b("1", "PLUS", "plus"), b("-1", "MOINS", "minus"), b("max", "À FOND", "bolt"), b("min", "MINIMUM", "chevronDown"), coupe];
}
function infosEnergie(el, f) {
  const cfg = V.pwCfg(), l = V.pwLevels(cfg), sel = colonne(cfg, false), k = V.shipKey() + JSON.stringify(cfg), boite = el.querySelector(".te");
  if (boite._k !== k) { boite._k = k; boite.innerHTML = cfg.cols.map((c, i) => { const s = V.pwSys(cfg, i); return `<button class="te-c" data-i="${i}" aria-label="Choisir ${s.name}"><b class="num"></b><span class="te-b">${`<i></i>`.repeat(c.max)}</span>${icon(s.ico)}<small>${V.MINI[cfg.cols[i].s] || s.short || s.name}</small></button>`; }).join(""); }
  [...boite.children].forEach((c, i) => {
    const on = allume(f, V.pwSys(cfg, i)), cases = c.querySelectorAll(".te-b i"), m = cfg.cols[i].max;
    setClass(c, "te-c" + (i === sel ? " sel" : "") + (on === false ? " off" : "")); setText(c.firstElementChild, l[i] == null ? "—" : String(l[i]));
    cases.forEach((x, n) => x.classList.toggle("on", l[i] != null && m - n <= l[i]));
  });
  setText(el.querySelector(".te-n"), V.pwSys(cfg, sel).name + (allume(f, V.pwSys(cfg, sel)) === false ? " : COUPÉ" : "")); setText(el.querySelector(".te-t"), V.pwTexte(cfg, l) ? "reste " + V.pwTexte(cfg, l) : V.pwManque(cfg, l).length ? "à compléter sur le PC" : "");
}
function infosBoucliers(el, f, v) {
  const { val, n, plus } = V.shieldFaces(v);
  el.querySelectorAll("[data-face]").forEach((b) => {
    const k = b.dataset.face, r = val[k];
    setHidden(b, (n === 1 && k !== "front") || (n === 2 && (k === "left" || k === "right")));
    setText(b.querySelector("span"), n === 1 ? "BOUCLIER" : { front: "AVANT", left: "GAUCHE", right: "DROITE", back: "ARRIÈRE" }[k]);
    setText(b.querySelector("b"), pct(r) + (plus.has(k) ? " et +" : "")); setBar(b.querySelector(".bar"), r, lv(r)); garde(b, "tb-f f-" + k + (r != null && r < 0.25 ? " bad" : "") + (S("shields." + k, "") ? "" : " nokey"));
  });
  setClass(el.querySelector(".tb"), "tb n" + (n === 1 || n === 2 ? n : 4));
  const cfg = V.pwCfg(), i = colonne(cfg, true);
  setText(el.querySelector(".te-n"), "ÉNERGIE DES BOUCLIERS" + (allume(f, V.SYS.shd) === false ? " : COUPÉS" : "")); setText(el.querySelector(".te-t"), i < 0 || V.pwLevels(cfg)[i] == null ? "" : `${V.pwLevels(cfg)[i]} / ${cfg.cols[i].max}`);
}

// ------------------------------------------------------------------ combat
const leurres = (t) => (f) => { const l = ((f && f.weapons && f.weapons.countermeasures) || []).filter((x) => x.type.endsWith(t)); return l.length ? String(l.reduce((a, x) => a + x.amount, 0)) : "—"; };
function infosCombat(el, f, v) {
  const w = f && f.weapons, l = (w && w.weapons) || [], ok = l.filter((x) => x.ready_to_fire).length;
  pose(el, "prets", l.length ? `${ok} / ${l.length}` : "—", l.length ? (ok === l.length ? "ok" : "warn") : ""); pose(el, "groupe", (w && w.preset_name) || "—");
  verse(el, "bcl", bouclier(v)); verse(el, "coque", v && v.health != null ? v.health : null, lv(v && v.health, 0.6, 0.35));
}

// ------------------------------------------------------------------ scan et minage
const scan = { n: 0, etat: "", auto: mem.get("ops.auto", true), actif: false };
let rocher = mem.get("minage.rock", null), page = "";
const nombre = (v) => (Number.isFinite(v) ? v : null); // null : pas lu
rocher = rocher && Number.isFinite(rocher.mass) ? { ...rocher, res: nombre(rocher.res), inst: nombre(rocher.inst) } : { mass: 0, res: null, inst: null };
// La lecture de l'écran du PC ne tourne que page ouverte, et dans le bon mode du jeu
function lecture(f) {
  const op = (f && f.actor && f.actor.state && f.actor.state.operator_mode) || "", veut = (page === "scan" || page === "minage") && scan.auto && (/SCANNING|MINING/.test(op) || (page === "minage" && /TURRET/.test(op)));
  const quoi = veut ? (page === "minage" ? 2 : 1) : 0;
  if (quoi !== scan.quoi) { scan.quoi = quoi; H.scan.active(veut, quoi); }
}
H.scan.onReading((r) => {
  scan.etat = (r && r.state) || "";
  if (r && r.state === "value") { const n = bonneSignature(r.values); if (n != null) scan.n = n; }
  bus.emit("tel-peint");
});
// Une autre masse : un autre rocher, tout l'ancien s'efface. Le même : ce qui manquait se remplit, et une lecture sûre remplace celle qui ne
// l'était pas, mais pas un nombre tapé
if (H.scan.onRock) H.scan.onRock((r) => {
  if (!r || r.state !== "value" || !(r.mass > 0)) return;
  const tape = rocher.tape || {}, sur = r.sur || {}, deja = rocher.sur || {}, lue = tape.mass ? rocher.lu : rocher.mass, meme = r.mass === rocher.mass || (lue > 0 && (r.mass === lue || r.avant === lue));
  const val = (k) => (r[k] != null && !tape[k] && (rocher[k] == null || (sur[k] && !deja[k])) ? r[k] : rocher[k]);
  rocher = meme ? { ...rocher, mass: tape.mass ? rocher.mass : r.mass, lu: r.mass, res: val("res"), inst: val("inst"), sur: { res: deja.res || sur.res, inst: deja.inst || sur.inst } } : { mass: r.mass, res: nombre(r.res), inst: nombre(r.inst), lu: r.mass, sur };
  mem.set("minage.rock", rocher); bus.emit("tel-peint");
});
const LU = { nozone: "Zone à régler sur le PC", error: "Capture impossible", watch: "Lecture de l'écran…", value: "Lu à l'écran" };
function infosScan(el, f) {
  lecture(f);
  const m = matchSignal(scan.n);
  setText(el.querySelector(".ts-n"), scan.n ? scan.n.toLocaleString("fr-FR") : "—"); setText(el.querySelector(".ts-e"), !scan.auto ? "Lecture coupée" : !scan.quoi ? "Passe en mode SCAN" : LU[scan.etat] || LU.watch);
  setHtml(el.querySelector(".ts-l"), !scan.n ? `<p class="t-vide">Scanne un rocher, ou tape sa signature.</p>` : !m.length ? `<p class="t-vide">Aucune ressource connue pour cette valeur.</p>`
    : m.slice(0, 3).map((r) => `<div class="ts-r">${oreIcon(r.tier, "2.2rem")}<b>${esc(oreName(r.name))}</b><small>${TIER_FR[r.tier]}</small><em class="num">×${r.count}</em></div>`).join(""));
}
async function signature() { const r = await numpad({ title: "Signature radar", value: scan.n || "", max: 999999, ico: "scan", hint: "Le nombre affiché par le scan du jeu", okLabel: "Chercher" }); if (r) { scan.n = r.value; bus.emit("tel-peint"); } }
const mineur = (v) => shipOf(shipFromName(v ? v.class_name || v.name : "") || mem.get("minage.ship", "prospector"));
function infosMinage(el, f, v) {
  lecture(f);
  const s = mineur(v), fits = cleanFit(s, (mem.get("minage.fits", {}) || {})[s.id]), pris = ((mem.get("minage.on", {}) || {})[s.id] || s.seats.map((_, i) => i)).filter((i) => i < s.seats.length), r = verdict(s, rocher, fits, pris.length ? pris : [0], "");
  const a = el.querySelector(".tm-v"); setClass(a, "tm-v " + r.c);
  setText(a.querySelector("b"), rocher.mass ? r.big : "AUCUN ROCHER"); setText(a.querySelector("em"), r.aim != null ? Math.round(r.aim) + " %" : "");
  setText(a.querySelector("small"), !rocher.mass ? "Scanne un rocher, ou tape sa masse." : r.c === "bad" && r.tips && r.tips.length ? r.tips[0].text : r.aim != null ? "Puissance à viser" : r.sub || "");
  for (const [k, t] of [["mass", rocher.mass ? fmt.int(rocher.mass) : "—"], ["res", rocher.mass && rocher.res != null ? rocher.res + " %" : "—"], ["inst", rocher.mass && rocher.inst ? String(Math.round(rocher.inst)) : "—"]]) setText(el.querySelector(`[data-r="${k}"] b`), t);
}
async function valeur(k) {
  const [t, u, max, dec] = { mass: ["Masse du rocher", "kg", 9999999, 0], res: ["Résistance du rocher", "%", 100, 0], inst: ["Instabilité du rocher", "", 99999, 2] }[k];
  const r = await numpad({ title: t, value: rocher[k] ? String(rocher[k]) : "", max, decimals: dec, unit: u || null, ico: "mining", hint: "Panneau SCAN RESULTS du jeu" });
  if (r) { rocher = { ...rocher, [k]: r.value, tape: { ...(rocher.tape || {}), [k]: true } }; mem.set("minage.rock", rocher); bus.emit("tel-peint"); }
}

// ------------------------------------------------------------------ à pied
function infosPied(el, f) {
  const a = f && f.actor, st = a && a.state, vit = a && a.vitals, env = a && a.environment, gp = (k) => { const g = vit && vit[k]; return g && g.max > 0 ? g.current / g.max : null; };
  verse(el, "sante", gp("health"), lv(gp("health"), 0.6, 0.3)); verse(el, "o2", gp("oxygen"), lv(gp("oxygen"), 0.6, 0.4)); verse(el, "faim", gp("hunger")); verse(el, "soif", gp("thirst"));
  const br = env ? !!env.breathable_atmosphere : null, zone = !!(st && st.location && st.location.armistice_zone), ext = env ? env.external_temperature : null, cs = st ? st.crime_stat || 0 : null;
  pose(el, "air", br == null ? "—" : br ? "RESPIRABLE" : "CASQUE", br == null ? "" : br ? "ok" : "warn"); pose(el, "ext", ext == null ? "—" : Math.round(ext) + " °C", ext != null && (ext < -20 || ext > 45) ? "warn" : "");
  pose(el, "zone", !st ? "—" : zone ? "ARMISTICE" : "OUVERTE", !st ? "" : zone ? "ok" : "warn"); pose(el, "cs", cs == null ? "—" : String(cs), cs ? "bad" : "");
}
const PIED = [["foot.w1", "ARME 1", "weapons"], ["foot.w2", "ARME 2", "weapons"], ["foot.w3", "PISTOLET", "weapons"], ["foot.tool", "MULTITOOL", "cog"], ["foot.heal", "SOIN", "heart"], ["foot.ranger", "RANGER L'ARME", "hand"]];
async function toutesEmotes() {
  const v = await choose({ title: "Émotes", ico: "smile", search: true, items: EMOTE_CATS.flatMap((c) => c.items.map((e) => ({ id: tapCommand(e), label: e.label, sub: c.label || "", icon: "smile" }))) });
  if (v) V.emote(v);
}

// ------------------------------------------------------------------ musique et Discord
let son = null, sonT = 0;
async function musique() {
  if (S("modules.spotify") === false) return;
  const i = await H.spotify.info().catch(() => null), s = i && i.status === "connected" ? await H.spotify.state().catch(() => null) : null;
  son = s && s.ok && !s.idle && s.track ? s : null; bus.emit("tel-peint");
}
const piste = (nom, ico, c) => helm(nom, ico, async (el) => { if (!refus(await H.spotify.cmd(c), "Spotify indisponible")) flash(el, "sent"); setTimeout(musique, 400); });
const reglageDiscord = (k) => !!(store.voice && store.voice.settings && store.voice.settings[k]);
const discord = (nom, coupe, ico, icoCoupe, k) => { const el = bouton(nom, ico); tap(el, async () => refus(await H.discord.toggle(k), "Discord indisponible"));
  return { el, peint() { const c = reglageDiscord(k), on = store.voice && store.voice.status === "connected"; garde(el, "key " + (on ? "off" : "na") + (c ? " t-coupe" : "")); setHtml(el.querySelector(".k-ico"), icon(c ? icoCoupe : ico)); setText(el.querySelector(".k-lbl"), c ? coupe : nom); } }; };
function infosMusique(el) {
  setHtml(el.querySelector(".tz"), son ? `${son.image ? `<img src="${esc(son.image)}" alt="">` : `<span>${icon("music")}</span>`}<div><b>${esc(son.track)}</b><small>${esc(son.artist)}</small></div><a class="tz-l" href="${esc(pageSpotify(son.uri))}" target="_blank" rel="noopener" aria-label="Ouvrir Spotify"><img class="tz-mq" src="images/spotify-icone.svg" alt="Spotify"></a>` : `<span>${icon("music")}</span><div><b>${S("modules.spotify") === false ? "Discord" : "Rien ne joue"}</b><small>${S("modules.spotify") === false ? "" : "Lance ta musique dans Spotify, sur le PC."}</small></div>`);
  setBar(el.querySelector(".tz-p .bar"), son ? son.progress || 0 : null, "");
  const v = store.voice; setText(el.querySelector(".tz-d"), S("modules.discord") === false ? "" : !v || v.status !== "connected" ? "Discord : non relié" : v.channel ? "Discord : " + v.channel.name : "Discord : pas dans un salon");
}

// ------------------------------------------------------------------ demandes du jeu
export async function repond(oui, el) {
  const k = S(oui ? "notif.accept" : "notif.decline", "");
  if (!k) return toast(`« ${oui ? "Accepter" : "Refuser"} une demande » : touche à régler dans Réglages › Touches, sur le PC`, "warn");
  const r = await H.keys.combo(k, 60);
  if (refus(r, "Échec")) return;
  if (r && r.demo) toast("Démo : rien n'est envoyé", "");
  flash(el, "sent", 260);
}
function infosContrat(el, f) {
  const c = contratDe(f), reste = c && c.ends_at_unix_ms ? (c.ends_at_unix_ms - Date.now()) / 1000 : null;
  setHtml(el.querySelector(".tc"), !c ? `<p class="t-vide">Aucun contrat suivi. Suis-en un dans ton mobiGlas : il s'affiche ici.</p>` : `<small>${esc(c.giver_name || "CONTRAT")}</small><h2>${esc(c.title)}</h2>${c.current_objective ? `<p>${icon("target")}<span>${esc(c.current_objective.text)}</span></p>` : ""}`);
  pose(el, "obj", c ? `${c.objectives_completed} / ${c.objectives_total}` : "—"); pose(el, "reste", reste == null ? "—" : reste > 0 ? fmt.hms(reste) : "EXPIRÉ", reste != null && reste < 600 ? "bad" : "");
}

// ------------------------------------------------------------------ PC
function infosPc(el) {
  const p = store.perf, g = p && p.gpu, deg = (x) => (x == null ? "—" : Math.round(x) + "°"), pc = (x) => (x == null ? "—" : Math.round(x) + " %");
  pose(el, "cpu", deg(p && p.cpu.temp), p && p.cpu.temp >= S("pcAlerts.cpuTemp", 90) ? "bad" : ""); pose(el, "cpul", pc(p && p.cpu.load));
  pose(el, "gpu", deg(g && g.temp), g && g.temp >= S("pcAlerts.gpuTemp", 83) ? "bad" : ""); pose(el, "gpul", pc(g && g.load));
  const ram = p && p.ram && p.ram.totalMb ? p.ram.usedMb / p.ram.totalMb : null, vr = g && g.vramTotal ? g.vramUsed / g.vramTotal : null;
  verse(el, "ram", ram, ram > 0.92 ? "bad" : "ok"); verse(el, "vram", vr, vr > 0.97 ? "bad" : "ok");
}

// ------------------------------------------------------------------ atelier : la même liste que sur le PC
let plans = [], PL = null, CR = null;
const DISTANCE = (v) => (v == null ? "—" : fmt.dist(v).replace(".", ","));

// ------------------------------------------------------------------ les pages
// vues : les pages de COCKPIT que le jeu conseille et qui mènent ici. large : la partie à lire prend la place, les boutons se serrent
export const PAGES = [
  { id: "vol", nom: "VOL", ico: "nav", vues: ["cruise"], infos: VOL, peint: infosVol,
    boutons: () => [modeMaitre(), train(), atc(), jeu("v_flightready", { state: (f) => (!power(f) ? "na" : V.allOn(power(f)) ? "on" : "off") }), frein(), phares(), nuit(), jeu("v_starmap"), jeu("mobiglas", { label: "MOBIGLAS", icon: "app" }),
      vol(/vtol/), vol(/decoupling/), vol(/toggle_esp/), vol(/gforce_safety/), vol(/proximity/), vol(/stability/), vol(/gravity_comp/), vol(/wind_comp/), vol(/speed_limiter/), vol(/throttle_swap/)] },
  { id: "energie", nom: "ÉNERGIE", ico: "power", vues: ["energy"], large: true, infos: `<div class="te"></div><div class="te-h"><b class="te-n"></b><em class="num te-t"></em></div>`, peint: infosEnergie,
    monte(el, peint) { onTap(el.querySelector(".te"), ".te-c", (b) => { choisie = Number(b.dataset.i); mem.set("power.sel", choisie); peint(); }); },
    boutons: () => [...energieBoutons(false), helm("PAR DÉFAUT", "refresh", async (el) => { if (await V.sendKey("power.reset", "répartition par défaut", el)) { V.pwDefaut(); bus.emit("tel-peint"); } })] },
  { id: "boucliers", nom: "BOUCLIERS", ico: "shields", vues: ["shields"], large: true, peint: infosBoucliers,
    infos: `<div class="tb">${["front", "left", "right", "back"].map((k) => `<button class="tb-f f-${k}" data-face="${k}"><span></span><b class="num">—</b>${bar(null)}</button>`).join("")}<div class="tb-m">${icon("shields")}<small>TOUCHE UN CÔTÉ<br>POUR LE RENFORCER</small></div></div><div class="te-h"><b class="te-n"></b><em class="num te-t"></em></div>`,
    monte(el) { onTap(el, "[data-face]", (b) => V.sendKey("shields." + b.dataset.face, "BOUCLIERS " + { front: "AVANT", left: "GAUCHE", right: "DROITE", back: "ARRIÈRE" }[b.dataset.face], b)); },
    boutons: () => [clavier("shields.reset", "ÉQUILIBRER", "refresh"), ...energieBoutons(true)] },
  { id: "combat", nom: "COMBAT", ico: "weapons", vues: ["combat"], peint: infosCombat, infos: `<div class="ti-l">${tuile("prets", "ARMES EN LIGNE")}${tuile("groupe", "GROUPE")}</div><div class="tj-l">${jauge("bcl", "BOUCLIERS")}${jauge("coque", "COQUE")}</div>`,
    boutons: () => [jeu("v_weapon_countermeasure_decoy_launch", { state: dansVaisseau, n: leurres("DECOY") }), jeu("v_weapon_countermeasure_noise_launch", { state: dansVaisseau, n: leurres("NOISE") }), jeu("v_set_guns_mode", { label: "MODE ARMES", needMm: "SCM" }),
      groupe(-1, "GROUPE PRÉC.", "left"), groupe(1, "GROUPE SUIV.", "right"), clavier("missiles.mode", "MODE MISSILES", "rocket"), clavier("missiles.type", "TYPE DE MISSILE", "layers"), clavier("missiles.less", "MISSILES −", "minus"), clavier("missiles.more", "MISSILES +", "plus"),
      jeu("v_weapon_gimbals_state_toggle"), jeu("v_weapon_staggered_fire_toggle"), jeu("v_weapon_pip_toggle_lead_lag"),
      ...[1, 2, 3].map((n) => jeu("v_enter_remote_turret_" + n, { label: "TOURELLE " + n, icon: "turret" })), clavier("combat.turretRecenter", "RECENTRER TOURELLE", "target"), clavier("combat.turretGyro", "GYRO TOURELLE", "stability"), clavier("combat.turretEsp", "ESP TOURELLE", "esp")] },
  { id: "quantum", nom: "QUANTUM", ico: "quantum", vues: ["quantum"], infos: `<div class="tq"><b class="tq-d"></b><em class="tq-e"></em></div><div class="ti-l">${tuile("eta", "ARRIVÉE")}${tuile("dist", "DISTANCE")}${tuile("carb", "CARBURANT")}</div><div class="tj-l">${jauge("route", "MISE EN ROUTE")}${jauge("cal", "CALIBRAGE")}</div>`,
    peint(el, f, v) {
      const q = v && v.quantum_travel, s = q ? q.state.replace("QUANTUM_TRAVEL_STATE_", "") : "", d = q && q.destination, c = ins(v) && ins(v).quantum_fuel;
      setText(el.querySelector(".tq-d"), d ? d.display_name : s === "TRAVELING" ? "Point sans nom" : "Aucune destination"); setText(el.querySelector(".tq-e"), s ? V.QT_FR[s] || s : v ? "PAS DE QUANTUM" : "—"); setClass(el.querySelector(".tq-e"), "tq-e " + (s === "TRAVELING" ? "acc" : s === "IDLE" ? "ok" : s && s !== "OFF" ? "warn" : ""));
      pose(el, "eta", q && q.eta_seconds != null ? fmt.mmss(q.eta_seconds) : "—"); pose(el, "dist", DISTANCE(q && q.remaining_distance_m)); pose(el, "carb", pct(V.coupe(c)), c != null && c < 0.2 ? "bad" : "");
      verse(el, "route", q ? q.spool_ratio : null, ""); verse(el, "cal", q ? q.calibration_ratio : null, "");
    },
    boutons: () => [saut(false), saut(true), jeu("v_set_quantum_mode", { label: "MODE QUANTUM", needMm: "NAVIGATION" }), modeMaitre(), jeu("v_starmap"), atc(), jeu("mobiglas", { label: "MOBIGLAS", icon: "app" })] },
  { id: "approche", nom: "APPROCHE", ico: "atc", vues: ["approach"], infos: `<div class="tv"><div class="tv-g ta"><b class="num tv-v">—</b><small>m du sol</small></div><div class="ti-l">${tuile("vs", "MONTÉE")}${tuile("contact", "CONTACT")}</div></div><div class="ti-l">${tuile("train", "TRAIN")}${tuile("prox", "PROXIMITÉ")}</div>`,
    peint(el, f, v) {
      const e = AP.calcule(v), p = v && v.annunciators && v.annunciators.prox, g = AP.trainDit(v);
      setText(el.querySelector(".tv-v"), e.alt == null ? "—" : e.alt < 100 ? d1(e.alt) : fmt.int(e.alt)); setClass(el.querySelector(".ta"), "tv-g ta " + (e.niveau === "pose" ? "ok" : e.niveau));
      pose(el, "vs", !e.la ? "—" : (e.vs > 0.05 ? "+" : "") + d1(e.vs) + " m/s", ["warn", "bad"].includes(e.niveau) ? e.niveau : ""); pose(el, "contact", e.pose ? "POSÉ" : e.tc != null ? `${e.tc < 10 ? d1(e.tc) : fmt.n(e.tc)} s` : e.mot || "—", e.pose ? "ok" : "");
      pose(el, "train", { on: "SORTI", off: "RENTRÉ" }[g] || "—", g === "on" ? "ok" : g === "off" && e.vs < -0.3 && e.alt != null && e.alt < 150 ? "bad" : ""); pose(el, "prox", !p ? "—" : annActive(p) ? (/MAJOR/.test(p) ? "ALERTE" : "ATTENTION") : "OK", !p ? "" : annActive(p) ? "bad" : "ok");
    },
    boutons: () => [train(), atc(), vol(/vtol/), phares(), pose_(), lente(), jeu("v_toggle_docking_request"), jeu("v_atc_loading_area_request"), vol(/proximity/), vol(/speed_limiter/), vol(/decoupling/), vol(/gravity_comp/), vol(/wind_comp/), jeu("mobiglas", { label: "PLEIN ET RÉPARATIONS", icon: "refuel", state: dansVaisseau, gris: (f) => !V.isLanded(f && veh(f)), refus: () => (V.isLanded(store.frame && veh(store.frame)) ? "" : "PLEIN ET RÉPARATIONS : une fois posé") })] },
  { id: "systemes", nom: "SYSTÈMES", ico: "ship", vues: ["systems"], infos: `<div class="ti-l">${V.SY4.map(([l], n) => tuile("s" + n, l)).join("")}</div>`,
    peint(el, f, v) { const p = f && power(f), an = (v && v.annunciators) || {}; V.SY4.forEach(([, , k, , a], n) => { const st = V.AN_ST(an[a]), off = p && p[k] === false; pose(el, "s" + n, !p ? "—" : off ? "COUPÉ" : st === "bad" ? "PANNE" : st === "warn" ? "ALERTE" : "EN LIGNE", !p ? "" : off ? "" : st === "bad" ? "bad" : st === "warn" ? "warn" : "ok"); }); },
    boutons: () => [...DECKS.sys.items.slice(0, 5).map((d) => ({ jeu: d })), phares(), jeu("v_toggle_all_doors"), verrou("v_lock_all_doors", "VERROUILLER PORTES", "locks", "portes", true), verrou("v_unlock_all_doors", "DÉVERROUILLER PORTES", "unlock", "portes", false), verrou("v_lock_all_ports", "VERROUILLER COMPOSANTS", "locks", "composants", true), verrou("v_unlock_all_ports", "DÉVERROUILLER COMPOSANTS", "unlock", "composants", false), nuit()] },
  { id: "scan", nom: "SCAN", ico: "scan", vues: ["scan"], infos: `<button class="ts"><span>SIGNATURE<small class="ts-e"></small></span><b class="num ts-n">—</b></button><div class="ts-l"></div>`, peint: infosScan, ferme: () => lecture(store.frame),
    monte(el) { tap(el.querySelector(".ts"), signature); },
    boutons: () => [jeu("v_scanning_trigger_scan", { label: "SCANNER" }), jeu("v_set_scan_mode", { label: "MODE SCAN" }), jeu("v_invoke_ping"), jeu("v_inc_scan_focus_level", { label: "ANGLE −", icon: "minus", state: dansVaisseau }), jeu("v_dec_scan_focus_level", { label: "ANGLE +", icon: "plus", state: dansVaisseau }),
      helm("LECTURE AUTO", "target", () => { scan.auto = !scan.auto; mem.set("ops.auto", scan.auto); bus.emit("tel-peint"); }, () => (scan.auto ? "on" : "off")), helm("TAPER LA VALEUR", "keyboard", signature)] },
  { id: "minage", nom: "MINAGE", ico: "mining", vues: ["mining"], infos: `<div class="tm-v idle"><b></b><em class="num"></em><small></small><button class="tm-q">? <span>QUE FAUT-IL</span></button></div><div class="ti-l">${[["mass", "MASSE"], ["res", "RÉSISTANCE"], ["inst", "INSTABILITÉ"]].map(([k, l]) => `<button class="ti" data-r="${k}"><span>${l}</span><b class="num">—</b></button>`).join("")}</div>`, peint: infosMinage, ferme: () => lecture(store.frame),
    monte(el) { onTap(el, "[data-r]", (b) => valeur(b.dataset.r)); onTap(el, ".tm-q", () => ROCHER.ouvre()); },
    boutons: () => [clavier("mining.fire", "LASER", "laser"), clavier("mining.pwrDn", "PUISSANCE −", "minus"), clavier("mining.pwrUp", "PUISSANCE +", "plus"), deck("minage", 1), deck("minage", 2), deck("minage", 3), deck("minage", 4), deck("minage", 0), deck("minage", 5), helm("MINUTEUR", "history", () => MINUTEUR.touche(), (f, el) => { const e = MINUTEUR.etat(); setText(el.querySelector(".k-lbl"), e.txt); return e.cls; }), phares()] },
  { id: "salvage", nom: "SALVAGE", ico: "salvage", vues: ["salvage"], infos: `<div class="tj-l">${jauge("bcl", "BOUCLIERS")}${jauge("coque", "COQUE")}</div>`, peint(el, f, v) { verse(el, "bcl", bouclier(v)); verse(el, "coque", v && v.health != null ? v.health : null, lv(v && v.health, 0.6, 0.35)); },
    boutons: () => [...DECKS.salvage.items.map((d) => ({ jeu: d })), phares(), jeu("v_toggle_all_doors"), jeu("v_invoke_ping")] },
  { id: "pied", nom: "À PIED", ico: "people", vues: ["foot"], peint: infosPied, infos: `<div class="tj-l">${jauge("sante", "SANTÉ")}${jauge("o2", "OXYGÈNE")}${jauge("faim", "FAIM")}${jauge("soif", "SOIF")}</div><div class="ti-l">${tuile("air", "AIR")}${tuile("ext", "DEHORS")}${tuile("zone", "ZONE")}${tuile("cs", "CRIME")}</div>`,
    boutons: () => [jeu("toggle_flashlight", { label: "LAMPE", icon: "lights" }), jeu("toggleEquipHelmet", { label: "CASQUE", icon: "head" }), jeu("visor_wipe", { label: "NETTOYER VISIÈRE", icon: "eye" }), jeu("mobiglas", { label: "MOBIGLAS", icon: "app" }), jeu("pc_pit_inventory", { label: "INVENTAIRE", icon: "inventory" }), ...PIED.filter(([r]) => S(r, "")).map((x) => clavier(...x))] },
  { id: "emotes", nom: "ÉMOTES", ico: "smile", infos: `<p class="t-vide">Un appui, et ton personnage la joue.</p>`, peint() {},
    boutons: () => [...V.favs().map((c) => { const e = findEmote(c); return helm(e ? e.label : c, "smile", (el) => V.emote(c, el)); }), helm("TOUTES", "grid", toutesEmotes)] },
  { id: "contrat", nom: "CONTRAT", ico: "target", infos: `<div class="tc"></div><div class="ti-l">${tuile("obj", "OBJECTIFS")}${tuile("reste", "TEMPS RESTANT")}</div>`, peint: infosContrat,
    boutons: () => [jeu("mobiglas", { label: "MOBIGLAS", icon: "app" }), helm("ACCEPTER UNE DEMANDE", "check", (el) => repond(true, el)), helm("REFUSER UNE DEMANDE", "close", (el) => repond(false, el))] },
  { id: "musique", nom: "MUSIQUE", ico: "music", cols: 3, si: () => S("modules.spotify") !== false || S("modules.discord") !== false, infos: `<div class="tz"></div><div class="tz-p">${bar(null)}</div><p class="tz-d"></p>`, peint: infosMusique,
    ouvre() { musique(); clearInterval(sonT); sonT = setInterval(() => { if (!document.hidden) musique(); }, 5000); }, ferme() { clearInterval(sonT); },
    boutons: () => [...(S("modules.spotify") === false ? [] : [piste("PRÉCÉDENT", "prev", "prev"), piste("LECTURE", "play", "toggle"), piste("SUIVANT", "next", "next")]), ...(S("modules.discord") === false ? [] : [discord("MICRO", "MICRO COUPÉ", "mic", "micOff", "mute"), discord("SON", "SON COUPÉ", "headset", "headsetOff", "deaf"),
      helm("LIVE", "broadcast", async (el) => { if (!refus(await H.discord.golive(), "Go Live indisponible")) flash(el, "sent"); })])] },
  { id: "prix", nom: "PRIX", ico: "cart", infos: `<p class="t-vide">Que veux-tu faire ? Écris un nom, Helm donne les lieux et les prix en jeu.</p>`, peint() {},
    boutons: () => [helm("ACHETER", "cart", () => import("./acheter.js").then((m) => m.ouvre(null, "", false))), helm("VENDRE", "transfer", () => import("./acheter.js").then((m) => m.ouvre(null, "", true)))] },
  { id: "courses", nom: "COURSES", ico: "inventory", large: true, infos: `<div class="tl-p tl-c"></div>`, peint() {},
    async ouvre(el) { if (!CR) { const m = await import("./courses.js"); CR = m.monte(el.querySelector(".tl-c")); } CR.montre(true); }, boutons: () => [] },
  { id: "craft", nom: "CRAFT", ico: "workshop", si: () => S("modules.fab") !== false, large: true, infos: `<div class="tl-p scroll"></div>`, peint() {},
    async ouvre(el) {
      if (!PL) {
        PL = await import("./planif.js");
        PL.monte(el.querySelector(".tl-p"), { plans: () => plans, aMoi: (b) => b.def || (mem.get("bp.own", []) || []).includes(b.id), type: C.sorte });
        bus.on("mem", (k) => { if (page === "craft" && /^bp\./.test(k)) PL.dessine(); });
        H.bp.list(false).then((r) => { plans = (r && r.list) || []; if (page === "craft") PL.montre(); }).catch(() => toast("Blueprints indisponibles", "warn"));
      }
      PL.montre();
    }, boutons: () => [] },
  { id: "pc", nom: "PC", ico: "tower", infos: `<div class="ti-l tp">${tuile("cpu", "PROCESSEUR")}${tuile("cpul", "CHARGE")}${tuile("gpu", "CARTE GRAPHIQUE")}${tuile("gpul", "CHARGE")}</div><div class="tj-l">${jauge("ram", "MÉMOIRE VIVE")}${jauge("vram", "MÉMOIRE VIDÉO")}</div>`, large: true, peint: infosPc, boutons: () => [] },
];
export const pageOuverte = (id) => { page = id; };
