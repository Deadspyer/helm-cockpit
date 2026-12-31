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
  el.innerHTML = `<div class="pl-g"><div class="pl-h"><button class="btn primary" data-p="ajoute">${icon("plus")}<span>Add an item</span></button><span class="pl-temps"></span><span class="grow"></span><button class="btn ghost" data-p="vide"></button></div>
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
  if (!(e.reste > 0)) return e.coche ? "you've gathered it" : "in your stock";
  const o = meilleur(e);
  return [e.as > 0 ? `you have ${unite(e, e.as)} of ${unite(e, e.t)}` : "", o ? `${nb(o.prix * e.reste)} aUEC · ${o.lieu}` : o === null ? "to mine" : ""].filter(Boolean).join(" · ");
}
export function dessine() {
  if (!el || !el.offsetParent) return;
  const l = plans(), par = new Map(l.map((b) => [b.id, b])), p = C.plan().filter((x) => par.has(x.id)), g = el.querySelector(".pl-objets"), d = el.querySelector(".pl-cote"), hg = g.scrollTop, hd = d.scrollTop;
  const s = p.reduce((a, x) => a + C.temps(par.get(x.id).t) * x.n, 0), v = el.querySelector('[data-p="vide"]');
  el.querySelector(".pl-temps").innerHTML = p.length ? `<b class="num">${esc(C.duree(s))}</b> of crafting` : "";
  v.hidden = !p.length && !annule;
  v.innerHTML = p.length ? `${icon("trash")}<span>Remove all</span>` : `${icon("back")}<span>Put back</span>`;
  g.innerHTML = p.length ? p.map((x) => { const b = par.get(x.id); return `<div class="pl-l"><span class="bp-n">${esc(b.n)}<small>${esc(type(b.ty))} · ${esc(C.duree(C.temps(b.t)))}${aMoi(b) ? "" : ` · <i>you don't have this blueprint</i>`}</small></span>
      <button class="bp-ic" data-p="moins:${b.id}" aria-label="One less">${icon(x.n > 1 ? "minus" : "trash")}</button><button class="pl-n num" data-p="n:${b.id}" aria-label="Quantity">${x.n}</button><button class="bp-ic" data-p="plus:${b.id}" aria-label="One more">${icon("plus")}</button></div>`; }).join("")
    : `<div class="empty">${icon("workshop")}<p>${l.length ? "Nothing planned. Add what you want to craft, here or with a blueprint's “Plan” button: Helm makes the list of resources." : "Loading blueprints…"}</p></div>`;
  const r = C.besoins(l, stock), reste = r.filter((e) => e.reste > 0), pl = (n) => (n > 1 ? "s" : "");
  const cout = reste.reduce((a, e) => a + (meilleur(e) ? meilleur(e).prix * e.reste : 0), 0), mine = reste.filter((e) => meilleur(e) === null).length;
  d.innerHTML = !r.length ? `<p class="empty">The resources to gather will show up here.</p>`
    : `<div class="bp-h"><h3>${reste.length ? "TO GATHER" : "YOU HAVE IT ALL"}</h3><small>${reste.length ? `${reste.length} resource${pl(reste.length)} out of ${r.length}` : "Time to craft."}</small></div>
      ${r.map((e, i) => `<div class="pl-r${e.reste > 0 ? "" : " ok"}"><button class="pl-c" data-p="c:${i}" aria-label="${e.coche ? "I no longer have it" : "I have it"}">${icon("check")}</button><button class="pl-q" data-p="r:${i}"><b>${esc(e.n)}</b><small>${esc(sous(e))}</small></button><span class="num">${unite(e, e.reste > 0 ? e.reste : e.t)}</span></div>`).join("")}
      ${cout || mine ? `<p class="pl-tot">${cout ? `Buy everything: about <b class="num">${nb(cout)}</b> aUEC${mine ? `, plus ${mine} resource${pl(mine)} to mine` : ""}.` : "No known shop sells any of it: it's all to be mined."}</p>` : ""}
      <p class="ach-src">Tap a resource to see where to find it, or its tick box if you already have it. The stock counted is the one on the STOCK screen${at ? ", prices come from UEX (uexcorp.space)" : ""}.</p>`;
  g.scrollTop = hg; d.scrollTop = hd;
}
async function action(b) {
  const [a, x] = b.dataset.p.split(":"), l = plans(), change = (n) => { C.regle(x, n); annule = null; dessine(); lisPrix(); };
  if (a === "plus") return change(C.combien(x) + 1);
  if (a === "moins") return change(C.combien(x) - 1);
  if (a === "n") {
    const r = await numpad({ title: "How many to craft?", value: C.combien(x), decimals: 0, min: 0, max: C.MAX, presets: [1, 2, 5, 10, 20] });
    return r ? change(r.value) : undefined;
  }
  if (a === "vide") {
    if (!C.plan().length) { if (annule) annule(); annule = null; return dessine(); }
    if (await confirmHold({ title: "Remove all?", text: "The list of items to craft and your ticks will be cleared. A button lets you put them back.", label: "Hold to remove all", ms: 800 })) { annule = C.vide(); dessine(); }
    return;
  }
  if (a === "ajoute") {
    if (!l.length) return toast("The blueprints aren't loaded yet", "warn");
    const serre = (t) => plat(t).replace(/ /g, ""), debut = (n, s) => (serre(n).startsWith(s) ? 0 : 1); // « p6lr » trouve « P6-LR »
    const cherche = (t) => { const s = serre(t); return !s ? [] : [...new Set(l.map((p) => p.n).filter((n) => serre(n).includes(s)))].sort((n, m) => debut(n, s) - debut(m, s) || n.localeCompare(m)); };
    const v = await keyboard({ title: "What do you want to craft?", placeholder: "Item name", ico: "workshop", okLabel: "Add", suggest: (t) => (t.trim().length < 2 ? [] : cherche(t.trim())) });
    if (!v || !v.trim()) return;
    const nom = cherche(v.trim())[0], meme = l.filter((p) => p.n === nom), p = meme.find(aMoi) || meme[0]; // même nom deux fois : celui que tu as
    if (!p) return toast(`No blueprint is called “${v.trim()}”`, "warn");
    C.regle(p.id, C.combien(p.id) + 1); annule = null; dessine();
    if (await C.complete(l)) dessine();
    return lisPrix();
  }
  const e = C.besoins(l, stock)[Number(x)];
  if (!e) return;
  if (a === "c") {
    if (!e.coche && !(e.reste > 0)) return toast("Already in your stock", "");
    C.coche(e);
    return dessine();
  }
  // Où la trouver : en boutique si elle s'y vend, sinon la fiche du minerai
  const f = prix.get(e.n), o = oreFromText(e.n);
  if (f) return acheter({ ok: true, at, vente: false, objets: [f] }, e.n);
  if (o) return findSheet(o.id);
  toast(`Helm doesn't know where to find ${e.n}`, "");
}
