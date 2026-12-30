// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Qu'est-ce qu'il me faut pour ce rocher ? » : le bouton « ? » de MINAGE, et la question posée à Iris. Trois réponses, dans l'ordre :
// ce qui se fait tout de suite, avec les têtes et les modules déjà notés dans Helm, et ce qu'il faudrait acheter.
// Tout vient du calcul de core/fracture-calc.js. Un conseil : rien n'est équipé, rien n'est envoyé au jeu.
import { esc, mem } from "../core/util.js";
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { sheet, toast } from "../core/ui.js";
import { store } from "../core/store.js";
import { lieux } from "../data/decks.js";
import { MODULES, GADGETS } from "../data/minage-equip.js";
import { SHIPS, shipOf, headsFor, cleanFit, headOf, modOf, solve, total, lourd, verdict } from "../core/fracture-calc.js";
import * as COURSES from "../core/courses.js";

const H = window.helm;
const nb = (n) => Math.round(n).toLocaleString("en-GB"), pc = (n) => Math.round(n) + "%";
const VISE = 85; // au-delà, plus de marge
const NOMBRES = ["zero", "one", "two", "three"];
const rond = (m) => Math.floor(m / 100) * 100;
const passe = (s) => !!s && s.pct <= 100 && s.pct >= s.min;

export function situation() {
  const ship = shipOf(mem.get("minage.ship", "prospector")), r = mem.get("minage.rock", null) || {}, tout = mem.get("minage.fits", {}) || {};
  const on = ((mem.get("minage.on", {}) || {})[ship.id] || ship.seats.map((_, i) => i)).filter((i) => i < ship.seats.length);
  // Ce que tu as déjà : tout ce qui est noté dans l'équipement de tes vaisseaux de minage
  const parc = { tetes: [], mods: [] };
  for (const s of SHIPS) if (tout[s.id]) for (const f of cleanFit(s, tout[s.id])) { if (s.size === ship.size && !headOf(f.head).only) parc.tetes.push(f.head); parc.mods.push(...f.mods.filter(Boolean)); }
  return { ship, rock: { mass: Number(r.mass) || 0, res: r.res == null ? null : Number(r.res) || 0, inst: Number(r.inst) || 0 }, fits: cleanFit(ship, tout[ship.id]), on: on.length ? on : [0], parc };
}

// Ce que donne un équipement sur ce rocher : puissance à viser, fenêtre et instabilité
function bilan(rock, fits, gad, actives) {
  const s = solve(rock, fits, gad, actives), t = total(fits, gad, actives);
  return { pct: s.pct, min: s.min, ok: passe(s), win: t.win, inst: rock.inst * t.inst };
}
const groupes = (n, k) => Array.from({ length: n }, (_, i) => i).reduce((a, i) => a.concat(a.map((x) => [...x, i])), [[]]).filter((x) => x.length === k);

// 1. Tout de suite, du plus simple au plus lourd à mettre en place : d'autres têtes, un module actif, un gadget
function surPlace({ ship, rock, fits, on }) {
  const l = [], vu = new Set(), actifs = (qui) => [...new Set(qui.flatMap((i) => fits[i].mods).filter((m) => (modOf(m) || {}).active))];
  const essaie = (qui, gad, act) => {
    const r = bilan(rock, qui.map((i) => fits[i]), gad, act);
    if (!r.ok) return;
    const dit = [qui.length !== on.length ? `${qui.length} head${qui.length > 1 ? "s" : ""}` : "", act ? actifs(qui).join(" and ") + " activated" : "", gad ? `one ${gad} attached` : ""].filter(Boolean).join(", ");
    if (dit && !vu.has(dit)) { vu.add(dit); l.push({ dit, ...r, cout: (qui.length !== on.length ? 1 : 0) + (act ? 1 : 0) + (gad ? 1 : 0) }); }
  };
  const tailles = [on.length, ...ship.seats.map((_, i) => i + 1).filter((n) => n !== on.length)];
  for (const n of tailles) {
    const choix = n === on.length ? [on] : groupes(ship.seats.length, n).sort((a, b) => solve(rock, a.map((i) => fits[i]), "").pct - solve(rock, b.map((i) => fits[i]), "").pct).slice(0, 1);
    for (const qui of choix) for (const act of actifs(qui).length ? [false, true] : [false]) for (const g of ["", ...GADGETS.filter((x) => (x.res || 0) < 0).map((x) => x.id)]) essaie(qui, g, act);
  }
  return l.sort((a, b) => a.cout - b.cout || (a.pct > VISE) - (b.pct > VISE) || b.pct - a.pct).slice(0, 3);
}

