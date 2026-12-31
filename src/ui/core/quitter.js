// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// QUITTER : la même fenêtre depuis la barre de gauche et depuis RÉGLAGES. Iris réagit à son ouverture (core/assistant.js), et finit
// sa phrase avant que Helm s'éteigne : l'écran s'efface pendant ce temps, deux secondes et demie au plus.
import { bus } from "./util.js";
import { confirmHold } from "./ui.js";
import { voixEnCours } from "./voice.js";

const ATTENTE = 2500;
export async function quitter() {
  bus.emit("quitter", "ouvre");
  const ok = await confirmHold({ title: "Quitter Helm ?", ico: "quit", label: "Maintenir pour quitter", ms: 800, text: "Le tableau de bord s'éteint, et le suivi de la tête avec lui." });
  if (!ok) return bus.emit("quitter", "reste");
  const fin = performance.now() + ATTENTE;
  if (voixEnCours()) document.body.classList.add("part");
  while (voixEnCours() && performance.now() < fin) await new Promise((r) => setTimeout(r, 60));
  window.helm.app.quit();
}
