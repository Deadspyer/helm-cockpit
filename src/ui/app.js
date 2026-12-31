// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Helm V6 : coque de l'application (navigation, barre d'état) et chargement des modules.
// Chaque module (écran) expose { id, title, icon, accent, mount(el), show(), hide(), frame(f) } ;
// il n'est construit qu'à sa première ouverture et ne se redessine que s'il est affiché.
import { $, $$, bus, esc, setText, setClass, setHtml, flash, fmt, mem, setHidden, WEB } from "./core/util.js";
import { icon } from "./core/icons.js";
import { tap, onTap } from "./core/touch.js";
import { toast, refus, sheet, bar, setBar } from "./core/ui.js";
import { store, initStore, S } from "./core/store.js";
import { titreJeu } from "./core/etat-jeu.js";
import { trackContext, currentContext, mayAutoSwitch, navAuto, annActive } from "./core/context.js";
import { veh, lieux, contratDe } from "./data/decks.js";
import { fire } from "./core/game.js";
import * as journal from "./core/journal.js";
import * as edge from "./core/edge.js";
import * as flightlog from "./core/flightlog.js";
import * as session from "./core/session.js";
import { suis as suisSessions } from "./modules/session.js";
import * as refinery from "./core/refinery.js";
import { startGameNotes } from "./core/gamenotes.js";
import { demarre as suisReputations } from "./core/reputation.js";
import { initDonnees } from "./core/donnees.js";
import { mountMixer } from "./core/mixer.js";
import { openSpotify, initMiniPlayer } from "./core/spotifyui.js";
import "./core/battement.js";
import { startAssistant } from "./core/assistant.js";
import { speakSystem, prepareSystem } from "./core/voice.js";
import { bandeau } from "./core/bandeau.js";
import { initHud } from "./core/hud.js";
import { initPosition } from "./core/position.js";
import { initMort } from "./core/mort.js";
import { initOxygene } from "./core/oxygene.js";
import { initDemarrage } from "./core/protocole.js";
import { initAtterrissage } from "./core/atterrissage.js";
import { nomAffiche } from "./core/regle-vaisseau.js";
import { initExterne } from "./core/externe.js";
import { initClips } from "./core/clips.js";
import { initVeille } from "./core/veille.js";
import { initMinuteur } from "./core/minuteur.js";
import { startSimulator } from "./core/simulator.js";
import { initHeadtrack } from "./core/headtrack.js";
import { initAxes } from "./core/axes.js";
import { initBrake } from "./core/frein.js";
import { jaugesFiables } from "./core/depart.js";
import { initTheme, accent as accentTheme } from "./core/theme.js";
import { demarrage, demarragePret, sonDemarrage } from "./core/demarrage.js";
import { suisAjour } from "./core/ajour.js";
import { initRapport } from "./core/rapport.js";
import { initWeb, ecran } from "./core/web.js";
import { aide } from "./core/aide.js";
import { quitter } from "./core/quitter.js";
import { suis as suisTablettes } from "./modules/tablettes.js";

const SPACES = [
  { id: "pc", title: "PC", icon: "tower", accent: "244, 114, 182", load: () => import("./modules/pc.js") },
  { id: "bord", title: "COCKPIT", icon: "ship", accent: "76, 201, 240", load: () => import("./modules/bord.js") },
  { id: "logistique", title: "LOGISTIQUE", icon: "crate", accent: "52, 211, 153", load: () => import("./modules/logistique.js") },
  { id: "hangar", title: "HANGAR", icon: "rocket", accent: "192, 132, 252", load: () => import("./modules/hangar.js") },
  { id: "carte", title: "CARTE", icon: "planet", accent: "94, 234, 212", load: () => import("./modules/carte.js") },
  { id: "touches", title: "TOUCHES", icon: "keyboard", accent: "129, 140, 248", load: () => import("./modules/touches.js"), dans: "reglages" }, // pas de bouton à gauche : on y entre par RÉGLAGES
  { id: "reglages", title: "RÉGLAGES", icon: "cog", accent: "148, 163, 184", load: () => import("./modules/reglages.js"), bottom: true },
].filter((s) => !WEB || !["touches", "reglages", "carte"].includes(s.id)); // une tablette ne change ni les touches ni les réglages, et n'a pas encore la carte

// Anciens écrans réunis dans LOGISTIQUE : la voix, la raffinerie et les fenêtres les demandent encore par leur nom
const ANCIENS = { stock: "stock", fab: "plans", cargo: "cargo" };
const state = { current: null, mods: new Map(), manualAt: 0, suggest: null };

// Couleur vive de l'écran affiché. Le thème du vaisseau ne change que celle de COCKPIT : les autres servent de repère
const accentDe = (sp) => (sp.id === "bord" && accentTheme()) || sp.accent;
function accents() {
  const sp = SPACES.find((s) => s.id === state.current);
  if (sp) { document.body.style.setProperty("--acc-rgb", accentDe(sp)); document.body.style.setProperty("--acc", `rgb(${accentDe(sp)})`); }
  for (const b of $$(".rail-item")) { const s = SPACES.find((x) => x.id === b.dataset.space); if (s) b.style.setProperty("--sp", `rgb(${accentDe(s)})`); }
}
bus.on("theme", accents);

