// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Où miner : pour chaque minerai, les lieux où ses roches apparaissent (base tirée de l'API du wiki
// Star Citizen, data/minerais.js), du plus probable au moins probable. Ton système passe en premier.
// Ouvert depuis COCKPIT › minage (bouton OÙ MINER) ou en demandant à Iris « où trouver de l'agricium ? ».
// Affichage seul : rien n'est envoyé au jeu.
import { bus, esc, norm, ecart } from "../core/util.js";
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { sheet, segmented } from "../core/ui.js";
import { store } from "../core/store.js";
import { ORES, ORE_VERSION } from "../data/minerais.js";
import { SIGNALS, TIER_COLOR, oreIcon } from "../data/signals.js";
import { lieux } from "../data/decks.js";

const TIER = ["", "common", "uncommon", "rare", "epic", "legendary"];
const TIER_LBL = ["", "Commun", "Peu commun", "Rare", "Épique", "Légendaire"];
const HOW = { v: "Vaisseau", r: "ROC", m: "À la main" };
const KIND = { lune: "Lune", planete: "Planète", poste: "Avant-poste", lagrange: "Point de Lagrange", asteroides: "Astéroïdes" };
const SYSTEMS = ["Stanton", "Pyro", "Nyx"];

const row = (a) => ({ l: a[0], s: a[1], t: a[2], p: a[3], w: a[4], main: !!a[5], ch: a[6], lo: a[7], hi: a[8] });
const oreOf = (id) => ORES.find((o) => o.id === id) || null;
const tierOf = (o) => (o.tier ? TIER[o.tier] : o.how.includes("r") ? "roc" : "fps");
// Nom du minerai dans la liste des signatures (« Raw Ice », « Gold »…) : pour le marquer « recherché »
const sigName = (o) => { const s = SIGNALS.find((x) => x.name === o.id || x.name === "Raw " + o.id); return s ? s.name : null; };

// Système où tu es (télémétrie), sinon le dernier choisi
function systemNow() {
  const n = lieux(store.frame)[0] || "";
  return SYSTEMS.find((s) => n.toLowerCase().includes(s.toLowerCase())) || "";
}

// Ces champs n'ont pas de repère à leur nom dans la carte du jeu : le point à viser à la place (citizen-starter-guide.com)
const VISER = { "Keeger Belt": "People's Service Station Alpha, Lambda ou Theta", "Glaciem Ring": "Levski" };
const viser = (l) => (VISER[l] ? `<small class="wm-vise">Pas de repère à ce nom : vise ${esc(VISER[l])}</small>` : "");

// Les minerais dont on trouve les roches dans un système, et le même tri lieu par lieu
export const mineraisDe = (sys) => ORES.filter((o) => !sys || o.at.some((a) => a[1] === sys && a[5]));
const ORDRE_LIEU = ["asteroides", "lagrange", "planete", "lune", "poste"];
export function lieuxDe(sys) {
  const m = new Map();
  for (const o of ORES) for (const a of o.at.map(row)) if (a.s === sys && a.main) { const e = m.get(a.l) || { l: a.l, t: a.t, p: a.p, s: a.s, o: [] }; e.o.push({ o, ch: a.ch, w: a.w }); m.set(a.l, e); }
  for (const e of m.values()) e.o.sort((a, b) => b.ch - a.ch);
  return [...m.values()].sort((a, b) => ORDRE_LIEU.indexOf(a.t) - ORDRE_LIEU.indexOf(b.t) || b.o.length - a.o.length || a.l.localeCompare(b.l, "fr"));
}
// « Qu'est-ce qu'on trouve à Nyx ? » → le système demandé, ou rien
const DEDANS = /\b(?:qu'est[- ]ce qu|qu'y|quoi|quels? minerais?|quelles? ressources?|les minerais?)/, TROUVE = /\b(?:trouv|min(?:e|er|erais?)\b|y a\b|y a-t-il|ramass|recolt)/;
export function systemeDit(t) {
  const m = /\b(stanton|pyro|nyx|nix)\b/.exec(t);
  return m && DEDANS.test(t) && TROUVE.test(t) ? { nix: "Nyx" }[m[1]] || m[1][0].toUpperCase() + m[1].slice(1) : "";
}
export function systemLine(sys) {
  const l = mineraisDe(sys), chance = (o) => Math.max(...o.at.map(row).filter((a) => a.s === sys && a.main).map((a) => a.ch)), court = lieuxDe(sys);
  const rares = l.filter((o) => o.tier >= 4).sort((a, b) => b.tier - a.tier || chance(b) - chance(a)).slice(0, 3), frequents = l.filter((o) => o.how.includes("v") && !rares.includes(o)).sort((a, b) => chance(b) - chance(a)).slice(0, 3);
  return `À ${sys}, ${l.length} minerais. Les plus fréquents : ${list(frequents.map((o) => o.fr.toLowerCase()))}.${rares.length ? ` Les plus rares : ${list(rares.map((o) => o.fr.toLowerCase()))}.` : ""}${court.length < 4 ? ` Tout est ${list(court.map((e) => "à " + e.l))}.` : " Je t'affiche les lieux."}`;
}

