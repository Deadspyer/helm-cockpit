// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La tête haute, par-dessus le jeu. Trois blocs : l'approche (COCKPIT › APPROCHE › TÊTE HAUTE : vitesse, distance au sol, altimètre), le
// cap vers un repère (CARTE › ALLER : ruban ou cible, distance, azimut), et l'œil d'Iris, avec ses sous-titres dessous si on les veut.
// Des fenêtres à part de celle des notifications (services/hud.js), chacune à sa place, et les mêmes règles : la souris passe
// au travers, elle ne prend jamais le clavier, elle n'entre pas dans le jeu, et elle est absente des captures d'écran.
// La page décide quand il y a quelque chose à montrer (core/hud.js, core/hud-oeil.js). Sans nouvelle d'elle, la fenêtre se cache.
const path = require("path");
const { BrowserWindow } = require("electron");

const REM = 14.5 / 1080, BORD = 0.012;
const SILENCE_MS = 2500; // plus d'images depuis ce temps : on cache
const REPOS_MS = 10 * 60e3;

const part = (v, d) => (Number.isFinite(Number(v)) && v !== null ? Math.max(0, Math.min(1, Number(v))) : d);
const nombre = (v) => (Number.isFinite(v) ? v : null);
const NIVEAUX = new Set(["ok", "warn", "bad", "pose"]);
const approche = (e) => ({ alt: nombre(e.alt), haut: nombre(e.haut), vit: Math.min(9999, Math.max(0, nombre(e.vit) || 0)), pose: e.pose === true, niveau: NIVEAUX.has(e.niveau) ? e.niveau : "", mot: String(e.mot || "").slice(0, 20) });

