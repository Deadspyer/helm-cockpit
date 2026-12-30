// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Carte FRACTURE de l'écran MINAGE : ton équipement peut-il casser ce rocher, et à quelle puissance viser ?
// Le rocher : masse, résistance et instabilité lues sur le panneau SCAN RESULTS du jeu (capture d'écran locale +
// OCR de Windows, la zone se règle au doigt) ou tapées au pavé. L'équipement (têtes, modules) se règle une fois
// par vaisseau : le jeu ne dit pas ce qui est monté. Rien n'est envoyé au jeu : c'est un affichage.
import { esc, setText, setHtml, mem, bus } from "../core/util.js";
import { icon } from "../core/icons.js";
import { tap, onTap } from "../core/touch.js";
import { sheet, numpad, choose, segmented } from "../core/ui.js";
import { zoneCal } from "../core/zone.js";
import { SHIPS, shipOf, shipFromName, headsFor, cleanFit, headOf, modOf, verdict, instability, fx, BONUS, total, lourd, signe } from "../core/fracture-calc.js";
import { MODULES, GADGETS, EQUIP_VERSION } from "../data/minage-equip.js";
import * as ROCHER from "./rocher.js";

let card = null, opts = {};
let gameShip = "", gad = "", read = { state: "" };
let rock = mem.get("minage.rock", null);
const nombre = (v) => (Number.isFinite(v) ? v : null); // null : pas lu
if (!rock || !Number.isFinite(rock.mass)) rock = { mass: 0, res: 0, inst: 0, src: "" };
rock = { ...rock, res: nombre(rock.res), inst: nombre(rock.inst) };
const q = (s) => card.querySelector(s);
const int = (n) => Math.round(n).toLocaleString("fr-FR");
const shipId = () => gameShip || mem.get("minage.ship", "prospector");
const ship = () => shipOf(shipId());
const fitsOf = (s = ship()) => cleanFit(s, (mem.get("minage.fits", {}) || {})[s.id]);
const seatsOn = (s = ship()) => { const on = ((mem.get("minage.on", {}) || {})[s.id] || s.seats.map((_, i) => i)).filter((i) => i < s.seats.length); return on.length ? on : [0]; };
const saveRock = () => mem.set("minage.rock", rock);
// Dès que le laser touche, le jeu affiche la résistance et l'instabilité déjà changées par la tête et ses modules. Le calcul part
// toujours du rocher nu (rock.res, rock.inst) ; rock.vu garde les nombres tels que le jeu les montrait, laser dessus.
let tourelle = false;
const parLaser = () => { const s = ship(), on = seatsOn(s), t = total(fitsOf(s).filter((_, i) => on.includes(i))); return { res: t.res || 1, inst: t.inst || 1 }; };
function nu(vu) { const b = parLaser(); return { res: vu.res == null ? null : Math.min(100, Math.round((vu.res / b.res) * 10) / 10), inst: vu.inst == null ? null : Math.round((vu.inst / b.inst) * 100) / 100 }; }
// Tapée en tourelle, une valeur est celle qu'on lit en tirant ; aux commandes, celle du scan. Ton choix passe avant
const placeLaser = () => ship().id + (tourelle ? ".tourelle" : "");
const laserDessus = () => { const m = mem.get("minage.laser", {}) || {}, k = placeLaser(); return k in m ? !!m[k] : tourelle; };
function mets(vu, laser) { rock = { ...rock, ...(laser ? nu(vu) : vu), laser, vu: laser ? { res: vu.res, inst: vu.inst } : null }; }
const vus = () => (rock.laser && rock.vu ? rock.vu : { res: rock.res, inst: rock.inst });
export function setTourelle(on) { if (on !== tourelle) { tourelle = on; if (card) draw(); } }

const sign = (v) => (v > 0 ? "+" : "−") + String(Math.abs(v)).replace(".", ",");
const GAD_SHORT = { res: "RÉSIST.", inst: "INSTAB.", win: "FENÊTRE", rate: "CHARGE" };
const gadShort = (g) => { const k = ["res", "inst", "win", "rate"].find((x) => g[x]); return k ? `${GAD_SHORT[k]} ${sign(g[k])}` : ""; };

