// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Client du service de télémétrie local du jeu : flux de frames, reconnexion,
// liste des actions et déclenchement d'une action.
const { EventEmitter } = require("events");
const { grpc, GameTelemetryService } = require("./proto");

const BACKOFF_MIN_MS = 500;
const BACKOFF_MAX_MS = 5000;
const net = require("net");
const { commande } = require("./outils");

function splitAddr(a) { const s = String(a || ""); const i = s.lastIndexOf(":"); return [s.slice(0, i).replace(/^\[|\]$/g, "") || "127.0.0.1", s.slice(i + 1)]; }
async function scPids() {
  const { out } = await commande("tasklist.exe", ["/FI", "IMAGENAME eq StarCitizen.exe", "/FO", "CSV", "/NH"]);
  return [...out.matchAll(/"StarCitizen\.exe","(\d+)"/gi)].map((m) => Number(m[1]));
}
// Ports TCP en écoute de ces processus, d'après la table de Windows (netstat)
async function listeningPorts(pids) {
  const out = (await commande("netstat.exe", ["-ano", "-p", "TCP"])).out + (await commande("netstat.exe", ["-ano", "-p", "TCPv6"])).out;
  const res = [];
  for (const line of out.split(/\r?\n/)) {
    const c = line.trim().split(/\s+/);
    if (c.length < 5 || !/LISTEN/i.test(c[3]) || !pids.includes(Number(c[4]))) continue;
    const i = c[1].lastIndexOf(":"), h = c[1].slice(0, i), port = Number(c[1].slice(i + 1));
    const host = h === "0.0.0.0" || h === "[::]" ? "127.0.0.1" : h === "[::1]" ? "[::1]" : h;
    if (!res.some((r) => r.port === port)) res.push({ host, port, addr: `${h}:${port}` });
  }
  return res.sort((a, b) => a.port - b.port);
}
function tcpProbe(host, port, ms) {
  return new Promise((ok) => {
    const s = net.connect({ host, port });
    const end = (r) => { s.destroy(); ok(r); };
    s.setTimeout(ms, () => end({ ok: false, err: "timed out" }));
    s.on("connect", () => end({ ok: true }));
    s.on("error", (e) => end({ ok: false, err: e.code === "ECONNREFUSED" ? "connection rejected" : e.code || e.message }));
  });
}
// Appel de test (liste des actions) ; passphrase null = sans authentification
function grpcProbe(address, passphrase) {
  return new Promise((ok) => {
    let c;
    try { c = new GameTelemetryService(address, grpc.credentials.createInsecure()); } catch (e) { return ok({ code: -1, details: e.message }); }
    const md = new grpc.Metadata();
    if (passphrase) md.set("authorization", `Bearer ${passphrase}`);
    c.ListTriggerableActions({}, md, { deadline: Date.now() + 2500 }, (err, res) => {
      c.close();
      ok(err ? { code: err.code, details: err.details || err.message } : { code: grpc.status.OK, count: (res.actions || []).length });
    });
  });
}

const FERME = "Star Citizen isn't running: Helm connects by itself as soon as it starts", EN_ROUTE = "The game is running: Helm connects by itself as soon as it's ready";
// La passphrase lue dans le profil du jeu ne part que vers ce PC
const ICI = /^(?:127(?:\.\d{1,3}){3}|localhost|::1)$/i;

class TelemetryClient extends EventEmitter {
  // jeu() → réglages de télémétrie trouvés dans les profils du jeu (services/jeu.js), relus à chaque connexion
  // tourne() → StarCitizen.exe tourne : vrai, faux, ou null si on ne le sait pas encore
  constructor({ address, passphrase, jeu = () => [], tourne = () => null }) {
    super();
    this.address = address;
    this.saisie = passphrase; // celle tapée dans Réglages, s'il a fallu
    this.jeu = jeu; this.tourne = tourne;
    this.reglage = ""; // la télémétrie dans les options du jeu : « oui », « non », « absent » (profil tout neuf), vide si on n'a pas à le savoir
    this.passphrase = ""; this.cle = ""; this.rang = 0;
    this.client = null;
    this.stream = null;
    this.backoff = BACKOFF_MIN_MS;
    this.retryTimer = null;
    this.stopped = false;
    this.status = { state: "idle", detail: "" };
  }

