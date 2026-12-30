// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Écran HANGAR : tes vaisseaux du site RSI, leur valeur, et ceux que le jeu te prête en attendant. La liste vient du fichier
// que tu exportes toi-même (services/hangar.js), et ceux que tu achètes en jeu, tu les ajoutes ici ; les heures, les crashs et
// les gains viennent de tes journaux de vol et de tes sessions (core/flightlog.js, core/session.js) ; les prix en dollars, les prêts, les images et les
// modèles 3D viennent de FleetYards, les boutiques du jeu et leurs prix viennent d'UEX (services/prix.js).
import { icon } from "../core/icons.js";
import { tap, onTap } from "../core/touch.js";
import { esc, mem, setHtml, bus, HELM, WEB, EN } from "../core/util.js";
import { toast, refus, segmented, sheet, confirmHold, choose, numpad } from "../core/ui.js";
import { charge, oublie, nb, titre, auec, heures } from "../core/flotte.js";
import * as V3D from "./hangar3d.js";
import { cle } from "../core/equip.js";
import { ouvre as equipement, resume } from "./equipement.js";
import * as REG from "./fiche-vaisseau.js";
import { offres as lignesOffres } from "./acheter.js";
import { store } from "../core/store.js";
import { lieux } from "../data/decks.js";

const H = window.helm;
const VUES = [{ id: "flotte", label: "FLOTTE", icon: "cube" }, { id: "liste", label: "LISTE", icon: "grid" }, { id: "prets", label: "PRÊTS", icon: "transfer" }];
let bilan = null; // tes vols et tes gains avec chaque vaisseau
let root = null, visible = false, d = null, etat = null, onglet = () => {}, veille = 0, enCours = false;
let vue = VUES.some((v) => v.id === mem.get("hangar.vue", "")) ? mem.get("hangar.vue") : "flotte", choix = 0, choixPret = 0;
const q = (s) => root.querySelector(s);
const usd = (n) => (n == null ? "?" : EN ? "$" + nb(n) : nb(n) + " $");
// « 10 ans », « 6 mois » : écrit dans la langue d'aujourd'hui, même si la liste a été lue dans l'autre
const duree = (a) => { const m = /^(\d+) (an|year|mois|month)/i.exec(a); if (!m) return a; const n = +m[1], ans = /^[ay]/i.test(m[2]); return n + (EN ? (ans ? " YEAR" : " MONTH") + (n > 1 ? "S" : "") : ans ? (n > 1 ? " ANS" : " AN") : " MOIS"); };
const date = (s) => (s ? s.split("-").reverse().join("/") : "");
const quand = (at) => { const x = new Date(at), h = x.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); return x.toDateString() === new Date().toDateString() ? `aujourd'hui à ${h}` : `le ${x.toLocaleDateString("fr-FR")} à ${h}`; };
const image = (f) => (f ? `<img src="${HELM}vues/${esc(f.slug)}.webp" alt="" loading="lazy">` : icon("ship"));

