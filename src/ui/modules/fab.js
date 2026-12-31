// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › CRAFTING : les blueprints, leur recette avec la qualité de chaque ressource et ce qu'elle change à l'objet (core/recette.js), les
// missions qui les donnent, et la planification (planif.js). Données : API publique du Star Citizen Wiki, FleetYards quand il est en panne et
// pour les qualités (gardées sur ce PC, rafraîchies une fois par semaine).
// Une mission est « accessible » d'après tes rangs, réglés dans RÉPUTATION (core/reputation.js).
import { icon } from "../core/icons.js";
import { tap, onTap } from "../core/touch.js";
import { mem, esc, bus } from "../core/util.js";
import { toast, segmented, confirmHold, numpad } from "../core/ui.js";
import * as C from "../core/craft.js";
import * as R from "../core/recette.js";
import * as REP from "../core/reputation.js";
import * as PL from "./planif.js";

const H = window.helm;
const tyFr = C.sorte;

let ongles = () => {}; // choisit l'onglet affiché
let root = null, tab = mem.get("fab.tab", "bp") === "plan" ? "plan" : "bp", data = null, loading = false;
let rec = null, quals = [], stock = []; // la recette ouverte, la qualité essayée pour chaque partie, et ton stock
let search = "", type = "all", only = ["own", "hunt"].includes(mem.get("fab.only", "all")) ? mem.get("fab.only") : "all", sel = null, detail = null;
const own = new Set(mem.get("bp.own", []));
const hunt = mem.get("bp.hunt", []); // favoris (étoile), dans l'ordre où ils ont été ajoutés
const got = mem.get("bp.got", {}); // { id: [ingrédients déjà réunis] }
const q = (s) => root.querySelector(s);
let avant = mem.get("bp.avant", null); // { at, ids } : plans décochés d'un coup, à remettre si c'était une erreur
// Changés sur un autre écran (tablette ou PC) : ceux d'ici suivent, sinon le prochain appui effacerait les nouveaux
bus.on("mem", (k) => {
  if (k === "bp.qual" && root && tab === "bp" && rec && rec.ok) { const l = R.choisies(sel, rec); if (l && l.join() !== quals.join()) { quals = l; drawSide(); } return; }
  if (/^bp\.(plan|reuni)$/.test(k) && root) return tab === "plan" ? PL.dessine() : redessine();
  if (!/^bp\.(own|hunt|got|avant)$/.test(k)) return;
  own.clear(); for (const id of mem.get("bp.own", [])) own.add(id);
  hunt.splice(0, hunt.length, ...mem.get("bp.hunt", []));
  for (const x of Object.keys(got)) delete got[x]; Object.assign(got, mem.get("bp.got", {}));
  avant = mem.get("bp.avant", null);
  redessine();
});
const saveAll = () => { mem.set("bp.own", [...own]); mem.set("bp.hunt", hunt); mem.set("bp.got", got); };
bus.on("reputation", () => { if (root && tab === "bp" && detail) drawSide(); });
const dur = (t) => String(t || "").replace(/ hours?/, " h").replace(/ minutes?/, " min").replace(/ seconds?/, " s");
const qty = (x) => (x.scu != null ? `${String(+x.scu.toFixed(2)).replace(".", ",")} SCU` : x.q != null ? `× ${x.q}` : "");

