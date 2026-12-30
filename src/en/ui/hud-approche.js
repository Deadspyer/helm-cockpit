// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La fenêtre de l'approche par-dessus le jeu : elle affiche ce qu'elle reçoit (services/hudvol.js), rien d'autre.
// Deux règles qui défilent, comme dans un avion : la vitesse d'approche à gauche, la distance au sol à droite. Le milieu reste vide.
const $ = (id) => document.getElementById(id), ap = $("ap");
const un = (n) => n.toLocaleString("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const met = (el, t) => { if (el.textContent !== t) el.textContent = t; };

// Une règle : x, de quel côté vont les traits, points par unité, écart entre deux traits
function regle(el, v, x, sens, px, pas) {
  let d = "", n = "";
  for (let k = Math.max(0, Math.floor((v - 105 / px) / pas)); k * pas <= v + 105 / px; k++) {
    const y = 180 + (v - k * pas) * px, gros = k % 2 === 0;
    d += `M${x} ${y.toFixed(1)}h${(gros ? 14 : 8) * sens}`;
    if (gros) n += `<text x="${x + 20 * sens}" y="${(y + 5).toFixed(1)}" font-size="15" text-anchor="${sens > 0 ? "start" : "end"}">${Math.round(k * pas)}</text>`;
  }
  el.innerHTML = `<path d="${d}"/>${n}`;
}

window.hud.surAllure((a) => document.documentElement.style.setProperty("--opacite", (1 - a.transparence).toFixed(3)));
window.hud.surApproche((e) => {
  if (ap.getAttribute("class") !== e.niveau) ap.setAttribute("class", e.niveau);
  const alt = e.alt == null ? 0 : e.pose ? 0 : e.alt;
  regle($("ra"), e.vit, 168, -1, 7, 2.5);
  regle($("rb"), alt, 472, 1, 3.4, 5);
  met($("vi"), un(e.vit));
  met($("so"), e.alt == null ? "—" : alt < 100 ? un(alt) : String(Math.round(alt)));
  met($("al"), e.haut == null ? "" : `ALTIMETER ${Math.round(e.haut).toLocaleString("en-GB")} m`);
  met($("mot"), e.pose || e.niveau === "warn" || e.niveau === "bad" ? e.mot : "");
});
