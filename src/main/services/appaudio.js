// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Son d'une seule application, prise par son nom (scripts/app-audio.ps1, capture par processus de Windows).
// Deux usages, seulement quand la communication externe est activée au doigt :
//   Spotify → la musique qui part dans Discord ; Discord → ce que disent tes équipiers, pour Iris.
// Jamais « le son du PC » : le jeu, le navigateur, VLC et le reste ne peuvent pas y être.
// Le son passe en mémoire et est oublié. Rien n'est écrit sur le disque, rien ne sort de ce PC.
const { spawn } = require("child_process");
const { EventEmitter } = require("events");
const path = require("path");
const SCRIPT = path.join(__dirname, "..", "scripts", "app-audio.ps1");

class AppAudio extends EventEmitter {
  constructor(noms, { rate = 48000, channels = 2, ms = 20, plein = noms.includes("Spotify") } = {}) {
    super();
    this.noms = noms; this.rate = rate; this.channels = channels;
    this.plein = plein; // la copie ne dépend pas du volume de l'application dans Windows : baissée chez toi, elle reste pleine chez eux
    this.bloc = Math.round((rate * ms) / 1000) * channels * 2; // octets par envoi
    this.proc = null; this.voulu = false; this.timer = 0; this.reste = Buffer.alloc(0); this.etat = "arret";
  }
  dit(e) { if (e !== this.etat) { this.etat = e; this.emit("etat", e); } }
  start() {
    this.voulu = true;
    if (this.proc) return;
    clearTimeout(this.timer);
    const p = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", SCRIPT, "-Noms", this.noms.join(","), "-Rate", String(this.rate), "-Channels", String(this.channels), ...(this.plein ? ["-Plein"] : [])], { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    this.proc = p; this.reste = Buffer.alloc(0);
    p.stdout.on("data", (d) => {
      if (this.proc !== p) return;
      this.dit("marche");
      let b = this.reste.length ? Buffer.concat([this.reste, d]) : d;
      // Copie du bloc seul : envoyé à la page, un simple morceau emporterait tout son tampon
      while (b.length >= this.bloc) { this.emit("pcm", new Uint8Array(b.subarray(0, this.bloc))); b = b.subarray(this.bloc); }
      this.reste = Buffer.from(b);
    });
    p.stderr.setEncoding("utf8");
    p.stderr.on("data", (t) => { for (const l of t.split(/\r?\n/)) { if (/^ATTENTE/.test(l)) this.dit("attente"); else if (l.trim()) console.warn(`[son ${this.noms[0]}]`, l.trim()); } });
    const fin = () => { if (this.proc !== p) return; this.proc = null; this.dit("arret"); if (this.voulu) this.timer = setTimeout(() => this.voulu && this.start(), 5000); };
    p.on("exit", fin); p.on("error", fin);
  }
  stop() { this.voulu = false; clearTimeout(this.timer); const p = this.proc; this.proc = null; this.dit("arret"); if (p) { try { p.kill(); } catch {} } }
}

module.exports = { AppAudio };
