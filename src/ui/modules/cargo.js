// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › CARGO. TOURNÉE : les arrêts à gauche, la soute en 3D à droite, et chaque caisse à porter. LIVRAISONS : tes missions, lues
// dans le journal du jeu et complétées par toi, et tes propres transports (modules/livraison.js). Tout le contenu vient de core/cargo.js ;
// l'image ne se redessine que quand quelque chose change.
import { icon } from "../core/icons.js";
import { esc, bus, mem, setHtml, setHidden } from "../core/util.js";
import { onTap } from "../core/touch.js";
import { segmented, choose, toast, confirmHold } from "../core/ui.js";
import { charge as hangar, titre } from "../core/flotte.js";
import { titreLu } from "../core/missions.js";
import * as C from "../core/cargo.js";
import { appelle } from "../core/soute-plan.js";
import { dessine as image, angleDe } from "./soute-dessin.js";
import { choisitModule, choisitPorte } from "./soute-choix.js";
import { lieu, marchandise, quantite, fenetreCaisses, transport, enCaisses } from "./livraison.js";

const H = window.helm;
let root, visible = false, vue = mem.get("cargo.vue", "tour"), vu = -1, tour = mem.get("cargo.angle", 0), onglets = () => {}; // vu : l'arrêt regardé, -1 : celui en cours
let loupe = null, loupeDe = "", taille = [600, 330]; // loupe : la soute en grand, -1 : toutes, null : Helm choisit. taille : la place du dessin, en pixels
const q = (s) => root.querySelector(s);
const TEINTES = ["#fbbf24", "#7fd3f5", "#c4a5fd", "#fb923c", "#f472b6", "#a3e635", "#e2e8f0", "#f87171"];
// Une couleur par lieu de livraison, la même dans la liste, sur les caisses et dans la légende
const lieuxLivres = () => { const t = C.tour(), l = []; if (t) for (const a of t.arrets) if (a.poses.length && !l.includes(a.ou)) l.push(a.ou); return l; };
// Deux marchandises pour le même lieu : la même couleur, en plus clair ou en plus sombre
const NUANCES = [[255, 0], [255, 0.5], [18, 0.38], [255, 0.8]], sombre = (h) => parseInt(h.slice(1, 3), 16) > 220 && parseInt(h.slice(5, 7), 16) > 235;
const nuance = (h, i) => { const [vers, k] = sombre(h) ? [18, [0, 0.4, 0.22, 0.55][i % 4]] : NUANCES[i % 4]; return "#" + [1, 3, 5].map((j) => { const x = parseInt(h.slice(j, j + 2), 16); return Math.round(x + (vers - x) * k).toString(16).padStart(2, "0"); }).join(""); };
const sortes = (x) => { const t = C.tour(), l = t.lots.filter((y) => y.vers === x).map((y) => y.q); return [...new Set([...((t.nuances && t.nuances[x]) || []), ...l])]; };
const couleur = (lot) => { const t = C.tour(), { vers, q: quoi } = t.lots[lot]; return nuance(TEINTES[(t.teintes[vers] || 0) % TEINTES.length], Math.max(0, sortes(vers).indexOf(quoi))); };
const num = (lot) => C.numero(C.sortieDe(lot));

