// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'aide de Helm (src/aide, faite par build/aide.mjs) : elle s'ouvre dans le navigateur, à la page de l'écran affiché.
// Sur une tablette, elle est servie par le même petit serveur, avec un bouton pour revenir à Helm.
import { WEB, mem } from "./util.js";
import { store } from "./store.js";
import { toast } from "./ui.js";

// Écran, ou vue de BORD → page de l'aide. build/aide.mjs refuse un nom qui n'existe pas
export const PAGES = {
  pc: "pc", bord: "bord", logistique: "logistique", cargo: "logistique-cargo", hangar: "hangar", carte: "carte", touches: "touches", reglages: "reglages",
  cruise: "bord-voler", quantum: "bord-voler", approach: "bord-voler", energy: "bord-energie-et-combat", shields: "bord-energie-et-combat", combat: "bord-energie-et-combat", systems: "bord-energie-et-combat",
  scan: "bord-scanner-et-miner", mining: "bord-scanner-et-miner", salvage: "bord-scanner-et-miner", foot: "bord-a-pied",
};
export async function aide(page = "") {
  const ici = document.body.dataset.space, id = page || (ici === "bord" && PAGES[store.bordVue]) || (ici === "logistique" && PAGES[mem.get("logistique.tab", "")]) || PAGES[ici] || "bienvenue";
  if (WEB) { const ou = "/aide/index.html#" + id; if (!window.open(ou, "_blank")) location.href = ou; return; } // nouvel onglet refusé : à la place de Helm, le bouton y ramène
  const r = await window.helm.app.aide(id);
  toast(r && r.ok ? "L'aide est ouverte dans ton navigateur" : (r && r.msg) || "Aide introuvable", r && r.ok ? "ok" : "warn");
}
