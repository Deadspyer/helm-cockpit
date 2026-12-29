// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Une seule liste de courses pour tout : ce que tu y notes, les pièces prévues dans HANGAR et les ressources du PLANIFIER.
// Helm en tire le trajet le plus court (services/prix.js) ; un achat vu dans le journal du jeu coche la ligne tout seul.
// Iris annonce la suite, comme un GPS : c'est toi qui règles la destination dans le jeu, Helm n'y touche pas.
// Mémoire partagée avec les autres écrans : « courses » [{ id, n, q, v, u }] (v : à boire et à manger, u : « scu ») et
// « courses.pris » { clé: quantité achetée }.
import { bus, mem, norm, plat, ecart } from "./util.js";
import { store } from "./store.js";
import { lieux, lieuDe } from "../data/decks.js";
import * as EQ from "./equip.js";
import * as C from "./craft.js";
import { charge as hangar, titre } from "./flotte.js";

const H = window.helm;
export const VIVRES = "À boire et à manger";
export const MAX = 999;

// ------------------------------------------------------------------ ce que tu notes
export const miennes = () => (mem.get("courses", []) || []).filter((x) => x && x.id && x.n && x.q > 0).map((x) => ({ ...x }));
const pris = () => ({ ...(mem.get("courses.pris", {}) || {}) });
const garde = (l) => { mem.set("courses", l.slice(0, 80)); change(); };
let dernierId = 0;
// Déjà sur la liste : la quantité s'ajoute. Rayé : la ligne repart de zéro
export function ajoute({ n, q = 1, u = "", v = 0 }) {
  const l = miennes(), k = norm(n), x = l.find((e) => norm(e.n) === k), p = pris();
  q = Math.max(1, Math.min(MAX, Math.round(q) || 1));
  if (x && p["m|" + x.id] != null) { delete p["m|" + x.id]; mem.set("courses.pris", p); x.q = q; } else if (x) x.q = v ? 1 : Math.min(MAX, x.q + q);
  else l.push({ id: Date.now().toString(36) + (dernierId++).toString(36), n: String(n).slice(0, 80), q: v ? 1 : q, ...(u ? { u } : {}), ...(v ? { v: 1 } : {}) });
  garde(l);
}
export function regle(id, q) { const l = miennes(), x = l.find((e) => e.id === id); if (!x) return; if (q <= 0) return retire(id); x.q = Math.min(MAX, Math.round(q)); garde(l); }
export function retire(id) { const p = pris(); delete p["m|" + id]; mem.set("courses.pris", p); garde(miennes().filter((x) => x.id !== id)); }
export function vide() { const l = miennes(), p = pris(); garde(l.filter((x) => p["m|" + x.id] == null)); }

