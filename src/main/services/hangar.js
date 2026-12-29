// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Mon hangar : tes vaisseaux, lus dans le fichier que tu exportes toi-même du site RSI avec l'extension de navigateur
// Star Citizen Hangar XPLORer (github.com/dolkensp/HangarXPLOR). Helm ne se connecte jamais au site RSI et n'a pas besoin
// de ton compte. Prix, prêts et images viennent des fiches publiques de FleetYards (services/fleetyards.js).
// Les vaisseaux achetés en jeu n'y sont pas : tu les ajoutes à la main, ou Helm te demande quand il te voit piloter un inconnu.
// Ce qui est gardé reste sur ce PC, dans %APPDATA%\helm-panel\hangar : ni numéro de pledge, ni rien d'autre du compte.
const fs = require("fs");
const path = require("path");

const EXTENSION = "bhkgemjdepodofcnmekdobmmbifemhkc";
const SITES = { extension: `https://chromewebstore.google.com/detail/${EXTENSION}`, compte: "https://robertsspaceindustries.com/account/pledges" };
// Navigateurs qui prennent les extensions de Chrome
const NAVIGATEURS = ["Google/Chrome", "Microsoft/Edge", "BraveSoftware/Brave-Browser", "Vivaldi"].map((n) => path.join(process.env.LOCALAPPDATA || "", n, "User Data"));
const MAX = 5e6;

const texte = (v, n = 80) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/\s+/g, " ").trim().slice(0, n) : "");
const mots = (s) => texte(s).toLowerCase().split(/[^a-z0-9]+/).filter((m) => m.length > 1);
// « November 28, 2024 » → « 2024-11-28 »
function jour(v) { const t = Date.parse(texte(v) + " UTC"); return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : ""; }
// « $1,075.00 USD » → 1075
function somme(v) { const n = parseFloat(texte(v).replace(/[^0-9.]/g, "")); return Number.isFinite(n) ? n : null; }
// Durée d'assurance : à vie, ou écrite dans le nom du pledge (« … - 10 Year »)
function assurance(o) { if (o.lti === true) return "vie"; const m = /(\d+)[ -]*(year|month)/i.exec(texte(o.pledge_name, 200)); return m ? m[1] + (/^y/i.test(m[2]) ? " ans" : " mois") : ""; }

// Le fichier de l'extension → tes vaisseaux. Lève une erreur claire si ce n'est pas lui.
function lire(contenu) {
  let l;
  try { l = JSON.parse(String(contenu).replace(/^\uFEFF/, "")); } catch { throw new Error("ce n'est pas un fichier JSON lisible"); }
  if (!Array.isArray(l)) throw new Error("ce fichier ne vient pas de Hangar XPLORer");
  if (!l.length) throw new Error("le fichier est vide : laisse la page My Hangar finir de charger, puis exporte à nouveau");
  const lots = new Map(), out = [];
  for (const o of l) {
    if (!o || typeof o !== "object" || !o.ship_code || (o.entity_type && o.entity_type !== "ship")) continue;
    const nom = texte(o.name) || texte(o.ship_name) || texte(o.ship_code).replace(/^[A-Z]+_/, "").replace(/_/g, " ");
    // Le petit nom donné sur le site remplace « ship_name » : c'en est un s'il ne partage aucun mot avec le vrai nom
    const vrais = new Set([...mots(nom), ...mots(o.ship_code)]), petit = texte(o.ship_name, 40);
    // Vaisseaux d'un même pledge : même lot, et sa valeur ne compte qu'une fois
    const cle = texte(o.pledge_id) || "seul" + out.length;
    if (!lots.has(cle)) lots.set(cle, lots.size);
    out.push({ code: texte(o.ship_code), nom, petit: petit && !mots(petit).some((m) => vrais.has(m)) ? petit : "", marque: texte(o.manufacturer_name), assurance: assurance(o), date: jour(o.pledge_date), valeur: somme(o.pledge_cost), lot: lots.get(cle) });
  }
  if (!out.length) throw new Error("aucun vaisseau dans ce fichier : il ne vient pas de Hangar XPLORer");
  return out;
}