// 2. Avec ce que tu as : une pièce à la fois, celle qui aide le plus, jusqu'à avoir de la marge. quoi(f, i, j) → [tête ou module possible]
function monte({ ship, rock, fits, on }, quoi) {
  let cur = fits.map((f) => ({ head: f.head, mods: [...f.mods] }));
  const pct = (f) => { const s = solve(rock, on.map((i) => f[i]), ""); return s.pct < s.min ? Infinity : s.pct; };
  const mets = (f, i, j, id) => { const n = f.map((x) => ({ head: x.head, mods: [...x.mods] })); if (j < 0) n[i] = { head: id, mods: Array.from({ length: headOf(id).slots }, (_, k) => n[i].mods[k] || "") }; else n[i].mods[j] = id; return n; };
  for (let tour = 0; tour < 14 && pct(cur) > VISE; tour++) {
    let mieux = null, note = pct(cur) - 0.5;
    for (const i of on) for (let j = -1; j < cur[i].mods.length; j++) for (const id of quoi(cur, i, j)) {
      if (id === (j < 0 ? cur[i].head : cur[i].mods[j])) continue;
      const n = mets(cur, i, j, id), p = pct(n);
      if (p < note) { note = p; mieux = n; }
    }
    if (!mieux) break;
    cur = mieux;
  }
  return { fits: cur, ...bilan(rock, on.map((i) => cur[i]), "", false) };
}
// 3. Le meilleur en boutique : la même tête et les mêmes modules passifs à chaque poste. Parmi ce qui casse ce rocher avec de la
// marge, on garde la fenêtre la plus large et le rocher le plus calme, sans changer dix pièces pour rien
const ln = Math.log;
function garnis(l, n, de = 0) { return n ? l.slice(de).flatMap((m, i) => garnis(l, n - 1, de + i).map((r) => [m, ...r])) : [[]]; }
function meilleur({ ship, rock, fits }, on, gad = "") {
  const mods = ["", ...MODULES.filter((m) => !m.active).map((m) => m.id)];
  let top = null;
  for (const h of headsFor(ship)) for (const g of garnis(mods, h.slots)) {
    const f = { head: h.id, mods: g }, b = bilan(rock, on.map(() => f), gad, false);
    if (!b.ok) continue;
    const t = total(on.map(() => f), gad), neuf = on.reduce((s, i) => { const reste = [...fits[i].mods]; return s + (fits[i].head === h.id ? 0 : 1) + g.filter((m) => { const k = reste.indexOf(m); if (k >= 0) reste.splice(k, 1); return m && k < 0; }).length; }, 0);
    const note = 0.6 * ln(Math.min(b.win, 3)) + 0.3 * ln(Math.min(t.rate, 2)) - 0.15 * ln(t.inst) - 0.5 * Math.max(0, ln((b.inst || 1) / 400)) + 0.3 * ln(100 / Math.max(b.pct, 25)) - (b.pct > VISE ? (b.pct - VISE) / 8 : 0) - (0.12 * neuf) / on.length;
    if (!top || note > top.note) top = { note, f, ...b };
  }
  return top && { ...top, fits: fits.map((x, i) => (on.includes(i) ? { head: top.f.head, mods: [...top.f.mods] } : x)), gad };
}
// Ce qui change, regroupé : « 3 × Hofstede-S2, 6 × Rieger-C3 »
function changes(avant, apres, on) {
  const l = new Map(), plus = (n, tete) => { const x = l.get(n) || { n, tete, q: 0 }; x.q++; l.set(n, x); };
  for (const i of on) { if (apres[i].head !== avant[i].head) plus(apres[i].head, true); const reste = [...avant[i].mods]; for (const m of apres[i].mods) { const k = reste.indexOf(m); if (k >= 0) reste.splice(k, 1); else if (m) plus(m, false); } }
  return [...l.values()];
}
const liste = (l) => l.map((x) => (x.q > 1 ? `${x.q} × ` : "") + x.n);

