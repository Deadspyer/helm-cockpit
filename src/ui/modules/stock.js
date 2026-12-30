// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › STOCK (et RAFFINERIE) : gestion complète du stock perso, sur le moteur de Cargo Stock (même base
// tant qu'il est installé : ce qui est fait ici se voit dans Cargo Stock et sur le téléphone, et inversement).
//   RESSOURCES · LIEUX · OBJETS (journal du jeu, objets.js) · À SORTIR (réservations) · HISTORIQUE
//   Ajouter / Retirer par lots, fiche détaillée (quantité au pavé, ±1 SCU), sortie, transfert,
//   inventaire d'un lieu, export / import CSV. Tout se fait au doigt (clavier et pavé à l'écran).
import { esc, setText, fmt, norm, mem, bus } from "../core/util.js";
import * as OBJETS from "./objets.js";
import { icon } from "../core/icons.js";
import { tap, onTap, hold } from "../core/touch.js";
import { sheet, toast, confirmHold, keyboard, numpad, choose, segmented } from "../core/ui.js";
import { store, S, setSetting } from "../core/store.js";

const H = window.helm.stock;
const UNITS = [{ id: "scu", label: "SCU" }, { id: "cscu", label: "cSCU" }];
const LIEU_ICON = { ville: "city", station: "station", vaisseau: "ship" };
// Sans image de la catégorie : son icône, en grand
const CAT_ICON = { minerai_precieux: "mining", metaux: "layers", electronique: "chip", consommables: "canister", construction: "workshop", carburant: "refuel", organique: "fruit", agricole: "leaf", armement: "weapons", ...LIEU_ICON };
const HIST = { add: ["upload", "ok", "Ajout"], remove: ["download", "bad", "Retrait"], edit: ["edit", "acc", "Modification"], transfert: ["transfer", "violet", "Transfert"], inventaire: ["inventory", "warn", "Inventaire"], reservation: ["pin", "acc", "Réservation"], import: ["upload", "warn", "Import"] };

import * as refinery from "../core/refinery.js";
import { qualitesDe } from "../data/qualites.js";
import { lieuDe } from "../data/decks.js";

let root;
const st = { data: null, info: null, imgs: {}, tab: mem.get("stock.tab", "ressources"), cat: "all", q: "", sort: mem.get("stock.sort", "nom"), sel: new Set(), hist: null, histType: "all", dirty: true, visible: false };
const q = (s) => root.querySelector(s);

// ------------------------------------------------------------------ données
async function load() {
  const [d, info] = await Promise.all([H.all(), st.info ? st.info : H.info()]);
  st.info = info;
  if (d && d.error) { st.data = null; st.err = d.error; } else { st.data = d; st.err = null; }
  if (st.tab === "historique") st.hist = await H.historique(300);
  st.dirty = false;
  render();
}
const pret = () => !!st.data || (toast("Stock indisponible", "warn"), false);
let reloadT = null, ecrit = -1e9;
bus.on("stock", (why) => {
  if (why === "source") st.info = null;
  // Écrit d'ici à l'instant : act() relit déjà le stock. Le refaire ferait perdre l'appui en cours.
  if (!root || (why === "helm" && performance.now() - ecrit < 200)) return;
  st.dirty = true;
  if (st.visible) { clearTimeout(reloadT); reloadT = setTimeout(load, 250); }
});
async function act(p, okMsg) {
  const r = await p;
  if (r && (r.error || r.ok === false)) { if (!r.canceled) toast(r.error || r.msg || "Échec", "bad"); return null; }
  if (okMsg) toast(okMsg, "ok");
  ecrit = performance.now(); clearTimeout(reloadT);
  await load();
  return r || {};
}

// ------------------------------------------------------------------ formats
const unit = () => S("stock.unit", "both");
const saisie = () => (unit() === "cscu" ? "cscu" : "scu"); // unité proposée au pavé
const enCscu = (qte, unite) => (unite === "scu" ? qte * 100 : qte);
function qty(c, cls = "") {
  const u = unit();
  if (u === "scu") return `<span class="q ${cls}"><b class="num">${fmt.scu(c)}</b> SCU</span>`;
  if (u === "cscu") return `<span class="q ${cls}"><b class="num">${fmt.cscu(c)}</b> cSCU</span>`;
  return `<span class="q ${cls}"><b class="num">${fmt.scu(c)}</b> SCU<small>${fmt.cscu(c)} cSCU</small></span>`;
}
const qtyTxt = (c) => (unit() === "cscu" ? `${fmt.cscu(c)} cSCU` : `${fmt.scu(c)} SCU`);
const catR = (id) => ((st.data && st.data.categories.ressources.find((c) => c.id === id)) || { label: id || "Divers" }).label;
const catL = (id) => ((st.data && st.data.categories.lieux.find((c) => c.id === id)) || { label: id || "Station" }).label;
const img = (id) => `<span class="rs-img"${st.imgs[id] ? ` style="--img:url('${st.imgs[id]}')">` : `>${icon(CAT_ICON[id] || "crate")}`}</span>`;
const qBadge = (qual) => `<span class="qbadge ${qual >= 900 ? "hi" : qual >= 600 ? "mid" : "lo"}">Q${qual}</span>`;

// Suggestions de lieu tirées de la télémétrie : vaisseau piloté, station / ville actuelle
function liveSuggestions() {
  const f = store.frame, out = [];
  const v = f && f.vehicle && f.vehicle.state;
  if (v && (v.name || v.class_name)) out.push({ nom: v.name || v.class_name, cat: "vaisseau", why: "Vaisseau actuel" });
  const last = lieuDe(f);
  if (last && !out.some((o) => o.nom === last)) out.push({ nom: last, cat: /station|port|relais|hub|gateway/i.test(last) ? "station" : "ville", why: "Position actuelle" });
  return out;
}

// « Ici » : lieu actuel et vaisseau actuel, rapprochés des lieux déjà dans le stock
// (« Orison » dans le jeu ↔ « Orison - Hangar 04 » dans le stock). Lieu d'abord, puis vaisseau.
function here() {
  const ls = (st.data && st.data.lieux) || [];
  const match = (nom) => {
    const n = norm(nom);
    return ls.find((l) => norm(l.nom) === n) || ls.find((l) => norm(l.nom).startsWith(n) || n.startsWith(norm(l.nom))) || ls.find((l) => norm(l.nom).includes(n));
  };
  return liveSuggestions().map((s) => { const l = match(s.nom); return { nom: l ? l.nom : s.nom, cat: l ? l.categorie : s.cat, why: s.cat === "vaisseau" ? "Mon vaisseau" : "Ici", ship: s.cat === "vaisseau" }; })
    .sort((a, b) => a.ship - b.ship);
}
const stockAt = (nom) => { const l = st.data && st.data.lieuxDetail.find((x) => x.nom === nom); return l ? l.lignes.reduce((a, x) => a + (x.availableCscu || 0), 0) : 0; };

// ------------------------------------------------------------------ rendu
// Après chaque rendu, les fiches ouvertes se redessinent avec les données fraîches
function render() { drawAll(); bus.emit("stock-rendered"); }
function drawAll() {
  if (!root) return;
  const d = st.data;
  const rf = st.vue === "raffinerie";
  q(".sk-bar").hidden = rf;
  for (const s of [".sk-totals", ".sk-menu", ".sk-remove", ".sk-add"]) q(s).hidden = st.tab === "objets"; // les ressources seulement
  if (!rf && st.tab === "objets") return OBJETS.monte(q(".sk-body"), st.q);
  if (!d) { q(".sk-body").innerHTML = `<div class="card empty-card">${icon("alert")}<p>Stock indisponible : ${esc(st.err || "chargement…")}</p></div>`; return; }
  // Totaux
  const total = d.ressources.reduce((a, r) => a + r.totalCscu, 0), reserved = d.ressources.reduce((a, r) => a + r.reservedCscu, 0);
  q(".sk-totals").innerHTML = `<div><span class="label">TOTAL</span>${qty(total)}</div>${reserved ? `<div class="warn"><span class="label">À SORTIR</span>${qty(reserved)}</div>` : ""}`;
  q(".sk-tabs [data-v='sortir'] span").textContent = `À SORTIR${d.reservations.count ? ` (${d.reservations.count})` : ""}`;
  ({ ressources: renderRessources, lieux: renderLieux, sortir: renderSortir, historique: renderHistorique, raffinerie: renderRaffinerie }[rf ? "raffinerie" : st.tab] || renderRessources)();
}

