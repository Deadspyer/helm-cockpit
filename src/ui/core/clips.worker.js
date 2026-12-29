// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Clips : les images codées par la carte graphique, et le son mélangé et codé, à côté de la page pour ne pas la ralentir.
// Tout est placé à son heure sur une même règle. Rien ne part avant TENU secondes : une phrase dite à Iris n'est ajoutée qu'une
// fois reconnue, quelques secondes après. « vide » fait partir tout de suite ce qui attend (garder un clip, commencer, arrêter).
const RATE = 48000, BLOC = 1024, N = RATE * 40, TENU = 12, LOT = 500, CLE = 2e6; // CLE : une image complète toutes les deux secondes
const IMAGE = 20000; // une image arrive ici ce temps (microsecondes) après avoir été affichée (mesuré)
const CODES = { h264: "avc1.640034", hevc: "hvc1.1.6.L156.B0", av1: "av01.0.13M.08" };
const ici = () => performance.timeOrigin + performance.now(); // la même heure que la page, en millisecondes

let R = null, lecteur = null, ve = null, ae = null, serie = 0, conf = null, descV = null, descA = null, dit = false;
let T0 = 0, ecart = Infinity, pose = false, derIm = -1e12, derCle = -1e12, force = false, lw = 0, lh = 0, sautees = 0, codees = 0;
let G = new Float32Array(N), D = new Float32Array(N), fait = 0; // fait : échantillons déjà codés
let V = [], A = [], jeu = null, suites = {}, minuterie = 0;
const souci = (k, m = "") => postMessage({ t: "souci", k, m });

// ------------------------------------------------------------------ image
async function prepare(w, h) {
  // La fenêtre change de taille : ce que l'ancien codeur tient encore part d'abord
  if (ve && ve.state === "configured") { try { await ve.flush(); codeSon(place(ici() - 20)); if (ae) await ae.flush(); lot(true); } catch {} }
  ferme(); const g = R.haut && h > R.haut ? R.haut / h : 1; w = Math.round(w * g) & ~1; h = Math.round(h * g) & ~1;
  const ordre = [R.format, ...Object.keys(CODES).filter((k) => k !== R.format)];
  for (const k of ordre) {
    const debit = Math.round(w * h * R.ips * R.finesse * (k === "h264" ? 1 : 0.7));
    // La carte refuse souvent « 60 images » en grand : elle en annonce 30, en reçoit 60, et le débit est compté pour
    const c = { codec: CODES[k], width: w, height: h, framerate: 30, bitrate: Math.round((debit * 30) / R.ips), hardwareAcceleration: "prefer-hardware", latencyMode: "realtime", ...(k === "h264" ? { avc: { format: "avc" } } : k === "hevc" ? { hevc: { format: "hevc" } } : {}) };
    if (!(await VideoEncoder.isConfigSupported(c).catch(() => ({}))).supported) continue;
    const moi = ++serie; conf = { k, codec: c.codec, w, h, debit };
    ve = new VideoEncoder({ output: (x, m) => { if (moi !== serie) return; if (m && m.decoderConfig && m.decoderConfig.description) descV = octets(m.decoderConfig.description); const d = new Uint8Array(x.byteLength); x.copyTo(d); if (!descV && k === "av1" && x.type === "key") descV = ficheAv1(d); V.push({ d, t: x.timestamp, cle: x.type === "key" }); codees++; }, error: (e) => moi === serie && souci("codeur", e.message) });
    ve.configure(c); T0 = ici() - 1000; ecart = Infinity; pose = false; derCle = derIm = -1e12; fait = 0; G.fill(0); D.fill(0); V = []; A = []; jeu = null; suites = {}; descV = descA = null; dit = false;
    await prepareSon(moi); postMessage({ t: "serie", serie: moi, codec: k, w, h, debit }); return true;
  }
  souci("carte"); return false;
}
// AV1 : le codeur ne donne pas sa fiche (av1C). Elle se fait à partir de l'en-tête de séquence, rangé dans la première image complète
function ficheAv1(d) {
  for (let i = 0; i < d.length;) {
    const de = i, type = (d[i] >> 3) & 15, ext = d[i] & 4, taille = d[i] & 2; i += ext ? 2 : 1; if (!taille) return null;
    let n = 0, k = 0, b; do { b = d[i++]; n |= (b & 127) << (7 * k++); } while (b & 128 && k < 5);
    if (type === 1) return Uint8Array.from([0x81, 13, 0x0c, 0, ...d.subarray(de, i + n)]); // profil 0, niveau 13, 8 bits, 4:2:0
    i += n;
  }
  return null;
}
const octets = (b) => new Uint8Array(ArrayBuffer.isView(b) ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b.slice(0));
async function prepareSon(moi) {
  const c = { codec: "mp4a.40.2", sampleRate: RATE, numberOfChannels: 2, bitrate: 192000 };
  if (!(await AudioEncoder.isConfigSupported(c).catch(() => ({}))).supported) { ae = null; return souci("son"); }
  ae = new AudioEncoder({ output: (x, m) => { if (moi !== serie) return; if (m && m.decoderConfig && m.decoderConfig.description) descA = octets(m.decoderConfig.description); const d = new Uint8Array(x.byteLength); x.copyTo(d); A.push({ d, t: x.timestamp }); }, error: (e) => { if (moi === serie) { ae = null; souci("son", e.message); } } });
  ae.configure(c);
}
function ferme() { for (const e of [ve, ae]) { try { if (e && e.state !== "closed") e.close(); } catch {} } ve = ae = null; }

