// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Helm sur un téléphone : pas la dalle en petit, un MFD de cockpit. Une page à la fois, ◀ et ▶ pour passer à la suivante,
// de gros boutons. Debout ou couché, au choix : même si le téléphone garde son image dans l'autre sens, Helm la tourne.
// Les pages sont dans modules/tel-pages.js. Le serveur (services/tablette.js) donne cette page aux téléphones seulement.
import { $, esc, setText, setClass, setHidden, bus, mem, WEB } from "./core/util.js";
import { icon } from "./core/icons.js";
import { tap, onTap } from "./core/touch.js";
import { sheet, toast } from "./core/ui.js";
import { store, initStore, S } from "./core/store.js";
import { titreJeu } from "./core/etat-jeu.js";
import { trackContext, currentContext, mayAutoSwitch, navAuto, annActive } from "./core/context.js";
import { veh, lieuDe } from "./data/decks.js";
import { initBrake } from "./core/frein.js";
import { startGameNotes } from "./core/gamenotes.js";
import { initDonnees } from "./core/donnees.js";
import { initTheme } from "./core/theme.js";
import * as edge from "./core/edge.js";
import { ecran, initLien, sensVoulu, SENS } from "./core/web.js";
import { dessin } from "./core/appareils.js";
import { PAGES, fabrique, repond, pageOuverte } from "./modules/tel-pages.js";

const B = document.body, T = $("#tel");
let cur = null, tranche = 0, conseil = "";
const faites = new Map(); // page → { p, el, infos, zone, boutons, sig }

// ------------------------------------------------------------------ les pages qu'on montre
const cachees = () => mem.get("tel.cachees", ["salvage"]) || [];
const dispo = () => PAGES.filter((p) => !p.si || p.si());
const montrees = () => { const c = cachees(), l = dispo().filter((p) => !c.includes(p.id) || p.id === cur); return l.length ? l : dispo(); };