export function html() {
  return `<div class="mn-brk"><div class="bk-h"><span class="pill bk-ship"></span><div class="bk-lu"><b class="bk-roc"></b><div class="bk-read"></div></div><button class="bk-min">${icon("history")}<span>MINUTEUR</span></button><button class="bk-zone">${icon("target")}<span>ZONE</span></button></div>
    <div class="bk-grid">
      <div class="bk-vals">${[["mass", "MASSE"], ["res", "RÉSISTANCE"], ["inst", "INSTABILITÉ"]].map(([k, l]) => `<button class="bk-v" data-v="${k}"><span>${l}</span><b class="num">—</b></button>`).join("")}<button class="bk-las"></button></div>
      <div class="bk-ans idle"><div class="bk-top"><b class="bk-big"></b><span class="bk-aim num"></span></div><div class="bk-sub"></div><div class="bk-gauge"><i class="dead"></i><i class="zone"></i><i class="mark"></i></div></div>
      <div class="bk-calc">${[["need", "PUISSANCE NÉCESSAIRE"], ["power", "PUISSANCE DISPONIBLE"], ["res", "RÉSISTANCE RÉELLE"]].map(([k, l]) => `<div class="bk-c" data-c="${k}"><span>${l}</span><b class="num">—</b></div>`).join("")}</div>
      <div class="bk-bt"><button class="bk-gadb">${icon("target")}<span>GADGET</span><small></small></button><button class="bk-equip">${icon("cog")}<span>LOADOUT</span><small></small></button><button class="bk-tet">${icon("laser")}<span>TÊTES</span><small></small></button><button class="bk-quoi" title="Ce qu'il faut pour ce rocher"><b>?</b></button></div>
      <div class="bk-gads" hidden></div></div></div>`;
}

// Verdict en deux mots, pour un bouton
const short = (v) => (v.c === "idle" ? "—" : v.big === "CASSABLE" || v.big === "LIMITE" ? Math.round(v.aim) + " %" : v.big === "UN LASER SUFFIT" ? "1 SUFFIT" : v.big);
// Les n têtes qui s'en sortent le mieux sur ce rocher (elles n'ont pas toutes le même équipement)
const RANK = { ok: 0, warn: 1, bad: 2, idle: 3 };
function bestHeads(s, fits, n) {
  const all = s.seats.map((_, i) => i), sets = all.reduce((a, i) => a.concat(a.map((x) => [...x, i])), [[]]).filter((x) => x.length === n);
  return sets.map((on) => ({ on, v: verdict(s, rock, fits, on, gad) })).sort((a, b) => RANK[a.v.c] - RANK[b.v.c] || (a.v.pct || 0) - (b.v.pct || 0))[0];
}

export function mount(el, o = {}) {
  card = el; opts = o;
  if (o.demo && !(rock.mass > 0)) rock = { mass: 5400, res: 25, inst: 160, src: "demo" };
  onTap(q(".bk-vals"), "[data-v]", (b) => enter(b.dataset.v));
  onTap(q(".bk-gads"), "button", (b) => { if (b.dataset.g == null) return gadgets(false); gad = b.dataset.g; draw(); });
  tap(q(".bk-gadb"), () => gadgets(q(".bk-gads").hidden));
  tap(q(".bk-equip"), equipSheet);
  tap(q(".bk-quoi"), () => ROCHER.ouvre());
  // MOLE : combien de têtes tirent ? Les mieux équipées d'abord
  tap(q(".bk-tet"), () => { const s = ship(), n = (seatsOn(s).length % s.seats.length) + 1; mem.set("minage.on", { ...(mem.get("minage.on", {}) || {}), [s.id]: rock.mass ? bestHeads(s, fitsOf(s), n).on : s.seats.map((_, i) => i).slice(0, n) }); draw(); });
  tap(q(".bk-las"), () => { const v = vus(), l = !(rock.mass ? !!rock.laser : laserDessus()); mem.set("minage.laser", { ...(mem.get("minage.laser", {}) || {}), [placeLaser()]: l }); if (rock.mass) { mets({ res: v.res, inst: v.inst }, l); saveRock(); } draw(); });
  tap(q(".bk-zone"), () => zoneCal({ kind: "rock" }));
  bus.on("minage:equip", draw); // tête ou module changé dans HANGAR
  draw();
}