// ------------------------------------------------------------------ toute la liste
// Le nom que tu donnes à chaque vaisseau, d'après sa note d'équipement (« drake-cutlass-black#2 »)
let vaisseaux = null;
async function nomVaisseau(c) {
  if (!vaisseaux || !vaisseaux.has(c)) { const d = await hangar(true).catch(() => null); vaisseaux = new Map(d ? [...d.vaisseaux.map((v, i) => (v.f ? [EQ.cle(d, { i }), titre(v)] : null)), ...d.prets.map((p, k) => [EQ.cle(d, { p: k }), p.f.nom + " (prêt)"])].filter(Boolean) : []); }
  return vaisseaux.get(c) || c.replace(/^pret:/, "").replace(/#\d+$/, "").split("-").slice(1).join(" ").replace(/(^| )[a-z]/g, (x) => x.toUpperCase());
}
let sources = { plans: null, stock: null, at: 0 };
async function lisSources() {
  if (!C.plan().length) return;
  if (sources.plans && Date.now() - sources.at < 30e3) return;
  const [b, s] = await Promise.all([H.bp.list().catch(() => null), H.stock.all().catch(() => null)]);
  sources = { plans: b && b.list && b.list.length ? b.list : sources.plans, stock: s && !s.error ? s.ressources : [], at: Date.now() };
}
// → [{ cle, n (affiché), vente (nom en boutique), q, u, src: "moi" | "hangar" | "craft", pour, fait, id, v }]
export async function tout() {
  await lisSources();
  const p = pris(), out = [];
  for (const x of miennes()) out.push({ cle: "m|" + x.id, id: x.id, n: x.n, vente: x.n, q: x.q, u: x.u || "", v: !!x.v, src: "moi", pour: "", fait: p["m|" + x.id] != null });
  for (const x of EQ.toutesCourses()) { const cle = `h|${x.c}|${x.vente}`; out.push({ cle, n: x.vente, vente: x.vente, q: x.nb, u: "", src: "hangar", pour: await nomVaisseau(x.c), fait: p[cle] >= x.nb }); }
  if (C.plan().length && sources.plans) for (const e of C.besoins(sources.plans, sources.stock || [])) if (e.reste > 0 || e.coche) out.push({ cle: `c|${e.n}|${e.u}`, n: e.n, vente: e.n, q: e.reste > 0 ? e.reste : e.t, u: e.u === "scu" ? "scu" : "", src: "craft", pour: [...new Set(e.pour)].join(", "), fait: e.reste <= 0, e });
  return out;
}
// Rayer une ligne, ou la remettre
export function coche(x, oui = !x.fait) {
  if (x.src === "craft") { if (x.e && x.e.coche !== oui) C.coche(x.e); return change(); }
  const p = pris(); if (oui) p[x.cle] = x.q; else delete p[x.cle];
  mem.set("courses.pris", p); change();
}
const change = () => { cache = null; bus.emit("courses"); };
bus.on("mem", (k) => { if (/^(courses(\.pris)?|hangar\.equip|bp\.(plan|reuni))$/.test(k)) { sources.at = 0; change(); } });
bus.on("mem-ici", (k) => { if (/^(hangar\.equip|bp\.(plan|reuni))$/.test(k)) { sources.at = 0; change(); } });
bus.on("stock", () => { sources.at = 0; cache = null; });
// Tu changes d'endroit : le trajet repart de là
let la = "";
bus.on("frame", (f) => { const l = lieux(f).join("|"); if (l !== la) { la = l; bus.emit("lieu", l); } });
bus.on("donnees", () => { sources.at = 0; change(); });

// ------------------------------------------------------------------ trajet
// Le calcul se refait quand la liste change ou quand tu changes d'endroit. sansBoutique : à miner, à trouver, ou à fabriquer
let cache = null;
export async function trajet() {
  const ici = lieux(store.frame), l = (await tout()).filter((x) => !x.fait), sig = JSON.stringify([ici, l.map((x) => [x.cle, x.q])]);
  if (cache && cache.sig === sig && Date.now() - cache.le < 6 * 3600e3) return cache.r;
  if (!l.length) return (cache = { sig, le: Date.now(), r: { ok: true, l, etapes: [], sansBoutique: [], gm: 0, total: 0, depuis: "" } }).r;
  // Une même pièce pour deux vaisseaux : un seul achat
  const g = new Map(); for (const x of l) { const k = x.v ? "\u0000v" : norm(x.vente); if (!g.has(k)) g.set(k, { n: x.vente, q: 0, vivres: !!x.v, lignes: [] }); const e = g.get(k); e.q += x.q; e.lignes.push(x); }
  const dem = [...g.values()], r = await H.prix.trajet(dem.map((e, k) => ({ n: e.n, q: e.q, vivres: e.vivres, k })), ici);
  if (!r || !r.ok) return { ok: false, msg: (r && r.msg) || "prix indisponibles", l, etapes: [], sansBoutique: [] };
  const vus = new Set(); for (const s of r.etapes) for (const a of s.articles) { a.lignes = dem[a.k].lignes; a.lignes.forEach((x) => vus.add(x.cle)); }
  cache = { sig, le: Date.now(), r: { ...r, l, sansBoutique: l.filter((x) => !vus.has(x.cle)) } };
  return cache.r;
}

// ------------------------------------------------------------------ ce qu'Iris en dit
const enListe = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l[l.length - 1]);
export const nomDit = (n) => String(n).replace(/\s*\([^)]*\)/g, "").trim();
const combien = (a) => (a.v || a.vivres ? "de quoi boire et manger" : a.u === "scu" || a.scu ? `${String(+(+a.q).toFixed(2)).replace(".", ",")} SCU de ${nomDit(a.n)}` : `${a.q > 1 ? a.q + " " : ""}${nomDit(a.n)}`);
const quoi = (l) => enListe(l.slice(0, 3).map(combien)) + (l.length > 3 ? `, et ${l.length - 3} autre${l.length > 4 ? "s" : ""}` : "");
export const lieuDit = (s) => String(s).replace(/^((?:HUR|CRU|ARC|MIC)-L\d) .*$/, "$1");
const ou = (s, sys) => lieuDit(s.lieu) + (sys && s.systeme && plat(s.systeme) !== plat(sys) ? `, dans ${s.systeme}` : "");

