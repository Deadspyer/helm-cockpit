// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Écran COCKPIT. À gauche, le vaisseau et ses instruments, toujours là. En haut, une seule barre de pages.
// Au milieu, la page choisie (au doigt, ou d'après ce que tu fais) ; à droite, ses touches ; en bas, les principales.
//   VOL, ÉNERGIE, BOUCLIERS, ARMES, SYSTÈMES, QUANTUM, APPROCHE, SCAN, MINAGE, (SALVAGE), À PIED
// L'affichage suit la télémétrie ; seules tes touches envoient une commande (une touche = une commande).
import "./hologram.js";
import { esc, setText, setClass, setHtml, flash, fmt, mem, bus, setHidden, EN } from "../core/util.js";
import { icon } from "../core/icons.js";
import { tap, onTap, hold, longPress } from "../core/touch.js";
import { sheet, toast, segmented, ring, bar, setBar } from "../core/ui.js";
import { actionKey, keyRow, keyFor, paint, fire } from "../core/game.js";
import { annActive, currentContext, navAuto, lacheArmes, armesChoisies } from "../core/context.js";
import { store, S, setSetting } from "../core/store.js";
import { speak } from "../core/voice.js";
import { QT_FR, MM_FR, shieldFaces, FACES, SY4, allOn, isLanded, ralt, basculeMm, marcheArret, SYS, MINI, AN_ST, shipKey, shipName, wpnGroups, pwShips, pwBase, pwCfg, plancher, cases, bloc, pwLevels, pwPose, pwDefaut, pwMode, pwReste, pwTexte, pwSuite, pwSys, pwTouche, pwEnvoie, pwVers, pwManque, sansTouche, coupe, autoland, sansAutoland, AUTOLAND_M, sendKey, emote, favs, places, groupe, oublieGroupes, verrous, refusCoupe, lenteOn, vitesseLente, corrigeLente, trainRentre } from "../core/vaisseau.js";
import { SIGNALS, TIER_FR, matchSignal, bonneSignature, oreIcon, oreName, TIER_COLOR } from "../data/signals.js";
import { EMOTE_CATS, tapCommand, findEmote } from "../data/emotes.js";
import { BRAKE_KEY, toggleBrake, paintBrake } from "../core/frein.js";
import { nomDe, nomAffiche, ici, modeleIci } from "../core/regle-vaisseau.js";
import { ouvre as ouvreReglages } from "./fiche-vaisseau.js";
import { monReglage } from "../core/protocole.js";
import { radada, aCouper, choisitAides } from "../core/radada.js";
import { ouvre as ouvreCameras } from "../core/camera.js";
import { zoneCal } from "../core/zone.js";
import * as AP from "../core/approche.js";
import * as MINUTEUR from "../core/minuteur.js";
import { saut } from "../core/position.js";
import * as OXY from "../core/oxygene.js";
import * as fracture from "./fracture.js";
import { findSheet } from "./minerais.js";
import { veh, deploy, DECKS, power, OPERATOR_MODES, lieuDe, inVeh } from "../data/decks.js";

const H = window.helm;
// op : mode du poste dans le jeu. Toucher un de ces onglets change aussi le mode dans le jeu ; les autres ne font qu'afficher.
const VIEWS = [
  { id: "cruise", label: "VOL", op: "FLIGHT" },
  { id: "energy", label: "ÉNERGIE" },
  { id: "shields", label: "BOUCLIERS" },
  { id: "combat", label: "ARMES", op: "COMBAT" },
  { id: "systems", label: "SYSTÈMES" },
  { id: "quantum", label: "QUANTUM", op: "QUANTUM_NAVIGATION" },
  { id: "approach", label: "APPROCHE" },
  { id: "scan", label: "SCAN", op: "SCANNING" },
  { id: "mining", label: "MINAGE", act: "mining", op: "MINING" },
  { id: "salvage", label: "SALVAGE", act: "salvage", op: "SALVAGE" },
  { id: "foot", label: "À PIED" },
];

let root, view = "cruise", visible = false, setTab = () => {};
const keys = {}; // commandes du jeu à peindre, page par page ("main" = rangée du bas)
const q = (s) => root.querySelector(s);
const lvl = (r, warn = 0.5, bad = 0.25) => (r == null ? "" : r < bad ? "bad" : r < warn ? "warn" : "ok");
const pct = fmt.pct;
const d1 = (x) => fmt.n(x, 1).replace(".", ",");

// Activités au choix (bouton à droite des onglets) : une activité décochée n'a pas d'onglet
const acts = () => ({ mining: true, salvage: false, ...(mem.get("bord.acts", {}) || {}) });
// Une activité cachée réapparaît tant que le jeu est dans son mode (ex. tu passes en minage au manche)
const opView = () => { const x = VIEWS.find((w) => w.op && opMode && opMode.endsWith("_" + w.op)); return x ? x.id : ""; };
const shownViews = () => VIEWS.filter((x) => !x.act || acts()[x.act] || x.id === opView());
function setView(v) {
  if (v === "turret") v = "combat";
  if (v === "scanning") v = "scan";
  if (!shownViews().some((x) => x.id === v)) v = "cruise";
  store.bordVue = v;
  view = v;
  root.querySelectorAll(".view[data-view]").forEach((el) => el.classList.toggle("active", el.dataset.view === v));
  q(".bd").classList.toggle("solo", v === "foot");
  setTab(v);
  syncOcr();
  holo();
  if (store.frame && visible) frame(store.frame); // la page ouverte est à jour tout de suite
}
function holo() {
  if (!window.Hologram || !root) return;
  if (visible && view !== "foot") { window.Hologram.attach(q(".holo-slot")); window.Hologram.update(store.frame || {}); }
  else window.Hologram.pause();
}

// ------------------------------------------------------------------ vaisseau et instruments (colonne de gauche)
// Barre pleine qui monte (vf) ou s'allonge (hf) : carburant, boost
function fillBar(el, r, level, cls) {
  if (!el) return;
  const v = r == null ? 0 : Math.max(0, Math.min(1, r)), key = Math.round(v * 400) + level;
  if (el._k === key) return;
  el._k = key;
  if (!el._f) { el.innerHTML = `<i class="${cls}"></i>`; el._f = el.firstChild; }
  el.className = el.className.replace(/ (ok|warn|bad|empty)\b/g, "") + (level ? " " + level : "") + (r == null ? " empty" : "");
  el._f.style[cls === "vf" ? "height" : "width"] = (v * 100).toFixed(2) + "%";
}
const vbar = (el, r) => fillBar(el, r, lvl(r), "vf");

function drawShip(f, v) {
  const { val, n, total } = shieldFaces(v), p = f && power(f);
  const on = !(p && p.shield_generators === false);
  for (const k of FACES) setText(q(".shv-" + k), val[k] == null ? "" : String(Math.round(val[k] * 100)));
  for (const k of ["left", "right"]) setHidden(q(".shv-" + k), n === 2);
  const vals = Object.values(val).filter((x) => x != null);
  setText(q(".sh-total"), !v ? "—" : !on ? "COUPÉS" : vals.length ? pct(total) : "AUCUN");
  const sys = q(".bd-sys");
  setHidden(sys, !p);
  setClass(sys, "bd-sys" + (allOn(p) ? "" : " off"));
  setText(sys.lastElementChild, allOn(p) ? "SYSTÈMES OK" : "SYSTÈMES COUPÉS");
  const h = v && v.health != null ? v.health : null;
  setText(q(".hull-v"), pct(h));
  setBar(q(".hull-b .bar"), h, lvl(h, 0.6, 0.35));
  setHidden(q(".sh-empty"), v);
  const an = (v && v.annunciators) || {};
  setClass(q(".sh-hit"), "pill sh-hit " + (annActive(an.hit) ? "bad" : ""));
  setClass(q(".sh-misl"), "pill sh-misl " + (annActive(an.misl) ? "bad flash" : ""));
  setText(q(".v-ship"), v ? nomAffiche(v) : f && f.turret ? "Tourelle" : f && f.actor ? "À pied" : "Jeu non connecté");
  setText(q(".v-maker"), v ? (nomDe(v) ? v.name : v.manufacturer) || "" : "");
}

// Rose des caps : tourne par le plus court chemin (pas de tour complet entre 359° et 0°)
const ROSE = (() => {
  let s = "";
  for (let d = 0; d < 360; d += 5) {
    const a = ((d - 90) * Math.PI) / 180, big = d % 30 === 0, r1 = big ? 78 : d % 10 === 0 ? 84 : 87;
    s += `<line x1="${(100 + 90 * Math.cos(a)).toFixed(1)}" y1="${(100 + 90 * Math.sin(a)).toFixed(1)}" x2="${(100 + r1 * Math.cos(a)).toFixed(1)}" y2="${(100 + r1 * Math.sin(a)).toFixed(1)}" class="${big ? "big" : ""}"/>`;
    if (big) { const L = { 0: "N", 90: "E", 180: "S", 270: "O" }[d]; s += `<text x="${(100 + 66 * Math.cos(a)).toFixed(1)}" y="${(100 + 66 * Math.sin(a) + 4).toFixed(1)}" class="${L ? "card" : ""}" transform="rotate(${d} ${(100 + 66 * Math.cos(a)).toFixed(1)} ${(100 + 66 * Math.sin(a)).toFixed(1)})">${L || d / 10}</text>`; }
  }
  return s;
})();
let hdgAcc = null, hdgLast = null, capRose = "";
function drawHud(v) {
  const ins = v && v.flight && v.flight.instruments;
  setText(q(".v-spd"), !ins || ins.speed == null ? "—" : fmt.int(coupe(ins.speed, 1)));
  const mm = v && v.master_mode, mmc = mm ? mm.mode.replace("VEHICLE_MASTER_MODE_", "") : "";
  setText(q(".v-mm"), mm ? (MM_FR[mmc] || mmc) + (mm.spooled ? "" : " …") : "—");
  setClass(q(".v-mm"), "v-mm " + (mmc === "SCM" ? "scm" : mmc === "NAVIGATION" ? "nav" : ""));
  // Cap : dans l'atmosphère seulement. Altitude : dans l'atmosphère, ou dès que le radar touche un sol.
  const air = !!(ins && ins.atmospheric_density > 0), ra = ralt(v), hd = ins ? ins.heading : null;
  setClass(q(".hud"), "hud" + (air ? " air" : "") + (air || ra != null ? " sol" : ""));
  setText(q(".v-head"), hd != null ? String(Math.round(hd) % 360).padStart(3, "0") : "—");
  if (hd != null) {
    if (hdgAcc == null) hdgAcc = hd;
    else hdgAcc += ((hd - hdgLast + 540) % 360) - 180;
    hdgLast = hd;
    // Au demi-degré, et seulement quand elle est visible : sinon son animation ne s'arrête jamais
    const cap = `rotate(${Math.round(-hdgAcc * 2) / 2}deg)`;
    if (air && cap !== capRose) q(".rose").style.transform = capRose = cap;
  }
  const vs = ins ? ins.vertical_speed_indicator || 0 : null;
  setText(q(".v-vs"), vs == null ? "—" : (vs > 0.05 ? "+" : "") + d1(vs));
  setText(q(".v-ralt"), ra != null ? (ra < 100 ? d1(ra) : fmt.int(ra)) : "—");
  setClass(q(".hud-alt"), "hud-c r hud-alt " + (ra == null || isLanded(v) ? "" : deploy(v && v.flight && v.flight.state && v.flight.state.gear) === "on" ? { bad: "bad", warn: "warn" }[AP.calcule(v).niveau] || "" : ra < 30 ? "bad" : ra < 100 ? "warn" : ""));
  const g = ins && ins.g_meter, gb = q(".hud-g");
  gb.disabled = !g;
  setText(q(".v-g"), g ? d1(g.current) : "—");
  setText(q(".v-gmax"), g ? "MAX " + d1(g.max) : "");
  setClass(q(".v-g"), "num v-g " + (g && g.current > 7.5 ? "bad" : g && g.current > 5 ? "warn" : ""));
  const h2 = ins ? ins.hydrogen_fuel : null, qf = ins && ins.quantum_fuel != null ? ins.quantum_fuel : null, b = ins && ins.boost;
  vbar(q(".fu-h2"), h2); vbar(q(".fu-qt"), qf);
  setText(q(".fu-h2v"), h2 == null ? "—" : String(Math.round(coupe(h2) * 100)));
  setText(q(".fu-qtv"), qf == null ? "—" : String(Math.round(coupe(qf) * 100)));
  setText(q(".v-boost"), b ? pct(b.reserves) : "—");
  fillBar(q(".v-boostseg"), b ? b.reserves : null, b && b.critical ? "bad" : b && b.engaged ? "warn" : "", "hf");
}

