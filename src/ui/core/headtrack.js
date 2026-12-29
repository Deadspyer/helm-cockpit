// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Suivi de la tête intégré. Deux sources :
//  - « clip » : clip à 3 LED infrarouges filmé par une caméra IR (Delanclip, TrackClip…). Même méthode
//    que le « PointTracker » d'OpenTrack : seuil, 3 taches lumineuses, POSIT pour 3 points, angles.
//  - « face » : visage filmé par une webcam ordinaire (MediaPipe Face Landmarker, sur ce PC).
// Puis : centrage, lissage, courbes de sensibilité (multiplicateurs, ou courbes par points), et envoi au
// processus principal qui publie la position pour le jeu (protocole TrackIR). Rien d'autre :
// aucune touche, aucune action de jeu. Les images de la caméra ne quittent pas cette page.
import { S, setSetting, store } from "./store.js";
import { bus } from "./util.js";
import { posit, modele, dot, cross, norm, scale, tr, mul33 } from "./posit.js";

const H = window.helm;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;

export const state = { status: "off", msg: "", fps: 0, points: 0, paused: false, pose: null, raw: null, source: "clip", camera: "" };
const listeners = new Set();
export const onState = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
const setStatus = (status, msg = "") => { if (state.status !== status || state.msg !== msg) { state.status = status; state.msg = msg; emit(); } };

let video = null, stream = null, reader = null, canvas = null, ctx = null, running = false, gen = 0;
let face = null; // détecteur MediaPipe
let frames = 0, fpsAt = 0, lastFrame = null;
let center = null, avant = null, vuA = 0, wantCenter = true; // avant : la position de l'image d'avant ; vuA : heure de la dernière bonne image
let blobs = [];

// ------------------------------------------------------------------ caméras
export async function cameras() {
  let list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
  if (list.length && !list[0].label && !stream) {
    // Les noms n'apparaissent qu'après une première autorisation : on ouvre la caméra un instant
    try { const s = await navigator.mediaDevices.getUserMedia({ video: true }); s.getTracks().forEach((t) => t.stop()); await new Promise((r) => setTimeout(r, 400)); } catch {}
    list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
  }
  return list.map((d, i) => ({ id: d.deviceId, label: d.label || `Caméra ${i + 1}` }));
}

async function findCamera() {
  const id = S("headtrack.camera", ""), label = S("headtrack.cameraLabel", "");
  const list = await cameras();
  const byId = list.find((c) => c.id === id);
  if (byId) return byId;
  // Identifiant changé (autre port USB) : on retrouve la caméra par son nom
  const byLabel = label && list.find((c) => c.label.toLowerCase().startsWith(label.toLowerCase()));
  // Mémorisé sans relancer le suivi (sinon la caméra serait rouverte pendant son ouverture)
  if (byLabel) { selfCam = byLabel.id; setSetting("headtrack.camera", byLabel.id); return byLabel; }
  return label ? null : list[0] || null;
}

// ------------------------------------------------------------------ marche / arrêt
// Une caméra encore tenue par un autre logiciel (ou lente à se libérer, ou débranchée) ne bloque
// pas le suivi : Helm réessaie tout seul, de plus en plus espacé (2, 4, 8 puis 10 s), tant que le
// suivi est activé. Rebrancher une caméra relance l'essai aussitôt.
let retryTimer = 0, tries = 0, selfCam = null, restartT = 0;
function retryLater(my, msg) {
  running = false;
  const wait = Math.min(10, 2 ** Math.min(++tries, 4));
  setStatus("error", `${msg} Nouvel essai dans ${wait} s.`);
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => { if (my === gen && S("headtrack.enabled", false)) start(true); }, wait * 1000);
}
export const retryNow = () => { tries = 0; if (S("headtrack.enabled", false)) start(); };

