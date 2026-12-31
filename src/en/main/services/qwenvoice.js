// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Voix de Helm : une seule voix de synthèse pour tout (Iris, tours de contrôle, stations) : Qwen3-TTS 0.6B
// (Alibaba Qwen, licence Apache 2.0), sur la carte graphique de ce PC. Aucun texte ne sort du PC.
// Les voix sont de courts échantillons fournis avec Helm (src/main/voix), créés une fois à partir de
// descriptions en mots : aucune voix de personne réelle n'est copiée.
//
// Le moteur (Python et PyTorch) et le modèle se téléchargent une seule fois, depuis leurs sources
// officielles, quand tu appuies sur « Installer » (Réglages › Iris › Voix), dans %APPDATA%\helm-panel\voix-ia.
//
// Une phrase demande environ une demi-seconde (voix/vite.py), davantage quand le jeu occupe la carte graphique ;
// plusieurs phrases fabriquées ensemble ne prennent guère plus de temps qu'une seule. Tout ce qui peut l'être est donc préparé d'avance et gardé
// en cache (phrases fixes, tour de contrôle de ta destination pendant le saut quantique, réponses
// possibles à une question d'Iris). Les phrases que tout le monde entend viennent même toutes faites, dans un pack à télécharger
// (phrases.js) : elles passent avant tout le reste. Une longue réplique est fabriquée phrase par phrase, en même temps,
// puis jouée d'une traite. Le modèle quitte la carte graphique après 5 minutes sans phrase (jamais pendant le jeu si la
// carte a 16 Go ou plus).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");
const { EventEmitter } = require("events");
const { download } = require("./download");
const { lignesJson, deballe } = require("./outils");
const { pronounce } = require("./pronounce"), langue = require("../langue"), { EN } = langue;

const HERE = path.join(__dirname, "..", "voix");
const SERVER = path.join(HERE, "qwen-serveur.py");
const VOICES = JSON.parse(fs.readFileSync(path.join(HERE, "voix.json"), "utf8"));
// Prises jouées d'Iris : des onomatopées choisies à l'oreille, une par une. Livrées toutes faites, car la voix ne redonne
// pas deux fois la même. { "texte exact": ["fichier.ogg", …] } ; s'il y en a plusieurs, elles alternent.
const JOUEES_DIR = path.join(HERE, "jouees");
const JOUEES = (() => { try { return JSON.parse(fs.readFileSync(path.join(JOUEES_DIR, "jouees.json"), "utf8")); } catch { return {}; } })();
const TAG = "qwen3-tts-0.6b|1"; // à changer si le rendu change : le cache repart de zéro
// Moteur déchargé après 5 min sans phrase à faire (20 min en jeu : une session de vol ne repaie pas le chargement)
const IDLE_MS = 10 * 60e3, IDLE_GAME_MS = 20 * 60e3;
const LOAD_MS = 240e3;
const MAX_BATCH = [8, 4, 8]; // par priorité : 0 tout de suite, 1 bientôt, 2 quand le PC est libre
const CACHE_MAX = 600e6;
const SIZE_GB = 5.4;

// Sources officielles, versions figées (celles essayées sur ce PC)
const PY_URL = "https://api.nuget.org/v3-flatcontainer/python/3.14.4/python.3.14.4.nupkg";
const TORCH_INDEX = "https://download.pytorch.org/whl/cu128";
const TORCH = ["torch==2.11.0+cu128", "torchaudio==2.11.0+cu128"];
const PKGS = ["accelerate==1.12.0", "certifi==2026.11.20", "cffi==2.1.1", "charset-normalizer==3.5.3", "cloudpickle==3.1.3", "colorama==0.4.6",
  "decorator==5.3.2", "einops==0.8.2", "filelock==4.6.1", "flatbuffers==26.12.11", "fsspec==2026.9.0", "huggingface_hub==0.36.2", "idna==3.22",
  "Jinja2==3.1.6", "joblib==1.6.0", "lazy-loader==0.6", "librosa==1.1.0", "llvmlite==0.50.0", "MarkupSafe==3.0.3", "mpmath==1.3.0", "msgpack==1.2.4",
  "narwhals==2.31.0", "networkx==3.7", "numba==0.68.1", "numpy==2.5.5", "onnxruntime==1.32.0", "packaging==26.4", "platformdirs==4.16.0",
  "pooch==1.9.0", "protobuf==7.37.1", "psutil==7.2.2", "pycparser==3.12", "PyYAML==6.0.5", "regex==2026.12.19", "requests==2.34.2",
  "safetensors==0.8.0", "scikit-learn==1.10.0", "scipy==1.18.1", "setuptools==78.1.0", "soundfile==0.14.0", "sox==1.5.0", "soxr==1.2.0",
  "sympy==1.14.0", "threadpoolctl==3.8.0", "tokenizers==0.22.2", "tqdm==4.70.2", "transformers==4.57.3", "typing_extensions==4.16.0", "urllib3==2.8.1",
  "qwen-tts==0.1.1"];