  // La passphrase à essayer : celle du canal en cours, puis les autres, puis celle tapée à la main.
  // Refusée (le joueur vient d'en créer une autre) : la suivante, relue dans le profil.
  choisit() {
    let profils = [];
    const ici = ICI.test(splitAddr(this.address)[0]);
    try { profils = ici ? this.jeu() : []; } catch {}
    this.reglage = !ici ? "" : !profils.length || profils[0].active == null ? "absent" : profils[0].active ? "oui" : "non";
    const l = [];
    for (const [p, cle] of [...profils.map((x) => [x.passphrase, "jeu"]), [this.saisie, "saisie"]]) if (p && !l.some((x) => x.p === p)) l.push({ p, cle });
    const x = l[this.rang % (l.length || 1)] || { p: "", cle: "" };
    this.passphrase = x.p; this.cle = x.cle;
    return !!x.p;
  }

  metadata() {
    const md = new grpc.Metadata();
    md.set("authorization", `Bearer ${this.passphrase}`);
    return md;
  }

  // Star Citizen tourne-t-il sur ce PC ? null : pas encore su, ou le jeu est sur un autre
  lance() { return ICI.test(splitAddr(this.address)[0]) ? this.tourne() : null; }
  setStatus(state, detail = "") {
    if (state === "connected") this.reliee = true;
    // cle : « jeu » (trouvée seule), « saisie » ou vide ; jamais la passphrase. jeu, reglage, perdue : pour le titre (ui/core/etat-jeu.js)
    this.status = { state, detail, cle: this.cle, jeu: this.lance(), reglage: this.reglage, perdue: !!this.reliee && state !== "connected" };
    this.emit("status", this.status);
  }
  // Star Citizen s'ouvre ou se ferme : le titre suit tout de suite, sans attendre le prochain essai
  jeuVu() {
    const j = this.lance();
    if (j === this.vu) return;
    this.vu = j;
    if (j === false) this.reliee = false;
    if (this.stopped || j == null || /^(connected|idle)$/.test(this.status.state)) return;
    this.backoff = BACKOFF_MIN_MS;
    this.setStatus(this.status.state === "auth" ? "auth" : "offline", j ? this.status.state === "auth" ? this.status.detail : EN_ROUTE : FERME);
    this.scheduleRetry();
  }

