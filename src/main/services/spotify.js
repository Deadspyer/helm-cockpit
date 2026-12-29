// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Spotify : Helm pilote ton appli Spotify par l'API officielle (Web API), avec TON application
// développeur (Client ID). Connexion « PKCE » : pas de clé secrète, tu autorises Helm une fois dans
// ton navigateur, Spotify renvoie vers http://127.0.0.1:8975/callback (sur ce PC seulement).
// Le jeton de renouvellement est chiffré par Windows ; il ne va jamais à la page, jamais ailleurs
// que chez Spotify. Piloter la lecture demande un compte Premium (règle de Spotify).
const http = require("http");
const crypto = require("crypto");
const { EventEmitter } = require("events");
const { requete } = require("./outils");

const PORT = 8975;
const REDIRECT = `http://127.0.0.1:${PORT}/callback`;
const SCOPES = "user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private playlist-read-collaborative user-follow-read";
const b64url = (b) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// « reseau » sur l'erreur : pas de réponse du tout (Internet absent), un nouvel essai a un sens
async function req(methode, url, { headers = {}, body = null, form = null } = {}) {
  const corps = form ? new URLSearchParams(form).toString() : body != null ? JSON.stringify(body) : methode === "GET" ? null : "";
  const type = form ? "application/x-www-form-urlencoded" : "application/json";
  const r = await requete(url, { methode, corps, entetes: corps ? { ...headers, "Content-Type": type } : headers }).catch((e) => { e.reseau = true; throw e; });
  let json = null; try { json = r.texte ? JSON.parse(r.texte) : null; } catch {}
  return { status: r.status, json, retry: Number(r.headers["retry-after"]) || 0 };
}

class Spotify extends EventEmitter {
  constructor({ settings, shell, demo }) {
    super();
    this.settings = settings;
    this.shell = shell;
    this.demo = demo;
    this.access = null; // { token, until }
    this.renouv = null; // renouvellement du jeton en cours
    this.marche = 0;    // change à chaque départ et à chaque arrêt : une vieille réponse ne relance rien
    this.server = null;
    this.status = "off"; // off | config | wait | connected | error
    this.detail = "";
    this.user = null;
    this.playlists = null;
    this.suivis = null; // tes artistes
    this.droits = null; // ce que ton accord permet, d'après Spotify ; null : pas encore dit
    this.demoState = { playing: true, i: 0, ms: 0, at: Date.now(), vol: 60 };
  }
  clientId() { return String(this.settings.get("spotify.clientId") || "").trim(); }
  info() { return { status: this.status, detail: this.detail, user: this.user, hasId: !!this.clientId(), linked: !!this.settings.secret("spotifyToken"), redirect: REDIRECT, demo: this.demo }; }
  set(status, detail = "") { this.status = status; this.detail = detail; this.emit("status", this.info()); }

  async start() {
    this.repos();
    if (this.demo) { this.user = { name: "Pilote démo", premium: true }; return this.set("connected", "Démo : rien n'est envoyé à Spotify"); }
    if (!this.clientId()) return this.set("config", "Client ID à saisir");
    if (!this.settings.secret("spotifyToken")) return this.set("config", "À relier à ton compte");
    const n = this.marche;
    try { await this.me(); } catch (e) { this.rate(e, n); }
  }
  repos() { clearTimeout(this.essaiT); return ++this.marche; }
  // Helm lancé avant le réseau : nouvel essai toutes les 30 secondes, sans rien demander
  rate(e, n = this.marche) {
    if (n !== this.marche) return;
    this.set("error", e.message);
    clearTimeout(this.essaiT);
    if (e.reseau && this.settings.secret("spotifyToken")) this.essaiT = setTimeout(() => this.start(), 30e3);
  }

