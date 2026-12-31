// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Écran CARTE : un système, une planète et ses lunes, puis l'astre de près, avec les lieux du jeu et tes repères. On entre en touchant.
// Les lieux et les sols viennent de services/carte.js. Ta position (core/position.js) : le point exact que donne /showlocation, sinon
// le nom de lieu que le jeu donne à Helm ; sans lieu connu, la carte dit seulement près de quel astre tu es. Un repère de l'espace garde
// sa place exacte (xyz) : il se voit sur la vue du système, et chaque position lue dit à combien il est et si ta route y mène.
// Rien ne tourne quand l'écran est caché ; au repos il ralentit, et encore plus quand le jeu est lancé.
import { icon } from "../core/icons.js";
import { tap, onTap } from "../core/touch.js";
import { bus, esc, mem, norm, plat, setHtml, setText, setHidden, setClass } from "../core/util.js";
import { toast, keyboard, segmented } from "../core/ui.js";
import { store } from "../core/store.js";
import { lieux as chemin } from "../data/decks.js";
import * as K from "../core/carte-calcul.js";
import * as P from "../core/position.js";
import * as M from "../core/mort.js";
import * as CG from "../core/cargo.js";
import * as F from "../core/carte-services.js";
import { regle, globe } from "../core/carte-globe.js";
import { LA, HA, prepare, systeme, lunes } from "../core/carte-schema.js";
import { planete, GX, GY } from "../core/carte-planete.js";
import { cranes, tournee, arrets } from "../core/carte-marques.js";
import { puce } from "../core/carte-icones.js";
import { ruban, EN_FACE } from "../core/ruban.js";
import { fenetre, copie, supprime } from "./repere.js";

const C = window.helm.carte;
let root = null, visible = false, pret = false, C2 = [], peint = null;
let astres = {}, SYS = new Map(), LIEUX = [], REP = [], MORTS = [], FAM = new Map(), etat = {}; // FAM : astre → { s: système, p: sa planète, sous }
let ARR = [], arrCle = null, tourVue = mem.get("carte.tournee", true); // les arrêts qui restent à ta tournée de CARGO, et si la carte les montre
let sId = "stanton", niv = 0, pl = "", astre = "", vu = null, onglet = mem.get("carte.onglet", "lieux"), cherche = "", nuit = mem.get("carte.nuit", true), cailloux = mem.get("carte.roches", true), avance = 0;
let pageVue = "", moi = null, moiCle = "", touche = [[], [], []], file = [], minut = 0, fin = 0, vif = 0, anim = 0, repos = 0, avant = 0, horloge = 0, echelle = 1;
const rot = [0, 0], G = { lon: 0, lat: 6, libre: true, nom: "", depuis: 0 };
const q = (s) => root.querySelector(s), sys = () => SYS.get(sId), quand = () => Date.now() + avance * 60e3, cpt = (n, un, des) => `${n} ${n > 1 ? des : un}`;
let trie = false; // les touches des filtres, à la place de la liste
let suivi = "", main = 0; // suivi : l'astre où la carte t'a déjà suivi ; main : jusqu'à quand elle te laisse la main
const garde = () => { main = performance.now() + 60e3; };
const auSol = (x) => x.lat != null && x.dist == null, suivable = (x) => !!x.xyz || auSol(x), reveille = (ms = 2500) => { vif = performance.now() + ms; if (visible && !anim) boucle(); };

// ------------------------------------------------------------------ les données
async function charge() {
  const d = await C.tout();
  astres = P.complete(d.mesures.astres); regle(astres, d.images); etat = d.etat; SYS = new Map(); FAM = new Map();
  for (const s of d.systemes) {
    SYS.set(s.id, prepare(s, astres, d.mesures.ceintures, (d.mesures.paliers || {})[s.id], (d.mesures.vues || {})[s.id]));
    for (const p of s.planetes) { FAM.set(p.n, { s: s.id, p: p.n, sous: (astres[p.n] || {}).k || "Planète" }); for (const m of p.lunes) FAM.set(m.n, { s: s.id, p: p.n, sous: (/^Plan[eè]t/.test((astres[m.n] || {}).k || "") ? "Près de " : "Lune de ") + p.n }); }
  }
  const e = [...SYS.values()];
  LIEUX = [
    ...e.flatMap((s) => s.ceintures.map((x) => ({ n: x.n, s: s.id, g: "Ceinture d'astéroïdes", sous: x.ou, cei: 1 }))),
    ...d.lieux.filter((x) => FAM.has(x.p)).map((x) => ({ ...x, s: FAM.get(x.p).s, c: x.g === "Ville" ? "#ffd27a" : "#e6faff", sta: K.station(x) })),
    ...e.flatMap((s) => s.espace.map((x) => ({ ...x, s: s.id, esp: 1, rare: /ast/.test(x.g) }))),
    ...e.flatMap((s) => s.lagrange.map((x) => ({ ...x, s: s.id, lag: 1, g: "Point de Lagrange", sous: x.st || "Pas de station" }))),
    ...e.flatMap((s) => s.sauts.map((x) => ({ n: x.n + " Gateway", s: s.id, saut: x.vers, g: "Station", sous: "Jump point vers " + x.n, sv: x.sv }))),
  ].map((x, i) => ({ ...x, cle: "l" + i, mots: norm([x.n, x.st, x.lag ? "lagrange " + x.p : "", x.g, x.cei ? "asteroides" : ""].join(" ")) }));
  if (!SYS.has(sId)) sId = SYS.keys().next().value || "";
  pret = SYS.size > 0; await P.amorce(); await reperes(); lesMorts(); arrCle = null; vu = null; suisMoi(true);
}
// Là où tu es mort (core/mort.js) : un point au sol, un astre dont on ne sait pas l'endroit, ou un point de l'espace
function lesMorts() {
  const garde = vu && vu.mort && vu.id; MORTS = M.morts().map((x) => {
    const l = x.p ? null : pose(x.noms), sol = l && l.l && auSol(l.l) ? l.l : null, p = x.p || (l ? l.p : x.de && x.de.a && x.de.a.p) || "", a = p && FAM.has(p) ? { p, l: x.pres || (sol ? sol.n : "") } : l || (x.de && x.de.a); if (!a) return null;
    const pres = x.pres || (l && l.l ? l.l.n : a.x || ""), sous = x.lu ? `ta position ${x.est ? "estimée" : "lue"}` : pres && pres !== p ? "près " + M.de(pres) : "point exact inconnu";
    return { id: x.id, cle: x.id, mort: 1, n: `Mort à ${M.heure(x.at)}`, p: FAM.has(p) ? p : "", lat: sol ? sol.lat : x.lat, lon: sol ? sol.lon : x.lon, alt: x.alt || 0, s: FAM.has(p) ? FAM.get(p).s : a.s || (x.de && x.de.s), a, c: "#ff8a80", sous, mots: norm("mort corps " + p) };
  }).filter((x) => x && SYS.has(x.s)); if (garde) vu = MORTS.find((x) => x.id === garde) || null;
}
// Un nom de lieu → sa place sur la carte : { s, p | x | j, l : le lieu lui-même }
function pose(noms) {
  const l = [].concat(noms), a = place(l); if (!a) return null; const m = plat(l[l.length - 1] || ""), y = LIEUX.find((o) => !o.cei && o.s === a.s && (plat(o.n) === m || (o.st && plat(o.st) === m)));
  return { ...a, l: y || null };
}
// Ta tournée : les arrêts qui restent, dans l'ordre, posés sur la carte
function lesArrets() {
  const T = CG.tour(), cle = T && CG.enCours() ? T.at + "|" + T.fait : ""; if (cle === arrCle) return ARR; arrCle = cle;
  return (ARR = !cle ? [] : T.arrets.slice(T.fait).map((x, i) => { const a = pose(x.ou); return { n: String(CG.numero(T.fait + i)), ou: x.ou, cours: !i, s: a && a.s, l: a && a.l, a: a && { ...a, l: a.l ? a.l.n : "" } }; }));
}
const laTournee = () => (tourVue ? lesArrets().filter((x) => x.s === sId) : []);
async function reperes() {
  const garde = vu && vu.id; REP = (await C.reperes()).filter((r) => FAM.has(r.p)).map((r) => ({ ...r, ...loinDe(r), s: FAM.get(r.p).s, cle: "r" + r.id, mots: norm([r.n, r.p].join(" ")) }));
  if (garde) vu = REP.find((r) => r.id === garde) || null;
  const g = P.guide.vers; if (g && g.id && !g.mort) P.va(REP.find((r) => r.id === g.id) || null);
}
// Un repère de l'espace : d'où y aller, le point de saut le plus proche
const loinDe = (r) => { const q = r.xyz && P.pres(r); if (!q) return {}; const d = K.espaceDit(q.m).join(" "), n = M.de(q.n); return { sous: `À ${d} ${n}`, sousEsp: `Dans l'espace, à ${d} ${n}` }; };
const stationsDe = (n) => LIEUX.filter((x) => x.sta && x.p === n && F.passe(x));
const reperesDe = (f) => { const n = REP.filter(f).length; return n ? cpt(n, "repère", "repères") : ""; };
// Sous un astre : combien de lieux passent les filtres, sinon tes repères. Un point de Lagrange a déjà sa marque
const sousAstre = (f) => { if (!F.actifs()) return reperesDe((x) => !x.xyz && f(x)); const n = LIEUX.filter((x) => x.p && !x.lag && F.passe(x) && f(x)).length; return n ? (n > 1 ? `${n} lieux` : `${n} lieu`) : ""; };