// ------------------------------------------------------------------ énergie
// Une colonne par système (par vaisseau : certaines machines ont deux colonnes de boucliers…).
// Le jeu ne transmet pas les réglages d'énergie : tant que tu ne les as pas recopiés, aucun carré n'est montré. Ensuite,
// ils suivent tes appuis (« estimé »).
// Un carré touché : la colonne y va. Le doigt glisse : elle le suit. Doigt gardé sur un carré : l'affichage se CALE sur ce que tu
// vois en jeu, rien n'est envoyé. Le nom d'une colonne la CHOISIT : les gros boutons de droite agissent alors sur elle, − et +
// envoient chacun UN appui de ton raccourci, MIN et MAX aussi, COUPER (maintenu) = la commande du jeu.

let pwMin = null; // la dernière colonne mise au minimum : corrigée au doigt juste après, elle donne le vrai minimum du vaisseau
function pwSetLevel(i, n) {
  const cfg = pwCfg(), lv = pwLevels(cfg);
  if (pwMin && pwMin.i === i && pwMin.k === shipKey() + pwMode() && n !== lv[i]) { pwShips.set({ ...cfg, pour: (pwBase.get() || {}).total, cols: cfg.cols.map((c, k) => (k === i ? { ...c, min: n } : c)) }); pwLayout = ""; }
  pwMin = null;
  lv[i] = Math.max(0, Math.min(cfg.cols[i].max, n));
  pwPose(lv); drawPower(store.frame);
}
let pwLayout = "";
let pwSelI = mem.get("power.sel", 0) || 0; // colonne choisie : c'est sur elle qu'agissent les gros boutons
const pwSel = (cfg) => Math.max(0, Math.min(cfg.cols.length - 1, pwSelI));
bus.on("mem", (k) => { if (k === "power.sel") pwSelI = mem.get(k, 0) || 0; });
function pwPick(i) { pwSelI = i; mem.set("power.sel", i); drawPower(store.frame); }
function pwBuild(cfg) {
  const key = shipKey() + JSON.stringify(cfg);
  if (key === pwLayout) return;
  pwLayout = key;
  const box = q(".pw2-cols");
  box.style.setProperty("--n", cfg.cols.length);
  // Une colonne : le compte, les cases empilées (une par cran), l'icône et le nom du système
  box.innerHTML = cfg.cols.map((c, i) => { const s = SYS[c.s] || SYS.wpn; return `<div class="pw2-col" data-i="${i}" role="button" aria-label="Choisir ${s.name}">
    <b class="num pw2-n">—</b>
    <div class="pw2-bar">${cases(c).map(([n, v]) => `<i data-sq="${n}"${bloc(v)}></i>`).join("")}</div>
    <div class="pw2-sw">${icon(s.ico)}<span class="pw2-nm">${s.short || s.name}</span></div></div>`; }).join("");
}
const shdCol = (cfg) => cfg.cols.findIndex((c) => c.s === "shd");
// Bouton COUPER d'un système : grisé sans commande, vert « RALLUMER » quand il est coupé
function drawCut(b, s, on) {
  setClass(b, "xb cut w2 pw2-oo hold-btn" + (b.classList.contains("holding") ? " holding" : "") + (!s.act ? " nokey" : on === false ? " off" : ""));
  setText(b.querySelector("span"), on === false ? "RALLUMER" : "COUPER");
}
function drawPower(f) {
  if (!root) return;
  const cfg = pwCfg(), lv = pwLevels(cfg), p = f && power(f), v = f && veh(f), an = (v && v.annunciators) || {};
  const reste = pwReste(cfg, lv), txt = pwTexte(cfg, lv), manque = lv.some((x) => x == null);
  const box = q(`.view[data-view="${view}"]`), sysOn = (s) => { const st = AN_ST(an[s.ann]); return !p ? null : s.sys ? !!p[s.sys] : st ? st !== "off" : null; };
  if (view === "cruise") {
    setText(q(".vo-sum"), txt ? "reste " + txt : manque ? "à recopier" : "");
    return setHtml(q(".vo-mini"), cfg.cols.map((c, i) => `<span class="${sysOn(pwSys(cfg, i)) === false ? "off" : ""}"><i style="height:${c.max ? Math.round(((lv[i] || 0) / c.max) * 78) : 0}%"></i>${MINI[c.s] || "—"}</span>`).join(""));
  }
  if (view !== "energy" && view !== "shields") return;
  // Colonne visée par les gros boutons : celle choisie, ou les boucliers sur leur page
  const sel = view === "shields" ? shdCol(cfg) : pwSel(cfg), s = sel < 0 ? SYS.shd : pwSys(cfg, sel), c = cfg.cols[sel];
  setText(box.querySelector(".cx-h span"), view === "shields" ? "ÉNERGIE" : s.name);
  setText(box.querySelector(".cx-h b"), c && lv[sel] != null ? `${lv[sel]} / ${c.max}` : "");
  box.querySelectorAll(".xb[data-d]").forEach((x) => x.classList.toggle("nokey", !pwTouche(s, x.dataset.d).combo));
  drawCut(box.querySelector(".pw2-oo"), s, sysOn(s));
  if (view === "shields") return setHtml(q(".bo-pips"), c ? cases(c).reverse().map(([n, v]) => `<i class="${n <= (lv[sel] || 0) ? "on" : ""}"${bloc(v)}></i>`).join("") : "");
  pwBuild(cfg);
  const plant = p ? (p.powerplants ? (AN_ST(an.pwr) === "bad" ? "PANNE" : "EN LIGNE") : "HORS TENSION") : "—";
  setText(q(".pw2-pst"), plant);
  setClass(q(".pw2-pst"), "pw2-pst " + (plant === "EN LIGNE" ? "ok" : plant === "—" ? "" : "bad"));
  setClass(q(".pw2-plant"), "pw2-plant " + (p ? (p.powerplants ? "on" : "off") : "") + (q(".pw2-plant").classList.contains("holding") ? " holding" : ""));
  setText(q(".pw2-sum"), txt || "—"); setText(q(".pw2-sl"), txt ? "RESTE (ESTIMÉ)" : "RESTE");
  setClass(q(".pw2-sum"), "num pw2-sum " + (reste != null && reste < 0 ? "bad" : ""));
  setHidden(q(".pw2-aide"), !manque && !!cfg.total);
  setText(q(".pw2-aide"), cfg.base && lv.every((x) => x == null) ? "Helm connaît déjà les hauteurs. Touche ici, puis COLONNES, et vérifie ce qui brille." : `Pour calculer ce qui reste, il manque : ${pwManque(cfg, lv).join(", ")}. Touche ici, puis COLONNES.`);
  root.querySelectorAll(".pw2-col").forEach((col) => {
    const i = +col.dataset.i, y = pwSys(cfg, i), st = AN_ST(an[y.ann]), on = sysOn(y);
    setClass(col, "pw2-col " + (on == null ? "" : !on ? "off" : st === "bad" ? "bad" : st === "warn" ? "warn" : "on") + (i === sel ? " sel" : ""));
    setText(col.querySelector(".pw2-n"), `${lv[i] == null ? "—" : lv[i]}/${cfg.cols[i].max}`);
    col.querySelectorAll("[data-sq]").forEach((sq) => sq.classList.toggle("on", lv[i] != null && +sq.dataset.sq <= lv[i]));
  });
}
// Le doigt sur les carrés. Le carré se lit à la hauteur du doigt ; au-dessus du plus haut, seulement en glissant
function cranSous(i, y, glisse) {
  const l = [...root.querySelectorAll(`.pw2-col[data-i="${i}"] [data-sq]`)];
  if (!l.length || (y < l[0].getBoundingClientRect().top - 8 && !glisse)) return null;
  const s = l.find((x) => y <= x.getBoundingClientRect().bottom + 2);
  return s ? +s.dataset.sq : glisse ? 0 : 1;
}
function doigtEnergie(box) {
  let g = null;
  const cale = (i, n) => { pwSetLevel(i, n); return pwLevels(pwCfg())[i]; };
  const va = (i, n, tape) => {
    const s = pwSys(pwCfg(), i);
    if (sansTouche(s) && (!pwTouche(s, "1").combo || pwLevels(pwCfg())[i] == null)) { const x = cale(i, n); if (tape) toast(`${s.name} : pas de touche dans le jeu. Affichage réglé sur ${x}, rien n'est envoyé`, ""); return; }
    pwVers(i, n, { tape, fait: (k, d) => { pwMin = d === "min" ? { i: k, k: shipKey() + pwMode() } : null; drawPower(store.frame); } });
  };
  const fin = () => { if (!g) return; clearTimeout(g.timer); const c = g.col; g = null; if (c) c.classList.remove("glisse"); };
  box.addEventListener("pointerdown", (e) => {
    const bar = e.target.closest(".pw2-bar");
    if (!bar || g || e.button > 0) return;
    const col = bar.closest(".pw2-col"), i = +col.dataset.i;
    try { box.setPointerCapture(e.pointerId); } catch {}
    g = { id: e.pointerId, i, col, x: e.clientX, y: e.clientY, n: null, glisse: false, fait: false };
    g.timer = setTimeout(() => {
      const n = g && !g.glisse ? cranSous(i, e.clientY, false) : null;
      if (n == null) return;
      g.fait = true; pwPick(i);
      // Le bloc du bas s'éteint d'un coup. Juste après MIN, il se corrige carré par carré : le vrai minimum du vaisseau
      const eteint = n <= plancher(pwCfg().cols[i]) && !(pwMin && pwMin.i === i) ? 0 : n - 1;
      toast(`${pwSys(pwCfg(), i).name} : affichage réglé sur ${cale(i, pwLevels(pwCfg())[i] === n ? eteint : n)}, rien n'est envoyé au jeu`, "");
    }, 650);
  });
  box.addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.id || g.fait) return;
    if (!g.glisse) {
      if (Math.abs(e.clientY - g.y) <= 14) return;
      g.glisse = true; clearTimeout(g.timer); g.col.classList.add("glisse"); pwPick(g.i);
    }
    const n = cranSous(g.i, e.clientY, true);
    if (n == null || n === g.n) return;
    g.n = n; va(g.i, n, false);
  });
  box.addEventListener("pointerup", (e) => {
    if (!g || e.pointerId !== g.id) return;
    const { i, glisse, fait } = g, n = glisse || fait || Math.hypot(e.clientX - g.x, e.clientY - g.y) > 14 ? null : cranSous(i, e.clientY, false);
    fin();
    if (n != null) { pwPick(i); va(i, n, true); }
  });
  box.addEventListener("pointercancel", (e) => { if (g && e.pointerId === g.id) fin(); });
}
async function pwPress(d, el) {
  const cfg = pwCfg(), i = view === "shields" ? shdCol(cfg) : pwSel(cfg), s = i < 0 ? SYS.shd : pwSys(cfg, i);
  if (!(await pwEnvoie(s, d, el)) || i < 0) return;
  pwMin = d === "min" ? { i, k: shipKey() + pwMode() } : null;
  pwPose(pwSuite(cfg, pwLevels(cfg), i, d)); drawPower(store.frame);
}
async function pwReset(el) {
  if (!(await sendKey("power.reset", "répartition par défaut", el))) return;
  pwDefaut(); drawPower(store.frame);
}
// Iris a envoyé une touche d'énergie : la colonne suit
bus.on("energie-voix", (k) => {
  const cfg = pwCfg(), i = cfg.cols.findIndex((c) => SYS[c.s] && SYS[c.s].up === k);
  if (k === "reset") pwDefaut(); else if (i >= 0) pwPose(pwSuite(cfg, pwLevels(cfg), i, "1"));
  if (root && store.frame) drawPower(store.frame);
});

