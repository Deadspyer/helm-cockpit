// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Bien démarrer » : ce qu'on ne devine pas en ouvrant Helm. La liaison avec le jeu, les boutons, la position qui se demande par un ping,
// l'énergie qui reste vide tant qu'elle n'est pas réglée. S'ouvre avant les autres fenêtres du premier démarrage, puis depuis RÉGLAGES, Helm.
// Les dessins sont faits en HTML et en SVG : ils prennent le thème et la langue, et il n'y a pas d'image à refaire.
import { esc, setHtml, bus, WEB } from "../core/util.js";
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { sheet } from "../core/ui.js";
import { store, S, setSetting } from "../core/store.js";
import { perdue } from "../core/absente.js";
import { vignette } from "../core/iris-oeil.js";

const FOIS = 3, nom = () => S("assistant.name", "Iris") || "Iris"; // « Plus tard » : elle revient au démarrage suivant, trois fois en tout
const relie = () => store.status.state === "connected";
const touche = (cls, ico, mot, dit) => `<div class="tu-t"><div class="key ${cls}"><span class="k-ico">${icon(ico)}</span><span class="k-lbl">${mot}</span><i class="k-lamp"></i></div><small>${dit}</small></div>`;
const colonnes = (l) => l.map(([n, sur]) => `<span>${Array.from({ length: sur }, (_, i) => `<i class="${sur - i <= n ? "on" : ""}"></i>`).join("")}</span>`).join("");

// Son module n'est pas encore là : sa page non plus, et rien n'en parle
const PAGES = [
  { id: "jeu", nom: "THE GAME", ico: "link", titre: "Connect Helm to the game", etapes: [
    ["Open the game's options", "Options, then Comms, FOIP, VR & Head Tracking."],
    ["Set two lines to Yes", "Game Telemetry and Game Telemetry Actions. Helm finds the password by itself."],
    ["Switch to Borderless", "In full screen, nothing can show over the game."],
  ], dessin: () => `<div class="tu-lien${relie() ? "" : " ici"}"><i></i>Helm is waiting for the game</div><div class="tu-lien ok${relie() ? " ici" : ""}"><i></i>Helm is receiving the game</div>`, note: () => "The dot is at the top left of Helm." },
  { id: "boutons", nom: "THE BUTTONS", ico: "hand", titre: "One tap, one command", etapes: [
    ["Nothing is sent on its own", "A button sends its command to the game when you tap it."],
    ["Stripes: keep your finger on it", "Cutting the engines, jettisoning the cargo: a short tap does nothing."],
    ["A grayed-out button: tap it", "Helm tells you why. If a key is missing, give it a keyboard key in the game: Helm picks it up by itself."],
  ], dessin: () => `<div class="tu-touches">${touche("off", "lights", "LIGHTS", "One tap")}${touche("on", "gear", "GEAR", "On in the game")}${touche("off guard-hold", "engines", "ENGINES", "Hold it")}${touche("off na", "scan", "SCAN", "Not right now")}</div>` },
  { id: "carte", nom: "MAP", ico: "planet", titre: "You ask for your position with a ping", etapes: [
    ["Send a ping", "The game's own, or MY POSITION on the MAP. Helm types /showlocation in the chat, and reads the answer."],
    ["Ping again once you've moved", "One ping, one reading. In flight, Helm works out the rest. On foot, your dot doesn't follow you."],
    ["Choose a marker, then GO", "The bearing and the distance show on the game's screen. In space, fly straight and ping again: Helm tells you if you're on course."],
  ], dessin: () => `<svg viewBox="0 0 320 210" aria-hidden="true"><circle class="astre" cx="160" cy="105" r="88"/><path class="grille" d="M72 105h176M160 17v176M98 43c36 26 88 26 124 0M98 167c36-26 88-26 124 0M124 25c-30 48-30 112 0 160M196 25c30 48 30 112 0 160"/>
      <circle class="onde" cx="122" cy="130" r="13"/><circle class="onde deux" cx="122" cy="130" r="25"/><circle class="moi" cx="122" cy="130" r="6"/><path class="route" d="M134 121L196 73"/><path class="but" d="M203 72V42l22 9-22 9"/></svg>`,
  note: (p) => (!p ? "" : p.vu ? `Your ping: <b>${esc(p.dit)}</b>` : "Helm can't find your ping. SETTINGS, KEYBINDS, HELM, My position card.") + "<br>The game's answer replaces what you had copied." },
  { id: "energie", nom: "POWER", ico: "power", titre: "Power is set once per ship", etapes: [
    ["HANGAR, your ship, Ship settings", "The game doesn't send its power levels. Until you set them, COCKPIT lights up no squares."],
    ["POWER, then COLUMNS", "In yellow, what the game usually turns on. Compare with the game, correct, save."],
    ["Choose your split", "One in SCM, one in NAV. MY SETUP, in COCKPIT, takes you back to it."],
  ], dessin: () => `<div class="tu-energie"><div><div class="tu-col">${colonnes([[0, 6], [0, 5], [0, 6], [0, 4]])}</div><small>Not set</small></div>${icon("chevron")}<div><div class="tu-col">${colonnes([[4, 6], [2, 5], [5, 6], [2, 4]])}</div><small>Set</small></div></div>` },
  { id: "depart", nom: "SETTING OFF", ico: "flightready", titre: "Turning on your ship", etapes: [
    ["Tap FLIGHT READY, in COCKPIT", "A banner shows the systems turning green, one by one."],
    ["Then your power, then your screens", "The banner guides you, one tap per command. The cockpit screens are set in HANGAR, like power."],
    ["Everything in one tap: macros", "Off at first. SETTINGS, Star Citizen, GAME. Read the help first: it says what the game's rules have to say about them."],
  ], dessin: () => `<div class="tu-bandeau">${[["Power plant", 1], ["Engines", 1], ["Shields", 1], ["Weapons", 0]].map(([n, ok]) => `<span class="${ok ? "ok" : ""}">${ok ? icon("check") : "<i></i>"}${n}</span>`).join("")}</div>` },
  { id: "iris", nom: () => esc(nom()).toUpperCase(), ico: "bubble", si: () => !perdue() && S("modules.voice") !== false && S("assistant.enabled", true) !== false, titre: "Her name first, then your order", etapes: [
    [() => `“${esc(nom())}, gear down”`, "Without her name, no command is sent: you can talk to your crewmates."],
    [() => `“${esc(nom())}, stop”`, "She goes quiet. A tap on her eye cuts her voice, another one brings it back."],
    ["You can also talk to her by touch", "Tap her name, then speak. All her phrases are in the help."],
  ], dessin: () => { const v = vignette(256); return `<div class="tu-iris">${v ? `<img src="${v}" alt="">` : icon("bubble")}<b>“${esc(nom())}, where can I buy a Torrent three?”</b></div>`; } },
  { id: "suite", nom: "WHAT'S NEXT", ico: "search", titre: "A question? Tap the HELM logo", etapes: [
    ["The help opens at the right page", "The one for the screen you're on, in your browser."],
    ["On top of the game", "Alerts and notifications can show on the game's screen: SETTINGS, Star Citizen, OVER THE GAME."],
    ["See these pages again", "SETTINGS, Helm, Getting started."],
  ], dessin: () => `<div class="tu-logo"><b>HELM</b>${icon("hand")}</div>` },
];
const txt = (x) => (typeof x === "function" ? x() : x);

