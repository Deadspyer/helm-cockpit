// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// « Iris, où acheter… ? », « où vendre… ? » : boutiques, comptoirs et prix relevés par les joueurs, depuis l'API publique
// et documentée d'UEX (uexcorp.space, libre d'usage). Helm télécharge les tables entières, une fois par jour au plus et
// seulement si tu t'en sers, puis cherche sur ce PC : ni ta question ni ta position ne partent.
// Il en tire aussi le trajet le plus court pour ta liste de courses (trajet) : les distances entre les lieux viennent d'UEX.
// Un objet a deux listes : o (où l'acheter) et v (où le vendre). Rubrique RES : les ressources, au prix du SCU.
const fs = require("fs");
const path = require("path");
const { json } = require("./outils");

const API = "https://api.uexcorp.space/2.0/";
const JOUR = 24 * 3600e3;
const RES = -1; // rubrique des ressources (UEX les range à part des objets)
const FORMAT = 5; // du fichier gardé : un ancien, sans les quantités des comptoirs, est repris en ligne avant de servir

// Une table d'UEX (une coupure en pleine réponse est une erreur, pas une attente sans fin)
async function table(route) {
  const r = await json(API + route).catch((e) => { const c = /^HTTP (\d+)/.exec(e.message); throw new Error(c ? `UEX returned ${c[1]}` : e.message === "timed out" ? "UEX isn't responding" : e.message); });
  if (!Array.isArray(r.data)) throw new Error("empty response");
  return r.data;
}