// Lieux d'un minerai : roches à lui d'abord, par chance décroissante ; ton système en tête si on le sait
export function places(o, { sys = "", how = "", main = true } = {}) {
  let L = o.at.map(row).filter((a) => a.main === main && (!sys || a.s === sys) && (!how || a.w === how));
  const here = systemNow();
  return L.sort((a, b) => (sys || !here ? 0 : (b.s === here) - (a.s === here)) || b.ch - a.ch || b.hi - a.hi);
}

// Phrase d'Iris : « Agricium : surtout aux points de Lagrange ARC L3, CRU L5 et MIC L4, à Stanton. »
const list = (a) => (a.length < 2 ? a[0] || "" : a.slice(0, -1).join(", ") + " et " + a[a.length - 1]);
export function whereLine(o) {
  const here = systemNow();
  let L = places(o);
  if (!L.length) L = places(o, { main: false });
  if (!L.length) return `Je n'ai aucun lieu pour ${o.fr} dans ma base.`;
  const top = L.filter((a) => a.ch >= L[0].ch * 0.8).slice(0, 3);
  const pick = top.length ? top : L.slice(0, 3);
  const sysOf = [...new Set(pick.map((a) => a.s))];
  const kinds = [...new Set(pick.map((a) => a.t))];
  const where = kinds.length === 1 && kinds[0] === "lagrange" ? "aux points de Lagrange " : kinds.length === 1 && kinds[0] === "lune" ? "sur les lunes " : "à ";
  const how = o.how.length === 1 && o.how[0] !== "v" ? (o.how[0] === "m" ? " À la main." : " Au ROC.") : "";
  const elsewhere = here && !L.some((a) => a.s === here) ? ` Rien dans ${here}.` : "";
  const more = L.length > pick.length ? ` Et ${L.length - pick.length} autres lieux : je t'affiche la liste.` : " Je t'affiche la liste.";
  return `${o.fr} : surtout ${where}${list(pick.map((a) => a.l))}, ${sysOf.length === 1 ? "dans " + sysOf[0] : "dans " + list(sysOf)}.${how}${elsewhere}${more}`;
}