async function load(force = false) {
  if (loading) return;
  loading = true;
  if (!data) q(".bp-list").innerHTML = `<p class="empty">Chargement des blueprints…</p>`;
  const r = await H.bp.list(force).catch((e) => ({ list: [], error: e.message }));
  loading = false;
  data = r;
  if (r.error && !r.list.length) toast("Blueprints indisponibles : " + r.error, "warn");
  else if (force) toast(`${r.list.length} blueprints à jour`, "ok");
  coche();
  draw();
}
// Plans reçus en jeu (notification « blueprint ») : cochés tout seuls s'ils sont reconnus. Ceux arrivés avant que la
// liste soit là attendent ici ; ceux d'avant l'ouverture de l'écran, dans la mémoire « bp.notes » (core/gamenotes.js).
const recus = [];
const reconnait = (raw) => { const t = raw.toLowerCase(); return data.list.filter((b) => t.includes(b.n.toLowerCase())).sort((a, b) => b.n.length - a.n.length)[0]; };
const redessine = () => { if (root && tab === "bp") drawPlans(); };
// Pour la fenêtre de mise à jour du jeu (majjeu.js). Les plans de base (b.def) ne sont pas dans « own » : ils restent
export const plans = {
  nombre: () => own.size,
  coches: () => own,
  miens() { tab = "bp"; only = "own"; sel = null; search = ""; mem.set("fab.tab", tab); mem.set("fab.only", only); if (root) { ongles("bp"); draw(); } },
  decoche() { if (!own.size) return; avant = { at: Date.now(), ids: [...own] }; own.clear(); mem.set("bp.avant", avant); saveAll(); redessine(); },
  remet() { if (!avant) return; for (const id of avant.ids) own.add(id); avant = null; mem.set("bp.avant", null); saveAll(); redessine(); },
  ajoute(ids) { for (const id of ids) own.add(id); saveAll(); redessine(); },
  // Plans annoncés par le jeu, reconnus dans la liste et pas encore cochés
  manquants(l) {
    const vus = new Map();
    for (const x of data ? l : []) { const b = reconnait(x.texte); if (b && !own.has(b.id) && !b.def && !vus.has(b.id)) vus.set(b.id, { id: b.id, nom: b.n, at: x.at, version: x.version }); }
    return [...vus.values()];
  },
};
function coche() {
  if (!data || !data.list.length) return false;
  const notes = mem.get("bp.notes", []) || [], plus = [];
  for (const raw of [...notes, ...recus.splice(0)]) {
    const hit = reconnait(raw);
    if (hit && !own.has(hit.id)) { own.add(hit.id); plus.push(hit.n); }
  }
  if (notes.length) mem.set("bp.notes", []);
  if (!plus.length) return false;
  saveAll();
  toast(`${plus.length > 1 ? "Blueprints ajoutés" : "Blueprint ajouté"} : ${plus.join(", ")}`, "ok");
  return true;
}

