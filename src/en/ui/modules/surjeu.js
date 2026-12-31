// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Réglages › Star Citizen › Par-dessus le jeu : où les notifications s'affichent sur l'écran du jeu, leur transparence, et lesquelles
// (core/hud.js les envoie, services/hud.js tient la fenêtre).
import { choose } from "../core/ui.js";
import { S, setSetting } from "../core/store.js";
import { exemple, essaiApproche, essaiCap, exclusif } from "../core/hud.js";
import { essaiOeil } from "../core/hud-oeil.js";
import { PLAFOND } from "../core/approche.js";
import { row, btn } from "./liaisons.js";

const H = window.helm;
const AIMANT = 0.05; // près d'un bord ou du milieu, le bloc s'y colle
const blocs = { notes: null, vol: null, cap: null, oeil: null }; // taille de chaque bloc, en part de l'écran du jeu

export async function corps(val, sw, rng, seg) {
  const on = S("hud.on") === true, vol = S("hud.approche") === true, cap = S("hud.cap", true) !== false, oeil = S("hud.oeil") === true, un = on || vol || cap || oeil, ds = un ? await H.app.displays() : [], e = on ? await H.hud.etat() : null, ev = vol ? await H.hud.volEtat() : null, ec = cap ? await H.hud.capEtat() : null, eo = oeil ? await H.hud.oeilEtat() : null, cur = S("hud.ecran", ""), d = ds.find((x) => String(x.id) === String(cur));
  if (e) blocs.notes = mesure(e);
  if (ev) blocs.vol = mesure(ev);
  if (ec) blocs.cap = mesure(ec);
  if (eo) blocs.oeil = mesure(eo);
  return `<h2>Over the game</h2>
    ${row("Notifications on the game screen", "Iris, the alerts and Helm's notifications appear on your game screen, then fade away. Nothing stays on display, and the mouse goes right through.", sw("hud.on"), "st")}
    ${!un ? "" : row(exclusif() ? "Star Citizen is in exclusive fullscreen" : "Set the game to “Borderless”", exclusif() ? "Nothing can be shown on top of it. In the game: Options, Graphics, “Borderless”." : "In exclusive fullscreen, nothing can be shown on top.", exclusif() ? `<span class="pill warn">TO CHANGE</span>` : "", "st")}
    ${!on ? "" : `<div class="hud-regle"><div class="hud-carte notes" style="aspect-ratio:${e.ecran.w} / ${e.ecran.h}"><span>GAME SCREEN</span><div class="hud-bloc"><i></i><i></i><i></i></div></div>
      <div class="hud-dit"><b>Where they appear</b><small>Drag the block with your finger. An example follows on the game screen.</small>${btn("hudExemple", "See an example", "eye")}</div></div>
    ${row("Size", "", seg("hud.taille"))}
    <h3 class="set-sub" data-open="1">What's shown</h3>
    ${oeil ? "" : row("What Iris says", "Her lines, and the stations' answers. To answer her: your voice, or the Helm screen.", sw("hud.iris", 1))}
    ${row("Alerts", "Helm's alert banner: your PC, and Iris's alerts when she's off.", sw("hud.alertes", 1))}
    ${row("Helm's notifications", "Refinery ready, arrival, takeoff… The game's own aren't included: it already shows them.", sw("hud.notes", 1))}`}
    ${row("Iris's eye", "Her eye alone, set on your game screen. It lives with her: her voice, her mood, her gaze. By voice: “Iris, head-up”, then “Iris, hide the head-up”.", sw("hud.oeil"), "st")}
    ${!oeil ? "" : `<div class="hud-regle"><div class="hud-carte oeil" style="aspect-ratio:${eo.ecran.w} / ${eo.ecran.h}"><span>GAME SCREEN</span>${nPlaces().map((n) => `<div class="hud-bloc oeil"><em style="width:${(eo.bloc.oeil / eo.bloc.w) * 100}%">${nPlaces().length > 1 ? n : ""}</em>${S("hud.oeilTexte", true) !== false ? "<i></i><i></i>" : ""}</div>`).join("")}</div>
      <div class="hud-dit"><b>Where it shows</b><small>${nPlaces().length > 1 ? "Drag each eye with your finger. When things are calm, she moves from one to the next on her own." : "Drag the block with your finger. An example follows on the game screen."}</small>${btn("oeilExemple", "See an example", "eye")}</div></div>
    ${row("Her spots", "With two or three, she moves from one to the next on her own when things are calm. Never while she's talking, nor in the middle of danger.", seg("hud.oeilPlaces"))}
    ${row("Eye size", "", seg("hud.oeilTaille"))}
    ${row("When it appears", "", seg("hud.oeilQuand"))}
    ${row("Her subtitles under the eye", "What she says, and what the stations answer, shows underneath. Off, the eye stays on its own. The ones in her bubble, inside Helm, have their own setting.", sw("hud.oeilTexte", 1))}`}
    ${row("Approach on the HUD", `Approach speed, distance to the ground and altimeter on your game screen, no frame, gear down, below ${PLAFOND} m.`, sw("hud.approche"), "st")}
    ${!vol ? "" : `<div class="hud-regle"><div class="hud-carte vol" style="aspect-ratio:${ev.ecran.w} / ${ev.ecran.h}"><span>GAME SCREEN</span>${CROQUIS}</div>
      <div class="hud-dit"><b>Where it appears</b><small>Drag the block with your finger. A sample descent follows on the game screen.</small>${btn("volExemple", "See an example", "eye")}</div></div>
    ${row("Approach size", "", seg("hud.approcheTaille"))}`}
    ${row("Heading to a marker", "MAP, a marker, GO: at the controls, the arrow, the bearing and the distance appear on your game screen, as long as you're on the same planet.", sw("hud.cap", 1), "st")}
    ${!cap ? "" : `<div class="hud-regle"><div class="hud-carte cap" style="aspect-ratio:${ec.ecran.w} / ${ec.ecran.h}"><span>GAME SCREEN</span>${CROQUIS_CAP}</div>
      <div class="hud-dit"><b>Where it appears</b><small>Drag the block with your finger. An example follows on the game screen.</small>${btn("capExemple", "See an example", "eye")}</div></div>
    ${row("Heading size", "", seg("hud.capTaille"))}`}
    ${row("Read /showlocation automatically", "When you type /showlocation yourself in chat, Helm reads the position the game copies. It keeps nothing else of what you copy.", sw("carte.lire", 1), "st")}
    ${!un ? "" : `${row("Transparency (%)", "", rng("hud.transparence", 0, 80, Math.round(S("hud.transparence", 0.15) * 100), 100))}
    ${ds.length > 1 ? row("Game screen", "Automatic: the main Windows screen.", val("hudEcran", d ? `${d.label} (${d.w}×${d.h})` : "Automatic")) : ""}`}`;
}

