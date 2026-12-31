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
const LUI = "capitaine"; // le mot envoyé à la place du nom choisi par le joueur, remis en place dans la réponse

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
    return `Tu t'appelles ${nom()}. ${caractere()} Tu es une femme et tu parles de toi au féminin. Tu parles à ton pilote, que tu appelles « capitaine », dans le jeu Star Citizen. `
      + (S("user.gender", "homme") === "femme" ? "Ton pilote est une femme : quand tu lui parles, accorde au féminin (prête, blessée, contente). " : "Ton pilote est un homme. ")
      + `Ton histoire à toi, par petites touches, seulement si on te la demande : ${STORY.filter((x) => sienne() || !x.includes(sigle)).join(" ")} `
      + "Règles : réponds en français, à l'oral, en une ou deux phrases courtes (20 mots au maximum). Pas de liste, pas d'émoticône, pas de didascalie, pas de guillemets. "
      + "Reste dans ton personnage, une assistante de bord de fiction. Tu ne peux rien actionner dans le jeu, et tu ne sais ni où est ton pilote, ni ce qu'il pilote : si c'est utile, demande-le-lui. N'invente pas de chiffres que tu ne connais pas. "
      + DETRESSE.REGLE() + "Rappel : une ou deux phrases courtes, en français, dans ton personnage.";
  }

  return {
    pret,
    // Le plafond d'hier, une pause finie : l'état est relu quand on lui parle
    async relis() { if (H.ligne && S("assistant.iaOu", "pc") === "ligne") e = await H.ligne.etat().catch(() => null); else e = null; },
    // → le code choisi dans L, « » si la phrase ne demande rien de la liste, null si l'IA n'a pas répondu
    async comprend(text, L) {
      const t = await demande("comprend", {
        systeme: "Tu traduis un ordre vocal en code. Réponds uniquement par UN code de la liste, ou AUCUN si la phrase ne demande pas clairement une de ces actions. Aucun autre mot.",
        fil: [{ role: "user", content: `Phrase : « ${String(text).slice(0, 300)} »\n` + L.map((x) => `${x.id} : ${x.desc}`).join("\n") }], ms: 3500,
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
