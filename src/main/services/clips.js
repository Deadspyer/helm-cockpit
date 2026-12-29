// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Clips vidéo (Réglages › Star Citizen › Clips), éteints d'origine. La page filme et code (core/clips.js) ; ici, on range.
//  · Retour en arrière : les dernières minutes, dans des morceaux de dix secondes d'un dossier temporaire. Le plus vieux s'efface au fur
//    et à mesure, tout s'efface en quittant. Garder un clip les recopie dans le dossier du joueur, sans rien recoder.
//  · En direct : un seul fichier, écrit à mesure dans son dossier (services/mp4.js).
// Rien ne sort de ce PC. Une capture de fenêtre ordinaire, comme celle d'un logiciel de diffusion : Helm n'entre pas dans le jeu.
const fs = require("fs");
const fsp = fs.promises;
const path = require("path");
const { EventEmitter } = require("events");
const { desktopCapturer, screen } = require("electron");
const { commande } = require("./outils");
const mp4 = require("./mp4");

const MORCEAU = 10e6; // microsecondes
const RESTE = 2 * 2 ** 30; // place toujours laissée libre sur le disque
const RETARD_MAX = 400 * 2 ** 20; // un disque qui prend ce retard ne suivra pas
const NOM = /^Helm \d{4}-\d\d-\d\d \d\d-\d\d-\d\d(?: \(\d+\))?\.mp4$/;
const deux = (n) => String(n).padStart(2, "0");
const libre = (d) => fsp.statfs(d).then((s) => s.bavail * s.bsize, () => null);

class Clips extends EventEmitter {
  // essai : le titre de la fausse fenêtre de jeu, en démo seulement
  constructor({ settings, temp, videos, demo = false, essai = "" }) {
    super();
    this.settings = settings; this.videos = videos; this.demo = demo; this.essai = essai; this.faits = new Map();
    this.racine = temp; this.temp = path.join(temp, `helm-clips-${process.pid}`);
    this.serie = null; this.p = null; this.morceaux = []; this.no = 0; this.chaine = Promise.resolve(); this.attend = 0; this.direct = null; this.secondes = 0;
    this.nettoie();
  }
  // Restes d'un Helm arrêté net
  async nettoie() {
    for (const n of await fsp.readdir(this.racine).catch(() => [])) {
      const m = /^helm-clips-(\d+)$/.exec(n); if (!m || Number(m[1]) === process.pid) continue;
      try { process.kill(Number(m[1]), 0); } catch (e) { if (e.code === "ESRCH") await fsp.rm(path.join(this.racine, n), { recursive: true, force: true }).catch(() => {}); }
    }
  }

