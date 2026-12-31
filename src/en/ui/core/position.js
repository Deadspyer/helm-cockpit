// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ta position exacte, le repère vers lequel tu vas, et ton saut quantique. Le jeu ne donne sa position que par /showlocation dans le
// chat : il la copie, et Helm la lit (services/perf.js voit la copie). Tu la demandes (MA POSITION, + ICI, ALLER, Iris) et Helm tape
// la ligne, une seule fois ; ou tu la tapes toi-même. À pied, une touche du clavier (Tab d'origine) la demande aussi, partout un
// bouton de ta manette, et ton ping du jeu (il se coupe dans TOUCHES) : un appui, une ligne. Jamais de lui-même, jamais en boucle. Entre deux lectures, aux commandes, elle
// avance avec ta vitesse et ton cap : une estimation. À pied, le jeu ne donne ni l'un ni l'autre, elle reste à la dernière lecture.
import { bus, mem, norm, plat, WEB } from "./util.js";
import { toast } from "./ui.js";
import { store, S } from "./store.js";
import { veh, opMode, aLaTourelle, lieux as chemin } from "../data/decks.js";
import * as K from "./carte-calcul.js";
import { EN_FACE } from "./ruban.js";
import { de } from "./mort.js";
import * as PING from "./ping.js";

const H = window.helm;
const LOIN = 5; // km : le jeu te dit à un endroit connu, plus loin que ça de l'estimation, et elle est fausse
const CALE = 0.5, TOUR = 90; // caler la carte : à moins de 500 m en latitude du lieu, et moins de 90 s d'écart de rotation
const SEMAINE = 7 * 86400e3;
let D = null, moi = null, allait = null, t0 = 0, lieu = "", derniere = { t: "", ms: 0 };
export const guide = { vers: null }; // le repère, ou le lieu, vers lequel tu vas

// ------------------------------------------------------------------ ce qu'il faut savoir des planètes
let lit = null;
export const amorce = () => (WEB || !H.carte ? Promise.resolve(null) : (lit = lit || H.carte.tout().then((d) => {
  const sys = new Map(); for (const s of d.systemes) for (const p of s.planetes) for (const n of [p.n, ...p.lunes.map((m) => m.n)]) sys.set(n, s.id);
  return (D = { cibles: ciblesDe(d), astres: complete(d.mesures.astres), sys, systemes: d.systemes, lieux: d.lieux.filter((x) => x.lat != null).map((x) => ({ ...x, k: norm(x.n) })) });
}).catch((e) => { lit = null; console.warn("[position]", e.message); return null; })));
// Là où un saut peut finir, système par système : { n (son nom), k, f (sa planète), x (en mètres depuis l'étoile), r (son rayon), a (ce que la carte en fait),
// q (le nom de ce que le jeu propose comme saut, sinon ""), ciel (assez loin de tout pour donner une direction) }
const ciblesDe = (d) => new Map(d.systemes.map((s) => [s.id, [
  ...s.planetes.flatMap((p) => [p, ...p.lunes].map((m) => { const o = d.mesures.astres[m.n] || {}, x = o.centre ? o.centre.map((v) => v * 1000) : m.d != null ? K.centre(m) : null; return x && { n: m.n, q: m.n, ciel: 1, lune: m !== p, k: plat(m.n), f: p.n, x, r: (o.rayon || 1000) * 1000, a: { s: s.id, p: m.n } }; })),
  ...s.lagrange.map((o) => ({ n: o.st ? `${o.n}, ${o.st}` : o.n, q: o.st ? o.n : "", ciel: 1, k: plat(o.n), lag: 1, st: plat(o.st || ""), f: o.n, x: K.centre(o), r: 0, a: { s: s.id, x: o.n } })),
  ...s.sauts.map((o) => ({ n: `the ${o.n} jump point`, q: o.n + " Gateway", ciel: 1, k: plat(o.n), saut: 1, f: "saut " + o.vers, x: K.centre(o), r: 0, a: { s: s.id, j: o.vers } })),
  ...s.espace.map((o) => ({ n: o.n, q: /ast/.test(o.g) ? "" : o.n, k: plat(o.n), f: o.n, x: K.centre(o), r: 0, ast: /ast/.test(o.g), a: { s: s.id, x: o.n } })),
].filter(Boolean)]));
// Les astres que carte.json ne connaît pas assez, avec ce que tu as mesuré toi-même (mesure, plus bas)
export const complete = (astres) => { for (const [p, x] of Object.entries(mem.get("carte.mesures", {}))) if (astres[p] && !astres[p].soleil) astres[p] = { rayon: x.rayon, ...astres[p], soleil: x.soleil }; return astres; };
export const rayon = (p) => (D && D.astres[p] ? D.astres[p].rayon || 0 : 0);