// Mots dits → minerai (noms du jeu, noms français, déformations courantes de la reconnaissance vocale)
const ALIAS = { or: "Gold", glace: "Ice", silicium: "Silicon", cuivre: "Copper", fer: "Iron", etain: "Tin", aluminium: "Aluminum", titane: "Titanium", tungstene: "Tungsten", corindon: "Corundum", beryl: "Beryl", quanta: "Quantainium", quantanium: "Quantainium", agricum: "Agricium", ouratite: "Ouratite" };
export function oreFromText(text) {
  const words = norm(text).split(/[^a-z]+/).filter(Boolean);
  for (const w of words) {
    const id = ALIAS[w] || (ORES.find((o) => norm(o.id) === w || norm(o.fr) === w) || {}).id;
    if (id && oreOf(id)) return oreOf(id);
  }
  // Mal écrit par l'écoute (« savrilum », « bexalit ») : comparé au son, et seulement pour les noms inventés du jeu
  for (const w of words) if (w.length >= 6) {
    const k = auSon(w), x = INVENTES.map((o) => [o, Math.min(...[o.id, o.fr].map((n) => ecart(k, auSon(n))))]).sort((a, b) => a[1] - b[1])[0];
    if (x && x[1] <= (w.length >= 9 ? 2 : 1)) return x[0];
  }
  return null;
}
const auSon = (s) => norm(s).replace(/[^a-z]/g, "").replace(/ph/g, "f").replace(/qu|q|ck|c(?![eiy])/g, "k").replace(/c/g, "s").replace(/y/g, "i").replace(/h/g, "").replace(/z/g, "s").replace(/ai|ei/g, "e").replace(/au/g, "o").replace(/(.)\1+/g, "$1").replace(/(?:ium|iom|om|ome|um)$/, "um").replace(/e$/, "");
const COURANTS = /^(?:aluminum|aluminium|beryl|coal|charbon|copper|cuivre|corundum|corindon|diamond|diamant|gold|or|ice|glace|iron|fer|quartz|silicon|silicium|tin|etain|titanium|titane|tungsten|tungstene|amber|ambre|sand|sable)$/;
const INVENTES = ORES.filter((o) => ![o.id, o.fr].some((n) => COURANTS.test(norm(n))) && norm(o.fr).length >= 6);

// ------------------------------------------------------------------ fiche
const pct = (x) => (x >= 10 ? Math.round(x) : x >= 1 ? x.toFixed(1) : x.toFixed(2)).toString().replace(".", ",");
function placeRows(L, max) {
  if (!L.length) return `<p class="note">Aucun lieu ici.</p>`;
  const top = Math.max(...L.map((a) => a.ch)) || 1;
  return `<ol class="wm-list">` + L.slice(0, max).map((a) => `<li>
    <span class="wm-l"><b>${esc(a.l)}</b><small>${esc(KIND[a.t] || "")}${a.p && a.p !== a.s && a.p !== a.l ? " · " + esc(a.p) : ""} · ${esc(a.s)}</small>${viser(a.l)}</span>
    <span class="wm-bar"><i style="width:${Math.max(4, (a.ch / top) * 100)}%"></i></span>
    <span class="wm-v"><b class="num">${pct(a.ch)} %</b><small>des roches${a.w !== "v" ? " (" + HOW[a.w].toLowerCase() + ")" : ""}</small></span>
    <span class="wm-r"><b class="num">${a.lo}–${a.hi} %</b><small>du rocher</small></span></li>`).join("") + `</ol>` +
    (L.length > max ? `<p class="note">${L.length - max} autres lieux, moins probables.</p>` : "");
}