// ------------------------------------------------------------------ touches clavier du jeu
const kbBtn = (k, l, i, cls = "") => `<button class="key off ${cls}" data-sm="${k}" data-l="${l}"><span class="k-ico">${icon(i)}</span><span class="k-lbl">${l}</span><i class="k-lamp"></i><i class="k-fill"></i></button>`;
const drawKb = () => root.querySelectorAll("[data-sm]").forEach((b) => b.classList.toggle("nokey", !S(b.dataset.sm, "")));
const FOOT_KB = [["w1", "ARME 1", "weapons"], ["w2", "ARME 2", "weapons"], ["w3", "PISTOLET", "weapons"], ["tool", "MULTITOOL", "cog"], ["heal", "SOIN", "heart"], ["ranger", "RANGER", "hand"]];
const drawFootKb = () => setHtml(q(".ft-kb"), FOOT_KB.filter(([k]) => S("foot." + k, "")).map(([k, l, i]) => kbBtn("foot." + k, l, i)).join(""));
// Remplit un panneau de touches : commande du jeu (objet), touche clavier ([réglage, nom, icône]) ou bouton déjà écrit (texte).
// Renvoie les commandes du jeu, à peindre à chaque image. qty : le compte (leurres…) prend la place de l'icône.
function fillKeys(box, list) {
  const out = [];
  for (const d of list) {
    if (typeof d === "string" || Array.isArray(d)) { box.insertAdjacentHTML("beforeend", typeof d === "string" ? d : kbBtn(...d)); continue; }
    const el = actionKey(d, d.cls || "");
    if (d.qty) el.querySelector(".k-ico").innerHTML = `<b class="num k-q" data-q="${d.qty}">—</b>`;
    box.appendChild(el);
    out.push({ el, def: d, cls: d.cls || "" });
  }
  return out;
}

// ------------------------------------------------------------------ armes
function drawWeapons(f) {
  const w = f && f.weapons, list = w && w.weapons ? w.weapons : [], ready = list.filter((x) => x.ready_to_fire).length;
  const cm = w && w.countermeasures ? w.countermeasures : [];
  const amount = (t) => { const c = cm.filter((x) => x.type.endsWith(t)); return c.length ? String(c.reduce((a, x) => a + x.amount, 0)) : "—"; };
  root.querySelectorAll("[data-q]").forEach((b) => setText(b, amount(b.dataset.q)));
  const n = list.length ? `${ready} / ${list.length}` : "—";
  if (view === "cruise") {
    setText(q(".vo-wn"), n);
    setText(q(".vo-wst"), !list.length ? "" : ready === list.length ? "EN LIGNE" : ready ? "EN PARTIE" : list.some((x) => x.is_powered) ? "SOUS TENSION" : "HORS TENSION");
    setClass(q(".vo-wst"), "vo-wst " + (ready === list.length ? "ok" : "warn"));
    return;
  }
  const missiles = /MISSILE$/.test(opMode);
  setText(q(".wp-preset"), missiles ? "MODE MISSILES" : w && w.preset_index != null && list.length ? `GROUPE ${w.preset_index + 1}${w.preset_name ? " · " + w.preset_name : ""}` : "");
  setText(q(".wp-ready"), n);
  const grp = learnGroups(w, list);
  // La n-ième arme de ce nom est dans le groupe s'il en compte au moins n
  const rang = (i) => list.slice(0, i + 1).filter((x) => x.name === list[i].name).length;
  const chips = (i) => [0, 1, 2, 3].map((g) => { const m = grp[g]; const st = !m ? "unk" : m.filter((x) => x === list[i].name).length >= rang(i) ? "in" : "out"; return `<b class="wg ${st}${w && w.preset_index === g ? " cur" : ""}">${g + 1}</b>`; }).join("");
  setHtml(q(`.view[data-view="${view}"] .wp-list`), list.map((x, i) => `<li class="${x.ready_to_fire ? "ready" : x.is_powered ? "powered" : "off"}${x.contained_in_preset ? "" : " out"}"><span class="wp-n">› ${esc(x.name)}</span><em>${x.ready_to_fire ? "EN LIGNE" : x.is_powered ? "SOUS TENSION" : "HORS TENSION"}</em><span class="wp-g"><small>GROUPE</small>${chips(i)}</span></li>`).join("")
    || `<li class="none">${f && veh(f) ? "Aucune arme à ce poste" : "Pas aux commandes"}</li>`);
}

// Groupes d'armes : le jeu dit seulement quelles armes sont dans le groupe ACTIF. Helm retient chaque groupe
// quand tu passes dessus (vaisseau par vaisseau) ; un groupe jamais vu reste en pointillés. Rangés par nom d'arme : la liste
// du jeu change de longueur d'un groupe à l'autre.
function learnGroups(w, list) {
  const g = Object.fromEntries(Object.entries(wpnGroups.get() || {}).filter(([, l]) => l.every((x) => typeof x === "string")));
  if (w && list.length && w.preset_index != null && w.preset_index < 4) {
    const now = list.filter((x) => x.contained_in_preset).map((x) => x.name);
    if (JSON.stringify(g[w.preset_index]) !== JSON.stringify(now)) { g[w.preset_index] = now; wpnGroups.set(g); }
  }
  return g;
}

// ------------------------------------------------------------------ interrupteur SCM / NAV
const mmSwitches = [];
function mmSwitch() {
  const el = document.createElement("button");
  el.className = "key mmsw na";
  el.innerHTML = `<span class="mm-o mm-scm">SCM</span><span class="mm-o mm-nav">NAV</span><i class="k-lamp"></i>`;
  tap(el, () => basculeMm(el));
  mmSwitches.push(el);
  return el;
}
function paintMm(f) {
  const mm = f && veh(f) && veh(f).master_mode, m = mm ? mm.mode.replace("VEHICLE_MASTER_MODE_", "") : "";
  for (const el of mmSwitches) {
    const keep = ["sent", "refused"].filter((c) => el.classList.contains(c));
    const cls = `key mmsw ${!mm ? "na" : mm.spooled ? "on" : "transit"} ${m === "SCM" ? "is-scm" : m === "NAVIGATION" ? "is-nav" : ""}`;
    if (el.className !== [cls, ...keep].join(" ")) el.className = [cls, ...keep].join(" ");
  }
}

// ------------------------------------------------------------------ signature radar (minage)
const sg = { value: "", history: mem.get("ops.history", []), lastSpoken: null, auto: mem.get("ops.auto", true), ocr: null, ocrOn: false, voice: mem.get("ops.voice", true) };
const sgLabel = (r) => r.tier === "salvage" ? `Épave · ${r.count} élément${r.count > 1 ? "s" : ""}` : r.tier === "fps" || r.tier === "roc" ? `${r.name} · amas de ${r.count}` : `${r.count} rocher${r.count > 1 ? "s" : ""} de ${r.name}`;
function sentence(n, m) {
  if (!m.length) return `Signature ${n} : rien de connu.`;
  return `${sgLabel(m[0]).replace(" · ", ", ")}, ${TIER_FR[m[0].tier].toLowerCase()}` + (m[1] ? `. Ou bien ${sgLabel(m[1]).replace(" · ", ", ")}` : "") + ".";
}
function commit() {
  const n = Number(sg.value), m = matchSignal(n);
  if (!n || String(n) === sg.lastSpoken) return;
  sg.lastSpoken = String(n);
  if (m.length) { sg.history = [{ n, name: m[0].name, count: m[0].count, tier: m[0].tier }, ...sg.history.filter((h) => h.n !== n)].slice(0, 6); mem.set("ops.history", sg.history); }
  const hit = m.find((r) => isTarget(r.name));
  if (hit) found(hit);
  else if (sg.voice) speak(sentence(n, m));
  drawSignal();
}
const targets = () => mem.get("ops.targets", []);
const isTarget = (name) => targets().includes(name);
bus.on("mem", (k) => { if (!root) return; if (k === "ops.targets") drawSignal(); if (/^minage\./.test(k)) fracture.draw(); });
export function setTargets(list) { mem.set("ops.targets", list); if (root) drawSignal(); }
function found(r) {
  const cards = root.querySelectorAll(".pg-scan, .pg-mining");
  cards.forEach((c) => { c.classList.remove("found"); void c.offsetWidth; c.classList.add("found"); });
  setTimeout(() => cards.forEach((c) => c.classList.remove("found")), 4200);
  chime();
  if (sg.voice) speak(`${oreName(r.name)} en vue ! ${sgLabel({ ...r, name: oreName(r.name) }).replace(" · ", ", ")}.`);
}
function chime() {
  try {
    const ac = chime.ac || (chime.ac = new AudioContext());
    const v = Math.max(0.05, S("voice.volume", 0.7)) * 0.18;
    [880, 1175, 1568].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.12;
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.55);
    });
  } catch {}
}
bus.on("ore-target", ({ names, add }) => { setTargets(add ? [...new Set([...targets(), ...names])] : names); });
// Une signature est toujours un multiple exact : un nombre lu qui ne tombe pas juste est un nombre mal lu. On le montre s'il n'y
// a pas mieux, sans l'annoncer
const exact = (n) => { const m = matchSignal(n); return !!m.length && m[0].exact; };
function fromScreen(values) {
  const n = bonneSignature(values);
  sg.vu = performance.now();
  if (n == null) { if (sg.vieux || !exact(Number(sg.value))) { sg.value = String(values[0]); sg.vieux = false; } return drawSignal(); }
  if (String(n) === sg.value) return drawSignal(); // même valeur relue : seul l'état de la lecture change
  sg.value = String(n);
  commit();
}
// L'état de la lecture, à chaque tour. Plus rien à lire depuis quatre secondes : le dernier nombre reste, en gris
function lecture(r) {
  sg.ocr = r;
  if (r.state !== "value" && !r.vide && r.state === "watch") sg.vu = performance.now();
  sg.vieux = !!sg.vu && r.state !== "value" && performance.now() - sg.vu > 4000;
  // Nombre effacé au pavé alors que le même rocher est encore à l'écran : il revient
  const efface = !sg.value && r.state === "watch" && r.values && r.values.length && !q(".sn").classList.contains("pad");
  if (r.state === "value" || efface) fromScreen(r.values); else drawSignal();
}
function etatLecture() {
  const o = sg.ocr;
  if (!sg.auto) return ["nozone", "LECTURE AUTO est coupée"];
  if (!sg.ocrOn) return ["", "En attente du mode SCAN ou MINAGE"];
  if (!o) return ["watch", "Lecture de l'écran…"];
  if (o.state === "nozone") return ["nozone", "Touche ZONE pour montrer où lire"];
  if (o.state === "error") return ["error", "Lecture ratée, je réessaie"];
  if (o.state === "value" || !o.vide) return exact(Number(sg.value)) ? ["value", "Lu à l'écran"] : ["watch", sg.value ? "Nombre mal lu, je relis" : "Lecture de l'écran…"];
  return o.vide < 6 ? ["watch", "Lecture de l'écran…"] : ["watch", sg.vieux ? "Dernière lue. Rien dans la zone" : "Rien dans la zone pour l'instant"];
}
// Pavé : il s'ouvre en touchant la signature et se referme une fois la valeur reconnue
let padTimer = null;
const padOpen = (on) => q(".sn").classList.toggle("pad", on);
function press(k) {
  if (k === "C") sg.value = "";
  else if (k === "⌫") sg.value = sg.value.slice(0, -1);
  else if (sg.value.length < 6) sg.value += k;
  sg.lastSpoken = null;
  drawSignal();
  clearTimeout(padTimer);
  if (Number(sg.value) >= 1000) padTimer = setTimeout(() => { commit(); padOpen(false); }, 1100);
}
const DEBRIS = [2000, 2400, 3000]; // signatures des épaves flottantes (api.star-citizen.wiki)
function drawSignal() {
  if (!root) return;
  const n = Number(sg.value), m = matchSignal(n), [ec, et] = etatLecture();
  setText(q(".sg-val"), sg.value ? n.toLocaleString("fr-FR") : "0");
  setClass(q(".sg-val"), "sg-val num" + (sg.vieux && sg.value ? " vieux" : ""));
  setText(q(".sg-ocr"), et);
  setClass(q(".sg-ocr"), "sg-ocr " + ec);
  setHtml(q(".sg-res"), !sg.value ? `<li class="sg-hint">${icon("scan")}<span>Scanne un rocher, ou touche la signature pour la taper</span></li>`
    : !m.length ? `<li class="sg-none">${n < 1000 ? "…" : DEBRIS.includes(n) ? "Sans doute des débris d'épave, pas un rocher" : "Aucune ressource connue pour cette valeur"}</li>`
    : m.slice(0, 3).map((r, i) => `<li class="t-${r.tier}${i ? "" : " best"}${isTarget(r.name) ? " target" : ""}">${oreIcon(r.tier)}<b class="sg-n num">×${r.count}</b><span class="sg-name">${esc(oreName(r.name))}${isTarget(r.name) ? `<i class="sg-star">${icon("star")}</i>` : ""}<small>${TIER_FR[r.tier]} · ${r.sig.toLocaleString("fr-FR")} / unité</small></span><em>${r.exact ? "EXACT" : "≈ " + r.diff}</em></li>`).join(""));
  setHtml(q(".sg-hist"), sg.history.slice(0, 5).map((h) => `<button class="t-${h.tier}" data-h="${h.n}"><b class="num">${h.n.toLocaleString("fr-FR")}</b><small>${esc(oreName(h.name))} ×${h.count}</small></button>`).join("") || `<span class="dim">Tes derniers scans s'affichent ici</span>`);
  root.querySelectorAll("[data-sw]").forEach((b) => setClass(b, "key " + (sg[b.dataset.sw] ? "on" : "off")));
  fracture.setRock(m.length ? `${oreName(m[0].name)} ×${m[0].count}` : "");
}
let opMode = "";
function syncOcr() {
  // En MINAGE, le panneau du rocher passe d'abord ; en SCAN, la signature. Tourelle de minage : page MINAGE ouverte
  const want = visible && (view === "scan" || view === "mining") && sg.auto && (/SCANNING|MINING/.test(opMode) || (view === "mining" && /TURRET/.test(opMode)));
  const quoi = want ? (view === "mining" ? 2 : 1) : 0;
  if (quoi === sg.quoi) return;
  sg.quoi = quoi; sg.ocrOn = want;
  if (want) { sg.ocr = null; sg.vu = 0; }
  Promise.resolve(H.scan.active(want, quoi)).then((r) => { if (want && r && r.decalee && !sg.decale) { sg.decale = true; toast("Le champ de vision du jeu a changé : retrace la zone de lecture (bouton ZONE)", "warn"); } }).catch(() => {});
  drawSignal(); fracture.draw();
}