// ------------------------------------------------------------------ ce que dit le jeu, tout le temps
// Aux commandes seulement : à pied, le vaisseau garé peut encore donner son cap à lui
const ins = () => { const f = store.frame || {}, v = veh(f); return opMode(f) && v && v.flight && v.flight.instruments ? v.flight.instruments : null; };
export const cap = () => { const i = ins(); return i && Number.isFinite(i.heading) && i.heading >= 0 ? i.heading : null; };
const saute = () => { const v = veh(store.frame || {}); return /TRAVELING/.test(String((v && v.quantum_travel && v.quantum_travel.state) || "")); };
// L'astre et le lieu que le jeu nomme, s'ils sont sur la carte
const astreDe = (l) => (D && [...l].reverse().find((n) => D.sys.has(n))) || "";
let cle = "", connu = null;
function nomme() {
  if (!D) return null; const l = chemin(store.frame || {}), c = l.join("|"); if (c === cle) return connu; cle = c;
  const n = norm(l[l.length - 1] || ""), p = astreDe(l); return (connu = (n && D.lieux.find((x) => x.k === n && (!p || x.p === p))) || null);
}

export const lieuNomme = () => nomme(); // le lieu au sol que le jeu nomme, s'il est sur la carte
export const dernierLieu = () => (quitte && quitte.a ? { s: quitte.s, a: quitte.a, ms: quitte.ms } : null);