// ------------------------------------------------------------------ plans
const trouve = (b, s) => !s || b.n.toLowerCase().includes(s) || b.i.some((x) => x.n.toLowerCase().includes(s)) || tyFr(b.ty).toLowerCase().includes(s);
// La recherche et les boutons Mes plans, Favoris s'ajoutent ; le type vient ensuite, avec le nombre de plans de chacun
function sansType() {
  if (!data) return [];
  const s = search.toLowerCase();
  return (only === "own" ? data.list.filter((b) => own.has(b.id) || b.def) : only === "hunt" ? hunt.map((id) => data.list.find((b) => b.id === id)).filter(Boolean) : data.list).filter((b) => trouve(b, s));
}
function rienVu() {
  if (!data) return "Chargement…";
  if (only === "hunt" && !hunt.length) return "Aucun favori : touche l'étoile d'un blueprint.";
  const f = [only === "own" ? "Mes blueprints" : only === "hunt" ? "Favoris" : "", type !== "all" ? tyFr(type) : ""].filter(Boolean).join(", ");
  return `Aucun blueprint${search ? ` pour « ${esc(search)} »` : ""}${f ? ` avec ${esc(f)}.</p><p class="empty"><button class="btn ghost" data-m="tous">${icon("refresh")}<span>ENLEVER LES FILTRES</span></button>` : "."}`;
}
function drawPlans() {
  const base = sansType(), nb = new Map(), l = type === "all" ? base : base.filter((b) => b.ty === type);
  for (const b of base) if (b.ty) nb.set(b.ty, (nb.get(b.ty) || 0) + 1);
  if (type !== "all" && !nb.has(type)) nb.set(type, 0); // celui qui est choisi reste visible, même vide
  const types = [...nb.keys()].sort((a, b) => tyFr(a).localeCompare(tyFr(b)));
  q(".bp-types").innerHTML = [["all", "Tout", base.length], ...types.map((t) => [t, tyFr(t), nb.get(t)])].map(([v, x, n]) => `<button class="chip ${type === v ? "on" : ""}" data-ty="${esc(v)}">${esc(x)}<small class="num">${n}</small></button>`).join("");
  for (const b of root.querySelectorAll("[data-only]")) b.classList.toggle("on", b.dataset.only === only);
  const retour = avant && Date.now() - avant.at < 7 * 86400e3 && avant.ids.some((id) => !own.has(id)) ? avant.ids.length : 0;
  q(".bp-list").innerHTML = (only === "own" && !search && data ? `<div class="bp-barre"><button class="btn ghost" data-m="journal">${icon("history")}<span>Retrouver mes blueprints</span></button>${
    retour ? `<button class="btn ghost" data-m="remet">${icon("back")}<span>Remettre les ${retour} décochés</span></button>` : own.size ? `<button class="btn ghost" data-m="vide">${icon("close")}<span>Tout décocher</span></button>` : ""}</div>` : "") + (l.length ? l.slice(0, 400).map((b) => `
    <div class="bp-row ${sel === b.id ? "on" : ""} ${own.has(b.id) || b.def ? "own" : ""}" data-bp="${b.id}">
      <span class="bp-n">${esc(b.n)}<small>${esc(tyFr(b.ty))}${b.g ? " · grade " + esc(b.g) : ""}${b.def ? " · de base" : ""}</small></span>
      <span class="bp-t">${esc(dur(b.t))}</span>
      <button class="bp-ic ${hunt.includes(b.id) ? "on" : ""}" data-hunt="${b.id}" aria-label="Favori">${icon("star")}</button>
      <button class="bp-ic ${own.has(b.id) || b.def ? "on" : ""}" data-own="${b.id}" aria-label="Je l'ai">${icon("check")}</button>
    </div>`).join("") + (l.length > 400 ? `<p class="empty">… affine la recherche (${l.length - 400} de plus)</p>` : "")
    : `<p class="empty">${rienVu()}</p>`);
  drawSide();
}
function drawSide() {
  const box = q(".bp-side");
  if (only === "hunt" && !sel) return drawHuntTotal(box);
  const b = data && data.list.find((x) => x.id === sel);
  if (!b) { box.innerHTML = `<p class="empty">Touche un blueprint pour voir sa recette.</p>`; return; }
  const have = got[b.id] || [], haut = box.scrollTop, meme = box.dataset.id === b.id;
  const d = detail && detail.id === b.id ? detail : null, r = rec && rec.id === b.id ? rec : null, effets = !!r && r.ok && r.p.some((p) => p.e.length), l = effets ? R.calcule(r, quals) : [], choisi = quals.some(Boolean);
  const suffit = effets && r.p.some((p) => p.e.length && R.duStock(p, stock));
  box.dataset.id = b.id;
  box.innerHTML = `
    <div class="cf-h"><div class="bp-h"><h3>${esc(b.n)}</h3><small>${esc(tyFr(b.ty))}${b.g ? " · grade " + esc(b.g) : ""} · ${esc(dur(b.t))}</small></div>
      <button class="btn cf-plan" data-plan="${b.id}">${icon("workshop")}<span>${C.combien(b.id) ? `Planifié : ${C.combien(b.id)}` : "Planifier"}</span>${icon("plus")}</button></div>
    <div class="cf-g"><div class="cf-ps">
    ${effets ? `<div class="cf-tout"><button class="chip" data-cf="stock"${suffit ? "" : " disabled"}>${icon("crate")}<span>Mon stock</span></button><button class="chip" data-cf="haut">${icon("star")}<span>Tout à 1000</span></button><button class="chip" data-cf="base"${choisi ? "" : " disabled"}>${icon("back")}<span>De base</span></button></div>` : ""}
    ${r && r.ok ? r.p.map((p, i) => partie(p, i, have)).join("")
      : b.i.map((x) => `<button class="bp-ing ${have.includes(x.n) ? "on" : ""}" data-ing="${esc(x.n)}">${icon(have.includes(x.n) ? "check" : "mining")}<span>${esc(x.n)}</span><b>${qty(x)}</b></button>`).join("") + (r ? `<p class="note">Qualités indisponibles : ${esc(r.msg)}</p>` : "")}
    </div><div class="cf-d">
    ${effets ? `<div class="bp-sec">CE QUE ÇA DONNE</div><div class="cf-rs">${l.map((x) => `<div class="cf-r"><span>${esc(x.nom)}</span>${x.apres && x.ecart ? `<small class="num">${x.avant}</small>` : ""}<b class="num">${x.apres || (x.ecart ? "" : "—")}</b><i class="num ${x.c}">${x.ecart}</i></div>`).join("")}</div>` : r && r.ok ? `<p class="note">La qualité des ressources ne change rien à cet objet.</p>` : ""}
    <div class="bp-sec">MISSIONS QUI LE DONNENT</div>
    ${b.def ? `<p class="note">Disponible dès le départ.</p>` : !d ? `<p class="note">${b.m ? "Chargement des missions…" : "Aucune mission connue ne le donne."}</p>`
      : d.error ? `<p class="note">Indisponible : ${esc(d.error)}</p>`
      : d.missions.length ? d.missions.map((m) => { const { ok, dit } = REP.ouverte(m); return `
        <div class="bp-mis ${ok === true ? "ok" : ok === false ? "no" : ""}">
          <b>${esc(m.title)}</b>
          <small>${esc(m.faction || m.giver)}${m.rank ? ` · rang ${esc(m.rank)}` : ""}${m.chance != null && m.chance < 1 ? ` · ${Math.round(m.chance * 100)} %` : ""}${m.systems.length ? " · " + esc(m.systems.join(", ")) : ""}</small>
          ${ok === true ? `<i>accessible</i>` : ok === false ? `<i>${esc(dit)}</i>` : ""}
        </div>`; }).join("") : `<p class="note">Aucune mission connue ne le donne.</p>`}
    ${r && r.ok ? `<p class="ach-src">Recette et qualités : FleetYards.net.</p>` : ""}</div></div>`;
  if (meme) box.scrollTop = haut;
}
// Une partie de la recette : sa ressource, ce qu'il en faut, et les qualités à essayer. Celles de ton stock portent leur quantité
const scuDit = (n) => String(+n.toFixed(2)).replace(".", ",");
function partie(p, i, have) {
  const a = R.reserve(stock, p.m), q = quals[i], il = R.manque(p, stock, q), on = have.includes(p.m), sur = R.agit(p);
  return `<div class="cf-p"><button class="cf-m ${on ? "on" : ""}" data-ing="${esc(p.m)}" aria-label="${on ? "Je ne l'ai plus" : "Je l'ai"}">${icon(on ? "check" : "mining")}<span><b>${esc(p.m)}</b><small>${esc(p.n)}${sur.length ? " : " + esc(sur.join(", ")) : ""}${p.min ? ` · <i>${p.min} au moins</i>` : ""}</small></span>
      <span class="cf-q">${il == null || !a.length ? "" : il > 0 ? `<small class="warn">manque ${scuDit(Math.max(0.01, il))}</small>` : `<small class="ok">en stock</small>`}<b class="num">${qty(p)}</b></span></button>
    ${p.e.length ? `<div class="cf-c">${R.choix(p, stock, q).map((x) => { const s = a.find((y) => y.q === x); return `<button class="num${x === q ? " on" : ""}${s ? " st" : ""}" data-cf="q:${i}:${x}"${x < p.min ? " disabled" : ""}>${x}${s ? `<small>${scuDit(s.scu)} SCU</small>` : ""}</button>`; }).join("")}<button data-cf="autre:${i}" aria-label="Une autre qualité">${icon("keyboard")}</button></div>` : ""}</div>`;
}
async function essaie(a, i, v) {
  if (!rec || !rec.ok) return;
  const id = sel, p = rec.p[i];
  if (a === "q") quals[i] = quals[i] === v ? null : v;
  else if (a === "haut") quals = rec.p.map((x) => (x.e.length ? 1000 : null));
  else if (a === "base") quals = rec.p.map(() => null);
  else if (a === "stock") quals = rec.p.map((x) => (x.e.length ? R.duStock(x, stock) : null));
  else if (a === "autre") {
    const r = await numpad({ title: `Qualité : ${p.m}`, value: quals[i] || "", decimals: 0, min: Math.max(1, p.min), max: 1000 });
    if (!r || sel !== id) return; quals[i] = r.value;
  }
  R.choisit(id, quals); drawSide();
}
function drawHuntTotal(box) {
  const tot = {};
  for (const id of hunt) {
    const b = data && data.list.find((x) => x.id === id);
    if (!b || own.has(id)) continue;
    for (const x of b.i) {
      if ((got[id] || []).includes(x.n)) continue;
      const t = (tot[x.n] = tot[x.n] || { n: x.n, scu: null, q: null });
      if (x.scu != null) t.scu = (t.scu || 0) + x.scu;
      if (x.q != null) t.q = (t.q || 0) + x.q;
    }
  }
  const l = Object.values(tot).sort((a, b) => a.n.localeCompare(b.n));
  box.innerHTML = `<div class="bp-h"><h3>À RÉUNIR</h3><small>Tous tes favoris</small></div>
    ${l.length ? l.map((x) => `<div class="bp-ing">${icon("mining")}<span>${esc(x.n)}</span><b>${[x.scu != null ? +x.scu.toFixed(2) + " SCU" : "", x.q != null ? "× " + x.q : ""].filter(Boolean).join(" · ")}</b></div>`).join("") : `<p class="note">Rien à réunir.</p>`}`;
}
async function open(id) {
  sel = id; detail = rec = null; quals = [];
  drawPlans();
  const b = data.list.find((x) => x.id === id); if (!b) return;
  recette(b);
  if (b.def || !b.m) return;
  // Les missions d'abord ; tes rangs ensuite, ils peuvent se faire attendre la toute première fois
  const missions = async () => { const d = await H.bp.detail(id).catch((e) => ({ error: e.message, missions: [] })); if (sel === id) { detail = { missions: [], ...d, id }; drawSide(); } };
  await missions(); await REP.lis().catch(() => null);
  if (sel !== id) return;
  if (detail.missions.some((m) => m.rank && m.rankRep == null)) return missions();
  drawSide();
}
// Sans choix de ta part, chaque partie prend la meilleure qualité de ton stock qui suffit ; rien en stock : l'objet de base
async function recette(b) {
  const [r, s] = await Promise.all([R.lit(b.id), H.stock.all().catch(() => null)]);
  if (sel !== b.id) return;
  stock = (s && s.ressources) || []; rec = { ...r, id: b.id };
  if (r.ok) { quals = R.choisies(b.id, r) || r.p.map((p) => (p.e.length ? R.duStock(p, stock) : null)); if (b.i.some((x) => x.scu == null && x.q == null)) b.i = r.i; }
  drawSide();
}

