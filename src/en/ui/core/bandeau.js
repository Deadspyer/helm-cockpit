// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Bandeau d'alerte : ce qu'Iris dirait, écrit en grand en haut de l'écran quand elle ne peut pas le dire
// (coupée, muette, voix arrêtée ou pas installée). Rouge : danger. Orange : le reste. Il s'efface tout seul.
// Les voyants et le contour qui clignote restent comme avant : ce qu'ils montrent déjà n'est pas répété ici.
import { esc } from "./util.js";
import { icon } from "./icons.js";
import { tap } from "./touch.js";
import { S } from "./store.js";
import { manques, enCourt } from "./depart.js";
import { contratDe } from "../data/decks.js";
import * as HUD from "./hud.js";

const contrat = (f) => { const d = contratDe(f); return d ? `${d.title || "Tracked contract"}: ${d.objectives_completed || 0} of ${d.objectives_total || "?"}` : "Tracked contract"; };
// Situation d'Iris → [niveau, icône, titre, détail, secondes]. Titre et détail : texte, ou fonction (x, image)
const TABLE = {
  pullUp: ["danger", "alert", "PULL UP!", "The ground is coming up too fast", 4],
  hullLow: ["danger", "alert", "HULL BELOW 35%", "Get to safety and repair", 8],
  boostEmpty: ["warn", "bolt", "BOOST EMPTY", "Let it recharge", 4],
  healthLow: ["danger", "life", "LOW HEALTH", "Heal up", 7],
  healthCrit: ["danger", "life", "CRITICAL HEALTH", "Heal up right now", 9],
  oxygen: ["danger", "life", "LOW OXYGEN", (x) => (x ? `Empty in ${x} at this rate: check your helmet` : "Stop exerting yourself and check your helmet"), 8],
  overdose: ["danger", "alert", "OVERDOSE", "No more pens for now", 8],
  airMauvais: ["danger", "alert", "UNBREATHABLE AIR", "Keep your helmet on", 8],
  radiation: ["warn", "alert", "RADIATION", "Irradiated area: be quick", 7],
  radiationLong: ["danger", "alert", "RADIATION", "Exposed for too long: get out of the area", 8],
  corpsFroid: ["danger", "thermo", "YOU'RE TOO COLD", "Low body temperature", 8],
  corpsChaud: ["danger", "thermo", "YOU'RE TOO HOT", "High body temperature", 8],
  dehorsFroid: ["warn", "thermo", "EXTREME COLD", (x) => `Minus ${x} °C outside`, 6],
  dehorsChaud: ["warn", "thermo", "EXTREME HEAT", (x) => `${x} °C outside`, 6],
  hungry: ["warn", "heart", "YOU'RE HUNGRY", "Food below 25%", 6],
  starving: ["danger", "heart", "EAT NOW", "Food below 10%", 8],
  thirsty: ["warn", "refuel", "YOU'RE THIRSTY", "Hydration below 25%", 6],
  parched: ["danger", "refuel", "DRINK NOW", "Hydration below 10%", 8],
  hungryThirsty: ["warn", "heart", "HUNGER AND THIRST", "Both gauges are below 25%", 7],
  crime1: ["warn", "alert", (x) => `CRIMESTAT ${x}`, "You're wanted", 7],
  crime3: ["warn", "alert", (x) => `CRIMESTAT ${x}`, "They're sending people after you", 7],
  crime5: ["danger", "alert", "CRIMESTAT 5", "The whole system is after you", 8],
  crimeFin: ["warn", "check", "CRIMESTAT CLEARED", "Nobody's after you anymore", 6],
  qt30: ["warn", "quantum", "ARRIVING IN 30 SECONDS", (x) => x, 7],
  contract: ["warn", "target", "OBJECTIVE COMPLETE", (x, f) => contrat(f), 6],
  missionTemps: ["warn", "history", "TIME LIMIT", (x) => `Only ${x} left for the mission`, 8],
  freinOublie: ["warn", "brake", "HANDBRAKE ON", "Release it before you leave", 7],
  departMoteurs: ["warn", "refuel", "BEFORE YOU LEAVE", (x, f) => enCourt(manques(f)), 8],
  vivres: ["warn", "inventory", "BEFORE YOU LEAVE", (x) => `You're leaving ${x}`, 8], rienSurToi: ["warn", "inventory", "LEAVING EMPTY-HANDED", "No weapon, no MedPen, no multitool on you", 8],
  cargoIci: ["warn", "crate", "ROUTE STOP", (x) => x.replace(/^./, (c) => c.toUpperCase()), 12], cargoSuite: ["warn", "nav", "NEXT STOP", (x) => x, 10], cargoFin: ["warn", "check", "ROUTE COMPLETE", "Everything's delivered", 7],
  coursesIci: ["warn", "cart", "BUY HERE", (x) => x, 10], coursesSuite: ["warn", "nav", "NEXT STEP", (x) => x, 10], coursesFin: ["warn", "check", "SHOPPING DONE", "Everything on your list is bought", 7],
};
export const connue = (kind) => !!TABLE[kind];