// ------------------------------------------------------------------ la soute en 3D (modules/soute-dessin.js)
// Un vaisseau trop long pour se lire en entier : pendant le guidage, la soute de la caisse du moment (auto) passe en grand toute seule
const longue = (p) => p.S.length > 1 && Math.max(...p.G.map((g) => g.du + g.lu)) + Math.max(...p.G.map((g) => g.dv + g.lv)) > 24;
function scene(boites, auto = -1) {
  const p = C.souteT(), de = p.slug + "|" + p.mod; if (de !== loupeDe) { loupe = null; loupeDe = de; }
  const i = p.S.length < 2 ? -1 : loupe == null ? (longue(p) ? auto : -1) : loupe, s = p.S[i]; C.regarde(i, de);
  const sur = s ? `<button class="btn" data-cg="loupe:-1">${icon("prev")}<span>TOUTE LA SOUTE</span></button><b>${esc(appelle(s).replace(/^./, (c) => c.toUpperCase()))}</b><em>${s.scu} SCU</em>` : !p.place && p.S.length > 1 ? "<em>La place exacte de ses grilles n'est pas connue</em>" : "";
  return `<figure>${image(p, boites, { angle: (tour + angleDe(p.S)) % 4, loupe: i, taille })}</figure>${sur ? `<div class="cg-sur">${sur}</div>` : ""}
    <div class="cg-sous"><button class="btn icon-only cg-tourne" data-cg="tourne" aria-label="Tourner la soute">${icon("refresh")}</button>${s && loupe >= 0 && loupe != null ? `<button class="btn" data-cg="ferme:${i}"><span>${s.ferme ? "Y METTRE DES CAISSES" : "NE RIEN Y METTRE"}</span></button>` : ""}</div>`;
}
function dessin(n, l) {
  const t = C.tour(), e = t.etapes[n], id = (c) => [c.lot, c.g, c.x, c.y, c.z].join("-"), S = new Map(), pas = n === t.fait ? C.guide() : -1;
  for (const c of C.aBord(n)) S.set(id(c), { c, e: "la" });
  for (const c of e.bouge) S.get(id(c)).e = "bouge"; for (const c of e.sort) S.get(id(c)).e = "sort";
  for (const c of e.entre) S.set(id(c), { c, e: "entre" });
  // Guidé caisse par caisse : celle du moment en blanc, les suivantes en ombre, celles qui sont sorties n'y sont plus
  if (pas >= 0) l.forEach((g, i) => { for (const c of g.c) { const k = id(c); if (i === pas) S.get(k).e = "vise"; else if (g.type === "entre" ? i > pas : false) S.get(k).e = "ombre"; else if (g.type !== "entre" && i < pas) { if (g.type === "bouge" && l[pas].type === "entre") S.get(k).e = "la"; else S.delete(k); } } });
  return scene([...S.values()].map((o) => ({ ...o, t: couleur(o.c.lot), n: num(o.c.lot) })), pas >= 0 && l[pas] ? C.souteDe(l[pas].c[0]) : -1);
}