// Fenêtre des gadgets, sous le verdict : on compare en gardant le résultat sous les yeux
function gadgets(on) { q(".bk-gads").hidden = !on; draw(); }
// Nom du rocher, d'après la signature lue en SCAN
export function setRock(name) { if (card) setText(q(".bk-roc"), name); }

// Vaisseau du jeu (télémétrie) : un vaisseau de minage reconnu prend la main sur ton dernier choix
export function setShip(name) {
  const id = shipFromName(name);
  if (id === gameShip) return;
  gameShip = id;
  if (id) mem.set("minage.ship", id);
  if (card) draw();
}

// Rocher lu à l'écran (r.res, r.inst : null si pas lus). Une autre masse : un autre rocher, tout l'ancien s'efface.
// Même rocher : la première lecture est celle du scan, avant le tir. Ce qui manquait se remplit, une valeur sûre (r.sur) remplace une
// lecture fausse, mais pas un nombre que le laser a changé, ni un nombre tapé à la main (rock.tape).
const presque = (a, b, e) => Math.abs(a - b) <= e;
// Une masse tapée pour corriger celle de l'écran (rock.lu) : le même nombre, à un ou deux chiffres près
function retouche(a, b) { const x = String(a), y = String(b); return x.length === y.length ? [...x].filter((c, i) => c !== y[i]).length < 3 : Math.min(a, b) > 9 && (x.startsWith(y) || y.startsWith(x)); }
export function fromScreen(r) {
  read = r || { state: "" };
  if (!r || r.state !== "value" || !(r.mass > 0)) { if (card) drawRead(); return; }
  const tape = rock.tape || {}, sur = r.sur || {}, lue = tape.mass ? rock.lu : rock.mass, sansRes = !(rock.mass > 0) || rock.res == null;
  if (r.mass !== rock.mass && !(lue > 0 && (r.mass === lue || r.avant === lue))) {
    rock = { mass: r.mass, res: nombre(r.res), inst: nombre(r.inst), src: "ecran", lu: r.mass, laser: false, vu: null };
    gad = "";
  } else {
    const b = parLaser(), vu = vus(), n = { res: vu.res, inst: vu.inst }, dessous = !rock.laser && r.res != null && vu.res != null && r.res !== vu.res;
    const avant = dessous && !tape.res && presque(r.res * b.res, vu.res, 1.5), dessus = dessous && !avant && presque(vu.res * b.res, r.res, 1.5); // laser déjà là à la première lecture, ou arrivé depuis
    if (r.res != null && !tape.res && (vu.res == null || avant || (sur.res && !dessus))) n.res = r.res;
    if (r.inst != null && !tape.inst && !(dessus && vu.inst != null)) {
      const parLui = !rock.laser && vu.inst != null && presque(vu.inst * b.inst, r.inst, Math.max(0.05, r.inst * 0.01));
      if (vu.inst == null) n.inst = dessus ? Math.round((r.inst / b.inst) * 100) / 100 : r.inst;
      else if (avant || (sur.inst && !parLui)) n.inst = r.inst;
    }
    const change = n.res !== vu.res || n.inst !== vu.inst;
    rock = { ...rock, lu: r.mass, mass: tape.mass ? rock.mass : r.mass };
    if (change) mets(n, !!rock.laser);
  }
  saveRock(); draw();
  if (sansRes && rock.res != null) announce();
}

