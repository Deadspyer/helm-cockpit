// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La zone de lecture, tracée à la souris sur l'écran du jeu : une image figée de cet écran, en taille réelle, avec une loupe.
// Rien n'est envoyé au jeu et l'image ne quitte pas le PC : la fenêtre se ferme dès que le rectangle est tracé (ou sur Échap).
const path = require("path");
const { BrowserWindow, ipcMain, globalShortcut } = require("electron");

const PATIENCE_MS = 60e3; // personne ne trace : on rend l'écran au jeu
const MINI = 0.003; // plus petit côté d'une zone, en part de l'écran
let encours = null;

// Au journal : ce qui s'est passé pendant le tracé, des durées et des nombres seulement
const note = (t) => console.log("[zone] " + t);

// lieu : « ZONE DU PILOTE · SCAN RESULTS », autre : l'état de la zone de l'autre poste → la zone { x, y, w, h } en parts de l'écran, ou null
function trace({ ecran, image, zone, titre, lieu = "", autre = "", montree = true }) {
  if (encours) encours(null, "replaced by another area");
  return new Promise((ok) => {
    const t0 = Date.now(), apres = () => `après ${((Date.now() - t0) / 1000).toFixed(1).replace(".", ".")} s`;
    let appuis = 0, petits = 0, t = null;
    const w = new BrowserWindow({
      ...ecran.bounds, show: false, frame: false, title: "Helm, reading zone", backgroundColor: "#000000", skipTaskbar: true, resizable: false, movable: false, minimizable: false, maximizable: false, alwaysOnTop: true, enableLargerThanScreen: true,
      webPreferences: { preload: path.join(__dirname, "..", "..", "preload-zone.js"), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
    });
    const fin = (z, pourquoi) => {
      if (encours !== fin) return;
      encours = null; clearTimeout(t); ipcMain.removeListener("zone:trace", recu);
      if (echap) globalShortcut.unregister("Escape");
      if (!w.isDestroyed()) w.destroy();
      note(`${pourquoi} ${apres()}, ${appuis} appui(s), ${petits} trop petit(s)`);
      ok(z);
    };
    const patiente = () => { clearTimeout(t); t = setTimeout(() => fin(null, "délai passé"), PATIENCE_MS); };
    // La page rend la zone, ou { etat } : appui, petit, echap, clic
    const recu = (e, z) => {
      if (w.isDestroyed() || e.sender !== w.webContents) return;
      const etat = z && z.etat;
      if (etat === "appui") { appuis++; return patiente(); }
      if (etat === "petit") { petits++; return; }
      if (!z || etat) return fin(null, etat === "clic" ? "cancelled with a right click" : "cancelled with Escape");
      const n = ["x", "y", "w", "h"].map((k) => Number(z[k])), bonne = n.every((v) => Number.isFinite(v) && v >= 0 && v <= 1) && n[2] >= MINI && n[3] >= MINI;
      fin(bonne ? { x: n[0], y: n[1], w: n[2], h: n[3] } : null, bonne ? `rectangle reçu (${Math.round(n[2] * ecran.bounds.width)} × ${Math.round(n[3] * ecran.bounds.height)})` : "rectangle refusé");
    };
    encours = fin;
    patiente();
    ipcMain.on("zone:trace", recu);
    // Le jeu peut garder le clavier : Échap est pris ici le temps du tracé, et rendu ensuite
    let echap = false;
    if (montree) try { echap = globalShortcut.register("Escape", () => fin(null, "cancelled with Escape")); } catch {}
    w.setAlwaysOnTop(true, "screen-saver");
    w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    w.webContents.on("will-navigate", (e) => e.preventDefault());
    w.webContents.on("render-process-gone", () => fin(null, "page arrêtée"));
    w.on("closed", () => fin(null, "fenêtre fermée"));
    w.webContents.once("did-finish-load", () => {
      w.webContents.send("zone:image", { image, zone, titre, lieu, autre, mini: MINI });
      if (montree) { w.setBounds(ecran.bounds); w.show(); w.focus(); }
      note(`image figée montrée ${apres()}${montree ? `, au premier plan: ${w.isFocused() ? "oui" : "non"}` : ", fenêtre cachée"}`);
    });
    w.loadFile(path.join(__dirname, "..", "..", "ui", "zone-souris.html"));
  });
}
module.exports = { trace, arrete: () => { if (encours) encours(null, "Helm se ferme"); } };
