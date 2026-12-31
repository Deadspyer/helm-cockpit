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
  if (document.body.classList.contains("veille")) return "Écran de veille";
  const e = document.querySelector(".space.active"), rail = mot(document.querySelector(".rail-item.active span"));
  const o = e && e.querySelector(":is(.bd-tabs, .lo-tabs, .set-tabs, .tc-tabs) :is(.on, .active)");
  return [rail, mot(o)].filter(Boolean).join(" › ") || "Autre";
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
  R.onFini((r) => (r && r.ok ? toast("Rapport de diagnostic prêt, dans RÉGLAGES › Helm", "ok") : toast((r && r.msg) || "Rapport impossible", "warn")));
  R.etat().then(recoit).catch(() => {});
}
// Rien n'est lu avant ce « oui », demandé à chaque fois
const RELEVE = ["Ton matériel : processeur, carte graphique et son pilote, mémoire et sa fréquence, écrans, version de Windows.", "Le PC pendant la mesure : charge, fréquences, températures, consommation, mémoire et mémoire vidéo utilisées.",
  "Si Star Citizen tourne ou non.", "Ce que prennent Helm et les programmes qu'il ouvre, et l'écran de Helm affiché.", "Tes réglages de Helm : IA, voix, écoute, modules installés, options allumées ou éteintes.",
  "Les derniers logs de Helm : ses erreurs, ses avertissements, et ce qu'il a fait. Ce que tu dis, tes noms et tes dossiers en sont retirés."];
export const previens = () => new Promise((oui) => sheet({
  title: "Rapport de diagnostic", ico: "alert", size: "lg", cls: "rap-dit", onClose: (v) => oui(!!v),
  body: (el) => (el.innerHTML = `<p><b>Attention : Helm va relever des informations sur ton ordinateur, pour nous aider à trouver ce qui ne va pas.</b></p><h3>Ce qui est relevé</h3><ul>${RELEVE.map((x) => `<li>${x}</li>`).join("")}</ul>
    <h3>Ce qui n'y est jamais</h3><p>Ton nom, celui de ton PC, tes dossiers, tes mots de passe, ton hangar, ce que tu dis, et ce que le jeu envoie à Helm.</p><p>Rien n'est envoyé : le rapport reste sur ton PC. Tu peux le lire, puis le donner toi-même à qui tu veux.</p>`),
  actions: [{ label: "ANNULER", kind: "ghost", onTap: (ferme) => ferme(false) }, { label: "D'ACCORD, DÉMARRER", kind: "primary", icon: "gauge", onTap: (ferme) => ferme(true) }],
}));
export const demarre = () => R.demarre().then(recoit);
export const arrete = () => R.arrete();
export const ouvre = () => R.ouvre();
export const enregistre = () => R.enregistre();
