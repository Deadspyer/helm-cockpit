// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// TOUCHES › MANETTES : chaque axe en direct, ce qu'il vaut une fois lâché, et la zone morte à régler dans le jeu.
// Le test a quatre étapes au temps compté : il finit toujours, même avec un axe qui bouge sans arrêt.
import { esc, setText } from "../core/util.js";
import { icon } from "../core/icons.js";
import { choose, toast } from "../core/ui.js";
import { S, setSetting } from "../core/store.js";
import * as A from "../core/axes.js";

export const AXE = { x: "axe X", y: "axe Y", z: "axe Z", rotx: "axe RX", roty: "axe RY", rotz: "axe RZ", slider1: "curseur 1", slider2: "curseur 2" };
let phase = "", depart = {}, fin = 0, essai = 0, suite = 0, dessine = () => {}; // phase : "", "repos", "lache", "pret", "main" ; essai : numéro du test en cours
const BUT = 5, REPOS = 5, LACHER = 45, INSTALLE = 10, MAIN = 8; // secondes de chaque étape
const DUREE = "une minute et quart";
const faits = (x) => Math.min(BUT, x.avis.n - (depart[x.cle] || 0));
const tousFaits = () => { const l = A.axes().filter((x) => x.vu && x.pilote && !x.avis.saute); return l.length > 0 && l.every((x) => faits(x) >= BUT); };