async function enter(k) {
  const L = { mass: ["Masse du rocher", "kg", 9999999, 0], res: ["Résistance du rocher", "%", 100, 0], inst: ["Instabilité du rocher", "", 99999, 2] }[k];
  const laser = rock.mass && rock.laser != null ? !!rock.laser : laserDessus(), avant = { mass: rock.mass, ...vus() };
  const r = await numpad({ title: L[0], value: avant[k] ? String(avant[k]) : "", max: L[2], decimals: L[3], ico: "mining", hint: k === "mass" ? "Panneau SCAN RESULTS du jeu" : laser ? "Le nombre affiché quand ton laser touche le rocher" : "Le nombre du scan, avant de tirer", okLabel: "Valider" });
  if (!r) return;
  const v = r.value;
  if (k === "mass" && v !== rock.mass) gad = "";
  // Un nombre tapé reste, quoi que l'écran en dise, jusqu'au prochain rocher
  const tape = { ...(rock.tape || {}), [k]: true };
  if (k === "mass") rock = retouche(v, rock.lu || rock.mass) ? { ...rock, mass: v, src: "main", tape } : { ...rock, mass: v, src: "main", lu: 0, tape: {} };
  else { rock = { ...rock, src: "main", tape }; mets({ ...vus(), [k]: v }, laser); }
  saveRock(); draw();
}

function announce() {
  if (!opts.speak || !(opts.voice && opts.voice())) return;
  const v = verdict(ship(), rock, fitsOf(), seatsOn(), gad);
  const t = v.big === "CASSABLE" ? `Cassable : vise ${Math.round(v.aim)} pour cent.` : v.big === "LIMITE" ? `Limite : ${Math.ceil(v.aim)} pour cent, sans marge.`
    : v.big === "UN LASER SUFFIT" ? "Un seul laser suffit." : v.big === "TROP FORT" ? rock.mass < 1000 ? "Petit rocher : essaie d'abord en extraction." : "Trop fort même au minimum : par petites touches."
    : v.c === "bad" && (v.tips || []).some((t) => t.kind === "actives") ? `Trop dur. ${v.tips.find((t) => t.kind === "actives").text.replace(/ ?: .*/, "")}, ça passe.`
    : v.gadgetTip ? `Trop dur. Avec un ${v.gadgetTip}, ça passe.` : v.c === "bad" ? "Trop dur pour ce loadout." : "";
  if (t) opts.speak(t);
}

function drawRead() {
  const a = opts.auto ? opts.auto() : { on: false };
  const t = !a.auto || !a.on ? ""
    : read.state === "nozone" ? "Touche ZONE" : read.state === "error" ? "Lecture ratée"
    : read.vide >= 6 ? "Pas de panneau" : read.state === "value" || (read.lu && read.lu.mass) ? (!rock.mass ? "Lecture…" : rock.res == null ? "Résistance illisible" : "Lu à l'écran")
    : read.lu && read.lu.res ? "Masse illisible" : "Lecture…";
  setText(q(".bk-read"), t);
  q(".bk-read").className = "bk-read " + (!a.auto || !a.on ? "" : read.state === "nozone" || read.state === "error" || / (?:illisible|unreadable)$/.test(t) ? "warn" : t === "Lu à l'écran" ? "ok" : "acc");
}

