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

const quand = (t) => { const j = Math.floor((Date.now() - t) / 864e5); return j < 1 ? "aujourd'hui" : j < 2 ? "hier" : `le ${new Date(t).toLocaleDateString("fr-FR")}`; };
// Un appareil : son dessin comme il est tenu en ce moment, son système, et s'il faut le tourner
function appareil(a) {
  const debout = a.sens === "debout" && seTourne(a.genre), sys = [a.marque, a.os === a.marque ? "" : a.os, a.nav].filter(Boolean).join(", ");
  return `<div class="set-row st ap-ligne">${dessin(a.genre, { sens: debout ? "debout" : "couche" })}<div class="set-l"><b>${esc(a.nom)}</b><small>${sys ? esc(sys) + ". " : ""}${a.enLigne ? `Ouvert en ce moment${a.ms != null ? `, liaison à ${Math.round(a.ms)} ms` : ""}.` : `Vu ${quand(a.vu)}.`}</small></div>
    <div class="set-c">${!a.enLigne ? "" : !seTourne(a.genre) || estTelephone(a.genre) || !a.sens ? pill(true, "EN LIGNE", "") : pill(!debout, "BON SENS", "À COUCHER")}${btn("tabRetire:" + a.id, "Retirer", "trash", "ghost")}</div></div>`;
}
const SENS = `<div class="ap-sens"><div>${dessin("tablette")}<div><b>Tablette : couchée</b><small>iPad ou Android, pareil. Debout, tout serait trop petit.</small></div></div>
  <div>${dessin("telephone", { sens: "debout" })}<div><b>Téléphone : debout ou couché</b><small>Une page à la fois, de gros boutons, ◀ et ▶ pour changer de page.</small></div></div></div>`;

export async function corps(val, sw) {
  etat = await T.etat();
  const on = etat.on, l = etat.appareils;
  return `<h2>Tablette et téléphone</h2>
    ${row("Helm sur ta tablette ou ton téléphone", "Le même tableau de bord dans le navigateur d'une tablette posée à côté, ou un petit écran de cockpit sur ton téléphone. Sur ton réseau seulement, avec les appareils que tu autorises. Rien à installer dessus.", sw("tablette.on"), on ? "" : "st")}
    ${!on ? "" : `
    ${row("État", etat.erreur ? esc(etat.erreur) : etat.actif ? `Prêt sur ${esc(etat.url)}` : "Démarrage…", pill(etat.actif, "PRÊT", etat.erreur ? "ARRÊTÉ" : "…"), "st")}
    ${row("Ajouter un appareil", "Un QR code à scanner avec l'appareil. Il sert une fois, pendant cinq minutes.", btn("tabCode", "Montrer le QR code", "plus"), "st")}
    ${SENS}
    <h3 class="set-sub" data-open="1" data-badge="${l.length || ""}">Appareils autorisés</h3>
    ${l.length ? l.map(appareil).join("") : `<p class="empty">Aucun pour l'instant.</p>`}
    <h3 class="set-sub">L'appareil ne trouve pas Helm ?</h3>
    ${row("Le pare-feu de Windows", "La première fois, Windows demande s'il autorise Helm : accepte. Réseau classé « Public » : coche aussi les réseaux publics, ou passe-le en « Privé » (Paramètres, Réseau et Internet, Ethernet). Si tu as refusé, retire Helm des applications bloquées du pare-feu, puis rallume le partage.", "", "st")}
    ${row("Le même réseau", "Il doit être sur le Wi-Fi de la même box, pas sur le Wi-Fi invité.", "", "st")}
    ${etat.adresses.length > 1 ? row("Adresse de ce PC", "Plusieurs cartes réseau : celle de ta box.", val("tabAdresse", etat.ip)) : ""}
    ${row("Port", "À changer seulement s'il est déjà pris. Tes appareils devront rescanner un code.", val("tabPort", String(S("tablette.port", 2960))))}
    ${row("Adresse fixe conseillée", "Si l'adresse du PC change, tes appareils devront rescanner un code. Un bail DHCP réservé dans ta box l'évite.", "", "st")}`}`;
}

// Fenêtre du QR code : elle se ferme seule quand l'appareil est entré
let ouverte = null;
async function code() {
  const r = await T.code();
  if (!r || r.ok === false) return toast((r && r.msg) || "Impossible", "warn");
  let t = 0;
  ouverte = sheet({
    title: "Ajouter un appareil", ico: "app", size: "md", cls: "tab-code",
    onClose: () => { clearInterval(t); ouverte = null; T.annule(); },
    body: (el) => {
      const dessine = (x) => {
        el.innerHTML = `<div class="tab-qr">${qrSvg(x.url)}</div><div class="tab-dit"><p>Ouvre l'appareil photo de la tablette ou du téléphone et vise le QR code, puis touche le lien.</p>
          <p>Sans appareil photo : ouvre <b>${esc(x.url.split("/#")[0])}</b> dans son navigateur et tape</p><b class="num tab-txt">${esc(x.code)}</b><small class="dim tab-fin"></small><div class="tab-sens">${dessin("tablette", { anime: true })}<span>Tablette en largeur. Téléphone dans le sens que tu veux.</span></div><button class="btn small ghost tab-neuf" hidden>${icon("refresh")}<span>Un autre code</span></button></div>`;
        const fin = el.querySelector(".tab-fin"), neuf = el.querySelector(".tab-neuf");
        const compte = () => {
          const s = Math.max(0, Math.round((x.fin - Date.now()) / 1000));
          fin.textContent = s ? `Encore ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}, pour un seul appareil` : "Ce code n'est plus valable";
          neuf.hidden = !!s; el.classList.toggle("fini", !s);
        };
        compte(); clearInterval(t); t = setInterval(compte, 1000);
        tap(neuf, async () => { const y = await T.code(); if (y && y.ok) dessine(y); else toast((y && y.msg) || "Impossible", "warn"); });
      };
      dessine(r);
    },
  });
}

export const ACTES_TAB = {
  tabCode: code,
  async tabAdresse() { const v = await choose({ title: "Adresse de ce PC", ico: "link", value: etat.ip, items: etat.adresses.map((a) => ({ id: a.ip, label: a.ip, sub: a.nom + (a.virtuelle ? " (carte virtuelle)" : ""), icon: "link" })) }); if (v) await setSetting("tablette.adresse", v); },
  async tabPort() { const r = await numpad({ title: "Port du partage", value: S("tablette.port", 2960), min: 1024, max: 65535, presets: [2960, 8060, 8960] }); if (r) await setSetting("tablette.port", Math.round(r.value)); },
};
export async function retire(id) {
  const a = etat && etat.appareils.find((x) => x.id === id);
  if (a && await confirmHold({ title: `Retirer ${a.nom} ?`, text: "Il perd l'accès à Helm tout de suite. Il faudra un nouveau code pour le remettre.", label: "Maintenir pour retirer", ico: "trash" })) { await T.retire(id); toast(`${a.nom} retiré`, "ok"); }
}

// Appelé une fois au démarrage de Helm : un appareil qui entre s'annonce, quel que soit l'écran
export function suis() {
  T.onAjoute((nom) => { if (ouverte) ouverte.close(true); toast(`${nom} a maintenant accès à Helm`, "ok"); });
  let k = "";
  T.onEtat((e) => { etat = e; const n = JSON.stringify([e.actif, e.erreur, e.ip, e.port, e.appareils.map((a) => [a.id, a.enLigne, a.sens, a.os, a.nav])]); if (n !== k) { k = n; bus.emit("tablette", e); } });
}
