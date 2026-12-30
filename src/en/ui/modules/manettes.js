// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// TOUCHES › MANETTES : chaque axe en direct, ce qu'il vaut une fois lâché, et la zone morte à régler dans le jeu.
// Le test a quatre étapes au temps compté : il finit toujours, même avec un axe qui bouge sans arrêt.
import { esc, setText } from "../core/util.js";
import { icon } from "../core/icons.js";
import { choose, toast } from "../core/ui.js";
import { S, setSetting } from "../core/store.js";
import * as A from "../core/axes.js";

export const AXE = { x: "X axis", y: "Y axis", z: "Z axis", rotx: "RX axis", roty: "RY axis", rotz: "RZ axis", slider1: "slider 1", slider2: "slider 2" };
let phase = "", depart = {}, fin = 0, essai = 0, suite = 0, dessine = () => {}; // phase : "", "repos", "lache", "pret", "main" ; essai : numéro du test en cours
const BUT = 5, REPOS = 5, LACHER = 45, INSTALLE = 10, MAIN = 8; // secondes de chaque étape
const DUREE = "a minute and a quarter";
const faits = (x) => Math.min(BUT, x.avis.n - (depart[x.cle] || 0));
const tousFaits = () => { const l = A.axes().filter((x) => x.vu && x.pilote && !x.avis.saute); return l.length > 0 && l.every((x) => faits(x) >= BUT); };