// ------------------------------------------------------------------ navigation
const chantiers = new Map(); // écrans en construction : un deuxième appui attend le même, il n'en monte pas un autre
let trajet = 0; // le dernier écran demandé l'emporte, même si un plus ancien finit de charger après
async function construire(sp) {
  const el = document.createElement("section");
  el.className = "space";
  el.id = "space-" + sp.id;
  $("#stage").appendChild(el);
  let m;
  try {
    m = { mod: (await sp.load()).default, el };
    await m.mod.mount(el);
  } catch (e) {
    console.error(e);
    el.innerHTML = `<div class="card"><p class="bad">Module ${esc(sp.title)} : ${esc(e.message)}</p></div>`;
    m = { mod: { frame() {}, show() {}, hide() {} }, el };
  }
  state.mods.set(sp.id, m);
  chantiers.delete(sp.id);
  return m;
}
async function go(id, { manual = false, view = null } = {}) {
  if (manual) { bus.emit("reveil"); bus.emit("navigue", id); }
  if (ANCIENS[id]) { view = view || ANCIENS[id]; id = "logistique"; }
  const sp = SPACES.find((s) => s.id === id);
  if (!sp && WEB && manual) toast("Ça se règle sur le PC", "");
  if (!sp || S("modules." + id) === false) return;
  const moi = ++trajet;
  if (manual) state.manualAt = performance.now();
  // Sans vue demandée : celle du contexte en cours (ex. train déjà sorti → APPROCHE)
  const ctx = currentContext();
  if (!view && ctx.space === id) view = ctx.view;
  let m = state.mods.get(id);
  if (!m) {
    if (!chantiers.has(id)) chantiers.set(id, construire(sp));
    m = await chantiers.get(id);
    if (moi !== trajet) return;
  }
  if (state.current && state.current !== id) {
    const prev = state.mods.get(state.current);
    prev.el.classList.remove("active");
    try { prev.mod.hide && prev.mod.hide(); } catch (e) { console.error(e); }
  }
  state.current = id;
  m.el.classList.add("active");
  accents();
  document.body.dataset.space = id;
  $$(".rail-item").forEach((b) => b.classList.toggle("active", b.dataset.space === (sp.dans || id)));
  if (state.suggest === id) setSuggest(null);
  mem.set("space", id);
  try { m.mod.show && m.mod.show({ view }); } catch (e) { console.error(e); }
  if (store.frame && m.mod.frame) m.mod.frame(store.frame);
}

// Écran de veille : l'écran caché derrière s'arrête, puis reprend
bus.on("veille", (la) => {
  const m = state.mods.get(state.current);
  if (!la) go(state.current);
  else if (m) try { m.mod.hide && m.mod.hide(); } catch (e) { console.error(e); }
});

function setSuggest(id) {
  state.suggest = id;
  $$(".rail-item").forEach((b) => b.classList.toggle("suggest", b.dataset.space === id && id !== state.current));
}

// Nouveau contexte de jeu → écran conseillé. Affichage seulement.
bus.on("context", ({ ctx }) => {
  if (!ctx.space) return;
  const target = ctx.space;
  const m = state.mods.get(target);
  if (target === state.current) { if (m && m.mod.setView && ctx.view && navAuto() !== "off" && performance.now() - (store.bordManualAt || -1e9) > 30000) m.mod.setView(ctx.view, { auto: true }); return; }
  // On ne quitte pas de force un écran de gestion (stock, réglages…) pendant qu'on s'en sert
  const busy = ["logistique", "hangar", "carte", "touches", "reglages"].includes(state.current) && performance.now() - state.manualAt < 120000;
  // Train sorti, ou décollage : APPROCHE vient tout de suite, même si tu viens de toucher un onglet
  if ((mayAutoSwitch() || (ctx.train && navAuto() !== "off")) && !busy) go(target, { view: ctx.view });
  else setSuggest(target);
});
bus.on("go", ({ id, manual, view }) => (id === "social" ? (S("modules.discord") !== false && openPanel("social")) : id === "volumes" ? openVolumes() : id === "spotify" ? (S("modules.spotify") !== false && openSpotify()) : go(id, { manual, view })));

// ------------------------------------------------------------------ rendu à chaque image
let raf = 0;
function schedule() { if (!raf) raf = requestAnimationFrame(render); }
function render() {
  raf = 0;
  const f = store.frame;
  const m = state.mods.get(state.current);
  if (m && m.mod.frame && f) { try { m.mod.frame(f); } catch (e) { console.error(e); } }
  renderBar(f);
  renderSide(f);
}
bus.on("frame", schedule);
bus.on("frame", journal.watch); // chacun son écoute : une erreur dans l'un (attrapée par le bus) n'arrête pas l'autre
bus.on("frame", edge.watch);
if (!WEB) { flightlog.init(); session.init(); } // journaux de vol et sessions, gardés pour toujours

