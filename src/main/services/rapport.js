// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Rapport de diagnostic : ce que Helm coûte au PC pendant que tu joues, ton matériel et tes réglages. Il ne lit rien tant que tu ne le lances pas
// (RÉGLAGES › Helm, après une fenêtre qui dit tout ce qu'il relève), s'arrête seul au bout d'une heure, et tient dans un seul fichier que tu gardes ou que tu envoies toi-même.
//  · Dedans : un verdict et des conseils (rapport-avis.js), le matériel (modèles, fréquences, pilote), la charge, les fréquences et la chaleur du PC, ce que prennent Helm et les programmes qu'il ouvre,
//    l'écran affiché, les réglages de Helm (rapport-reglages.js), et les logs de Helm, triés et nettoyés (rapport-logs.js).
//  · Jamais dedans : ton nom, celui du PC, tes dossiers, tes mots de passe, ton hangar, ce que tu dis, et rien de ce que le jeu envoie (sa licence le garde sur
//    ton PC, images par seconde comprises).
const os = require("os");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { EventEmitter } = require("events");
const { lignesJson } = require("./outils");
const { lowPriority } = require("./lowprio");
const langue = require("../langue");
const { avis } = require("./rapport-avis");
const { releve } = require("./rapport-logs");

const SCRIPT = path.join(__dirname, "..", "scripts", "helm-cout.ps1");
const PAS = 5000, MAX = 3600e3 / PAS, GRAPHE = 400; // une mesure toutes les cinq secondes, une heure au plus ; points par courbe
const TYPES = { Browser: "coeur", Tab: "ecrans", GPU: "dessin", Utility: "service" };
const DDR = { 20: "DDR", 21: "DDR2", 24: "DDR3", 26: "DDR4", 34: "DDR5", 35: "LPDDR5", 30: "LPDDR4" };
// Le pilote NVIDIA : Windows écrit 32.0.15.6636 pour la version 566.36
const pilote = (c) => { const n = /nvidia/i.test(c.nom) && c.pilote.replace(/\./g, "").slice(-5); return n && n.length === 5 ? `${Number(n.slice(0, 3))}.${n.slice(3)}` : c.pilote; };
const QUI = [["voix", /^python/i], ["ecoute", /whisper/i], ["ia", /ollama/i], ["windows", /powershell|conhost/i]];
const NOMS = { coeur: "Helm : le cœur", ecrans: "Helm : les écrans", dessin: "Helm : le dessin", service: "Helm : le son et le réseau", voix: "La voix d'Iris", ecoute: "L'écoute", ia: "L'IA locale", windows: "Les lectures de Windows", autres: "Le reste" };

const STYLE = `body{margin:0;background:#101317;color:#e8eaed;font:19px/1.5 "Segoe UI",system-ui,sans-serif}main{max-width:1100px;margin:0 auto;padding:34px 22px 70px}h1{font-size:34px;line-height:1.2;margin:0}h2{font-size:25px;margin:44px 0 10px}h3{font-size:20px;margin:30px 0 4px}p{margin:0 0 10px}.v{margin:20px 0 0;padding:14px 18px;border-left:6px solid #56d39b;background:#181c22;font-size:23px;font-weight:600}.v.n1{border-color:#ffc857}.v.n2{border-color:#ff7a6b}.sous,.note,.ax,.leg{color:#a9afb8}ul{padding-left:22px;margin:16px 0 0}li{margin-bottom:8px}
.leg{display:flex;flex-wrap:wrap;gap:4px 28px}.leg b{color:#e8eaed}.leg i{display:inline-block;width:22px;height:5px;margin-right:9px;vertical-align:middle}.g{position:relative;background:#181c22}.g svg{display:block;width:100%;height:190px}.g path{fill:none;stroke-width:2.5;vector-effect:non-scaling-stroke;stroke-linejoin:round}.g .q{stroke:#2c323b;stroke-width:1}.g .h{position:absolute;left:4px;top:4px;padding:0 5px;background:#181c22;font-size:16px;color:#a9afb8}.ax{display:flex;justify-content:space-between;font-size:16px;margin-top:4px}.note{font-size:17px}.log{max-height:560px;overflow:auto;margin:0;padding:14px 16px;background:#181c22;font:15px/1.5 Consolas,ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.t{overflow-x:auto}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:9px 18px 9px 0;border-bottom:1px solid #2c323b;vertical-align:top}thead th{color:#a9afb8;font-weight:400;font-size:17px}tbody th{font-weight:600}`;