// ------------------------------------------------------------------ émotes (à pied)
function drawFavs() {
  setHtml(q(".ft-em-grid"), places().map((c) => { const e = c && findEmote(c); return !c ? `<button class="emote em-vide"><b>LIBRE</b></button>` : `<button class="emote" data-cmd="${esc(c)}"><b>${esc(e ? e.label : c)}</b></button>`; }).join("")
    + `<button class="emote em-all"><b>TOUTES</b></button>`);
}
// Toutes les émotes : JOUER (un appui l'envoie) ou CHOISIR MES 5 (celles de la rangée du bas)
function emoteSheet(choisir = false) {
  let mode = favs().length && !choisir ? "play" : "pick";
  sheet({
    title: "Émotes", ico: "smile", size: "lg", cls: "em5",
    body: (el, close) => {
      el.innerHTML = `<div class="em5-m"></div><p class="em5-t"></p><div class="em5-g scroll"></div>`;
      const g = el.querySelector(".em5-g"), all = EMOTE_CATS.flatMap((c) => c.items.map((e) => ({ ...e, cat: c.id })));
      const base = (c) => { const e = findEmote(c); return e ? e.cmd : c; };
      const draw = () => {
        const f = places().map((c) => c && base(c)), libre = f.indexOf("") + 1;
        el.querySelector(".em5-t").textContent = mode === "play" ? "Touche une émote : elle part tout de suite." : libre ? `Place ${libre} libre : la prochaine que tu touches va là. Les autres ne bougent pas.` : "Tes 5 places sont prises. Touche une émote choisie pour libérer sa place.";
        g.innerHTML = all.map((e) => `<button class="emote${f.includes(e.cmd) ? " f" : ""}" data-b="${esc(e.cmd)}" data-cmd="${esc(tapCommand(e))}"><b>${esc(e.label)}</b>${mode === "pick" && f.includes(e.cmd) ? `<small>place ${f.indexOf(e.cmd) + 1}</small>` : e.cat === "asl" ? "<small>signe</small>" : ""}</button>`).join("");
      };
      segmented(el.querySelector(".em5-m"), [{ id: "play", label: "JOUER" }, { id: "pick", label: "CHOISIR MES 5" }], mode, (v) => { mode = v; draw(); });
      onTap(g, ".emote", async (b) => {
        if (mode === "play") { close(); return emote(b.dataset.cmd); }
        const list = places(), i = list.findIndex((c) => c && base(c) === b.dataset.b), ou = i < 0 ? list.indexOf("") : i;
        if (ou < 0) return toast("Tes 5 places sont prises : libères-en une d'abord", "warn");
        list[ou] = i < 0 ? b.dataset.cmd : "";
        await setSetting("social.favorites", list);
        draw();
      });
      draw();
    },
  });
}

