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
const nb = (n) => Math.round(n).toLocaleString("fr-FR");
const jours = (at) => Math.max(0, Math.floor((Date.now() - at) / 864e5));
export const age = (at) => { const j = jours(at); return j <= 0 ? "aujourd'hui" : j === 1 ? "hier" : j < 60 ? `il y a ${j} jours` : `il y a ${Math.round(j / 30)} mois`; };
export const RES = -1; // les ressources (services/prix.js)
const CATS = { [RES]: "ressource", 0: "vaisseau", 1: "bras d'armure", 2: "sac à dos", 3: "casque", 4: "jambes d'armure", 5: "torse d'armure", 7: "armure", 8: "chaussures", 9: "gants", 10: "chapeau", 11: "veste", 13: "pantalon", 14: "haut", 16: "consommable", 17: "accessoire d'arme", 18: "arme ou outil", 19: "cooler", 21: "power plant", 22: "moteur quantique", 23: "bouclier", 24: "sous-combinaison", 28: "gadget", 29: "laser de minage", 30: "module de minage", 31: "salvage", 32: "arme de vaisseau", 33: "lance-missiles", 34: "missile", 35: "tourelle", 62: "boisson", 63: "repas", 67: "rayon tracteur", 70: "bombe", 73: "mobiGlas", 74: "module", 82: "pièce de vol", 83: "radar", 86: "module de saut", 110: "salvage" };
export const sorte = (c) => CATS[c] || "";
const DITE = { 19: "refroidisseur", 21: "générateur", 31: "récupération", 110: "récupération" }; // à voix haute, le mot français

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
const GENRES = { "Refinery Shop": "à la raffinerie", Armor: "à l'armurerie", Guns: "au magasin d'armes", "Ship Weapons": "au magasin d'armes de vaisseau", "Ship Parts": "au magasin de pièces", "Clothing Shop": "au magasin de vêtements", Clothing: "au magasin de vêtements", Bar: "au bar", Pharmacy: "à la pharmacie", Pizza: "à la pizzeria", "Shop Terminal": "au terminal du magasin", "Cargo Services": "aux services cargo", Admin: "au comptoir de l'administration", TDD: "au TDD", "Refinery Ore Sales": "au comptoir de la raffinerie", "Ore Sales": "au comptoir de minerai" };
const chez = (o) => (o.boutique === o.lieu ? `à ${lieuDit(o)}` : `${GENRES[o.boutique] || `chez ${o.boutique}`}, à ${lieuDit(o)}`);
const quand = (o) => (jours(o.at) > 45 ? ` Attention, ce prix date de ${jours(o.at) < 60 ? `${jours(o.at)} jours` : `${Math.round(jours(o.at) / 30)} mois`}.` : "");
const aux = (o) => (o.cat === RES ? "crédits le SCU" : "crédits"), dans = (x, sys) => (x.systeme && x.systeme !== sys ? `, dans ${x.systeme}` : "");
// Vendre : le meilleur prix dans ton système ; ailleurs seulement s'il paie un cinquième de plus
function phraseVente(o, la) {
  const sys = la[0] || "", m = o.offres[0], ici = sys ? o.offres.find((x) => x.rang < 3 && !x.fini) : null, t = ici || m, p = o.pres;
  let d = `${o.nom} : on te le reprend ${nb(t.prix)} ${aux(o)}, ${chez(t)}${dans(t, sys)}.`;
  if (p && !p.fini && p.rang < 2 && (p.lieu !== t.lieu || p.boutique !== t.boutique)) d += ` Plus près : ${nb(p.prix)}, ${chez(p)}.`;
  if (ici && m.rang === 3 && m.prix > ici.prix * 1.2) d += ` Bien mieux payé dans ${m.systeme} : ${nb(m.prix)}, ${chez(m)}.`;
  return d + (t.stock === 6 ? " Dépêche-toi, il est presque plein." : "") + quand(t);
}
// Dans ton système d'abord ; ailleurs seulement si ça vaut le voyage (un cinquième de moins)
function phrase(o, la) {
  const sys = la[0] || "", m = o.offres[0], ici = sys ? o.offres.find((x) => x.rang < 3) : null, t = ici || m, p = o.pres;
  let d = `${o.nom} : ${nb(t.prix)} ${aux(o)} ${chez(t)}${dans(t, sys)}.`;
  if (p && p.rang < 2 && (p.lieu !== t.lieu || p.boutique !== t.boutique)) d = p.prix <= t.prix * 1.02 ? `${o.nom} : ${nb(p.prix)} crédits, tout près, ${chez(p)}.` : `${d} Plus près : ${nb(p.prix)} ${chez(p)}.`;
  if (ici && m.rang === 3 && m.prix < ici.prix * 0.8) d += ` Bien moins cher dans ${m.systeme} : ${nb(m.prix)}, ${chez(m)}.`;
  return d + quand(t);
}
// → { dit, r } : ce qu'Iris répond, et le résultat pour la fiche
export async function repond(texte) {
  const la = lieux(store.frame), s = await H.prix.status(), vend = estVente(texte);
  if (!s.at) { const ok = await H.prix.pretes(); if (!ok) return { dit: "Je n'arrive pas à télécharger les prix. Réessaie plus tard." }; } else H.prix.pretes();
  const r = await H.prix.cherche(texte, la, vend), l = (r && r.objets) || [];
  if (!l.length && r && r.autre) return { dit: vend ? `Aucun comptoir connu ne reprend ça. En revanche, ça s'achète : demande-moi où acheter ${r.autre}.` : `Personne ne vend de ${r.autre}, ça se mine. Tu peux en vendre, par contre : demande-moi où.`, r };
  if (!l.length) return { dit: r && r.mots && r.mots.length ? "Je ne trouve pas ça en boutique. Redis-moi le nom, ou écris-le." : "Dis-moi quoi : le nom de l'objet, et ce que c'est.", r, vide: true };
  if (!r.mots.length) return { dit: `Il y en a plusieurs${r.sorte ? `, côté ${r.sorte}` : ""}. Je t'affiche la liste.`, r };
  // Même nom, deux choses différentes : elle ne devine pas
  const ex = l.filter((x) => x.score >= l[0].score - 0.02), sortes = [...new Set(ex.map((x) => sorte(x.cat)))];
  if (ex.length > 1 && sortes.length > 1 && ex.length < 5) return { dit: `Il y en a ${ex.length === 2 ? "deux" : ex.length} : ${ex.map((x) => `${x.nom}, ${DITE[x.cat] || sorte(x.cat) || "autre chose"}, à partir de ${nb(x.offres[0].prix)}`).join(" ; ")}. Lequel ?`, r };
  return { dit: (vend ? phraseVente : phrase)(l[0], la), r };
}

