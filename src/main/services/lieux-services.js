// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'on trouve à chaque lieu de la CARTE : freight elevators, achat, vente, plein, réparations… Relevé par les joueurs sur UEX
// (uexcorp.space, tables entières). Les bornes à véhicules des avant-postes viennent du wiki starcitizen.tools. Aucune source ne note
// où sortir un vaisseau : Helm le déduit, c'est dans les villes et les stations habitées (wiki, « Rest Stop » et « Space station »).
const { json } = require("./outils");

const UEX = "https://api.uexcorp.space/2.0/", WIKI = "https://starcitizen.tools/api.php?format=json&formatversion=2&action=query&";
// Une lettre par service : a freight elevators, b acheter, v vendre, n sortir un vaisseau, w sortir un véhicule, p plein,
// r réparations, c clinique, m boutiques, f raffinerie
const ORDRE = "abvnwprcmf";

const serre = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^[a-z]{3}-l\d /, "").replace(/ \([^)]*\)$/, "").replace(/centre/g, "center").replace(/ outpost$/, "").replace(/[^a-z0-9]+/g, "");
const systeme = (t) => String(t || "").toLowerCase().replace(/ system$/, "").trim();

// Tables d'UEX et pages du wiki → { "stanton|shubinminingfacilityscd1": "abvpr" }
function services({ terminals = [], outposts = [], space_stations = [], cities = [], poi = [], prix = [], bruts = [], sols = [] }) {
  const l = new Map(), met = (s, n, ...lettres) => { const c = serre(n); if (!s || !c) return; const k = systeme(s) + "|" + c; if (!l.has(k)) l.set(k, new Set()); for (const x of lettres) if (x) l.get(k).add(x); };
  const parId = {};
  for (const [sorte, table] of [["outpost", outposts], ["space_station", space_stations], ["city", cities], ["poi", poi]]) for (const x of table) {
    if (!x.is_available_live || x.is_decommissioned) continue;
    if (x.subtype === "Spaceport") continue; // déjà compté avec sa ville
    if (sorte === "space_station" && /grim ?hex/i.test(x.nickname)) x.name = "Grim HEX";
    parId[sorte + x.id] = x;
    met(x.star_system_name, x.name, x.has_freight_elevator && "a", x.has_refuel && "p", x.has_repair && "r", x.has_clinic && "c", x.has_shops && "m", x.has_refinery && "f", /city|station/.test(sorte) && x.has_habitation && "n");
  }
  // Le comptoir en dit plus que le lieu : l'ascenseur, ce qu'on y achète, ce qu'on y vend
  const vend = new Set(), achete = new Set(); for (const p of [...prix, ...bruts]) { if (p.price_buy > 0) vend.add(p.id_terminal); if (p.price_sell > 0) achete.add(p.id_terminal); }
  for (const t of terminals) {
    const s = ["outpost", "space_station", "city", "poi"].find((k) => t["id_" + k] > 0), x = s && parId[s + t["id_" + s]]; if (!x || !t.is_available_live) continue;
    met(x.star_system_name, x.name, t.has_freight_elevator && "a", vend.has(t.id) && "b", achete.has(t.id) && "v", t.type === "item" && "m", t.type === "refinery" && "f", t.type === "fuel" && t.is_refuel && "p", t.type === "fuel" && t.is_repair && "r");
  }
  for (const n of sols) met("stanton", n, "w"); // Platinum Bay ne tient de bornes que dans Stanton
  const r = {}; for (const [k, v] of [...l].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if (v.size) r[k] = [...ORDRE].filter((x) => v.has(x)).join("");
  return r;
}

// Le texte d'une page de lieu : la borne à véhicules y est-elle notée ?
const aBorne = (t) => { const m = /\|\s*(?:''')?Ground vehicle spawning(?:''')?\s*\n\|([^\n]*)/i.exec(t || ""); return !!m && /platinum bay/i.test(m[1]); };
async function bornes() {
  const noms = new Set(), l = [];
  for (const o of [0, 50, 100]) { const r = await json(`${WIKI}list=search&srlimit=50&srprop=&sroffset=${o}&srsearch=` + encodeURIComponent('insource:"Ground vehicle spawning"')), t = (r.query && r.query.search) || []; for (const x of t) noms.add(x.title); if (t.length < 50) break; }
  const T = [...noms]; for (let i = 0; i < T.length; i += 25) { const r = await json(`${WIKI}prop=revisions&rvprop=content&rvslots=main&titles=` + encodeURIComponent(T.slice(i, i + 25).join("|"))); for (const p of (r.query && r.query.pages) || []) { const v = p.revisions && p.revisions[0]; if (v && aBorne(v.slots.main.content)) l.push(p.title); } }
  if (l.length < 10) throw new Error("wiki : liste incomplète");
  return l;
}
const table = async (n) => { const r = await json(UEX + n, { delai: 60000 }); if (!Array.isArray(r.data)) throw new Error("UEX : réponse vide"); return r.data; };
// Toutes les sources. Le wiki muet ne bloque pas les autres : les bornes déjà connues restent (avant : la liste d'avant)
async function prends(avant = {}) {
  const [terminals, outposts, space_stations, cities, poi, prix, bruts] = await Promise.all(["terminals", "outposts", "space_stations", "cities", "poi", "commodities_prices_all", "commodities_raw_prices_all"].map(table));
  const r = services({ terminals, outposts, space_stations, cities, poi, prix, bruts, sols: await bornes().catch((e) => { console.warn("[carte] bornes à véhicules :", e.message); return null; }) || [] });
  if (Object.keys(r).length < 100) throw new Error("UEX : liste incomplète");
  if (!Object.values(r).some((v) => v.includes("w"))) for (const [k, v] of Object.entries(avant)) if (v.includes("w")) r[k] = [...ORDRE].filter((x) => (r[k] || "").includes(x) || x === "w").join("");
  return r;
}
// Les services d'un lieu de la carte. Un nom presque pareil (« Deakins Research » et « Deakins Research Outpost ») compte aussi
function de(l, s, n) {
  const c = serre(n), k = systeme(s) + "|"; if (!c) return ""; if (l[k + c]) return l[k + c];
  if (c.length < 9) return ""; const p = Object.keys(l).filter((x) => x.startsWith(k) && x.length > k.length + 8 && (x.slice(k.length).startsWith(c) || c.startsWith(x.slice(k.length)))); return p.length === 1 ? l[p[0]] : "";
}

module.exports = { services, prends, de, serre, aBorne, ORDRE };
