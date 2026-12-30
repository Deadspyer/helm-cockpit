// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Relier Discord et Spotify : les mêmes étapes dans Réglages et dans la fenêtre du premier démarrage.
// Cette fenêtre ne s'ouvre qu'une fois, pour les modules choisis à l'installation et pas encore reliés.
import { esc, bus } from "../core/util.js";
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { toast, sheet, keyboard, segmented } from "../core/ui.js";
import { store, S, setSetting } from "../core/store.js";

const H = window.helm;

// ------------------------------------------------------------------ briques de formulaire (Réglages s'en sert aussi)
export const row = (label, sub, ctl, cls = "") => `<div class="set-row ${cls}"><div class="set-l"><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</div><div class="set-c">${ctl}</div></div>`;
export const btn = (a, label, ic, kind = "") => `<button class="btn small ${kind}" data-a="${a}">${ic ? icon(ic) : ""}<span>${label}</span></button>`;
export const pill = (ok, yes, no) => `<span class="pill ${ok ? "ok" : "warn"}">${ok ? yes : no}</span>`;
// Étape d'une liaison : numérotée, cochée une fois faite
const step = (n, done, title, sub, ctl) => row(`<span class="step-n${done ? " done" : ""}">${done ? icon("check") : n}</span>${title}`, sub, ctl, "step" + (done && n < 4 ? " fini" : ""));

// ------------------------------------------------------------------ étapes
export const sp = { info: null, test: null }; // Spotify : son état, et le dernier essai
const secret = () => !!((store.settings.secrets || {}).discordSecret);
export const L = {
  discord: {
    nom: "Discord", icone: "headset",
    faites() { const on = this.relie(), id = !!S("discord.clientId"); return [id, id, secret(), on]; },
    relie: () => (store.voice || {}).status === "connected",
    etapes() {
      const v = store.voice || {}, [id, , sec, on] = this.faites();
      return step(1, id, "Create your Discord application", "On the PC: open the portal, “New Application”, any name you like (e.g. Helm), accept. Then, in OAuth2 › Redirects, add “http://localhost” and save.", btn("dcPortal", "Open the portal", "app"))
        + step(2, id, "Client ID", "“Application ID” (General Information) or “Client ID” (OAuth2): 17 to 20 digits. Tap Set, then paste it (Ctrl+V) or type it.", `${id ? `<span class="pill ok">${esc(S("discord.clientId"))}</span>` : ""}${btn("dcId", "Set", "keyboard")}`)
        + step(3, sec, "Client Secret", "In OAuth2: “Reset Secret”, copy it right away, tap Set and paste it (Ctrl+V). It's encrypted on this PC.", `${pill(sec, "SAVED", "MISSING")}${btn("dcSecret", "Set", "keyboard")}`)
        + step(4, on, "Accept in Discord", v.status === "auth" ? "Discord is showing an authorization request: click “Authorize”." : on ? "Done." : "Discord must be open: an authorization request appears, click “Authorize”.", on ? "" : btn("dcRetry", "Retry", "refresh", "ghost"));
    },
  },
  spotify: {
    nom: "Spotify", icone: "music",
    faites() { const id = !!S("spotify.clientId"); return [id, id, this.relie(), !!(sp.test && sp.test.ok)]; },
    relie: () => (sp.info || {}).status === "connected",
    etapes() {
      const i = sp.info || {}, [id, , on, teste] = this.faites();
      return step(1, id, "Create your Spotify app", `Open the dashboard, “Create app”, any name you like (e.g. Helm). Under “Redirect URIs”, add exactly <b>${esc(i.redirect || "http://127.0.0.1:8975/callback")}</b>, tick “Web API”, accept and save. It's free, but you need a Premium account to control playback.`, btn("spPortal", "Open the dashboard", "app"))
        + step(2, id, "Client ID", "In your app › Settings: “Client ID” (32 characters). Tap Set, then paste it (Ctrl+V). The Client Secret isn't needed.", `${id ? `<span class="pill ok">${esc(S("spotify.clientId").slice(0, 6))}…</span>` : ""}${btn("spId", "Set", "keyboard")}`)
        + step(3, on, "Connect your account", i.status === "wait" ? "A Spotify page has opened in your browser: click “Agree”." : on ? "Done. The token is encrypted on this PC." : "Opens a Spotify page in your browser: log in and accept.", on ? btn("spOff", "Disconnect", "close", "ghost") : btn("spLink", "Connect", "link", id ? "" : "ghost"))
        + step(4, teste, "Check the connection", sp.test ? esc(sp.test.msg) : "Open the Spotify app on this PC, then test: Helm checks your account and the open players.", btn("spTest", "Test", "refresh", on ? "" : "ghost"));
    },
  },
};