// ------------------------------------------------------------------ mots
const CHIFFRES = { zero: "0", un: "1", une: "1", deux: "2", trois: "3", quatre: "4", cinq: "5", six: "6", sept: "7", huit: "8", neuf: "9", dix: "10", onze: "11", douze: "12", treize: "13", quatorze: "14", quinze: "15" };
const ROMAINS = { i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10", xi: "11", xii: "12", xv: "15" };
const plat = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/quantanium/g, "quantainium").replace(/[’']/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
// Mots d'un nom d'objet : « Torrent III Module » → torrent, 3, module. Un chiffre romain compte seulement après un mot.
const motsNom = (n) => plat(n).split(" ").filter(Boolean).map((m, i) => (i && ROMAINS[m] ? ROMAINS[m] : m));
// Mots d'une demande dite ou écrite : « torrent trois », « torrent 3 », « torrent III ». « Un » est un article,
// sauf en dernier, juste après un nom (« Helix un »).
const motsDits = (t) => plat(t).split(" ").filter(Boolean).map((m, i, l) => (!i || VIDES.has(l[i - 1]) || (/^une?$/.test(m) && i < l.length - 1) ? m : CHIFFRES[m] || ROMAINS[m] || m));
// Mots français courants des noms anglais
const TRAD = { noir: "black", noire: "black", blanc: "white", blanche: "white", rouge: "red", bleu: "blue", bleue: "blue", vert: "green", verte: "green", jaune: "yellow", gris: "grey", grise: "grey", orange: "orange", violet: "purple", rose: "pink", dore: "gold", or: "gold", argent: "silver", eau: "water", casque: "helmet", batterie: "battery", fusil: "rifle", pistolet: "pistol", couteau: "knife", grenade: "grenade", tasse: "mug",
  fer: "iron", acier: "steel", cuivre: "copper", etain: "tin", titane: "titanium", tungstene: "tungsten", diamant: "diamond", diamants: "diamond", mercure: "mercury", azote: "nitrogen", hydrogene: "hydrogen", iode: "iodine", chlore: "chlorine", fluor: "fluorine", silicium: "silicon", carbone: "carbon", charbon: "coal", dechets: "waste", ferraille: "scrap", glace: "ice", brut: "raw|ore", brute: "raw|ore", minerai: "raw|ore", munitions: "ammunition" };
const colle = (l) => l.join("");
// Ressemblance de deux mots (paires de lettres communes, 0 à 1) : Whisper écrit les noms anglais comme il peut
function pareil(a, b) {
  if (a === b) return 1;
  if (/^\d+$/.test(a) || /^\d+$/.test(b) || a.length < 3 || b.length < 3) return 0;
  const p = (s) => { const x = ` ${s} `, r = []; for (let i = 0; i < x.length - 1; i++) r.push(x.slice(i, i + 2)); return r; };
  const x = p(a), y = p(b), n = x.length + y.length;
  let c = 0;
  for (const q of x) { const i = y.indexOf(q); if (i >= 0) { c++; y.splice(i, 1); } }
  return (2 * c) / n;
}
// Sorte d'objet dite en français → rubriques d'UEX. L'ordre compte : le plus précis d'abord.
const SORTES = [
  [/\bmodules? (de |pour )?(le )?(minage|minier|laser)\b/, [30], "mining module"], [/\b(lasers?|tetes?) (de |a )?(minage|miner)\b/, [29], "mining laser"],
  [/\b(moteurs?|drive|propulseurs?) (quantique|quantum|qt)\b|\bquantum drives?\b/, [22], "quantum drive"], [/\bmodules? de saut\b|\bjump modules?\b/, [86], "jump module"],
  [/\b(boucliers?|shields?)\b/, [23], "bouclier"], [/\b(refroidisseurs?|coolers?)\b/, [19], "refroidisseur"], [/\b(generateurs?|centrales?|power ?plants?)\b/, [21], "power plant"], [/\bradars?\b/, [83], "radar"],
  [/\blance[- ]missiles?\b|\bracks?\b/, [33], "lance-missiles"], [/\bmissiles?\b/, [34], "missile"], [/\btorpilles?\b/, [34, 80], "torpille"], [/\btourelles?\b/, [35], "tourelle"], [/\bbombes?\b/, [70, 90], "bombe"],
  [/\b(canons?|repeaters?|repeteurs?|gatlings?)\b/, [32], ""], [/\b(rayons? tracteurs?|tractor beams?)\b/, [67], "tractor beam"], [/\b(recuperation|salvage|raclage)\b/, [31, 110], "salvage beam"],
  [/\bcasques?\b/, [3], "casque"], [/\bsacs?( a dos)?\b/, [2], "backpack"], [/\b(armures?|plastrons?|torses?)\b/, [5, 1, 4, 3, 7], "armure"], [/\bsous[- ](combinaisons?|vetements?)\b|\bundersuits?\b/, [24], "sous-combinaison"],
  [/\b(fusils?|pistolets?|snipers?|mitraillettes?|armes?)\b/, [18, 32], "arme"], [/\b(chargeurs?|viseurs?|lunettes?|silencieux)\b/, [17], "weapon attachment"], [/\bmobi ?glas\b/, [73], "mobiGlas"],
  [/\b(vestes?|manteaux?|blousons?)\b/, [11], "veste"], [/\bpantalons?\b/, [13], "pantalon"], [/\b(chaussures?|bottes?)\b/, [8], "chaussures"], [/\b(chapeaux?|casquettes?|bonnets?)\b/, [10], "chapeau"], [/\bgants?\b/, [9], "gants"],
  [/\b(boissons?|boire)\b/, [62], "boisson"], [/\b(nourriture|manger|repas)\b/, [63], "repas"], [/\bvaisseaux?\b|\bvehicules?\b/, [0], "vaisseau"],
];
// Mots de la demande qui ne servent pas à reconnaître l'objet
const VIDES = new Set("un une le la les l d du de des au aux a en et ou pour mon ma mes ton ta tes ce cet cette ces quel quelle quels est sont c s qu que qui il elle on je tu me moi se y peut peux on voudrais veux veut aimerais j ai besoin cherche chercher trouver trouve acheter achete achetes acheterais vendre vend vends vendu vente revendre revend revends combien coute coutent prix meilleur moins cher pas chere plus proche pres ici boutique magasin s il te plait stp iris dis donne endroit savoir sais est ce ou modele nomme appele appelle credits auec module modules nouveau nouvelle bien alors donc euh the an some of to for at my your his her these which what where who how is are am i you we it can could would want need looking find buy bought sell sold much many does do cost price prices best cheapest cheap expensive nearest closest here shop store please tell me give place know or called named credits with new get got".split(" "));

class Prix {
  constructor(userData) { this.fichier = path.join(userData, "prix", "uex.json"); this.d = null; this.job = null; this.erreur = ""; }
  charge() { if (!this.d) { try { this.d = JSON.parse(fs.readFileSync(this.fichier, "utf8")); this.prepare(); } catch { this.d = null; } } return this.d; }
  status() { this.charge(); return { at: this.d ? this.d.at : 0, objets: this.d ? this.d.objets.length : 0, boutiques: this.d ? Object.keys(this.d.lieux).length : 0, encours: !!this.job, erreur: this.erreur }; }
  prepare() { for (const o of this.d.objets) { o.m = motsNom(o.n).filter((m) => m !== "module"); o.t = colle(o.m); } }

  // Tables fraîches de moins d'un jour, sinon téléchargées ; sans réseau, les anciennes servent encore
  async pretes(force = false) {
    this.charge();
    if (this.d && this.d.f === FORMAT && !force && Date.now() - this.d.at < JOUR) return true;
    if (!this.job) this.job = this.telecharge().then(() => { this.erreur = ""; }).catch((e) => { this.erreur = e.message; console.warn("[prix]", e.message); }).finally(() => { this.job = null; });
    // Des prix de la veille valent mieux qu'une attente : ils servent pendant le téléchargement
    if (!this.d || this.d.f !== FORMAT || force) await this.job;
    return !!this.d;
  }
  async telecharge() {
    const rien = () => [], [P, T, V, W, C, D, B, E, Y, R] = await Promise.all([table("items_prices_all"), table("terminals?type=item"), table("vehicles_purchases_prices_all").catch(() => []), table("terminals?type=vehicle_buy").catch(() => []),
      table("commodities_prices_all"), table("terminals?type=commodity"), table("commodities_raw_prices_all").catch(rien), table("terminals?type=commodity_raw").catch(rien), table("star_systems").catch(rien), table("commodities").catch(rien)]);
    const interdites = new Set(R.filter((c) => c.is_illegal).map((c) => c.id));
    // Distances entre les lieux (en Gm), système par système. Sans elles, le trajet se contente de « même planète, même système »
    const km = (await Promise.all(Y.filter((y) => y.is_available_live || y.is_available).map((y) => table("orbits_distances?id_star_system=" + y.id).catch(rien)))).flat(), dist = {}, orbites = {}, codes = {};
    for (const k of km) {
      const [a, b] = [k.id_orbit_origin, k.id_orbit_destination], g = Number(k.distance);
      orbites[a] = [String(k.orbit_origin_name || ""), String(k.star_system_origin_name || "")]; orbites[b] = [String(k.orbit_destination_name || ""), String(k.star_system_destination_name || "")];
      if (g > 0) dist[a < b ? `${a}-${b}` : `${b}-${a}`] = g;
    }
    for (const p of P) if (p.item_uuid) codes[String(p.item_uuid).toLowerCase()] = String(p.item_name || "").trim();
    const lieux = {}, objets = new Map(), net = (s) => String(s || "").trim();
    for (const t of [...T, ...W, ...D, ...E]) if (t.is_available !== 0) lieux[t.id] = { b: net(t.name).replace(/^(.*?) - .*$/, "$1"), l: net(t.displayname) || net(t.city_name || t.space_station_name || t.outpost_name), s: net(t.star_system_name), p: net(t.planet_name), f: [t.city_name, t.space_station_name, t.outpost_name].filter(Boolean).length, a: [t.city_name, t.space_station_name, t.outpost_name, t.moon_name, t.orbit_name].map(net).filter(Boolean), r: !!t.is_refinery, or: t.id_orbit || 0, m: !!t.is_food, c: t.max_container_size || 0, g: t.id_city > 0 ? 2 : t.id_outpost > 0 ? 1 : 0 };
    const met = (cle, n, c, p) => {
      if (!(p.price_buy > 0 || p.price_sell > 0) || !lieux[p.id_terminal]) return;
      let o = objets.get(cle);
      if (!o) objets.set(cle, (o = { n: net(n), c, o: [], v: [] }));
      const at = p.date_modified || p.date_added || 0;
      // Pour les ressources seulement : le stock du comptoir, de 1 (vide) à 7 (plein), puis ses SCU à vendre, ou ceux qu'il demande
      if (p.price_buy > 0) o.o.push([p.id_terminal, Math.round(p.price_buy), at, p.status_buy || 0, p.scu_buy || 0]);
      if (p.price_sell > 0) o.v.push([p.id_terminal, Math.round(p.price_sell), at, p.status_sell || 0, p.scu_sell || 0]);
    };
    for (const p of P) met("i" + p.id_item, p.item_name, p.id_category, p);
    for (const p of V) met("v" + p.id_vehicle, p.vehicle_name, 0, p);
    for (const p of [...C, ...B]) { met("r" + p.id_commodity, p.commodity_name, RES, p); const o = interdites.has(p.id_commodity) && objets.get("r" + p.id_commodity); if (o) o.x = 1; }
    if (objets.size < 500) throw new Error("incomplete table");
    const d = { f: FORMAT, at: Date.now(), lieux, objets: [...objets.values()], dist, orbites, codes };
    fs.mkdirSync(path.dirname(this.fichier), { recursive: true });
    fs.writeFileSync(this.fichier + ".tmp", JSON.stringify(d)); fs.renameSync(this.fichier + ".tmp", this.fichier);
    this.d = d; this.prepare();
  }

  // ---------------------------------------------------------------- recherche
  // demande : ce qui a été dit ou écrit. ici : noms des lieux où tu es (système, planète, station), pour le plus près.
  // vente : vrai pour « où vendre ». Rien trouvé dans ce sens, mais dans l'autre : autre = le nom de l'objet.
  cherche(demande, ici = [], vente = false) {
    if (!this.charge()) return { ok: false };
    const { sorte, reste, trouves } = this.lit(demande, vente);
    // Le bon objet n'existe que dans l'autre sens (le Quantainium se vend mais ne s'achète pas) : le dire, plutôt que
    // de proposer un nom qui lui ressemble
    const rang = this.rang(ici), mieux = trouves.length ? trouves[0].s : 0, a = reste.length && mieux < 0.95 ? this.objets(reste, null, reste, !vente)[0] : null, ailleurs = a && a.s > mieux + 0.1 ? a : null;
    if (ailleurs) trouves.length = 0;
    return { ok: true, at: this.d.at, vente: !!vente, sorte: sorte ? sorte[2] : "", mots: reste, autre: ailleurs ? ailleurs.o.n : "", objets: trouves.slice(0, 12).map((x) => this.fiche(x.o, x.s, rang, vente)) };
  }
  // La sorte d'objet et les mots qui comptent dans la demande, puis les objets qui y répondent
  lit(demande, vente) {
    const brut = plat(demande), sorte = SORTES.find(([re]) => re.test(brut)), utiles = (t) => motsDits(t).filter((m) => !VIDES.has(m)), reste = utiles(sorte ? brut.replace(sorte[0], " ") : brut);
    return { sorte, reste, trouves: this.objets(reste.length ? reste : null, sorte ? sorte[1] : null, utiles(brut), vente) };
  }
  // La recherche de LOGISTIQUE : les deux sens d'un coup → objets : [{ nom, cat, score, a : où l'acheter, v : où le vendre (ou null) }]
  partout(demande, ici = []) {
    if (!this.charge()) return { ok: false };
    const rang = this.rang(ici), sens = (o, s, vente) => ((vente ? o.v || [] : o.o).length ? this.fiche(o, s, rang, vente) : null);
    return { ok: true, at: this.d.at, objets: this.lit(demande, null).trouves.slice(0, 20).map(({ o, s }) => ({ nom: o.n, cat: o.c, score: Math.round(s * 100) / 100, a: sens(o, s, false), v: sens(o, s, true) })) };
  }
  // Les noms à proposer pendant la saisie : tout ce qui s'achète, ou tout ce qui se vend. Les ressources d'abord.
  noms(vente = false) {
    if (!this.charge()) return [];
    const l = this.d.objets.filter((o) => (vente ? o.v || [] : o.o).length), tri = (a, b) => a.localeCompare(b, "en");
    return [...new Set([...l.filter((o) => o.c === RES).map((o) => o.n).sort(tri), ...l.filter((o) => o.c !== RES).map((o) => o.n).sort(tri)])];
  }
  // vente : vrai, faux, ou null pour les deux sens
  objets(mots, cats, tous, vente = false) {
    const L = this.d.objets.filter((o) => (vente !== false && (o.v || []).length) || (!vente && o.o.length)), dans = (o) => !cats || cats.includes(o.c);
    if (!mots) return cats ? L.filter(dans).map((o) => ({ o, s: 0.5 })).sort((a, b) => a.o.o.length < b.o.o.length ? 1 : -1) : [];
    const note = (o, l) => {
      if (!l.length) return 0;
      const nums = l.filter((m) => /^\d+$/.test(m)), lettres = l.filter((m) => !/^\d+$/.test(m)), numsO = o.m.filter((m) => /^\d+$/.test(m));
      // Chaque mot dit cherche le mot du nom qui lui ressemble le plus ; les mots collés aussi (« omni sky »)
      let s = 0;
      for (const m of lettres) { let b = 0; for (const x of o.m) b = Math.max(b, pareil(m, x), ...(TRAD[m] || "").split("|").map((y) => pareil(y, x))); s += b; }
      s = lettres.length ? s / lettres.length : 0;
      const lo = o.m.filter((m) => !/^\d+$/.test(m)), dit = colle(lettres), c = pareil(dit, colle(lo));
      if (lettres.length > 1 || dit.length > 5) for (let i = 0; i < lo.length; i++) for (let j = i + 1; j <= Math.min(lo.length, i + 3); j++) s = Math.max(s, pareil(dit, colle(lo.slice(i, j))) - 0.03);
      if (s < 0.6) return 0;
      // Le numéro doit être le bon ; pas dit : la version sans numéro d'abord
      if (nums.length && !nums.every((n) => o.m.includes(n) || o.t.includes(n))) s -= 0.35;
      if (!nums.length && numsO.length) s -= 0.04;
      return s + 0.12 * c + (o.c === RES ? 0.05 : 0); // « de l'or » : le métal avant la veste dorée
    };
    let r = L.filter(dans).map((o) => ({ o, s: note(o, mots) })).filter((x) => x.s >= 0.72);
    // La sorte faisait peut-être partie du nom (« Shield… », « Cannon ») : on cherche alors partout avec tous les mots
    if (!r.length && cats) r = L.map((o) => ({ o, s: note(o, mots) })).filter((x) => x.s >= 0.8);
    if (!r.length) r = L.map((o) => ({ o, s: note(o, tous) })).filter((x) => x.s >= 0.74);
    r.sort((a, b) => b.s - a.s || b.o.o.length - a.o.o.length);
    const haut = r.length ? r[0].s : 0;
    return r.filter((x) => x.s >= haut - 0.22);
  }
  // Plus petit = plus près : 0 même station ou ville, 1 même planète, 2 même système, 3 ailleurs.
  // ici : du plus grand au plus précis (« Stanton », « Crusader », « Orison »), tel que le jeu le donne
  rang(ici) {
    const l = (ici || []).map((x) => plat(x).replace(/ /g, "")).filter(Boolean), sys = l[0], pl = l.slice(1), lieu = pl[pl.length - 1];
    const meme = (x, k) => { const y = plat(x).replace(/ /g, ""); return !!y && !!k && (y === k || (Math.min(y.length, k.length) > 4 && (y.startsWith(k) || k.startsWith(y)))); };
    return (t) => (!sys ? 9 : !meme(t.s, sys) ? 3 : lieu && !meme(t.p, lieu) && [t.l, ...t.a.slice(0, t.f)].some((x) => meme(x, lieu)) ? 0 : pl.some((k) => meme(t.p, k) || t.a.slice(t.f).some((x) => meme(x, k))) ? 1 : 2);
  }
  fiche(o, s, rang, vente = false) {
    const vieux = Date.now() / 1000 - 90 * 86400;
    const l = ((vente ? o.v : o.o) || []).map(([id, prix, at, stock = 0]) => { const t = this.d.lieux[id]; return { prix, at: at * 1000, boutique: t.b, lieu: t.l, planete: t.p, systeme: t.s, raffinerie: t.r, rang: rang(t), vieux: at < vieux, stock, fini: stock === (vente ? 7 : 1) }; });
    // Un prix de plus de trois mois ne passe devant un récent que s'il n'y a que lui ; un comptoir vide (ou plein, quand
    // tu vends) passe après ceux qui servent encore
    const cher = (a, b) => (vente ? b.prix - a.prix : a.prix - b.prix);
    l.sort((a, b) => a.vieux - b.vieux || a.fini - b.fini || cher(a, b) || a.rang - b.rang || b.at - a.at);
    const pres = [...l].sort((a, b) => a.vieux - b.vieux || a.fini - b.fini || a.rang - b.rang || cher(a, b))[0];
    return { nom: o.n, cat: o.c, vente: !!vente, score: Math.round(s * 100) / 100, offres: l.slice(0, 40), n: l.length, pres: pres && pres.rang < 3 ? pres : null };
  }
  // Pièces cherchées par leur nom exact (équipement des vaisseaux) → { nom : fiche } ; pas en boutique : absente
  exacts(noms, ici = []) {
    const r = {}, rang = this.rang(ici);
    if (!this.charge()) return r;
    const par = new Map(this.d.objets.filter((o) => o.o.length && o.c !== RES).map((o) => [plat(o.n), o]));
    for (const n of noms) { const o = par.get(plat(n)); if (o) r[n] = this.fiche(o, 1, rang); }
    return r;
  }
  // Ressources d'une recette → { nom : où l'acheter, ou null si elle ne se trouve qu'en la minant }
  ressources(noms, ici = []) {
    const r = {}, rang = this.rang(ici);
    if (!this.charge()) return r;
    const par = new Map(this.d.objets.filter((o) => o.c === RES).map((o) => [plat(o.n), o]));
    for (const n of noms) { const o = par.get(plat(n)); r[n] = o && o.o.length ? this.fiche(o, 1, rang) : null; }
    return r;
  }
  // Un vaisseau (son nom chez FleetYards) → où l'acheter en jeu, ou null. UEX ajoute parfois un mot : « C2 Hercules Starlifter ».
  vaisseau(nom, ici = []) {
    if (!this.charge()) return null;
    const court = (n) => plat(n).replace(/\b(starlifter|star fighter|rescue|tank|cargo)\b/g, " ").replace(/\s+/g, " ").trim();
    const l = this.d.objets.filter((o) => o.c === 0 && o.o.length), o = l.find((x) => plat(x.n) === plat(nom)) || l.find((x) => court(x.n) === court(nom));
    return o ? this.fiche(o, 1, this.rang(ici)) : null;
  }
  // Le nom d'un objet d'après le code que le jeu écrit dans son journal
  nomDe(uuid) { this.charge(); return (this.d && this.d.codes && this.d.codes[String(uuid).toLowerCase()]) || ""; }
  // Les lieux connus, pour en reconnaître un dans le texte d'une mission. Rien n'est téléchargé pour ça
  places() { if (!this.charge()) return []; return [...new Map(Object.values(this.d.lieux).filter((t) => t.l && t.l.length > 3).map((t) => [plat(t.l), { n: t.l, s: t.s }])).values()]; }

  // ---------------------------------------------------------------- trajet le plus court
  // l : [{ n (nom exact), q (quantité), vivres }], ici : où tu es. → { etapes: [{ lieu, systeme, planete, gm, ici, articles }], sans, gm, total }
  // Une étape de plus compte comme 8 Gm, et 5 000 aUEC de surcoût comme 1 Gm : au plus court, sans payer beaucoup plus cher.
  trajet(l, ici = []) {
    if (!this.charge()) return { ok: false };
    const ETAPE = 8, GM = 5000, serre = (s) => plat(s).replace(/ /g, ""), rang = this.rang(ici), L = this.d.lieux;
    const par = new Map(); for (const o of this.d.objets) if (o.o.length) { const k = plat(o.n); if (!par.has(k) || o.c === RES) par.set(k, o); }
    // Les lieux : plusieurs boutiques au même endroit n'en font qu'un
    const noeuds = new Map(), noeud = (t) => { const k = serre(t.s) + "|" + serre(t.l || t.b); if (!noeuds.has(k)) noeuds.set(k, { k, lieu: t.l || t.b, systeme: t.s, planete: t.p, or: t.or, rang: rang(t), vend: new Map() }); return noeuds.get(k); };
    const sans = [], cherches = [];
    l.forEach((x) => {
      const q = Math.max(0.01, Number(x.q) || 1), i = cherches.length;
      if (x.vivres) { let vu = false; for (const t of Object.values(L)) if (t.m && t.l) { vu = true; const n = noeud(t); if (!n.vend.has(i)) n.vend.set(i, { boutique: "", prix: 0, plus: 0 }); } if (vu) cherches.push({ ...x, q }); else sans.push(x.n); return; }
      const o = par.get(plat(x.n));
      if (!o) return void sans.push(x.n);
      // Un prix de plus de trois mois, ou un comptoir vide, ne sert que s'il n'y a rien de mieux
      const vieux = Date.now() / 1000 - 90 * 86400, tous = o.o.map(([id, prix, at, stock = 0]) => ({ t: L[id], prix, at, mal: (at < vieux ? 1 : 0) + (stock === 1 ? 2 : 0) })).filter((y) => y.t), mieux = Math.min(...tous.map((y) => y.mal)), bons = tous.filter((y) => y.mal === mieux || y.mal === 0);
      if (!bons.length) return void sans.push(x.n);
      const mini = Math.min(...bons.map((y) => y.prix));
      for (const y of bons) {
        const plus = ((y.prix - mini) * q) / GM;
        if (plus > 40) continue; // vraiment trop cher : ce comptoir ne compte pas
        const n = noeud(y.t), la = n.vend.get(i);
        if (!la || la.prix > y.prix) n.vend.set(i, { boutique: y.t.b, prix: y.prix, plus, at: y.at * 1000 });
      }
      cherches.push({ ...x, q, n: o.n, scu: o.c === RES });
    });
    // D'où tu pars : le lieu lui-même, sinon la planète ou le point de Lagrange
    const tous = [...noeuds.values()], depart = tous.find((n) => n.rang === 0) || null, noms = [...(ici || [])].reverse().map(serre).filter(Boolean);
    const la = depart ? depart : noms.length ? { k: "", or: this.orbite(ici), systeme: ici[0] } : null;
    const gm = (a, b) => this.gm(a, b);
    const etapes = this.chemin(tous.filter((n) => n.vend.size), cherches.length, la, gm, ETAPE);
    // Chaque article s'achète à l'étape la moins chère parmi celles où tu passes de toute façon
    const chez = cherches.map((_, i) => etapes.reduce((b, n) => (n.vend.has(i) && (!b || n.vend.get(i).prix < b.vend.get(i).prix) ? n : b), null));
    let avant = la, somme = 0, total = 0;
    const out = etapes.filter((n) => chez.includes(n)).map((n) => {
      const g = Math.round(gm(avant, n)), articles = cherches.map((x, i) => ({ x, i })).filter(({ i }) => chez[i] === n).map(({ x, i }) => { const v = n.vend.get(i); return { k: x.k, n: x.n, q: x.q, scu: !!x.scu, vivres: !!x.vivres, boutique: v.boutique, prix: v.prix, total: Math.round(v.prix * x.q), at: v.at || 0 }; });
      avant = n; somme += g; total += articles.reduce((s, y) => s + y.total, 0);
      return { lieu: n.lieu, systeme: n.systeme, planete: n.planete, gm: la ? g : null, ici: !!(depart && n.k === depart.k), articles };
    });
    return { ok: true, at: this.d.at, etapes: out, sans, gm: somme, total, depuis: depart ? depart.lieu : noms.length ? ici[ici.length - 1] : "" };
  }
  // La planète ou le point de Lagrange où tu te trouves, d'après les comptoirs qui s'y trouvent aussi : dans la table des distances,
  // UEX range parfois une planète dans le système d'en face
  orbite(ici = []) {
    const serre = (s) => plat(s).replace(/ /g, ""), rang = this.rang(ici), L = Object.values(this.d.lieux).filter((t) => rang(t) < 3);
    for (const n of [...(ici || [])].slice(1).reverse().map(serre).filter(Boolean)) { const t = L.find((x) => x.or && x.a.slice(x.f).some((y) => serre(y) === n)); if (t) return t.or; }
    return 0;
  }
  // Où tu es : le lieu lui-même, sinon la planète ou le point de Lagrange, sinon le système → { k, or, systeme, lieu }, ou null
  ou(ici = []) {
    const serre = (s) => plat(s).replace(/ /g, ""), noms = [...(ici || [])].reverse().map(serre).filter(Boolean); if (!noms.length) return null;
    const rang = this.rang(ici), t = noms.length > 1 && Object.values(this.d.lieux).find((x) => x.l && rang(x) === 0);
    if (t) return { k: serre(t.s) + "|" + serre(t.l), or: t.or, systeme: t.s, lieu: t.l };
    return { k: "", or: this.orbite(ici), systeme: ici[0], lieu: ici[ici.length - 1] };
  }
  // Entre deux lieux { k, or (son orbite), systeme }, en Gm
  gm(a, b) {
    if (!a || a.k === b.k) return 0;
    if (a.or && a.or === b.or) return 1;
    const d = (this.d.dist || {})[a.or < b.or ? `${a.or}-${b.or}` : `${b.or}-${a.or}`];
    return d || (plat(a.systeme) === plat(b.systeme) ? 45 : 160); // distance inconnue : une moyenne, dans le système ou d'un système à l'autre
  }
  // Pour la tournée de cargo : la distance entre ces lieux, et depuis « ici » (tes lieux, du système à la station)
  // → { ok, l : [{ n, systeme, connu }], gm : [[…]], depuis : […] }
  distances(noms, ici = []) {
    if (!this.charge()) return { ok: false };
    const serre = (s) => plat(s).replace(/ /g, ""), L = Object.values(this.d.lieux).filter((t) => t.l), code = (s) => (/^(hur|cru|arc|mic|pyr\d)l\d/.exec(s) || [""])[0];
    const trouve = (n) => {
      const k = serre(n), c = code(k), t = !k ? null : L.find((x) => serre(x.l) === k) || L.find((x) => (x.a || []).some((y) => serre(y) === k)) || (c && L.find((x) => code(serre(x.l)) === c)) || (k.length > 5 && L.find((x) => { const y = serre(x.l); return y.length > 5 && (y.includes(k) || k.includes(y)); }));
      return t ? { k: serre(t.s) + "|" + serre(t.l), or: t.or, systeme: t.s, connu: true } : { k: "?" + k, or: 0, systeme: "", connu: false };
    };
    const l = noms.map(trouve), sys = (ici[0] && plat(ici[0])) || "";
    for (const x of l) if (!x.connu) x.systeme = (l.find((y) => y.connu) || {}).systeme || ici[0] || ""; // pas dans la base : une distance moyenne, chez toi
    const la = sys ? [...ici].reverse().map(trouve).find((x) => x.connu) || { k: "", or: 0, systeme: ici[0] } : null;
    return { ok: true, l: l.map((x, i) => ({ n: noms[i], systeme: x.systeme, connu: x.connu })), gm: l.map((a) => l.map((b) => this.gm(a, b))), depuis: l.map((b) => this.gm(la, b)) };
  }
  // Quels lieux visiter, et dans quel ordre, pour tout trouver au moindre coût
  chemin(N, n, la, gm, ETAPE) {
    if (!n) return [];
    // Pour les mêmes articles vendus, seuls les plus proches comptent : inutile d'examiner soixante bars
    const groupes = new Map();
    for (const x of N) { const k = [...x.vend.keys()].join(","); if (!groupes.has(k)) groupes.set(k, []); groupes.get(k).push(x); }
    const garde = Math.max(3, Math.min(12, Math.floor(90 / groupes.size)));
    const P = [...groupes.values()].flatMap((g) => g.map((x) => ({ x, d: gm(la, x) + [...x.vend.values()].reduce((s, v) => s + v.plus, 0) })).sort((a, b) => a.d - b.d).slice(0, garde).map((o) => o.x));
    const cout = (de, x, reste) => (la && x.k === la.k ? 0 : ETAPE) + gm(de, x) + reste.reduce((s, i) => s + x.vend.get(i).plus, 0);
    if (n <= 10 && P.length <= 110) {
      // Le meilleur chemin exact : pour chaque ensemble d'articles déjà trouvés et chaque lieu, le moindre coût
      const plein = (1 << n) - 1, masque = P.map((x) => [...x.vend.keys()].reduce((m, i) => m | (1 << i), 0)), T = P.map(() => new Map()), file = Array.from({ length: plein + 1 }, () => []);
      const met = (m, j, c, de) => { const o = T[j].get(m); if (o && o.c <= c) return; T[j].set(m, { c, de }); if (!o) file[m].push(j); };
      const liste = (m) => { const r = []; for (let i = 0; i < n; i++) if (m & (1 << i)) r.push(i); return r; };
      P.forEach((x, j) => met(masque[j], j, cout(la, x, liste(masque[j])), null));
      for (let m = 1; m < plein; m++) for (const j of file[m]) { const c = T[j].get(m).c; P.forEach((x, k) => { const neuf = masque[k] & ~m; if (neuf) met(m | neuf, k, c + cout(P[j], x, liste(neuf)), [m, j]); }); }
      let fin = null;
      for (const j of file[plein]) { const o = T[j].get(plein); if (!fin || o.c < fin.c) fin = { c: o.c, m: plein, j }; }
      if (fin) { const r = []; for (let a = [fin.m, fin.j]; a; a = T[a[1]].get(a[0]).de) r.unshift(P[a[1]]); return r; }
    }
    // Longue liste : à chaque fois, l'étape qui rapporte le plus d'articles pour le chemin qu'elle demande
    const r = [], reste = new Set(Array.from({ length: n }, (_, i) => i)); let de = la;
    while (reste.size) {
      let b = null;
      for (const x of N) { const i = [...x.vend.keys()].filter((k) => reste.has(k)); if (i.length) { const c = (cout(de, x, i) + 0.5) / i.length; if (!b || c < b.c) b = { c, x, i }; } }
      if (!b) break;
      r.push(b.x); b.i.forEach((k) => reste.delete(k)); de = b.x;
    }
    return r;
  }
  // Noms d'objets avec un chiffre romain (la voix les lit « Torrent trois »)
  romains() { this.charge(); return this.d ? this.d.objets.map((o) => o.n).filter((n) => / (I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XV)\b/.test(n)) : []; }
}

module.exports = { Prix, RES, plat };