// ------------------------------------------------------------------ barre d'état
let E = {}; // éléments de la barre et de la colonne mis à jour à chaque image, trouvés une fois pour toutes
function buildShell() {
  $("#rail").innerHTML = `<button class="logo" aria-label="Aide de Helm, dans le navigateur"><span class="emb" aria-hidden="true"><i class="lg-barre"></i><i class="lg-cap"></i><i class="lg-yeux"></i></span><b>HELM</b><small></small></button><div class="rail-items"></div><div class="rail-bottom"></div>`;
  for (const sp of SPACES) {
    if (sp.dans) continue;
    const b = document.createElement("button");
    b.className = "rail-item";
    b.dataset.space = b.dataset.mod = sp.id;
    b.innerHTML = `${icon(sp.icon)}<span>${sp.title}</span><i class="dot"></i>`;
    b.style.setProperty("--sp", `rgb(${accentDe(sp)})`);
    $(sp.bottom ? "#rail .rail-bottom" : "#rail .rail-items").appendChild(b);
  }
  onTap($("#rail"), ".rail-item[data-space]", (b) => go(b.dataset.space, { manual: true }));
  // COCKPIT porte le portrait du vaisseau piloté (modules/hologram.js). Sans vaisseau, à pied compris : l'Arrow. Tant qu'il n'est pas téléchargé, le petit vaisseau de Helm
  let portraits = {}, nefDe = null;
  const nef = () => {
    const v = store.frame && veh(store.frame), de = v ? v.class_name || v.name || "" : ""; if (de === nefDe) return; nefDe = de;
    const b = $('.rail-item[data-space="bord"]'), url = portraits[de] || portraits.defaut || "images/logo/cockpit.webp";
    if (b && /^(data:image\/webp|images\/logo\/)/.test(url)) b.firstElementChild.outerHTML = `<img class="ico nef" src="${url}" alt="" draggable="false">`;
  };
  const relisNef = () => { portraits = mem.get("portraits", {}) || {}; nefDe = null; nef(); };
  relisNef(); bus.on("portrait", relisNef); bus.on("frame", nef);
  if (mem.get("portrait", null)) mem.set("portrait", null); // l'ancienne image unique
  if (!portraits.defaut) setTimeout(() => { if (S("fleetyards.enabled", true) !== false) import("./modules/hologram.js").then(() => window.Hologram.logo()).catch((e) => console.warn("[holo] logo", e.message)); }, 7000); // une seule fois par PC

  tap($("#rail .logo"), () => aide()); // l'aide, à la page de l'écran affiché

  // Quitter : toujours visible en bas du rail, confirmé en maintenant (pas de fermeture par erreur)
  const quit = document.createElement("button");
  quit.className = WEB ? "rail-item" : "rail-quit";
  quit.innerHTML = WEB ? `${icon("cog")}<span>ÉCRAN</span>` : `${icon("quit")}<span>QUITTER</span>`;
  $("#rail .rail-bottom").appendChild(quit);
  if (WEB) tap(quit, ecran); else tap(quit, quitter);

  $("#bar").innerHTML = `
    <div class="b-ctx"><i class="b-dot"></i><div><b class="b-name">HELM</b><small class="b-sub">Démarrage…</small></div></div>
    <div class="b-loc" hidden>${icon("pin")}<span></span></div>
    <div class="b-alerts"></div><div class="b-pcalerts"></div><div class="b-pcalerts b-devalert"></div><div class="b-pcalerts b-fuelalert"></div>
    <button class="b-brake" aria-label="Desserrer le frein à main" hidden>${icon("brake")}<span>FREIN SERRÉ</span></button>
    <button class="b-min" aria-label="Minuteurs" hidden>${icon("history")}<b class="num"></b><span></span></button>
    <button class="ct-tab" aria-label="Contrat suivi">${icon("target")}<b class="num ct-n">00</b><span>CONTRATS</span></button>
    <button class="ct-tab b-session" aria-label="Revoir la dernière session" hidden>${icon("history")}<span>REVOIR LA SESSION</span></button>
    <div class="b-req" hidden><span class="label">DEMANDE</span>${reqBtns()}</div>
    <div class="b-spot" data-mod="spotify"></div>`;
  $("#side").innerHTML = `
    <div class="b-clock num">--:--</div>
    <div class="s-pc">
      <div class="s-row"><span class="label">CPU</span><b class="num s-cput">—</b><small class="num s-cpul">—</small></div>
      <div class="s-row"><span class="label">GPU</span><b class="num s-gput">—</b><small class="num s-gpul">—</small></div>
      <div class="s-row"><span class="label">RAM</span><b class="num s-ram">—</b><small></small></div>
    </div>
    <div class="s-vit">${[["hp", "SANTÉ", "life"], ["hunger", "FAIM", "heart"], ["thirst", "SOIF", "refuel"]].map(([k, l, i]) => `<div class="sv sv-${k}">${icon(i)}<span class="label">${l}</span><b class="num">—</b>${bar(null)}</div>`).join("")}</div>
    <div class="b-right">
      <div class="s-card s-dc off" data-mod="discord">
        <button class="s-dch b-dcopen" aria-label="Ouvrir Discord">${icon("chat")}<span class="s-dct"><b>DISCORD</b><small class="s-dcch">Non relié</small></span>${icon("chevron")}</button>
        <div class="s-dcb"><button class="s-btn b-discord" aria-label="Micro Discord">${icon("mic")}<span>MICRO</span></button>
        <button class="s-btn b-deaf" aria-label="Son Discord (casque)">${icon("headset")}<span>SON</span></button>
        <button class="s-btn b-live" aria-label="Go Live Discord">${icon("broadcast")}<span>LIVE</span></button></div>
      </div>
      <div class="b-bas"><button class="b-chip b-vol" aria-label="Volumes">${icon("music")}<span>SON</span></button>
      <button class="b-chip b-ot" data-mod="head" aria-label="Recentrer la tête" hidden>${icon("head")}<span>RECENTRER</span></button></div>
    </div>`;
  // Boutons toujours accessibles, quel que soit l'écran : micro et casque Discord, Go Live, recentrer la tête
  tap($(".b-discord"), async () => refus(await window.helm.discord.toggle("mute"), "Discord indisponible"));
  tap($(".b-deaf"), async () => refus(await window.helm.discord.toggle("deaf"), "Discord indisponible"));
  tap($(".b-live"), async () => { if (!refus(await window.helm.discord.golive(), "Go Live indisponible")) toast("Go Live : raccourci envoyé à Discord", "ok"); });
  tap($(".b-dcopen"), () => openPanel("social"));
  initBrake();
  tap($(".b-session"), () => bus.emit("revoir-session"));
  initMinuteur($(".b-min"));
  tap($(".b-vol"), openVolumes);
  onTap($(".b-req"), "[data-rq]", (b) => answerReq(b));
  initMiniPlayer($(".b-spot"));
  // Contrats : bouton dans la barre du haut (il ne couvre plus l'écran), le volet se déplie à droite
  const st = $("#stage");
  st.insertAdjacentHTML("beforeend", `<div id="notes"></div>
    <aside class="ct-drawer"><div class="ct-dh">${icon("target")}<h3>CONTRAT SUIVI</h3><span class="grow"></span><button class="ct-x">${icon("chevron")}</button></div><div class="ct-body"></div>
      <button class="btn ct-mobi">${icon("app")}<span>MOBIGLAS</span></button></aside>`);
  // Partager un contrat : le jeu n'a pas de commande pour ça. Ce bouton ouvre le mobiGlas (un appui), le partage se fait à la main
  tap($(".ct-mobi"), () => fire({ action: "mobiglas", label: "MobiGlas" }, $(".ct-mobi")));
  tap($(".ct-tab"), () => document.body.classList.toggle("ct-open"));
  tap($(".ct-x"), () => document.body.classList.remove("ct-open"));
  tap($(".b-ot"), async () => {
    const r = await window.helm.ht.center();
    if (r && r.ok === false) toast("Centrer : " + (r.msg || "échec"), "warn"); else toast("Tête centrée", "ok");
  });
  E = {
    dot: $(".b-dot"), nom: $(".b-name"), sous: $(".b-sub"), lieu: $(".b-loc"), lieuTxt: $(".b-loc span"), req: $(".b-req"), alertes: $(".b-alerts"), pc: $(".b-pcalerts"), carburant: $(".b-fuelalert"),
    heure: $(".b-clock"), cpuT: $(".s-cput"), cpuL: $(".s-cpul"), gpuT: $(".s-gput"), gpuL: $(".s-gpul"), ram: $(".s-ram"), tete: $(".b-ot"),
    vie: [["hp", "health"], ["hunger", "hunger"], ["thirst", "thirst"]].map(([k, src]) => ({ k, src, el: $(`.sv-${k}`), txt: $(`.sv-${k} b`), bar: $(`.sv-${k} .bar`) })),
    contrat: $(".ct-tab"), contratN: $(".ct-n"), contratTxt: $(".ct-body"),
  };
}