async function filme(flux) {
  const l = (lecteur = flux.getReader());
  try {
    for (;;) {
      const { value: f, done } = await l.read(); if (done) break;
      const w = f.displayWidth, h = f.displayHeight;
      if (w !== lw || h !== lh) { lw = w; lh = h; if (!(await prepare(w, h))) { f.close(); break; } }
      if (!pose) ecart = Math.min(ecart, ici() * 1000 - f.timestamp);
      if (!ve || ve.state !== "configured" || (R.ips < 60 && f.timestamp - derIm < 0.85e6 / R.ips)) { f.close(); continue; }
      if (ve.encodeQueueSize > 8) { sautees++; f.close(); continue; }
      const cle = force || f.timestamp - derCle >= CLE; if (cle) { force = false; derCle = f.timestamp; } derIm = f.timestamp;
      ve.encode(f, { keyFrame: cle }); f.close();
    }
  } catch (e) { souci("codeur", e.message); }
  postMessage({ t: "fini" });
}

// ------------------------------------------------------------------ son
const place = (ms) => Math.round((ms - T0) * (RATE / 1000));
function ajoute(i, g, d, n) { const de = Math.max(0, fait - i), a = Math.min(n, fait + N - i); for (let k = de; k < a; k++) { const j = (i + k) % N; G[j] += g[k]; D[j] += d[k]; } }
// Le jeu arrive en continu, par petits blocs : l'un derrière l'autre, recalés seulement quand ils s'éloignent vraiment de l'heure
function sonJeu(b) {
  const p = new Int16Array(b), n = p.length >> 1, g = new Float32Array(n), d = new Float32Array(n), fin = place(ici() - R.retard);
  for (let i = 0; i < n; i++) { g[i] = p[2 * i] / 32768; d[i] = p[2 * i + 1] / 32768; }
  if (!jeu) jeu = { i: fin - n, min: Infinity, n: 0 };
  const recul = fin - (jeu.i + n); // de combien ce bloc est en retard sur l'heure
  if (recul > RATE / 2 || recul < -RATE / 2) { jeu.i = fin - n; jeu.min = Infinity; jeu.n = 0; }
  else { jeu.min = Math.min(jeu.min, recul); jeu.n += n; if (jeu.n > RATE * 2) { if (Math.abs(jeu.min) > RATE * 0.03) jeu.i += jeu.min; jeu.min = Infinity; jeu.n = 0; } }
  ajoute(jeu.i, g, d, n); jeu.i += n;
}
// Iris, la radio (suite) ou une phrase entière : de, l'heure du premier échantillon
function son({ g, d, rate, de, suite }) {
  let n = g.length; d = d || g;
  if (rate !== RATE) { const m = Math.floor((n * RATE) / rate), q = rate / RATE, x = new Float32Array(m), y = new Float32Array(m); for (let i = 0; i < m; i++) { const p = i * q, k = Math.floor(p), f = p - k, z = Math.min(k + 1, n - 1); x[i] = g[k] + (g[z] - g[k]) * f; y[i] = d[k] + (d[z] - d[k]) * f; } g = x; d = y; n = m; }
  let i = place(de); if (suite) { const s = suites[suite]; if (s != null && Math.abs(i - s) < RATE * 0.03) i = s; suites[suite] = i + n; }
  ajoute(i, g, d, n);
}
const doux = (x) => { const a = Math.abs(x); return a < 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2)); }; // deux sons forts ensemble ne grésillent pas
function codeSon(jusqua) {
  while (fait + BLOC <= jusqua) {
    const b = new Float32Array(BLOC * 2); for (let k = 0; k < BLOC; k++) { const j = (fait + k) % N; b[k] = doux(G[j]); b[BLOC + k] = doux(D[j]); G[j] = D[j] = 0; }
    if (ae) { const x = new AudioData({ format: "f32-planar", sampleRate: RATE, numberOfFrames: BLOC, numberOfChannels: 2, timestamp: Math.round((fait / RATE) * 1e6), data: b }); ae.encode(x); x.close(); }
    fait += BLOC;
  }
}

