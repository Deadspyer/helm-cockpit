// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Oreille de l'assistante (écoute permanente) : Helm écoute le micro choisi dans les réglages,
// découpe tes phrases (détection de la voix par le volume), et Whisper les retranscrit sur ce PC.
// Une phrase n'est gardée que si elle s'adresse à l'assistante (son nom) ou si elle attend ta
// réponse ; tout le reste est oublié aussitôt. Rien n'est enregistré ni envoyé.
// Ce qui est entendu ne sert qu'à la conversation : jamais à envoyer une touche ou une action au jeu.
import { perdue } from "./absente.js";
import { EN } from "./util.js";
import { S } from "./store.js";
import { decoupeur, volume } from "./decoupe.js";
import { detecteur } from "./bruit.js";

const H = window.helm;
const RATE = 16000, FRAME = 1024; // 64 ms par bloc
const coupe = decoupeur(0.004);
let stream = null, ctx = null, node = null, running = false, deviceKey = null;
// La force de ta voix, mesurée avec toi (modules/ma-voix.js) : ton micro est ramené à CIBLE, et ce qui est nettement plus faible
// (un téléphone, la télé, la pièce à côté) n'est pas écouté. Le gain automatique est coupé : il remonterait ces voix-là
const CIBLE = 0.07, LOIN = { souple: [0.2, 0.1], normal: [0.3, 0.15], strict: [0.45, 0.22] };
let gain = 1, brut = false, mesure = null;
// Filtre de bruit : une phrase ne commence que si RNNoise entend une voix. S'il ne démarre pas, l'écoute se fait au volume, comme sans lui
const BRUIT = { souple: 0.3, normal: 0.5, strict: 0.7 };
let sourd = null, panne = false;
async function regleBruit() {
  if (S("assistant.bruit", true) === false || panne) { sourd = null; return; }
  if (!sourd) try { sourd = await detecteur(); } catch (e) { panne = true; console.warn("[iris] filtre de bruit :", e.message); }
}
function chance(x) {
  if (!sourd) return 1;
  try { return sourd.passe(x); } catch (e) { sourd = null; panne = true; regleForce(); console.warn("[iris] filtre de bruit :", e.message); return 1; }
}
const tri = () => !!mesure || (S("assistant.proche") === true && S("assistant.force", 0) > 0);
function regleForce() {
  const oui = brut && !mesure && !repli, [e, r] = LOIN[S("assistant.procheNiveau", "normal")] || LOIN.normal;
  gain = oui ? Math.min(60, CIBLE / S("assistant.force", 0)) : 1;
  coupe.regle(oui ? e * CIBLE : 0, oui ? r * CIBLE : 0, sourd ? BRUIT[S("assistant.bruitNiveau", "normal")] || BRUIT.normal : 0);
}
let voulue = false, repli = false; // écoute demandée ; micro par défaut à la place du micro choisi
let busy = 0, quietUntil = 0, lastVoiceAt = -1e9;
// Tu as parlé (à quelqu'un, en vocal, au téléphone…) dans les ms dernières millisecondes ?
// L'assistante ne prend pas la parole d'elle-même pendant que tu parles.
export function talkedWithin(ms) { return running && performance.now() - lastVoiceAt < ms; }
const waiters = [];
let onPhrase = null, capture = null, onSienne = null;
// Une phrase reconnue comme dite à Iris, avec son son et l'heure de sa fin : pour les clips vidéo (core/clips.js), jamais gardée ici
export function setSienne(f) { onSienne = f; }
// Apprentissage de ta voix : les phrases lues vont à l'empreinte, pas à la transcription (null : fini)
export function setCapture(f) { capture = f; }
// Phrase dont on ne sait pas dire si c'est toi : l'assistante le dit
let onDoute = null;
export function setDoute(f) { onDoute = f; }
// Pendant qu'elle parle ou réfléchit, l'écoute est fermée (elle s'entendrait elle-même) : seuls passent « stop » et un ordre
// clair dit avec son nom (l'assistante trie)
let onStop = null;
export function setStop(f) { onStop = f; }
// Pour l'écran de réglage (« est-ce qu'elle m'entend ? ») : niveau du micro et dernière phrase
// retranscrite, affichée à l'écran seulement, jamais enregistrée.
export const diag = { level: 0, heard: "", at: 0, forHer: null, err: "", errAt: 0, phrases: 0 };

