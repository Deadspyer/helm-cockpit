// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Travaux de raffinerie : le jeu ne les transmet pas à l'API. On les note à la main, ou on les lit
// sur l'écran du terminal de raffinerie (capture locale + OCR de Windows, rien ne quitte le PC).
// Gardés dans la base de Helm (table refinery_jobs) ; une alerte (voix + notification) prévient quand un
// travail est prêt.
import { mem, bus, esc, fmt, ecart, WEB } from "./util.js";
import { icon } from "./icons.js";
import { store } from "./store.js";
import { toast, keyboard, numpad, confirmHold, sheet } from "./ui.js";
import { onTap } from "./touch.js";
import { lieuDe } from "../data/decks.js";
import { ORES as MINERAIS } from "../data/minerais.js";

const H = window.helm;
// Liste en mémoire, recopiée dans la table refinery_jobs (seules les commandes modifiées sont réécrites)
let LIST = [];
const written = new Map(); // id → dernière version écrite
let rate = 0; // heure de la dernière écriture refusée par la base : nouvel essai 30 s après
const ecrire = (p, encore) => p.then((r) => { if (r && r.ok === false) throw new Error(r.msg || r.error || "écriture refusée"); }).catch((e) => { encore(); rate = Date.now(); console.warn("[raffinerie]", e.message); });
const toRow = (j) => ({ id: j.id, name: j.name, place: j.place || null, work_order: j.order || null, yield_scu: j.scu ?? null, method: j.method || null, end_at: j.end, alert: j.alert !== false, said: !!j.said, src: j.src || null, created_at: j.created || Date.now(), materials: j.materials || [] });
const fromRow = (r) => ({ id: r.id, name: r.name, place: r.place || "", order: r.work_order || "", scu: r.yield_scu, method: r.method || "", end: r.end_at, alert: r.alert !== false, said: !!r.said, src: r.src || "", created: r.created_at, materials: Array.isArray(r.materials) ? r.materials : [] });
export const jobs = () => LIST;
function save(list) {
  LIST = list;
  const ids = new Set(list.map((j) => j.id));
  for (const id of [...written.keys()]) if (!ids.has(id)) { written.delete(id); ecrire(H.refinery.del(id), () => written.set(id, "")); }
  for (const j of list) {
    const row = toRow(j), key = JSON.stringify(row);
    if (written.get(j.id) === key) continue;
    written.set(j.id, key);
    ecrire(H.refinery.put(row), () => { if (written.get(j.id) === key) written.set(j.id, ""); });
  }
  bus.emit("refinery", list);
}
// Chargement depuis la base ; reprise des anciens travaux gardés dans la mémoire de l'écran
async function load() {
  try {
    const rows = (await H.refinery.all()) || [];
    LIST = rows.map(fromRow);
    written.clear();
    for (const j of LIST) written.set(j.id, JSON.stringify(toRow(j)));
    const old = mem.get("refinery.jobs", null);
    if (Array.isArray(old) && old.length) {
      const have = new Set(LIST.map((j) => j.id));
      save([...LIST, ...old.filter((j) => j && j.id && !have.has(j.id)).map((j) => ({ ...j, created: j.created || Date.now() }))]);
      mem.set("refinery.jobs", null);
    }
    bus.emit("refinery", LIST);
  } catch (e) { console.warn("[raffinerie] base indisponible", e.message); LIST = mem.get("refinery.jobs", []) || []; }
}
const here = () => lieuDe(store.frame);