// ------------------------------------------------------------------ une position lue
const recal = () => { const r = mem.get("carte.recal", {}); return Object.fromEntries(Object.entries(r).filter(([, x]) => Date.now() - x.at < SEMAINE).map(([p, x]) => [p, x.s])); };
// texte : ce que /showlocation a copié ; ms : quand. → { ok, p, lat, lon, alt, cale } ou { ok: false, dit, lv }
const LUES = new Map(); // l'heure de chaque ligne vue arriver, tant que Helm est ouvert : collée plus tard, elle redonne le même endroit
export async function lue(texte, ms = Date.now()) {
  const x = K.lisPosition(texte), lu = ms; if (!x || !(await amorce())) return { ok: false, dit: "That's not a position from the game", lv: "warn" };
  // La même ligne une deuxième fois (COLLER après la lecture d'elle-même) : c'est la première heure qui compte, la planète a tourné depuis
  if (x.join() === derniere.t) { ms = derniere.ms; if (moi && moi.at === ms) return { ok: true, ...moi, cale: "" }; } derniere = { t: x.join(), ms }; if (!LUES.has(derniere.t)) { LUES.set(derniere.t, ms); if (LUES.size > 60) LUES.delete(LUES.keys().next().value); }
  if (Math.hypot(...x) < 2e8) return { ok: false, dit: "This line starts from a planet, not from the star: Helm can't tell which one", lv: "warn" };
  const ici = chemin(store.frame || {}), s = [...D.sys].filter(([n]) => ici.includes(n)).map(([, y]) => y)[0] || (D.systemes.find((y) => ici[0] && norm(ici[0]).startsWith(norm(y.n))) || {}).id;
  const i = ins(), haut = i && Number.isFinite(i.altitude) ? i.altitude / 1000 : 0;
  const noms = [...D.sys].filter(([, y]) => !s || y === s).map(([n]) => n); let r = K.surAstre(x, D.astres, noms, ms, recal(), haut);
  absolu = { x, ms }; if (saute() && bond) { lectures.push({ x, reste: bond.reste }); await devine(); } if (!saute()) garde(x, lu, s, !r);
  if (!r) { oublie(); return { ok: false, espace: x, s: s || (esp && esp.s), dit: "", lv: "ok" }; }
  if (r.lon == null) { const m = mesure(r, ms, haut); if (!m.fait) return { ok: false, dit: m.dit, lv: "warn" }; r = K.surAstre(x, D.astres, noms, ms, recal(), haut); console.log(`[position] rotation de ${r.p} mesurée: ${m.fait} h`); toast(`${r.p}'s rotation measured: one turn in ${K.fr(m.fait, 2)} h`, "ok"); }
  // Là où le jeu te dit à un endroit connu, et où tout concorde, la carte se cale dessus
  const l = nomme(), h = D.astres[r.p].soleil[2], d = l && l.p === r.p ? K.demi(r.lon - l.lon) : null, km = d == null ? 0 : Math.abs(d) * K.RAD * rayon(r.p) * Math.cos(r.lat * K.RAD); let cale = "";
  if (d != null && !vole() && km > CALE && Math.abs(r.lat - l.lat) * K.RAD * rayon(r.p) < CALE && Math.abs(d) * h * 10 < TOUR) {
    const deja = recal()[r.p] || 0; mem.set("carte.recal", { ...mem.get("carte.recal", {}), [r.p]: { s: Math.round((deja + d * h * 10) * 10) / 10, at: Date.now() } }); r = { ...r, lon: l.lon }; cale = l.n;
  }
  const avant = moi, dit = { ...r, at: ms, km: 0, vu: astreDe(ici) };
  // À pied, le jeu ne dit pas où tu regardes : le chemin entre deux lectures donne ta direction
  allait = null;
  if (avant && avant.p === r.p && !avant.km && ins() == null && ms - avant.at < 10 * 60e3) { const y = K.route(avant, r, rayon(r.p)); if (y.km > 0.015 && y.km < 5) allait = { cap: y.cap, at: Date.now() }; }
  moi = dit; lieu = (l && l.n) || ""; t0 = 0; console.log(`[position] lue sur ${r.p}, à ${Math.round(r.alt)} m${i ? ` (altimètre ${Math.round(i.altitude || 0)} m)` : ""}${l ? `, ${K.demi(r.lon - l.lon).toFixed(3)}° de ${l.n}` : ""}${cale ? ", carte calée" : ""}`); bus.emit("position", moi);
  return { ok: true, ...moi, cale };
}
const vole = () => { const i = ins(); return !!i && (i.speed > 3 || i.radar_altitude > 60); };
// Un astre dont personne n'a publié la rotation : deux lectures au même endroit, à dix minutes l'une de l'autre, et Helm la calcule
const MN = 60e3, PLACE = 0.03; // km : au-delà, tu as bougé
const depart = new Map();
function mesure(r, ms, haut) {
  const a = depart.get(r.p), dt = a ? ms - a.ms : 0, bouge = a && (Math.abs(a.r - r.r) > PLACE || Math.abs(a.lat - r.lat) * K.RAD * r.r > PLACE);
  if (!a || bouge || dt > 80 * MN) { depart.set(r.p, { ...r, ms }); return { dit: `${r.p}: its rotation isn't known. ${bouge ? "You moved, so we're starting over from here. " : ""}Stay where you are and ask for your position again in ten minutes: Helm will measure it` }; }
  if (dt < 8 * MN) return { dit: `${r.p}: it's too soon. Stay where you are for another ${Math.ceil((10 * MN - dt) / MN)} min, then ask for your position again` };
  const l = nomme(), m = K.rotation(a, { ...r, ms }, D.astres[r.p], l && l.p === r.p ? l.lon : 0); if (!m) { depart.set(r.p, { ...r, ms }); return { dit: `${r.p}: measurement failed, we're starting over from here. Ask for your position again in ten minutes` }; }
  mem.set("carte.mesures", { ...mem.get("carte.mesures", {}), [r.p]: { soleil: m.soleil, rayon: Math.round((r.r - haut) * 10) / 10 } }); complete(D.astres); depart.delete(r.p); return { fait: m.h };
}
// La ligne du jeu, en repère : { r, note, neuve }, ou null. Dans l'espace, rien ne tourne : l'endroit est toujours bon. Sur un astre, la longitude
// dépend de l'heure de la lecture : Helm la connaît s'il a lu la ligne lui-même, sinon il compte qu'elle vient d'être lue, et le dit
export async function repereDe(texte, s) {
  const x = K.lisPosition(texte); if (!x || !(await amorce()) || Math.hypot(...x) < 2e8) return null;
  const at = LUES.get(x.join()), r = K.surAstre(x, D.astres, [...D.sys.keys()], at || Date.now(), recal());
  if (!r) { const e = repereEspace(x, (esp && esp.s) || s); return e && { r: e, note: "Position pasted", neuve: !at }; }
  return { r: { p: r.p, lat: r.lat, lon: r.lon, alt: Math.max(0, Math.round(r.alt)) }, note: at ? `Position read ${depuisQuand(at)}` : "Only right if you just read it: the body rotates, so the longitude changes with time", neuve: !at };
}
// Ce qu'on en dit à l'écran
export function dis(r) {
  const g = guide.vers, e = g && g.xyz && (r.ok || r.espace) ? versEspace(g) : null; if (e) return toast([`${g.n}: ${K.espaceDit(e.m).join(" ")}`, ditRoute(e) || ditCiel(e)].filter(Boolean).join(" · "), "ok");
  if (r.ok) return toast(`You're on ${[r.p, K.nord(r), K.est(r)].join(" · ")}${r.cale ? ` · map aligned on ${r.cale}` : ""}`, "ok");
  if (!r.espace) return toast(r.dit, r.lv);
  if (bond && saute()) return toast(bond.vers ? `You're jumping to ${bond.vers}` : bond.a ? "You're jumping to a point the map doesn't know" : lectures.length > 1 ? "Position read, but nothing known at the end of this jump" : "Position read. Ask for it again in a few seconds: Helm will have your direction", "ok");
  const s = D.systemes.find((y) => y.id === r.s) || D.systemes[0], l = s && [...s.planetes, ...s.espace, ...s.lagrange].filter((o) => o.d != null && o.a != null).map((o) => ({ n: o.n, gm: K.ecartGm(r.espace, o) })).sort((a, b) => a.gm - b.gm)[0];
  if (l) toast(`You're in space, ${l.gm < 0.1 ? K.milliers(l.gm * 1e6) + " km" : K.fr(l.gm, 2) + " Gm"} from ${l.n} (${s.n})`, "ok"); else toast("Position read, but this system has no landmark", "warn");
}

