// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Rapport de diagnostic (services/rapport.js) : avant, la fenêtre qui dit tout ce qui est relevé ; pendant la mesure, et seulement là, la page dit quel écran elle montre.
// Le reste du temps, rien ne tourne ici.
import { bus } from "./util.js";
import { toast, sheet } from "./ui.js";

const R = window.helm.rapport, PAS = 5000;
export const etat = { enCours: false, min: 0, dernier: 0 };
let bat = 0;

const mot = (el) => (el ? el.textContent.replace(/\(\d+\)/, "").trim() : "");
export function ecranVu() {
  if (document.body.classList.contains("veille")) return "Screensaver";
  const e = document.querySelector(".space.active"), rail = mot(document.querySelector(".rail-item.active span"));
  const o = e && e.querySelector(":is(.bd-tabs, .lo-tabs, .set-tabs, .tc-tabs) :is(.on, .active)");
  return [rail, mot(o)].filter(Boolean).join(" › ") || "Other";
}
const dit = () => R.vu(ecranVu());

function recoit(e) {
  if (!e) return;
  Object.assign(etat, e);
  if (etat.enCours && !bat) { dit(); bat = setInterval(dit, PAS); }
  if (!etat.enCours && bat) { clearInterval(bat); bat = 0; }
  bus.emit("rapport", etat);
}
export function initRapport() {
  if (!R) return; // tablette : la mesure se lance sur le PC
  R.onEtat(recoit);
  R.onFini((r) => (r && r.ok ? toast("Diagnostic report ready, in SETTINGS › Helm", "ok") : toast((r && r.msg) || "Report not possible", "warn")));
  R.etat().then(recoit).catch(() => {});
}
// Rien n'est lu avant ce « oui », demandé à chaque fois
const RELEVE = ["Your hardware: processor, graphics card and its driver, memory and its speed, screens, Windows version.", "The PC during the recording: load, clock speeds, temperatures, power draw, memory and video memory in use.",
  "Whether Star Citizen is running or not.", "What Helm and the programs it opens take, and which Helm screen is showing.", "Your Helm settings: AI, voice, listening, installed modules, options on or off.",
  "Helm's latest logs: its errors, its warnings and what it did. What you say, your names and your folders are taken out."];
export const previens = () => new Promise((oui) => sheet({
  title: "Diagnostic report", ico: "alert", size: "lg", cls: "rap-dit", onClose: (v) => oui(!!v),
  body: (el) => (el.innerHTML = `<p><b>Warning: Helm is about to collect information about your computer, to help us find what's wrong.</b></p><h3>What is collected</h3><ul>${RELEVE.map((x) => `<li>${x}</li>`).join("")}</ul>
    <h3>What is never in it</h3><p>Your name, your PC's name, your folders, your passwords, your hangar, what you say, and what the game sends to Helm.</p><p>Nothing is sent: the report stays on your PC. You can read it, then give it yourself to whoever you want.</p>`),
  actions: [{ label: "CANCEL", kind: "ghost", onTap: (ferme) => ferme(false) }, { label: "OK, START", kind: "primary", icon: "gauge", onTap: (ferme) => ferme(true) }],
}));
export const demarre = () => R.demarre().then(recoit);
export const arrete = () => R.arrete();
export const ouvre = () => R.ouvre();
export const enregistre = () => R.enregistre();
