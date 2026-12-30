// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Réglages › Tablette et téléphone : allumer le partage, montrer le QR code, retirer un appareil (services/tablette.js).
import { esc, bus } from "../core/util.js";
import { icon } from "../core/icons.js";
import { tap } from "../core/touch.js";
import { toast, sheet, choose, numpad, confirmHold } from "../core/ui.js";
import { S, setSetting } from "../core/store.js";
import { qrSvg } from "../core/qr.js";
import { row, btn, pill } from "./liaisons.js";
import { dessin, seTourne, estTelephone } from "../core/appareils.js";

const T = window.helm.tablette;
let etat = null;

const quand = (t) => { const j = Math.floor((Date.now() - t) / 864e5); return j < 1 ? "today" : j < 2 ? "yesterday" : `on ${new Date(t).toLocaleDateString("en-GB")}`; };
// Un appareil : son dessin comme il est tenu en ce moment, son système, et s'il faut le tourner
function appareil(a) {
  const debout = a.sens === "debout" && seTourne(a.genre), sys = [a.marque, a.os === a.marque ? "" : a.os, a.nav].filter(Boolean).join(", ");
  return `<div class="set-row st ap-ligne">${dessin(a.genre, { sens: debout ? "debout" : "couche" })}<div class="set-l"><b>${esc(a.nom)}</b><small>${sys ? esc(sys) + ". " : ""}${a.enLigne ? `Open right now${a.ms != null ? `, ${Math.round(a.ms)} ms latency` : ""}.` : `Last seen ${quand(a.vu)}.`}</small></div>
    <div class="set-c">${!a.enLigne ? "" : !seTourne(a.genre) || estTelephone(a.genre) || !a.sens ? pill(true, "ONLINE", "") : pill(!debout, "LANDSCAPE", "TURN IT")}${btn("tabRetire:" + a.id, "Remove", "trash", "ghost")}</div></div>`;
}
const SENS = `<div class="ap-sens"><div>${dessin("tablette")}<div><b>Tablet: landscape</b><small>iPad or Android, same thing. In portrait, everything would be too small.</small></div></div>
  <div>${dessin("telephone", { sens: "debout" })}<div><b>Phone: portrait or landscape</b><small>One page at a time, big buttons, ◀ and ▶ to change page.</small></div></div></div>`;

export async function corps(val, sw) {
  etat = await T.etat();
  const on = etat.on, l = etat.appareils;
  return `<h2>Tablet and phone</h2>
    ${row("Helm on your tablet or phone", "The same dashboard in the browser of a tablet sitting next to you, or a small cockpit screen on your phone. On your network only, with the devices you allow. Nothing to install on them.", sw("tablette.on"), on ? "" : "st")}
    ${!on ? "" : `
    ${row("Status", etat.erreur ? esc(etat.erreur) : etat.actif ? `Ready on ${esc(etat.url)}` : "Starting…", pill(etat.actif, "READY", etat.erreur ? "STOPPED" : "…"), "st")}
    ${row("Add a device", "A QR code to scan with the device. It works once, for five minutes.", btn("tabCode", "Show the QR code", "plus"), "st")}
    ${SENS}
    <h3 class="set-sub" data-open="1" data-badge="${l.length || ""}">Allowed devices</h3>
    ${l.length ? l.map(appareil).join("") : `<p class="empty">None for now.</p>`}
    <h3 class="set-sub">Device can't find Helm?</h3>
    ${row("Windows Firewall", "The first time, Windows asks whether to allow Helm: accept. Network set to “Public”: also tick public networks, or switch it to “Private” (Settings, Network & internet, Ethernet). If you said no, remove Helm from the firewall's blocked apps, then turn sharing back on.", "", "st")}
    ${row("The same network", "It must be on the same router's Wi-Fi, not on the guest Wi-Fi.", "", "st")}
    ${etat.adresses.length > 1 ? row("This PC's address", "Several network cards: the one connected to your router.", val("tabAdresse", etat.ip)) : ""}
    ${row("Port", "Change it only if it's already taken. Your devices will have to scan a code again.", val("tabPort", String(S("tablette.port", 2960))))}
    ${row("Fixed address recommended", "If the PC's address changes, your devices will have to scan a code again. A reserved DHCP lease on your router avoids that.", "", "st")}`}`;
}

// Fenêtre du QR code : elle se ferme seule quand l'appareil est entré
let ouverte = null;
async function code() {
  const r = await T.code();
  if (!r || r.ok === false) return toast((r && r.msg) || "Not possible", "warn");
  let t = 0;
  ouverte = sheet({
    title: "Add a device", ico: "app", size: "md", cls: "tab-code",
    onClose: () => { clearInterval(t); ouverte = null; T.annule(); },
    body: (el) => {
      const dessine = (x) => {
        el.innerHTML = `<div class="tab-qr">${qrSvg(x.url)}</div><div class="tab-dit"><p>Open the camera on the tablet or phone and point it at the QR code, then tap the link.</p>
          <p>No camera: open <b>${esc(x.url.split("/#")[0])}</b> in its browser and type</p><b class="num tab-txt">${esc(x.code)}</b><small class="dim tab-fin"></small><div class="tab-sens">${dessin("tablette", { anime: true })}<span>Tablet in landscape. Phone whichever way you like.</span></div><button class="btn small ghost tab-neuf" hidden>${icon("refresh")}<span>Another code</span></button></div>`;
        const fin = el.querySelector(".tab-fin"), neuf = el.querySelector(".tab-neuf");
        const compte = () => {
          const s = Math.max(0, Math.round((x.fin - Date.now()) / 1000));
          fin.textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} left, for one device only` : "This code is no longer valid";
          neuf.hidden = !!s; el.classList.toggle("fini", !s);
        };
        compte(); clearInterval(t); t = setInterval(compte, 1000);
        tap(neuf, async () => { const y = await T.code(); if (y && y.ok) dessine(y); else toast((y && y.msg) || "Not possible", "warn"); });
      };
      dessine(r);
    },
  });
}

export const ACTES_TAB = {
  tabCode: code,
  async tabAdresse() { const v = await choose({ title: "This PC's address", ico: "link", value: etat.ip, items: etat.adresses.map((a) => ({ id: a.ip, label: a.ip, sub: a.nom + (a.virtuelle ? " (virtual adapter)" : ""), icon: "link" })) }); if (v) await setSetting("tablette.adresse", v); },
  async tabPort() { const r = await numpad({ title: "Sharing port", value: S("tablette.port", 2960), min: 1024, max: 65535, presets: [2960, 8060, 8960] }); if (r) await setSetting("tablette.port", Math.round(r.value)); },
};
export async function retire(id) {
  const a = etat && etat.appareils.find((x) => x.id === id);
  if (a && await confirmHold({ title: `Remove ${a.nom}?`, text: "It loses access to Helm right away. It will need a new code to come back.", label: "Hold to remove", ico: "trash" })) { await T.retire(id); toast(`${a.nom} removed`, "ok"); }
}

// Appelé une fois au démarrage de Helm : un appareil qui entre s'annonce, quel que soit l'écran
export function suis() {
  T.onAjoute((nom) => { if (ouverte) ouverte.close(true); toast(`${nom} now has access to Helm`, "ok"); });
  let k = "";
  T.onEtat((e) => { etat = e; const n = JSON.stringify([e.actif, e.erreur, e.ip, e.port, e.appareils.map((a) => [a.id, a.enLigne, a.sens, a.os, a.nav])]); if (n !== k) { k = n; bus.emit("tablette", e); } });
}