export async function start(isRetry = false) {
  stop(true);
  if (!isRetry) tries = 0;
  const my = ++gen;
  running = true;
  state.source = S("headtrack.source", "clip");
  setStatus("starting", tries ? `Ouverture de la caméra (essai ${tries + 1})…` : "Ouverture de la caméra…");
  const cam = await findCamera();
  if (my !== gen) return;
  if (!cam) return retryLater(my, S("headtrack.cameraLabel", "") ? `Caméra « ${S("headtrack.cameraLabel")} » introuvable : est-elle branchée ?` : "Aucune caméra détectée.");
  state.camera = cam.label;
  const fps = Number(S("headtrack.fps", 60)) || 60;
  let flux; // gardé ici tant qu'on ne sait pas si un autre démarrage a pris la main entre-temps
  try {
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: false, video: { deviceId: { exact: cam.id }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: fps } } });
    } catch (e) {
      if (e.name !== "OverconstrainedError") throw e;
      flux = await navigator.mediaDevices.getUserMedia({ audio: false, video: { deviceId: { exact: cam.id } } }); // format imposé par la caméra
    }
  } catch (e) {
    if (my !== gen) return;
    if (e.name === "NotAllowedError") { running = false; return setStatus("error", "Accès à la caméra refusé par Windows : Paramètres › Confidentialité › Caméra › autoriser les applications de bureau."); }
    return retryLater(my, e.name === "NotReadableError" || e.name === "AbortError"
      ? `La caméra « ${cam.label} » ne démarre pas : elle est sans doute encore prise par un autre logiciel (Delan, OBS, Discord…).`
      : `Caméra « ${cam.label} » indisponible (${e.message || e.name}).`);
  }
  if (my !== gen) { flux.getTracks().forEach((t) => t.stop()); return; }
  stream = flux; tries = 0;
  // Caméra débranchée en cours de route : on repart en attente
  const track = stream.getVideoTracks()[0];
  track.addEventListener("ended", () => { if (my === gen) { stopStream(); retryLater(my, `Caméra « ${cam.label} » perdue (débranchée ?).`); } });
  // Lecture des images indépendante de l'affichage : quand le jeu recouvre la fenêtre de Helm,
  // Windows la déclare masquée et Chromium cesse de dessiner la page. Une boucle calée sur
  // l'affichage (requestVideoFrameCallback) s'arrêterait alors, et le jeu ne recevrait plus rien.
  if (typeof MediaStreamTrackProcessor === "function") {
    try { reader = new MediaStreamTrackProcessor({ track, maxBufferSize: 1 }).readable.getReader(); } catch { reader = null; }
  }
  if (!reader) {
    video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.srcObject = stream;
    await video.play().catch(() => {});
  }
  if (state.source === "face") {
    setStatus("starting", "Chargement de la détection du visage…");
    try { await loadFace(); } catch (e) { if (my !== gen) return; running = false; stopStream(); return setStatus("error", "Détection du visage indisponible : " + e.message); }
    if (my !== gen) return;
  }
  center = null; avant = null; wantCenter = true; resetFilters();
  frames = 0; fpsAt = performance.now();
  setStatus("lost", "Recherche…");
  loop(my);
}

function stopStream() {
  if (reader) { reader.cancel().catch(() => {}); reader = null; }
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null; video = null; lastFrame = null;
}

export function stop(keepRetry = false) {
  gen++;
  if (!keepRetry) { clearTimeout(retryTimer); tries = 0; }
  running = false;
  stopStream();
  if (state.status !== "off") { state.pose = null; setStatus("off"); store.pose = { state: "off" }; bus.emit("pose", { state: "off" }); }
}

export const isRunning = () => running;

function loop(my) {
  if (my !== gen) return;
  if (reader) return pump(my, reader);
  if (!video) return;
  const next = () => (video && video.requestVideoFrameCallback ? video.requestVideoFrameCallback(() => loop(my)) : setTimeout(() => loop(my), 1000 / 60));
  try { frame(video, video.videoWidth, video.videoHeight); } catch (e) { console.error("[suivi tête]", e); }
  next();
}

// Images de la caméra lues une à une, même fenêtre masquée (voir start)
async function pump(my, rd) {
  while (my === gen) {
    let r;
    try { r = await rd.read(); } catch { break; }
    if (r.done) break;
    const vf = r.value;
    try { if (my === gen) frame(vf, vf.displayWidth, vf.displayHeight); } catch (e) { console.error("[suivi tête]", e); } finally { vf.close(); }
  }
}

