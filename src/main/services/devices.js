// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Manettes de jeu : compare ce qui est branché (USB) aux manettes de ton profil Star Citizen
// (actionmaps.xml, lu seulement : jamais modifié). Vérifié au démarrage de Helm et quand le jeu se lance.
// Le jeu numérote les manettes js1, js2… : l'ordre attendu est celui de ton profil.
const fs = require("fs");
const { EventEmitter } = require("events");
const { commande } = require("./outils");
const { parse } = require("./binds");
const jeu = require("./jeu");

// Appareils USB branchés : identifiant VID/PID + nom donné par l'appareil. « FIN » : Windows a tout donné
const PS = `$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding $false;` +
  `$l=@(Get-PnpDevice -PresentOnly -Class USB,HIDClass | Where-Object { $_.InstanceId -match '^USB\\\\VID_[0-9A-F]{4}&PID_[0-9A-F]{4}\\\\' }); $l | ForEach-Object { ` +
  `$d=(Get-PnpDeviceProperty -InstanceId $_.InstanceId -KeyName DEVPKEY_Device_BusReportedDeviceDesc).Data; ` +
  `'{0}|{1}' -f $_.InstanceId.Substring(4,17), $d }; if($l.Count){'FIN'}`;

class DeviceCheck extends EventEmitter {
  constructor({ settings, perf, demo = false }) {
    super();
    this.settings = settings;
    this.perf = perf;
    this.demo = demo;
    this.last = null;
    this.scWas = false;
  }
  start() {
    setTimeout(() => this.check(false, true).catch(() => {}), 15000);
    // Le jeu vient de se lancer : on revérifie (manette débranchée, hub en veille…)
    this.perf.on("procs", (procs) => {
      const sc = procs.some((p) => p.n === "StarCitizen");
      if (sc && !this.scWas) setTimeout(() => this.check(true).catch(() => {}), 3000);
      this.scWas = sc;
    });
  }
  // Manettes du profil, version du jeu choisie dans TOUCHES. null : profil illisible ; liste vide : clavier et souris seulement
  expected() {
    let p;
    try { p = parse(fs.readFileSync(jeu.profil(this.settings), "utf8")); } catch { return null; }
    return Object.entries(p.ids).filter(([k]) => k.startsWith("js")).map(([k, v]) => ({ js: +k.slice(2), name: p.devices[k] || "", ...v })).sort((a, b) => a.js - b.js);
  }
  // Liste des appareils, ou null si Windows n'a pas répondu jusqu'au bout (erreur, délai)
  async connected() {
    const { out } = await commande("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", PS], { delai: 20000 });
    const l = out.split(/\r?\n/);
    if (!l.includes("FIN")) return null;
    return l.map((x) => x.match(/^VID_([0-9A-F]{4})&PID_([0-9A-F]{4})\|(.*)$/i)).filter(Boolean).map((m) => ({ vendor: m[1].toLowerCase(), product: m[2].toLowerCase(), name: m[3].trim() }));
  }
  // seul : vérification faite d'elle-même (démarrage, jeu lancé), pas demandée par le bouton
  async check(atLaunch = false, seul = atLaunch) {
    if (this.demo) {
      this.last = { at: Date.now(), atLaunch, profile: true, items: [
        { js: 1, name: "VPC MongoosT-50CM3", ok: true }, { js: 2, name: "LEFT VPC Stick WarBRD", ok: true },
        { js: 3, name: "R3 Racing Wheel and Pedals", ok: false }, { js: 4, name: "RIGHT VPC Stick WarBRD", ok: true }] };
      this.emit("result", this.last);
      return this.last;
    }
    const lu = this.expected(), exp = lu || [];
    const con = await this.connected();
    // Pas de réponse n'est pas « toutes absentes » : le dernier résultat reste, et rien n'est annoncé sans demande
    if (!con) {
      console.warn("[manettes] Windows n'a pas donné la liste des appareils USB");
      if (!seul) this.emit("result", this.last || { at: Date.now(), atLaunch, profile: !!lu, items: [] });
      return this.last;
    }
    const items = exp.map((e) => {
      const c = con.find((x) => x.vendor === e.vendor && x.product === e.product);
      return { js: e.js, name: (c && c.name) || e.name, ok: !!c };
    });
    this.last = { at: Date.now(), atLaunch, profile: !!lu, items };
    this.emit("result", this.last);
    return this.last;
  }
}

module.exports = { DeviceCheck };
