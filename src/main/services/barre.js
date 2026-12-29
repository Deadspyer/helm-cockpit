// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Barre des tâches de Windows : cachée sur l'écran de Helm seulement, tant que Helm y est en plein écran.
// scripts/barre-taches.ps1 fait le travail. Il reçoit la fenêtre de Helm et la suit : si Helm change d'écran, la barre
// de l'ancien revient. Le jeu et l'écran principal ne sont jamais touchés.
const path = require("path");
const { spawn } = require("child_process");
const { lignesJson } = require("./outils");

const SCRIPT = path.join(__dirname, "..", "scripts", "barre-taches.ps1");

class BarreTaches {
  constructor() { this.proc = null; this.revenue = 0; }

  // fenetre : la fenêtre Electron de Helm
  start(fenetre) {
    if (this.proc || !fenetre || fenetre.isDestroyed()) return;
    const h = fenetre.getNativeWindowHandle().readBigUInt64LE(0).toString();
    // À travers cmd, comme les touches : PowerShell survit à un plantage de Helm, le temps de rendre la barre
    const p = this.proc = spawn("cmd.exe", ["/d", "/s", "/c", `"powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${SCRIPT}" -Fenetre ${h}"`], { windowsHide: true, windowsVerbatimArguments: true });
    lignesJson(p.stdout, ({ ev }) => {
      if (ev === "cachee") console.log("[écran] barre des tâches cachée sur l'écran de Helm");
      else if (ev === "rendue") console.log("[écran] barre des tâches rendue");
      else if (ev === "recachee" && ++this.revenue <= 3) console.log("[écran] la barre des tâches était revenue : cachée de nouveau");
    });
    p.stderr.on("data", (d) => console.warn("[écran] barre des tâches :", d.toString().trim().slice(0, 300)));
    const fini = (e) => { if (e instanceof Error) console.warn("[écran] barre des tâches :", e.message); if (this.proc === p) this.proc = null; };
    p.on("exit", fini); p.on("error", fini);
    p.stdin.on("error", () => {});
  }

  // Son entrée se ferme : il rend la barre, puis s'arrête seul
  stop() { const p = this.proc; this.proc = null; if (p) { try { p.stdin.end(); } catch {} } }
}

module.exports = { BarreTaches };
