// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fin de session : le récapitulatif affiché quand le jeu se ferme, et celui des sessions d'avant.
// Les chiffres viennent de core/session.js (table sessions), les vols de core/flightlog.js (table flight_logs).
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { esc, bus } from "../core/util.js";
import { sheet, spark } from "../core/ui.js";
import { store } from "../core/store.js";
import { nb, heures } from "../core/flotte.js";
import { aFaire, enPhrase } from "../core/rappels.js";

const H = window.helm;
let ouverte = null;

const plus = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + nb(Math.abs(n));
const heure = (at) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const jour = (at) => { const d = new Date(at), h = new Date(); const hier = new Date(h); hier.setDate(h.getDate() - 1); return d.toDateString() === h.toDateString() ? "Today" : d.toDateString() === hier.toDateString() ? "Yesterday" : d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase()); };
const km = (x) => (x >= 1e6 ? (x / 1e6).toLocaleString("en-GB", { maximumFractionDigits: 1 }) + " M km" : nb(x) + " km");

function argent(s) {
  if (s.uec0 == null) return `<div class="card ss-uec"><span class="label">BALANCE</span><p class="ss-rien">The game didn't give your balance during this session.</p></div>`;
  const d = s.uec1 - s.uec0, l = (s.courbe || []).map((p) => p[1]), bas = Math.min(...l), haut = Math.max(...l);
  // La courbe suit le temps : un point par pas régulier, avec le dernier solde connu
  const t = s.courbe || [], fin = t.length ? t[t.length - 1][0] : 0, pts = fin ? Array.from({ length: 80 }, (_, i) => { const x = (i / 79) * fin; let v = t[0][1]; for (const p of t) { if (p[0] > x) break; v = p[1]; } return v; }) : [];
  return `<div class="card ss-uec ${d > 0 ? "ok" : d < 0 ? "bad" : ""}"><span class="label">SESSION REPORT</span>
    <div class="ss-bilan"><b class="num">${plus(d)}</b><small>aUEC</small></div>
    <div class="ss-de"><div><span class="label">AT START</span><b class="num">${nb(s.uec0)}</b></div>${icon("chevron")}<div><span class="label">AT END</span><b class="num">${nb(s.uec1)}</b></div></div>
    <div class="ss-courbe">${pts.length && haut > bas ? spark(pts, { min: bas - (haut - bas) * 0.08, max: haut + (haut - bas) * 0.08, cls: d < 0 ? "warm" : "green" }) : ""}</div>
    <div class="ss-gd"><div><span class="label">EARNED</span><b class="num ok">${plus(s.gagne || 0)}</b></div><div><span class="label">SPENT</span><b class="num${s.depense ? " bad" : ""}">${plus(-(s.depense || 0))}</b></div></div></div>`;
}
function chiffres(s) {
  const c = (ico, n, t, cls = "") => `<div class="ss-c ${cls}">${icon(ico)}<b class="num">${n}</b><span class="label">${t}</span></div>`;
  const act = Object.entries(s.act || {}).filter(([, x]) => x >= 60).sort((a, b) => b[1] - a[1]), tot = act.reduce((a, [, x]) => a + x, 0);
  const scu = Object.entries(s.stock || {}).sort((a, b) => b[1] - a[1]);
  return `<div class="card ss-chiffres"><div class="ss-grille">
      ${c("gauge", heures(s.jeu || 0), "IN GAME")}${c("ship", heures(s.vol || 0), "IN FLIGHT")}${c("rocket", s.vols || 0, s.vols > 1 ? "FLIGHTS" : "FLIGHT")}
      ${c("starmap", km(s.km || 0), "TRAVELED")}${c("quantum", s.sauts || 0, s.sauts > 1 ? "QUANTUM JUMPS" : "QUANTUM JUMP")}${c("check", s.objectifs || 0, s.objectifs > 1 ? "OBJECTIVES COMPLETED" : "OBJECTIVE COMPLETE")}
      ${c("alert", s.crashs || 0, s.crashs > 1 ? "CRASHES" : "CRASH", s.crashs ? "bad" : "")}${c("heart", s.morts || 0, s.morts > 1 ? "DEATHS" : "DEATH", s.morts ? "bad" : "")}${c("shields", s.impacts || 0, s.impacts > 1 ? "HITS TAKEN" : "HIT TAKEN")}</div>
    ${act.length ? `<div class="ss-act"><span class="label">WHAT YOU DID IN FLIGHT</span><div class="ss-barre">${act.map(([k, x]) => `<i class="a-${{ minage: "min", combat: "com", scan: "sca", "salvage": "rec" }[k] || "aut"}" style="flex:${x / tot}"></i>`).join("")}</div><p>${act.map(([k, x]) => `<span class="a-${{ minage: "min", combat: "com", scan: "sca", "salvage": "rec" }[k] || "aut"}">${esc({ minage: "mining", "salvage": "salvage" }[k] || k)} <b class="num">${heures(x)}</b></span>`).join("")}</p></div>` : ""}
    ${scu.length ? `<p class="ss-stock">${icon("crate")}<span>Added to stock: ${scu.slice(0, 5).map(([n, x]) => `${esc(n)} <b class="num">${(Math.round(x * 100) / 100).toLocaleString("en-GB")} SCU</b>`).join(", ")}${scu.length > 5 ? "…" : ""}</span></p>` : ""}</div>`;
}
function vaisseaux(s, vols) {
  const l = Object.entries(s.ships || {}).sort((a, b) => b[1].s - a[1].s || b[1].gagne - a[1].gagne);
  return `<div class="card ss-vols scroll">${l.length ? `<div class="bp-sec">YOUR SHIPS</div>${l.map(([n, o]) => `<div class="ss-v">${icon("ship")}<div><b>${esc(n)}</b><small>${[o.vols ? `${heures(o.s)} in ${o.vols} flight${o.vols > 1 ? "s" : ""}` : "", o.crashs ? `${o.crashs} ${o.crashs > 1 ? "crashes" : "crash"}` : ""].filter(Boolean).join(", ") || "without taking off"}</small></div>${o.gagne ? `<span class="num ok">${plus(o.gagne)}</span>` : ""}</div>`).join("")}` : ""}
    <div class="bp-sec">YOUR FLIGHTS</div>${vols.length ? vols.map((v) => `<div class="ss-l${v.data.end === "crash" ? " bad" : ""}"><b class="num">${heure(v.started_at)}</b><div><span>${esc(v.from_place || "In flight")} ${icon("chevron")} ${v.data.end === "crash" ? "crash" : esc(v.to_place || "game closed in flight")}</span><small>${[v.ship ? esc(v.ship) : "", heures(v.duration_s)].filter(Boolean).join(" · ")}</small></div></div>`).join("") : `<p class="ss-rien">No flights during this session.</p>`}</div>`;
}