export function findSheet(id = null, { onTarget = null, targets = () => [] } = {}) {
  // Ouvert sur un minerai (Iris, une fiche) : le voilà. Sinon, ce qu'on trouve dans ton système
  let cur = oreOf(id), sys = SYSTEMS.includes(id) ? id : cur ? "" : systemNow(), choisi = false;
  let auChangement = () => {};
  const lache = bus.on("systeme", (s) => auChangement(s));
  sheet({
    onClose: () => { lache(); },
    title: "Où miner", ico: "map", size: "lg", cls: "wm-sheet",
    body: (el) => {
      el.innerHTML = `<div class="wm-top"><div class="wm-sys"></div><small class="dim">Données du jeu ${esc(ORE_VERSION)} · API du wiki Star Citizen</small></div>
        <div class="wm-ores"></div><div class="wm-card"></div>`;
      const chips = () => {
        el.querySelector(".wm-ores").innerHTML = ["v", "r", "m"].map((w) => {
          const L = mineraisDe(sys).filter((o) => o.how[0] === w).sort((a, b) => b.tier - a.tier || a.fr.localeCompare(b.fr, "fr"));
          return L.length ? `<div class="wm-grp"><span class="label">${HOW[w].toUpperCase()}</span><div class="wm-chips">${L.map((o) => `<button class="wm-chip${cur && o.id === cur.id ? " on" : ""}" data-o="${esc(o.id)}" style="--c:${TIER_COLOR[tierOf(o)]}">${esc(o.fr)}</button>`).join("")}</div></div>` : "";
        }).join("");
      };
      // Sans minerai choisi : le système, lieu par lieu, chacun avec ses minerais du plus fréquent au plus rare
      const parLieu = () => {
        if (!sys) return `<p class="note">Touche un système pour voir tout ce qu'on y trouve, ou un minerai pour voir où il est.</p>`;
        return `<h4 class="wm-h">${esc(sys)}, lieu par lieu · le plus fréquent d'abord</h4><ul class="wm-lieux">` + lieuxDe(sys).map((e) => `<li><span class="wm-l"><b>${esc(e.l)}</b><small>${esc(KIND[e.t] || "")}${e.p && e.p !== e.s && e.p !== e.l ? " · " + esc(e.p) : ""}</small>${viser(e.l)}</span><div class="wm-chips">${e.o.map((x) => `<button class="wm-chip" data-o="${esc(x.o.id)}" style="--c:${TIER_COLOR[tierOf(x.o)]}">${esc(x.o.fr)} <em class="num">${pct(x.ch)} %</em>${x.w !== "v" ? `<small>${HOW[x.w].toLowerCase()}</small>` : ""}</button>`).join("")}</div></li>`).join("") + `</ul>`;
      };
      const card = () => {
        if (!cur) { el.querySelector(".wm-card").innerHTML = parLieu(); return; }
        const t = tierOf(cur), sn = sigName(cur), on = sn && targets().includes(sn);
        const rs = SIGNALS.find((x) => x.name === (sn || (cur.how.includes("r") ? "Gemmes (ROC)" : "Gemmes (à pied)")));
        const mains = places(cur, { sys }), mixed = places(cur, { sys, main: false });
        el.querySelector(".wm-card").innerHTML = `<div class="wm-head">${oreIcon(t, "2.4rem")}<span><b>${esc(cur.fr)}</b><small>${cur.tier ? TIER_LBL[cur.tier] : "Gemme"} · ${cur.how.map((w) => HOW[w]).join(", ")}${cur.bases ? ` · aussi dans ${cur.bases} bases minières` : ""}</small></span>
          ${sn && onTarget ? `<button class="btn small ${on ? "" : "ghost"} wm-tgt">${icon("star")}<span>${on ? "RECHERCHÉ" : "RECHERCHER"}</span></button>` : ""}</div>
          ${rs ? `<div class="wm-sig"><span class="label">SIGNATURE</span>${[1, 2, 3, 4, 5, 6].map((n) => `<span><small>${n} roche${n > 1 ? "s" : ""}</small><b class="num">${(rs.sig * n).toLocaleString("fr-FR")}</b></span>`).join("")}</div>` : ""}
          <h4 class="wm-h">Ses roches · le plus probable d'abord</h4>${placeRows(mains, 12)}
          ${mixed.length ? `<details class="wm-mix"><summary>Mêlé à d'autres roches (${mixed.length})</summary>${placeRows(mixed, 10)}</details>` : ""}`;
      };
      const here = systemNow();
      const pose = segmented(el.querySelector(".wm-sys"), [{ id: "", label: "TOUS" }].concat(SYSTEMS.map((s) => ({ id: s, label: s.toUpperCase() + (s === here ? " ●" : "") }))), sys, (v) => { sys = v; choisi = true; cur = null; chips(); card(); el.scrollTop = 0; });
      chips(); card();
      onTap(el, ".wm-chip", (b) => { const o = oreOf(b.dataset.o); cur = cur && o && cur.id === o.id ? null : o; chips(); card(); if (cur) el.querySelector(".wm-card").scrollIntoView({ block: "nearest" }); });
      // Arrivé dans un autre système, fenêtre ouverte : elle suit, sauf si tu regardes autre chose
      auChangement = (s) => { const n = SYSTEMS.find((x) => x.toLowerCase() === String(s).toLowerCase()); if (!n || n === sys || cur || choisi || !el.isConnected) return; sys = n; pose(n); chips(); card(); };
      onTap(el, ".wm-tgt", () => { const sn = sigName(cur); if (sn && onTarget) { onTarget(sn); card(); } });
    },
  });
}