// Travaux de raffinerie en cours (notés à la main ou lus sur l'écran du terminal). Chaque seconde, seul le texte des
// comptes à rebours change : refaire toute la liste ferait perdre l'appui en cours.
const COMPTE = /<b class="num">([^<]*)<\/b>/g;
function renderRaffinerie() {
  const body = q(".sk-body");
  if (!body.querySelector(".rf-page")) body.innerHTML = `<div class="card rf-page"><div class="card-h">${icon("refuel")}<h3>Travaux en cours</h3><span class="grow"></span>
      <button class="btn small ghost" data-rf-tool="zone">${icon("target")}<span>ZONE</span></button>
      <button class="btn small" data-rf-tool="read">${icon("eye")}<span>LIRE L'ÉCRAN</span></button>
      <button class="btn small primary" data-rf-tool="add">${icon("plus")}<span>NOTER</span></button></div>
    <ul class="rf-list rf-big scroll"></ul></div>`;
  const ul = body.querySelector(".rf-list"), html = refinery.listHtml(), reste = html.replace(COMPTE, "");
  if (ul._reste !== reste) { ul._reste = reste; ul.innerHTML = html; return; }
  const textes = [...html.matchAll(COMPTE)];
  ul.querySelectorAll("b.num").forEach((b, i) => setText(b, textes[i][1]));
}

function filterRes() {
  const d = st.data, nq = norm(st.q);
  let list = d.ressources.filter((r) => st.cat === "all" || r.categorie === st.cat);
  if (nq) list = list.filter((r) => norm(r.nom + " " + catR(r.categorie) + " " + r.lignes.map((l) => l.lieu).join(" ")).includes(nq));
  if (st.sort === "qte") list = [...list].sort((a, b) => b.totalCscu - a.totalCscu);
  return list;
}

function renderRessources() {
  const d = st.data;
  const counts = {};
  for (const r of d.ressources) counts[r.categorie] = (counts[r.categorie] || 0) + 1;
  const chips = [{ id: "all", label: "Tout", n: d.ressources.length }, ...d.categories.ressources.filter((c) => counts[c.id]).map((c) => ({ ...c, n: counts[c.id] }))];
  const list = filterRes();
  q(".sk-body").innerHTML = `<div class="sk-filters"><div class="chips sk-cats">${chips.map((c) => `<button class="chip${st.cat === c.id ? " on" : ""}" data-cat="${c.id}">${esc(c.label)}<b>${c.n}</b></button>`).join("")}</div>
      <div class="sk-sort"></div></div>
    <div class="sk-grid scroll">${list.map((r) => `<button class="rs-card" data-id="${r.id}">
      ${img(r.categorie)}
      <span class="rs-top"><span class="rs-cat">${esc(catR(r.categorie))}</span>${r.reservedCscu ? `<span class="pill warn">${icon("pin")}${qtyTxt(r.reservedCscu)}</span>` : ""}</span>
      <span class="rs-name">${esc(r.nom)}</span>
      ${qty(r.totalCscu, "rs-total")}
      <span class="rs-meta"><span>${icon("pin")}${r.lieux > 1 ? `${r.lieux} lieux` : `${r.lieux} lieu`}</span><span>${icon("star")}${r.qualites > 1 ? `${r.qualites} qualités` : `${r.qualites} qualité`}</span>${r.reservedCscu ? `<span class="ok">dispo ${qtyTxt(r.availableCscu)}</span>` : ""}</span>
    </button>`).join("") || emptyHtml()}</div>`;
  segmented(q(".sk-sort"), [{ id: "nom", label: "A→Z", icon: "sort" }, { id: "qte", label: "QUANTITÉ", icon: "layers" }], st.sort, (v) => { st.sort = v; mem.set("stock.sort", v); render(); });
}

function emptyHtml() {
  if (st.q || st.cat !== "all") return `<div class="empty">${icon("search")}<p>Rien ne correspond${st.q ? ` à « ${esc(st.q)} »` : ""}.</p></div>`;
  return `<div class="empty">${icon("crate")}<p>Stock vide. Touche <b>AJOUTER</b> pour enregistrer ta première cargaison.</p></div>`;
}

function renderLieux() {
  const nq = norm(st.q);
  const list = st.data.lieuxDetail.filter((l) => !nq || norm(l.nom + " " + catL(l.categorie) + " " + l.lignes.map((x) => x.nom).join(" ")).includes(nq));
  q(".sk-body").innerHTML = `<div class="sk-grid lieux scroll">${list.map((l) => `<button class="rs-card lieu" data-lieu="${l.id}">
      ${img(l.categorie)}
      <span class="rs-top"><span class="rs-cat">${icon(LIEU_ICON[l.categorie] || "pin")}${esc(catL(l.categorie))}</span>${l.reservedCscu ? `<span class="pill warn">${icon("pin")}${qtyTxt(l.reservedCscu)}</span>` : ""}</span>
      <span class="rs-name">${esc(l.nom)}</span>
      ${qty(l.totalCscu, "rs-total")}
      <span class="rs-meta"><span>${icon("crate")}${l.ressources} ressource${l.ressources > 1 ? "s" : ""}</span><span>${l.lignes.slice(0, 3).map((x) => esc(x.nom)).join(", ")}${l.lignes.length > 3 ? "…" : ""}</span></span>
    </button>`).join("") || emptyHtml()}</div>`;
}

function renderSortir() {
  const r = st.data.reservations;
  for (const id of [...st.sel]) if (!r.reservations.some((x) => x.id === id)) st.sel.delete(id);
  const n = st.sel.size;
  q(".sk-body").innerHTML = !r.count ? `<div class="empty">${icon("pin")}<p>Rien à sortir. Dans la fiche d'une ressource, touche <b>SORTIR</b> pour réserver une quantité (vente, livraison…). Elle reste en stock jusqu'à la validation.</p></div>`
    : `<div class="card sk-out">
      <div class="sk-out-head"><button class="btn small ghost sk-selall">${icon("check")}<span>${n === r.count ? "Tout désélectionner" : "Tout sélectionner"}</span></button>
        <span class="grow"></span><span>Total ${qty(r.totalCscu)}</span>
        <button class="btn primary hold-btn sk-validate">${icon("check")}<span>Valider la sortie ${n ? `(${n})` : "(tout)"}</span></button></div>
      <ul class="sk-rlist scroll">${r.reservations.map((x) => `<li class="${st.sel.has(x.id) ? "on" : ""}" data-r="${x.id}">
        <button class="sk-check" data-r="${x.id}">${icon("check")}</button>
        <span class="sk-rmain"><b>${esc(x.nom)}</b> ${qBadge(x.qualite)}<small>${icon("pin")}${esc(x.lieu)}${x.label ? " · " + esc(x.label) : ""} · ${fmt.time(x.at)}</small></span>
        ${qty(x.cscu)}
        <button class="btn small ghost sk-free" data-free="${x.id}">${icon("close")}<span>Libérer</span></button></li>`).join("")}</ul>
      <p class="note">Valider retire définitivement ces quantités du stock (maintenir le bouton).</p></div>`;
  if (!r.count) return;
  onTap(q(".sk-rlist"), ".sk-check", (b) => { const id = Number(b.dataset.r); st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); renderSortir(); });
  onTap(q(".sk-rlist"), ".sk-free", (b) => act(H.unreserve(Number(b.dataset.free)), "Réservation libérée"));
  tap(q(".sk-selall"), () => { if (st.sel.size === r.count) st.sel.clear(); else r.reservations.forEach((x) => st.sel.add(x.id)); renderSortir(); });
  holdBtn(q(".sk-validate"), () => act(H.validate(st.sel.size ? [...st.sel] : null), "Sortie validée : stock mis à jour").then(() => st.sel.clear()));
}

const holdBtn = (el, fn) => hold(el, 900, fn);

