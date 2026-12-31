// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Clips vidéo : le retour en arrière et l'enregistrement en direct. Éteints d'origine (Réglages › Star Citizen › Clips).
//  · L'image : la fenêtre du jeu, ou son écran avec la tête haute de Helm.
//  · Le son : le jeu, pris à part ; Iris et la radio, prises à leur source ; ta voix, seulement les phrases dites à Iris. Discord,
//    Spotify et le reste du PC n'ont aucun chemin jusqu'ici.
// Le retour en arrière ne filme que quand le jeu tourne. Tout reste sur ce PC (services/clips.js).
import { S, store } from "./store.js";
import { bus, WEB } from "./util.js";
import { icon } from "./icons.js";
import { tap } from "./touch.js";
import { toast } from "./ui.js";
import { bandeau } from "./bandeau.js";
import { audioCtx, setPrise } from "./voice.js";
import { setSienne } from "./ear.js";

const H = window.helm;
export const FINESSE = { legere: 0.06, haute: 0.1, max: 0.16 }; // bits par point et par image
const RETARD = 10; // le son du jeu met ce temps (ms) à venir de Windows jusqu'ici (mesuré)
export const etat = { marche: false, direct: 0, souci: "", panne: false, codec: "", debit: 0, w: 0, h: 0 }; // direct : l'heure du début
let c = null, enRoute = null, demande = false, essai = 0, series = 0, prise = null, occupe = false;
const dit = () => { paint(); bus.emit("clips", etat); };

export const actif = () => !WEB && S("clips.on") === true;
const recule = () => Number(S("clips.retour", "120")) || 0;
const veut = () => actif() && (demande || etat.direct > 0 || (recule() > 0 && store.gameUp));
export const duree = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${String(s % 60).padStart(2, "0")}` : ""}`);

// ------------------------------------------------------------------ les sons de Helm
async function prends() {
  if (prise) return prise;
  const ac = audioCtx(); await ac.audioWorklet.addModule(new URL("./clips.worklet.js", import.meta.url).href);
  const n = new AudioWorkletNode(ac, "helm-clips", { numberOfInputs: 1, numberOfOutputs: 0 }), iris = ac.createGain(), radio = ac.createGain(); iris.connect(n); radio.connect(n);
  n.port.onmessage = ({ data: { g, d, t } }) => {
    if (!c) return; const o = ac.getOutputTimestamp(), de = performance.timeOrigin + o.performanceTime + (t - o.contextTime) * 1000; // l'heure où tu l'entends
    c.w.postMessage({ t: "son", g, d, rate: ac.sampleRate, de, suite: "helm" }, [g.buffer, d.buffer]);
  };
  prise = { iris, radio }; niveaux(); setPrise(iris); return prise;
}
const niveaux = () => { if (prise) { prise.iris.gain.value = S("clips.iris", true) !== false ? 1 : 0; prise.radio.gain.value = S("clips.radio", true) !== false ? 1 : 0; } };
export const noeudRadio = () => (prise ? prise.radio : null);
// Une phrase reconnue comme dite à Iris (core/ear.js) : pcm 16 bits à 16 kHz, fin : quand elle s'est terminée
export function phrase(pcm, rate, fin) {
  if (!c || S("clips.moi", true) === false) return;
  const g = new Float32Array(pcm.length); for (let i = 0; i < g.length; i++) g[i] = pcm[i] / 32768;
  c.w.postMessage({ t: "son", g, d: null, rate, de: performance.timeOrigin + fin - (g.length / rate) * 1000 }, [g.buffer]);
}

