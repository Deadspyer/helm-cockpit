// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Annonces vocales : voix naturelle (Qwen3-TTS, sur ce PC), voix Windows ou rien. Les annonces ne sont que de l'information : elles
// n'envoient jamais de touche au jeu.
import { bus, mem } from "./util.js";
import { S } from "./store.js";
import { toast } from "./ui.js";
import { perdue } from "./absente.js";

let nvWarned = false;
let last = { text: "", at: 0 };

export function voiceMode() { return S("voice.mode", "neural"); }

// Carte graphique occupée par le jeu : une phrase peut mettre longtemps à se fabriquer. Passé un délai, elle reste écrite (et sert la
// prochaine fois). « Laisser la carte au jeu » (Réglages › Voix) : seules les phrases déjà enregistrées sont dites
const CARTE = "graphics card left to the game";
const enDelai = (p, ms) => { let t = 0; return Promise.race([p, new Promise((ok) => { t = setTimeout(() => ok(null), ms); })]).finally(() => clearTimeout(t)); };

// patience (ms) : réponse longue à fabriquer → au-delà, une petite phrase d'attente d'Iris (« J'y suis presque »)
// limite (ms) : au-delà, la phrase n'est plus dite
export async function speak(text, { force = false, patience = 0, limite = 0 } = {}) {
  const mode = voiceMode();
  if (mode === "off" && !force) return;
  if (!force && mem.get("iris.muted", false)) return; // sa voix est coupée : ses annonces aussi
  // Pas deux fois la même phrase en 4 s
  if (!force && text === last.text && performance.now() - last.at < 4000) return;
  last = { text, at: performance.now() };
  if (perdue()) return speakSystem(text, { force });
  if (mode === "win") return speakWindows(text);
  // Voix naturelle (aussi pour un ancien réglage « VoiceAttack ») : un second essai si elle a raté
  const max = limite || (force ? 25000 : 8000);
  if (await speakNeural(text, force, { patience, limite: max })) return;
  if (await speakNeural(text, force, { limite: max })) return;
  const st = await window.helm.nv.status().catch(() => null);
  if (st && st.installed) {
    // Installée mais muette : on ne remplace pas sa voix par la voix Windows, on le signale
    if (!nvWarned) { nvWarned = true; toast("The natural voice didn't respond (details in the logs, Settings › Helm)", "warn"); }
    return;
  }
  if (!nvWarned) { nvWarned = true; toast("Natural voice not installed (Settings › Iris › Voice): using the Windows voice for now", "warn"); }
  speakWindows(text);
}

export function speakWindows(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const fr = speechSynthesis.getVoices().find((v) => v.lang && v.lang.startsWith("en"));
  if (fr) u.voice = fr;
  u.lang = "en-GB";
  u.rate = 1.05;
  u.volume = vol();
  speechSynthesis.speak(u);
}

// Une phrase de la voix Windows dans la file. Coupée avant d'avoir commencé, elle n'annonce pas toujours sa fin : sans cette garde,
// la file attendrait pour toujours et Iris se croirait encore en train de parler
const ditWindows = (u) => new Promise((ok) => {
  let vide = 0, garde = 0; const fin = () => { clearInterval(garde); ok(); }, t0 = performance.now();
  u.onend = fin; u.onerror = fin;
  garde = setInterval(() => { vide = speechSynthesis.speaking || speechSynthesis.pending ? 0 : vide + 1; if (vide > 3 || performance.now() - t0 > 40000) fin(); }, 300);
  speechSynthesis.speak(u);
});

const vol = () => Math.max(0.1, Math.min(1, S("voice.volume", 1)));
const rvol = () => Math.max(0, Math.min(1, S("voice.radioVol", S("voice.volume", 1))));

