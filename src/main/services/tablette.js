// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Helm sur une tablette : un petit serveur web sur ce PC, pour le réseau de la maison seulement.
// Coupé d'origine (Réglages › Tablette et téléphone). La tablette affiche la même interface que la dalle, dans son navigateur.
//
// Licence du jeu : la télémétrie ne va que vers les appareils du joueur, sur son réseau, une fois qu'il les a
// autorisés lui-même avec un code. Un appui sur la tablette = une commande, comme sur la dalle.
//
// Ce qui protège l'accès :
//  - il n'écoute que sur une adresse privée, et refuse un appareil qui n'en a pas une ;
//  - un appareil s'ajoute avec un code à usage unique, valable cinq minutes, demandé sur le PC ;
//  - il reçoit alors un jeton au hasard ; le PC n'en garde que l'empreinte, chiffrée par Windows ;
//  - la liste des demandes possibles est fermée (APPELS) : ni secrets, ni fichiers, ni réglages de sécurité, ni arrêt.
// La liaison n'est pas chiffrée (http) : elle est faite pour un réseau à soi, pas pour un Wi-Fi public.
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");
const { EventEmitter } = require("events");
const { touches } = require("./keys");

const { copie } = require("../langue"); // en anglais, chaque fichier a sa copie
const RACINE = path.join(__dirname, "..", "..", "..");
const WEB = path.join(RACINE, "src", "ui", "web");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".wasm": "application/wasm", ".glb": "model/gltf-binary" };
const TEXTE = /^(text|application\/json|image\/svg)/;

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // sans 0, O, 1, I ni L : le code se tape aussi à la main
const CODE_MS = 5 * 60e3, ESSAIS = 8, MAX_APPAREILS = 8;
const RETARD_MS = 1500; // une commande plus vieille ne part pas : le Wi-Fi a hoqueté, la situation a changé
const AN = 365 * 24 * 3600;

// Le type d'appareil, dit par sa page d'entrée ; son système et son navigateur, lus dans ce qu'il annonce à chaque page
const GENRES = { ipad: "iPad", iphone: "iPhone", tablette: "Tablette Android", telephone: "Téléphone Android", pc: "PC Windows", mac: "Mac", autre: "Appareil" };
const TELEPHONES = new Set(["iphone", "telephone"]);
const NAVIGATEURS = [["Samsung Internet", /SamsungBrowser\/([\d.]+)/], ["Edge", /(?:Edg|EdgA|EdgiOS)\/([\d.]+)/], ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/], ["Opera", /OPR\/([\d.]+)/], ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/], ["Safari", /Version\/([\d.]+)[^(]* Safari/]];
function systeme(ua, genre) {
  const u = String(ua || ""), v = (re) => (re.exec(u) || [])[1] || "", court = (x) => x.replace(/_/g, ".").split(".").slice(0, 2).join(".").replace(/\.0$/, "");
  const [nav, nv] = NAVIGATEURS.map(([n, re]) => [n, v(re)]).find(([, x]) => x) || ["", ""];
  // Safari porte le numéro d'iOS ; un iPad se présente comme un Mac, seul Safari dit alors sa version
  if (genre === "ipad" || genre === "iphone") { const n = court(nav === "Safari" ? nv : v(/ OS (\d+[_.]\d+)/)); return { marque: "Apple", os: (genre === "ipad" ? "iPadOS" : "iOS") + (n ? " " + n : ""), nav, su: !!n }; }
  // Chrome dit « Android 10; K » pour tout le monde : ce n'est pas la vraie version, on ne l'affiche pas
  const a = /Android 10; K\)/.test(u) ? "" : court(v(/Android ([\d.]+)/));
  if (genre === "tablette" || genre === "telephone") return { marque: "Android", os: a ? "Android " + a : "", nav: nav && `${nav} ${nv.split(".")[0]}`, su: !!nav };
  return { marque: "", os: genre === "pc" ? "Windows" : genre === "mac" ? "macOS" : "", nav: nav && `${nav} ${nv.split(".")[0]}`, su: !!nav };
}