// ------------------------------------------------------------------ tu la demandes
let attente = null, arrive = null;
const attends = (ms) => new Promise((ok) => setTimeout(() => ok(null), ms));
// Une ligne dans le chat du jeu, et ce qu'il copie. → la position lue, ou null
export const demande = () => (attente = attente || demandeLa().finally(() => { attente = arrive = null; }));
async function demandeLa() {
  if (WEB) return null; const recue = new Promise((ok) => (arrive = ok)), r = await H.keys.chat("/showlocation"), ms = Date.now();
  if (!r || r.ok === false) { toast((r && r.msg) || "Couldn't send", "warn"); return null; }
  let x = await Promise.race([recue, attends(r.demo ? 700 : 1500)]); if (x) return x;
  if (r.demo) { toast("Demo: “/showlocation” not sent", ""); return null; }
  const c = await H.app.clipboard(), p = K.lisPosition(c); if (p && p.join() !== derniere.t) { x = await lue(c, ms - 100); if (!x.ok) dis(x); return x; }
  toast("The game didn't give your position. Close the chat, then try again", "warn"); return null;
}
// Ta touche ou ton bouton de manette. À pied seulement pour la touche : aux commandes, Tab est le ping du jeu
const enJeu = () => { const f = store.frame; return !!(store.gameUp && f && f.actor && f.actor.state && !(f.game && f.game.menu_open)); };
export const aPied = () => enJeu() && !opMode(store.frame) && !aLaTourelle(store.frame);
let guette = null, dernierAppui = -1e9;
// Ta position est à relire pour bien te guider
export function aRelire(r = trajet()) { const v = guide.vers; return !!v && (r ? !r.ici.exact || r.ici.km > 25 || Date.now() - r.ici.at > 6 * 60e3 : surAstre(v.p)); }
// Ton ping lance MA POSITION, toujours : une ligne par ping, avec ou sans ALLER, sauf si tu l'as coupé
const pingSert = () => enJeu() && S("position.ping", true);
export const pingVu = () => S("position.ping", true) && PING.vus().length > 0; // Helm voit ton ping : sinon, il te parle de MA POSITION
export const motPing = () => (pingVu() ? "Send a ping" : "Ask for your position");
function regarde() {
  const pied = aPied(), sert = pingSert(), on = pied ? (S("position.touche", "tab") ? "pied" : "") : sert && PING.touche() ? "ping " + PING.touche() : ""; PING.guette(sert, pied);
  if (on !== guette) { guette = on; H.keys.guette(on === "pied", on.startsWith("ping ") ? PING.touche() : ""); }
}
function appui() { const t = performance.now(); if (!store.gameUp || t - dernierAppui < 1500) return; dernierAppui = t; demande(); }
// Fraîche : lue il y a moins de ms, et tu n'as pas volé depuis
export const fraiche = (ms = 20e3) => (!!moi && moi.km < 0.05 && Date.now() - moi.at < ms) || (!!esp && esp.libre && !esp.parti && esp.vole < 50 && Date.now() - esp.at < ms);
export const demandeSiBesoin = (ms) => (store.gameUp && !fraiche(ms) ? demande() : Promise.resolve(null));

