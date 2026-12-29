// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Transcription de qualité : Whisper (whisper.cpp), sur ce PC. La reconnaissance de Windows repère
// le nom de l'assistante et découpe ta phrase ; Whisper la retranscrit fidèlement.
// Serveur local (127.0.0.1:11436), sur la carte graphique si la version CUDA est installée
// (dossier whisper-cuda), sinon sur le processeur ; démarré avec Helm et arrêté avec lui. Aucun son n'est envoyé en ligne ni conservé.
const fs = require("fs");
const path = require("path");
const { EventEmitter } = require("events");
const { download } = require("./download");
const { requete, deballe } = require("./outils");
const { ServeurLocal } = require("./serveur-local");

const BIN_URL = "https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip";
const BIN_URL_CUDA = "https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-win-cuda-12.4.0-x64.zip";
// Carte NVIDIA présente ? (pilote installé = nvidia-smi dans System32)
const hasNvidia = () => fs.existsSync(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "nvidia-smi.exe"));
const MODEL_FILE = "ggml-large-v3-turbo-q5_0.bin";
const MODEL_URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${MODEL_FILE}`;
const PORT = Number(process.env.HELM_STT_PORT) || 11436; // un autre pour une démo : elle ne prend pas le moteur du Helm installé
// Écoute rapide en jeu : sur le processeur, modèle « small » (190 Mo). Pendant que Star Citizen tourne,
// la carte graphique est saturée par le jeu : Whisper y mettait plus de 20 s par phrase (« délai dépassé »).
// Sur le processeur, une phrase courte est retranscrite en moins d'une seconde, sans toucher aux images/s.
const FAST_FILE = "ggml-small-q5_1.bin";
const FAST_URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${FAST_FILE}`;
const FAST_PORT = 11437;
const args = (modele, port, fils, ...plus) => ["-m", modele, "-l", "fr", "--host", "127.0.0.1", "--port", String(port), "-nt", "-t", String(fils), ...plus];

// En-tête WAV (44 octets) pour n octets de son en 16 bits, mono, 16 kHz
function entete(n) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + n, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(16000, 24);
  h.writeUInt32LE(32000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(n, 40);
  return h;
}
// Convertit un WAV quelconque (PCM 16 bits) en mono 16 kHz, le format attendu par Whisper
function toWav16k(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF") throw new Error("WAV invalide");
  let off = 12, ch = 1, rate = 16000, bits = 16, data = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4), len = buf.readUInt32LE(off + 4);
    if (id === "fmt ") { ch = buf.readUInt16LE(off + 10); rate = buf.readUInt32LE(off + 12); bits = buf.readUInt16LE(off + 22); }
    else if (id === "data") { data = buf.subarray(off + 8, Math.min(buf.length, off + 8 + len)); break; }
    off += 8 + len + (len & 1);
  }
  if (!data || bits !== 16) throw new Error("format audio non pris en charge");
  const frames = Math.floor(data.length / (2 * ch));
  const mono = new Float32Array(frames);
  for (let i = 0; i < frames; i++) { let s = 0; for (let c = 0; c < ch; c++) s += data.readInt16LE((i * ch + c) * 2); mono[i] = s / ch; }
  const n = Math.floor((frames * 16000) / rate);
  const out = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) {
    const x = (i * rate) / 16000, a = Math.floor(x), k = x - a;
    const v = (mono[a] || 0) * (1 - k) + (mono[Math.min(a + 1, frames - 1)] || 0) * k;
    out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v))), i * 2);
  }
  return Buffer.concat([entete(n * 2), out]);
}

function findFile(dir, name) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const r = findFile(p, name); if (r) return r; }
    else if (e.name.toLowerCase() === name) return p;
  }
  return null;
}

const aServeur = (d) => (fs.existsSync(d) ? findFile(d, "whisper-server.exe") : null);

