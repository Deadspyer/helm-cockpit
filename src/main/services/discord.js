// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Discord : qui est dans ton salon vocal et qui parle, via le RPC local du client Discord
// (tube nommé discord-ipc-N). Nécessite ta propre application Discord (Developer Portal) :
// l'accès RPC est ouvert aux membres de l'équipe de l'application, sans validation de Discord.
// Le jeton reste sur ce PC, chiffré par Windows avec les autres secrets de Helm.
const fs = require("fs");
const net = require("net");
const path = require("path");
const { EventEmitter } = require("events");
const { randomUUID } = require("crypto");

const OP = { HANDSHAKE: 0, FRAME: 1, CLOSE: 2, PING: 3, PONG: 4 };
// guilds : la liste de tes serveurs, pour choisir un salon vocal au doigt
const SCOPES = ["rpc", "rpc.voice.read", "rpc.voice.write", "guilds"];
const DEMO_GUILDS = [
  { id: "g1", name: "Escadron Kestrel", channels: ["Équipage · Cutlass", "Briefing", "Minage", "AFK"] },
  { id: "g2", name: "Les copains", channels: ["Général", "Star Citizen", "Musique"] },
];
const CHANNEL_EVENTS = ["VOICE_STATE_CREATE", "VOICE_STATE_UPDATE", "VOICE_STATE_DELETE", "SPEAKING_START", "SPEAKING_STOP"];

class DiscordVoice extends EventEmitter {
  constructor(cfg = {}, dataDir, demo = false, coffre = null) {
    super();
    this.cfg = { redirectUri: "http://localhost", ...cfg };
    this.coffre = coffre; // les réglages de Helm : secret() et setSecret()
    this.jeton = null;
    this.vieuxJeton = path.join(dataDir, "discord-token.json"); // en clair, dans les versions d'avant
    this.demo = demo;
    this.sock = null;
    this.buf = Buffer.alloc(0);
    this.pending = new Map();
    this.channel = null;
    this.members = new Map();
    this.settings = { mute: false, deaf: false };
    this.status = "off";
    this.detail = "";
    this.moi = null;      // ton identifiant Discord
    this.paroles = [];    // qui a parlé, de quand à quand (les 90 dernières secondes)
    this.avant = null;    // réglages de micro d'avant la communication externe
    this.stopped = true;
    this.tour = 0;        // un numéro par départ : une liaison d'un départ précédent s'arrête d'elle-même
  }

  // Qui a parlé entre deux instants : l'équipier qui a parlé le plus longtemps, jamais toi
  quiParlait(a, b) {
    const t = new Map(), now = Date.now();
    for (const p of this.paroles) { const d = Math.min(b, p.b || now) - Math.max(a, p.a); if (d > 0 && p.id !== this.moi) t.set(p.id, (t.get(p.id) || 0) + d); }
    const l = [...t].sort((x, y) => y[1] - x[1]);
    // Deux voix presque autant l'une que l'autre : on ne met pas un nom au hasard
    if (!l.length || (l[1] && l[1][1] > l[0][1] * 0.7)) return null;
    const m = this.members.get(l[0][0]);
    return m ? { id: m.id, name: m.name } : null;
  }
  noteParole(id, on) {
    const now = Date.now();
    if (on) this.paroles.push({ id, a: now - 150, b: 0 }); // Discord prévient un peu après le début
    else for (const p of this.paroles) if (p.id === id && !p.b) p.b = now;
    this.paroles = this.paroles.filter((p) => !p.b || now - p.b < 90000).slice(-200);
  }

  // Communication externe : Discord prend le câble comme micro, sans son nettoyage du son (il mangerait la musique).
  // En coupant, tout redevient comme avant. Si Helm s'arrête d'un coup, Discord remet lui-même ses réglages.
  async micro(on, cable = "") {
    if (this.demo) return { ok: true, demo: true };
    if (this.status !== "connected") return { ok: false, msg: "Discord n'est pas relié à Helm" };
    try {
      if (on) {
        const s = await this.request("GET_VOICE_SETTINGS", {}), inp = s.input || {};
        const d = (inp.available_devices || []).find((x) => cable && x.name.toLowerCase().includes(cable.toLowerCase()));
        if (!d) return { ok: false, msg: `Discord ne voit pas « ${cable || "le câble"} » comme micro` };
        if (!this.avant) this.avant = { input: { device_id: inp.device_id, volume: inp.volume }, mode: s.mode, automatic_gain_control: s.automatic_gain_control, echo_cancellation: s.echo_cancellation, noise_suppression: s.noise_suppression };
        await this.request("SET_VOICE_SETTINGS", { input: { device_id: d.id, volume: 100 }, mode: { type: "VOICE_ACTIVITY", auto_threshold: false, threshold: -65 }, automatic_gain_control: false, echo_cancellation: false, noise_suppression: false });
        return { ok: true, micro: d.name };
      }
      if (this.avant) {
        const a = this.avant, m = a.mode || {};
        this.avant = null;
        await this.request("SET_VOICE_SETTINGS", { input: a.input, mode: { type: m.type, auto_threshold: m.auto_threshold, threshold: m.threshold, ...(m.shortcut ? { shortcut: m.shortcut } : {}), delay: m.delay }, automatic_gain_control: a.automatic_gain_control, echo_cancellation: a.echo_cancellation, noise_suppression: a.noise_suppression });
      }
      return { ok: true };
    } catch (e) { return { ok: false, msg: "Discord refuse ce réglage : " + e.message }; }
  }