// ------------------------------------------------------------------ TOURNÉE
const mots = (l) => l.map(({ q: n, n: k }) => `${k} ${esc(n)}`).join(", ");
const faire = (p, m) => `${p.length ? `<u>Décharge</u> ${mots(p)}` : ""}${p.length && m.length ? "<br>" : ""}${m.length ? `<u>Charge</u> ${mots(m)}` : ""}`;
const TITRE = { bouge: "À SORTIR, PUIS À REMETTRE", sort: "À DÉCHARGER", entre: "À CHARGER" };
const NON = { trop: "Trop de caisses pour un seul plan. Choisis des caisses plus grosses dans LIVRAISONS, ou retires-en une.", place: "Ça ne rentre pas dans cette soute, même en plusieurs voyages. Vérifie le vaisseau et la taille des caisses." };
function dessineTour() {
  const t = C.tour(), { calcul, non, souci } = C.etat(), v = C.vaisseau(), L = q(".cg-arrets"), D = q(".cg-soute"), attend = C.incompletes().length + C.muettes().length;
  const manque = attend ? `<button class="cg-manque" data-cg="missions">${icon("alert")}<span><b>${attend > 1 ? attend + " livraisons à compléter" : "Une livraison à compléter"}</b><small>Elle${attend > 1 ? "s ne sont" : " n'est"} pas dans la tournée</small></span>${icon("chevron")}</button>` : "";
  if (!t) {
    setHtml(L, manque + `<div class="empty">${icon("map")}<p>${calcul ? "Calcul de la tournée…" : non ? NON[non] : !v ? (souci ? `La soute de ce vaisseau n'a pas pu être lue : ${esc(souci)}.` : "Choisis d'abord ton vaisseau, en haut à droite.") : !v.total ? `<b>${esc(v.nom)}</b> n'a pas de soute.` : "Prends tes missions de transport dans le jeu : elles arrivent ici. Dis où les caisses se ramassent, et Helm te donne l'ordre des arrêts.<br><br>Pour tes propres marchandises, touche <b>AJOUTER</b>."}</p></div>`);
    return setHtml(D, v && v.total ? `<div class="cg-3d">${scene([])}</div>` : "");
  }
  const fini = !C.enCours(), n = fini ? t.arrets.length - 1 : vu >= 0 && vu < t.arrets.length ? vu : t.fait, a = t.arrets[n], ici = n === t.fait && !fini, l = C.groupes(n);
  const ligne = (k, ou, p, m, cls, plus, tag = "button") => `<${tag} class="cg-ar ${cls}"${tag === "button" ? ` data-cg="voir:${plus.i}"` : ""}><b class="num">${k}</b><span><b>${esc(C.lieuCourt(ou))}</b><small>${faire(p, m)}</small></span>${plus.droite || ""}</${tag}>`;
  setHtml(L, manque + t.passe.map((x, i) => ligne(i + 1, x.ou, x.poses, x.montes, "fait", { droite: icon("check") }, "div")).join("")
    + t.arrets.map((x, i) => ligne(C.numero(i), x.ou, C.quantites(x.poses), C.quantites(x.montes), `${i < t.fait ? "fait" : i === t.fait ? "cours" : ""}${i === n ? " on" : ""}`, { i, droite: i < t.fait ? icon("check") : i === t.fait && C.yEst() ? `<em class="pill ok">TU Y ES</em>` : x.gm != null && x.gm > 0 ? `<em>${x.gm} Gm</em>` : "" })).join("")
    + (non ? `<p class="note">${NON[non]} Le plan d'avant reste affiché.</p>` : ""));
  const pas = ici ? C.guide() : -1, repart = C.scu(C.aBord(n + 1)), sortes = [...new Set(l.map((g) => g.type))];
  const cote = l.map((g, i) => `${i === 0 || l[i - 1].type !== g.type ? `<div class="bp-sec">${TITRE[g.type]}</div>` : ""}<button class="cg-c${i === pas ? " vise" : pas > i ? " fait" : ""}"${ici ? ` data-cg="caisse:${i}"` : " disabled"} style="--t:${couleur(g.lot)}"><b class="num">${g.n} × ${g.s}</b><span><b>${esc(g.q)}</b><small>${esc(g.ou).replace(/-(?=dessus)/, "&#8209;")}</small></span></button>`).join("");
  const leg = lieuxLivres().map((x) => { const lots = t.lots.map((y, i) => i).filter((i) => t.lots[i].vers === x), nums = [...new Set(lots.map(num))].filter((k) => k > 0).sort((a, b) => a - b); const par = [...new Map(lots.map((i) => [t.lots[i].q, couleur(i)]))], ou = `${nums.join(" et ")} · ${esc(C.lieuCourt(x))}`;
    return par.length < 2 ? `<span style="--t:${par[0][1]}"><i></i>${ou}</span>` : `<span>${ou}${par.map(([m, c]) => ` <em style="--t:${c}"><i></i>${esc(m)}</em>`).join("")}</span>`; }).join("");
  const boutons = fini ? `<button class="btn" data-cg="defait">${icon("prev")}<span>PAS FINI</span></button><button class="btn primary" data-cg="neuve"><span>NOUVELLE TOURNÉE</span></button>`
    : ici ? `<button class="btn" data-cg="suivante"${pas >= l.length - 1 ? " disabled" : ""}><span>${pas < 0 ? "CAISSE PAR CAISSE" : "CAISSE SUIVANTE"}</span></button><button class="btn primary" data-cg="fait">${icon("check")}<span>C'EST FAIT</span></button>`
      : n < t.fait ? (n === t.fait - 1 ? `<button class="btn" data-cg="defait">${icon("prev")}<span>PAS FINI</span></button>` : "") + `<button class="btn primary" data-cg="voir:-1"><span>ARRÊT EN COURS</span></button>` : `<button class="btn primary" data-cg="voir:-1"><span>ARRÊT EN COURS</span></button>`;
  setHtml(D, `<div class="cg-h"><b class="num">${C.numero(n)}</b><h3>${fini ? "Tournée finie" : esc(C.lieuCourt(a.ou))}</h3>${ici || fini ? "" : `<em class="pill">APERÇU</em>`}<span class="grow"></span><span class="cg-place"><b class="num">${repart}</b> / ${C.souteT().total} SCU en repartant</span></div>
    <div class="cg-corps"><div class="cg-3d">${dessin(n, l)}</div>
      <div class="cg-cote"><div class="cg-l scroll">${cote}${t.bouge && sortes.includes("bouge") ? `<p class="note">Impossible de tout garder devant ici : c'est le plan qui en bouge le moins.</p>` : ""}</div></div></div>
    <div class="cg-bas"><div class="cg-leg">${leg}</div>${boutons}</div>`);
  const w = q(".cg-c.vise"); if (w) w.scrollIntoView({ block: "nearest" });
}

// ------------------------------------------------------------------ LIVRAISONS
function dessineMissions() {
  const l = C.livraisons(), seules = C.muettes(), b = (a, k, x, vide, cls = "") => `<button class="btn cg-b${x ? "" : " vide"} ${cls}" data-cg="${a}:${esc(k)}"><span>${x ? esc(x) : vide}</span></button>`;
  const rangs = [...l].sort((x, y) => C.livree(x) - C.livree(y));
  setHtml(q(".cg-ml"), !l.length && !seules.length ? `<div class="empty">${icon("crate")}<p>Aucune livraison. Tes missions de transport arrivent ici toutes seules. Pour tes propres marchandises, touche <b>AJOUTER</b>.</p></div>` : `
    <div class="cg-tete"><span>MARCHANDISE</span><span>RAMASSAGE</span><span></span><span>LIVRAISON</span><span>CAISSES</span><span></span></div>
    ${seules.map((x) => `<div class="cg-m muette"><span class="cg-n"><b>${esc(titreLu(x.t))}</b><small>Le jeu n'a donné que son titre</small></span><button class="btn primary cg-large" data-cg="complete:${esc(x.id)}">${icon("plus")}<span>DIRE CE QU'ELLE TRANSPORTE</span></button><button class="btn icon-only ghost" data-cg="retire:${esc(x.id)}" aria-label="Retirer">${icon("close")}</button></div>`).join("")}
    ${rangs.map((x) => `<div class="cg-m${C.livree(x) ? " fait" : ""}"><button class="cg-n" data-cg="${x.mien ? "nom:" + esc(x.k) : ""}"${x.mien ? "" : " disabled"}><b><em class="num">${x.scu} SCU</em> ${esc(x.q)}</b><small>${esc(x.t ? titreLu(x.t) : "Ajoutée par toi")}</small></button>
      ${C.livree(x) ? `<span class="cg-ok">${icon("check")}LIVRÉE</span>` : `${b("de", x.k, C.lieuCourt(x.de), "Où ?")}${icon("chevron")}${b("vers", x.k, C.lieuCourt(x.vers), x.vague ? esc(x.vague) + " : où ?" : "Où ?")}${b("max", x.k, enCaisses(C.caissesDe(x).length), "")}`}<button class="btn icon-only ghost" data-cg="retire:${esc(x.k)}" aria-label="Retirer">${icon("close")}</button></div>`).join("")}`);
}
async function prends(slug) { const r = await C.choisisVaisseau(slug); if (r && !r.ok) toast(`Soute illisible : ${r.msg || "fiche introuvable"}`, "warn"); }
export async function choisitVaisseau() {
  const d = await hangar().catch(() => null), l = new Map(), v = C.vaisseau();
  if (d) for (const [f, nom] of [...d.vaisseaux.map((x) => [x.f, titre(x)]), ...d.prets.map((p) => [p.f, p.f.nom])]) if (f && f.scuMax > 0 && f.jeu !== false && !l.has(f.slug)) l.set(f.slug, { id: f.slug, label: nom, sub: `${nom !== f.nom ? f.nom + " · " : ""}${f.scuMax} SCU${f.scuMax > f.scu ? " avec module" : ""}`, icon: "ship" });
  const r = await choose({ title: "Dans quel vaisseau ?", ico: "ship", search: l.size > 10, value: v && v.slug, items: [{ id: "_", label: "Celui que je pilote", sub: "Helm suit le vaisseau où tu t'installes", icon: "nav" }, ...l.values(), { id: "autre", label: "Un autre vaisseau", sub: "Tous ceux du jeu", icon: "search" }] });
  if (r == null) return;
  if (r !== "autre") return prends(r === "_" ? "" : r);
  const m = await H.hangar.modeles().catch(() => null); if (!m || !m.ok) return toast((m && m.msg) || "Liste introuvable", "warn");
  const x = await choose({ title: "Quel vaisseau ?", ico: "ship", search: true, items: m.l.map((y) => ({ id: y.slug, label: y.nom, sub: y.marque })) });
  if (x) return prends(x);
}

// ------------------------------------------------------------------ l'écran
function dessine() {
  if (!root || !visible) return;
  const v = C.vaisseau(), p = C.PORTES.find((x) => x[0] === C.porteDe());
  onglets(vue); setHidden(q(".cg-carte"), !C.enCours()); setHidden(q(".cg-tour"), vue !== "tour"); setHidden(q(".cg-mis"), vue !== "missions"); setHidden(q(".cg-porte"), !v || !v.total); const montages = v ? C.montages() : [], monte = montages.find((x) => x.id === C.moduleDe()); setHidden(q(".cg-module"), montages.length < 2);
  setHtml(q(".cg-ship"), `<small>VAISSEAU</small><b>${v ? esc(v.nom) + (v.total ? ` · ${v.total} SCU` : "") : "À choisir"}</b>${icon("chevron")}`); setHtml(q(".cg-porte"), `<small>PORTE</small><b>${p[1]}</b>${icon("chevron")}`); setHtml(q(".cg-module"), `<small>MODULE</small><b>${monte ? esc(monte.nom) : ""}</b>${icon("chevron")}`);
  if (vue !== "tour") return dessineMissions();
  dessineTour();
  // Les textes du dessin gardent leur taille à l'écran : il se refait quand sa place change
  const f = q(".cg-3d figure"), la = f ? [f.clientWidth, f.clientHeight] : taille; if (la[0] > 50 && la.some((x, i) => Math.abs(x - taille[i]) > 12)) { taille = la; dessineTour(); }
}
function va(v) { vue = v; mem.set("cargo.vue", v); dessine(); }
function mount(el) {
  root = el;
  el.innerHTML = `<div class="sp-head cg-head"><div class="cg-tabs"></div><button class="btn primary" data-cg="ajoute">${icon("plus")}<span>AJOUTER</span></button><button class="btn cg-carte" data-cg="carte" hidden>${icon("map")}<span>SUR LA CARTE</span></button><span class="grow"></span><button class="btn cg-h2 cg-ship" data-cg="vaisseau"></button><button class="btn cg-h2 cg-module" data-cg="module" hidden></button><button class="btn cg-h2 cg-porte" data-cg="porte"></button></div>
    <div class="cg-tour"><div class="card cg-arrets scroll"></div><div class="card cg-soute"></div></div><div class="card cg-mis scroll" hidden><div class="cg-ml"></div></div>`;
  onglets = segmented(q(".cg-tabs"), [{ id: "tour", label: "TOURNÉE", icon: "map" }, { id: "missions", label: "LIVRAISONS", icon: "crate" }], vue, va);
  onTap(el, "[data-cg]", async (b) => {
    const [a, k] = b.dataset.cg.split(/:(.*)/s), x = k && C.livraisons().find((y) => y.k === k);
    if (a === "missions") return va("missions");
    if (a === "carte") return bus.emit("go", { id: "carte", manual: true, view: "tournee" });
    if (a === "vaisseau") return choisitVaisseau();
    if (a === "porte") return choisitPorte();
    if (a === "module") return choisitModule();
    if (a === "loupe") { loupe = k === "-1" && C.guide() < 0 ? null : Number(k); return dessine(); }
    if (a === "ferme") return C.ferme(Number(k));
    if (a === "voir") { vu = Number(k); loupe = null; return dessine(); }
    if (a === "tourne") { tour = (tour + 1) % 4; mem.set("cargo.angle", tour); return dessine(); }
    if (loupe >= 0) loupe = null; // la caisse d'après est peut-être dans une autre soute
    if (a === "caisse") return C.guideVers(Number(k) === C.guide() ? -1 : Number(k));
    if (a === "suivante") return C.guideVers(C.guide() + 1);
    if (a === "fait") { vu = -1; C.fait(); return bus.emit("cargo-fait"); }
    if (a === "defait") { vu = -1; return C.defait(); }
    if (a === "neuve") { vu = -1; C.recommence(); return va("missions"); }
    if (a === "ajoute") return transport();
    if (a === "complete") return transport({ id: k, titre: "Ce que cette mission transporte" });
    if (a === "retire") { const t = C.tour(), la = x && t && C.aBord().some((c) => t.lots[c.lot].k === k); if (la && !(await confirmHold({ title: "Retirer cette livraison ?", text: "Ses caisses sont à bord : Helm ne les comptera plus.", label: "Maintenir pour retirer" }))) return; return C.retire(k); }
    if (!x) return;
    if (a === "nom") { const m = await marchandise(x), n = m && await quantite({ q: m.q, scu: m.scu || x.scu }); if (n) C.regle(k, { q: m.q, scu: n }); return; }
    if (a === "de" || a === "vers") { const r = await lieu(a === "de" ? "Où est-ce que ça se ramasse ?" : "Où est-ce que ça se livre ?", x[a]); if (r) C.regle(k, { [a]: r }); return; }
    if (a === "max") { const r = await fenetreCaisses(x, x.mien); if (r) C.regle(k, r); }
  });
  bus.on("cargo", () => { if (visible) dessine(); });
}

export default {
  id: "cargo",
  mount,
  // Vue demandée par Iris ou une fenêtre : « tour » ou « missions »
  show({ view } = {}) { visible = true; vu = -1; if (view === "tour" || view === "missions") vue = view; dessine(); C.relit(); const f = C.prepare(); if (f) transport(f); },
  hide() { visible = false; },
  frame() {},
};