// ------------------------------------------------------------------ filmer
const lance = () => (c ? Promise.resolve(true) : (enRoute ??= filme().finally(() => { enRoute = null; dit(); if (c && !veut()) coupe(); })));
async function filme() {
  clearTimeout(essai);
  const quoi = S("clips.quoi", "jeu"), x = { vides: new Map() };
  try {
    const s = await H.clips.source(quoi); if (!s.ok) throw Object.assign(new Error(s.msg), { attendu: true });
    x.flux = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: "desktop", chromeMediaSourceId: s.id, maxWidth: 8192, maxHeight: 8192, maxFrameRate: 60 } } });
    const piste = x.flux.getVideoTracks()[0]; piste.onended = () => c === x && perdue();
    await prends().catch((e) => console.warn("[clips] voix d'Iris :", e.message));
    x.w = new Worker(new URL("./clips.worker.js", import.meta.url)); x.w.onmessage = ({ data }) => recu(x, data); x.w.onerror = (e) => { console.warn("[clips] codeur :", e.message); if (c === x) rate("Le codeur ne démarre pas"); };
    const flux = new MediaStreamTrackProcessor({ track: piste, maxBufferSize: 6 }).readable;
    series += 1000; c = x;
    x.w.postMessage({ t: "debut", flux, serie: series, r: { format: S("clips.format", "h264"), ips: Number(S("clips.ips", "60")), haut: S("clips.taille", "origine") === "origine" ? 0 : Number(S("clips.taille")), finesse: FINESSE[S("clips.qualite", "haute")] || 0.1, retard: RETARD } }, [flux]);
    await H.clips.filme(true, quoi, S("clips.jeu", true) !== false);
    etat.marche = true; etat.souci = ""; etat.panne = false; return true;
  } catch (e) {
    if (x.flux) x.flux.getTracks().forEach((t) => t.stop());
    if (c === x) c = null; etat.souci = e.message; etat.panne = !e.attendu; if (!e.attendu) console.warn("[clips]", e.message);
    if (veut()) essai = setTimeout(regle, 5000); return false; // le jeu démarre : sa fenêtre arrive après lui
  }
}
function coupe() {
  const x = c; c = null; clearTimeout(essai); etat.marche = false; if (!x) return;
  x.w.postMessage({ t: "fin" }); x.flux.getTracks().forEach((t) => { t.onended = null; t.stop(); }); for (const f of x.vides.values()) f(false);
  H.clips.filme(false); dit();
}
function regle() { if (veut()) lance(); else if (c && !enRoute) coupe(); }
// La fenêtre du jeu s'est fermée : l'enregistrement en cours est terminé, le retour en arrière attend le prochain lancement
async function perdue() { if (etat.direct) await arrete(); demande = false; coupe(); if (veut()) essai = setTimeout(regle, 5000); }
async function rate(m) { toast(`Clips : ${m}`, "warn"); etat.souci = m; etat.panne = true; if (etat.direct) await arrete(); demande = false; coupe(); }

function recu(x, m) {
  if (c !== x) return;
  if (m.t === "lot") { m.b.sec = recule(); H.clips.lot(m.b); }
  else if (m.t === "vide") { const f = x.vides.get(m.n); x.vides.delete(m.n); if (f) f(true); if (m.sautees) console.log(`[clips] ${m.sautees} images sautées sur ${m.codees + m.sautees}`); }
  else if (m.t === "serie") {
    const autre = x.serie && x.serie !== m.serie; x.serie = m.serie; Object.assign(etat, { codec: m.codec, debit: m.debit, w: m.w, h: m.h }); console.log(`[clips] ${m.w}×${m.h}, ${m.codec}, ${(m.debit / 1e6).toFixed(0)} Mbit/s`); dit();
    if (autre && etat.direct) reprend(); // la fenêtre a changé de taille : un fichier finit, un autre commence
  }
  else if (m.t === "souci") { if (m.k === "carte") rate("ta carte graphique ne sait pas coder cette taille. Essaie une taille réduite"); else if (m.k === "codeur") { console.warn("[clips] codeur :", m.m); rate("la carte graphique a arrêté de coder"); } else console.warn("[clips] son :", m.m || "codage impossible, clips muets"); }
  else if (m.t === "fini" && x.flux.active) perdue();
}
let nv = 0; // « Iris, clip » : la phrase elle-même arrive juste après l'ordre, on la laisse entrer
const vide = async () => { await 0; return c ? new Promise((ok) => { const n = ++nv; c.vides.set(n, ok); c.w.postMessage({ t: "vide", n }); setTimeout(() => ok(false), 2000); }) : false; };
async function reprend() { await H.clips.arrete(); await H.clips.demarre(); }