// Depuis toujours : les journaux que le jeu garde (services/parcours.js), et ce que Helm a compté lui-même session après session
function toujours(p, l) {
  const c = (ico, n, t, cls = "") => `<div class="ss-c ${cls}">${icon(ico)}<b class="num">${n}</b><span class="label">${t}</span></div>`, haut = Math.max(1, ...p.versions.map((x) => x.s));
  const h = l.reduce((o, x) => ({ g: o.g + (x.gagne || 0), m: o.m + (x.morts || 0), k: o.k + (x.km || 0), c: o.c + (x.crashs || 0) }), { g: 0, m: 0, k: 0, c: 0 });
  return `<div class="ss-corps"><div class="card ss-uec"><span class="label">STAR CITIZEN OPEN</span><div class="ss-bilan"><b class="num">${nb(p.s / 3600)}</b><small>hours</small></div>
      <p class="ss-rien">Started ${p.n} time${p.n > 1 ? "s" : ""} since ${new Date(p.depuis).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. Longest: ${heures(p.long)}.</p>
      <div class="ss-versions scroll">${p.versions.map((x) => `<div><b class="num">${esc(x.v)}</b><i><u style="width:${((x.s / haut) * 100).toFixed(1)}%"></u></i><span class="num">${heures(x.s)}</span></div>`).join("")}</div></div>
    <div class="card ss-chiffres"><div class="ss-grille">
      ${c("quantum", nb(p.sauts), p.sauts > 1 ? "QUANTUM JUMPS" : "QUANTUM JUMP")}${c("ops", nb(p.accepte), p.accepte > 1 ? "CONTRACTS TAKEN" : "CONTRACT TAKEN")}${c("check", nb(p.fait), p.fait > 1 ? "CONTRACTS COMPLETED" : "CONTRACT COMPLETED")}
      ${c("target", nb(p.objectif), p.objectif > 1 ? "OBJECTIVES COMPLETED" : "OBJECTIVE COMPLETE")}${c("layers", nb(p.plan), p.plan > 1 ? "BLUEPRINTS RECEIVED" : "BLUEPRINT RECEIVED")}${c("rocket", nb(p.hangar), p.hangar > 1 ? "HANGARS EARNED" : "HANGAR EARNED")}
      ${c("heart", nb(p.lit), p.lit > 1 ? "MEDICAL BED STAYS" : "MEDICAL BED STAY")}${c("alert", nb(p.brutal), p.brutal > 1 ? "GAME CRASHES" : "GAME CRASH", p.brutal ? "bad" : "")}${c("ship", nb(p.vaisseaux.length), p.vaisseaux.length > 1 ? "SHIPS FLOWN" : "SHIP FLOWN")}</div>
      ${l.length ? `<p class="ss-stock">${icon("history")}<span>Counted by Helm, over ${l.length} session${l.length > 1 ? "s" : ""}: <b class="num">${plus(h.g)} aUEC</b> earned, <b class="num">${km(h.k)}</b>, <b class="num">${h.c}</b> ${h.c > 1 ? "crashes" : "crash"}, <b class="num">${h.m}</b> ${h.m > 1 ? "deaths" : "death"}.</span></p>` : ""}</div>
    <div class="card ss-vols scroll"><div class="bp-sec">AT THE CONTROLS</div>${p.vaisseaux.map((v) => `<div class="ss-v">${icon("ship")}<div><b>${esc(v.nom)}</b><small>${[v.n ? `${v.n} times` : "", v.sauts ? `${v.sauts} jump${v.sauts > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ")}</small></div></div>`).join("") || `<p class="ss-rien">The game hasn't recorded any ship yet.</p>`}<p class="ss-rien">Read from the game logs. They don't record your deaths, and your ships only since 4.6.</p></div></div>`;
}