// ------------------------------------------------------------------ guide : l'extension, l'export, le fichier
function guide() {
  if (WEB) return `<p class="hg-note">Ça se fait sur le PC : ouvre HANGAR dans Helm et joins ton fichier. Tes vaisseaux arrivent ici tout seuls.</p>`;
  const e = etat || {}, pas = e.export ? 3 : e.extension ? 2 : 1;
  const carte = (n, ico, t, texte, boutons, fait) => `<div class="card hg-pas${n === pas ? " on" : ""}${fait ? " fait" : ""}"><div class="hg-pas-h"><b class="num">${fait ? icon("check") : n}</b><h3>${t}</h3>${icon(ico)}</div><p>${texte}</p><div class="hg-pas-b">${boutons}</div></div>`;
  const b = (a, ico, t, fort) => `<button class="btn ${fort ? "primary" : "ghost"}" data-a="${a}">${icon(ico)}<span>${t}</span></button>`;
  return `<div class="hg-guide">
    ${carte(1, "download", "L'extension", e.extension ? "Star Citizen Hangar XPLORer est installée dans ton navigateur." : "Il te faut l'extension <b>Star Citizen Hangar XPLORer</b>. Elle est gratuite et faite par la communauté. Helm la reconnaît dans Chrome, Edge, Brave et Vivaldi. Ailleurs, passe à l'étape 2.", b("site:extension", "link", "Ouvrir sa page", pas === 1), e.extension)}
    ${carte(2, "rocket", "L'export", "Connecte-toi au site RSI et ouvre <b>My Hangar</b>. Laisse tous tes pledges s'afficher, puis touche <b>Download JSON</b>, en haut de la liste.", b("site:compte", "link", "Ouvrir My Hangar", pas === 2), !!e.export)}
    ${carte(3, "upload", "Le fichier", e.export ? `Trouvé dans Téléchargements : <b>${esc(e.export.nom)}</b>, ${quand(e.export.at)}.` : "Pas encore de fichier dans Téléchargements. Il s'appelle <b>shiplist.json</b>, et Helm le verra arriver tout seul.", (e.export ? b("prendre", "check", "Prendre ce fichier", true) : "") + b("joindre", "search", e.export ? "Un autre" : "Joindre le fichier", false), false)}
  </div><p class="hg-note">Helm ne se connecte pas au site RSI : il lit seulement ce fichier, et le garde sur ce PC. Refais un export quand ton hangar change.</p>${d ? "" : `<div class="hg-ajout">${b("achat", "cart", "Ajouter un vaisseau acheté en jeu", false)}</div>`}`;
}
async function action(a) {
  if (a.startsWith("site:")) return H.hangar.site(a.slice(5));
  if (a === "achat") return ajoute();
  if (a.startsWith("oui:")) return ajoute(a.slice(4));
  if (a.startsWith("non:")) { await H.hangar.refuser(a.slice(4)); return recharge(); }
  if (enCours) return;
  enCours = true;
  const r = await (a === "prendre" ? H.hangar.prendre() : H.hangar.joindre()).catch((e) => ({ ok: false, msg: e.message }));
  enCours = false;
  if (r.canceled || refus(r, "Fichier refusé")) return;
  toast(`${r.n} ${r.n > 1 ? "vaisseaux" : "vaisseau"} dans ton hangar`, "ok");
  if (fermer) fermer(true);
  choix = choixPret = 0;
  await recharge(true);
}
// Le même guide dans une fenêtre, pour remettre à jour un hangar déjà joint
let fermer = null;
function miseAJour() {
  sheet({
    title: "Mettre à jour mon hangar", ico: "refresh", size: "full", cls: "hg-sheet", onClose: () => { fermer = null; },
    body: (el, close) => { fermer = close; el.innerHTML = guide(); onTap(el, "[data-a]", (x) => action(x.dataset.a)); },
    actions: [{ label: "Retirer mon hangar", kind: "danger", onTap: async () => {
      if (!(await confirmHold({ title: "Retirer ton hangar ?", text: "Helm oublie la liste de tes vaisseaux. Ton fichier, ton compte RSI, les vaisseaux achetés en jeu et le loadout que tu as noté ne changent pas.", label: "Maintenir pour retirer" }))) return;
      await H.hangar.oublier(); oublie(); if (fermer) fermer(true); d = null; await recharge(true);
    } }],
  });
}