export function draw() {
  if (!card) return;
  if (rock.laser && rock.vu) Object.assign(rock, nu(rock.vu)); // têtes ou modules changés depuis
  const s = ship(), fits = fitsOf(s), on = seatsOn(s), v = verdict(s, rock, fits, on, gad), vu = vus(), las = rock.mass && rock.laser != null ? !!rock.laser : laserDessus();
  setText(q(".bk-ship"), s.name);
  setText(q(".bk-las"), las ? "LASER DESSUS" : "SANS LASER");
  q(".bk-las").classList.toggle("on", las);
  q(".bk-ship").className = "pill bk-ship" + (gameShip ? " ok" : "");
  q(".bk-ship").title = gameShip ? "Vaisseau du jeu" : "Pas en vaisseau de minage : ton dernier choix";
  const vals = { mass: rock.mass ? int(rock.mass) : "—", res: rock.mass && vu.res != null ? String(vu.res).replace(".", ",") : "—", inst: rock.mass && vu.inst ? String(Math.round(vu.inst * 10) / 10).replace(".", ",") : "—" };
  card.querySelectorAll(".bk-v").forEach((b) => setText(b.querySelector("b"), vals[b.dataset.v]));
  const ins = instability(rock, fits, on, gad);
  q('.bk-v[data-v="inst"]').classList.toggle("warn", ins != null && ins > 400);
  drawRead();
  // Verdict
  const ans = q(".bk-ans");
  ans.className = "bk-ans " + v.c;
  setText(q(".bk-big"), v.big);
  setText(q(".bk-aim"), v.aim != null ? Math.round(v.aim) + " %" : v.c === "bad" && isFinite(v.pct) ? (v.pct > 999 ? "> 999 %" : Math.round(v.pct) + " %") : "");
  // Pas cassable : d'abord ton module actif (déjà monté), sinon le gadget qui le permettrait ; gadget posé : ce qu'il change
  const mod = v.c === "bad" && (v.tips || []).find((t) => t.kind === "actives");
  const tip = v.c === "bad" && (v.tips || []).find((t) => t.kind === "gadget");
  // Chaque tête ajoute sa résistance : il arrive que moins de têtes fassent mieux
  const moins = v.c === "bad" && on.length > 1 ? on.map((_, i) => i + 1).slice(0, -1).map((n) => bestHeads(s, fits, n)).find((b) => b.v.big === "CASSABLE" || b.v.big === "LIMITE") : null;
  const max = v.c === "bad" ? Math.floor((lourd(total(fits.filter((_, i) => on.includes(i)), gad), rock.res) * 0.85) / 100) * 100 : 0;
  // Une seule ligne, sans répéter les nombres déjà affichés à côté
  const calm = ins != null && ins > 400 && !/BoreMax|Stalwart|Waveshift/.test(gad);
  const sub = !rock.mass ? "Scanne un rocher, ou touche MASSE"
    : mod ? mod.text.replace(/ ?: (\d+ ?%)$/, " : cassable à $1")
    : moins ? `Mieux avec ${moins.on.length === 1 ? "une seule tête" : moins.on.length + " têtes"} : ${Math.round(moins.v.aim)} %`
    : tip ? `Avec un ${tip.gadget} : cassable à ${Math.round(tip.pct)} %`
    : calm && v.c !== "bad" ? "Très instable : un BoreMax le calme"
    : v.c === "idle" ? v.sub
    : gad && v.c !== "bad" ? `Sans ${gad} : ${short(verdict(s, rock, fits, on, "")).toLowerCase()}`
    : v.big === "CASSABLE" ? (on.length > 1 ? "Sur chaque laser, en même temps" : "Puissance à viser")
    : v.big === "LIMITE" ? "Peu de marge : monte doucement"
    : v.big === "TROP FORT" ? (rock.mass < 1000 ? "Petit : essaie d'abord EXTRAIRE" : `Petites touches, ou recule à ${v.s.lasers[0].h.opt} m`)
    : v.c === "bad" && !(v.tips || []).length && max > 0 ? `Cherche moins de ${int(max)} kg à ${Math.round(rock.res)} %` : v.sub;
  setText(q(".bk-sub"), sub);
  q(".bk-sub").classList.toggle("adv", !!(mod || moins || tip));
  const pct = v.aim != null ? v.aim : v.pct;
  const mn = v.min != null ? v.min : 0;
  Object.assign(q(".bk-gauge .dead").style, { width: mn + "%" });
  const show = rock.mass && pct != null && isFinite(pct);
  Object.assign(q(".bk-gauge .mark").style, { display: show ? "" : "none", left: Math.min(100, pct || 0) + "%" });
  Object.assign(q(".bk-gauge .zone").style, { display: show && v.c !== "bad" ? "" : "none", left: Math.min(100, pct || 0) + "%", width: Math.max(1.5, Math.min(100, (pct || 0) + 8) - Math.min(100, pct || 0)) + "%" });
  // Le calcul : puissance que le rocher demande, puissance des lasers qui tirent, résistance après équipement
  const sv = rock.mass ? v.s : null, enough = sv && sv.need <= sv.power;
  const calc = sv ? { need: isFinite(sv.need) ? int(sv.need) : "∞", power: int(sv.power), res: Math.round(sv.rEff * 100) + " %" } : {};
  card.querySelectorAll(".bk-c").forEach((el) => { setText(el.querySelector("b"), calc[el.dataset.c] || "—"); el.className = "bk-c" + (sv && el.dataset.c === "power" ? (enough ? " ok" : " bad") : ""); });
  // Boutons : le gadget posé (ou celui qui rendrait le rocher cassable), les têtes qui tirent
  const gb = q(".bk-gadb");
  gb.classList.toggle("tip", !!v.gadgetTip);
  setText(gb.lastElementChild, v.gadgetTip ? "essaie " + v.gadgetTip : gad || "aucun");
  setText(q(".bk-equip").lastElementChild, new Set(fits.map((f) => f.head)).size > 1 ? "têtes variées" : fits[0].head);
  const seul = s.seats.length < 2;
  q(".bk-tet").hidden = seul; q(".bk-bt").classList.toggle("seul", seul);
  if (!seul) setText(q(".bk-tet").lastElementChild, `${on.length} ${on.length > 1 ? "qui tirent" : "qui tire"}`);
  q(".bk-quoi").classList.toggle("tip", v.c === "bad");
  if (q(".bk-gads").hidden) return;
  // Gadgets : le verdict de chacun est écrit sur son bouton, celui qui rendrait le rocher cassable est mis en avant
  const g1 = (id, name, sub) => { const gv = rock.mass ? verdict(s, rock, fits, on, id) : null; return `<button class="bk-gd${id === gad ? " on" : ""}${id && id === v.gadgetTip ? " tip" : ""}" data-g="${esc(id)}"><b>${esc(name)}</b><small>${sub}</small>${gv ? `<em class="num ${gv.c}">${short(gv)}</em>` : ""}</button>`; };
  const gh = g1("", "AUCUN", "sans gadget") + GADGETS.map((g) => g1(g.id, g.id.toUpperCase(), gadShort(g))).join("") + `<button class="bk-gx">FERMER</button>`;
  setHtml(q(".bk-gads"), gh);
}