// ------------------------------------------------------------------ fiche
const STOCK_A = ["", "vide", "stock très bas", "stock bas", "stock moyen", "bon stock", "gros stock", "stock plein"], STOCK_V = ["", "", "", "", "", "", "presque plein", "plein, il n'en prend plus"];
const boutique = (x) => (x.boutique === "Refinery Shop" ? "Raffinerie" : /^Refinery Ore Sales$/.test(x.boutique) ? "Vente de minerai, raffinerie" : x.boutique);
// Les lignes d'une fiche de prix, du plus intéressant au moins intéressant (aussi dans HANGAR)
export function offres(o, max = 40, court = false) { // court : une colonne étroite, le système à côté de la boutique
  return o.offres.slice(0, max).map((x) => {
    const st = (o.vente ? STOCK_V : STOCK_A)[x.stock || 0] || "", b = boutique(x);
    const sous = [b === x.lieu ? "" : esc(b), x.rang === 0 ? "tu y es" : x.rang === 1 ? "tout près" : "", st ? `<i>${st}</i>` : "", court ? esc(x.systeme) : ""].filter(Boolean).join(" · ");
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
    title: "Où acheter, où vendre", ico: "cart", size: "lg", cls: "ach-sheet", onClose: () => { dessine = null; noms = {}; },
    body: (el) => {
      el.innerHTML = `<div class="ach-haut"><div class="ach-sens"></div><button class="set-val" data-c="cherche"><span></span>${icon("search")}</button></div><div class="ach-corps"></div>`;
      const sens = segmented(el.querySelector(".ach-sens"), [{ id: "acheter", label: "ACHETER", icon: "cart" }, { id: "vendre", label: "VENDRE", icon: "transfer" }], "", (v) => { vente = v === "vendre"; mem.set("achat.sens", v); lisNoms(); demande ? cherche() : dessine(); });
      const lisNoms = () => { for (const s of [vente, !vente]) if (!noms[s]) { noms[s] = []; H.prix.noms(s).then((l) => { noms[s] = l || []; }).catch(() => { noms[s] = null; }); } };
      dessine = () => {
        const l = (res && res.objets) || [], o = l[choisi];
        sens(vente ? "vendre" : "acheter");
        el.querySelector(".set-val span").innerHTML = demande ? esc(demande) : `<i>${vente ? "Ce que tu veux vendre" : "Ce que tu veux acheter"}</i>`;
        el.querySelector(".ach-corps").innerHTML = `${l.length ? `<div class="ach-cols"><div class="ach-objets scroll">${l.map((x, i) => `<button class="${i === choisi ? "on" : ""}" data-c="o:${i}"><b>${esc(x.nom)}</b><small>${esc(sorte(x.cat))}${x.cat === RES ? ", le SCU" : ""}</small><span class="num">${nb(x.offres[0].prix)}</span></button>`).join("")}</div>
          <div class="ach-offres scroll">${offres(o)}</div></div>`
          : res && res.autre ? `<div class="empty"><p>${esc(res.autre)} : ${vente ? "aucun comptoir connu n'en rachète, mais ça s'achète." : "aucune boutique connue n'en vend, mais ça se vend."}</p><button class="btn primary" data-c="autre">${icon(vente ? "cart" : "transfer")}<span>${vente ? "Où l'acheter" : "Où le vendre"}</span></button></div>`
          : `<p class="empty">${res ? `Rien à ce nom ${vente ? "chez les acheteurs" : "en boutique"}. Essaie le nom anglais, ou une partie du nom.` : `Écris les premières lettres, Helm propose la suite. Ou demande à la voix : « Iris, où ${vente ? "vendre mon Quantainium" : "acheter un Torrent trois"} ? »`}</p>`}
          <p class="ach-src">Prix en aUEC, relevés par les joueurs sur UEX (uexcorp.space)${res && res.at ? `, reçus ${age(res.at)}` : ""}.${o ? ` ${vente ? "Le plus cher d'abord" : "Le moins cher d'abord"}.` : ""}</p>`;
      };
      const cherche = async () => {
        if (!(await H.prix.pretes())) { toast("Prix indisponibles : UEX ne répond pas", "warn"); return; }
        res = await H.prix.cherche(demande, lieux(store.frame), vente); choisi = 0; if (dessine) dessine();
      };
      dessine(); lisNoms();
      onTap(el, "[data-c]", async (b) => {
        const c = b.dataset.c;
        if (c.startsWith("o:")) { choisi = +c.slice(2); return dessine(); }
        if (c === "autre") { vente = !vente; demande = res.autre; lisNoms(); return cherche(); }
        const v = await keyboard({ title: vente ? "Où vendre…" : "Où acheter…", value: demande, placeholder: vente ? "ex. Quantainium, Gold, Scrap" : "ex. Iron, Torrent III, Cutlass Black", max: 80, ico: "cart", okLabel: "Chercher", suggest: (x) => propose(noms[vente], x, noms[!vente]) });
        if (!v || !v.trim()) return;
        demande = v.trim(); cherche();
      });
    },
  });
}