// Tu arrives quelque part : ce que la liste dit d'y acheter, ou null
export async function ici() {
  if (!(await tout()).some((x) => !x.fait)) return null;
  const r = await trajet(), s = r.ok && r.etapes.find((e) => e.ici);
  return s ? { dit: quoi(s.articles), n: s.articles.length, lieu: s.lieu } : null;
}
// Après un achat ou une ligne rayée : { fini } si tout y est, { lieu } si l'étape est finie, null s'il reste à prendre ici
export async function suite() {
  const r = await trajet();
  if (!r.ok) return null;
  if (!r.etapes.length) return { fini: true, reste: r.sansBoutique.length };
  const s = r.etapes[0];
  return s.ici ? null : { lieu: ou(s, lieux(store.frame)[0]), quoi: quoi(s.articles) };
}
// Un achat vu dans le journal du jeu → les lignes que ça raye. À boire ou à manger compte pour « À boire et à manger »
export async function achete({ nom, n = 1, sorte = "" }) {
  const k = norm(nom), l = (await tout()).filter((x) => !x.fait), l2 = l.filter((x) => (x.v ? !!sorte : norm(x.vente) === k || norm(x.vente).replace(/ (mining laser|module)$/, "") === k));
  let reste = n; const p = pris(), faites = [];
  for (const x of l2) {
    if (x.v) { faites.push(x); p[x.cle] = 1; continue; }
    if (reste <= 0 || x.src === "craft") continue;
    if (reste >= x.q) { reste -= x.q; p[x.cle] = x.q; faites.push(x); } else if (x.src === "moi") { const m = miennes(), y = m.find((e) => e.id === x.id); if (y) { y.q -= reste; mem.set("courses", m); } reste = 0; faites.push(x); } else reste = 0;
  }
  if (faites.length) { mem.set("courses.pris", p); change(); }
  return faites;
}

