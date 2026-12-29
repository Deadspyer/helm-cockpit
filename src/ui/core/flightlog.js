// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Journal de vol : un résumé par vol, du décollage à l'atterrissage, gardé pour toujours dans la base
// (table flight_logs, ~1 Ko par vol). Lieu et heure de départ, durée, distance, sauts quantiques,
// activités (minage, combat, scan, récupération), impacts, ce qui est entré en stock, lieu d'arrivée.
// Iris s'en sert pour vos conversations (« la semaine dernière… », « l'an dernier à la même période… »).
// Affichage et mémoire seulement : rien n'est envoyé au jeu.
import { bus } from "./util.js";
import { store } from "./store.js";
import { veh, lieuDe } from "../data/decks.js";
import { flight, add as journalAdd } from "./journal.js";

const H = window.helm;
let cur = null, lastSt = "", lastT = 0, prevHit = false, offSince = 0;
let ctx = null; // contexte pour Iris (derniers vols, semaine, an dernier)
export const context = () => ctx;
export const current = () => cur;
export async function refresh() { try { ctx = await H.flightlog.context(); } catch { ctx = null; } return ctx; }

const ACT = [[/MINING/, "minage"], [/SALVAGE/, "récupération"], [/SCAN/, "scan"], [/COMBAT|GUN|MISSILE|TURRET/, "combat"]];
const hm = (at) => { const d = new Date(at); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, "0")}`; };
const dur = (s) => { const m = Math.max(1, Math.round(s / 60)); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`; };
const km = (x) => (x >= 1e6 ? `${(x / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} millions de km` : `${Math.round(x).toLocaleString("fr-FR")} km`);

function start(f, v) {
  cur = { started_at: Date.now(), ship: v ? v.name || v.class_name || "" : "", code: (v && v.class_name) || "", from_place: lieuDe(f), places: [], dist_m: 0, max_speed: 0, qt_jumps: 0, qt_dest: [], qt_m: 0, act: {}, hits: 0, deaths: 0, stock: {} };
  if (cur.from_place) cur.places.push(cur.from_place);
}

function finish(f, why = "") {
  const c = cur; cur = null;
  if (!c) return;
  const end = Date.now(), secs = (end - c.started_at) / 1000, distKm = (c.dist_m + c.qt_m) / 1000;
  if (secs < 30 && distKm < 0.3) return; // petit saut de puce : pas un vol
  const to = why ? "" : lieuDe(f) || c.places[c.places.length - 1] || "";
  const acts = Object.entries(c.act).filter(([, s]) => s >= 60).map(([k, s]) => `${k} ${dur(s)}`);
  const stock = Object.entries(c.stock);
  const scu = stock.reduce((a, [, q]) => a + q, 0);
  const bits = [
    `Décollage${c.from_place ? " de " + c.from_place : ""} à ${hm(c.started_at)}${c.ship ? " en " + c.ship : ""}`,
    `${dur(secs)} de vol, ${km(distKm)}`,
  ];
  if (c.qt_jumps) bits.push(`${c.qt_jumps} saut${c.qt_jumps > 1 ? "s" : ""} quantique${c.qt_jumps > 1 ? "s" : ""}${c.qt_dest.length ? " (vers " + c.qt_dest.slice(0, 4).join(", ") + ")" : ""}`);
  if (acts.length) bits.push(acts.join(", "));
  if (scu > 0) bits.push(`${Math.round(scu * 100) / 100} SCU en stock (${stock.slice(0, 4).map(([n, q]) => `${n} ${Math.round(q * 100) / 100}`).join(", ")})`);
  if (c.hits) bits.push(`${c.hits} impact${c.hits > 1 ? "s" : ""}`);
  bits.push(why ? "fin du vol : " + why : `posé${to ? " à " + to : ""} à ${hm(end)}`);
  const rec = {
    started_at: c.started_at, ended_at: end, ship: c.ship, from_place: c.from_place, to_place: to, duration_s: secs, distance_km: distKm, max_speed: c.max_speed, qt_jumps: c.qt_jumps,
    data: { places: c.places.slice(0, 12), act: Object.fromEntries(Object.entries(c.act).map(([k, s]) => [k, Math.round(s)])), hits: c.hits, deaths: c.deaths, stock: c.stock, qt: c.qt_dest.slice(0, 8), end: why || "posé", code: c.code },
    summary: bits.join(" ; ") + ".",
  };
  bus.emit("vol", rec); // la session en cours en tient le compte (core/session.js)
  H.flightlog.add(rec).then((r) => { if (r && r.ok === false) throw new Error(r.msg || r.error || "écriture refusée"); return refresh(); }).catch((e) => console.warn("[journal de vol]", e.message));
  journalAdd(`Journal de vol : ${dur(secs)}, ${km(distKm)}`, "", { notify: true, ico: "ship", kind: "flight" });
}

