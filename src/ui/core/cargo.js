// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › CARGO : tes livraisons, ta tournée en cours, et ce qu'Iris en dit. L'écran est dans modules/cargo.js, le calcul dans
// core/soute-calcul.js, la forme des soutes dans core/soute-plan.js, la lecture du journal dans services/fret.js. Rien n'est envoyé
// au jeu : c'est toi qui portes les caisses.
// Mémoire : « cargo » { vaisseau, bord : celui où tu étais en le choisissant, porte : { vaisseau: son sens }, module : { vaisseau: ses modules }, sans : { vaisseau|modules : [les
// soutes où rien ne va] }, infos : { livraison: { de, vers, max, c } }, m : [tes ajouts] } et
// « cargo.t » : la tournée (lots, arrêts, étapes, fait : arrêts finis, passe : les arrêts d'avant le dernier calcul, livres : les SCU
// livrés, parties : leurs caisses). max : la plus grosse caisse ; c : des caisses comptées à la main (« 15x32 1x16 »).
import { bus, mem, plat, WEB } from "./util.js";
import { store } from "./store.js";
import { lieux, lieuDe, contratDe } from "../data/decks.js";
import * as R from "./regle-vaisseau.js";
import { tournee, gene, possibles, caisses, lis, ecris, compte, aMoi } from "./soute-calcul.js";
import { plan, versVaisseau, versGrille, endroit as place, appelle } from "./soute-plan.js";

const H = window.helm;
export const PORTES = [["auto", "Automatique", "Les vraies portes quand Helm les connaît, sinon l'allée entre deux soutes, ou l'arrière"], ["arriere", "À l'arrière", ""], ["avant", "À l'avant", ""], ["gauche", "Côté gauche", ""], ["droite", "Côté droit", ""], ["partout", "De partout", "Seule une caisse posée dessus gêne"]];
export const memeLieu = (a, b) => { const x = plat(a), y = plat(b), c = (s) => (/^(hur|cru|arc|mic|pyr\d) l ?\d/.exec(s) || [""])[0].replace(/ /g, ""); const u = x.replace(/ /g, ""), v = y.replace(/ /g, ""); /* « Area18 » et « Area 18 » */ return !!u && !!v && (u === v || (c(x) && c(x) === c(y)) || (Math.min(u.length, v.length) > 5 && (u.includes(v) || v.includes(u)))); };
const VAGUE = /\bsystem$/i; // « Nyx System » : le jeu ne dit pas où
export const lieuCourt = (s) => String(s).replace(/^((?:HUR|CRU|ARC|MIC)-L\d) .*$/, "$1");

// ------------------------------------------------------------------ ce que tu as réglé
const mien = () => ({ vaisseau: "", bord: null, porte: {}, module: {}, sans: {}, infos: {}, m: [], ...(mem.get("cargo", {}) || {}) });
const garde = (o) => { mem.set("cargo", { ...mien(), ...o }); bientot(); };
let missions = [], lu = false, soute = null, conf = null, T = mem.get("cargo.t", null), calcul = false, non = "", souci = "", jeton = 0, pas = -1; // pas : la caisse guidée, -1 : vue d'ensemble

// Toutes les livraisons : celles du journal, celles du contrat suivi, et les tiennes → { k, id, t, q, scu, de, vers, vague, max, fini, mien }
export function livraisons() {
  const { infos, m } = mien(), out = [];
  for (const x of missions) {
    const aToi = m.filter((y) => y.id === x.id);
    if (!aToi.length) for (const o of x.l) { const k = x.id + "|" + o.k, i = infos[k] || {}, vague = VAGUE.test(o.vers); out.push({ k, id: x.id, t: x.t, q: o.q, scu: o.scu, de: i.de || "", vers: i.vers || (vague ? "" : o.vers), vague: vague ? o.vers : "", max: i.max || 0, c: i.c || "", fini: x.fini || o.fait >= o.scu }); }
    for (const y of aToi) out.push({ ...y, t: x.t, mien: true, fini: x.fini || x.l.some((o) => o.fait >= o.scu && o.scu === y.scu && plat(o.q) === plat(y.q)) });
  }
  for (const y of m) if (!y.id) out.push({ ...y, t: "", mien: true, fini: false });
  return out;
}
// Les contrats dont le jeu n'a donné que le titre
export const muettes = () => missions.filter((x) => !x.fini && !x.l.length && !mien().m.some((y) => y.id === x.id));
export const livree = (x) => x.fini || (!!T && (T.livres[x.k] || 0) >= x.scu);
const prete = (x) => !livree(x) && x.scu > 0 && x.de && x.vers && !memeLieu(x.de, x.vers);
export const incompletes = () => livraisons().filter((x) => !livree(x) && !dansT(x) && !prete(x));

