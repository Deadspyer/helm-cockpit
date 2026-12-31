// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La page de la lettre, un petit jeu caché derrière l'étiquette d'Iris : des signes, un passage qui réagit au doigt, sa question, et un
// choix une fois qu'il est ouvert. Elle s'affiche toute seule une fois, dans une grande ville ou une station, puis se rouvre par l'étiquette ou à la voix.
// Fermée, elle n'existe pas : rien n'est dessiné ni calculé. Sur l'écran principal seulement, pas sur la tablette.
import { bus, esc, WEB } from "./util.js";
import { icon } from "./icons.js";
import { tap, onTap, hold } from "./touch.js";
import { keyboard } from "./ui.js";
import { store } from "./store.js";
import { signes } from "./alphabet-mara.js";
import { essaie, nu } from "./serrure.js";
import { SERRURES } from "../data/lettre.js";
import { CONF } from "./confiance.js";
import { T, LANGUE, AIDE, charge, laSuite, indice, lies, raconte, pick } from "./mara.js";
import { comprend as lit } from "./iris-lettre.js";

const U = 0.075, BLOQUE = 10, UN_CHOIX = 2000; // rem par unité de dessin ; soirées avant qu'elle souffle le mot ; appui d'un choix (ms)
const attends = (ms) => new Promise((r) => setTimeout(r, ms));
let I = null, el = null, etq = null, tic = null, fil = 0, demande = 0, vise = -1e9, dit1 = -1e9, essaiEnCours = false;
export const ouverte = () => !!el;
const visee = () => performance.now() - vise < 60e3;

// ------------------------------------------------------------------ les signes
function enSignes(mot, penche) {
  let x = 0, d = "";
  for (const s of signes(mot)) { d += `<path transform="translate(${Math.round((x + s.l / 2) * 10) / 10} 0)${penche ? " skewX(-14)" : ""}" d="${s.d}"/>`; x += s.l; }
  return `<svg viewBox="0 -15.5 ${x} 31" style="width:${(x * U).toFixed(3)}rem" aria-hidden="true">${d}</svg>`;
}
const phrase = (t, penche) => `<div class="let-s">${t.split(/\s+/).map((m) => enSignes(m, penche)).join("")}</div>`;

// ------------------------------------------------------------------ l'étiquette, sur la carte d'Iris
export function etiquette() {
  etq = document.createElement("button");
  etq.className = "s-etq";
  etq.setAttribute("aria-label", "L'étiquette d'Iris");
  etq.innerHTML = `<span class="etq-a"><b>I.R.I.S.</b></span><span class="etq-b">${phrase("pour iris")}</span>`;
  tap(etq, touche);
  return etq;
}
function touche() {
  if (el) return ferme();
  if (!I.la()) return;
  vise = performance.now();
  if (I.tendu()) return void I.dire(pick(T.dit.tard.d));
  ouvre();
  if (performance.now() - dit1 > 30 * 60e3) { dit1 = performance.now(); I.dire(pick(T.dit.etiquette[I.seche() ? "d" : "b"])); }
}

