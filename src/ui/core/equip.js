// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'équipement de tes vaisseaux : ce qui est monté et ce que tu prévois d'acheter, noté par toi. Le jeu ne le dit pas à Helm.
// Têtes et modules de minage : les mêmes que COCKPIT (mémoire « minage.fits »), un seul réglage pour les deux écrans.
// Le reste est dans « hangar.equip » : { [vaisseau]: { m: { emplacement: pièce montée }, p: { emplacement: pièce prévue } } }.
import { mem, bus } from "./util.js";
import { shipFromName, shipOf, headsFor, cleanFit, headOf } from "./fracture-calc.js";
import { MODULES } from "../data/minage-equip.js";

const H = window.helm;
// Groupes de l'écran, dans l'ordre : [clé, titre, icône, sortes]
export const GROUPES = [
  ["minage", "MINAGE", "mining", ["minage", "minemod"]], ["arme", "ARMES", "weapons", ["arme"]], ["bouclier", "BOUCLIERS", "shields", ["bouclier"]],
  ["generateur", "POWER PLANTS", "power", ["generateur"]], ["refroidisseur", "COOLERS", "cooler", ["refroidisseur"]],
  ["quantique", "QUANTIQUE", "quantum", ["quantique", "saut"]], ["radar", "RADAR", "radar", ["radar"]], ["outil", "OUTILS", "beam", ["tracteur", "recup", "recupmod"]],
];
export const SORTES = { minage: "Tête de minage", minemod: "Module de minage", arme: "Arme", bouclier: "Bouclier", generateur: "Power plant", refroidisseur: "Cooler", quantique: "Moteur quantique", saut: "Module de saut", radar: "Radar", tracteur: "Rayon tracteur", recup: "Tête de salvage", recupmod: "Module de salvage" };
export const GENRES = { civilian: "civil", military: "militaire", industrial: "industriel", competition: "compétition", stealth: "furtif" };

// Deux vaisseaux du même modèle : le deuxième a sa propre note. Un vaisseau prêté aussi.
export function cle(d, x) {
  if (x.p != null) return "pret:" + d.prets[x.p].f.slug;
  const s = d.vaisseaux[x.i].f.slug, n = d.vaisseaux.slice(0, x.i).filter((v) => v.f && v.f.slug === s).length;
  return n ? `${s}#${n + 1}` : s;
}
const note = (c) => { const n = (mem.get("hangar.equip", {}) || {})[c] || {}; return { m: n.m || {}, p: n.p || {} }; };
function garde(c, n) {
  const tout = { ...(mem.get("hangar.equip", {}) || {}) };
  if (Object.keys(n.m).length || Object.keys(n.p).length) tout[c] = n; else delete tout[c];
  mem.set("hangar.equip", tout);
}
const fits = (sh) => cleanFit(sh, (mem.get("minage.fits", {}) || {})[sh.id]);
const MINE = /^mine\.(\d)\.(tete|m(\d))$/;

const lus = new Map(); // slug → emplacements
let cat = null; // catalogue des pièces
export async function pieces() {
  if (!cat) { const r = await H.hangar.pieces(); if (!r.ok) throw new Error(r.msg); cat = r.l; }
  return cat;
}
async function emplacements(slug) {
  if (!lus.has(slug)) { const r = await H.hangar.emplacements(slug); if (!r.ok) throw new Error(r.msg); lus.set(slug, r.l); }
  return lus.get(slug);
}

// Un vaisseau et son équipement → { c, f, mine, slots: [{ id, k, p, min, max, o, monte, prevu, t, fixe }] }
// « monte » vaut la pièce d'origine tant que tu n'as rien noté ; « prevu » est vide si rien n'est à acheter
export async function lit(c, f) {
  const l = await emplacements(f.slug), n = note(c), id = shipFromName(f.nom);
  const mine = id && l.some((e) => e.k === "minage") ? shipOf(id) : null;
  const slots = l.filter((e) => !mine || e.k !== "minage").filter((e) => !e.fixe).map((e) => ({ ...e, monte: n.m[e.id] || e.o, prevu: n.p[e.id] || "" }));
  return { c, f, mine, slots: mine ? [...postes(mine, n), ...slots] : slots };
}
// Têtes et modules : un poste a autant de modules que sa tête, montée ou prévue, en accepte
function postes(sh, n) {
  const fixe = headsFor(sh).length < 2;
  return fits(sh).flatMap((x, i) => {
    const prevue = headOf(n.p[`mine.${i}.tete`]), nb = Math.max(headOf(x.head).slots, prevue ? prevue.slots : 0);
    return [{ id: `mine.${i}.tete`, k: "minage", p: sh.seats[i], min: sh.size, max: sh.size, o: sh.stock, monte: x.head, prevu: n.p[`mine.${i}.tete`] || "", t: [], fixe },
      ...Array.from({ length: nb }, (_, j) => ({ id: `mine.${i}.m${j}`, k: "minemod", p: sh.seats[i], j, min: 1, max: 1, o: "", monte: x.mods[j] || "", prevu: n.p[`mine.${i}.m${j}`] || "", t: [], pas: j >= headOf(x.head).slots }))];
  });
}

