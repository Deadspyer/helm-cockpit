// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Oreille d'Iris sur ton salon Discord (communication externe activée seulement) : le son de Discord, pris à
// part par Windows, est découpé en phrases, transcrit par Whisper sur ce PC, puis oublié. Rien n'est gardé.
// Ce qui vient d'ici ne passe jamais par les ordres du jeu (voir core/iris-discord.js).
import { decoupeur, volume } from "./decoupe.js";

const H = window.helm;
const coupe = decoupeur(0.003);
let onPhrase = null, ouverte = false, occupe = false;

export function ouvre(f) { onPhrase = f; ouverte = true; coupe.raz(); }
export function ferme() { ouverte = false; onPhrase = null; coupe.raz(); }

// Blocs de 64 ms, 16 bits, mono
export function recoit(b) {
  if (!ouverte) return;
  const x = new Int16Array(b.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b), p = coupe.bloc(x, volume(x) / 32768);
  // Trop long : une conversation entre eux. Déjà une phrase en cours d'écoute : on laisse passer.
  if (p && p.duree >= 0.6 && p.duree <= 12 && !occupe) envoie(p.blocs, p.debut, p.fin);
}
async function envoie(l, t0, t1) {
  const n = l.reduce((a, m) => a + m.length, 0), pcm = new Int16Array(n);
  let o = 0;
  for (const m of l) { pcm.set(m, o); o += m.length; }
  occupe = true;
  let r = null;
  try { r = await H.stt.hear(pcm.buffer, "discord", t0, t1); } catch {}
  occupe = false;
  const t = r && r.ok ? r.text.trim() : "";
  if (ouverte && t && !/^[\W_]*$/.test(t) && onPhrase) onPhrase(t, r.qui || null);
}