class SpeechToText extends EventEmitter {
  constructor(userData) {
    super();
    this.dir = path.join(userData, "stt");
    this.model = path.join(this.dir, MODEL_FILE);
    this.fastModel = path.join(this.dir, FAST_FILE);
    this.job = null;
    this.error = "";
    const fin = (e) => { if (e) this.error = e; this.publish(); };
    this.gros = new ServeurLocal(fin, "écoute, carte graphique"); // grand modèle, sur la carte graphique si possible
    this.vif = new ServeurLocal(fin, "écoute, processeur");  // écoute rapide, sur le processeur, pendant le jeu
    this.game = false;
    this.voulue = false; // écoute demandée (module « écoute ») : sans ça, le jeu ne lance rien
  }
  cpuExe() { return aServeur(path.join(this.dir, "whisper")); }
  fastInstalled() { return !!this.cpuExe() && fs.existsSync(this.fastModel); }
  // Prêt à écouter : l'un ou l'autre moteur
  get live() { return this.gros.pret || this.vif.pret; }
  // Version carte graphique (CUDA) si elle est là : ~0,3 s par phrase ; sinon processeur : ~3 s
  gpu() { return aServeur(path.join(this.dir, "whisper-cuda")); }
  exe() { return this.gpu() || this.cpuExe(); }
  installed() { return !!this.exe() && fs.existsSync(this.model); }

  status() {
    const nvidia = hasNvidia();
    return { installed: this.installed() || this.fastInstalled(), ready: this.live, fast: this.fastInstalled(), fastOn: this.vif.pret, game: this.game, gpu: !!this.gpu(), canGpu: nvidia && !this.gpu(), sizeMb: nvidia ? 1250 : 556, installing: !!this.job, step: this.job ? this.job.step : "", pct: this.job ? this.job.pct : 0, error: this.error };
  }
  publish(p) { if (p && this.job) Object.assign(this.job, p); this.emit("status", this.status()); }

  // ------------------------------------------------------------------ installation
  // Une seule à la fois ; une erreur est gardée pour Réglages, et le prochain essai reprend où c'en était
  async travaille(quoi, f) {
    if (this.job) return this.status();
    this.error = "";
    this.job = { step: "moteur", pct: 0 };
    this.publish();
    try { fs.mkdirSync(this.dir, { recursive: true }); await f(); }
    catch (e) { this.error = e.message; console.warn(`[écoute] ${quoi} :`, e.message); }
    this.job = null;
    this.publish();
    return this.status();
  }
  // Moteur : jusqu'à « part » % de la barre
  async moteur(url, zip, dossier, part) {
    zip = path.join(this.dir, zip);
    await download(url, zip, (g, t) => this.publish({ pct: t ? Math.round((g / t) * part) : 1 }));
    await deballe(zip, path.join(this.dir, dossier), aServeur);
    fs.rmSync(zip, { force: true });
  }
  async modele(url, dest, de, part) {
    if (fs.existsSync(dest)) return;
    await download(url, dest + ".part", (g, t) => this.publish({ step: "modèle", pct: de + (t ? Math.round((g / t) * part) : 0) }));
    fs.renameSync(dest + ".part", dest);
  }
  installFast() {
    return this.travaille("écoute rapide", async () => {
      if (!this.cpuExe()) await this.moteur(BIN_URL, "whisper-cpu.zip", "whisper", 5);
      await this.modele(FAST_URL, this.fastModel, 5, 93);
      if (this.game && this.voulue) await this.start();
    });
  }
  install() {
    this.voulue = true;
    return this.travaille("installation", async () => {
      // Carte NVIDIA : version CUDA (≈ 0,7 Go de plus, 10× plus rapide) ; sinon version processeur
      const cuda = hasNvidia();
      if (cuda && !this.gpu()) await this.moteur(BIN_URL_CUDA, "whisper.zip", "whisper-cuda", 50);
      else if (!this.exe()) await this.moteur(BIN_URL, "whisper.zip", "whisper", 3);
      await this.modele(MODEL_URL, this.model, 50, 48);
      this.publish({ step: "démarrage", pct: 99 });
      this.gros.stop(); // relance sur la nouvelle version (passage processeur → carte graphique)
      if (this.voulue) await this.start();
    });
  }

