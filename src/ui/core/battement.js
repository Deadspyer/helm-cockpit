// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'affichage s'est-il figé ? Une horloge d'une seconde : si elle prend plus de trois secondes de retard, le journal le dit, avec la
// durée. Le programme principal fait la même chose de son côté (main/index.js). Fenêtre cachée ou PC en veille : rien n'est noté.
let at = performance.now();
document.addEventListener("visibilitychange", () => { at = performance.now(); });
setInterval(() => {
  const n = performance.now(), r = n - at - 1000;
  at = n;
  if (r > 3000 && r < 600e3 && document.visibilityState === "visible") console.warn(`[page] affichage figé ${(r / 1000).toFixed(1)} s`);
}, 1000);
