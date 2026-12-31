// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Mélangeur de volume : un processus PowerShell reste ouvert (scripts/audio-mixer.ps1) et répond
// ligne par ligne. Touche seulement aux volumes et à la lecture de Windows : son mélangeur, et ses touches multimédia.
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { lowPriority } = require("./lowprio");
const { lignes } = require("./outils");

class Mixer {
  constructor({ demo = false, dir = "" }) {
    this.demo = demo;
    this.note = dir ? path.join(dir, "musique-baissee.json") : ""; // gardé tant que la musique est baissée
    this.nom = "Spotify"; this.niv = 100; this.cible = 100; this.glisse = false;
    this.ordreA = 0; this.saute = false; this.vuA = 0; // ton dernier ordre sur la musique, la baisse qu'il a annulée, la dernière demande de la page
    this.proc = null;
    this.queue = [];
    this.ancien = undefined; // note d'un arrêt brutal, musique baissée : pas encore lue ; null : rien à rendre
    this.demoState = { apps: [{ name: "StarCitizen", vol: 100, mute: false }, { name: "Discord", vol: 80, mute: false }, { name: "Spotify", vol: 35, mute: false }, { name: "#system", vol: 100, mute: false }], pc: { vol: 60, mute: false }, mic: { vol: 70, mute: false } };
  }
  ensure() {
    if (this.proc) return;
    const script = path.join(__dirname, "..", "scripts", "audio-mixer.ps1");
    // Lancé par cmd : si Helm plante, Windows tue ses enfants directs mais pas le script, qui voit son entrée se fermer et
    // rend d'abord son volume à la musique
    this.proc = lowPriority(spawn("cmd.exe", ["/d", "/s", "/c", `"powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${script}""`], { windowsHide: true, windowsVerbatimArguments: true }));
    lignes(this.proc.stdout, (line) => {
      if (line === '{"ready":true}') return;
      const q = this.queue.shift();
      if (q) { clearTimeout(q.t); try { q.ok(JSON.parse(line)); } catch { q.ok({ ok: false }); } }
    });
    // Arrêté sans prévenir, musique baissée : il a pu ne rien rendre. La note est relue avant toute nouvelle baisse
    const p = this.proc;
    p.on("exit", () => { if (this.proc === p) { this.proc = null; this.ancien = undefined; } for (const q of this.queue.splice(0)) { clearTimeout(q.t); q.ok({ ok: false, err: "stopped" }); } });
  }
  cmd(line) {
    this.ensure();
    return new Promise((ok) => {
      // Trop longue : on n'attend plus, mais elle garde sa place. Le script répond dans l'ordre, et sa réponse finira par arriver
      const q = { ok, t: setTimeout(() => ok({ ok: false, err: "timed out" }), 15000) };
      this.queue.push(q);
      this.proc.stdin.write(line + "\n");
    });
  }
  clean(s) { return String(s || "").replace(/[\r\n]/g, "").slice(0, 80); }
  num(v) { return Math.max(0, Math.min(100, Math.round(+v || 0))); }
  async list() {
    if (this.demo) return this.demoState;
    return this.cmd("list");
  }
  // garde : le volume change, mais la baisse en cours reste (« baisse la musique » dite en plein combat). Sinon, ton ordre l'arrête
  async set(name, vol, garde = false) {
    if (this.demo) { const a = name === "#pc" ? this.demoState.pc : this.demoState.apps.find((x) => x.name === name); if (a) a.vol = this.num(vol); return { ok: true, n: a ? 1 : 0 }; }
    const elle = name === this.nom && this.niv < 100;
    if (name === this.nom && !garde) { this.ordreA = Date.now(); if (elle || this.cible < 100) { this.saute = true; this.cible = 100; } }
    const r = await this.cmd(`${garde && elle ? "base" : "set"} ${this.clean(name)} ${this.num(vol)}`);
    if (this.saute && this.niv < 100) this.glisser();
    return r;
  }
  async mute(name, on) {
    if (this.demo) { const a = name === "#pc" ? this.demoState.pc : this.demoState.apps.find((x) => x.name === name); if (a) a.mute = !!on; return { ok: true, n: a ? 1 : 0 }; }
    return this.cmd(`mute ${this.clean(name)} ${on ? 1 : 0}`);
  }
  // La musique à la voix : par Windows, jamais par le compte Spotify, dont les conditions l'interdisent (7 janvier 2027)
  async lecteur(quoi) { return ["pause", "play", "next", "prev", "toggle"].includes(quoi) ? this.cmd("lecteur " + quoi) : { ok: false }; }
  async mic(vol) { if (this.demo) { this.demoState.mic.vol = this.num(vol); return { ok: true }; } return this.cmd(`mic ${this.num(vol)}`); }
  async micMute(on) { if (this.demo) { this.demoState.mic.mute = !!on; return { ok: true }; } return this.cmd(`micmute ${on ? 1 : 0}`); }
  // La musique baisse le temps d'une voix ou d'un combat (core/doucement.js), puis retrouve exactement son volume.
  // En douceur : un quart de seconde pour descendre, une bonne demi-seconde pour remonter.
  // La page redit sa demande tant qu'elle dure : plus de nouvelles depuis vingt secondes (page plantée), la musique remonte.
  async doucement(pct) {
    pct = this.num(pct);
    // Ton ordre passe avant : la voix qui te répond, ou le combat en cours, ne la rebaisse pas
    if (pct === 100) this.saute = false; else if (Date.now() - this.ordreA < 8000) this.saute = true;
    this.vuA = Date.now(); this.cible = this.saute ? 100 : pct;
    if (this.demo) { this.niv = this.cible; return { ok: true }; }
    // Jamais baissée depuis le démarrage : une note d'un arrêt brutal attend peut-être encore, même si la baisse est éteinte
    if (this.cible === 100 && this.niv === 100 && this.ancien === undefined && this.note && fs.existsSync(this.note)) this.preparer().catch(() => {});
    return this.glisser();
  }
  async glisser(nom = this.nom) {
    if (this.glisse) return { ok: true };
    this.glisse = true; clearInterval(this.tenue);
    try {
      let premier = this.niv === 100;
      while (this.niv !== this.cible) {
        const bas = this.cible < this.niv, but = this.cible;
        this.niv = bas ? Math.max(but, this.niv - 14) : Math.min(but, this.niv + 5);
        if (this.niv === 100) await this.rendre();
        else {
          const r = await this.baisser(nom, premier || this.niv === but);
          if (this.niv === but) this.retenir(nom, r);
          if (r && r.ok && !r.n) this.niv = this.cible === 100 ? 99 : this.cible; // rien ne joue : pas la peine de glisser
        }
        premier = false;
        await new Promise((ok) => setTimeout(ok, 30));
      }
    } finally { this.glisse = false; }
    // Tant qu'elle est baissée : une musique lancée entre-temps descend aussi
    if (this.niv < 100) this.tenue = setInterval(async () => {
      if (this.glisse || this.niv === 100) return;
      if (Date.now() - this.vuA > 20000) { console.warn("[musique] plus de nouvelles de la page: elle remonte"); this.cible = 100; return this.glisser(); }
      this.retenir(nom, await this.baisser(nom, true));
    }, 3000);
    return { ok: true };
  }
  // La note ne part que quand la musique a vraiment retrouvé son volume. Le mélangeur arrêté, ou Spotify fermé avant : on le lui rendra
  async rendre() {
    const r = await this.cmd("rends");
    if (r && r.ok && !r.perdus) return this.retenir(null);
    this.ancien = undefined; this.preparer().catch(() => {});
  }
  async baisser(nom, relire) {
    const baisse = () => this.cmd(`baisse ${this.clean(nom)} ${this.niv} ${relire ? 1 : 0}`);
    await this.reprendre();
    const r = await baisse();
    if (!this.ancien || !r || !r.n) return r;
    // Ouverte à l'instant même, encore au volume bas d'avant l'arrêt : on défait, on rend, et on recommence
    await this.cmd("rends"); await this.reprendre();
    return baisse();
  }
  // Changée à la main (libres) : plus rien à rendre, la note part
  retenir(nom, r) {
    if (!this.note || this.ancien) return; // une note encore à rendre ne se remplace pas
    try { if (!nom || (r && r.ok && !r.n && r.libres)) fs.rmSync(this.note, { force: true }); else if (r && r.n && this.niv < 100) fs.writeFileSync(this.note, JSON.stringify({ nom, avant: r.avant, mis: r.mis })); } catch {}
  }
  // Le PC s'est éteint pendant que la musique était baissée ? Elle est restée basse : on lui rend son volume dès qu'elle est
  // ouverte, et toujours avant de la baisser à nouveau (sinon, son volume bas passerait pour le vrai).
  async reprendre() {
    if (this.ancien === undefined) { try { this.ancien = JSON.parse(fs.readFileSync(this.note, "utf8")); } catch { this.ancien = null; } }
    const x = this.ancien;
    if (!x) return;
    const a = ((await this.list()).apps || []).find((y) => y.name === x.nom);
    if (!a || !this.ancien) return; // pas encore ouverte : la note attend
    this.ancien = null;
    if (x.avant > x.mis && Math.abs(a.vol - x.mis) <= 1) await this.cmd(`set ${this.clean(x.nom)} ${this.num(x.avant)}`);
    this.retenir(null);
  }
  async preparer() {
    if (this.demo) return;
    clearTimeout(this.rappel);
    this.ensure();
    await this.reprendre();
    if (this.ancien && this.proc) { clearTimeout(this.rappel); this.rappel = setTimeout(() => this.preparer().catch(() => {}), 30e3); }
  }
  // On ferme l'entrée du script plutôt que de le tuer : il rend son volume à la musique avant de s'arrêter
  stop() { clearInterval(this.tenue); clearTimeout(this.rappel); const p = this.proc; if (!p) return; this.proc = null; try { p.stdin.end(); } catch {} setTimeout(() => { try { p.kill(); } catch {} }, 3000).unref(); }
}

module.exports = { Mixer };