const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");
const egal = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// ---------------------------------------------------------------------------- réseau
const octets = (ip) => { const m = /^(?:::ffff:)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ip || "")); return m ? m.slice(1).map(Number) : null; };
// Adresse de réseau privé (maison), ou ce PC lui-même
function privee(ip) {
  const o = octets(ip);
  return !!o && (o[0] === 10 || o[0] === 127 || (o[0] === 192 && o[1] === 168) || (o[0] === 172 && o[1] >= 16 && o[1] <= 31));
}
// Adresses de ce PC, les cartes réelles d'abord (celles des machines virtuelles et des VPN ne mènent pas à la tablette)
const VIRTUELLE = /vEthernet|virtual|vmware|hyper-v|wsl|loopback|tailscale|zerotier|vpn|tap|tun|wintun|wireguard|bluetooth|docker/i;
function adresses() {
  const l = [];
  for (const [nom, cartes] of Object.entries(os.networkInterfaces())) for (const c of cartes || []) {
    if ((c.family === "IPv4" || c.family === 4) && !c.internal && privee(c.address)) l.push({ nom, ip: c.address, virtuelle: VIRTUELLE.test(nom) });
  }
  return l.sort((a, b) => a.virtuelle - b.virtuelle);
}

// ---------------------------------------------------------------------------- ce qu'un appareil peut demander
const texte = (max, motif = null) => (v) => typeof v === "string" && v.length <= max && (!motif || motif.test(v));
const nombre = (a, b) => (v) => typeof v === "number" && v >= a && v <= b;
const liste = (n, max) => (v) => Array.isArray(v) && v.length <= n && v.every((x) => typeof x === "string" && x.length <= max);

// Affichage : lecture seule, ou ce que la dalle permet déjà sans risque
const LECTURES = ["telemetry:state", "telemetry:refreshActions", "keys:brakeState", "perf:snapshot", "pc:hwinfo", "dev:last", "dev:check", "mix:list", "bp:list", "bp:detail", "bp:recette", "rep:etat", "prix:status", "prix:pretes", "prix:cherche", "prix:partout", "prix:noms", "prix:ressources", "prix:vaisseau", "prix:trajet", "prix:places", "journal:etat", "journal:regle", "donnees:lit", "donnees:etat",
  "spotify:info", "spotify:state", "spotify:lists", "spotify:installed", "discord:get", "discord:guilds", "discord:channels", "refinery:all", "refinery:put", "refinery:del", "scan:active", "scan:readText",
  "stock:info", "stock:all", "stock:historique", "stock:lot", "stock:update", "stock:remove", "stock:inventaire", "stock:transfert", "stock:reserve", "stock:unreserve", "stock:validate", "stock:images",
  "fy:model", "hangar:etat", "hangar:tout", "hangar:modele", "hangar:emplacements", "hangar:pieces", "hangar:chiffres", "hangar:boutiques", "hangar:modeles", "hangar:bilan", "hangar:acheter", "hangar:payer", "hangar:retirer", "hangar:refuser", "session:liste", "session:vols"];
// Commandes : un appui sur la tablette. Refusées si elles arrivent en retard
const COMMANDES = ["telemetry:trigger", "keys:combo", "keys:chat", "keys:console", "keys:brake", "discord:toggle", "discord:golive", "discord:join", "spotify:cmd", "mix:set", "mix:mute", "mix:mic", "mix:micMute", "ht:center"];
const APPELS = new Set(["app:info", "settings:get", "settings:set", ...LECTURES, ...COMMANDES]);
const COMMANDE = new Set(COMMANDES);

// Réglages modifiables depuis la tablette : ceux que ses écrans changent d'eux-mêmes. Le reste se règle sur le PC
const part = nombre(0, 1);
const REGLABLES = { "mixer.hidden": liste(60, 80), "social.favorites": liste(30, 80), "social.quick": liste(30, 200), "stock.unit": (v) => ["both", "scu", "cscu"].includes(v), "hud.approche": (v) => typeof v === "boolean", "voice.volume": part, "voice.radioVol": part, "voice.beepVol": part };
// Réglages montrés à la tablette (jamais les secrets, les identifiants, ni les chemins de ce PC)
const VUS = ["version", "nav", "power", "shields", "holo", "missiles", "combat", "mining", "notif", "flight", "fuel", "takeoff", "alerts", "notify", "pcAlerts", "foot", "stock", "mixer", "social", "modules", "fleetyards", "user", "hud"];
// Touches du clavier : seulement celles réglées dans Helm pour ses boutons, et la musique
const TOUCHES_DE = ["power", "shields", "missiles", "combat", "mining", "notif", "foot", "flight"];
const MUSIQUE = ["media_play", "media_next", "media_prev", "media_stop"];