let dernier = 0;
export function ajoute(o) { const x = { k: "m" + Date.now().toString(36) + dernier++, id: "", q: "", scu: 0, de: "", vers: "", max: 0, c: "", ...o }; garde({ m: [...mien().m, x].slice(-60) }); return x.k; }
// Un lieu de ramassage vaut pour toute la mission, tant que ses autres livraisons n'en ont pas
export function regle(k, o) {
  const m = mien(), x = livraisons().find((y) => y.k === k); if (!x) return;
  if (o.scu && o.scu !== x.scu && o.c == null) o = { ...o, c: "" }; // une autre quantité : le compte à la main ne vaut plus
  const pareils = o.de && x.id ? livraisons().filter((y) => y.id === x.id && y.k !== k && !y.de).map((y) => y.k) : [];
  const met = (c, v) => { const i = m.m.findIndex((y) => y.k === c); if (i >= 0) m.m[i] = { ...m.m[i], ...v }; else m.infos[c] = { ...m.infos[c], ...v }; };
  met(k, o); for (const c of pareils) met(c, { de: o.de });
  garde({ m: m.m, infos: m.infos });
}
export function retire(k) {
  const m = mien(), x = livraisons().find((y) => y.k === k) || missions.find((y) => y.id === k); if (!x) return;
  if (x.mien) return garde({ m: m.m.filter((y) => y.k !== k) });
  H.fret.retire(x.id); garde({ m: m.m.filter((y) => y.id !== x.id) });
}

if (T && !T.l) T = null; // gardée par une version plus ancienne : ses places ne se lisent plus

