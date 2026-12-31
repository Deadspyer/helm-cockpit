// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'histoire du personnage : le joueur la raconte (Réglages › Iris), et Iris s'en sert.
//  · Quand on lui parle : un résumé entre dans sa consigne (core/consigne.js).
//  · Au calme, en jeu : des phrases préparées une fois pour toutes à la validation (core/histoire-tri.js : d'où elles viennent).
//  · Quand elle arrive avec toi là où ton personnage est né : une fois par jour au plus.
//  · Le jour de ton anniversaire, si tu l'as donné : une fois dans la journée, au calme.
// Dans la foulée, la voix de chaque phrase est fabriquée et gardée : ensuite, elle les dit même IA locale éteinte. Mieux vaut le faire
// jeu fermé ; validée en jeu, l'histoire peut attendre que tu le fermes.
// Ces phrases sont une surprise : elles ne s'affichent nulle part, et ne vont ni dans le journal ni dans le profil exporté.
// Tout reste sur ce PC (services/histoire.js : histoire.json).
import { bus, mem, WEB } from "./util.js";
import { S, store } from "./store.js";
import * as EXT from "./externe.js";
import { ecrites, recitDe, bouts, releves, detailsLus, proches, parDetail, resume, vide, memeLieu, estAnniversaire, anniversaire } from "./histoire-tri.js";

const H = window.helm;
const NEUVE = { fiche: null, phrases: [], cle: "", at: 0, attend: "" }; // attend : ce qui se fera jeu fermé, "tout" ou "voix"
let d = { ...NEUVE }, cours = null, no = 0, remplit = (s) => [s], voixLa = null;

const femme = () => S("user.gender", "homme") === "femme", ton = () => S("assistant.temper", "elegante");
// Une phrase est accordée et écrite pour un caractère : si l'un des deux change, elles sont à refaire
const cle = () => `${femme() ? "f" : "h"}|${ton()}`;
// Tes équipiers l'entendraient (communication externe ouverte) : ton histoire reste entre vous, sauf si tu l'as permis
const entendue = () => EXT.etat.on && S("assistant.histoireDiscord", false) !== true;

export const fiche = () => d.fiche;
export const etat = () => ({ ecrite: !vide(d.fiche), n: d.phrases.length, aRefaire: !!d.phrases.length && d.cle !== cle(), cours: cours ? { fait: cours.fait, sur: cours.sur, etape: cours.etape || "" } : null, attend: d.attend || "", voix: voixLa });
// Toutes celles qu'elle peut dire (sa voix les prépare d'avance), puis celles qu'elle peut dire maintenant
export const toutes = () => (d.phrases.length && d.cle === cle() ? d.phrases.map((x) => x.t) : []);
const permis = () => toutes().length && !(S("externe.iris", "conv") === "tout" && entendue());
export const maintenant = () => (permis() ? d.phrases.filter((x) => x.th !== "ici").map((x) => x.t) : []);
// Un thème au hasard, puis ses phrases encore bonnes à dire : dix goûts cochés ne couvrent pas la voix de ton récit
export function tirage(filtre) {
  const l = new Map(), bonnes = new Set(filtre(maintenant()));
  for (const x of permis() ? d.phrases : []) if (bonnes.has(x.t)) l.set(x.th, [...(l.get(x.th) || []), x.t]);
  const urne = [...l.keys()].flatMap((k) => Array(k === "recit" ? 4 : k === "jeux" ? 2 : 1).fill(k));
  return urne.length ? l.get(urne[Math.floor(Math.random() * urne.length)]) : [];
}
// Vous arrivez là où ton personnage est né → ses phrases pour ce moment ([] sinon, ou si c'est déjà dit aujourd'hui)
export function chezToi(lieux) {
  if (!permis() || !d.fiche || !memeLieu(d.fiche.lieu, lieux) || Date.now() - mem.get("iris.pays", 0) < 20 * 3600e3) return [];
  return d.phrases.filter((x) => x.th === "ici").map((x) => x.t);
}
export const chezToiDit = () => mem.set("iris.pays", Date.now());
// Ton anniversaire, pas encore souhaité cette année → ses phrases du jour. On retient l'année seulement, jamais le jour
export const duJour = () => (d.fiche && estAnniversaire(d.fiche) && mem.get("iris.vœux", 0) !== new Date().getFullYear() && !(S("externe.iris", "conv") === "tout" && entendue()) ? anniversaire(d.fiche, ton()) : []);
export const duJourDit = () => mem.set("iris.vœux", new Date().getFullYear());
// Tes équipiers entendraient sa réponse : elle garde ton histoire pour elle
export const secret = () => S("externe.iris", "conv") !== "eux" && entendue();
export const pourIA = (n) => (!d.fiche || secret() ? "" : resume(d.fiche, femme(), n));
const annonce = () => bus.emit("histoire", etat());

