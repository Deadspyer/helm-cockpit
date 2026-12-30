// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Helm sur une tablette : la colonne de droite devient un volet, le menu passe en bas (styles/web.css). Sur un téléphone,
// l'interface est à part (tel.js). Les deux partagent la fenêtre ÉCRAN, qui règle ce qui est propre à cet appareil, et
// la surveillance de la liaison : coupée, l'écran se voile et aucun bouton ne répond.
import { $, esc, setText, mem, bus } from "./util.js";
import { icon } from "./icons.js";
import { tap } from "./touch.js";
import { sheet, segmented, confirmHold, toast } from "./ui.js";
import { dessin, estApple, estTelephone, seTourne } from "./appareils.js";
import { navAuto } from "./context.js";
import { aide } from "./aide.js";

const TAILLES = [{ id: "1", label: "Normal" }, { id: "1.1", label: "Large" }];
const SUIT = [{ id: "oui", label: "Follow the game" }, { id: "non", label: "Stay on my page" }];
const garde = (k, v) => { try { if (v === undefined) return localStorage.getItem("web:" + k); localStorage.setItem("web:" + k, v); } catch {} return null; };
const taille = () => { const t = garde("taille"); return TAILLES.some((x) => x.id === t) ? t : "1"; };
const pose = () => { document.documentElement.style.setProperty("--w-taille", taille()); bus.emit("web:taille"); };
// Téléphone : debout, couché, ou les deux. Sans argument : le sens choisi, "" tant qu'on n'a pas choisi
export const SENS = [{ id: "debout", label: "Portrait" }, { id: "couche", label: "Landscape" }, { id: "suit", label: "Both" }];
export function sensVoulu(v) { if (v) { garde("sens", v); bus.emit("web:sens", v); } const s = garde("sens"); return SENS.some((x) => x.id === s) ? s : ""; }