// ------------------------------------------------------------------ la soute
// Sans rien, celle de la tournée. HANGAR donne la sienne : les réglages se gardent par modèle, et la tournée les retrouve
export const porteDe = (s = soute) => { const p = s && mien().porte[s.slug]; return { bout: "auto", cote: "gauche" }[p] || p || "auto"; };
// Ce que ses modules permettent : un seul par emplacement → [{ id, nom, scu }]. Sans module à soute : une seule possibilité
export function montages(s = soute) {
  if (!s) return [];
  let r = [{ id: "", nom: "Aucun", l: s.l }]; const lieux = new Map(); for (const m of s.modules) lieux.set(m.lieu, [...(lieux.get(m.lieu) || []), m]);
  for (const l of lieux.values()) r = r.flatMap((x) => [x, ...l.map((m) => ({ id: x.id ? x.id + "|" + m.nom : m.nom, nom: x.id ? x.nom + " + " + m.nom : m.nom, l: [...x.l, ...m.l] }))]);
  return r.map((x) => ({ ...x, scu: x.l.reduce((a, g) => a + g.lu * g.lv * g.lh, 0) }));
}
// Celui que tu as choisi, sinon celui qui porte le plus
export const moduleDe = (s = soute) => { const l = montages(s), m = s && mien().module[s.slug]; return (l.find((x) => x.id === m) || l.reduce((a, b) => (b.scu > a.scu ? b : a), l[0]) || { id: "" }).id; };
// Celui que tu as noté toi-même : son nom, « Sans module », ou rien
export const moduleNote = (slug) => { const m = mien().module[slug]; return m == null ? "" : m ? m.split("|").join(" + ") : "Sans module"; };
// La soute telle qu'elle est réglée : { cle, slug, mod, porte, sans, l : ses grilles, G, S, total, place }
export function laSoute(s = soute) {
  if (!s) return null;
  const mod = moduleDe(s), porte = porteDe(s), sans = mien().sans[s.slug + "|" + mod] || [], { l } = montages(s).find((x) => x.id === mod) || s, cle = [s.slug, mod, porte, sans.join(), l.map((g) => (g.p || "-")[0]).join("")].join("/");
  if (s === soute && conf && conf.cle === cle && conf.de === s) return conf;
  const c = { cle, de: s, slug: s.slug, mod, porte, sans, l, ...plan(l, porte, sans) }; if (s === soute) conf = c;
  return c;
}
// Celle de la tournée affichée : elle garde la sienne, même quand tu viens d'en choisir une autre
let deT = null;
export function souteT() {
  if (!T) return laSoute(); if (soute && laSoute().cle === T.cle) return laSoute();
  if (!deT || deT.l !== T.l) deT = { cle: T.cle, slug: T.slug, mod: T.mod, porte: T.porte, sans: T.sans, l: T.l, ...plan(T.l, T.porte, T.sans) };
  return deT;
}
export const vaisseau = () => soute && { ...soute, total: laSoute().total };
export const tailles = () => { const l = soute ? possibles(laSoute().G) : []; return l.length ? l : [32, 24, 16, 8, 4, 2, 1]; }; // celles qui entrent dans ce vaisseau
export const caisseMax = (x) => Math.min(x.max || Math.min((T && T.cap) || 32, x.plaf || 32), tailles()[0]);
const melangees = (x) => { const l = !x.c && !x.max && T && T.melange && T.melange[x.k] ? lis(T.melange[x.k]) : []; return l.reduce((a, s) => a + s, 0) === x.scu ? l : null; };
export const caissesDe = (x) => (x.c ? lis(x.c) : melangees(x) || caisses(x.scu, caisseMax(x), tailles()));
// Sa soute ne se lit pas : on garde celui d'avant, et l'écran dit pourquoi
export async function choisisVaisseau(slug) { const avant = mien().vaisseau || ""; garde({ vaisseau: slug, bord: R.modeleIci() }); const r = await lisSoute(true); if (r && !r.ok) garde({ vaisseau: avant }); return r; }
export const choisisPorte = (v, s = soute) => { if (s) garde({ porte: { ...mien().porte, [s.slug]: v } }); };
export const choisisModule = (v, s = soute) => { if (s) garde({ module: { ...mien().module, [s.slug]: v } }); };
// Une soute où rien ne va, ou de nouveau ouverte
export function ferme(i, de = soute) { const c = laSoute(de), s = c && c.S[i]; if (!s || c.S.length < 2) return; const k = c.slug + "|" + c.mod, l = c.sans.includes(s.nom) ? c.sans.filter((n) => n !== s.nom) : [...c.sans, s.nom]; if (l.length < c.S.length) garde({ sans: { ...mien().sans, [k]: l } }); }
// La soute que l'écran montre en grand : « cette partie-là », dit à Iris
let vueS = "", vueI = -1;
const quelle = () => (soute ? soute.slug + "|" + moduleDe() : "");
export const regarde = (i, de) => { vueI = i; vueS = de; };
export const regardee = () => (vueI >= 0 && vueS === quelle() ? vueI : -1);
// Tu montes dans un autre vaisseau que celui de ton choix : la tournée passe sur lui. Pas s'il porte moins de 8 SCU (une navette, un
// véhicule), ni avec des caisses à bord
async function suisVaisseau() {
  const la = R.modeleIci(), m = mien(), note = () => mem.set("cargo", { ...mien(), bord: la }); if (!la || la === m.bord) return;
  if (!m.vaisseau || !m.bord || la === m.vaisseau || aBord().length) return note(); // sans bord : choisi à pied, ou avant de savoir où tu étais
  const r = await H.hangar.grilles(la).catch(() => null), n = r && r.ok ? [...r.l, ...r.modules.flatMap((x) => x.l)].reduce((a, g) => a + g.lu * g.lv * g.lh, 0) : 0;
  if (mien().vaisseau !== m.vaisseau || R.modeleIci() !== la) return; if (n < 8) return note();
  garde({ vaisseau: "", bord: la });
}
// Une livraison dite à Iris, à finir dans sa fenêtre : { de, l : ses lignes }. Sans rien : rend celle qui attend
let aFinir = null;
export function prepare(f) { if (f) { aFinir = f; return null; } const x = aFinir; aFinir = null; return x; }
export const bordDe = (k) => !!T && aBord().some((c) => T.lots[c.lot].k === k);
// Celui que tu as choisi, sinon celui que tu pilotes. Des caisses à bord : on n'en change pas tout seul.
// Deux lectures à la fois : la dernière demandée gagne, et rien ne passe devant ton choix pendant qu'il se lit
let voulu = "", choix = 0;
async function lisSoute(force = false) {
  if (!force && choix) return;
  const m = mien(), veut = (!force && aBord().length && T && T.slug) || m.vaisseau || R.modeleIci() || (T && T.slug) || "";
  if (!veut) return;
  if (!force && soute && aBord().length && T.slug !== soute.slug) return; // tu viens d'en choisir un autre : son plan arrive
  voulu = veut; if (soute && soute.slug === veut) return;
  if (force) choix++;
  const r = (await H.hangar.grilles(veut).catch(() => null)) || { ok: false };
  if (force) choix--;
  if (voulu !== veut) return r;
  if (r.ok) { soute = r; souci = ""; bientot(); } else { souci = r.msg || "fiche introuvable"; bus.emit("cargo"); }
  return r;
}