// ------------------------------------------------------------------ à la voix
const DEB = "^(?:(?:tiens|bon|alors|et|ok|bah|ben|dis moi|vas y|allez) )*(?:(?:tu peux|peux tu|tu pourrais|j aimerais que tu|il faut que tu) )?";
const LISTE = "(?:(?:a|sur|dans|de) )?(?:ma |la |notre |mes )?(?:listes? (?:de |des |d )?(?:courses?|achats?)|courses|listes?)";
const VOIR = new RegExp(`${DEB}(?:me |nous )?(?:(?:affiche|montre|ouvre|lis|donne|rappelle|dis|c est quoi)(?:r|re|e)?(?: moi| nous)? )?(?:ma |la |les |notre |mes |nos )?(?:liste (?:de |des |d )?(?:courses?|achats?)|courses)$|${DEB}(?:me |nous )?(?:lire|relire|relis)(?: moi)? (?:ma |la |notre |mes |les )?(?:liste (?:de |des |d )?(?:courses?|achats?)|courses)$`);
const RESTE = /^(?:.{0,20} )?(?:qu est ce qu\w*|quoi|il (?:me |nous )?reste quoi|qu est ce qu il (?:me |nous )?reste) .{0,16}\ba acheter(?: deja| encore)?$|^qu est ce (?:que j|qu on|que je|qu il faut) .{0,12}acheter(?: deja)?$|^on doit acheter quoi(?: deja)?$|^je dois acheter quoi(?: deja)?$/;
const SUITE = new RegExp(`${DEB}(?:c est quoi |c est ou |quelle est )?(?:la |le )?(?:prochaine boutique|(?:prochaine? )?(?:etape|suite|destination|arret) (?:des|de mes|de nos|pour les|pour mes) courses)$|${DEB}(?:ou est ce qu on|on) (?:va|doit aller) (?:ou )?pour (?:les|mes|nos) courses$`);
const NOTE = new RegExp(`${DEB}(?:r?ajoute[rz]?|mets|mettre|note[rz]?|inscri(?:s|re)|marque[rz]?|ecri(?:s|re))(?: moi)? (.+?) ${LISTE.replace("(?:(?:a|sur|dans|de) )?", "(?:a|sur|dans) ")}$`);
const PRIS = new RegExp(`${DEB}(?:c est bon |ca y est )?(?:j ai (?:deja )?(?:achete|pris|trouve)|on a (?:deja )?(?:achete|pris)|raye[rz]?|barre[rz]?|coche[rz]?|enleve[rz]?|retire[rz]?)(?: moi)? (.+?)(?: (?:de|sur) (?:ma |la |notre )?liste(?: (?:de |des )?courses?)?)?$`);
const NON = /\b(?:ne|n|pas|arrete|annule)\b/;
const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, trente: 30, cinquante: 50 };
// « trois medpens » → { q: 3, n: "medpens" }
export function decoupe(s) {
  let t = s.trim(), q = 1, u = "", m;
  if ((m = /^(\d+)\s+/.exec(t))) { q = Number(m[1]); t = t.slice(m[0].length); } else if ((m = /^([a-z]+)\s+/.exec(t)) && NOMBRES[m[1]]) { q = NOMBRES[m[1]]; t = t.slice(m[0].length); }
  if ((m = /^s ?c ?u (?:de |d )?/.exec(t))) { u = "scu"; t = t.slice(m[0].length); }
  t = t.replace(/^(?:de l|de la|du|des|d|de|le|la|les|l|mes|mon|ma|son|sa) /, "");
  return { q, u, n: t.trim() };
}
const MANGER = /^(?:(?:a|quoi) )?(?:a )?(?:boire|manger)(?: et (?:a )?(?:manger|boire))?$|^(?:de )?quoi (?:boire|manger).*$|^(?:de l |l )?eau$|^(?:la |de la |a )?(?:bouffe|nourriture|bouteille d eau)$/;
let courantes = []; // les noms de la liste, pour reconnaître « j'ai pris les medpens » sans attendre
const relit = () => tout().then((l) => { courantes = l.filter((x) => !x.fait); }).catch(() => {});
bus.on("courses", relit);
export const amorce = relit;
const colle = (dit, n) => { const a = plat(dit).split(" ").filter((x) => x.length > 2), m0 = plat(nomDit(n)).split(" "), b = [...m0.filter((x) => x.length > 2 || /\d|^[ivx]+$/.test(x)), ...m0.slice(1).map((x, i) => m0[i] + x)]; return a.length && a.every((m) => b.some((y) => y === m || y + "s" === m || (m.length > 4 && ecart(y, m.replace(/s$/, "")) <= 1))); };
const laLigne = (dit) => { const { n } = decoupe(dit); return courantes.find((x) => (x.v ? MANGER.test(n) || MANGER.test("a " + n) : colle(n, x.n))) || null; };
// → null, ou { quoi: "liste" | "suite" | "ajoute" | "pris", … }
// libre : aucun contrat suivi, donc « on va où maintenant ? » parle des courses
const OU_ON_VA = new RegExp(`${DEB}(?:c est quoi (?:la suite|la prochaine etape|la prochaine destination)|on va ou(?: maintenant)?|(?:la )?prochaine (?:etape|destination))(?: deja| maintenant)?$`);
export function comprend(brut, libre = false) {
  const t = plat(brut);
  let m;
  if (!t || NON.test(t.replace(/qu est ce/g, ""))) return null;
  if (VOIR.test(t) || RESTE.test(t)) return { quoi: "liste" };
  if (SUITE.test(t) || (libre && courantes.length && OU_ON_VA.test(t))) return { quoi: "suite" };
  if ((m = NOTE.exec(t))) return { quoi: "ajoute", ...decoupe(m[1]) };
  if ((m = PRIS.exec(t))) { const x = laLigne(m[1]); if (x) return { quoi: "pris", x }; }
  return null;
}
// → { dit, montre } : ce qu'elle répond ; montre : l'écran COURSES s'ouvre
export async function repond(m) {
  if (m.quoi === "ajoute") {
    if (MANGER.test(m.n) || MANGER.test("a " + m.n)) { ajoute({ n: VIVRES, v: 1 }); return { dit: "C'est noté : de quoi boire et manger." }; }
    const r = (await H.prix.pretes()) ? await H.prix.cherche(m.n, lieux(store.frame), false) : null, o = r && r.objets && r.objets[0], nom = o ? o.nom : m.n.replace(/^./, (c) => c.toUpperCase());
    ajoute({ n: nom, q: m.q, u: o && o.cat === -1 ? "scu" : "" });
    return { dit: o ? `C'est noté : ${combien({ n: nom, q: m.q, u: o.cat === -1 ? "scu" : "" })}.` : `Je note ${nomDit(nom)}, mais je ne le trouve dans aucune boutique.` };
  }
  if (m.quoi === "pris") { coche(m.x, true); const s = await suite(); return { dit: `${combien(m.x).replace(/^./, (c) => c.toUpperCase())}, c'est rayé.${s && s.fini ? " Tes courses sont finies." : s && s.lieu ? ` Prochaine étape : ${s.lieu}.` : ""}` }; }
  const r = await trajet(), n = r.l.length;
  if (!n) return { dit: "Ta liste de courses est vide." };
  if (!r.ok) return { dit: `Tu as ${n} chose${n > 1 ? "s" : ""} à acheter, mais je n'arrive pas à lire les prix.`, montre: true };
  const s = r.etapes[0], sys = lieux(store.frame)[0];
  if (m.quoi === "suite") return { dit: s ? (s.ici ? `C'est ici : il te reste ${quoi(s.articles)}.` : `Prochaine étape : ${ou(s, sys)}, pour ${quoi(s.articles)}.`) : "Rien de ta liste ne s'achète en boutique.", montre: true };
  const sans = r.sansBoutique.length;
  return { dit: `Il te reste à acheter ${quoi(r.l)}.${s ? (s.ici ? " Ça commence ici." : ` Première étape : ${ou(s, sys)}.`) : ""}${sans ? ` ${sans > 1 ? sans + " ne se vendent" : "Une chose ne se vend"} en boutique nulle part.` : ""}`, montre: true };
}

