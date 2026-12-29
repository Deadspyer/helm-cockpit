// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La souris reste où elle était (réglage display.souris, coupé d'office). Toucher la dalle y emmène la souris de Windows, qui
// s'y cache : il faut la remonter à la main vers le jeu. Ici, Helm retient sa dernière place hors de sa fenêtre et la lui rend
// au lever du doigt. Seulement après un vrai toucher, jeu ouvert et devant (scripts/keys.ps1 le vérifie). Rien ne part vers le jeu.
const { screen } = require("electron");

const dedans = (p, b) => p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height;

class Curseur {
  constructor({ keys, actif, fenetre }) { this.keys = keys; this.actif = actif; this.fenetre = fenetre; this.enJeu = false; this.place = null; this.doigts = 0; this.timer = 0; }
  jeu(on) { this.enJeu = !!on; this.regle(); }
  regle() {
    const on = this.enJeu && this.actif();
    if (on && !this.timer) this.timer = setInterval(() => this.regarde(), 200);
    if (!on && this.timer) { clearInterval(this.timer); this.timer = 0; this.place = null; }
  }
  regarde() {
    const w = this.fenetre(); if (!w || w.isDestroyed() || this.doigts) return;
    const p = screen.getCursorScreenPoint(); if (!dedans(p, w.getBounds())) this.place = p;
  }
  // Événements de la page (webContents « input-event »)
  entree(type) {
    if (!this.timer) return;
    if (type === "touchStart") { this.doigts = 1; clearTimeout(this.rends); }
    else if (type === "touchEnd" || type === "touchCancel") { this.doigts = 0; clearTimeout(this.rends); this.rends = setTimeout(() => this.remets(), 80); }
  }
  remets() {
    const w = this.fenetre(), p = this.place;
    if (!p || !this.timer || !w || w.isDestroyed() || !dedans(screen.getCursorScreenPoint(), w.getBounds())) return;
    const r = screen.dipToScreenPoint ? screen.dipToScreenPoint(p) : p;
    this.keys.run({ op: "souris", x: Math.round(r.x), y: Math.round(r.y) }, 2000).catch(() => {});
  }
}
module.exports = { Curseur };