// ------------------------------------------------------------------ vaisseaux achetés en jeu
// Le site RSI ne les connaît pas, et les journaux du jeu ne disent plus ce que tu achètes (depuis la 5.0) : tu les ajoutes,
// ou Helm te pose la question quand il t'a vu voler dans un vaisseau qui n'est pas dans ton hangar.
async function ajoute(slug = "") {
  const r = await H.hangar.modeles().catch((e) => ({ ok: false, msg: e.message }));
  if (refus(r, "Liste des vaisseaux indisponible")) return;
  if (!slug) slug = await choose({ title: "Quel vaisseau as-tu acheté en jeu ?", ico: "cart", search: true, items: r.l.map((m) => ({ id: m.slug, label: m.nom, sub: m.marque, icon: "ship" })) });
  const m = r.l.find((x) => x.slug === slug);
  if (!m) return;
  // Le prix du marché pour commencer ; tu le corriges sur sa fiche si tu l'as eu à un autre prix
  const v = await H.prix.vaisseau(m.nom, []).catch(() => null), prix = v && v.ok && v.f && v.f.offres[0] ? v.f.offres[0].prix : m.auec;
  const a = await H.hangar.acheter(slug, prix).catch((e) => ({ ok: false, msg: e.message }));
  if (refus(a, "Ajout refusé")) return;
  toast(m.nom + " ajouté à ton hangar", "ok");
  await recharge(true);
  const i = d ? d.vaisseaux.findIndex((x) => x.achat && x.achat.id === a.id) : -1;
  if (i >= 0) ouvre(i);
}
async function changePrix(a) {
  const n = await numpad({ title: "Prix payé, en aUEC", value: a.prix ?? "", max: 1e10, ico: "cart" });
  if (n && !refus(await H.hangar.payer(a.id, n.value), "Prix refusé")) recharge(true);
}
async function retire(v) {
  if (!(await confirmHold({ title: `Retirer ${titre(v)} ?`, text: "Vendu, ou ajouté par erreur : il sort de ton hangar dans Helm. Rien ne change dans le jeu.", label: "Maintenir pour retirer" }))) return;
  await H.hangar.retirer(v.achat.id); choix = 0; await recharge(true);
}
// « Tu as volé 3 fois en Cutter… » : une question à la fois, sur cet écran seulement
function question() {
  const x = bilan && bilan.ok && bilan.inconnus[0];
  return x ? `${icon("cart")}<p>Tu as volé ${x.vols > 1 ? x.vols + " fois" : ""} en <b>${esc(x.nom)}</b>, absent de ton hangar. Acheté en jeu ?</p><button class="btn primary" data-a="oui:${esc(x.slug)}">${icon("check")}<span>Oui</span></button><button class="btn ghost" data-a="non:${esc(x.slug)}">${icon("close")}<span>Non, prêté ou loué</span></button>` : "";
}
// Tes vols avec ce modèle : heures, crashs, gains
function vols(f) {
  const x = f && bilan && bilan.ok && bilan.l[f.slug];
  if (!x || (!x.vols && x.gagne == null)) return "";
  const c = (n, t, cls = "") => `<div class="${cls}"><b class="num">${n}</b><small>${t}</small></div>`;
  return `<div class="bp-sec">TES VOLS AVEC LUI</div><div class="hg-vols">${c(heures(x.s), "EN VOL")}${c(nb(x.vols), x.vols > 1 ? "VOLS" : "VOL")}${c(nb(x.crashs), x.crashs > 1 ? "CRASHS" : "CRASH", x.crashs ? "bad" : "")}${x.gagne != null ? c(auec(x.gagne).replace(" aUEC", ""), "aUEC GAGNÉS", "ok") : ""}</div>`;
}

// ------------------------------------------------------------------ liste, fiche et prêts
const lignes = () => (vue === "prets" ? d.prets.map((p) => ({ f: p.f, t: p.f.nom, s: "pour " + p.pour.map((i) => titre(d.vaisseaux[i])).join(", ") }))
  : d.vaisseaux.map((v) => ({ f: v.f, t: titre(v), s: (v.mien || v.petit ? v.nom : v.marque) + (v.achat ? " · acheté en jeu" : ""), dr: v.achat ? (v.achat.prix ? auec(v.achat.prix) : "") : v.f ? usd(v.f.usd) : "", nonJeu: v.f && !v.f.jeu })));
