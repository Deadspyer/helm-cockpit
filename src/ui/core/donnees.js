// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Données du jeu reprises en ligne par Helm (services/donnees.js) : elles remplacent sur place les listes livrées avec lui, au
// démarrage puis à chaque mise à jour. Rien à réinstaller quand le jeu change.
import { bus } from "./util.js";
import { suisMinerais } from "../data/minerais.js";
import { suisMinage } from "../data/minage-equip.js";
import { suisSignatures } from "../data/signals.js";
import { suisQualites } from "../data/qualites.js";
import { suisNotes } from "./gamenotes.js";

const D = window.helm.donnees;
const recente = (a, b) => { const [x, y] = [a, b].map((v) => String(v).split(".").map(Number)); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

async function reprend() {
  const d = await D.lit();
  // Chaque liste à part : une liste abîmée n'empêche pas les autres
  for (const [x, f] of [[d.notifications, suisNotes], [d.minerais, (m) => { suisMinerais(m); suisSignatures(m, recente); }], [d.minage, suisMinage], [d.qualites, suisQualites]]) if (x) try { f(x); } catch (e) { console.error("[données]", e); }
}
export async function initDonnees() {
  if (!D) return;
  D.onChange(() => reprend().then(() => bus.emit("donnees")).catch((e) => console.error("[données]", e)));
  await reprend().catch((e) => console.error("[données]", e));
}
