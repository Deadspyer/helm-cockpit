// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les filtres de l'écran CARTE : ne montrer que les lieux où l'on trouve ce qu'on cherche. Plusieurs filtres : le lieu doit tout avoir.
// Chaque lieu porte ses services dans « sv », une lettre par service (main/services/lieux-services.js). Rien n'est gardé d'une session à l'autre.
import { esc } from "./util.js";
import { icon } from "./icons.js";

// [lettre, sur la touche, sur la fiche du lieu, icône]
export const SERVICES = [
  ["a", "Freight elevators", "Freight elevators", "lift"], ["n", "Sortir un vaisseau", "Vaisseaux", "ship"],
  ["b", "Acheter des ressources", "Achat", "cart"], ["w", "Sortir un véhicule", "Véhicules", "rover"],
  ["v", "Vendre des ressources", "Vente", "tag"], ["p", "Faire le plein", "Plein", "refuel"],
  ["f", "Raffinerie", "Raffinerie", "cog"], ["r", "Réparer", "Réparations", "workshop"],
  ["m", "Boutiques", "Boutiques", "shop"], ["c", "Clinique", "Clinique", "heart"],
];
const choisis = new Set();
export const actifs = () => choisis.size;
export const bascule = (k) => { if (!choisis.delete(k)) choisis.add(k); };
export const efface = () => choisis.clear();
const a = (x, l) => l.every((k) => (x.sv || "").includes(k));
export const passe = (x) => a(x, [...choisis]);
export const noms = () => SERVICES.filter(([k]) => choisis.has(k)).map((s) => s[2]).join(" + ");
export const dit = (x) => SERVICES.filter(([k]) => (x.sv || "").includes(k)).map((s) => s[2]).join(" · ");
// Les touches, avec le nombre de lieux qu'il resterait en touchant chacune. L : les lieux de la vue
export const touches = (L) => SERVICES.map(([k, n, , ico]) => { const c = L.filter((x) => a(x, [...choisis, k])).length, on = choisis.has(k); return `<button class="ct-f${on ? " on" : ""}${c ? "" : " nul"}" data-f="${k}">${icon(ico)}<b>${esc(n)}</b><i class="num">${c}</i></button>`; }).join("");