let el = null, cours = null, timer = 0;
const file = []; // en attente : trois au plus, oubliées après vingt secondes
function montrer(b) {
  if (!el) {
    el = document.createElement("div");
    el.id = "bandeau"; el.setAttribute("role", "alert");
    document.body.append(el);
  }
  clearTimeout(timer);
  cours = b;
  el.className = b.lv;
  el.innerHTML = `${icon(b.ico)}<div><b>${esc(b.titre)}</b>${b.detail || b.appui ? `<span>${esc([b.detail, b.appui && b.appui.dit].filter(Boolean).join(". "))}</span>` : ""}</div>${b.bouton ? `<button class="bn-b">${esc(b.bouton.label)}</button>` : ""}`;
  void el.offsetWidth; // repart de l'état caché, sinon pas de glissement
  el.classList.add("on");
  document.body.classList.add("bandeau-on"); // les notifications passent dessous
  if (b.bouton) tap(el.querySelector(".bn-b"), () => { fermer(); b.bouton.run(); });
  for (const x of [el.querySelector("div"), el.querySelector(".ico")]) if (x) tap(x, () => { fermer(); if (b.appui) b.appui.run(); }); // un appui le ferme, et fait ce qu'il annonce s'il annonce quelque chose
  timer = setTimeout(fermer, (b.sec || 6) * 1000);
  HUD.alerte(b);
}
export function fermer() {
  clearTimeout(timer);
  if (el) el.classList.remove("on");
  if (cours) HUD.retire("alerte");
  document.body.classList.remove("bandeau-on");
  cours = null;
  const t = Date.now();
  while (file.length && t - file[0].at > 20000) file.shift();
  if (file.length) timer = setTimeout(() => { const b = file.shift(); if (b) montrer(b); }, 350);
}
export function bandeau(b) {
  if (S("alerts.bandeau", true) === false && !b.bouton) return false; // une demande retenue s'explique toujours
  const n = { lv: "warn", ico: "alert", detail: "", ...b, at: Date.now() };
  // Même alerte, réponse à ton appui, ou danger par-dessus autre chose : tout de suite. Sinon, chacune son tour.
  if (!cours || cours.id === n.id || ((n.lv === "danger" || n.bouton) && cours.lv !== "danger")) { montrer(n); return true; }
  const i = file.findIndex((x) => x.id === n.id);
  if (i >= 0) file.splice(i, 1);
  file.push(n);
  while (file.length > 3) file.shift();
  return true;
}
// Une situation reconnue par core/iris-reactions.js
export function signaler(kind, x = "", f = null) {
  const a = TABLE[kind];
  if (!a) return false;
  const t = (v) => (typeof v === "function" ? v(x, f) : v);
  return bandeau({ id: kind, lv: a[0], ico: a[1], titre: t(a[2]), detail: t(a[3]), sec: a[4] });
}
