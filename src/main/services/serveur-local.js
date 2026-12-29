// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Un serveur que Helm fait tourner sur ce PC (Whisper, Ollama) : lancé sans fenêtre, attendu jusqu'à ce qu'il réponde, et
// oublié s'il s'arrête, pour pouvoir être relancé.
const path = require("path");
const { spawn } = require("child_process");

class ServeurLocal {
  // fin(erreur) : il s'est arrêté tout seul, ou n'a pas pu être lancé (« erreur » dit pourquoi, sinon elle est vide)
  constructor(fin, nom = "moteur") { this.fin = fin; this.nom = nom; this.proc = null; this.pret = false; }
  // repond() : vrai quand le serveur répond. Un essai toutes les demi-secondes. → vrai s'il est prêt
  async start(exe, args, repond, { essais = 60, env = process.env } = {}) {
    const t0 = Date.now(), neuf = !this.proc;
    if (neuf) {
      const p = this.proc = spawn(exe, args, { cwd: path.dirname(exe), windowsHide: true, stdio: "ignore", env });
      const fini = (e) => {
        if (this.proc !== p) return;
        this.proc = null; this.pret = false;
        console.warn(`[${this.nom}] arrêté tout seul : ${e instanceof Error ? e.message : "code " + e}`);
        this.fin(e instanceof Error ? e.message : "");
      };
      p.on("exit", fini); p.on("error", fini);
    }
    const p = this.proc;
    for (let i = 0; i < essais && this.proc === p; i++) {
      if (await repond()) { if (this.proc === p) this.pret = true; break; }
      await new Promise((ok) => setTimeout(ok, 500));
    }
    if (neuf && this.proc === p) { if (this.pret) console.log(`[${this.nom}] prêt en ${Date.now() - t0} ms`); else console.warn(`[${this.nom}] ne répond pas après ${Date.now() - t0} ms`); }
    return this.proc === p && this.pret;
  }
  // → le programme à arrêter, s'il y en a un
  oublie() { const p = this.proc; this.proc = null; this.pret = false; return p; }
  stop() { const p = this.oublie(); if (p) { try { p.kill(); } catch {} } }
}

module.exports = { ServeurLocal };