// ------------------------------------------------------------------ ce que tu demandes. → { ok, msg }
const refus = (msg) => ({ ok: false, msg });
const fini = (r, titre) => { if (r.ok) bandeau({ id: "clip", lv: "ok", ico: "film", titre, detail: `${duree(r.sec)}, ${r.mo} Mo${r.repli ? ". Ton dossier ne répond pas : rangé dans Vidéos, Helm" : ""}`, sec: 9, appui: { dit: "Appuie ici pour ouvrir le dossier", run: async () => montre(await H.clips.montre(r.n)) }, ...(store.gameUp ? {} : { bouton: { label: "LE VOIR", run: () => H.clips.ouvre(r.n) } }) }); bus.emit("clips-liste"); return r; }; // en jeu, pas de lecteur par-dessus
// Garder les dernières secondes. Le jeu vient de se fermer : ce qui a été filmé est encore là
export async function garde(sec = 0) {
  if (!actif()) return refus("Les clips sont éteints : Réglages, Star Citizen, Clips");
  if (!recule()) return refus("Le retour en arrière est coupé, dans les réglages des clips");
  if (occupe) return refus("Un clip est déjà en train de s'écrire");
  occupe = true; dit();
  try { await vide(); return fini(await H.clips.garde(Math.max(5, Math.min(recule(), sec || recule()))), "CLIP GARDÉ"); } finally { occupe = false; dit(); }
}
export async function demarre() {
  if (!actif()) return refus("Les clips sont éteints : Réglages, Star Citizen, Clips");
  if (etat.direct || demande) return { ok: true, deja: true };
  demande = true;
  try {
    if (!(await lance())) return refus(etat.souci || "Rien à filmer");
    await vide(); const r = await H.clips.demarre(); if (r.ok) { etat.direct = Date.now(); if (r.repli) toast("Ton dossier de clips ne répond pas : rangé dans Vidéos, Helm", "warn"); } return r;
  } finally { demande = false; dit(); regle(); }
}
export async function arrete() {
  if (!etat.direct) return refus("Aucun enregistrement en cours");
  await vide(); etat.direct = 0; const r = fini(await H.clips.arrete(), "ENREGISTREMENT TERMINÉ"); dit(); regle(); return r;
}
const montre = (r) => { if (r && !r.ok) toast(r.msg, "warn"); return r; };
export const bascule = async () => montre(await (etat.direct ? arrete() : demarre()));
export const gardeTout = async () => montre(await garde());

// ------------------------------------------------------------------ les deux touches de la colonne de droite
let horloge = 0;
function paint() {
  const el = document.querySelector(".s-clip"); if (!el) return; el.hidden = !actif(); if (el.hidden) return;
  const g = el.querySelector(".b-clip"), r = el.querySelector(".b-rec"); g.hidden = !recule(); g.classList.toggle("on", etat.marche); g.classList.toggle("wait", occupe);
  r.classList.toggle("rec", !!etat.direct); const s = Math.max(0, Math.floor((Date.now() - etat.direct) / 1000)), t = etat.direct ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "FILMER"; r.querySelector("span").textContent = t;
  if (etat.direct && !horloge) horloge = setInterval(paint, 1000); else if (!etat.direct && horloge) { clearInterval(horloge); horloge = 0; }
}
export function initClips() {
  if (WEB || !H.clips) return;
  const v = document.querySelector("#side .b-bas");
  if (v) {
    v.insertAdjacentHTML("beforebegin", `<div class="s-clip" hidden><button class="s-btn b-clip" aria-label="Garder les dernières minutes en vidéo">${icon("film")}<span>CLIP</span></button><button class="s-btn b-rec" aria-label="Filmer en direct, ou arrêter"><i></i><span>FILMER</span></button></div>`);
    tap(document.querySelector(".b-clip"), gardeTout); tap(document.querySelector(".b-rec"), bascule);
  }
  H.clips.onJeu((b) => { if (c) { const d = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); c.w.postMessage({ t: "jeu", b: d }, [d]); } });
  H.clips.onSouci((k) => { if (k === "plein" && etat.direct) { arrete(); toast("Disque presque plein : enregistrement arrêté", "warn"); } else if (k === "lent") toast("Clips : ce disque est trop lent pour suivre", "warn"); });
  H.clips.onTouche((k) => (k === "garde" ? gardeTout() : k === "fin" ? etat.direct && arrete() : bascule()));
  H.clips.filme(false); H.clips.arrete(); // page rechargée : ce que l'ancienne avait commencé se termine
  setSienne(phrase);
  bus.on("bouton-clip", gardeTout); bus.on("bouton-rec", bascule); bus.on("jeu", regle);
  // Un réglage de l'image change : on repart avec le nouveau. En plein enregistrement, il attendra la fin
  let k = ""; const vu = () => { const n = JSON.stringify(["on", "quoi", "format", "ips", "taille", "qualite", "jeu"].map((x) => S("clips." + x))); niveaux(); if (n !== k) { const avant = k; k = n; if (avant && c && !etat.direct) coupe(); if (actif()) prends().catch(() => {}); } regle(); paint(); };
  bus.on("settings", vu); vu();
}
