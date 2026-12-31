// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Un logo de Helm, prêt à poser dans une page. Dessins : core/logos.js, couleurs : styles/logos.css. Aucune icône du jeu.
import { LOGOS } from "./logos.js";

export function icon(name, cls = "") {
  return `<svg class="ico lo ${cls}" viewBox="0 0 48 48" aria-hidden="true">${LOGOS[name] || LOGOS.generic}</svg>`;
}