// Demande affichée par le jeu (invitation de groupe…) : la touche du jeu qui accepte ou refuse, réglée dans TOUCHES
const reqBtns = (txt = false) => `<button class="rq-b yes" data-rq="accept" aria-label="Accepter la demande du jeu">${icon("check")}${txt ? "<span>ACCEPTER</span>" : ""}</button><button class="rq-b no" data-rq="decline" aria-label="Refuser la demande du jeu">${icon("close")}${txt ? "<span>REFUSER</span>" : ""}</button>`;
async function answerReq(b) {
  const yes = b.dataset.rq === "accept", k = S("notif." + b.dataset.rq, "");
  if (!k) return toast(`« ${yes ? "Accepter" : "Refuser"} une demande » : touche à régler dans Réglages › Touches`, "warn");
  const r = await window.helm.keys.combo(k, 60);
  if (refus(r, "Échec")) return;
  if (r && r.demo) toast("Démo : rien n'est envoyé", "");
  flash(b, "sent", 260);
}

const ANN_FR = { pwr: "PUISSANCE", wpn: "ARMES", thr: "PROPULSEURS", shld: "BOUCLIERS", cool: "COOLERS", qdrv: "QUANTUM", radr: "RADAR", prox: "PROXIMITÉ", hit: "IMPACT", misl: "MISSILE" };
let alertKey = "";

