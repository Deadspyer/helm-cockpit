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
const heure = (at) => new Date(at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const jour = (at) => { const d = new Date(at), h = new Date(); const hier = new Date(h); hier.setDate(h.getDate() - 1); return d.toDateString() === h.toDateString() ? "Aujourd'hui" : d.toDateString() === hier.toDateString() ? "Hier" : d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase()); };
const km = (x) => (x >= 1e6 ? (x / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " M km" : nb(x) + " km");

function argent(s) {
  if (s.uec0 == null) return `<div class="card ss-uec"><span class="label">SOLDE</span><p class="ss-rien">Le jeu n'a pas donné ton solde pendant cette session.</p></div>`;
  const d = s.uec1 - s.uec0, l = (s.courbe || []).map((p) => p[1]), bas = Math.min(...l), haut = Math.max(...l);
  // La courbe suit le temps : un point par pas régulier, avec le dernier solde connu
  const t = s.courbe || [], fin = t.length ? t[t.length - 1][0] : 0, pts = fin ? Array.from({ length: 80 }, (_, i) => { const x = (i / 79) * fin; let v = t[0][1]; for (const p of t) { if (p[0] > x) break; v = p[1]; } return v; }) : [];
  return `<div class="card ss-uec ${d > 0 ? "ok" : d < 0 ? "bad" : ""}"><span class="label">BILAN DE LA SESSION</span>
    <div class="ss-bilan"><b class="num">${plus(d)}</b><small>aUEC</small></div>
    <div class="ss-de"><div><span class="label">AU DÉBUT</span><b class="num">${nb(s.uec0)}</b></div>${icon("chevron")}<div><span class="label">À LA FIN</span><b class="num">${nb(s.uec1)}</b></div></div>
    <div class="ss-courbe">${pts.length && haut > bas ? spark(pts, { min: bas - (haut - bas) * 0.08, max: haut + (haut - bas) * 0.08, cls: d < 0 ? "warm" : "green" }) : ""}</div>
    <div class="ss-gd"><div><span class="label">GAGNÉ</span><b class="num ok">${plus(s.gagne || 0)}</b></div><div><span class="label">DÉPENSÉ</span><b class="num${s.depense ? " bad" : ""}">${plus(-(s.depense || 0))}</b></div></div></div>`;
}
function chiffres(s) {
  const c = (ico, n, t, cls = "") => `<div class="ss-c ${cls}">${icon(ico)}<b class="num">${n}</b><span class="label">${t}</span></div>`;
  const act = Object.entries(s.act || {}).filter(([, x]) => x >= 60).sort((a, b) => b[1] - a[1]), tot = act.reduce((a, [, x]) => a + x, 0);
  const scu = Object.entries(s.stock || {}).sort((a, b) => b[1] - a[1]);
  return `<div class="card ss-chiffres"><div class="ss-grille">
      ${c("gauge", heures(s.jeu || 0), "EN JEU")}${c("ship", heures(s.vol || 0), "EN VOL")}${c("rocket", s.vols || 0, s.vols > 1 ? "VOLS" : "VOL")}
      ${c("starmap", km(s.km || 0), "PARCOURUS")}${c("quantum", s.sauts || 0, s.sauts > 1 ? "SAUTS QUANTIQUES" : "SAUT QUANTIQUE")}${c("check", s.objectifs || 0, s.objectifs > 1 ? "OBJECTIFS REMPLIS" : "OBJECTIF REMPLI")}
      ${c("alert", s.crashs || 0, s.crashs > 1 ? "CRASHS" : "CRASH", s.crashs ? "bad" : "")}${c("heart", s.morts || 0, s.morts > 1 ? "MORTS" : "MORT", s.morts ? "bad" : "")}${c("shields", s.impacts || 0, s.impacts > 1 ? "IMPACTS REÇUS" : "IMPACT REÇU")}</div>
    ${act.length ? `<div class="ss-act"><span class="label">CE QUE TU AS FAIT EN VOL</span><div class="ss-barre">${act.map(([k, x]) => `<i class="a-${{ minage: "min", combat: "com", scan: "sca", "récupération": "rec" }[k] || "aut"}" style="flex:${x / tot}"></i>`).join("")}</div><p>${act.map(([k, x]) => `<span class="a-${{ minage: "min", combat: "com", scan: "sca", "récupération": "rec" }[k] || "aut"}">${esc({ minage: "minage", "récupération": "salvage" }[k] || k)} <b class="num">${heures(x)}</b></span>`).join("")}</p></div>` : ""}
    ${scu.length ? `<p class="ss-stock">${icon("crate")}<span>Entré en stock : ${scu.slice(0, 5).map(([n, x]) => `${esc(n)} <b class="num">${(Math.round(x * 100) / 100).toLocaleString("fr-FR")} SCU</b>`).join(", ")}${scu.length > 5 ? "…" : ""}</span></p>` : ""}</div>`;
}
function vaisseaux(s, vols) {
  const l = Object.entries(s.ships || {}).sort((a, b) => b[1].s - a[1].s || b[1].gagne - a[1].gagne);
  return `<div class="card ss-vols scroll">${l.length ? `<div class="bp-sec">TES VAISSEAUX</div>${l.map(([n, o]) => `<div class="ss-v">${icon("ship")}<div><b>${esc(n)}</b><small>${[o.vols ? `${heures(o.s)} en ${o.vols} vol${o.vols > 1 ? "s" : ""}` : "", o.crashs ? `${o.crashs} ${o.crashs > 1 ? "crashs" : "crash"}` : ""].filter(Boolean).join(", ") || "sans décoller"}</small></div>${o.gagne ? `<span class="num ok">${plus(o.gagne)}</span>` : ""}</div>`).join("")}` : ""}
    <div class="bp-sec">TES VOLS</div>${vols.length ? vols.map((v) => `<div class="ss-l${v.data.end === "crash" ? " bad" : ""}"><b class="num">${heure(v.started_at)}</b><div><span>${esc(v.from_place || "En vol")} ${icon("chevron")} ${v.data.end === "crash" ? "crash" : esc(v.to_place || "jeu fermé en vol")}</span><small>${[v.ship ? esc(v.ship) : "", heures(v.duration_s)].filter(Boolean).join(" · ")}</small></div></div>`).join("") : `<p class="ss-rien">Aucun vol pendant cette session.</p>`}</div>`;
}

// Depuis toujours : les journaux que le jeu garde (services/parcours.js), et ce que Helm a compté lui-même session après session
function toujours(p, l) {
  const c = (ico, n, t, cls = "") => `<div class="ss-c ${cls}">${icon(ico)}<b class="num">${n}</b><span class="label">${t}</span></div>`, haut = Math.max(1, ...p.versions.map((x) => x.s));
  const h = l.reduce((o, x) => ({ g: o.g + (x.gagne || 0), m: o.m + (x.morts || 0), k: o.k + (x.km || 0), c: o.c + (x.crashs || 0) }), { g: 0, m: 0, k: 0, c: 0 });
  return `<div class="ss-corps"><div class="card ss-uec"><span class="label">STAR CITIZEN OUVERT</span><div class="ss-bilan"><b class="num">${nb(p.s / 3600)}</b><small>heures</small></div>
      <p class="ss-rien">${p.n} lancement${p.n > 1 ? "s" : ""} depuis le ${new Date(p.depuis).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}. Le plus long : ${heures(p.long)}.</p>
      <div class="ss-versions scroll">${p.versions.map((x) => `<div><b class="num">${esc(x.v)}</b><i><u style="width:${((x.s / haut) * 100).toFixed(1)}%"></u></i><span class="num">${heures(x.s)}</span></div>`).join("")}</div></div>
    <div class="card ss-chiffres"><div class="ss-grille">
      ${c("quantum", nb(p.sauts), p.sauts > 1 ? "SAUTS QUANTIQUES" : "SAUT QUANTIQUE")}${c("ops", nb(p.accepte), p.accepte > 1 ? "CONTRATS PRIS" : "CONTRAT PRIS")}${c("check", nb(p.fait), p.fait > 1 ? "CONTRATS RÉUSSIS" : "CONTRAT RÉUSSI")}
      ${c("target", nb(p.objectif), p.objectif > 1 ? "OBJECTIFS REMPLIS" : "OBJECTIF REMPLI")}${c("layers", nb(p.plan), p.plan > 1 ? "BLUEPRINTS REÇUS" : "BLUEPRINT REÇU")}${c("rocket", nb(p.hangar), p.hangar > 1 ? "HANGARS OBTENUS" : "HANGAR OBTENU")}
      ${c("heart", nb(p.lit), p.lit > 1 ? "PASSAGES AU LIT MÉDICAL" : "PASSAGE AU LIT MÉDICAL")}${c("alert", nb(p.brutal), p.brutal > 1 ? "ARRÊTS BRUTAUX DU JEU" : "ARRÊT BRUTAL DU JEU", p.brutal ? "bad" : "")}${c("ship", nb(p.vaisseaux.length), p.vaisseaux.length > 1 ? "VAISSEAUX PILOTÉS" : "VAISSEAU PILOTÉ")}</div>
      ${l.length ? `<p class="ss-stock">${icon("history")}<span>Compté par Helm, en ${l.length} session${l.length > 1 ? "s" : ""} : <b class="num">${plus(h.g)} aUEC</b> gagnés, <b class="num">${km(h.k)}</b>, <b class="num">${h.c}</b> ${h.c > 1 ? "crashs" : "crash"}, <b class="num">${h.m}</b> ${h.m > 1 ? "morts" : "mort"}.</span></p>` : ""}</div>
    <div class="card ss-vols scroll"><div class="bp-sec">AUX COMMANDES</div>${p.vaisseaux.map((v) => `<div class="ss-v">${icon("ship")}<div><b>${esc(v.nom)}</b><small>${[v.n ? `${v.n} fois` : "", v.sauts ? `${v.sauts} saut${v.sauts > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ")}</small></div></div>`).join("") || `<p class="ss-rien">Le jeu n'a encore noté aucun vaisseau.</p>`}<p class="ss-rien">Lu dans les journaux du jeu. Il n'y écrit pas tes morts, et tes vaisseaux seulement depuis la 4.6.</p></div></div>`;
}

// at : la session à montrer (sa première image en jeu) ; rien : la dernière. fin : elle vient de se terminer. tout : depuis toujours
export async function ouvre({ at = 0, fin = false, tout = false } = {}) {
  if (ouverte) { ouverte.va(at, fin, tout); return; }
  let l = [], i = 0, tour = 0, finie = fin ? at : 0, large = tout; // finie : la session qui vient de se terminer, avec ce qu'il te reste à faire
  const reste = (s) => { const r = finie && s.started_at === finie ? aFaire() : []; return r.length ? `<p class="ss-reste">${icon("check")}<span>Avant de partir : <b>${esc(enPhrase(r))}</b></span></p>` : ""; };
  const lit = async () => { l = await H.session.liste(60).catch(() => []); };
  await lit();
  sheet({
    title: fin ? "Fin de session" : "Mes sessions", ico: "history", size: "full", cls: "ss-sheet", onClose: () => { ouverte = null; },
    body: (el, close, root) => {
      const montre = async () => {
        const s = l[i], moi = ++tour;
        root.querySelector("h2").textContent = large ? "Depuis toujours" : finie && s && s.started_at === finie ? "Fin de session" : "Mes sessions";
        if (large) {
          const [p, x] = await Promise.all([H.session.toujours().catch(() => null), H.session.liste(5000).catch(() => [])]);
          if (moi !== tour) return;
          el.innerHTML = `<div class="ss-nav"><button class="btn ghost ss-tout" data-tout="0">${icon("back")}<span>PAR SESSION</span></button></div>${p && p.ok ? toujours(p, x) : `<div class="empty">${icon("history")}<p>Aucun journal du jeu trouvé sur ce PC.</p></div>`}`;
          return;
        }
        if (!s) { el.innerHTML = `<div class="ss-nav"><button class="btn ghost ss-tout" data-tout="1">${icon("gauge")}<span>DEPUIS TOUJOURS</span></button></div><div class="empty">${icon("history")}<p>Aucune session pour l'instant. Elle s'enregistre pendant que tu joues, et s'affiche ici quand tu fermes Star Citizen.</p></div>`; return; }
        const vols = await H.session.vols(s.started_at, s.ended_at).catch(() => []);
        if (moi !== tour) return;
        el.innerHTML = `<div class="ss-nav"><button class="btn ghost" data-pas="1" aria-label="Session d'avant"${i >= l.length - 1 ? " disabled" : ""}>${icon("back")}</button><div><b>${jour(s.started_at)}</b><small class="num">de ${heure(s.started_at)} à ${heure(s.ended_at)}</small></div><button class="btn ghost" data-pas="-1" aria-label="Session d'après"${i <= 0 ? " disabled" : ""}>${icon("chevron")}</button><button class="btn ghost ss-tout" data-tout="1">${icon("gauge")}<span>DEPUIS TOUJOURS</span></button></div>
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