// at : la session à montrer (sa première image en jeu) ; rien : la dernière. fin : elle vient de se terminer. tout : depuis toujours
export async function ouvre({ at = 0, fin = false, tout = false } = {}) {
  if (ouverte) { ouverte.va(at, fin, tout); return; }
  let l = [], i = 0, tour = 0, finie = fin ? at : 0, large = tout; // finie : la session qui vient de se terminer, avec ce qu'il te reste à faire
  const reste = (s) => { const r = finie && s.started_at === finie ? aFaire() : []; return r.length ? `<p class="ss-reste">${icon("check")}<span>Before you go: <b>${esc(enPhrase(r))}</b></span></p>` : ""; };
  const lit = async () => { l = await H.session.liste(60).catch(() => []); };
  await lit();
  sheet({
    title: fin ? "End of session" : "My sessions", ico: "history", size: "full", cls: "ss-sheet", onClose: () => { ouverte = null; },
    body: (el, close, root) => {
      const montre = async () => {
        const s = l[i], moi = ++tour;
        root.querySelector("h2").textContent = large ? "All time" : finie && s && s.started_at === finie ? "End of session" : "My sessions";
        if (large) {
          const [p, x] = await Promise.all([H.session.toujours().catch(() => null), H.session.liste(5000).catch(() => [])]);
          if (moi !== tour) return;
          el.innerHTML = `<div class="ss-nav"><button class="btn ghost ss-tout" data-tout="0">${icon("back")}<span>BY SESSION</span></button></div>${p && p.ok ? toujours(p, x) : `<div class="empty">${icon("history")}<p>No game log found on this PC.</p></div>`}`;
          return;
        }
        if (!s) { el.innerHTML = `<div class="ss-nav"><button class="btn ghost ss-tout" data-tout="1">${icon("gauge")}<span>ALL TIME</span></button></div><div class="empty">${icon("history")}<p>No sessions yet. They are recorded while you play, and appear here when you close Star Citizen.</p></div>`; return; }
        const vols = await H.session.vols(s.started_at, s.ended_at).catch(() => []);
        if (moi !== tour) return;
        el.innerHTML = `<div class="ss-nav"><button class="btn ghost" data-pas="1" aria-label="Previous session"${i >= l.length - 1 ? " disabled" : ""}>${icon("back")}</button><div><b>${jour(s.started_at)}</b><small class="num">from ${heure(s.started_at)} to ${heure(s.ended_at)}</small></div><button class="btn ghost" data-pas="-1" aria-label="Next session"${i <= 0 ? " disabled" : ""}>${icon("chevron")}</button><button class="btn ghost ss-tout" data-tout="1">${icon("gauge")}<span>ALL TIME</span></button></div>
          ${reste(s)}<div class="ss-corps">${argent(s)}${chiffres(s)}${vaisseaux(s, vols)}</div>`;
      };
      onTap(el, "[data-pas]", (b) => { i = Math.max(0, Math.min(l.length - 1, i + Number(b.dataset.pas))); montre(); });
      onTap(el, "[data-tout]", (b) => { large = b.dataset.tout === "1"; montre(); });
      const place = (a) => { i = Math.max(0, a ? l.findIndex((s) => s.started_at === a) : 0); };
      ouverte = { va: async (a, f, t) => { await lit(); place(a); finie = f ? a : 0; large = !!t; montre(); } };
      place(at); montre();
    },
  });
}

// Le bouton de la barre du haut : jeu fermé, et au moins une session gardée
export function suis(el) {
  let hors = null;
  const voit = async (force) => {
    const h = store.status.state !== "connected";
    if (h === hors && force !== true) return;
    hors = h;
    el.hidden = !h || !(await H.session.liste(1).catch(() => [])).length || store.status.state === "connected";
  };
  bus.on("status", voit);
  bus.on("session-finie", (s) => { voit(true); bus.emit("go", { id: "bord", manual: true }); ouvre({ at: s.started_at, fin: true }); });
  bus.on("revoir-session", (o) => ouvre({ tout: !!(o && o.toujours) }));
  voit();
}
