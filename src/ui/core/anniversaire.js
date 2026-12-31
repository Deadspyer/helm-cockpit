// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ton anniversaire devant tes équipiers. Ce jour-là, si tu es dans un salon Discord avec quelqu'un, Iris ouvre la communication
// externe, l'annonce, chante, puis remet Discord comme avant.
//  · Une seule fois dans l'année, si tu as donné le jour dans « Ton histoire » et laissé l'interrupteur (assistant.feteDiscord).
//  · Au calme seulement, ton micro Discord déjà ouvert : Helm ne le rouvre jamais. Elle guette un blanc dans la conversation ; s'il
//    n'en vient pas, elle interrompt.
//  · Seule exception à « stop arrête tout » : ni « stop », ni CHUT, ni la désactiver ne la coupent. Une demi-minute, trois quarts
//    de minute au plus. Les alertes du vaisseau passent par-dessus, et couper son micro dans Discord marche toujours.
//  · Rien ne part vers le jeu.
import { bus, mem, WEB, EN } from "./util.js";
import { S, store } from "./store.js";
import { toast } from "./ui.js";
import * as EXT from "./externe.js";
import * as HIST from "./histoire.js";
import { estAnniversaire } from "./histoire-tri.js";
import { audioCtx, voixEnCours, voiceMode } from "./voice.js";
import { ANNONCE, FIN, NON, CHANSON } from "../data/anniversaire.js";

const H = window.helm;
const NIVEAU = 0.6, PLAFOND = 60e3, SILENCE = 2500, PATIENCE = 90e3, JOURS = 8;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let chante = false, nonDit = -1e9;
export const enCours = () => chante;
// Quelqu'un essaie de la couper → vrai si c'est peine perdue
export function tient() {
  if (!chante) return false;
  if (performance.now() - nonDit > 2500) { nonDit = performance.now(); toast(pick(NON), ""); }
  return true;
}