function fiche() {
  const kv = (k, v) => (v ? `<div class="kv"><span>${k}</span><b>${v}</b></div>` : "");
  const taille = (f) => (f.dim && f.dim[0] ? kv("Longueur", nb(f.dim[0]) + " m") : "") + (f.scuMax ? kv("Soute", f.scuMax > f.scu ? (f.scu ? `${nb(f.scu)} SCU, ${nb(f.scuMax)} avec module` : `${nb(f.scuMax)} SCU avec module`) : nb(f.scu) + " SCU") : "") + (f.equipage && f.equipage !== "0" ? kv("Équipage", esc(f.equipage)) : "");
  if (vue === "prets") {
    const p = d.prets[choixPret]; if (!p) return "";
    return `<div class="hg-f-h"><h3>${esc(p.f.nom)}</h3><small>${esc(p.f.marque || "")}</small></div><div class="hg-f-p"><span class="pill acc">EN PRÊT</span></div>${boutonEquip({ p: choixPret })}${vols(p.f)}
      <div class="hg-vente">${ouAcheter(p.f)}</div>
      <div class="bp-sec">GRÂCE À</div>${p.pour.map((i) => `<button class="hg-lie" data-v="${i}">${image(d.vaisseaux[i].f)}<span>${esc(titre(d.vaisseaux[i]))}</span>${icon("chevron")}</button>`).join("")}
      <div class="hg-kv">${taille(p.f)}</div>`;
  }
  const v = d.vaisseaux[choix], f = v.f, lot = d.vaisseaux.filter((x) => x.lot === v.lot).length;
  const sous = v.mien || v.petit ? `${v.nom} · ${v.marque}` : v.marque;
  if (v.achat) return `<div class="hg-f-h"><h3>${esc(titre(v))}</h3><small>${esc(sous)}</small></div>
    <div class="hg-f-p"><span class="pill ok">ACHETÉ EN JEU</span></div>${f ? boutonEquip({ i: choix }) : ""}${vols(f)}
    <div class="hg-kv"><button class="kv hg-prix" data-prix="1"><span>Prix payé</span><b>${v.achat.prix ? auec(v.achat.prix) : "à noter"}${icon("edit")}</b></button>${kv("Ajouté le", date(v.date))}${f ? taille(f) : ""}</div>
    ${f ? `<div class="hg-vente">${ouAcheter(f)}</div>` : ""}
    <button class="btn ghost hg-retire" data-retire="1">${icon("trash")}<span>Vendu, ou à retirer</span></button>`;
  const prets = f ? f.prets.map((s) => d.prets.findIndex((p) => p.f.slug === s)).filter((i) => i >= 0) : [];
  return `<div class="hg-f-h"><h3>${esc(titre(v))}</h3><small>${esc(sous)}</small></div>
    <div class="hg-f-p">${f ? (f.jeu ? `<span class="pill ok">EN JEU</span>` : `<span class="pill warn">PAS ENCORE EN JEU</span>`) : `<span class="pill">SANS FICHE</span>`}${v.assurance ? `<span class="pill">${icon("shields")}${v.assurance === "vie" ? "ASSURÉ À VIE" : esc(duree(v.assurance).toUpperCase()) + " D'ASSURANCE"}</span>` : ""}</div>${f && f.jeu ? boutonEquip({ i: choix }) : ""}${vols(f)}
    ${f && f.jeu ? `<div class="hg-vente">${ouAcheter(f)}</div>` : ""}
    ${prets.length ? `<div class="bp-sec">${f.jeu ? "PRÊTÉ AVEC" : "PRÊTÉ EN ATTENDANT"}</div>${prets.map((i) => `<button class="hg-lie" data-p="${i}">${image(d.prets[i].f)}<span>${esc(d.prets[i].f.nom)}</span>${icon("chevron")}</button>`).join("")}` : ""}
    <div class="hg-kv">${kv(lot > 1 ? `Pack de ${lot} vaisseaux` : "Ton pledge", v.valeur == null ? "" : usd(v.valeur))}${kv("Boutique RSI", f && f.usd ? usd(f.usd) : "")}${kv("Pris le", date(v.date))}${f ? taille(f) : ""}</div>`;
}
// Vaisseau déjà en jeu, à toi ou prêté : son équipement
function boutonEquip(x) {
  const s = resume(cle(d, x)), f = (x.p != null ? d.prets[x.p] : d.vaisseaux[x.i]).f;
  return `<button class="hg-lie hg-eq" data-eq="1">${icon("workshop")}<span>Loadout${s ? `<small>${s}</small>` : ""}</span>${icon("chevron")}</button>
    <button class="hg-lie hg-eq" data-dem="1">${icon("cog")}<span>Réglages du vaisseau<small>${esc(REG.resume(f.slug))}</small></span>${icon("chevron")}</button>`;
}
// Son nom, son énergie et ses écrans du cockpit. Réglés par modèle, sauf le nom : en jeu, deux Prospector se ressemblent
function reglages() {
  const pret = vue === "prets", v = pret ? d.prets[choixPret] : d.vaisseaux[choix];
  if (v && v.f) REG.ouvre({ m: v.f.slug, nom: pret ? v.f.nom : titre(v), d, i: pret ? null : choix }, () => { if (visible && vue !== "flotte") { dessineListe(); choisi(false); } });
}
// Où l'acheter en jeu, et à quel prix (prix relevés par les joueurs, UEX). Demandé une fois par vaisseau et par ouverture.
const ventes = new Map(); // slug → fiche de prix, null si personne ne le vend, ou un texte si les prix ne répondent pas
function ouAcheter(f) {
  if (!f || !f.jeu) return "";
  const v = ventes.get(f.slug), titre = `<div class="bp-sec">OÙ L'ACHETER EN JEU, EN aUEC</div>`;
  if (v === undefined) return titre + `<p class="hg-ou dim">Prix en cours…</p>`;
  if (typeof v === "string") return titre + `<p class="hg-ou dim">${esc(v)}</p>`;
  if (!v) return titre + `<p class="hg-ou dim">Aucun vendeur connu en jeu${f.auec ? `, prix indicatif : ${nb(f.auec)} aUEC` : ""}.</p>`;
  return titre + `<div class="hg-ou">${lignesOffres(v, 4, true)}</div>`;
}
async function chercheVente(f) {
  if (!f || !f.jeu || typeof ventes.get(f.slug) === "object") return;
  const r = await H.prix.vaisseau(f.nom, lieux(store.frame)).catch((e) => ({ ok: false, msg: e.message }));
  ventes.set(f.slug, r && r.ok ? r.f || null : "Prix indisponibles : UEX ne répond pas.");
  const ici = (lignes()[selection()] || {}).f, el = q(".hg-vente");
  if (el && ici && ici.slug === f.slug) el.innerHTML = ouAcheter(f);
}
function equipe(x, courses) {
  const v = x.p != null ? d.prets[x.p] : d.vaisseaux[x.i];
  if (v && v.f && (x.p != null || v.f.jeu)) equipement(cle(d, x), v.f, x.p != null ? v.f.nom : titre(v), courses, () => visible && vue !== "flotte" && choisi());
}
function selection() { return vue === "prets" ? choixPret : choix; }
function dessineListe() {
  const l = lignes(), s = selection();
  q(".hg-liste").innerHTML = l.length ? l.map((x, i) => `<button class="hg-l${i === s ? " on" : ""}" data-l="${i}"><span class="hg-img">${image(x.f)}</span><span class="hg-t"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${x.nonJeu ? `<i class="hg-non">PAS EN JEU</i>` : ""}${x.dr ? `<span class="num">${x.dr}</span>` : ""}</button>`).join("")
    : `<div class="empty">${icon("check")}<p>${d.erreur ? "Fiches indisponibles pour l'instant." : "Aucun prêt : tous tes vaisseaux sont en jeu."}</p></div>`;
  choisi(false);
}
function choisi(defile = true) {
  const s = selection();
  for (const b of root.querySelectorAll(".hg-l")) { const on = Number(b.dataset.l) === s; b.classList.toggle("on", on); if (on && !defile) b.scrollIntoView({ block: "nearest" }); }
  q(".hg-fiche").innerHTML = fiche(); q(".hg-fiche").scrollTop = 0;
  const f = (lignes()[s] || {}).f, m = q(".hg-3d .hg-msg");
  chercheVente(f);
  V3D.montre(q(".hg-3d"));
  if (!f || !f.modele) { V3D.rien(); setHtml(m, f ? "Pas de modèle 3D pour ce vaisseau" : ""); return; }
  setHtml(m, "Chargement du modèle…");
  V3D.seul(f).then((r) => { if (((lignes()[selection()] || {}).f || {}).slug === f.slug) setHtml(m, r === true ? "" : esc("Modèle indisponible : " + r)); });
}
function dessine() {
  const a = !!d;
  q(".hg-vide").hidden = a; q(".fab-top").hidden = !a;
  q(".hg-flotte").hidden = !a || vue !== "flotte"; q(".hg-deux").hidden = !a || vue === "flotte";
  if (!a) { V3D.cache(); setHtml(q(".hg-vide"), etat ? `<div class="hg-titre"><h2>MON HANGAR</h2><p>Tes vaisseaux, leur valeur et leurs prêts${WEB ? "" : ", en trois étapes"}.</p></div>${guide()}` : ""); return; }
  const nonJeu = d.vaisseaux.filter((v) => v.f && !v.f.jeu).length, achats = d.vaisseaux.length - d.pledges;
  setHtml(q(".hg-question"), question());
  setHtml(q(".hg-comptes"), `<div><b class="num">${d.vaisseaux.length}</b><small>${d.vaisseaux.length > 1 ? "VAISSEAUX" : "VAISSEAU"}</small></div>${achats ? `<div><b class="num">${achats}</b><small>ACHETÉ${achats > 1 ? "S" : ""}</small></div>` : ""}${nonJeu ? `<div><b class="num">${nonJeu}</b><small>PAS EN JEU</small></div>` : ""}${d.prets.length ? `<div><b class="num">${d.prets.length}</b><small>EN PRÊT</small></div>` : ""}${d.pledges ? `<div><b class="num">${usd(d.valeur)}</b><small>PLEDGES</small></div>` : ""}${d.boutique ? `<div><b class="num">${usd(d.boutique)}</b><small>BOUTIQUE</small></div>` : ""}`);
  setHtml(q(".hg-neuf"), etat && etat.neuf ? `<button class="btn primary" data-a="prendre">${icon("download")}<span>Nouvel export</span></button>` : "");
  onglet(vue);
  if (d.erreur) toast("Fiches FleetYards : " + d.erreur, "warn");
  if (vue !== "flotte") return dessineListe();
  V3D.montre(q(".hg-3dtout"), q(".hg-noms"));
  const l = d.vaisseaux.map((v) => ({ ...(v.f || { slug: "", nom: v.nom, dim: null, modele: 0 }), titre: titre(v) }));
  V3D.flotte(l, ouvre);
}
function ouvre(i) { choix = i; vue = "liste"; mem.set("hangar.vue", vue); dessine(); }
function change(v) { vue = v; mem.set("hangar.vue", v); dessine(); }

