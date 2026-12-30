// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Iris, où acheter… ? », « où vendre… ? » : la recherche se fait sur ce PC, dans les prix d'UEX (services/prix.js).
// À la voix, Iris donne le meilleur prix et le plus près ; la fiche montre tout, et propose les noms pendant la saisie.
import { icon } from "../core/icons.js";
import { esc, norm, ecart, mem } from "../core/util.js";
import { store } from "../core/store.js";
import { sheet, toast, keyboard, segmented } from "../core/ui.js";
import { onTap } from "../core/touch.js";
import { lieux } from "../data/decks.js";

const H = window.helm;
const nb = (n) => Math.round(n).toLocaleString("en-GB");
const jours = (at) => Math.max(0, Math.floor((Date.now() - at) / 864e5));
export const age = (at) => { const j = jours(at); return j <= 0 ? "today" : j === 1 ? "yesterday" : j < 60 ? `${j} days ago` : `${Math.round(j / 30)} months ago`; };
export const RES = -1; // les ressources (services/prix.js)
const CATS = { [RES]: "resource", 0: "ship", 1: "arm armor", 2: "backpack", 3: "helmet", 4: "leg armor", 5: "torso armor", 7: "armor", 8: "shoes", 9: "gloves", 10: "hat", 11: "jacket", 13: "pants", 14: "top", 16: "consumable", 17: "weapon attachment", 18: "weapon or tool", 19: "cooler", 21: "power plant", 22: "quantum drive", 23: "shield", 24: "undersuit", 28: "gadget", 29: "mining laser", 30: "mining module", 31: "salvage", 32: "ship weapon", 33: "missile rack", 34: "missile", 35: "turret", 62: "drink", 63: "meal", 67: "tractor beam", 70: "bomb", 73: "mobiGlas", 74: "module", 82: "flight blade", 83: "radar", 86: "jump module", 110: "salvage" };
export const sorte = (c) => CATS[c] || "";
const DITE = { 19: "refroidisseur", 21: "power plant", 31: "salvage", 110: "salvage" }; // à voix haute, le mot français