function renderBar(f) {
  const st = store.status;
  const stale = st.state === "connected" && performance.now() - store.lastFrameAt > 2500;
  const [lvl, txt] = stale ? ["warn", "JEU SANS DONNÉES"] : titreJeu(st);
  setClass(E.dot, "b-dot " + lvl);
  const ctx = currentContext();
  setText(E.nom, st.state === "connected" ? ctx.name || "—" : txt);
  const v = f && veh(f);
  setText(E.sous, st.state === "connected" ? [ctx.mode, v ? nomAffiche(v) : ""].filter(Boolean).join(" · ") || txt : st.detail || "");
  // Lieu actuel, toujours visible
  const hier = lieux(f);
  setHidden(E.req, st.state !== "connected");
  setHidden(E.lieu, !hier.length);
  if (hier.length) setText(E.lieuTxt, hier.slice(-3).join("  ›  "));
  // Alertes actives du vaisseau (voyants MINOR / MAJOR)
  const an = v && v.annunciators;
  const act = an ? Object.keys(ANN_FR).filter((k) => annActive(an[k])) : [];
  const key = act.map((k) => k + an[k]).join("|");
  if (key !== alertKey) {
    alertKey = key;
    E.alertes.innerHTML = act.map((k) => `<span class="pill ${/MAJOR/.test(an[k]) ? "bad" : "warn"}${/FLASH/.test(an[k]) ? " flash" : ""}">${icon("alert")}${ANN_FR[k]}</span>`).join("");
  }
  document.body.classList.toggle("menu-open", !!(f && f.game && f.game.menu_open));
  fuelAlerts(v);
}

function renderClock() { setText(E.heure, new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })); }

bus.on("perf", (p) => {
  const deg = (x) => (x != null ? Math.round(x) + "°" : "—"), pc = (x) => (x != null ? Math.round(x) + "%" : "—");
  setText(E.cpuT, deg(p.cpu.temp)); setText(E.cpuL, pc(p.cpu.load));
  setText(E.gpuT, deg(p.gpu && p.gpu.temp)); setText(E.gpuL, pc(p.gpu && p.gpu.load));
  setText(E.ram, p.ram && p.ram.totalMb ? pc((p.ram.usedMb / p.ram.totalMb) * 100) : "—");
  E.cpuT.classList.toggle("hot", (p.cpu.temp || 0) >= 90);
  E.gpuT.classList.toggle("hot", !!(p.gpu && p.gpu.temp >= 83));
  pcAlerts(p);
});