let ouverte = false;
export function tutoriel({ premier = false } = {}) {
  if (ouverte) return Promise.resolve(false); ouverte = true;
  const l = PAGES.filter((p) => !p.si || p.si()); let n = 0, ping = null, vue = null, fini = false; const off = [];
  return new Promise((resolve) => {
    sheet({
      title: "Getting started", ico: "flightready", size: "lg", cls: "tuto", dismiss: !premier,
      onClose: () => { ouverte = false; off.forEach((x) => x()); resolve(fini); },
      body: (el, close) => {
        const dessine = () => {
          const p = l[n], note = p.note ? p.note(ping) : "", der = n === l.length - 1;
          setHtml(el, `<nav class="tu-nav">${l.map((x, i) => `<button class="${i === n ? "on" : ""}" data-p="${i}">${icon(x.ico)}<span>${txt(x.nom)}</span></button>`).join("")}</nav>
            <div class="tu-page"><h3>${p.titre}</h3><div class="tu-corps"><ol>${p.etapes.map(([t, d], i) => `<li><span class="step-n">${i + 1}</span><div><b>${txt(t)}</b><p>${d}</p></div></li>`).join("")}</ol>
            <div class="tu-dessin">${p.dessin()}${note ? `<p>${note}</p>` : ""}</div></div>
            <div class="tu-pied">${premier && !der ? "<button class=\"btn ghost\" data-a=\"tard\">LATER</button>" : ""}<span></span>${n ? `<button class="btn ghost" data-a="avant">${icon("back")}BACK</button>` : ""}<button class="btn primary" data-a="${der ? "fin" : "apres"}">${der ? "LET'S GO" : "NEXT" + icon("chevron")}</button></div></div>`);
        };
        const va = (i) => { n = Math.max(0, Math.min(l.length - 1, i)); if (vue !== n) { vue = n; dessine(); } };
        onTap(el, "[data-p]", (b) => va(+b.dataset.p));
        onTap(el, "[data-a]", (b) => { const a = b.dataset.a; if (a === "fin") { fini = true; close(true); } else if (a === "tard") close(null); else va(n + (a === "avant" ? -1 : 1)); });
        const lisPing = () => import("./touches.js").then((m) => { ping = m.pingDit(); dessine(); }).catch(() => {});
        off.push(bus.on("status", dessine), bus.on("ping-touche", lisPing)); va(0); lisPing();
      },
    });
  });
}

// Au premier démarrage, et une fois après la mise à jour pour qui ne l'a jamais vu. Jamais pendant le jeu
export async function premierTutoriel() {
  const n = Number(S("accueil.tuto", 0)) || 0;
  if (WEB || (store.info && store.info.demo) || n >= FOIS || store.gameUp || relie()) return;
  for (let libre = 0; libre < 2;) { await new Promise((ok) => setTimeout(ok, 300)); libre = document.querySelector(".sheet-wrap, #boot, #veille") ? 0 : libre + 1; }
  if (store.gameUp || relie()) return; // le jeu s'est lancé pendant l'attente : au prochain démarrage
  setSetting("accueil.tuto", (await tutoriel({ premier: true })) ? FOIS : n + 1);
}