// Liste HTML (boutons : data-rf-del, data-rf-bell)
export function listHtml() {
  const now = Date.now();
  const list = jobs().sort((a, b) => a.end - b.end);
  if (!list.length) return `<li class="none">Aucun travail en cours. Note-le à la main ou lis l'écran du terminal.</li>`;
  return list.map((j) => {
    const left = (j.end - now) / 1000;
    const sub = [j.order ? "n°" + j.order : "", j.scu ? String(j.scu).replace(".", ",") + " SCU" : "", j.place || ""].filter(Boolean).join(" · ");
    return `<li class="${left <= 0 ? "done" : ""}"><span class="rf-n">${esc(j.name)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>
      <b class="num">${left > 0 ? fmt.hms(left) : "PRÊT"}</b>
      ${left <= 0 ? `<button class="rf-stock" data-rf-stock="${j.id}" aria-label="Mettre au stock">${icon("upload")}<span>AU STOCK</span></button>` : ""}
      <button class="rf-bell${j.alert === false ? " off" : ""}" data-rf-bell="${j.id}" aria-label="Alerte">${icon(j.alert === false ? "hush" : "bubble")}</button>
      <button class="rf-del" data-rf-del="${j.id}" aria-label="Supprimer">${icon("close")}</button></li>`;
  }).join("");
}
// Branche les boutons d'une liste
export function bind(el) {
  onTap(el, "[data-rf-del]", (b) => remove(b.dataset.rfDel));
  // Commande récupérée : fiche de stock pré-remplie (minerais, quantités, station), validée au doigt
  onTap(el, "[data-rf-stock]", (b) => { const j = jobs().find((x) => x.id === b.dataset.rfStock); if (!j) return; window.__rfStock = j; bus.emit("go", { id: "stock", manual: true }); bus.emit("refinery-stock"); });
  onTap(el, "[data-rf-bell]", (b) => { const l = jobs(), j = l.find((x) => x.id === b.dataset.rfBell); if (!j) return; j.alert = j.alert === false; save(l); toast(j.alert ? "Alerte activée" : "Alerte coupée", "ok"); });
}

export async function addManual() {
  const name = await keyboard({ title: "Travail de raffinerie", placeholder: "Ex. : Quantainium, CRU-L1", max: 40, ico: "refuel" });
  if (!name) return;
  const h = await numpad({ title: "Temps restant : heures", value: "", max: 999, unit: "h", ico: "refuel" });
  if (h == null) return;
  const m = await numpad({ title: "Temps restant : minutes", value: "", max: 59, unit: "min", ico: "refuel" });
  if (m == null) return;
  add({ name: String(name).trim(), secs: h.value * 3600 + m.value * 60, src: "main" });
}
// Ajout, ou mise à jour d'une commande déjà suivie (même station et même numéro, ou même minerai)
function add({ name, secs, src, place, order, scu, done, materials }) {
  const l = jobs(), at = place || here(), end = Date.now() + (done ? 0 : secs) * 1000;
  const same = l.find((j) => (j.place || "") === at && ((order && j.order === order) || (!order && j.name === name && Math.abs(j.end - end) < 30 * 60e3)));
  if (same) { Object.assign(same, { name, end, scu: scu ?? same.scu, materials: materials && materials.length ? materials : same.materials || [], said: done ? same.said : false }); save(l); return "maj"; }
  l.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, place: at, order: order || "", scu: scu ?? null, end, alert: true, said: !!done, src, created: Date.now(), materials: materials || [] });
  save(l);
  return "new";
}
// Après l'entrée en stock : la commande sort de la liste (sans demander, elle est récupérée)
export function collected(id) { save(jobs().filter((x) => x.id !== id)); }
export async function remove(id) {
  const j = jobs().find((x) => x.id === id);
  if (!j) return;
  if (j.end > Date.now() && !(await confirmHold({ title: "Supprimer ce travail", text: j.name }))) return;
  save(jobs().filter((x) => x.id !== id));
}

// « 74h 23m », « 74h23m », « 1d 4h 12m », « 01:23:45 », « 45 min », « 2 j 3 h » → secondes (l'OCR lit parfois « rn » pour « m »)
export function parseDuration(s) {
  const t = String(s).replace(/rn\b/g, "m");
  let m;
  if ((m = t.match(/\b(\d{1,3}):(\d{2}):(\d{2})\b/))) return +m[1] * 3600 + +m[2] * 60 + +m[3];
  const re = /(\d+)\s*(j|d|h|min|m|s)(?![a-z])/gi;
  let secs = 0, n = 0;
  while ((m = re.exec(t))) { secs += +m[1] * { j: 86400, d: 86400, h: 3600, min: 60, m: 60, s: 1 }[m[2].toLowerCase()]; n++; }
  return n ? secs : null;
}

