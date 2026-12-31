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
  { id: "jeu", nom: "LE JEU", ico: "link", titre: "Relier Helm au jeu", etapes: [
    ["Ouvre les options du jeu", "Options, puis Comms, FOIP, VR & Head Tracking."],
    ["Mets deux lignes sur Yes", "Game Telemetry et Game Telemetry Actions. Le mot de passe, Helm le trouve tout seul."],
    ["Passe en Fenêtré sans bordure", "En plein écran, rien ne peut s'afficher par-dessus le jeu."],
  ], dessin: () => `<div class="tu-lien${relie() ? "" : " ici"}"><i></i>Helm attend le jeu</div><div class="tu-lien ok${relie() ? " ici" : ""}"><i></i>Helm reçoit le jeu</div>`, note: () => "Le point est en haut à gauche de Helm." },
  { id: "boutons", nom: "LES BOUTONS", ico: "hand", titre: "Un appui, une commande", etapes: [
    ["Rien ne part tout seul", "Un bouton envoie sa commande au jeu quand tu le touches."],
    ["Des rayures : garde le doigt dessus", "Couper les moteurs, larguer la cargaison : un appui court ne fait rien."],
    ["Un bouton grisé : touche-le", "Helm te dit pourquoi. S'il manque une touche, donne-lui une touche du clavier dans le jeu : Helm la reprend tout seul."],
  ], dessin: () => `<div class="tu-touches">${touche("off", "lights", "PHARES", "Un appui")}${touche("on", "gear", "TRAIN", "Activé dans le jeu")}${touche("off guard-hold", "engines", "MOTEURS", "À maintenir")}${touche("off na", "scan", "SCANNER", "Pas maintenant")}</div>` },
  { id: "carte", nom: "LA CARTE", ico: "planet", titre: "Ta position se demande avec un ping", etapes: [
    ["Fais un ping", "Celui du jeu, ou MA POSITION sur la CARTE. Helm écrit /showlocation dans le chat, et lit la réponse."],
    ["Refais-en un quand tu as bougé", "Un ping, une lecture. En vol, Helm estime la suite. À pied, ton point ne te suit pas."],
    ["Choisis un repère, puis ALLER", "Le cap et la distance s'affichent sur l'écran du jeu. Dans l'espace, avance tout droit et refais un ping : Helm te dit si tu es dans l'axe."],
  ], dessin: () => `<svg viewBox="0 0 320 210" aria-hidden="true"><circle class="astre" cx="160" cy="105" r="88"/><path class="grille" d="M72 105h176M160 17v176M98 43c36 26 88 26 124 0M98 167c36-26 88-26 124 0M124 25c-30 48-30 112 0 160M196 25c30 48 30 112 0 160"/>
      <circle class="onde" cx="122" cy="130" r="13"/><circle class="onde deux" cx="122" cy="130" r="25"/><circle class="moi" cx="122" cy="130" r="6"/><path class="route" d="M134 121L196 73"/><path class="but" d="M203 72V42l22 9-22 9"/></svg>`,
  note: (p) => (!p ? "" : p.vu ? `Ton ping : <b>${esc(p.dit)}</b>` : "Helm ne trouve pas ton ping. RÉGLAGES, TOUCHES, HELM, carte Ma position.") + "<br>La réponse du jeu remplace ce que tu avais copié." },
  { id: "energie", nom: "L'ÉNERGIE", ico: "power", titre: "L'énergie se règle une fois par vaisseau", etapes: [
    ["HANGAR, ton vaisseau, Réglages du vaisseau", "Le jeu n'envoie pas ses niveaux d'énergie. Sans réglage, COCKPIT n'allume aucun carré."],
    ["ÉNERGIE, puis COLONNES", "En jaune, ce que le jeu allume d'habitude. Compare avec le jeu, corrige, enregistre."],
    ["Choisis ta répartition", "Une en SCM, une en NAV. MON RÉGLAGE, dans COCKPIT, t'y ramène."],
  ], dessin: () => `<div class="tu-energie"><div><div class="tu-col">${colonnes([[0, 6], [0, 5], [0, 6], [0, 4]])}</div><small>Sans réglage</small></div>${icon("chevron")}<div><div class="tu-col">${colonnes([[4, 6], [2, 5], [5, 6], [2, 4]])}</div><small>Réglée</small></div></div>` },
  { id: "depart", nom: "LE DÉPART", ico: "flightready", titre: "Allumer ton vaisseau", etapes: [
    ["Touche FLIGHT READY, dans COCKPIT", "Un bandeau montre les systèmes passer au vert, un par un."],
    ["Puis ton énergie, puis tes écrans", "Le bandeau te guide, un appui par commande. Les écrans du cockpit se règlent dans HANGAR, comme l'énergie."],
    ["Tout d'un seul appui : les macros", "Éteintes au départ. RÉGLAGES, Star Citizen, JEU. Lis d'abord l'aide : elle dit ce qu'en disent les règles du jeu."],
  ], dessin: () => `<div class="tu-bandeau">${[["Power plant", 1], ["Moteurs", 1], ["Boucliers", 1], ["Armes", 0]].map(([n, ok]) => `<span class="${ok ? "ok" : ""}">${ok ? icon("check") : "<i></i>"}${n}</span>`).join("")}</div>` },
  { id: "iris", nom: () => esc(nom()).toUpperCase(), ico: "bubble", si: () => !perdue() && S("modules.voice") !== false && S("assistant.enabled", true) !== false, titre: "Son nom d'abord, puis ton ordre", etapes: [
    [() => `« ${esc(nom())}, sors le train »`, "Sans son nom, aucun ordre ne part : tu peux parler à tes équipiers."],
    [() => `« ${esc(nom())}, stop »`, "Elle se tait. Un appui sur son œil coupe sa voix, un autre la remet."],
    ["Tu peux aussi lui parler au doigt", "Touche son nom, puis parle. Toutes ses phrases sont dans l'aide."],
  ], dessin: () => { const v = vignette(256); return `<div class="tu-iris">${v ? `<img src="${v}" alt="">` : icon("bubble")}<b>« ${esc(nom())}, où acheter un Torrent trois ? »</b></div>`; } },
  { id: "suite", nom: "LA SUITE", ico: "search", titre: "Une question ? Touche le logo HELM", etapes: [
    ["L'aide s'ouvre à la bonne page", "Celle de l'écran où tu es, dans ton navigateur."],
    ["Par-dessus le jeu", "Alertes et notifications peuvent s'afficher sur l'écran du jeu : RÉGLAGES, Star Citizen, PAR-DESSUS LE JEU."],
    ["Revoir ces pages", "RÉGLAGES, Helm, Bien démarrer."],
  ], dessin: () => `<div class="tu-logo"><b>HELM</b>${icon("hand")}</div>` },
];
const txt = (x) => (typeof x === "function" ? x() : x);

