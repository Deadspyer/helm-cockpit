// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Petits outils partagés : DOM, formats, bus d'événements.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
// Helm ouvert sur une tablette (ui/web/pont.js) : ni voix, ni micro, ni réglages, ils restent sur le PC
export const WEB = !!(window.helm && window.helm.web);
export const HELM = WEB ? "/helm/" : "helm://"; // modèles, images de vaisseaux et décodeur 3D
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const clamp01 = (v) => clamp(v || 0, 0, 1);

// La page d'un morceau chez Spotify, pour un téléphone ou une tablette. Un fichier du PC n'en a pas : l'accueil
export const pageSpotify = (uri) => { const m = /^spotify:(track|episode|album|artist|playlist|show):([A-Za-z0-9]{8,64})$/.exec(uri || ""); return "https://open.spotify.com/" + (m ? m[1] + "/" + m[2] : ""); };
export function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Met à jour un texte seulement s'il change (évite des recalculs de mise en page)
export function setText(el, t) { if (el && el.textContent !== t) el.textContent = t; }
export function setHidden(el, oui) { if (el && el.hidden !== !!oui) el.hidden = !!oui; } // réécrire « hidden » à l'identique recalcule quand même les styles
export function setClass(el, cls) { if (el && el.className !== cls) el.className = cls; }
export function setHtml(el, h) { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } }
// Éclair sur une touche : « sent » (envoyé), « refused » (refusé)
export function flash(el, cls, ms = cls === "refused" ? 650 : 220) { if (el) { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); } }

const nf = new Intl.NumberFormat("en-GB");
const nf1 = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });
export const fmt = {
  n: (v, d = 0) => { if (v == null || Number.isNaN(Number(v))) return "—"; const s = Number(v).toFixed(d); return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s; },
  int: (v) => (v == null || Number.isNaN(Number(v)) ? "—" : nf.format(Math.round(v))),
  dec: (v, d = 1) => (v == null ? "—" : (d === 1 ? nf1 : nf2).format(v)),
  pct: (r) => (r == null ? "—" : Math.round(r * 100) + "%"),
  mmss(s) { s = Math.max(0, Math.round(s)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; },
  hms(s) { s = Math.round(s); const h = Math.floor(s / 3600); return h ? `${h} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}` : fmt.mmss(s); },
  dist(m) { return m == null ? "—" : m >= 1e9 ? (m / 1e9).toFixed(2) + " Gm" : m >= 1e6 ? (m / 1e6).toFixed(1) + " Mm" : m >= 1e3 ? (m / 1e3).toFixed(1) + " km" : Math.round(m) + " m"; },
  // 1 SCU = 100 cSCU
  scu: (cscu) => nf2.format(Math.round(cscu) / 100),
  cscu: (cscu) => nf.format(Math.round(cscu)),
  time: (iso) => { const d = new Date(iso); return d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }) + " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); },
  mb: (mb) => (mb == null ? "—" : mb >= 1024 ? nf1.format(mb / 1024) + " GB" : nf.format(mb) + " MB"),
};

// Bus d'événements de la page
const topics = new Map();
export const bus = {
  on(t, fn) { if (!topics.has(t)) topics.set(t, new Set()); topics.get(t).add(fn); return () => topics.get(t).delete(fn); },
  emit(t, d) { const s = topics.get(t); if (s) for (const fn of s) { try { fn(d); } catch (e) { console.error(`[bus ${t}]`, e); } } },
};

// Petite mémoire locale de la page (choix d'onglets, favoris d'affichage…)
// Rangée dans la base SQLite de Helm (table ui_memory) : lue d'un coup au chargement, gardée en mémoire,
// chaque changement est écrit tout de suite. La première fois, l'ancienne mémoire du navigateur est reprise.
let MEM = null;
function memLoad() {
  if (MEM) return MEM;
  const H = window.helm;
  try { MEM = H && H.mem ? H.mem.all() || {} : null; } catch { MEM = null; }
  if (!MEM) return null;
  if (!MEM.__migrated) {
    const old = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("helm:")) { try { old[k.slice(5)] = JSON.parse(localStorage.getItem(k)); } catch {} } } } catch {}
    for (const k of Object.keys(old)) if (!(k in MEM)) MEM[k] = old[k];
    old.__migrated = true; MEM.__migrated = true;
    try { H.mem.import(old); } catch {}
  }
  return MEM;
}
const clone = typeof structuredClone === "function" ? structuredClone : (v) => JSON.parse(JSON.stringify(v)); // vieille tablette : Chrome 94 à 97
const copy = (v) => (v && typeof v === "object" ? clone(v) : v);
export const mem = {
  get(k, d) {
    const m = memLoad();
    if (!m) { try { const v = localStorage.getItem("helm:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } }
    return k in m && m[k] != null ? copy(m[k]) : d;
  },
  set(k, v) {
    const m = memLoad();
    if (!m) { try { localStorage.setItem("helm:" + k, JSON.stringify(v)); } catch {} return; }
    const s = v === undefined ? null : copy(v);
    if (s === null) delete m[k]; else m[k] = s;
    try { window.helm.mem.set(k, s); } catch {}
    bus.emit("mem-ici", k);
  },
};

// Changée sur un autre écran (le PC ou une tablette) : la copie d'ici suit, et prévient ceux qui l'affichent
if (window.helm && window.helm.mem && window.helm.mem.onAutre) window.helm.mem.onAutre(({ k, v }) => {
  const m = memLoad();
  if (!m) return;
  if (v == null) delete m[k]; else m[k] = v;
  bus.emit("mem", k);
});

// Normalisation pour la recherche (accents, casse)
export const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
// Pareil, et seulement des lettres, des chiffres et des espaces simples : pour comparer des phrases
// Helm en anglais (src/en, main/langue.js). HELM_EN : les essais sans écran
export const EN = globalThis.HELM_EN === true || (typeof document !== "undefined" && document.documentElement.lang === "en");
export const plat = (s) => norm(String(s || "").replace(/œ/gi, "oe")).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
// Nombre de lettres à changer pour passer d'un mot à l'autre
export function ecart(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// Passage démo ↔ jeu : écran de chargement le temps que la nouvelle instance prenne la place
export async function switchDemo(on) {
  const o = document.createElement("div");
  o.className = "relay";
  o.innerHTML = `<div class="relay-box"><div class="relay-spin"></div><b>${on ? "SWITCHING TO DEMO" : "BACK TO THE GAME"}</b><span>Loading…</span></div>`;
  document.body.appendChild(o);
  await new Promise((r) => setTimeout(r, 60));
  return window.helm.app.demo(on);
}