// ------------------------------------------------------------------ ce qui part
function lot(presse) {
  if (!conf || !serie || ecart === Infinity) return;
  const lim = ici() - (presse ? 150 : TENU * 1000); if (lim < T0) return;
  codeSon(place(lim));
  const der = ae ? (A.length ? A[A.length - 1].t : -1) : (lim - T0) * 1000, dec = ecart - T0 * 1000 - IMAGE, v = [], a = A; let k = 0;
  while (k < V.length && V[k].t + dec <= der) k++;
  if (!k || !descV || (ae && !descA)) return;
  v.push(...V.splice(0, k)); A = []; pose = true;
  const n = [...v, ...a].reduce((s, x) => s + x.d.length, 0), d = new Uint8Array(n); let o = 0; for (const x of v) { d.set(x.d, o); o += x.d.length; } for (const x of a) { d.set(x.d, o); o += x.d.length; }
  const p = dit ? null : { v: { codec: conf.codec, w: conf.w, h: conf.h, desc: descV }, a: ae ? { rate: RATE, ch: 2, desc: descA } : null }; dit = true;
  postMessage({ t: "lot", b: { serie, p, v: v.map((x) => [x.d.length, Math.round(x.t + dec), x.cle ? 1 : 0]), a: a.map((x) => [x.d.length, x.t]), d } }, [d.buffer]);
}

onmessage = async ({ data: m }) => {
  if (m.t === "debut") { R = m.r; serie = m.serie; minuterie = setInterval(() => lot(false), LOT); filme(m.flux); }
  else if (m.t === "jeu") { if (conf) sonJeu(m.b); }
  else if (m.t === "son") { if (conf) son(m); }
  else if (m.t === "vide") { lot(true); await new Promise((r) => setTimeout(r, 120)); lot(true); force = true; postMessage({ t: "vide", n: m.n, codees, sautees }); }
  else if (m.t === "fin") { clearInterval(minuterie); try { if (lecteur) await lecteur.cancel(); } catch {} ferme(); close(); }
};