  start() {
    this.stopped = false;
    this.client = new GameTelemetryService(this.address, grpc.credentials.createInsecure());
    this.connect();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.retryTimer);
    if (this.stream) { this.stream.removeAllListeners(); this.stream.on("error", () => {}); this.stream.cancel(); this.stream = null; }
    if (this.client) this.client.close();
    this.client = null;
  }

  // Nouvelle adresse ou passphrase (réglages), télémétrie coupée ou rallumée : on se reconnecte
  configure({ address, passphrase, enabled = true }) {
    this.stop();
    this.address = address;
    this.saisie = passphrase;
    this.rang = 0;
    this.backoff = BACKOFF_MIN_MS;
    this.choisit();
    if (!enabled) return this.setStatus("idle", "Telemetry is off in Helm (Settings › Star Citizen)");
    this.start();
  }

  // Erreur de connexion → explication claire. « UNAVAILABLE » recouvre deux cas très différents :
  // personne n'écoute à cette adresse (jeu fermé, télémétrie coupée, mauvais port), ou le jeu
  // répond mais n'a pas encore de passphrase.
  explain(err) {
    const d = String(err.details || err.message || "");
    if (err.code === grpc.status.UNAUTHENTICATED) return "Passphrase rejected by the game: Helm is reading the one in your profile again";
    if (err.code === grpc.status.RESOURCE_EXHAUSTED) return "Too many passphrase tries, trying again…";
    if (err.code === grpc.status.UNAVAILABLE) {
      const tourne = this.lance();
      if (tourne === false) return FERME; // d'abord : une fois le jeu quitté, ses options n'ont rien à voir
      if (this.reliee) return "Connection lost: the game is closing or reloading. Helm will reconnect by itself";
      if (this.reglage === "non") return `${tourne ? "The game is running, but its telemetry is off" : "Telemetry is off in the game options"}: turn it on${tourne ? " in its options" : ""} (Comms), Helm connects by itself`;
      if (/ECONNREFUSED|No connection established|connect|ENOTFOUND|EADDRNOTAVAIL/i.test(d)) {
        // Profil du jeu tout neuf : le réglage n'y est pas encore, et le jeu laisse sa télémétrie coupée
        if (tourne && this.reglage === "absent") return "The game is running, but its telemetry isn't turned on: turn it on in its options (Comms), Helm connects by itself";
        if (tourne) return `The game is running, but nothing is listening on ${this.address} yet: it's loading, or it uses another port (Settings › Star Citizen › Test)`;
        return `Nothing is listening on ${this.address}: game closed, telemetry off in its options, or another port (Settings › Star Citizen › Test)`;
      }
      if (this.cle === "jeu") return EN_ROUTE; // sa passphrase est dans le profil : rien à créer
      return "The game responds, but its telemetry isn't ready: create the passphrase in its options (Comms)" + (d ? ` · ${d}` : "");
    }
    return d || "Unknown error";
  }

  connect() {
    if (this.stopped) return;
    if (!this.choisit()) {
      this.setStatus("auth", this.reglage === "oui" || !this.reglage ? "No passphrase yet: create it in the game options (Comms), Helm will find it by itself"
        : "Turn on telemetry in the game options (Comms), with a passphrase: Helm will find it by itself");
      return this.scheduleRetry();
    }
    this.setStatus("connecting", this.address);
    let gotFrame = false;
    const stream = this.client.TelemetryStream({}, this.metadata());
    this.stream = stream;

    stream.on("data", (frame) => {
      if (!gotFrame) {
        gotFrame = true;
        this.backoff = BACKOFF_MIN_MS;
        this.setStatus("connected", this.address);
        this.refreshActions();
      }
      this.changeDePoste(frame);
      this.emit("frame", frame);
    });

    stream.on("error", (err) => {
      if (this.stopped || err.code === grpc.status.CANCELLED) return;
      if (err.code === grpc.status.UNAUTHENTICATED) this.rang++;
      this.setStatus(err.code === grpc.status.UNAUTHENTICATED ? "auth" : "offline", this.explain(err));
      this.scheduleRetry();
    });

    stream.on("end", () => {
      if (this.stopped) return;
      this.setStatus("offline", "Stream ended");
      this.scheduleRetry();
    });
  }

  scheduleRetry() {
    if (this.stopped) return;
    clearTimeout(this.retryTimer);
    if (this.stream) {
      this.stream.removeAllListeners();
      this.stream.on("error", () => {});
      this.stream.cancel();
      this.stream = null;
    }
    this.retryTimer = setTimeout(() => this.connect(), this.backoff);
    this.backoff = Math.min(this.backoff * 2, BACKOFF_MAX_MS);
  }

  // La liste des commandes que le jeu accepte. Elle peut ne pas venir au premier essai (jeu qui charge) : on insiste tant
  // que la liaison tient. Une liste déjà reçue n'est pas perdue pour un essai raté.
  refreshActions() {
    clearTimeout(this.listeTimer);
    if (!this.client) return Promise.resolve({ ok: false, reason: "Helm isn't connected to the game" });
    return new Promise((fini) => {
      this.client.ListTriggerableActions({}, this.metadata(), { deadline: Date.now() + 3000 }, (err, res) => {
        const l = (res && res.actions) || [], ok = !err && l.length > 0, reason = ok ? "" : err ? err.details || err.message : "empty list";
        if (ok) { if (this.listeRates) console.log(`[télémétrie] liste des commandes reçue après ${this.listeRates + 1} essais`); this.listeRates = 0; this.actions = { available: true, reason: "", actions: l }; }
        else {
          if (!this.listeRates) console.warn("[télémétrie] liste des commandes pas reçue :", reason);
          if (!this.actions.available || this.status.state !== "connected") this.actions = { available: false, reason, actions: [] };
          this.listeRates = (this.listeRates || 0) + 1;
          if (this.status.state === "connected" && !this.stopped) this.listeTimer = setTimeout(() => this.refreshActions(), Math.min(30000, 2000 * 2 ** Math.min(4, this.listeRates - 1)));
        }
        this.emit("actions", this.actions);
        fini({ ok, reason, count: l.length });
      });
    });
  }
  // Autre siège, autre vaisseau : la liste peut changer
  changeDePoste(f) {
    const st = (f.actor && f.actor.state) || {}, v = f.vehicle && f.vehicle.state, poste = [st.crew_role || "", f.turret ? "tourelle" : "", (v && v.class_name) || ""].join("|");
    if (poste === this.poste) return;
    const premier = this.poste === undefined;
    this.poste = poste;
    if (premier) return;
    clearTimeout(this.listeTimer);
    this.listeTimer = setTimeout(() => this.refreshActions(), 1200);
  }

  // ------------------------------------------------------------ diagnostic (bouton « Tester »)
  // Étape par étape : jeu lancé ? sur quels ports locaux écoute-t-il (table des connexions de
  // Windows, rien n'est lu dans le jeu) ? l'adresse répond-elle ? la passphrase est-elle acceptée ?
  // Le port de la télémétrie est reconnu SANS envoyer la passphrase : sans elle, le service du jeu
  // répond « UNAUTHENTICATED », ce qu'aucun autre service ne fait.
  async diagnose({ demo = false } = {}) {
    const steps = [];
    const add = (ok, label, detail, extra = {}) => steps.push({ ok, label, detail, ...extra });
    const [host, portStr] = splitAddr(this.address);
    const port = Number(portStr);
    let pids = [], ports = [];
    if (!demo) {
      pids = await scPids();
      add(pids.length > 0, "Star Citizen running", pids.length ? `StarCitizen.exe is running (process ${pids.join(", ")}).` : "StarCitizen.exe isn't running: start the game and enter the universe.");
      if (pids.length) {
        ports = await listeningPorts(pids);
        add(ports.length > 0, "Ports opened by the game", ports.length ? `The game is listening on: ${ports.map((p) => p.addr).join(", ")}.` : "The game isn't listening on any local port: telemetry is probably off in its options (Comms).");
      }
    }
    const tcp = await tcpProbe(host, port, 1500);
    add(tcp.ok, `Address ${this.address}`, tcp.ok ? "Something responds at this address." : `Nothing responds (${tcp.err}).`);
    let found = null;
    if (!tcp.ok && ports.length) {
      for (const p of ports.slice(0, 12)) {
        const r = await grpcProbe(`${p.host}:${p.port}`, null);
        if (r.code === grpc.status.UNAUTHENTICATED || r.code === grpc.status.OK) { found = `${p.host}:${p.port}`; break; }
      }
      add(!!found, "Looking for the right port", found ? `The game's telemetry responds on ${found}.` : "None of the game's ports responds like telemetry.", { found });
    }
    if (tcp.ok) {
      if (!this.passphrase && !this.choisit()) add(false, "Passphrase", "Not found in the game's profile: create it in the game's options (Comms), or type it into Helm.");
      else {
        const r = await grpcProbe(this.address, this.passphrase);
        const ok = r.code === grpc.status.OK;
        add(ok, "Passphrase", ok ? `${this.cle === "jeu" ? "Found in your profile and accepted" : "Accepted"}: the game offers ${r.count} actions.` : this.explain(r));
      }
      const live = this.status.state === "connected";
      add(live, "Telemetry stream", live ? "Helm is receiving the game's data." : `No data yet: ${this.status.detail || this.status.state}.`);
    }
    return { address: this.address, steps, found };
  }

  // Appelé uniquement quand le joueur touche un bouton (voir ui/core/game.js).
  trigger(actionName, holdMs) {
    if (!this.client) return Promise.resolve({ status: "OFFLINE", message: "Game not connected" });
    return new Promise((resolve) => {
      const req = { action_name: actionName };
      if (holdMs) req.hold_ms = holdMs;
      this.client.TriggerGameAction(req, this.metadata(), { deadline: Date.now() + 2000 }, (err, res) => {
        if (err) resolve({ status: "ERROR", message: err.details || err.message });
        else resolve({ status: res.status.replace("TRIGGER_GAME_ACTION_STATUS_", ""), message: res.message });
      });
    });
  }
}

module.exports = { TelemetryClient };