export function conseille(c = situation()) {
  if (!(c.rock.mass > 0)) return { vide: true };
  if (c.rock.res == null) return { vide: true, sansRes: true }; // masse lue, résistance illisible : pas de conseil au hasard
  const v = verdict(c.ship, c.rock, c.fits, c.on, ""), t = total(c.on.map((i) => c.fits[i]));
  const r = { v, ici: bilan(c.rock, c.on.map((i) => c.fits[i]), "", false), place: [], possede: null, achat: null, laisse: "", masse: lourd(t, c.rock.res) * (VISE / 100), masse30: lourd(t, 30) * (VISE / 100) };
  if (v.c === "ok") return r;
  if (v.big === "TOO STRONG" || v.big === "ONE LASER IS ENOUGH") return { ...r, fort: true };
  r.place = surPlace(c);
  // Avec ce qui est déjà noté chez toi : chaque pièce ne sert qu'une fois
  const compte = (f, garde) => { const m = new Map(); for (const x of f) if (garde(x)) m.set(x, (m.get(x) || 0) + 1); return m; };
  const stockT = compte(c.parc.tetes, () => true), stockM = compte(c.parc.mods, (m) => !modOf(m).active);
  const dispo = (cur, i, j) => { const pris = compte(j < 0 ? cur.map((f) => f.head) : cur.flatMap((f) => f.mods), Boolean); return [...(j < 0 ? stockT : stockM)].filter(([id, n]) => (pris.get(id) || 0) < n).map(([id]) => id); };
  const p = monte(c, dispo), pc2 = changes(c.fits, p.fits, c.on);
  if (pc2.length && p.pct < r.ici.pct - 1) r.possede = { ...p, l: pc2 };
  // Rien ne passe ? Un gadget posé en plus, puis davantage de têtes
  const avecGad = (on) => meilleur(c, on) || GADGETS.filter((g) => (g.res || 0) < 0).map((g) => meilleur(c, on, g.id)).filter(Boolean).sort((x, y) => y.note - x.note)[0] || null;
  let a = avecGad(c.on), on = c.on;
  for (let n = c.on.length + 1; !a && n <= c.ship.seats.length; n++) { on = c.ship.seats.map((_, i) => i).slice(0, n); a = avecGad(on); if (a) r.laisse = `With ${c.on.length > 1 ? NOMBRES[c.on.length] + " heads" : "a single head"}, nothing works: it takes a crew of at least ${NOMBRES[n]}.`; }
  if (a) r.achat = { ...a, l: changes(c.fits, a.fits, on), tetes: on.length };
  else if (!r.place.length) r.laisse = "Leave it: even the best loadout isn't enough.";
  return r;
}

