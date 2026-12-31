// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Écran LOGISTIQUE : STOCK (ce que tu as, et où), COURSES (une seule liste, et le trajet), ROUTES (quoi revendre, et où), CARGO (la tournée), CRAFTING (recettes et qualités), RAFFINERIE et
// RÉPUTATION. Une seule recherche pour tout : elle montre d'abord où acheter et où vendre (logistique-prix.js), puis, à un
// appui, ton stock, les plans et les factions qui portent ce nom.
// Les onglets viennent de stock.js, courses.js, routes.js, cargo.js, fab.js et reputation.js ; les anciens noms « stock », « fab » et « cargo » mènent
// toujours ici (app.js). Une tablette n'a pas encore ROUTES ni CARGO.
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { esc, mem, bus, setHtml, setHidden, WEB } from "../core/util.js";
import { segmented, keyboard } from "../core/ui.js";
import * as K from "../core/courses.js";
import { propose } from "./acheter.js";
import { monte as montePrix } from "./logistique-prix.js";
import { monte as monteCourses } from "./courses.js";
import { monte as monteRoutes } from "./routes.js";
import { monte as monteRep } from "./reputation.js";
import STOCK, { recherche as dansStock } from "./stock.js";
import FAB, { recherche as dansPlans } from "./fab.js";
import CARGO from "./cargo.js";

const H = window.helm;
// onglet → [la zone, la vue dans cette zone]
const ONGLETS = { stock: ["stock", ""], courses: ["courses", ""], ...(WEB ? {} : { routes: ["routes", ""], cargo: ["cargo", ""] }), plans: ["fab", "plans"], raffinerie: ["stock", "raffinerie"], reputation: ["reputation", ""] };
let root, tab = mem.get("logistique.tab", "stock"), choisis = () => {}, courses = null, routes = null, rep = null, prix = null, visible = false, cherche = "", trouve = false, jeton = 0; // trouve : la page des prix est ouverte
if (!ONGLETS[tab]) tab = "stock";
const q = (s) => root.querySelector(s);

function dessine(vue = "") {
  const [zone, dedans] = trouve ? ["prix", ""] : ONGLETS[tab];
  choisis(trouve ? "" : tab);
  for (const z of root.querySelectorAll("[data-z]")) setHidden(z, z.dataset.z !== zone);
  courses.montre(visible && zone === "courses"); if (routes) routes.montre(visible && zone === "routes"); rep.montre(visible && zone === "reputation");
  if (visible && zone === "stock") STOCK.show({ view: dedans }); else STOCK.hide();
  if (visible && zone === "fab") FAB.show({ view: vue === "plan" ? "plan" : dedans });
  if (visible && zone === "cargo") CARGO.show({ view: vue }); else CARGO.hide();
  resultats();
}
function va(t, vue = "") { trouve = false; tab = t; mem.set("logistique.tab", t); dessine(vue); }

// Combien reste à acheter, sur l'onglet
async function compte() { const n = (await K.tout().catch(() => [])).filter((x) => !x.fait).length, b = root && q('.lo-tabs [data-v="courses"] span'); if (b) b.textContent = n ? `SHOPPING (${n})` : "SHOPPING"; }

// ------------------------------------------------------------------ recherche
async function resultats() {
  const box = q(".lo-res"), moi = ++jeton;
  setHtml(q(".lo-q"), `${icon("search")}<span>${cherche ? esc(cherche) : "<i>Where to buy, where to sell, my stock, a blueprint…</i>"}</span>${cherche ? `<b data-lo="efface">${icon("close")}</b>` : ""}`);
  dansStock.met(cherche); dansPlans.met(cherche); rep.met(cherche);
  setHidden(box, !cherche);
  if (!cherche) return null;
  const [s, p, f, b] = await Promise.all([dansStock.compte(cherche), dansPlans.compte(cherche), rep.compte(cherche), prix.compte(cherche)]);
  if (moi !== jeton) return null;
  const puce = (id, ico, nom, n) => `<button class="chip${id === (trouve ? "prix" : tab) ? " on" : ""}" data-lo="${id}"${n ? "" : " disabled"}>${icon(ico)}${nom}<b>${n}</b></button>`;
  setHtml(box, `${puce("prix", "cart", "Where to buy, where to sell", b)}${puce("stock", "crate", "In stock", s)}${puce("plans", "layers", "Blueprints", p)}${puce("reputation", "people", "Factions", f)}<span class="grow"></span><button class="chip" data-lo="ajoute">${icon("plus")}<span>Add to my list</span></button>`);
  return { stock: s, plans: p, reputation: f, prix: b };
}
async function saisie() {
  // Les noms à proposer. À la toute première recherche, les prix se téléchargent encore : le clavier s'ouvre sans les attendre
  let noms = []; const lus = Promise.all([H.prix.noms(false), H.prix.noms(true)].map((x) => x.catch(() => []))).then((l) => { noms = [...new Set(l.flat().filter(Boolean))]; });
  await Promise.race([lus, new Promise((ok) => setTimeout(ok, 400))]);
  const r = await keyboard({ title: "Where to buy, where to sell, my stock, a blueprint…", value: cherche, ico: "search", okLabel: "Search", placeholder: "e.g. Iron, Torrent III, Orison", max: 60, suggest: (v) => (v.length < 2 ? [] : propose(noms, v)) });
  if (r == null) return;
  cherche = r.trim(); trouve = !!cherche;
  dessine();
  // Un lieu, une faction, un plan que personne ne vend : on montre l'onglet qui a la réponse
  const n = cherche && await resultats(), ailleurs = n && (n.stock && dansStock.lieu(cherche) ? "stock" : !prix.sur() && ["stock", "plans", "reputation"].find((k) => n[k]));
  if (ailleurs && trouve) va(ailleurs);
}

