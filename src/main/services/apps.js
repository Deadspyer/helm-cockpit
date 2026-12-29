// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Applications autour du jeu : les deux que Helm ouvre avec lui (Spotify et HWiNFO, aucune autre) et celles que le moniteur PC surveille.
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { shell } = require("electron");
const { commande } = require("./outils");

const env = (k, d) => process.env[k] || d;
const PF = env("ProgramFiles", "C:\\Program Files");
const LOCAL = env("LOCALAPPDATA", "");
const ROAMING = env("APPDATA", "");

// Spotify : version du site, ou version du Microsoft Store (raccourci d'exécution de Windows)
const SPOTIFY = [path.join(ROAMING, "Spotify", "Spotify.exe"), path.join(LOCAL, "Microsoft", "WindowsApps", "Spotify.exe")];
const HWINFO = path.join(PF, "HWiNFO64", "HWiNFO64.EXE");
// Programmes dont l'écran PC montre la mémoire (Star Citizen et Discord servent aussi au reste de Helm)
const SUIVIS = ["StarCitizen", "Discord", "Spotify", "HWiNFO64", "MSIAfterburner", "RSI Launcher", "CargoStock"];

// Spotify dans le Microsoft Store (fiche officielle), et son dossier une fois installé
const SPOTIFY_STORE = "ms-windows-store://pdp/?ProductId=9NCBCSZSJRSB";
const SPOTIFY_PKG = path.join(LOCAL, "Packages", "SpotifyAB.SpotifyMusic_zpdnekdrzrea0");

// Un programme du Microsoft Store est un raccourci spécial : statSync échoue dessus, lstatSync le voit
const exists = (p) => { try { return !!p && fs.statSync(p).isFile(); } catch { try { return /\\WindowsApps\\[^\\]+\.exe$/i.test(p) && !!fs.lstatSync(p); } catch { return false; } } };
class AppLauncher {
  constructor({ settings, perf, demo = false }) {
    this.settings = settings;
    this.perf = perf;
    this.demo = demo;
  }

  // L'appli Spotify, réduite. Sans son programme (raccourci du Store coupé dans Windows) : par son lien « spotify: »
  ouvreSpotify() {
    if (this.demo) { console.log("[apps] démo, Spotify non lancé"); return { ok: true, demo: true }; }
    const exe = SPOTIFY.find(exists), lien = () => shell.openExternal("spotify:").catch((e) => console.warn("[apps] Spotify ne s'ouvre pas :", e.message));
    if (!exe) { lien(); return { ok: true }; }
    try {
      const p = spawn(exe, ["--minimized"], { cwd: path.dirname(exe), detached: true, stdio: "ignore" });
      p.on("error", lien);
      p.unref();
      console.log("[apps] Spotify ouvert avec Helm");
    } catch { lien(); }
    return { ok: true };
  }