async function recharge(force = false) {
  etat = await H.hangar.etat().catch(() => ({}));
  if (etat.joint || etat.enJeu !== "|0") d = await charge(force).catch((e) => { toast("Hangar illisible : " + e.message, "warn"); return null; }); else d = null;
  bilan = d ? await H.hangar.bilan().catch(() => null) : null;
  if (d) { choix = Math.min(choix, d.vaisseaux.length - 1); choixPret = Math.max(0, Math.min(choixPret, d.prets.length - 1)); }
  if (visible) dessine();
}
// L'extension s'installe, l'export arrive : l'écran le voit sans rien toucher
async function surveille() {
  if (!visible || enCours) return;
  const e = await H.hangar.etat().catch(() => null), cle = (x) => x && JSON.stringify([x.extension, x.export, x.neuf, x.joint, x.at, x.enJeu]);
  if (!e || cle(e) === cle(etat)) return;
  if (etat && (e.joint !== etat.joint || e.at !== etat.at || e.enJeu !== etat.enJeu)) { oublie(); return recharge(true); } // joint ou retiré sur un autre écran
  etat = e;
  if (fermer) { const g = document.querySelector(".hg-sheet .sheet-body"); if (g) g.innerHTML = guide(); }
  if (!d) dessine(); else setHtml(q(".hg-neuf"), etat.neuf ? `<button class="btn primary" data-a="prendre">${icon("download")}<span>Nouvel export</span></button>` : "");
}

