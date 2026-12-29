// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les données vérifiées au lancement (services/ajour.js), côté page : l'écran de démarrage attend un peu, puis un message dit ce qui a changé.
import { demarrageDonnees } from "./demarrage.js";
import { toast } from "./ui.js";

const H = window.helm, CLE = "helm.ajour";
const phrase = (l) => (l.length > 1 ? l.slice(0, -1).join(", ") + " et " + l.at(-1) : l[0]);

export function suisAjour() {
  if (!H.ajour || sessionStorage.getItem(CLE)) return demarrageDonnees(); // page rechargée : déjà dit
  let ouvert = false, prevenu = false, fini = false;
  const suit = (e) => {
    if (fini || !e) return;
    if (e.etape) demarrageDonnees(e.etape);
    if (e.fini || e.long) demarrageDonnees();
    if (!ouvert) return;
    if (e.fini) { fini = true; sessionStorage.setItem(CLE, "1"); if (e.neuf.length) toast("Données à jour : " + phrase(e.neuf), "ok"); }
    else if (e.long && !prevenu) { prevenu = true; toast("Mise à jour des données en cours, tu peux te servir de Helm"); }
  };
  H.ajour.onEtat(suit);
  H.ajour.etat().then(suit);
  return () => { ouvert = true; H.ajour.etat().then(suit); }; // Helm est affiché : les messages peuvent sortir
}