// ------------------------------------------------------------------ la page
const passage = (n) => T.passages[n - 1];
const clair = (n) => passage(n).t.map((p) => `<p>${esc(p)}</p>`).join("") + (n === 1 && CONF.lecture() > 1 ? `<p class="let-ps">${esc(T.ps)}</p>` : "");
const cache = (n) => passage(n).t.map((p) => phrase(p, n === 5)).join("");
function garant() {
  if (CONF.ouverts() < 6) return "";
  return `<div class="let-g${CONF.signee() ? " signe" : ""}"><span class="let-gn">${CONF.signee() ? `<i>${esc(T.garant)}</i>` : phrase(T.garant)}</span><b>${esc(CONF.garant())}</b></div>`;
}
// Trois erreurs sur cette question : où chercher. La radio n'est citée que si elle passe chez toi, et qu'elle en parle
const aide = () => (CONF.essais() < AIDE ? "" : `<p class="let-qa">${esc(T.aide[I.radio(lies()) ? 0 : 1])}</p>`);
function question(n) {
  return `<div class="let-q"><q>${esc(passage(n).q)}</q><button class="let-qc" aria-label="Ta réponse"></button><button class="btn let-qd">DIRE</button>${aide()}</div>`;
}
function choix(n) {
  const l = T.choix[n - 1].l, ordre = n === 2 || n === 4 ? [1, 0] : [0, 1];
  return `<div class="let-c"><p>${esc(T.definitif)} ${esc("Garde le doigt appuyé pour choisir.")}</p><div class="let-cb">${ordre.map((k) => `<button class="btn hold-btn" data-k="${k}">${icon("hand")}<span>${esc(l[k][0])}</span></button>`).join("")}</div></div>`;
}
function peins(neuf = 0) {
  if (!el) return;
  const ouverts = CONF.ouverts(), actif = CONF.actif(), vif = actif && CONF.reagit(actif) ? actif : 0, p = el.querySelector(".lt-p");
  p.innerHTML = [1, 2, 3, 4, 5, 6].map((n) => `<div class="let-p${n <= ouverts ? " lu" : ""}${n === vif ? " vif" : ""}${n === 5 ? " autre" : ""}${n === neuf ? " neuf" : ""}" data-n="${n}"><div class="let-t">${n <= ouverts ? clair(n) : cache(n)}</div>${n === 6 ? garant() : ""}${n === demande && n === vif ? question(n) : ""}${CONF.attendChoix() === n ? choix(n) : ""}</div>`).join("");
  p.querySelectorAll(".let-c .hold-btn").forEach((b) => hold(b, UN_CHOIX, () => choisis(CONF.attendChoix(), Number(b.dataset.k))));
}
const vers = (n, bloc = "start") => { const x = el && el.querySelector(`.let-p[data-n="${n}"]`); if (x) x.scrollIntoView({ block: bloc, behavior: "smooth" }); };

export function ouvre() {
  if (WEB || el) return;
  bus.emit("reveil");
  demande = 0;
  el = document.createElement("section");
  el.className = "lt"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "La lettre"); el.lang = LANGUE;
  el.innerHTML = `<div class="lt-f"><div class="lt-p"></div></div><footer class="lt-bas"><span class="lt-etq"><b>I.R.I.S.</b>Innovation-Registered Intelligent System</span><p class="lt-dit"></p><button class="btn lt-x">${icon("close")}<span>FERMER</span></button></footer>`;
  document.body.append(el);
  document.body.classList.add("lettre");
  peins();
  tap(el.querySelector(".lt-x"), ferme);
  onTap(el.querySelector(".lt-p"), ".let-qc, .let-qd, .let-p", (b) => (b.matches(".let-p") ? surPassage(Number(b.dataset.n)) : saisit()));
  revoit(el.querySelector(".lt-p"));
  if (etq) etq.classList.add("dos");
  const n = CONF.attendChoix() || CONF.actif();
  if (n > 1) { const x = el.querySelector(`.let-p[data-n="${n}"]`); if (x) x.scrollIntoView({ block: CONF.attendChoix() ? "end" : "center" }); }
  bouge([1, 0]);
  CONF.voit();
  // Elle reste ouverte tant qu'on lit : pas d'écran de veille par-dessus. Un danger la replie
  tic = setInterval(() => { store.touchedAt = performance.now(); if (I.tendu()) ferme(); }, 1000);
  reprends(++fil);
}
// Une page rouverte : le choix en attente est redemandé ; bloqué depuis trop longtemps, elle souffle la phrase qui contient le mot
async function reprends(moi) {
  await attends(4500);
  const encore = () => el && moi === fil, c = CONF.attendChoix(), a = CONF.actif();
  if (!encore()) return;
  if (c) { if (T.choix[c - 1].avant) await dis(T.choix[c - 1].avant); return; }
  if (!a || !CONF.reagit(a) || CONF.bloque() < BLOQUE) return;
  const l = indice(a);
  if (!l.length) return;
  await dis(pick(l)); await attends(2200);
  if (encore()) await dis(T.pourquoi);
}
export function ferme() {
  if (!el) return;
  const x = el;
  bouge([0, 1]).then(() => x.remove());
  el = null; demande = 0; fil++;
  clearInterval(tic);
  document.body.classList.remove("lettre");
  if (etq) setTimeout(() => { if (!el) etq.classList.remove("dos"); }, 420);
}
// Elle sort de l'étiquette, et y retourne : on voit où elle est rangée
function bouge([a, b]) {
  const x = el, r = x.getBoundingClientRect(), e = etq && !etq.hidden ? etq.getBoundingClientRect() : { left: r.right, top: r.top, width: 0, height: 0 };
  const loin = { transform: `translate(${e.left + e.width / 2 - r.left - r.width / 2}px, ${e.top + e.height / 2 - r.top - r.height / 2}px) scale(${Math.max(0.02, e.width / r.width)}, ${Math.max(0.02, e.height / r.height)})`, opacity: 0.25 }, la = { transform: "none", opacity: 1 };
  const an = x.animate([a ? loin : la, b ? loin : la], { duration: a ? 420 : 460, easing: a ? "cubic-bezier(.16,1,.3,1)" : "cubic-bezier(.6,0,.8,.3)", fill: "both" });
  return an.finished.catch(() => {});
}

