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

const contrat = (f) => { const d = contratDe(f); return d ? `${d.title || "Contrat suivi"} : ${d.objectives_completed || 0} sur ${d.objectives_total || "?"}` : "Contrat suivi"; };
// Situation d'Iris → [niveau, icône, titre, détail, secondes]. Titre et détail : texte, ou fonction (x, image)
const TABLE = {
  pullUp: ["danger", "alert", "REMONTE !", "Le sol arrive trop vite", 4],
  hullLow: ["danger", "alert", "COQUE SOUS 35 %", "Mets-toi à l'abri et répare", 8],
  boostEmpty: ["warn", "bolt", "BOOST VIDE", "Laisse-le se recharger", 4],
  healthLow: ["danger", "life", "SANTÉ BASSE", "Soigne-toi", 7],
  healthCrit: ["danger", "life", "SANTÉ CRITIQUE", "Soigne-toi tout de suite", 9],
  oxygen: ["danger", "life", "OXYGÈNE BAS", (x) => (x ? `Vide dans ${x} à ce rythme : vérifie ton casque` : "Arrête l'effort et vérifie ton casque"), 8],
  overdose: ["danger", "alert", "OVERDOSE", "Plus de stylo pour le moment", 8],
  airMauvais: ["danger", "alert", "AIR NON RESPIRABLE", "Garde ton casque", 8],
  radiation: ["warn", "alert", "RADIATIONS", "Zone irradiée : fais vite", 7],
  radiationLong: ["danger", "alert", "RADIATIONS", "Exposition trop longue : sors de la zone", 8],
  corpsFroid: ["danger", "thermo", "TU AS TROP FROID", "Température du corps basse", 8],
  corpsChaud: ["danger", "thermo", "TU AS TROP CHAUD", "Température du corps haute", 8],
  dehorsFroid: ["warn", "thermo", "GRAND FROID", (x) => `Moins ${x} °C dehors`, 6],
  dehorsChaud: ["warn", "thermo", "FORTE CHALEUR", (x) => `${x} °C dehors`, 6],
  hungry: ["warn", "heart", "TU AS FAIM", "Satiété sous 25 %", 6],
  starving: ["danger", "heart", "MANGE MAINTENANT", "Satiété sous 10 %", 8],
  thirsty: ["warn", "refuel", "TU AS SOIF", "Hydratation sous 25 %", 6],
  parched: ["danger", "refuel", "BOIS MAINTENANT", "Hydratation sous 10 %", 8],
  hungryThirsty: ["warn", "heart", "FAIM ET SOIF", "Les deux jauges sont sous 25 %", 7],
  crime1: ["warn", "alert", (x) => `CRIMESTAT ${x}`, "Tu es recherché", 7],
  crime3: ["warn", "alert", (x) => `CRIMESTAT ${x}`, "On va t'envoyer du monde", 7],
  crime5: ["danger", "alert", "CRIMESTAT 5", "Tout le système te cherche", 8],
  crimeFin: ["warn", "check", "CRIMESTAT EFFACÉ", "Plus personne ne te cherche", 6],
  qt30: ["warn", "quantum", "ARRIVÉE DANS 30 SECONDES", (x) => x, 7],
  contract: ["warn", "target", "OBJECTIF REMPLI", (x, f) => contrat(f), 6],
  missionTemps: ["warn", "history", "TEMPS LIMITÉ", (x) => `Plus que ${x} pour la mission`, 8],
  freinOublie: ["warn", "brake", "FREIN À MAIN SERRÉ", "Desserre-le avant de partir", 7],
  departMoteurs: ["warn", "refuel", "AVANT DE PARTIR", (x, f) => enCourt(manques(f)), 8],
  vivres: ["warn", "inventory", "AVANT DE PARTIR", (x) => `Tu pars ${x}`, 8], rienSurToi: ["warn", "inventory", "TU PARS AVEC RIEN", "Ni arme, ni MedPen, ni multitool sur toi", 8],
  cargoIci: ["warn", "crate", "ARRÊT DE LA TOURNÉE", (x) => x.replace(/^./, (c) => c.toUpperCase()), 12], cargoSuite: ["warn", "nav", "PROCHAIN ARRÊT", (x) => x, 10], cargoFin: ["warn", "check", "TOURNÉE FINIE", "Tout est livré", 7],
  coursesIci: ["warn", "cart", "À ACHETER ICI", (x) => x, 10], coursesSuite: ["warn", "nav", "PROCHAINE ÉTAPE", (x) => x, 10], coursesFin: ["warn", "check", "COURSES TERMINÉES", "Toute ta liste est achetée", 7],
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