// ------------------------------------------------------------------ voix naturelle
// Les annonces passent l'une après l'autre ; une annonce restée plus de 3 s en attente est
// abandonnée (une hauteur dépassée ne sert plus à rien).
let ctx = null, chain = Promise.resolve();
let gen = 0; const live = new Set(); // les sons de Helm en cours
const entre = (src) => { live.add(src); bus.emit("voix"); }, sort = (src) => { live.delete(src); bus.emit("voix"); };
// Bip d'approche : très discret, de plus en plus rapide près du sol (son seul, aucune action en jeu)
let beepTimer = null, beepAlt = null;
export function approachBeep(alt) {
  beepAlt = alt;
  if (alt == null || !S("voice.approachBeep", true)) { clearTimeout(beepTimer); beepTimer = null; return; }
  if (beepTimer) return;
  const tick = () => {
    beepTimer = null;
    if (beepAlt == null || !S("voice.approachBeep", true)) return;
    const ac = audio(), t = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = "sine"; o.frequency.value = beepAlt < 5 ? 1320 : 1040;
    const v = Math.max(0.01, Math.min(0.5, S("voice.beepVol", 0.15))) * 0.25;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.08);
    // 300 m : un bip toutes les 1,4 s … 2 m : quasi continu
    const gap = Math.max(70, Math.min(1400, 70 + Math.sqrt(Math.max(0, beepAlt) / 300) * 1330));
    beepTimer = setTimeout(tick, gap);
  };
  tick();
}

// Résout quand tout ce qui est en file a fini d'être dit (voix naturelle ou voix Windows)
export async function whenQuiet() {
  await chain.catch(() => {});
  const t0 = performance.now();
  while (window.speechSynthesis && speechSynthesis.speaking && performance.now() - t0 < 30000) await new Promise((ok) => setTimeout(ok, 120));
}

// Une voix de Helm parle en ce moment (Iris, station, annonce, alerte) : la radio baisse
export const voixEnCours = () => live.size > 0 || !!(window.speechSynthesis && speechSynthesis.speaking);

// « Tais-toi » : coupe la phrase en cours, oublie celles en attente et celles encore en fabrication (gen a changé)
export function silence() {
  gen++;
  for (const s of [...live]) { if (s.tient) continue; try { s.stop(); } catch {} live.delete(s); }
  try { speechSynthesis.cancel(); } catch {}
  bus.emit("silence");
}

// Communication externe : la voix d'Iris part aussi dans ce nœud (réglé par externe.js), sinon seulement dans le casque
let castNode = null;
export function setCast(n) { castNode = n; }
let priseNode = null; // clips vidéo : sa voix et celles des stations y vont aussi (core/clips.js)
export function setPrise(n) { priseNode = n; }
export function audioCtx() { return audio(); }
function audio() {
  if (!ctx) ctx = new AudioContext({ latencyHint: "interactive" });
  if (ctx.state !== "running") ctx.resume().catch((e) => console.warn("[voix] sortie audio en pause :", e.message));
  return ctx;
}

// Réverbération : une petite salle autour de la voix (réponse impulsionnelle calculée une fois)
const ROOMS = { small: { sec: 0.45, decay: 4.5 } };
// Ancien réglage (aucune / légère / moyenne) → dosage
const reverbAmt = () => { const a = S("voice.reverbAmt", null); if (a != null) return Math.max(0, Math.min(100, Number(a) || 0)); return { off: 0, light: 12, medium: 30 }[S("voice.reverb", "light")] ?? 12; };
const irs = {};
function room(ac, kind) {
  const r = ROOMS[kind];
  if (!irs[kind]) {
    const len = Math.floor(ac.sampleRate * r.sec), pre = Math.floor(ac.sampleRate * 0.018);
    const buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = pre; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - (i - pre) / (len - pre), r.decay);
    }
    irs[kind] = buf;
  }
  return irs[kind];
}

