// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Iris fredonne. Tout est calme, elle est bien : un petit air, très bas, sans un mot et sans rien afficher.
//  · Rare : une heure au moins entre deux airs, et tous passent avant que l'un d'eux revienne.
//  · Jamais par-dessus ta musique ou une conversation. core/assistant.js écarte le reste : combat, radio, bouderie, méfiance.
//  · Une voix de Helm, une alerte, « stop » ou un moment moins calme : l'air s'efface. Il n'est jamais envoyé dans Discord.
//  · « Iris, c'était quoi, ça ? » : elle répond (data/iris-fredon.js). « Iris, fredonne » : elle le fait.
import { bus, mem, plat, WEB, EN } from "./util.js";
import { store } from "./store.js";
import { audioCtx, voixEnCours, voiceMode, montreVoix, whenQuiet } from "./voice.js";
import { AIRS } from "../data/iris-fredon.js";

const H = window.helm;
const NIVEAU = 0.22, ECART = 60 * 60e3, MEMOIRE = 3 * 60e3, SALON = 30e3; // le niveau choisi à l'oreille : bien plus bas que sa voix
const CALME = /^(?:foot|landed|pilot|crew|quantum)$/;
let source = null, sortie = null, charge = false, dernier = { air: -1, at: -1e9 }, parle = -1e9;
bus.on("discord", (v) => { if (v && v.members && v.members.some((m) => m.speaking && m.id !== v.moi)) parle = performance.now(); });

export const enCours = () => !!source;
export const air = () => dernier.air;
const recent = () => !!source || performance.now() - dernier.at < MEMOIRE;

// L'air suivant : au hasard parmi ceux qui ne sont pas encore passés
function tire() {
  let faits = (mem.get("iris.airs", []) || []).filter((n) => n >= 0 && n < AIRS.length);
  if (faits.length >= AIRS.length) faits = faits.slice(-1);
  const l = AIRS.map((_, n) => n).filter((n) => !faits.includes(n)), n = l[Math.floor(Math.random() * l.length)];
  mem.set("iris.airs", [...faits, n]);
  return n;
}

// Le moment s'y prête → vrai. key : ce que tu fais (core/context.js)
export function pret(key) {
  return !WEB && !source && !charge && CALME.test(key) && voiceMode() === "neural" && performance.now() - dernier.at > ECART && performance.now() - parle > SALON;
}
// demande : tu le lui as demandé, ta musique ne l'empêche pas. → vrai si elle fredonne
export async function fredonne(volume, { demande = false } = {}) {
  if (WEB || source || charge || voiceMode() !== "neural") return false;
  charge = true;
  try {
    if (demande) await whenQuiet(); // elle finit sa phrase d'abord
    else { const s = await H.spotify.state().catch(() => null); if (s && s.ok && s.playing) return false; }
    const n = tire(), ac = audioCtx(), son = await ac.decodeAudioData(await (await fetch(AIRS[n])).arrayBuffer());
    if (voixEnCours()) return false;
    const s = source = ac.createBufferSource(), g = sortie = ac.createGain(), lache = montreVoix(s);
    s.buffer = son; s.connect(g); g.connect(ac.destination);
    g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(NIVEAU * volume, ac.currentTime + 0.5);
    dernier = { air: n, at: performance.now() };
    s.onended = () => { lache(); s.disconnect(); g.disconnect(); if (source === s) { source = sortie = null; } dernier.at = performance.now(); };
    s.start();
    return true;
  } catch (e) { console.warn("[iris] fredonnement :", e.message); return false; } finally { charge = false; }
}
export function arrete(sec = 0.4) {
  if (!source) return;
  const t = audioCtx().currentTime, g = sortie.gain, s = source;
  source = sortie = null; dernier.at = performance.now();
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + sec);
  try { s.stop(t + sec); } catch {}
}
bus.on("voix", () => { if (voixEnCours()) arrete(); });
bus.on("silence", () => arrete(0.1));
bus.on("context", ({ ctx }) => { if (source && !CALME.test(ctx.key)) arrete(); });

// ------------------------------------------------------------------ ce que tu lui en dis
const FINI = EN ? "(?: just now| before| again| iris| then)*$" : "(?: ca| la| a l instant| tout a l heure| iris| exactement| au juste)*$";
// « C'était quoi, ça ? » : seulement si elle vient de fredonner
const QUOI = new RegExp(EN
  ? `\\b(?:what (?:was|is|s) (?:that|this|it)(?: (?:sound|noise|tune|song|melody|thing|humming))?|what (?:were|are) you (?:doing|singing|humming)|what tune (?:was|is) (?:that|it))${FINI}`
  : `\\b(?:(?:c etait|c est) quoi|qu est ce que c (?:etait|est)|c (?:etait|est) quoi)(?: que)?(?: (?:ca|cela|ce (?:petit )?(?:bruit|son|truc|air|morceau)|cet air|cette (?:petite )?(?:chanson|musique|melodie)))?${FINI}|\\bqu est ce que tu (?:fais|faisais|chantes|chantais)${FINI}|\\btu (?:fais|faisais) quoi${FINI}`);
// « Tu fredonnes ? » : elle comprend à tout moment
const TU = EN ? /\b(?:are|were) you (?:humming|singing)\b|\byou(?: re| were) (?:humming|singing)\b|\bdid you (?:just )?hum\b|\bwhy (?:are|were) you humming\b/
  : /\btu (?:\w+ ){0,2}(?:fredonn|chantonn)\w*|\btu (?:chantais|sifflais|sifflotais)\b|\b(?:fredonn|chantonn)\w+ tu\b|\bqu est ce que tu (?:fredonn|chantonn)\w*/;
const DEMANDE = EN ? /^(?:(?:please|go on|can you|could you|will you|would you) )*hum(?: (?:for me|for us|me|something|a (?:little )?(?:tune|song)|again|please))*$/
  : /^(?:(?:allez|vas y|tu peux|peux tu|tu pourrais|tu veux bien|s il te plait) )*(?:me |nous |re ?)?(?:fredonn|chantonn)(?:e|es|er|ez)(?: (?:moi|nous|quelque chose|un (?:petit )?(?:air|truc|morceau)|une (?:petite )?(?:chanson|melodie)|encore|pour moi|s il te plait|stp))*$/;
const FIN = EN ? /^(?:please )?(?:stop|quit) (?:humming|singing)\b/ : /^(?:s il te plait )?(?:arretes?|cesses?|stop) (?:de |le |ton |ta )?(?:re)?(?:fredonn|chantonn|chant(?:er|e)\b|chanson\b)/;
// → "demande", "fin", "quoi", "rien" (elle n'a rien fredonné, ou plus depuis un moment), ou null : ça ne parle pas de ça
export function comprend(texte) {
  const t = plat(texte);
  if (DEMANDE.test(t)) return "demande";
  if (FIN.test(t)) return "fin";
  if (TU.test(t)) return recent() ? "quoi" : "rien";
  return recent() && QUOI.test(t) ? "quoi" : null;
}
