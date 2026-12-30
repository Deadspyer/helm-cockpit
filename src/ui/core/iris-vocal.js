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
  const pose = (t, x) => t.replaceAll("{n}", nom()).replace(/,? \{x\}/g, (m) => (x ? m.replace("{x}", x) : "")).replaceAll("{x}", x || "toi");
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
      if (avait) { await EXT.musique(false, true); toast(`${appel || "Un équipier"} a coupé ta musique dans Discord`, ""); }
      if (libre()) eux(pose(tire(avait ? MUSIQUE_COUPEE : MUSIQUE_DEJA), appel));
      return true;
    }
    if (!libre() || occupe) return true;
    if (deMusique(reste) || comprend(reste)) { if (Date.now() - dernier > 6000) { dernier = Date.now(); eux(pose(tire(PAS_POUR_EUX), appel)); } return true; }
    if (Date.now() - dernier < 6000 || reste.split(/\s+/).filter(Boolean).length < 2) return true;
    dernier = Date.now(); occupe = true;
    try {
      const r = await reflechir([{ role: "system", content: consigne(f, appel) }, ...fil.slice(-6), { role: "user", content: `[${appel || "Un équipier"}] ${reste}` }], { maxTokens: 70, ms: 9000 });
      if (r && EXT.etat.on) {
        fil.push({ role: "user", content: `[${appel || "Un équipier"}] ${reste}` }, { role: "assistant", content: r }); fil = fil.slice(-12);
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
    return `Tu t'appelles ${nom()}, l'intelligence artificielle de bord de ${pilote()} dans le jeu Star Citizen. ${temperament()} Tu es une femme et tu parles de toi au féminin. `
      + `Tu es dans son salon vocal Discord${la.length ? ` avec ${la.join(", ")}` : ""}. Celui qui te parle est ${appel ? `${appel}, ` : ""}un équipier, pas ton pilote. `
      + (vannes.length ? `Vannes que ton pilote a notées sur ${appel} (sers-t'en d'une seule, et seulement si elle tombe bien) : ${vannes.join(" / ")}. ` : "")
      + (f && f.faits.length ? `Ce que tu sais de ${appel} : ${f.faits.slice(-6).map((x) => x.fait).join(" / ")}. ` : "")
      + "Règles : réponds en français, à l'oral, en une ou deux phrases courtes (25 mots au maximum), avec humour, complice, jamais méchante ni vulgaire. Tutoie-le. Ne commence pas toujours par son nom. "
      + "Pas de liste, pas d'émoticône, pas de didascalie, pas de guillemets, pas de crochets. Tu ne peux rien actionner pour lui. Si on te demande quelque chose de personnel sur ton pilote, esquive avec humour. N'invente pas de chiffres, pas de proverbe, et réponds à ce qu'il vient de dire.";
  }

  // Une petite chose à retenir sur lui (ses vaisseaux, ses habitudes en jeu) : une au plus par échange, cinq par session
  async function retenir(id, appel, dit, f) {
    if (choses >= 5 || dit.split(/\s+/).length < 6) return;
    const r = await reflechir([{ role: "system", content: `Tu relèves, dans une phrase, une information durable et amusante sur un joueur de Star Citizen : son vaisseau préféré, son métier en jeu, une habitude, un exploit ou une catastrophe en jeu. Seulement ce qu'il dit de lui-même. Jamais la santé, l'argent réel, la famille, le travail, la politique, la religion, un vrai nom ni une adresse. Réponds par une seule phrase courte à la troisième personne, sans son nom (12 mots au maximum), ou exactement RIEN.` }, { role: "user", content: `${appel || "Le joueur"} dit : ${dit}` }], { maxTokens: 40, ms: 12000 });
    const t = String(r || "").replace(/^["«\s]+|["»\s]+$/g, "");
    if (!t || /\brien\b/i.test(t.slice(0, 12)) || t.length > 140 || f.faits.some((x) => x.fait.toLowerCase() === t.toLowerCase())) return;
    choses++;
    await H.potes.faitAdd(id, t); await charge();
  }

  charge();
  return { arrivee, phrase, charge, lignes: () => [...ARRIVEE.map((t) => pose(t)), ...MUSIQUE_COUPEE.map((t) => pose(t)), ...MUSIQUE_DEJA] };
}
