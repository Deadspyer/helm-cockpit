// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Tes réputations. Le jeu ne donne ni rang ni points : tu règles ton rang quand tu veux, dans un sens ou dans l'autre, et Helm
// ajoute les points des missions réussies depuis (vues dans le journal, services/reputations.js). C'est une estimation.
// Mémoire partagée avec les autres écrans : « rep » { « faction|échelle »: { n, min, pts, at } }, ce que tu as réglé et quand, et
// « rep.m » { mission: « 0 » (à ne pas compter) ou les échelles choisies quand deux factions donnent la même mission }.
import { bus, mem, WEB } from "./util.js";

const H = window.helm;
let d = null, job = null;

export const regles = () => ({ ...(mem.get("rep", {}) || {}) });
const choix = () => ({ ...(mem.get("rep.m", {}) || {}) });
const change = () => bus.emit("reputation");
export const cleGain = (g) => g.map((x) => x.k).sort().join(" ");

// ------------------------------------------------------------------ calcul
const rangDe = (r, pts) => { let i = 0; for (let k = 0; k < r.length; k++) if (pts >= r[k].min) i = k; return i; };
// Ce que cette mission t'a rapporté : rien si tu l'as retirée, ou si on ne sait pas encore pour qui elle était
const prise = (m, c) => (c[m.id] === "0" ? null : c[m.id] ? m.g.find((g) => cleGain(g) === c[m.id]) : m.g.length === 1 ? m.g[0] : null) || null;
export function calcule(e, base, missions = [], c = {}) {
  const pour = missions.filter((m) => (prise(m, c) || []).some((x) => x.k === e.k));
  if (!base) return { ...e, i: -1, pts: 0, part: 0, reste: 0, suite: e.r[0], faites: [], vues: pour.length };
  let pts = base.pts;
  // Les seuils ont changé avec le jeu : ton rang garde son nom, et ton avance
  const j = e.r.findIndex((x) => x.n === base.n);
  if (j >= 0 && e.r[j].min !== base.min) pts = Math.min(e.r[j].min + (base.pts - base.min), e.r[j + 1] ? e.r[j + 1].min - 1 : Infinity);
  const faites = pour.filter((m) => m.at > base.at).map((m) => ({ id: m.id, t: m.t, at: m.at, a: prise(m, c).find((x) => x.k === e.k).a }));
  pts += faites.reduce((a, x) => a + x.a, 0);
  const i = rangDe(e.r, pts), s = e.r[i + 1] || null, g = e.r[i].g;
  return { ...e, i, pts, part: s ? Math.max(0, Math.min(1, (pts - e.r[i].min) / (s.min - e.r[i].min))) : 1, reste: s && g ? Math.max(1, Math.ceil((s.min - pts) / g)) : 0, suite: s, faites, vues: pour.length };
}

// ------------------------------------------------------------------ données
export async function lis(force = false) {
  if (d && !force) return d;
  job = job || H.rep.etat(force).finally(() => { job = null; });
  const r = await job;
  if (r.error) throw new Error(r.error);
  d = r;
  if (!WEB) { reprend(); for (const x of r.rangs || []) rangDuJeu(x); }
  return d;
}
// Tes rangs réglés avant la 6.8 : une seule échelle par faction, sans date. Repris tels quels, comptés à partir de maintenant
function reprend() {
  retrouve();
  const l = regles(), vieux = Object.keys(l).filter((k) => !k.includes("|"));
  if (!vieux.length) return;
  for (const id of vieux) {
    const v = l[id], des = d.ech.filter((e) => e.f === id), e = des.find((x) => x.r.some((r) => r.n === v.n)) || des[0];
    delete l[id];
    if (e && !l[e.k]) { const r = e.r.find((x) => x.n === v.n) || e.r[rangDe(e.r, v.min || 0)]; l[e.k] = { n: r.n, min: r.min, pts: r.min, at: new Date().toISOString() }; }
  }
  mem.set("rep", l);
}
// Rangs réglés pendant une panne du wiki, sous les noms de FleetYards (« @Faction|échelle ») : repris sous les clés du wiki dès qu'il revient
function retrouve() {
  const l = regles(), c = choix(); if (d.ech.some((e) => e.k[0] === "@") || !(Object.keys(l).some((k) => k[0] === "@") || Object.values(c).some((v) => String(v)[0] === "@"))) return;
  const vers = (k, n) => { const [nom, ech] = k.slice(1).split("|"), des = d.ech.filter((e) => e.n === nom); return (des.find((e) => e.k.endsWith("|" + ech)) || des.find((e) => n && e.r.some((r) => r.n === n)) || {}).k; };
  for (const k of Object.keys(l).filter((x) => x[0] === "@")) { const j = vers(k, l[k].n); if (j) { if (!l[j]) l[j] = l[k]; delete l[k]; } }
  for (const [id, v] of Object.entries(c)) if (String(v)[0] === "@") { const j = v.split(/ (?=@)/).map((k) => vers(k)); if (j.every(Boolean)) c[id] = j.sort().join(" "); else delete c[id]; }
  mem.set("rep", l); mem.set("rep.m", c);
}
// Le jeu a écrit ton rang lui-même (main/donnees/journal.json, « reputation ») : c'est lui qui a raison
function rangDuJeu(r) {
  const l = regles(), dit = String(r.faction || "").toLowerCase(), des = d.ech.filter((e) => e.n.toLowerCase() === dit), e = des.find((x) => x.r.some((y) => y.n === r.rang)) || (des.length === 1 ? des[0] : null);
  if (!e || (l[e.k] && l[e.k].at >= r.at)) return false;
  const i = r.rang ? e.r.findIndex((y) => y.n === r.rang) : rangDe(e.r, r.points);
  if (i < 0) return false;
  l[e.k] = { n: e.r[i].n, min: e.r[i].min, pts: Math.max(e.r[i].min, r.points || 0), at: r.at };
  mem.set("rep", l);
  return true;
}
// Toutes les échelles : les tiennes d'abord, puis celles des factions pour qui tu as déjà travaillé, puis les autres
export async function toutes() {
  await lis();
  const l = regles(), c = choix();
  return d.ech.map((e) => calcule(e, l[e.k], d.missions, c)).sort((a, b) => (b.i >= 0) - (a.i >= 0) || (a.i >= 0 ? b.i - a.i || b.part - a.part : (b.vues > 0) - (a.vues > 0)) || a.n.localeCompare(b.n) || a.k.localeCompare(b.k));
}
// Réussies, mais deux factions donnent cette mission : à toi de dire laquelle c'était
export async function aPreciser() {
  await lis();
  const l = regles(), c = choix();
  return d.missions.filter((m) => m.g.length > 1 && !c[m.id] && m.g.some((g) => g.some((x) => l[x.k] && m.at > l[x.k].at))).map((m) => ({ id: m.id, t: m.t, l: m.g.map((g) => ({ c: cleGain(g), nom: (d.ech.find((e) => e.k === g[0].k) || {}).n || "" })) })).slice(0, 3);
}

