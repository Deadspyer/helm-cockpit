// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Communication externe : ce que tes équipiers entendent dans ton salon Discord. Liste fermée : ta voix,
// Iris, la radio Fréquence Orbite, et la musique de Spotify si tu l'actives. Jamais le jeu, le navigateur,
// une vidéo ni « le son du PC » : chaque source est prise à part, et le mélange n'en a pas d'autre.
//  · Le mélange part dans un câble audio virtuel (VB-CABLE, ou l'entrée virtuelle de VoiceMeeter), que Discord
//    prend comme micro. Helm règle Discord en activant, et remet tout comme avant en coupant.
//  · Toujours coupée au démarrage de Helm. Rien n'est enregistré.
import { S, store } from "./store.js";
import { bus } from "./util.js";
import { icon } from "./icons.js";
import { tap } from "./touch.js";
import { toast } from "./ui.js";
import { audioCtx, setCast } from "./voice.js";
import * as oreille from "./oreille-discord.js";

const H = window.helm;
let g = null;          // le mélange en cours : { ac, node, mic, voix, radio, micStream, el }
let enRoute = false;   // démarrage en cours
export const etat = { on: false, musique: false, son: "arret", parle: false, niveau: 0, detail: "" };
let auditeur = null, annonce = null;
// Branché par l'assistante : phrase d'un équipier, et mot d'arrivée
export function brancher({ phrase, arrivee }) { auditeur = phrase; annonce = arrivee; }
const publie = () => { paint(); bus.emit("externe", etat); };

