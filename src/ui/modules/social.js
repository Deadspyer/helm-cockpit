// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Panneau « Discord · chat » : phrases rapides (tapées dans le chat du jeu, un appui = une ligne),
// Discord : qui parle dans le salon, micro, son, Go Live. Les émotes sont dans COCKPIT (à pied), les volumes dans SON.
import { esc, setText, setClass, setHtml, flash, norm, bus, mem } from "../core/util.js";
import { icon } from "../core/icons.js";
import { tap, onTap, longPress } from "../core/touch.js";
import { toast, keyboard, choose } from "../core/ui.js";
import { store, S, setSetting } from "../core/store.js";
import { EMOTE_CATS, tapCommand } from "../data/emotes.js";

const H = window.helm;
let root;
const q = (s) => root.querySelector(s);

// ------------------------------------------------------------------ envoi dans le chat
let sending = false;
async function say(text, el) {
  if (sending) return;
  sending = true;
  // Canal voulu ≠ canal où Helm croit que le chat est : un Tab avant d'écrire
  const want = mem.get("chat.want", "global"), cur = mem.get("chat.cur", "global");
  const r = await H.keys.chat(text, want !== cur ? 1 : 0);
  if (!(r && r.ok === false) && !(r && r.demo)) mem.set("chat.cur", want);
  sending = false;
  if (r && r.ok === false) { toast(r.msg || "Envoi impossible", "warn"); flash(el, "refused", 450); }
  else { if (text.startsWith("/")) bus.emit("emote", text); flash(el, "sent", 450); if (r && r.demo) toast(`Démo : « ${text} » non envoyé`, ""); }
}

// ------------------------------------------------------------------ phrases rapides
const quick = () => S("social.quick", []);
function drawQuick() {
  const html = quick().map((t, i) => `<button class="qc" data-i="${i}">${icon("bubble")}<span>${esc(t)}</span></button>`).join("")
    + `<button class="qc add" data-add="1">${icon("plus")}<span>Ajouter</span></button>`;
  setHtml(q(".qc-list"), html);
}
async function writeLine() {
  const t = await keyboard({ title: "Message dans le chat du jeu", placeholder: "Texte ou commande (/wave1…)", okLabel: "Envoyer", ico: "chat", max: 200,
    suggest: (v) => (v.startsWith("/") ? EMOTE_CATS.flatMap((c) => c.items.map((e) => tapCommand(e))).filter((c) => c.startsWith(norm(v))) : quick().filter((x) => norm(x).includes(norm(v)))) });
  if (t) say(t);
}

// ------------------------------------------------------------------ Discord
const DC_ST = { connected: "CONNECTÉ", offline: "HORS LIGNE", auth: "AUTORISATION…", config: "À CONFIGURER", off: "—", connecting: "CONNEXION…" };
function drawDiscord(v) {
  if (!root) return;
  const on = v && v.status === "connected";
  setText(q(".dc-st"), v ? DC_ST[v.status] || v.status : "—");
  setClass(q(".dc-st"), "pill dc-st " + (on ? "ok" : v && v.status === "config" ? "warn" : ""));
  setText(q(".dc-chan"), !v ? "—" : !on ? v.detail || "" : v.channel ? v.channel.name : "Pas dans un salon vocal");
  const members = on && v.members ? v.members : [];
  const html = members.map((m) => `<li class="${m.speaking ? "speaking" : ""}${m.muted || m.deafened ? " muted" : ""}">
      <span class="dc-av">${m.avatar ? `<img src="${esc(m.avatar)}" alt="">` : esc(m.name.slice(0, 1).toUpperCase())}</span>
      <span class="dc-name">${esc(m.name)}</span>
      <span class="dc-ic">${m.deafened ? icon("headsetOff") : m.muted ? icon("micOff") : m.speaking ? icon("broadcast") : ""}</span></li>`).join("")
    || `<li class="empty">${on ? "Personne d'autre dans le salon" : "Liste des membres indisponible"}</li>`;
  setHtml(q(".dc-list"), html);
  const s = (v && v.settings) || {};
  const keyOnly = !on && !store.info.demo;
  const mute = q(".dc-mute"), deaf = q(".dc-deaf");
  mute.classList.toggle("off", !!s.mute); deaf.classList.toggle("off", !!s.deaf);
  mute.innerHTML = `${icon(s.mute ? "micOff" : "mic")}<b>${s.mute ? "MICRO COUPÉ" : "MICRO"}</b><small>${keyOnly ? (S("discord.muteKey") ? "raccourci " + esc(S("discord.muteKey")) : "non réglé") : "touche pour couper"}</small>`;
  deaf.innerHTML = `${icon(s.deaf ? "headsetOff" : "headset")}<b>${s.deaf ? "SON COUPÉ" : "CASQUE"}</b><small>${keyOnly ? (S("discord.deafKey") ? "raccourci " + esc(S("discord.deafKey")) : "non réglé") : "touche pour couper"}</small>`;
  const gl = S("discord.goLiveKey");
  q(".dc-live small").textContent = gl ? "raccourci " + gl : "à régler (Réglages › Mes applications › Discord)";
  q(".dc-live").classList.toggle("disabled", !gl);
}

