// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › CRAFTING › PLANIFIER : les objets que tu veux fabriquer, en quelle quantité, et la liste des ressources à réunir : ce que tu as
// déjà dans STOCK, ce qui manque, où l'acheter et combien ça coûte (prix d'UEX), ou où le miner.
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { esc, plat } from "../core/util.js";
import { toast, keyboard, numpad, confirmHold } from "../core/ui.js";
import { store } from "../core/store.js";
import { lieux } from "../data/decks.js";
import { nb } from "../core/flotte.js";
import * as C from "../core/craft.js";
import { ouvre as acheter } from "./acheter.js";
import { findSheet, oreFromText } from "./minerais.js";

const H = window.helm;
let el = null, plans = () => [], aMoi = () => false, type = () => "", stock = [], at = 0, annule = null;
const prix = new Map(); // ressource → fiche de prix, ou null si aucune boutique n'en vend
const unite = (e, v) => (e.u === "scu" ? C.nombre(v) + " SCU" : "× " + nb(v));

export function monte(boite, o) {
  el = boite; plans = o.plans; aMoi = o.aMoi; type = o.type;
  el.innerHTML = `<div class="pl-g"><div class="pl-h"><button class="btn primary" data-p="ajoute">${icon("plus")}<span>Ajouter un objet</span></button><span class="pl-temps"></span><span class="grow"></span><button class="btn ghost" data-p="vide"></button></div>
    <div class="bp-list scroll pl-objets"></div></div><div class="bp-side card scroll pl-cote"></div>`;
  onTap(el, "[data-p]", action);
}
// À l'ouverture de l'onglet : ton stock et les prix, relus
export async function montre() {
  dessine();
  const s = await H.stock.all().catch(() => null);
  stock = (s && s.ressources) || [];
  await C.complete(plans());
  dessine(); lisPrix();
}
async function lisPrix() {
  const n = C.besoins(plans(), stock).filter((e) => e.u === "scu" && !prix.has(e.n)).map((e) => e.n);
  if (!n.length) return;
  const r = await H.prix.ressources(n, lieux(store.frame)).catch(() => null);
  if (!r || !r.ok) return;
  at = r.at;
  for (const x of n) prix.set(x, (r.l && r.l[x]) || null);
  dessine();
}
const meilleur = (e) => { const f = e.u === "scu" ? prix.get(e.n) : null; return f ? f.offres.find((o) => !o.fini) || f.offres[0] : f; };
function sous(e) {
  if (!(e.reste > 0)) return e.coche ? "tu l'as réuni" : "dans ton stock";
  const o = meilleur(e);
  return [e.as > 0 ? `tu as ${unite(e, e.as)} sur ${unite(e, e.t)}` : "", o ? `${nb(o.prix * e.reste)} aUEC · ${o.lieu}` : o === null ? "à miner" : ""].filter(Boolean).join(" · ");
}
export function dessine() {
  if (!el || !el.offsetParent) return;
  const l = plans(), par = new Map(l.map((b) => [b.id, b])), p = C.plan().filter((x) => par.has(x.id)), g = el.querySelector(".pl-objets"), d = el.querySelector(".pl-cote"), hg = g.scrollTop, hd = d.scrollTop;
  const s = p.reduce((a, x) => a + C.temps(par.get(x.id).t) * x.n, 0), v = el.querySelector('[data-p="vide"]');
  el.querySelector(".pl-temps").innerHTML = p.length ? `<b class="num">${esc(C.duree(s))}</b> de fabrication` : "";
  v.hidden = !p.length && !annule;
  v.innerHTML = p.length ? `${icon("trash")}<span>Tout enlever</span>` : `${icon("back")}<span>Remettre</span>`;
  g.innerHTML = p.length ? p.map((x) => { const b = par.get(x.id); return `<div class="pl-l"><span class="bp-n">${esc(b.n)}<small>${esc(type(b.ty))} · ${esc(C.duree(C.temps(b.t)))}${aMoi(b) ? "" : ` · <i>tu n'as pas ce blueprint</i>`}</small></span>
      <button class="bp-ic" data-p="moins:${b.id}" aria-label="Un de moins">${icon(x.n > 1 ? "minus" : "trash")}</button><button class="pl-n num" data-p="n:${b.id}" aria-label="Quantité">${x.n}</button><button class="bp-ic" data-p="plus:${b.id}" aria-label="Un de plus">${icon("plus")}</button></div>`; }).join("")
    : `<div class="empty">${icon("workshop")}<p>${l.length ? "Rien de prévu. Ajoute ce que tu veux fabriquer, ici ou avec le bouton « Planifier » d'un blueprint : Helm fait la liste des ressources." : "Chargement des blueprints…"}</p></div>`;
  const r = C.besoins(l, stock), reste = r.filter((e) => e.reste > 0), pl = (n) => (n > 1 ? "s" : "");
  const cout = reste.reduce((a, e) => a + (meilleur(e) ? meilleur(e).prix * e.reste : 0), 0), mine = reste.filter((e) => meilleur(e) === null).length;
  d.innerHTML = !r.length ? `<p class="empty">Les ressources à réunir s'afficheront ici.</p>`
    : `<div class="bp-h"><h3>${reste.length ? "À RÉUNIR" : "TU AS TOUT"}</h3><small>${reste.length ? `${reste.length} ressource${pl(reste.length)} sur ${r.length}` : "À toi de fabriquer."}</small></div>
      ${r.map((e, i) => `<div class="pl-r${e.reste > 0 ? "" : " ok"}"><button class="pl-c" data-p="c:${i}" aria-label="${e.coche ? "Je ne l'ai plus" : "Je l'ai"}">${icon("check")}</button><button class="pl-q" data-p="r:${i}"><b>${esc(e.n)}</b><small>${esc(sous(e))}</small></button><span class="num">${unite(e, e.reste > 0 ? e.reste : e.t)}</span></div>`).join("")}
      ${cout || mine ? `<p class="pl-tot">${cout ? `Tout acheter : environ <b class="num">${nb(cout)}</b> aUEC${mine ? `, plus ${mine} ressource${pl(mine)} à miner` : ""}.` : "Aucune boutique connue n'en vend : tout se mine."}</p>` : ""}
      <p class="ach-src">Touche une ressource pour voir où la trouver, ou sa coche si tu l'as déjà. Le stock compté est celui de l'écran STOCK${at ? ", les prix viennent d'UEX (uexcorp.space)" : ""}.</p>`;
  g.scrollTop = hg; d.scrollTop = hd;
}
async function action(b) {
  const [a, x] = b.dataset.p.split(":"), l = plans(), change = (n) => { C.regle(x, n); annule = null; dessine(); lisPrix(); };
  if (a === "plus") return change(C.combien(x) + 1);
  if (a === "moins") return change(C.combien(x) - 1);
  if (a === "n") {
    const r = await numpad({ title: "Combien en fabriquer ?", value: C.combien(x), decimals: 0, min: 0, max: C.MAX, presets: [1, 2, 5, 10, 20] });
    return r ? change(r.value) : undefined;
  }
  if (a === "vide") {
    if (!C.plan().length) { if (annule) annule(); annule = null; return dessine(); }
    if (await confirmHold({ title: "Tout enlever ?", text: "La liste des objets à fabriquer et tes coches s'effacent. Un bouton permet de les remettre.", label: "Maintenir pour tout enlever", ms: 800 })) { annule = C.vide(); dessine(); }
    return;
  }
  if (a === "ajoute") {
    if (!l.length) return toast("Les blueprints ne sont pas encore chargés", "warn");
    const serre = (t) => plat(t).replace(/ /g, ""), debut = (n, s) => (serre(n).startsWith(s) ? 0 : 1); // « p6lr » trouve « P6-LR »
    const cherche = (t) => { const s = serre(t); return !s ? [] : [...new Set(l.map((p) => p.n).filter((n) => serre(n).includes(s)))].sort((n, m) => debut(n, s) - debut(m, s) || n.localeCompare(m)); };
    const v = await keyboard({ title: "Que veux-tu fabriquer ?", placeholder: "Nom d'un objet", ico: "workshop", okLabel: "Ajouter", suggest: (t) => (t.trim().length < 2 ? [] : cherche(t.trim())) });
    if (!v || !v.trim()) return;
    const nom = cherche(v.trim())[0], meme = l.filter((p) => p.n === nom), p = meme.find(aMoi) || meme[0]; // même nom deux fois : celui que tu as
    if (!p) return toast(`Aucun blueprint ne s'appelle « ${v.trim()} »`, "warn");
    C.regle(p.id, C.combien(p.id) + 1); annule = null; dessine();
    if (await C.complete(l)) dessine();
    return lisPrix();
  }
  const e = C.besoins(l, stock)[Number(x)];
  if (!e) return;
  if (a === "c") {
    if (!e.coche && !(e.reste > 0)) return toast("Déjà dans ton stock", "");
    C.coche(e);
    return dessine();
  }
  // Où la trouver : en boutique si elle s'y vend, sinon la fiche du minerai
  const f = prix.get(e.n), o = oreFromText(e.n);
  if (f) return acheter({ ok: true, at, vente: false, objets: [f] }, e.n);
  if (o) return findSheet(o.id);
  toast(`Helm ne connaît pas d'endroit où trouver ${e.n}`, "");
}