// Mémoire partagée avec le PC (tes équipements, tes plans…). Le reste (onglet ouvert, tri…) est propre à chaque écran
const PARTAGE = new Set(["bord.acts", "power.sel", "power.ships", "power.lv", "wpn.groups", "autoland.sans", "ops.targets", "minage.fits", "minage.on", "minage.ship", "minuteurs", "minuteur.durees", "hangar.equip", "hangar.depart", "bp.own", "bp.hunt", "bp.got", "bp.avant", "bp.notes", "bp.plan", "bp.reuni", "bp.qual", "rep", "rep.m", "courses", "courses.pris", "chat.cur", "chat.want"]);

// Événements envoyés. Les images du jeu et les mesures du PC sautent un tour si la tablette ne suit pas
const EVENEMENTS = new Set(["telemetry:frame", "telemetry:status", "telemetry:actions", "settings:changed", "keys:brake", "perf:sample", "gamelog:note", "spotify:status", "dev:result", "discord:voice", "stock:changed", "scan:reading", "scan:rock", "mem:autre", "refinery:autre", "journal:change", "journal:achat", "rep:mission", "donnees:change"]);
const PASSAGER = new Set(["telemetry:frame", "perf:sample"]);

class Tablette extends EventEmitter {
  // appelle(canal, args) : le même service que pour la page du PC. hote : essais seulement (127.0.0.1)
  constructor({ settings, appelle, memoire, ecritMemoire, fichier, etatInitial, version, hote = null }) {
    super();
    Object.assign(this, { settings, appelle, memoire, ecritMemoire, fichier, etatInitial, version, hote });
    this.serveur = null; this.ip = ""; this.port = 0; this.erreur = "";
    this.clients = new Set(); this.numero = 0;
    this.vus = new WeakMap(); // appareil → numéros des dernières demandes, avec leur réponse
    this.code = null;
    this.appareils = this.lisAppareils();
    this.lance = crypto.randomBytes(6).toString("hex"); // change à chaque lancement : la tablette recharge sa page
    this.gz = new Map(); // fichiers déjà compressés
  }

  // -------------------------------------------------------------------------- appareils autorisés
  lisAppareils() { try { const l = JSON.parse(this.settings.secret("tablettes") || "[]"); return Array.isArray(l) ? l.filter((a) => a && a.id && /^[0-9a-f]{64}$/.test(a.h)).map((a) => ({ ...a, genre: GENRES[a.genre] ? a.genre : (Object.entries(GENRES).find(([, n]) => String(a.nom).startsWith(n)) || ["autre"])[0] })) : []; } catch { return []; } }
  gardeAppareils() { this.settings.setSecret("tablettes", this.appareils.length ? JSON.stringify(this.appareils) : "", false); }
  enLigne(id) { return [...this.clients].filter((c) => c.app.id === id); }

  // Ce que la page du PC a le droit de savoir : jamais un jeton, ni son empreinte
  etat() {
    const c = this.code && this.code.fin > Date.now() ? this.code : null;
    return {
      on: this.settings.get("tablette.on") === true, actif: !!this.serveur, erreur: this.erreur, ip: this.ip, port: this.port, url: this.serveur ? this.adresse() : "",
      adresses: this.hote ? [{ nom: "Essai", ip: this.hote }] : adresses(), code: c ? { texte: c.texte, fin: c.fin } : null,
      appareils: this.appareils.map((a) => { const l = this.enLigne(a.id); const c = l[l.length - 1], s = a.sys || {}; return { id: a.id, nom: a.nom, genre: a.genre, marque: s.marque || "", os: s.os || "", nav: s.nav || "", cree: a.cree, vu: a.vu, enLigne: !!c, ms: c ? c.ms : null, sens: c ? c.sens : "" }; }),
    };
  }
  annonce() { this.emit("etat", this.etat()); }
  adresse() { return `http://${this.ip}:${this.port}`; }

  // Un code à usage unique : il part avec le premier appareil, ou au bout de cinq minutes
  nouveauCode() {
    if (!this.serveur) return { ok: false, msg: this.erreur || "Le partage est coupé" };
    if (this.appareils.length >= MAX_APPAREILS) return { ok: false, msg: `${MAX_APPAREILS} appareils au plus : retires-en un d'abord` };
    let t = "";
    while (t.length < 8) t += ALPHABET[crypto.randomInt(ALPHABET.length)];
    this.code = { texte: `${t.slice(0, 4)}-${t.slice(4)}`, h: sha(t), fin: Date.now() + CODE_MS, rates: 0 };
    this.annonce();
    return { ok: true, code: this.code.texte, fin: this.code.fin, url: `${this.adresse()}/#${t}` };
  }
  annuleCode() { this.code = null; this.annonce(); return { ok: true }; }
  retire(id) {
    const a = this.appareils.find((x) => x.id === id);
    if (!a) return { ok: false, msg: "Appareil inconnu" };
    this.appareils = this.appareils.filter((x) => x !== a);
    this.gardeAppareils();
    for (const c of this.enLigne(id)) this.coupe(c);
    console.log(`[tablette] appareil retiré : ${a.nom}`);
    this.annonce();
    return { ok: true };
  }