// Sortie : volume, puis réverbération (si choisie)
function output(ac) {
  const out = ac.createGain();
  out.gain.value = vol();
  out.connect(ac.destination);
  if (castNode) out.connect(castNode);
  if (priseNode) out.connect(priseNode);
  const amt = reverbAmt() / 100;
  if (amt <= 0) return out;
  const r = { wet: 0.45 * amt, dry: 1 - 0.15 * amt };
  const input = ac.createGain();
  const dry = ac.createGain(); dry.gain.value = r.dry;
  const conv = ac.createConvolver(); conv.buffer = room(ac, "small");
  const warm = ac.createBiquadFilter(); warm.type = "lowpass"; warm.frequency.value = 5200;
  const wet = ac.createGain(); wet.gain.value = r.wet;
  input.connect(dry); dry.connect(out);
  input.connect(conv); conv.connect(warm); warm.connect(wet); wet.connect(out);
  return input;
}

// Effet « IA de bord » (facultatif) : bande radio douce, présence dans les aigus, léger écho
// métallique. Assez discret pour rester très intelligible.
function chainFx(ac, radio) {
  const out = output(ac);
  if (!radio) return out;
  const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 170;
  const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7200;
  const pres = ac.createBiquadFilter(); pres.type = "peaking"; pres.frequency.value = 2600; pres.Q.value = 0.9; pres.gain.value = 4;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.12;
  const dly = ac.createDelay(0.05); dly.delayTime.value = 0.019;
  const fb = ac.createGain(); fb.gain.value = 0.22;
  const wet = ac.createGain(); wet.gain.value = 0.16;
  hp.connect(lp); lp.connect(pres); pres.connect(comp); comp.connect(out);
  comp.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(out);
  return hp;
}

// Son iris suit sa voix (core/iris-oeil.js), et seulement la sienne : on écoute à côté de la sortie, sans rien y changer
let suivi = null, sienne = 0;
export const suitVoix = () => (sienne > 0 ? suivi : null);
function ecouteur(ac) { if (!suivi) { suivi = ac.createAnalyser(); suivi.fftSize = 2048; suivi.smoothingTimeConstant = 0.3; } return suivi; }
// Elle fredonne (core/fredon.js) : son iris suit aussi, plus doucement → la fonction qui arrête
export function montreVoix(src) { const ac = audio(), g = ac.createGain(); g.gain.value = 0.45; src.connect(g); g.connect(ecouteur(ac)); sienne++; let fini = false; return () => { if (!fini) { fini = true; sienne--; g.disconnect(); } }; }
// Une scène avec son propre son (core/reveil.js), dans le casque seulement. Tant qu'elle dure, les annonces attendent ; « stop » ne la coupe pas
// → { an : ce qu'on entend, t() : où en est le son, en secondes }
export function joueScene(buf, fini) {
  const ac = audio(), src = ac.createBufferSource(), g = ac.createGain(), an = ac.createAnalyser(), debut = ac.currentTime + 0.06; let ok;
  an.fftSize = 2048; an.smoothingTimeConstant = 0.3; src.buffer = buf; src.connect(an); src.connect(g); g.connect(ac.destination); g.gain.value = vol();
  const jouee = new Promise((r) => { ok = r; }); chain = chain.catch(() => {}).then(() => jouee);
  src.tient = true; entre(src); src.onended = () => { src.disconnect(); g.disconnect(); sort(src); ok(); fini(); }; src.start(debut);
  return { an, t: () => ac.currentTime - debut - (ac.outputLatency || 0) };
}
function play(ac, buf) {
  return new Promise((resolve) => {
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.connect(chainFx(ac, S("voice.radio", false)));
    src.connect(ecouteur(ac)); sienne++;
    entre(src);
    src.onended = () => { sienne--; src.disconnect(); sort(src); resolve(); };
    src.start();
  });
}

