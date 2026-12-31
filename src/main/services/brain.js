// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Cerveau de l'assistante : une IA qui tourne sur ce PC (Ollama, http://127.0.0.1:11434), ou sur une autre machine de la maison
// quand le joueur en a une (Réglages › Iris, « Où tourne son IA ») : Ollama, ou un programme qui parle comme OpenAI (LM Studio…).
// Facultatif : sans elle, l'assistante garde ses répliques écrites. Rien ne sort de la machine, ou du réseau local (ia-reseau.js).
// L'IA en ligne du joueur, elle, est à part : ia-ligne.js.
// L'IA ne fait que produire des phrases : elle n'a accès à aucune touche ni action du jeu.
const { requete } = require("./outils");
const { trouve } = require("./ia-reseau");

// L'IA embarquée de Helm (port 11435) d'abord ; sinon un Ollama installé dans Windows (11434)
const HOST = "127.0.0.1", PORTS = [11435, 11434];
// Le modèle reste sur la carte graphique après une réponse, puis rend ses 8 Go. CTX : le même partout, sinon Ollama le recharge
const GARDE = "90s", CTX = 4096;
// Longueur gardée d'un message, en caractères. La consigne d'Iris tient dedans (ui/core/consigne.js, MAX)
const MESSAGE_MAX = 4000, SYSTEME_MAX = 6000;
// Modèles conseillés, du plus adapté au français au plus léger
const PREFERRED = [/mistral-nemo/i, /mistral-small/i, /qwen2\.5:(7|14)b/i, /llama3\.1:8b/i, /gemma2:9b/i, /qwen/i, /mistral/i, /llama/i, /gemma/i];

async function req(base, methode, chemin, corps, delai, signal) {
  const r = await requete(base + chemin, { methode, delai, signal, ...(corps ? { corps: JSON.stringify(corps), entetes: { "Content-Type": "application/json" } } : {}) });
  if (r.status !== 200) { const e = new Error(`HTTP ${r.status}`); e.repond = true; throw e; }
  try { return JSON.parse(r.texte); } catch { const e = new Error("réponse illisible"); e.repond = true; throw e; }
}