// ------------------------------------------------------------------ taille et sens
// Le sens choisi l'emporte sur celui du téléphone : s'ils diffèrent, la page se tourne d'un quart de tour
let couche = false;
function cadre() {
  const large = innerWidth > innerHeight, v = sensVoulu();
  couche = v === "couche" || (v !== "debout" && large);
  const tourne = couche !== large, angle = (screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0;
  B.classList.toggle("couche", couche); B.classList.toggle("debout", !couche);
  B.classList.toggle("tourne-d", tourne && (couche || angle === 270 || angle === -90)); B.classList.toggle("tourne-g", tourne && !couche && !(angle === 270 || angle === -90));
  range();
}

// Range les boutons de la page : la grille qui donne les plus gros boutons. Trop pour l'écran : la page a une suite, que ▶ montre.
let tranches = 1;
function range() {
  const f = faites.get(cur);
  if (!f) return;
  const n = f.boutons.length, z = f.zone, em = parseFloat(getComputedStyle(document.documentElement).fontSize), gap = 0.6 * em, W = z.clientWidth, Hh = z.clientHeight;
  setHidden(z, !n);
  if (!n || !W || !Hh) { tranches = 1; tranche = 0; return nomme(); }
  const minL = 8.4 * em, minH = (f.p.large && !couche ? 5 : 6.1) * em, col = Math.max(2, Math.floor((W + gap) / (minL + gap))), lig = Math.max(1, Math.floor((Hh + gap) / (minH + gap)));
  tranches = Math.ceil(n / (col * lig)); tranche = Math.min(tranche, tranches - 1);
  const par = Math.ceil(n / tranches), k = Math.min(par, n);
  let best = [Math.min(col, k), 0];
  const fixe = f.p.cols && f.p.cols <= col ? f.p.cols : 0;
  for (let c = fixe || 1; c <= (fixe || col); c++) {
    const r = Math.ceil(k / c); if (r > lig) continue;
    const l = (W - gap * (c - 1)) / c, h = (Hh - gap * (r - 1)) / r, note = Math.min(l, h * 1.5) - (c * r - k) * 2;
    if (note > best[1]) best = [c, note];
  }
  z.style.gridTemplateColumns = `repeat(${best[0]}, minmax(0, 1fr))`; z.style.gridTemplateRows = `repeat(${Math.ceil(k / best[0])}, minmax(0, 1fr))`;
  // Le dernier bouton prend la place qui reste ; icônes et noms grandissent avec les boutons
  const c = best[0], r = Math.ceil(k / c), vus = f.boutons.filter((b, i) => !(b.el.hidden = Math.floor(i / par) !== tranche)), l = (W - gap * (c - 1)) / c / em, h = (Hh - gap * (r - 1)) / r / em;
  f.boutons.forEach((b) => { b.el.style.gridColumn = ""; });
  if (vus.length % c) vus[vus.length - 1].el.style.gridColumn = `span ${c - (vus.length % c) + 1}`;
  z.style.setProperty("--ki", `${Math.max(1.7, Math.min(4.2, h * 0.3, l * 0.26)).toFixed(2)}rem`); z.style.setProperty("--kl", `${Math.max(1.45, Math.min(2.1, l / 9.5, h / 4.6)).toFixed(2)}rem`);
  ajuste(f); nomme();
}
// Un nom trop long pour son bouton s'écrit un peu plus petit, il n'est jamais coupé
function ajuste(f) {
  f.noms = f.boutons.map((b) => b.el.textContent).join();
  for (const { el } of f.boutons) {
    if (el.hidden) continue;
    const t = el.querySelector(".k-lbl"); if (!t) continue;
    t.style.fontSize = "";
    for (const s of ["1.3rem", "1.15rem"]) { if (t.scrollWidth <= t.clientWidth + 1 && t.scrollHeight <= t.clientHeight + 1 && el.scrollHeight <= el.clientHeight + 1) break; t.style.fontSize = s; }
  }
}
function nomme() {
  const l = montrees(), i = l.findIndex((p) => p.id === cur), p = l[i];
  if (!p) return;
  $(".t-nom").innerHTML = `${icon(p.ico)}<span><b>${p.nom}${tranches > 1 ? ` <i>${tranche + 1}/${tranches}</i>` : ""}</b><small>${i + 1} sur ${l.length}</small></span>`;
}

// ------------------------------------------------------------------ aller à une page
function construis(p) {
  let f = faites.get(p.id);
  if (!f) {
    const el = document.createElement("section");
    el.className = "t-p" + (p.large ? " large" : ""); el.dataset.p = p.id;
    el.innerHTML = `<div class="t-infos">${p.infos}</div><div class="t-keys"></div>`;
    $(".t-page").appendChild(el);
    f = { p, el, infos: el.firstChild, zone: el.lastChild, boutons: [], sig: "" };
    new ResizeObserver(() => { if (cur === p.id) range(); }).observe(f.zone); // la partie à lire grandit (résultats d'un scan) : les boutons se rangent dans ce qui reste
    if (p.monte) p.monte(f.infos, peint);
    faites.set(p.id, f);
  }
  return f;
}
// Boutons refaits seulement s'ils changent : émote favorite, touche réglée, module coupé
function garnis(f) {
  const l = f.p.boutons().map(fabrique), sig = l.map((b) => b.el.textContent).join("|");
  if (sig === f.sig) return;
  f.sig = sig; f.boutons = l; f.zone.replaceChildren(...l.map((b) => b.el));
}
function va(id, { fin = false } = {}) {
  const p = dispo().find((x) => x.id === id) || dispo()[0], avant = faites.get(cur);
  if (avant && avant.p !== p) { avant.el.classList.remove("on"); pageOuverte(p.id); if (avant.p.ferme) avant.p.ferme(); }
  const f = construis(p), neuve = cur !== p.id;
  cur = p.id; pageOuverte(p.id); mem.set("tel.page", p.id);
  f.el.classList.add("on"); garnis(f);
  if (conseil === p.id) conseille("");
  tranche = fin ? 99 : 0; peint(); range(); peint();
  if (neuve && p.ouvre) p.ouvre(f.infos);
}
function pas(d) {
  if (d > 0 && tranche < tranches - 1) { tranche++; return range(); }
  if (d < 0 && tranche > 0) { tranche--; return range(); }
  const l = montrees(), i = l.findIndex((p) => p.id === cur);
  va(l[(i + d + l.length) % l.length].id, { fin: d < 0 });
}
// Toutes les pages d'un coup, et celles qu'on ne veut plus croiser avec ◀ ▶
function liste() {
  let choix = false;
  sheet({ title: "Les pages", ico: "grid", size: "full", cls: "t-liste", body(el, close) {
    const dessine = () => { const c = cachees(); el.innerHTML = `<div class="tg">${dispo().map((p) => `<button class="tg-b${choix ? (c.includes(p.id) ? " non" : " oui") : p.id === cur ? " oui" : ""}" data-id="${p.id}">${icon(p.ico)}<b>${p.nom}</b></button>`).join("")}</div>
      <button class="btn ${choix ? "primary" : "ghost"} tg-c">${icon(choix ? "check" : "eye")}<span>${choix ? "C'est bon" : "Choisir celles que ◀ ▶ montrent"}</span></button>`; };
    dessine();
    onTap(el, ".tg-b", (b) => {
      if (!choix) { close(); return va(b.dataset.id); }
      const c = cachees(), id = b.dataset.id, n = c.includes(id) ? c.filter((x) => x !== id) : [...c, id];
      if (n.length >= dispo().length) return toast("Garde au moins une page", "warn");
      mem.set("tel.cachees", n); dessine(); nomme();
    });
    onTap(el, ".tg-c", () => { choix = !choix; dessine(); });
  } });
}

// ------------------------------------------------------------------ le jeu change : la page suit, ou se propose
function conseille(id) {
  conseil = id; const b = $(".t-sug"), p = PAGES.find((x) => x.id === id);
  b.hidden = !p; if (p) b.innerHTML = `${icon(p.ico)}<span>${p.nom}</span>${icon("chevron")}`;
}
bus.on("context", ({ ctx }) => {
  const p = ctx.view && dispo().find((x) => (x.vues || []).includes(ctx.view));
  if (!p || p.id === cur) return conseille("");
  // Une liste de courses ou des prix sous les yeux : on ne les enlève pas
  if ((mayAutoSwitch() || (ctx.train && navAuto() !== "off")) && !["craft", "prix"].includes(cur) && !$(".sheet-wrap")) va(p.id); else conseille(p.id);
});

// ------------------------------------------------------------------ rendu
const VOYANTS = { misl: "MISSILE", hit: "IMPACT", prox: "PROXIMITÉ", pwr: "PUISSANCE", shld: "BOUCLIERS", thr: "PROPULSEURS", wpn: "ARMES", cool: "SURCHAUFFE", qdrv: "QUANTUM", radr: "RADAR" };
let raf = 0;
const demande = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; peint(); }); };
function peint() {
  const f = store.frame || {}, v = veh(f), p = faites.get(cur), ctx = currentContext(), st = store.status, [c, t] = titreJeu(st);
  setClass($(".t-point"), "t-point " + c);
  setText($(".t-qui b"), st.state === "connected" ? ctx.name || "—" : t); setText($(".t-qui small"), st.state === "connected" ? [v ? v.name || v.class_name : "", lieuDe(f)].filter(Boolean).join(" · ") : "");
  const an = (v && v.annunciators) || {}, k = Object.keys(VOYANTS).find((x) => annActive(an[x]));
  setHidden($(".t-al"), !k); if (k) { setText($(".t-al"), VOYANTS[k]); setClass($(".t-al"), "t-al " + (/MAJOR/.test(an[k]) || k === "misl" ? "bad" : "")); }
  if (!p) return;
  for (const b of p.boutons) if (!b.el.hidden) b.peint(f);
  if (p.boutons.map((b) => b.el.textContent).join() !== p.noms) ajuste(p); // un nom qui change avec le jeu (casser, puis extraire)
  try { p.p.peint(p.infos, f, v); } catch (e) { console.error("[page " + cur + "]", e); }
}
bus.on("frame", demande); bus.on("frame", edge.watch); bus.on("tel-peint", demande); bus.on("perf", demande); bus.on("discord", demande); bus.on("actions", demande); bus.on("frein", demande);
bus.on("status", (s) => { demande(); if (!s || s.state !== "connected") edge.off(); });
bus.on("mem", demande);
bus.on("settings", () => { const f = faites.get(cur); if (!f) return; garnis(f); range(); demande(); });
bus.on("fired", () => { if (navigator.vibrate) navigator.vibrate(18); }); // Android : on sent que c'est parti, sans regarder