// ------------------------------------------------------------------ montage
const vitTile = ([k, l, i, u]) => `<div class="tl tl-v vt-${k}"><div class="tl-h">${icon(i)}<span>${l}</span></div><div class="tl-big"><b class="num">—</b><small>${u}</small></div><div class="scale"><i class="sc-fill"></i><i class="sc-mk"></i></div><div class="sc-ticks"></div></div>`;
const page = (id, title, body) => `<div class="view" data-view="${id}"><div class="card pg pg-${id}">${body}</div><div class="card cx"><div class="cx-h"><span>${title}</span><b class="num"></b></div><div class="cx-k"></div></div></div>`;
const xb = (d, t, cls = "") => `<button class="xb ${cls}" data-d="${d}">${t}</button>`;
const POWER_BTNS = xb("1", "+", "big h2") + xb("-1", "−", "big h2") + xb("max", "MAX") + xb("min", "MIN") + `<button class="xb cut w2 pw2-oo hold-btn">${icon("power")}<span>COUPER</span></button>`;
const SY6 = [["COOLERS", "coolers", "cool"], ["RADAR", "sensors", "radr"], ["QUANTUM", "", "qdrv"], ["LIFE SUPPORT", "life_support", ""], ["GRAVITÉ", "gravity_generators", ""], ["ÉMETTEURS", "shield_emitters", ""]];
const CAMERAS = `<button class="key off cams"><span class="k-ico">${icon("eye")}</span><span class="k-lbl">CAMÉRAS</span></button>`;
const LOWFLY = `<button class="key off lowfly"><span class="k-ico">${icon("planet")}</span><span class="k-lbl">RADADA</span><i class="k-lamp"></i></button>`;
const SWITCH = (k, l, i) => `<button class="key" data-sw="${k}"><span class="k-ico">${icon(i)}</span><span class="k-lbl">${l}</span><i class="k-lamp"></i></button>`;
const TOOL = (c, l, i) => `<button class="key off ${c}"><span class="k-ico">${icon(i)}</span><span class="k-lbl">${l}</span><i class="k-lamp"></i></button>`;
function mount(el) {
  root = el;
  el.innerHTML = `
  <div class="sp-head bd-head"><div class="bd-title"><b class="v-ship">—</b><small class="v-maker"></small></div><div class="bd-tabs"></div><button class="bd-acts" aria-label="Activités affichées">${icon("layers")}</button></div>
  <div class="sp-body bd">
    <div class="card bd-ship">
      <div class="bd-ship-h"><span class="label">BOUCLIERS</span><b class="num sh-total">—</b><span class="grow"></span><span class="bd-sys" hidden><i></i><span></span></span><span class="pill sh-hit">IMPACT</span><span class="pill sh-misl">MISSILE</span></div>
      <div class="bd-holo">
        <div class="holo-slot">${FACES.map((k) => `<span class="shv shv-${k} num"></span>`).join("")}<p class="sh-empty">Aucun vaisseau</p></div>
        <div class="fu fu-l"><span class="label">H2</span><div class="vsg fu-h2"></div><b class="num fu-h2v">—</b></div>
        <div class="fu fu-r"><span class="label">QT</span><div class="vsg fu-qt"></div><b class="num fu-qtv">—</b></div>
        <div class="hud"><div class="hud-c"><span class="t">VITESSE</span><div class="n"><b class="num v-spd">—</b><small>m/s</small></div><span class="v-mm">—</span></div>
          <div class="rose-box"><svg class="rose" viewBox="0 0 200 200">${ROSE}</svg><i class="lubber"></i><b class="num v-head">—</b></div>
          <div class="hud-c r hud-alt"><span class="t">ALT. RADAR</span><div class="n"><b class="num v-ralt">—</b><small>m</small></div><span class="l">VERT. <b class="num v-vs">—</b> m/s</span></div></div>
        <button class="hud-g" aria-label="Remettre à zéro le G maximum"><span class="t">G</span><b class="num v-g">—</b><small class="num v-gmax"></small></button>
      </div>
      <div class="hull"><span class="label">COQUE</span><div class="hull-b">${bar(null)}</div><b class="num hull-v">—</b></div>
      <div class="hull"><span class="label">BOOST</span><div class="sgb v-boostseg"></div><b class="num v-boost">—</b></div>
    </div>
    <div class="bd-main">
      <div class="bd-mid">
        ${page("cruise", "ASSISTANCES DE VOL", `<div class="vo">
          <button class="vo-c" data-go="energy"><div class="h">ÉNERGIE<em class="num vo-sum"></em></div><div class="vo-mini"></div></button>
          <button class="vo-c" data-go="combat"><div class="h">ARMES<em class="vo-wst"></em></div><div class="big num vo-wn">—</div><div class="fl"><span>Decoys</span><b class="num" data-q="DECOY">—</b></div><div class="fl"><span>Noise</span><b class="num" data-q="NOISE">—</b></div></button>
          <button class="vo-c" data-go="quantum"><div class="h">TRAJET<em class="vo-qst"></em></div><div class="big vo-dest">—</div>${bar(null)}<div class="fl"><span>Arrivée</span><b class="num vo-eta">—</b></div></button>
          <button class="vo-c" data-go="contract"><div class="h">CONTRAT<em class="vo-left"></em></div><div class="big sm vo-ct">—</div><div class="sub vo-obj"></div><div class="fl vo-done"><span>Fait</span><b class="num">—</b></div></button></div>`)}
        ${page("energy", "", `<button class="pw2-plant" aria-label="Power plant : maintenir pour couper ou rallumer">${icon("power")}<span class="pw2-pl"><small>POWER PLANT</small><b class="pw2-pst">—</b></span><span class="pw2-pl r"><small class="pw2-sl">RESTE</small><b class="num pw2-sum">—</b></span></button><div class="pw2-cols"></div><p class="pw2-aide" hidden></p>`)}
        ${page("shields", "ÉNERGIE", `<div class="bo">${[["front", "AVANT"], ["left", "GAUCHE"], ["right", "DROITE"], ["back", "ARRIÈRE"]].map(([k, l]) => `<button class="bo-f f-${k}" data-sm="shields.${k}" data-l="BOUCLIERS ${l}"><span class="n"><span>${l}</span><b class="num">—</b></span>${bar(null)}<small>RENFORCER</small></button>`).join("")}<button class="bo-f f-eq" data-sm="shields.reset" data-l="ÉQUILIBRER">${icon("refresh")}<span>ÉQUILIBRER</span></button></div>`)}
        ${page("combat", "TIR ET MISSILES", `<div class="wp-h"><span class="wp-preset"></span><b class="num wp-ready">—</b></div><ul class="wp-list scroll"></ul><div class="keys kr wp-k"></div>`)}
        ${page("systems", "OUVERTURES", `<div class="sy4">${SY4.map(([l, i], n) => `<button class="sy" data-sy="${n}">${icon(i)}<span><b>${l}</b><small>—</small></span></button>`).join("")}</div><div class="sy6">${SY6.map(([l]) => `<div><span>${l}</span><i></i></div>`).join("")}</div>`)}
        ${page("quantum", "SAUT ET ASSISTANCES", `<div class="qj"><div class="qj-t"><b class="qj-dest">—</b><em class="qj-st">—</em></div>
          <div class="qj-n"><div><span class="label">ARRIVÉE</span><b class="num qj-eta">—</b></div><div><span class="label">DISTANCE</span><b class="num qj-dist">—</b></div><div><span class="label">CARBURANT</span><b class="num qj-fuel">—</b></div></div>
          <div class="qj-b"><span class="label">MISE EN ROUTE</span>${bar(null)}<b class="num">—</b></div><div class="qj-b"><span class="label">CALIBRAGE</span>${bar(null)}<b class="num">—</b></div></div>`)}
        ${page("approach", "ASSISTANCES DE VOL", `<div class="ap"><div class="ap-scene">${AP.SCENE}<span class="ap-mot"></span></div>
          <div class="ap-m"><div class="ap-gd"><span class="t">DISTANCE AU SOL</span><div class="a"><b class="num ap-d">—</b><small>m</small></div></div>
          <div class="ap-j"><span class="t">DESCENTE</span><b class="num ap-vs">—</b><div class="ap-z"><i></i><i></i><i></i><u></u></div></div>
          <div class="w"><div><span class="t">CONTACT</span><b class="num ap-ct">—</b></div><div><span class="t">DÉRIVE</span><b class="num ap-de">—</b></div></div>
          <div class="p"><span class="pill ap-gear">TRAIN —</span><span class="pill ap-prox">PROXIMITÉ —</span></div></div></div><div class="keys kr ap-k"></div>`)}
        ${page("scan", "SCAN", `<div class="sn"><div class="sn-t"><button class="sg-display" aria-label="Taper la signature">${icon("scan")}<span><b>SIGNATURE</b><small class="sg-ocr"></small></span><b class="sg-val num">0</b><small>RS</small></button><button class="sg-zone">${icon("target")}<span>ZONE</span></button></div>
          <ol class="sg-res"></ol><div class="sg-hist"></div>
          <div class="sg-pad">${["7", "8", "9", "4", "5", "6", "1", "2", "3", "C", "0", "⌫"].map((k) => `<button class="num" data-k="${k}">${k === "C" ? "EFFACER" : k}</button>`).join("")}</div></div>`)}
        ${page("mining", "MINAGE", fracture.html())}
        ${page("salvage", "SALVAGE", `<ul class="wp-list scroll"></ul><div class="keys kr sa-k"></div>`)}
      </div>
      <div class="keys bd-row"></div>
    </div>
    <div class="bd-foot view v-foot" data-view="foot">
      <div class="tl ft-me"><div class="tl-h">${icon("life")}<span>SANTÉ</span><span class="grow"></span><span class="pill ok ft-arm" hidden>ARMISTICE</span><span class="pill bad ft-cs" hidden>CS</span></div>
        <div class="ft-hp"><div class="ft-ring"></div><div class="ft-hrbox"><span class="label ft-hrlbl">RYTHME CARDIAQUE</span><b class="num ft-hr">—</b><small>bpm</small></div></div>
        <canvas class="ft-ecg"></canvas></div>
      <div class="tl ft-status"><div class="tl-h">${icon("people")}<span>STATUT</span></div>
        <div class="kv"><span>Drogues</span><b class="ft-drug">—</b></div><div class="kv"><span>Solde</span><b class="num ft-uec">—</b></div><div class="kv"><span>CrimeStat</span><b class="num ft-crime">—</b></div></div>
      <div class="card ft-const">${[["oxygen", "OXYGÈNE", "wind", "%"], ["temp", "TEMP. CORPORELLE", "thermo", "°C"], ["thirst", "HYDRATATION", "refuel", "%"], ["hunger", "SATIÉTÉ", "heart", "%"]].map(vitTile).join("")}
        <div class="tl tl-v ft-atm"><div class="tl-h">${icon("planet")}<span>ATMOSPHÈRE</span></div><div class="tl-word ft-breath">—</div><div class="tl-sub dim ft-breath-sub"></div></div>
        ${[["ext", "EXTÉRIEUR", "thermo", "°C"], ["press", "PRESSION", "gauge", "ATM"], ["grav", "GRAVITÉ", "gravity", "G"], ["rad", "RADIATIONS", "alert", "rad/s"]].map(vitTile).join("")}
        <div class="tl tl-v ft-zone"><div class="tl-h">${icon("shields")}<span>ZONE</span></div><div class="tl-word ft-zonew">—</div><div class="tl-sub dim ft-zone-sub"></div></div></div>
      <div class="card cx ft-gear"><div class="cx-h"><span>ÉQUIPEMENT</span></div><div class="cx-k"><div class="keys ft-keys"></div><div class="keys ft-kb"></div></div></div>
      <div class="ft-em-grid"></div>
    </div>
  </div>`;
  buildTabs();
  tap(q(".bd-acts"), actsSheet);

  // Touches : les principales en bas, celles de la page à droite
  const cx = (v) => q(`.view[data-view="${v}"] .cx-k`), VOL = (re) => DECKS.vol.items.find((d) => re.test(d.action)), F = (l) => ({ ...keyFor("v_lights"), ...(l || {}) });
  const NV = keyFor("v_light_amplification_toggle", { label: "NIGHT VISION" });
  q(".bd-row").append(mmSwitch());
  keys.main = fillKeys(q(".bd-row"), [
    keyFor("v_flightready", { cls: "k-fr", state: (f) => (!power(f) ? "na" : allOn(power(f)) ? "on" : "off") }),
    keyFor("v_starmap"), keyFor("v_toggle_landing_system"), keyFor("v_atc_request"), NV]);
  keys.main.find((k) => k.def === NV).el.dataset.nv = "1";
  const ASSIST = [/decoupling/, /toggle_esp/, /gforce_safety/, /proximity/, /stability/, /gravity_comp/, /wind_comp/].map(VOL);
  const SPEED = [VOL(/speed_limiter/), VOL(/throttle_swap/)], VTOL = VOL(/vtol/);
  for (const v of ["cruise", "quantum", "approach"]) cx(v).classList.add("v-rang");
  // Dans VOL et APPROCHE, chaque bouton a sa place et la garde : il se grise quand il ne sert pas, il ne s'en va jamais.
  // Les aides communes sont dans le même ordre des deux côtés : VITESSE LENTE prend la case de RADADA
  keys.cruise = fillKeys(cx("cruise"), [...ASSIST, LOWFLY, ...SPEED, BRAKE_KEY, CAMERAS]);
  onTap(cx("cruise"), ".cams", () => ouvreCameras());
  onTap(cx("cruise"), ".brk", toggleBrake);
  keys.quantum = fillKeys(cx("quantum"), [keyFor("v_toggle_qdrive_engagement", { label: "SAUT QUANTIQUE", cls: "w2 k-saut" }), keyFor("v_toggle_qdrive_engagement", { label: "COUPER LE SAUT", icon: "close", cls: "w2 k-coupe", refus: refusCoupe }), ...ASSIST, LOWFLY, ...SPEED]);
  // PLEIN ET RÉPARATIONS (posé seulement) : dit ce qu'il reste à faire et ouvre le mobiGlas, un appui. La suite se choisit
  // dans le mobiGlas, à la main : Helm ne clique jamais à ta place dans le jeu.
  const enVol = (f) => !isLanded(f && veh(f)), PLEIN = keyFor("mobiglas", { label: "PLEIN ET RÉPARATIONS", icon: "refuel", cls: "k-refuel", gris: enVol, refus: () => (enVol(store.frame) ? "PLEIN ET RÉPARATIONS : une fois posé" : "") });
  keys.approach = [...fillKeys(cx("approach"), [...ASSIST, TOOL("ap-lente", "VITESSE LENTE", "limiter"), ...SPEED]),
    ...fillKeys(q(".ap-k"), [`<button class="key off guard-hold ap-pose"><span class="k-ico">${icon("atc")}</span><span class="k-lbl">AUTOLAND<small class="ap-seul"></small></span><i class="k-lamp"></i><i class="k-fill"></i></button>`, VTOL, F(), keyFor("v_toggle_docking_request"), keyFor("v_atc_loading_area_request"), PLEIN])];
  hold(q(".ap-pose"), 600, () => autoland(q(".ap-pose")));
  tap(q(".ap-pose"), (e, n, s) => { if (performance.now() - s.t < 600) toast(isLanded(store.frame && veh(store.frame)) ? "AUTOLAND : tu es déjà posé" : `AUTOLAND : maintiens le bouton, sous ${AUTOLAND_M} mètres, au-dessus de l'aire`, ""); });
  // VITESSE LENTE : doigt gardé dessus, le voyant se corrige sans rien envoyer
  const lente = q(".ap-lente"); let corrige = false;
  lente.addEventListener("pointerdown", () => { corrige = false; });
  longPress(lente, 700, () => { corrige = true; corrigeLente(); peintApproche(); });
  tap(lente, async () => { if (corrige) return; await vitesseLente(lente); peintApproche(); });

  cx("energy").innerHTML = POWER_BTNS + `<button class="xb sm pw2-rst">${icon("refresh")}<span>PAR DÉFAUT</span></button><button class="xb sm pw2-mien">${icon("star")}<span>MON RÉGLAGE</span></button>`;
  cx("shields").innerHTML = `<div class="bo-pips w2"></div>` + POWER_BTNS;
  keys.combat = [...fillKeys(q(".wp-k"), [keyFor("v_weapon_pip_toggle_lead_lag"),
      ...[1, 2, 3].map((n) => keyFor("v_enter_remote_turret_" + n, { label: "TOURELLE " + n, icon: "turret" })),
      ["combat.turretRecenter", "RECENTRER TOURELLE", "target"], ["combat.turretGyro", "GYRO TOURELLE", "stability"], ["combat.turretEsp", "ESP TOURELLE", "esp"]]),
    ...fillKeys(cx("combat"), [keyFor("v_weapon_countermeasure_decoy_launch", { qty: "DECOY" }), keyFor("v_weapon_countermeasure_noise_launch", { qty: "NOISE" }),
      ["combat.presetPrev", "GROUPE PRÉC.", "left"], ["combat.presetNext", "GROUPE SUIV.", "right"], keyFor("v_weapon_gimbals_state_toggle"), keyFor("v_weapon_staggered_fire_toggle"),
      ["missiles.mode", "MODE MISSILES", "rocket"], ["missiles.type", "TYPE DE MISSILE", "layers"], ["missiles.less", "MISSILES −", "minus"], ["missiles.more", "MISSILES +", "plus"]])];
  // Verrou des composants : le jeu ne l'envoie pas. Verrouillés à la sortie du vaisseau, puis suivis d'après tes ordres (Helm ou Iris).
  keys.systems = fillKeys(cx("systems"), [F(), keyFor("v_toggle_all_doors"), `<div class="cx-l w2"><span>VERROU DES PORTES</span><b class="vl-dst"></b></div>`,
    keyFor("v_lock_all_doors", { state: () => (verrous().portes === true ? "on" : "off") }), keyFor("v_unlock_all_doors", { state: () => (verrous().portes === false ? "on" : "off") }),
    `<div class="cx-l w2"><span>COMPOSANTS</span><b class="vl-pst"></b></div>`,
    keyFor("v_lock_all_ports", { label: "VERROUILLER", icon: "locks", state: () => (verrous().composants ? "on" : "off") }), keyFor("v_unlock_all_ports", { label: "DÉVERROUILLER", icon: "unlock", state: () => (verrous().composants ? "off" : "on") })]);
  keys.scan = fillKeys(cx("scan"), [keyFor("v_scanning_trigger_scan", { label: "SCANNER", cls: "w2" }), keyFor("v_set_scan_mode", { label: "MODE SCAN" }), keyFor("v_invoke_ping"),
    keyFor("v_inc_scan_focus_level", { label: "ANGLE −", icon: "minus", state: inShip }), keyFor("v_dec_scan_focus_level", { label: "ANGLE +", icon: "plus", state: inShip }), // dans le jeu, « + » resserre l'angle
    SWITCH("auto", "LECTURE AUTO", "target"), SWITCH("voice", "ANNONCE", "hail"), TOOL("sg-where", "OÙ MINER", "map"), TOOL("sg-tgt", "RECHERCHÉS", "star")]);
  const [mMode, mFrac, mod1, mod2, mod3, mJet] = DECKS.minage.items;
  keys.mining = fillKeys(cx("mining"), [mMode, mFrac, ["mining.pwrDn", "PUISSANCE −", "minus"], ["mining.pwrUp", "PUISSANCE +", "plus"], ["mining.fire", "LASER", "laser"], mod1, mod2, mod3, mJet, F()]);
  const [sMode, sAll, sL, sR, sFrac, sDis, sMore, sLess, sGim] = DECKS.salvage.items;
  keys.salvage = [...fillKeys(cx("salvage"), [{ ...sMode, cls: "w2" }, sL, sR, sAll, sGim, sFrac, sDis, sLess, sMore]), ...fillKeys(q(".sa-k"), [F(), keyFor("v_toggle_all_doors"), keyFor("v_invoke_ping")])];
  keys.foot = keyRow(q(".ft-keys"), [
    keyFor("toggle_flashlight", { label: "LAMPE", icon: "lights" }),
    keyFor("toggleEquipHelmet", { label: "CASQUE", icon: "head" }),
    keyFor("visor_wipe", { label: "VISIÈRE", icon: "eye" }),
    keyFor("mobiglas", { label: "MOBIGLAS", icon: "app" }),
    keyFor("pc_pit_inventory", { label: "INVENTAIRE", icon: "inventory" }),
  ]);
  // Boucliers : le jeu attend environ deux secondes et demie entre deux changements. Une barre le montre sur les boutons ;
  // ils restent touchables (l'attente change peut-être d'un vaisseau à l'autre)
  let finAttente = 0, oublieG = false; const suiv = q('[data-sm="combat.presetNext"]');
  suiv.addEventListener("pointerdown", () => { oublieG = false; }); longPress(suiv, 700, () => { oublieG = true; oublieGroupes(); });
  onTap(root, "[data-sm]", async (b) => {
    if (oublieG && b === suiv) return;
    if (/^combat\.preset/.test(b.dataset.sm)) return groupe(b.dataset.sm === "combat.presetNext" ? 1 : -1, b);
    const bo = b.closest(".bo");
    if (!(await sendKey(b.dataset.sm, b.dataset.l, b)) || !bo) return;
    delete bo.dataset.attend; void bo.offsetWidth; bo.dataset.attend = "1"; // pas une classe : la page les réécrit à chaque image
    clearTimeout(finAttente); finAttente = setTimeout(() => { delete bo.dataset.attend; }, 2500);
  });

  // RADADA (core/radada.js) : coupe l'alerte « remontez », les annonces d'altitude et l'ouverture d'APPROCHE quand tu voles bas exprès. Doigt gardé : les aides à couper
  const lf = () => root.querySelectorAll(".lowfly").forEach((b) => setClass(b, "key lowfly " + (store.lowFly ? "on" : "off")));
  root.querySelectorAll(".lowfly").forEach((b) => {
    let long = false;
    b.addEventListener("pointerdown", () => { long = false; });
    longPress(b, 700, () => { long = true; choisitAides(); });
    tap(b, () => { if (long) return; const oui = !store.lowFly, aides = !!radada(); bus.emit("radada-doigt", { oui, aides }); }); // Iris réagit
  });
  bus.on("radada", lf); bus.on("lente", () => peintApproche()); bus.on("energie-suite", () => { if (store.frame) drawPower(store.frame); });
  lf();
  // Cases de VOL : le même effet qu'un appui sur l'onglet ; CONTRAT ouvre le volet des contrats
  onTap(q(".vo"), "[data-go]", (b) => (b.dataset.go === "contract" ? document.body.classList.add("ct-open") : tabTap(b.dataset.go)));
  // G maximum : remis à zéro d'un appui sur le compteur
  tap(q(".hud-g"), () => fire(keyFor("v_ifcs_reset_gmeter_max", { label: "RAZ G MAX" }), q(".hud-g")));
  // Énergie
  onTap(q(".pw2-cols"), ".pw2-col", (t) => pwPick(+t.dataset.i));
  doigtEnergie(q(".pw2-cols"));
  onTap(root, ".xb[data-d]", (b) => pwPress(b.dataset.d, b));
  // Le système visé est pris au début de l'appui : changer de colonne en cours de route ne change pas la cible
  root.querySelectorAll(".pw2-oo").forEach((b) => {
    let s = null;
    hold(b, 600, () => { if (s && s.act) fire({ action: marcheArret(s.act, sysOn(s)), label: s.name + " : marche/arrêt" }, b); },
      { onStart: () => { const c = pwCfg(); s = view === "shields" ? SYS.shd : pwSys(c, pwSel(c)); if (!s.act) toast(`${s.name} : le jeu n'a pas de commande marche/arrêt pour ce système`, "warn"); } });
  });
  // Il manque un chiffre : le message mène aux réglages du vaisseau, là où ils se donnent
  tap(q(".pw2-aide"), () => (modeleIci() ? ouvreReglages({ m: modeleIci(), nom: shipName() }) : toast("HANGAR, ton vaisseau, Réglages du vaisseau, ÉNERGIE", "")));
  tap(q(".pw2-rst"), () => pwReset(q(".pw2-rst")));
  // Ta répartition pour ce vaisseau (HANGAR) : le bandeau te guide, un appui par touche du jeu, ou tout part d'un appui (core/suite.js)
  tap(q(".pw2-mien"), () => {
    const x = monReglage();
    if (x === "vide") toast(`Pas de réglage en ${pwMode().toUpperCase()} pour ce vaisseau : HANGAR › Réglages du vaisseau`, "warn");
    else if (x === "bord") toast("MON RÉGLAGE : prends d'abord les commandes", "warn"); else if (x === "deja") toast("C'est déjà ton réglage", "ok");
  });
  hold(q(".pw2-plant"), 600, () => { const p = store.frame && power(store.frame), on = p ? p.powerplants !== false : null; fire({ action: marcheArret("v_power_toggle", on), label: "Power plant : " + (on ? "arrêt" : "marche") }, q(".pw2-plant")); });
  // Systèmes : un appui rallume ce qui est coupé, un appui maintenu coupe ce qui tourne. L'état est pris au début de l'appui.
  root.querySelectorAll("[data-sy]").forEach((b) => {
    const [name, , key, action] = SY4[+b.dataset.sy];
    let was = null;
    const go = () => { b.dataset.w = "1"; setTimeout(() => { b.dataset.w = ""; }, 1500); fire({ action: marcheArret(action, was), label: `${name} : ${was ? "arrêt" : "marche"}` }, b); };
    hold(b, 600, () => { if (was === true) go(); }, { onStart: () => { const p = store.frame && power(store.frame); was = !p || b.dataset.w ? null : p[key] !== false; } });
    tap(b, (e, n, s) => { if (was === false) go(); else if (was && performance.now() - s.t < 600) toast(`Maintiens pour couper : ${name}`, ""); });
  });
  // Vaisseau : vue de derrière, fixe
  const holoInit = () => window.Hologram.setView("chase");
  if (window.Hologram) holoInit(); else window.addEventListener("hologram-ready", holoInit, { once: true });
  // Scan
  onTap(root, "[data-sw]", (b) => { const k = b.dataset.sw; sg[k] = !sg[k]; mem.set("ops." + k, sg[k]); syncOcr(); drawSignal(); fracture.draw(); });
  tap(q(".sg-display"), () => padOpen(!q(".sn").classList.contains("pad")));
  tap(q(".sg-zone"), () => zoneCal());
  tap(q(".sg-tgt"), targetSheet);
  tap(q(".sg-where"), () => whereSheet());
  onTap(q(".sg-pad"), "button", (b) => press(b.dataset.k));
  onTap(q(".sg-hist"), "button", (b) => { sg.value = b.dataset.h; sg.lastSpoken = null; commit(); });
  H.scan.onReading(lecture);
  // Fracture : rocher lu sur le panneau SCAN RESULTS (même lecture auto que la signature)
  MINUTEUR.branche(q(".bk-min"));
  fracture.mount(q(".mn-brk"), { demo: !!store.info.demo, speak, voice: () => sg.voice, auto: () => ({ auto: sg.auto, on: sg.ocrOn }) });
  if (H.scan.onRock) H.scan.onRock((r) => fracture.fromScreen(r));
  // À pied
  onTap(q(".ft-em-grid"), ".emote", (b) => (b.dataset.cmd ? emote(b.dataset.cmd, b) : emoteSheet(b.classList.contains("em-vide"))));
  const redraw = () => { drawFavs(); drawFootKb(); drawKb(); paintBrake(); pwLayout = ""; drawPower(store.frame); };
  bus.on("settings", redraw);
  redraw(); drawSignal();
  setView(view);
}