  // ---------------------------------------------------------------- ce qu'on filme
  // La fenêtre du jeu, reconnue par son titre exact : celui que Windows donne pour StarCitizen.exe. Jamais une page web qui parle du jeu
  async source(quoi) {
    if (quoi === "ecran") {
      const id = this.settings.get("hud.ecran"), d = (id && screen.getAllDisplays().find((x) => String(x.id) === String(id))) || screen.getPrimaryDisplay();
      const l = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: 0, height: 0 } }), s = l.find((x) => String(x.display_id) === String(d.id)) || (l.length === 1 ? l[0] : null);
      return s ? { ok: true, id: s.id } : { ok: false, msg: "Écran du jeu introuvable" };
    }
    let titre = this.essai;
    if (!titre) {
      if (this.demo) return { ok: false, msg: "En démo, il n'y a pas de jeu à filmer" };
      const { out } = await commande("tasklist.exe", ["/V", "/FI", "IMAGENAME eq StarCitizen.exe", "/FO", "CSV", "/NH"]).catch(() => ({ out: "" }));
      const m = /"StarCitizen\.exe".*,"([^"]*)"\s*$/im.exec(out); if (!m) return { ok: false, msg: "Star Citizen n'est pas lancé" };
      titre = m[1].trim();
    }
    const l = await desktopCapturer.getSources({ types: ["window"], thumbnailSize: { width: 0, height: 0 } });
    const s = l.find((x) => x.name.trim() === titre) || l.find((x) => /^star citizen$/i.test(x.name.trim()));
    return s ? { ok: true, id: s.id } : { ok: false, msg: "La fenêtre du jeu n'est pas encore là" };
  }

  // ---------------------------------------------------------------- où ça va
  origine() { return path.join(this.videos, "Helm"); }
  dossier() { return this.settings.get("clips.dossier") || this.origine(); }
  // Un dossier où l'on peut écrire. Le sien ne répond plus (disque débranché) : celui d'origine, et on le dit
  async pret() {
    const voulu = this.dossier();
    for (const d of voulu === this.origine() ? [voulu] : [voulu, this.origine()]) {
      try {
        if (d === this.origine()) await fsp.mkdir(d, { recursive: true });
        const f = path.join(d, `.helm-${process.pid}`); await fsp.writeFile(f, ""); await fsp.rm(f, { force: true });
        return { ok: true, d, repli: d !== voulu };
      } catch {}
    }
    return { ok: false, msg: "Impossible d'écrire dans le dossier des clips" };
  }
  async libreDans(d) {
    const t = new Date(), base = `Helm ${t.getFullYear()}-${deux(t.getMonth() + 1)}-${deux(t.getDate())} ${deux(t.getHours())}-${deux(t.getMinutes())}-${deux(t.getSeconds())}`;
    for (let n = 1; ; n++) { const f = path.join(d, `${base}${n > 1 ? ` (${n})` : ""}.mp4`); if (!fs.existsSync(f)) return f; }
  }
  async etat() {
    const d = this.dossier(), place = await libre(fs.existsSync(d) ? d : path.parse(d).root), noms = (await fsp.readdir(d).catch(() => [])).filter((n) => NOM.test(n)).sort().reverse();
    const liste = await Promise.all(noms.slice(0, 6).map(async (n) => { const s = await fsp.stat(path.join(d, n)).catch(() => null); return s && { n, mo: Math.round(s.size / 2 ** 20), at: s.mtimeMs }; }));
    return { dossier: d, origine: d === this.origine(), la: fs.existsSync(d) || d === this.origine(), go: place == null ? null : Math.floor(place / 2 ** 30), total: noms.length, liste: liste.filter(Boolean) };
  }
  fichier(n) { return NOM.test(n) ? this.faits.get(n) || path.join(this.dossier(), n) : null; }
  // Le dossier choisi par le joueur : gardé seulement si l'on peut y écrire
  async choisit(d) {
    const f = path.join(d, `.helm-${process.pid}`);
    try { await fsp.writeFile(f, ""); await fsp.rm(f, { force: true }); } catch { return { ok: false, msg: "Helm ne peut pas écrire dans ce dossier" }; }
    this.settings.set("clips.dossier", d === this.origine() ? "" : d);
    return { ok: true, d };
  }

  // ---------------------------------------------------------------- ce qui arrive de la page
  // b : { serie, sec (retour en arrière voulu), p (les pistes, au début), v: [[octets, heure, clé]], a: [[octets, heure]], d (les données : images, puis son) }
  recoit(b) {
    if (b.serie !== this.serie) { this.serie = b.serie; this.p = null; this.vide(); }
    if (b.p) this.p = b.p;
    this.secondes = b.sec; if (!this.p) return;
    const d = Buffer.from(b.d.buffer, b.d.byteOffset, b.d.byteLength); let o = 0;
    const range = ([n, t, cle]) => { const x = { o, n, t, cle: !!cle }; o += n; return x; }, V = b.v.map(range), A = b.a.map(range);
    if (this.secondes > 0) this.tourne(V, A, d); else if (this.morceaux.length) this.vide();
    if (this.direct) this.suit(V, A, d);
  }
  // Une écriture après l'autre
  ecris(f, n = 0) {
    this.attend += n;
    const r = this.chaine.then(f); this.chaine = r.catch((e) => { console.warn("[clips] écriture :", e.message); this.emit("souci", "disque"); }).finally(() => { this.attend -= n; });
    return r;
  }
  tourne(V, A, d) {
    if (this.attend > RETARD_MAX) { this.vide(); return this.emit("souci", "lent"); }
    let m = this.morceaux[this.morceaux.length - 1]; const fin = V.length ? V[V.length - 1].t : null;
    if (!m || (fin != null && m.t0 != null && fin - m.t0 > MORCEAU)) {
      const f = path.join(this.temp, `${++this.no}.bin`); m = { f, n: 0, V: [], A: [], t0: null, t1: null, tenu: 0, jete: false };
      this.morceaux.push(m); this.ecris(async () => { await fsp.mkdir(this.temp, { recursive: true }); await fsp.writeFile(f, ""); });
    }
    for (const x of V) m.V.push({ ...x, o: x.o + m.n });
    for (const x of A) m.A.push({ ...x, o: x.o + m.n });
    if (V.length) { m.t0 = m.t0 ?? V[0].t; m.t1 = fin; }
    m.n += d.length; this.ecris(() => fsp.appendFile(m.f, d), d.length);
    while (this.morceaux.length > 1 && this.morceaux[1].t0 != null && fin != null && fin - this.morceaux[1].t0 > (this.secondes + 3) * 1e6) this.jette(this.morceaux.shift());
  }
  jette(m) { m.jete = true; if (!m.tenu) this.ecris(() => fsp.rm(m.f, { force: true })); }
  vide() { for (const m of this.morceaux.splice(0)) this.jette(m); }

  // ---------------------------------------------------------------- garder les dernières secondes
  async garde(sec) {
    const l = this.morceaux.slice(), p = this.p, V = l.flatMap((m) => m.V.map((x) => ({ ...x, m })));
    if (!p || V.length < 2) return { ok: false, msg: "Rien à garder pour l'instant" };
    // On part de l'image complète juste avant le moment demandé
    const deb = V[V.length - 1].t - sec * 1e6; let i = -1;
    for (let k = 0; k < V.length; k++) if (V[k].cle && (i < 0 || V[k].t <= deb)) i = k;
    if (i < 0) return { ok: false, msg: "Rien à garder pour l'instant" };
    const v = V.slice(i), a = l.flatMap((m) => m.A.map((x) => ({ ...x, m }))).filter((x) => x.t >= v[0].t - 10667 && x.t <= v[v.length - 1].t);
    const pris = [...new Set([...v, ...a].map((x) => x.m))].sort((x, y) => l.indexOf(x) - l.indexOf(y)); let n = 0;
    for (const m of pris) m.tenu++;
    try {
      const bouts = pris.map((m) => { const de = Math.min(...[v, a].map((e) => e.reduce((q, x) => (x.m === m ? Math.min(q, x.o) : q), Infinity))), b = { m, de, a: m.n - 1, dec: n - de }; n += m.n - de; return b; }), dec = new Map(bouts.map((b) => [b.m, b.dec]));
      const place = (e) => e.map((x) => ({ o: x.o + dec.get(x.m), n: x.n, t: x.t, cle: x.cle })), d = await this.pret(); if (!d.ok) return d;
      const reste = await libre(d.d); if (reste != null && reste - n < RESTE / 4) return { ok: false, msg: "Plus assez de place dans le dossier des clips" };
      await this.chaine;
      const f = await this.libreDans(d.d), part = f + ".part", s = fs.createWriteStream(part);
      try {
        const envoie = (x) => new Promise((ok, non) => s.write(x, (e) => (e ? non(e) : ok())));
        await envoie(mp4.tete(p, place(v), place(a), n));
        for (const b of bouts) for await (const x of fs.createReadStream(b.m.f, { start: b.de, end: b.a, highWaterMark: 2 ** 20 })) await envoie(x);
        await new Promise((ok, non) => s.end((e) => (e ? non(e) : ok()))); await fsp.rename(part, f);
      } catch (e) { s.destroy(); await fsp.rm(part, { force: true }).catch(() => {}); throw e; }
      this.faits.set(path.basename(f), f);
      const dure = (v[v.length - 1].t - v[0].t) / 1e6; console.log(`[clips] gardé : ${dure.toFixed(1)} s, ${Math.round(n / 2 ** 20)} Mo`);
      return { ok: true, n: path.basename(f), sec: Math.round(dure), mo: Math.round(n / 2 ** 20), repli: d.repli };
    } catch (e) { console.warn("[clips] clip raté :", e.message); return { ok: false, msg: "Le clip n'a pas pu être écrit" }; }
    finally { for (const m of pris) { m.tenu--; if (m.jete && !m.tenu) this.ecris(() => fsp.rm(m.f, { force: true })); } }
  }

  // ---------------------------------------------------------------- en direct
  async demarre() {
    if (this.direct) return { ok: true };
    const d = await this.pret(); if (!d.ok) return d;
    const reste = await libre(d.d); if (reste != null && reste < RESTE) return { ok: false, msg: "Plus assez de place dans le dossier des clips" };
    if (this.direct) return { ok: true };
    this.direct = { f: await this.libreDans(d.d), h: null, t0: null, n: 0, V: [], A: [], no: 0, garde: null, repli: d.repli, vuA: Date.now(), serie: null, p: null };
    return { ok: true, repli: d.repli };
  }
  // Un lot est écrit quand le suivant arrive : la dernière image connaît alors sa durée
  suit(V, A, d) {
    const x = this.direct;
    if (x.serie == null) { const k = V.findIndex((v) => v.cle); if (k < 0) return; x.serie = this.serie; x.p = this.p; x.t0 = V[k].t; V = V.slice(k); A = A.filter((a) => a.t >= x.t0 - 10667); }
    if (x.serie !== this.serie) return; // la fenêtre du jeu a changé de taille : le fichier d'avant se termine, la page en demande un autre
    if (x.garde) this.fragmente(x, x.garde, V.length ? V[0].t : null);
    x.garde = { V, A, d };
    if (Date.now() - x.vuA > 20000) { x.vuA = Date.now(); libre(path.dirname(x.f)).then((n) => { if (n != null && n < RESTE && this.direct === x) this.emit("souci", "plein"); }); }
  }
  fragmente(x, { V, A, d }, suivante) {
    if (!V.length && !A.length) return;
    const p = x.p, tete = x.no ? null : mp4.ouvre(p); if (tete) x.n = tete.length;
    const h = mp4.fragment(++x.no, V, A, suivante, x.t0, x.A.length), blocs = [...(tete ? [tete] : []), h]; let o = x.n + h.length;
    for (const [de, vers] of [[V, x.V], [A, x.A]]) for (const e of de) { blocs.push(d.subarray(e.o, e.o + e.n)); vers.push({ o, n: e.n, t: e.t, cle: e.cle }); o += e.n; }
    x.n = o; const b = Buffer.concat(blocs); this.ecris(async () => { x.h = x.h || (await fsp.open(x.f, "w")); await x.h.write(b); }, b.length);
  }
  async arrete() {
    const x = this.direct; this.direct = null; if (!x) return { ok: false, msg: "Aucun enregistrement en cours" };
    if (x.garde) this.fragmente(x, x.garde, null);
    if (!x.V.length) return { ok: false, msg: "Rien n'a été filmé" };
    const fin = mp4.ferme(x.p, x.V, x.A, x.n);
    try { await this.ecris(async () => { await x.h.write(fin.index); await x.h.write(fin.octets, 0, fin.octets.length, fin.place); await x.h.close(); }); }
    catch (e) { return { ok: false, msg: "La fin de l'enregistrement n'a pas pu être écrite" }; }
    this.faits.set(path.basename(x.f), x.f);
    const sec = (x.V[x.V.length - 1].t - x.t0) / 1e6, mo = Math.round((x.n + fin.index.length) / 2 ** 20); console.log(`[clips] enregistrement : ${sec.toFixed(1)} s, ${mo} Mo`);
    return { ok: true, n: path.basename(x.f), sec: Math.round(sec), mo, repli: x.repli };
  }
  // La page est repartie de zéro, ou s'est arrêtée : ce qui est déjà écrit devient un fichier complet
  async repart() { this.vide(); this.serie = this.p = null; if (!this.direct) return null; const r = await this.arrete().catch(() => null); console.log("[clips] la page est repartie : enregistrement terminé"); return r; }
  // Helm va se fermer : demander à la page de finir l'enregistrement, et lui laisser un court moment
  async finit(demande) { if (!this.direct) return; demande(); for (let i = 0; i < 25 && this.direct; i++) await new Promise((r) => setTimeout(r, 100)); }
  // Helm se ferme : l'enregistrement en cours est terminé proprement, et rien ne reste dans le dossier temporaire
  async stop() {
    if (this.direct) await this.arrete().catch(() => {});
    this.vide(); await this.chaine.catch(() => {}); await fsp.rm(this.temp, { recursive: true, force: true }).catch(() => {});
  }
}

module.exports = { Clips };
