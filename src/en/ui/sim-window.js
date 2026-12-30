// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fenêtre du simulateur (mode développement en démo) : change la situation du faux jeu.
// Les scènes passent directement au faux jeu ; les ordres d'Iris et « quitter la démo » sont
// renvoyés à la fenêtre de Helm.
import { esc } from "./core/util.js";
import { icon } from "./core/icons.js";
import { GROUPS, situation } from "./core/simulator.js";

const H = window.helm;
document.body.innerHTML = `<aside class="sim open">
  <header><b>${icon("play")} Simulator</b><small class="sim-state">—</small></header>
  ${GROUPS.map(([g, items]) => `<section><h4>${esc(g)}</h4><div>${items.map(([id, label]) => `<button class="btn sim-b" data-c="${id}">${esc(label)}</button>`).join("")}</div></section>`).join("")}
  <p class="sim-note">Each button changes the fake game's telemetry: Helm reacts as it would for real.</p></aside>`;
const state = document.querySelector(".sim-state");

document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-c]");
  if (!b) return;
  const cmd = b.dataset.c;
  b.classList.add("pressing"); setTimeout(() => b.classList.remove("pressing"), 180);
  if (cmd.startsWith("@")) { await H.sim.relay(cmd); return; }
  const r = await H.demo.sim(cmd);
  if (r) state.textContent = r.msg || "";
  refresh();
});

async function refresh() {
  const s = await H.demo.state().catch(() => null);
  if (s) state.textContent = situation(s);
}
refresh();
setInterval(refresh, 1000);