  start() {
    if (this.demo) return this.startDemo();
    if (!this.cfg.clientId || !this.cfg.clientSecret) {
      return this.setStatus("config", "Renseigne l'identifiant et le secret de ton application Discord (Réglages › Mes applications › Discord)");
    }
    clearTimeout(this.retry);
    if (this.sock) this.stop();
    this.stopped = false;
    this.connect(0, ++this.tour);
  }

  // Nouveaux identifiants (réglages) : on repart de zéro
  configure(cfg = {}) {
    this.stop();
    this.cfg = { redirectUri: "http://localhost", ...cfg };
    this.status = "off";
    this.members.clear();
    this.channel = null;
    this.start();
  }

  setStatus(status, detail = "") {
    if (status + detail !== this.dernier) { this.dernier = status + detail; console.log(`[discord] ${status}${detail ? " : " + detail : ""}`); }
    this.status = status;
    this.detail = detail;
    this.publish();
  }

  publish() {
    this.emit("voice", {
      status: this.status, detail: this.detail, settings: this.settings,
      channel: this.channel ? { id: this.channel.id, name: this.channel.name } : null,
      moi: this.moi,
      members: [...this.members.values()].sort((a, b) => a.name.localeCompare(b.name)),
    });
  }

  // --- Connexion au client Discord ---
  // Arrêté ou reparti pendant qu'il se reliait : « connect » arrive quand même un peu plus tard, d'où ce contrôle à chaque étape
  perime(tour) { return this.stopped || tour !== this.tour; }
  connect(i, tour = this.tour) {
    if (this.perime(tour)) return;
    if (i > 9) {
      this.setStatus("offline", "Client Discord introuvable");
      this.retry = setTimeout(() => this.connect(0, tour), 10000);
      return;
    }
    const sock = net.createConnection(`\\\\?\\pipe\\discord-ipc-${i}`);
    sock.once("error", () => this.connect(i + 1, tour));
    sock.once("connect", () => {
      sock.removeAllListeners("error");
      if (this.perime(tour)) { sock.on("error", () => {}); return void sock.destroy(); }
      this.sock = sock;
      this.buf = Buffer.alloc(0); // un message coupé par la fermeture précédente fausserait tous les suivants
      sock.on("data", (d) => this.onData(d));
      sock.on("error", () => {});
      sock.on("close", () => { if (this.sock === sock) this.onClose(); });
      this.send(OP.HANDSHAKE, { v: 1, client_id: this.cfg.clientId });
    });
  }

  onClose() {
    this.sock = null;
    this.avant = null; this.paroles = []; // Discord a remis ses réglages tout seul
    for (const p of this.pending.values()) p.reject(new Error("Connexion fermée"));
    this.pending.clear();
    this.channel = null;
    this.members.clear();
    if (this.stopped) return;
    this.setStatus("offline", "Discord fermé");
    this.retry = setTimeout(() => this.connect(0), 5000);
  }

  send(op, data) {
    const json = Buffer.from(JSON.stringify(data));
    const head = Buffer.alloc(8);
    head.writeInt32LE(op, 0);
    head.writeInt32LE(json.length, 4);
    this.sock.write(Buffer.concat([head, json]));
  }

  onData(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    while (this.buf.length >= 8) {
      const op = this.buf.readInt32LE(0);
      const len = this.buf.readInt32LE(4);
      if (this.buf.length < 8 + len) break;
      let msg = null;
      try { msg = JSON.parse(this.buf.subarray(8, 8 + len).toString()); } catch {}
      this.buf = this.buf.subarray(8 + len);
      if (!msg) continue;
      if (op === OP.PING) this.send(OP.PONG, msg);
      else if (op === OP.CLOSE) this.sock.destroy();
      else this.onMessage(msg);
    }
  }

  request(cmd, args, evt) {
    return new Promise((resolve, reject) => {
      if (!this.sock) return reject(new Error("Non connecté"));
      const nonce = randomUUID();
      this.pending.set(nonce, { resolve, reject });
      this.send(OP.FRAME, { cmd, args, evt, nonce });
    });
  }