// ------------------------------------------------------------------ la tournée
const cle = (c) => [c.lot, c.g, c.x, c.y, c.z].join("-");
export const tour = () => T;
export const etat = () => ({ calcul, non, souci });
// Les caisses à bord en arrivant à l'arrêt n (0 : le premier du plan)
export function aBord(n = T ? T.fait : 0) {
  if (!T) return [];
  let a = T.bord; for (let i = 0; i < n && i < T.etapes.length; i++) { const s = new Set(T.etapes[i].sort.map(cle)); a = a.filter((c) => !s.has(cle(c))).concat(T.etapes[i].entre); }
  return a;
}
export const numero = (n) => (T ? T.passe.length + n + 1 : n + 1);
export const arret = (n = T ? T.fait : 0) => (T && T.arrets[n]) || null;
export const enCours = () => !!(T && T.fait < T.arrets.length);
export const scu = (l) => l.reduce((a, c) => a + c.s, 0);
export const sortieDe = (lot) => T.arrets.findIndex((a) => a.poses.includes(lot));
export const yEst = (n) => { const a = arret(n); return !!a && lieux(store.frame).some((x) => memeLieu(x, a.ou)); };
const dansT = (x) => !!T && T.lots.some((l) => l.k === x.k && l.de === x.de && l.vers === x.vers && (l.max || 0) === (x.max || 0) && (l.c || "") === (x.c || "") && l.tout === x.scu);

// Faut-il refaire le plan ? Une livraison de plus ou changée, une disparue, un autre vaisseau, une autre porte
let distances = false; // elles viennent d'arriver, après un plan fait sans elles
function perime() {
  const p = livraisons().filter(prete);
  if (!T) return p.length > 0;
  if (distances && enCours()) return true;
  if (!enCours()) return p.length > 0;
  if (soute && T.cle !== laSoute().cle) return true;
  const tous = new Map(livraisons().map((x) => [x.k, x]));
  return p.some((x) => !dansT(x)) || T.lots.some((l, i) => { const x = tous.get(l.k); return sortieDe(i) >= T.fait && !(x && (x.fini || dansT(x))); });
}

