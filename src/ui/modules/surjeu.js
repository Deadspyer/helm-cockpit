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
  return `<h2>Par-dessus le jeu</h2>
    ${row("Notifications sur l'écran du jeu", "Iris, les alertes et les notifications de Helm apparaissent sur ton écran de jeu, puis s'effacent. Rien ne reste affiché, et la souris passe au travers.", sw("hud.on"), "st")}
    ${!un ? "" : row(exclusif() ? "Star Citizen est en plein écran exclusif" : "Règle le jeu en « Fenêtré sans bordure »", exclusif() ? "Rien ne peut s'afficher par-dessus. Dans le jeu : Options, Graphismes, « Fenêtré sans bordure »." : "En plein écran exclusif, rien ne peut s'afficher par-dessus.", exclusif() ? `<span class="pill warn">À CHANGER</span>` : "", "st")}
    ${!on ? "" : `<div class="hud-regle"><div class="hud-carte notes" style="aspect-ratio:${e.ecran.w} / ${e.ecran.h}"><span>ÉCRAN DU JEU</span><div class="hud-bloc"><i></i><i></i><i></i></div></div>
      <div class="hud-dit"><b>Où ça s'affiche</b><small>Glisse le bloc avec le doigt. Un exemple suit sur l'écran du jeu.</small>${btn("hudExemple", "Voir un exemple", "eye")}</div></div>
    ${row("Taille", "", seg("hud.taille"))}
    <h3 class="set-sub" data-open="1">Ce qui s'affiche</h3>
    ${oeil ? "" : row("Ce que dit Iris", "Ses phrases, et les réponses des stations. Pour lui répondre : la voix, ou l'écran de Helm.", sw("hud.iris", 1))}
    ${row("Les alertes", "Le bandeau d'alerte de Helm : ton PC, et celles d'Iris quand elle est coupée.", sw("hud.alertes", 1))}
    ${row("Les notifications de Helm", "Raffinerie prête, arrivée, décollage… Celles du jeu n'y sont pas : il les montre déjà.", sw("hud.notes", 1))}`}
    ${row("L'œil d'Iris", "Son œil seul, posé sur ton écran de jeu. Il vit avec elle : sa voix, son humeur, son regard. À la voix : « Iris, tête haute », puis « Iris, quitte la tête haute ».", sw("hud.oeil"), "st")}
    ${!oeil ? "" : `<div class="hud-regle"><div class="hud-carte oeil" style="aspect-ratio:${eo.ecran.w} / ${eo.ecran.h}"><span>ÉCRAN DU JEU</span>${nPlaces().map((n) => `<div class="hud-bloc oeil"><em style="width:${(eo.bloc.oeil / eo.bloc.w) * 100}%">${nPlaces().length > 1 ? n : ""}</em>${S("hud.oeilTexte", true) !== false ? "<i></i><i></i>" : ""}</div>`).join("")}</div>
      <div class="hud-dit"><b>Où il s'affiche</b><small>${nPlaces().length > 1 ? "Glisse chaque œil avec le doigt. Au calme, elle passe de l'un à l'autre toute seule." : "Glisse le bloc avec le doigt. Un exemple suit sur l'écran du jeu."}</small>${btn("oeilExemple", "Voir un exemple", "eye")}</div></div>
    ${row("Ses places", "Avec deux ou trois, elle passe de l'une à l'autre toute seule, au calme. Jamais quand elle parle, ni en plein danger.", seg("hud.oeilPlaces"))}
    ${row("Taille de l'œil", "", seg("hud.oeilTaille"))}
    ${row("Quand il s'affiche", "", seg("hud.oeilQuand"))}
    ${row("Ses sous-titres sous l'œil", "Ce qu'elle dit, et ce que répondent les stations, s'écrit dessous. Coupés, l'œil reste seul. Ceux de sa bulle, dans Helm, ont leur propre réglage.", sw("hud.oeilTexte", 1))}`}
    ${row("Approche en tête haute", `Vitesse d'approche, distance au sol et altimètre sur ton écran de jeu, sans cadre, train sorti, sous ${PLAFOND} m.`, sw("hud.approche"), "st")}
    ${!vol ? "" : `<div class="hud-regle"><div class="hud-carte vol" style="aspect-ratio:${ev.ecran.w} / ${ev.ecran.h}"><span>ÉCRAN DU JEU</span>${CROQUIS}</div>
      <div class="hud-dit"><b>Où elle s'affiche</b><small>Glisse le bloc avec le doigt. Une descente d'exemple suit sur l'écran du jeu.</small>${btn("volExemple", "Voir un exemple", "eye")}</div></div>
    ${row("Taille de l'approche", "", seg("hud.approcheTaille"))}`}
    ${row("Cap vers un repère", "CARTE, un repère, ALLER : aux commandes, la flèche, l'azimut et la distance s'affichent sur ton écran de jeu, tant que tu es sur la même planète.", sw("hud.cap", 1), "st")}
    ${!cap ? "" : `<div class="hud-regle"><div class="hud-carte cap" style="aspect-ratio:${ec.ecran.w} / ${ec.ecran.h}"><span>ÉCRAN DU JEU</span>${CROQUIS_CAP}</div>
      <div class="hud-dit"><b>Où il s'affiche</b><small>Glisse le bloc avec le doigt. Un exemple suit sur l'écran du jeu.</small>${btn("capExemple", "Voir un exemple", "eye")}</div></div>
    ${row("Taille du cap", "", seg("hud.capTaille"))}`}
    ${row("Lire /showlocation tout seul", "Quand tu tapes /showlocation toi-même dans le chat, Helm lit la position que le jeu copie. Il ne garde rien d'autre de ce que tu copies.", sw("carte.lire", 1), "st")}
    ${!un ? "" : `${row("Transparence (%)", "", rng("hud.transparence", 0, 80, Math.round(S("hud.transparence", 0.15) * 100), 100))}
    ${ds.length > 1 ? row("Écran du jeu", "Automatique : l'écran principal de Windows.", val("hudEcran", d ? `${d.label} (${d.w}×${d.h})` : "Automatique")) : ""}`}`;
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
    const v = await choose({ title: "Écran du jeu", ico: "app", value: S("hud.ecran", "") || "auto", items: [{ id: "auto", label: "Automatique", sub: "L'écran principal de Windows", icon: "app" }, ...(await H.app.displays()).map((d) => ({ id: String(d.id), label: d.label, sub: `${d.w}×${d.h}${d.primary ? " · principal" : ""}${d.current ? " · celui de Helm" : ""}`, icon: "app" }))] });
    if (v) { await setSetting("hud.ecran", v === "auto" ? "" : v); setTimeout(() => { exemple(); essaiApproche(); essaiCap(); essaiOeil(); }, 100); }
  },
};