  onMessage(m) {
    if (m.nonce && this.pending.has(m.nonce)) {
      const p = this.pending.get(m.nonce);
      this.pending.delete(m.nonce);
      if (m.evt === "ERROR") p.reject(new Error(m.data.message));
      else p.resolve(m.data);
      return;
    }
    if (m.cmd !== "DISPATCH") return;
    const d = m.data;
    switch (m.evt) {
      case "READY": { const tour = this.tour; this.login(tour).catch((e) => { if (!this.perime(tour)) this.setStatus("auth", e.message); }); break; }
      case "VOICE_CHANNEL_SELECT": this.selectChannel(d.channel_id).catch(() => {}); break;
      case "VOICE_STATE_CREATE": case "VOICE_STATE_UPDATE": this.upsert(d); this.publish(); break;
      case "VOICE_STATE_DELETE": this.members.delete(d.user.id); this.publish(); break;
      case "SPEAKING_START": case "SPEAKING_STOP": {
        this.noteParole(d.user_id, m.evt === "SPEAKING_START");
        const mem = this.members.get(d.user_id);
        if (mem) { mem.speaking = m.evt === "SPEAKING_START"; this.publish(); }
        break;
      }
      case "VOICE_SETTINGS_UPDATE": this.settings = { mute: !!d.mute, deaf: !!d.deaf }; this.publish(); break;
    }
  }

  // --- Autorisation : jeton enregistré, rafraîchi, ou nouvelle demande dans Discord ---
  lireJeton() {
    if (this.jeton) return this.jeton;
    try { this.jeton = JSON.parse(this.coffre.secret("discordToken")); } catch {}
    if (!this.jeton) { try { this.garderJeton(JSON.parse(fs.readFileSync(this.vieuxJeton, "utf8"))); } catch {} }
    return this.jeton;
  }
  // L'ancien fichier en clair ne part qu'une fois le jeton bien rangé ; sans rangement possible, le nouveau reste en mémoire
  garderJeton(tok) {
    this.jeton = tok;
    const s = tok ? JSON.stringify(tok) : "";
    let range = false;
    try { this.coffre.setSecret("discordToken", s, false); range = this.coffre.secret("discordToken") === s; } catch {}
    if (range || !tok) fs.rmSync(this.vieuxJeton, { force: true });
  }
  async login(tour = this.tour) {
    let tok = this.lireJeton();
    // Jeton d'avant le choix des salons (sans la liste des serveurs) : nouvelle autorisation
    if (tok && tok.scope && !SCOPES.every((s) => tok.scope.split(" ").includes(s))) tok = null;
    if (tok && !tok.scope) tok = null;
    if (tok && tok.expires_at < Date.now() + 60000) tok = await this.oauth({ grant_type: "refresh_token", refresh_token: tok.refresh_token }).catch(() => null);
    if (this.perime(tour)) return;
    if (!tok) {
      this.setStatus("auth", "Accepte la demande dans Discord");
      const { code } = await this.request("AUTHORIZE", { client_id: this.cfg.clientId, scopes: SCOPES });
      tok = await this.oauth({ grant_type: "authorization_code", code, redirect_uri: this.cfg.redirectUri });
    }
    try {
      const a = await this.request("AUTHENTICATE", { access_token: tok.access_token });
      this.moi = (a && a.user && a.user.id) || null;
    } catch (e) {
      if (this.perime(tour)) return; // coupé par Helm, pas refusé par Discord : le jeton reste bon
      this.garderJeton(null); // jeton refusé : nouvelle demande au prochain essai
      throw e;
    }
    this.setStatus("connected");
    await this.request("SUBSCRIBE", {}, "VOICE_CHANNEL_SELECT");
    await this.request("SUBSCRIBE", {}, "VOICE_SETTINGS_UPDATE");
    const vs = await this.request("GET_VOICE_SETTINGS", {});
    this.settings = { mute: !!vs.mute, deaf: !!vs.deaf };
    const ch = await this.request("GET_SELECTED_VOICE_CHANNEL", {});
    await this.selectChannel(ch ? ch.id : null, ch);
  }

  async oauth(params) {
    const body = new URLSearchParams({ client_id: this.cfg.clientId, client_secret: this.cfg.clientSecret, ...params });
    const r = await fetch("https://discord.com/api/oauth2/token", { method: "POST", body });
    if (!r.ok) throw new Error(`Jeton Discord refusé (${r.status})`);
    const t = await r.json();
    const tok = { access_token: t.access_token, refresh_token: t.refresh_token, expires_at: Date.now() + t.expires_in * 1000, scope: t.scope || SCOPES.join(" ") };
    this.garderJeton(tok);
    return tok;
  }