// ------------------------------------------------------------------ la voix de ses phrases
// Mot pour mot ce qu'elle dira, avec les deux façons dont elle t'appelle, et ton anniversaire
const prochain = (f) => { const a = new Date(), j = new Date(a.getFullYear(), f.mois - 1, f.jour, 23); return j < a ? new Date(a.getFullYear() + 1, f.mois - 1, f.jour, 23) : j; };
const aDire = () => [...new Set([...toutes(), ...(d.fiche && d.fiche.jour && d.fiche.mois ? anniversaire(d.fiche, ton(), prochain(d.fiche)) : [])].flatMap((t) => remplit(t)))];
const parVoix = async () => S("voice.mode", "neural") === "neural" && !!((await H.nv.status().catch(() => null)) || {}).installed;
async function compteVoix() {
  const l = (await parVoix()) ? aDire() : []; let n = 0;
  for (let i = 0; i < l.length; i += 25) n += (await Promise.all(l.slice(i, i + 25).map((t) => H.nv.has(t).catch(() => false)))).filter(Boolean).length;
  voixLa = l.length ? { faites: n, sur: l.length } : null; annonce();
}
// → { faites, sur }, ou null (voix de Helm coupée ou pas installée, rien à dire)
async function voix(moi) {
  const l = (await parVoix()) ? aDire() : [], t0 = Date.now(); if (!l.length || cours !== moi) return null;
  Object.assign(moi, { etape: "voix", fait: 0, sur: l.length }); annonce();
  let i = 0, faites = 0, ratees = 0;
  const file = async () => { while (i < l.length && cours === moi && ratees < 5) { const r = await H.nv.fabrique(l[i++]).catch(() => null); if (r && r.ok) faites++; else ratees++; moi.fait++; annonce(); } };
  await Promise.all(Array.from({ length: 8 }, file));
  console.log(`[iris] histoire du personnage: ${faites} voix sur ${l.length} en ${Math.round((Date.now() - t0) / 1000)} s`);
  return (voixLa = { faites, sur: l.length });
}
export async function voixSeules() {
  if (cours) return null; const moi = cours = { id: "histoire" + ++no, fait: 0, sur: 1, etape: "voix" }; annonce();
  const v = await voix(moi); if (cours === moi) cours = null; annonce(); return v;
}

// ------------------------------------------------------------------ plutôt jeu fermé
const attend = async (quoi) => { if (d.attend === quoi) return; d.attend = quoi; await H.histoire.garde(d); annonce(); };
export async function plusTard(f) { d.fiche = f; d.attend = "tout"; await H.histoire.garde(d); annonce(); }
async function reprends() {
  const quoi = d.attend; if (!quoi || cours || store.gameUp || vide(d.fiche) || (quoi === "tout" && S("modules.ai") === false && !ecrites(d.fiche, ton()).length)) return;
  await attend("");
  if (quoi === "voix") return voixSeules();
  bus.emit("histoire-seule", { debut: true }); const r = await ecrire(); if (r.annule) return;
  if (!r.ok) await attend("tout"); bus.emit("histoire-seule", r);
}
// Le jeu se lance pendant que ça travaille : la carte graphique est à lui, la suite se fera quand tu le fermeras
async function cede() { if (!cours) return; const quoi = cours.etape === "voix" ? "voix" : "tout"; annule(); await attend(quoi); bus.emit("histoire-seule", { cede: true }); }