// Choisir un salon vocal au doigt : serveur, puis salon (ou quitter le salon)
async function pickChannel() {
  const v = store.voice;
  if (!v || v.status !== "connected") return toast(v && v.status === "config" ? "Relie d'abord Discord (Réglages › Mes applications › Discord)" : "Discord n'est pas connecté", "warn");
  const g = await H.discord.guilds();
  if (!g || !g.ok) return toast((g && g.msg) || "Liste des serveurs indisponible", "warn");
  const items = [...(v.channel ? [{ id: "__leave", label: "Quitter le salon", sub: v.channel.name, icon: "close" }] : []), ...g.guilds.map((x) => ({ id: x.id, label: x.name, icon: "people" }))];
  const gid = await choose({ title: "Serveur Discord", items, search: g.guilds.length > 8, ico: "headset", empty: "Aucun serveur" });
  if (!gid) return;
  if (gid === "__leave") { const r = await H.discord.join(null); return toast(r && r.ok ? "Salon quitté" : (r && r.msg) || "Échec", r && r.ok ? "ok" : "warn"); }
  const c = await H.discord.channels(gid);
  if (!c || !c.ok) return toast((c && c.msg) || "Liste des salons indisponible", "warn");
  const name = (g.guilds.find((x) => x.id === gid) || {}).name || "";
  const cid = await choose({ title: "Salon vocal · " + name, items: c.channels.map((x) => ({ id: x.id, label: x.name, icon: "headset" })), value: v.channel && v.channel.id, search: c.channels.length > 10, ico: "headset", empty: "Aucun salon vocal sur ce serveur" });
  if (!cid) return;
  const r = await H.discord.join(cid);
  toast(r && r.ok ? "Connexion au salon…" : (r && r.msg) || "Impossible de rejoindre ce salon", r && r.ok ? "ok" : "warn");
}

