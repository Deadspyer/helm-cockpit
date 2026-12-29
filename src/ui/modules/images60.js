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
    ["Ferme Star Citizen", "Le réglage est pris au lancement du jeu."],
    ["Ouvre NVIDIA App, page « Graphismes »", "Elle est dans le menu Démarrer de Windows. Reste sur « Paramètres du programme »."],
    ["Choisis Star Citizen dans la liste", "Il n'y est pas ? « Ajouter un programme », puis StarCitizen.exe, dans le dossier Bin64 du jeu."],
    ["« Nombre d'images par seconde maximal » : 60", "Dans « Paramètres de pilote ». Active-le et mets 60. Pas celui qui finit par « des applications en arrière-plan »."],
  ], note: "Pour revenir en arrière : éteins ce réglage au même endroit." },
  amd: { nom: "AMD", etapes: [
    ["Ferme Star Citizen", "Le réglage est pris au lancement du jeu."],
    ["Ouvre AMD Software: Adrenalin Edition", "Va dans « Gaming », « Games », puis Star Citizen. En français, les noms changent un peu."],
    ["Allume « Radeon Chill »", "Il éteint Radeon Anti-Lag et Radeon Boost, s'ils étaient allumés."],
    ["« Min FPS » et « Max FPS » : 60 tous les deux", "Avec deux fois la même valeur, le jeu reste à 60 au lieu de varier."],
  ], note: "Pour revenir en arrière : éteins Radeon Chill au même endroit." },
};

export async function guide60({ premier = false, marque = "" } = {}) {
  if (!marque) marque = ((await H.app.carte().catch(() => null)) || {}).marque;
  let quoi = GUIDES[marque] ? marque : "nvidia", el = null;
  const dessine = () => {
    const g = GUIDES[quoi];
    el.querySelector(".lia-etapes").innerHTML = g.etapes.map(([t, d], i) => row(`<span class="step-n">${i + 1}</span>${t}`, d, "", "step")).join("") + `<p class="lia-mot">${g.note}</p>`;
  };
  const f = sheet({
    title: "Star Citizen à 60 images par seconde", ico: "chip", size: "lg", cls: "lia", dismiss: !premier,
    body: (b) => {
      b.innerHTML = `<p class="lia-mot">Sans limite, le jeu peut prendre toute la carte graphique, et la voix ou l'IA d'Iris attendent leur tour. À 60, il en laisse pour elles, et le PC chauffe moins.</p>
        <div class="lia-tete"><div class="lia-choix"></div></div><div class="lia-etapes"></div>`;
      el = b;
      segmented(b.querySelector(".lia-choix"), Object.entries(GUIDES).map(([id, g]) => ({ id, label: g.nom })), quoi, (v) => { quoi = v; dessine(); });
      dessine();
    },
    actions: [{ label: premier ? "Compris" : "Fermer", kind: "ghost", onTap: (close) => close(true) }],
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