// ------------------------------------------------------------------ une image
function frame(src, w, h) {
  if (!w || !h) return;
  frames++;
  const now = performance.now();
  if (now - fpsAt > 1000) { state.fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; emit(); }
  if (!canvas || canvas.width !== w || canvas.height !== h) { canvas = new OffscreenCanvas(w, h); ctx = canvas.getContext("2d", { willReadFrequently: true }); }
  ctx.drawImage(src, 0, 0, w, h);
  lastFrame = canvas;
  let pose = null;
  if (state.source === "face") pose = facePose(now);
  else {
    const pts = extract(ctx.getImageData(0, 0, w, h), w, h);
    state.points = pts.length;
    if (pts.length === 3) pose = clipPose(pts, w, h);
  }
  if (!pose) {
    if (now - vuA > 400) avant = null; // perdu : on repart de zéro, sans se fier à une vieille position
    if (state.status === "live" || state.status === "lost") { state.pose = null; setStatus("lost", state.source === "face" ? "Visage perdu" : `${state.points} point(s) sur 3`); }
    return;
  }
  vuA = now;
  publish(pose);
}

// ------------------------------------------------------------------ clip infrarouge : 3 taches
let labels = null, stack = null;
function extract(img, w, h) {
  const d = img.data, n = w * h;
  const thr = Number(S("headtrack.threshold", 128));
  const rmin = Number(S("headtrack.minPoint", 2.5)), rmax = Number(S("headtrack.maxPoint", 15));
  if (!labels || labels.length !== n) { labels = new Uint8Array(n); stack = new Int32Array(n); } else labels.fill(0);
  const found = [];
  let bright = 0, sp = 0;
  const lum = (k) => { const o = k * 4; return d[o] > d[o + 1] ? (d[o] > d[o + 2] ? d[o] : d[o + 2]) : (d[o + 1] > d[o + 2] ? d[o + 1] : d[o + 2]); };
  const push = (k) => { if (!labels[k] && lum(k) > thr) { labels[k] = 1; stack[sp++] = k; } };
  for (let i = 0; i < n; i++) {
    if (labels[i] || lum(i) <= thr) continue;
    // Tache : remplissage, centre pondéré par la luminosité (précision sous le pixel)
    let sw = 0, sx = 0, sy = 0, cnt = 0, peak = 0;
    sp = 0;
    stack[sp++] = i; labels[i] = 1;
    while (sp) {
      const j = stack[--sp], x = j % w, y = (j - x) / w;
      const l = lum(j), wt = l - thr;
      if (l > peak) peak = l;
      sw += wt; sx += (x + 0.5) * wt; sy += (y + 0.5) * wt; cnt++;
      if (x > 0) push(j - 1); if (x < w - 1) push(j + 1); if (y > 0) push(j - w); if (y < h - 1) push(j + w);
    }
    bright += cnt;
    const r = Math.sqrt(cnt / Math.PI);
    // score : taille × éclat (une vraie LED est saturée ; un reflet ou une lueur reste terne)
    if (r >= rmin && sw > 0) found.push({ x: sx / sw, y: sy / sw, r, cnt, peak, score: cnt * peak, big: r > rmax });
    if (bright > n * 0.08) break; // trop de lumière : seuil trop bas ou lumière du jour
  }
  found.sort((a, b) => b.score - a.score);
  // Taille maximale respectée si possible ; sinon (LED à fort halo, comme la DelanCam1 de près),
  // on garde quand même les 3 taches les plus nettes au lieu de perdre le suivi
  const ok = found.filter((b) => !b.big);
  const use = ok.length >= 3 ? ok : found;
  state.oversize = use !== ok && use.slice(0, 3).some((b) => b.big);
  blobs = [...use.slice(0, 3), ...found.filter((b) => !use.slice(0, 3).includes(b))].slice(0, 8);
  return use.slice(0, 3);
}

function focal(w, h) {
  const fov = Number(S("headtrack.fov", 56)) * D2R; // champ de vision diagonal
  const fovX = 2 * Math.atan(Math.tan(fov / 2) * (w / Math.hypot(w, h)));
  return 0.5 / Math.tan(fovX / 2);
}