async function refais() {
  const moi = ++jeton;
  // Pas encore lu : sans les missions, la tournée en cours aurait l'air abandonnée
  if (!lu || !soute || !perime()) { if (calcul) { calcul = false; bus.emit("cargo"); } return; }
  // Tournée finie : la suivante part de rien, et tes ajouts déjà livrés s'en vont
  const finie = !enCours();
  if (finie && T) { const m = mien(); mem.set("cargo", { ...m, m: m.m.filter((y) => y.id || !((T.livres[y.k] || 0) >= y.scu)) }); }
  const tous = livraisons(), la = new Map(tous.map((x) => [x.k, x])), livres = {}, parties = {}; if (T) for (const [k, n] of Object.entries(T.livres)) if (la.has(k)) { livres[k] = n; parties[k] = (T.parties && T.parties[k]) || []; }
  // Ce qui est à bord reste où il est ; le reste se replace autour
  const ici = laSoute(), la0 = !finie && T.slug === soute.slug && T.mod === ici.mod, avantG = la0 && T.cle !== ici.cle ? souteT().G : null; // une autre porte : les mêmes caisses, vues de là
  const a = !la0 ? [] : !avantG ? aBord() : aBord().map((c) => ({ ...c, ...versGrille(versVaisseau(c, avantG[c.g]), ici.G[c.g]) }));
  const passe = finie ? [] : [...T.passe, ...T.arrets.slice(0, T.fait).map(resumeArret)], idx = [...new Set(a.map((c) => c.lot))].filter((i) => la.has(T.lots[i].k) && !la.get(T.lots[i].k).fini);
  const abord = idx.map((i) => { const x = la.get(T.lots[i].k); return { ...T.lots[i], de: x.de, vers: x.vers, max: x.max || 0, c: x.c || "", tout: x.scu, abord: true, scu: scu(a.filter((c) => c.lot === i)) }; });
  const deja = (k) => (livres[k] || 0) + abord.filter((l) => l.k === k).reduce((s, l) => s + l.scu, 0);
  // Comptées à la main : celles qui restent, sans les livrées ni celles qui sont à bord
  const comptees = (x) => { if (!x.c) return null; const l = lis(x.c); for (const s of [...(parties[x.k] || []), ...a.filter((c) => idx.includes(c.lot) && T.lots[c.lot].k === x.k).map((c) => c.s)]) if (l.includes(s)) l.splice(l.indexOf(s), 1); return l.reduce((n, s) => n + s, 0) === x.scu - deja(x.k) ? l : null; };
  const lots = [...abord, ...tous.filter(prete).map((x) => ({ k: x.k, id: x.id, q: x.q, tout: x.scu, scu: x.scu - deja(x.k), de: x.de, vers: x.vers, max: x.max || 0, plaf: x.plaf || 0, c: x.c || "", fixe: comptees(x) })).filter((x) => x.scu > 0)];
  distances = false;
  if (!lots.length) { T = null; pas = -1; non = ""; mem.set("cargo.t", null); return bus.emit("cargo"); }
  calcul = true; non = ""; bus.emit("cargo");
  const noms = []; const rang = (n) => { let i = noms.findIndex((x) => memeLieu(x, n)); if (i < 0) i = noms.push(n) - 1; return i; };
  const L = lots.map((x) => ({ ...x, vers: rang(x.vers), de: x.abord ? 0 : rang(x.de) }));
  // Les prix pas encore sur ce PC, et UEX qui ne répond pas : la soute se range quand même, et l'ordre des arrêts est revu à leur arrivée
  const demande = H.prix.distances(noms, lieux(store.frame)).catch(() => null); let tard = false;
  demande.then((x) => { if (tard && x && x.ok && moi === jeton) { distances = true; bientot(); } });
  const D = await Promise.race([demande, new Promise((ok) => setTimeout(ok, 5000, null))]), k = noms.length; tard = !D; const vide = Array.from({ length: k }, () => Array(k).fill(20)), gm = D && D.ok ? D.gm : vide;
  const bord = a.filter((c) => idx.includes(c.lot)).map((c) => ({ ...c, lot: idx.indexOf(c.lot) }));
  const r = await tournee(L, { G: ici.G, gm, depuis: D && D.ok ? D.depuis : Array(k).fill(0), bord, suite: () => moi === jeton });
  if (moi !== jeton || !r) return;
  calcul = false;
  if (r.non) { non = r.non; return bus.emit("cargo"); }
  // Une couleur par lieu de livraison, qui ne change pas quand le plan change
  const teintes = {}, avant = (!finie && T.teintes) || {}; for (const x of r.arrets) if (x.poses.length) teintes[noms[x.ou]] = null;
  for (const n in teintes) if (avant[n] != null) teintes[n] = avant[n];
  for (const n in teintes) if (teintes[n] == null) { let i = 0; while (Object.values(teintes).includes(i)) i++; teintes[n] = i; }
  // Au même lieu, une nuance par marchandise, dans l'ordre où elles arrivent : elle ne change pas non plus
  const nuances = {}; for (const n in teintes) nuances[n] = [...((!finie && T.nuances && T.nuances[n]) || [])];
  for (const l of r.lots) { const x = nuances[noms[l.vers]]; if (x && !x.includes(l.q)) x.push(l.q); }
  const melange = {}; if (r.mix) for (const l of r.lots.filter(aMoi)) melange[l.k] = [...(melange[l.k] || []), ...l.boites]; for (const c in melange) melange[c] = ecris(compte(melange[c]));
  T = { melange, slug: soute.slug, nom: soute.nom, cle: ici.cle, mod: ici.mod, porte: ici.porte, sans: ici.sans, l: ici.l, teintes, nuances, at: Date.now(), lots: r.lots.map(({ boites, fixe, ...l }) => ({ ...l, vers: noms[l.vers], de: noms[l.de] })), arrets: r.arrets.map((x) => ({ ...x, ou: noms[x.ou], gm: D && D.ok && (lieux(store.frame).length || x !== r.arrets[0]) ? Math.round(x.gm) : null })), etapes: r.etapes, bouge: r.bouge, cap: r.cap, fait: 0, passe, livres, parties, bord };
  pas = -1; note();
}
const note = () => { mem.set("cargo.t", T); bus.emit("cargo"); };
let t0 = 0;
const bientot = () => { clearTimeout(t0); t0 = setTimeout(() => refais().catch((e) => { calcul = false; console.error("[cargo]", e); }), 80); bus.emit("cargo"); };
// « Charge 24 Waste, 16 Corundum » : les quantités d'un arrêt, par marchandise
export const quantites = (l) => { const m = new Map(); for (const i of l) { const x = T.lots[i]; m.set(x.q, (m.get(x.q) || 0) + x.scu); } return [...m].map(([q, n]) => ({ q, n })); };
const resumeArret = (a) => ({ ou: a.ou, poses: quantites(a.poses), montes: quantites(a.montes) });