class Rapport extends EventEmitter {
  // metriques : app.getAppMetrics ; reglages() → { dits, actifs, changes } (rapport-reglages.js) ; ecrans() → [« 1920 × 720 »] ; logs : leur dossier ; noms() : ce qu'il ne faut pas y laisser
  constructor({ perf, dossier, version, metriques, reglages, ecrans, logs = "", noms = () => [], demo = false }) {
    super();
    Object.assign(this, { perf, dossier, version, metriques, reglages, ecrans, logs, noms, demo, proc: null, points: [], ecran: "", debut: 0, avant: null });
  }
  fichier() { return path.join(this.dossier, "dernier.html"); }
  etat() {
    let dernier = 0; try { dernier = fs.statSync(this.fichier()).mtimeMs; } catch {}
    return { enCours: !!this.debut, depuis: this.debut, min: this.debut ? Math.round((Date.now() - this.debut) / 60e3) : 0, dernier };
  }
  dire() { this.emit("etat", this.etat()); }
  vu(nom) { this.ecran = String(nom || "").slice(0, 60); }

  demarre() {
    if (this.debut) return this.etat();
    Object.assign(this, { points: [], avant: null, debut: Date.now(), carte: false, materiel: null });
    const p = this.proc = lowPriority(spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", SCRIPT, "-Moi", String(process.pid), "-IntervalMs", String(PAS)], { windowsHide: true }));
    lignesJson(p.stdout, (l) => this.recoit(l));
    p.stderr.on("data", (d) => console.warn("[rapport]", d.toString().trim().slice(0, 200)));
    p.on("error", (e) => console.warn("[rapport]", e.message));
    p.on("exit", () => { if (this.proc === p) this.arrete(); });
    console.log("[rapport] mesure lancée");
    this.dire();
    return this.etat();
  }
  // Une ligne du script : des compteurs qui montent. Le coût est l'écart avec la ligne d'avant, en millisecondes de travail par seconde
  recoit(l) {
    if (this.debut && l.materiel) this.materiel = l.materiel;
    if (!this.debut || !Array.isArray(l.l)) return;
    const types = new Map(this.metriques().map((m) => [m.pid, TYPES[m.type] || "service"]));
    const de = (x) => types.get(x.id) || (QUI.find(([, re]) => re.test(x.n)) || ["autres"])[0];
    const av = this.avant, dt = av ? (l.ms - av.ms) / 1000 : 0;
    this.avant = { ms: l.ms, l: new Map(l.l.map((x) => [x.id, x])) };
    this.carte = !!l.carte;
    if (dt <= 0) return;
    const qui = {};
    for (const x of l.l) {
      if (x.soi) continue; // la mesure elle-même ne compte pas
      const a = av.l.get(x.id), q = qui[de(x)] || (qui[de(x)] = { cpu: 0, d: 0, c: 0, ram: 0, v: 0 });
      if (a) { q.cpu += Math.max(0, x.cpu - a.cpu) / dt; q.d += Math.max(0, x.d - a.d) / dt; q.c += Math.max(0, x.c - a.c) / dt; }
      q.ram += x.ram; q.v += x.v;
    }
    const s = this.perf.last || {}, g = s.gpu;
    this.points.push({ t: Math.round((Date.now() - this.debut) / 1000), e: this.ecran, jeu: this.perf.running("StarCitizen") ? 1 : 0, cpu: s.cpu ? s.cpu.load : null, ram: s.ram ? s.ram.usedMb : null, gpu: g ? g.load : null, temp: g ? g.temp ?? null : null, tcpu: s.cpu ? s.cpu.temp ?? null : null, vram: g ? g.vramUsed : null, fc: s.cpu ? s.cpu.clock ?? null : null, fg: g ? g.clock ?? null : null, wc: s.cpu ? s.cpu.power ?? null : null, wg: g ? g.power ?? null : null, chaudG: g ? g.hotspot ?? null : null, tv: g ? g.vramTemp ?? null : null, qui });
    if (this.points.length >= MAX) this.arrete();
  }
  // → { ok } ; le fichier est écrit aussitôt, à enregistrer où on veut ensuite
  arrete() {
    if (!this.debut) return { ok: false, msg: "Aucune mesure en cours" };
    const p = this.proc, pts = this.points, debut = this.debut;
    Object.assign(this, { proc: null, debut: 0, avant: null, points: [] });
    try { p.kill(); } catch {}
    let r = { ok: true };
    if (pts.length < 3) r = { ok: false, msg: "Trop court : laisse tourner une minute au moins" };
    else try { fs.mkdirSync(this.dossier, { recursive: true }); fs.writeFileSync(this.fichier(), this.page(pts, debut)); console.log(`[rapport] ${pts.length} mesures`); } catch (e) { r = { ok: false, msg: e.message }; }
    this.emit("fini", r);
    this.dire();
    return r;
  }
  stop() { if (this.debut) this.arrete(); }

  // Les logs de Helm : ce qui a coincé, puis les dernières lignes
  lesLogs(h) {
    const { lignes, soucis } = releve(this.logs, this.noms());
    if (!lignes.length) return "";
    const table = `<div class="t"><table><thead><tr><th>Fois</th><th>Dernière fois</th><th>Ce que Helm a noté</th></tr></thead><tbody>${soucis.map((s) => `<tr><td>${s.n}</td><td>${s.dernier}</td><td>${h(s.texte)}</td></tr>`).join("")}</tbody></table></div>`;
    return `<h2>Les logs de Helm</h2>${soucis.length ? table : "<p>Aucune erreur, aucun avertissement.</p>"}<h3>Les dernières lignes</h3><pre class="log">${h(lignes.join("\n").trim())}</pre>`;
  }
  // ---------------------------------------------------------------- la page
  page(pts, debut) {
    const s = this.perf.last || {}, fils = os.cpus().length, h = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const n1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", langue.EN ? "." : ","), n0 = (x) => String(Math.round(x)), go = (mb) => n1(mb / 1024) + " Go";
    const moy = (l) => { const v = l.filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }, haut = (l) => { const v = l.filter((x) => x != null).sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * 0.95))] : null; };
    const pc = (ms) => ms / 10 / fils, som = (p, k, cles = Object.keys(p.qui)) => cles.reduce((a, q) => a + (p.qui[q] ? p.qui[q][k] : 0), 0);
    const helm = { cpu: pts.map((p) => pc(som(p, "cpu"))), carte: pts.map((p) => (som(p, "d") + som(p, "c")) / 10), ram: pts.map((p) => som(p, "ram")), v: pts.map((p) => som(p, "v")) };
    const jeu = pts.filter((p) => p.jeu), vTot = s.gpu ? s.gpu.vramTotal : 0, rTot = s.ram ? s.ram.totalMb : 0, min = Math.max(1, Math.round(pts[pts.length - 1].t / 60));
    // Une courbe : le PC derrière, Helm devant
    const courbe = (titre, note, max, unite, series) => {
      const L = 1000, H = 190, pas = Math.max(1, Math.ceil(pts.length / GRAPHE)), fin = pts[pts.length - 1].t || 1;
      const trait = (l) => { let d = "", leve = true; for (let i = 0; i < l.length; i += pas) { const v = moy(l.slice(i, i + pas)); if (v == null) { leve = true; continue; } d += `${leve ? "M" : "L"}${((pts[i].t / fin) * L).toFixed(1)} ${(H - Math.min(1, v / max) * H).toFixed(1)}`; leve = false; } return d; };
      return `<section><h3>${titre}</h3><p class="leg">${series.map(([nom, l, c]) => { const m = moy(l); return `<span><i style="background:${c}"></i>${nom} : ${m == null ? "non lu" : `<b>${unite(m)}</b> en moyenne, ${unite(haut(l))} au plus haut`}</span>`; }).join("")}</p>
<div class="g"><svg viewBox="0 0 ${L} ${H}" preserveAspectRatio="none" role="img" aria-label="${titre}">${[0, 0.5, 1].map((y) => `<path d="M0 ${y * H}H${L}" class="q"/>`).join("")}${series.map(([, l, c]) => `<path d="${trait(l)}" style="stroke:${c}"/>`).join("")}</svg><span class="h">${unite(max)}</span></div><p class="ax"><span>0 min</span><span>${n0(fin / 60)} min</span></p>${note ? `<p class="note">${note}</p>` : ""}</section>`;
    };
    const GRIS = "#8d939c", VIF = "#5fd0ff", ORANGE = "#ff9d5c", ROSE = "#e58bd0", JAUNE = "#e8d06a", pct = (x) => (x < 10 ? n1(x) : n0(x)) + " %";
    const programmes = Object.keys(NOMS).filter((q) => pts.some((p) => p.qui[q])).map((q) => { const l = pts.map((p) => p.qui[q] || { cpu: 0, d: 0, c: 0, ram: 0, v: 0 }); return `<tr><th>${NOMS[q]}</th><td>${n1(pc(moy(l.map((x) => x.cpu))))} %</td><td>${this.carte ? n1(moy(l.map((x) => x.d + x.c)) / 10) + " %" : "non lu"}</td><td>${n0(moy(l.map((x) => x.ram))) + " Mo"}</td><td>${this.carte ? n0(moy(l.map((x) => x.v))) + " Mo" : "non lu"}</td></tr>`; });
    const parEcran = new Map(); for (let i = 0; i < pts.length; i++) { const k = pts[i].e || "Autre"; if (!parEcran.has(k)) parEcran.set(k, []); parEcran.get(k).push(i); }
    const A = ["coeur", "ecrans", "dessin", "service"], vus = [...parEcran].sort((a, b) => b[1].length - a[1].length).slice(0, 14).map(([nom, l]) => `<tr><th>${h(nom)}</th><td>${n1((l.length * PAS) / 60e3)} min</td><td>${n1(pc(moy(l.map((i) => som(pts[i], "cpu", A)))))} %</td><td>${this.carte ? n1(moy(l.map((i) => som(pts[i], "d", A) + som(pts[i], "c", A))) / 10) + " %" : "non lu"}</td></tr>`);
    // La chaleur : juste avant le jeu (une minute au moins, Helm ouvert), puis pendant, une fois que ça a eu le temps de chauffer
    const debutJeu = pts.findIndex((p) => p.jeu), avantJeu = debutJeu >= 12 ? pts.slice(debutJeu - 12, debutJeu) : [], enJeu = jeu.length > 48 ? jeu.slice(36) : jeu;
    const chaleur = (k) => { const l = pts.map((p) => p[k]); return { avant: avantJeu.length ? moy(avantJeu.map((p) => p[k])) : null, jeu: moy(enJeu.map((p) => p[k])), moy: moy(l), haut: haut(l) }; };
    const reglages = this.reglages(), degre = (x) => n0(x) + " °C";
    const dit = avis({ cpu: moy(helm.cpu), carte: this.carte ? moy(helm.carte) : null, carteJeu: this.carte && jeu.length ? moy(pts.map((p, i) => (p.jeu ? helm.carte[i] : null))) : null, ram: moy(helm.ram), v: moy(helm.v), jeu: !!jeu.length,
      pc: { gj: moy(jeu.map((p) => p.gpu)), vh: haut(jeu.map((p) => p.vram)), vTot, rh: haut(pts.map((p) => p.ram)), rTot }, g: chaleur("temp"), c: chaleur("tcpu"),
      ecrans: this.carte ? [...parEcran].map(([nom, l]) => [h(nom), moy(l.map((i) => som(pts[i], "d", A) + som(pts[i], "c", A))) / 10, (l.length * PAS) / 60e3]) : [], actifs: reglages.actifs });
    const lu = (k) => pts.some((p) => p[k] != null), haut0 = (cles) => Math.ceil(Math.max(1, ...pts.flatMap((p) => cles.map((k) => p[k] || 0))) / 100) * 100, table = (l) => `<div class="t"><table><tbody>${l.map(([a, b]) => `<tr><th>${h(a)}</th><td>${h(b)}</td></tr>`).join("")}</tbody></table></div>`;
    const lueT = pts.some((p) => p.temp != null || p.tcpu != null), noteT = avantJeu.length ? "" : "Pour savoir ce qui chauffe, démarre la mesure une ou deux minutes avant d'ouvrir le jeu : la page compare avant et pendant.";
    const M = this.materiel || { ram: [], cartes: [] }, liste = (x) => (Array.isArray(x) ? x : x ? [x] : []), barrettes = liste(M.ram), b0 = barrettes[0], cartes = liste(M.cartes);
    const bride = barrettes.some((b) => b.reel && b.vend && b.reel < b.vend * 0.9);
    const materiel = [["Processeur", `${M.cpu || (os.cpus()[0] || {}).model || "?"}, ${M.coeurs ? `${M.coeurs} cœurs, ` : ""}${fils} cœurs logiques`],
      ["Mémoire", (rTot ? go(rTot) : "?") + (b0 ? ` : ${barrettes.map((b) => b.go).join(" + ")} Go en ${DDR[b0.type] || "barrettes"}` : "")],
      ["Fréquence de la mémoire", b0 && b0.reel ? `${b0.reel} MT/s${bride ? `, pour des barrettes données à ${b0.vend} MT/s` : ""}` : "non lue"],
      ["Carte graphique", s.gpu ? `${s.gpu.name}, ${go(vTot)}` : cartes.length ? cartes.map((c) => c.nom).join(" · ") + ". Sa charge n'est pas lue : Helm ne la lit que sur les cartes NVIDIA" : "non lue"],
      ["Pilote graphique", cartes.map((c) => (cartes.length > 1 ? `${c.nom} : ` : "") + pilote(c)).join(" · ") || "non lu"],
      ["Windows", M.windows ? `${M.windows.replace(/^Microsoft /, "")}, version ${M.build}` : os.release()], ["Écrans", this.ecrans().join(" · ")], ["Helm", this.version + (this.demo ? (langue.EN ? " (demo)" : " (démo)") : "")]];
    const donnees = JSON.stringify({ helm: this.version, pas: PAS, fils, materiel: this.materiel, reglages, points: pts.map((p) => ({ ...p, qui: Object.fromEntries(Object.entries(p.qui).map(([k, q]) => [k, Object.values(q).map((x) => Math.round(x * 10) / 10)])) })) }).replace(/</g, "\\u003c");
    return `<!DOCTYPE html><html lang="${langue.EN ? "en" : "fr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Helm : rapport de diagnostic</title><style>${STYLE}</style></head><body><main>
<h1>Rapport de diagnostic</h1><p class="sous">Helm ${h(this.version)} · ${new Date(debut).toLocaleString(langue.EN ? "en-GB" : "fr-FR", { dateStyle: "long", timeStyle: "short" })} · ${min} min de mesure</p><p class="v n${dit.niveau}">${dit.verdict}</p><ul>${dit.dits.map((d) => `<li>${d}</li>`).join("")}</ul>
<h2>Que faire</h2><ul>${dit.faire.map((d) => `<li>${d}</li>`).join("")}</ul>
<h2>Les mesures</h2>
${lueT ? courbe("Températures", noteT, 110, degre, [["Carte graphique", pts.map((p) => p.temp), ORANGE], ["Processeur", pts.map((p) => p.tcpu), GRIS], ...(lu("chaudG") ? [["Point le plus chaud de la carte", pts.map((p) => p.chaudG), ROSE]] : []), ...(lu("tv") ? [["Mémoire vidéo", pts.map((p) => p.tv), JAUNE]] : [])]) : ""}
${courbe("Processeur", "", 100, pct, [["Tout le PC", pts.map((p) => p.cpu), GRIS], ["Helm et ses programmes", helm.cpu, VIF]])}
${courbe("Carte graphique", "", 100, pct, [["Tout le PC", pts.map((p) => p.gpu), GRIS], ["Helm et ses programmes", this.carte ? helm.carte : pts.map(() => null), VIF]])}
${vTot ? courbe("Mémoire vidéo", "", vTot, go, [["Tout le PC", pts.map((p) => p.vram), GRIS], ["Helm et ses programmes", this.carte ? helm.v : pts.map(() => null), VIF]]) : ""}
${rTot ? courbe("Mémoire du PC", "", rTot, go, [["Tout le PC", pts.map((p) => p.ram), GRIS], ["Helm et ses programmes", helm.ram, VIF]]) : ""}
${lu("fg") || lu("fc") ? courbe("Fréquences", "Une fréquence qui tombe pendant le jeu, sur une puce chaude, veut dire qu'elle ralentit pour se protéger.", haut0(["fc", "fg"]), (x) => `${n0(x)} MHz`, [["Carte graphique", pts.map((p) => p.fg), ORANGE], ["Processeur", pts.map((p) => p.fc), GRIS]]) : ""}
${lu("wg") || lu("wc") ? courbe("Consommation", "", haut0(["wc", "wg"]), (x) => `${n0(x)} W`, [["Carte graphique", pts.map((p) => p.wg), ORANGE], ["Processeur", pts.map((p) => p.wc), GRIS]]) : ""}
<h2>Ce que prend chaque partie</h2><div class="t"><table><thead><tr><th>Partie</th><th>Processeur</th><th>Carte graphique</th><th>Mémoire</th><th>Mémoire vidéo</th></tr></thead><tbody>${programmes.join("")}</tbody></table></div>
<h2>Selon l'écran affiché</h2><p class="note">Helm seul, sans la voix, l'écoute ni l'IA.</p><div class="t"><table><thead><tr><th>Écran</th><th>Affiché</th><th>Processeur</th><th>Carte graphique</th></tr></thead><tbody>${vus.join("")}</tbody></table></div>
<h2>Le PC</h2>${table(materiel)}
<h2>Les réglages de Helm</h2>${table(reglages.dits)}
${reglages.changes.length ? `<h2>Ce qui a été changé depuis l'installation</h2><p class="note">Les noms sont ceux du code de Helm.</p><div class="t"><table><thead><tr><th>Réglage</th><th>Maintenant</th><th>À l'installation</th></tr></thead><tbody>${reglages.changes.map((l) => `<tr>${l.map((x) => `<td>${h(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : ""}
${this.lesLogs(h)}
<p class="note" style="margin-top:26px">Ce fichier ne contient ni ton nom, ni celui de ton PC, ni tes dossiers, ni tes mots de passe, ni ce que tu dis, ni rien de ce que le jeu envoie à Helm. Il n'est envoyé nulle part.</p>
</main><script type="application/json" id="mesures">${donnees}</script></body></html>`;
  }
}

module.exports = { Rapport };