// Plein écran du navigateur (inutile une fois Helm sur l'écran d'accueil)
const seul = () => matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone === true;
const enPlein = () => document.fullscreenElement || document.webkitFullscreenElement;
const peutPlein = () => { const d = document.documentElement; return !seul() && !!(d.requestFullscreen || d.webkitRequestFullscreen); };
async function plein() {
  const d = document.documentElement;
  try { if (enPlein()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else await (d.requestFullscreen || d.webkitRequestFullscreen).call(d); }
  catch { toast("This browser refuses fullscreen: add Helm to your home screen", "warn"); }
}

const dit = (ms) => (ms < 40 ? ["ok", "Very good"] : ms < 90 ? ["ok", "Good"] : ms < 200 ? ["warn", "A bit slow"] : ["bad", "Slow: move closer to your router, or switch to 5 GHz Wi-Fi"]);
export function ecran() {
  const W = window.helm.web, apple = estApple(W.genre), tel = estTelephone(W.genre), sys = [W.sys.marque, W.sys.os, W.sys.nav].filter(Boolean).join(", ");
  let t = 0;
  sheet({
    title: "This screen", ico: "app", size: "md", cls: "w-ecran",
    onClose: () => clearInterval(t),
    body: (el, close) => {
      const ligne = (b, s, c) => `<div class="set-row st"><div class="set-l"><b>${b}</b>${s ? `<small>${s}</small>` : ""}</div><div class="set-c">${c}</div></div>`;
      el.innerHTML = `<div class="w-app">${seTourne(W.genre) ? dessin(W.genre, { sens: tel && innerHeight > innerWidth ? "debout" : "couche" }) : ""}<div><b>${esc(W.nom)}</b>${sys ? `<small>${esc(sys)}</small>` : ""}${seTourne(W.genre) && !tel ? `<small>Hold it ${W.genre === "ipad" ? "in landscape" : "in landscape"}, like in the drawing.</small>` : ""}</div></div>`
        + (tel ? ligne("Screen orientation", "“Both”: it rotates with the phone.", `<div class="set-seg w-r"></div>`) : "")
        + ligne("Button size", "", `<div class="set-seg w-t"></div>`)
        + ligne("When the situation changes in the game", `Gear down, quantum jump, mining: the page changes on its own, or ${tel ? "is suggested at the top" : "a dot blinks on the recommended screen"}. For this screen only.`, `<div class="set-seg w-s"></div>`)
        + ligne("Connection to the PC", `<span class="w-dit">Measuring…</span>`, `<b class="num w-ms">—</b>`)
        + (peutPlein() ? ligne("Fullscreen", "Hides the browser bar.", `<button class="btn small w-plein">${icon("app")}<span>${enPlein() ? "Exit" : "Turn on"}</span></button>`) : "")
        + (seul() ? "" : ligne("Open Helm with one tap", `${apple ? "In Safari: the Share button, then “Add to Home Screen”." : "In Chrome: the ⋮ menu, then “Add to Home screen”."} Helm then opens like an app. It may ask for a code again the first time.`, ""))
        + ligne("Screen always on", apple ? "In Settings: Display & Brightness, Auto-Lock, Never." : "In Settings: Display, Screen timeout, the longest time.", "")
        + ligne("Helm help", "Which screen does what.", `<button class="btn small w-aide">${icon("bubble")}<span>Open</span></button>`)
        + ligne("Remove this device", `${W.nom} will no longer have access to Helm. It will need a new code.`, `<button class="btn small ghost w-oubli">${icon("trash")}<span>Remove</span></button>`);
      if (tel) segmented(el.querySelector(".w-r"), SENS, sensVoulu() || "suit", (v) => sensVoulu(v));
      segmented(el.querySelector(".w-t"), TAILLES, taille(), (v) => { garde("taille", v); pose(); });
      segmented(el.querySelector(".w-s"), SUIT, navAuto() === "off" ? "non" : "oui", (v) => mem.set("ecran.suit", v));
      tap(el.querySelector(".w-aide"), () => aide());
      if (el.querySelector(".w-plein")) tap(el.querySelector(".w-plein"), async () => { await plein(); close(); });
      tap(el.querySelector(".w-oubli"), async () => { if (await confirmHold({ title: "Remove this device?", text: "It loses access to Helm right away.", label: "Hold to remove", ico: "trash" })) W.oublie(); });
      const mesures = [], mesure = async () => {
        try { mesures.push(await W.ping()); } catch { return; }
        if (mesures.length > 9) mesures.shift();
        const m = Math.round([...mesures].sort((a, b) => a - b)[Math.floor(mesures.length / 2)]), [lv, txt] = dit(m);
        setText(el.querySelector(".w-ms"), `${m} ms`); el.querySelector(".w-ms").className = "num w-ms " + lv; setText(el.querySelector(".w-dit"), `${txt}. Round trip of a tap to the PC.`);
      };
      mesure(); t = setInterval(mesure, 700);
    },
  });
}

// À appeler une fois la coque construite
export function initWeb() {
  const W = window.helm.web, B = document.body;
  $("#bar").insertAdjacentHTML("beforeend", `<b class="num w-heure"></b><button class="w-volet" aria-label="Open the column">${icon("layers")}</button>`);
  const heure = () => setText($(".w-heure"), new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
  heure(); setInterval(heure, 5000);
  tap($(".w-volet"), () => B.classList.toggle("volet"));
  // Un appui à côté referme le volet, sans déclencher ce qu'il y a dessous
  B.insertAdjacentHTML("beforeend", `<div class="w-fond"></div>
    <div class="w-debout"><div>${dessin(W.genre, { anime: true })}<b>TURN ${W.genre === "ipad" ? "THE IPAD" : "THE TABLET"} SIDEWAYS</b><span>Helm is made for a wide screen. The picture won't rotate? ${estApple(W.genre) ? "Open Control Center, at the top right, and turn off the rotation lock." : "Swipe down from the top, and turn on auto-rotate."}</span><button class="btn small ghost">Stay like this</button></div></div>`);
  tap($(".w-fond"), () => B.classList.remove("volet"));
  tap($(".w-debout .btn"), () => B.classList.add("debout-ok"));
  initLien();
}
// La taille choisie, la liaison avec le PC, et une page qui ne bouge pas sous le doigt
export function initLien() {
  const W = window.helm.web, B = document.body;
  pose();
  B.insertAdjacentHTML("beforeend", `<div class="w-perdu" role="alert"><div>${icon("link")}<b>CONNECTION TO THE PC LOST</b><span>Helm is closed, or the Wi-Fi dropped. Nothing is sent in the meantime.</span></div></div>`);
  // Une coupure d'une seconde ne mérite pas un voile, mais les boutons sont déjà refusés par le pont
  let t = 0;
  W.surLien((l) => { clearTimeout(t); if (l.ok) B.classList.remove("coupe"); else t = setTimeout(() => B.classList.add("coupe"), 1200); });
  // Pas de zoom en pinçant ni de page qui glisse : un tableau de bord ne bouge pas
  for (const e of ["gesturestart", "gesturechange"]) document.addEventListener(e, (x) => x.preventDefault(), { passive: false });
  for (const e of ["dblclick", "contextmenu"]) document.addEventListener(e, (x) => x.preventDefault(), { passive: false });
  const dit = () => { if (!document.hidden && W.lien.ok) W.ping().catch(() => {}); };
  matchMedia("(orientation: portrait)").addEventListener("change", () => setTimeout(dit, 300)); // tourné : le PC le montre
  W.surLien((l) => { if (l.ok) setTimeout(dit, 500); });
  setInterval(dit, 15000); // le PC sait où en est la liaison
}