// Ce qu'elle dit pendant que la page est là s'écrit en bas, à la place de sa bulle
export function surDit(t) { if (el) el.querySelector(".lt-dit").innerHTML = t ? `<q>${esc(t)}</q>` : ""; }
// → quand elle a fini de parler, avec le temps de lire si sa voix est coupée
const dis = (t) => Promise.all([I.dire(t), attends(1200 + t.length * 45)]);

// ------------------------------------------------------------------ le doigt sur un passage
function surPassage(n) {
  if (n <= CONF.ouverts() || CONF.attendChoix()) return;
  const a = CONF.actif();
  if (!CONF.reagit(a)) return void dis(pick(T.silences));
  if (n !== a) return;
  if (demande !== a) { demande = a; peins(); vers(a, "nearest"); requestAnimationFrame(() => { const q = el && el.querySelector(".let-q"); if (q) q.scrollIntoView({ block: "nearest", behavior: "smooth" }); }); }
}
// Le doigt posé sur un passage ouvert : ses signes reviennent, le temps de comparer
function revoit(p) {
  let timer = null, tenu = null;
  const lache = () => { clearTimeout(timer); timer = null; if (tenu) { const { t, n } = tenu; tenu = null; if (t.isConnected) { t.innerHTML = clair(n); t.classList.remove("revu"); t.style.minHeight = ""; } } };
  p.addEventListener("pointerdown", (e) => {
    lache();
    const x = e.target.closest(".let-p.lu"), t = x && e.target.closest(".let-t");
    if (!t) return;
    timer = setTimeout(() => {
      const n = Number(x.dataset.n);
      t.style.minHeight = t.offsetHeight + "px";
      t.innerHTML = cache(n); t.classList.add("revu"); tenu = { t, n };
      if (CONF.une("ecriture")) dis(T.ecriture);
    }, 380);
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) p.addEventListener(ev, lache);
}

// ------------------------------------------------------------------ le mot
async function saisit() {
  if (!demande) return;
  const n = demande, r = await keyboard({ title: passage(n).q, value: "", max: 40, ico: "keyboard", okLabel: "Dire" });
  if (r && r.trim() && el && demande === n) await essaieMot(r);
}
const empreinte = async (n, m) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`helm.${n}.${m}`)))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
async function presque(n, texte) {
  const m = nu(texte), h = { [n]: await empreinte(n, m), 0: await empreinte(0, m) };
  const p = T.presque.find((x) => (x.n === n || !x.n) && (!x.b || !I.seche()) && x.h.includes(h[x.n]));
  return p ? p.r : null;
}
async function essaieMot(texte) {
  if (essaiEnCours) return;
  essaiEnCours = true;
  const n = demande, champ = el && el.querySelector(".let-qc");
  if (champ) champ.textContent = texte;
  try {
    const cle = await essaie(texte, n, SERRURES[LANGUE][n - 1]);
    if (!cle) {
      CONF.rate();
      const q = el && el.querySelector(".let-q"); if (q) { q.classList.remove("non"); void q.offsetWidth; q.classList.add("non"); if (aide() && !q.querySelector(".let-qa")) { q.insertAdjacentHTML("beforeend", aide()); q.scrollIntoView({ block: "nearest", behavior: "smooth" }); } }
      return void dis((await presque(n, texte)) || pick(I.seche() ? T.non : T.nonBlague));
    }
    if (!CONF.ouvre(n)) return;
    if (n === 6) { CONF.poseCle(cle); await charge(); }
  } finally { essaiEnCours = false; }
  const moi = ++fil, long = passage(n).t.join(" ").length, encore = () => el && moi === fil;
  demande = 0; peins(n); vers(n);
  surDit("");
  if (CONF.luAvec() && T.commente[n - 1]) { await attends(Math.min(9000, long * 12)); if (encore()) await dis(T.commente[n - 1]); }
  await attends(n === 1 ? 2500 : Math.min(12000, long * 16));
  if (encore() && CONF.attendChoix() === n && T.choix[n - 1].avant) dis(T.choix[n - 1].avant);
}