function mount(el) {
  root = el;
  el.innerHTML = `
  <div class="fab-top hg-top" hidden><div class="hg-onglets"></div><div class="hg-comptes"></div><span class="grow"></span><div class="hg-neuf"></div>
    <button class="btn ghost hg-plus">${icon("plus")}<span>Acheté en jeu</span></button>
    <button class="btn ghost hg-sessions">${icon("history")}<span>Sessions</span></button>
    <button class="btn ghost hg-maj" aria-label="Mettre à jour mon hangar">${icon("refresh")}<span>Mettre à jour</span></button></div>
  <div class="hg-question"></div>
  <div class="sp-body hg-vide scroll"></div>
  <div class="sp-body hg-flotte card" hidden><div class="hg-3dtout"><div class="hg-noms"></div></div><p class="hg-aide">Tous à la même échelle. Touche un vaisseau pour le voir seul, glisse pour tourner, pince pour zoomer.</p></div>
  <div class="sp-body hg-deux" hidden><div class="hg-liste scroll"></div><div class="hg-3d card"><p class="hg-msg"></p></div><div class="hg-fiche card scroll"></div></div>`;
  onglet = segmented(q(".hg-onglets"), VUES, vue, change);
  tap(q(".hg-maj"), miseAJour);
  tap(q(".hg-plus"), () => ajoute());
  tap(q(".hg-sessions"), () => bus.emit("revoir-session"));
  onTap(q(".hg-question"), "[data-a]", (b) => action(b.dataset.a));
  onTap(q(".hg-vide"), "[data-a]", (b) => action(b.dataset.a));
  onTap(q(".hg-neuf"), "[data-a]", (b) => action(b.dataset.a));
  onTap(q(".hg-noms"), "[data-hg]", (b) => ouvre(Number(b.dataset.hg)));
  onTap(q(".hg-liste"), "[data-l]", (b) => { const i = Number(b.dataset.l); if (vue === "prets") choixPret = i; else choix = i; choisi(); });
  onTap(q(".hg-fiche"), "[data-v],[data-p],[data-eq],[data-dem],[data-prix],[data-retire]", (b) => { if (b.dataset.dem) reglages(); else if (b.dataset.prix) changePrix(d.vaisseaux[choix].achat); else if (b.dataset.retire) retire(d.vaisseaux[choix]); else if (b.dataset.eq) equipe(vue === "prets" ? { p: choixPret } : { i: choix }); else if (b.dataset.v != null) { choix = Number(b.dataset.v); change("liste"); } else { choixPret = Number(b.dataset.p); change("prets"); } });
  // Pas d'image pour ce vaisseau (ou pas de réseau) : le dessin d'un vaisseau à la place
  el.addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.outerHTML = icon("ship"); }, true);
}

export default {
  id: "hangar",
  mount,
  // Vue demandée par Iris : « prets », « liste », « v:3 » pour un vaisseau, « e:p0 » ou « e:v3 » pour son équipement, « c:… » pour ses courses
  show({ view } = {}) {
    visible = true;
    const m = /^v:(\d+)$/.exec(view || ""), e = /^([ec]):([vp])(\d+)$/.exec(view || "");
    if (m) { choix = Number(m[1]); vue = "liste"; } else if (e) { if (e[2] === "p") { choixPret = Number(e[3]); vue = "prets"; } else { choix = Number(e[3]); vue = "liste"; } } else if (VUES.some((v) => v.id === view)) vue = view;
    recharge().then(() => { if (e && d && visible) equipe(e[2] === "p" ? { p: choixPret } : { i: choix }, e[1] === "c"); }); clearInterval(veille); veille = setInterval(surveille, 3000);
  },
  hide() { visible = false; ventes.clear(); clearInterval(veille); V3D.cache(); },
  frame() {},
};