function mount(el) {
  root = el;
  el.innerHTML = `<div class="sp-head lo-head"><div class="lo-tabs"></div><span class="grow"></span><button class="chip lo-q" data-lo="cherche"></button></div>
    <div class="lo-res" hidden></div>
    <div class="lo-z" data-z="stock"></div><div class="lo-z" data-z="courses" hidden></div><div class="lo-z" data-z="routes" hidden></div><div class="lo-z" data-z="cargo" hidden></div><div class="lo-z" data-z="fab" hidden></div><div class="lo-z" data-z="reputation" hidden></div><div class="lo-z" data-z="prix" hidden></div>`;
  choisis = segmented(q(".lo-tabs"), [{ id: "stock", label: "STOCK", icon: "crate" }, { id: "courses", label: "SHOPPING", icon: "cart" }, ...(WEB ? [] : [{ id: "routes", label: "TRADE", icon: "nav" }, { id: "cargo", label: "CARGO", icon: "map" }]), { id: "plans", label: "CRAFTING", icon: "workshop" }, { id: "raffinerie", label: "REFINERY", icon: "refuel" }, { id: "reputation", label: "REPUTATION", icon: "people" }], tab, (v) => va(v));
  STOCK.mount(q('[data-z="stock"]')); FAB.mount(q('[data-z="fab"]')); if (!WEB) CARGO.mount(q('[data-z="cargo"]')); courses = monteCourses(q('[data-z="courses"]')); if (!WEB) routes = monteRoutes(q('[data-z="routes"]'), { ouvre: (vue) => va("cargo", vue) }); rep = monteRep(q('[data-z="reputation"]')); prix = montePrix(q('[data-z="prix"]'));
  onTap(el, "[data-lo]", async (b, e) => {
    const a = e && e.target && e.target.closest && e.target.closest('[data-lo="efface"]') ? "efface" : b.dataset.lo;
    if (a === "cherche") return saisie();
    if (a === "efface") { cherche = ""; trouve = false; return dessine(); }
    if (a === "prix") { trouve = true; return dessine(); }
    if (a === "ajoute") { if (trouve && prix.nom()) { K.ajoute({ n: prix.nom() }); return va("courses"); } const noms = await H.prix.noms(false).catch(() => []), l = propose(noms || [], cherche), n = l.find((x) => x.toLowerCase() === cherche.toLowerCase()) || l[0] || cherche; K.ajoute({ n }); return va("courses"); }
    if (ONGLETS[a]) va(a);
  });
  bus.on("courses", compte); bus.on("stock-rendered", () => visible && cherche && resultats());
  compte();
}

export default {
  id: "logistique",
  mount,
  // view : un onglet d'ici, un ancien nom (« bp », « plan », « rep »), ou une vue de CARGO (« tour », « missions »)
  show({ view } = {}) {
    visible = true;
    const v = { bp: "plans", plan: "plans", rep: "reputation", tour: "cargo", missions: "cargo" }[view] || view;
    if (ONGLETS[v]) { trouve = false; if (v !== tab) { tab = v; mem.set("logistique.tab", v); } }
    dessine(view); compte();
  },
  hide() { visible = false; STOCK.hide(); CARGO.hide(); if (courses) { courses.montre(false); rep.montre(false); } if (routes) routes.montre(false); },
  frame() { if (routes) routes.frame(); },
};