// Où tu es, d'après le jeu : le dernier nom qu'il donne, s'il est sur la carte. L'astre d'une position lue passe avant
function suisMoi(force) {
  const l = chemin(store.frame || {}), e = P.exacte(), cle = l.join("|") + (e ? "@" + e.p : ""); if (!pret || (cle === moiCle && !force)) return; moiCle = cle;
  const s = e && FAM.has(e.p) ? SYS.get(FAM.get(e.p).s) : [...SYS.values()].find((x) => l[0] && norm(l[0]).startsWith(norm(x.n))), p = e && FAM.has(e.p) ? e.p : [...l].reverse().find((n) => FAM.has(n)), ici = l[l.length - 1] || "", m = norm(ici);
  const x = ici && ici !== p && LIEUX.find((y) => !y.cei && (!s || y.s === s.id) && (!p || !y.p || y.lag || y.p === p) && (norm(y.n) === m || (y.st && norm(y.st) === m)));
  moi = s || p ? { s: s ? s.id : FAM.get(p).s, p: p || (x && x.lag ? x.p : ""), x: x && !auSol(x) ? x.n : null, l: x && auSol(x) ? x : null } : null;
  if (root) maj();
}
// La route de toi à x, si Helm sait où tu es sur cet astre
const vaA = (x) => { const e = x && x.xyz && P.versEspace(x); if (x && x.xyz) return e ? { km: e.m / 1000, exact: !e.relire, esp: 1 } : null; const o = x && auSol(x) ? P.depuis(x.p) : null, r = o && P.rayon(x.p); return r ? { ...K.route(o, x, r), exact: !!o.exact } : null; };
const dista = (r) => { const [n, u] = r.esp ? K.espaceDit(r.km * 1000) : K.distance(r.km); return `${r.exact ? "" : "≈ "}${n} ${u}`; };