  // ------------------------------------------------------------------ marche
  // Le jeu démarre ou s'arrête : en jeu, l'écoute passe sur le processeur et libère la carte graphique
  setGame(on) {
    if (on === this.game) return;
    this.game = on;
    console.log(on ? "[écoute] Star Citizen tourne : l'écoute passe sur le processeur" : "[écoute] Star Citizen fermé : l'écoute revient sur la carte graphique");
    if (this.voulue && this.fastInstalled()) this.start();
  }
  async start() {
    this.voulue = true;
    const coeurs = require("os").cpus().length;
    if (this.game && this.fastInstalled()) {
      // Priorité normale : Iris doit t'entendre sans délai, même quand le jeu charge le processeur
      await this.vif.start(this.cpuExe(), args(this.fastModel, FAST_PORT, Math.max(4, Math.min(8, Math.floor(coeurs / 3))), "-ac", "768", "-bs", "2"), () => this.ping(FAST_PORT), { essais: 40 });
    } else if (this.installed()) {
      // Processeur : fenêtre d'analyse réduite (phrases courtes), 5× plus rapide pour la même justesse
      await this.gros.start(this.exe(), this.gpu() ? args(this.model, PORT, 4) : args(this.model, PORT, Math.max(4, Math.min(16, coeurs - 4)), "-ac", "512"), () => this.ping(PORT));
    }
    // L'autre moteur ne s'arrête que si le bon a pris le relais. Le jeu a pu se lancer ou se fermer entre-temps : on regarde maintenant
    if (this.game && this.vif.pret) this.gros.stop();
    else if (!this.game && this.gros.pret) this.vif.stop();
    this.publish();
    return this.status();
  }
  // Module « écoute » coupé, ou Helm qui se ferme
  stopAll() { this.voulue = false; this.gros.stop(); this.vif.stop(); }
  ping(port) { return requete(`http://127.0.0.1:${port}/`, { delai: 800 }).then((r) => r.status < 500, () => false); }

  // Fichier WAV → texte (le fichier est effacé ensuite)
  async transcribe(wavPath, opts = {}) {
    try { return this.live ? await this.transcribeWav(toWav16k(fs.readFileSync(wavPath)), opts) : { ok: false, reason: "absent" }; }
    catch (e) { return { ok: false, reason: e.message }; }
    finally { fs.rm(wavPath, { force: true }, () => {}); }
  }

  // Son brut du micro (PCM 16 bits, mono, 16 kHz) → texte ; rien n'est écrit sur le disque
  async transcribePcm(pcm, opts = {}) {
    const b = Buffer.from(pcm);
    if (!this.live || b.length < 3200 || b.length > 16000 * 2 * 20) return { ok: false, reason: this.live ? "taille" : "absent" };
    try { return await this.transcribeWav(Buffer.concat([entete(b.length), b]), opts); } catch (e) { return { ok: false, reason: e.message }; }
  }

  async transcribeWav(wav, { prompt = "", timeoutMs = 9000 } = {}) {
    // En jeu, l'écoute rapide (processeur) d'abord ; sinon la carte graphique
    const port = this.vif.pret && (this.game || !this.gros.pret) ? FAST_PORT : PORT;
    const B = "----helm" + Date.now().toString(16);
    const field = (k, v) => Buffer.from(`--${B}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`);
    const corps = Buffer.concat([
      Buffer.from(`--${B}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n`), wav, Buffer.from("\r\n"),
      field("response_format", "json"), field("temperature", "0.0"), ...(prompt ? [field("prompt", prompt)] : []),
      Buffer.from(`--${B}--\r\n`),
    ]);
    const t0 = Date.now();
    const r = await requete(`http://127.0.0.1:${port}/inference`, { methode: "POST", entetes: { "Content-Type": `multipart/form-data; boundary=${B}` }, corps, delai: timeoutMs });
    let text;
    try { text = String(JSON.parse(r.texte).text || ""); } catch { throw new Error("réponse illisible"); }
    const clean = text.replace(/\[[^\]]*\]|\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    const ms = Date.now() - t0;
    // Durée seulement : ce que tu as dit n'est jamais écrit
    console[ms > 3000 ? "warn" : "log"](`[écoute] ${((wav.length - 44) / 32000).toFixed(1)} s de voix comprises en ${ms} ms (${port === FAST_PORT ? "processeur" : "carte graphique"})${ms > 3000 ? " : c'est lent" : ""}`);
    return clean ? { ok: true, text: clean, ms } : { ok: false, reason: "vide" };
  }
}

module.exports = { SpeechToText, toWav16k };