// ------------------------------------------------------------------ ton saut quantique, d'après la télémétrie
// { etat: "cale" | "saute", de: [noms du lieu de départ], deA (sa place sur la carte), vers: nom ou "", a (la place de l'arrivée, si Helm
// l'a trouvée lui-même), doute, part: 0 à 1, cal: 0 à 1, eta (s) }. Le jeu ne nomme la destination que si une route est posée dans la
// Starmap (vu en jeu le 27/12/2026). Sans route, il donne quand même la distance : Helm cherche ce qui est à cette distance de ton départ
let bond = null, absolu = null, lectures = [], quitte = null, vuA = 0, sansNom = null;
export const saut = () => bond;
export const calibrage = () => sansNom; // le jeu calibre sans dire vers où : 0 à 1, ou null
const leSysteme = (l) => (D && D.systemes.find((y) => l[0] && norm(l[0]).startsWith(norm(y.n))) || {}).id;
const metres = (c) => c.r * 1.4 || 2e5; // jusqu'où on peut être de son centre quand le jeu dit qu'on y est
// Ce que des noms du jeu désignent sur la carte : l'astre, la station, le point de Lagrange ou le jump point
function cibleDe(l, s = leSysteme(l)) {
  const C = (D && D.cibles.get(s)) || []; for (const brut of [...l].reverse()) {
    const n = plat(brut), porte = /gateway|jump/.test(n), y = D.lieux.find((o) => o.k === norm(brut)), c = C.find((o) => (o.saut ? porte && n.includes(o.k) : o.k === n || (o.st && o.st === n) || (o.lag && n.startsWith(o.k)))) || (y && C.find((o) => o.n === y.p)); if (c) return c;
  }
  return null;
}
// Le dernier endroit connu : dans l'espace, le jeu ne nomme plus que le système. Sorti d'un jump point, tu es devant celui qui y mène
function situe(l) {
  const s = leSysteme(l), c = cibleDe(l, s) || (s && quitte && quitte.s !== s && (D.cibles.get(s) || []).find((o) => o.saut && o.a.j === quitte.s));
  if (c) quitte = { s, x: c.x, flou: metres(c), a: c.a, ms: Date.now() }; else if (s && quitte && quitte.s !== s) quitte = null;
}
// D'où part le saut : ta dernière position lue, si elle est récente, sinon le dernier endroit connu, plus ce que tu as pu voler depuis
function dOu(b) {
  const age = (o) => (b.t - o.ms) / 1000; if (absolu && age(absolu) > 0 && age(absolu) < 600) return { x: absolu.x, flou: 1e5 + 1000 * age(absolu) };
  return b.quitte && b.quitte.s === b.s && age(b.quitte) < 3600 ? { x: b.quitte.x, flou: b.quitte.flou + 800 * age(b.quitte) } : null;
}
async function devine() {
  const b = bond; if (!b || !b.total || !(await amorce()) || b !== bond) return;
  const s = b.s, C = D.cibles.get(s) || [], de = b.depart === undefined ? (b.depart = dOu(b)) : b.depart, l = lectures, mkm = (m) => K.milliers(m / 1e6);
  if (b.nomme) { const c = cibleDe([b.vers], s); if (c && de) console.log(`[position] saut vers ${b.vers}: ${mkm(b.total)} milliers de km dans le jeu, ${mkm(K.loin(c.x, de.x))} sur la carte`); return; }
  // Sans départ connu, il faut deux positions : la distance de la première est à 150 000 km près, le temps qu'elle arrive
  const r = de ? K.arrivee(de, b.total, l.length ? l[l.length - 1].x : null, C) : l.length > 1 ? K.arrivee({ x: l[0].x, flou: 0, long: 1.5e8 }, l[0].reste, l[l.length - 1].x, C) : null;
  const c = r && C.find((o) => (r.n ? o.n === r.n : o.f === r.f)), vers = !c ? "" : r.n ? c.n : `${c.n} or close by`, a = c ? c.a : r && r.x ? { s, d: Math.hypot(r.x[0], r.x[1]) / 1e9, a: -Math.atan2(r.x[1], r.x[0]) / K.RAD } : null;
  console.log(`[position] saut sans nom: ${vers || (a ? "un point sans nom" : "arrivée inconnue")}${r && r.doute ? " (sans doute)" : ""}, ${mkm(b.total)} milliers de km, départ ${de ? `connu à ${mkm(de.flou)} millier(s) de km` : "inconnu"}, ${l.length} position(s) lue(s)`);
  if (vers === b.vers && JSON.stringify(a) === JSON.stringify(b.a)) return; Object.assign(b, { vers, a, doute: !!(r && r.doute), fin: c ? c.x : r && r.x, flou: c ? metres(c) : 5e6 }); bus.emit("saut", b);
}
// Fini : arrivé, ou coupé en route, tu es à cette part du chemin. C'est de là que partira le prochain
function fini(b) {
  bond = null; lectures = []; if (b.etat !== "saute") return; absolu = null; const c = b.nomme && cibleDe([b.vers], b.s), fin = c ? c.x : b.fin, coupe = b.total && b.reste > 5e6, de = b.depart === undefined ? dOu(b) : b.depart;
  quitte = !fin || (coupe && !de) ? null : { s: b.s, x: coupe ? de.x.map((v, i) => v + (fin[i] - v) * b.part) : fin, flou: coupe ? 5e6 : c ? metres(c) : b.flou, a: coupe ? null : c ? c.a : b.a, ms: Date.now() };
  venu = quitte && !esp ? { x: quitte.x, flou: quitte.flou, s: b.s, at: Date.now() } : null; if (venu) bus.emit("espace", null);
}
// Le jeu calibre en se disant prêt (IDLE) ; ALIGNING ne vient qu'une fois le saut lancé. Il nomme la destination quand il veut bien
let etatDit = "";
const calibre = (q, s) => /ALIGNING/.test(s) || (/IDLE/.test(s) && q.calibration_ratio > 0.05);
function journalQuantum(q, s, nom) {
  const c = q ? q.calibration_ratio || 0 : 0, d = !q || !(c > 0.05 || /ALIGNING|TRAVELING/.test(s)) ? "" : `${s.replace("QUANTUM_TRAVEL_STATE_", "")}, ${c >= 0.995 ? "calibrated" : "calibrating"}, destination ${nom ? "nommée" : "sans nom"}`;
  if (d !== etatDit) { etatDit = d; if (d) console.log("[quantum] " + d); }
}
function leSaut() {
  const f = store.frame || {}, v = veh(f), q = v && v.quantum_travel, s = String((q && q.state) || ""), tr = /TRAVELING/.test(s), nom = (q && q.destination && q.destination.display_name) || "", t = performance.now();
  const cale = !tr && !!nom && calibre(q, s); journalQuantum(q, s, nom);
  const muet = !tr && !nom && calibre(q || {}, s) && q.calibration_ratio < 0.995 ? q.calibration_ratio : null, change = (muet == null) !== (sansNom == null); sansNom = muet;
  if (!tr && !cale) { if (bond) { fini(bond); bus.emit("saut", null); } else if (change) bus.emit("saut", null); }
  if (tr && (esp || venu)) { esp = venu = null; traces = []; bus.emit("espace", null); }
  if (!tr && t - vuA > 1000) { vuA = t; if (D) situe(chemin(f)); else if (q) amorce(); }
  if (!tr && !cale) return;
  const neuf = !bond || (nom && bond.vers !== nom), l = chemin(f); if (neuf) bond = { de: [...l, ...(moi ? [moi.p] : [])], deA: quitte && quitte.a, quitte, s: leSysteme(l) || (quitte && quitte.s), vers: nom, nomme: !!nom, a: null, total: 0, t: Date.now() };
  const reste = tr ? Number(q.remaining_distance_m) || 0 : 0, premier = !bond.total && reste > 0; bond.total = Math.max(bond.total, reste);
  Object.assign(bond, { reste, etat: tr ? "saute" : "cale", cal: q.calibration_ratio || 0, eta: tr && Number.isFinite(q.eta_seconds) ? q.eta_seconds : null, part: tr && bond.total ? 1 - reste / bond.total : 0 });
  if (neuf) bus.emit("saut", bond); if (premier) devine();
}