async function renderHistorique() {
  if (!st.hist) st.hist = await H.historique(300);
  const h = Array.isArray(st.hist) ? st.hist : [];
  const types = ["all", ...Object.keys(HIST).filter((t) => h.some((x) => x.type === t))];
  const nq = norm(st.q);
  const list = h.filter((x) => (st.histType === "all" || x.type === st.histType) && (!nq || norm(x.action + " " + x.detail).includes(nq)));
  q(".sk-body").innerHTML = `<div class="sk-filters"><div class="chips">${types.map((t) => `<button class="chip${st.histType === t ? " on" : ""}" data-ht="${t}">${t === "all" ? "Tout" : HIST[t][2]}</button>`).join("")}</div></div>
    <ul class="card sk-hist scroll">${list.map((x) => { const [ic, lv] = HIST[x.type] || ["history", ""]; return `<li><span class="hi-ico ${lv}">${icon(ic)}</span><span class="hi-main"><b>${esc(x.action)}</b><small>${esc(x.detail)}</small></span><time>${fmt.time(x.at)}</time></li>`; }).join("") || `<li class="empty">Aucune opération</li>`}</ul>`;
}

// ------------------------------------------------------------------ fiches ressource et lieu
// Même montage : la fiche se redessine à chaque changement du stock, et cesse dès qu'elle est fermée (croix et fond compris).
// de : relit la ressource ou le lieu ; cat, tot : textes de l'en-tête ; ligne : une ligne ; lignes : celles que visent les boutons
function fiche({ ico, de, actions, cat, tot, ligne, lignes }) {
  let off = () => {};
  const s = sheet({ title: "", ico, size: "lg", cls: "sk-detail", body: () => {}, onClose: () => off(),
    actions: actions.map(([label, ic, kind, fn]) => ({ label, icon: ic, kind, onTap: () => { const x = de(); if (x) fn(x); } })) });
  const draw = () => {
    const x = de();
    if (!x) return s.close();
    s.setTitle(x.nom);
    s.body.innerHTML = `<div class="dt-hero">${img(x.categorie)}<div><span class="rs-cat">${cat(x)}</span><h3>${esc(x.nom)}</h3></div>
        <div class="dt-tot"><div><span class="label">TOTAL</span>${qty(x.totalCscu)}</div>${tot(x)}</div></div>
      <ul class="dt-lines">${x.lignes.map(ligne).join("")}</ul>`;
  };
  bindLines(s.body, () => { const x = de(); return x ? lignes(x) : []; });
  off = bus.on("stock-rendered", draw);
  draw();
}
function detailRessource(id) {
  fiche({ ico: "crate", de: () => findRes(id),
    actions: [["Ajouter", "upload", "ghost", (r) => lotSheet("add", { nom: r.nom, catR: r.categorie })], ["Retirer", "download", "ghost", (r) => lotSheet("remove", { nom: r.nom })]],
    cat: (r) => esc(catR(r.categorie)),
    tot: (r) => `<div><span class="label">DISPONIBLE</span>${qty(r.availableCscu)}</div>${r.reservedCscu ? `<div class="warn"><span class="label">À SORTIR</span>${qty(r.reservedCscu)}</div>` : ""}`,
    ligne: (l) => lineHtml(l, l.lieu, LIEU_ICON[l.lieuCategorie]),
    lignes: (r) => r.lignes.map((l) => ({ ...l, nom: r.nom })) });
}
function detailLieu(id) {
  fiche({ ico: "pin", de: () => findLieu(id),
    actions: [["Inventaire", "inventory", "ghost", (l) => inventaireSheet(l.nom, l.categorie)], ["Transférer", "transfer", "ghost", (l) => transfertSheet({ source: l.nom })],
      ["Ajouter ici", "upload", "primary", (l) => lotSheet("add", { lieu: l.nom, catL: l.categorie })]],
    cat: (l) => icon(LIEU_ICON[l.categorie] || "pin") + esc(catL(l.categorie)),
    tot: (l) => `<div><span class="label">RESSOURCES</span><b class="num">${l.ressources}</b></div>`,
    ligne: (x) => lineHtml(x, x.nom, "crate"),
    lignes: (l) => l.lignes.map((x) => ({ ...x, lieu: l.nom })) });
}
const findLieu = (id) => st.data && st.data.lieuxDetail.find((l) => l.id === id);
const findRes = (id) => st.data && st.data.ressources.find((r) => r.id === id);

function lineHtml(l, title, ic) {
  return `<li data-line="${l.id}">
    <span class="dl-main">${icon(ic || "crate")}<span><b>${esc(title)}</b>${qBadge(l.qualite)}${l.reservedCscu ? `<small class="warn">${qtyTxt(l.reservedCscu)} à sortir · dispo ${qtyTxt(l.availableCscu)}</small>` : ""}</span></span>
    <span class="dl-step"><button class="btn icon-only ghost" data-a="minus" aria-label="Moins 1 SCU">${icon("minus")}</button>
      <button class="dl-qty" data-a="set">${qty(l.cscu)}</button>
      <button class="btn icon-only ghost" data-a="plus" aria-label="Plus 1 SCU">${icon("plus")}</button></span>
    <span class="dl-act"><button class="btn small" data-a="out">${icon("pin")}<span>SORTIR</span></button>
      <button class="btn small ghost" data-a="move">${icon("transfer")}<span>DÉPLACER</span></button>
      <button class="btn small danger icon-only" data-a="del" aria-label="Supprimer">${icon("trash")}</button></span></li>`;
}

// Baisse d'une ligne : à 0 elle disparaît, sous la quantité réservée ses réservations sont effacées. On le dit avant.
async function baisseOk(l, next) {
  const ou = `${l.nom} · ${l.lieu} · Q${l.qualite}`;
  if (next <= 0) return confirmHold({ title: "Vider la ligne ?", text: `${ou} passera à 0 et sera supprimée.`, label: "Maintenir pour vider" });
  if (next < l.reservedCscu) return confirmHold({ title: "Moins que la quantité réservée ?", text: `${ou} : ${qtyTxt(l.reservedCscu)} sont à sortir. À ${qtyTxt(next)}, les réservations de cette ligne seront effacées.`, label: "Maintenir pour continuer" });
  return true;
}
function bindLines(el, getLines) {
  onTap(el, "[data-a]", async (b) => {
    const li = b.closest("[data-line]");
    const l = li && getLines().find((x) => x.id === Number(li.dataset.line));
    if (!l) return;
    const a = b.dataset.a;
    if (a === "plus" || a === "minus") {
      const next = Math.max(0, l.cscu + (a === "plus" ? 100 : -100));
      if (await baisseOk(l, next)) await act(H.update(l.id, next));
    } else if (a === "set") {
      const u = saisie();
      const r = await numpad({ title: `${l.nom} · ${l.lieu} · Q${l.qualite}`, value: l.cscu / enCscu(1, u), decimals: 2, units: UNITS, unit: u, hint: "Nouvelle quantité totale de cette ligne", okLabel: "Enregistrer", ico: "edit" });
      const next = r && enCscu(r.value, r.unit);
      if (r && (await baisseOk(l, next))) await act(H.update(l.id, next), "Quantité mise à jour");
    } else if (a === "out") reserveSheet(l);
    else if (a === "move") transfertSheet({ source: l.lieu, pick: { nom: l.nom, qualite: l.qualite } });
    else if (a === "del") {
      if (await confirmHold({ title: "Supprimer la ligne ?", text: `${l.nom} · ${l.lieu} · Q${l.qualite} (${qtyTxt(l.cscu)}) sera supprimée du stock, réservations comprises.`, label: "Maintenir pour supprimer" })) await act(H.remove(l.id), "Ligne supprimée");
    }
  });
}