// Ce que tu as monté à la place des pièces d'origine → [{ k: sorte, o: origine, n: nouvelle }] (services/energie.js en tire les colonnes)
export async function changes(c, slug) {
  const m = note(c).m;
  return Object.keys(m).length ? (await emplacements(slug)).filter((e) => e.o && m[e.id] && m[e.id] !== e.o).map((e) => ({ k: e.k, o: e.o, n: m[e.id] })) : [];
}

// ------------------------------------------------------------------ noter
export function prevoit(e, slots, piece) {
  const n = note(e.c);
  for (const s of slots) if (piece && piece !== s.monte) n.p[s.id] = piece; else delete n.p[s.id];
  menage(e, n); garde(e.c, n);
}
// → faux si un module n'a pas sa place (la tête montée n'a pas assez d'emplacements)
export function monte(e, slots, piece) {
  const n = note(e.c), l = e.mine ? fits(e.mine) : null;
  let mine = false, ok = true;
  // La tête avant ses modules : elle ouvre leurs emplacements
  for (const s of [...slots].sort((a, b) => (a.k === "minage" ? 0 : 1) - (b.k === "minage" ? 0 : 1))) {
    const m = MINE.exec(s.id);
    if (m) {
      const x = l[+m[1]];
      if (m[2] === "tete") x.head = piece; else if (+m[3] < headOf(x.head).slots) x.mods[+m[3]] = piece; else { ok = false; continue; }
      mine = true;
    } else if (piece === s.o) delete n.m[s.id]; else n.m[s.id] = piece;
    if (n.p[s.id] === piece) delete n.p[s.id];
  }
  if (mine) { mem.set("minage.fits", { ...(mem.get("minage.fits", {}) || {}), [e.mine.id]: cleanFit(e.mine, l) }); bus.emit("minage:equip"); }
  menage(e, n); garde(e.c, n);
  return ok;
}
// Tout l'équipement de minage d'un coup : prévu (seulement ce qui manque), ou noté comme monté
export function minageEntier(e, l, dejaMonte = false) {
  const n = note(e.c), faut = dejaMonte ? [] : manque(e, l);
  for (const id of Object.keys(n.p)) if (MINE.test(id)) delete n.p[id];
  for (const x of faut) n.p[x.id] = x.n;
  if (dejaMonte) { mem.set("minage.fits", { ...(mem.get("minage.fits", {}) || {}), [e.mine.id]: cleanFit(e.mine, l) }); bus.emit("minage:equip"); }
  garde(e.c, n);
}
// Tout l'équipement d'origine d'un coup, sans rien à acheter. Rend de quoi revenir en arrière.
export function origine(e) {
  const n = note(e.c), l = e.mine ? fits(e.mine) : null;
  if (e.mine) { const f = { ...(mem.get("minage.fits", {}) || {}) }; delete f[e.mine.id]; mem.set("minage.fits", f); bus.emit("minage:equip"); }
  garde(e.c, { m: {}, p: {} });
  return () => {
    if (l) { mem.set("minage.fits", { ...(mem.get("minage.fits", {}) || {}), [e.mine.id]: l }); bus.emit("minage:equip"); }
    garde(e.c, n);
  };
}
// Emplacements où ce n'est pas la pièce d'origine, et ceux où tu prévois un achat
export const ecarts = (e) => ({ changes: e.slots.filter((s) => s.monte !== s.o && !s.pas).length, prevus: e.slots.filter((s) => s.prevu).length });
// Ce qui manque pour avoir cet équipement → [{ id, n, vente }]
export function manque(e, l) {
  const m = fits(e.mine);
  return l.flatMap((x, i) => [["tete", x.head, m[i].head], ...x.mods.map((id, j) => ["m" + j, id, m[i].mods[j]])].filter(([, id, la]) => id && id !== la).map(([s, id]) => ({ id: `mine.${i}.${s}`, n: id, vente: id + (s === "tete" ? " Mining Laser" : " Module") })));
}
export const monteMinage = (e) => fits(e.mine);
// Un module prévu pour un emplacement que ni la tête montée ni la prévue n'ont ne sert plus à rien
function menage(e, n) {
  if (!e.mine) return;
  const l = fits(e.mine);
  for (const id of Object.keys(n.p)) {
    const m = MINE.exec(id); if (!m || m[2] === "tete") continue;
    const p = headOf(n.p[`mine.${m[1]}.tete`]);
    if (+m[3] >= Math.max(headOf(l[+m[1]].head).slots, p ? p.slots : 0)) delete n.p[id];
  }
}

