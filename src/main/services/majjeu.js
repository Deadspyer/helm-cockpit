// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Mise à jour du jeu : Helm compare le numéro de version du jeu installé à celui de la dernière fois (4.10.0 → 5.0.0 ; un
// correctif garde le même numéro et ne compte pas). Il relit aussi les plans annoncés dans les journaux que le jeu garde.
// Lecture seule : fichiers du jeu « build_manifest.id », « Game.log » et « logbackups ».
const fs = require("fs");
const path = require("path");
const { EventEmitter } = require("events");
const jeu = require("./jeu");

const NOTE = /<SHUDEvent_OnNotification> Added notification "([\s\S]*?)"\s*\[\d+\]/g;
const num = (s) => (/(\d+(?:\.\d+)+)/.exec(String(s || "")) || [])[1] || "";

class MajJeu extends EventEmitter {
  // plan : le mot qui annonce un plan dans les notifications (main/donnees/notifications.json)
  constructor({ settings, demo = false, plan = () => "blueprint" }) { super(); this.settings = settings; this.demo = demo; this.plan = plan; this.date = 0; this.v = ""; this.dit = ""; }
  start() { if (this.demo || this.timer) return; this.timer = setInterval(() => this.regarde(), 60e3); this.regarde(); }
  stop() { clearInterval(this.timer); this.timer = null; }
  // Les plans cochés sont ceux du jeu normal : les versions d'essai (PTU) ne comptent que si elles sont seules sur ce PC
  dossier() { const r = jeu.racine(this.settings), l = jeu.canaux(this.settings); return path.join(r, l.includes("LIVE") ? "LIVE" : l[0] || "LIVE"); }
  // Version installée. Pendant une mise à jour, le fichier peut manquer ou être incomplet : l'ancienne réponse reste
  version() {
    const f = path.join(this.dossier(), "build_manifest.id");
    try {
      const d = fs.statSync(f).mtimeMs;
      if (d !== this.date) { const j = JSON.parse(fs.readFileSync(f, "utf8")), v = num((j.Data || j).Branch); if (v) { this.v = v; this.date = d; } }
    } catch {}
    return this.v;
  }
  // { version, avant } : « avant » est rempli tant que le message n'a pas été vu
  etat() {
    if (this.demo) return { version: "", avant: "" };
    const version = this.version(), vue = this.settings.get("accueil.jeu") || "";
    if (version && !vue) this.settings.set("accueil.jeu", version); // premier démarrage : rien à comparer
    return { version, avant: version && vue && vue !== version ? vue : "" };
  }
  vue() { const v = this.demo ? "" : this.version(); if (v) this.settings.set("accueil.jeu", v); return true; }
  regarde() {
    const e = this.etat();
    if (e.avant && this.dit !== e.version) { this.dit = e.version; console.log(`[jeu] mise à jour ${e.avant} → ${e.version}`); this.emit("maj", e); }
  }
  // Plans annoncés dans les journaux gardés par le jeu : [{ texte, at, version }], le plus récent d'abord
  async plans() {
    if (this.demo) return [];
    const d = this.dossier(), l = [path.join(d, "Game.log")], vus = new Map(), plan = new RegExp(this.plan(), "i");
    try { for (const n of await fs.promises.readdir(path.join(d, "logbackups"))) if (/\.log$/i.test(n)) l.push(path.join(d, "logbackups", n)); } catch {}
    for (const f of l) {
      let t, at;
      try { at = (await fs.promises.stat(f)).mtimeMs; t = await fs.promises.readFile(f, "utf8"); } catch { continue; }
      if (!plan.test(t)) continue;
      const version = num((/Branch:\s*(\S+)/.exec(t.slice(0, 60000)) || [])[1]);
      for (const m of t.matchAll(NOTE)) {
        const texte = m[1].replace(/\s+/g, " ").replace(/[:\s]+$/, "").trim(), o = vus.get(texte);
        if (plan.test(texte) && (!o || o.at < at)) vus.set(texte, { texte, at, version });
      }
    }
    return [...vus.values()].sort((a, b) => b.at - a.at);
  }
}

module.exports = { MajJeu };