function draw() {
  for (const v of root.querySelectorAll("[data-pane]")) v.hidden = v.dataset.pane !== tab;
  const ver = data && data.version ? data.version.split("-")[0] : "";
  q(".fab-ver").innerHTML = ver ? `<small>BLUEPRINTS DU WIKI</small><b class="num">${esc(ver)}</b>` : data && data.fy ? `<small>LE WIKI NE RÉPOND PAS</small><b>FleetYards</b>` : "";
  if (tab === "bp") drawPlans();
  else PL.montre();
}

function mount(el) {
  root = el;
  el.innerHTML = `
  <div class="fab-top"><div class="fab-tabs"></div>
    <div class="bp-tools" data-pane="bp"><div class="bp-only"><button class="chip" data-only="all">Tous</button><button class="chip" data-only="own">${icon("check")}Mes blueprints</button><button class="chip" data-only="hunt">${icon("star")}Favoris</button></div></div>
    <span class="grow"></span><span class="fab-ver"></span>
    <button class="btn ghost icon-only fab-reload" aria-label="Mettre à jour les blueprints">${icon("refresh")}</button></div>
  <div class="sp-body bp-body" data-pane="bp">
    <div class="bp-types"></div>
    <div class="bp-main cf-main"><div class="bp-list scroll"></div><div class="bp-side card scroll"></div></div>
  </div>
  <div class="sp-body bp-body" data-pane="plan" hidden><div class="bp-main pl-main"></div></div>`;
  ongles = segmented(q(".fab-tabs"), [{ id: "bp", label: "BLUEPRINTS", icon: "layers" }, { id: "plan", label: "PLANIFIER", icon: "workshop" }], tab, (v) => { tab = v; mem.set("fab.tab", v); draw(); });
  PL.monte(q(".pl-main"), { plans: () => (data ? data.list : []), aMoi: (b) => own.has(b.id) || b.def, type: tyFr });
  tap(q(".fab-reload"), () => load(true));
  onTap(q(".bp-only"), "[data-only]", (b) => { only = b.dataset.only; mem.set("fab.only", only); sel = null; drawPlans(); });
  onTap(q(".bp-types"), "[data-ty]", (b) => { type = b.dataset.ty; drawPlans(); });
  onTap(q('.bp-body[data-pane="bp"] .bp-list'), "[data-m]", async (b) => {
    if (b.dataset.m === "journal") return bus.emit("plans-recus");
    if (b.dataset.m === "remet") return plans.remet();
    if (b.dataset.m === "tous") { type = only = "all"; mem.set("fab.only", only); return drawPlans(); }
    if (await confirmHold({ title: "Tout décocher ?", text: `${own.size} blueprint(s) coché(s). Les blueprints de base restent, et un bouton permet de les remettre pendant une semaine.`, label: "Maintenir pour tout décocher" })) plans.decoche();
  });
  onTap(q('.bp-body[data-pane="bp"] .bp-list'), "[data-hunt]", (b) => { const id = b.dataset.hunt, i = hunt.indexOf(id); if (i >= 0) hunt.splice(i, 1); else hunt.push(id); saveAll(); drawPlans(); });
  onTap(q('.bp-body[data-pane="bp"] .bp-list'), "[data-own]", (b) => { const id = b.dataset.own; if (own.has(id)) own.delete(id); else own.add(id); saveAll(); drawPlans(); });
  onTap(q('.bp-body[data-pane="bp"] .bp-list'), "[data-bp]", (b, e) => { if (e && e.target && e.target.closest && e.target.closest("[data-hunt],[data-own]")) return; open(b.dataset.bp); });
  onTap(q('.bp-body[data-pane="bp"] .bp-side'), "[data-cf]", (b) => { const [a, i, v] = b.dataset.cf.split(":"); essaie(a, Number(i), Number(v)); });
  onTap(q('.bp-body[data-pane="bp"] .bp-side'), "[data-plan]", (b) => { C.regle(b.dataset.plan, C.combien(b.dataset.plan) + 1); drawSide(); toast(`Dans ta liste : ${C.combien(b.dataset.plan)}. Les ressources sont dans PLANIFIER.`, "ok"); });
  onTap(q('.bp-body[data-pane="bp"] .bp-side'), "[data-ing]", (b) => { if (!sel) return; const l = (got[sel] = got[sel] || []), n = b.dataset.ing, i = l.indexOf(n); if (i >= 0) l.splice(i, 1); else l.push(n); saveAll(); drawSide(); });
  bus.on("gamenote", ({ raw, plan }) => { if (plan) { recus.push(raw); if (coche() && tab === "bp") drawPlans(); } });
}

// La recherche commune de LOGISTIQUE : ce qu'elle filtre ici, et combien de plans elle y trouve
let filtresAvant = null;
export const recherche = {
  // Une recherche qui commence repart de tous les plans, pour ne rien cacher. Effacée, elle rend les filtres d'avant
  met(t) {
    if (search === t) return;
    if (!search) { filtresAvant = { type, only }; type = only = "all"; } else if (!t && filtresAvant) ({ type, only } = filtresAvant);
    search = t; if (root && data) redessine();
  },
  async compte(t) { if (!data) await load(); const s = t.toLowerCase(); return data ? data.list.filter((b) => trouve(b, s)).length : 0; },
};
export default {
  id: "fab",
  mount,
  // Rien ne part vers le wiki tant que tu n'ouvres pas l'écran
  // « plans » : l'onglet BLUEPRINTS ou PLANIFIER, le dernier regardé
  show({ view } = {}) { if (view === "bp" || view === "plan") { tab = view; mem.set("fab.tab", tab); ongles(tab); } if (!data) load(); draw(); },
  hide() {},
  frame() {},
};