// ------------------------------------------------------------------ radio (contrôleur des stations)
// Bande étroite de radio, légère saturation, souffle et grésillements, bip d'ouverture et de fin.
// Pure ambiance : rien n'est envoyé au jeu.
function noiseBuf(ac, sec) {
  const b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0015 ? 3 : 0.35);
  return b;
}
function beep(ac, at, out, f = 1250, len = 0.09) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.value = f; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.25, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g); g.connect(out); o.start(at); o.stop(at + len + 0.02);
}
function playRadio(ac, buf) {
  return new Promise((resolve) => {
    const out = ac.createGain(); out.gain.value = rvol(); out.connect(ac.destination); if (priseNode) out.connect(priseNode);
    const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 380;
    const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3000;
    const mid = ac.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = 1700; mid.Q.value = 1.2; mid.gain.value = 6;
    const sh = ac.createWaveShaper(); const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 2.4) / Math.tanh(2.4); }
    sh.curve = curve;
    hp.connect(lp); lp.connect(mid); mid.connect(sh); sh.connect(out);
    const t = ac.currentTime + 0.05, dur = buf.duration;
    beep(ac, t, out, 1250);
    const n = ac.createBufferSource(); n.buffer = noiseBuf(ac, dur + 0.6);
    const nf = ac.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = 1800; nf.Q.value = 0.7;
    const ng = ac.createGain(); ng.gain.value = 0.09;
    n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t); n.stop(t + dur + 0.55);
    const src = ac.createBufferSource(); src.buffer = buf; entre(src);
    src.connect(hp); src.start(t + 0.18);
    beep(ac, t + 0.25 + dur, out, 900, 0.12);
    const fin = setTimeout(resolve, (0.5 + dur) * 1000);
    src.onended = () => {
      sort(src);
      if (ac.currentTime > t + 0.1 + dur) return;
      // Coupée en route : le souffle et le bip de fin s'arrêtent avec elle, et la suite n'attend pas
      clearTimeout(fin); n.stop(); out.disconnect(); resolve();
    };
  });
}

// Réplique radio : la voix de la station (chaque station garde la sienne). Mise en file après ce qui est
// en train d'être dit (Iris parle d'abord, la station répond). after : la réplique d'Iris à laisser passer
// d'abord (la réponse est fabriquée pendant ce temps). standby : si la réponse n'est toujours pas prête quand
// Iris a fini, le contrôleur fait patienter (« Ici le contrôle, patientez. », déjà prêt). Toujours rien après « attente » : une
// réponse courte, enregistrée d'avance (secours) ; sinon la réponse reste écrite. → "voix", "secours", "" (rien n'a été dit)
export async function speakRadio(text, voice = null, { after = null, standby = "", secours = [], attente = 9000, onStart = null, onStandby = null, onSecours = null } = {}) {
  if (voiceMode() === "off") return "";
  const g = gen, who = voice ? "atc:" + voice : "atc";
  let got = false;
  const rp = window.helm.nv.say(text, who).catch(() => null).finally(() => { got = true; });
  if (after) await Promise.resolve(after).catch(() => {});
  if (standby && !got) { await new Promise((ok) => setTimeout(ok, 250)); if (!got && g === gen) speakRadio(standby, voice, { onStart: onStandby }); }
  const r = await enDelai(rp, attente);
  if (g !== gen) return "";
  if (!r || !r.ok || !(r.wav || r.parts)) {
    if (!r) console.warn(`[voix] réponse de la station pas prête en ${Math.round(attente / 1000)} s`);
    for (const s of secours) if (await window.helm.nv.has(s, who).catch(() => false)) return g === gen && (await speakRadio(s, voice, { onStart: (d) => onSecours && onSecours(s, d) })) ? "secours" : "";
    // Voix naturelle installée : jamais remplacée par la voix Windows
    if (!r || r.reason !== "voice not installed" || !window.speechSynthesis) return "";
    const u = new SpeechSynthesisUtterance(text); u.lang = "en-GB"; u.pitch = 0.5; u.volume = rvol(); if (onStart) u.onstart = () => onStart(0);
    chain = chain.then(() => g === gen && ditWindows(u));
    return chain.then(() => "voix");
  }
  const ac = audio();
  let buf;
  try { buf = await decodeClip(ac, r); }
  catch (e) { console.warn("[voix] radio illisible :", e.message); return ""; }
  chain = chain.then(() => new Promise((ok) => setTimeout(ok, 450))).then(() => { if (g !== gen) return null; if (onStart) onStart(buf.duration); return playRadio(ac, buf); }).catch((e) => console.warn("[voix] radio :", e.message));
  return chain.then(() => "voix");
}