// ------------------------------------------------------------------ équipement, réglé une fois par vaisseau
function equipSheet() {
  let sel = ship().id;
  const s = sheet({
    title: "Loadout de minage", ico: "mining", size: "lg", cls: "bk-sheet",
    onClose: () => draw(),
    body: (el) => {
      el.innerHTML = `<div class="bk-sh-top"><div class="bk-sh-ships"></div><span class="bk-sh-note"></span></div><div class="bk-heads"></div><div class="bk-sh-seats"></div><div class="bk-sh-tot hq-fx"></div>
        <p class="note">Valeurs du jeu ${EQUIP_VERSION}</p>`;
      const draw2 = () => {
        const sh = shipOf(sel), f = cleanFit(sh, (mem.get("minage.fits", {}) || {})[sh.id]);
        setText(el.querySelector(".bk-sh-note"), gameShip ? `Dans le jeu : ${shipOf(gameShip).name}` : "");
        // MOLE : 1, 2 ou 3 têtes tenues, avec le verdict de chaque cas ; toucher le nom d'une tête l'éteint ou la rallume
        const multi = sh.seats.length > 1, on = seatsOn(sh);
        el.querySelector(".bk-heads").innerHTML = !multi ? "" : sh.seats.map((_, i) => { const n = i + 1, b = rock.mass ? bestHeads(sh, f, n) : null; return `<button class="bk-hd ${b ? b.v.c : ""}${on.length === n ? " on" : ""}" data-n="${n}"><span>${n} TÊTE${n > 1 ? "S" : ""}</span><b class="num">${b ? short(b.v) : "—"}</b></button>`; }).join("");
        el.querySelector(".bk-sh-seats").innerHTML = f.map((x, i) => {
          const h = headOf(x.head), fixed = headsFor(sh).length < 2;
          return `<div class="bk-sh-seat">${multi ? `<button class="bk-sh-on${on.includes(i) ? " on" : ""}" data-on="${i}"><b>${sh.seats[i]}</b><small>${on.includes(i) ? "EN SERVICE" : "ÉTEINTE"}</small></button>` : ""}
            <button class="bk-sh-head${fixed ? " fixed" : ""}" data-seat="${i}" data-slot="-1"${fixed ? " disabled" : ""}><b>${esc(h.id)}</b><small>${int(h.power)} · min ${h.min} %${h.res ? " · résist. " + sign(h.res) + " %" : ""}</small></button>
            ${x.mods.map((m, j) => { const md = modOf(m); return `<button class="bk-sh-mod${md ? "" : " empty"}" data-seat="${i}" data-slot="${j}"><b>${md ? esc(md.id) : "MODULE " + (j + 1)}</b><small>${md ? (md.active ? "Actif · " : "") + esc(fx(md, 2)) : "vide"}</small></button>`; }).join("")}
            ${h.slots ? "" : `<span class="dim bk-sh-none">Pas d'emplacement de module</span>`}</div>`;
        }).join("");
        const t = total(f.filter((_, i) => on.includes(i)), gad);
        el.querySelector(".bk-sh-tot").innerHTML = `<span>Fracturation <b class="num">${int(t.power)}</b></span><span>Extraction <b class="num">${int(t.extr)}</b></span>`
          + BONUS.filter(([k]) => Math.abs(t[k] - 1) > 5e-4).map(([k, n, s]) => `<span class="${(t[k] - 1) * s > 0 ? "ok" : "bad"}">${n} <b class="num">${signe((t[k] - 1) * 100)}</b></span>`).join("") + (gad ? `<span>avec ${esc(gad)}</span>` : "");
      };
      segmented(el.querySelector(".bk-sh-ships"), SHIPS.map((x) => ({ id: x.id, label: x.name })), sel, (v) => { sel = v; if (!gameShip) mem.set("minage.ship", v); draw2(); });
      const setOn = (sh, list) => { mem.set("minage.on", { ...(mem.get("minage.on", {}) || {}), [sh.id]: list }); draw2(); draw(); };
      onTap(el.querySelector(".bk-heads"), "[data-n]", (b) => { const sh = shipOf(sel); setOn(sh, bestHeads(sh, fitsOf(sh), +b.dataset.n).on); });
      onTap(el.querySelector(".bk-sh-seats"), "[data-on]", (b) => {
        const sh = shipOf(sel), i = +b.dataset.on, on = new Set(seatsOn(sh));
        if (on.has(i)) { if (on.size > 1) on.delete(i); } else on.add(i);
        setOn(sh, [...on].sort());
      });
      onTap(el.querySelector(".bk-sh-seats"), "[data-slot]", async (b) => {
        const sh = shipOf(sel), all = { ...(mem.get("minage.fits", {}) || {}) }, f = cleanFit(sh, all[sh.id]);
        const i = +b.dataset.seat, j = +b.dataset.slot;
        if (j < 0) {
          const r = await choose({ title: `Tête de minage${sh.seats[i] ? " · " + sh.seats[i] : ""}`, value: f[i].head, ico: "laser",
            items: headsFor(sh).map((h) => ({ id: h.id, label: h.id, sub: `Fracturation ${int(h.power)} · min ${h.min} % · ${h.slots} module${h.slots > 1 ? "s" : ""} · ${fx(h, 3)}` })) });
          if (r == null) return;
          f[i] = { head: r, mods: f[i].mods };
        } else {
          const r = await choose({ title: `Module ${j + 1}${sh.seats[i] ? " · " + sh.seats[i] : ""}`, value: f[i].mods[j] || "_", ico: "layers",
            items: [{ id: "_", label: "Vide", sub: "Aucun module" }, ...MODULES.map((m) => ({ id: m.id, label: m.id + (m.active ? " (actif)" : ""), sub: fx(m) + (m.active ? ` · ${m.uses} × ${m.secs} s` : "") }))] });
          if (r == null) return;
          f[i].mods[j] = r === "_" ? "" : r;
        }
        all[sh.id] = cleanFit(sh, f);
        mem.set("minage.fits", all);
        draw2();
      });
      draw2();
    },
  });
  return s;
}