// ------------------------------------------------------------------ à la voix
// Comparé sans accents : « où » devient « ou »
const plat = (t) => norm(t).replace(/’/g, "'");
const ACHAT = /\b(ou|combien|quel(le)?s?)\b.{0,40}\b(achet\w*|cout\w*)|\bou\b.{0,30}\b(trouv\w*|vend\w*)\b.{0,60}\b(a vendre|en vente|pas cher|meilleur prix)|\b(voudrais|aimerais|veux|voulais|cherche a|besoin d'|faudrait|faut que j')\s*.{0,12}\bachete\w*|\b(prix|cout)\s+(du|de la|de l'|des|d'un|d'une|de)\b|\bmeilleur prix\b/;
const VENTE = /\b(ou|a qui|a combien|quel(le)?s? (stations?|prix|comptoirs?))\b.{0,30}\b(re)?(vendre|vends)\b|\b(a )?combien\b.{0,25}\bse (re)?vend(ent)?\b|\b(voudrais|aimerais|veux|voulais|faudrait que je|faut que je)\s*.{0,8}\b(re)?vendre\b|\bprix de (re)?vente\b/;
const PAS = /\bcarburant\b/, PAS_VENTE = /\b(?:ne|n'|pas|avant de)\b/;
const estVente = (t) => { const p = plat(t); return VENTE.test(p) && !PAS_VENTE.test(p); };
export const estAchat = (t) => { const p = plat(t); return !PAS.test(p) && (ACHAT.test(p) || estVente(t)); };

const lieuDit = (o) => o.lieu.replace(/ (Beautiful Glen|Ambitious Dream|Shallow Fields|Lively Pathway|Wide Forest|Faint Glen|High Course|Green Glade|Faithful Dream|Thundering Express|Melodic Fields|Shallow Frontier|Long Forest|Red Crossroads|Modern Icarus|Yellow Core)( Station)?$/i, "");
// Boutiques sans enseigne : dites en français
const GENRES = { "Refinery Shop": "at the refinery", Armor: "at the armor shop", Guns: "at the gun shop", "Ship Weapons": "at the ship weapons shop", "Ship Parts": "at the ship parts shop", "Clothing Shop": "at the clothing shop", Clothing: "at the clothing shop", Bar: "at the bar", Pharmacy: "at the pharmacy", Pizza: "at the pizzeria", "Shop Terminal": "at the shop terminal", "Cargo Services": "at cargo services", Admin: "at the admin terminal", TDD: "at the TDD", "Refinery Ore Sales": "at the refinery terminal", "Ore Sales": "at the ore terminal" };
const chez = (o) => (o.boutique === o.lieu ? `at ${lieuDit(o)}` : `${GENRES[o.boutique] || `at ${o.boutique}`}, ${lieuDit(o)}`);
const quand = (o) => (jours(o.at) > 45 ? ` Careful, this price is ${jours(o.at) < 60 ? `${jours(o.at)} days` : `${Math.round(jours(o.at) / 30)} months`} old.` : "");
const aux = (o) => (o.cat === RES ? "credits per SCU" : "credits"), dans = (x, sys) => (x.systeme && x.systeme !== sys ? `, in ${x.systeme}` : "");
// Vendre : le meilleur prix dans ton système ; ailleurs seulement s'il paie un cinquième de plus
function phraseVente(o, la) {
  const sys = la[0] || "", m = o.offres[0], ici = sys ? o.offres.find((x) => x.rang < 3 && !x.fini) : null, t = ici || m, p = o.pres;
  let d = `${o.nom}: you can sell it for ${nb(t.prix)} ${aux(o)}, ${chez(t)}${dans(t, sys)}.`;
  if (p && !p.fini && p.rang < 2 && (p.lieu !== t.lieu || p.boutique !== t.boutique)) d += ` Closer: ${nb(p.prix)}, ${chez(p)}.`;
  if (ici && m.rang === 3 && m.prix > ici.prix * 1.2) d += ` Much better paid in ${m.systeme}: ${nb(m.prix)}, ${chez(m)}.`;
  return d + (t.stock === 6 ? " Hurry, it's almost full." : "") + quand(t);
}
// Dans ton système d'abord ; ailleurs seulement si ça vaut le voyage (un cinquième de moins)
function phrase(o, la) {
  const sys = la[0] || "", m = o.offres[0], ici = sys ? o.offres.find((x) => x.rang < 3) : null, t = ici || m, p = o.pres;
  let d = `${o.nom}: ${nb(t.prix)} ${aux(o)} ${chez(t)}${dans(t, sys)}.`;
  if (p && p.rang < 2 && (p.lieu !== t.lieu || p.boutique !== t.boutique)) d = p.prix <= t.prix * 1.02 ? `${o.nom}: ${nb(p.prix)} credits, close by, ${chez(p)}.` : `${d} Closer: ${nb(p.prix)} ${chez(p)}.`;
  if (ici && m.rang === 3 && m.prix < ici.prix * 0.8) d += ` Much cheaper in ${m.systeme}: ${nb(m.prix)}, ${chez(m)}.`;
  return d + quand(t);
}
// → { dit, r } : ce qu'Iris répond, et le résultat pour la fiche
export async function repond(texte) {
  const la = lieux(store.frame), s = await H.prix.status(), vend = estVente(texte);
  if (!s.at) { const ok = await H.prix.pretes(); if (!ok) return { dit: "I can't download the prices. Try again later." }; } else H.prix.pretes();
  const r = await H.prix.cherche(texte, la, vend), l = (r && r.objets) || [];
  if (!l.length && r && r.autre) return { dit: vend ? `No known terminal buys that. You can buy it, though: ask me where to buy ${r.autre}.` : `Nobody sells ${r.autre}, you have to mine it. You can sell it, though: ask me where.`, r };
  if (!l.length) return { dit: r && r.mots && r.mots.length ? "I can't find that in any shop. Say the name again, or type it." : "Tell me what: the item's name, and what it is.", r, vide: true };
  if (!r.mots.length) return { dit: `There are several${r.sorte ? `, under ${r.sorte}` : ""}. I'll put the list on screen.`, r };
  // Même nom, deux choses différentes : elle ne devine pas
  const ex = l.filter((x) => x.score >= l[0].score - 0.02), sortes = [...new Set(ex.map((x) => sorte(x.cat)))];
  if (ex.length > 1 && sortes.length > 1 && ex.length < 5) return { dit: `There are ${ex.length === 2 ? "two" : ex.length}: ${ex.map((x) => `${x.nom}, ${DITE[x.cat] || sorte(x.cat) || "something else"}, from ${nb(x.offres[0].prix)}`).join(" ; ")}. Which one?`, r };
  return { dit: (vend ? phraseVente : phrase)(l[0], la), r };
}

// ------------------------------------------------------------------ fiche
const STOCK_A = ["", "vide", "very low stock", "low stock", "medium stock", "good stock", "large stock", "full stock"], STOCK_V = ["", "", "", "", "", "", "almost full", "full, it isn't buying any more"];
const boutique = (x) => (x.boutique === "Refinery Shop" ? "Refinery" : /^Refinery Ore Sales$/.test(x.boutique) ? "Ore sales, refinery" : x.boutique);
// Les lignes d'une fiche de prix, du plus intéressant au moins intéressant (aussi dans HANGAR)
export function offres(o, max = 40, court = false) { // court : une colonne étroite, le système à côté de la boutique
  return o.offres.slice(0, max).map((x) => {
    const st = (o.vente ? STOCK_V : STOCK_A)[x.stock || 0] || "", b = boutique(x);
    const sous = [b === x.lieu ? "" : esc(b), x.rang === 0 ? "you're here" : x.rang === 1 ? "close by" : "", st ? `<i>${st}</i>` : "", court ? esc(x.systeme) : ""].filter(Boolean).join(" · ");
    return `<div class="ach-l${x.rang < 2 ? " pres" : ""}${x.vieux ? " vieux" : ""}${x.fini ? " fini" : ""}"><span class="num">${nb(x.prix)}</span><div><b>${esc(x.lieu)}</b><small>${sous}</small></div><em>${esc(x.systeme)}</em><small class="ach-age">${age(x.at)}</small></div>`;
  }).join("");
}
// Les noms à proposer pendant la saisie, dans chaque sens : lus une fois par ouverture
let noms = {};
const quanta = (s) => norm(s).replace(/quantan/g, "quantain"); // l'ancienne orthographe mène à la nouvelle
const FR = [["fer", "iron"], ["or", "gold"], ["cuivre", "copper"], ["acier", "steel"], ["etain", "tin"], ["titane", "titanium"], ["tungstene", "tungsten"], ["diamant", "diamond"], ["mercure", "mercury"], ["azote", "nitrogen"], ["hydrogene", "hydrogen"], ["ferraille", "scrap"], ["dechets", "waste"], ["aluminium", "aluminum"], ["silicium", "silicon"], ["charbon", "coal"], ["glace", "ice"]];
// l : les noms du sens choisi ; autres : ceux qui n'existent que dans l'autre sens, proposés s'ils commencent pareil (la fiche dit alors quoi faire)
export function propose(l, v, autres = []) {
  const s = quanta(v), tout = l || [], serre = s.replace(/[^a-z0-9]/g, "") || s; // « p6lr » trouve « P6-LR »
  if (!s) return [];
  const fr = FR.filter(([f]) => s.length > 1 && f.startsWith(s)).map(([, e]) => e), note = (n) => { const x = quanta(n); return x === s || fr.includes(x) ? 0 : x.startsWith(s) ? 1 : x.split(/[^a-z0-9]+/).some((m) => m.startsWith(s) || fr.includes(m)) ? 2 : x.includes(s) || x.replace(/[^a-z0-9]/g, "").includes(serre) ? 3 : 9; };
  const la = new Set(tout), r = [...tout.map((n) => [note(n), n]).filter(([k]) => k < 9), ...(autres || []).filter((n) => !la.has(n)).map((n) => [note(n), n]).filter(([k]) => k < 2)].sort((a, b) => a[0] - b[0]).map(([, n]) => n); // à égalité, l'ordre de la liste : les ressources d'abord
  if (r.length || s.length < 4) return r;
  // Une lettre de travers (« qant ») : les noms qui commencent presque pareil
  return tout.filter((n) => { const x = quanta(n); return [-1, 0, 1].some((d) => ecart(x.slice(0, s.length + d), s) < 2); });
}
let demande = "", choisi = 0, res = null, dessine = null, vente = mem.get("achat.sens", "") === "vendre"; // dessine : seulement tant que la fiche est ouverte
export function ouvre(r = null, texte = "", sens = null) { // sens : false acheter, true vendre, sinon le dernier choisi
  if (r) vente = !!r.vente; else if (sens != null) vente = sens;
  // Déjà ouverte : la nouvelle réponse prend la place de l'ancienne
  if (dessine) { if (r) { res = r; demande = texte; choisi = 0; dessine(); } return; }
  res = r; demande = texte; choisi = 0;
  sheet({
    title: "Where to buy, where to sell", ico: "cart", size: "lg", cls: "ach-sheet", onClose: () => { dessine = null; noms = {}; },
    body: (el) => {
      el.innerHTML = `<div class="ach-haut"><div class="ach-sens"></div><button class="set-val" data-c="cherche"><span></span>${icon("search")}</button></div><div class="ach-corps"></div>`;
      const sens = segmented(el.querySelector(".ach-sens"), [{ id: "acheter", label: "BUY", icon: "cart" }, { id: "vendre", label: "SELL", icon: "transfer" }], "", (v) => { vente = v === "vendre"; mem.set("achat.sens", v); lisNoms(); demande ? cherche() : dessine(); });
      const lisNoms = () => { for (const s of [vente, !vente]) if (!noms[s]) { noms[s] = []; H.prix.noms(s).then((l) => { noms[s] = l || []; }).catch(() => { noms[s] = null; }); } };
      dessine = () => {
        const l = (res && res.objets) || [], o = l[choisi];
        sens(vente ? "vendre" : "acheter");
        el.querySelector(".set-val span").innerHTML = demande ? esc(demande) : `<i>${vente ? "What you want to sell" : "What you want to buy"}</i>`;
        el.querySelector(".ach-corps").innerHTML = `${l.length ? `<div class="ach-cols"><div class="ach-objets scroll">${l.map((x, i) => `<button class="${i === choisi ? "on" : ""}" data-c="o:${i}"><b>${esc(x.nom)}</b><small>${esc(sorte(x.cat))}${x.cat === RES ? ", per SCU" : ""}</small><span class="num">${nb(x.offres[0].prix)}</span></button>`).join("")}</div>
          <div class="ach-offres scroll">${offres(o)}</div></div>`
          : res && res.autre ? `<div class="empty"><p>${esc(res.autre)}: ${vente ? "no known terminal buys it, but you can buy it." : "no known shop sells it, but you can sell it."}</p><button class="btn primary" data-c="autre">${icon(vente ? "cart" : "transfer")}<span>${vente ? "Where to buy it" : "Where to sell it"}</span></button></div>`
          : `<p class="empty">${res ? `Nothing by that name ${vente ? "among buyers" : "in shops"}. Try the in-game name, or part of it.` : `Type the first letters and Helm suggests the rest. Or ask out loud: “Iris, where can I ${vente ? "sell my Quantainium" : "buy a Torrent three"}?”`}</p>`}
          <p class="ach-src">Prices in aUEC, reported by players on UEX (uexcorp.space)${res && res.at ? `, received ${age(res.at)}` : ""}.${o ? ` ${vente ? "Highest price first" : "Lowest price first"}.` : ""}</p>`;
      };
      const cherche = async () => {
        if (!(await H.prix.pretes())) { toast("Prices unavailable: UEX isn't responding", "warn"); return; }
        res = await H.prix.cherche(demande, lieux(store.frame), vente); choisi = 0; if (dessine) dessine();
      };
      dessine(); lisNoms();
      onTap(el, "[data-c]", async (b) => {
        const c = b.dataset.c;
        if (c.startsWith("o:")) { choisi = +c.slice(2); return dessine(); }
        if (c === "autre") { vente = !vente; demande = res.autre; lisNoms(); return cherche(); }
        const v = await keyboard({ title: vente ? "Where to sell…" : "Where to buy…", value: demande, placeholder: vente ? "e.g. Quantainium, Gold, Scrap" : "e.g. Iron, Torrent III, Cutlass Black", max: 80, ico: "cart", okLabel: "Search", suggest: (x) => propose(noms[vente], x, noms[!vente]) });
        if (!v || !v.trim()) return;
        demande = v.trim(); cherche();
      });
    },
  });
}