  // -------------------------------------------------------------------------- marche et arrêt
  choisit() {
    if (this.hote) return this.hote;
    const l = adresses(), v = this.settings.get("tablette.adresse");
    return (l.find((a) => a.ip === v) || l[0] || {}).ip || "";
  }
  // Suit le réglage : à rappeler quand il change
  applique() {
    const on = this.settings.get("tablette.on") === true && this.settings.get("modules.tablette") !== false;
    clearInterval(this.veille); this.veille = null;
    if (!on) { this.ferme(); this.erreur = ""; this.annonce(); return; }
    this.ouvre();
    // Le PC a changé d'adresse (box redémarrée, autre réseau) : Helm la suit
    this.veille = setInterval(() => { const ip = this.choisit(); if (ip !== this.ip || (!this.serveur && ip)) this.ouvre(); }, 20e3);
  }
  ouvre() {
    this.ferme();
    const ip = this.ip = this.choisit(), port = this.port = Number(this.settings.get("tablette.port")) || 2960;
    if (!ip) { this.erreur = "Ce PC n'a pas d'adresse sur un réseau privé"; this.annonce(); return; }
    const s = this.serveur = http.createServer((q, r) => this.traite(q, r).catch((e) => { console.warn("[tablette]", e.message); if (!r.headersSent) this.dit(r, 500, { ok: false, msg: "Erreur" }); else r.destroy(); }));
    s.keepAliveTimeout = 75e3; s.headersTimeout = 80e3; s.requestTimeout = 60e3; // la liaison reste ouverte entre deux appuis
    s.on("connection", (k) => { if (!privee(k.remoteAddress)) return k.destroy(); k.setNoDelay(true); });
    s.on("error", (e) => {
      if (this.serveur !== s) return;
      this.serveur = null;
      this.erreur = e.code === "EADDRINUSE" ? `Le port ${port} est déjà pris par un autre programme : change-le juste en dessous` : e.code === "EACCES" ? `Windows refuse le port ${port} : essaie-en un autre` : e.message;
      console.warn("[tablette]", this.erreur);
      this.annonce();
    });
    s.listen(port, ip, () => { if (this.serveur !== s) return; this.erreur = ""; console.log(`[tablette] à l'écoute sur ${ip}:${port}, ${this.appareils.length} appareil(s) autorisé(s)`); this.annonce(); });
    this.coeur = setInterval(() => { for (const c of this.clients) this.ecris(c, { c: "helm:bat", d: Date.now() }); }, 2000);
  }
  ferme() {
    clearInterval(this.coeur); this.code = null;
    for (const c of [...this.clients]) this.coupe(c);
    const s = this.serveur; this.serveur = null;
    if (s) { s.close(); s.closeAllConnections(); }
  }
  stop() { clearInterval(this.veille); this.ferme(); }

  // -------------------------------------------------------------------------- envoi vers les tablettes
  coupe(c) { this.clients.delete(c); this.emit("parti", c.cle); c.res.end(); if (c.res.socket) c.res.socket.destroy(); }
  ecris(c, o) { this.pousse(c, this.trame(o)); }
  // Une ligne « data » par événement ; les adresses internes de Helm deviennent celles de ce serveur
  trame(o) { return `data:${JSON.stringify(o).replace(/"helm:\/\//g, '"/helm/')}\n\n`; }
  pousse(c, t) {
    if (c.res.writableLength > 4e6) return this.coupe(c); // elle ne lit plus rien : elle se reconnectera
    if (!c.res.write(t) && !c.lent) { c.lent = true; c.res.once("drain", () => { c.lent = false; }); }
  }
  evenement(canal, d, sauf = null) {
    if (!this.clients.size || !EVENEMENTS.has(canal)) return;
    const t = this.trame({ c: canal, d: canal === "settings:changed" ? this.reglages() : d });
    for (const c of [...this.clients]) if (c.cle !== sauf && !(c.lent && PASSAGER.has(canal))) this.pousse(c, t);
  }
  // Réglages vus de la tablette : elle ne parle pas et n'écoute pas (Iris reste sur le PC)
  reglages() {
    const s = this.settings.public(), o = Object.fromEntries(VUS.map((k) => [k, s[k]]));
    return { ...o, secrets: {}, display: { theme: s.display.theme, themeShip: s.display.themeShip, scale: "1", boot: false },
      voice: { mode: "off", volume: s.voice.volume, radioVol: s.voice.radioVol, beepVol: s.voice.beepVol, approachBeep: false, approachCallouts: false, gearCallout: false }, assistant: { enabled: false, name: s.assistant.name },
      radio: { enabled: false }, spotify: { autoLaunch: false }, discord: { goLiveKey: s.discord.goLiveKey ? "oui" : "" }, atc: { systems: {} } };
  }
  partagee() { const m = this.memoire() || {}; return Object.fromEntries(Object.entries(m).filter(([k]) => PARTAGE.has(k))); }
  static estPartagee(k) { return PARTAGE.has(k); }

