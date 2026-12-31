// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le cap vers un repère, par-dessus le jeu : il affiche ce qu'il reçoit (services/hudvol.js), rien d'autre. Le ruban défile avec ton cap,
// la flèche tourne vers le repère : droite devant, elle est verte. Dans l'espace, une cible : son point s'allume quand ta route y mène.
import { ruban, EN_FACE } from "./core/ruban.js";
import { demi, distance, espaceDit } from "./core/carte-calcul.js";
const $ = (id) => document.getElementById(id), met = (el, t) => { if (el.textContent !== t) el.textContent = t; }, montre = (el, on) => el.toggleAttribute("hidden", !on);
const v = $("ruban"), c = v.getContext("2d");

window.hud.surAllure((a) => document.documentElement.style.setProperty("--opacite", (1 - a.transparence).toFixed(3)));
window.hud.surCap((e) => {
  const tourne = e.cap != null && e.vers != null ? demi(e.vers - e.cap) : null, face = e.esp ? e.axe != null && e.axe < EN_FACE : tourne != null && Math.abs(tourne) < EN_FACE, d = e.km == null ? null : e.esp ? espaceDit(e.km * 1000) : distance(e.km);
  $("cap").className = (face ? "face" : "") + (e.esp ? " espace" : ""); $("cap").style.setProperty("--c", e.c || "#ffd27a");
  c.setTransform(1.7, 0, 0, 1.7, 0, 0); ruban(c, v.width / 1.7, v.height / 1.7, e.cap == null ? e.vers : e.cap, e.cap == null ? null : e.vers);
  montre($("fleche"), tourne != null); if (tourne != null) $("fleche").style.transform = `rotate(${tourne.toFixed(1)}deg)`;
  montre($("cible"), e.esp); montre($("point"), e.esp && face);
  montre(v, e.vers != null); met($("dist"), d ? (e.env ? "≈ " : "") + d.join(" ") : ""); met($("az"), e.esp ? (e.axe == null || face ? "" : Math.round(e.axe) + "°") : e.vers == null ? "" : String(Math.round(e.vers) % 360).padStart(3, "0") + "°");
  met($("nom"), e.n); met($("mot"), e.mot); montre($("mot"), !!e.mot); met($("sous"), e.sous || ""); montre($("sous"), !!e.sous);
});