// ------------------------------------------------------------------ choix ressource / lieu
async function pickRessource(current) {
  const items = [{ id: "__new", label: "Nouvelle ressource…", icon: "edit" }, ...st.data.catalogue.map((c) => ({ id: c.nom, label: c.nom, sub: catR(c.categorie) + (c.jeu ? "" : " · déjà notée"), icon: "crate" }))];
  const id = await choose({ title: "Ressource", items, value: current, search: true, ico: "crate" });
  if (id !== "__new") return id;
  return keyboard({ title: "Nom de la ressource", placeholder: "ex. Quantainium", suggest: (v) => (v.length < 2 ? [] : st.data.catalogue.map((c) => c.nom).filter((n) => norm(n).includes(norm(v)))) });
}
const lo = (s) => String(s || "").toLowerCase();
const connue = (nom) => st.data.catalogue.find((c) => lo(c.nom) === lo(nom));
// Première fois dans le stock : le moteur exige une catégorie. Celle du jeu est connue ; sinon on la demande une fois. false : abandon
async function demandeCat(lignes) {
  for (const l of lignes) {
    if (!l.categorie_ressource) l.categorie_ressource = (connue(l.nom) || {}).categorie || null;
    if (l.categorie_ressource) continue;
    const c = (lignes.find((x) => lo(x.nom) === lo(l.nom) && x.categorie_ressource) || {}).categorie_ressource
      || (await choose({ title: `Catégorie · ${l.nom}`, items: st.data.categories.ressources, ico: "crate" }));
    if (!c) return false;
    l.categorie_ressource = c;
  }
  return true;
}
const typesLieu = () => st.data.categories.lieux.map((c) => ({ id: c.id, label: c.label, icon: LIEU_ICON[c.id] }));
const CITIES = /orison|lorville|area ?18|babbage|levski|ville|city/i;
const guessLieu = (nom) => (/station|port\b|relais|hub|gateway|\bl[1-5]\b|rest stop|harbor|tressler|olisar|grim ?hex/i.test(nom) ? "station" : CITIES.test(nom) ? "ville" : null);
async function pickLieu(current, { title = "Lieu", onlyStock = false } = {}) {
  const live = onlyStock ? [] : liveSuggestions().map((s) => ({ id: "__live:" + s.cat + ":" + s.nom, label: s.nom, sub: s.why + " · " + catL(s.cat), icon: LIEU_ICON[s.cat] }));
  const base = onlyStock ? st.data.lieuxDetail : st.data.lieux;
  const items = [...live, ...(onlyStock ? [] : [{ id: "__new", label: "Nouveau lieu…", icon: "edit" }]), ...base.map((l) => ({ id: l.nom, label: l.nom, sub: catL(l.categorie) + (l.totalCscu != null ? " · " + qtyTxt(l.totalCscu) : ""), icon: LIEU_ICON[l.categorie] }))];
  const id = await choose({ title, items, value: current, search: true, ico: "pin" });
  if (!id) return null;
  if (id.startsWith("__live:")) { const [, cat, ...n] = id.split(":"); return { nom: n.join(":"), cat }; }
  if (id === "__new") {
    const nom = await keyboard({ title: "Nom du lieu", placeholder: "ex. Orison", suggest: (v) => (v.length < 2 ? [] : st.data.lieux.map((l) => l.nom).filter((n) => norm(n).includes(norm(v)))) });
    if (!nom) return null;
    const known = st.data.lieux.find((l) => norm(l.nom) === norm(nom));
    return known ? { nom: known.nom, cat: known.categorie } : { nom, cat: guessLieu(nom), ask: !guessLieu(nom) };
  }
  const l = st.data.lieux.find((x) => x.nom === id);
  return { nom: id, cat: l ? l.categorie : null };
}