  // -------------------------------------------------------------------------- demandes reçues
  entetes(r, plus = {}) {
    const h = { "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Cross-Origin-Resource-Policy": "same-origin", "Permissions-Policy": "camera=(), microphone=(), geolocation=()", ...plus };
    for (const [k, v] of Object.entries(h)) r.setHeader(k, v);
  }
  dit(r, code, o, plus = {}) { this.entetes(r, { "Content-Type": TYPES[".json"], "Cache-Control": "no-store", ...plus }); r.statusCode = code; r.end(typeof o === "string" ? o : JSON.stringify(o).replace(/"helm:\/\//g, '"/helm/')); }
  appareilDe(q) {
    const m = /(?:^|;\s*)helm=([A-Za-z0-9_-]{43})(?:;|$)/.exec(q.headers.cookie || "");
    if (!m) return null;
    const h = sha(m[1]);
    return this.appareils.find((a) => egal(a.h, h)) || null;
  }
  corps(q, max) {
    return new Promise((ok, non) => {
      const l = []; let n = 0;
      q.on("data", (b) => { n += b.length; if (n > max) { non(new Error("demande trop longue")); q.destroy(); } else l.push(b); });
      q.on("end", () => { try { ok(JSON.parse(Buffer.concat(l).toString("utf8") || "{}")); } catch { non(new Error("demande illisible")); } });
      q.on("error", non);
    });
  }

  async traite(q, r) {
    const hote = String(q.headers.host || "");
    // Le nom demandé doit être l'adresse de ce PC : une page d'Internet ne peut pas se faire passer pour lui
    if (hote !== `${this.ip}:${this.port}`) return this.dit(r, 421, { ok: false });
    const chemin = decodeURIComponent(q.url.split("?")[0]);
    if (q.method === "POST") {
      // Seulement les pages servies ici
      if (q.headers.origin !== `http://${hote}` || !/^application\/json\b/.test(q.headers["content-type"] || "")) return this.dit(r, 403, { ok: false });
      if (chemin === "/entree") return this.entree(q, r);
      const app = this.appareilDe(q);
      if (!app) return this.dit(r, 401, { ok: false, msg: "Appareil non autorisé" });
      if (chemin === "/appel") return this.appel(q, r, app);
      if (chemin === "/ping") return this.ping(await this.corps(q, 200), r, app);
      if (chemin === "/oubli") { this.retire(app.id); return this.dit(r, 200, { ok: true }, { "Set-Cookie": "helm=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict" }); }
      return this.dit(r, 404, { ok: false });
    }
    if (q.method !== "GET") return this.dit(r, 405, { ok: false });
    // Page d'entrée, son script, l'icône : les seules choses données à un appareil inconnu
    const app = this.appareilDe(q);
    if (chemin === "/") return app ? this.renvoie(r, "/src/ui/index.html") : this.fichierWeb(r, "entree.html", "no-store");
    if (chemin === "/manifest.json" && (app ? TELEPHONES.has(app.genre) : /iPhone|Android.*Mobile/.test(q.headers["user-agent"] || ""))) { this.entetes(r, { "Content-Type": TYPES[".json"], "Cache-Control": "no-cache" }); return r.end(fs.readFileSync(path.join(WEB, "manifest.json"), "utf8").replace('"landscape"', '"any"')); } // un téléphone se tient comme on veut
    if (chemin === "/entree.js" || chemin === "/entree.css" || chemin === "/manifest.json") return this.fichierWeb(r, chemin.slice(1), "no-cache");
    if (chemin === "/icone.png") return this.sert(q, r, path.join(RACINE, "build", "icon.png"));
    if (chemin === "/favicon.ico") return this.dit(r, 404, "");
    if (!app) return chemin === "/src/ui/index.html" ? this.renvoie(r, "/") : this.dit(r, 401, { ok: false });
    if (chemin === "/qui") return this.dit(r, 200, { ok: true, nom: app.nom });
    if (chemin === "/flux") return this.flux(q, r, app);
    if (chemin === "/pont.js") return this.pont(r, app);
    if (chemin === "/src/ui/index.html") return this.page(r, app);
    // L'aide : une page seule et ses images, rien d'autre
    const aide = /^\/aide\/(index\.html|images\/[\w-]+\.webp)$/.exec(chemin);
    if (aide) { this.entetes(r, { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" }); return this.sert(q, r, copie(path.join(RACINE, "src", "aide", aide[1]))); }
    let m = /^\/helm\/(models|vues|draco|stock-img)\/([^/]+)$/.exec(chemin);
    if (m) return this.sert(q, r, await this.fichier(m[1], path.basename(m[2])).catch(() => null), "max-age=86400");
    return this.sert(q, r, copie(this.interface_(chemin)));
  }
  // L'appareil dit son délai, et dans quel sens il est tenu
  ping(b, r, app) {
    const c = this.enLigne(app.id).pop();
    if (c && Number.isFinite(b.ms)) c.ms = Math.max(0, Math.min(9999, Math.round(b.ms)));
    if (c && ["couche", "debout"].includes(b.sens) && c.sens !== b.sens) { c.sens = b.sens; this.annonce(); }
    return this.dit(r, 200, { t: Date.now() });
  }
  renvoie(r, ou) { this.entetes(r, { Location: ou, "Cache-Control": "no-store" }); r.statusCode = 302; r.end(); }

  // Fichiers de l'interface : src/ui (sans les bibliothèques du suivi de la tête), three.js et les polices
  interface_(chemin) {
    const p = path.posix.normalize(chemin);
    if (/[\\:\0]/.test(p) || !(/^\/src\/ui\/(?!vendor\/|web\/)/.test(p) || /^\/node_modules\/(three|@fontsource)\//.test(p)) || !TYPES[path.extname(p)]) return null;
    const f = path.join(RACINE, p);
    return f.startsWith(RACINE + path.sep) ? f : null;
  }
  fichierWeb(r, nom, cache) {
    const csp = "default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self'; manifest-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
    this.entetes(r, { "Content-Type": TYPES[path.extname(nom)], "Cache-Control": cache, "Content-Security-Policy": csp });
    r.end(fs.readFileSync(copie(path.join(WEB, nom))));
  }
  async sert(q, r, f, cache = "no-cache") {
    let s = null;
    try { s = f && await fs.promises.stat(f); } catch {}
    if (!s || !s.isFile()) return this.dit(r, 404, { ok: false });
    const type = TYPES[path.extname(f)] || "application/octet-stream", tag = `"${s.mtimeMs.toString(36)}-${s.size.toString(36)}"`;
    this.entetes(r, { "Content-Type": type, "Cache-Control": cache, ETag: tag });
    if (q.headers["if-none-match"] === tag) { r.statusCode = 304; return r.end(); }
    if (TEXTE.test(type) && s.size > 1024 && /\bgzip\b/.test(q.headers["accept-encoding"] || "")) {
      let g = this.gz.get(f);
      if (!g || g.tag !== tag) { g = { tag, b: await new Promise((ok, non) => fs.readFile(f, (e, b) => (e ? non(e) : zlib.gzip(b, { level: 6 }, (e2, z) => (e2 ? non(e2) : ok(z)))))) }; this.gz.set(f, g); }
      this.entetes(r, { "Content-Encoding": "gzip", "Content-Length": g.b.length, Vary: "Accept-Encoding" });
      return r.end(g.b);
    }
    r.setHeader("Content-Length", s.size);
    fs.createReadStream(f).on("error", () => r.destroy()).pipe(r);
  }
  // La page de Helm, avec le pont de la tablette avant son code. Un téléphone a son interface à lui (src/ui/tel.js)
  page(r, app) {
    const tel = TELEPHONES.has(app.genre);
    let h = fs.readFileSync(copie(path.join(RACINE, "src", "ui", "index.html")), "utf8")
      .replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black">\n<meta name="theme-color" content="#06090e">\n<link rel="apple-touch-icon" href="/icone.png">\n<link rel="icon" href="/icone.png">\n<link rel="manifest" href="/manifest.json">')
      .replace("</head>", '<link rel="stylesheet" href="styles/web.css">\n</head>')
      .replace('<script type="module" src="app.js">', '<script src="/pont.js"></script>\n<script type="module" src="app.js">');
    if (tel) h = h.replace(/<link rel="stylesheet" href="styles\/(shell|bord|demarrage)\.css">\s*/g, "").replace("styles/web.css", "styles/tel.css").replace('src="app.js"', 'src="tel.js"').replace(/<nav id="rail">[\s\S]*?(?=<div id="layer">)/, '<div id="tel"></div>\n');
    this.entetes(r, { "Content-Type": TYPES[".html"], "Cache-Control": "no-store", "Content-Security-Policy": "frame-ancestors 'none'; form-action 'none'; base-uri 'none'" });
    r.end(h);
  }
  // Le pont : preload.js tel quel (même liste de services que sur le PC), avec le réseau à la place d'Electron
  pont(r, app) {
    const donnees = { nom: app.nom, genre: app.genre, sys: app.sys || {}, version: this.version, lance: this.lance, t: Date.now(), appels: [...APPELS], commandes: COMMANDES, partage: [...PARTAGE], mem: this.partagee() };
    const pre = fs.readFileSync(copie(path.join(RACINE, "src", "preload.js")), "utf8"), web = fs.readFileSync(copie(path.join(WEB, "pont.js")), "utf8");
    this.entetes(r, { "Content-Type": TYPES[".js"], "Cache-Control": "no-store" });
    r.end(web.replace("/*DONNEES*/ null", () => JSON.stringify(donnees)).replace("/*PRELOAD*/", () => pre));
  }

  // Un appareil inconnu présente le code affiché sur le PC
  async entree(q, r) {
    const b = await this.corps(q, 1000), c = this.code, t = String(b.code || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (!c || c.fin < Date.now()) { this.code = null; return this.dit(r, 403, { ok: false, msg: "Ce code n'est plus valable. Demandes-en un autre sur le PC : Réglages, Tablette et téléphone." }); }
    if (!egal(sha(t), c.h)) {
      c.rates++;
      console.warn(`[tablette] code refusé (essai ${c.rates} sur ${ESSAIS})`);
      if (c.rates >= ESSAIS) this.annuleCode();
      await new Promise((ok) => setTimeout(ok, 400));
      return this.dit(r, 403, { ok: false, msg: c.rates >= ESSAIS ? "Trop d'essais : demande un nouveau code sur le PC." : "Ce n'est pas le bon code." });
    }
    this.code = null; // un seul appareil par code
    const jeton = crypto.randomBytes(32).toString("base64url"), nom = String(b.nom || "").replace(/[^\p{L}\p{N} .'()-]/gu, "").trim().slice(0, 24) || "Appareil";
    const memes = this.appareils.filter((a) => a.nom.replace(/ \d+$/, "") === nom).length;
    const genre = Object.hasOwn(GENRES, String(b.genre)) ? b.genre : "autre";
    const a = { id: crypto.randomBytes(5).toString("hex"), genre, sys: systeme(q.headers["user-agent"], genre), nom: memes ? `${nom} ${memes + 1}` : nom, h: sha(jeton), cree: Date.now(), vu: Date.now() };
    this.appareils.push(a);
    this.gardeAppareils();
    console.log(`[tablette] appareil ajouté : ${a.nom}`);
    this.emit("ajoute", a.nom);
    this.annonce();
    return this.dit(r, 200, { ok: true, nom: a.nom }, { "Set-Cookie": `helm=${jeton}; Path=/; Max-Age=${AN}; HttpOnly; SameSite=Strict` });
  }

  // Le fil des événements (Server-Sent Events) : une connexion qui reste ouverte, le navigateur la reprend seul
  flux(q, r, app) {
    this.entetes(r, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store, no-transform" });
    r.flushHeaders();
    const c = { cle: `web${++this.numero}`, res: r, app, lent: false, ms: null, sens: "" };
    this.clients.add(c);
    r.on("error", () => {});
    q.on("close", () => { if (this.clients.delete(c)) { this.emit("parti", c.cle); this.annonce(); } });
    this.pousse(c, "retry:1200\n\n");
    this.ecris(c, { c: "helm:bonjour", d: { t: Date.now(), lance: this.lance, cle: c.cle, mem: this.partagee() } });
    for (const [canal, d] of this.etatInitial()) if (d != null) this.ecris(c, { c: canal, d });
    this.ecris(c, { c: "settings:changed", d: this.reglages() });
    const sys = systeme(q.headers["user-agent"], app.genre); // mis à jour depuis la dernière fois ?
    if (sys.su && JSON.stringify(sys) !== JSON.stringify(app.sys)) { app.sys = sys; app.vu = 0; }
    if (Date.now() - (app.vu || 0) > 60e3) { app.vu = Date.now(); this.gardeAppareils(); }
    this.annonce();
  }

  // Une demande de la page : même service que sur le PC, si elle est dans la liste
  async appel(q, r, app) {
    const b = await this.corps(q, 300e3), canal = String(b.c || ""), a = Array.isArray(b.a) ? b.a.slice(0, 6) : [];
    const cle = [...this.clients].some((c) => c.cle === b.cle && c.app === app) ? b.cle : null;
    const t0 = app.t0 || 0, ici = Date.now(); // au plus 40 demandes par seconde et par appareil
    if (ici - t0 > 1000) { app.t0 = ici; app.n = 0; }
    if (++app.n > 40) return this.dit(r, 429, { ok: false, msg: "Trop de demandes à la fois" });
    if (canal === "mem:set") {
      const [k, v = null] = a;
      if (!PARTAGE.has(k)) return this.dit(r, 200, { ok: false });
      this.ecritMemoire(k, v, cle);
      return this.dit(r, 200, { ok: true });
    }
    if (canal === "app:logErreur") {
      if ((app.erreurs = (app.erreurs || 0) + 1) <= 30) console.error(`[page tablette] ${String(a[0] || "").slice(0, 3000)}`);
      return this.dit(r, 200, { ok: true });
    }
    if (!APPELS.has(canal)) return this.dit(r, 200, { ok: false, msg: "À faire sur le PC" });
    // Le Wi-Fi peut livrer deux fois la même demande : la deuxième reçoit la réponse de la première, rien ne repart
    const no = typeof b.no === "string" && b.no.length <= 24 ? b.no : "";
    if (!no) return this.dit(r, 200, await this.repond(canal, a, b.t, cle));
    let vus = this.vus.get(app);
    if (!vus) this.vus.set(app, (vus = new Map()));
    if (!vus.has(no)) { vus.set(no, this.repond(canal, a, b.t, cle)); if (vus.size > 80) vus.delete(vus.keys().next().value); }
    return this.dit(r, 200, await vus.get(no));
  }
  async repond(canal, a, t, cle) {
    const non = this.refuse(canal, a, t);
    if (non) return { ok: false, status: "ERROR", message: non, msg: non };
    if (canal === "settings:get") return this.reglages();
    if (canal === "app:info") { const i = await this.appelle(canal, []); return { version: i.version, demo: i.demo, packaged: i.packaged, simWindow: false }; }
    const v = await this.appelle(canal, a, cle);
    return canal === "settings:set" ? this.reglages() : v === undefined ? null : v;
  }
  // Pourquoi une demande ne part pas (ou rien, si elle est bonne)
  refuse(canal, a, t) {
    if (COMMANDE.has(canal) && !(Math.abs(Date.now() - Number(t)) < RETARD_MS)) return "liaison trop lente, rien n'est parti";
    if (canal === "telemetry:trigger" && !(texte(80, /^[\w.-]+$/)(a[0]) && (a[1] == null || nombre(0, 5000)(a[1])))) return "action refusée";
    if (canal === "keys:combo" && !this.toucheConnue(a[0])) return "touche non réglée dans Helm";
    if (canal === "settings:set" && !(REGLABLES[a[0]] && REGLABLES[a[0]](a[1]))) return "ce réglage se change sur le PC";
    if (canal === "scan:readText" && !["refinery", "rock", "scan"].includes(a[0])) return "lecture refusée";
    if (canal === "discord:toggle" && a.length > 2) return "demande refusée";
    return "";
  }
  toucheConnue(combo) {
    const c = touches(combo).join("+");
    if (!c) return false;
    if (MUSIQUE.includes(c)) return true;
    return TOUCHES_DE.some((g) => Object.values(this.settings.get(g) || {}).some((v) => typeof v === "string" && v && touches(v).join("+") === c));
  }
}

module.exports = { Tablette, adresses, privee, systeme, APPELS, COMMANDES, PARTAGE };