// Fini ici : ce qui descend est livré, ce qui monte est à bord. → vrai si c'était le dernier arrêt
export function fait() {
  if (!enCours()) return false;
  for (const i of T.arrets[T.fait].poses) { const l = T.lots[i]; T.livres[l.k] = (T.livres[l.k] || 0) + l.scu; }
  const parties = { ...T.parties }; for (const c of T.etapes[T.fait].sort) { const k = T.lots[c.lot].k; parties[k] = [...(parties[k] || []), c.s]; }
  T = { ...T, parties, fait: T.fait + 1 }; pas = -1; note(); bientot();
  return !enCours();
}
// Appuyé trop tôt : l'arrêt précédent redevient celui en cours
export function defait() {
  if (!T || !T.fait) return;
  const livres = { ...T.livres }; for (const i of T.arrets[T.fait - 1].poses) { const l = T.lots[i]; livres[l.k] -= l.scu; if (livres[l.k] <= 0) delete livres[l.k]; }
  const parties = { ...T.parties }; for (const c of T.etapes[T.fait - 1].sort) { const k = T.lots[c.lot].k, l = [...(parties[k] || [])], i = l.lastIndexOf(c.s); if (i >= 0) l.splice(i, 1); parties[k] = l; }
  T = { ...T, livres, parties, fait: T.fait - 1 }; pas = -1; note();
}
// Tout reprendre à zéro : la soute est vide, plus rien n'est livré ni à bord
export function recommence() { T = null; pas = -1; non = ""; mem.set("cargo.t", null); bientot(); }
// Le journal dit que tout est livré ici, et il n'y a rien à charger : l'arrêt est fini
function suisJournal() {
  const a = arret(); if (!a || a.montes.length || !a.poses.length) return;
  const tous = new Map(livraisons().map((x) => [x.k, x]));
  if (a.poses.every((i) => { const x = tous.get(T.lots[i].k); return x && x.fini; })) { fait(); bus.emit("cargo-fait"); }
}

// ------------------------------------------------------------------ les caisses d'un arrêt, dans l'ordre où les porter
// Gauche, droite, avant, arrière : ceux du vaisseau
export function endroit(c) {
  const p = souteT(), g = p && p.G[c.g]; if (!g) return "";
  // Plusieurs soutes : on dit laquelle, sauf si tout tient dans la grande
  if (faits.t !== T || faits.p !== p) { const s = p.S.map((x, i) => i).sort((x, y) => p.S[y].scu - p.S[x].scu)[0]; faits = { t: T, p, plus: p.S.length > 1 && (p.S[s].scu < (p.total * 2) / 3 || (!!T && [T.bord, ...T.etapes.map((e) => e.entre)].some((l) => l.some((b) => p.G[b.g] && p.G[b.g].s !== s)))) }; }
  const nom = faits.plus ? appelle(p.S[g.s]) : ""; return [nom, place(c, p) || (nom ? "" : "au centre"), c.z ? "par-dessus" : ""].filter(Boolean).join(", ");
}
export const souteDe = (c) => { const p = souteT(), g = p && p.G[c.g]; return g ? g.s : -1; };
// → [{ type : "bouge" | "sort" | "entre", n, s, q, ou, c : [les caisses], lot }]
let faits = {}; // gardé pour la tournée affichée : rien n'est recalculé tant qu'elle ne change pas
export function groupes(n = T ? T.fait : 0) {
  const e = T && T.etapes[n]; if (!e) return [];
  const p0 = souteT(); if (!p0) return []; if (faits.t === T && faits.e === e && faits.g === p0) return faits.l;
  const G = p0.G, out = [], nom = (c) => [c.lot, c.s, endroit(c)].join("|");
  // L'une après l'autre, sans se gêner, et les pareilles à la suite
  const file = (l, peut) => { const r = [], reste = [...l]; let k = ""; while (reste.length) { const c = reste.find((x) => nom(x) === k && peut(x, reste)) || reste.find((x) => peut(x, reste)) || reste[0]; k = nom(c); r.push(c); reste.splice(reste.indexOf(c), 1); } return r; };
  const soutes = (a, b) => G[a.g].s - G[b.g].s; // une soute après l'autre
  const sors = (l) => file([...l].sort((a, b) => soutes(a, b) || a.g - b.g || b.y + b.l - (a.y + a.l) || b.z - a.z), (c, reste) => !reste.some((b) => gene(c, b, G)));
  for (const [type, l] of [["bouge", sors(e.bouge)], ["sort", sors(e.sort)], ["entre", file([...e.entre].sort(soutes), (c, reste) => !reste.some((b) => gene(b, c, G)))]]) for (const c of l) {
    const p = out[out.length - 1];
    if (p && p.type === type && nom(p.c[0]) === nom(c)) { p.n++; p.c.push(c); } else out.push({ type, n: 1, s: c.s, q: T.lots[c.lot].q, ou: endroit(c), c: [c], lot: c.lot });
  }
  Object.assign(faits, { t: T, e, g: p0, l: out });
  return out;
}
export const guide = () => pas;
export function guideVers(i) { const n = groupes().length; pas = Math.max(-1, Math.min(n - 1, i)); bus.emit("cargo"); return pas; }