function clipPose(pts, w, h) {
  // Coordonnées normalisées (axe y vers le haut), triées du bas vers le haut : basse, milieu, haute
  const p = pts.map((b) => [(b.x - w / 2) / w, -(b.y - h / 2) / w]).sort((a, b) => a[1] - b[1]);
  const order = [p[1], p[2], p[0]]; // M0 (milieu), M01 (haute), M02 (basse)
  const X = posit(modele({ ty: Number(S("headtrack.clip.ty", 40)), tz: Number(S("headtrack.clip.tz", 30)), by: Number(S("headtrack.clip.by", 70)), bz: Number(S("headtrack.clip.bz", 80)) }), order, focal(w, h), avant);
  if (!X) return null;
  avant = { R: X.R, Z: X.Z };
  return toEuler(X.R, X.t);
}

// ------------------------------------------------------------------ webcam : visage (MediaPipe)
async function loadFace() {
  if (face) return;
  const vision = await import("../vendor/mediapipe/vision_bundle.mjs");
  const files = { wasmLoaderPath: new URL("../vendor/mediapipe/vision_wasm_internal.js", import.meta.url).href, wasmBinaryPath: "helm://mediapipe/vision_wasm_internal.wasm" };
  const model = new Uint8Array(await (await fetch("helm://mediapipe/face_landmarker.task")).arrayBuffer());
  const opts = (delegate) => ({ baseOptions: { modelAssetBuffer: model, delegate }, runningMode: "VIDEO", numFaces: 1, outputFacialTransformationMatrixes: true, outputFaceBlendshapes: false });
  try { face = await vision.FaceLandmarker.createFromOptions(files, opts("GPU")); }
  catch { face = await vision.FaceLandmarker.createFromOptions(files, opts("CPU")); }
}

let lastTs = 0;
function facePose(now) {
  if (!face) return null;
  const ts = Math.max(now, lastTs + 1); lastTs = ts;
  const res = face.detectForVideo(canvas, ts);
  const m = res && res.facialTransformationMatrixes && res.facialTransformationMatrixes[0];
  state.points = m ? 1 : 0;
  if (!m) return null;
  const a = m.data; // 4×4, colonnes d'abord ; translation en cm
  const R = [[a[0], a[4], a[8]], [a[1], a[5], a[9]], [a[2], a[6], a[10]]];
  return toEuler(R, [a[12] * 10, a[13] * 10, a[14] * 10]);
}

// ------------------------------------------------------------------ angles (repère d'OpenTrack)
function toEuler(Rcm, t) {
  // Caméra (x droite, y haut, z) → lacet / tangage / roulis : -z → x, y → z, x → -y
  const E = [[0, 0, -1], [-1, 0, 0], [0, 1, 0]];
  const R = mul33(mul33(E, Rcm), tr(E));
  return { R, t: t.slice() };
}

function angles(R) {
  const beta = Math.atan2(-R[2][0], Math.hypot(R[2][1], R[2][2]));
  return { yaw: Math.atan2(R[1][0], R[0][0]) * R2D, pitch: -beta * R2D, roll: Math.atan2(R[2][1], R[2][2]) * R2D };
}

export function recenter() { avant = null; wantCenter = true; }