// ------------------------------------------------------------------ le choix
async function choisis(n, k) {
  if (!n || !CONF.choisit(n, k)) return;
  const moi = ++fil, encore = () => moi === fil;
  if (n === 6) return k === 0 ? signe() : livre();
  peins(); surDit("");
  const r = T.choix[n - 1].l[k][1];
  if (n === 4 && k === 0) await attends(4500); // elle se tait, le temps de comprendre
  if (n === 5 && k === 1) { const [a, ...b] = r.match(/[^.!?]+[.!?]+/g); await dis(a.trim()); await attends(2200); if (encore()) await dis(b.join("").trim()); return; }
  if (encore()) await dis(r);
}
async function signe() {
  CONF.poseGarant(I.pseudo()); I.signee();
  peins(6); vers(6, "end"); surDit("");
  await attends(5200); // ton nom s'écrit, puis trois secondes sans un bruit
  if (!laSuite()) await charge();
  const s = laSuite();
  if (!s) return;
  await dis(s.signe[0]); surDit(""); await attends(3200); await dis(s.signe[1]);
  if (CONF.attachee()) { surDit(""); await attends(2600); await dis(s.froid[0]); await attends(1500); await dis(s.froid[1]); }
}
async function livre() {
  if (!laSuite()) await charge();
  const s = laSuite();
  I.livree(s ? s.raison : "");
  peins(); surDit("");
  const g = el && el.querySelector(".let-g");
  if (!s || !g) return;
  const b = document.createElement("div");
  b.className = "let-b"; b.innerHTML = `<p>${esc(s.bureau)}</p>`;
  await attends(900); g.after(b); b.scrollIntoView({ block: "end", behavior: "smooth" });
  await attends(5000); b.insertAdjacentHTML("beforeend", `<p>${esc(s.paye)}</p>`); b.scrollIntoView({ block: "end", behavior: "smooth" });
}

// ------------------------------------------------------------------ à la voix
export const comprend = (brut) => (I && I.sienne() ? lit(brut, { ouverte: !!el, vise: visee() }) : null);
// La question est posée : une phrase courte qui n'est pas un ordre est ta réponse
export const mot = (brut) => (el && demande && String(brut || "").trim().split(/\s+/).length <= 4 ? { mot: String(brut).trim() } : null);
export function fait(m) {
  if (m.mot) return essaieMot(m.mot);
  if (m.ferme) return ferme();
  if (m.raconte) return I.dire(pick(raconte(m.raconte)));
  if (I.tendu()) return I.dire(pick(T.dit.tard.d));
  const quoi = (m.quoi === "lettre" || m.quoi === "mara") && !CONF.ouverts() ? "devine" : m.quoi;
  ouvre();
  return I.dire(pick(T.dit[quoi][I.seche() ? "d" : "b"]));
}

// ------------------------------------------------------------------ la toute première fois
// Dans une grande ville ou une station, là où le jeu le dit : au calme, posé ou à pied. Pas à l'épave, juste après le réveil (vu en jeu le 31/12/2026)
export function premiere() {
  if (WEB || CONF.vue()) return;
  const t = setInterval(async () => {
    if (CONF.vue()) return clearInterval(t);
    if (!I.la() || !I.sienne() || !I.auSol() || !I.enVille() || I.tendu() || !I.calme() || document.querySelector(".sheet-wrap, #boot, #veille")) return;
    clearInterval(t);
    ouvre();
    await attends(1500);
    I.dire(T.accueil[I.connu() ? 1 : 0]);
  }, 2000);
}
export function brancheLettre(x) { I = x; bus.on("navigue", ferme); }