// ------------------------------------------------------------------ ce qu'Iris en dit
const enListe = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l[l.length - 1]);
const maj1 = (s) => s.replace(/^./, (c) => c.toUpperCase());
const dits = (l) => enListe(quantites(l).map(({ q, n }) => `${n} SCU de ${q}`));
const quoiIci = (a) => [a.poses.length ? `on décharge ${dits(a.poses)}` : "", a.montes.length ? `on charge ${dits(a.montes)}` : ""].filter(Boolean).join(", puis ");
const VERBE = { bouge: "à sortir d'abord, et à remettre", sort: "à descendre", entre: "" };
const caisseDite = (g) => { const n = `${g.n > 1 ? g.n + " caisses" : "une caisse"} de ${g.s}, ${g.q}`; return g.type === "entre" ? `${maj1(g.ou)} : ${n}.` : `${maj1(n)}, ${VERBE[g.type]}, ${g.ou}.`; };
const suivantDit = () => { const a = arret(); return a ? `Prochain arrêt : ${lieuCourt(a.ou)}, ${quoiIci(a)}.` : ""; };
// Tu arrives à l'arrêt en cours : ce qu'il y a à y faire, ou null
export const ici = () => (enCours() && yEst() ? { n: numero(T.fait), ou: arret().ou, dit: quoiIci(arret()) } : null);
// Un arrêt vient d'être fini : { fini } ou { ou }
export const suite = () => (enCours() ? { ou: lieuCourt(arret().ou) } : { fini: true });

const DEB = "^(?:(?:tiens|bon|alors|et|ok|bah|ben|dis moi|vas y|allez|c est bon|ca y est) )*";
const VERB = "(?:(?:de)?charg(?:e|er|es|ez)|livr(?:e|er|es|ez)|ramass(?:e|er|es|ez)|embarqu(?:e|er|es|ez)|depos(?:e|er|es|ez)|descen(?:d|ds|dre))";
const FIN = "(?: (?:ici|la|maintenant|a cet arret|a cette station|dans la tournee))?$";
const VOIR_Q = new RegExp(`${DEB}(?:qu est ce qu\\w*(?: \\w+){0,4}? ${VERB}|(?:on|je) (?:\\w+ ){0,2}?${VERB} quoi|(?:il y a |c est )?quoi (?:qu il faut |qu on doit |a )${VERB})${FIN}`);
const METS = "(?:mets?|mettre|poser?|ranger?|place[rz]?|vont|va)", CAISSES = "(?:caisses?|boites?|cargaison|marchandises?)";
const OU_Q = new RegExp(`^(?:.{0,24} )?ou\\b.{0,24}\\b${METS}\\b.{0,16}\\b${CAISSES}(?: suivantes?| ici)?$|^(?:.{0,12} )?${CAISSES}\\b.{0,20}\\b${METS}\\b.{0,8}\\bou$|^(?:.{0,24} )?${CAISSES}\\b.{0,12}\\bou\\b.{0,16}\\b${METS}(?: ca)?$|^(?:.{0,10} )?ou (?:est ce qu\\w* )?(?:je|on) (?:(?:dois|doit|vais|va) )?(?:la|les|l|ca) ${METS}$|^(?:.{0,10} )?ou (?:est ce qu\\w* )?(?:je|on) ${METS} ca$|^(?:.{0,12} )?${METS} (?:la|les|cette|ces|ma|mes) ${CAISSES} ou$|^(?:.{0,8} )?${METS} ou (?:la|les|cette|ces) ${CAISSES}$`);
const LA = /^(?:.{0,10} )?ou (?:est ce qu\w* )?(?:je|on) (?:mets?|poses?|ranges?) (?:celles? (?:la|ci)|la suivante|l autre|celle d apres)$/;
const APRES = new RegExp(`${DEB}(?:c est pose |elle est posee |posee )?(?:et )?(?:la |une |les )?(?:(?:prochaines?|autres?) caisses?|caisses? (?:suivantes?|d apres))$|${DEB}caisse posee$`);
const FINI = new RegExp(`${DEB}(?:(?:c est|tout est|on a|j ai) (?:tout |bien |fini |termine |de |d )*(?:(?:de)?charge(?:r|ment)?|livre[er]?)|(?:le |la )?(?:(?:de)?chargement|livraison) (?:est |c est )?(?:fini|termine|fait|bon|ok)e?)(?: ici)?$`);
const ARRET_Q = new RegExp(`${DEB}(?:c est (?:quoi|ou) |quel est |quelle est |on va ou pour )?(?:le |la )?(?:prochaine? (?:arret|livraison|ramassage|chargement|dechargement|etape de la tournee|arret de la tournee)|suite de la tournee|tournee)$`);
const OU_VA = new RegExp(`${DEB}(?:on va ou|c est quoi la suite|c est quoi la prochaine (?:etape|destination)|(?:la )?prochaine (?:etape|destination))(?: maintenant| deja)?$`);
const RESTE = new RegExp(`${DEB}(?:qu est ce qu\\w*(?: il| on)? (?:me |nous )?reste (?:a )?${VERB}|il (?:me |nous )?reste quoi a ${VERB}|il reste combien d arrets?|combien d arrets?(?: il reste)?)${FIN}`);
const NON = /\b(?:ne|n|pas|arrete|annule|demande[rz]?)\b/;
// → null, ou { quoi }. Sans tournée en cours, « on va où » ou « c'est livré » gardent leur sens ailleurs. force : la page des phrases
export function comprend(brut, force = false) {
  if (WEB) return null;
  const t = plat(brut); if (!t || t.length > 90 || NON.test(t.replace(/qu est ce/g, ""))) return null;
  const la = force || enCours(); if (la && LA.test(t)) return { quoi: /suivante|autre|apres/.test(t) ? "apres" : "ou" };
  if (!force && la && /^(?:voila )?c est fait$/.test(t) && yEst()) return { quoi: "fini" };
  for (const [quoi, re] of [["reste", RESTE], ["ou", OU_Q], ["apres", APRES], ["quoi", VOIR_Q], ["arret", ARRET_Q], ["arret", OU_VA], ["fini", FINI]]) if (re.test(t)) return la || ["ou", "apres", "quoi"].includes(quoi) || /tournee/.test(t) ? { quoi } : null;
  return null;
}
export function repond({ quoi }) {
  if (!enCours()) return { dit: calcul ? "Je calcule la tournée. Redemande-moi dans un instant." : incompletes().length || muettes().length ? "Il me manque des lieux. Dis-moi où tes caisses se ramassent et se livrent, dans l'onglet Cargo." : "Il n'y a pas de tournée en cours.", montre: true };
  const a = arret(), l = groupes(), n = T.arrets.length - T.fait;
  if (quoi === "arret") return { dit: yEst() ? `On y est : ${lieuCourt(a.ou)}. Ici, ${quoiIci(a)}.` : suivantDit() };
  if (quoi === "quoi") return { dit: `${yEst() ? "Ici" : "À " + lieuCourt(a.ou)}, ${quoiIci(a)}.${l.some((g) => g.type === "bouge") ? " Il faudra sortir une caisse et la remettre." : ""}`, montre: true };
  if (quoi === "reste") return { dit: `Encore ${n} arrêt${n > 1 ? "s" : ""} : ${enListe([...new Set(T.arrets.slice(T.fait).map((x) => lieuCourt(x.ou)))])}.`, montre: true };
  if (quoi === "fini") { const fini = fait(); return { dit: fini ? "Dernière livraison faite. La tournée est finie." : `C'est noté. ${suivantDit()}` }; }
  // Les caisses, une par une : elle dit la place, l'écran la montre
  if (quoi === "apres" && pas >= l.length - 1) return { dit: `C'était la dernière. Dis-moi quand c'est ${a.montes.length ? "chargé" : "livré"}.`, montre: true };
  const i = guideVers(quoi === "apres" ? pas + 1 : Math.max(0, pas)), g = l[i];
  return { dit: `${caisseDite(g)}${i === l.length - 1 ? " C'est la dernière." : ""}`, montre: true };
}

