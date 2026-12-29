// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Notifications du jeu : Helm lit, en lecture seule, le Game.log que Star Citizen écrit sur ce PC
// et reprend les messages que le jeu t'affiche (« Entered Monitored Space », hangar prêt, contrat…).
// Rien n'est modifié, rien n'est gardé sur le disque, rien ne quitte ce PC.
// « ligne » : chaque ligne complète, pour services/inventaire.js. « nouveau » : le jeu vient de recommencer son journal.
const fs = require("fs");
const { EventEmitter } = require("events");
const jeu = require("./jeu");

const RE = /<SHUDEvent_OnNotification> Added notification "([\s\S]*?)"\s*\[\d+\]/;
// Un objectif rempli est écrit sur deux lignes, l'heure répétée au milieu : elles sont recollées. Les messages de groupe, écrits
// pareil, restent coupés : ils portent des noms de joueurs, et Helm n'en affiche pas.
const COUPE = /Added notification "(?:New Objective|Objective Complete|Contract )/;
const seule = (l) => COUPE.test(l) && !RE.test(l);
const recolle = (l) => l.reduce((o, x) => { const i = o.length - 1; if (i >= 0 && seule(o[i])) o[i] += " " + x.replace(/^<[^>]*> ?/, ""); else o.push(x); return o; }, []);
const decoupe = (texte) => recolle(texte.split(/\r?\n(?=<\d{4}-)/));

class GameLog extends EventEmitter {
  constructor({ settings, demo }) {
    super();
    this.settings = settings;
    this.demo = demo;
    this.pos = -1;
    this.rest = "";
    this.timer = null;
  }
  start() {
    if (this.demo || this.timer) return;
    this.timer = setInterval(() => this.poll(), 1000);
    this.poll();
  }
  stop() { clearInterval(this.timer); this.timer = null; }
  poll() {
    const f = jeu.journal(this.settings);
    if (f !== this.lastFile) { this.lastFile = f; this.pos = -1; this.rest = ""; } // autre canal : on repart de la fin
    let st;
    try { st = fs.statSync(f); } catch { this.pos = -1; return; }
    // Premier passage : on part de la fin (pas de vieux messages). Fichier recréé au lancement du jeu : on repart du début.
    if (this.pos < 0) { this.pos = st.size; return; }
    if (st.size < this.pos) { this.pos = 0; this.rest = ""; this.emit("nouveau"); }
    if (st.size === this.pos) return;
    const len = Math.min(st.size - this.pos, 1 << 20);
    const buf = Buffer.alloc(len);
    let fd;
    try { fd = fs.openSync(f, "r"); fs.readSync(fd, buf, 0, len, this.pos); } catch { return; } finally { if (fd) try { fs.closeSync(fd); } catch {} }
    this.pos += len;
    const text = this.rest + buf.toString("utf8");
    // Une notification peut tenir sur deux lignes : on garde la fin incomplète pour le prochain passage
    let lines = text.split(/\r?\n(?=<\d{4}-)/);
    this.rest = lines.pop();
    // Dernière ligne complète (et pas une notification coupée en deux) : traitée tout de suite
    if (/\n$/.test(this.rest) && (!this.rest.includes("Added notification \"") || RE.test(this.rest))) { lines.push(this.rest); this.rest = ""; }
    lines = recolle(lines);
    if (lines.length && seule(lines[lines.length - 1])) this.rest = lines.pop() + "\r\n" + this.rest; // sa deuxième moitié arrive
    if (this.rest.length > 20000) this.rest = "";
    const notes = this.settings.get("notify.on") !== false;
    for (const l of lines) {
      this.emit("ligne", l);
      const m = notes && l.match(RE);
      if (m) { const msg = m[1].replace(/\s+/g, " ").replace(/[:\s]+$/, "").trim(); if (msg) this.emit("note", msg); }
    }
  }
}

module.exports = { GameLog, decoupe };