// ------------------------------------------------------------------ entre deux lectures
export function oublie() { if (!moi) return; moi = null; allait = null; bus.emit("position", null); }
function avance() {
  if (!moi) return; const t = performance.now(); if (t - t0 < 250) return; const dt = t0 ? Math.min(2, (t - t0) / 1000) : 0; t0 = t;
  if (saute()) return oublie(); // un saut quantique : elle ne vaut plus rien
  const a = astreDe(chemin(store.frame || {})); if (a !== moi.vu) { if (a && a !== moi.p) return oublie(); moi.vu = a; }
  const n = nomme(); if (n && n.n !== lieu) { lieu = n.n; if (n.p === moi.p && K.route(moi, n, rayon(moi.p)).km > Math.max(LOIN, moi.km * 0.3)) return oublie(); }
  const i = ins(), c = cap(); if (!dt || !i || c == null || !(i.speed > 1)) return;
  const haut = Number.isFinite(i.altitude) && i.altitude !== 0 ? i.altitude : moi.alt || 0, km = (Math.sqrt(Math.max(0, i.speed ** 2 - (i.vertical_speed_indicator || 0) ** 2)) * dt) / 1000;
  moi = { ...moi, ...K.plusLoin(moi, c, km, rayon(moi.p) + haut / 1000), alt: haut, km: moi.km + km };
}

