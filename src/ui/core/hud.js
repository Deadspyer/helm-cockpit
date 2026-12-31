// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que Helm affiche, repris par-dessus le jeu (services/hud.js dessine la fenêtre) : la bulle d'Iris, le bandeau
// d'alerte et les notifications de Helm. Celles du jeu lui-même n'y vont pas : il les montre déjà.
// Affichage seul, jeu lancé seulement, et rien en plein écran exclusif : une fenêtre par-dessus l'en ferait sortir.
import { bus, WEB } from "./util.js";
import { store, S } from "./store.js";
import { accent } from "./theme.js";
import { calcule, PLAFOND } from "./approche.js";
import { veh } from "../data/decks.js";
import { guide, trajet, surAstre, cap, versEspace, ditCiel, auxCommandes, aRelire, motPing, pingVu } from "./position.js";
import { EN_FACE } from "./ruban.js";
import * as OEIL from "./hud-oeil.js";
import { vignette } from "./iris-oeil.js";
const H = window.helm.hud;
export const exclusif = () => !!(store.perf && store.perf.exclusive);
const va = (quoi) => !WEB && S("hud.on") === true && S("hud." + quoi, true) !== false && !!store.gameUp && !exclusif();

// Une phrase d'Iris, ou d'une station : son nom, son image (demandée seulement si on l'affiche), et les réponses qu'elle attend.
// Son œil est affiché par-dessus le jeu : la phrase s'écrit dessous, pas dans une carte en plus
export function iris(m) { if (OEIL.allume()) return OEIL.phraseDite(m); if (va("iris")) H.montre({ type: "iris", ...m, img: m.img() }); }
export function alerte(b) { if (va("alertes")) H.montre({ type: "alerte", lv: b.lv, ico: b.ico, titre: b.titre, texte: b.detail, ms: (b.sec || 6) * 1000 }); }
export function retire(type) { if (type === "iris") OEIL.efface(); if (!WEB && S("hud.on") === true) H.retire(type); }

// ------------------------------------------------------------------ l'approche en tête haute (COCKPIT › APPROCHE › TÊTE HAUTE)
// Elle ne s'affiche que près du sol : aux commandes, train sorti, sous PLAFOND. Posé, elle s'efface après quatre secondes.
// Une fois là, elle ne s'en va que 10 % plus haut : sinon elle clignoterait en volant juste à la limite.
let montree = false, vuA = 0, poseA = 0, essaiFin = 0, essaiT = 0;
function cache() { if (montree) { montree = false; H.vol(null); } }
function image(f) {
  const t = performance.now();
  if (essaiT || t - vuA < 90) return;
  vuA = t;
  const v = f && veh(f), st = f && f.actor && f.actor.state, game = f && f.game;
  if (S("hud.approche") !== true || !store.gameUp || exclusif() || !v || !st || !st.operator_mode || (game && game.menu_open)) return cache();
  if (/TRAVELING/.test(String((v.quantum_travel && v.quantum_travel.state) || ""))) return cache();
  const e = calcule(v);
  if (e.alt == null || e.alt > PLAFOND * (montree ? 1.1 : 1)) return cache();
  // Train sorti (ou en mouvement) seulement : rentré, tu voles bas exprès. Et jamais pendant le minage ou le scan
  if ((e.train !== "on" && e.train !== "transit") || /MINING|SCANNING|SALVAGE/.test(st.operator_mode)) return cache();
  if (!e.pose) poseA = 0; else if (!poseA) poseA = montree ? t : 1;
  if (e.pose && t - poseA > 4000) return cache();
  montree = true; H.vol(e);
}
// Un exemple : une descente de six secondes, tout de suite, même sans le jeu
export function essaiApproche(ms = 6000) {
  if (WEB || S("hud.approche") !== true) return;
  essaiFin = performance.now() + ms;
  if (essaiT) return;
  const t0 = performance.now();
  essaiT = setInterval(() => {
    const t = performance.now();
    if (t > essaiFin || S("hud.approche") !== true) { clearInterval(essaiT); essaiT = 0; montree = false; H.vol(null); return; }
    const s = ((t - t0) / 1000) % 6, alt = 46 * (1 - s / 6) ** 1.6, vs = -(46 * 1.6 * (1 - s / 6) ** 0.6) / 6;
    H.vol(calcule({ flight: { state: { is_landed: false, gear: "VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED" }, instruments: { radar_altitude: Math.max(0.2, alt), vertical_speed_indicator: vs, speed: Math.hypot(vs, 1.4), altitude: 1180 + alt } } }));
  }, 100);
}