// ------------------------------------------------------------------ bouton de joystick « centrer »
// Lu par l'API Gamepad du navigateur (lecture seule de la manette, rien n'est envoyé au jeu)
// Au même endroit : le bouton qui coupe et remet la voix d'Iris (Réglages › Iris), celui de MA POSITION (Réglages › Touches), ceux des clips
let padTimer = 0, saisie = 0;
const padPrev = {};
const pads = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean);
const PAD_FAIT = { "headtrack.centerPad": () => S("headtrack.enabled") && recenter(), "assistant.mutePad": () => bus.emit("bouton-voix"), "position.pad": () => bus.emit("bouton-position"), "clips.padGarde": () => bus.emit("bouton-clip"), "clips.padRec": () => bus.emit("bouton-rec") };
function padTick() {
  let l = null;
  for (const cle of Object.keys(PAD_FAIT)) {
    const want = S(cle, null);
    if (!want) { padPrev[cle] = false; continue; }
    const g = (l ??= pads()).find((p) => p.id === want.id), b = g && g.buttons[want.button], down = !!(b && b.pressed);
    if (down && !padPrev[cle] && !saisie) PAD_FAIT[cle]();
    padPrev[cle] = down;
  }
}
export function startPadWatch() { if (!padTimer) padTimer = setInterval(padTick, 50); }
// Attend l'appui d'un bouton (réglage) → { id, button, name } ou null
export function capturePad(ms = 12000, chaque = null) {
  let dit = -1;
  saisie++;
  return new Promise((resolve) => {
    const base = new Map();
    for (const g of pads()) base.set(g.id, g.buttons.map((b) => b.pressed));
    const t0 = performance.now();
    const iv = setInterval(() => {
      const reste = Math.max(0, Math.ceil((ms - (performance.now() - t0)) / 1000)); if (chaque && reste !== dit) { dit = reste; chaque(reste); }
      for (const g of pads()) {
        const was = base.get(g.id) || [];
        const i = g.buttons.findIndex((b, k) => b.pressed && !was[k]);
        if (i >= 0) { clearInterval(iv); return resolve({ id: g.id, button: i, name: g.id.replace(/\s*\(.*$/, "").trim() || "Manette" }); }
        base.set(g.id, g.buttons.map((b) => b.pressed));
      }
      if (performance.now() - t0 > ms) { clearInterval(iv); resolve(null); }
    }, 40);
  }).finally(() => setTimeout(() => { saisie--; }, 500)); // le bouton choisi n'agit pas pendant qu'on le choisit
}
export function togglePause() {
  state.paused = !state.paused;
  if (state.paused) H.ht.pose({ yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, z: 0 });
  emit();
  return state.paused;
}

// ------------------------------------------------------------------ lissage (filtre « One Euro »)
const SMOOTH = { off: null, faible: [3, 0.02], moyen: [1.2, 0.01], fort: [0.5, 0.006] };
let filters = {};
function resetFilters() { filters = {}; }
function oneEuro(key, x, t) {
  const lvl = S("headtrack.smoothLvl", null);
  const cfg = lvl != null ? (Number(lvl) <= 0 ? null : [Math.max(0.15, 3.5 * Math.pow(1 - Number(lvl) / 100, 1.6) + 0.15), 0.004 + 0.02 * (1 - Number(lvl) / 100)]) : SMOOTH[S("headtrack.smooth", "moyen")] || null;
  if (!cfg) return x;
  const [minCut, beta] = cfg;
  let f = filters[key];
  if (!f) { filters[key] = { x, dx: 0, t }; return x; }
  const dt = Math.max(1e-3, (t - f.t) / 1000);
  const alpha = (cut) => { const r = 2 * Math.PI * cut * dt; return r / (r + 1); };
  const dx = (x - f.x) / dt;
  f.dx = f.dx + alpha(1) * (dx - f.dx);
  const cut = minCut + beta * Math.abs(f.dx) * 10;
  f.x = f.x + alpha(cut) * (x - f.x);
  f.t = t;
  return f.x;
}

// ------------------------------------------------------------------ courbes de sensibilité
const DEFAULT_GAIN = { yaw: 3, pitch: 2.5, roll: 1, x: 1, y: 1, z: 1 };
const MAX = { yaw: 180, pitch: 90, roll: 90, x: 100, y: 100, z: 100 };
export function curveValue(axis, v) {
  const pts = (S("headtrack.curves", {}) || {})[axis];
  const a = Math.abs(v), sign = v < 0 ? -1 : 1;
  let out;
  if (pts && pts.length) {
    const p = [[0, 0], ...pts];
    out = p[p.length - 1][1];
    for (let i = 1; i < p.length; i++) {
      if (a <= p[i][0]) { const [x0, y0] = p[i - 1], [x1, y1] = p[i]; out = x1 === x0 ? y1 : y0 + (y1 - y0) * (a - x0) / (x1 - x0); break; }
    }
  } else out = a * (Number(S("headtrack.gain." + axis, DEFAULT_GAIN[axis])) || DEFAULT_GAIN[axis]);
  return sign * Math.min(MAX[axis], out);
}

// ------------------------------------------------------------------ position finale → jeu
function publish(X) {
  if (wantCenter) { center = { Rt: tr(X.R), t: X.t.slice() }; wantCenter = false; resetFilters(); }
  const Rrel = mul33(center.Rt, X.R);
  const a = angles(Rrel);
  const now = performance.now();
  const raw = { yaw: a.yaw, pitch: a.pitch, roll: a.roll, x: (X.t[0] - center.t[0]) / 10, y: (X.t[1] - center.t[1]) / 10, z: (X.t[2] - center.t[2]) / 10 };
  const inv = S("headtrack.invert", {}) || {};
  const out = {};
  for (const k of ["yaw", "pitch", "roll", "x", "y", "z"]) {
    const v = oneEuro(k, raw[k], now);
    out[k] = (inv[k] ? -1 : 1) * curveValue(k, v);
  }
  // Mouvements pris en compte (réglage par axe)
  const use = S("headtrack.axes", {}) || {};
  for (const k of Object.keys(out)) if (use[k] === false) out[k] = 0;
  if (!S("headtrack.translation", true)) out.x = out.y = out.z = 0;
  state.raw = raw;
  state.pose = out;
  if (state.status !== "live") setStatus("live", "");
  if (!state.paused) H.ht.pose(out);
  // Pour la barre du haut et l'écran de réglage (mêmes unités que la lecture d'OpenTrack)
  store.pose = state.paused ? { state: "paused" } : { state: "live", yaw: -out.yaw * D2R, pitch: -out.pitch * D2R, roll: out.roll * D2R, x: out.x * 10, y: out.y * 10, z: out.z * 10 };
  bus.emit("pose", store.pose);
}

// ------------------------------------------------------------------ aperçu (réglages)
export function drawPreview(cv) {
  const g = cv.getContext("2d");
  const W = cv.width, Hh = cv.height;
  g.fillStyle = "#000"; g.fillRect(0, 0, W, Hh);
  if (!lastFrame || !lastFrame.width) return;
  const vw = lastFrame.width, vh = lastFrame.height, s = Math.min(W / vw, Hh / vh), ox = (W - vw * s) / 2, oy = (Hh - vh * s) / 2;
  g.drawImage(lastFrame, ox, oy, vw * s, vh * s);
  if (state.source !== "clip") return;
  // Repère du centre : les 3 LED doivent y être quand on regarde droit devant
  const cx = W / 2, cy = Hh / 2, rr = Math.min(W, Hh) * 0.22;
  g.strokeStyle = "rgba(125,211,252,0.35)"; g.lineWidth = 1; g.setLineDash([4, 5]);
  g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, Hh); g.moveTo(0, cy); g.lineTo(W, cy); g.stroke();
  g.setLineDash([]); g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.stroke();
  blobs.forEach((b, i) => {
    g.strokeStyle = i < 3 ? "#34d399" : "#f87171"; g.lineWidth = 2;
    g.beginPath(); g.arc(ox + b.x * s, oy + b.y * s, Math.max(4, b.r * s + 3), 0, Math.PI * 2); g.stroke();
  });
  // Conseil de placement si le groupe de LED est loin du centre de l'image
  const three = blobs.slice(0, 3);
  if (three.length === 3) {
    const mx = ox + (three.reduce((a, b) => a + b.x, 0) / 3) * s, my = oy + (three.reduce((a, b) => a + b.y, 0) / 3) * s;
    if (Math.hypot(mx - cx, my - cy) > rr) {
      g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(0, Hh - 26, W, 26);
      g.fillStyle = "#fbbf24"; g.font = "600 13px system-ui, sans-serif"; g.textAlign = "center";
      g.fillText("LED décentrées : oriente la caméra pour les amener dans le cercle", cx, Hh - 9);
    }
  }
}