// ------------------------------------------------------------------ montage
function mount(el) {
  root = el;
  el.innerHTML = `
  <div class="sp-head"><h1>SOCIAL<small>Discord · chat</small></h1><span class="grow"></span>
    <span class="pill so-fg">${icon("eye")}<span></span></span></div>
  <div class="sp-body so-grid">
    <div class="so-side">
      <div class="card so-discord"><div class="card-h">${icon("headset")}<h3>Discord</h3><span class="grow"></span><span class="pill dc-st">—</span></div>
        <button class="dc-pick">${icon("headset")}<span class="dc-chan">—</span><small>CHANGER</small>${icon("chevron")}</button>
        <ul class="dc-list scroll"></ul>
        <div class="dc-ctl"><button class="dc-btn dc-mute"></button><button class="dc-btn dc-deaf"></button>
          <button class="dc-btn dc-live">${icon("broadcast")}<b>GO LIVE</b><small></small></button></div></div>
      <div class="card so-quick"><div class="card-h">${icon("chat")}<h3>Chat</h3><span class="grow"></span>
        <div class="chan"><button class="btn small ghost" data-chan="global">GLOBAL</button><button class="btn small ghost" data-chan="party">GROUPE</button></div>
        <button class="btn small so-write">${icon("keyboard")}<span>ÉCRIRE</span></button></div>
        <div class="qc-list"></div></div>
    </div>
  </div>`;
  // Appui court = envoi ; appui long = modifier la phrase (l'envoi est alors annulé)
  let suppress = false; // l'appui long a déjà agi : le relâcher n'envoie rien
  const qcl = q(".qc-list");
  qcl.addEventListener("pointerdown", () => { suppress = false; }, true);
  onTap(q(".qc-list"), ".qc", async (b) => {
    if (b.dataset.add) {
      const t = await keyboard({ title: "Nouvelle phrase rapide", placeholder: "ex. J'arrive dans 5 min", okLabel: "Ajouter", ico: "bubble", max: 120 });
      if (t) await setSetting("social.quick", [...quick(), t]);
      return drawQuick();
    }
    if (suppress) return;
    say(quick()[Number(b.dataset.i)], b);
  });
  longPress(qcl, 650, async (e) => {
    const b = e.target.closest(".qc[data-i]");
    if (!b) return;
    suppress = true;
    const i = Number(b.dataset.i), t = quick()[i];
    const r = await keyboard({ title: "Modifier la phrase (vide = supprimer)", value: t, okLabel: "Enregistrer", ico: "edit", max: 120 });
    if (r === null) return;
    const list = [...quick()];
    if (r) list[i] = r; else list.splice(i, 1);
    await setSetting("social.quick", list);
    drawQuick();
  });
  tap(q(".so-write"), writeLine);
  tap(q(".dc-mute"), async () => { const r = await H.discord.toggle("mute"); if (r && (r.ok === false || r.error)) toast(r.msg || r.error, "warn"); });
  tap(q(".dc-deaf"), async () => { const r = await H.discord.toggle("deaf"); if (r && (r.ok === false || r.error)) toast(r.msg || r.error, "warn"); });
  tap(q(".dc-pick"), pickChannel);
  tap(q(".dc-live"), async () => { const r = await H.discord.golive(); if (r && r.ok === false) toast(r.msg, "warn"); else toast(r && r.demo ? "Démo : raccourci Go Live non envoyé" : "Go Live : raccourci envoyé à Discord", "ok"); });
  bus.on("discord", drawDiscord);
  // Canal du chat : un appui choisit où partira le prochain message ; appui long = « le jeu y est déjà » (rien n'est envoyé)
  const paintChan = () => q(".chan").querySelectorAll("[data-chan]").forEach((b) => b.classList.toggle("on", b.dataset.chan === mem.get("chat.want", "global")));
  onTap(q(".chan"), "[data-chan]", (b) => { mem.set("chat.want", b.dataset.chan); paintChan(); });
  q(".chan").querySelectorAll("[data-chan]").forEach((b) => longPress(b, 600, () => { mem.set("chat.want", b.dataset.chan); mem.set("chat.cur", b.dataset.chan); paintChan(); toast("Canal recalé : " + (b.dataset.chan === "party" ? "groupe" : "global"), "ok"); }));
  paintChan();
  bus.on("settings", () => { drawQuick(); drawDiscord(store.voice); });
  drawQuick();
  H.discord.get().then((v) => { if (v) store.voice = v; drawDiscord(store.voice); });
}

export default {
  id: "social",
  mount,
  show() { drawDiscord(store.voice); },
  hide() {},
  frame(f) {
    const inGame = f && f.game && f.game.state === "GAME_STATE_IN_GAME";
    const p = q(".so-fg");
    p.classList.toggle("warn", !inGame);
    setText(p.querySelector("span"), inGame ? "Chat du jeu prêt" : "Jeu non connecté");
  },
};