// ------------------------------------------------------------------ voix système (alertes du PC, manettes)
// Pas Iris : une voix à part (« Système » par défaut, Réglages › Iris › Voix), annoncée par un court carillon et un
// peu plus « machine ». Elle parle même assistante coupée, et ne part pas dans Discord (câble virtuel).
// Information seulement : rien n'est envoyé au jeu.
const sysWho = () => S("voice.system", "systeme") || "systeme";
export function prepareSystem(lines, prio = 2) { prepareVoice((lines || []).map((text) => ({ text, who: sysWho() })), prio); }
function tone(ac, out, at, f, len) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = "triangle"; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.16, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g); g.connect(out); o.start(at); o.stop(at + len + 0.02);
}
function sysOut(ac) { const out = ac.createGain(); out.gain.value = vol(); out.connect(ac.destination); return out; }
const chime = (ac, out, t) => { tone(ac, out, t, 740, 0.1); tone(ac, out, t + 0.12, 1110, 0.16); };
function playSystem(ac, buf) {
  return new Promise((resolve) => {
    const out = sysOut(ac);
    const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 160;
    const pres = ac.createBiquadFilter(); pres.type = "peaking"; pres.frequency.value = 3200; pres.Q.value = 0.8; pres.gain.value = 3;
    // Compression douce, sans écho : l'ancien écho court (12 ms) donnait un grain métallique pris pour des parasites
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.18;
    hp.connect(pres); pres.connect(comp); comp.connect(out);
    const t = ac.currentTime + 0.03;
    chime(ac, out, t);
    const src = ac.createBufferSource(); src.buffer = buf; src.connect(hp); entre(src);
    src.onended = () => { sort(src); resolve(); };
    src.start(t + 0.4);
  });
}
export async function speakSystem(text, { force = false } = {}) {
  const mode = voiceMode(), g = gen;
  if (mode === "off" && !force) return;
  if (mode !== "win") {
    const r = await window.helm.nv.say(text, sysWho()).catch(() => null);
    if (g !== gen) return;
    if (r && r.ok && (r.wav || r.parts)) {
      const ac = audio();
      try {
        const buf = await decodeClip(ac, r);
        chain = chain.then(() => (g === gen ? playSystem(ac, buf) : null)).catch((e) => console.warn("[voix] système :", e.message));
        return chain;
      } catch (e) { console.warn("[voix] voix système illisible :", e.message); }
    }
  }
  // Voix Windows : carillon, puis une autre voix française que celle d'Iris si Windows en a plusieurs
  if (!window.speechSynthesis) return;
  const frs = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.startsWith("en"));
  const u = new SpeechSynthesisUtterance(text);
  if (frs.length) u.voice = frs[frs.length > 1 ? 1 : 0];
  u.lang = "en-GB"; u.pitch = 0.8; u.volume = vol();
  chain = chain.then(() => { if (g !== gen) return; const ac = audio(); chime(ac, sysOut(ac), ac.currentTime + 0.03); return new Promise((ok) => setTimeout(ok, 420)); })
    .then(() => g === gen && ditWindows(u));
  return chain;
}

// Essai depuis les réglages, quel que soit le mode choisi
export const sayNeural = (text) => speakNeural(text);
// Écouter une voix (Réglages) : Iris telle qu'à bord, une station à la radio
export const hearVoice = (id, text) => (id === "iris" ? speakNeural(text, true) : id === "systeme" ? speakSystemAs(id, text) : speakRadio(text, id));
// Écouter la voix « Système » telle qu'elle annonce (même si une autre voix est choisie pour les alertes)
async function speakSystemAs(id, text) {
  const r = await window.helm.nv.say(text, id).catch(() => null);
  if (!r || !r.ok || !(r.wav || r.parts)) return speakSystem(text, { force: true });
  const ac = audio(), buf = await decodeClip(ac, r);
  chain = chain.then(() => playSystem(ac, buf));
  return chain;
}
// Phrases à préparer d'avance (prio 1 : bientôt, même en jeu ; 2 : quand le PC est libre)
export function prepareVoice(list, prio = 2) {
  if (voiceMode() !== "neural" || !list || !list.length) return;
  window.helm.nv.prepare(list.filter((x) => x && x.text).map((x) => ({ text: String(x.text), who: x.who || undefined })), prio).catch(() => {});
}