// ------------------------------------------------------------------ choisir
// Emplacements jumeaux : mêmes pièces possibles (les trois têtes d'un MOLE, les quatre boucliers d'un Ironclad)
export const jumeaux = (e, s) => e.slots.filter((x) => x.k === s.k && x.max === s.max && x.min === s.min && x.t.join() === s.t.join() && !x.pas === !s.pas);
// Pièces qui vont dans cet emplacement → [{ n, d (détail), g, c, m }]
export async function possibles(e, s) {
  if (s.k === "minage" && e.mine) return headsFor(e.mine).map((h) => ({ n: h.id, h }));
  if (s.k === "minemod") return [{ n: "", vide: true }, ...MODULES.map((m) => ({ n: m.id, h: m }))];
  const vus = new Set();
  return (await pieces()).filter((p) => p.k === s.k && (p.n === s.o || (p.s >= s.min && p.s <= s.max && !p.x && (s.t.length ? p.t.some((t) => s.t.includes(t)) : !p.t.length))) && !vus.has(p.n) && vus.add(p.n))
    .sort((a, b) => (a.g || "Z").localeCompare(b.g || "Z") || a.d.split(" · ")[0].localeCompare(b.d.split(" · ")[0], "fr") || a.n.localeCompare(b.n, "fr"));
}
// Le nom sous lequel la pièce se vend : « Helix II » s'achète « Helix II Mining Laser »
export const enBoutique = (s, n) => (MINE.test(s.id) ? n + (s.k === "minage" ? " Mining Laser" : " Module") : n);
export const prix = (noms, ici) => H.hangar.boutiques([...new Set(noms)], ici);

// À acheter pour un vaisseau : pièces prévues, regroupées → [{ n, vente, k, nb, slots }]
export function courses(e) {
  const l = new Map();
  for (const s of e.slots) if (s.prevu && s.prevu !== s.monte) { const v = enBoutique(s, s.prevu); if (!l.has(v)) l.set(v, { n: s.prevu, vente: v, k: s.k, nb: 0, slots: [] }); const x = l.get(v); x.nb++; x.slots.push(s); }
  return [...l.values()];
}
// À acheter pour tous les vaisseaux, d'après tes notes seules → [{ c, vente, nb }] (core/courses.js)
export function toutesCourses() {
  const l = new Map();
  for (const c of Object.keys(mem.get("hangar.equip", {}) || {})) for (const [id, n] of Object.entries(note(c).p)) {
    const m = MINE.exec(id), vente = enBoutique({ id, k: m && m[2] === "tete" ? "minage" : "minemod" }, n), k = c + "|" + vente;
    if (!l.has(k)) l.set(k, { c, vente, nb: 0 });
    l.get(k).nb++;
  }
  return [...l.values()];
}
export const nbPrevus = (c) => Object.keys(note(c).p).length;
export const nbChanges = (c) => Object.keys(note(c).m).length;

// ------------------------------------------------------------------ minage : ce que l'équipement donne
// Têtes et modules de chaque poste, à passer au même calcul que COCKPIT (fracture-calc.js). avec = compter les pièces prévues,
// remplace : { emplacement: pièce } essayée sans la noter.
export function lasers(e, avec = false, remplace = {}) {
  return fits(e.mine).map((x, i) => {
    const la = (s, sinon) => { const id = `mine.${i}.${s}`; return id in remplace ? remplace[id] : (avec && (e.slots.find((o) => o.id === id) || {}).prevu) || sinon; };
    const tete = la("tete", x.head);
    return { head: tete, mods: Array.from({ length: headOf(tete).slots }, (_, j) => la("m" + j, x.mods[j] || "")) };
  });
}
