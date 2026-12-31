// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La fenêtre par-dessus le jeu : des cartes qui apparaissent, puis s'effacent. Une seule pour Iris, une seule pour les
// alertes (la nouvelle remplace l'ancienne), et les notifications au-dessous. Trois cartes au plus.
import { icon } from "./core/icons.js";

const pile = document.getElementById("pile"), cartes = new Map(); // clé → { el, t }
let dernier = 0, numero = 0;

function allure(a) {
  const st = document.documentElement.style, claire = a.transparence;
  st.fontSize = a.rem + "px";
  st.setProperty("--fond", (1 - claire).toFixed(3));
  st.setProperty("--texte", (1 - claire * 0.45).toFixed(3)); // le texte reste lisible quand le fond disparaît
  document.body.className = `${a.x < 0.34 ? "gauche" : a.x > 0.66 ? "droite" : "milieu"} ${a.y > 0.5 ? "bas" : "haut"}${claire > 0.4 ? " clair" : ""}`;
}
function retire(cle) {
  const c = cartes.get(cle);
  if (!c) return;
  clearTimeout(c.t); cartes.delete(cle);
  c.el.classList.add("part");
  setTimeout(() => { c.el.remove(); if (!cartes.size) window.hud.vide(dernier); }, 260);
}
const dans = (el, balise, cls, t) => { const x = document.createElement(balise); x.className = cls; if (t != null) x.textContent = t; el.append(x); return x; };
function montre(m) {
  dernier = m.n;
  allure(m.allure);
  // Une notification répétée reprend sa place au lieu de s'empiler
  const cle = m.type === "note" ? [...cartes.keys()].find((k) => k.startsWith("note") && cartes.get(k).texte === m.texte) || `note${++numero}` : m.type, avant = cartes.get(cle);
  const el = document.createElement("article");
  el.className = `carte ${m.type} ${m.lv}`;
  if (m.acc) el.style.setProperty("--acc", m.acc);
  const tete = dans(el, "span", !m.img ? "signe" : m.img.startsWith("data:") ? "oeil" : "visage"); // son œil est une vignette, un visage est un fichier de Helm
  if (m.img) { const i = new Image(); i.src = m.img; i.alt = ""; tete.append(i); } else tete.innerHTML = icon(m.ico || (m.type === "iris" ? "heart" : "bubble"));
  const corps = dans(el, "div", "corps");
  if (m.titre) dans(corps, "b", "", m.titre);
  if (m.texte) dans(corps, "p", "", m.texte);
  if (m.reponses.length) { const r = dans(corps, "div", "reponses"); for (const t of m.reponses) dans(r, "span", "", t); }
  if (avant) { clearTimeout(avant.t); avant.el.replaceWith(el); el.classList.add("suite"); } else pile.prepend(el);
  cartes.set(cle, { el, texte: m.texte, t: setTimeout(() => retire(cle), m.ms) });
  while (cartes.size > 3) retire([...cartes.keys()].find((k) => k !== cle && k.startsWith("note")) || [...cartes.keys()].find((k) => k !== cle));
}

window.hud.surMontre(montre);
window.hud.surAllure(allure);
window.hud.surRetire(retire);