export const clos = () => cur && finish(store.frame, "déconnexion"); // jeu fermé en plein vol

export function watch(f) {
  const t = performance.now(), dt = Math.min(1, (t - (lastT || t)) / 1000);
  lastT = t;
  const connected = store.status && store.status.state === "connected";
  // Jeu fermé ou déconnecté plus d'une minute en plein vol : le journal se clôt là
  if (!connected) { if (cur && !offSince) offSince = Date.now(); if (cur && Date.now() - offSince > 60000) finish(store.frame, "déconnexion"); return; }
  offSince = 0;
  if (!f) return;
  const v = veh(f), fl = flight(), st = fl.st;
  // Décollage (après avoir été posé) : nouveau journal ; posé : fin du journal
  if (st !== lastSt) {
    // Décollage ; ou Helm lancé en plein vol : le journal commence là où on le voit voler
    if (st === "flying" && lastSt !== "quantum" && !cur) start(f, v);
    if (st === "landed" && cur) finish(f);
    if (st === "quantum" && cur) {
      cur.qt_jumps++;
      const q = v && v.quantum_travel;
      if (q && q.destination && q.destination.display_name) cur.qt_dest.push(q.destination.display_name);
      if (q && q.remaining_distance_m) cur.qt_m += Number(q.remaining_distance_m) || 0;
    }
    lastSt = st;
  }
  if (!cur) return;
  for (const e of (f.events && f.events.events) || []) if (/ACTOR_DEAD$/.test(e.type)) { cur.deaths++; return finish(f, "crash"); }
  if (!v) return;
  const ins = (v.flight && v.flight.instruments) || {};
  if (st === "flying") { const s = Number(ins.speed) || 0; cur.dist_m += s * dt; if (s > cur.max_speed) cur.max_speed = s; }
  const p = lieuDe(f);
  if (p && cur.places[cur.places.length - 1] !== p) cur.places.push(p);
  const op = String((f.actor && f.actor.state && f.actor.state.operator_mode) || "");
  for (const [re, k] of ACT) if (re.test(op)) { cur.act[k] = (cur.act[k] || 0) + dt; break; }
  const hit = !!(v.annunciators && /MINOR|MAJOR/.test(v.annunciators.hit || ""));
  if (hit && !prevHit) cur.hits++;
  prevHit = hit;
}

// Ce que tu rentres en stock pendant le vol (écran STOCK) : ajouté au journal en cours
bus.on("stock-added", (lines) => {
  if (!cur || !Array.isArray(lines)) return;
  for (const l of lines) {
    const q = Number(l.qte) || 0;
    if (!q || !l.nom) continue;
    const scu = /cscu/i.test(l.unite || "") ? q / 100 : q;
    cur.stock[l.nom] = (cur.stock[l.nom] || 0) + scu;
  }
});

export function init() {
  refresh();
  bus.on("frame", (f) => { try { watch(f); } catch (e) { console.error("[journal de vol]", e); } });
  bus.on("status", (s) => { if (s && s.state !== "connected") watch(null); });
}
