// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Notifications par-dessus le jeu (Réglages › Star Citizen › Par-dessus le jeu) : une petite fenêtre transparente, au-dessus des autres,
// sur l'écran où tu joues.
//  - Elle n'est à l'écran que le temps d'un message. Le reste du temps elle est cachée : rien à dessiner sur le jeu.
//  - La souris passe au travers, et elle ne prend jamais le clavier ni le premier plan.
//  - C'est une fenêtre de Windows comme une autre : elle n'entre pas dans le jeu, ne lit et ne change rien chez lui.
//  - Elle est absente des captures d'écran, donc la lecture du scan de minage ne tombe pas dessus. Seule exception : pendant que Helm filme l'écran (clips).
const path = require("path");
const { BrowserWindow, screen, ipcMain } = require("electron");

const LARGEUR = 27, HAUTEUR = 26; // de la fenêtre, en rem
const REM = 14.5 / 1080; // taille du texte : une part de la hauteur de l'écran
const BORD = 0.012; // marge avec le bord de l'écran, en part de sa hauteur
const REPOS_MS = 30 * 60e3; // sans message depuis ce temps, la fenêtre se ferme et rend sa mémoire
const TYPES = new Set(["iris", "alerte", "note"]), NIVEAUX = new Set(["danger", "warn", "bad", "ok", "good"]);

const IMAGES = /^(images\/(iris|stations)\/[\w-]+\.webp|data:image\/webp;base64,[A-Za-z0-9+/=]{1,60000})$/; // un visage de Helm, ou la vignette de l'œil d'Iris

const part = (v, d) => (Number.isFinite(Number(v)) && v !== null ? Math.max(0, Math.min(1, Number(v))) : d);
const texte = (v, max) => String(v == null ? "" : v).slice(0, max);
// Un message de la page, réduit à ce que la fenêtre sait montrer
function propre(m) {
  if (!m || !TYPES.has(m.type)) return null;
  const o = { type: m.type, titre: texte(m.titre, 80), texte: texte(m.texte, 500), lv: NIVEAUX.has(m.lv) ? m.lv : "", ico: /^[A-Za-z]{1,20}$/.test(m.ico || "") ? m.ico : "",
    img: IMAGES.test(m.img || "") ? m.img : "", acc: /^\d{1,3}, \d{1,3}, \d{1,3}$/.test(m.acc || "") ? m.acc : "",
    reponses: Array.isArray(m.reponses) ? m.reponses.slice(0, 5).map((r) => texte(r, 40)) : [], ms: Math.max(1000, Math.min(20000, Number(m.ms) || 6000)) };
  return o.titre || o.texte ? o : null;
}

class Hud {
  // ecran : essais seulement, un écran inventé hors de la vue
  constructor({ settings, ecran = null }) {
    this.settings = settings; this.essai = ecran;
    this.win = null; this.pret = null; this.n = 0; this.fin = 0; this.pos = null;
    this.surVide = (e, n) => { if (this.win && !this.win.isDestroyed() && e.sender === this.win.webContents && n === this.n) this.cache(); };
    ipcMain.on("hud:vide", this.surVide);
  }
  actif() { return this.settings.get("hud.on") === true; }
  // Helm filme l'écran (services/clips.js) : la fenêtre doit y être. Sinon, absente des captures
  expose(oui) { this.expo = oui; if (this.win && !this.win.isDestroyed()) this.win.setContentProtection(!oui); }

  // ---------------------------------------------------------------- place et allure
  ecran() {
    if (this.essai) return this.essai;
    const id = this.settings.get("hud.ecran");
    return (id && screen.getAllDisplays().find((d) => String(d.id) === String(id))) || screen.getPrimaryDisplay();
  }
  mesures() {
    const b = this.ecran().bounds, p = this.pos || this.settings.get("hud.pos") || {}, x = part(p.x, 1), y = part(p.y, 0.5);
    const rem = b.height * REM * (Number(this.settings.get("hud.taille")) || 1), m = Math.round(b.height * BORD);
    const w = Math.round(Math.min(LARGEUR * rem, b.width * 0.9)), h = Math.round(Math.min(HAUTEUR * rem, b.height * 0.9));
    return { b, x, y, w, h, m, rem, ou: { x: Math.round(b.x + m + x * (b.width - w - 2 * m)), y: Math.round(b.y + m + y * (b.height - h - 2 * m)), width: w, height: h } };
  }
  // Pour la miniature des réglages : l'écran, et la place que prend le bloc dessus
  etat() { const e = this.mesures(); return { ecran: { w: e.b.width, h: e.b.height }, bloc: { w: e.w, h: e.h, m: e.m }, visible: !!this.win && !this.win.isDestroyed() && this.win.isVisible() }; }
  allure(e = this.mesures()) { return { rem: e.rem, x: e.x, y: e.y, transparence: part(this.settings.get("hud.transparence"), 0.15) }; }
  place() {
    const e = this.mesures();
    this.win.setBounds(e.ou);
    return this.allure(e);
  }

