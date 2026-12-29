// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Iris n'obéit qu'à ma voix » : compare chaque phrase entendue à l'empreinte de la voix du pilote.
// L'empreinte (256 nombres) s'apprend en lisant un texte pendant une minute. Elle est chiffrée par Windows,
// ne sort jamais de ce PC et ne revient jamais à la page. Aucun enregistrement n'est gardé.
// Moteur : voix/empreinte.py (WeSpeaker, processeur), avec le Python de la voix naturelle de Helm.
// Ce n'est pas un verrou de sécurité : une voix très proche ou un enregistrement peuvent passer.
const { spawn } = require("child_process");
const { EventEmitter } = require("events");
const fs = require("fs");
const path = require("path");
const { lignesJson } = require("./outils");

const HERE = path.join(__dirname, "..", "voix");
const SCRIPT = path.join(HERE, "empreinte.py"), MODELE = path.join(HERE, "empreinte.onnx");
const MINI = 35; // secondes de voix nécessaires pour apprendre
const NIVEAUX = { souple: -0.07, normal: 0, strict: 0.07 };
const COURT = 0.9; // moins d'une seconde de parole : trop peu pour trancher

const lire = (b64) => { const b = Buffer.from(b64, "base64"); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const ecrire = (v) => Buffer.from(new Float32Array(v).buffer).toString("base64");
const produit = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
function centre(l) {
  const c = new Float32Array(256);
  for (const [e, p] of l) for (let i = 0; i < 256; i++) c[i] += e[i] * p;
  const n = Math.sqrt(produit(c, c)) || 1;
  return c.map((x) => x / n);
}
const borne = (x, a, b) => Math.max(a, Math.min(b, x));

class MaVoix extends EventEmitter {
  constructor(python) {
    super();
    this.py = python;
    this.proc = null; this.pret = false; this.attente = new Map(); this.n = 0;
    this.moi = null;      // { e: Float32Array, seuil, sec, at }
    this.lecon = null;    // apprentissage en cours : { l: [], court: [], sec }
    this.echecs = 0;
  }
  dispo() { return fs.existsSync(this.py) && fs.existsSync(MODELE); }
  // « sec » arrondi vers le bas : la page ne croit jamais avoir fini avant que finir() soit d'accord
  status() { return { dispo: this.dispo(), appris: !!this.moi, at: this.moi ? this.moi.at : 0, pret: this.pret, lecon: this.lecon ? { sec: Math.floor(this.lecon.sec), mini: MINI } : null }; }
  publie() { this.emit("status", this.status()); }

  // ---------------------------------------------------------------- empreinte gardée (chaîne chiffrée par les réglages)
  charge(txt) {
    this.moi = null;
    try { const o = txt ? JSON.parse(txt) : null; if (o && o.v === 1) { const e = lire(o.e); if (e.length === 256) this.moi = { e, seuil: Number(o.seuil) || 0.4, sec: o.sec, at: o.at }; } } catch { console.warn("[ma voix] empreinte illisible : à refaire"); }
    this.publie();
  }
  texte() { return this.moi ? JSON.stringify({ v: 1, e: ecrire(this.moi.e), seuil: this.moi.seuil, sec: this.moi.sec, at: this.moi.at }) : ""; }

  // ---------------------------------------------------------------- moteur
  start() {
    if (this.proc || !this.dispo() || this.echecs > 3) return;
    const env = { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONNOUSERSITE: "1" };
    delete env.PYTHONPATH; delete env.PYTHONHOME;
    const p = spawn(this.py, ["-I", "-B", "-u", SCRIPT, MODELE], { cwd: HERE, windowsHide: true, stdio: ["pipe", "pipe", "ignore"], env });
    this.proc = p;
    p.stdin.on("error", () => {});
    lignesJson(p.stdout, (r) => {
      if (r.pret) { this.pret = true; this.echecs = 0; this.publie(); return; }
      const f = this.attente.get(r.id);
      if (f) { this.attente.delete(r.id); f(r); }
    });
    const fin = () => { if (this.proc !== p) return; this.proc = null; this.pret = false; this.echecs++; for (const f of this.attente.values()) f(null); this.attente.clear(); this.publie(); };
    p.on("exit", fin); p.on("error", fin);
  }
  stop() { const p = this.proc; this.proc = null; this.pret = false; for (const f of this.attente.values()) f(null); this.attente.clear(); if (p) { try { p.stdin.end(); p.kill(); } catch {} } }
  demande(q, ms = 6000) {
    this.start();
    if (!this.proc) return Promise.resolve(null);
    return new Promise((ok) => {
      const id = ++this.n, t = setTimeout(() => { this.attente.delete(id); ok(null); }, ms);
      this.attente.set(id, (r) => { clearTimeout(t); ok(r); });
      this.proc.stdin.write(JSON.stringify({ id, ...q }) + "\n");
    });
  }

  // ---------------------------------------------------------------- vérification d'une phrase
  // « oui », « non », « doute » (trop court ou entre les deux), « panne » (moteur absent : personne ne passe)
  async verifie(pcm, niveau = "normal") {
    if (!this.moi) return { v: "oui", s: null };
    const r = await this.demande({ pcm: Buffer.from(pcm).toString("base64") });
    if (!r) return { v: "panne", s: null };
    if (!r.ok) return { v: "doute", s: null, sec: r.s || 0 };
    const s = produit(this.moi.e, lire(r.e)), court = r.s < COURT, seuil = this.moi.seuil + (NIVEAUX[niveau] || 0) - (court ? 0.05 : 0);
    const v = s >= seuil ? "oui" : s >= seuil - (court ? 0.18 : 0.1) ? "doute" : "non";
    return { v, s: Math.round(s * 100) / 100, sec: r.s };
  }

  // ---------------------------------------------------------------- apprentissage
  debut() { this.lecon = { l: [], court: [], sec: 0 }; this.echecs = 0; this.start(); this.publie(); return this.status(); }
  annule() { this.lecon = null; this.publie(); return this.status(); }
  async ajoute(pcm) {
    const L = this.lecon;
    if (!L) return this.status();
    const r = await this.demande({ pcm: Buffer.from(pcm).toString("base64"), coupe: 1.6 }, 15000);
    if (r && r.ok && r.s >= 1 && this.lecon === L) {
      L.l.push([lire(r.e), r.s]); L.sec += r.s;
      for (const x of r.l || []) L.court.push(lire(x.e));
    }
    this.publie();
    return this.status();
  }
  // Une autre voix pendant la lecture (quelqu'un, la télé) est écartée ; s'il y en a trop, on recommence
  finir() {
    const L = this.lecon;
    if (!L || L.sec < MINI) return { ok: false, msg: "Il me faut plus de voix : continue la lecture" };
    let c = centre(L.l);
    const bons = L.l.filter(([e]) => produit(e, c) >= 0.5), sec = bons.reduce((a, x) => a + x[1], 0);
    if (sec < L.sec * 0.7) { this.lecon = null; this.publie(); return { ok: false, msg: "J'ai entendu plusieurs voix : recommence au calme" }; }
    c = centre(bons);
    // Seuil réglé sur ta voix : ce que donnent tes propres morceaux courts, moins une marge
    const n = L.court.map((e) => produit(e, c)).filter((s) => s > 0.25).sort((a, b) => a - b), bas = n.length ? n[Math.floor(n.length * 0.1)] : 0.5;
    this.moi = { e: c, seuil: borne(bas - 0.12, 0.34, 0.42), sec: Math.round(sec), at: Date.now() };
    this.lecon = null;
    this.publie();
    return { ok: true, seuil: this.moi.seuil };
  }
  oublie() { this.moi = null; this.lecon = null; this.publie(); }
}

module.exports = { MaVoix, MINI };
