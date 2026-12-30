// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Iris dans ton salon Discord : elle répond aux équipiers qui disent son nom.
//  · Rien de ce qu'ils disent ne déclenche quoi que ce soit en jeu. Seule exception, dans Helm : ils peuvent
//    faire couper la musique que tu envoies dans le salon. Toi seul peux la remettre.
//  · Elle sait qui parle (Discord le dit à Helm), l'appelle par le surnom de sa fiche et peut reprendre une vanne
//    que tu as notée. Elle retient quelques petites choses sur le jeu, effaçables dans Réglages › Mes applications › Discord.
//  · Elle ne leur raconte rien de ta mémoire de vol : leur conversation a son propre fil.
import { norm, EN } from "./util.js";
import { S, store } from "./store.js";
import { toast } from "./ui.js";
import * as EXT from "./externe.js";
import { ARRIVEE, MUSIQUE_COUPEE, MUSIQUE_DEJA, PAS_POUR_EUX } from "../data/iris-vocal.js";

const H = window.helm;
// Phrases comparées sans accents ni majuscules
const MOTS = "(?:musiques?|zik|zique|chansons?|playlist|spotify|(?:le|du|ton|ce) son)";
// « On n'a pas envie d'entendre la musique, nous », « coupe la musique », « stop la musique ». Dans le doute, elle coupe.
const NON = new RegExp(`\\b(?:pas|(?<!mets |mettre )plus(?! fort)|marre|assez|ras[- ]le[- ]bol|coupe[rsz]?|arrete[rsz]?|stop(?:pe[rsz]?)?|enleve[rsz]?|retire[rsz]?|vire[rsz]?|baisse[rsz]?|eteins|eteindre|desactive[rsz]?)\\b.{0,45}\\b${MOTS}\\b|\\b${MOTS}\\b.{0,30}\\b(?:stop|suffit|off|soule|saoule|gonfle|insupportable)`);
const NON_EN = /\b(?:no|not|don't|dont|stop|cut|kill|mute|off|down|lower|enough|sick|tired|hate|remove|lose|without|less)\b.{0,45}\b(?:music|songs?|playlist|spotify|tunes?|sound)\b|\b(?:music|songs?|playlist|spotify|tunes?|sound)\b.{0,30}\b(?:stop|off|down|enough|annoying|sucks|unbearable|too loud)\b/;
const OUI_EN = /\b(?:play|put on|resume|start|turn up|turn on|louder|more)\b.{0,30}\b(?:music|songs?|playlist|spotify|tunes?)\b|\b(?:music|songs?|playlist|spotify)\b.{0,12}\b(?:up|on|louder|back)\b/;
const OUI = new RegExp(`\\b(?:remets?|mets?|remettre|relance|lance|monte|plus fort|plus de)\\b.{0,30}\\b${MOTS}\\b`);
export const pasDeMusique = (t) => (EN ? NON_EN : NON).test(norm(t));
export const deMusique = (t) => (EN ? OUI_EN : OUI).test(norm(t));

export function creer({ nom, estPourElle, comprend, reflechir, dire, libre, temperament, pilote }) {
  let dernier = 0, occupe = false, choses = 0, fil = [];
  let fiches = new Map();
  const charge = async () => { try { fiches = new Map((await H.potes.all()).map((p) => [p.id, p])); } catch {} };
  const dites = new Map();
  const tire = (l) => { const d = dites.get(l) || [], c = l.filter((x) => !d.includes(x)), t = (c.length ? c : l)[Math.floor(Math.random() * (c.length || l.length))]; dites.set(l, [...d, t].slice(-Math.floor(l.length * 0.6))); return t; };
  const pose = (t, x) => t.replaceAll("{n}", nom()).replace(/,? \{x\}/g, (m) => (x ? m.replace("{x}", x) : "")).replaceAll("{x}", x || "you");
  const eux = (t, opts = {}) => dire(t, { keep: true, ...opts, eux: true });
  // Personne ne parle depuis un instant : elle ne coupe la parole à personne
  async function silence(max = 5000) {
    const fin = Date.now() + max;
    for (let calme = 0; Date.now() < fin && calme < 3;) {
      const v = store.voice, parle = EXT.etat.parle || (v && v.members && v.members.some((m) => m.speaking && m.id !== v.moi));
      calme = parle ? 0 : calme + 1;
      await new Promise((ok) => setTimeout(ok, 150));
    }
  }

  function arrivee() { charge(); if (libre()) eux(pose(tire(ARRIVEE))); }

  // → true si la phrase était pour elle
  async function phrase(texte, qui) {
    const reste = estPourElle(texte);
    if (reste == null || !EXT.etat.on) return false;
    const f = qui && fiches.get(qui.id), appel = (f && (f.surnom || f.pseudo)) || (qui && qui.name) || "";
    // La musique du salon : toujours, même en plein combat, même si elle est fâchée
    if (pasDeMusique(reste)) {
      const avait = EXT.etat.musique;
      if (avait) { await EXT.musique(false, true); toast(`${appel || "A crewmate"} stopped your music in Discord`, ""); }
      if (libre()) eux(pose(tire(avait ? MUSIQUE_COUPEE : MUSIQUE_DEJA), appel));
      return true;
    }
    if (!libre() || occupe) return true;
    if (deMusique(reste) || comprend(reste)) { if (Date.now() - dernier > 6000) { dernier = Date.now(); eux(pose(tire(PAS_POUR_EUX), appel)); } return true; }
    if (Date.now() - dernier < 6000 || reste.split(/\s+/).filter(Boolean).length < 2) return true;
    dernier = Date.now(); occupe = true;
    try {
      const r = await reflechir([{ role: "system", content: consigne(f, appel) }, ...fil.slice(-6), { role: "user", content: `[${appel || "A crewmate"}] ${reste}` }], { maxTokens: 70, ms: 9000 });
      if (r && EXT.etat.on) {
        fil.push({ role: "user", content: `[${appel || "A crewmate"}] ${reste}` }, { role: "assistant", content: r }); fil = fil.slice(-12);
        await silence();
        if (EXT.etat.on && libre()) eux(r);
        if (qui && f && S("externe.retient", true) !== false) retenir(qui.id, appel, reste, f).catch(() => {});
      }
    } finally { occupe = false; dernier = Date.now(); }
    return true;
  }

  function consigne(f, appel) {
    const v = store.voice, la = ((v && v.members) || []).filter((m) => m.id !== v.moi).map((m) => { const g = fiches.get(m.id); return (g && g.surnom) || m.name; });
    const vannes = f && f.vannes.length ? [...f.vannes].sort(() => Math.random() - 0.5).slice(0, 3) : [];
    return `Your name is ${nom()}, the onboard artificial intelligence of ${pilote()} in the game Star Citizen. ${temperament()} You are a woman and you speak of yourself as one. `
      + `You are in their Discord voice channel${la.length ? ` with ${la.join(", ")}` : ""}. The person talking to you is ${appel ? `${appel}, ` : ""}a crewmate, not your pilot. `
      + (vannes.length ? `Jokes your pilot has written down about ${appel} (use only one of them, and only if it fits): ${vannes.join(" / ")}. ` : "")
      + (f && f.faits.length ? `What you know about ${appel}: ${f.faits.slice(-6).map((x) => x.fait).join(" / ")}. ` : "")
      + "Rules: answer in English, as spoken language, in one or two short sentences (25 words at most), with humor, on friendly terms, never mean or vulgar. Keep it casual. Don't always start with their name. "
      + "No lists, no emoji, no stage directions, no quotation marks, no square brackets. You can't operate anything for them. If you are asked something personal about your pilot, dodge it with humor. Don't make up figures, no proverbs, and answer what they just said.";
  }

  // Une petite chose à retenir sur lui (ses vaisseaux, ses habitudes en jeu) : une au plus par échange, cinq par session
  async function retenir(id, appel, dit, f) {
    if (choses >= 5 || dit.split(/\s+/).length < 6) return;
    const r = await reflechir([{ role: "system", content: `From one sentence, you pick out a lasting, amusing piece of information about a Star Citizen player: their favorite ship, their job in the game, a habit, a feat or a disaster in the game. Only what they say about themselves. Never health, real money, family, work, politics, religion, a real name or an address. Answer with a single short sentence in the third person, without their name (12 words at most), or exactly RIEN.` }, { role: "user", content: `${appel || "The player"} says: ${dit}` }], { maxTokens: 40, ms: 12000 });
    const t = String(r || "").replace(/^["«\s]+|["»\s]+$/g, "");
    if (!t || /\brien\b/i.test(t.slice(0, 12)) || t.length > 140 || f.faits.some((x) => x.fait.toLowerCase() === t.toLowerCase())) return;
    choses++;
    await H.potes.faitAdd(id, t); await charge();
  }

  charge();
  return { arrivee, phrase, charge, lignes: () => [...ARRIVEE.map((t) => pose(t)), ...MUSIQUE_COUPEE.map((t) => pose(t)), ...MUSIQUE_DEJA] };
}
