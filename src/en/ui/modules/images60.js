// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Limiter Star Citizen à 60 images par seconde, chez NVIDIA ou AMD : la carte graphique garde de la place pour la voix et l'IA d'Iris.
// Helm montre le chemin, il ne change rien lui-même. Ouverte une fois après l'installation, puis depuis Réglages, Star Citizen, JEU.
// Les libellés : ceux de NVIDIA App en français, et l'article DH3-033 d'AMD (en anglais, leur aide n'existe pas en français).
import { bus } from "../core/util.js";
import { sheet, segmented } from "../core/ui.js";
import { store, S, setSetting } from "../core/store.js";
import { row } from "./liaisons.js";

const H = window.helm;
const GUIDES = {
  nvidia: { nom: "NVIDIA", etapes: [
    ["Close Star Citizen", "The setting is picked up when the game starts."],
    ["Open the NVIDIA App, “Graphics” page", "It's in the Windows Start menu. Stay on “Program Settings”."],
    ["Pick Star Citizen from the list", "Not there? “Add a program”, then StarCitizen.exe, in the game's Bin64 folder."],
    ["“Max Frame Rate”: 60", "Under “Driver Settings”. Turn it on and set it to 60. Not the one called “Background Application Max Frame Rate”."],
  ], note: "To undo it: turn this setting off in the same place." },
  amd: { nom: "AMD", etapes: [
    ["Close Star Citizen", "The setting is picked up when the game starts."],
    ["Open AMD Software: Adrenalin Edition", "Go to “Gaming”, “Games”, then Star Citizen. In other languages, the names change a little."],
    ["Turn on “Radeon Chill”", "It turns off Radeon Anti-Lag and Radeon Boost, if they were on."],
    ["“Min FPS” and “Max FPS”: both at 60", "With the same value twice, the game stays at 60 instead of varying."],
  ], note: "To undo it: turn Radeon Chill off in the same place." },
};

export async function guide60({ premier = false, marque = "" } = {}) {
  if (!marque) marque = ((await H.app.carte().catch(() => null)) || {}).marque;
  let quoi = GUIDES[marque] ? marque : "nvidia", el = null;
  const dessine = () => {
    const g = GUIDES[quoi];
    el.querySelector(".lia-etapes").innerHTML = g.etapes.map(([t, d], i) => row(`<span class="step-n">${i + 1}</span>${t}`, d, "", "step")).join("") + `<p class="lia-mot">${g.note}</p>`;
  };
  const f = sheet({
    title: "Star Citizen at 60 frames per second", ico: "chip", size: "lg", cls: "lia", dismiss: !premier,
    body: (b) => {
      b.innerHTML = `<p class="lia-mot">Without a cap, the game can take the whole graphics card, and Iris's voice or AI has to wait its turn. At 60, it leaves room for them, and the PC runs cooler.</p>
        <div class="lia-tete"><div class="lia-choix"></div></div><div class="lia-etapes"></div>`;
      el = b;
      segmented(b.querySelector(".lia-choix"), Object.entries(GUIDES).map(([id, g]) => ({ id, label: g.nom })), quoi, (v) => { quoi = v; dessine(); });
      dessine();
    },
    actions: [{ label: premier ? "Got it" : "Close", kind: "ghost", onTap: (close) => close(true) }],
    onClose: () => { if (premier) setSetting("accueil.images60", true); },
  });
  return f;
}

// Une seule fois, après « Relier Discord et Spotify » si elle est ouverte. Rien pendant le jeu, ni sans la voix ou l'IA d'Iris,
// ni avec une carte que le guide ne connaît pas : le bouton des Réglages reste là
export async function premierGuide(ouverte = null) {
  if (S("accueil.images60") || (store.info && store.info.demo) || (S("modules.voice") === false && S("modules.ai") === false)) return null;
  const { marque } = (await H.app.carte().catch(() => null)) || {};
  if (!GUIDES[marque]) return null;
  if (ouverte && !S("accueil.liaisons")) await new Promise((ok) => { const off = bus.on("settings", () => { if (S("accueil.liaisons")) { off(); ok(); } }); });
  return store.status.state === "connected" ? null : guide60({ premier: true, marque });
}
