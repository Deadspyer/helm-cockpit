// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'IA en ligne du joueur : son compte ChatGPT, Mistral, Claude ou OpenRouter, à la place de l'IA locale, pour deux choses seulement :
// comprendre un ordre mal compris, et répondre quand aucune phrase écrite ne convient (core/iris-ligne.js).
//  · Jamais d'elle-même : une demande ne part que quand le joueur vient de parler à Iris.
//  · Rien ne part avant qu'il ait lu et accepté l'avertissement (c'est payant, ses mots partent sur Internet, à ses risques).
//  · Un plafond par jour, choisi par lui, tenu ici : la page ne peut pas le dépasser. Et dix demandes par minute, quoi qu'il arrive.
//  · La clé et les jetons sont chiffrés par Windows. Ils ne reviennent jamais à la page, et ne sont dans aucun log.
// ChatGPT : la connexion officielle « Sign in with ChatGPT » (developers.openai.com/siwc), qui se sert de l'abonnement du joueur.
// OpenRouter : sa connexion officielle aussi (openrouter.ai/docs), qui donne une clé à Helm, avec la limite de dépense choisie là-bas.
// Mistral et Claude : une clé d'API, faite par le joueur sur leur site. Gemini n'y est pas : Google l'interdit aux applis comme Helm.
const http = require("http");
const crypto = require("crypto");
const { requete } = require("./outils");
const { replique } = require("./brain");

const VERSION = 1; // de l'avertissement : s'il change, il est montré à nouveau
const PALIERS = [30, 100, 300, 1000], PAR_MINUTE = 10;
const LONG = 6000; // caractères envoyés au plus dans une demande, consigne comprise
const COUT = 0.0005; // dollars par demande, au plus : LONG et 120 mots de réponse, chez le plus cher des trois, prix de décembre 2026 (PRIX_MAX le garantit chez OpenRouter)
const MOTS = { comprend: 12, repond: 120 };
const PORT = 8977, RETOUR = "/auth/callback"; // le retour d'une page de connexion, sur ce PC seulement
const PRIX_MAX = { prompt: 0.2, completion: 0.7 }; // OpenRouter : dollars par million de jetons, au plus
const CREDIT = 5; // OpenRouter : la limite de dépense proposée sur leur page, en dollars ; le joueur la change là-bas
const DROIT = "chatgpt.tokens.use.direct", DROITS = `openid profile email offline_access resource.invoke ${DROIT}`;
const b64url = (b) => Buffer.from(b).toString("base64url");
const jour = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const objet = (t) => { try { return JSON.parse(t); } catch { return null; } };
const texteDe = (c) => (Array.isArray(c) ? c.filter((x) => x && x.type === "text").map((x) => x.text).join("") : String(c || ""));

