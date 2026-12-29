// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que le journal du jeu dit de tes affaires : ce que tu achètes, ce que tu ranges dans une station, ce que tu en reprends et ce
// que tu portes (arme, chargeurs, MedPen, multitool). Et les missions que tu réussis, pour services/reputations.js.
// Lecture seule, de Game.log et des journaux que le jeu garde (logbackups). Rien n'est envoyé, sauf le code d'un objet au wiki
// (« Food_sachet_mre_01_a ») quand son nom manque. Helm ne voit que tes gestes : ce qui était déjà rangé avant n'y est pas.
// La façon de reconnaître les lignes est dans main/donnees/journal.json, remplaçable sans changer Helm (services/donnees.js).
const fs = require("fs");
const path = require("path");
const { EventEmitter } = require("events");
const jeu = require("./jeu");
const { json } = require("./outils");

const WIKI = "https://api.star-citizen.wiki/api/items/";
const MAX_ACHATS = 300, MAX_MISSIONS = 400, QUEUE_MS = 15 * 60e3;
const HEURE = /^<(\d{4}-\d\d-\d\dT[\d:.]+Z)>/, VERSION = /sc-alpha-(\d+\.\d+)/;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
// « none_rifle_multi_01_783787574113 » → sa sorte, sans le numéro de l'exemplaire
const classeDe = (s) => String(s || "").replace(/_\d{9,}$/, "");
const PLANETES = { HUR: "HUR", CRU: "CRU", ARC: "ARC", MIC: "MIC", P1: "PYR1", P2: "PYR2", P3: "PYR3", P4: "PYR4", P5: "PYR5", P6: "PYR6" };

class Inventaire extends EventEmitter {
  constructor({ userData, settings, prix, regles, gamelog, demo = false }) {
    super();
    Object.assign(this, { settings, prix, regles, demo, gamelog });
    this.fichier = path.join(userData, "journal", "inventaire.json");
    this.vide();
    this.ctx = {}; this.attente = []; this.pret = false; this.sale = null;
    if (!demo) try { const d = JSON.parse(fs.readFileSync(this.fichier, "utf8")); if (d && d.v === 1) { this.sansMissions = !d.missions; this.d = { ...this.d, ...d }; } } catch {}
  }
  // journaux : { début du journal : dernière heure lue }, fichiers : { nom : taille } déjà lus en entier
  vide() { this.d = { v: 1, journaux: {}, fichiers: {}, noms: {}, ids: {}, lieux: {}, sac: {}, achats: [], missions: [], rangs: {}, dernier: "", version: "" }; }
  garde() { if (this.demo || this.sale) return; this.sale = setTimeout(() => { this.sale = null; this.ecrit(); }, 1500); }
  ecrit() {
    try { fs.mkdirSync(path.dirname(this.fichier), { recursive: true }); fs.writeFileSync(this.fichier + ".tmp", JSON.stringify(this.d)); fs.renameSync(this.fichier + ".tmp", this.fichier); } catch (e) { console.warn("[inventaire]", e.message); }
  }
  stop() { if (this.sale) { clearTimeout(this.sale); this.sale = null; this.ecrit(); } }