// I : { la() : elle est là et a sa voix, calme(), pseudo(), nom(), ton(), dire(texte, options), radio() : l'épisode attend, oreille }
export function creerAnniversaire(I) {
  let occupe = false, rates = 0, parle = -1e9, attend = 0, son = null, source = null, texte = null;
  bus.on("discord", (v) => { if (v && v.members && v.members.some((m) => m.speaking)) parle = performance.now(); });
  const moi = () => { const v = store.voice, m = v && v.members && v.members.find((x) => x.id === v.moi); return I.pseudo() || (m && m.name) || ""; };
  const permis = () => !WEB && S("assistant.feteDiscord", true) !== false && S("modules.externe") !== false && S("modules.discord") !== false && voiceMode() === "neural" && !!HIST.fiche();
  const annee = (d = new Date()) => d.getFullYear();
  const jourJ = () => estAnniversaire(HIST.fiche()) && mem.get("iris.feteDiscord", 0) !== annee();
  // Dans un salon, micro et casque ouverts, et pas tout seul
  const salon = () => { const v = store.voice; return !!(v && v.status === "connected" && v.channel && !(v.settings && (v.settings.mute || v.settings.deaf)) && (v.members || []).some((m) => m.id !== v.moi)); };

  // Ses mots de cette année, choisis une fois : leur voix est prête avant le jour J
  function mots() {
    const p = moi(), cle = `${annee()}|${I.ton()}|${p}|${I.nom()}`;
    if (!p) return null;
    if (!texte || texte.cle !== cle) {
      const x = (l) => pick(l[I.ton()] || l.elegante).replaceAll("{p}", () => p).replaceAll("{n}", () => I.nom());
      texte = { cle, annonce: x(ANNONCE), fin: x(FIN), nom: `${p} !` };
    }
    return texte;
  }
  async function voixPretes(m) {
    for (const t of [m.annonce, m.nom, m.fin]) if (!(await H.nv.has(t).catch(() => false))) { const r = await H.nv.fabrique(t).catch(() => null); if (!r || !r.ok) return false; }
    return true;
  }
  async function chanson() {
    const c = CHANSON[EN ? "en" : "fr"];
    if (!son) son = await audioCtx().decodeAudioData(await (await fetch(c.fichier)).arrayBuffer());
    return { son, nom: c.nom };
  }

  async function regarde() {
    if (occupe || chante || rates >= 3 || !permis() || !jourJ() || !I.la() || !I.calme() || !salon()) return;
    occupe = true;
    try {
      const m = mots();
      if (!m || !(await EXT.cable().catch(() => null)) || !(await voixPretes(m)) || !(await chanson().catch(() => null))) return;
      const la = () => I.la() && I.calme() && salon();
      attend ||= performance.now();
      while (la() && performance.now() - parle < SILENCE && performance.now() - attend < PATIENCE) await pause(300);
      if (la()) await fete(m); else attend = 0;
    } catch (e) { rates++; console.warn("[iris] anniversaire :", e.message); } finally { occupe = false; }
  }

  async function fete(m) {
    const avant = EXT.etat.on;
    chante = true;
    I.radio();
    let ferme = () => {}, garde = 0;
    try {
      if (!avant && !(await EXT.demarre({ fete: true }))) { rates++; return false; }
      mem.set("iris.feteDiscord", annee()); HIST.duJourDit(); // une seule fois, même si Helm se ferme au milieu
      console.log("[iris] anniversaire : la communication externe est ouverte");
      await pause(avant ? 300 : 1500); // le temps que Discord prenne le micro de Helm
      ferme = EXT.ouvreVoix(true);
      await Promise.race([spectacle(m), new Promise((r) => { garde = setTimeout(r, PLAFOND); })]);
      return true;
    } finally {
      clearTimeout(garde); arreteSon(); ferme(); chante = false; I.oreille.release(350);
      if (!avant && EXT.etat.on) await EXT.arrete(true);
      bus.emit("fete-finie");
    }
  }
  async function spectacle(m) {
    const o = { eux: true, force: true, keep: true };
    await I.dire(m.annonce, { ...o, face: "malice" });
    if (!chante) return;
    await joue(m);
    if (chante) await I.dire(m.fin, { ...o, face: "tendresse" });
  }
  // La chanson, chez toi et chez eux. Une alerte ou ton pseudo passe : elle baisse
  async function joue(m) {
    const c = await chanson(), ac = audioCtx(), g = ac.createGain(), chezToi = ac.createGain();
    I.oreille.hush(c.son.duration * 1000 + 2000);
    chezToi.gain.value = Math.max(0.1, Math.min(1, S("voice.volume", 1)));
    g.connect(chezToi); chezToi.connect(ac.destination);
    if (EXT.noeudVoix()) g.connect(EXT.noeudVoix());
    g.gain.value = NIVEAU; // la musique est plus dense qu'une voix : sans ça, elle couvre l'annonce
    const off = bus.on("voix", () => g.gain.setTargetAtTime(voixEnCours() ? NIVEAU * 0.4 : NIVEAU, ac.currentTime, 0.06));
    const s = source = ac.createBufferSource(), ids = c.nom.map((t) => setTimeout(() => { if (chante) I.dire(m.nom, { eux: true, force: true, keep: true, face: "contente" }); }, t * 1000));
    s.buffer = c.son; s.connect(g);
    await new Promise((r) => { s.onended = r; s.start(); });
    ids.forEach(clearTimeout); if (off) off();
    try { g.disconnect(); chezToi.disconnect(); } catch {}
    if (source === s) source = null;
  }
  function arreteSon() { if (source) { try { source.stop(); } catch {} source = null; } }

  // Sa voix se prépare dans la semaine qui précède, quand le PC est libre
  function prepare() {
    const f = HIST.fiche();
    if (!permis() || !f || mem.get("iris.feteDiscord", 0) === annee()) return [];
    for (let i = 0; i <= JOURS; i++) { const d = new Date(); d.setDate(d.getDate() + i); if (estAnniversaire(f, d)) { const m = mots(); return m ? [m.annonce, m.nom, m.fin] : []; } }
    return [];
  }
  if (!WEB) setInterval(regarde, 5000);
  return { prepare, essai: async () => { const m = mots(); return m && (await voixPretes(m)) && !!(await chanson()) ? fete(m) : false; } };
}