// Onglets : changer de page au doigt (le changement automatique reprend 30 s plus tard)
let tapAt = -1e9;
function buildTabs() {
  const old = q(".bd-tabs"), tabs = old.cloneNode(false); // neuf : pas d'écouteurs en double
  old.replaceWith(tabs);
  setTab = segmented(tabs, shownViews(), view, (v) => tabTap(v));
}
// VOL, ARMES, SCAN, QUANTUM, MINAGE, SALVAGE : change le mode de ton poste DANS LE JEU (une touche = une commande),
// la page suit. Les autres : affichage seulement.
// Quitter SCAN pour une page d'affichage (ÉNERGIE, BOUCLIERS…) sort aussi du mode scan. Pas MINAGE : on regarde l'énergie en minant.
let colle = "", nAppui = 0; // colle : le mode où le jeu est resté malgré l'appui sur VOL
async function tabTap(v) {
  const n = ++nAppui;
  const quitte = view === "scan" && v !== "scan" && /SCANNING$/.test(opMode), w = VIEWS.find((x) => x.id === v), m = (w && w.op && OPERATOR_MODES.find((o) => o.mode === w.op)) || (quitte && OPERATOR_MODES[0]);
  store.bordManualAt = tapAt = performance.now();
  setView(v);
  // En SCM, le jeu met de lui-même le poste en mode COMBAT : VOL n'a rien à lui demander si tu n'as pas pris les armes
  if (v === "cruise" && /COMBAT$/.test(opMode) && !armesChoisies()) return;
  if (v === "cruise") lacheArmes();
  if (!m || !opMode || opMode.endsWith("_" + m.mode)) { colle = ""; if (v === "combat") bus.emit("fired", "v_set_guns_mode"); return; }
  // Resté dans son mode au premier appui sur VOL (vu en jeu avec SCAN) : le deuxième touche la commande de ce mode, qui le referme
  const avant = opMode, sort = (v === "cruise" || quitte) && colle === avant && OPERATOR_MODES.find((o) => avant.endsWith("_" + o.mode)), cmd = sort || m;
  // Refusé par le jeu (ex. ARMES hors SCM) : la page reste ouverte, seul le mode n'a pas changé
  const r = await fire({ label: quitte && !w.op ? "Quitter le scan" : w.label, action: cmd.action, needMm: m.needMm }, q(".bd-tabs").querySelector(`[data-v="${v}"]`));
  tapAt = performance.now(); colle = "";
  if ((v === "cruise" || quitte) && r && r.status === "OK") setTimeout(() => {
    if (n !== nAppui || opMode !== avant || /COMBAT$/.test(avant)) return; // un autre onglet touché depuis ; et en SCM, COMBAT est le mode normal
    console.log(`[bord] mode resté sur ${avant.replace("ACTOR_OPERATOR_MODE_", "")} après ${cmd.action}`);
    if (!sort) { colle = avant; toast(quitte && v !== "cruise" ? "Le jeu est resté en mode scan : touche VOL pour en sortir" : "Le jeu est resté dans son mode : touche VOL encore une fois", "warn"); }
  }, 1500);
}
// Activités : Minage, Salvage. Réglage de cet écran seulement.
function actsSheet() {
  sheet({ title: "Activités affichées", ico: "layers", size: "sm", body: (el) => {
    const draw = () => { const a = acts(); el.innerHTML = `<p class="note">Choisis les activités que tu pratiques : leurs onglets s'ajoutent à COCKPIT.</p>` + [["mining", "Minage", "Onglet MINAGE (laser)", "mining"], ["salvage", "Salvage", "Onglet SALVAGE", "salvage"]].map(([k, l, d, i]) => `<button class="mxh${a[k] ? "" : " off"}" data-act="${k}"><span>${icon(i)} ${l} <small>${d}</small></span><span class="switch${a[k] ? " on" : ""}"><i></i></span></button>`).join(""); };
    draw();
    onTap(el, "[data-act]", (b) => { const a = acts(); a[b.dataset.act] = !a[b.dataset.act]; mem.set("bord.acts", a); draw(); buildTabs(); setView(view); });
  } });
}
// Où miner : la fiche peut marquer le minerai « recherché » (même liste que RECHERCHÉS)
function whereSheet(id = null) {
  findSheet(id, { targets, onTarget: (n) => { const tg = targets(); setTargets(tg.includes(n) ? tg.filter((x) => x !== n) : [...tg, n]); } });
}
bus.on("ore-where", ({ id }) => whereSheet(id));
function targetSheet() {
  const TIERS =["legendary", "epic", "rare", "uncommon", "common"];
  sheet({
    title: "Minerais recherchés", ico: "star", size: "lg", cls: "ore-sheet",
    body: (el) => {
      const draw = () => {
        const tg = targets();
        el.innerHTML = `<p class="note">Touche ceux que tu cherches : quand le scan en trouve, Helm les met en avant et Iris te prévient.</p>` +
          TIERS.map((t) => `<h3 class="ore-tier" style="color:${TIER_COLOR[t]}">${TIER_FR[t]}</h3><div class="ore-grid">` +
            SIGNALS.filter((s) => s.tier === t).map((s) => `<button class="ore-b t-${t}${tg.includes(s.name) ? " on" : ""}" data-ore="${esc(s.name)}">${oreIcon(t, "2rem")}<span><b>${esc(oreName(s.name))}</b><small class="num">${s.sig.toLocaleString("fr-FR")} RS</small></span>${tg.includes(s.name) ? icon("star") : ""}</button>`).join("") + `</div>`).join("") +
          `<div class="ore-foot"><span>${tg.length ? `${tg.length} recherché${tg.length > 1 ? "s" : ""}` : "Aucun minerai recherché"}</span><button class="btn ghost ore-clear"${tg.length ? "" : " disabled"}>${icon("close")}<span>TOUT EFFACER</span></button></div>`;
      };
      draw();
      onTap(el, ".ore-b", (b) => { const n = b.dataset.ore, tg = targets(); setTargets(tg.includes(n) ? tg.filter((x) => x !== n) : [...tg, n]); draw(); });
      onTap(el, ".ore-clear", () => { setTargets([]); draw(); });
    },
  });
}