const qualPresets = (nom) => qualitesDe(nom) || [...new Set([...((st.data.ressources.find((r) => norm(r.nom) === norm(nom || "")) || { lignes: [] }).lignes.map((l) => l.qualite)), 1000])].sort((a, b) => a - b).slice(-8);
// ------------------------------------------------------------------ lot : ajouter / retirer
const SANS_CAT = "Choisis la catégorie de cette nouvelle ressource";
function lotSheet(mode, preset = {}) {
  const add = mode === "add";
  const last = mem.get("stock.last", {});
  const lot = (preset.lines || []).slice(); // lot pré-rempli (commande de raffinerie récupérée)
  // Lieu par défaut : là où tu es (télémétrie). Retrait : seulement ce qui est stocké ici,
  // sauf si tu choisis « Tous les lieux ».
  const hs = here(), hp = hs[0] || null;
  const cur = { nom: preset.nom || "", catR: preset.catR || null, lieu: preset.lieu || (add ? (hp ? hp.nom : last.lieu || "") : ""), catL: preset.catL || (add ? (hp ? hp.cat : last.catL || "station") : null), qualite: preset.qualite !== undefined ? preset.qualite : add ? last.qualite ?? null : null, qte: preset.qte ?? null, unite: preset.unite || saisie() };
  // Retrait : le lieu où tu es s'il contient quelque chose, puis la plus grosse ligne de la ressource
  const free = (rs, lieu) => (rs ? rs.lignes.filter((l) => l.availableCscu > 0 && (!lieu || l.lieu === lieu)).sort((a, b) => b.availableCscu - a.availableCscu) : []);
  const resOf = (nom) => st.data.ressources.find((r) => r.nom === nom);
  const pickLine = (rs) => {
    const l = free(rs, cur.lieu)[0] || free(rs, (hs.find((x) => free(rs, x.nom).length) || {}).nom)[0];
    if (l) { cur.lieu = l.lieu; cur.qualite = l.qualite; } else { cur.lieu = ""; cur.qualite = null; }
  };
  if (!add) { if (!cur.lieu) cur.lieu = (hs.find((x) => stockAt(x.nom) > 0) || {}).nom || ""; if (cur.nom && resOf(cur.nom)) pickLine(resOf(cur.nom)); }
  // Une ressource ou un lieu tapé à la main, inconnu de Helm : sa catégorie est demandée une fois
  const newRes = () => add && cur.nom && !connue(cur.nom);
  if (cur.nom && !cur.catR) { const c = connue(cur.nom); if (c) cur.catR = c.categorie; }

  const s = sheet({
    title: add ? "Ajouter au stock" : "Retirer du stock", ico: add ? "upload" : "download", size: "lg", cls: "lot-sheet " + mode,
    body: (el) => { el.innerHTML = `<div class="lot-form"></div><div class="lot-side"><div class="card-h">${icon("layers")}<h3>Lot</h3><b class="num lot-n"></b></div><ul class="lot-list scroll"></ul><div class="lot-total"></div></div>`; },
    actions: [
      { label: "Ajouter au lot", icon: "plus", kind: "ghost", onTap: () => pushLine() },
      { label: "Valider le lot", icon: "check", kind: add ? "primary" : "danger", onTap: () => submit() },
    ],
  });
  const form = s.body.querySelector(".lot-form");
  const remplie = () => cur.nom && cur.lieu && cur.qualite != null && cur.qte > 0;
  const sansCat = () => newRes() && !cur.catR;
  const ready = () => remplie() && !sansCat();

  function draw() {
    form.innerHTML = `
      <button class="field" data-f="nom"><span class="label">RESSOURCE</span><b>${cur.nom ? esc(cur.nom) : "<i>Choisir…</i>"}</b>${icon("chevron")}</button>
      ${newRes() ? `<div class="field-chips"><span class="label">CATÉGORIE DE CETTE NOUVELLE RESSOURCE</span><div class="chips">${st.data.categories.ressources.map((c) => `<button class="chip${cur.catR === c.id ? " on" : ""}" data-cr="${c.id}">${esc(c.label)}</button>`).join("")}</div></div>` : ""}
      <button class="field" data-f="lieu"><span class="label">LIEU</span><b>${cur.lieu ? esc(cur.lieu) : "<i>Choisir…</i>"}</b>${icon("chevron")}</button>
      ${add && cur.askL ? `<div class="field-seg"><span class="label">TYPE DE CE NOUVEAU LIEU</span><div class="lot-catl"></div></div>` : ""}
      <button class="field" data-f="qualite"><span class="label">QUALITÉ</span><b>${cur.qualite != null ? qBadge(cur.qualite) : "<i>Choisir…</i>"}</b>${icon("chevron")}</button>
      <button class="field big" data-f="qte"><span class="label">QUANTITÉ</span><b>${cur.qte ? qty(enCscu(cur.qte, cur.unite)) : "<i>Saisir…</i>"}</b>${icon("chevron")}</button>`;
    if (add && cur.askL) segmented(form.querySelector(".lot-catl"), typesLieu(), cur.catL, (v) => { cur.catL = v; });
    const list = s.body.querySelector(".lot-list");
    list.innerHTML = lot.map((l, i) => `<li><span><b>${esc(l.nom)}</b> ${qBadge(l.qualite)}<small>${icon("pin")}${esc(l.lieu)}</small></span>${qty(enCscu(l.qte, l.unite))}<button class="btn icon-only ghost small" data-rm="${i}" aria-label="Enlever">${icon("close")}</button></li>`).join("") || `<li class="empty">${add ? "Ajoute une ou plusieurs lignes, puis valide." : "Lignes à retirer du stock."}</li>`;
    setText(s.body.querySelector(".lot-n"), lot.length ? String(lot.length) : "");
    const tot = lot.reduce((a, l) => a + enCscu(l.qte, l.unite), 0);
    s.body.querySelector(".lot-total").innerHTML = lot.length ? `<span class="label">TOTAL DU LOT</span>${qty(tot)}` : "";
    const btn = s.el.querySelector(".sheet-foot .btn:last-child span");
    const n = lot.length + (ready() ? 1 : 0);
    btn.textContent = n ? `Valider le lot (${n})` : "Valider le lot";
    s.el.querySelector(".sheet-foot .btn:first-child").classList.toggle("disabled", !ready());
  }

  onTap(form, "[data-f]", async (b) => {
    const f = b.dataset.f;
    if (f === "nom") {
      if (add) {
        const n = await pickRessource(cur.nom);
        if (n) {
          const c = connue(n), qs = qualitesDe(n);
          cur.nom = c ? c.nom : n; cur.catR = c ? c.categorie : null;
          // La dernière qualité saisie n'existe pas pour ce minerai : elle est à choisir
          if (qs && cur.qualite != null && !qs.includes(cur.qualite)) cur.qualite = null;
        }
      } else {
        // Ce qui est au lieu choisi d'abord, le reste du stock ensuite
        const at = (r) => free(r, cur.lieu).reduce((a, l) => a + l.availableCscu, 0);
        const list = st.data.ressources.filter((r) => r.availableCscu > 0).map((r) => [r, cur.lieu ? at(r) : 0]).sort((a, b) => (b[1] > 0) - (a[1] > 0));
        const items = list.map(([r, here1]) => ({ id: r.nom, label: r.nom, sub: here1 ? `${cur.lieu} · ${qtyTxt(here1)}` : `${[...new Set(free(r).map((l) => l.lieu))].join(", ")} · ${qtyTxt(r.availableCscu)}`, icon: "crate" }));
        const n = await choose({ title: "Ressource à retirer", items, value: cur.nom, search: true, ico: "crate", empty: "Stock vide" });
        if (n) { cur.nom = n; cur.qte = null; pickLine(resOf(n)); }
      }
    } else if (f === "lieu") {
      if (add) {
        const l = await pickLieu(cur.lieu);
        if (l) { cur.lieu = l.nom; cur.catL = l.cat || "station"; cur.askL = !!l.ask; }
      } else {
        // Seulement les lieux où il y en a
        const rs = resOf(cur.nom), sum = {};
        for (const x of rs ? free(rs) : st.data.lieuxDetail.flatMap((l) => l.lignes.map((y) => ({ ...y, lieu: l.nom, lieuCategorie: l.categorie })))) if (x.availableCscu > 0) { const o = (sum[x.lieu] = sum[x.lieu] || { c: 0, cat: x.lieuCategorie }); o.c += x.availableCscu; }
        const n = await choose({ title: "Retirer de quel lieu ?", value: cur.lieu, ico: "pin", empty: "Rien de disponible", items: Object.entries(sum).map(([nom, o]) => ({ id: nom, label: nom, sub: qtyTxt(o.c), icon: LIEU_ICON[o.cat] || "pin" })) });
        if (n && n !== cur.lieu) { cur.lieu = n; cur.qte = null; cur.qualite = rs ? (free(rs, n)[0] || {}).qualite ?? null : null; }
      }
    } else if (f === "qualite" && !add) {
      const ls = free(resOf(cur.nom), cur.lieu);
      if (!ls.length) return toast("Choisis d'abord la ressource et le lieu", "warn");
      const n = await choose({ title: `Qualité · ${cur.nom}`, value: String(cur.qualite), ico: "star", items: ls.map((l) => ({ id: String(l.qualite), label: "Q" + l.qualite, sub: qtyTxt(l.availableCscu), icon: "star" })) });
      if (n && Number(n) !== cur.qualite) { cur.qualite = Number(n); cur.qte = null; }
    } else if (f === "qualite") {
      const r = await numpad({ title: `Qualité${cur.nom ? " · " + cur.nom : ""}`, value: cur.qualite ?? "", min: 0, max: 1000, presets: qualPresets(cur.nom), hint: "0 à 1000", ico: "star" });
      if (r) cur.qualite = Math.round(r.value);
      // Lot venu de la raffinerie, rien en cours de saisie : la qualité s'applique à tout le lot
      if (r && preset.lines && !cur.nom) lot.forEach((x) => { x.qualite = cur.qualite; });
    } else if (f === "qte") {
      let max = 1e7, presets = [1, 5, 10, 32, 64];
      if (!add) {
        const rs = st.data.ressources.find((r) => r.nom === cur.nom);
        const l = rs && rs.lignes.find((x) => x.lieu === cur.lieu && x.qualite === cur.qualite);
        if (!l) return toast("Choisis d'abord la ressource et le lieu", "warn");
        const pending = lot.filter((x) => x.nom === l.nom && x.lieu === l.lieu && x.qualite === l.qualite).reduce((a, x) => a + enCscu(x.qte, x.unite), 0);
        max = (l.availableCscu - pending) / enCscu(1, cur.unite);
        presets = [max];
      }
      const r = await numpad({ title: `Quantité${cur.nom ? " · " + cur.nom : ""}`, value: cur.qte ?? "", decimals: 2, min: 0.01, max, units: UNITS, unit: cur.unite, presets, hint: add ? "1 SCU = 100 cSCU" : `Maximum libre : ${String(Math.round(max * 100) / 100).replace(".", ",")} ${cur.unite === "scu" ? "SCU" : "cSCU"}`, ico: "layers" });
      if (r) { cur.qte = r.value; cur.unite = r.unit; }
    }
    draw();
  });
  onTap(form, "[data-cr]", (b) => { cur.catR = b.dataset.cr; draw(); });
  onTap(s.body.querySelector(".lot-list"), "[data-rm]", (b) => { lot.splice(Number(b.dataset.rm), 1); draw(); });

  function lineOf() {
    return { nom: cur.nom.trim(), lieu: cur.lieu.trim(), qualite: cur.qualite, unite: cur.unite, qte: cur.qte, ...(add ? { categorie_ressource: cur.catR || null, categorie_lieu: cur.catL || null } : {}) };
  }
  function pushLine() {
    if (!ready()) return toast(remplie() ? SANS_CAT : add ? "Ressource, lieu, qualité et quantité sont nécessaires" : "Choisis la ressource, le lieu et la quantité", "warn");
    lot.push(lineOf());
    if (add) mem.set("stock.last", { lieu: cur.lieu, catL: cur.catL, qualite: cur.qualite });
    // Pour enchaîner : le lieu reste, la ressource et la quantité se vident
    cur.nom = ""; cur.catR = null; cur.qte = null;
    if (!add) cur.qualite = null;
    draw();
  }
  async function submit() {
    const lines = [...lot];
    if (remplie() && sansCat()) return toast(SANS_CAT, "warn");
    if (ready()) lines.push(lineOf());
    if (!lines.length) return toast("Le lot est vide", "warn");
    if (add && !(await demandeCat(lines))) return; // minerai de raffinerie encore inconnu du stock
    if (add) mem.set("stock.last", { lieu: cur.lieu || lines[lines.length - 1].lieu, catL: cur.catL, qualite: cur.qualite });
    const r = await act(H.lot(mode, lines), add ? `${lines.length} ligne(s) ajoutée(s) au stock` : `${lines.length} ligne(s) retirée(s) du stock`);
    if (r && add) bus.emit("stock-added", lines); // pour le journal de vol en cours
    if (r && preset.onDone) preset.onDone();
    if (r) s.close();
  }
  draw();
}