// Alertes capteurs du PC : seuil dépassé pendant 10 s → voyant en haut + bandeau et annonce de la voix système (une fois,
// puis pas avant 5 min). Phrases fixes, préparées d'avance : dites tout de suite, même en jeu ; la valeur est à l'écran.
// Ce n'est pas Iris qui parle : le bandeau s'affiche donc qu'elle soit coupée ou non. gros : son titre, det : son détail.
const PC_AL = [
  { k: "cpuT", lbl: "CPU", get: (p) => p.cpu.temp, max: () => S("pcAlerts.cpuTemp", 90), u: "°", say: "Température du processeur élevée.", gros: "PROCESSEUR", det: "Regarde son refroidissement" },
  { k: "gpuT", lbl: "GPU", get: (p) => p.gpu && p.gpu.temp, max: () => S("pcAlerts.gpuTemp", 83), u: "°", say: "Température de la carte graphique élevée.", gros: "CARTE GRAPHIQUE", det: "Regarde ses ventilateurs" },
  { k: "gpuH", lbl: "GPU POINT CHAUD", get: (p) => p.gpu && p.gpu.hotspot, max: () => S("pcAlerts.gpuHot", 100), u: "°", say: "Point chaud de la carte graphique élevé.", gros: "POINT CHAUD", det: "Carte graphique" },
  { k: "vramT", lbl: "VRAM", get: (p) => p.gpu && p.gpu.vramTemp, max: () => S("pcAlerts.vramTemp", 100), u: "°", say: "Température de la mémoire vidéo élevée.", gros: "MÉMOIRE VIDÉO", det: "Carte graphique" },
  { k: "ram", lbl: "RAM", get: (p) => p.ram && p.ram.totalMb ? (p.ram.usedMb / p.ram.totalMb) * 100 : null, max: () => S("pcAlerts.ram", 92), u: "%", say: "Mémoire vive presque pleine.", gros: "MÉMOIRE VIVE", det: "Ferme ce qui ne te sert pas" },
  { k: "vram", lbl: "VRAM PLEINE", get: (p) => p.gpu && p.gpu.vramTotal ? (p.gpu.vramUsed / p.gpu.vramTotal) * 100 : null, max: () => S("pcAlerts.vram", 97), u: "%", say: "Mémoire vidéo saturée.", gros: "MÉMOIRE VIDÉO", det: "Baisse les textures du jeu" },
  { k: "disk", lbl: "DISQUE", get: (p) => { const d = ((p.sensors && p.sensors.others) || []).filter((o) => /drive|nvme|ssd|disque/i.test(o.sensor + " " + o.label)).map((o) => o.value); return d.length ? Math.max(...d) : null; }, max: () => S("pcAlerts.disk", 70), u: "°", say: "Température d'un disque élevée.", gros: "DISQUE", det: "Regarde son refroidissement" },
];
// Annonces système préparées d'avance (au démarrage, puis si tu changes de voix système ou de mode de voix)
let sysPrep = "";
bus.on("settings", () => {
  const k = S("voice.system", "systeme") + "|" + S("voice.mode", "neural");
  if (k === sysPrep) return;
  const first = !sysPrep;
  sysPrep = k; devPrep = "";
  setTimeout(() => prepareSystem(PC_AL.map((a) => a.say)), first ? 30000 : 1000);
});
// Manettes : une absente → voyant + annonce de la voix système (au démarrage et au lancement du jeu)
const devSay = (miss) => (miss.length === 1 ? `Manette absente : ${miss[0].name}.` : `${miss.length} manettes absentes.`);
let devPrep = "";
bus.on("dev", (r) => {
  const miss = r && r.profile ? r.items.filter((d) => !d.ok) : [];
  // Les annonces possibles pour tes manettes sont préparées d'avance
  const names = r && r.items ? r.items.map((d) => d.name).join("|") : "";
  if (names && names !== devPrep) { devPrep = names; prepareSystem(r.items.map((d) => devSay([d])).concat([2, 3].map((n) => devSay(new Array(n)))), 2); }
  const el = $(".b-devalert");
  if (el) el.innerHTML = miss.length ? `<span class="pill bad">${icon("alert")}MANETTE ABSENTE</span>` : "";
  if (miss.length) {
    const names = miss.map((d) => `js${d.js} ${d.name}`).join(", ");
    toast(`Manette absente : ${names}`, "warn");
    speakSystem(devSay(miss));
  }
});
// Carburant : hydrogène et quantum sous le seuil → voyant + annonce (une fois par passage sous le seuil)
const fuelSaid = { h2: false, qt: false };
let fuelKey = "";
function fuelAlerts(v) {
  const ins = v && v.flight && v.flight.instruments;
  const pilot = !!ins && jaugesFiables(v);
  const h2 = pilot && ins.hydrogen_fuel != null ? ins.hydrogen_fuel * 100 : null;
  const qt = pilot && ins.quantum_fuel != null ? ins.quantum_fuel * 100 : null;
  const lowH = h2 != null && h2 < S("fuel.h2", 15), lowQ = qt != null && qt < S("fuel.qt", 20);
  const key = `${lowH ? Math.round(h2) : ""}|${lowQ ? Math.round(qt) : ""}`;
  if (key !== fuelKey) {
    fuelKey = key;
    E.carburant.innerHTML = (lowH ? `<span class="pill warn">${icon("refuel")}HYDROGÈNE ${Math.round(h2)} %</span>` : "") + (lowQ ? `<span class="pill warn">${icon("quantum")}QUANTUM ${Math.round(qt)} %</span>` : "");
  }
  if (lowH && !fuelSaid.h2) { fuelSaid.h2 = true; bus.emit("carburant", { quoi: "Hydrogène", pct: Math.round(h2) }); }
  if (lowQ && !fuelSaid.qt) { fuelSaid.qt = true; bus.emit("carburant", { quoi: "Carburant quantique", pct: Math.round(qt) }); }
  if (h2 != null && h2 > S("fuel.h2", 15) + 5) fuelSaid.h2 = false;
  if (qt != null && qt > S("fuel.qt", 20) + 5) fuelSaid.qt = false;
}
const pcSince = {}, pcSaid = {};
let pcKey = "";
function pcAlerts(p) {
  if (S("pcAlerts.on", true) === false) { if (pcKey) { pcKey = ""; E.pc.innerHTML = ""; } return; }
  const t = Date.now(), act = [];
  for (const a of PC_AL) {
    const v = a.get(p);
    if (v == null || !Number.isFinite(v) || v < a.max()) { delete pcSince[a.k]; continue; }
    if (!pcSince[a.k]) pcSince[a.k] = t;
    if (t - pcSince[a.k] < 10000) continue;
    act.push({ a, v: Math.round(v) });
    if (t - (pcSaid[a.k] || 0) > 5 * 60000) { pcSaid[a.k] = t; speakSystem(a.say); bandeau({ id: "pc-" + a.k, ico: "thermo", titre: `${a.gros} À ${Math.round(v)} ${a.u === "%" ? "%" : "°C"}`, detail: a.det, sec: 8 }); }
  }
  const key = act.map((x) => x.a.k + x.v).join("|");
  if (key === pcKey) return;
  pcKey = key;
  E.pc.innerHTML = act.map((x) => `<span class="pill bad">${icon("thermo")}${x.a.lbl} ${x.v}${x.a.u}</span>`).join("");
}
bus.on("discord", (v) => {
  // Carte Discord de la colonne de droite : salon, micro / son / live. Les membres et qui parle : toucher la carte
  const on = v && v.status === "connected", mute = !!(v && v.settings && v.settings.mute), deaf = !!(v && v.settings && v.settings.deaf);
  const card = $(".s-dc");
  if (!card) return;
  card.classList.toggle("off", !on);
  setText($(".s-dcch"), !v ? "Non relié" : !on ? (v.status === "auth" ? "En attente d'accord" : "Non relié") : v.channel ? v.channel.name : "Pas dans un salon");
  const b = $(".b-discord"), d = $(".b-deaf");
  b.classList.toggle("muted", mute); d.classList.toggle("muted", deaf);
  setHtml(b, `${icon(mute ? "micOff" : "mic")}<span>${mute ? "COUPÉ" : "MICRO"}</span>`);
  setHtml(d, `${icon(deaf ? "headsetOff" : "headset")}<span>${deaf ? "SOURD" : "SON"}</span>`);
});
// Suivi de la tête : la puce CENTRER est verte quand le suivi tourne
bus.on("pose", (p) => {
  const b = $(".b-ot");
  if (b) setClass(b, "b-chip b-ot " + (p.state || "off"));
});
bus.on("status", (s) => { schedule(); if (!s || s.state !== "connected") edge.off(); });
// Modules non choisis à l'installation : leurs menus et boutons disparaissent (classe no-<module> sur body)
function applyModules() {
  const m = (store.settings && store.settings.modules) || {};
  for (const k of ["head", "voice", "ear", "ai", "discord", "spotify", "radio", "externe", "hangar", "tablette"]) document.body.classList.toggle("no-" + k, m[k] === false);
  // Taille de l'interface (Réglages › Écran) : tout est en rem, un seul facteur suffit
  const sc = parseFloat((store.settings && store.settings.display && store.settings.display.scale) || "1") || 1;
  // La taille normale remplit déjà toute la dalle (elle vaut l'ancienne « Grande ») : plus grand déborderait
  document.documentElement.style.setProperty("--ui-scale", sc < 1 ? "0.9" : "1");
}
bus.on("settings", applyModules);