// ------------------------------------------------------------------ tête 3D (réglages)
// Tête stylisée vue de face, comme dans un miroir : elle reprend les angles envoyés au jeu
// (après courbes et lissage). Dessinée en 2D (petit maillage, faces triées), sans WebGL.
let HEAD = null;
function headMesh() {
  if (HEAD) return HEAD;
  const V = [], F = [];
  const LAT = 10, LON = 16;
  for (let i = 0; i <= LAT; i++) {
    const th = (i / LAT) * Math.PI;
    for (let j = 0; j < LON; j++) {
      const ph = (j / LON) * Math.PI * 2;
      // crâne un peu plus large en haut, menton plus étroit
      const w = 0.78 * (1 - 0.18 * Math.max(0, Math.cos(th) * -1) ** 2), d = 0.92;
      V.push([w * Math.sin(th) * Math.sin(ph), 1.05 * Math.cos(th), d * Math.sin(th) * Math.cos(ph)]);
    }
  }
  const id = (i, j) => i * LON + (j % LON);
  for (let i = 0; i < LAT; i++) for (let j = 0; j < LON; j++) F.push({ v: [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)], c: [176, 190, 205] });
  // nez
  const n0 = V.length;
  V.push([0, 0.05, 1.12], [-0.11, -0.22, 0.9], [0.11, -0.22, 0.9], [0, 0.22, 0.9]);
  F.push({ v: [n0, n0 + 1, n0 + 2], c: [196, 208, 220] }, { v: [n0, n0 + 3, n0 + 1], c: [196, 208, 220] }, { v: [n0, n0 + 2, n0 + 3], c: [196, 208, 220] });
  // yeux (petites plaques sombres posées sur le visage)
  for (const sx of [-1, 1]) {
    const e = V.length, x = sx * 0.3, y = 0.22, z = 0.86;
    V.push([x - 0.13, y + 0.05, z], [x + 0.13, y + 0.05, z], [x + 0.13, y - 0.06, z], [x - 0.13, y - 0.06, z]);
    F.push({ v: [e, e + 3, e + 2, e + 1], c: [30, 41, 59], flat: true });
  }
  // casque audio : arceau et écouteurs (couleur d'accent)
  const band = [];
  for (let k = 0; k <= 12; k++) { const a = Math.PI * (k / 12); band.push([0.86 * Math.cos(a), 0.12 + 1.02 * Math.sin(a)]); }
  for (let k = 0; k < 12; k++) {
    const b = V.length, [x0, y0] = band[k], [x1, y1] = band[k + 1];
    V.push([x0, y0, -0.1], [x1, y1, -0.1], [x1, y1, 0.1], [x0, y0, 0.1]);
    F.push({ v: [b, b + 1, b + 2, b + 3], c: [56, 189, 248], two: true });
  }
  for (const sx of [-1, 1]) {
    const c0 = V.length, N = 10;
    V.push([sx * 0.9, 0, 0]);
    for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2; V.push([sx * 0.9, 0.3 * Math.sin(a), 0.3 * Math.cos(a)]); }
    for (let k = 0; k < N; k++) F.push({ v: sx < 0 ? [c0, c0 + 1 + k, c0 + 1 + ((k + 1) % N)] : [c0, c0 + 1 + ((k + 1) % N), c0 + 1 + k], c: [14, 116, 144] });
  }
  HEAD = { V, F };
  return HEAD;
}