// Minerais et stations connus : l'OCR confond O/D/0 et I/L/1, on compare des formes simplifiées
const ORES = ["Agricium", "Aluminum", "Aphorite", "Aslarite", "Beryl", "Bexalite", "Borase", "Copper", "Corundum", "Diamond", "Dolivine", "Gold", "Hadanite", "Hephaestanite", "Iron", "Janalite", "Laranite", "Lindinium", "Ouratite", "Quantainium", "Quartz", "Riccite", "Savrilium", "Silicon", "Stileron", "Taranite", "Tin", "Titanium", "Torite", "Tungsten"];
const STATIONS = { "ARC-L1": "ARC-L1 Wide Forest Station", "ARC-L2": "ARC-L2 Lively Pathway Station", "ARC-L4": "ARC-L4 Faint Glen Station", "CRU-L1": "CRU-L1 Ambitious Dream Station", "HUR-L1": "HUR-L1 Green Glade Station", "HUR-L2": "HUR-L2 Faithful Dream Station", "MIC-L1": "MIC-L1 Shallow Frontier Station", "MIC-L2": "MIC-L2 Long Forest Station", "MIC-L5": "MIC-L5 Modern Icarus Station" };
const shape = (s) => String(s).toUpperCase().replace(/[D0]/g, "O").replace(/[1|L]/g, "I").replace(/[^A-Z]/g, "");
let formes = { n: 0, l: [] }; // la liste d'ici, et les minerais arrivés depuis avec les données en ligne
const oreShapes = () => { if (formes.n !== MINERAIS.length) formes = { n: MINERAIS.length, l: [...new Set([...ORES, ...MINERAIS.filter((o) => o.tier).map((o) => (o.id === "Ice" ? "" : o.id)).filter(Boolean)])].map((o) => [shape(o), o]) }; return formes.l; };
function oresIn(text) {
  const out = [];
  for (const w of String(text).split(/[^A-Za-z0-9|]+/)) {
    const s = shape(w);
    if (s.length < 3) continue;
    const hit = oreShapes().find(([k]) => k === s || (k.length >= 6 && Math.abs(k.length - s.length) < 2 && ecart(k, s) <= 1));
    if (hit && !out.includes(hit[1])) out.push(hit[1]);
  }
  return out;
}
function stationIn(text) {
  const m = String(text).toUpperCase().match(/\b(ARC|CRU|HUR|MIC)\s*-?\s*L\s*([1-5IL|])/);
  if (m) { const code = `${m[1]}-L${/[IL|]/.test(m[2]) ? "1" : m[2]}`; return STATIONS[code] || code; }
  return /STATION/i.test(text) ? String(text).replace(/\s+/g, " ").trim() : "";
}
const secs0 = (its) => { for (const b of its) { const s = parseDuration(b.t); if (s != null && !/%/.test(b.t)) return s; } return null; };
// Lignes de minerai d'une commande : « BEXALITE 147 119 28 » (nombres sur la même ligne, à droite du nom).
// Quantités en cSCU. On garde la colonne dont la somme colle au rendement total affiché.
function materialsOf(its, totalScu) {
  const rows = [];
  for (const b of its) {
    const ores = oresIn(b.t);
    if (ores.length !== 1) continue;
    const nums = [];
    (b.t.match(/\d+(?:[.,]\d+)?/g) || []).forEach((n, i) => nums.push({ x: b.x + b.w + i, n }));
    const cy = b.y + b.h / 2;
    for (const o of its) {
      if (o === b || o.x <= b.x || !/^[\d\s.,]+$/.test(o.t) || Math.abs(o.y + o.h / 2 - cy) > Math.max(b.h, o.h) * 0.6) continue;
      (o.t.match(/\d+(?:[.,]\d+)?/g) || []).forEach((n, i) => nums.push({ x: o.x + i, n }));
    }
    const vals = nums.sort((a, c) => a.x - c.x).map((v) => Number(v.n.replace(",", "."))).filter((v) => v > 0);
    if (vals.length) rows.push({ name: ores[0], vals });
  }
  if (!rows.length) return [];
  const sum = (last) => rows.reduce((a, r) => a + (last ? r.vals[r.vals.length - 1] : r.vals[0]), 0);
  const tc = totalScu ? totalScu * 100 : 0;
  const last = !tc || Math.abs(sum(true) - tc) <= Math.abs(sum(false) - tc);
  return rows.map((r) => ({ name: r.name, cscu: last ? r.vals[r.vals.length - 1] : r.vals[0] }));
}
const HEAD = /^(COMPLETE[DO0]?|PROCESS\w*|EN COURS|TERMIN\w*)$/i;
const DONE = /COMPLET|TERMIN/i;