const listeners = new Set();
const notify = () => listeners.forEach((f) => { try { f(state()); } catch {} });

export function state() { return { on: running, repli, device: S("assistant.micLabel", "") || "Micro par défaut de Windows" }; }
export function onState(f) { listeners.add(f); }
export function setHandler(f) { onPhrase = f; }
// L'assistante parle : on n'écoute pas sa propre voix (haut-parleurs)
export function hush(ms) { quietUntil = Math.max(quietUntil, performance.now() + ms); }
// Fin réelle de sa phrase : l'écoute reprend après ms (au lieu de l'estimation)
export function release(ms = 350) { quietUntil = performance.now() + ms; }

// Prochaine phrase dite dans les ms millisecondes (réponse à une question, suite de « Iris »)
// strict : la suite peut être un ordre, il faut être sûr que c'est toi
export function next(ms = 8000, { strict = false } = {}) {
  return new Promise((resolve) => {
    const w = { resolve, strict, timer: setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) waiters.splice(i, 1); resolve(null); }, ms) };
    waiters.push(w);
  });
}
// « Tais-toi », conversation finie : plus personne n'attend de phrase (next rend null, comme après un délai)
export function annule() { for (const w of waiters.splice(0)) { clearTimeout(w.timer); w.resolve(null); } }

// L'un après l'autre : deux démarrages en même temps (réglage changé, écran rouvert) ouvraient deux fois
// le micro, et les deux sons se mélangeaient dans la même phrase.
let file = Promise.resolve();
const aLaSuite = (f) => (file = file.then(f, f));
export const startEar = () => { voulue = true; return aLaSuite(demarre); };
export const stopEar = () => { voulue = false; return aLaSuite(arrete); };
// Mesure de la force : f reçoit le volume de chaque bloc de 64 ms, sans gain, et rien n'est écouté. null : l'écoute reprend
export const mesureForce = (f) => { voulue = true; return aLaSuite(() => { mesure = f; return demarre(); }); };
// Micro perdu (débranché, veille) : on repart tout de suite, au besoin sur le micro par défaut
const perdu = (s) => aLaSuite(async () => { if (stream !== s) return; await arrete(); if (voulue) await demarre(); });
// Un micro arrive ou s'en va : l'écoute arrêtée faute de micro reprend, et le micro choisi reprend sa place dès qu'il revient
let brancheT = 0;
navigator.mediaDevices?.addEventListener("devicechange", () => { clearTimeout(brancheT); brancheT = setTimeout(() => aLaSuite(rebranche), 800); });
async function rebranche() {
  if (!voulue || (running && !repli)) return;
  if (running) { if (!(await microphones()).some((m) => m.id === deviceKey)) return; await arrete(); }
  await demarre();
}

async function demarre() {
  const want = S("assistant.enabled", true) && S("assistant.wake", true) && !perdue();
  const dev = S("assistant.mic", "");
  if (!want) return arrete();
  const seul = tri();
  await regleBruit();
  if (running && deviceKey === dev && brut === seul) return regleForce();
  await arrete();
  repli = false;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { deviceId: dev ? { exact: dev } : undefined, channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: !seul },
    });
  } catch (e) {
    // Micro choisi débranché : retour au micro par défaut
    if (dev) { try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); repli = true; } catch { stream = null; } }
    if (!stream) { diag.err = "micro indisponible : " + e.message; diag.errAt = Date.now(); console.warn("[iris] micro indisponible :", e.message); notify(); return; }
  }
  const s = stream;
  s.getTracks().forEach((t) => { t.onended = () => perdu(s); });
  ctx = new AudioContext({ sampleRate: RATE });
  const src = ctx.createMediaStreamSource(stream);
  node = ctx.createScriptProcessor(FRAME, 1, 1);
  const mute = ctx.createGain();
  mute.gain.value = 0;
  node.onaudioprocess = (e) => frame(new Float32Array(e.inputBuffer.getChannelData(0)));
  src.connect(node); node.connect(mute); mute.connect(ctx.destination);
  running = true; deviceKey = dev; brut = seul;
  regleForce();
  notify();
}

async function arrete() {
  running = false;
  try { if (node) node.disconnect(); } catch {}
  try { if (stream) stream.getTracks().forEach((t) => t.stop()); } catch {}
  try { if (ctx) await ctx.close(); } catch {}
  stream = ctx = node = null; deviceKey = null;
  coupe.raz();
  notify();
}

