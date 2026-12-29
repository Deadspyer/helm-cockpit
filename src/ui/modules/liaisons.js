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
      return step(1, id, "Créer ton application Discord", "Sur le PC : ouvre le portail, « New Application », un nom au choix (ex. Helm), accepte. Puis, dans OAuth2 › Redirects, ajoute « http://localhost » et enregistre.", btn("dcPortal", "Ouvrir le portail", "app"))
        + step(2, id, "Identifiant (Client ID)", "« Identifiant d'application » (General Information) ou « Identifiant du client » (OAuth2) : 17 à 20 chiffres. Touche Saisir, puis colle-le (Ctrl+V) ou tape-le.", `${id ? `<span class="pill ok">${esc(S("discord.clientId"))}</span>` : ""}${btn("dcId", "Saisir", "keyboard")}`)
        + step(3, sec, "Secret (Client Secret)", "Dans OAuth2 : « Réinitialiser la clé secrète », copie-la tout de suite, touche Saisir et colle-la (Ctrl+V). Elle est chiffrée sur ce PC.", `${pill(sec, "ENREGISTRÉ", "MANQUANT")}${btn("dcSecret", "Saisir", "keyboard")}`)
        + step(4, on, "Accepter dans Discord", v.status === "auth" ? "Discord affiche une demande d'autorisation : clique « Autoriser »." : on ? "C'est fait." : "Discord doit être ouvert : une demande d'autorisation apparaît, clique « Autoriser ».", on ? "" : btn("dcRetry", "Relancer", "refresh", "ghost"));
    },
  },
  spotify: {
    nom: "Spotify", icone: "music",
    faites() { const id = !!S("spotify.clientId"); return [id, id, this.relie(), !!(sp.test && sp.test.ok)]; },
    relie: () => (sp.info || {}).status === "connected",
    etapes() {
      const i = sp.info || {}, [id, , on, teste] = this.faites();
      return step(1, id, "Créer ton application Spotify", `Ouvre le tableau de bord, « Create app », un nom au choix (ex. Helm). Dans « Redirect URIs », ajoute exactement <b>${esc(i.redirect || "http://127.0.0.1:8975/callback")}</b>, coche « Web API », accepte et enregistre. C'est gratuit, mais il faut un compte Premium pour piloter la lecture.`, btn("spPortal", "Ouvrir le tableau de bord", "app"))
        + step(2, id, "Identifiant (Client ID)", "Dans ton application › Settings : « Client ID » (32 caractères). Touche Saisir, puis colle-le (Ctrl+V). Pas besoin du Client Secret.", `${id ? `<span class="pill ok">${esc(S("spotify.clientId").slice(0, 6))}…</span>` : ""}${btn("spId", "Saisir", "keyboard")}`)
        + step(3, on, "Relier à ton compte", i.status === "wait" ? "Une page Spotify s'est ouverte dans ton navigateur : clique « Accepter »." : on ? "C'est fait. Le jeton est chiffré sur ce PC." : "Ouvre une page Spotify dans ton navigateur : connecte-toi et accepte.", on ? btn("spOff", "Délier", "close", "ghost") : btn("spLink", "Relier", "link", id ? "" : "ghost"))
        + step(4, teste, "Vérifier la connexion", sp.test ? esc(sp.test.msg) : "Ouvre l'appli Spotify sur ce PC, puis teste : Helm vérifie ton compte et les lecteurs ouverts.", btn("spTest", "Tester", "refresh", on ? "" : "ghost"));
    },
  },
};

// Boutons des étapes. redessine : l'écran qui les montre
export const ACTES = {
  async dcPortal() { await H.discord.portal(); toast("Portail Discord ouvert dans ton navigateur", "ok"); },
  async dcId() { const v = await keyboard({ title: "Identifiant de l'application Discord", value: S("discord.clientId"), max: 30 }); if (v != null) await setSetting("discord.clientId", v.replace(/\D/g, "")); },
  async dcSecret() { const v = await keyboard({ title: "Secret de l'application Discord", max: 80 }); if (v) { await H.settings.setSecret("discordSecret", v); toast("Secret enregistré (chiffré)", "ok"); } },
  async dcRetry() { await setSetting("discord.clientId", S("discord.clientId")); toast("Nouvelle tentative de liaison…", ""); },
  async spPortal() { await H.spotify.portal(); toast("Tableau de bord Spotify ouvert dans ton navigateur", "ok"); },
  async spId() { const v = await keyboard({ title: "Client ID de ton application Spotify", value: S("spotify.clientId"), max: 40 }); if (v != null) { await setSetting("spotify.clientId", v.replace(/[^a-zA-Z0-9]/g, "")); sp.test = null; } },
  async spLink() { if (!S("spotify.clientId")) return toast("Saisis d'abord le Client ID", "warn"); const r = await H.spotify.connect(); if (r && r.ok === false) toast(r.msg, "warn"); else toast("Page Spotify ouverte dans ton navigateur", "ok"); },
  async spOff() { await H.spotify.disconnect(); sp.test = null; toast("Spotify délié", "ok"); },
  async spTest(redessine = () => {}) { sp.test = { ok: false, msg: "Test en cours…" }; redessine(); sp.test = await H.spotify.test(); toast(sp.test.msg, sp.test.ok ? "ok" : "warn"); },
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
    el.querySelector(".lia-etat").innerHTML = pill(L[quoi].relie(), `${L[quoi].nom.toUpperCase()} RELIÉ`, `${n}/4 ÉTAPES`);
    const fini = l.every((k) => L[k].relie()), b = f.el.querySelector(".sheet-foot .btn span");
    if (b) b.textContent = fini ? "Terminé" : "Plus tard";
  };
  const off = [];
  const f = sheet({
    title: "Relier " + l.map((k) => L[k].nom).join(" et "), ico: "link", size: "lg", cls: "lia", dismiss: false,
    body: (b) => {
      b.innerHTML = `<p class="lia-mot">À faire une seule fois. « Plus tard » ferme cette fenêtre : tout reste dans Réglages.</p>
        <div class="lia-tete">${l.length > 1 ? '<div class="lia-choix"></div>' : "<span></span>"}<span class="lia-etat"></span></div><div class="lia-etapes"></div>`;
      if (l.length > 1) segmented(b.querySelector(".lia-choix"), l.map((k) => ({ id: k, label: L[k].nom })), quoi, (v) => { quoi = v; dessine(); });
      onTap(b, "[data-a]", async (x) => { const a = ACTES[x.dataset.a]; if (a) { await a(dessine); dessine(); } });
    },
    actions: [{ label: "Plus tard", kind: "ghost", onTap: (close) => close(true) }],
    onClose: () => { el = null; off.forEach((x) => x()); if (!force) setSetting("accueil.liaisons", true); },
  });
  el = f.body;
  for (const e of ["discord", "spotify.lien", "settings"]) off.push(bus.on(e, dessine));
  dessine();
  return f;
}