  // ------------------------------------------------------------------ connexion
  // Ouvre la page d'autorisation de Spotify dans ton navigateur et attend le retour sur 127.0.0.1
  async connect() {
    if (this.demo) return { ok: true };
    const id = this.clientId();
    if (!id) return { ok: false, msg: "Saisis d'abord le Client ID" };
    const verifier = b64url(crypto.randomBytes(48));
    const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
    const state = b64url(crypto.randomBytes(12));
    // Déjà relié (accord redonné pour un droit de plus) : la liaison en place marche jusqu'à ce que la nouvelle soit bonne
    const deja = this.status === "connected" ? this.detail : null;
    const rate = (m, etat = "config") => (deja != null ? this.set("connected", deja) : this.set(etat, m));
    this.repos(); this.stopServer();
    await new Promise((ok, ko) => {
      this.server = http.createServer(async (rq, rs) => {
        const u = new URL(rq.url, REDIRECT);
        if (u.pathname !== "/callback") { rs.writeHead(404); return rs.end(); }
        const page = (t) => { rs.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); rs.end(`<!doctype html><meta charset="utf-8"><title>Helm</title><body style="font-family:sans-serif;background:#0b0f16;color:#e6edf3;display:grid;place-items:center;height:90vh"><div><h2>${t}</h2><p>Tu peux fermer cet onglet.</p></div>`); };
        if (u.searchParams.get("state") !== state) { page("Réponse inattendue."); return; }
        const code = u.searchParams.get("code");
        if (!code) { page("Autorisation refusée."); rate("Autorisation refusée"); this.stopServer(); return; }
        let neuf = false;
        try {
          const r = await req("POST", "https://accounts.spotify.com/api/token", { form: { grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: id, code_verifier: verifier } });
          if (r.status !== 200 || !r.json || !r.json.access_token) throw new Error((r.json && (r.json.error_description || r.json.error)) || `HTTP ${r.status}`);
          this.keep(r.json); neuf = true; this.playlists = null;
          page("Helm est relié à Spotify.");
          await this.me();
        } catch (e) { page("Échec de la liaison : " + e.message); if (neuf) this.set("error", e.message); else rate(e.message, "error"); }
        this.stopServer();
      });
      this.server.once("error", (e) => ko(new Error(e.code === "EADDRINUSE" ? `le port ${PORT} est déjà pris` : e.message)));
      this.server.listen(PORT, "127.0.0.1", ok);
    }).catch((e) => { rate(e.message, "error"); throw e; });
    this.attenteT = setTimeout(() => { rate("Délai dépassé : recommence"); this.stopServer(); }, 5 * 60e3);
    const url = "https://accounts.spotify.com/authorize?" + new URLSearchParams({ client_id: id, response_type: "code", redirect_uri: REDIRECT, scope: SCOPES, code_challenge_method: "S256", code_challenge: challenge, state }).toString();
    if (deja == null) this.set("wait", "Autorise Helm dans la page Spotify de ton navigateur");
    await this.shell.openExternal(url);
    return { ok: true };
  }
  stopServer() { clearTimeout(this.attenteT); if (this.server) { try { this.server.close(); } catch {} this.server = null; } }
  disconnect() { this.repos(); this.settings.setSecret("spotifyToken", "", false); this.access = null; this.user = null; this.playlists = this.suivis = this.droits = null; this.set("config", "Déconnecté"); return { ok: true }; }
  keep(t) {
    this.access = { token: t.access_token, until: Date.now() + (Number(t.expires_in) || 3600) * 1000 - 60000 };
    if (t.refresh_token) this.settings.setSecret("spotifyToken", t.refresh_token, false);
    if (typeof t.scope === "string") { const d = t.scope.split(/\s+/).filter(Boolean); if (!this.droits || d.join() !== this.droits.join()) this.suivis = null; this.droits = d; }
  }
  async token() {
    if (this.access && Date.now() < this.access.until) return this.access.token;
    // Un seul renouvellement à la fois, partagé : Spotify n'accepte chaque jeton de renouvellement qu'une fois
    return (this.renouv ??= this.renouvelle().finally(() => { this.renouv = null; }));
  }
  async renouvelle() {
    const rt = this.settings.secret("spotifyToken");
    if (!rt || !this.clientId()) throw new Error("Spotify n'est pas relié");
    const r = await req("POST", "https://accounts.spotify.com/api/token", { form: { grant_type: "refresh_token", refresh_token: rt, client_id: this.clientId() } });
    // Compte délié ou relié à nouveau pendant ce temps : cette réponse ne compte plus
    const actuel = this.settings.secret("spotifyToken") === rt;
    if (r.status !== 200 || !r.json || !r.json.access_token) {
      if (actuel && r.json && r.json.error === "invalid_grant") { this.settings.setSecret("spotifyToken", "", false); this.set("config", "Liaison expirée : relie à nouveau"); }
      throw new Error((r.json && (r.json.error_description || r.json.error)) || `HTTP ${r.status}`);
    }
    if (actuel) this.keep(r.json);
    if (!this.access) throw new Error("Spotify n'est pas relié");
    return this.access.token;
  }
  async api(method, path, body) {
    const t = await this.token();
    let r = await req(method, "https://api.spotify.com/v1" + path, { headers: { Authorization: "Bearer " + t }, body });
    if (r.status === 429 && r.retry && r.retry < 5) { await new Promise((ok) => setTimeout(ok, r.retry * 1000)); r = await req(method, "https://api.spotify.com/v1" + path, { headers: { Authorization: "Bearer " + t }, body }); }
    if (r.status === 401) { this.access = null; }
    if (r.status >= 400) {
      const m = (r.json && r.json.error && (r.json.error.message || r.json.error)) || `HTTP ${r.status}`;
      const reason = r.json && r.json.error && r.json.error.reason;
      const e = new Error(reason === "PREMIUM_REQUIRED" ? "Spotify Premium est nécessaire pour piloter la lecture" : reason === "NO_ACTIVE_DEVICE" ? "Aucun lecteur Spotify ouvert" : m);
      e.status = r.status; throw e;
    }
    return r.json;
  }
  async me() {
    const m = await this.api("GET", "/me");
    // Depuis février 2026, Spotify ne donne plus le type d'abonnement (« product ») aux applis en mode
    // développement : inconnu = on ne conclut rien, une vraie absence de Premium se voit à la première commande.
    this.user = { name: m.display_name || m.id, premium: m.product ? m.product === "premium" : null };
    this.set("connected", this.user.premium === false ? "Compte sans Premium : la lecture ne pourra pas être pilotée" : "");
    return this.user;
  }
  async test() {
    if (this.demo) return { ok: true, msg: "Démo : connexion simulée" };
    try { const u = await this.me(); const d = await this.api("GET", "/me/player/devices"); return { ok: true, msg: `Relié : ${u.name}${u.premium === false ? " (sans Premium)" : ""} · ${(d.devices || []).length} lecteur(s) ouvert(s)` }; }
    catch (e) { this.rate(e); return { ok: false, msg: e.message }; }
  }

  // ------------------------------------------------------------------ lecture
  async state() {
    if (this.demo) { const d = this.demoAvance(), t = DEMO_TRACKS[d.i % DEMO_TRACKS.length]; return { ok: true, playing: d.playing, track: t.n, artist: t.a, album: "", image: "", progress: d.ms / DEMO_MS, duration: DEMO_MS, volume: d.vol, device: "Démo", pc: true, context: "" }; }
    try {
      const p = await this.api("GET", "/me/player?additional_types=episode");
      if (!p) return { ok: true, idle: true };
      const it = p.item || {};
      const imgs = (it.album && it.album.images) || it.images || [];
      return { ok: true, playing: !!p.is_playing, track: it.name || "", artist: (it.artists || []).map((a) => a.name).join(", ") || (it.show && it.show.name) || "",
        album: (it.album && it.album.name) || "", image: (imgs[1] || imgs[0] || {}).url || "", progress: it.duration_ms ? p.progress_ms / it.duration_ms : 0, duration: it.duration_ms || 0,
        volume: p.device ? p.device.volume_percent : null, device: p.device ? p.device.name : "", pc: !!(p.device && p.device.type === "Computer"), context: p.context ? p.context.uri : "", shuffle: !!p.shuffle_state };
    } catch (e) { return { ok: false, msg: e.message }; }
  }
  demoAvance() {
    const d = this.demoState, n = Date.now();
    if (d.playing) d.ms += n - d.at;
    d.at = n;
    while (d.ms >= DEMO_MS) { d.ms -= DEMO_MS; d.i++; }
    return d;
  }
  async lists(force = false) {
    if (this.demo) return { ok: true, items: DEMO_LISTS };
    if (this.playlists && !force && Date.now() - this.playlists.at < 10 * 60e3) return { ok: true, items: this.playlists.items };
    try {
      const items = [];
      for (let url = "/me/playlists?limit=50", n = 0; url && n < 6; n++) {
        const r = await this.api("GET", url);
        for (const p of r.items || []) if (p) items.push({ id: p.id, uri: p.uri, name: p.name, image: ((p.images || [])[0] || {}).url || "", count: (p.tracks || p.items || {}).total || 0, owner: p.owner && p.owner.display_name });
        url = r.next ? r.next.replace("https://api.spotify.com/v1", "") : null;
      }
      this.playlists = { at: Date.now(), items };
      return { ok: true, items };
    } catch (e) { return { ok: false, msg: e.message, items: [] }; }
  }
  // Artistes que tu suis. L'accord d'avant ne le permettait pas : accord = vrai, il faut le redonner une fois, et le reste continue de marcher
  async artistes(force = false) {
    if (this.demo) return { ok: true, items: DEMO_ARTISTES };
    if (this.suivis && !force && Date.now() - this.suivis.at < 10 * 60e3) return { ok: true, items: this.suivis.items };
    const manque = { ok: false, accord: true, msg: "Pour voir tes artistes, Spotify demande de redonner ton accord à Helm, une seule fois.", items: [] };
    try {
      await this.token(); // c'est là que Spotify dit ce que ton accord permet
      if (this.droits && !this.droits.includes("user-follow-read")) return manque;
      const items = [];
      for (let apres = "", n = 0; n < 20; n++) {
        const r = ((await this.api("GET", `/me/following?type=artist&limit=50${apres ? "&after=" + encodeURIComponent(apres) : ""}`)) || {}).artists || {};
        for (const a of r.items || []) if (a && a.uri) items.push({ id: a.id, uri: a.uri, name: a.name || "", image: ((a.images || [])[1] || (a.images || [])[0] || {}).url || "" });
        apres = r.next && r.cursors && r.cursors.after;
        if (!apres) break;
      }
      items.sort((a, b) => a.name.localeCompare(b.name, "fr", { sensitivity: "base", numeric: true }));
      this.suivis = { at: Date.now(), items };
      return { ok: true, items };
    } catch (e) {
      if (e.status === 403) return this.droits ? { ok: false, msg: "Spotify ne donne pas cette liste à ton application.", items: [] } : manque;
      return { ok: false, msg: e.message, items: [] };
    }
  }
  // Lecteur à utiliser : celui qui joue, sinon l'appli Spotify de ce PC
  async device() {
    const d = (await this.api("GET", "/me/player/devices")).devices || [];
    const act = d.find((x) => x.is_active);
    if (act) return null;
    const pc = d.find((x) => x.type === "Computer") || d[0];
    if (!pc) throw new Error("Ouvre l'appli Spotify sur ce PC");
    return pc.id;
  }
  async cmd(action, arg) {
    if (action === "artistes") return this.artistes(!!arg);
    if (this.demo) {
      this.demoAvance();
      if (action === "next") { this.demoState.i++; this.demoState.ms = 0; this.demoState.playing = true; }
      if (action === "prev") { this.demoState.i = Math.max(0, this.demoState.i - 1); this.demoState.ms = 0; }
      if (action === "toggle") this.demoState.playing = !this.demoState.playing;
      if (action === "play" || action === "playlist") this.demoState.playing = true;
      if (action === "pause") this.demoState.playing = false;
      if (action === "volume") this.demoState.vol = Math.max(0, Math.min(100, Math.round(Number(arg) || 0)));
      return { ok: true };
    }
    try {
      const dev = ["next", "prev", "volume"].includes(action) ? null : await this.device();
      const q = dev ? `?device_id=${encodeURIComponent(dev)}` : "";
      if (action === "next") await this.api("POST", "/me/player/next");
      else if (action === "prev") await this.api("POST", "/me/player/previous");
      else if (action === "pause") await this.api("PUT", "/me/player/pause" + q);
      else if (action === "play") await this.api("PUT", "/me/player/play" + q);
      else if (action === "toggle") { const s = await this.state(); await this.api("PUT", (s.playing ? "/me/player/pause" : "/me/player/play") + q); }
      else if (action === "playlist") await this.api("PUT", "/me/player/play" + q, { context_uri: String(arg) });
      else if (action === "volume") await this.api("PUT", `/me/player/volume?volume_percent=${Math.max(0, Math.min(100, Math.round(Number(arg) || 0)))}`);
      else if (action === "shuffle") await this.api("PUT", `/me/player/shuffle?state=${arg ? "true" : "false"}`);
      return { ok: true };
    } catch (e) { return { ok: false, msg: e.message }; }
  }
  // « lance ma playlist flyby » : la playlist dont le nom ressemble le plus
  async playByName(name) {
    const l = await this.lists();
    if (!l.ok) return { ok: false, msg: l.msg };
    const n = norm(name);
    if (!n) return { ok: false, msg: "Nom de playlist vide" };
    let best = null, score = 0;
    for (const p of l.items) {
      const pn = norm(p.name);
      const s = pn === n ? 100 : pn.includes(n) || n.includes(pn) ? 80 - Math.abs(pn.length - n.length) : sim(pn, n) * 60;
      if (s > score) { score = s; best = p; }
    }
    if (!best || score < 30) return { ok: false, msg: `Aucune playlist ne ressemble à « ${name} »` };
    const r = await this.cmd("playlist", best.uri);
    return r.ok ? { ok: true, name: best.name } : r;
  }
  stop() { this.repos(); this.stopServer(); }
}

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
// Ressemblance simple : paires de lettres communes
function sim(a, b) {
  const pairs = (s) => { const r = []; for (let i = 0; i < s.length - 1; i++) r.push(s.slice(i, i + 2)); return r; };
  const A = pairs(a.replace(/ /g, "")), B = pairs(b.replace(/ /g, ""));
  if (!A.length || !B.length) return 0;
  let hit = 0; const bb = [...B];
  for (const p of A) { const i = bb.indexOf(p); if (i >= 0) { hit++; bb.splice(i, 1); } }
  return (2 * hit) / (A.length + B.length);
}
const DEMO_MS = 45000;
const DEMO_TRACKS = [{ n: "Morceau de démonstration", a: "Artiste démo" }, { n: "Croisière quantique", a: "Démo" }, { n: "Approche finale", a: "Démo" }];
const DEMO_LISTS = [["Flyby", 42], ["Minage chill", 88], ["Combat", 35], ["Nuit sur Orison", 51], ["Synthwave", 120], ["Lo-fi pilote", 64]].map(([n, c], i) => ({ id: "d" + i, uri: "demo:" + i, name: n, image: "", count: c }));
const DEMO_ARTISTES = ["Artiste démo", "Les Quantiques", "Orison Quartet", "Station Nord", "Vent solaire"].map((n, i) => ({ id: "a" + i, uri: "demo:artiste:" + i, name: n, image: "" }));

module.exports = { Spotify, REDIRECT, norm };