// ------------------------------------------------------------------ sortie (réservation)
async function reserveSheet(l) {
  const u = saisie();
  const max = l.availableCscu / enCscu(1, u);
  if (l.availableCscu <= 0) return toast("Tout est déjà réservé sur cette ligne", "warn");
  const r = await numpad({ title: `Sortir · ${l.nom} · Q${l.qualite}`, value: "", decimals: 2, min: 0.01, max, units: UNITS, unit: u, presets: [max], hint: `${l.lieu} · ${qtyTxt(l.availableCscu)} libre`, okLabel: "Suivant", ico: "pin" });
  if (!r) return;
  const label = await keyboard({ title: "Motif de la sortie (facultatif)", placeholder: "ex. Vente TDD Orison", suggest: (v) => ["Vente", "Livraison", "Raffinerie", "Don", "Fabrication"].filter((x) => !v || norm(x).startsWith(norm(v))), okLabel: "Réserver" });
  if (label === null) return;
  await act(H.reserve({ nom: l.nom, lieu: l.lieu, qualite: l.qualite, unite: r.unit, qte: r.value, label }), "Ajouté à « À sortir »");
}

// ------------------------------------------------------------------ transfert
function transfertSheet({ source = "", pick = null, dest = "" } = {}) {
  // Par défaut : de ton vaisseau vers le lieu où tu es (ou l'inverse si le vaisseau est vide)
  const hs = here(), ship = hs.find((x) => x.ship), place = hs.find((x) => !x.ship);
  let dSrc = source, dDst = "";
  if (!source && ship && place) { if (stockAt(ship.nom) > 0) { dSrc = ship.nom; dDst = place.nom; } else { dSrc = place.nom; dDst = ship.nom; } }
  else if (!source && (place || ship)) dSrc = stockAt((place || ship).nom) > 0 ? (place || ship).nom : "";
  else if (source) { const o = hs.find((x) => x.nom !== source); if (o) dDst = o.nom; }
  if (dest) dDst = dest;
  const t = { src: dSrc, dst: dDst, catD: dDst ? (hs.find((x) => x.nom === dDst) || {}).cat || null : null, sel: new Map() }; // sel : id ligne → cSCU
  const s = sheet({
    title: "Transfert entre lieux", ico: "transfer", size: "lg", cls: "tr-sheet",
    body: () => {},
    actions: [{ label: "Transférer", icon: "transfer", kind: "primary", onTap: () => submit() }],
  });
  const srcLines = () => { const l = st.data.lieuxDetail.find((x) => x.nom === t.src); return l ? l.lignes : []; };
  if (pick) { const l = srcLines().find((x) => x.nom === pick.nom && x.qualite === pick.qualite); if (l) t.sel.set(l.id, l.availableCscu); }
  function draw() {
    const lines = srcLines();
    s.body.innerHTML = `<div class="tr-route">
        <button class="field" data-f="src"><span class="label">DEPUIS</span><b>${t.src ? esc(t.src) : "<i>Lieu source…</i>"}</b>${icon("chevron")}</button>
        <button class="tr-arrow tr-swap" data-f="swap" aria-label="Inverser">${icon("transfer")}</button>
        <button class="field" data-f="dst"><span class="label">VERS</span><b>${t.dst ? esc(t.dst) : "<i>Destination…</i>"}</b>${icon("chevron")}</button></div>
      ${t.dst && t.askD ? `<div class="field-seg"><span class="label">TYPE DU NOUVEAU LIEU</span><div class="tr-cat"></div></div>` : ""}
      <span class="label">LIGNES À DÉPLACER</span>
      <ul class="tr-lines scroll">${lines.map((l) => { const v = t.sel.get(l.id); return `<li class="${v ? "on" : ""}${l.availableCscu <= 0 ? " disabled" : ""}" data-l="${l.id}">
        <span class="sk-check">${icon("check")}</span><span class="tr-main"><b>${esc(l.nom)}</b> ${qBadge(l.qualite)}<small>${qtyTxt(l.availableCscu)} libre</small></span>
        ${v ? qty(v, "tr-v") : `<span class="dim">—</span>`}</li>`; }).join("") || `<li class="empty">${t.src ? "Rien de disponible ici" : "Choisis le lieu source"}</li>`}</ul>`;
    const cat = s.body.querySelector(".tr-cat");
    if (cat) segmented(cat, typesLieu(), t.catD || "station", (v) => { t.catD = v; });
    if (cat && !t.catD) t.catD = "station";
    const n = t.sel.size;
    s.el.querySelector(".sheet-foot .btn span").textContent = n ? `Transférer ${n} ligne${n > 1 ? "s" : ""}` : "Transférer";
  }
  onTap(s.body, "[data-f]", async (b) => {
    if (b.dataset.f === "swap") { [t.src, t.dst] = [t.dst, t.src]; t.askD = false; t.sel.clear(); t.catD = (st.data.lieux.find((l) => l.nom === t.dst) || hs.find((x) => x.nom === t.dst) || {}).categorie || (hs.find((x) => x.nom === t.dst) || {}).cat || t.catD; }
    else if (b.dataset.f === "src") { const l = await pickLieu(t.src, { title: "Lieu source", onlyStock: true }); if (l && l.nom !== t.src) { t.src = l.nom; t.sel.clear(); } }
    else { const l = await pickLieu(t.dst, { title: "Destination" }); if (l) { t.dst = l.nom; t.catD = l.cat; t.askD = !!l.ask; } }
    draw();
  });
  onTap(s.body, "[data-l]", async (li) => {
    const l = srcLines().find((x) => x.id === Number(li.dataset.l));
    if (!l || l.availableCscu <= 0) return;
    if (t.sel.has(l.id)) { t.sel.delete(l.id); return draw(); }
    const u = saisie(), k = enCscu(1, u);
    const r = await numpad({ title: `${l.nom} · Q${l.qualite}`, value: l.availableCscu / k, decimals: 2, min: 0.01, max: l.availableCscu / k, units: UNITS, unit: u, presets: [l.availableCscu / k], hint: "Quantité à déplacer", ico: "transfer" });
    if (r) t.sel.set(l.id, Math.min(l.availableCscu, enCscu(r.value, r.unit)));
    draw();
  });
  async function submit() {
    if (!t.src || !t.dst) return toast("Choisis la source et la destination", "warn");
    if (!t.sel.size) return toast("Choisis au moins une ligne", "warn");
    const lines = srcLines().filter((l) => t.sel.has(l.id)).map((l) => ({ nom: l.nom, qualite: l.qualite, unite: "cscu", qte: Math.round(t.sel.get(l.id) * 100) / 100 }));
    const r = await act(H.transfert(t.src, t.dst, lines, t.catD || null), `Transfert vers ${t.dst} effectué`);
    if (r) s.close();
  }
  draw();
}