  // ---------------------------------------------------------------- la fenêtre
  fenetre() {
    clearTimeout(this.repos);
    if (this.win && !this.win.isDestroyed()) return this.win;
    const w = this.win = new BrowserWindow({
      ...this.mesures().ou, show: false, frame: false, transparent: true, backgroundColor: "#00000000", hasShadow: false, title: "Helm, notifications",
      type: "toolbar", focusable: false, skipTaskbar: true, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, alwaysOnTop: true,
      webPreferences: { preload: path.join(__dirname, "..", "..", "preload-hud.js"), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false },
    });
    w.setIgnoreMouseEvents(true);
    w.setAlwaysOnTop(true, "screen-saver");
    w.setContentProtection(!this.expo);
    w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    w.webContents.on("will-navigate", (e) => e.preventDefault());
    w.webContents.on("console-message", (e, level, message) => { if (level >= 2) console.warn("[hud]", message); });
    w.webContents.on("render-process-gone", (e, d) => { console.error(`[hud] arrêtée : ${d.reason}`); if (this.win === w) this.ferme(); });
    this.pret = new Promise((ok) => w.webContents.once("did-finish-load", ok));
    w.loadFile(path.join(__dirname, "..", "..", "ui", "hud.html"));
    return w;
  }
  cache() {
    clearTimeout(this.secours); this.fin = 0;
    if (!this.win || this.win.isDestroyed()) return;
    this.win.hide();
    clearTimeout(this.repos); this.repos = setTimeout(() => this.ferme(), REPOS_MS);
  }
  ferme() {
    clearTimeout(this.secours); clearTimeout(this.repos); this.fin = 0; this.pos = null;
    const w = this.win; this.win = null;
    if (w && !w.isDestroyed()) w.destroy();
  }
  stop() { this.ferme(); ipcMain.removeListener("hud:vide", this.surVide); }

  // ---------------------------------------------------------------- les messages
  montre(m) {
    const p = this.actif() ? propre(m) : null;
    if (!p) return;
    const w = this.fenetre(), n = ++this.n;
    this.pret.then(() => {
      if (this.win !== w || w.isDestroyed() || !this.actif()) return;
      w.webContents.send("hud:montre", { ...p, n, allure: this.place() });
      if (!w.isVisible()) w.showInactive();
      w.setAlwaysOnTop(true, "screen-saver"); // le jeu, relancé ou remis devant, a pu passer dessus
      // Filet : même si la page se tait, la fenêtre ne reste pas à l'écran
      this.fin = Math.max(this.fin, Date.now() + p.ms + 2500);
      clearTimeout(this.secours); this.secours = setTimeout(() => this.cache(), this.fin - Date.now());
    });
  }
  retire(type) { if (this.win && !this.win.isDestroyed() && TYPES.has(type)) this.pret.then(() => { if (this.win && !this.win.isDestroyed()) this.win.webContents.send("hud:retire", type); }); }
  // Pendant qu'on glisse le bloc dans les réglages : la fenêtre suit le doigt, sans rien enregistrer
  suit(p) { if (!p) return; this.pos = { x: part(p.x, 1), y: part(p.y, 0.5) }; this.rafraichit(); }
  rafraichit() { if (this.win && !this.win.isDestroyed() && this.win.isVisible()) this.win.webContents.send("hud:allure", this.place()); }
  // Suit les réglages : à rappeler quand ils changent
  applique() { this.pos = null; if (this.actif()) this.rafraichit(); else this.ferme(); }
}

module.exports = { Hud };