// Phrases d'attente d'Iris, préparées d'avance : quand sa réponse se fait attendre (jeu gourmand, moteur à
// charger), puis, si c'est vraiment long, une seconde plus courte
export const WAIT_LINES = ["Hmm… hold on, I'm thinking.", "Let me think for a second.", "Good question… hold on.", "Hmm, let's see…", "One second, I'm looking for the words.", "Hold on, let me think about it."];
export const STILL_LINES = ["I'm almost there.", "Just a moment longer.", "Almost…"];
let lastFill = "";
export async function filler(list = WAIT_LINES) {
  if (voiceMode() !== "neural") return false;
  const left = list.filter((t) => t !== lastFill), g = gen;
  for (const t of left.sort(() => Math.random() - 0.5)) {
    // Seulement une phrase déjà prête : fabriquée maintenant, elle arriverait après la réponse
    const la = await window.helm.nv.has(t).catch(() => false);
    if (g !== gen) return false;
    if (la) { lastFill = t; return speakNeural(t, true); }
  }
  return false;
}

// Son reçu (une phrase, ou plusieurs fabriquées ensemble) → une seule piste, jouée d'une traite
async function decodeClip(ac, r) {
  const dec = [];
  for (const w of r.parts || [r.wav]) dec.push(await ac.decodeAudioData(w.buffer.slice(w.byteOffset, w.byteOffset + w.byteLength)));
  if (dec.length === 1) return dec[0];
  const gap = Math.round(ac.sampleRate * 0.22), ch = Math.max(...dec.map((b) => b.numberOfChannels));
  const out = ac.createBuffer(ch, dec.reduce((a, b) => a + b.length, 0) + gap * (dec.length - 1), ac.sampleRate);
  let o = 0;
  for (const b of dec) { for (let c = 0; c < ch; c++) out.getChannelData(c).set(b.getChannelData(Math.min(c, b.numberOfChannels - 1)), o); o += b.length + gap; }
  return out;
}

// → true si la phrase a été dite (ou mise en file) par la voix naturelle, ou si « tais-toi » est passé avant qu'elle soit prête
// Une annonce (hauteur, train…) périmée après 3 s d'attente est abandonnée ; une réponse de
// l'assistante (reply = true) est toujours dite, même si le PC a mis du temps à la préparer.
async function speakNeural(text, reply = false, { patience = 0, limite = 30000 } = {}) {
  const g = gen, still = patience ? setTimeout(() => g === gen && filler(STILL_LINES), patience) : null;
  const r = await enDelai(window.helm.nv.say(text).catch((e) => ({ ok: false, reason: e.message })), limite);
  clearTimeout(still);
  if (g !== gen) return true;
  if (!r) { console.warn(`[voix] phrase pas prête en ${Math.round(limite / 1000)} s: elle reste écrite`); return true; }
  if (r.reason === CARTE) return true;
  if (!r || !r.ok || !(r.wav || r.parts)) { if (r && r.reason !== "voice not installed") console.warn("[voix] synthèse ratée :", (r && r.reason) || "?"); return false; }
  const ac = audio();
  let buf;
  try { buf = await decodeClip(ac, r); } catch (e) { console.warn("[voix] audio illisible :", e.message); return false; }
  const ready = performance.now();
  chain = chain.then(() => {
    if (g !== gen) return;
    if (reply || performance.now() - ready < 3000) return play(ac, buf);
    console.warn("[voix] annonce abandonnée (trop d'attente)");
  }).catch((e) => console.warn("[voix] lecture :", e.message));
  return true;
}