// ------------------------------------------------------------------ fenêtres DISCORD et SON
// Le module est construit une fois, puis déplacé dans la fenêtre à chaque ouverture
const panels = {}; // promesses : deux appuis rapprochés attendent le même module
let ouverture = 0;
async function preparer(id) {
  const sp = { social: { load: () => import("./modules/social.js"), title: "Discord · chat", ico: "chat" } }[id];
  const mod = (await sp.load()).default, el = document.createElement("div");
  el.className = "panel-host panel-" + id;
  await mod.mount(el);
  return { mod, el, sp };
}
async function openPanel(id) {
  const moi = ++ouverture;
  panels[id] = panels[id] || preparer(id).catch((e) => { delete panels[id]; throw e; });
  const p = await panels[id];
  if (moi !== ouverture || p.ouvert) return;
  p.ouvert = true;
  sheet({ title: p.sp.title, ico: p.sp.ico, size: "lg", cls: "panel-sheet", body: (b) => { b.appendChild(p.el); p.mod.show && p.mod.show(); if (store.frame && p.mod.frame) p.mod.frame(store.frame); }, onClose: () => { p.ouvert = false; if (p.mod.hide) p.mod.hide(); } });
}
let volMixer = null;
function openVolumes() {
  sheet({ title: "Volumes", ico: "music", size: "lg", cls: "vol-sheet",
    body: (b) => { b.innerHTML = `<div class="vol-mixer"></div>`; volMixer = mountMixer(b.querySelector(".vol-mixer")); volMixer.start(); },
    onClose: () => { if (volMixer) volMixer.stop(); volMixer = null; } });
}

// ------------------------------------------------------------------ colonne de droite : état du personnage
function renderSide(f) {
  const vit = f && f.actor && f.actor.vitals;
  const gp = (k) => { const g = vit && vit[k]; return g && g.max > 0 ? g.current / g.max : null; };
  for (const { k, src, el, txt, bar: jauge } of E.vie) {
    const r = gp(src), lv = r == null ? "" : r < 0.25 ? "bad" : r < 0.5 ? "warn" : "ok";
    setText(txt, r == null ? "—" : Math.round(r * 100) + "%");
    setBar(jauge, r, lv);
    setClass(el, `sv sv-${k} ${lv}${r != null && r < 0.1 ? " crit" : ""}`);
  }
  // Recentrer la tête : seulement aux commandes (le suivi ne sert qu'en vol)
  setHidden(E.tete, !(f && veh(f) && f.actor && f.actor.state && f.actor.state.operator_mode));
  // Contrat suivi
  const c = contratDe(f);
  setHidden(E.contrat, state.current !== "bord");
  if (state.current !== "bord") document.body.classList.remove("ct-open");
  setText(E.contratN, c ? "01" : "00");
  E.contrat.classList.toggle("has", !!c);
  if (document.body.classList.contains("ct-open")) {
    const left = c && c.ends_at_unix_ms ? (c.ends_at_unix_ms - Date.now()) / 1000 : null;
    setHtml(E.contratTxt, !c ? `<p class="empty">Aucun contrat suivi. Suis-en un dans ton mobiGlas : il s'affichera ici.</p>`
      : `<div class="ct-card"><span class="label">${esc(c.giver_name || "CONTRAT")}</span><h2>${esc(c.title)}</h2>
        ${c.current_objective ? `<div class="ct-obj">${icon("target")}<span>${esc(c.current_objective.text)}</span></div>` : ""}
        <div class="ct-nums"><div><span class="label">OBJECTIFS</span><b class="num">${c.objectives_completed} / ${c.objectives_total}</b></div>
        <div><span class="label">TEMPS RESTANT</span><b class="num">${left == null ? "—" : left > 0 ? fmt.hms(left) : "EXPIRÉ"}</b></div></div>
        ${bar(c.objectives_total ? c.objectives_completed / c.objectives_total : null, "ok")}</div>`);
  }
}