// Lecture de l'écran du terminal : chaque colonne est une commande (en-tête COMPLETED ou PROCESSING,
// minerais, rendement en cSCU, TIME REMAINING). boxes = lignes avec leur position ; sans positions,
// lecture ligne par ligne.
export function parseScreen(lines, boxes = null) {
  const items = (boxes && boxes.length ? boxes : (lines || []).map((t, i) => ({ x: 0, y: i * 10, w: 1, h: 1, t }))).map((b) => ({ ...b, t: String(b.t).trim(), cx: b.x + b.w / 2 })).filter((b) => b.t);
  let place = "";
  for (const b of items) { const s = stationIn(b.t); if (s) { place = s; break; } }
  const heads = items.filter((b) => HEAD.test(b.t.replace(/\s+/g, " "))).sort((a, b) => a.x - b.x);
  let cols;
  if (heads.length && !(boxes && boxes.length)) {
    // Sans positions : une nouvelle commande commence à chaque en-tête
    cols = [];
    for (const b of items) { if (heads.includes(b)) cols.push({ head: b, done: DONE.test(b.t), items: [] }); else if (cols.length) cols[cols.length - 1].items.push(b); }
  } else if (heads.length) {
    // En-têtes alignés à droite de leur colonne : une ligne appartient à la première colonne dont le bord droit la dépasse
    const rights = heads.map((h) => h.x + h.w);
    const width = heads.length > 1 ? (rights[rights.length - 1] - rights[0]) / (heads.length - 1) : Math.max(heads[0].w * 2.5, 200);
    const top = Math.min(...heads.map((h) => h.y)) - 5;
    cols = heads.map((h) => ({ head: h, done: DONE.test(h.t), items: [] }));
    for (const b of items) {
      if (heads.includes(b) || b.y < top) continue;
      const i = rights.findIndex((r) => b.cx <= r + 10);
      if (i < 0 || b.cx < rights[i] - width - 10) continue; // hors des colonnes (profil de la station, notes autour)
      cols[i].items.push(b);
    }
  } else cols = [{ head: null, done: false, items }];
  const out = [];
  for (const c of cols) {
    const its = c.items.sort((a, b) => a.y - b.y);
    const text = its.map((b) => b.t).join("  ");
    const done = c.head ? c.done : /WORK\s*\S{3,6}\s*COMPLET/i.test(text) && secs0(its) == null;
    let secs = null;
    for (const b of its) { const s = parseDuration(b.t); if (s != null && !/%/.test(b.t)) { secs = s; } }
    const orderM = text.match(/WORK\s*[O0D][RA]?[DO0]ER\s*#?\s*(\d{1,4})\b/i);
    // Rendement : le plus gros nombre affiché (police plus grande), ou celui qui suit « YIELD »
    let scu = null;
    const nums = its.filter((b) => /^\d{2,6}(?:[.,]\d{1,2})?(?:\s*c?SCU)?$/i.test(b.t) && !/^0\d$/.test(b.t));
    const yi = its.findIndex((b) => /YIELD|RENDEMENT/i.test(b.t));
    const yb = (yi >= 0 && nums.find((b) => its.indexOf(b) > yi && its.indexOf(b) <= yi + 2)) || nums.sort((a, b) => b.h - a.h)[0];
    if (yb) { const v = Number(yb.t.replace(/[^\d.,]/g, "").replace(",", ".")); if (v > 0) scu = /\bSCU\b/i.test(yb.t) && !/cSCU/i.test(yb.t) ? v : v / 100; }
    if (!done && secs == null) continue;
    const ores = oresIn(text);
    const materials = materialsOf(its, scu);
    const order = orderM ? orderM[1] : "";
    const name = ores.length ? ores.slice(0, 3).join(" + ") : order ? `Commande ${order}` : done ? "Commande terminée" : "Raffinage";
    out.push({ name, secs: done ? 0 : secs, done, order, scu: scu != null ? Math.round(scu * 100) / 100 : null, place, materials });
  }
  return out;
}

// Lecture de l'écran du terminal (zone tracée une fois au doigt)
export async function readScreen() {
  const r = await H.scan.readText("refinery").catch((e) => ({ error: e.message }));
  if (r && r.error === "nozone") { toast("Trace d'abord la zone des commandes du terminal", "warn"); return zone(); }
  if (!r || r.error) return toast("Lecture impossible : " + ((r && r.error) || "?"), "warn");
  const found = parseScreen(r.lines || [], r.boxes);
  if (!found.length) return toast("Aucune commande lue dans la zone (texte : « " + String(r.text || "").slice(0, 60) + " »)", "warn");
  const pick = new Set(found.map((x, i) => (x.done ? -1 : i)).filter((i) => i >= 0)); // commandes terminées : à cocher soi-même
  const line = (x) => `${esc(x.name)}${x.scu ? ` · ${String(x.scu).replace(".", ",")} SCU` : ""}${x.place ? `<small>${esc(x.place)}</small>` : ""}`;
  sheet({
    title: "Commandes lues au terminal", ico: "refuel", size: "md",
    body: (el) => {
      const draw = () => { el.innerHTML = `<p class="note">Touche pour garder ou écarter, puis AJOUTER. Une commande déjà suivie est mise à jour.</p><ul class="rf-pick">${found.map((x, i) => `<li><button class="${pick.has(i) ? "on" : ""}" data-i="${i}">${icon(pick.has(i) ? "check" : "close")}<span>${line(x)}</span><b class="num">${x.done ? "PRÊT" : fmt.hms(x.secs)}</b></button></li>`).join("")}</ul>`; };
      draw();
      onTap(el, "[data-i]", (b) => { const i = +b.dataset.i; if (pick.has(i)) pick.delete(i); else pick.add(i); draw(); });
    },
    actions: [{ label: "Ajouter", icon: "plus", kind: "primary", onTap: (close) => {
      let n = 0, u = 0;
      for (const i of pick) (add({ ...found[i], place: found[i].place || here(), src: "ocr" }) === "maj" ? u++ : n++);
      close(true);
      toast([n ? `${n} commande(s) ajoutée(s)` : "", u ? `${u} mise(s) à jour` : ""].filter(Boolean).join(", ") || "Rien d'ajouté", "ok");
    } }],
  });
}
export const zone = () => import("./zone.js").then((m) => m.zoneCal({ kind: "refinery" }));

// Alerte quand un travail est prêt (une seule fois)
let started = false;
export function startWatch() {
  if (started) return;
  started = true;
  load();
  let t = 0;
  H.refinery.onAutre(() => { clearTimeout(t); t = setTimeout(load, 300); }); // changé sur un autre écran
  setInterval(() => {
    if (WEB) return bus.emit("refinery-tick"); // l'alerte part du PC, une seule fois
    const l = jobs();
    let ch = false;
    for (const j of l) {
      if (j.said || j.end > Date.now()) continue;
      j.said = true; ch = true;
      if (j.alert === false) continue;
      bus.emit("fuel-alert", `Ton travail de raffinerie ${j.name} est prêt.`);
      bus.emit("notify", { txt: "Raffinerie : " + j.name + " est prêt" + (j.place ? " (" + j.place + ")" : ""), lv: "ok", ico: "refuel" });
    }
    if (ch || (rate && Date.now() - rate > 30e3)) { rate = 0; save(l); }
    bus.emit("refinery-tick");
  }, 1000);
}