// ------------------------------------------------------------------ la liste, le titre, la fiche
const vus = () => LIEUX.filter((x) => ici(x) && !x.rare);
const ici = (x) => x.s === sId && (niv === 0 || (niv === 1 ? !!x.p && FAM.get(x.p).p === pl : x.p === astre && !x.lag));
// Une station en orbite n'a pas d'heure à elle ; les plateformes de Crusader, si
const heureDe = (x) => (auSol(x) && !(x.o > 1) ? K.heure(astres[x.p], x, quand()) : null);
const etatDe = (x) => { const h = heureDe(x); return h ? `<u class="${h.jour ? "jour" : "nuit"}">${h.jour ? "Jour" : "Nuit"} · ${h.hm}</u>` : ""; };
const sousDe = (x) => (x.mort ? [x.p, x.sous].filter(Boolean).map(esc).join(" · ") : x.sousEsp ? esc(x.sousEsp) : x.id ? (x.dist != null ? "Dans l'espace, " + K.altitude(x) : esc(x.p) + (x.alt ? " · " + K.altitude(x) : "")) : esc(x.g) + (x.sous ? " · " + esc(x.sous) : ""));
function maj() {
  if (!root || !pret) return;
  const s = sys(), m = norm(cherche), mots = m.split(/\s+/), dans = (x) => mots.every((y) => x.mots.includes(y)), lieu = onglet === "lieux", tri = lieu && trie, ou = niv === 0 ? s.n : niv === 1 ? pl : astre;
  const L = m ? [...MORTS, ...REP, ...LIEUX].filter(dans).sort((a, b) => (b.s === sId) - (a.s === sId) || norm(b.n).startsWith(m) - norm(a.n).startsWith(m)).slice(0, 80) : lieu ? vus().filter(F.passe) : [...MORTS, ...REP].filter(ici), A = m ? [...FAM].filter(([n]) => norm(n).includes(m)).slice(0, 6) : [];
  const page = [sId, niv, ou, onglet, m, F.noms()].join("|"), l = q(".ct-liste"), nf = F.actifs(), res = lieu && !m && nf ? `<button class="ct-l ct-res" data-tout>${icon("filter")}<span><b>${esc(F.noms())}</b></span><em class="pill">TOUT AFFICHER</em></button>` : "";
  setHtml(l, res + A.map(([n, f]) => `<button class="ct-l" data-a="${esc(n)}">${icon("planet")}<span><b>${esc(n)}</b><small>${esc(f.sous)}</small></span></button>`).join("") + L.map((x) => { const r = vaA(x); return `<button class="ct-l${x === vu ? " on" : ""}" data-k="${x.cle}">${puce(x)}<span><b>${esc(x.n)}</b><small>${sousDe(x)}${auSol(x) ? ' <em data-h="' + x.cle + '"></em>' : ""}</small></span>${r ? `<strong>${moi && x === moi.l && r.km < 1 ? "ICI" : dista(r)}</strong>` : `<em class="pill">${esc(x.p || SYS.get(x.s).n)}</em>`}</button>`; }).join("")
    + (L.length + A.length ? "" : `<p class="ct-vide">${m ? "Rien à ce nom." : lieu && nf ? "Aucun lieu ici n'a tout ça." : lieu ? "Aucun lieu connu ici." : "Aucun repère ici."}</p>`));
  if (page !== pageVue) { pageVue = page; l.scrollTop = 0; }
  setText(q(".ct-nb"), m ? cpt(L.length + A.length, "TROUVÉ", "TROUVÉS") : String(L.length)); setText(q(".ct-cherche .sf-q"), cherche || "Un lieu, un repère ou une planète"); setHidden(q(".ct-efface"), !m);
  setHidden(q(".ct-filtrer"), !lieu); setClass(q(".ct-filtrer"), "btn ct-filtrer" + (nf || tri ? " on" : "")); setText(q(".ct-filtrer span"), nf ? "FILTRES · " + nf : "FILTRES");
  for (const e of root.querySelectorAll(".ct-liste, .ct-tout > .ct-pied")) setHidden(e, tri); for (const e of root.querySelectorAll(".ct-tri, .ct-fpied")) setHidden(e, !tri);
  const nl = vus().filter(F.passe).length; if (tri) { setHtml(q(".ct-tri"), F.touches(vus())); setHidden(q(".ct-ftout"), !nf); setText(q(".ct-fvoir span"), !nf ? "RETOUR À LA LISTE" : nl > 1 ? `VOIR LES ${nl} LIEUX` : nl ? "VOIR LE LIEU" : "VOIR LA LISTE"); }
 setText(q(".ct-titre b"), ou); setText(q(".ct-titre span"), [niv ? (FAM.get(ou) || {}).sous === "Planète" ? "" : (astres[ou] || {}).k : moi && moi.s === sId ? (moi.p ? "Tu es près de " + moi.p : "Tu es dans ce système") : "", nl ? (nl > 1 ? `${nl} lieux` : `${nl} lieu`) : "", reperesDe(ici)].filter(Boolean).join(" · "));
  setHtml(q(".ct-retour"), niv ? `${niv === 2 && avecLunes(pl) ? `<button class="btn" data-n="1">${icon("back")}${esc(pl)}</button>` : ""}<button class="btn" data-n="0">${icon("back")}${esc(s.n)}</button>` : [...SYS.values()].map((x) => `<button class="btn${x.id === sId ? " on" : ""}" data-s="${x.id}">${esc(x.n)}</button>`).join(""));
  ouToi();
  const jour = niv === 2 && !!(astres[astre] || {}).soleil; for (const b of root.querySelectorAll(".ct-av")) setHidden(b, !jour); setClass(q(".ct-nuit"), "btn ct-nuit" + (nuit ? " on" : "")); setClass(q(".ct-roc"), "btn ct-roc" + (cailloux ? " on" : ""));
  const ar = lesArrets().some((x) => x.s === sId); setHidden(q(".ct-tour"), !ar); setClass(q(".ct-tour"), "btn ct-tour" + (tourVue ? " on" : ""));
  setHidden(q(".ct-roc"), niv === 0 ? !s.ceintures.length : !(niv === 1 ? [pl, ...sys().planetes.find((p) => p.n === pl).lunes.map((y) => y.n)] : [astre]).some((n) => (astres[n] || {}).anneau));
  fiche(); heures(); boussole();
}
// Ton saut quantique, posé sur la carte : d'où, vers où ({ p } un astre, { x } un point de l'espace, { j } un jump point, { d, a } un point sans nom), et sur quelle vue
let bondVu = "", bond = null;
function place(noms, ici) {
  for (const brut of [...noms].reverse()) {
    const n = plat(brut).replace(/ om ?\d$/, ""), f = [...FAM.keys()].find((y) => plat(y) === n); if (f) return { s: FAM.get(f).s, p: f };
    const j = /gateway|jump ?point|jump/.test(n) && [...SYS.values()].filter((s) => !ici || s.id === ici).flatMap((s) => s.sauts.map((y) => ({ s: s.id, j: y.vers, n: plat(y.n) }))).find((y) => n.includes(y.n)); if (j) return j;
    const l = LIEUX.find((y) => !y.cei && (!ici || y.s === ici) && (plat(y.n) === n || (y.st && plat(y.st) === n))) || LIEUX.find((y) => y.lag && (!ici || y.s === ici) && n.startsWith(plat(y.n))); if (l) return l.p && !l.lag ? { s: l.s, p: l.p } : { s: l.s, x: l.n };
    const c = [...FAM.keys()].filter((y) => ` ${n} `.includes(` ${plat(y)} `)).sort((a, b) => b.length - a.length)[0]; if (c) return { s: FAM.get(c).s, p: c };
  }
  return null;
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function leBond() {
  const b = P.saut(); if (!b) { bondVu = ""; return (bond = null); }
  const cle = b.t + ">" + b.vers + (b.a ? JSON.stringify(b.a) : ""); if (cle !== bondVu) { bondVu = cle; const de = place(b.de) || b.deA, a = b.a || (b.vers ? place([b.vers], de && de.s) : null); bond = { vers: b.vers, de, a, s: (de || a || {}).s, pres: de && a && de.p && a.p && FAM.get(de.p).p === FAM.get(a.p).p ? FAM.get(a.p).p : "" }; }
  bond.part = b.part; bond.cale = b.etat === "cale" ? b.cal : null; bond.dit = b.etat === "cale" ? "" : b.eta != null ? mmss(b.eta) : "EN SAUT"; bond.titre = `${b.vers ? (b.doute ? "Saut sans doute vers " : "Saut vers ") + b.vers : b.a ? "Saut vers un point sans nom" : "Saut en cours, MA POSITION dira vers où"} · ${b.etat === "cale" ? `calibrage ${Math.round(b.cal * 100)} %` : b.eta != null ? mmss(b.eta) : "en route"}`; return bond;
}
// Les deux bouts sur la vue du système : une lune compte pour sa planète
const surSysteme = (b) => { const h = (o) => (o && o.p ? { p: FAM.get(o.p).p } : o); return b && b.de && b.a && b.s === sId && b.a.s === sId ? { ...b, de: h(b.de), a: h(b.a) } : null; };
// La carte montre le trajet dès qu'il commence : la planète et ses lunes s'il ne sort pas de là, sinon le système
function suisBond() { const b = leBond(); if (!b || !visible || P.guide.vers || performance.now() < main || !b.s) return; vu = null; cherche = ""; if (b.pres) va(1, b.pres, b.pres, b.s); else va(0, "", "", b.s); }

function ouToi() {
  const e = niv === 2 ? P.exacte() : null, b = leBond();
  const muet = b ? null : P.calibrage();
  if (b) setText(q(".ct-titre span"), b.titre); // sous le titre : en bas, un nom long cacherait un jump point
  else if (muet != null) setText(q(".ct-titre span"), `Calibrage ${Math.round(muet * 100)} % · pose une route dans la Starmap pour voir le trajet`);
  setText(q(".ct-etat"), b ? "" : niv < 2 ? (etat.encours ? `PLANÈTES DU JEU : ${etat.encours.i} SUR ${etat.encours.n || "…"}` : "") : e && e.p === astre ? `TOI : ${K.nord(e)} · ${K.est(e)}${e.km > 0.05 ? ", ESTIMÉ" : ""}` : moi && moi.p === astre ? (moi.l ? "TOI : " + moi.l.n.toUpperCase() : "TOI : ICI, POINT EXACT INCONNU") : ""); setHidden(q(".ct-etat"), !q(".ct-etat").textContent);
}
function fiche() {
  const x = vu, v = !!P.guide.vers; setHidden(q(".ct-vers"), !v); setHidden(q(".ct-tout"), v); if (v) return;
  const sv = x && F.dit(x), tri = trie && onglet === "lieux"; setHidden(q(".ct-fiche"), !x || tri); setHidden(q(".ct-sv"), !sv || tri); setText(q(".ct-sv"), sv || ""); if (!x) return;
  const sol = x.lat != null; setHtml(q(".ct-dit"), `<b>${esc(x.n)}</b><span>${x.mort ? sousDe(x) : x.sousEsp ? esc(x.sousEsp) : sol ? `${K.nord(x)} · ${K.est(x)}${x.id && K.altitude(x) ? " · " + K.altitude(x) : ""}` : sousDe(x)}</span><em data-r></em>`);
  setHidden(q(".ct-aller"), !suivable(x)); setHidden(q(".ct-copier"), !sol); setHidden(q(".ct-change"), !x.id || !!x.mort); setHidden(q(".ct-oublie"), !x.id);
}
// L'heure de chaque lieu visible dans la liste, et celle du lieu choisi
function heures() {
  const l = q(".ct-liste"), a = l.scrollTop - 60, b = l.scrollTop + l.clientHeight + 60;
  for (const e of l.querySelectorAll("[data-h]")) { const y = e.closest(".ct-l").offsetTop; if (y < a || y > b) continue; const x = trouve(e.dataset.h); if (x) setHtml(e, etatDe(x)); }
  const x = P.guide.vers || vu, h = x && heureDe(x); for (const e of root.querySelectorAll("[data-r]")) { setText(e, h ? `${h.jour ? "Jour" : "Nuit"} · ${h.hm} · ${K.ditReste(h)}` : ""); setClass(e, h ? (h.jour ? "jour" : "nuit") : ""); }
  setText(q(".ct-quand"), avance ? "Dans " + K.duree(avance / 60) : "En direct");
}
const trouve = (cle) => (cle[0] === "r" ? REP : cle[0] === "m" ? MORTS : LIEUX).find((x) => x.cle === cle);
// « Aller » : la distance et l'azimut, dès que Helm sait d'où tu pars (core/hud.js les met par-dessus le jeu)
function boussole() {
  const g = P.guide.vers; if (!g) return; setHidden(q(".ct-ruban"), !!g.xyz); if (g.xyz) return versLoin(g);
  const r = P.trajet(), cap = r ? r.regarde : P.cap(), e = r && cap != null ? K.demi(r.cap - cap) : null, face = e != null && Math.abs(e) < EN_FACE, la = !!r && !!r.ici.exact && r.km < 0.1, az = r ? `AZIMUT ${String(Math.round(r.cap) % 360).padStart(3, "0")}°` : "", d = r && K.distance(r.km);
  setText(q(".ct-vn"), g.n); setText(q(".ct-vs"), [g.p, K.nord(g), K.est(g)].join(" · "));
  setHtml(q(".ct-vd"), d ? `${r.ici.exact && r.ici.km < 0.05 ? "" : "≈ "}${d[0]}<small> ${d[1]}</small>` : "–"); setText(q(".ct-vc"), !r ? "" : la ? "TU Y ES" : e == null ? az : `${az} · ${face ? "EN FACE" : `${Math.round(Math.abs(e))}° À ${e > 0 ? "DROITE" : "GAUCHE"}`}`); setClass(q(".ct-vc"), "ct-vc" + (face || la ? " ok" : ""));
  setText(q(".ct-vq"), !r ? (moi && moi.p === g.p ? "Touche MA POSITION : Helm la demande au jeu" : `Tu n'es pas sur ${g.p}`) : r.ici.exact ? `Position lue ${P.depuisQuand(r.ici.at)}${r.ici.km > 0.05 ? ", estimée depuis" : ""}` : `Mesuré depuis ${r.ici.n}. Pour être précis, touche MA POSITION`);
  const v = q(".ct-ruban"); ruban(v.getContext("2d"), v.width, v.height, cap == null && r ? r.cap : cap, r && cap != null ? r.cap : null);
}

// Dans l'espace, le jeu ne donne pas l'orientation du vaisseau : la distance, l'écart de ta route depuis la position d'avant, et où il est dans le ciel
function versLoin(g) {
  const r = P.versEspace(g), d = r && K.espaceDit(r.m), route = r ? P.ditRoute(r) : "", bon = !!r && (r.la || (r.axe != null && r.axe < EN_FACE));
  setText(q(".ct-vn"), g.n); setText(q(".ct-vs"), g.sousEsp || ""); setHtml(q(".ct-vd"), d ? `${r.relire ? "≈ " : ""}${d[0]}<small> ${d[1]}</small>` : "–");
  setText(q(".ct-vc"), !r ? "" : r.saute ? `SAUTE D'ABORD VERS ${r.saute.toUpperCase()}` : (route || P.ditCiel(r)).toUpperCase()); setClass(q(".ct-vc"), "ct-vc loin" + (bon ? " ok" : ""));
  const b = P.saut(); setText(q(".ct-vq"), !r && b && b.etat === "saute" ? "En saut : la distance revient à la sortie" : !r ? (P.pingVu() ? "Fais un ping, ou touche MA POSITION" : "Touche MA POSITION : Helm la demande au jeu") : r.estime ? (P.pingVu() ? "D'après ton saut. Fais un ping pour l'avoir exacte" : "D'après ton saut. Touche MA POSITION pour l'avoir exacte") : [route && !r.la ? P.ditCiel(r) : "", `Position lue ${P.depuisQuand(r.at)}`].filter(Boolean).join(" · "));
}

// ------------------------------------------------------------------ d'un niveau à l'autre
const avecLunes = (p) => { const x = sys().planetes.find((y) => y.n === p); return !!x && x.lunes.length > 0; };
const classes = () => C2.forEach((c, i) => { c.classList.toggle("loin", i > niv); c.classList.toggle("pres", i < niv); });
// Un pas à la fois : l'image sortante grossit autour du point touché, la suivante en sort
function pas() {
  const e = file.shift(); if (!e) return;
  if (e[0] > niv) { pl = e[1]; astre = e[2]; }
  const bas = Math.min(e[0], niv), haut = Math.max(e[0], niv), o = touche[bas].find((x) => x[3] === (bas ? astre : pl)) || [450, 326];
  for (const k of [bas, haut]) C2[k].style.transformOrigin = `${o[0]}px ${o[1]}px`;
  niv = e[0]; classes(); fin = performance.now() + 800; reveille(); maj(); if (file.length) minut = setTimeout(pas, 620);
}
function va(n, p = pl, a = astre, s = sId) {
  clearTimeout(minut); file = []; if (s !== sId) { sId = s; niv = 0; rot[0] = sys().vue; classes(); touche = [[], [], []]; dessine(performance.now()); }
  if (n === 1 && p && !avecLunes(p)) { n = 2; a = p; }
  const b = Math.min(n, p !== pl ? 0 : n === 2 && a !== astre ? Math.min(niv, 1) : niv), plat = p && !avecLunes(p);
  for (let k = niv - 1; k >= b; k--) if (k !== 1 || avecLunes(pl)) file.push([k]);
  for (let k = Math.min(b, niv) + 1; k <= n; k++) if (k !== 1 || !plat) file.push([k, p, a]);
  if (p !== pl) rot[1] = 0;
  if (file.length) pas(); else { reveille(); maj(); }
}
function choisis(x) { vu = x; G.libre = true; trie = false; if (x.mort && !auSol(x)) { if (x.p) va(1, FAM.get(x.p).p, x.p, x.s); else va(0, "", "", x.s); } else if (x.xyz || x.lag || x.esp || x.cei || x.saut) va(0, pl, astre, x.s); else va(2, FAM.get(x.p).p, x.p, x.s); montre(); }
const montre = () => { const e = q(".ct-l.on"), l = q(".ct-liste"); if (e) l.scrollTop = e.offsetTop - l.clientHeight / 2 + 24; };

// La carte va d'elle-même à l'astre où tu es quand il change. Pas pendant une minute après que tu l'as touchée, ni vers un lieu suivi
function suis(force) {
  if (!moi || !visible || (!moi.p && moi.s === sId && !force) || (P.saut() && !force)) return; // sans planète, un nouveau système suffit : la sortie d'un jump point
  const c = moi.s + "|" + moi.p; if (!force && (c === suivi || P.guide.vers || performance.now() < main)) return;
  suivi = c; vu = null; cherche = ""; if (moi.p) va(2, FAM.get(moi.p).p, moi.p, moi.s); else va(0, "", "", moi.s);
}
// Ce qu'Iris demande : « moi », « ici » (un repère), « voir:Daymar », « vers:Lorville »
async function demande(v) {
  const [a, n] = v.split(/:(.*)/s); garde(); if (a === "mort") { const x = MORTS[0]; if (!x) return toast("Aucune mort gardée depuis hier", ""); onglet = "reperes"; onglets(onglet); cherche = ""; P.va(null); choisis(x); if (n === "vers" && auSol(x)) { P.va(x); maj(); taille(); boussole(); } return; }
  if (a === "tournee") { const x = lesArrets().find((y) => y.s); tourVue = true; mem.set("carte.tournee", true); vu = null; cherche = ""; P.va(null); return x ? va(0, "", "", x.s) : toast(CG.enCours() ? "Les arrêts de ta tournée ne sont pas sur la carte" : "Pas de tournée en cours dans CARGO", "warn"); }
  if (a === "moi") return suis(true); if (a === "ici") return poseIci();
  const lis = () => REP.find((r) => r.n === n) || LIEUX.find((r) => r.n === n); let x = lis(); const f = FAM.get(n), s = [...SYS.values()].find((y) => y.n === n);
  if (!x && !f && !s) { await reperes(); x = lis(); } cherche = ""; P.va(null);
  if (f && !(x && x.id)) { vu = null; va(f.p === n ? 1 : 2, f.p, n, f.s); }
  else if (x) { onglet = x.id ? "reperes" : "lieux"; onglets(onglet); choisis(x); if (a === "vers" && suivable(x)) { P.va(x); maj(); taille(); boussole(); } }
  else if (s) { vu = null; va(0, "", "", s.id); }
}

// ------------------------------------------------------------------ le dessin
const suite = () => reveille(400);
function dessine(ms) {
  const t = ms / 1000, tr = ms < fin, e = { t, vu, roches: cailloux, nuit, ms: quand(), pret: suite, moi: null, passe: F.actifs() ? F.passe : null }, c = (i) => { const x = C2[i].getContext("2d"); x.setTransform(C2[i].width / LA, 0, 0, C2[i].height / HA, 0, 0); return x; }, b = leBond(), es = P.espace(), ou = es && es.s === sId && !(moi && moi.p) ? K.polaire(es.x) : null, la = moi && moi.s === sId && !(b && b.cale == null), T = laTournee(), D = MORTS.filter((x) => x.s === sId).map((x) => ({ cle: x.cle, a: x.a, on: x === vu })), chez = la ? (moi.p ? { p: moi.p, l: moi.l ? moi.l.n : "" } : moi.x ? { x: moi.x } : null) : null;
  // Par-dessus le dessin : ta tournée, puis les crânes. h : l'astre qui compte sur cette vue
  const dessus = (k, h) => { const x = C2[k].getContext("2d"); if (T.length) tournee(x, touche[k], T, chez, h, t, !b); if (D.length) cranes(x, touche[k], D, h); };
  if (niv === 0 || tr) { touche[0] = systeme(c(0), { ...e, s: sys(), rot: rot[0], moi: ou ? { ou } : la ? { p: moi.p && FAM.get(moi.p).p, x: moi.x } : null, stations: stationsDe, loin: REP.filter((x) => x.xyz && x.s === sId).map((x) => ({ ...x, ...K.polaire(x.xyz), on: !!vu && vu.id === x.id })), saut: surSysteme(b), reperes: (n) => sousAstre((x) => FAM.get(x.p).p === n) }); dessus(0, (p) => (FAM.get(p) || {}).p); }
  if ((niv === 1 || (tr && niv === 0) || (tr && niv === 2)) && pl && avecLunes(pl)) { touche[1] = lunes(c(1), { ...e, p: sys().planetes.find((x) => x.n === pl), astres, rot: rot[1], moi: la ? { p: moi.p } : null, stations: stationsDe, saut: b && b.pres === pl ? b : null, reperes: (n) => sousAstre((x) => x.p === n), loin: (n) => REP.filter((x) => x.p === n && x.dist != null && !(x.xyz && x.dist > 15e4)).slice(0, 4) }); dessus(1, (p) => p); }
  if ((niv === 2 || tr) && astre) deProche(c(2), t, e);
}
function deProche(c, t, e) {
  const x = vu && vu.p === astre && auSol(vu) ? vu : null, chez = moi && moi.p === astre ? moi.l : null, sol = LIEUX.filter((y) => y.p === astre && auSol(y) && (F.passe(y) || y === x || y === chez)), rep = [...REP, ...MORTS].filter((y) => y.p === astre && auSol(y)), d = P.depuis(astre), toi = d && d.exact ? { ...d, o: d.alt > P.rayon(astre) * 20 ? Math.min(1.12, 1 + d.alt / 1000 / P.rayon(astre)) : 0 } : chez;
  if (G.nom !== astre) { const o = x || toi || rep[0] || sol[0]; Object.assign(G, { nom: astre, depuis: t, libre: true, lon: o ? o.lon : 0, lat: 6, t }); }
  const dt = Math.min(0.2, Math.max(0, t - (G.t || t))); G.t = t;
  if (G.libre) { const o = x || toi || rep[0] || sol[0] || { lat: 0, lon: 0 }, k = 1 - Math.exp(-dt * 1.9), b = o.lat * 0.6 + 6; G.lon += K.demi(o.lon + 10 * Math.sin(t * 0.25) - G.lon) * k; G.lat = Math.abs(b - G.lat) < 0.05 ? b : G.lat + (b - G.lat) * k; }
  const image = peint({ nom: astre, lat: G.lat, lon: G.lon, nuit, ms: e.ms, passe: ((t * 70) % 704) - 120, vie: Math.min(1, Math.max(0.12, (t - G.depuis) * 1.8)) }, suite);
  touche[2] = planete(c, { image, astre: astres[astre], lon: G.lon, lat: G.lat, t, sol, rep, vu: x, lieuxDevant: onglet === "lieux", roches: cailloux, moi: toi ? { lat: toi.lat, lon: toi.lon, o: toi.o, cap: P.cap() } : null, chez, route: x && toi && x !== toi ? [toi, x] : null });
  const A = new Map(); for (const y of laTournee()) if (y.l && y.l.p === astre) { const o = A.get(y.l.n) || { lieu: y.l.n, nn: "", cours: false }; o.nn += (o.nn ? " · " : "") + y.n; o.cours = o.cours || y.cours; A.set(y.l.n, o); } if (A.size) arrets(c, touche[2], [...A.values()]);
}
// Une trentaine d'images par seconde quand on touche, quinze au repos, huit quand le jeu est lancé
function boucle() { clearTimeout(repos); anim = requestAnimationFrame(image); }
function image(ms) {
  anim = 0; if (!visible || !pret) return;
  if (ms - avant >= 30) { avant = ms; try { dessine(ms); } catch (err) { console.error("[carte]", err); } if (ms - horloge > 3000) { horloge = ms; heures(); boussole(); ouToi(); } }
  if (ms < vif) boucle(); else repos = setTimeout(boucle, 1000 / (store.gameUp ? 8 : 15));
}

// ------------------------------------------------------------------ le doigt
function doigt(cv, k) {
  let tire = null, bouge = 0; const lieu = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) * LA) / b.width, ((e.clientY - b.top) * HA) / b.height]; };
  cv.addEventListener("pointerdown", (e) => { garde(); tire = [e.clientX, e.clientY, k === 2 ? G.lon : rot[k], G.lat]; bouge = 0; try { cv.setPointerCapture(e.pointerId); } catch {} reveille(); });
  cv.addEventListener("pointermove", (e) => { if (!tire) return; const dx = (e.clientX - tire[0]) / echelle, dy = (e.clientY - tire[1]) / echelle; bouge = Math.max(bouge, Math.hypot(dx, dy)); if (bouge < 6) return; reveille(); if (k === 2) { G.libre = false; G.lon = K.demi(tire[2] - dx * 0.21); G.lat = Math.max(-70, Math.min(70, tire[3] + dy * 0.21)); } else rot[k] = tire[2] - dx * 0.25; });
  cv.addEventListener("pointercancel", () => { tire = null; });
  cv.addEventListener("pointerup", (e) => {
    const court = tire && bouge < 6; tire = null; if (!court) return; const [x, y] = lieu(e); let m = 1, o = null;
    if (k === 2) { m = 30; for (const p of touche[2]) { const d = Math.hypot(p[0] - x, p[1] - y) - p[3]; if (d < m) { m = d; o = p; } } if (o) { vu = o[2]; onglet = vu.id ? "reperes" : "lieux"; cherche = ""; G.libre = true; onglets(onglet); maj(); montre(); } else if (vu && Math.hypot(x - GX, y - GY) < 232) { vu = null; maj(); } return; }
    // Les petits points d'abord, puis les astres
    for (const p of touche[k]) { const d = Math.hypot(p[0] - x, p[1] - y) / p[4] - (/lieu|repere|mort|arret/.test(p[2]) ? 0.4 : 0); if (d < Math.min(m, 1)) { m = d; o = p; } } if (!o) return;
    if (o[2] === "saut") { vu = null; va(0, "", "", o[3]); } else if (o[2] === "planete") { vu = null; va(1, o[3], o[3]); } else if (o[2] === "astre") { vu = null; va(2, pl, o[3]); } else if (o[2] === "repere") choisis(REP.find((r) => r.id === o[3])); else if (o[2] === "mort") { onglet = "reperes"; cherche = ""; onglets(onglet); choisis(trouve(o[3])); }
    else if (o[2] === "arret") { const s = lesArrets().find((y) => y.n === o[3]); onglet = "lieux"; cherche = ""; onglets(onglet); if (s && s.l) choisis(s.l); else if (s && s.a.p) { vu = null; va(2, FAM.get(s.a.p).p, s.a.p, s.s); } } else { const l = LIEUX.find((x) => x.n === o[3] && x.s === sId); onglet = "lieux"; cherche = ""; onglets(onglet); if (l.sta) return choisis(l); vu = l; maj(); montre(); reveille(); }
  });
}