// Boutons des étapes. redessine : l'écran qui les montre
export const ACTES = {
  async dcPortal() { await H.discord.portal(); toast("Discord portal opened in your browser", "ok"); },
  async dcId() { const v = await keyboard({ title: "Discord application ID", value: S("discord.clientId"), max: 30 }); if (v != null) await setSetting("discord.clientId", v.replace(/\D/g, "")); },
  async dcSecret() { const v = await keyboard({ title: "Discord application secret", max: 80 }); if (v) { await H.settings.setSecret("discordSecret", v); toast("Secret saved (encrypted)", "ok"); } },
  async dcRetry() { await setSetting("discord.clientId", S("discord.clientId")); toast("Trying to connect again…", ""); },
  async spPortal() { await H.spotify.portal(); toast("Spotify dashboard opened in your browser", "ok"); },
  async spId() { const v = await keyboard({ title: "Your Spotify app's Client ID", value: S("spotify.clientId"), max: 40 }); if (v != null) { await setSetting("spotify.clientId", v.replace(/[^a-zA-Z0-9]/g, "")); sp.test = null; } },
  async spLink() { if (!S("spotify.clientId")) return toast("Enter the Client ID first", "warn"); const r = await H.spotify.connect(); if (r && r.ok === false) toast(r.msg, "warn"); else toast("Spotify page opened in your browser", "ok"); },
  async spOff() { await H.spotify.disconnect(); sp.test = null; toast("Spotify disconnected", "ok"); },
  async spTest(redessine = () => {}) { sp.test = { ok: false, msg: "Testing…" }; redessine(); sp.test = await H.spotify.test(); toast(sp.test.msg, sp.test.ok ? "ok" : "warn"); },
};

H.spotify.info().then((i) => { sp.info = i; bus.emit("spotify.lien", i); }).catch(() => {});
H.spotify.onStatus((i) => { sp.info = i; bus.emit("spotify.lien", i); });

// ------------------------------------------------------------------ premier démarrage
const aRelier = () => Object.keys(L).filter((k) => S("modules." + k) !== false && !S(k + ".clientId"));

export function premierDemarrage({ force = false } = {}) {
  const l = force ? Object.keys(L) : aRelier();
  if (!l.length || (!force && (S("accueil.liaisons") || (store.info && store.info.demo)))) return null;
  let quoi = l[0], el = null;
  const dessine = () => {
    if (!el) return;
    el.querySelector(".lia-etapes").innerHTML = L[quoi].etapes();
    const n = L[quoi].faites().filter(Boolean).length;
    el.querySelector(".lia-etat").innerHTML = pill(L[quoi].relie(), `${L[quoi].nom.toUpperCase()} CONNECTED`, `${n}/4 STEPS`);
    const fini = l.every((k) => L[k].relie()), b = f.el.querySelector(".sheet-foot .btn span");
    if (b) b.textContent = fini ? "Done" : "Later";
  };
  const off = [];
  const f = sheet({
    title: "Connect " + l.map((k) => L[k].nom).join(" and "), ico: "link", size: "lg", cls: "lia", dismiss: false,
    body: (b) => {
      b.innerHTML = `<p class="lia-mot">You only do this once. “Later” closes this window: it all stays in Settings.</p>
        <div class="lia-tete">${l.length > 1 ? '<div class="lia-choix"></div>' : "<span></span>"}<span class="lia-etat"></span></div><div class="lia-etapes"></div>`;
      if (l.length > 1) segmented(b.querySelector(".lia-choix"), l.map((k) => ({ id: k, label: L[k].nom })), quoi, (v) => { quoi = v; dessine(); });
      onTap(b, "[data-a]", async (x) => { const a = ACTES[x.dataset.a]; if (a) { await a(dessine); dessine(); } });
    },
    actions: [{ label: "Later", kind: "ghost", onTap: (close) => close(true) }],
    onClose: () => { el = null; off.forEach((x) => x()); if (!force) setSetting("accueil.liaisons", true); },
  });
  el = f.body;
  for (const e of ["discord", "spotify.lien", "settings"]) off.push(bus.on(e, dessine));
  dessine();
  return f;
}
