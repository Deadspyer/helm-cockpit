// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'IA en ligne du joueur, du côté d'Iris (la liaison, la clé et le plafond : main/services/ia-ligne.js). Deux rôles, rien d'autre :
//  · comprend : une phrase que rien n'a reconnue → un code de la liste fermée des ordres, ou aucun ;
//  · repond : une réplique, quand aucune phrase écrite ne convient.
// Ce qui part sur Internet : la phrase dite à Iris, son caractère et son histoire à elle, « il » ou « elle », et le fil de cette conversation.
// Ce qui ne part jamais : ce que dit la télémétrie (lieu, vaisseau, vols), le pseudo et le nom que le joueur s'est choisi, ses souvenirs et le
// passé de son personnage, la lettre, ce qu'on dit dans Discord, et tout ce qui suit une confidence grave.
import { S } from "./store.js";
import { toast } from "./ui.js";
import { STORY } from "../data/iris-histoire.js";
import * as DETRESSE from "./detresse.js";

const H = window.helm;
const FIL_MS = 10 * 60e3; // au-delà, une nouvelle conversation commence
const LUI = "captain"; // le mot envoyé à la place du nom choisi par le joueur, remis en place dans la réponse

export function creer({ nom, caractere, sienne, sigle, appelle, grave, numero, occupe }) {
  let e = null, fil = [], le = 0;
  if (H.ligne) { H.ligne.onChange((x) => { e = x; }); H.ligne.etat().then((x) => { e = x; }).catch(() => {}); }

  const pret = () => !!(e && e.pret) && !grave();
  const demande = async (quoi, o) => {
    occupe(true);
    try {
      const r = await H.ligne.demande(quoi, { ...o, id: numero() }).catch(() => null);
      if (r && (r.dit || r.avis)) toast(r.dit || r.avis, "warn");
      return r && r.ok ? r.text : null;
    } finally { occupe(false); }
  };
  const remets = (t) => t.replace(new RegExp(`(?<!\\p{L})${LUI}(?!\\p{L})`, "giu"), (m) => (m[0] === m[0].toLowerCase() ? appelle() : appelle().replace(/^./, (c) => c.toUpperCase())));

  function consigne() {
    return `Your name is ${nom()}. ${caractere()} You are a woman. You're talking to your pilot, whom you call “captain”, in the game Star Citizen. `
      + (S("user.gender", "homme") === "femme" ? "Your pilot is a woman. " : "Your pilot is a man. ")
      + `Your own story, in small touches, only if you're asked about it: ${STORY.filter((x) => sienne() || !x.includes(sigle)).join(" ")} `
      + "Rules: answer in English, as spoken language, in one or two short sentences (20 words at most). No lists, no emoji, no stage directions, no quotation marks. "
      + "Stay in character, a fictional ship assistant. You can't operate anything in the game, and you know neither where your pilot is nor what they're flying: if it helps, ask them. Don't make up numbers you don't know. "
      + DETRESSE.REGLE() + "Reminder: one or two short sentences, in English, in character.";
  }

  return {
    pret,
    // Le plafond d'hier, une pause finie : l'état est relu quand on lui parle
    async relis() { if (H.ligne && S("assistant.iaOu", "pc") === "ligne") e = await H.ligne.etat().catch(() => null); else e = null; },
    // → le code choisi dans L, « » si la phrase ne demande rien de la liste, null si l'IA n'a pas répondu
    async comprend(text, L) {
      const t = await demande("comprend", {
        systeme: "You turn a voice command into a code. Answer with just ONE code from the list, or NONE if the sentence doesn't clearly ask for one of these actions. No other word.",
        fil: [{ role: "user", content: `Sentence: “${String(text).slice(0, 300)}”
` + L.map((x) => `${x.id}: ${x.desc}`).join("\n") }], ms: 3500,
      });
      return t == null ? null : ((t.match(/\b(c\d+)\b/i) || [])[1] || "").toLowerCase();
    },
    // → sa réplique, ou null
    async repond(text) {
      if (Date.now() - le > FIL_MS) fil = [];
      le = Date.now();
      const dit = { role: "user", content: String(text).slice(0, 600) };
      const t = await demande("repond", { systeme: consigne(), fil: [...fil, dit], ms: 8000 });
      if (!t || grave()) return null;
      fil = [...fil, dit, { role: "assistant", content: t }].slice(-6);
      return remets(t);
    },
    oublie() { fil = []; },
  };
}