// ------------------------------------------------------------------ inventaire d'un lieu
function inventaireSheet(lieu = "", cat = null) {
  const inv = { lieu, cat, lines: [] };
  const fill = () => { const l = st.data.lieuxDetail.find((x) => x.nom === inv.lieu); inv.lines = l ? l.lignes.map((x) => ({ nom: x.nom, qualite: x.qualite, cscu: x.cscu, before: x.cscu })) : []; if (l) inv.cat = l.categorie; };
  if (lieu) fill();
  const s = sheet({
    title: "Inventaire d'un lieu", ico: "inventory", size: "lg", cls: "inv-sheet",
    body: () => {},
    actions: [
      { label: "Ajouter une ligne", icon: "plus", kind: "ghost", onTap: () => addLine() },
      { label: "Enregistrer l'inventaire", icon: "check", kind: "primary", onTap: () => submit() },
    ],
  });
  function draw() {
    s.body.innerHTML = `<button class="field" data-f="lieu"><span class="label">LIEU INVENTORIÉ</span><b>${inv.lieu ? esc(inv.lieu) : "<i>Choisir…</i>"}</b>${icon("chevron")}</button>
      ${inv.ask ? `<div class="field-seg"><span class="label">TYPE DE CE NOUVEAU LIEU</span><div class="inv-cat"></div></div>` : ""}
      <p class="note">Remplace tout le contenu du lieu, réservations comprises.</p>
      <ul class="inv-lines scroll">${inv.lines.map((l, i) => `<li class="${l.cscu !== l.before ? "chg" : ""}"><span><b>${esc(l.nom)}</b> ${qBadge(l.qualite)}${l.before != null && l.cscu !== l.before ? `<small>avant ${qtyTxt(l.before)}</small>` : l.before == null ? `<small class="ok">nouvelle ligne</small>` : ""}</span>
        <button class="dl-qty" data-q="${i}">${qty(l.cscu)}</button><button class="btn icon-only ghost small" data-rm="${i}" aria-label="Retirer">${icon("trash")}</button></li>`).join("") || `<li class="empty">${inv.lieu ? "Lieu vide : ajoute des lignes" : "Choisis le lieu"}</li>`}</ul>`;
    if (inv.ask) segmented(s.body.querySelector(".inv-cat"), typesLieu(), inv.cat, (v) => { inv.cat = v; });
  }
  onTap(s.body, "[data-f]", async () => { const l = await pickLieu(inv.lieu, { title: "Lieu à inventorier" }); if (l) { inv.lieu = l.nom; inv.cat = l.cat || "station"; inv.ask = !!l.ask; fill(); draw(); } });
  onTap(s.body, "[data-q]", async (b) => {
    const l = inv.lines[Number(b.dataset.q)];
    const u = saisie();
    const r = await numpad({ title: `${l.nom} · Q${l.qualite}`, value: l.cscu / enCscu(1, u), decimals: 2, units: UNITS, unit: u, hint: "Quantité comptée (0 = absente)", ico: "inventory" });
    if (r) { l.cscu = enCscu(r.value, r.unit); if (!l.cscu) inv.lines.splice(Number(b.dataset.q), 1); }
    draw();
  });
  onTap(s.body, "[data-rm]", (b) => { inv.lines.splice(Number(b.dataset.rm), 1); draw(); });
  async function addLine() {
    if (!inv.lieu) return toast("Choisis d'abord le lieu", "warn");
    const nom = await pickRessource(""); if (!nom) return;
    const l = { nom, before: null };
    if (!(await demandeCat([...inv.lines, l]))) return;
    const qa = await numpad({ title: `Qualité · ${nom}`, min: 0, max: 1000, presets: qualPresets(nom), hint: "0 à 1000", ico: "star" }); if (!qa) return;
    const r = await numpad({ title: `Quantité · ${nom}`, decimals: 2, min: 0.01, units: UNITS, unit: saisie(), ico: "layers" }); if (!r) return;
    l.qualite = Math.round(qa.value); l.cscu = enCscu(r.value, r.unit);
    const ex = inv.lines.find((x) => lo(x.nom) === lo(nom) && x.qualite === l.qualite);
    if (ex) ex.cscu = l.cscu; else inv.lines.push(l);
    draw();
  }
  async function submit() {
    if (!inv.lieu) return toast("Choisis le lieu", "warn");
    if (!(await confirmHold({ title: "Enregistrer l'inventaire ?", text: `Le contenu de « ${inv.lieu} » sera remplacé par ces ${inv.lines.length} ligne(s).`, label: "Maintenir pour enregistrer", danger: false }))) return;
    const lines = inv.lines.map((l) => ({ nom: l.nom, qualite: l.qualite, unite: "cscu", qte: Math.round(l.cscu * 100) / 100, categorie_ressource: l.categorie_ressource || null }));
    const r = await act(H.inventaire(inv.lieu, lines, inv.cat || null));
    if (r) { toast(`Inventaire enregistré : +${r.added} / ~${r.updated} / −${r.removed}`, "ok"); s.close(); }
  }
  draw();
}

// ------------------------------------------------------------------ menu, CSV
function menuSheet() {
  sheet({
    title: "Outils du stock", ico: "grid", size: "sm", cls: "menu-sheet",
    body: (el, close) => {
      el.innerHTML = `<div class="menu-grid">
        <button data-m="transfert">${icon("transfer")}<b>Transfert</b></button>
        <button data-m="inventaire">${icon("inventory")}<b>Inventaire</b></button>
        <button data-m="export">${icon("download")}<b>Exporter CSV</b></button>
        <button data-m="import">${icon("upload")}<b>Importer CSV</b></button></div><div class="sk-unit"></div>`;
      segmented(el.querySelector(".sk-unit"), [{ id: "both", label: "SCU ET cSCU" }, { id: "scu", label: "SCU" }, { id: "cscu", label: "cSCU" }], unit(), async (v) => { await setSetting("stock.unit", v); render(); });
      onTap(el, "[data-m]", async (b) => {
        const m = b.dataset.m;
        close();
        if (m === "transfert") { if (pret()) transfertSheet(); }
        else if (m === "inventaire") { if (pret()) inventaireSheet(); }
        else if (m === "export") { const r = await H.exportCsv(); if (r && r.ok) toast("Stock exporté : " + r.file.split(/[\\/]/).pop(), "ok"); else if (r && r.error) toast(r.error, "bad"); }
        else if (m === "import") importCsv();
      });
    },
  });
}
async function importCsv() {
  const f = await H.pickCsv();
  if (!f || !f.ok) return;
  if (!(await confirmHold({ title: "Importer ce CSV ?", text: `« ${f.name} » (${f.lines} ligne(s)) va REMPLACER tout le stock actuel, réservations comprises. Pense à exporter avant si besoin.`, label: "Maintenir pour remplacer" }))) return;
  const r = await act(H.importCsv(f.text));
  if (r) toast(`Import terminé : ${r.lignes} ligne(s)`, "ok");
}

// ------------------------------------------------------------------ montage
function mount(el) {
  root = el;
  el.innerHTML = `
  <div class="sk-bar"><div class="sk-tabs"></div><span class="grow"></span><div class="sk-totals"></div>
    <button class="btn ghost icon-only sk-menu" aria-label="Outils">${icon("grid")}</button>
    <button class="btn danger sk-remove">${icon("minus")}<span>RETIRER</span></button>
    <button class="btn primary sk-add">${icon("plus")}<span>AJOUTER</span></button></div>
  <div class="sp-body sk-body"></div>`;
  segmented(q(".sk-tabs"), [{ id: "ressources", label: "RESSOURCES", icon: "crate" }, { id: "lieux", label: "LIEUX", icon: "pin" }, { id: "objets", label: "OBJETS", icon: "inventory" }, { id: "sortir", label: "À SORTIR", icon: "download" }, { id: "historique", label: "HISTORIQUE", icon: "history" }], st.tab, async (v) => {
    st.tab = v; mem.set("stock.tab", v);
    if (v === "historique") st.hist = await H.historique(300);
    render();
  });
  tap(q(".sk-add"), () => pret() && lotSheet("add"));
  tap(q(".sk-remove"), () => pret() && lotSheet("remove"));
  tap(q(".sk-menu"), menuSheet);
  onTap(q(".sk-body"), ".rs-card", (b) => (b.dataset.lieu ? detailLieu(Number(b.dataset.lieu)) : detailRessource(Number(b.dataset.id))));
  onTap(q(".sk-body"), "[data-cat]", (b) => { st.cat = b.dataset.cat; render(); });
  onTap(q(".sk-body"), "[data-ht]", (b) => { st.histType = b.dataset.ht; render(); });
  H.images().then((m) => { st.imgs = m || {}; if (st.data) render(); });
  refinery.bind(q(".sk-body"));
  onTap(q(".sk-body"), "[data-rf-tool]", (b) => ({ zone: refinery.zone, read: refinery.readScreen, add: refinery.addManual })[b.dataset.rfTool]());
  const rfDraw = () => { if (st.visible && st.vue === "raffinerie" && st.data) renderRaffinerie(); };
  bus.on("refinery-tick", rfDraw); bus.on("refinery", rfDraw);
}

