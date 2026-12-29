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

const TAILLES = [{ id: "1", label: "Normale" }, { id: "1.1", label: "Grande" }];
const SUIT = [{ id: "oui", label: "Suit le jeu" }, { id: "non", label: "Reste sur ma page" }];
const garde = (k, v) => { try { if (v === undefined) return localStorage.getItem("web:" + k); localStorage.setItem("web:" + k, v); } catch {} return null; };
const taille = () => { const t = garde("taille"); return TAILLES.some((x) => x.id === t) ? t : "1"; };
const pose = () => { document.documentElement.style.setProperty("--w-taille", taille()); bus.emit("web:taille"); };
// Téléphone : debout, couché, ou les deux. Sans argument : le sens choisi, "" tant qu'on n'a pas choisi
export const SENS = [{ id: "debout", label: "Debout" }, { id: "couche", label: "Couché" }, { id: "suit", label: "Les deux" }];
export function sensVoulu(v) { if (v) { garde("sens", v); bus.emit("web:sens", v); } const s = garde("sens"); return SENS.some((x) => x.id === s) ? s : ""; }

// Plein écran du navigateur (inutile une fois Helm sur l'écran d'accueil)
const seul = () => matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone === true;
const enPlein = () => document.fullscreenElement || document.webkitFullscreenElement;
const peutPlein = () => { const d = document.documentElement; return !seul() && !!(d.requestFullscreen || d.webkitRequestFullscreen); };
async function plein() {
  const d = document.documentElement;
  try { if (enPlein()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else await (d.requestFullscreen || d.webkitRequestFullscreen).call(d); }
  catch { toast("Ce navigateur refuse le plein écran : ajoute Helm à l'écran d'accueil", "warn"); }
}

const dit = (ms) => (ms < 40 ? ["ok", "Très bonne"] : ms < 90 ? ["ok", "Bonne"] : ms < 200 ? ["warn", "Un peu lente"] : ["bad", "Lente : rapproche-toi de la box, ou passe en Wi-Fi 5 GHz"]);
export function ecran() {
  const W = window.helm.web, apple = estApple(W.genre), tel = estTelephone(W.genre), sys = [W.sys.marque, W.sys.os, W.sys.nav].filter(Boolean).join(", ");
  let t = 0;
  sheet({
    title: "Cet écran", ico: "app", size: "md", cls: "w-ecran",
    onClose: () => clearInterval(t),
    body: (el, close) => {
      const ligne = (b, s, c) => `<div class="set-row st"><div class="set-l"><b>${b}</b>${s ? `<small>${s}</small>` : ""}</div><div class="set-c">${c}</div></div>`;
      el.innerHTML = `<div class="w-app">${seTourne(W.genre) ? dessin(W.genre, { sens: tel && innerHeight > innerWidth ? "debout" : "couche" }) : ""}<div><b>${esc(W.nom)}</b>${sys ? `<small>${esc(sys)}</small>` : ""}${seTourne(W.genre) && !tel ? `<small>À tenir ${W.genre === "ipad" ? "couché" : "couchée"}, comme sur le dessin.</small>` : ""}</div></div>`
        + (tel ? ligne("Sens de l'écran", "« Les deux » : il tourne avec le téléphone.", `<div class="set-seg w-r"></div>`) : "")
        + ligne("Taille des boutons", "", `<div class="set-seg w-t"></div>`)
        + ligne("Quand le jeu change de situation", `Train sorti, saut quantique, minage : la page change toute seule, ou ${tel ? "se propose en haut" : "un point clignote sur l'écran conseillé"}. Pour cet écran seulement.`, `<div class="set-seg w-s"></div>`)
        + ligne("Liaison avec le PC", `<span class="w-dit">Mesure…</span>`, `<b class="num w-ms">—</b>`)
        + (peutPlein() ? ligne("Plein écran", "Cache la barre du navigateur.", `<button class="btn small w-plein">${icon("app")}<span>${enPlein() ? "Quitter" : "Activer"}</span></button>`) : "")
        + (seul() ? "" : ligne("Ouvrir Helm d'un doigt", `${apple ? "Dans Safari : le bouton Partager, puis « Sur l'écran d'accueil »." : "Dans Chrome : le menu ⋮, puis « Ajouter à l'écran d'accueil »."} Helm s'ouvre alors comme une application. Il peut redemander un code la première fois.`, ""))
        + ligne("Écran toujours allumé", apple ? "Dans Réglages : Luminosité et affichage, Verrouillage automatique, Jamais." : "Dans Paramètres : Affichage, Mise en veille de l'écran, la durée la plus longue.", "")
        + ligne("Aide de Helm", "Quel écran fait quoi.", `<button class="btn small w-aide">${icon("bubble")}<span>Ouvrir</span></button>`)
        + ligne("Retirer cet appareil", `${W.nom} n'aura plus accès à Helm. Il faudra un nouveau code.`, `<button class="btn small ghost w-oubli">${icon("trash")}<span>Retirer</span></button>`);
      if (tel) segmented(el.querySelector(".w-r"), SENS, sensVoulu() || "suit", (v) => sensVoulu(v));
      segmented(el.querySelector(".w-t"), TAILLES, taille(), (v) => { garde("taille", v); pose(); });
      segmented(el.querySelector(".w-s"), SUIT, navAuto() === "off" ? "non" : "oui", (v) => mem.set("ecran.suit", v));
      tap(el.querySelector(".w-aide"), () => aide());
      if (el.querySelector(".w-plein")) tap(el.querySelector(".w-plein"), async () => { await plein(); close(); });
      tap(el.querySelector(".w-oubli"), async () => { if (await confirmHold({ title: "Retirer cet appareil ?", text: "Il perd l'accès à Helm tout de suite.", label: "Maintenir pour retirer", ico: "trash" })) W.oublie(); });
      const mesures = [], mesure = async () => {
        try { mesures.push(await W.ping()); } catch { return; }
        if (mesures.length > 9) mesures.shift();
        const m = Math.round([...mesures].sort((a, b) => a - b)[Math.floor(mesures.length / 2)]), [lv, txt] = dit(m);
        setText(el.querySelector(".w-ms"), `${m} ms`); el.querySelector(".w-ms").className = "num w-ms " + lv; setText(el.querySelector(".w-dit"), `${txt}. Aller-retour d'un appui jusqu'au PC.`);
      };
      mesure(); t = setInterval(mesure, 700);
    },
  });
}

// À appeler une fois la coque construite
export function initWeb() {
  const W = window.helm.web, B = document.body;
  $("#bar").insertAdjacentHTML("beforeend", `<b class="num w-heure"></b><button class="w-volet" aria-label="Ouvrir la colonne">${icon("layers")}</button>`);
  const heure = () => setText($(".w-heure"), new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }));
  heure(); setInterval(heure, 5000);
  tap($(".w-volet"), () => B.classList.toggle("volet"));
  // Un appui à côté referme le volet, sans déclencher ce qu'il y a dessous
  B.insertAdjacentHTML("beforeend", `<div class="w-fond"></div>
    <div class="w-debout"><div>${dessin(W.genre, { anime: true })}<b>COUCHE ${W.genre === "ipad" ? "L'IPAD" : "LA TABLETTE"}</b><span>Helm est fait pour l'écran en largeur. L'image ne tourne pas ? ${estApple(W.genre) ? "Ouvre le centre de contrôle, en haut à droite, et enlève le verrouillage de la rotation." : "Descends le volet du haut, et active la rotation automatique."}</span><button class="btn small ghost">Rester comme ça</button></div></div>`);
  tap($(".w-fond"), () => B.classList.remove("volet"));
  tap($(".w-debout .btn"), () => B.classList.add("debout-ok"));
  initLien();
}
// La taille choisie, la liaison avec le PC, et une page qui ne bouge pas sous le doigt
export function initLien() {
  const W = window.helm.web, B = document.body;
  pose();
  B.insertAdjacentHTML("beforeend", `<div class="w-perdu" role="alert"><div>${icon("link")}<b>LIAISON PERDUE AVEC LE PC</b><span>Helm est fermé, ou le Wi-Fi a coupé. Rien n'est envoyé en attendant.</span></div></div>`);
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