// Tête stylisée légère (casque, visage tourné vers toi), dessinée en 2D : elle suit, comme un
// miroir, les angles envoyés au jeu.
export function drawHead(cv) {
  const p = state.pose || { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, z: 0 };
  const live = state.status === "live" && !state.paused;
  drawHead2d(cv, p, live, live ? "EN JEU" : state.paused ? "EN PAUSE" : "EN ATTENTE DU SUIVI");
}

function drawHead2d(cv, p, live, label) {
  const g = cv.getContext("2d");
  const W = cv.width, Hh = cv.height;
  g.clearRect(0, 0, W, Hh);
  // repère fixe : épaules et ligne d'horizon
  const S0 = Math.min(W, Hh) * 0.27, cx = W / 2 + Math.max(-1, Math.min(1, (p.x || 0) / 20)) * W * 0.12;
  const cy = Hh * 0.47 - Math.max(-1, Math.min(1, (p.y || 0) / 20)) * Hh * 0.1;
  const zs = 1 + Math.max(-0.25, Math.min(0.25, -(p.z || 0) / 40));
  g.fillStyle = "rgba(148,163,184,0.12)";
  g.beginPath(); g.ellipse(W / 2, Hh * 1.02, W * 0.36, Hh * 0.2, 0, Math.PI, 0); g.fill();
  g.strokeStyle = "rgba(125,211,252,0.15)"; g.setLineDash([3, 5]); g.beginPath(); g.moveTo(0, Hh * 0.47); g.lineTo(W, Hh * 0.47); g.stroke(); g.setLineDash([]);
  // rotation (miroir) : lacet autour de la verticale, tangage autour de l'horizontale, roulis autour de l'axe du regard
  const lim = (v, m) => Math.max(-m, Math.min(m, v || 0)) * D2R;
  const a = lim(p.yaw, 180), b = lim(p.pitch, 90), c = lim(p.roll, 90);
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  const rot = ([x, y, z]) => {
    let X = x * cc - y * sc, Y = x * sc + y * cc, Z = z;           // roulis
    let Y2 = Y * cb + Z * sb, Z2 = -Y * sb + Z * cb; Y = Y2; Z = Z2;  // tangage (haut = nez vers le haut)
    const X2 = X * ca + Z * sa; Z = -X * sa + Z * ca; X = X2;         // lacet (droite = nez vers la droite)
    return [X, Y, Z];
  };
  const { V, F } = headMesh();
  const P = V.map(rot);
  const k = S0 * zs, persp = 4;
  const proj = (v) => { const f = persp / (persp - v[2]); return [cx + v[0] * k * f, cy - v[1] * k * f]; };
  const L = norm([-0.35, 0.55, 1]);
  const faces = [];
  for (const f of F) {
    const q = f.v.map((i) => P[i]);
    const n = norm(cross([q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]]));
    const facing = n[2] > -0.02;
    if (!facing && !f.two) continue;
    const z = q.reduce((s, v) => s + v[2], 0) / q.length + (f.flat ? 0.02 : 0);
    const lum = 0.35 + 0.65 * Math.max(0, dot(facing ? n : scale(n, -1), L));
    faces.push({ z, pts: q.map(proj), col: f.c.map((x) => Math.round(x * lum)) });
  }
  faces.sort((u, v) => u.z - v.z);
  g.globalAlpha = live ? 1 : 0.45;
  for (const f of faces) {
    g.fillStyle = `rgb(${f.col[0]},${f.col[1]},${f.col[2]})`;
    g.strokeStyle = g.fillStyle;
    g.beginPath(); f.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke();
  }
  // direction du regard
  const tip = proj(rot([0, 0.15, 1.9])), base = proj(rot([0, 0.15, 1.1]));
  g.strokeStyle = "#34d399"; g.lineWidth = 2; g.beginPath(); g.moveTo(base[0], base[1]); g.lineTo(tip[0], tip[1]); g.stroke(); g.lineWidth = 1;
  g.globalAlpha = 1;
  g.fillStyle = "rgba(148,163,184,0.9)"; g.font = "600 12px system-ui, sans-serif"; g.textAlign = "center";
  g.fillText(label, W / 2, 16);
}