// ------------------------------------------------------------------ ce qu'on en tire
// D'où tu pars sur cet astre : ta position lue, sinon le lieu que le jeu nomme, sinon null
export function depuis(p) {
  if (moi && moi.p === p) return { lat: moi.lat, lon: moi.lon, alt: moi.alt, n: "Your position", exact: true, at: moi.at, km: moi.km };
  const l = nomme(); return l && l.p === p ? l : null;
}
export const exacte = () => (moi ? depuis(moi.p) && { p: moi.p, ...depuis(moi.p) } : null);
export const depuisQuand = (at) => { const s = Math.max(0, Math.round((Date.now() - at) / 1000)); return s < 60 ? `${s} s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`; };
// ------------------------------------------------------------------ dans l'espace
// Ta dernière position lue, en mètres depuis l'étoile : { x, at, s (le système), libre (loin de tout astre), vole (mètres volés depuis), parti
// (le jeu te dit ailleurs) }. Le jeu n'y donne ni cap ni orientation : rien n'avance tout seul, chaque lecture remet tout à jour.
// venu : où ton dernier saut t'a laissé, à flou mètres près, tant que tu n'as pas relu ta position
let esp = null, traces = [], espT = 0, calcul = null, venu = null;
function garde(x, at, s, libre) {
  const y = s || (esp && esp.s) || (quitte && quitte.s) || ""; if (esp && esp.s !== y) traces = []; else if (esp && K.loin(esp.x, x) > 1) traces = [{ x: esp.x, at: esp.at }, ...traces].slice(0, 6);
  venu = null; esp = { x, at, s: y, libre, vole: 0, parti: false, ici: chemin(store.frame || {}).join("|") }; espT = 0; if (libre) console.log("[position] read in space"); bus.emit("espace", esp);
}
function derive() {
  const t = performance.now(); if (t - espT < 250) return; const dt = espT ? Math.min(2, (t - espT) / 1000) : 0, i = ins(); espT = t;
  if (i && i.speed > 1) esp.vole += i.speed * dt; if (chemin(store.frame || {}).join("|") !== esp.ici) esp.parti = true;
}
export const espace = () => (esp && esp.libre && !esp.parti ? esp : null);
export const auxCommandes = () => !!ins();
const points = (s) => ((D && D.cibles.get(s)) || []).filter((c) => c.q);
// Un point de l'espace, tel qu'un repère le garde : l'astre le plus proche, et les km de son centre. null si le système n'est pas connu
export function repereEspace(x, s) { const c = K.plusPres(x, points(s).filter((o) => o.a.p && (!o.lune || K.loin(x, o.x) < 1.5e8))); return c && { p: c.c.n, lat: 0, lon: 0, alt: 0, dist: Math.max(1, Math.round(c.m / 1000)), xyz: x.map((v) => Math.round(v)) }; }
// D'où y aller : le point de saut le plus proche d'un repère de l'espace, { n, m, x } ou null
export function pres(r) { const c = D && K.plusPres(r.xyz, points(D.sys.get(r.p))); return c ? { n: c.c.q, m: c.m, x: c.c.x } : null; }
// De ta dernière position lue à un repère de l'espace : ce que rend versPoint, et { la, saute (le point où sauter d'abord), relire, at }. null sans position.
// À la sortie d'un saut, avant de la relire : la distance seule, arrondie, avec estime
const sauterVers = (x, m, p) => (p && m > p.m * 1.5 && K.loin(x, p.x) > 2e7 ? p.n : "");
export function versEspace(v = guide.vers) {
  if (!v || !v.xyz || !D) return null;
  if (!esp && venu && venu.s === D.sys.get(v.p)) { const m = K.loin(venu.x, v.xyz), s = sauterVers(venu.x, m, pres(v)); return s || venu.flou < m * 0.5 ? { m: K.arrondi(m), axe: null, tourne: "", pres: null, la: false, saute: s, relire: true, estime: true, at: venu.at } : null; }
  if (!esp || esp.s !== D.sys.get(v.p)) return null;
  if (!calcul || calcul.e !== esp || calcul.v !== v) {
    const C = points(esp.s), ici = K.plusPres(esp.x, C.filter((c) => c.a.p)), ciel = C.filter((c) => c.ciel && (!c.lune || (ici && c.f === ici.c.f && ici.m < 3e8))).map((c) => ({ n: c.q, x: c.x }));
    const r = K.versPoint(esp.x, v.xyz, ciel, traces.filter((o) => esp.at - o.at < 10 * 60e3 && K.loin(o.x, esp.x) < 5000 + 3 * (esp.at - o.at)).map((o) => o.x)), p = pres(v);
    calcul = { e: esp, v, r: { ...r, la: r.m < 500, saute: sauterVers(esp.x, r.m, p) } }; // plus vite que 3 km/s entre deux lectures : un saut, pas ta route
  }
  const r = calcul.r; return { ...r, at: esp.at, relire: esp.parti || Date.now() - esp.at > 6 * 60e3 || esp.vole > Math.max(2000, r.m * 0.3) };
}
// Ta route, d'après tes deux dernières positions lues ; et où regarder, d'après le ciel
export const ditRoute = (r) => (r.la ? "You're here" : r.axe == null ? "" : r.axe < EN_FACE ? "On course" : r.axe > 90 ? "You're moving away" : r.tourne ? `${Math.round(r.axe)}° off, correct toward ${r.tourne}` : `${Math.round(r.axe)}° off`);
export const ditCiel = (r) => { const p = r.pres; return !p ? "" : p.a < 2 ? `Straight at ${p.n}` : p.vers ? `${Math.round(p.a)}° from ${de(p.n)}, toward ${p.vers}` : p.et ? `${Math.round(p.a)}° from ${de(p.n)} and ${Math.round(p.et.a)}° from ${de(p.et.n)}` : `${Math.round(p.a)}° from ${de(p.n)}`; };