// ------------------------------------------------------------------ notifications du jeu (en haut de l'écran)
bus.on("notify", ({ txt, lv, ico, ask }) => {
  const box = $("#notes");
  if (!box) return;
  const n = document.createElement("div");
  n.className = "note-pop " + (lv || "");
  n.innerHTML = `${icon(ico || "bubble")}<span>${esc(txt)}</span>${ask ? reqBtns(true) : ""}`;
  n.classList.toggle("ask", !!ask);
  box.prepend(n);
  while (box.children.length > 3) box.lastChild.remove();
  requestAnimationFrame(() => n.classList.add("in"));
  setTimeout(() => { n.classList.remove("in"); setTimeout(() => n.remove(), 300); }, ask ? 20000 : lv === "bad" ? 9000 : 6000);
  if (ask) onTap(n, "[data-rq]", async (b) => { await answerReq(b); n.remove(); });
  else tap(n, () => n.remove());
});
// ------------------------------------------------------------------ démarrage
// Erreur de la page : son détail part dans les logs (Réglages › Helm › Ouvrir les logs)
addEventListener("error", (e) => { if (e.error && e.error.stack) window.helm.app.logErreur(e.error.stack); });
addEventListener("unhandledrejection", (e) => window.helm.app.logErreur("promesse rejetée : " + ((e.reason && e.reason.stack) || e.reason)));
// Tablette : l'affichage et les boutons. La voix, l'écoute, la tête, les manettes et les journaux restent au PC
async function bootWeb() {
  window.HelmApp = { go: (id, o) => go(id, o || {}), store, iris: null };
  const la = mem.get("space", "bord"), start = ANCIENS[la] ? "logistique" : la;
  await go(SPACES.some((s) => s.id === start && S("modules." + s.id) !== false) ? start : "bord");
  document.body.classList.add("ready");
}
(async function boot() {
  demarrage();
  if (!WEB) requestAnimationFrame(() => requestAnimationFrame(() => window.helm.app.peint())); // la fenêtre dessine vraiment (index.js, veilleDessin)
  buildShell();
  if (WEB) initWeb();
  await initStore();
  initTheme(); // marque du vaisseau, ou thème choisi
  sonDemarrage();
  applyModules();
  trackContext();
  refinery.startWatch();
  await initDonnees();
  startGameNotes();
  suisReputations();
  renderClock();
  setInterval(renderClock, 10000);
  setInterval(() => { if (store.status.state === "connected") schedule(); }, 1000);
  suisSessions($(".b-session"));
  if (WEB) return bootWeb();
  const iris = startAssistant(), affiche = suisAjour();
  initPosition(); initMort(); initOxygene(); initHud(); initDemarrage(); initAtterrissage();
  initExterne();
  initClips();
  initVeille();
  initRapport();
  try { initHeadtrack(); } catch (e) { console.error("[suivi tête]", e); }
  try { initAxes(); } catch (e) { console.error("[axes]", e); }
  window.HelmApp = { go: (id, o) => go(id, o || {}), store, iris, flightlog };
  startSimulator();
  suisTablettes();
  // Raccourcis clavier du jeu repris dans Helm (le profil du jeu fait foi), quelques secondes après le démarrage
  const syncKeys = () => SPACES.find((s) => s.id === "touches").load().then((m) => m.autoTake && m.autoTake()).catch(() => {});
  setTimeout(syncKeys, 5000);
  // Les noms de tes vaisseaux, pour les questions à Iris sur ton hangar
  setTimeout(() => S("modules.hangar") !== false && import("./core/flotte.js").then((m) => m.amorce()), 8000);
  // Profil de touches enregistré ou exporté dans le jeu : Helm reprend aussitôt les nouvelles touches
  window.helm.binds.onChanged(syncKeys);
  // Helm est d'abord le tableau de bord du PC : il s'ouvre sur l'écran PC (la démo reprend le dernier écran)
  const start = new URLSearchParams(location.search).get("space") || (store.info && store.info.demo ? mem.get("space", "bord") : "pc");
  await go(ANCIENS[start] || SPACES.some((s) => s.id === start && S("modules." + s.id) !== false) ? start : "bord");
  document.body.classList.add("ready");
  demarragePret();
  if (affiche) setTimeout(affiche, 4000); // l'écran de démarrage est passé
  // Une nouvelle version de Helm passe avant tout : la suite attend sa réponse. Premier démarrage : « Bien démarrer », puis Discord et Spotify, s'ils ont été choisis à l'installation et ne sont pas encore reliés ; puis la fiche du
  // personnage, puis l'emplacement vide tant qu'elle n'est pas retrouvée, puis la lettre d'Iris
  setTimeout(() => import("./modules/version.js").then((m) => m.proposeVersion()).catch((e) => console.error("[version]", e)).then(() => import("./modules/tutoriel.js")).then((m) => m.premierTutoriel()).catch((e) => console.error("[bien démarrer]", e)).then(() => import("./modules/liaisons.js")).then((m) => m.premierDemarrage()).then((f) => void import("./modules/images60.js").then((m) => m.premierGuide(f)).catch((e) => console.error("[60 images]", e))).catch((e) => console.error("[liaisons]", e)).then(() => import("./modules/majjeu.js")).then((m) => m.suisMaj()).catch((e) => console.error("[maj du jeu]", e)).then(() => import("./modules/histoire.js")).then((m) => m.premiereHistoire()).catch((e) => console.error("[histoire]", e)).then(() => import("./core/retrouver.js")).then((m) => m.auDemarrage()).catch((e) => console.error("[emplacement]", e)).then(iris.premiereLettre), 4500);
  // Trouvée dans le profil du jeu, elle n'est à taper nulle part ; sinon, on dit où la créer
  if (store.status.state === "auth" && !store.status.cle && !store.info.demo) toast("Crée la passphrase dans les options du jeu (Comms) : Helm la trouvera tout seul", "warn");
})();