// Une réplique parlée : pas de mise en forme, pas d'émoticônes, pas de didascalies (l'IA en ligne passe par là aussi)
function replique(texte) {
  return String(texte || "").replace(/<think>[\s\S]*?<\/think>/g, "").replace(/\*[^*]*\*/g, "").replace(/[#*_`>]/g, "")
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, "").replace(/\s+/g, " ").trim()
    .replace(/^["«“”\s]+|["»“”\s]+$/g, "").trim().slice(0, 400);
}

class Brain {
  constructor(settings) {
    this.settings = settings;
    this.models = [];
    this.online = false;
    this.checkedAt = 0;
    this.ailleurs = false; // l'IA trouvée est celle d'une autre machine
    this.base = `http://${HOST}:${PORTS[0]}`;
    this.genre = "ollama"; // ou « openai » : l'autre machine fait tourner LM Studio, llama.cpp…
    this.erreur = "";
    this.recherche = null; // la recherche en cours
    this.cours = new Map(); // réponses en préparation : n° → de quoi l'arrêter
    this.no = 0;
  }

  // Sur une autre machine : la carte graphique de ce PC reste entière au jeu
  loin() { return this.settings.get("assistant.iaOu") === "machine"; }

  async status(force = false) {
    if (force || Date.now() - this.checkedAt >= 15000) {
      this.checkedAt = Date.now();
      const moi = (this.recherche = this.cherche(this.loin()).then((r) => { if (this.recherche === moi) { this.recherche = null; Object.assign(this, r); } }));
    }
    while (this.recherche) await this.recherche; // deux recherches en même temps : seule la dernière compte, et tout le monde l'attend
    return this.info();
  }

  async cherche(ailleurs) {
    const r = { online: false, models: [], erreur: "", ailleurs };
    let bases = PORTS.map((p) => `http://${HOST}:${p}`);
    if (ailleurs) {
      try { bases = [await trouve(this.settings.get("assistant.iaMachine"))]; } catch (e) { return { ...r, erreur: e.message }; }
    }
    for (const base of bases) {
      for (const genre of ailleurs ? ["ollama", "openai"] : ["ollama"]) {
        try {
          const l = genre === "ollama" ? ((await req(base, "GET", "/api/tags", null, 1500)).models || []).map((m) => ({ name: m.name, sizeGb: Math.round((m.size || 0) / 1e8) / 10 }))
            : ((await req(base, "GET", "/v1/models", null, 1500)).data || []).map((m) => ({ name: String(m.id), sizeGb: 0 })).filter((m) => !/embed/i.test(m.name));
          Object.assign(r, { base, genre, models: l, online: true, erreur: "" });
          break;
        } catch (e) {
          r.erreur = e.repond ? "cette machine répond, mais pas comme une IA" : "pas de réponse";
          if (!e.repond) break; // machine éteinte ou port fermé : inutile de demander autrement
        }
      }
      if (r.models.length) break;
    }
    if (ailleurs && r.online && !r.models.length) r.erreur = "aucun modèle installé dessus";
    return r;
  }

  model() {
    const want = this.settings.get("assistant.model");
    if (want && this.models.some((m) => m.name === want)) return want;
    for (const re of PREFERRED) { const m = this.models.find((x) => re.test(x.name)); if (m) return m.name; }
    return this.models[0] ? this.models[0].name : "";
  }

  info() { return { online: this.online, models: this.models, model: this.online ? this.model() : "", loin: !!this.ailleurs, erreur: this.ailleurs ? this.erreur : "" }; }

  // Arrête une réponse en préparation (son n°), ou toutes : la connexion se ferme, le moteur cesse aussitôt de calculer
  stop(id = null) { let n = 0; for (const [k, c] of this.cours) if (id == null || k === id) { c.abort(); n++; } return n; }

  // « Stop » : plus rien ne calcule, et le modèle quitte tout de suite la carte graphique au lieu d'y rester 90 s
  couper() {
    const model = !this.ailleurs && (this.cours.size || this.chaudLe) && this.online && this.model(), n = this.stop();
    this.chaudLe = 0;
    if (model) req(this.base, "POST", "/api/generate", { model, keep_alive: 0 }, 5000).then(() => console.log("[ia] éteinte à ta demande"), (e) => console.warn("[ia] pas éteinte :", e.message));
    return n;
  }

  // Charge le modèle d'avance, sans rien lui demander : la réponse qui suit n'attend plus ce chargement
  prechauffe() {
    const model = this.online && this.genre === "ollama" && this.model();
    if (!model || this.cours.size || Date.now() - (this.chaudLe || 0) < 60e3) return;
    this.chaudLe = Date.now();
    req(this.base, "POST", "/api/generate", { model, keep_alive: GARDE, options: { num_ctx: CTX } }, 30000).catch(() => { this.chaudLe = 0; });
  }

  // messages : [{ role: "system"|"user"|"assistant", content }] → { ok, text }. id : n° choisi par la page, pour stop().
  // brut : le texte tel quel, lignes comprises (l'histoire du personnage) ; sinon une seule réplique, prête à dire
  async chat(messages, { maxTokens = 90, timeoutMs = 12000, id = null, brut = false, temperature = 0.85 } = {}) {
    if (!this.online) await this.status(true);
    const model = this.model();
    if (!this.online || !model) return { ok: false, reason: "absent" };
    const clean = (Array.isArray(messages) ? messages : []).slice(-24)
      .filter((m) => m && ["system", "user", "assistant"].includes(m.role))
      .map((m) => ({ role: m.role, content: String(m.content || "").slice(0, m.role === "system" ? SYSTEME_MAX : MESSAGE_MAX) }));
    const no = id ?? "h" + ++this.no, coupe = new AbortController(), t0 = Date.now(), { base, genre } = this;
    this.cours.set(no, coupe);
    try {
      let text;
      if (genre === "openai") {
        const r = await req(base, "POST", "/v1/chat/completions", { model, messages: clean, stream: false, temperature, top_p: 0.9, max_tokens: maxTokens }, timeoutMs, coupe.signal);
        console.log(`[ia] réponse de l'autre machine en ${Date.now() - t0} ms`);
        text = String((((r.choices || [])[0] || {}).message || {}).content || "");
      } else {
        const r = await req(base, "POST", "/api/chat", {
          model, messages: clean, stream: false, keep_alive: GARDE,
          options: { temperature, top_p: 0.9, num_predict: maxTokens, num_ctx: CTX },
        }, timeoutMs, coupe.signal);
        this.chaudLe = Date.now();
        const ms = (x) => Math.round((x || 0) / 1e6);
        console.log(`[ia] réponse en ${Date.now() - t0} ms (modèle chargé en ${ms(r.load_duration)}, question lue en ${ms(r.prompt_eval_duration)}, ${r.eval_count || 0} mots écrits en ${ms(r.eval_duration)})`);
        text = String((r.message && r.message.content) || "");
      }
      if (brut) { text = text.replace(/<think>[\s\S]*?<\/think>/g, "").trim(); return text ? { ok: true, text: text.slice(0, 6000) } : { ok: false, reason: "vide" }; }
      text = replique(text);
      return text ? { ok: true, text } : { ok: false, reason: "vide" };
    } catch (e) {
      if (coupe.signal.aborted) { console.log(`[ia] arrêtée après ${Date.now() - t0} ms`); return { ok: false, reason: "arrêtée" }; }
      // Trop lente (carte graphique prise par le jeu) n'est pas absente : seul un moteur qui ne répond plus du tout l'est
      if (!/délai|timed out/.test(e.message)) this.online = false;
      console.warn(`[ia] pas de réponse après ${Date.now() - t0} ms : ${e.message}`);
      return { ok: false, reason: e.message };
    } finally { this.cours.delete(no); }
  }
}

module.exports = { Brain, SYSTEME_MAX, replique };