// Liste des micros (noms visibles une fois l'accès au micro accordé)
export async function microphones() {
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter((d) => d.kind === "audioinput" && d.deviceId !== "default" && d.deviceId !== "communications")
    .map((d, i) => ({ id: d.deviceId, label: d.label || `Micro ${i + 1}` }));
}

// ---------------------------------------------------------------- découpage des phrases
function frame(x) {
  if (gain !== 1) for (let i = 0; i < x.length; i++) x[i] *= gain;
  const v = volume(x);
  diag.level = Math.max(v, diag.level * 0.8);
  if (mesure) { mesure(v); return; }
  if (coupe.parle) lastVoiceAt = performance.now();
  const p = coupe.bloc(x, v, chance(x));
  if (!p || p.duree < 0.45) return;
  if (performance.now() > quietUntil) send(p.blocs);
  else if (onStop && p.duree < 4.2 && !capture && !busy) send(p.blocs, true); // assez court pour « Iris, stop » ou un ordre
}

// Confusions de Whisper en tout début d'ordre (même son, autre mot). Rien n'est changé ailleurs dans la phrase.
const DEBUT = "^((?:h[eé]\\s+)?[\\p{L}]+\\s*,\\s*)?";
const CONFUS = EN ? [] : [
  [new RegExp(DEBUT + "(?:mais|mai|met|m[eè]|mes)\\s+(?=(?:moi |toi |nous )?(?:la |le |les |du |de la |une? |ma |mon |ta )?(?:musique|playlist|play|radio|son|spotify|volume|mode|cap|pause|chanson|morceau)(?!\\p{L}))", "iu"), "mets "],
  [new RegExp(DEBUT + "(?:sor|sort|saure?|sorts)\\s+(?=(?:le|les|tes?) )", "iu"), "sors "],
  [new RegExp(DEBUT + "sur\\s+(?=(?:le|les) trains?(?!\\p{L}))", "iu"), "sors "], // « sors le train », avec l'écoute rapide du jeu
];
export function corrige(t) {
  for (const [re, mot] of CONFUS) t = t.replace(re, (m, nom) => (nom || "") + (nom ? mot : mot[0].toUpperCase() + mot.slice(1)));
  return t;
}

async function send(parts, seulStop = false) {
  const fin = performance.now();
  if (busy > 1) return; // Whisper débordé : on laisse tomber plutôt que d'accumuler du retard
  const n = parts.reduce((a, p) => a + p.length, 0);
  const pcm = new Int16Array(n);
  let o = 0;
  for (const p of parts) for (let i = 0; i < p.length; i++) pcm[o++] = Math.max(-32768, Math.min(32767, p[i] * 32767));
  if (capture) { capture(pcm.buffer, n / RATE); return; }
  busy++;
  let r = null;
  try { r = await H.stt.hear(pcm.buffer, "me"); } catch (e) { r = { ok: false, reason: e.message }; }
  busy--;
  diag.phrases++;
  const text = r && r.ok ? corrige(r.text.trim()) : "";
  if (!r || !r.ok) { diag.err = (r && r.reason) || "?"; diag.errAt = Date.now(); if (!/vide|bruit|taille/.test(diag.err)) console.warn("[iris] Whisper :", diag.err); }
  if (!text || /^[\W_]*$/.test(text)) return;
  if (seulStop) { if (r.moi !== "non") onStop(text, !r.moi || r.moi === "oui"); return; } // se taire ne risque rien : un doute sur ta voix suffit
  diag.heard = text; diag.at = Date.now(); diag.forHer = null; diag.moi = r.moi || "";
  // Phrase attendue (réponse, suite de « Iris ») ; sinon on regarde si elle s'adresse à elle
  // « N'obéir qu'à ma voix » : une autre voix est oubliée, un doute ne déclenche rien
  const sur = !r.moi || r.moi === "oui";
  if (r.moi === "non" || r.moi === "panne") { diag.forHer = false; if (r.moi === "panne" && onDoute) onDoute(text, "panne"); return; }
  const w = sur || !waiters[0] || !waiters[0].strict ? waiters.shift() : null;
  if (!sur && !w) { diag.forHer = onDoute ? onDoute(text, "doute") !== false : false; return; }
  if (w) { clearTimeout(w.timer); diag.forHer = true; w.resolve(text); }
  else if (onPhrase) diag.forHer = onPhrase(text) !== false;
  if (diag.forHer && onSienne) onSienne(pcm, RATE, fin);
}