// ------------------------------------------------------------------ ce qui change tout seul
// Le contrat que tu suis : la télémétrie donne son objectif affiché, même quand le journal n'a que le titre
const OBJ = /Deliver (\d+)\/(\d+) SCU of (.+?) to (.+?)\.?$/i; let vu = "";
bus.on("frame", (f) => {
  const c = contratDe(f), txt = (c && c.current_objective && c.current_objective.text) || "", s = txt && c.title + "|" + txt;
  if (!s || s === vu) return; vu = s;
  const o = OBJ.exec(txt.trim()), x = o && muettes().find((y) => plat(y.t) === plat(c.title));
  if (x) ajoute({ id: x.id, q: o[3].trim(), scu: Number(o[2]), vers: VAGUE.test(o[4]) ? "" : o[4].trim(), vague: VAGUE.test(o[4]) ? o[4] : "" });
});
const lisMissions = () => H.fret.etat().then((l) => { missions = l || []; lu = true; suisJournal(); bientot(); });
if (!WEB && H.fret) {
  H.fret.onChange(() => lisMissions().catch(() => {}));
  bus.on("lieu", () => { lisSoute().catch(() => {}); bus.emit("cargo"); });
  bus.on("modele", () => suisVaisseau().then(() => lisSoute()).catch((e) => console.warn("[cargo]", e.message)));
  bus.on("donnees", bientot);
  setTimeout(() => lisMissions().then(() => lisSoute()).catch((e) => console.warn("[cargo]", e.message)), 5000);
}
// L'écran s'ouvre : tout est relu
export const relit = () => Promise.all([lisMissions(), lisSoute()]).catch(() => {});
export const lieuIci = () => lieuDe(store.frame);