function verdict(x) {
  const v = x.avis;
  const dansLeJeu = `${A.auJeu(v.mort)}${x.origine ? " d'origine" : ""}`;
  if (!x.vu) return `<b class="mn-v">PAS VU</b><small>débranché ou pas touché</small>`;
  if (v.etat === "fond") return `<b class="mn-v bad">À FOND</b><small>sans y toucher ? axe inversé</small>`;
  if (v.saute) return `<b class="mn-v bad">INSTABLE</b><small>${v.etat === "libre" ? "pas réglé dans le jeu" : v.zone > v.mort ? `il faut ${A.auJeu(v.zone)}, le jeu a ${dansLeJeu}` : `couvert par ${dansLeJeu}`}</small>`;
  if (v.etat === "libre") return `<b class="mn-v">PAS UTILISÉ</b><small>rien à régler</small>`;
  if (v.etat === "levier") return `<b class="mn-v ok">LEVIER</b><small>il reste où tu le mets</small>`;
  if (v.etat === "mesurer") return `<b class="mn-v">À MESURER</b><small>${v.n ? v.n + " mesure" + (v.n > 1 ? "s" : "") + " sur 3" : "pousse et lâche"}</small>`;
  if (v.etat === "ok") return `<b class="mn-v ok">RIEN À RÉGLER</b><small>il revient au centre</small>`;
  if (v.etat === "regle") return `<b class="mn-v ok">DÉJÀ RÉGLÉ</b><small>${dansLeJeu} dans le jeu, il faut ${A.auJeu(v.zone)}</small>`;
  return `<b class="mn-v bad">METS ${A.auJeu(v.zone)}</b><small>dans le jeu : ${dansLeJeu}</small>`;
}
function ligne(x) {
  const v = x.avis, z = Math.min(40, v.zone || v.mort || 0), n = faits(x);
  const rel = phase === "lache" ? `<span class="mn-pts" aria-label="${n} sur ${BUT}">${Array.from({ length: BUT }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`
    : `<span class="mn-rel">${v.saute ? `<span>Saute de <b>${A.pc(v.ampleur)}</b></span><span>tout seul</span>` : `<span>Lâché <b>${v.n ? A.pc(v.repos) : "—"}</b></span><span>En main <b>${v.main != null ? A.pc(v.main) : "—"}</b></span>`}</span>`;
  return `<div class="mn-row${/^(zone|fond)$/.test(v.etat) && x.vu ? " mal" : ""}${x.vu ? "" : " absent"}" data-axe="${esc(x.cle)}">
    <span class="mn-n"><b${x.roles.length ? "" : ` class="dim"`}>${esc(x.roles.length ? [...new Set(x.roles)].slice(0, 2).join(" · ") : "Pas réglé dans le jeu")}</b><button class="mn-t" data-mtype="${esc(x.cle)}">${AXE[x.axe]} · <u>${esc(A.TYPES[x.type].replace(/ \(.*/, ""))}</u></button></span>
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
  if (phase === "repos") return `${icon("history")}<p><b>1 sur 4 : ne touche à aucune manette.</b> Helm cherche un axe qui bouge tout seul. ${s}</p>`;
  if (phase === "lache") return `${icon("refresh")}<p><b>2 sur 4 : pousse chaque axe à fond, puis lâche-le d'un coup.</b> Cinq fois chacun, deux secondes entre chaque. La suite vient toute seule. ${s}</p>${cible(L)}<button class="btn primary" data-mn="main"><span>SUITE</span>${icon("chevron")}</button>`;
  if (phase === "pret") return `${icon("people")}<p><b>3 sur 4 : pose tes mains comme en vol</b>, puis ne bouge plus. La mesure part dans ${s}</p><button class="btn primary" data-mn="go"><span>PRÊT</span></button>`;
  if (phase === "main") return `${icon("history")}<p><b>4 sur 4 : ne bouge plus.</b> Helm mesure ce que tes mains ajoutent sans le vouloir. ${s}</p>`;
  const fond = L.find((x) => x.vu && x.avis.etat === "fond");
  if (fond) return `${icon("alert")}<p><b>${esc(fond.roles[0])} est à fond en ce moment</b> (${esc(fond.appareil.toLowerCase())}, ${AXE[fond.axe]}). Si tu n'y touches pas, l'axe est à l'envers : le jeu croit que tu appuies sans arrêt. Inverse-le dans le logiciel de ta manette, ou retire-le des touches du jeu.</p>`;
  const saute = L.filter((x) => x.vu && x.avis.saute);
  if (saute.length) return `${icon("alert")}<p><b>${saute.length > 1 ? "Axes instables" : "Axe instable"} :</b> ${saute.map((x) => `${esc(x.appareil.toLowerCase())}, ${AXE[x.axe]}, saute de ${A.pc(x.avis.ampleur)} tout seul${x.avis.etat !== "libre" && x.avis.zone > x.avis.mort ? `. « ${A.ligneJeu(x)} »${x.num ? ` du Joystick ${x.num}` : ""} : <b>${A.auJeu(x.avis.zone)}</b> le couvre` : ""}`).join(" ; ")}. Nettoie-le ou recalibre-le. En attendant, quand tu règles une touche, le jeu peut le prendre à la place de l'axe que tu bouges.</p>`;
  const mal = L.filter((x) => x.vu && x.avis.etat === "zone"), change = L.find((x) => x.avant.length && x.roles.some((r) => /Strafe|Tangage|Roulis|Lacet|Pitch|Roll|Yaw/.test(r)));
  if (mal.length) return `${icon("alert")}<p><b>À régler dans le jeu, Options puis Commandes :</b> ${mal.map((x) => `« ${A.ligneJeu(x)} »${x.num ? ` du Joystick ${x.num}` : ""} (${esc(x.appareil.toLowerCase())}) : <b>${A.auJeu(x.avis.zone)}</b>`).join(" ; ")}.${mal.some((x) => x.avis.gros) ? " Au-delà de 0.10, la zone morte cache un vrai défaut : nettoie le manche d'abord." : ""}${mal.filter((x) => x.avant.length).slice(0, 1).map((x) => ` À savoir : ton profil « ${esc(x.avant[0].profil)} » mettait ${esc(x.roles[0].toLowerCase())} sur l'${AXE[x.avant[0].axe]}.`).join("")}</p>`;
  if (change) { const a = change.avant[0]; return `${icon("bubble")}<p><b>${esc(change.roles[0])}</b> est sur l'<b>${AXE[change.axe]}</b> dans le jeu, alors que ton profil « ${esc(a.profil)} » l'avait sur l'<b>${AXE[a.axe]}</b>. Si ce n'est pas voulu, c'est peut-être ça qui dérive.</p>`; }
  if (L.length && L.every((x) => !x.vu)) return `${icon("bubble")}<p><b>Appuie sur un bouton de chaque manche</b> pour que Helm les voie.</p>`;
  if (L.some((x) => x.vu && x.avis.etat === "mesurer")) return `${icon("bubble")}<p>Lance le test : ${DUREE} au plus, et Helm te dit quelle zone morte mettre dans le jeu. Il ne change rien lui-même.</p>`;
  return `${icon("check")}<p><b>Tes axes reviennent bien au centre.</b> Si le vaisseau bouge quand même tout seul, la cause est dans le jeu, pas dans la manette.</p>`;
}
export function dessin() {
  const L = A.axes(), al = S("axes.alerte", true) !== false;
  if (!L.length) return `<div class="card empty-card">${icon("gauge")}<p>Aucune manette vue. Branche-la, puis bouge chaque axe : il apparaît ici.</p></div>`;
  let m = "";
  const lignes = L.map((x) => { const t = x.appareil + "|" + x.num, h = t === m ? "" : `<h4 class="mn-h">${esc(x.appareil)}<small>${x.num ? "Joystick " + x.num + " dans le jeu" : "pas dans ton profil du jeu"}</small></h4>`; m = t; return h + ligne(x); }).join("");
  return `<div class="card mn-main"><div class="mn-top"><h3>Tes axes, en direct</h3><span class="grow"></span>
      <button class="btn ghost" data-mn="alerte" aria-pressed="${al}">${icon(al ? "check" : "close")}<span>${al ? "ME PRÉVENIR EN JEU" : "NE PAS ME PRÉVENIR"}</span></button>
      <button class="btn ghost" data-mn="effacer">${icon("refresh")}<span>EFFACER</span></button>
      ${phase ? `<button class="btn" data-mn="stop"><span>ARRÊTER LE TEST</span></button>` : `<button class="btn primary" data-mn="test">${icon("play")}<span>LANCER LE TEST</span></button>`}</div>
    <div class="mn-dit${!phase && L.some((x) => x.vu && (x.avis.saute || /^(zone|fond)$/.test(x.avis.etat))) ? " mal" : ""}">${conseil(L)}</div>
    <div class="mn-list scroll">${lignes}<p class="mn-note">Un axe manque ? Bouge-le, il apparaît.</p></div></div>`;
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
  arrete(); toast("Test terminé", "ok"); dessine();
}
const installe = () => etape("pret", INSTALLE, mainPosee);
async function repos() {
  const n = ++essai; etape("repos", REPOS + 1); await A.mesurerRepos(REPOS);
  if (n === essai) etape("lache", LACHER, installe);
}
export async function agir(quoi, redessine) {
  dessine = redessine;
  if (quoi === "alerte") { await setSetting("axes.alerte", S("axes.alerte", true) === false); return redessine(); }
  if (quoi === "effacer") { A.effacer(); toast("Mesures effacées", "ok"); return redessine(); }
  if (quoi === "stop") { arrete(); return redessine(); }
  if (quoi === "test") { if (!A.axes().some((x) => x.vu)) return toast("Appuie d'abord sur un bouton de tes manches", "warn"); A.effacer(); A.enTest(true); depart = {}; return repos(); }
  if (quoi === "main") return installe();
  if (quoi === "go") return mainPosee();
}
export async function type(cle) {
  const x = A.axes().find((y) => y.cle === cle); if (!x) return;
  const v = await choose({ title: `${x.appareil}, ${AXE[x.axe]} : c'est quoi ?`, ico: "gauge", value: x.type, items: Object.entries(A.TYPES).map(([id, l]) => ({ id, label: l[0].toUpperCase() + l.slice(1), icon: "gauge" })) });
  if (v) A.choisirType(cle, v);
}