export async function charge(f) {
  if (f) remplit = f;
  if (WEB || !H.histoire) return;
  try { d = { ...d, ...(await H.histoire.lit()) }; } catch {}
  annonce(); setTimeout(compteVoix, 20e3); setTimeout(reprends, 60e3);
  bus.on("jeu", (on) => { if (on) cede(); else setTimeout(reprends, 20e3); });
  let k = cle(); bus.on("settings", () => { if (cle() !== k) { k = cle(); annonce(); } }); // autre tempérament : « à refaire »
}
export async function garder(f) { d.fiche = f; d.attend = ""; await H.histoire.garde(d); annonce(); }
export async function effacer() { annule(); d = { ...NEUVE }; voixLa = null; await H.histoire.garde(d); annonce(); }
// « Iris, ne dis plus ça » → vrai si la phrase venait de là
export function oublie(t) {
  const n = d.phrases.length; d.phrases = d.phrases.filter((x) => x.t !== t);
  if (d.phrases.length === n) return false;
  H.histoire.garde(d); annonce(); return true;
}

export function annule() { if (!cours) return; const c = cours; cours = null; H.as.chatStop(c.id); annonce(); }
// Prépare les phrases, puis leur voix. Les anciennes servent jusqu'à ce que les nouvelles soient prêtes → { ok, n, voix } ou { ok: false, msg }
export async function ecrire() {
  if (cours) return { ok: false, msg: "It's already in progress." };
  const f = d.fiche, t = ton(), k0 = cle(), t0 = Date.now();
  if (vide(f)) return { ok: false, msg: "Tell me at least one thing about your character." };
  const recit = recitDe(f), questions = bouts(recit).flatMap((p) => releves(p).map((q) => [p, q])), moi = cours = { id: "histoire" + ++no, fait: 0, sur: questions.length + 1 };
  const l = ecrites(f, t), main = l.length, details = proches(recit); let muet = 0, pourquoi = "";
  annonce();
  for (const [p, q] of questions) {
    // La première question réveille l'IA locale : elle a droit à une minute, et à un deuxième essai
    for (let essai = 0; essai < 2; essai++) {
      const r = await H.as.chat(q, { id: moi.id, brut: true, timeoutMs: 60000, maxTokens: 160, temperature: 0 }).catch((e) => ({ ok: false, reason: e.message }));
      if (cours !== moi) return { ok: false, annule: true };
      if (r && r.ok) { detailsLus(r.text, p, f, details); break; }
      pourquoi = (r && r.reason) || ""; if (essai) muet++; else await new Promise((ok) => setTimeout(ok, 1500));
      if (cours !== moi) return { ok: false, annule: true };
    }
    if (muet) break;
    moi.fait++; annonce();
  }
  const nes = parDetail(details, t); l.push(...nes);
  console.log(`[iris] histoire du personnage: ${l.length} phrases (${main} des réponses, ${nes.length} du récit) en ${Math.round((Date.now() - t0) / 1000)} s${muet ? `, IA locale muette (${pourquoi})` : ""}`); // jamais ce qu'elles disent
  if (!l.length || (muet && !main)) cours = null;
  if (muet && !main) { annonce(); return { ok: false, msg: "The local AI isn't responding. Your story is saved: try again in a moment." }; }
  if (!l.length) { annonce(); return { ok: false, msg: "I need a little more: fill in an answer, or tell me about yourself in two or three sentences." }; }
  d.phrases = l.map(({ t: x, th }) => ({ t: x, th })).sort(() => Math.random() - 0.5); d.cle = k0; d.at = Date.now();
  await H.histoire.garde(d); const v = await voix(moi), coupe = cours !== moi; if (!coupe) cours = null;
  annonce(); bus.emit("histoire-prete");
  return coupe ? { ok: false, annule: true } : { ok: true, n: l.length, voix: v, sansRecit: !!muet };
}