  async selectChannel(id, data) {
    if (this.channel) {
      for (const evt of CHANNEL_EVENTS) this.request("UNSUBSCRIBE", { channel_id: this.channel.id }, evt).catch(() => {});
    }
    this.members.clear();
    this.channel = null;
    if (id) {
      const ch = data || await this.request("GET_CHANNEL", { channel_id: id });
      this.channel = { id: ch.id, name: ch.name };
      for (const vs of ch.voice_states || []) this.upsert(vs);
      for (const evt of CHANNEL_EVENTS) await this.request("SUBSCRIBE", { channel_id: id }, evt);
    }
    this.publish();
  }

  upsert(vs) {
    const u = vs.user;
    const prev = this.members.get(u.id);
    const st = vs.voice_state || {};
    this.members.set(u.id, {
      id: u.id,
      name: vs.nick || u.global_name || u.username,
      avatar: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=64` : null,
      speaking: prev ? prev.speaking : false,
      muted: !!(st.mute || st.self_mute || vs.mute),
      deafened: !!(st.deaf || st.self_deaf),
    });
  }

  // Couper le micro / le son : seulement sur appui du joueur
  async toggle(which) {
    if (this.demo) { this.settings[which] = !this.settings[which]; this.publish(); return { ok: true }; }
    if (this.status !== "connected") return { error: "Discord non connecté" };
    try {
      const s = await this.request("SET_VOICE_SETTINGS", { [which]: !this.settings[which] });
      this.settings = { mute: !!s.mute, deaf: !!s.deaf };
      this.publish();
      return { ok: true };
    } catch (e) {
      return { error: e.message };
    }
  }

  // --- Choisir un salon au doigt : tes serveurs, leurs salons vocaux, rejoindre / quitter ---
  async guilds() {
    if (this.demo) return { ok: true, guilds: DEMO_GUILDS.map(({ id, name }) => ({ id, name, icon: null })) };
    if (this.status !== "connected") return { ok: false, msg: "Discord non connecté" };
    try {
      const r = await this.request("GET_GUILDS", {});
      return { ok: true, guilds: (r.guilds || []).map((g) => ({ id: g.id, name: g.name, icon: g.icon_url || null })) };
    } catch (e) { return { ok: false, msg: e.message }; }
  }

  async channels(guildId) {
    if (this.demo) { const g = DEMO_GUILDS.find((x) => x.id === guildId); return { ok: true, channels: g ? g.channels.map((name, i) => ({ id: `${guildId}-${i}`, name, voice: true })) : [] }; }
    if (this.status !== "connected") return { ok: false, msg: "Discord non connecté" };
    try {
      const r = await this.request("GET_CHANNELS", { guild_id: String(guildId) });
      // 2 = salon vocal, 13 = conférence
      return { ok: true, channels: (r.channels || []).filter((c) => c.type === 2 || c.type === 13).map((c) => ({ id: c.id, name: c.name, voice: true })) };
    } catch (e) { return { ok: false, msg: e.message }; }
  }

  // id = null : quitter le salon. Seulement sur appui du joueur.
  async join(id) {
    if (this.demo) {
      this.channel = id ? { id, name: DEMO_GUILDS.flatMap((g) => g.channels.map((n, i) => [`${g.id}-${i}`, `${n} · ${g.name}`])).find((x) => x[0] === id)?.[1] || "Salon" } : null;
      this.publish();
      return { ok: true };
    }
    if (this.status !== "connected") return { ok: false, msg: "Discord non connecté" };
    try {
      await this.request("SELECT_VOICE_CHANNEL", { channel_id: id ? String(id) : null, force: true });
      return { ok: true };
    } catch (e) { return { ok: false, msg: e.message }; }
  }

  startDemo() {
    const crew = ["Toi", "Nova", "Kestrel", "Orion_42", "Vasko"];
    this.status = "connected";
    this.channel = { id: "demo", name: "Équipage · Cutlass" };
    this.moi = "0";
    crew.forEach((name, i) => this.members.set(String(i), { id: String(i), name, avatar: null, speaking: false, muted: i === 4, deafened: false }));
    let t = 0;
    this.timer = setInterval(() => {
      t++;
      for (const m of this.members.values()) { const p = !m.muted && Math.sin(t * 0.7 + Number(m.id) * 2.1) > 0.55; if (p !== m.speaking) this.noteParole(m.id, p); m.speaking = p; }
      this.publish();
    }, 400);
  }

  stop() {
    this.stopped = true; this.tour++;
    clearInterval(this.timer);
    clearTimeout(this.retry);
    if (this.sock) { this.sock.removeAllListeners("close"); this.sock.destroy(); this.sock = null; }
    for (const p of this.pending.values()) p.reject(new Error("Arrêt"));
    this.pending.clear();
  }
}

module.exports = { DiscordVoice };