let ouverte = false;
export function tutoriel({ premier = false } = {}) {
  if (ouverte) return Promise.resolve(false); ouverte = true;
  const l = PAGES.filter((p) => !p.si || p.si()); let n = 0, ping = null, vue = null, fini = false; const off = [];
  return new Promise((resolve) => {
    sheet({
      title: "Bien démarrer", ico: "flightready", size: "lg", cls: "tuto", dismiss: !premier,
      onClose: () => { ouverte = false; off.forEach((x) => x()); resolve(fini); },
      body: (el, close) => {
        const dessine = () => {
          const p = l[n], note = p.note ? p.note(ping) : "", der = n === l.length - 1;
          setHtml(el, `<nav class="tu-nav">${l.map((x, i) => `<button class="${i === n ? "on" : ""}" data-p="${i}">${icon(x.ico)}<span>${txt(x.nom)}</span></button>`).join("")}</nav>
            <div class="tu-page"><h3>${p.titre}</h3><div class="tu-corps"><ol>${p.etapes.map(([t, d], i) => `<li><span class="step-n">${i + 1}</span><div><b>${txt(t)}</b><p>${d}</p></div></li>`).join("")}</ol>
            <div class="tu-dessin">${p.dessin()}${note ? `<p>${note}</p>` : ""}</div></div>
            <div class="tu-pied">${premier && !der ? '<button class="btn ghost" data-a="tard">PLUS TARD</button>' : ""}<span></span>${n ? `<button class="btn ghost" data-a="avant">${icon("back")}RETOUR</button>` : ""}<button class="btn primary" data-a="${der ? "fin" : "apres"}">${der ? "C'EST PARTI" : "SUITE" + icon("chevron")}</button></div></div>`);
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
