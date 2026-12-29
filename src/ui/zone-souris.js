// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le rectangle de la zone de lecture, à la souris, sur une image figée de l'écran du jeu (services/zonesouris.js).
(() => {
  const $ = (id) => document.getElementById(id), fond = $("fond"), boite = $("boite"), loupe = $("loupe"), mot = $("mot"), g = loupe.getContext("2d");
  const GROS = 6, COTE = 240;
  let debut = null, zone = null, depart = null, mini = 0.003, consigne = "";
  const part = (e) => ({ x: Math.max(0, Math.min(1, e.clientX / innerWidth)), y: Math.max(0, Math.min(1, e.clientY / innerHeight)) });
  const dessine = () => { if (!zone) return void (boite.style.display = "none"); Object.assign(boite.style, { display: "block", left: zone.x * innerWidth + "px", top: zone.y * innerHeight + "px", width: zone.w * innerWidth + "px", height: zone.h * innerHeight + "px" }); };
  function agrandit(e) {
    const p = part(e), n = COTE / GROS;
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#000"; g.fillRect(0, 0, COTE, COTE);
    g.drawImage(fond, p.x * fond.naturalWidth - n / 2, p.y * fond.naturalHeight - n / 2, n, n, 0, 0, COTE, COTE);
    g.strokeStyle = "rgba(56,189,248,.9)"; g.beginPath(); g.moveTo(COTE / 2, 0); g.lineTo(COTE / 2, COTE); g.moveTo(0, COTE / 2); g.lineTo(COTE, COTE / 2); g.stroke();
    // À côté du curseur, du côté où il y a la place
    Object.assign(loupe.style, { display: "block", left: (e.clientX + 30 + COTE > innerWidth ? e.clientX - COTE - 34 : e.clientX + 30) + "px", top: (e.clientY + 30 + COTE > innerHeight ? e.clientY - COTE - 34 : e.clientY + 30) + "px" });
  }
  // Les explications laissent la place : en bas quand la souris est en haut, effacées pendant le tracé
  const ecarte = (e) => { mot.classList.toggle("bas", e.clientY < innerHeight * 0.4); };
  window.zone.surImage((d) => {
    fond.src = d.image; zone = depart = d.zone || null; mini = d.mini || mini; consigne = d.titre;
    $("lieu").textContent = d.lieu || "ZONE DE LECTURE"; $("dit").textContent = consigne; $("autre").textContent = d.autre || ""; $("autre").hidden = !d.autre;
    dessine();
  });
  // Sans ça, tirer sur l'image la prend et la déplace, comme dans une page web : le tracé s'arrête et la zone n'arrive jamais
  addEventListener("dragstart", (e) => e.preventDefault());
  addEventListener("pointerdown", (e) => {
    if (e.button === 2) return window.zone.rend({ etat: "clic" });
    if (e.button) return;
    e.preventDefault();
    try { document.body.setPointerCapture(e.pointerId); } catch {}
    debut = part(e); zone = { ...debut, w: 0, h: 0 }; mot.classList.add("trace");
    window.zone.rend({ etat: "appui" });
  });
  addEventListener("pointermove", (e) => {
    agrandit(e);
    if (!debut) return ecarte(e);
    const p = part(e);
    zone = { x: Math.min(p.x, debut.x), y: Math.min(p.y, debut.y), w: Math.abs(p.x - debut.x), h: Math.abs(p.y - debut.y) };
    dessine();
  });
  // Interrompu en route (pointercancel) : ce qui est déjà tracé compte
  const leve = () => {
    if (!debut) return;
    debut = null; mot.classList.remove("trace");
    if (zone.w >= mini && zone.h >= mini) return window.zone.rend(zone);
    zone = depart; dessine();
    $("dit").textContent = "Trop petit. " + consigne;
    window.zone.rend({ etat: "petit" });
  };
  addEventListener("pointerup", leve);
  addEventListener("pointercancel", leve);
  addEventListener("contextmenu", (e) => e.preventDefault());
  addEventListener("keydown", (e) => { if (e.key === "Escape") window.zone.rend({ etat: "echap" }); });
})();
