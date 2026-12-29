// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Enchaîner les étapes : un ordre de ta part, plusieurs commandes du jeu à la suite (démarrage, ton énergie, RADADA, atterrissage).
// Licence du jeu : c'est toi qui lances, par un appui ou par une phrase. Jamais une donnée du jeu, jamais en boucle, et rien qui
// vise, tire ou pilote. Le rythme est régulier, juste assez lent pour que le jeu suive : il n'imite personne et ne cache rien.
// Chaque étape s'affiche (core/protocole.js) ; un appui ou « Iris, stop » arrête tout. Réglage coupé d'origine (Réglages › Star
// Citizen), sauf RADADA et le chat masqué au démarrage, actifs d'origine avec leur interrupteur. Ces suites sont écrites ici :
// personne ne fabrique les siennes.
import { bus, WEB } from "./util.js";
import { store, S } from "./store.js";
import { shipKey } from "./vaisseau.js";
import { pilote } from "./regle-vaisseau.js";

export const enchaine = (quoi) => !WEB && (quoi === "radada" || quoi === "chat" || S("enchaine.on", false) === true) && S("enchaine." + quoi, true) !== false;
export const dort = (ms) => new Promise((r) => setTimeout(r, ms));

let cours = null, avant = Promise.resolve();
export const enCours = () => cours;
export function arrete() { if (cours) cours.stop = true; }
const vit = (m) => cours === m && !m.stop && !!pilote(store.frame) && shipKey() === m.ship;

// pas : [{ nom, fait: envoie → vrai si c'est parti, utile: faux, l'étape est inutile, attend: ce qu'il faut attendre avant, max: combien
// de temps, apres: pause, libre: un échec ne coupe pas la suite, l'étape est notée « sautée » }]
// → { fin: "fait" | "arret" | "refus", a: l'étape où ça s'est arrêté, sautees }. Une seule suite à la fois : la nouvelle arrête l'autre
export async function lance(titre, pas) {
  arrete();
  const m = { titre, pas, i: 0, stop: false, ship: shipKey(), sautees: [], fin: "", a: "" }, prec = avant;
  let libere; avant = new Promise((r) => { libere = r; });
  await prec;
  cours = m;
  try {
    let fin = "fait";
    for (; m.i < pas.length; m.i++) {
      const p = pas[m.i];
      if (!vit(m)) { fin = "arret"; break; }
      if (p.utile && !p.utile()) continue;
      m.a = p.nom; bus.emit("suite", m);
      if (p.attend) {
        for (let t = 0; vit(m) && !p.attend() && t < (p.max || 10000); t += 100) await dort(100);
        if (!vit(m)) { fin = "arret"; break; }
        if (!p.attend()) { if (!p.libre) { fin = "refus"; break; } m.sautees.push(p.nom); continue; }
      }
      const ok = await p.fait(() => vit(m));
      if (!ok && !p.libre) { fin = m.stop ? "arret" : "refus"; break; }
      if (!ok) m.sautees.push(p.nom);
      if (m.i < pas.length - 1) await dort(p.apres || 320);
    }
    m.fin = fin;
  } finally { if (!m.fin) m.fin = "refus"; cours = null; bus.emit("suite", m); libere(); }
  console.log(`[suite] ${titre} : ${m.fin}${m.fin === "fait" ? "" : " à " + m.a}${m.sautees.length ? `, sauté : ${m.sautees.join(", ")}` : ""}`);
  return m;
}