const HF = "https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-Base/resolve/5d83992436eae1d760afd27aff78a71d676296fc/";
const MODEL_FILES = [["config.json", 4494], ["generation_config.json", 245], ["merges.txt", 1671839], ["model.safetensors", 1829344272],
  ["preprocessor_config.json", 127], ["tokenizer_config.json", 7344], ["vocab.json", 2776833], ["speech_tokenizer/config.json", 2336],
  ["speech_tokenizer/configuration.json", 76], ["speech_tokenizer/model.safetensors", 682293092], ["speech_tokenizer/preprocessor_config.json", 234]];
const PIP = ["-m", "pip", "install", "--no-cache-dir", "--no-deps", "--disable-pip-version-check", "--no-warn-script-location", "--progress-bar", "raw"];

const sizeOf = (p) => { try { return fs.statSync(p).size; } catch { return -1; } };
const norm = (s) => String(s).toLowerCase().replace(/_/g, "-");
const go = (g, t) => `${(g / 1e9).toFixed(2)} / ${(t / 1e9).toFixed(2)} Go`;

// Réplique découpée en phrases : elles sont fabriquées ensemble (à peine plus long qu'une seule), jouées
// d'une traite, et chacune reste en cache pour la prochaine réplique qui la contient (« Bien sûr. »
// « Train sorti. »…). Coupure seulement sur . ! ? suivis d'un espace (pas « 3.5 », pas « … »).
function sentences(t) {
  const out = [], re = /[.!?]+["»”)]*(?=\s|$)/g;
  let from = 0, m;
  while ((m = re.exec(t))) { const s = t.slice(from, m.index + m[0].length).trim(); from = m.index + m[0].length; if (s) out.push(s); }
  const rest = t.slice(from).trim();
  if (rest) out.push(rest);
  // Morceau sans lettre (« ! », « ?! ») : recollé à la phrase d'avant
  const res = [];
  for (const s of out) { if (res.length && !/[\p{L}\d]/u.test(s)) res[res.length - 1] += " " + s; else res.push(s); }
  return res.length ? res : [t];
}

const CARTE = "graphics card left to the game"; // le même mot que dans ui/core/voice.js

// En anglais, la voix lit mal une année (« 2951 » devenait « 295 ») : elle la reçoit en lettres, en deux moitiés. Une quantité ne change pas
const DIZ = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"], UN = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const deux = (n) => (n < 20 ? UN[n] : DIZ[Math.floor(n / 10)] + (n % 10 ? "-" + UN[n % 10] : ""));
const annees = (t) => (!EN ? t : t.replace(/\b((?:in|since|of|to|from|around|by|until|before|after|and|year)\s+)(2[3-9])(\d\d)\b(?!\s*(?:SCU|a?UEC|credits|%|percent|k?m\b|meters|kilometers|rounds|units))/gi, (_, a, b, c) => a + deux(+b) + " " + (+c === 0 ? "hundred" : +c < 10 ? "oh " + UN[+c] : deux(+c))));

// Un numéro d'écoute (ui/core/detresse.js) n'est pas une quantité : « 0800 32 123 » devenait « huit cent trente-deux mille… ».
// Seulement après « appelle le » ou « call » : « 116 123 crédits » se lit toujours comme un nombre
const ECOUTE = EN
  ? { "31 14": "three one, one four", "0800 32 123": "oh eight hundred, three two, one two three", 143: "one four three", "9 8 8": "nine eight eight", "116 123": "one one six, one two three", "13 11 14": "thirteen, eleven, fourteen" }
  : { "0800 32 123": "oh eight hundred, three two, one two three", "116 123": "cent seize, cent vingt-trois", "13 11 14": "thirteen, eleven, fourteen" };
const ecoute = (t) => t.replace(/\b((?:appelle|appelez) le |call (?:or text )?)(\d[\d ]*\d)(?=[.,])/gi, (m, a, n) => a + (ECOUTE[n] || n));

class QwenVoice extends EventEmitter {
  // packaged : Helm installé (en essai depuis les sources, l'ancienne voix du Helm installé est laissée)
  constructor(userData, { packaged = false } = {}) {
    super();
    this.packaged = packaged;
    this.dir = path.join(userData, "voix-ia");
    this.paquet = null; // les phrases enregistrées (phrases.js), données par main/index.js
    // Essais seulement (variables d'environnement) : moteur et modèle déjà présents ailleurs sur ce PC
    this.dev = !!(process.env.HELM_QWEN_PY && process.env.HELM_QWEN_MODEL);
    this.py = this.dev ? process.env.HELM_QWEN_PY : path.join(this.dir, "python", "python.exe");
    this.model = this.dev ? process.env.HELM_QWEN_MODEL : path.join(this.dir, "modele");
    this.cacheDir = path.join(this.dir, "cache");
    this.oldDir = path.join(userData, "voix"); // ancienne voix (Piper) : effacée une fois celle-ci installée
    this.queue = []; this.items = new Map(); this.seq = 0;
    this.proc = null; this.loading = null; this.loaded = false; this.busy = false; this.inGame = false;
    this.rid = 0; this.waiting = new Map(); this.idleT = null; this.pumpT = null; this.rappelT = null; this.errTail = "";
    this.job = null; this.installing = null; this.error = ""; this.last = null; this.okAt = 0;
    setTimeout(() => this.trimCache(), 30000);
  }

  // ------------------------------------------------------------------ état
  installed() {
    if (Date.now() - this.okAt < 10000) return true;
    const ok = this.dev ? fs.existsSync(this.py) && fs.existsSync(this.model)
      : fs.existsSync(path.join(this.dir, "installe.ok")) && fs.existsSync(this.py) && MODEL_FILES.every(([f, n]) => sizeOf(path.join(this.model, f)) === n);
    if (ok) this.okAt = Date.now();
    return ok;
  }
  // (les voix de la radio ne se choisissent pas dans les réglages)
  voices() { return Object.entries(VOICES).filter(([, v]) => !v.radio).map(([id, v]) => ({ id, name: langue.donnees(v.nom), g: v.genre, role: langue.donnees(v.role) })); }
  status() {
    return { installed: this.installed(), installing: !!this.job, step: this.job ? this.job.step : "", pct: this.job ? this.job.pct : 0, detail: this.job ? this.job.detail || "" : "",
      error: this.error, label: "Qwen3-TTS", credit: "Qwen3-TTS 0.6B (Alibaba Qwen, Apache 2.0), on your graphics card · 13 voices created for Helm",
      sizeGb: SIZE_GB, loaded: this.loaded, busy: this.busy, queue: this.queue.length, last: this.last, voices: this.voices().length };
  }
  publish(patch) { if (patch && this.job) Object.assign(this.job, patch); this.emit("status", this.status()); }
  // Star Citizen lancé : les phrases « quand le PC est libre » attendent (la carte graphique est au jeu)
  // Le moteur met une dizaine de secondes à se charger : il l'est d'avance dès que le jeu démarre (charge)
  setGame(on, charge = false) { if (this.inGame === !!on) return; this.inGame = !!on; this.lents = 0; if (!on) this.schedule(); else if (this.econome) this.range(); else this.armIdle(); if (on && charge) this.prechauffe(); }
  // « Laisser la carte graphique au jeu » : en jeu, le moteur n'est pas chargé, et seules les phrases déjà enregistrées sont dites
  setLibre(on) { this.libre = !!on; if (this.econome) this.range(); else this.schedule(); }
  get econome() { return !!this.libre && this.inGame; }
  range() {
    for (const x of this.queue.filter((q) => q.prio === 0)) { this.items.delete(x.file); x.ko(new Error(CARTE)); }
    this.queue = this.queue.filter((q) => q.prio > 0);
    for (const x of this.queue) x.prio = 2;
    if (!this.busy) this.stop();
  }
  // Moteur chargé sans rien dire (micro ouvert pour elle, jeu lancé) ; il repart comme d'habitude s'il ne sert pas
  prechauffe() { if (this.proc || this.loading || this.econome || !this.installed()) return; this.ensure().then(() => { if (!this.busy && !this.queue.length) this.armIdle(); }).catch((e) => console.warn("[voix] chargement d'avance :", e.message)); }
  // Charge de la carte graphique (mesure réelle, pas celle de la démo) prise quand la voix ne travaille pas :
  // un autre jeu ou un rendu l'occupe → les phrases d'arrière-plan attendent qu'elle se libère.
  setGpuLoad(load, real = true, vramMo = 0) {
    if (vramMo) this.vramMo = vramMo;
    // (la mesure suit avec une ou deux secondes de retard : juste après un lot, c'est encore la voix)
    if (real) this.realGpu = true;
    if (!real || this.busy || Date.now() - (this.endAt || 0) < 2000 || typeof load !== "number") return;
    const was = this.gpuBusy();
    this.gpu = { load, at: Date.now() };
    if (was && !this.gpuBusy()) this.schedule();
  }
  gpuBusy() { return !!(this.gpu && Date.now() - this.gpu.at < 20e3 && this.gpu.load > 45); }

  voiceId(who) {
    const w = String(who || "iris");
    if (VOICES[w]) return w;
    if (w.startsWith("atc")) { const id = w.slice(4); return VOICES[id] ? id : "marc"; }
    return "iris";
  }
  clean(text) { return pronounce(ecoute(annees(String(text || ""))).replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim()).slice(0, 500); }
  // « rev » d'une voix (voix.json) : changée quand la voix est refaite, ses anciennes phrases en cache sont ignorées
  fileOf(voice, text) { const rev = (VOICES[voice] || {}).rev; return path.join(this.cacheDir, crypto.createHash("sha1").update(`${TAG}${EN ? "|en" : ""}|${voice}${rev ? "#" + rev : ""}|${text}`).digest("hex").slice(0, 24) + ".ogg"); }
  partsOf(text, who) { const voice = this.voiceId(who), clean = this.clean(text); return clean ? sentences(clean).map((s) => ({ voice, text: s })) : []; }

  // ------------------------------------------------------------------ phrases
  enPaquet(p) { return !!this.paquet && this.paquet.a(path.basename(this.fileOf(p.voice, p.text))); }
  // Le son d'une phrase : du pack, sinon du cache, sinon fabriqué
  async son(p, prio) { return (this.paquet && (await this.paquet.son(path.basename(this.fileOf(p.voice, p.text))))) || fs.promises.readFile(await this.synth(p.voice, p.text, prio)); }
  // Un pack vient d'arriver : ce qu'il contient n'est plus à préparer
  allege() { this.queue = this.queue.filter((x) => { if (x.prio < 2 || !this.enPaquet(x)) return true; this.items.delete(x.file); x.ko(new Error("in the pack")); return false; }); }
  // → { ok, wav } (une phrase) ou { ok, parts: [...] } (réplique en plusieurs phrases, à jouer à la suite)
  async say(text, who, prio = 0) {
    const parts = this.partsOf(text, who);
    if (!parts.length) return { ok: false, reason: "empty text" };
    // Moteur pas encore là (il se télécharge) : le pack suffit pour ses phrases à lui
    if (!this.installed() && !parts.every((p) => this.enPaquet(p))) return { ok: false, reason: "voice not installed" };
    try {
      const jouee = this.jouee(text, who);
      if (jouee) return { ok: true, wav: await fs.promises.readFile(jouee) };
      if (this.econome && !this.has(text, who)) { this.prepare([{ text, who }], 2); return { ok: false, reason: CARTE }; }
      const bufs = await Promise.all(parts.map((p) => this.son(p, prio)));
      return bufs.length === 1 ? { ok: true, wav: bufs[0] } : { ok: true, parts: bufs };
    } catch (e) { return { ok: false, reason: e.message }; }
  }
  // La prise jouée d'une phrase d'Iris, jamais deux fois de suite la même ; "" s'il n'y en a pas
  jouee(text, who) {
    const cle = String(text || "").trim(), l = this.voiceId(who) === "iris" && Object.hasOwn(JOUEES, cle) ? JOUEES[cle] : null;
    if (!l || !l.length) return "";
    const n = (this.tours ??= {})[cle] = ((this.tours[cle] ?? Math.floor(Math.random() * l.length)) + 1) % l.length;
    return path.join(JOUEES_DIR, path.basename(l[n]));
  }
  has(text, who) { if (this.jouee(text, who)) return true; const parts = this.partsOf(text, who); return parts.length > 0 && parts.every((p) => this.enPaquet(p) || fs.existsSync(this.fileOf(p.voice, p.text))); }
  // Phrases à préparer d'avance (sans attendre) : [{ text, who }]
  prepare(list, prio = 2) {
    if (!this.installed() || !Array.isArray(list)) return 0;
    if (this.econome) prio = 2;
    let n = 0;
    for (const x of list.slice(0, 15000)) {
      if (this.queue.length > 15000) break;
      if (this.jouee(x && x.text, x && x.who)) continue; // déjà faite, livrée avec Helm
      for (const p of this.partsOf(x && x.text, x && x.who)) if (!this.enPaquet(p)) { this.synth(p.voice, p.text, prio).catch(() => {}); n++; }
    }
    return n;
  }

  // Une phrase à fabriquer et à garder, sans la dire ; la réponse vient quand elle est prête. Elle passe avant l'arrière-plan
  async fabrique(text, who) {
    if (this.has(text, who)) return { ok: true, deja: true };
    if (!this.installed()) return { ok: false, reason: "voice not installed" };
    if (this.econome) { this.prepare([{ text, who }], 2); return { ok: false, reason: CARTE }; }
    try { await Promise.all(this.partsOf(text, who).map((p) => this.enPaquet(p) || this.synth(p.voice, p.text, 1))); return { ok: true }; } catch (e) { return { ok: false, reason: e.message }; }
  }

  synth(voice, text, prio) {
    const file = this.fileOf(voice, text);
    if (fs.existsSync(file)) { const t = new Date(); fs.utimes(file, t, t, () => {}); return Promise.resolve(file); }
    let it = this.items.get(file);
    if (it) { if (prio < it.prio) { it.prio = prio; this.schedule(); } return it.promise; }
    it = { file, voice, text, prio, seq: ++this.seq };
    it.promise = new Promise((ok, ko) => { it.ok = ok; it.ko = ko; });
    this.items.set(file, it);
    this.queue.push(it);
    this.schedule();
    return it.promise;
  }

  // Petite attente avant de lancer : les phrases demandées ensemble partent ensemble
  schedule() { if (!this.pumpT) this.pumpT = setTimeout(() => { this.pumpT = null; this.pump(); }, 30); }
  async pump() {
    if (this.busy || !this.queue.length) return;
    if (!this.installed()) { for (const it of this.queue.splice(0)) { this.items.delete(it.file); it.ko(new Error("voice not installed")); } return; }
    const later = !this.inGame && !this.gpuBusy();
    const ready = this.queue.filter((x) => x.prio < 2 || later).sort((a, b) => a.prio - b.prio || a.seq - b.seq);
    // Carte occupée : un seul rappel à la fois, et le déchargement déjà prévu garde son heure
    if (!ready.length) { if (this.gpuBusy() && !this.rappelT) this.rappelT = setTimeout(() => { this.rappelT = null; this.schedule(); }, 10e3); return this.armIdle(true); }
    // Long travail d'arrière-plan : une courte pause de temps en temps pour reprendre la mesure de la carte
    if (ready[0].prio === 2 && this.realGpu && (!this.gpu || Date.now() - this.gpu.at > 90e3)) {
      if (!this.pauseT) this.pauseT = setTimeout(() => { this.pauseT = null; if (!this.gpu || Date.now() - this.gpu.at > 90e3) this.gpu = { load: 0, at: Date.now() - 60e3 }; this.schedule(); }, 4000);
      return;
    }
    // En jeu, des petits lots (la carte graphique est au jeu) ; sinon, des lots complets
    const p = ready[0].prio, batch = ready.filter((x) => x.prio === p).slice(0, p === 1 && !this.inGame ? 8 : MAX_BATCH[p] || 4);
    this.queue = this.queue.filter((x) => !batch.includes(x));
    this.busy = true;
    clearTimeout(this.idleT); this.idleT = null;
    const t0 = Date.now();
    try {
      await this.ensure();
      fs.mkdirSync(this.cacheDir, { recursive: true });
      const longest = Math.max(...batch.map((x) => x.text.length));
      const r = await this.request({ items: batch.map((x) => ({ voice: x.voice, text: x.text, out: x.file })) }, 40e3 + longest * 400);
      if (!r.ok) throw new Error(r.error || "speech synthesis failed");
      this.lents = 0;
      this.last = { n: batch.length, dur: r.items.reduce((a, x) => a + x.dur, 0), ms: r.ms, at: Date.now() };
      if (p === 0) console.log(`[voix] ${batch.length} phrase${batch.length > 1 ? "s" : ""}, ${this.last.dur.toFixed(1)} s de son, faites en ${Date.now() - t0} ms`);
      for (const x of batch) x.ok(x.file);
    } catch (e) {
      for (const x of batch) x.ko(e);
      console.warn("[voix] synthèse :", e.message);
      // En jeu, une seule phrase trop lente ne fait pas décharger le moteur : le recharger prend plus d'une minute carte pleine
      if (/arrêt|ne démarre|stopped|won't start/.test(e.message) || (/délai|timed out/.test(e.message) && (!this.inGame || (this.lents = (this.lents || 0) + 1) >= 3))) { this.lents = 0; this.stop(); }
    } finally {
      for (const x of batch) this.items.delete(x.file);
      this.busy = false;
      this.endAt = Date.now();
      this.publish();
      if (this.econome) this.range();
      if (this.queue.length) this.schedule(); else this.armIdle();
    }
  }

  // ------------------------------------------------------------------ moteur (processus Python)
  ensure() {
    if (this.loaded && this.proc) return Promise.resolve();
    if (this.loading) return this.loading;
    this.loading = new Promise((ok, ko) => {
      const env = { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONNOUSERSITE: "1", HELM_LANGUE: EN ? "English" : "French" };
      delete env.PYTHONPATH; delete env.PYTHONHOME;
      const p = spawn(this.py, ["-I", "-u", SERVER, this.model, HERE, this.cacheDir], { cwd: HERE, windowsHide: true, stdio: ["pipe", "pipe", "pipe"], env });
      this.proc = p; this.errTail = "";
      const t0 = Date.now();
      const timer = setTimeout(() => { fail("the voice engine won't start (timed out)"); this.stop(); }, LOAD_MS);
      let settled = false;
      const fail = (why) => { if (settled) return; settled = true; clearTimeout(timer); this.loading = null; ko(new Error(why)); };
      lignesJson(p.stdout, (m) => {
        if ("ready" in m) {
          if (m.ready) { settled = true; clearTimeout(timer); this.loaded = true; this.loading = null; console.log(`[voix] moteur prêt en ${Date.now() - t0} ms (${m.vramMb} Mo de mémoire vidéo)`); this.publish(); ok(); }
          else fail(m.error || "the voice engine won't start");
          return;
        }
        if (m.note) { console.warn("[voix]", m.note); return; }
        const w = this.waiting.get(m.id);
        if (w) { this.waiting.delete(m.id); clearTimeout(w.timer); w.ok(m); }
      });
      p.stderr.on("data", (d) => { this.errTail = (this.errTail + d.toString("utf8")).slice(-4000); });
      const gone = (why) => {
        if (this.proc !== p) return;
        this.proc = null; this.loaded = false;
        for (const [id, w] of this.waiting) { clearTimeout(w.timer); w.ko(new Error(why)); this.waiting.delete(id); }
        fail(why);
        this.publish();
      };
      p.on("exit", (code) => { if (code) console.warn("[voix] moteur arrêté :", code, this.errTail.split(/\r?\n/).filter(Boolean).slice(-4).join(" | ").slice(0, 600)); gone(`voice engine stopped (${code})`); });
      p.on("error", (e) => gone(e.message));
    });
    return this.loading;
  }
  request(obj, ms) {
    return new Promise((ok, ko) => {
      if (!this.proc) return ko(new Error("voice engine stopped"));
      const id = ++this.rid;
      const timer = setTimeout(() => { this.waiting.delete(id); ko(new Error("speech synthesis took too long (timed out)")); }, ms);
      this.waiting.set(id, { ok, ko, timer });
      this.proc.stdin.write(JSON.stringify({ id, ...obj }) + "\n");
    });
  }
  // garde : un déchargement déjà prévu n'est pas repoussé
  armIdle(garde = false) {
    if (garde && this.idleT) return;
    clearTimeout(this.idleT); this.idleT = null;
    // En jeu, sur une carte d'au moins 16 Go : il reste chargé (2 à 3 Go) tant que le jeu tourne
    if (!this.proc || (this.inGame && this.vramMo >= 16000)) return;
    this.idleT = setTimeout(() => { this.idleT = null; if (!this.busy && !this.queue.some((x) => x.prio < 2 || (!this.inGame && !this.gpuBusy()))) this.stop(); }, this.inGame ? IDLE_GAME_MS : IDLE_MS);
  }
  stop() {
    clearTimeout(this.idleT); this.idleT = null;
    const p = this.proc;
    this.proc = null; this.loaded = false; this.loading = null;
    if (!p) return;
    try { p.stdin.write(JSON.stringify({ op: "stop" }) + "\n"); } catch {}
    try { p.stdin.end(); } catch {}
    setTimeout(() => { try { p.kill(); } catch {} }, 3000);
    this.publish();
  }
  // Fermeture de Helm : tout de suite
  stopAll() { const p = this.proc; this.stop(); if (p) { try { p.kill(); } catch {} } }

  // Cache : les phrases les moins utilisées partent au-delà de 600 Mo
  trimCache() {
    try {
      const files = fs.readdirSync(this.cacheDir).filter((f) => f.endsWith(".ogg")).map((f) => { const p = path.join(this.cacheDir, f), s = fs.statSync(p); return { p, n: s.size, t: s.mtimeMs }; });
      let total = files.reduce((a, f) => a + f.n, 0);
      if (total <= CACHE_MAX) return;
      for (const f of files.sort((a, b) => a.t - b.t)) { if (total <= CACHE_MAX * 0.85) break; fs.rmSync(f.p, { force: true }); total -= f.n; }
    } catch {}
  }

  // ------------------------------------------------------------------ installation (un appui sur « Installer »)
  install() {
    if (this.installed()) return Promise.resolve(this.status());
    if (!this.installing) this.installing = this.installNow().finally(() => { this.installing = null; });
    return this.installing;
  }
  run(args, { onLine = null, timeoutMs = 3 * 3600e3 } = {}) {
    return new Promise((ok, ko) => {
      const env = { ...process.env, PYTHONNOUSERSITE: "1", PIP_NO_INPUT: "1" };
      delete env.PYTHONPATH; delete env.PYTHONHOME;
      const p = spawn(this.py, args, { cwd: path.dirname(this.py), windowsHide: true, env });
      let tail = "", buf = "";
      const eat = (d) => {
        const s = d.toString("utf8"); tail = (tail + s).slice(-3000); buf += s;
        let i; while ((i = buf.search(/\r|\n/)) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l && onLine) onLine(l); }
      };
      p.stdout.on("data", eat); p.stderr.on("data", eat);
      const timer = setTimeout(() => { try { p.kill(); } catch {} }, timeoutMs);
      p.on("error", (e) => { clearTimeout(timer); ko(e); });
      p.on("exit", (code) => { clearTimeout(timer); code === 0 ? ok(tail) : ko(new Error((tail.split(/\r?\n/).filter((l) => /error|erreur/i.test(l)).pop() || `code ${code}`).slice(0, 300))); });
    });
  }
  async installed_pkgs() {
    try { const out = await this.run(["-m", "pip", "list", "--format=freeze", "--disable-pip-version-check"], { timeoutMs: 120e3 }); return new Set(out.split(/\r?\n/).map((l) => norm(l.trim())).filter(Boolean)); }
    catch { return new Set(); }
  }
  async pipStep(specs, extra, step, from, span) {
    let n = 0;
    await this.run([...PIP, ...extra, ...specs], { onLine: (l) => {
      const m = /^Progress (\d+) of (\d+)/.exec(l);
      if (m && Number(m[2]) > 50e6) this.publish({ step, pct: from + Math.round((Number(m[1]) / Number(m[2])) * span), detail: go(Number(m[1]), Number(m[2])) });
      else if (/^(Collecting|Downloading)\b/.test(l)) { n++; this.publish({ step, pct: from + Math.min(span, Math.round((n / specs.length) * span)), detail: "" }); }
    } });
  }
  async installNow() {
    if (this.job) return this.status();
    this.error = "";
    this.job = { step: "python", pct: 0, detail: "" };
    this.publish();
    try {
      if (this.dev) throw new Error("test mode: engine already provided");
      fs.mkdirSync(this.dir, { recursive: true });
      // 1. Python (python.org, paquet NuGet officiel : une copie à part, rien n'est installé dans Windows)
      if (!fs.existsSync(this.py)) {
        const zip = path.join(this.dir, "python.zip"), tmp = path.join(this.dir, "python-tmp"), pyDir = path.dirname(this.py);
        await download(PY_URL, zip, (g, t) => this.publish({ step: "python", pct: t ? Math.round((g / t) * 2) : 1, detail: go(g, t) }));
        await deballe(zip, tmp, (d) => fs.existsSync(path.join(d, "tools", "python.exe")));
        fs.rmSync(pyDir, { recursive: true, force: true });
        fs.renameSync(path.join(tmp, "tools"), pyDir);
        fs.rmSync(tmp, { recursive: true, force: true }); fs.rmSync(zip, { force: true });
      }
      try { await this.run(["-m", "pip", "--version"], { timeoutMs: 60e3 }); } catch { await this.run(["-m", "ensurepip"], { timeoutMs: 300e3 }); }
      // 2. PyTorch pour la carte graphique (download.pytorch.org), puis les autres modules (pypi.org)
      const have = await this.installed_pkgs(), missing = (l) => l.filter((s) => !have.has(norm(s)));
      if (missing(TORCH).length) await this.pipStep(missing(TORCH), ["--index-url", TORCH_INDEX], "moteur", 3, 50);
      if (missing(PKGS).length) await this.pipStep(missing(PKGS), [], "modules", 53, 7);
      // 3. Le modèle (Hugging Face, version figée)
      const total = MODEL_FILES.reduce((a, [, n]) => a + n, 0);
      let done = 0;
      for (const [f, n] of MODEL_FILES) {
        const dest = path.join(this.model, f);
        if (sizeOf(dest) !== n) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          for (let k = 0; ; k++) {
            try { await download(HF + f, dest, (g) => this.publish({ step: "modèle", pct: 60 + Math.round(((done + g) / total) * 37), detail: go(done + g, total) })); break; }
            catch (e) { if (k >= 3) throw e; await new Promise((ok) => setTimeout(ok, 3000)); }
          }
          if (sizeOf(dest) !== n) throw new Error(`incomplete model file: ${f}`);
        }
        done += n;
      }
      // 4. Essai : une vraie phrase, sur la carte graphique
      this.publish({ step: "essai", pct: 98, detail: "" });
      fs.mkdirSync(this.cacheDir, { recursive: true });
      await this.ensure();
      const out = path.join(this.cacheDir, "essai.ogg");
      const r = await this.request({ items: [{ voice: "iris", text: "Onboard voice installed.", out }] }, 180e3);
      if (!r.ok) throw new Error(r.error || "test failed");
      fs.rmSync(out, { force: true });
      fs.writeFileSync(path.join(this.dir, "installe.ok"), new Date().toISOString());
      this.okAt = 0;
      if (this.packaged) this.removeOld();
    } catch (e) {
      this.error = e.message;
      console.warn("[voix] installation :", e.message);
    }
    this.job = null;
    this.armIdle(true); // essai raté ou réussi : le moteur ne reste pas chargé pour rien
    this.publish();
    return this.status();
  }
  // Une seule voix dans Helm : l'ancienne (Piper) est effacée du disque une fois celle-ci en place
  removeOld() {
    try {
      if (!fs.existsSync(path.join(this.oldDir, "piper")) && !fs.readdirSync(this.oldDir).some((f) => f.endsWith(".onnx"))) return;
      fs.rmSync(this.oldDir, { recursive: true, force: true });
      console.log("[voix] ancienne voix Piper effacée");
    } catch {}
  }
}

module.exports = { QwenVoice, VOICES };