// ------------------------------------------------------------------ rendu
let ctxKey = "";
const inShip = inVeh;
const sysOn = (s) => { const p = store.frame && power(store.frame); return p && s.sys && p[s.sys] != null ? !!p[s.sys] : null; };
// RADADA : encadre les aides de ta liste encore allumées
function lowFlyHints() {
  const l = store.lowFly ? aCouper() : [];
  for (const k of keys[view] || []) {
    const want = l.includes(k.def.action) && /\b(on|veille)\b/.test(k.el.className);
    if ((k.el.dataset.lf === "1") !== want) k.el.dataset.lf = want ? "1" : "";
  }
}
function frame(f) {
  const ctx = currentContext(), now = performance.now(), st = f && f.actor && f.actor.state;
  // Le mode d'abord : assis dans un siège déjà en MINAGE ou SALVAGE, l'onglet caché doit exister avant de l'ouvrir
  const op = st && st.operator_mode ? st.operator_mode : "";
  if (op !== opMode) {
    // Mode changé au manche ou par Iris : la page suit tout de suite. Changé par ton appui sur un onglet : elle y est déjà.
    // Revenir de soi-même en COMBAT (SCM) n'est pas un choix : la page ne bouge pas
    if (opMode && op && now - tapAt > 3000) { store.bordManualAt = 0; ctxKey = ""; }
    const before = shownViews().length; opMode = op; syncOcr();
    if (shownViews().length !== before) buildTabs();
  }
  const autoOk = navAuto() !== "off" && now - (store.bordManualAt || -1e9) > 30000;
  if (ctx && ctx.key !== ctxKey) {
    const de = ctxKey; ctxKey = ctx.key;
    // Le train vient de sortir, ou le vaisseau de se lever : APPROCHE s'ouvre tout de suite, même si tu viens de toucher un onglet
    if (ctx.key === "approach" && ctx.train && view !== "approach" && navAuto() !== "off") return setView("approach");
    // Train rentré : APPROCHE rend la place, ouverte seule ou au doigt. Une autre page ne bouge pas
    if (de === "approach" && ctx.key !== "landed" && view === "approach" && ctx.view && navAuto() !== "off") return setView(ctx.view);
    if (ctx.view && ctx.view !== view && autoOk) return setView(ctx.view);
  }
  const v = veh(f);
  if (view !== "foot" && ecgOn) ecgOn = false;
  if (view === "foot") { setText(q(".v-ship"), v ? v.name || v.class_name : st ? "À pied" : ""); setText(q(".v-maker"), ""); return foot(f); }
  if (window.Hologram) window.Hologram.update(f || {});
  drawShip(f, v); drawHud(v); paintMm(f); paint(keys.main, f);
  fracture.setShip(v ? v.class_name || v.name : "");
  fracture.setTourelle(!!(f && f.turret) || /GUNNER$/.test((st && st.crew_role) || ""));
  if (keys[view]) { paint(keys[view], f); lowFlyHints(); }
  if (view === "approach") plein(v);
  const draw = { cruise, energy: drawPower, shields, combat: drawWeapons, salvage: drawWeapons, systems, quantum, approach }[view];
  if (draw) draw(f, v);
}

// PLEIN ET RÉPARATIONS : ce qu'il reste à faire, une fois posé
function plein(v) {
  const i = (v && v.flight && v.flight.instruments) || {}, reste = isLanded(v) ? [[EN ? "hull" : "coque", v.health], ["H2", i.hydrogen_fuel], ["QT", i.quantum_fuel]].filter(([, r]) => r != null && r < 0.995).map(([n, r]) => `${n} ${Math.floor(r * 100)} %`) : null;
  setHtml(q(".k-refuel .k-lbl"), `PLEIN ET RÉPARATIONS<small class="k-et">${!reste ? "UNE FOIS POSÉ" : reste.length ? esc(reste.join(" · ")) : "RIEN À FAIRE"}</small>`);
}

// VOL : l'essentiel du reste en quatre cases
const versOu = () => { const b = saut(); return b && b.vers ? b.vers + (b.doute ? " ?" : "") : "Point sans nom"; }; // sans route posée, l'arrivée que Helm a retrouvée
function cruise(f, v) {
  drawPower(f); drawWeapons(f);
  const qt = v && v.quantum_travel, s = qt ? qt.state.replace("QUANTUM_TRAVEL_STATE_", "") : "", dest = qt && qt.destination;
  setText(q(".vo-dest"), dest ? qt.destination.display_name : s === "TRAVELING" ? versOu() : "Aucune destination");
  setClass(q(".vo-dest"), "big vo-dest" + (dest || s === "TRAVELING" ? "" : " none"));
  setText(q(".vo-qst"), dest || s === "TRAVELING" ? (s === "IDLE" && qt.calibration_ratio > 0 && qt.calibration_ratio < 1 ? "CALIBRAGE" : QT_FR[s] || "") : "");
  setText(q(".vo-eta"), qt && qt.eta_seconds != null ? fmt.mmss(qt.eta_seconds) : "—");
  setBar(q(".pg-cruise .vo-c .bar"), dest ? qt.calibration_ratio : null);
  const st = f && f.actor && f.actor.state, c = st && st.tracked_contract && st.tracked_contract.details;
  const left = c && c.ends_at_unix_ms ? (c.ends_at_unix_ms - Date.now()) / 1000 : null;
  setText(q(".vo-ct"), c ? c.title : "Aucun contrat suivi");
  setClass(q(".vo-ct"), "big sm vo-ct" + (c ? "" : " none"));
  setText(q(".vo-obj"), c ? (c.current_objective ? c.current_objective.text : "") : "Suis-en un dans ton mobiGlas");
  setText(q(".vo-left"), left == null ? "" : left <= 0 ? "EXPIRÉ" : left < 600 ? fmt.mmss(left) : left < 3600 ? Math.round(left / 60) + " min" : fmt.hms(left));
  setClass(q(".vo-left"), "vo-left " + (left != null && left < 600 ? "bad" : "warn"));
  q(".vo-done").hidden = !c;
  if (c) setText(q(".vo-done b"), `${c.objectives_completed} / ${c.objectives_total}`);
}

// BOUCLIERS : seulement les faces que le jeu envoie (une bulle, deux moitiés ou quatre côtés)
function shields(f, v) {
  const { val, n, plus } = shieldFaces(v), box = q(".bo");
  setClass(box, "bo n" + (n === 1 || n === 2 ? n : 4));
  for (const k of FACES) {
    const b = q(".f-" + k);
    b.hidden = (n === 1 && k !== "front") || (n === 2 && (k === "left" || k === "right"));
    setText(b.querySelector(".n span"), n === 1 ? "BOUCLIER" : { front: "AVANT", left: "GAUCHE", right: "DROITE", back: "ARRIÈRE" }[k]);
    setText(b.querySelector(".n b"), pct(val[k]) + (plus.has(k) ? " et +" : ""));
    setBar(b.querySelector(".bar"), val[k], val[k] == null ? "" : { ok: "", warn: "warn", bad: "bad" }[lvl(val[k])]);
    b.classList.toggle("bad", val[k] != null && val[k] < 0.25);
    b.classList.toggle("nokey", !S(b.dataset.sm, ""));
  }
  drawPower(f);
}

// SYSTÈMES : les quatre que le jeu laisse commander, puis les autres en affichage seul
function systems(f, v) {
  const p = f && power(f), an = (v && v.annunciators) || {};
  root.querySelectorAll("[data-sy]").forEach((b) => {
    const [, , key, , ann] = SY4[+b.dataset.sy], st = AN_ST(an[ann]), off = p && p[key] === false;
    const [c, t] = !p ? ["na", "—"] : b.dataset.w ? ["wait", "PATIENTE…"] : off ? ["off", "DÉMARRER"] : st === "bad" ? ["bad", "PANNE"] : st === "warn" ? ["warn", "ALERTE"] : ["on", "EN LIGNE"];
    const keep = ["holding", "pressing", "sent", "refused"].filter((x) => b.classList.contains(x)).join(" ");
    setClass(b, `sy ${c}${keep ? " " + keep : ""}`);
    setText(b.querySelector("small"), t);
  });
  [...q(".sy6").children].forEach((d, i) => {
    const [l, key, ann] = SY6[i], st = AN_ST(an[ann]), on = !p ? null : key ? p[key] : st ? st !== "off" : null;
    const c = on == null ? "" : on === false ? "off" : st === "bad" ? "bad" : st === "warn" ? "warn" : "ok";
    setClass(d, c); setText(d.firstChild, l + (c === "bad" ? " · PANNE" : c === "warn" ? " · ALERTE" : ""));
  });
  const { portes, composants } = verrous();
  setText(q(".vl-pst"), composants ? "VERROUILLÉS" : "DÉVERROUILLÉS");
  setClass(q(".vl-pst"), "vl-pst " + (composants ? "ok" : "warn"));
  setText(q(".vl-dst"), portes == null ? "PAS D'ORDRE" : portes ? "VERROUILLÉ" : "LIBRE");
  setClass(q(".vl-dst"), "vl-dst " + (portes == null ? "" : portes ? "ok" : "warn"));
}

// QUANTUM
function quantum(f, v) {
  const qt = v && v.quantum_travel, s = qt ? qt.state.replace("QUANTUM_TRAVEL_STATE_", "") : "", ins = v && v.flight && v.flight.instruments;
  const dest = qt && qt.destination;
  setText(q(".qj-dest"), dest ? qt.destination.display_name : s === "TRAVELING" ? versOu() : "Aucune destination");
  setClass(q(".qj-dest"), "qj-dest" + (dest || s === "TRAVELING" ? "" : " none"));
  q(".view[data-view=quantum] .cx-k").classList.toggle("en-saut", s === "TRAVELING");
  setText(q(".qj-st"), s ? QT_FR[s] || s : v ? "PAS DE QUANTUM" : "—");
  setClass(q(".qj-st"), "qj-st " + (s === "TRAVELING" ? "acc" : s === "ALIGNING" || s === "COOLDOWN" ? "warn" : s === "IDLE" ? "ok" : ""));
  setText(q(".qj-eta"), qt && qt.eta_seconds != null ? fmt.mmss(qt.eta_seconds) : "—");
  setText(q(".qj-dist"), qt && qt.remaining_distance_m != null ? fmt.dist(qt.remaining_distance_m).replace(".", ",") : "—");
  setText(q(".qj-fuel"), ins && ins.quantum_fuel != null ? pct(coupe(ins.quantum_fuel)) : "—");
  root.querySelectorAll(".qj-b").forEach((b, i) => { const r = qt ? (i ? qt.calibration_ratio : qt.spool_ratio) : null; setBar(b.querySelector(".bar"), r); setText(b.lastElementChild, pct(r)); });
}