// De toi au repère suivi : { km, cap (azimut), ici (d'où c'est mesuré), regarde (où tu vas, ou null) } ou null
export function trajet() {
  const v = guide.vers, d = v && !v.xyz && depuis(v.p), r = d && rayon(v.p); if (!r) return null;
  const c = cap(); return { ...K.route(d, v, r), ici: d, regarde: c != null ? c : allait && Date.now() - allait.at < 20e3 ? allait.cap : null };
}
export const surAstre = (p) => astreDe(chemin(store.frame || {})) === p; // le jeu te dit sur cet astre, sans dire où
export function va(x) { guide.vers = x && (x.xyz || (x.lat != null && x.dist == null)) ? x : null; bus.emit("guide", guide.vers); if (guide.vers) amorce(); }

export function initPosition() {
  if (WEB || !H.carte) return;
  H.carte.onPosition((x) => lue(x.t, x.ms).then((r) => { if (!guide.vers || guide.vers.xyz || !r.ok) dis(r); if (arrive) arrive(r); }));
  H.carte.onChange(() => { lit = null; cle = ""; if (D) amorce(); });
  bus.on("frame", () => { leSaut(); if (moi) avance(); if (esp) derive(); regarde(); });
  bus.on("jeu", (on) => { if (!on) { oublie(); esp = venu = null; traces = []; regarde(); } });
  bus.on("settings", () => { guette = null; regarde(); }); PING.initPing(() => { if (pingSert()) appui(); });
  H.keys.onTouche(() => { if (aPied()) appui(); else PING.fait(); }); bus.on("bouton-position", appui);
}