export async function outputs() {
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter((d) => d.kind === "audiooutput" && d.deviceId !== "default" && d.deviceId !== "communications").map((d, i) => ({ id: d.deviceId, label: d.label || `Sortie ${i + 1}` }));
}
const CABLES = [[/cable input/i, "CABLE Output"], [/voicemeeter aux input/i, "Voicemeeter Out B2"], [/voicemeeter input/i, "Voicemeeter Out B1"]];
export async function cable() {
  const list = await outputs(), want = S("externe.out", "");
  const d = list.find((x) => x.id === want) || CABLES.map(([re]) => list.find((x) => re.test(x.label))).find(Boolean) || null;
  if (!d) return null;
  const c = CABLES.find(([re]) => re.test(d.label));
  return { ...d, micro: c ? c[1] : d.label.replace(/input/i, "Output").replace(/\s*\(.*$/, "") };
}

// Ce que tes équipiers entendent d'Iris : « eux » (quand elle leur parle), « conv » (aussi quand tu lui parles), « tout »
let ouvertes = 0, convFin = 0, autres = false;
const iris = () => S("externe.iris", "conv");
function regle() {
  if (!g) return;
  const t = g.ac.currentTime, va = (n, v) => n.gain.setTargetAtTime(v, t, 0.03);
  va(g.voix, iris() === "tout" || ouvertes > 0 ? S("externe.nivIris", 0.9) : 0);
  va(g.radio, S("externe.radio", true) === false ? 0 : autres ? 0.25 : 0.8); // un équipier parle : la radio baisse
  g.node.port.postMessage({ musique: etat.musique, nivMusique: Math.max(0, Math.min(1, +S("externe.nivMusique", 0.65) || 0)), nivIris: 1, autres, efface: S("externe.efface", true) !== false });
}
// Windows donne une copie déjà baissée quand Spotify est baissé chez toi, par toi ou par Helm. La capture lit ce volume en continu et
// remet ce qui manque (scripts/app-audio.ps1) : chez eux, seul compte « Ta musique : volume chez eux ».
// Deux choses échappent à cette remise, et Helm prévient : Spotify coupé dans Windows, et le volume réglé dans Spotify lui-même.
let veilleSon = 0, muette = false, basse = false;
async function litSpotify() {
  const r = await H.mix.list().catch(() => null), a = r && (r.apps || []).find((x) => x.name === "Spotify");
  if (!a || !etat.musique) return;
  const coupee = a.mute || a.vol < 1;
  if (coupee && !muette) toast("Spotify est coupé dans le mélangeur de Windows : tes équipiers n'entendent rien", "warn");
  muette = coupee;
}
// Volume réglé dans l'application Spotify, quand la musique joue sur ce PC (spotifyui.js)
function litInterne(st) {
  const bas = !!(st && st.pc && st.volume != null && st.volume < 95);
  if (etat.musique && bas && !basse) toast(`Spotify est à ${st.volume} % dans son application : tes équipiers l'entendent d'autant moins. Touche « À FOND » dans la carte SPOTIFY`, "warn");
  basse = etat.musique && bas;
}
// Son de la musique haché chez eux ? Le journal le dit, en nombres seulement
let compte = null, compteA = 0;
function suisCoupures(d) {
  if (!etat.musique && !compte) return;
  const c = compte || (compte = { coupures: d.coupures, sauts: d.sauts, rMin: Infinity, rMax: 0 });
  if (d.rMin != null) { c.rMin = Math.min(c.rMin, d.rMin); c.rMax = Math.max(c.rMax, d.rMax); }
  c.der = d;
  if (performance.now() - compteA > 60e3) noteCoupures();
}
function noteCoupures() {
  const c = compte; compteA = performance.now(); compte = null;
  if (!c || !c.der) return;
  const n = c.der.coupures - c.coupures, s = c.der.sauts - c.sauts;
  if (n || s) console.warn(`[externe] musique : ${n} coupures, ${s} rattrapages, réserve de ${c.rMin === Infinity ? 0 : c.rMin} à ${c.rMax} ms`);
  compte = etat.musique ? { coupures: c.der.coupures, sauts: c.der.sauts, rMin: Infinity, rMax: 0 } : null;
}
function suisSpotify(on) {
  clearInterval(veilleSon); muette = basse = false; noteCoupures(); compte = null;
  if (on) { litSpotify(); veilleSon = setInterval(litSpotify, 3000); }
}
// Tu parles à Iris : ses réponses des 25 prochaines secondes sont pour tout le monde
export function conversation() { convFin = performance.now() + 25000; }
// Une phrase d'Iris commence : → fonction à appeler quand elle est finie
export function ouvreVoix(pourEux) {
  if (!g || !(pourEux || (iris() === "conv" && performance.now() < convFin))) return () => {};
  ouvertes++; regle();
  if (!pourEux) conversation();
  let fait = false;
  return () => { if (!fait) { fait = true; ouvertes--; regle(); } };
}
export const noeudRadio = () => (g ? g.radio : null);
export const noeudVoix = () => (g ? g.voix : null);
let garde = () => false; // la chanson de ton anniversaire (core/anniversaire.js) va jusqu'au bout
export function gardee(f) { garde = f; }

// Ton micro : celui des réglages, et aucun autre
function prendsMicro() {
  const dev = S("assistant.mic", "");
  return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(dev ? { deviceId: { exact: dev } } : {}) } });
}
const coupeMicro = (s) => s.getTracks().forEach((t) => t.stop());
// Débranché en pleine communication : Iris et la radio continuent, et ta voix repart dès que ton micro revient
function branche(x, s) {
  x.micStream = s; x.perdu = false;
  x.mic = x.ac.createMediaStreamSource(s); x.mic.connect(x.node, 0, 0);
  s.getTracks().forEach((t) => { t.onended = () => { x.perdu = true; reprendsMicro(); }; });
}
let reprise = false;
async function reprendsMicro() {
  const x = g;
  if (!x || !x.perdu || reprise) return;
  reprise = true;
  try {
    const s = await prendsMicro();
    if (g !== x) coupeMicro(s); else { x.mic.disconnect(); branche(x, s); }
  } catch (e) { console.warn("[externe] micro :", e.message); } // pas encore revenu : nouvel essai quand Windows l'annonce
  finally { reprise = false; }
}
// Rend tout ce qui a été pris, même quand le démarrage s'est arrêté en route
function libere(x) {
  try { if (x.el) { x.el.pause(); x.el.srcObject = null; } } catch {}
  try { if (x.micStream) coupeMicro(x.micStream); } catch {}
  try { if (x.node) { x.node.port.onmessage = null; x.node.port.postMessage({ fin: true }); } } catch {}
  for (const n of [x.mic, x.voix, x.radio, x.node]) { try { if (n) n.disconnect(); } catch {} }
}

// fete : pour ton anniversaire, sans message ni mot d'arrivée. Faux si Discord n'a pas pris le micro de Helm
export async function demarre({ fete = false } = {}) {
  if (g || enRoute) return etat.on;
  enRoute = true;
  const x = {};
  try {
    const c = await cable();
    if (!c) { etat.detail = "Câble audio virtuel absent"; toast("Il manque le câble audio virtuel : Réglages › Mes applications › Discord", "warn"); return false; }
    const ac = x.ac = audioCtx();
    await ac.audioWorklet.addModule(new URL("./melange.worklet.js", import.meta.url).href);
    const s = x.micStream = await prendsMicro();
    x.node = new AudioWorkletNode(ac, "helm-melange", { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2] });
    x.voix = ac.createGain(); x.radio = ac.createGain();
    const dest = ac.createMediaStreamDestination();
    branche(x, s); x.voix.connect(x.node, 0, 1); x.radio.connect(x.node, 0, 1); x.node.connect(dest);
    x.el = new Audio();
    x.el.srcObject = dest.stream;
    await x.el.setSinkId(c.id);
    await x.el.play();
    x.voix.gain.value = 0; x.radio.gain.value = 0; ouvertes = 0;
    x.node.port.onmessage = (e) => { etat.parle = e.data.parle; etat.niveau = e.data.crete; suisCoupures(e.data); };
    g = x;
    if (x.perdu) reprendsMicro(); // débranché pendant le démarrage
    setCast(x.voix);
    etat.on = true; etat.musique = false; etat.detail = "";
    regle();
    if (S("externe.entend", true) !== false) oreille.ouvre((t, qui) => auditeur && auditeur(t, qui));
    const r = await H.externe.start({ cable: c.micro, entend: S("externe.entend", true) !== false });
    if (fete) { if (r && r.ok === false) { await arrete(true); return false; } return true; }
    if (r && r.ok === false) { etat.detail = r.msg; toast(`${r.msg}. Choisis « ${c.micro} » comme micro dans Discord`, "warn"); }
    else toast("EXTERNE activé : Helm règle Discord, et remettra tout comme avant quand tu couperas", "ok");
    if (annonce && S("externe.annonce", true) !== false) setTimeout(() => etat.on && annonce(), 900);
    return true;
  } catch (e) {
    console.warn("[externe]", e.message);
    toast("Communication externe : " + e.message, "warn");
    if (!g) libere(x);
    await arrete(true);
    return false;
  } finally { enRoute = false; publie(); }
}