class Hangar {
  constructor(userData, { fleet, telechargements = "", navigateurs = NAVIGATEURS } = {}) {
    this.fichier = path.join(userData, "hangar", "hangar.json");
    this.fleet = fleet; this.telechargements = telechargements; this.navigateurs = navigateurs; this.d = null;
    try { const d = JSON.parse(fs.readFileSync(this.fichier, "utf8")); if (Array.isArray(d.vaisseaux) && d.vaisseaux.length) this.d = d; } catch {}
    // Achetés en jeu, et ceux dont tu as dit « prêté ou loué »
    this.enJeu = path.join(userData, "hangar", "enjeu.json"); this.a = { achats: [], refus: [] };
    try { const a = JSON.parse(fs.readFileSync(this.enJeu, "utf8")); for (const k of ["achats", "refus"]) if (Array.isArray(a[k])) this.a[k] = a[k]; } catch {}
  }
  ecrit(f, o) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + ".tmp", JSON.stringify(o)); fs.renameSync(f + ".tmp", f); }

  // L'extension est-elle posée dans un navigateur ? Son dossier y est ou n'y est pas : rien n'est ouvert ni lu.
  extension() {
    for (const n of this.navigateurs) {
      let profils = [];
      try { profils = fs.readdirSync(n, { withFileTypes: true }).filter((e) => e.isDirectory() && /^(Default|Profile \d+)$/.test(e.name)); } catch { continue; }
      if (profils.some((p) => fs.existsSync(path.join(n, p.name, "Extensions", EXTENSION)))) return true;
    }
    return false;
  }
  // Dernier export posé dans Téléchargements (« shiplist.json », « shiplist (1).json »…)
  export() {
    let mieux = null;
    try {
      for (const f of fs.readdirSync(this.telechargements)) {
        if (!/^shiplist( ?\(\d+\))?\.json$/i.test(f)) continue;
        const s = fs.statSync(path.join(this.telechargements, f));
        if (s.isFile() && s.size <= MAX && (!mieux || s.mtimeMs > mieux.at)) mieux = { nom: f, at: Math.round(s.mtimeMs) };
      }
    } catch {}
    return mieux;
  }
  etat() {
    const e = this.export(), d = this.d;
    return { ok: true, joint: !!d, enJeu: this.a.achats.map((x) => x.id + ":" + (x.prix || 0)).join() + "|" + this.a.refus.length, at: d ? d.at : 0, n: d ? d.vaisseaux.length : 0, extension: this.extension(), export: e, neuf: !!e && (!d || e.at > d.du + 1000) };
  }
  joindre(fichier) {
    try {
      const s = fs.statSync(fichier);
      if (s.size > MAX) throw new Error("fichier trop gros");
      const vaisseaux = lire(fs.readFileSync(fichier, "utf8"));
      this.d = { v: 1, at: Date.now(), du: Math.round(s.mtimeMs), vaisseaux };
      this.ecrit(this.fichier, this.d);
      return { ok: true, n: vaisseaux.length };
    } catch (e) { return { ok: false, msg: e.code === "ENOENT" ? "fichier introuvable" : e.message }; }
  }
  // Le dernier export de Téléchargements, sans passer par la fenêtre de Windows
  prendre() { const e = this.export(); return e ? this.joindre(path.join(this.telechargements, e.nom)) : { ok: false, msg: "aucun export dans Téléchargements" }; }
  oublier() { this.d = null; fs.rmSync(this.fichier, { force: true }); return { ok: true }; } // les vaisseaux achetés en jeu restent

  // ---------------------------------------------------------------- achetés en jeu
  async acheter(slug, prix = null) {
    let e;
    try { e = (await this.fleet.fiches()).find((m) => m.slug === slug); } catch (x) { return { ok: false, msg: x.message }; }
    if (!e) return { ok: false, msg: "vaisseau inconnu" };
    if (this.a.achats.length >= 200) return { ok: false, msg: "liste pleine" };
    const id = this.a.achats.reduce((m, x) => Math.max(m, x.id), 0) + 1;
    this.a.achats.push({ id, slug, nom: e.name, marque: e.maker || "", prix: this.montant(prix), at: Date.now() });
    this.a.refus = this.a.refus.filter((s) => s !== slug);
    this.ecrit(this.enJeu, this.a);
    return { ok: true, id };
  }
  montant(n) { const p = Math.round(Number(n)); return n != null && p >= 0 && p < 1e11 ? p : null; }
  payer(id, prix) { const x = this.a.achats.find((o) => o.id === id); if (!x) return { ok: false, msg: "vaisseau retiré" }; x.prix = this.montant(prix); this.ecrit(this.enJeu, this.a); return { ok: true }; }
  retirer(id) { this.a.achats = this.a.achats.filter((o) => o.id !== id); this.ecrit(this.enJeu, this.a); return { ok: true }; }
  refuser(slug) { if (slug && !this.a.refus.includes(slug)) { this.a.refus.push(slug); this.ecrit(this.enJeu, this.a); } return { ok: true }; }
  // Les vaisseaux qu'on peut ajouter : ceux qui sont déjà en jeu
  async modeles() {
    try { return { ok: true, l: (await this.fleet.fiches()).filter((m) => m.jeu).map((m) => ({ slug: m.slug, nom: m.name, marque: m.maker || "", auec: m.auec || null })).sort((a, b) => a.nom.localeCompare(b.nom, "fr")) }; } catch (e) { return { ok: false, msg: e.message }; }
  }

  // Ce que tu as fait avec chaque vaisseau (journaux de vol et sessions), rangé par fiche : { slug : { vols, s, km, crashs, vu, gagne } }.
  // Un vaisseau piloté qui n'est ni à toi ni prêté par le site : « inconnus », à te proposer.
  async bilan(vols, gains) {
    let fiches;
    try { fiches = await this.fleet.fiches(); } catch (e) { return { ok: false, msg: e.message }; }
    const l = {}, connus = new Map(), fiche = (nom, code = "") => { const k = code + "|" + nom; if (!connus.has(k)) connus.set(k, this.fleet.pilote(fiches, code, nom)); return connus.get(k); };
    const range = (nom, code) => { const e = fiche(nom, code); return e ? (l[e.slug] = l[e.slug] || { nom: e.name, jeu: !!e.jeu, vols: 0, s: 0, km: 0, crashs: 0, vu: 0, gagne: null }) : null; };
    for (const v of vols) { const o = range(v.ship, v.code || ""); if (!o) continue; o.vols += v.vols; o.s += v.s; o.km += v.km || 0; o.crashs += v.crashs || 0; o.vu = Math.max(o.vu, v.vu); }
    for (const [nom, g] of gains) { const o = range(nom, g.code || ""); if (o) o.gagne = (o.gagne || 0) + g.gagne; }
    const miens = new Set(this.a.achats.map((x) => x.slug));
    for (const v of this.d ? this.d.vaisseaux : []) { const e = this.fleet.trouve(fiches, v); if (e) { miens.add(e.slug); for (const s of e.prets || []) miens.add(s); } }
    const inconnus = Object.entries(l).filter(([s, o]) => o.jeu && !miens.has(s) && !this.a.refus.includes(s)).map(([slug, o]) => ({ slug, nom: o.nom, vols: o.vols, s: o.s, vu: o.vu })).sort((a, b) => b.vu - a.vu);
    return { ok: true, l, inconnus };
  }

  // Tes vaisseaux avec leur fiche, et ceux que le jeu te prête en attendant
  async tout() {
    if (!this.d && !this.a.achats.length) return { ok: false };
    let fiches = null, erreur = "";
    try { fiches = await this.fleet.fiches(); } catch (e) { erreur = e.message; }
    const mes = this.d ? this.d.vaisseaux : [], vaisseaux = mes.map((v) => ({ ...v, f: fiches ? this.fleet.fiche(this.fleet.trouve(fiches, v)) : null })), prets = new Map();
    vaisseaux.forEach((v, i) => { for (const s of v.f ? v.f.prets : []) { const e = fiches.find((m) => m.slug === s); if (!e) continue; if (!prets.has(s)) prets.set(s, { f: this.fleet.fiche(e), pour: [] }); prets.get(s).pour.push(i); } });
    const lots = new Map(vaisseaux.map((v) => [v.lot, v.valeur || 0])), usd = vaisseaux.map((v) => (v.f && v.f.usd) || 0);
    // Les vaisseaux achetés en jeu ferment la marche : ceux du site gardent leur place, et leur équipement avec
    for (const a of this.a.achats) { const e = fiches && fiches.find((m) => m.slug === a.slug); vaisseaux.push({ code: "", nom: a.nom, petit: "", marque: a.marque, assurance: "", date: new Date(a.at).toISOString().slice(0, 10), valeur: null, lot: "jeu" + a.id, achat: { id: a.id, prix: a.prix }, f: e ? this.fleet.fiche(e) : null }); }
    return { ok: true, joint: !!this.d, at: this.d ? this.d.at : 0, du: this.d ? this.d.du : 0, pledges: mes.length, vaisseaux, prets: [...prets.values()], valeur: [...lots.values()].reduce((a, b) => a + b, 0), boutique: usd.reduce((a, b) => a + b, 0), sansPrix: usd.filter((x) => !x).length, erreur };
  }
}

module.exports = { Hangar, lire, SITES };