const deg = (v) => (Number.isFinite(v) ? ((v % 360) + 360) % 360 : null);
const cap = (e) => ({ esp: e.esp === true, axe: nombre(e.axe), cap: deg(e.cap), vers: deg(e.vers), km: nombre(e.km), n: String(e.n || "").slice(0, 60), c: /^#[0-9a-f]{6}$/i.test(e.c) ? e.c : "", mot: String(e.mot || "").slice(0, 60), sous: String(e.sous || "").slice(0, 60), env: e.env === true });
// Une image de l'œil (core/oeil-dessin.js) : l'instant, sa voix, sa pupille, sa lumière, ses couleurs et celles d'avant, son regard, ses deux fronts
const suite = (l, n) => (Array.isArray(l) && l.length === n && l.every(Number.isFinite) ? l : null);
function image(i) {
  if (!i || ![i.t, i.e, i.n, i.p, i.l, i.f, i.o].every(Number.isFinite)) return null;
  const b = suite(i.b, 24), c = suite(i.c, 18), g = suite(i.g, 2);
  return b && c && g ? { t: i.t, e: i.e, n: i.n, p: i.p, l: i.l, f: i.f, o: i.o, b, c, g } : null;
}
const oeil = (e) => ({ i: image(e.i), terne: e.terne === true, nom: String(e.nom || "").slice(0, 80), texte: String(e.texte || "").slice(0, 500), reponses: Array.isArray(e.reponses) ? e.reponses.slice(0, 5).map((r) => String(r || "").slice(0, 40)) : [] });
const OEIL = 9, DIT = { l: 26, h: 9.6 }; // l'œil et sa lueur, et la place de ses sous-titres. La taille choisie ne grandit que l'œil
// Chaque bloc : ses réglages (hud.<cle>, <cle>Pos, <cle>Taille), sa taille en rem, sa place d'origine, et ce qu'il laisse passer
const BLOCS = {
  approche: { l: 30, h: 23.7, y: 0.5, titre: "Helm, approach", propre: approche },
  cap: { l: 34, h: 13.5, y: 0.06, titre: "Helm, heading", propre: cap },
  oeil: { x: 0, y: 0.5, titre: "Helm, Iris's eye", propre: oeil, dit: true, part: 700 }, // part : le temps de se refermer avant de disparaître
};

class HudVol {
  // hud : la fenêtre des notifications, pour partager l'écran choisi
  constructor({ settings, hud, quoi = "approche" }) { this.settings = settings; this.hud = hud; this.quoi = quoi; this.bloc = BLOCS[quoi]; this.win = null; this.pret = null; this.pos = null; this.sort = 0; this.place = 1; this.bond = 0; }
  regle(k = "") { return this.settings.get("hud." + this.quoi + k); }
  mesures() {
    const b = this.hud.ecran().bounds, p = this.pos || this.regle("Pos" + (this.place > 1 ? this.place : "")) || {}, x = part(p.x, this.bloc.x ?? 0.5), y = part(p.y, this.bloc.y);
    const taille = Number(this.regle("Taille")) || 1, rem = b.height * REM * (this.bloc.dit ? 1 : taille), m = Math.round(b.height * BORD);
    const o = this.bloc.dit ? OEIL * taille : 0, dit = o && this.regle("Texte") !== false, l = o ? Math.max(o, dit ? DIT.l : 0) : this.bloc.l, ht = o ? o + (dit ? DIT.h : 0) : this.bloc.h;
    const w = Math.round(Math.min(l * rem, b.width * 0.9)), h = Math.round(Math.min(ht * rem, b.height * 0.9));
    return { b, w, h, m, rem, oeil: Math.round(o * rem), ou: { x: Math.round(b.x + m + x * (b.width - w - 2 * m)), y: Math.round(b.y + m + y * (b.height - h - 2 * m)), width: w, height: h } };
  }
  etat() { const e = this.mesures(); return { ecran: { w: e.b.width, h: e.b.height }, bloc: { w: e.w, h: e.h, m: e.m, oeil: e.oeil }, visible: !!this.win && !this.win.isDestroyed() && this.win.isVisible() }; }
  allure(e = this.mesures()) { return { transparence: part(this.settings.get("hud.transparence"), 0.15), rem: e.rem, oeil: e.oeil }; }
  expose(oui) { this.expo = oui; if (this.win && !this.win.isDestroyed()) this.win.setContentProtection(!oui); } // Helm filme l'écran : elle y est

  fenetre() {
    clearTimeout(this.repos);
    if (this.win && !this.win.isDestroyed()) return this.win;
    const w = this.win = new BrowserWindow({
      ...this.mesures().ou, show: false, frame: false, transparent: true, backgroundColor: "#00000000", hasShadow: false, title: this.bloc.titre,
      type: "toolbar", focusable: false, skipTaskbar: true, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: true,
      webPreferences: { preload: path.join(__dirname, "..", "..", "preload-hud.js"), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false },
    });
    w.setIgnoreMouseEvents(true);
    w.setAlwaysOnTop(true, "screen-saver");
    w.setContentProtection(!this.expo);
    w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    w.webContents.on("will-navigate", (e) => e.preventDefault());
    w.webContents.on("console-message", (e, level, message) => { if (level >= 2) console.warn("[tête haute]", message); });
    w.webContents.on("render-process-gone", (e, d) => { console.error(`[tête haute] arrêtée: ${d.reason}`); if (this.win === w) this.ferme(); });
    this.pret = new Promise((ok) => w.webContents.once("did-finish-load", ok));
    w.loadFile(path.join(__dirname, "..", "..", "ui", `hud-${this.quoi}.html`));
    return w;
  }
  // Une image du bloc, ou rien : plus rien à montrer
  montre(e) {
    if (!e) return this.cache();
    const d = this.bloc.propre(e), w = this.fenetre();
    this.voulu = true; this.vue = d;
    if (this.bloc.part) this.saute(e.place === 2 || e.place === 3 ? e.place : 1);
    clearTimeout(this.silence); this.silence = setTimeout(() => this.cache(), SILENCE_MS);
    this.pret.then(() => {
      if (this.win !== w || w.isDestroyed() || !this.voulu || this.bond) return; // en route vers une autre place : il se montre en arrivant
      const entre = !!this.bloc.part && (!w.isVisible() || !!this.sort); // il apparaît, ou revient avant d'être tout à fait parti
      clearTimeout(this.sort); this.sort = 0;
      if (!w.isVisible()) { w.setBounds(this.mesures().ou); w.webContents.send("hud:allure", this.allure()); w.showInactive(); w.setAlwaysOnTop(true, "screen-saver"); }
      w.webContents.send("hud:" + this.quoi, entre ? { ...d, entre } : d);
    });
  }
  // L'œil change de place : il se referme ici, et s'ouvre là-bas
  saute(n) {
    if (n === this.place) return;
    this.place = n;
    if (this.bond || !this.win || this.win.isDestroyed() || !this.win.isVisible() || this.sort) return;
    this.win.webContents.send("hud:" + this.quoi, { part: true });
    this.bond = setTimeout(() => {
      this.bond = 0;
      if (!this.win || this.win.isDestroyed() || !this.voulu) return this.retire();
      this.win.setBounds(this.mesures().ou);
      this.win.webContents.send("hud:" + this.quoi, { ...this.vue, entre: true });
    }, this.bloc.part);
  }
  cache() {
    clearTimeout(this.silence); this.voulu = false;
    if (!this.win || this.win.isDestroyed() || !this.win.isVisible() || this.sort || this.bond) return;
    if (!this.bloc.part) return this.retire();
    this.win.webContents.send("hud:" + this.quoi, { part: true });
    this.sort = setTimeout(() => this.retire(), this.bloc.part);
  }
  retire() {
    this.sort = 0;
    if (!this.win || this.win.isDestroyed()) return;
    this.win.hide();
    clearTimeout(this.repos); this.repos = setTimeout(() => this.ferme(), REPOS_MS);
  }
  ferme() { clearTimeout(this.sort); clearTimeout(this.bond); this.sort = this.bond = 0; clearTimeout(this.silence); clearTimeout(this.repos); this.voulu = false; this.pos = null; const w = this.win; this.win = null; if (w && !w.isDestroyed()) w.destroy(); }
  stop() { this.ferme(); }
  suit(p) { if (!p) return; this.pos = { x: part(p.x, this.bloc.x ?? 0.5), y: part(p.y, this.bloc.y) }; this.rafraichit(); }
  rafraichit() { if (!this.win || this.win.isDestroyed()) return; const e = this.mesures(); this.win.setBounds(e.ou); this.pret.then(() => { if (this.win && !this.win.isDestroyed()) this.win.webContents.send("hud:allure", this.allure()); }); }
  applique() { this.pos = null; if (this.regle() === true) return this.rafraichit(); if (!this.bloc.part) return this.ferme(); this.cache(); setTimeout(() => { if (this.regle() !== true) this.ferme(); }, this.bloc.part + 200); }
}

module.exports = { HudVol };