// ------------------------------------------------------------------ les repères
const choixAstres = () => [...FAM].map(([n, f]) => ({ n, sous: f.sous + " · " + SYS.get(f.s).n }));
async function ajoute(r, note) {
  const g = await fenetre({ c: K.COULEURS[REP.length % K.COULEURS.length], ...r }, choixAstres(), note); await reperes(); if (!visible) return;
  if (g) { onglet = "reperes"; onglets(onglet); cherche = ""; choisis(REP.find((x) => x.id === g.id)); } else maj();
}
async function poseIci() {
  await P.demandeSiBesoin(); if (!visible) return;
  const p = moi && moi.p, e = P.exacte(); if (e) return ajoute({ p: e.p, lat: e.lat, lon: e.lon, alt: Math.max(0, Math.round(e.alt)) }, e.km > 0.2 ? "Position estimée d'après ta vitesse et ton cap" : `Position lue ${P.depuisQuand(e.at)}`);
  const es = P.espace(), r = es && P.repereEspace(es.x, es.s || (moi ? moi.s : sId)); if (r) return ajoute(r, `Position lue ${P.depuisQuand(es.at)}`);
  if (moi && moi.l) return ajoute({ p, lat: moi.l.lat, lon: moi.l.lon }, `Pris à ${moi.l.n}`);
  ajoute({ p: p || (niv === 2 ? astre : "") }, "Le jeu n'a pas donné ta position : écris-la à la main");
}
async function colle() {
  const t = await window.helm.app.clipboard(), r = K.lisLigne(t, [...FAM.keys()]); if (r && r.xyz) return ajoute({ ...r, ...P.repereEspace(r.xyz, FAM.get(r.p).s) }); if (r) return ajoute(r);
  if (K.lisPosition(t)) { const c = await P.repereDe(t, sId), l = !c || c.neuve ? await P.lue(t) : null; return c ? ajoute(c.r, c.note) : P.dis(l); }
  toast("Copie d'abord la ligne d'un repère, par exemple : La grotte · Daymar · 12,43 N · 45,21 O", "warn");
}