export async function arrete(muet = false) {
  const x = g;
  g = null; setCast(null); oreille.ferme();
  const avait = etat.on;
  etat.on = false; etat.musique = false; etat.parle = false; suisSpotify(false);
  if (x) libere(x);
  const r = await H.externe.stop().catch(() => null);
  if (r && r.ok === false) toast(r.msg, "warn");
  if (avait && !muet && !(r && r.ok === false)) toast("EXTERNE coupé : Discord est remis comme avant", "");
  publie();
}
export const bascule = () => (etat.on ? (garde() ? undefined : arrete()) : demarre());

// Musique de Spotify vers Discord. Toi, tu l'entends toujours pareil : c'est une copie qui part.
// Coupée à chaque activation de la communication externe : il faut la demander à chaque fois.
export async function musique(on, muet = false) {
  if (on && !etat.on) { toast("Active d'abord la communication externe", "warn"); return false; }
  etat.musique = !!on;
  await H.externe.musique(!!on);
  suisSpotify(!!on); regle(); publie();
  if (!muet) toast(on ? "Tes équipiers entendent ta musique" : "Ta musique ne part plus dans Discord", on ? "ok" : "");
  return true;
}

// ------------------------------------------------------------------ bouton de la colonne de droite
// Pas de câble audio virtuel : le bouton ne servirait à rien, il se cache. Installé pendant que Helm est ouvert : il revient seul.
let sansCable = false;
async function voitCable() { sansCable = !(await cable().catch(() => null)); paint(); }
function paint() {
  const b = document.querySelector(".b-ext"), m = document.querySelector(".b-extm");
  if (!b) return;
  b.parentElement.classList.toggle("sans", sansCable && !etat.on);
  b.classList.toggle("on", etat.on); b.classList.toggle("wait", enRoute);
  b.querySelector("span").textContent = etat.on ? "EXTERNE : OUI" : "EXTERNE";
  m.hidden = !etat.on || S("modules.spotify") === false;
  m.classList.toggle("on", etat.musique);
}
export function initExterne() {
  const card = document.querySelector(".s-dc");
  if (card && !card.querySelector(".b-ext")) {
    const d = document.createElement("div");
    d.className = "s-ext"; d.dataset.mod = "externe";
    d.innerHTML = `<button class="s-btn b-ext" aria-label="Communication externe : Iris et la radio dans ton salon Discord">${icon("broadcast")}<span>EXTERNE</span></button><button class="s-btn b-extm" aria-label="Ta musique dans Discord" hidden>${icon("music")}</button>`;
    card.appendChild(d);
    tap(d.querySelector(".b-ext"), () => { bascule(); paint(); });
    tap(d.querySelector(".b-extm"), () => musique(!etat.musique));
  }
  H.externe.onPcm(({ k, b }) => {
    if (k === "discord") return oreille.recoit(b);
    if (g && etat.musique) { const c = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); g.node.port.postMessage({ pcm: c }, [c]); }
  });
  let t = 0;
  navigator.mediaDevices.addEventListener("devicechange", () => { clearTimeout(t); t = setTimeout(() => { reprendsMicro(); voitCable(); }, 800); });
  H.externe.onEtat(({ k, e }) => { if (k === "musique") { etat.son = e; publie(); } });
  bus.on("spotify-etat", litInterne);
  // Un équipier parle : la radio baisse, et la musique aussi (réglage « efface »)
  bus.on("discord", (v) => { const a = !!(v && v.members && v.members.some((m) => m.speaking && m.id !== v.moi)); if (a !== autres) { autres = a; regle(); } });
  let k = "";
  bus.on("settings", () => { const n = JSON.stringify(store.settings && store.settings.externe) + S("assistant.mic", ""); if (n !== k) { k = n; regle(); voitCable(); } });
  voitCable();
}