  // ------------------------------------------------------------ températures du processeur
  // Windows ne les donne qu'à un pilote : Helm les lit dans la mémoire partagée de HWiNFO64.
  // « Activer » (une seule fois, demande administrateur de Windows) règle HWiNFO et crée les tâches planifiées
  // \Helm\HWiNFO, \Helm\HWiNFO relance et \Helm\HWiNFO arret ; ensuite Helm s'en sert sans nouvelle demande.
  // HWiNFO s'ouvre et se ferme avec Helm. Ouvert par le joueur (un autre processus que pc.hwinfoPid), il reste.
  // Helm n'ouvre jamais de demande d'autorisation de lui-même : seulement sur un appui dans l'écran PC.
  hwinfoExe() { return exists(HWINFO) ? HWINFO : null; }
  // task : tâche en place et lançable ; old : ancienne tâche, que Windows refuse (0x800702E4), à refaire une fois ;
  // arret : la tâche qui le ferme est là aussi (absente avant la 6.9 : HWiNFO restait ouvert après Helm)
  async hwinfoStatus() {
    const exe = this.hwinfoExe();
    const r = exe ? await commande("schtasks.exe", ["/query", "/tn", "\\Helm\\HWiNFO", "/xml"]) : { err: true, out: "" };
    const task = !r.err && /ShellExec_RunDLL/i.test(r.out);
    const arret = task && !(await commande("schtasks.exe", ["/query", "/tn", "\\Helm\\HWiNFO arret"])).err;
    return { installed: !!exe, task, old: !r.err && !task, arret, running: this.perf.running("HWiNFO64") };
  }
  // Démarre une tâche de Helm et attend HWiNFO (un autre processus que « before » pour une relance)
  async hwinfoRun(name, before = 0) {
    await commande("schtasks.exe", ["/run", "/tn", "\\Helm\\" + name]);
    for (let i = 0; i < 10; i++) {
      await new Promise((ok) => setTimeout(ok, 1000));
      const pid = await this.hwinfoPid();
      if (pid && pid !== before) { this.settings.set("pc.hwinfoPid", pid); return true; }
    }
    return false;
  }
  async hwinfoSetup() {
    if (this.demo) return { ok: false, msg: "Démo : rien n'est modifié" };
    const exe = this.hwinfoExe();
    if (!exe) return { ok: false, msg: "HWiNFO64 n'est pas installé (hwinfo.com, version gratuite)" };
    // Déjà en place : on ferme et on relance HWiNFO par sa tâche, sans demande de Windows
    const st = await this.hwinfoStatus();
    if (st.task && st.arret && await this.hwinfoRun("HWiNFO relance", await this.hwinfoPid())) { this.hwFail = false; return { ok: true }; }
    const script = path.join(__dirname, "..", "scripts", "hwinfo-setup.ps1");
    const user = `${process.env.USERDOMAIN || "."}\\${process.env.USERNAME || ""}`;
    const logf = path.join(require("os").tmpdir(), "helm-hwinfo-setup.log");
    try { fs.rmSync(logf, { force: true }); } catch {}
    const q = (s) => `"${String(s).replace(/"/g, "")}"`;
    const inner = `-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ${q(script)} -Exe ${q(exe)} -User ${q(user)}`;
    // Windows affiche sa demande d'autorisation (droits administrateur) : le joueur accepte ou non
    const r = await commande("powershell.exe", ["-NoProfile", "-Command", `Start-Process powershell.exe -Verb RunAs -WindowStyle Hidden -Wait -ArgumentList '${inner.replace(/'/g, "''")}'`], { delai: 120000 });
    let res = "";
    try { res = fs.readFileSync(logf, "utf8").replace(/^\uFEFF/, "").trim(); } catch {}
    if (res === "OK") { this.hwFail = false; this.settings.set("pc.hwinfoPid", await this.hwinfoPid()); return { ok: true }; }
    if (!res && r.err) return { ok: false, msg: "Demande de Windows refusée ou annulée" };
    return { ok: false, msg: res.replace(/^ERR /, "") || "Échec de la mise en place" };
  }
  // Au démarrage de Helm : HWiNFO réglé par Helm mais pas lancé → on démarre sa tâche
  // (la liste des processus n'est pas encore prête au démarrage : on demande à Windows directement),
  // puis on revérifie toutes les 2 minutes tant que Helm tourne (HWiNFO fermé, plantage…)
  async hwinfoPid() {
    const r = await commande("tasklist.exe", ["/fi", "IMAGENAME eq HWiNFO64.EXE", "/nh"]);
    return Number((/hwinfo64\.exe\s+(\d+)/i.exec(r.out) || [])[1]) || 0;
  }
  // Jamais de demande d'autorisation ici : sans tâche valable, l'écran PC propose le bouton.
  async hwinfoAuto() {
    if (this.demo || this.settings.get("pc.hwinfoAuto") === false) return;
    if (!this.hwTimer) this.hwTimer = setInterval(() => this.hwinfoAuto().catch(() => {}), 120000);
    if (this.hwFail || await this.hwinfoPid()) return;
    const s = await this.hwinfoStatus();
    if (!s.installed || !s.task) return;
    if (await this.hwinfoRun("HWiNFO")) { console.log("[hwinfo] lancé par la tâche"); return; }
    this.hwFail = true; // Windows refuse : inutile d'insister toutes les 2 minutes
    console.warn("[hwinfo] la tâche \\Helm\\HWiNFO n'a pas lancé HWiNFO");
  }

  // Helm se ferme : HWiNFO aussi, si c'est Helm qui l'a lancé (droits administrateur : seule sa tâche peut le fermer)
  async hwinfoStop() {
    clearInterval(this.hwTimer);
    const lui = this.demo ? 0 : this.settings.get("pc.hwinfoPid");
    if (!lui || lui !== await this.hwinfoPid()) return false;
    const r = await commande("schtasks.exe", ["/run", "/tn", "\\Helm\\HWiNFO arret"]);
    if (r.err) return false; // tâche pas encore posée : l'écran PC le propose
    this.settings.set("pc.hwinfoPid", 0);
    console.log("[hwinfo] fermé avec Helm");
    return true;
  }

  // Module Spotify installé : l'appli Spotify s'ouvre avec Helm, réduite. Déjà ouverte, on n'y touche pas
  // (demandé à Windows : le relevé du moniteur PC peut ne pas être prêt au démarrage).
  async spotifyAuto() {
    if (this.settings.get("modules.spotify") === false || this.settings.get("spotify.autoLaunch") === false) return { ok: true, skipped: true };
    if (!this.spotifyInstalled()) return { ok: false, missing: true }; // la page propose le Microsoft Store
    if (!this.demo) {
      const r = await commande("tasklist.exe", ["/fi", "IMAGENAME eq Spotify.exe", "/nh"]);
      if (r.err || /spotify\.exe/i.test(r.out)) return { ok: true, already: true };
    }
    return this.ouvreSpotify();
  }

  // Version du site, ou version du Store (même si son raccourci d'exécution est coupé dans Windows)
  spotifyInstalled() { return SPOTIFY.some(exists) || fs.existsSync(SPOTIFY_PKG); }
  // Ouvre seulement la fiche : c'est le joueur qui installe
  async spotifyStore() {
    if (this.demo) { console.log("[apps] démo, Microsoft Store non ouvert"); return { ok: true, demo: true }; }
    try { await shell.openExternal(SPOTIFY_STORE); return { ok: true }; } catch { return { ok: false, msg: "Le Microsoft Store ne s'ouvre pas" }; }
  }
}

module.exports = { AppLauncher, SUIVIS };
