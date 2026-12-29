// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// IA locale embarquée : Helm télécharge et fait tourner sa propre copie d'Ollama (version
// portable, sans installeur) et le modèle Mistral, dans %APPDATA%\helm-panel\ia.
// Rien n'est installé dans Windows : le moteur démarre avec Helm (fenêtre cachée, sur un port à
// lui, 11435) et s'arrête quand on quitte Helm. Tout reste sur ce PC.
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const { EventEmitter } = require("events");
const { download } = require("./download");
const { requete, deballe } = require("./outils");
const { ServeurLocal } = require("./serveur-local");

const ZIP_URL = "https://github.com/ollama/ollama/releases/latest/download/ollama-windows-amd64.zip";
const PORT = 11435;
const MODEL = "mistral-nemo";
const SIZE_GB = 9;

// parLigne : la réponse arrive petit à petit, un objet JSON par ligne
async function api(methode, chemin, corps, { delai = 5000, parLigne = null } = {}) {
  const r = await requete(`http://127.0.0.1:${PORT}${chemin}`, { methode, delai, parLigne: parLigne && ((l) => parLigne(JSON.parse(l))), ...(corps ? { corps: JSON.stringify(corps), entetes: { "Content-Type": "application/json" } } : {}) });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return parLigne ? true : JSON.parse(r.texte);
}

class LocalAI extends EventEmitter {
  constructor(userData) {
    super();
    this.dir = path.join(userData, "ia");
    this.exe = path.join(this.dir, "ollama", "ollama.exe");
    this.models = path.join(this.dir, "models");
    this.serveur = new ServeurLocal((e) => { if (e) this.error = e; this.publish(); }, "ia");
    this.modele = false; // le modèle est là
    this.arrete = false; // arrêté exprès
    this.job = null; // { step, pct, detail }
    this.error = "";
  }
  get ready() { return this.serveur.pret && this.modele; }

  runtimeInstalled() { return fs.existsSync(this.exe); }

  // Installation demandée (case de l'installeur ou bouton) : reprise à chaque lancement tant qu'elle n'a pas abouti
  requestInstall() { fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(path.join(this.dir, "a-installer"), "1"); }
  installPending() { return fs.existsSync(path.join(this.dir, "a-installer")); }

  // Au lancement de Helm : démarre le moteur s'il est là, termine une installation demandée
  async boot() {
    if (this.installPending()) return this.install();
    if (this.runtimeInstalled()) return this.start();
    return this.status();
  }

  status() {
    return { port: PORT, model: MODEL, sizeGb: SIZE_GB, runtime: this.runtimeInstalled(), ready: this.ready, running: !!this.serveur.proc,
      installing: !!this.job, step: this.job ? this.job.step : "", pct: this.job ? this.job.pct : 0, detail: this.job ? this.job.detail || "" : "", error: this.error };
  }

  publish(patch) { if (patch && this.job) Object.assign(this.job, patch); this.emit("status", this.status()); }

  // Démarre le moteur s'il est installé ; vérifie que le modèle est là
  async start() {
    if (!this.runtimeInstalled()) return this.status();
    this.arrete = false;
    fs.mkdirSync(this.models, { recursive: true });
    // Une à deux secondes avant sa première réponse. Priorité normale : les réponses d'Iris ne doivent pas traîner
    const la = await this.serveur.start(this.exe, ["serve"], async () => {
      try { this.modele = ((await api("GET", "/api/tags", null, { delai: 1000 })).models || []).some((m) => m.name.startsWith(MODEL)); return true; } catch { return false; }
    }, { essais: 40, env: { ...process.env, OLLAMA_HOST: `127.0.0.1:${PORT}`, OLLAMA_MODELS: this.models, OLLAMA_KEEP_ALIVE: "90s", OLLAMA_NOPRUNE: "1" } });
    if (!la && !this.arrete) this.error = "le moteur ne répond pas";
    this.publish();
    return this.status();
  }

  // Installation complète : moteur (≈ 1,7 Go) puis modèle Mistral (≈ 7 Go). Reprend où elle en était.
  async install() {
    if (this.job) return this.status();
    this.requestInstall();
    this.error = "";
    this.job = { step: "moteur", pct: 0, detail: "" };
    this.publish();
    try {
      fs.mkdirSync(this.dir, { recursive: true });
      if (!this.runtimeInstalled()) {
        const zip = path.join(this.dir, "ollama.zip");
        await download(ZIP_URL, zip, (g, t) => this.publish({ step: "moteur", pct: t ? Math.round((g / t) * 20) : 1, detail: `${(g / 1e9).toFixed(1)} / ${(t / 1e9).toFixed(1)} Go` }), { mouvant: true });
        this.publish({ step: "décompression", pct: 20, detail: "" });
        await deballe(zip, path.dirname(this.exe), (d) => fs.existsSync(path.join(d, "ollama.exe")));
        fs.rmSync(zip, { force: true });
      }
      this.publish({ step: "démarrage", pct: 22 });
      await this.start();
      if (!this.ready) {
        this.publish({ step: "modèle", pct: 23 });
        let failure = "";
        await api("POST", "/api/pull", { model: MODEL, stream: true }, {
          delai: 6 * 3600e3,
          parLigne: (m) => {
            if (m.error) failure = m.error;
            if (!m.total || m.completed == null) return;
            const pct = 23 + Math.round((m.completed / m.total) * 75), detail = `${(m.completed / 1e9).toFixed(1)} / ${(m.total / 1e9).toFixed(1)} Go`;
            if (pct !== this.job.pct || detail !== this.job.detail) this.publish({ step: "modèle", pct, detail }); // des dizaines de lignes par seconde
          },
        });
        if (failure) throw new Error(failure);
        await this.start();
        if (!this.ready) throw new Error("modèle introuvable après téléchargement");
      }
      // Premier chargement en mémoire (la première réponse est ensuite rapide)
      this.publish({ step: "essai", pct: 99, detail: "" });
      await api("POST", "/api/generate", { model: MODEL, prompt: "Bonjour", stream: false, keep_alive: 0, options: { num_predict: 4 } }, { delai: 120000 }).catch(() => {});
      fs.rmSync(path.join(this.dir, "a-installer"), { force: true });
    } catch (e) {
      this.error = e.message;
      console.warn("[ia] installation :", e.message);
    }
    this.job = null;
    this.publish();
    return this.status();
  }

  stop() {
    this.arrete = true;
    const p = this.serveur.oublie();
    // Le serveur lance ses propres sous-processus (chargement du modèle) : on arrête tout l'arbre
    if (p) { try { execFile("taskkill", ["/PID", String(p.pid), "/T", "/F"], { windowsHide: true }, () => {}); } catch { try { p.kill(); } catch {} } }
  }
}

module.exports = { LocalAI, PORT: PORT, MODEL };