// Messages du jeu ; une demande (groupe…) reste vingt secondes, avec ses deux boutons
bus.on("notify", ({ txt, lv, ico, ask }) => {
  const boite = $(".t-notes"), n = document.createElement("div");
  n.className = "t-note " + (lv || "");
  n.innerHTML = `<div>${icon(ico || "bubble")}<span>${esc(txt)}</span></div>${ask ? `<div class="t-rq"><button class="btn ok" data-oui="1">${icon("check")}<span>Accepter</span></button><button class="btn danger" data-oui="">${icon("close")}<span>Refuser</span></button></div>` : ""}`;
  boite.prepend(n); while (boite.children.length > 2) boite.lastChild.remove();
  setTimeout(() => n.remove(), ask ? 20000 : lv === "bad" ? 9000 : 6000);
  if (ask) onTap(n, "[data-oui]", async (b) => { await repond(!!b.dataset.oui, b); n.remove(); }); else tap(n, () => n.remove());
});

// ------------------------------------------------------------------ montage
function coque() {
  T.innerHTML = `<header class="t-haut"><i class="t-point"></i><div class="t-qui"><b></b><small></small></div><button class="b-brake" hidden aria-label="Desserrer le frein à main">${icon("brake")}<span>FREIN</span></button><span class="t-al" hidden></span><button class="t-sug" hidden></button><b class="num t-heure"></b><button class="t-reg" aria-label="Cet écran">${icon("cog")}</button></header>
    <button class="t-b t-av" aria-label="Page précédente">${icon("back")}</button><button class="t-nom" aria-label="Toutes les pages"></button><button class="t-b t-ap" aria-label="Page suivante">${icon("back")}</button>
    <main class="t-page"></main><div class="t-notes"></div>`;
  tap($(".t-av"), () => pas(-1)); tap($(".t-ap"), () => pas(1)); tap($(".t-nom"), liste); tap($(".t-reg"), ecran); tap($(".t-sug"), () => va(conseil));
  const heure = () => setText($(".t-heure"), new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
  heure(); setInterval(heure, 5000);
  // Glisser le doigt de côté change aussi de page. Image tournée : la gauche de Helm n'est plus celle du téléphone
  let d = null;
  const z = $(".t-page");
  z.addEventListener("pointerdown", (e) => { d = d ? { ...d, plusieurs: true } : { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  z.addEventListener("pointercancel", () => { d = null; });
  z.addEventListener("pointerup", (e) => {
    const s = d; d = null;
    if (!s || s.plusieurs || s.id !== e.pointerId || e.timeStamp - s.t > 600) return;
    let x = e.clientX - s.x, y = e.clientY - s.y;
    if (B.classList.contains("tourne-d")) [x, y] = [y, -x]; else if (B.classList.contains("tourne-g")) [x, y] = [-y, x];
    if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) pas(x < 0 ? 1 : -1);
  });
}
// La première fois : debout ou couché ?
function demandeSens() {
  const g = window.helm.web.genre;
  sheet({ title: "Comment tu le tiens ?", ico: "hand", size: "md", cls: "t-sens", dismiss: false, body(el, close) {
    el.innerHTML = `<div class="tg">${SENS.map((s) => `<button class="tg-b" data-s="${s.id}">${s.id === "suit" ? icon("refresh") : dessin(g, { sens: s.id })}<b>${s.label}</b></button>`).join("")}</div><p class="t-vide">Ça se change quand tu veux, avec la roue en haut à droite.</p>`;
    onTap(el, ".tg-b", (b) => { sensVoulu(b.dataset.s); close(); });
  } });
}

addEventListener("error", (e) => { if (e.error && e.error.stack) window.helm.app.logErreur(e.error.stack); });
addEventListener("unhandledrejection", (e) => window.helm.app.logErreur("promesse rejetée : " + ((e.reason && e.reason.stack) || e.reason)));
(async function boot() {
  if (!WEB) return;
  coque(); initLien();
  await initStore();
  await initDonnees();
  initTheme(); trackContext(); startGameNotes(); initBrake();
  va(mem.get("tel.page", "vol"));
  cadre();
  addEventListener("resize", cadre); if (screen.orientation) screen.orientation.addEventListener("change", cadre);
  bus.on("web:sens", cadre); bus.on("web:taille", range);
  if (document.fonts) document.fonts.ready.then(range);
  if (!sensVoulu()) demandeSens();
  window.HelmTel = { va, pas, page: () => cur, tranche: () => [tranche + 1, tranches] };
  B.classList.add("ready");
})();