  start() {
    if (this.demo) return this.exemple();
    this.gamelog.on("ligne", (l) => { if (!this.pret) this.attente.push(l); else this.direct(l); });
    this.gamelog.on("nouveau", () => { this.ctx = { neuf: true }; });
    // Les lignes arrivées pendant la relecture : celles qu'elle a déjà vues sont passées
    this.rattrape().catch((e) => console.warn("[inventaire]", e.message)).finally(() => {
      this.pret = true;
      for (const l of this.attente.splice(0)) if (((HEURE.exec(l) || [])[1] || "") > (this.d.journaux[this.ctx.cle] || "")) this.direct(l);
    });
  }
  // Le jeu vient de démarrer : son journal porte l'heure de sa première ligne, et sa version un peu plus loin
  direct(l) {
    const c = this.ctx;
    if (c.neuf) { const h = (HEURE.exec(l) || [])[1]; if (h) { c.neuf = false; c.cle = h; } }
    if (!c.version) { const v = VERSION.exec(l); if (v) c.version = v[1]; }
    this.lit(l, true);
  }
  // Les journaux gardés par le jeu, du plus ancien au plus récent, puis celui en cours. Chacun n'est lu qu'une fois.
  async rattrape() {
    const courant = jeu.journal(this.settings), dos = path.join(path.dirname(courant), "logbackups"), l = [];
    try { for (const n of await fs.promises.readdir(dos)) if (/\.log$/i.test(n)) { const st = await fs.promises.stat(path.join(dos, n)); if (this.d.fichiers[n] === st.size) { if (this.sansMissions) await this.missionsDe(path.join(dos, n)); } else l.push({ n, f: path.join(dos, n), at: st.mtimeMs, t: st.size }); } } catch {}
    l.sort((a, b) => a.at - b.at);
    for (const x of l) { this.ctx = {}; await this.lisFichier(x.f); this.d.fichiers[x.n] = x.t; await pause(5); }
    this.ctx = {};
    if (this.sansMissions) await this.missionsDe(courant);
    await this.lisFichier(courant);
    this.d.missions.sort((a, b) => (a.at < b.at ? 1 : -1)).splice(MAX_MISSIONS);
    if (l.length) console.log(`[inventaire] ${l.length} journaux relus, ${this.d.achats.length} achats, ${Object.keys(this.d.lieux).length} lieux`);
    this.garde();
    this.emit("change");
  }
  // Journaux déjà lus par une version de Helm qui ne notait pas encore les missions
  async missionsDe(f) { try { for (const x of (await fs.promises.readFile(f, "utf8")).split("\n")) if (this.regles().utile.test(x)) this.mission(x, (HEURE.exec(x) || [])[1] || "", false); } catch {} }
  async lisFichier(f) {
    let t;
    try { t = await fs.promises.readFile(f, "utf8"); } catch { return; }
    const m = HEURE.exec(t.slice(0, 4000)) || /<(\d{4}-\d\d-\d\dT[\d:.]+Z)>/.exec(t.slice(0, 4000));
    if (!m) return;
    const jusque = this.d.journaux[m[1]] || "", v = (VERSION.exec(t.slice(0, 60000)) || [])[1] || "";
    this.ctx = { cle: m[1], version: v };
    const utile = this.regles().utile;
    for (const x of t.split("\n")) if (utile.test(x)) { const h = (HEURE.exec(x) || [])[1] || ""; if (h > jusque) this.lit(x, false); else this.situe(x); }
    const fin = [...Object.entries(this.d.journaux)].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 120); // assez pour tous les journaux que le jeu garde
    this.d.journaux = Object.fromEntries(fin);
  }

  // ------------------------------------------------------------------ une ligne
  // Où tu es, même pour une ligne déjà lue : la suite du journal en dépend
  situe(x) {
    const r = this.regles();
    let m = r.porte.exec(x);
    if (m) { this.porte(m.groups, (HEURE.exec(x) || [])[1] || ""); return true; }
    m = r.lieu.exec(x);
    if (m) { this.ctx.lieu = m.groups.code; this.ctx.guette = 3; return true; }
    if (this.ctx.guette > 0 && (m = r.coffre.exec(x))) { this.ctx.guette = 0; this.d.ids[m.groups.id] = this.ctx.lieu; return true; }
    return false;
  }
  lit(x, direct) {
    const r = this.regles();
    if (!r.utile.test(x)) return;
    const at = (HEURE.exec(x) || [])[1] || new Date().toISOString(), c = this.ctx;
    if (!c.cle) { c.cle = this.dernierJournal(at); c.version = c.version || this.d.version; }
    this.d.journaux[c.cle] = at;
    if (this.situe(x)) return this.garde();
    if (this.mission(x, at, direct)) return this.garde();
    let m = r.achat.exec(x);
    if (m) { const g = m.groups; c.achat = { boutique: g.boutique, classe: classeDe(g.objet), uuid: g.uuid.toLowerCase(), n: Number(g.n) || 1, prix: Number(g.prix) || 0, at }; return; }
    m = r.reponse.exec(x);
    if (m) {
      const a = c.achat;
      if (!a || m.groups.boutique !== a.boutique || !/^Buy/i.test(m.groups.type)) return;
      if (/^Success$/i.test(m.groups.ok)) { c.achat = null; this.achete(a, direct); } else if (/Error|Fail|Insufficient|Denied/i.test(m.groups.ok)) c.achat = null;
      return;
    }
    m = r.geste.exec(x);
    if (m && m.groups.type !== "QueryInventory") this.geste(m.groups, at, direct);
  }
  // Une mission réussie, et ton rang si le jeu se met un jour à l'écrire
  mission(x, at, direct) {
    const r = this.regles();
    let m = r.mission && r.mission.exec(x);
    if (m) {
      const id = /[1-9a-f]/i.test(m.groups.id || "") ? m.groups.id : at + " " + m.groups.titre;
      if (at && !this.d.missions.some((y) => y.id === id)) { const o = { id, t: m.groups.titre.trim(), at }; this.d.missions.unshift(o); this.d.missions.splice(MAX_MISSIONS); if (direct) this.emit("mission", o); }
      return true;
    }
    m = r.reputation && r.reputation.exec(x);
    if (!m) return false;
    const g = m.groups || {}, o = { faction: g.faction || "", rang: g.rang || "", points: Number(g.points) || 0, at };
    if (o.faction && (o.rang || g.points)) { this.d.rangs[o.faction] = o; if (direct) this.emit("rang", o); }
    return true;
  }
  // Journal en cours, quand Helm démarre au milieu d'une partie
  dernierJournal(at) { return Object.keys(this.d.journaux).sort().pop() || at; }

  // Ce que tu portes, emplacement par emplacement. Le jeu redonne tout quand ton personnage apparaît (à commencer par le corps),
  // puis chaque changement : un objet n'est qu'à un endroit à la fois
  porte(g, at) {
    const c = this.ctx, t = Date.parse(at) || 0;
    if (!c.porte || g.port === "Body_ItemPort") { const l = c.porte; c.porte = new Map(); if (l && g.port !== "Body_ItemPort") for (const [k, o] of l) if (t - o.t < 3000) c.porte.set(k, o); }
    c.porte.set(g.id, { classe: g.objet, port: g.port, t });
  }
  // Une « boîte » : le coffre d'une station (« L:Nyx_Levski »), ou ton sac et tes poches (« S »)
  boite(s) {
    const m = /:(Location|\w+):(\d+)/.exec(s);
    if (!m) return null;
    return m[1] === "Location" ? this.d.ids[m[2]] || null : "S";
  }
  contenu(b) { return b === "S" ? this.d.sac : (this.d.lieux[b] = this.d.lieux[b] || {}); }
  bouge(b, classe, d, at, achat = 0) {
    if (!b || !classe) return;
    const l = this.contenu(b), o = l[classe] || { n: 0, at, a: 0 };
    o.n = Math.max(0, o.n + d); o.at = at; o.a = Math.max(0, Math.min(o.n, (o.a || 0) + achat));
    if (o.n) l[classe] = o; else delete l[classe];
    if (b !== "S" && !Object.keys(l).length) delete this.d.lieux[b];
  }
  // Livré dans ton sac et pas dans le coffre : le jeu ne le dit pas à l'achat, on le comprend quand tu t'en sers
  duSac(classe, n, at) {
    let manque = n - ((this.d.sac[classe] || {}).n || 0);
    for (const [b, l] of Object.entries(this.d.lieux)) {
      if (manque <= 0) break;
      const a = l[classe] && l[classe].a, k = Math.min(manque, a || 0);
      if (k > 0) { this.bouge(b, classe, -k, at, -k); this.bouge("S", classe, k, at); manque -= k; }
    }
  }
  geste(g, at, direct) {
    this.ctx.vu = true;
    const id = /_(\d{9,})$/.exec(g.objet || "");
    if (id && this.ctx.porte && /:Location:/.test(g.vers)) this.ctx.porte.delete(id[1]); // rangé dans la station : plus sur toi
    const de = this.boite(g.de), vers = this.boite(g.vers), n = Number(g.n) || 0, objet = classeDe(g.objet), pose = classeDe(g.pose);
    if (objet && objet !== "NULL" && de) {
      if (de === "S") this.duSac(objet, n + (classeDe(g.cible) === objet ? Number(g.nc) || 0 : 0), at);
      if (de !== vers) { this.bouge(de, objet, -n, at, 0); if (vers) this.bouge(vers, objet, n, at); }
    } else if (pose && pose !== "NONE" && vers) this.bouge(vers, pose, 1, at);
    else return;
    this.touche(at, direct);
  }
  achete(a, direct) {
    const lieu = this.ctx.lieu || "";
    this.ctx.vu = true;
    if (a.uuid) this.d.noms[a.classe] = this.d.noms[a.classe] || this.prix.nomDe(a.uuid) || "";
    if (lieu) this.bouge(lieu, a.classe, a.n, a.at, a.n);
    this.d.achats.unshift({ at: a.at, classe: a.classe, uuid: a.uuid, n: a.n, prix: Math.round(a.prix), lieu });
    this.d.achats.length = Math.min(this.d.achats.length, MAX_ACHATS);
    this.touche(a.at, direct);
    if (direct) this.nomme(a.classe).then((nom) => this.emit("achat", { nom, classe: a.classe, n: a.n, prix: Math.round(a.prix), lieu: this.nomLieu(lieu), sorte: this.sorte(a.classe) }));
  }
  touche(at, direct) { if (at > this.d.dernier) { this.d.dernier = at; this.d.version = this.ctx.version || this.d.version; } if (direct) { this.garde(); this.emit("change"); } }

  // ------------------------------------------------------------------ noms
  sorte(c) { const r = this.regles(); return r.boire.test(c) ? "boire" : r.manger.test(c) ? "manger" : ""; }
  joli(c) { return c.replace(/^[a-z]{3,5}_(?=[a-z])/i, "").replace(/_/g, " ").replace(/\b0?\d\b/g, "").replace(/\s+/g, " ").trim().replace(/^./, (x) => x.toUpperCase()); }
  nom(c) { return this.d.noms[c] || this.joli(c); }
  // Le nom d'un objet que les prix ne connaissent pas : demandé au wiki, une fois
  async nomme(c) {
    if (this.d.noms[c] || this.demo) return this.nom(c);
    try { const r = await json(WIKI + encodeURIComponent(c), { delai: 8000 }); if (r.data && r.data.name) { this.d.noms[c] = (r.data.uuid && this.prix.nomDe(String(r.data.uuid).toLowerCase())) || String(r.data.name).slice(0, 80); this.garde(); } } catch (e) { if (/^HTTP 404/.test(e.message)) this.d.noms[c] = this.joli(c); }
    return this.nom(c);
  }
  async nommeTout() {
    if (this.nomsJob || this.demo) return;
    const l = [...new Set([...Object.values(this.d.lieux).flatMap((x) => Object.keys(x)), ...Object.keys(this.d.sac), ...this.d.achats.slice(0, 60).map((a) => a.classe)])].filter((c) => !this.d.noms[c]).slice(0, 80);
    if (!l.length) return;
    this.nomsJob = true;
    try { let n = 0; for (const c of l) { await this.nomme(c); if (++n % 6 === 0) this.emit("change"); await pause(250); } } finally { this.nomsJob = false; this.emit("change"); }
  }
  // « RR_HUR_L1 » → « HUR-L1 » ; les villes et les avant-postes gardent leur nom, sans le code de la planète
  nomLieu(code) {
    const c = String(code || ""), r = this.regles().lieux;
    if (!c) return "";
    if (r[c]) return r[c];
    let m = /^RR_(\w+?)_L(\d)$/i.exec(c);
    if (m && PLANETES[m[1].toUpperCase()]) return `${PLANETES[m[1].toUpperCase()]}-L${m[2]}`;
    m = /^RR_JP_([A-Z][a-z]+)([A-Z][a-z]+)$/.exec(c);
    if (m) return `${m[2]} Gateway (${m[1]})`;
    return c.replace(/^(?:RR|Stanton\d[a-z]?|Pyro\d[a-z]?|Nyx)_/i, "").replace(/_\d{3}$/, (x) => " " + Number(x.slice(1))).replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  }

  // ------------------------------------------------------------------ pour la page
  etat() {
    this.nommeTout();
    const liste = (l) => Object.entries(l).map(([classe, o]) => ({ classe, nom: this.nom(classe), n: o.n, at: o.at, achat: !!o.a })).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    const lieux = Object.entries(this.d.lieux).map(([code, l]) => ({ code, nom: this.nomLieu(code), objets: liste(l) })).map((x) => ({ ...x, at: x.objets.reduce((m, o) => (o.at > m ? o.at : m), "") })).sort((a, b) => (a.at < b.at ? 1 : -1));
    return { lieux, sac: liste(this.d.sac), achats: this.d.achats.slice(0, 60).map((a) => ({ ...a, nom: this.nom(a.classe), lieu: this.nomLieu(a.lieu) })), dernier: this.d.dernier, version: this.d.version, encours: !this.pret && !this.demo };
  }
  // Corrigé à la main : la quantité devient celle que tu dis
  regle(code, classe, n) {
    const l = code === "S" ? this.d.sac : this.d.lieux[code];
    if (!l || !l[classe]) return false;
    this.bouge(code, classe, Math.max(0, Math.min(9999, Math.round(Number(n) || 0))) - l[classe].n, l[classe].at);
    this.garde(); this.emit("change");
    return true;
  }
  // Un lieu, ton sac, ou tout. Les achats restent notés ; les journaux déjà lus ne sont pas relus
  oublie(code = "") { if (code === "S") this.d.sac = {}; else if (code) delete this.d.lieux[code]; else { this.d.lieux = {}; this.d.sac = {}; } this.garde(); this.emit("change"); return true; }
  // Mort : le sac reste sur place
  mort() { this.ctx.porte = null; if (Object.keys(this.d.sac).length) { this.d.sac = {}; this.garde(); this.emit("change"); } return true; }
  // Ce que tu as sur toi avant de partir, et ce qu'il faudrait acheter. Le fond du sac à dos n'est pas dans le journal : Helm n'y
  // connaît que ce qu'il t'a vu y mettre. su : tes gestes sont notés dans cette partie ; vu : ce que tu portes est connu
  async vivres() {
    const r = this.regles(), depuis = new Date(Date.now() - QUEUE_MS).toISOString(), P = this.ctx.porte ? [...this.ctx.porte.values()] : null;
    const dedans = [...Object.keys(this.d.sac), ...this.d.achats.filter((a) => a.at > depuis).map((a) => a.classe)], a = (re, ou = /./) => dedans.some((c) => re.test(c)) || !!(P && P.some((x) => re.test(x.classe) && ou.test(x.port)));
    const range = /^(?!weapon_attach_hand)/, arme = P && P.find((x) => r.arme.test(x.classe));
    const e = { boire: a(r.boire), manger: a(r.manger), su: !!this.ctx.vu, vu: !!P, soin: a(r.soin, range), outil: a(r.outil), arme: !!arme, munitions: !arme || a(r.chargeur, /_\d+$/) };
    e.rien = !!P && !e.arme && !e.outil && !e.soin && !P.some((x) => r.tenue.test(x.port));
    e.achats = {};
    if (P && !e.soin) e.achats.soin = await this.nomme("crlf_consumable_healing_01");
    if (P && !e.outil) e.achats.outil = await this.nomme("grin_multitool_01");
    if (!e.munitions) e.achats.munitions = await this.nomme((/^.+?_\d\d(?=_|$)/.exec(arme.classe) || [arme.classe])[0] + "_mag");
    return e;
  }

  // Démo : quelques objets inventés, pour voir l'écran
  exemple() {
    const h = (j, x) => new Date(Date.now() - j * 864e5 - x * 36e5).toISOString(), N = this.d.noms;
    Object.assign(N, { Drink_bottle_cruz_01_lux_a: "CRUZ Lux", Food_bar_karoby_01_cranberry_a: "Karoby Bar (Cranberry)", crlf_consumable_healing_01: "MedPen (Hemozal)", behr_rifle_ballistic_01_mag: "P4-AR Magazine (40 Cap)", behr_rifle_ballistic_01: "P4-AR Rifle", vgl_backpack_heavy_01: "MacFlex Backpack", grin_salvage_repair_01: "Cambio SRT", Fuse_subItem_standard: "Fuse", grin_multitool_01: "Pyro RYT Multi-Tool" });
    const met = (b, l, at) => { for (const [c, n] of l) this.bouge(b, c, n, at); };
    met("Stanton2_Orison", [["behr_rifle_ballistic_01", 2], ["behr_rifle_ballistic_01_mag", 14], ["crlf_consumable_healing_01", 6]], h(0, 3)); met("Stanton3_Area18", [["vgl_backpack_heavy_01", 1], ["grin_multitool_01", 1], ["Fuse_subItem_standard", 10]], h(2, 1)); met("RR_CRU_L1", [["grin_salvage_repair_01", 1], ["crlf_consumable_healing_01", 4]], h(6, 0));
    met("S", [["crlf_consumable_healing_01", 2], ["behr_rifle_ballistic_01_mag", 4]], h(0, 1));
    this.d.achats = [{ at: h(0, 3), classe: "behr_rifle_ballistic_01_mag", n: 10, prix: 1150, lieu: "Stanton2_Orison" }, { at: h(2, 1), classe: "Fuse_subItem_standard", n: 10, prix: 250, lieu: "Stanton3_Area18" }];
    this.d.missions = [["Rookie Rank - Direct Extra Small Cargo Haul", 0, 2], ["Rookie Rank - Direct Small Cargo Haul", 0, 5], ["Deep space hit", 1, 1], ["Small Purchase Order: Hand Mined Materials", 2, 3], ["Rookie Rank - Direct Medium Cargo Haul", 2, 6], ["Precision Strike on Hong Kumari", 4, 1]].map(([t, j, x], i) => ({ id: "demo-" + i, t, at: h(j, x) }));
    this.d.dernier = h(0, 1); this.d.version = "5.0"; this.ctx = { lieu: "Stanton2_Orison", version: "5.0", cle: h(0, 4), vu: true };
    for (const [id, objet, port] of [["1", "behr_rifle_ballistic_01", "wep_stocked_2"], ["2", "behr_rifle_ballistic_01_mag", "magazine_attach_1"], ["3", "grin_multitool_01", "utility_attach_1"], ["4", "demo_core_01", "Armor_Torso"]]) this.porte({ id, objet, port }, h(0, 0));
    N.grin_multitool_01 = "Pyro RYT Multi-Tool"; this.pret = true;
  }
  // Essai (démo) : comme si le jeu venait de noter un achat, ou d'écrire cette ligne
  essai({ sac, porte, ligne, nom, classe, n = 1, prix = 100, lieu = "" }) { if (!this.demo) return false; if (ligne) { this.lit(ligne, true); return true; } if (sac) this.d.sac = Object.fromEntries(sac.map((c) => [c, { n: 1, at: new Date().toISOString(), a: 0 }])); if (porte) { this.ctx.porte = new Map(porte.map(([classe, port], i) => [String(i), { classe, port, t: 0 }])); this.d.achats = []; } if (sac || porte) { this.emit("change"); return true; } if (lieu) this.ctx.lieu = lieu; const c = classe || "demo_" + String(nom).replace(/\W+/g, "_"); this.d.noms[c] = nom; this.achete({ classe: c, uuid: "", n, prix, at: new Date().toISOString() }, true); return true; }
}

module.exports = { Inventaire };