// APPROCHE : la scène, la hauteur, et ce qu'il reste à freiner (core/approche.js)
function approach(f, v) {
  const e = AP.calcule(v);
  setClass(q(".ap"), "ap " + e.niveau + (e.alt == null ? " vide" : ""));
  AP.vaisseau(q(".ap-sc"), v);
  AP.peins(q(".ap-sc"), e);
  setText(q(".ap-mot"), e.mot);
  setText(q(".ap-d"), e.alt == null ? "—" : e.alt < 100 ? d1(e.alt) : fmt.int(e.alt));
  setText(q(".ap-vs"), !e.la ? "—" : `${e.vs > 0.05 ? "+" : e.vs < -0.05 ? "−" : ""}${d1(Math.abs(e.vs))} m/s`);
  q(".ap-z u").style.left = Math.min(1, e.part / 2) * 100 + "%";
  setText(q(".ap-ct"), e.tc != null ? `${e.tc < 10 ? d1(e.tc) : fmt.n(e.tc)} s` : "—");
  setText(q(".ap-de"), !e.la || e.pose ? "—" : `${d1(e.der)} m/s`);
  const gear = AP.trainDit(v);
  setText(q(".ap-gear"), gear === "on" ? "TRAIN SORTI" : gear === "off" ? "TRAIN RENTRÉ" : "TRAIN —");
  setClass(q(".ap-gear"), "pill ap-gear " + (gear === "on" ? "ok" : gear === "off" && e.vs < -0.3 && e.alt != null && e.alt < 150 ? "bad" : ""));
  const p = v && v.annunciators && v.annunciators.prox;
  setText(q(".ap-prox"), "PROXIMITÉ " + (!p ? "—" : annActive(p) ? (/MAJOR/.test(p) ? "ALERTE" : "ATTENTION") : "OK"));
  setClass(q(".ap-prox"), "pill ap-prox " + (!p ? "" : annActive(p) ? (/MAJOR/.test(p) ? "bad" : "warn") : "ok"));
  peintApproche(e.alt, e.pose);
}
function peintApproche(alt = null, pose = isLanded(store.frame && veh(store.frame))) {
  const l = q(".ap-lente"), a = q(".ap-pose"), sous = trainRentre(), seul = sansAutoland(), garde = ["holding", "pressing", "sent", "refused", "tapped"], g = (el) => garde.filter((c) => el.classList.contains(c)).map((c) => " " + c).join("");
  setClass(l, "key ap-lente " + (sous ? "off nokey" : lenteOn() ? "on" : "off") + g(l));
  setText(q(".ap-seul"), seul ? "PAS SUR CE VAISSEAU" : pose ? "DÉJÀ POSÉ" : alt != null && alt > AUTOLAND_M ? `SOUS ${AUTOLAND_M} M` : "MAINTENIR");
  setClass(a, "key off guard-hold ap-pose" + (seul || pose || (alt != null && alt > AUTOLAND_M) ? " nokey" : "") + g(a));
}

// ------------------------------------------------------------------ à pied
// Échelles graduées des tuiles À PIED : [min, max, graduations, seuil bas, seuil haut]
const FT_SCALE = { oxygen: [0, 100, [0, 50, 100], 40, null], temp: [33, 41, [33, 35, 37, 39, 41], 35, 38.5], thirst: [0, 100, [0, 50, 100], 25, null], hunger: [0, 100, [0, 50, 100], 25, null],
  ext: [-60, 80, [-60, -20, 0, 40, 80], -20, 45], press: [0, 2, [0, 1, 2], 0.5, 1.6], grav: [0, 2, [0, 1, 2], null, 1.6], rad: [0, 20, [0, 5, 20], null, 5] };
function ftTile(k, val, txt) {
  const [mn, mx, ticks, lo, hi] = FT_SCALE[k];
  const box = q(".vt-" + k);
  setText(box.querySelector("b"), txt);
  const r = val == null ? null : Math.max(0, Math.min(1, (val - mn) / (mx - mn)));
  const lv = val == null ? "" : (lo != null && val < lo) || (hi != null && val > hi) ? "warn" : "";
  box.classList.toggle("warn", !!lv);
  box.querySelector(".sc-fill").style.width = r == null ? "0" : r * 100 + "%";
  box.querySelector(".sc-mk").style.left = r == null ? "-9rem" : r * 100 + "%";
  const tk = box.querySelector(".sc-ticks");
  if (!tk._init) { tk._init = 1; tk.innerHTML = ticks.map((x) => `<span style="left:${((x - mn) / (mx - mn)) * 100}%">${x}</span>`).join(""); }
}
const DRUG = ["Rien dans le sang", "Légère", "Intoxiqué", "OVERDOSE"];
// Électrocardiogramme : battement calculé ici au rythme donné par le jeu (il n'envoie que les bpm). Ondes P, QRS et T
// d'une dérivation II ; le QRS garde sa durée quand le cœur accélère, P et T se resserrent. Sans rythme : tracé plat.
const ECG = [[-0.17, 0.13, 0.022], [-0.028, -0.11, 0.008], [0, 1, 0.0105], [0.029, -0.24, 0.0095], [0.25, 0.27, 0.036], [0.3, 0.12, 0.03]]; // [décalage s, hauteur, largeur s] autour du pic R
let ecgOn = false, ecgX = 0, ecgT = 0, ecgLast = 0, ecgDrawn = 0, ecgBeat = null, ecgY = null;
const ecgWave = (dt, rr) => { const k = Math.min(1, Math.sqrt(rr / 0.85)); return ECG.reduce((s, [o, h, w], i) => { const x = i > 0 && i < 4 ? dt - o : (dt - o * k) / k; return s + h * Math.exp(-(x * x) / (2 * w * w)); }, 0); };
function ecgLoop(ts) {
  if (!ecgOn) return;
  requestAnimationFrame(ecgLoop);
  if (ts - ecgDrawn < 33) return; // 30 images/s suffisent au tracé (l'écran peut tourner à 144 Hz)
  ecgDrawn = ts;
  const cv = q(".ft-ecg"); if (!cv) return;
  const dt = Math.min(0.05, (ts - (ecgLast || ts)) / 1000); ecgLast = ts;
  const vit = store.frame && store.frame.actor && store.frame.actor.vitals, hr = (vit && vit.heart_rate) || 0;
  const W = cv.clientWidth, Hh = cv.clientHeight, dpr = window.devicePixelRatio || 1;
  if (!W || !Hh) return;
  const c = cv.getContext("2d");
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); ecgX = 0; ecgY = null; }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pxs = W / 5, sub = 1 / 400; // la largeur = 5 secondes ; 400 points par seconde pour ne pas rater le pic
  const x0 = ecgX, len = dt * pxs, gap = Math.max(10, W * 0.05);
  // Efface devant le tracé, avec le quadrillage du papier (0,2 s)
  const wipe = (a, b) => { c.clearRect(a, 0, b - a, Hh); c.fillStyle = "rgba(76,201,240,0.10)"; const g = pxs * 0.2; for (let x = Math.ceil(a / g) * g; x < b; x += g) c.fillRect(x, 0, 1, Hh); for (let y = Hh / 2 % g; y < Hh; y += g) c.fillRect(a, y, b - a, 1); };
  wipe(x0 + 1, Math.min(W, x0 + len + gap));
  c.strokeStyle = "#5fe0a8"; c.lineWidth = 1.6; c.lineJoin = "round"; c.beginPath();
  if (ecgY != null) c.moveTo(x0, ecgY);
  for (let t = sub; t <= dt; t += sub) {
    ecgT += sub;
    let v = 0;
    if (hr > 0) {
      const rr = 60 / Math.max(30, Math.min(220, hr));
      // Le cœur n'est pas un métronome : chaque battement varie un peu
      const next = (at) => { const r = rr * (0.97 + Math.random() * 0.06); return { prev: at, prr: ecgBeat ? ecgBeat.rr : r, at: at + r, rr: r, h: 0.94 + Math.random() * 0.12 }; };
      if (!ecgBeat || ecgBeat.at - ecgT > 3) ecgBeat = next(ecgT);
      if (ecgT > ecgBeat.at) ecgBeat = next(ecgBeat.at);
      v = ecgBeat.h * (ecgWave(ecgT - ecgBeat.prev, ecgBeat.prr) + ecgWave(ecgT - ecgBeat.at, ecgBeat.rr)) + 0.02 * Math.sin(ecgT * 1.6);
    } else ecgBeat = null;
    ecgX = x0 + t * pxs; ecgY = Hh * 0.68 - v * Hh * 0.56;
    c.lineTo(ecgX, ecgY);
  }
  c.stroke();
  if (ecgX >= W) { ecgX = 0; ecgY = null; }
}
function foot(f) {
  paint(keys.foot, f);
  if (!ecgOn && visible) { ecgOn = true; requestAnimationFrame(ecgLoop); }
  const a = f && f.actor, st = a && a.state, vit = a && a.vitals, env = a && a.environment;
  const loc = st && st.location;
  setHidden(q(".ft-arm"), !(loc && loc.armistice_zone));
  setHidden(q(".ft-cs"), !(st && st.crime_stat > 0));
  if (st) setText(q(".ft-cs"), "CS " + st.crime_stat);
  const gp = (k) => { const g = vit && vit[k]; return g && g.max > 0 ? (g.current / g.max) * 100 : null; };
  const hp = gp("health");
  const ring1 = ring(hp == null ? null : hp / 100, { value: hp == null ? "—" : Math.round(hp), unit: "", label: "SANTÉ", level: hp != null && hp < 30 ? "bad" : hp != null && hp < 60 ? "warn" : "ok" });
  setHtml(q(".ft-ring"), ring1);
  const hr = vit ? vit.heart_rate : null;
  setText(q(".ft-hr"), hr ? fmt.n(hr) : "—");
  setText(q(".ft-hrlbl"), hr == null ? "RYTHME CARDIAQUE" : hr > 120 ? "RYTHME · ÉLEVÉ" : hr < 55 ? "RYTHME · BAS" : "RYTHME · AU REPOS");
  for (const k of ["oxygen", "thirst", "hunger"]) { const x = gp(k); ftTile(k, x, x == null ? "—" : String(Math.round(x))); }
  // Quand il descend : dans combien de temps il sera vide, à ce rythme
  const vide = OXY.restant(); setText(q(".vt-oxygen small"), vide == null ? "%" : `% · VIDE DANS ${OXY.enTemps(vide)}`); setClass(q(".vt-oxygen small"), vide == null ? "" : "ft-vide");
  const bt = vit && vit.body_temperature ? vit.body_temperature.current : null;
  ftTile("temp", bt, bt == null ? "—" : fmt.dec(bt, 1));
  const ext = env ? env.external_temperature : null;
  ftTile("ext", ext, ext == null ? "—" : fmt.dec(ext, 1));
  ftTile("press", vit ? vit.pressure : null, vit ? fmt.dec(vit.pressure, 2) : "—");
  ftTile("grav", vit ? vit.gravity : null, vit ? fmt.dec(vit.gravity, 2) : "—");
  ftTile("rad", env ? env.ambient_radiation_rate : null, env ? fmt.dec(env.ambient_radiation_rate, 2) : "—");
  const br = env ? !!env.breathable_atmosphere : null;
  setText(q(".ft-breath"), br == null ? "—" : br ? "RESPIRABLE" : "NON RESPIRABLE");
  setClass(q(".ft-atm"), "tl tl-v ft-atm " + (br == null ? "" : br ? "ok" : "warn"));
  setText(q(".ft-breath-sub"), br == null ? "" : br ? "Casque facultatif" : "Garde ton casque");
  const arm = !!(loc && loc.armistice_zone);
  setText(q(".ft-zonew"), st ? (arm ? "ARMISTICE" : "OUVERTE") : "—");
  setClass(q(".ft-zone"), "tl tl-v ft-zone " + (st ? (arm ? "ok" : "warn") : ""));
  setText(q(".ft-zone-sub"), lieuDe(f));
  const dl = vit ? vit.intoxication_level || 0 : null;
  setText(q(".ft-drug"), dl == null ? "—" : DRUG[dl] || "?");
  setClass(q(".ft-drug"), "ft-drug " + (dl >= 2 ? "bad" : dl === 1 ? "warn" : ""));
  setText(q(".ft-uec"), st ? fmt.int(st.uec_balance) + " aUEC" : "—");
  setText(q(".ft-crime"), st ? String(st.crime_stat || 0) : "—");
}

export default {
  id: "bord",
  mount,
  setView,
  show({ view: v } = {}) { visible = true; if (v) setView(v); else syncOcr(); holo(); },
  hide() { visible = false; ecgOn = false; syncOcr(); holo(); },
  frame,
};