// ------------------------------------------------------------------ démarrage avec Helm
export function initHeadtrack() {
  startPadWatch();
  // En attente d'un nouvel essai (retryTimer) : pas de relance immédiate à chaque réglage
  const waiting = () => state.status === "error" && retryTimer && tries > 0;
  const sync = () => {
    const on = !!S("headtrack.enabled", false);
    if (on && !running && !waiting()) start();
    else if (!on && (running || waiting())) stop();
  };
  const KEYS = ["headtrack.enabled", "headtrack.source", "headtrack.camera", "headtrack.fps"];
  const key = () => KEYS.map((k) => JSON.stringify(S(k)));
  let last = key();
  bus.on("settings", () => {
    const now = key();
    // Seule la caméra a changé, et c'est Helm qui vient de la retrouver par son nom : rien à relancer
    const onlySelfCam = now.every((v, i) => v === last[i] || (KEYS[i] === "headtrack.camera" && S(KEYS[i]) === selfCam));
    const changed = now.join("|") !== last.join("|");
    last = now;
    // Plusieurs réglages changent d'un coup (import du profil) : une seule réouverture de la caméra,
    // un instant après le dernier, pour ne jamais l'ouvrir deux fois en même temps
    if (changed && !onlySelfCam) { stop(); clearTimeout(restartT); restartT = setTimeout(() => { restartT = 0; sync(); }, 500); return; }
    if (!restartT) sync();
  });
  // Caméra branchée ou rebranchée : nouvel essai tout de suite
  navigator.mediaDevices.addEventListener("devicechange", () => { if (S("headtrack.enabled", false) && state.status === "error") retryNow(); });
  H.ht.onCommand((c) => { if (c === "center") recenter(); else if (c === "toggle") togglePause(); });
  sync();
}