// Ce que la miniature déplace : le bloc des notifications, ou l'approche
const NOTES = { cle: "hud.pos", x: 1, y: 0.5, suit: (p) => H.hud.suit(p), exemple };
const VOL = { cle: "hud.approchePos", x: 0.5, y: 0.5, suit: (p) => H.hud.volSuit(p), exemple: essaiApproche };
const CAP = { cle: "hud.capPos", x: 0.5, y: 0.06, suit: (p) => H.hud.capSuit(p), exemple: essaiCap };
const nPlaces = () => [1, 2, 3].slice(0, Number(S("hud.oeilPlaces", "1")) || 1);
const OEIL = [["hud.oeilPos", 0, 0.5], ["hud.oeilPos2", 1, 0.5], ["hud.oeilPos3", 0.5, 0]].map(([cle, x, y], i) => ({ cle, x, y, suit: (p) => H.hud.oeilSuit(p), exemple: () => essaiOeil(6000, i + 1) }));
const pos = (q) => { const p = S(q.cle) || {}; return { x: p.x ?? q.x, y: p.y ?? q.y }; };
const mesure = (e) => ({ w: e.bloc.w / e.ecran.w, h: e.bloc.h / e.ecran.h, m: [e.bloc.m / e.ecran.w, e.bloc.m / e.ecran.h] });
function dessine(carte, p, bloc, el = carte.querySelector(".hud-bloc")) {
  const b = el.style, [mx, my] = bloc.m;
  b.width = bloc.w * 100 + "%"; b.height = bloc.h * 100 + "%";
  b.left = (mx + p.x * (1 - bloc.w - 2 * mx)) * 100 + "%"; b.top = (my + p.y * (1 - bloc.h - 2 * my)) * 100 + "%";
  carte.dataset.cote = p.x < 0.34 ? "gauche" : p.x > 0.66 ? "droite" : "milieu";
  carte.dataset.haut = p.y > 0.5 ? "bas" : "haut";
}
// La miniature : le bloc va sous le doigt, la vraie fenêtre suit, et la place est gardée quand on lève le doigt
// Plusieurs blocs dans la même miniature (l'œil et ses places) : le doigt prend le plus proche
function glisse(carte, l, bloc) {
  const els = [...carte.querySelectorAll(".hud-bloc")], qs = [l].flat().slice(0, els.length);
  qs.forEach((x, i) => dessine(carte, pos(x), bloc, els[i]));
  let doigt = null, p = null, vu = 0, q = qs[0], el = els[0];
  const prend = (e) => { const d = els.map((x) => { const r = x.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }), i = d.indexOf(Math.min(...d)); q = qs[i]; el = els[i]; };
  const colle = (v) => { for (const a of [0, 0.5, 1]) if (Math.abs(v - a) < AIMANT) return a; return Math.max(0, Math.min(1, v)); };
  const suit = (e) => {
    const r = carte.getBoundingClientRect(), [mx, my] = bloc.m;
    p = { x: colle(((e.clientX - r.left) / r.width - mx - bloc.w / 2) / (1 - bloc.w - 2 * mx)), y: colle(((e.clientY - r.top) / r.height - my - bloc.h / 2) / (1 - bloc.h - 2 * my)) };
    dessine(carte, p, bloc, el);
    if (performance.now() - vu > 40) { vu = performance.now(); q.suit(p); }
  };
  carte.addEventListener("pointerdown", (e) => { if (doigt != null || e.button > 0) return; doigt = e.pointerId; carte.setPointerCapture(doigt); carte.classList.add("tient"); prend(e); q.exemple(); suit(e); });
  carte.addEventListener("pointermove", (e) => { if (e.pointerId === doigt) suit(e); });
  const leve = async (e, garde) => {
    if (e.pointerId !== doigt) return;
    doigt = null; carte.classList.remove("tient");
    if (garde) { await setSetting(q.cle, p); q.exemple(); } else { dessine(carte, pos(q), bloc, el); q.suit(pos(q)); }
  };
  carte.addEventListener("pointerup", (e) => leve(e, true));
  carte.addEventListener("pointercancel", (e) => leve(e, false));
}
export function branche(panel) {
  const n = panel.querySelector(".hud-carte.notes"), v = panel.querySelector(".hud-carte.vol"), c = panel.querySelector(".hud-carte.cap"), o = panel.querySelector(".hud-carte.oeil");
  if (n) glisse(n, NOTES, blocs.notes);
  if (v) glisse(v, VOL, blocs.vol);
  if (c) glisse(c, CAP, blocs.cap);
  if (o) glisse(o, OEIL, blocs.oeil);
}
const CROQUIS = `<div class="hud-bloc vol"><svg viewBox="110 60 420 240"><path d="M168 82V278M168 100h-14M168 140h-14M168 180h-14M168 220h-14M168 260h-14M472 82V278M472 100h14M472 140h14M472 180h14M472 220h14M472 260h14"/><text x="190" y="196">12</text><text x="450" y="196" text-anchor="end">24</text></svg></div>`;

const CROQUIS_CAP = `<div class="hud-bloc vol"><svg viewBox="0 0 340 135"><path d="M20 46H320M60 46v-20M115 46v-12M170 46v-20M225 46v-12M280 46v-20"/><path d="M96 74l14 34l-14 -8l-14 8z"/><text x="130" y="112">12</text></svg></div>`;

export const ACTES_HUD = {
  hudExemple() { exemple(); },
  volExemple() { essaiApproche(); },
  capExemple() { essaiCap(); },
  oeilExemple() { essaiOeil(); },
  async hudEcran() {
    const v = await choose({ title: "Game screen", ico: "app", value: S("hud.ecran", "") || "auto", items: [{ id: "auto", label: "Automatic", sub: "The main Windows screen", icon: "app" }, ...(await H.app.displays()).map((d) => ({ id: String(d.id), label: d.label, sub: `${d.w}×${d.h}${d.primary ? " · main" : ""}${d.current ? " · Helm's screen" : ""}`, icon: "app" }))] });
    if (v) { await setSetting("hud.ecran", v === "auto" ? "" : v); setTimeout(() => { exemple(); essaiApproche(); essaiCap(); essaiOeil(); }, 100); }
  },
};