// api : l'adresse du service. modeles : le petit modèle voulu, du premier choix au dernier. corps et lit : sa façon de demander et de répondre
const F = {
  chatgpt: {
    nom: "ChatGPT", compte: true, api: "https://api.openai.com", auth: "https://auth.openai.com", modeles: [/luna/i, /nano/i, /mini/i],
    liste: (j) => (j.models || []).filter((m) => m && m.visibility === "list").map((m) => ({ id: m.slug, efforts: (m.supported_reasoning_levels || []).map((x) => (x && x.effort) || x).filter((x) => typeof x === "string") })),
  },
  mistral: {
    nom: "Mistral", secret: "iaMistral", api: "https://api.mistral.ai", chemin: "/v1/chat/completions", modeles: [/^mistral-small-latest$/, /^mistral-small/, /^ministral/],
    entetes: (cle) => ({ Authorization: "Bearer " + cle }), liste: (j) => (j.data || []).map((m) => ({ id: m.id })),
    corps: (m, systeme, fil, max, simple) => ({ model: m.id, max_tokens: max, messages: [{ role: "system", content: systeme }, ...fil], ...(simple ? {} : { reasoning_effort: "none" }) }),
    lit: (j) => texteDe((((j.choices || [])[0] || {}).message || {}).content),
  },
  claude: {
    nom: "Claude", secret: "iaClaude", api: "https://api.anthropic.com", chemin: "/v1/messages", modeles: [/^claude-haiku-5-5/, /^claude-haiku-(?![34])/],
    entetes: (cle) => ({ "x-api-key": cle, "anthropic-version": "2026-10-21" }), liste: (j) => (j.data || []).map((m) => ({ id: m.id })),
    corps: (m, systeme, fil, max, simple) => ({ model: m.id, max_tokens: max, system: systeme, messages: fil, ...(simple ? {} : { thinking: { type: "disabled" }, output_config: { effort: "low" } }) }),
    lit: (j) => (j.stop_reason === "refusal" ? "" : texteDe(j.content)), // une réponse refusée ne vaut rien : Iris prend une phrase à elle
  },
  // Un seul compte pour beaucoup de modèles. « petit » : payant, chez ceux qui ne gardent pas les phrases. « gratuit » : sans cette promesse
  openrouter: {
    nom: "OpenRouter", secret: "iaOpenrouter", page: true, api: "https://openrouter.ai/api", auth: "https://openrouter.ai", chemin: "/v1/chat/completions", sortes: ["petit", "gratuit"],
    modeles: [/^mistralai\/mistral-small/, /^google\/gemma-\d+-3\db/, /^google\/gemma/, /^openai\/.*luna/, /^anthropic\/claude-haiku/, /./],
    entetes: (cle) => ({ Authorization: "Bearer " + cle }),
    liste: (j, sorte) => (j.data || []).filter((m) => {
      const p = m.pricing || {}, pr = Number(p.prompt) * 1e6, co = Number(p.completion) * 1e6, id = String(m.id);
      if ((m.reasoning && m.reasoning.mandatory) || /^[~]|^openrouter\//.test(id)) return false; // une longue réflexion obligée, ou un aiguillage au hasard
      return sorte === "gratuit" ? /:free$/.test(id) && !pr && !co && m.context_length >= 8000 : !id.includes(":") && pr > 0 && pr <= PRIX_MAX.prompt && co > 0 && co <= PRIX_MAX.completion;
    }).map((m) => ({ id: m.id, muet: ((m.reasoning && m.reasoning.supported_efforts) || []).includes("none") })),
    corps: (m, systeme, fil, max, simple, sorte) => ({ model: m.id, max_tokens: max, messages: [{ role: "system", content: systeme }, ...fil], ...(simple || !m.muet ? {} : { reasoning: { effort: "none" } }), ...(sorte === "gratuit" ? {} : { provider: { data_collection: "deny", max_price: PRIX_MAX } }) }),
    lit: (j) => texteDe((((j.choices || [])[0] || {}).message || {}).content),
  },
};

// Ce qu'une réponse refusée veut dire : combien de temps on n'insiste pas, et ce qu'Iris affiche, une fois
const MIN = 60e3, H1 = 3600e3;
function panne(f, status, corps, attente) {
  const e = (corps && corps.error) || {}, code = String(e.code || e.type || ""), dit = `${code} ${e.message || (corps && (corps.detail || corps.message)) || ""}`;
  if (/subscription_sharing_usage_limit/.test(code)) return { quoi: "limite", ms: H1, dit: "La limite que tu as donnée à Helm dans ChatGPT est atteinte, ou celle de ton abonnement." };
  if (/subscription_sharing_user_not_eligible/.test(code)) return { quoi: "abonnement", ms: H1, dit: "ChatGPT ne permet pas à ce compte de servir dans une autre appli." };
  if (status === 402 || /credit balance|insufficient_quota|credit_balance|spend_limit|usage_limit/i.test(dit)) return { quoi: "credit", ms: H1, dit: `Plus de crédit chez ${f.nom}, ou ta limite de dépense est atteinte.` };
  if (status === 401 || (status === 403 && f !== F.openrouter)) return { quoi: "cle", ms: H1, dit: f.compte || f.page ? `${f.nom} demande de te reconnecter.` : `${f.nom} refuse ta clé.` };
  if (status === 429 && f === F.openrouter && attente > 900) return { quoi: "gratuit", ms: Math.min(24 * H1, attente * 1000), dit: "Tes demandes gratuites chez OpenRouter sont finies pour aujourd'hui." };
  if (status === 429) return { quoi: "vite", ms: Math.min(10 * MIN, Math.max(MIN, attente * 1000)), dit: `${f.nom} demande de ralentir.` };
  return { quoi: "panne", ms: MIN, dit: `${f.nom} ne répond pas correctement (${status}).` };
}

class IaLigne {
  // ouvre : la page de connexion, dans le navigateur. essai : l'adresse d'un faux service sur ce PC (démonstration seulement)
  constructor({ settings, ouvre, essai = "", change = () => {} }) {
    this.settings = settings; this.ouvre = ouvre; this.change = change;
    this.essai = /^http:\/\/127\.0\.0\.1:\d+$/.test(essai) ? essai : "";
    this.modele = {}; // fournisseur → { m, le } : le modèle choisi, revu chaque jour
    this.minute = []; // l'heure des dernières demandes
    this.pause = null; // { quoi, dit, fin }
    this.cours = new Map();
    this.liaison = { etat: "", dit: "" }; // page de connexion : "", attente, erreur
    this.ecartes = new Set(); // modèles qu'OpenRouter n'a pas pu servir, jusqu'au prochain démarrage
  }

  g(p) { return this.settings.get("ligne." + p); }
  adresse(f, quoi = "api") { return this.essai ? `${this.essai}/${quoi}/${f.nom.toLowerCase()}` : f[quoi]; }

  // ------------------------------------------------------------------ état
  relie(qui) { return qui === "chatgpt" ? !!(this.settings.secrets || {}).iaChatgpt : !!(F[qui] && (this.settings.secrets || {})[F[qui].secret]); }
  accepte(qui) { return this.g("accord") === `${qui}:${VERSION}`; }
  faites() { const c = this.g("compte") || {}; return c.jour === jour() ? Number(c.n) || 0 : 0; }
  plafond() { const p = Number(this.g("plafond")); return PALIERS.includes(p) ? p : PALIERS[0]; }
  sorte(qui = this.g("qui")) { const l = (F[qui] && F[qui].sortes) || [""]; return l.includes(this.g("modele")) ? this.g("modele") : l[0]; } // petit ou gratuit, chez OpenRouter
  enPause() { if (this.pause && (Date.now() >= this.pause.fin || this.pause.sorte !== this.sorte())) this.pause = null; return this.pause; }
  choisie() { return this.settings.get("assistant.iaOu") === "ligne"; }
  pret() { const q = this.g("qui"); return this.choisie() && !!F[q] && this.accepte(q) && this.relie(q) && !this.enPause() && this.faites() < this.plafond(); }
  etat() {
    const q = F[this.g("qui")] ? this.g("qui") : "", p = this.enPause();
    return {
      choisie: this.choisie(), qui: q, nom: q ? F[q].nom : "", compte: !!(q && F[q].compte), gratuit: this.sorte() === "gratuit", accord: !!q && this.accepte(q), relie: Object.fromEntries(Object.keys(F).map((k) => [k, this.relie(k)])),
      pret: this.pret(), faites: this.faites(), plafond: this.plafond(), paliers: PALIERS.map((n) => ({ n, prix: n * 31 * COUT })), pause: p ? { quoi: p.quoi, dit: p.dit } : null,
      modele: q && this.modele[q] ? this.modele[q].m.id : "", liaison: this.liaison, client: !!this.g("client"), adresse: q === "chatgpt" && this.jetons() ? this.jetons().nom || "" : "",
    };
  }
  dis() { this.change(this.etat()); }

  // L'avertissement lu et accepté, pour ce fournisseur. Un autre fournisseur : il est montré à nouveau
  accord(qui, plafond) {
    if (!F[qui]) return this.etat();
    this.settings.set("ligne.accord", `${qui}:${VERSION}`); this.settings.set("ligne.qui", qui); this.regle(plafond);
    this.pause = null;
    return this.etat();
  }
  regle(plafond) { if (PALIERS.includes(Number(plafond))) this.settings.set("ligne.plafond", Number(plafond)); return this.etat(); }

  // ------------------------------------------------------------------ clé (Mistral, Claude)
  // Essayée d'abord, sans rien dépenser (la liste des modèles est gratuite) ; gardée seulement si elle est bonne
  async pose(qui, cle) {
    const f = F[qui], c = String(cle || "").replace(/\s+/g, "");
    if (!f || !f.secret || f.page) return { ok: false, msg: "Fournisseur inconnu" };
    if (!this.accepte(qui)) return { ok: false, msg: "Lis d'abord l'avertissement" };
    if (!/^[\x21-\x7e]{16,400}$/.test(c)) return { ok: false, msg: "Ça ne ressemble pas à une clé : copie-la en entier" };
    try { await this.choisit(qui, c); } catch (e) { return { ok: false, msg: e.status === 401 || e.status === 403 ? `${f.nom} refuse cette clé` : e.status ? `${f.nom} répond ${e.status} : réessaie plus tard` : `${f.nom} ne répond pas. Internet est coupé ?` }; }
    this.settings.setSecret(f.secret, c); this.pause = null; this.dis();
    return { ok: true, msg: `${f.nom} est relié` };
  }

  // Effacée de ce PC. ChatGPT : la session est aussi fermée chez OpenAI
  async oublie(qui) {
    this.stop(); delete this.modele[qui]; this.pause = null;
    if (F[qui] && F[qui].page) this.annule();
    if (qui !== "chatgpt") { if (F[qui]) this.settings.setSecret(F[qui].secret, ""); this.dis(); return { ok: true, msg: "Clé effacée de ce PC" }; }
    const j = this.jetons();
    this.arretLiaison(); this.liaison = { etat: "", dit: "" };
    this.settings.setSecret("iaChatgpt", ""); this.dis();
    if (!j || !j.renouvelle) return { ok: true, msg: "ChatGPT est délié" };
    try {
      const c = await this.config();
      const r = await this.formulaire(c.revocation_endpoint, { token: j.renouvelle, token_type_hint: "refresh_token", client_id: j.client });
      if (r.status !== 200) throw new Error("HTTP " + r.status);
      return { ok: true, msg: "ChatGPT est délié" };
    } catch { return { ok: true, msg: "Délié ici. Pense à déconnecter Helm dans les réglages de ChatGPT" }; }
  }

  // Le modèle : la liste vient du fournisseur, on prend le plus petit qu'il propose. Revu chaque jour
  async choisit(qui, cle) {
    const f = F[qui], la = this.modele[qui], sorte = this.sorte(qui);
    if (la && la.le === jour() && la.sorte === sorte && !cle) return la.m;
    const h = f.compte ? { Authorization: "Bearer " + (await this.jeton()) } : f.entetes(cle || this.settings.secret(f.secret));
    const r = await requete(this.adresse(f) + "/v1/models" + (qui === "claude" ? "?limit=100" : ""), { entetes: h, delai: 10000, max: 4e6 });
    if (r.status !== 200) throw Object.assign(new Error("HTTP " + r.status), { status: r.status, corps: objet(r.texte) });
    const l = f.liste(objet(r.texte) || {}, sorte).filter((m) => typeof m.id === "string" && !this.ecartes.has(m.id));
    const m = f.modeles.map((re) => l.find((x) => re.test(x.id))).find(Boolean) || (f.compte ? l[l.length - 1] : null);
    if (!m) throw Object.assign(new Error("aucun modèle utilisable"), { status: 404 });
    this.modele[qui] = { m, le: jour(), sorte };
    console.log(`[ia en ligne] ${f.nom}, modèle ${m.id}`);
    return m;
  }

  // ------------------------------------------------------------------ demandes
  stop(id = null) { for (const [k, c] of this.cours) if (id == null || k === id) c.abort(); }

  // quoi : « comprend » (un code de la liste fermée) ou « repond » (une réplique). fil : l'échange en cours, le dernier message est du joueur
  // → { ok, text }, ou { ok: false, raison, dit } ; dit : une seule fois par ennui, à afficher
  async demande(quoi, { systeme = "", fil = [], id = null, ms = 8000 } = {}) {
    if (!MOTS[quoi] || !this.choisie()) return { ok: false, raison: "coupée" };
    const qui = this.g("qui"), f = F[qui];
    if (!f || !this.accepte(qui) || !this.relie(qui) || this.enPause()) return { ok: false, raison: "pas prête" };
    if (this.faites() >= this.plafond()) return this.rate({ quoi: "plafond", ms: 0, dit: `Ton plafond du jour est atteint : ${this.plafond()} demandes. Iris reprend ses phrases à elle jusqu'à demain.` });
    this.minute = this.minute.filter((t) => Date.now() - t < MIN);
    if (this.minute.length >= PAR_MINUTE) return { ok: false, raison: "trop vite" };
    const s = String(systeme).slice(0, LONG - 1000), l = this.borne(fil, LONG - s.length);
    if (!l.length) return { ok: false, raison: "vide" };
    const no = id ?? "l" + Date.now(), coupe = new AbortController(), t0 = Date.now(), t = setTimeout(() => { coupe.tard = true; coupe.abort(); }, Math.min(20000, Number(ms) || 8000));
    this.cours.set(no, coupe);
    try {
      const m = await this.choisit(qui);
      const brut = f.compte ? await this.abonnement(f, m, s, l, coupe.signal) : await this.cle(f, m, s, l, MOTS[quoi], coupe.signal);
      console.log(`[ia en ligne] réponse de ${f.nom} en ${Date.now() - t0} ms (${this.faites()} sur ${this.plafond()} aujourd'hui)`);
      const text = quoi === "comprend" ? String(brut).trim().slice(0, 60) : replique(brut);
      this.dernier = "";
      const avis = this.faites() >= this.plafond() ? `C'était la dernière demande du jour : ton plafond de ${this.plafond()} est atteint. Iris reprend ses phrases à elle jusqu'à demain.` : "";
      return text ? { ok: true, text, avis } : { ok: false, raison: "vide", dit: avis };
    } catch (e) {
      if (coupe.signal.aborted) { console.log(`[ia en ligne] ${coupe.tard ? "trop lente, abandonnée" : "arrêtée"} après ${Date.now() - t0} ms`); return { ok: false, raison: coupe.tard ? "lente" : "arrêtée" }; }
      return this.rate(e.panne || (e.status ? panne(f, e.status, e.corps, e.attente || 0) : { quoi: "internet", ms: MIN, dit: `${f.nom} ne répond pas. Internet est coupé ?` }));
    } finally { clearTimeout(t); this.cours.delete(no); this.dis(); }
  }
  // Le début de l'échange tombe d'abord ; la dernière phrase du joueur reste, coupée s'il le faut
  borne(fil, place) {
    const l = [];
    for (const m of (Array.isArray(fil) ? fil : []).slice(-9).reverse()) {
      const c = String((m && m.content) || "").slice(0, l.length ? 400 : 4000).slice(0, place);
      if (!c || !["user", "assistant"].includes(m.role) || (l.length && place < c.length + 200)) break;
      l.unshift({ role: m.role, content: c }); place -= c.length;
    }
    while (l.length && l[0].role !== "user") l.shift();
    return l;
  }
  rate(p) {
    const deja = this.dernier === p.quoi && Date.now() - this.dernierLe < H1; // le même ennui ne se répète pas
    this.dernier = p.quoi; this.dernierLe = Date.now();
    if (p.ms) this.pause = { quoi: p.quoi, dit: p.dit, fin: Date.now() + p.ms, sorte: this.sorte() };
    console.warn(`[ia en ligne] ${p.quoi}`);
    return { ok: false, raison: p.quoi, dit: deja ? "" : p.dit };
  }
  // Comptée avant de partir : même perdue en route, elle a pu être facturée
  compte() { this.minute.push(Date.now()); this.settings.set("ligne.compte", { jour: jour(), n: this.faites() + 1 }); }

  async cle(f, m, s, l, max, signal) {
    const h = { ...f.entetes(this.settings.secret(f.secret)), "Content-Type": "application/json" };
    for (const simple of m.simple ? [true] : [false, true]) {
      this.compte();
      const r = await requete(this.adresse(f) + f.chemin, { methode: "POST", entetes: h, corps: JSON.stringify(f.corps(m, s, l, max, simple, this.sorte())), delai: 20000, max: 1e6, signal });
      const j = objet(r.texte) || {}, faute = r.status === 200 && (j.error || ((j.choices || [])[0] || {}).error); // OpenRouter peut dire 200, puis une panne
      if (r.status === 200 && !faute) { if (simple) m.simple = true; return f.lit(j); }
      const status = faute ? Number(faute.code) || 500 : r.status, reprise = (Number(r.headers["x-ratelimit-reset"]) - Date.now()) / 1000;
      const e = Object.assign(new Error("HTTP " + status), { status, corps: faute ? { error: faute } : j, attente: Number(r.headers["retry-after"]) || (reprise > 0 ? reprise : 0) });
      if (f === F.openrouter && [404, 502, 503].includes(status)) { this.ecartes.add(m.id); delete this.modele.openrouter; } // personne pour ce modèle : un autre la prochaine fois
      // Une option que ce modèle ne connaît pas : une fois sans elle, si le plafond le permet encore
      if (simple || ![400, 422].includes(status) || panne(f, status, e.corps, 0).quoi !== "panne" || this.faites() >= this.plafond()) throw e;
    }
  }

  // ChatGPT : la réponse arrive par morceaux, et ne compte que terminée (« response.completed »)
  async abonnement(f, m, s, l, signal) {
    const effort = ["none", "minimal", "low"].find((x) => (m.efforts || []).includes(x));
    const corps = { model: m.id, instructions: s, input: l, store: false, stream: true, ...(effort ? { reasoning: { effort } } : {}) };
    const jeton = await this.jeton();
    this.compte();
    let texte = "", fini = false, faute = null;
    const r = await requete(this.adresse(f) + "/v1/responses", { methode: "POST", entetes: { Authorization: "Bearer " + jeton, "Content-Type": "application/json", Accept: "text/event-stream" }, corps: JSON.stringify(corps), delai: 20000, max: 1e6, signal,
      parLigne: (x) => {
        const e = x.startsWith("data:") ? objet(x.slice(5)) : null;
        if (!e) return;
        if (e.type === "response.output_text.delta") texte += e.delta || "";
        else if (e.type === "response.completed") fini = true;
        else if (e.type === "response.failed" || e.type === "error") faute = { error: (e.response && e.response.error) || e.error || e };
      } });
    if (r.status !== 200) throw Object.assign(new Error("HTTP " + r.status), { status: r.status, corps: objet(r.texte), attente: Number(r.headers["retry-after"]) || 0 });
    if (faute) throw Object.assign(new Error("réponse refusée"), { status: 500, corps: faute });
    return fini ? texte : "";
  }

  // ------------------------------------------------------------------ pages de connexion : ChatGPT, OpenRouter
  jetons() { return objet(this.settings.secret("iaChatgpt")); }
  async formulaire(url, champs) { const r = await requete(url, { methode: "POST", corps: new URLSearchParams(champs).toString(), entetes: { "Content-Type": "application/x-www-form-urlencoded" }, delai: 15000, max: 1e6 }); return { status: r.status, json: objet(r.texte) }; }
  async lis(url) { const r = await requete(url, { delai: 10000, max: 1e6 }); const j = objet(r.texte); if (r.status !== 200 || !j) throw new Error("HTTP " + r.status); return j; }
  async config() { return (this.conf ||= await this.lis(this.adresse(F.chatgpt, "auth") + "/.well-known/openid-configuration")); }
  arretLiaison() { clearTimeout(this.liaisonT); if (this.serveur) { try { this.serveur.close(); } catch {} this.serveur = null; } }

  // Attend le retour d'une page de connexion, sur ce PC seulement. traite(p, page) : p lit un champ de l'adresse, page répond au navigateur → l'adresse du retour
  async attends(etat, traite, hote = "127.0.0.1") {
    this.arretLiaison();
    const serveur = this.serveur = http.createServer(async (rq, rs) => {
      const u = new URL(rq.url, "http://127.0.0.1");
      if (u.pathname !== RETOUR) { rs.writeHead(404); return rs.end(); }
      const p = (k) => u.searchParams.get(k) || "";
      const page = (t) => { rs.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); rs.end(`<!doctype html><meta charset="utf-8"><title>Helm</title><body style="font-family:sans-serif;background:#0b0f16;color:#e6edf3;display:grid;place-items:center;height:90vh"><div><h2>${t}</h2><p>Tu peux fermer cet onglet.</p></div>`); };
      if (p("state") !== etat && !(hote === "localhost" && p("error"))) return page("Réponse inattendue."); // OpenRouter ne rend pas l'état quand on refuse
      try { await traite(p, page); } catch (e) { page("La connexion n'a pas abouti."); this.finLiaison("erreur", e.message); }
    });
    const ecoute = (port) => new Promise((ok, ko) => { serveur.once("error", ko); serveur.listen(port, "127.0.0.1", () => { serveur.removeListener("error", ko); ok(); }); });
    try { await ecoute(PORT).catch(() => ecoute(0)); } catch (e) { this.finLiaison("erreur", e.message); throw e; }
    this.liaisonT = setTimeout(() => this.finLiaison("erreur", "Délai dépassé : recommence"), 5 * MIN);
    this.liaison = { etat: "attente", dit: "" }; this.dis();
    return `http://${hote}:${serveur.address().port}${RETOUR}`;
  }
  finLiaison(etat, dit) { this.arretLiaison(); this.liaison = { etat, dit }; this.dis(); }

  // OpenRouter : leur page fait une clé pour Helm, avec la limite de dépense que le joueur y laisse. Aucune clé à copier
  async connecteOpenrouter() {
    const f = F.openrouter, etat = b64url(crypto.randomBytes(18)), preuve = b64url(crypto.randomBytes(48));
    if (!this.accepte("openrouter")) return { ok: false, msg: "Lis d'abord l'avertissement" };
    const retour = await this.attends(etat, async (p, page) => {
      if (p("error") || !p("code")) { page("Connexion refusée."); return this.finLiaison("erreur", "Connexion refusée dans OpenRouter"); }
      const r = await requete(this.adresse(f) + "/v1/auth/keys", { methode: "POST", entetes: { "Content-Type": "application/json" }, corps: JSON.stringify({ code: p("code"), code_verifier: preuve, code_challenge_method: "S256" }), delai: 15000, max: 1e6 });
      const cle = String((objet(r.texte) || {}).key || "");
      if (r.status !== 200 || !/^[\x21-\x7e]{16,400}$/.test(cle)) throw new Error("OpenRouter répond " + r.status);
      this.settings.setSecret(f.secret, cle); this.pause = null; delete this.modele.openrouter;
      page("Helm est relié à OpenRouter."); this.finLiaison("", "");
    }, "localhost"); // le seul nom de ce PC que leur page accepte
    const q = new URLSearchParams({ callback_url: retour, code_challenge: b64url(crypto.createHash("sha256").update(preuve).digest()), code_challenge_method: "S256", key_label: "Helm", limit: String(CREDIT), state: etat });
    await this.ouvre(`${this.adresse(f, "auth")}/auth?${q}`);
    return { ok: true };
  }

  // Ouvre la page d'OpenAI dans le navigateur, et attend le retour sur ce PC. autre : un autre compte que la dernière fois
  async connecte(autre = false) {
    if (!this.accepte("chatgpt")) return { ok: false, msg: "Lis d'abord l'avertissement" };
    if (!this.g("hote")) this.settings.set("ligne.hote", "urn:uuid:" + crypto.randomUUID()); // ce PC, sans rien dire de lui
    const connu = autre ? "" : this.g("client"), etat = b64url(crypto.randomBytes(18)), nonce = b64url(crypto.randomBytes(18)), preuve = b64url(crypto.randomBytes(48));
    const base = this.adresse(F.chatgpt, "auth"), api = F.chatgpt.api + "/v1";
    const retour = await this.attends(etat, async (p, page) => {
      if (p("error") || !p("code")) { page("Connexion refusée."); return this.finLiaison("erreur", "Connexion refusée dans ChatGPT"); }
      const client = connu || p("client_id");
      if (!client || client === "dynamic_agent_client" || (connu && p("client_id") && p("client_id") !== connu)) throw new Error("OpenAI n'a pas donné d'identifiant à Helm");
      const r = await this.formulaire(base + "/api/accounts/oauth/token", { grant_type: "authorization_code", client_id: client, code: p("code"), code_verifier: preuve, redirect_uri: retour, resource: api });
      if (r.status !== 200 || !r.json || !r.json.access_token) throw new Error("OpenAI répond " + r.status);
      const qui = await this.identite(r.json.id_token, client, nonce);
      this.settings.set("ligne.client", client);
      if (!String(r.json.scope || "").split(" ").includes(DROIT)) { page("Helm n'a pas le droit d'utiliser ton abonnement."); return this.finLiaison("erreur", "Tu n'as pas permis à Helm d'utiliser ton abonnement : recommence, et accepte cette demande"); }
      this.garde(r.json, { client, sujet: qui.sub, nom: this.cache(qui.email) });
      this.pause = null; delete this.modele.chatgpt;
      page("Helm est relié à ChatGPT."); this.finLiaison("", "");
    });
    const q = new URLSearchParams({
      client_id: connu || "dynamic_agent_client", ext_agent_host_id: this.g("hote"), ...(connu ? {} : { agent_name_hint: "Helm" }), response_type: "code", redirect_uri: retour,
      scope: DROITS, resource: api, state: etat, nonce, code_challenge_method: "S256", code_challenge: b64url(crypto.createHash("sha256").update(preuve).digest()),
    });
    await this.ouvre(`${base}/api/accounts/authorize?${q}`);
    return { ok: true };
  }
  annule() { this.arretLiaison(); this.liaison = { etat: "", dit: "" }; this.dis(); return this.etat(); }

  // Le jeton d'identité est-il bien d'OpenAI, pour Helm, et pour cette connexion ? Signature comprise
  async identite(id, client, nonce) {
    const [t, c, s] = String(id || "").split("."), tete = objet(Buffer.from(t || "", "base64url")), dit = objet(Buffer.from(c || "", "base64url"));
    const conf = await this.config(), cles = (await this.lis(conf.jwks_uri)).keys || [];
    const k = tete && cles.find((x) => x.kid === tete.kid), algo = { RS256: {}, ES256: { dsaEncoding: "ieee-p1363" } }[tete && tete.alg];
    const bon = k && algo && crypto.verify("sha256", Buffer.from(`${t}.${c}`), { key: crypto.createPublicKey({ key: k, format: "jwk" }), ...algo }, Buffer.from(s || "", "base64url"));
    if (!bon || !dit || dit.iss !== conf.issuer || ![].concat(dit.aud).includes(client) || !(dit.exp * 1000 > Date.now() - MIN) || dit.nonce !== nonce || !dit.sub) throw new Error("la réponse d'OpenAI n'a pas pu être vérifiée");
    return dit;
  }
  cache(email) { const [a, b] = String(email || "").split("@"); return b ? `${a.slice(0, 2)}•••@${b}` : ""; } // de quoi reconnaître son compte, sans l'afficher en entier
  garde(j, avant) {
    this.settings.setSecret("iaChatgpt", JSON.stringify({ ...avant, acces: j.access_token, renouvelle: j.refresh_token || avant.renouvelle, fin: Date.now() + (Number(j.expires_in) || 3600) * 1000 - MIN }), false);
  }
  // Un seul renouvellement à la fois : OpenAI n'accepte chaque jeton de renouvellement qu'une fois
  async jeton() {
    const j = this.jetons();
    if (!j) throw Object.assign(new Error("pas relié"), { status: 401 });
    return Date.now() < j.fin ? j.acces : (this.renouv ||= this.renouvelle(j).finally(() => { this.renouv = null; }));
  }
  async renouvelle(j) {
    const r = await this.formulaire(this.adresse(F.chatgpt, "auth") + "/api/accounts/oauth/token", { grant_type: "refresh_token", client_id: j.client, refresh_token: j.renouvelle, resource: F.chatgpt.api + "/v1" });
    const actuel = (this.jetons() || {}).renouvelle === j.renouvelle; // délié pendant ce temps : cette réponse ne compte plus
    if (r.status !== 200 || !r.json || !r.json.access_token) {
      const code = String((r.json && ((r.json.error && r.json.error.code) || r.json.error)) || "");
      if (actuel && /invalid_grant|refresh_token|token_expired/.test(code)) { this.settings.setSecret("iaChatgpt", ""); this.liaison = { etat: "erreur", dit: "Liaison expirée : reconnecte-toi" }; throw Object.assign(new Error("expirée"), { status: 401 }); }
      throw Object.assign(new Error("HTTP " + r.status), { status: r.status === 401 ? 401 : 503, corps: r.json });
    }
    if (!actuel) throw Object.assign(new Error("pas relié"), { status: 401 });
    this.garde(r.json, j);
    return r.json.access_token;
  }
}

module.exports = { IaLigne, PALIERS, VERSION, FOURNISSEURS: Object.keys(F) };