function verdict(x) {
  const v = x.avis;
  const dansLeJeu = `${A.auJeu(v.mort)}${x.origine ? " by default" : ""}`;
  if (!x.vu) return `<b class="mn-v">NOT SEEN</b><small>unplugged or not touched</small>`;
  if (v.etat === "fond") return `<b class="mn-v bad">AT MAX</b><small>not touching it? inverted axis</small>`;
  if (v.saute) return `<b class="mn-v bad">UNSTABLE</b><small>${v.etat === "libre" ? "not bound in the game" : v.zone > v.mort ? `needs ${A.auJeu(v.zone)}, the game has ${dansLeJeu}` : `covered by ${dansLeJeu}`}</small>`;
  if (v.etat === "libre") return `<b class="mn-v">NOT USED</b><small>nothing to set</small>`;
  if (v.etat === "levier") return `<b class="mn-v ok">LEVER</b><small>it stays where you put it</small>`;
  if (v.etat === "mesurer") return `<b class="mn-v">TO MEASURE</b><small>${v.n ? v.n + " measurement" + (v.n > 1 ? "s" : "") + " of 3" : "push and let go"}</small>`;
  if (v.etat === "ok") return `<b class="mn-v ok">NOTHING TO SET</b><small>it returns to center</small>`;
  if (v.etat === "regle") return `<b class="mn-v ok">ALREADY SET</b><small>${dansLeJeu} in the game, needs ${A.auJeu(v.zone)}</small>`;
  return `<b class="mn-v bad">SET ${A.auJeu(v.zone)}</b><small>in the game: ${dansLeJeu}</small>`;
}
function ligne(x) {
  const v = x.avis, z = Math.min(40, v.zone || v.mort || 0), n = faits(x);
  const rel = phase === "lache" ? `<span class="mn-pts" aria-label="${n} of ${BUT}">${Array.from({ length: BUT }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`
    : `<span class="mn-rel">${v.saute ? `<span>Jumps by <b>${A.pc(v.ampleur)}</b></span><span>by itself</span>` : `<span>Released <b>${v.n ? A.pc(v.repos) : "—"}</b></span><span>In hand <b>${v.main != null ? A.pc(v.main) : "—"}</b></span>`}</span>`;
  return `<div class="mn-row${/^(zone|fond)$/.test(v.etat) && x.vu ? " mal" : ""}${x.vu ? "" : " absent"}" data-axe="${esc(x.cle)}">
    <span class="mn-n"><b${x.roles.length ? "" : ` class="dim"`}>${esc(x.roles.length ? [...new Set(x.roles)].slice(0, 2).join(" · ") : "Not bound in the game")}</b><button class="mn-t" data-mtype="${esc(x.cle)}">${AXE[x.axe]} · <u>${esc(A.TYPES[x.type].replace(/ \(.*/, ""))}</u></button></span>
    <span class="mn-bar${x.bout ? " bout" : ""}"><em style="width:${z}%"></em><s></s><i></i></span><b class="mn-d num">—</b>
    ${rel}<span class="mn-a">${verdict(x)}</span></div>`;
}
// Étape 2 : la manette à pousser maintenant, en grand, et ce qu'il lui reste
const aPousser = (L) => L.find((x) => x.vu && x.pilote && !x.avis.saute && faits(x) < BUT);
function cible(L) {
  const x = aPousser(L); if (!x) return "";
  const reste = L.filter((y) => y.appareil === x.appareil && y.num === x.num && y.vu && y.pilote && !y.avis.saute && faits(y) < BUT);
  return `<span class="mn-cible"><b>${esc(x.appareil.toUpperCase())}</b><small>${esc([...new Set(reste.map((y) => y.roles[0]))].slice(0, 4).join(" · "))}</small></span>`;
}
// Ce qu'il y a à faire, en une phrase : l'étape du test, ou les réglages à reporter dans le jeu
function conseil(L) {
  const s = `<b class="num mn-s"></b>`;
  if (phase === "repos") return `${icon("history")}<p><b>1 of 4: don't touch any controller.</b> Helm is looking for an axis that moves by itself. ${s}</p>`;
  if (phase === "lache") return `${icon("refresh")}<p><b>2 of 4: push each axis all the way, then let go all at once.</b> Five times each, two seconds apart. The next step comes by itself. ${s}</p>${cible(L)}<button class="btn primary" data-mn="main"><span>NEXT</span>${icon("chevron")}</button>`;
  if (phase === "pret") return `${icon("people")}<p><b>3 of 4: put your hands on the controls as in flight</b>, then stop moving. Measuring starts in ${s}</p><button class="btn primary" data-mn="go"><span>READY</span></button>`;
  if (phase === "main") return `${icon("history")}<p><b>4 of 4: don't move.</b> Helm is measuring what your hands add without meaning to. ${s}</p>`;
  const fond = L.find((x) => x.vu && x.avis.etat === "fond");
  if (fond) return `${icon("alert")}<p><b>${esc(fond.roles[0])} is at max right now</b> (${esc(fond.appareil.toLowerCase())}, ${AXE[fond.axe]}). If you're not touching it, the axis is the wrong way round: the game thinks you're holding it all the time. Invert it in your controller's software, or remove it from the game's keybinds.</p>`;
  const saute = L.filter((x) => x.vu && x.avis.saute);
  if (saute.length) return `${icon("alert")}<p><b>${saute.length > 1 ? "Unstable axes" : "Unstable axis"}:</b> ${saute.map((x) => `${esc(x.appareil.toLowerCase())}, ${AXE[x.axe]}, jumps by ${A.pc(x.avis.ampleur)} by itself${x.avis.etat !== "libre" && x.avis.zone > x.avis.mort ? `. “${A.ligneJeu(x)}”${x.num ? ` for Joystick ${x.num}` : ""}: <b>${A.auJeu(x.avis.zone)}</b> covers it` : ""}`).join(" ; ")}. Clean it or recalibrate it. Until then, when you bind a key, the game may pick it up instead of the axis you're moving.</p>`;
  const mal = L.filter((x) => x.vu && x.avis.etat === "zone"), change = L.find((x) => x.avant.length && x.roles.some((r) => /Strafe|Tangage|Roulis|Lacet|Pitch|Roll|Yaw/.test(r)));
  if (mal.length) return `${icon("alert")}<p><b>To set in the game, Options then Controls:</b> ${mal.map((x) => `“${A.ligneJeu(x)}”${x.num ? ` for Joystick ${x.num}` : ""} (${esc(x.appareil.toLowerCase())}): <b>${A.auJeu(x.avis.zone)}</b>`).join(" ; ")}.${mal.some((x) => x.avis.gros) ? " Above 0.10, the deadzone hides a real fault: clean the stick first." : ""}${mal.filter((x) => x.avant.length).slice(0, 1).map((x) => ` Good to know: your “${esc(x.avant[0].profil)}” profile had ${esc(x.roles[0].toLowerCase())} on the ${AXE[x.avant[0].axe]}.`).join("")}</p>`;
  if (change) { const a = change.avant[0]; return `${icon("bubble")}<p><b>${esc(change.roles[0])}</b> is on the <b>${AXE[change.axe]}</b> in the game, while your “${esc(a.profil)}” profile had it on the <b>${AXE[a.axe]}</b>. If that's not on purpose, it may be what's drifting.</p>`; }
  if (L.length && L.every((x) => !x.vu)) return `${icon("bubble")}<p><b>Press a button on each stick</b> so that Helm sees them.</p>`;
  if (L.some((x) => x.vu && x.avis.etat === "mesurer")) return `${icon("bubble")}<p>Run the test: ${DUREE} at most, and Helm tells you which deadzone to set in the game. It changes nothing itself.</p>`;
  return `${icon("check")}<p><b>Your axes return to center properly.</b> If the ship still moves by itself, the cause is in the game, not in the controller.</p>`;
}
export function dessin() {
  const L = A.axes(), al = S("axes.alerte", true) !== false;
  if (!L.length) return `<div class="card empty-card">${icon("gauge")}<p>No controller seen. Plug it in, then move each axis: it shows up here.</p></div>`;
  let m = "";
  const lignes = L.map((x) => { const t = x.appareil + "|" + x.num, h = t === m ? "" : `<h4 class="mn-h">${esc(x.appareil)}<small>${x.num ? "Joystick " + x.num + " in the game" : "not in your game profile"}</small></h4>`; m = t; return h + ligne(x); }).join("");
  return `<div class="card mn-main"><div class="mn-top"><h3>Your axes, live</h3><span class="grow"></span>
      <button class="btn ghost" data-mn="alerte" aria-pressed="${al}">${icon(al ? "check" : "close")}<span>${al ? "WARN ME IN GAME" : "DON'T WARN ME"}</span></button>
      <button class="btn ghost" data-mn="effacer">${icon("refresh")}<span>DELETE</span></button>
      ${phase ? `<button class="btn" data-mn="stop"><span>STOP THE TEST</span></button>` : `<button class="btn primary" data-mn="test">${icon("play")}<span>RUN THE TEST</span></button>`}</div>
    <div class="mn-dit${!phase && L.some((x) => x.vu && (x.avis.saute || /^(zone|fond)$/.test(x.avis.etat))) ? " mal" : ""}">${conseil(L)}</div>
    <div class="mn-list scroll">${lignes}<p class="mn-note">An axis is missing? Move it and it shows up.</p></div></div>`;
}
// La liste suit l'axe que tu bouges, sauf si tu viens de la faire défiler toi-même
const avant = new Map();
let doigt = 0, suivi = "";
function suivre(root, d, r) {
  if (d.brut == null) return void avant.delete(d.cle);
  const a = avant.get(d.cle) ?? d.brut; avant.set(d.cle, a + (d.brut - a) * 0.15);
  if (Math.abs(d.brut - a) < 0.2 || suivi === d.cle || Date.now() - doigt < 4000) return;
  const l = root.querySelector(".mn-list"), b = r.getBoundingClientRect(), c = l.getBoundingClientRect();
  suivi = d.cle;
  if (b.top < c.top || b.bottom > c.bottom) l.scrollTop += b.top - c.top - c.height / 3;
}
// Dix fois par seconde : seulement les curseurs et les chiffres
export function vivant(root) {
  const l = root.querySelector(".mn-list");
  if (l && !l.dataset.suivi) { l.dataset.suivi = "1"; for (const n of ["pointerdown", "wheel"]) l.addEventListener(n, () => { doigt = Date.now(); suivi = ""; }, { passive: true }); }
  for (const d of A.direct()) {
    const r = root.querySelector(`[data-axe="${d.cle}"]`); if (!r) continue;
    suivre(root, d, r);
    const i = r.querySelector(".mn-bar i"); i.style.left = d.brut == null ? "50%" : (d.brut * 50 + 50).toFixed(2) + "%"; i.hidden = d.brut == null;
    setText(r.querySelector(".mn-d"), d.v == null ? "—" : (Math.abs(d.v) < 0.0005 ? "" : d.v < 0 ? "−" : "+") + A.pc(d.v));
  }
  if (phase === "lache" && tousFaits()) return installe(); // cinq fois chacun : inutile d'attendre la fin du temps
  const s = root.querySelector(".mn-s"); if (s) setText(s, Math.max(0, Math.ceil((fin - Date.now()) / 1000)) + " s");
}
// Test fini, arrêté, ou écran quitté : les alertes de dérive reprennent. Une mesure encore en route ne compte plus.
export function arrete() { clearTimeout(suite); if (!phase) return; phase = ""; essai++; A.enTest(false); }
// Une étape au temps compté, puis la suivante sans rien toucher
function etape(p, secondes, apres) { const n = essai; phase = p; fin = Date.now() + secondes * 1000; clearTimeout(suite); if (apres) suite = setTimeout(() => { if (n === essai && phase === p) apres(); }, secondes * 1000); dessine(); }
async function mainPosee() {
  const n = essai; etape("main", MAIN + 1); await A.mesurerMain(MAIN);
  if (n !== essai) return;
  arrete(); toast("Test finished", "ok"); dessine();
}
const installe = () => etape("pret", INSTALLE, mainPosee);
async function repos() {
  const n = ++essai; etape("repos", REPOS + 1); await A.mesurerRepos(REPOS);
  if (n === essai) etape("lache", LACHER, installe);
}
export async function agir(quoi, redessine) {
  dessine = redessine;
  if (quoi === "alerte") { await setSetting("axes.alerte", S("axes.alerte", true) === false); return redessine(); }
  if (quoi === "effacer") { A.effacer(); toast("Measurements deleted", "ok"); return redessine(); }
  if (quoi === "stop") { arrete(); return redessine(); }
  if (quoi === "test") { if (!A.axes().some((x) => x.vu)) return toast("Press a button on your sticks first", "warn"); A.effacer(); A.enTest(true); depart = {}; return repos(); }
  if (quoi === "main") return installe();
  if (quoi === "go") return mainPosee();
}
export async function type(cle) {
  const x = A.axes().find((y) => y.cle === cle); if (!x) return;
  const v = await choose({ title: `${x.appareil}, ${AXE[x.axe]}: what is it?`, ico: "gauge", value: x.type, items: Object.entries(A.TYPES).map(([id, l]) => ({ id, label: l[0].toUpperCase() + l.slice(1), icon: "gauge" })) });
  if (v) A.choisirType(cle, v);
}