// ------------------------------------------------------------------ ce que tu règles
// part : où tu en es dans ce rang, de 0 à 1
export function regle(e, i, part = 0) {
  const l = regles();
  if (i < 0) delete l[e.k];
  else { const r = e.r[Math.min(i, e.r.length - 1)], s = e.r[i + 1]; l[e.k] = { n: r.n, min: r.min, pts: s ? Math.min(s.min - 1, Math.round(r.min + (s.min - r.min) * part)) : r.min, at: new Date().toISOString() }; }
  mem.set("rep", l); change();
}
export function precise(id, c) {
  const l = choix(); l[id] = c;
  // Seules les missions que le journal connaît encore gardent leur réponse
  if (d) for (const k of Object.keys(l)) if (k !== id && !d.missions.some((m) => m.id === k)) delete l[k];
  mem.set("rep.m", l); change();
}

// ------------------------------------------------------------------ missions des plans
// true : ton rang suffit ; false : pas encore ; null : on ne sait pas. dit : pourquoi
export function ouverte(m) {
  const des = d && m.rank ? d.ech.filter((e) => e.n === m.faction && e.r.some((r) => r.n === m.rank && r.min === m.rankRep)) : [];
  if (!des.length) return { ok: null };
  if (!m.rankRep) return { ok: true };
  const l = regles(), a = des.filter((e) => l[e.k]).map((e) => calcule(e, l[e.k], d.missions, choix()));
  if (a.some((e) => e.pts >= m.rankRep)) return { ok: true };
  return { ok: false, dit: a.length ? `rang trop bas (tu es ${a[0].r[a[0].i].n})` : "règle ton rang dans RÉPUTATION" };
}

// ------------------------------------------------------------------ en direct
export function demarre() {
  if (!H.rep) return;
  H.rep.onMission((m) => {
    if (!d) return; // pas encore ouvert : tout sera compté à la première lecture
    const l = regles(), c = choix(), avant = new Map(d.ech.filter((e) => l[e.k]).map((e) => [e.k, calcule(e, l[e.k], d.missions, c)]));
    d.missions = [m, ...d.missions.filter((x) => x.id !== m.id)];
    for (const [k, a] of avant) { const e = calcule(d.ech.find((x) => x.k === k), l[k], d.missions, c); if (e.i > a.i && !WEB) bus.emit("notify", { txt: `${e.n} : tu passes ${e.r[e.i].n}, d'après mes comptes`, lv: "good", ico: "people" }); }
    change();
  });
  if (!WEB) {
    H.rep.onRang(async (r) => { if ((await lis().catch(() => null)) && rangDuJeu(r)) change(); });
    // Tu suis au moins une faction : prêt à compter, même sans ouvrir l'écran
    if (Object.keys(regles()).length) setTimeout(() => lis().catch(() => {}), 12e3);
  }
  if (H.donnees && H.donnees.onChange) H.donnees.onChange(() => { d = null; change(); });
  bus.on("mem", (k) => { if (k === "rep" || k === "rep.m") change(); });
}
