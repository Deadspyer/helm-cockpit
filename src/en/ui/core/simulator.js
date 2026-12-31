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
  ["Situation", [["seat", "At the controls"], ["foot", "On foot"], ["takeoff", "Take off"], ["space", "In space"], ["place", "Change place"]]],
  ["Flight", [["landSoft", "Soft landing"], ["landHard", "Hard landing"], ["quantum", "Quantum jump"], ["fuelLow", "Low fuel"], ["boostEmpty", "Boost empty"], ["repair", "Repair, refuel"]]],
  ["Combat", [["hit", "Impact"], ["missile", "Missile"], ["shieldsDown", "Shields at zero"], ["hullCritical", "Hull critical"]]],
  ["Life", [["pay", "Pay +25,000"], ["crime", "CrimeStat +1"], ["mission", "New mission"], ["objective", "Objective complete"], ["oxygen", "Low oxygen"], ["downed", "Downed"], ["dead", "Dead"]]],
  ["Outside", [["radiation", "Radiation"], ["badAir", "Unbreathable air"], ["cold", "Extreme cold"], ["heat", "Scorching heat"], ["bodyCold", "Freezing"], ["weather", "Nice weather"]]],
  ["Bloodstream", [["pen", "A pen"], ["drink", "A drink"], ["overdose", "Overdose"], ["sober", "Sober"], ["crimeClear", "CrimeStat cleared"], ["longQuantum", "Long jump"]]],
  ["Iris", [["@ask", "A question"], ["@idle", "A remark"], ["@talk", "Talk to her"], ["@atc", "Station"], ["@depart", "Good to take off?"], ["@bug", "Bug joke"], ["@rire", "Something amuses her"], ["@pl.perd", "Lose her"], ["@pl.arrive", "Reach the wreck"]]],
  // Le temps en accéléré, pour l'histoire d'Iris (core/confiance.js). Aucun chiffre n'est montré
  ["The letter", [["@lt.ouvre", "Open it"], ["@lt.soiree", "An evening later"], ["@lt.demain", "A day later"], ["@lt.heures", "Ten hours later"], ["@lt.retour", "Helm restarts"], ["@lt.zero", "Start from scratch"]]],
  ["Demo", [["@exit", "Leave the demo"]]],
];

// « Aux commandes · Orison · 120 m · quantum traveling » : ce panneau et la fenêtre du mode développement (sim-window.js)
export function situation(s) {
  const what = { pilot: "At the controls", foot: "On foot", turret: "Turret" }[s.phase] || s.phase;
  return `${what} · ${s.place}${s.alt ? ` · ${s.alt} m` : ""}${s.q !== "IDLE" ? ` · quantum ${s.q.toLowerCase()}` : ""}`;
}

let panel, chip, timer = null, replie = () => {};

export function startSimulator() {
  if (!store.info || !store.info.demo) return;
  chip = document.createElement("button");
  chip.className = "b-chip b-sim";
  chip.innerHTML = `${icon("play")}<span>SIMULATOR</span>`;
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
  panel.innerHTML = `<header><b>${icon("play")} Simulator</b><small class="sim-state">—</small><button class="sim-x" aria-label="Close">${icon("close")}</button></header>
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
    else if (cmd === "@idle") { if (!iris.remark()) toast("She's still wary: not one word too many", "warn"); }
    else if (cmd === "@talk") iris.talk();
    else if (cmd === "@atc") iris.atc();
    else if (cmd === "@depart") iris.depart();
    else if (cmd === "@bug") iris.bug();
    else if (cmd === "@rire") iris.rire();
    else if (cmd.startsWith("@lt.") && iris.essaiLettre) { await iris.essaiLettre[cmd.slice(4)](); if (/soiree|demain|heures/.test(cmd)) toast("Done", "ok"); }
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