// ------------------------------------------------------------------ la destination d'une mission
// Un lieu connu cité dans l'objectif (« Deliver to Everus Harbor ») → « Everus Harbor ». Lu dans les listes déjà sur ce PC
let places = null;
const lisPlaces = async () => { if (!places) { places = []; places = ((await H.prix.places().catch(() => [])) || []).map((p) => ({ ...p, k: ` ${plat(p.n)} ` })).sort((a, b) => b.k.length - a.k.length); if (!places.length) places = null; } return places || []; };
bus.on("donnees", () => { places = null; });
const vues = new Map(); // objectif → son lieu, pour le dire sans attendre
export const destinationVue = (texte) => vues.get(texte) || "";
export async function destination(texte) { const d = await cherche(texte); if (vues.size > 40) vues.clear(); vues.set(texte, d); return d; }
async function cherche(texte) {
  const t = ` ${plat(texte)} `;
  if (t.length < 6) return "";
  const l = await lisPlaces(), p = l.find((x) => x.k.length > 5 && t.includes(x.k)), pt = /\b(hur|cru|arc|mic|pyr\d) l ?(\d)\b/.exec(t);
  const la = p ? lieuDit(p.n) : pt ? `${pt[1].toUpperCase()}-L${pt[2]}` : "";
  return la && !lieux(store.frame).some((x) => plat(x).includes(plat(la))) && plat(lieuDe(store.frame)) !== plat(la) ? la : "";
}
