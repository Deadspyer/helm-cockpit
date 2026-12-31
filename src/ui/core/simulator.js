// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Simulateur (démo seulement) : un panneau qui change la situation du faux jeu.
// Helm et l'assistante réagissent exactement comme avec le vrai jeu : c'est la télémétrie
// simulée qui change, pas l'interface directement.
import { esc, switchDemo } from "./util.js";
import { icon } from "./icons.js";
import { tap } from "./touch.js";
import { store } from "./store.js";
import { toast } from "./ui.js";

export const GROUPS = [
  ["Situation", [["seat", "Aux commandes"], ["foot", "À pied"], ["takeoff", "Décoller"], ["space", "Dans l'espace"], ["place", "Changer de lieu"]]],
  ["Vol", [["landSoft", "Posé en douceur"], ["landHard", "Posé brutal"], ["quantum", "Saut quantique"], ["fuelLow", "Carburant bas"], ["boostEmpty", "Boost à sec"], ["repair", "Réparer, plein"]]],
  ["Combat", [["hit", "Impact"], ["missile", "Missile"], ["shieldsDown", "Boucliers à zéro"], ["hullCritical", "Coque critique"]]],
  ["Vie", [["pay", "Paye +25 000"], ["crime", "CrimeStat +1"], ["mission", "Nouvelle mission"], ["objective", "Objectif rempli"], ["oxygen", "Oxygène bas"], ["downed", "À terre"], ["dead", "Mort"]]],
  ["Dehors", [["radiation", "Radiations"], ["badAir", "Air irrespirable"], ["cold", "Grand froid"], ["heat", "Fournaise"], ["bodyCold", "Il gèle"], ["weather", "Beau temps"]]],
  ["Son sang", [["pen", "Un stylo"], ["drink", "Un verre"], ["overdose", "Overdose"], ["sober", "Sobre"], ["crimeClear", "CrimeStat effacé"], ["longQuantum", "Long saut"]]],
  ["Iris", [["@ask", "Une question"], ["@idle", "Une remarque"], ["@talk", "Lui parler"], ["@atc", "Station"], ["@depart", "Bon pour décoller ?"], ["@bug", "Blague de bug"], ["@rire", "Quelque chose l'amuse"], ["@pl.perd", "La perdre"], ["@pl.arrive", "Arriver à l'épave"]]],
  // Le temps en accéléré, pour l'histoire d'Iris (core/confiance.js). Aucun chiffre n'est montré
  ["La lettre", [["@lt.ouvre", "L'ouvrir"], ["@lt.soiree", "Une soirée passe"], ["@lt.demain", "Un jour passe"], ["@lt.heures", "Dix heures passent"], ["@lt.retour", "Helm redémarre"], ["@lt.zero", "Repartir de zéro"]]],
  ["Démo", [["@exit", "Quitter la démo"]]],
];

// « Aux commandes · Orison · 120 m · quantum traveling » : ce panneau et la fenêtre du mode développement (sim-window.js)
export function situation(s) {
  const what = { pilot: "Aux commandes", foot: "À pied", turret: "Tourelle" }[s.phase] || s.phase;
  return `${what} · ${s.place}${s.alt ? ` · ${s.alt} m` : ""}${s.q !== "IDLE" ? ` · quantum ${s.q.toLowerCase()}` : ""}`;
}

let panel, chip, timer = null, replie = () => {};

export function startSimulator() {
  if (!store.info || !store.info.demo) return;
  chip = document.createElement("button");
  chip.className = "b-chip b-sim";
  chip.innerHTML = `${icon("play")}<span>SIMULATEUR</span>`;
  const right = document.querySelector(".b-right");
  if (right) right.insertBefore(chip, right.firstChild);
  // Mode développement : le simulateur est dans sa propre fenêtre ; elle nous renvoie les ordres d'Iris
  if (store.info.simWindow) {
    tap(chip, () => window.helm.sim.open());
    window.helm.sim.onRun((cmd) => run(cmd));
    return;
  }

  panel = document.createElement("aside");
  panel.className = "sim";
  panel.innerHTML = `<header><b>${icon("play")} Simulateur</b><small class="sim-state">—</small><button class="sim-x" aria-label="Fermer">${icon("close")}</button></header>
    ${GROUPS.map(([g, items]) => `<section><h4>${esc(g)}</h4><div>${items.map(([id, label]) => `<button class="btn sim-b" data-c="${id}">${esc(label)}</button>`).join("")}</div></section>`).join("")}`;
  document.body.appendChild(panel);

  const toggle = (open) => {
    panel.classList.toggle("open", open);
    chip.classList.toggle("on", open);
    clearInterval(timer);
    if (open) { refresh(); timer = setInterval(refresh, 1000); }
  };
  replie = () => toggle(false);
  tap(chip, () => toggle(!panel.classList.contains("open")));
  tap(panel.querySelector(".sim-x"), () => toggle(false));
  panel.querySelectorAll(".sim-b").forEach((b) => tap(b, () => run(b.dataset.c)));
  toggle(true);
}

async function run(cmd) {
  const iris = window.HelmApp && window.HelmApp.iris;
  if (cmd === "@exit") { await switchDemo(false); return; }
  if (cmd.startsWith("@")) {
    if (!iris) return;
    if (cmd.startsWith("@pl.") && iris.essaiPlace) { replie(); iris.essaiPlace[cmd.slice(4)](); return; }
    if (cmd === "@ask") iris.ask();
    else if (cmd === "@idle") { if (!iris.remark()) toast("Elle se méfie encore : pas un mot de trop", "warn"); }
    else if (cmd === "@talk") iris.talk();
    else if (cmd === "@atc") iris.atc();
    else if (cmd === "@depart") iris.depart();
    else if (cmd === "@bug") iris.bug();
    else if (cmd === "@rire") iris.rire();
    else if (cmd.startsWith("@lt.") && iris.essaiLettre) { await iris.essaiLettre[cmd.slice(4)](); if (/soiree|demain|heures/.test(cmd)) toast("C'est passé", "ok"); }
    return;
  }
  const r = await window.helm.demo.sim(cmd);
  if (r && !r.ok) toast(r.msg, "warn");
  else if (r && panel) panel.querySelector(".sim-state").textContent = r.msg;
  if (panel) refresh();
}

async function refresh() {
  const s = await window.helm.demo.state();
  if (s) panel.querySelector(".sim-state").textContent = situation(s);
}