// ------------------------------------------------------------------ ordres vocaux (Iris)
// « ajoute 12 SCU de quantanium qualité 900 à Orison » : la fiche s'ouvre pré-remplie,
// rien n'est écrit tant que tu n'as pas validé au doigt.
const NUM_FR = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, trente: 30, cinquante: 50, cent: 100 };
const NOMBRE = "\\d{1,3}(?: \\d{3})+(?!\\d)|\\d+(?:\\.\\d+)?";
const FRANCAIS = [["aluminium", "aluminum"], ["cuivre", "copper"], ["fer", "iron"], ["or", "gold"], ["titane", "titanium"], ["tungstene", "tungsten"], ["etain", "tin"], ["acier", "steel"], ["diamants?", "diamond"],
  ["hydrogene", "hydrogen"], ["azote", "nitrogen"], ["charbon", "coal"], ["ferraille", "scrap"], ["silicium", "silicon"], ["carbone", "carbon"], ["mercure", "mercury"], ["phosphore", "phosphorus"], ["quant[ai]+niums?", "quantainium"], ["quant[ai]+niums?", "quantanium"],
  ["dechets", "waste"], ["fournitures medicales", "medical supplies"], ["materiaux de construction", "construction materials"]].map(([f, e]) => [new RegExp("(?<![a-z0-9])" + f + "(?![a-z0-9])", "g"), e]);
// Phrase dictée → { res, places, qualite, qte, unite }. Les noms reconnus sont retirés avant de chercher la quantité :
// « douze SCU à Area18 », c'est 12, pas 18. ressources, lieux : noms connus du stock.
export function lireDictee(texte, ressources, lieux) {
  const dit = (s) => norm(s).replace(/(\d),(?=\d)/g, "$1.").replace(/[,;:!?–-]/g, " ").replace(/\s+/g, " ").trim();
  let t = " " + dit(texte) + " ";
  // Dites en français, notées en anglais comme dans le jeu
  for (const [fr, en] of FRANCAIS) if (ressources.some((n) => norm(n) === en)) t = t.replace(fr, en);
  // Nom entier, ou sa première partie (« Orison » pour « Orison - Hangar 04 ») ; « Area18 » se dit aussi « area 18 »
  const key = (n) => [dit(n), dit(String(n).split(/\s[-–|]\s/)[0])].filter((k) => k.length >= 3)
    .map((k) => new RegExp("(?<![a-z0-9])" + k.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&").replace(/ |(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])/g, "\\s*") + "s?(?![a-z0-9])", "g")); // mots entiers : « environ » contient « iron »
  const found = (list) => list.filter((n) => n && key(n).some((k) => t.search(k) >= 0)).sort((a, b) => b.length - a.length);
  const res = found(ressources)[0] || "", ou = (n) => t.search(key(n).at(-1));
  // Lieux dans l'ordre où ils sont dits (transfert : de … vers …)
  const places = found(lieux).filter((n, i, a) => !a.slice(0, i).some((m) => norm(m).includes(norm(n)))).sort((a, b) => ou(a) - ou(b));
  const qm = t.match(/qualit\w*\W+(\d{1,4})/);
  let reste = qm ? t.replace(qm[0], " ") : t;
  for (const n of [res, ...places]) for (const k of n ? key(n) : []) reste = reste.replace(k, " ");
  // Le nombre dit juste avant l'unité, sinon le premier nombre isolé
  const mots = Object.keys(NUM_FR), nm = reste.match(new RegExp(`\\s(${NOMBRE}|${mots.join("|")})\\s*(c\\s?scu|centi\\S*|scu)`)) || reste.match(new RegExp(`\\s(${NOMBRE})(?=\\s)`));
  const mot = nm ? nm[1] : mots.find((k) => new RegExp(`\\s${k}\\s`).test(reste));
  return { res, places, qualite: qm ? Number(qm[1]) : undefined, qte: mot == null ? null : NUM_FR[mot] ?? Number(mot.replace(/ /g, "")), unite: nm && /\bc\s?scu\b|centi/.test(nm[2] || reste) ? "cscu" : "scu" };
}
async function voiceStock() {
  const v = window.__stockVoice;
  if (!v) return;
  window.__stockVoice = null;
  if (!st.data) await load();
  if (!pret()) return;
  const { res, places, qualite, qte, unite } = lireDictee(v.text, st.data.catalogue.map((c) => c.nom), st.data.lieux.map((l) => l.nom));
  const cat = res ? (st.data.catalogue.find((c) => c.nom === res) || {}).categorie : null;
  const lieu = places[0] || "";
  if (v.mode === "transfer") {
    const src = places.length > 1 ? places[0] : "";
    const dst = places.length > 1 ? places[1] : lieu;
    return transfertSheet({ source: src, dest: dst });
  }
  const catLieu = lieu ? (st.data.lieux.find((l) => l.nom === lieu) || {}).categorie : null;
  lotSheet(v.mode === "remove" ? "remove" : "add", { nom: res, catR: cat, lieu, catL: catLieu, qualite: qualite ?? null, qte, unite }); // une qualité pas dite reste à choisir
  if (!res) toast("Ressource pas reconnue : choisis-la dans la fiche", "warn");
}
bus.on("stock-voice", () => { if (root) voiceStock(); });

// Raffinerie : commande récupérée → fiche « Ajouter au stock » pré-remplie (minerais, quantités en cSCU,
// station). Rien n'est écrit tant que tu n'as pas validé ; la commande sort alors de la liste.
async function refineryStock() {
  const j = window.__rfStock;
  if (!j) return;
  window.__rfStock = null;
  if (!st.data) await load();
  if (!pret()) return;
  const cat = (n) => connue(n) || st.data.catalogue.find((c) => lo(c.nom).startsWith(lo(n))) || st.data.catalogue.find((c) => lo(c.nom).includes(lo(n)));
  // Station : un de tes lieux (nom complet ou code « CRU-L1 »), sinon le nom lu au terminal
  const code = (String(j.place || "").match(/\b[A-Z]{3}-L\d\b/) || [])[0];
  const lieuE = st.data.lieux.find((l) => norm(l.nom) === norm(j.place || "")) || (code ? st.data.lieux.find((l) => norm(l.nom).includes(norm(code))) : null);
  const lieu = lieuE ? lieuE.nom : j.place || "";
  const catL = (lieuE && lieuE.categorie) || "station";
  const q = (mem.get("stock.last", {}) || {}).qualite ?? 1000;
  const lines = (j.materials || []).filter((m) => m.cscu > 0).map((m) => { const c = cat(m.name); return { nom: c ? c.nom : m.name, lieu, qualite: q, unite: "cscu", qte: Math.round(m.cscu * 100) / 100, categorie_ressource: c ? c.categorie : null, categorie_lieu: catL }; });
  const one = lines.length ? {} : (() => { const c = cat(String(j.name).split(" + ")[0]); return { nom: c ? c.nom : "", catR: c ? c.categorie : null, qte: j.scu || null, unite: "scu" }; })();
  lotSheet("add", { lieu, catL, qualite: q, lines, onDone: () => { refinery.collected(j.id); toast("Commande de raffinerie rangée au stock", "ok"); }, ...one });
  toast(lines.length ? `${lines.length} minerai(s) prêts : vérifie la qualité, puis valide le lot` : "Quantités par minerai non lues : complète la fiche", lines.length ? "ok" : "warn");
}
bus.on("refinery-stock", () => { if (root) refineryStock(); });

// La recherche commune de LOGISTIQUE : ce qu'elle filtre ici, et combien de lignes elle y trouve
export const recherche = {
  // Le nom d'une de tes stations : c'est ce que tu y as qu'on cherche, pas un vêtement qui porte son nom
  lieu(t) { const n = norm(t); return n.length > 3 && !!st.data && st.data.lieux.some((l) => norm(l.nom).startsWith(n)); },
  met(t) { if (st.q === t) return; st.q = t; if (st.visible && st.data) drawAll(); },
  async compte() { if (!st.data) await load(); const d = st.data, nq = norm(st.q); return !d ? 0 : st.tab === "objets" ? OBJETS.compte() : filterRes().length + d.lieux.filter((l) => norm(l.nom).includes(nq)).length; },
};
export default {
  id: "stock",
  mount,
  show({ view = "" } = {}) { st.visible = true; const v = st.vue !== view; st.vue = view; if (st.dirty || !st.data) load(); else if (v || !q(".sk-body").firstElementChild) drawAll(); voiceStock(); },
  hide() { st.visible = false; },
  frame() {},
};