// ------------------------------------------------------------------ l'écran
let onglets = () => {};
function taille() {
  const b = q(".ct-vue"), s = q(".ct-scene"); if (!b.clientWidth) return;
  echelle = Math.min(b.clientWidth / LA, b.clientHeight / HA); s.style.transform = `translate(${(b.clientWidth - LA * echelle) / 2}px, ${(b.clientHeight - HA * echelle) / 2}px) scale(${echelle})`;
  const k = Math.max(1, Math.min(2, echelle * devicePixelRatio)); for (const c of C2) { const [l, h] = [Math.round(LA * k), Math.round(HA * k)]; if (c.width !== l || c.height !== h) { c.width = l; c.height = h; } }
  const r = q(".ct-ruban"); r.width = Math.max(300, r.parentElement.clientWidth || 560); reveille(300);
}
function mount(el) {
  root = el; el.innerHTML = `<div class="ct">
    <div class="ct-vue"><div class="ct-scene"><canvas></canvas><canvas class="loin"></canvas><canvas class="loin"></canvas></div>
      <div class="ct-titre"><b></b><span></span></div><div class="ct-retour"></div><div class="ct-bas"><span class="pill ct-etat"></span><button class="btn ct-lire">${icon("pin")}MA POSITION</button></div>
      <div class="ct-jour"><button class="btn ct-nuit">JOUR / NUIT</button><button class="btn ct-roc">ASTÉROÏDES</button><button class="btn ct-tour">TOURNÉE</button><button class="btn ct-av ct-plus">+ 30 MIN</button><button class="btn ct-av ct-now">MAINTENANT</button><span class="ct-av ct-quand"></span></div></div>
    <div class="ct-cote card"><div class="ct-tout"><div class="ct-haut"><div class="ct-onglets"></div><span class="pill ct-nb"></span></div>
        <div class="ct-rech"><button class="search-field ct-cherche">${icon("search")}<span class="sf-q"></span></button><button class="btn icon-only ct-efface" aria-label="Effacer">${icon("close")}</button><button class="btn ct-filtrer">${icon("filter")}<span></span></button></div><div class="ct-liste"></div><div class="ct-tri" hidden></div>
        <div class="ct-fiche"><div class="ct-dit"></div><button class="btn icon-only ct-change" aria-label="Modifier">${icon("edit")}</button><button class="btn icon-only ct-oublie" aria-label="Effacer">${icon("trash")}</button><button class="btn icon-only ct-copier" aria-label="Copier">${icon("copy")}</button><button class="btn primary ct-aller">ALLER</button></div><p class="ct-sv" hidden></p>
        <div class="ct-pied ct-fpied" hidden><button class="btn ct-ftout">TOUT AFFICHER</button><button class="btn primary ct-fvoir"><span></span></button></div>
        <div class="ct-pied"><button class="btn ct-ici">${icon("plus")}ICI</button><button class="btn ct-main">${icon("edit")}À LA MAIN</button><button class="btn ct-coller">${icon("copy")}COLLER</button></div></div>
      <div class="ct-vers" hidden><span class="label">VERS</span><b class="ct-vn"></b><span class="ct-vs"></span><canvas class="ct-ruban" height="112"></canvas><b class="ct-vd num"></b><b class="ct-vc"></b><span class="ct-vq"></span><em data-r></em><div class="ct-pied"><button class="btn ct-vcopie">${icon("copy")}COPIER</button><button class="btn primary ct-stop">${icon("stop")}ARRÊTER</button></div></div></div></div>`;
  C2 = [...el.querySelectorAll(".ct-scene canvas")]; peint = globe(); C2.forEach(doigt); el.addEventListener("pointerdown", garde, true);
  onglets = segmented(q(".ct-onglets"), [{ id: "lieux", label: "LIEUX DU JEU" }, { id: "reperes", label: "MES REPÈRES" }], onglet, (v) => { onglet = v; mem.set("carte.onglet", v); cherche = ""; trie = false; if (vu && !!vu.id !== (v === "reperes")) vu = null; maj(); reveille(); });
  onTap(q(".ct-liste"), ".ct-l", (b) => { if (b.dataset.k) return choisis(trouve(b.dataset.k)); if (b.dataset.tout != null) { F.efface(); maj(); return reveille(); } const f = FAM.get(b.dataset.a); vu = null; va(f.p === b.dataset.a ? 1 : 2, f.p, b.dataset.a, f.s); });
  q(".ct-liste").addEventListener("scroll", () => heures(), { passive: true });
  onTap(q(".ct-retour"), "button", (b) => { vu = null; if (b.dataset.s) va(0, "", "", b.dataset.s); else va(Number(b.dataset.n)); });
  const chercher = async () => { const v = await keyboard({ title: "Chercher sur la carte", value: cherche, ico: "search", okLabel: "Chercher", suggest: (t) => { const m = norm(t); return m.length < 2 ? [] : [...FAM.keys(), ...REP.map((x) => x.n), ...LIEUX.map((x) => x.n)].filter((n) => norm(n).includes(m)).slice(0, 8); } }); if (v != null) { cherche = v.trim(); trie = false; maj(); } };
  tap(q(".ct-filtrer"), () => { trie = !trie; if (trie) cherche = ""; maj(); }); onTap(q(".ct-tri"), "[data-f]", (b) => { F.bascule(b.dataset.f); if (vu && !vu.id && !F.passe(vu)) vu = null; maj(); reveille(); });
  tap(q(".ct-ftout"), () => { F.efface(); maj(); reveille(); }); tap(q(".ct-fvoir"), () => { trie = false; maj(); });
  tap(q(".ct-cherche"), chercher); tap(q(".ct-efface"), () => { cherche = ""; maj(); });
  tap(q(".ct-nuit"), () => { nuit = !nuit; mem.set("carte.nuit", nuit); maj(); reveille(); }); tap(q(".ct-roc"), () => { cailloux = !cailloux; mem.set("carte.roches", cailloux); maj(); reveille(); });
  tap(q(".ct-tour"), () => { tourVue = !tourVue; mem.set("carte.tournee", tourVue); maj(); reveille(); }); tap(q(".ct-oublie"), () => { const x = vu; if (!x || !x.id) return; if (!x.mort) return supprime(x); vu = null; if (P.guide.vers && P.guide.vers.id === x.id) P.va(null); M.efface(x.id); });
  bus.on("morts", () => { if (!pret) return; lesMorts(); if (visible) { maj(); reveille(); } }); bus.on("cargo", () => { if (visible && pret) { maj(); reveille(); } });
  tap(q(".ct-plus"), () => { avance += 30; nuit = true; maj(); reveille(); }); tap(q(".ct-now"), () => { avance = 0; maj(); reveille(); });
  tap(q(".ct-lire"), async () => { const r = await P.demande(); if (r && visible && P.saut()) { main = 0; suisBond(); } else if (r && (r.ok || r.espace) && visible) { main = 0; if (P.guide.vers) boussole(); else if (r.ok || !SYS.has(r.s)) suis(true); else { vu = null; cherche = ""; va(0, "", "", r.s); } } });
  bus.on("saut", (b) => { if (b) suisBond(); else if (visible) maj(); });
  tap(q(".ct-aller"), () => { P.va(vu); maj(); taille(); boussole(); if (vu.xyz || P.surAstre(vu.p)) P.demandeSiBesoin(60e3); }); tap(q(".ct-stop"), () => { P.va(null); maj(); }); tap(q(".ct-vcopie"), () => copie(P.guide.vers));
  bus.on("position", () => { if (visible) { suisMoi(true); suis(); reveille(); } }); bus.on("guide", () => { if (visible) fiche(); }); bus.on("espace", () => { if (visible && pret) { maj(); reveille(); } });
  tap(q(".ct-copier"), () => copie(vu)); tap(q(".ct-change"), () => ajoute(vu)); tap(q(".ct-ici"), poseIci); tap(q(".ct-main"), () => ajoute({ p: niv === 2 ? astre : "" })); tap(q(".ct-coller"), colle);
  new ResizeObserver(taille).observe(q(".ct-vue"));
  C.onChange(() => charge().then(() => { va(0); }).catch((e) => console.error("[carte]", e))); C.onEtat((e) => { etat = e; if (visible) maj(); }); C.onReperes(() => reperes().then(maj));
}

export default {
  id: "carte",
  mount,
  // Vue demandée par Iris : « reperes » ouvre la liste de tes repères, les autres sont dans demande()
  async show({ view } = {}) {
    visible = true; if (view === "reperes") { onglet = "reperes"; onglets(onglet); }
    if (!pret) await charge().then(() => { if (moi) sId = moi.s; rot[0] = sys().vue; }).catch((e) => console.error("[carte]", e));
    if (!visible) return; suisMoi(true); taille(); maj(); reveille(1500);
    if (view && view !== "reperes") await demande(view); else if (!view) { if (P.saut()) suisBond(); else suis(); }
  },
  hide() { visible = false; cancelAnimationFrame(anim); clearTimeout(repos); anim = 0; },
  frame() { suisMoi(); if (P.saut() || P.calibrage() != null) ouToi(); if (P.guide.vers) boussole(); suis(); },
};