// ------------------------------------------------------------------ à la voix
export const comprend = (t) => /\b(?:qu'est[- ]ce qu'il|que|quoi)\b.{0,14}\bfau(?:t|drait)\b.{0,22}\b(?:rocher|caillou|roche|casser|fracturer)\b|\b(?:il|qu'il) (?:me|nous) (?:faut|faudrait) quoi\b.{0,16}\b(?:rocher|caillou|casser)\b|\b(?:je|on|tu) (?:peux|peut|pourrai[st]?|sais|va|vas)\b.{0,16}\b(?:casser|fracturer)\b.{0,10}\b(?:rocher|caillou|roche|ca|le)\b|\b(?:ce|le) (?:rocher|caillou)\b.{0,12}\b(?:passe|cassable|casse)\b|\b(?:quel|quelle) (?:equipement|laser|tete|loadout)\b.{0,20}\b(?:rocher|caillou)\b/.test(t);
export function repond() {
  const c = conseille();
  if (c.sansRes) return { dit: "I have its mass, but I can't read its resistance. Type it in on the Mining page." };
  if (c.vide) return { dit: "I don't have a rock. Scan it, or type its mass on the Mining page." };
  const p = (n) => `${Math.round(n)} percent`, bouge = c.ici.inst > 400 ? " It's very unstable, bring the power up slowly." : "";
  if (c.fort) return { dit: c.v.big === "ONE LASER IS ENOUGH" ? "One laser is enough, with several you'll blow it up." : situation().rock.mass < 1000 ? "It's small: try extracting it first." : "You're too strong for it. Use small taps, or back off a bit." };
  if (c.v.c === "ok") return { dit: `It'll break. Aim for ${p(c.v.aim)}.${bouge}` };
  if (c.v.big === "BORDERLINE") return { dit: `It'll only just break: ${p(c.v.aim)}, no margin.${bouge}`, montre: true };
  const suite = c.achat && !c.laisse ? ` Otherwise, the best option would be ${liste(c.achat.l).join(" and ").replaceAll(" × ", " ")}.` : "";
  if (c.place.length) return { dit: `Not as is. With ${c.place[0].dit}, it breaks at ${p(c.place[0].pct)}.${suite}`, montre: true };
  if (c.possede && c.possede.ok) return { dit: `Not with what's fitted. But you have what it takes: ${liste(c.possede.l).join(" and ").replaceAll(" × ", " ")}, and it breaks at ${p(c.possede.pct)}.`, montre: true };
  if (c.laisse) return { dit: `${c.laisse}${c.achat ? ` And with ${liste(c.achat.l).join(" and ").replaceAll(" × ", " ")}.` : ""}${rond(c.masse) ? ` Look for something under ${nb(rond(c.masse))} kilos instead.` : ""}`, montre: true };
  return { dit: c.achat ? `Too hard for your gear. You'd need ${liste(c.achat.l).join(" and ").replaceAll(" × ", " ")}${c.achat.gad ? `, plus one ${c.achat.gad}` : ""}. I'm showing you the prices.` : "Too hard. Leave it.", montre: true };
}

// ------------------------------------------------------------------ la fiche
const enVente = (x) => x.n + (x.tete ? " Mining Laser" : " Module");
const chiffres = (r, inst) => `<div class="rc-c"><span>AIM<b class="num ${r.ok ? (r.pct > VISE ? "warn" : "ok") : "bad"}">${r.pct > 999 ? "> 999%" : pc(r.pct)}</b></span><span>WINDOW<b class="num ${r.win < 0.7 ? "warn" : ""}">× ${r.win.toFixed(1).replace(".", ".")}</b></span>${inst ? `<span>INSTABILITY<b class="num ${r.inst > 400 ? "warn" : ""}">${nb(r.inst)}</b></span>` : ""}</div>`;
export function ouvre() {
  const c0 = situation(), c = conseille(c0);
  if (c.vide) return toast(c.sansRes ? "Resistance not read: type it in first" : "Scan a rock, or type its mass", "warn");
  let prix = null;
  const inst = c0.rock.inst > 0, n = c0.on.length;
  const s = sheet({
    title: "What you need for this rock", ico: "mining", size: "lg", cls: "rc-sheet",
    body: (el) => {
      const carte = (titre, dit, r, plus = "") => `<div class="rc-r"><div class="rc-t"><small>${titre}</small><b>${dit}</b>${plus}</div>${r ? chiffres(r, inst) : ""}</div>`;
      const dessine = () => {
        const somme = c.achat && prix ? c.achat.l.reduce((a, x) => a + (prix[enVente(x)] ? prix[enVente(x)].offres[0].prix * x.q : 0), 0) : 0;
        const ou = (x) => { if (!prix) return "Prices loading…"; const o = prix[enVente(x)], t = o && (o.pres && o.pres.rang < 2 ? o.pres : o.offres[0]); return t ? `${nb(t.prix)} aUEC, ${esc(t.lieu)}${t.systeme ? ", " + esc(t.systeme) : ""}` : "not sold in shops"; };
        el.innerHTML = `<div class="rc-h"><b class="num">${nb(c0.rock.mass)} kg</b><span>resistance <b class="num">${c0.rock.res}%</b></span>${inst ? `<span>instability <b class="num">${nb(c0.rock.inst)}</b></span>` : ""}<span class="rc-s">${esc(c0.ship.name)}${c0.ship.seats.length > 1 ? `, ${n} head${n > 1 ? "s" : ""}` : ""}</span></div>`
          + carte("WITH WHAT'S FITTED", c.fort ? "Too strong: small taps, from further away, or EXTRACT" : c.v.c === "ok" ? "It'll break" : c.v.big === "BORDERLINE" ? "It'll break, no margin" : "Too hard", c.ici)
          + (c.laisse ? `<p class="rc-non">${icon("alert")}<span>${esc(c.laisse)}</span></p>` : "")
          + c.place.map((x, i) => carte(i ? "OR" : "RIGHT NOW", esc(x.dit[0].toUpperCase() + x.dit.slice(1)), x)).join("")
          + (c.possede ? carte("WITH WHAT YOU ALREADY HAVE", esc(liste(c.possede.l).join(", ")), c.possede) : "")
          + (c.achat && c.achat.l.length ? carte(c.achat.tetes > n ? `BEST SETUP, CREW OF ${NOMBRES[c.achat.tetes].toUpperCase()}` : "BEST SETUP", esc(liste(c.achat.l).join(", ") + (c.achat.gad ? `, and one ${c.achat.gad} attached` : "")), c.achat, `<ul class="rc-a">${c.achat.l.map((x) => `<li><span>${x.q > 1 ? x.q + " × " : ""}${esc(x.n)}</span><small>${ou(x)}</small></li>`).join("")}</ul><button class="btn rc-plus">${icon("cart")}<span>ADD TO MY LIST${somme ? ` · ${nb(somme)} aUEC` : ""}</span></button>`) : "")
          + (c.v.c === "bad" && rond(c.masse30) ? `<p class="note">With what's fitted, look for rocks ${[rond(c.masse) ? `under ${nb(rond(c.masse))} kg at ${c0.rock.res}% resistance` : "", `under ${nb(rond(c.masse30))} kg at 30%`].filter(Boolean).join(", or ")}.</p>` : "")
          + (c.v.c === "bad" && !c.possede ? `<p class="note">Your other heads and modules count if they're noted in the loadout of your mining ships.</p>` : "");
      };
      dessine();
      onTap(el, ".rc-plus", (b) => { for (const x of c.achat.l) COURSES.ajoute({ n: enVente(x), q: x.q }); b.disabled = true; toast("Added to your shopping list", "ok"); });
      if (c.achat && c.achat.l.length && H.hangar) H.hangar.boutiques(c.achat.l.map(enVente), lieux(store.frame)).then((r) => { prix = (r && r.ok && r.l) || {}; if (el.isConnected) dessine(); }).catch(() => { prix = {}; if (el.isConnected) dessine(); });
    },
  });
  return s;
}
