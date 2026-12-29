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
    s.setTimeout(ms, () => end({ ok: false, err: "délai dépassé" }));
    s.on("connect", () => end({ ok: true }));
    s.on("error", (e) => end({ ok: false, err: e.code === "ECONNREFUSED" ? "connexion refusée" : e.code || e.message }));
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

const FERME = "Star Citizen n'est pas lancé : Helm se connecte tout seul dès qu'il tourne", EN_ROUTE = "Le jeu tourne : Helm se connecte tout seul dès qu'il est prêt";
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
    if (!enabled) return this.setStatus("idle", "Télémétrie coupée dans Helm (Réglages › Star Citizen)");
    this.start();
  }

  // Erreur de connexion → explication claire. « UNAVAILABLE » recouvre deux cas très différents :
  // personne n'écoute à cette adresse (jeu fermé, télémétrie coupée, mauvais port), ou le jeu
  // répond mais n'a pas encore de passphrase.
  explain(err) {
    const d = String(err.details || err.message || "");
    if (err.code === grpc.status.UNAUTHENTICATED) return "Passphrase refusée par le jeu : Helm relit celle de ton profil";
    if (err.code === grpc.status.RESOURCE_EXHAUSTED) return "Trop d'essais de passphrase, nouvel essai…";
    if (err.code === grpc.status.UNAVAILABLE) {
      const tourne = this.lance();
      if (tourne === false) return FERME; // d'abord : une fois le jeu quitté, ses options n'ont rien à voir
      if (this.reliee) return "Liaison perdue : le jeu se ferme, ou il recharge. Helm se reconnecte tout seul";
      if (this.reglage === "non") return `${tourne ? "Le jeu tourne, mais sa télémétrie est coupée" : "La télémétrie est coupée dans les options du jeu"} : active-la${tourne ? " dans ses options" : ""} (Comms), Helm se connecte tout seul`;
      if (/ECONNREFUSED|No connection established|connect|ENOTFOUND|EADDRNOTAVAIL/i.test(d)) {
        // Profil du jeu tout neuf : le réglage n'y est pas encore, et le jeu laisse sa télémétrie coupée
        if (tourne && this.reglage === "absent") return "Le jeu tourne, mais sa télémétrie n'est pas activée : active-la dans ses options (Comms), Helm se connecte tout seul";
        if (tourne) return `Le jeu tourne, mais rien n'écoute encore sur ${this.address} : il se charge, ou il utilise un autre port (Réglages › Star Citizen › Tester)`;
        return `Rien n'écoute sur ${this.address} : jeu fermé, télémétrie désactivée dans ses options, ou autre port (Réglages › Star Citizen › Tester)`;
      }
      if (this.cle === "jeu") return EN_ROUTE; // sa passphrase est dans le profil : rien à créer
      return "Le jeu répond, mais sa télémétrie n'est pas prête : crée la passphrase dans ses options (Comms)" + (d ? ` · ${d}` : "");
    }
    return d || "Erreur inconnue";
  }

  connect() {
    if (this.stopped) return;
    if (!this.choisit()) {
      this.setStatus("auth", this.reglage === "oui" || !this.reglage ? "Pas encore de passphrase : crée-la dans les options du jeu (Comms), Helm la trouvera tout seul"
        : "Télémétrie à activer dans les options du jeu (Comms), avec une passphrase : Helm la trouvera tout seul");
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
      this.setStatus("offline", "Flux terminé");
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
    if (!this.client) return Promise.resolve({ ok: false, reason: "Helm n'est pas relié au jeu" });
    return new Promise((fini) => {
      this.client.ListTriggerableActions({}, this.metadata(), { deadline: Date.now() + 3000 }, (err, res) => {
        const l = (res && res.actions) || [], ok = !err && l.length > 0, reason = ok ? "" : err ? err.details || err.message : "liste vide";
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
      add(pids.length > 0, "Star Citizen lancé", pids.length ? `StarCitizen.exe tourne (processus ${pids.join(", ")}).` : "StarCitizen.exe ne tourne pas : lance le jeu et entre dans l'univers.");
      if (pids.length) {
        ports = await listeningPorts(pids);
        add(ports.length > 0, "Ports ouverts par le jeu", ports.length ? `Le jeu écoute sur : ${ports.map((p) => p.addr).join(", ")}.` : "Le jeu n'écoute sur aucun port local : la télémétrie est sans doute désactivée dans ses options (Comms).");
      }
    }
    const tcp = await tcpProbe(host, port, 1500);
    add(tcp.ok, `Adresse ${this.address}`, tcp.ok ? "Quelque chose répond à cette adresse." : `Rien ne répond (${tcp.err}).`);
    let found = null;
    if (!tcp.ok && ports.length) {
      for (const p of ports.slice(0, 12)) {
        const r = await grpcProbe(`${p.host}:${p.port}`, null);
        if (r.code === grpc.status.UNAUTHENTICATED || r.code === grpc.status.OK) { found = `${p.host}:${p.port}`; break; }
      }
      add(!!found, "Recherche du bon port", found ? `La télémétrie du jeu répond sur ${found}.` : "Aucun des ports du jeu ne répond comme la télémétrie.", { found });
    }
    if (tcp.ok) {
      if (!this.passphrase && !this.choisit()) add(false, "Passphrase", "Introuvable dans le profil du jeu : crée-la dans ses options (Comms), ou saisis-la dans Helm.");
      else {
        const r = await grpcProbe(this.address, this.passphrase);
        const ok = r.code === grpc.status.OK;
        add(ok, "Passphrase", ok ? `${this.cle === "jeu" ? "Trouvée dans ton profil et acceptée" : "Acceptée"} : le jeu propose ${r.count} actions.` : this.explain(r));
      }
      const live = this.status.state === "connected";
      add(live, "Flux de télémétrie", live ? "Helm reçoit les données du jeu." : `Pas encore de données : ${this.status.detail || this.status.state}.`);
    }
    return { address: this.address, steps, found };
  }

  // Appelé uniquement quand le joueur touche un bouton (voir ui/core/game.js).
  trigger(actionName, holdMs) {
    if (!this.client) return Promise.resolve({ status: "OFFLINE", message: "Jeu non connecté" });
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