// ------------------------------------------------------------------ le cap vers un repère (CARTE › ALLER)
// Ruban, flèche, distance et azimut, tant que tu vas quelque part et que tu es sur le même astre. Sans repère suivi, rien ne tourne.
// Aux commandes seulement : à pied, le jeu ne dit pas où tu regardes, l'azimut affiché ne bougeait plus (vu en jeu le 30/12/2026).
let capVu = false, capT = 0, capEssai = 0;
const cacheCap = () => { if (capVu) { capVu = false; H.cap(null); } };
function leCap() {
  const f = store.frame || {}, v = veh(f), g = guide.vers; if (performance.now() < capEssai) return;
  if (!g || (!g.xyz && cap() == null) || S("hud.cap", true) === false || !store.gameUp || exclusif() || (f.game && f.game.menu_open) || /TRAVELING/.test(String((v && v.quantum_travel && v.quantum_travel.state) || ""))) return cacheCap();
  if (g.xyz) return auxCommandes() ? leCapEspace(g) : cacheCap();
  const r = trajet();
  if (!r) { if (!surAstre(g.p)) return cacheCap(); capVu = true; return H.cap({ n: g.n, c: g.c, mot: motPing() }); }
  const d = r.ici; capVu = true;
  H.cap({ cap: r.regarde, vers: r.cap, km: r.km, n: g.n, c: g.c, env: !d.exact || d.km > 0.05, mot: d.exact && r.km < 0.1 ? "Tu y es" : aRelire(r) ? motPing() : "" });
}
// Vers un repère de l'espace, le jeu ne dit pas où pointe le vaisseau : la distance et l'écart de ta route datent de ta dernière position lue.
// Le point au milieu de la cible ne s'allume que si ta route y mène. Sinon : quoi faire, puis vers quoi tourner
function leCapEspace(g) {
  const r = versEspace(g); capVu = true; if (!r) return H.cap({ esp: true, n: g.n, c: g.c, mot: motPing() });
  const face = r.axe != null && r.axe < EN_FACE, ping = pingVu(), fait = r.la || r.saute || r.relire || face;
  H.cap({ esp: true, km: r.m / 1000, axe: r.la ? null : r.axe, n: g.n, c: g.c, env: r.relire, mot: r.la ? "Tu y es" : r.saute ? `Saute vers ${r.saute}` : r.relire ? motPing() : face ? "Dans l'axe" : r.axe != null ? (ping ? "Pas dans l'axe, fais un ping" : "Pas dans l'axe, redemande ta position") : ping ? "Avance tout droit, puis fais un ping" : "Avance tout droit, puis redemande ta position",
    sous: fait ? "" : r.axe != null && r.axe < 90 && r.tourne ? `Corrige vers ${r.tourne}` : ditCiel(r) });
}
// Un exemple : six secondes à tourner vers un repère, tout de suite, même sans le jeu
export function essaiCap(ms = 6000) {
  if (WEB || S("hud.cap", true) === false) return; const deja = performance.now() < capEssai; capEssai = performance.now() + ms; if (deja) return;
  const t0 = performance.now(), t = setInterval(() => {
    const u = performance.now(), s = Math.min(1, ((u - t0) % 6000) / 4500);
    if (u > capEssai || S("hud.cap", true) === false) { clearInterval(t); capEssai = 0; H.cap(null); capVu = false; return; }
    H.cap({ cap: 350 + 52 * (1 - (1 - s) ** 3), vers: 42, km: 12.4 - 0.9 * s, n: "Un repère", c: "#5eead4" });
  }, 100);
}

export function initHud() {
  OEIL.initOeil(exclusif);
  bus.on("frame", image);
  bus.on("guide", (x) => { clearInterval(capT); capT = x && !WEB ? setInterval(leCap, 100) : 0; if (!x) cacheCap(); });
  bus.on("status", (s) => { if (!s || s.state !== "connected") { cache(); cacheCap(); } });
  bus.on("notify", ({ txt, lv, ico, duJeu }) => { if (!duJeu && va("notes")) H.montre({ type: "note", lv, ico, texte: txt, acc: accent() || "", ms: lv === "bad" ? 9000 : 6000 }); });
}

// Réglages : un exemple de ce qui est coché, tout de suite, même sans le jeu
export function exemple() {
  if (S("hud.on") !== true) return;
  const l = [["notes", { type: "note", lv: "ok", ico: "refuel", texte: "Raffinerie : Quantainium est prêt" }], ["alertes", { type: "alerte", lv: "warn", ico: "refuel", titre: "TU AS SOIF", texte: "Hydratation sous 25 %" }],
    ["iris", { type: "iris", titre: S("assistant.name") || "Iris", texte: "Je m'affiche ici, et je m'efface toute seule.", img: S("assistant.bulle", "oeil") === "portrait" ? "images/iris/ok.webp" : vignette() }]];
  for (const [k, m] of l) if (S("hud." + k, true) !== false && !(k === "iris" && OEIL.allume())) H.montre({ acc: k === "notes" ? accent() || "" : "", ...m, ms: 6000 });
}
