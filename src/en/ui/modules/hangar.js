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
const VUES = [{ id: "flotte", label: "FLEET", icon: "cube" }, { id: "liste", label: "LIST", icon: "grid" }, { id: "prets", label: "LOANERS", icon: "transfer" }];
let bilan = null; // tes vols et tes gains avec chaque vaisseau
let root = null, visible = false, d = null, etat = null, onglet = () => {}, veille = 0, enCours = false;
let vue = VUES.some((v) => v.id === mem.get("hangar.vue", "")) ? mem.get("hangar.vue") : "flotte", choix = 0, choixPret = 0;
const q = (s) => root.querySelector(s);
const usd = (n) => (n == null ? "?" : EN ? "$" + nb(n) : nb(n) + " $");
// « 10 ans », « 6 mois » : écrit dans la langue d'aujourd'hui, même si la liste a été lue dans l'autre
const duree = (a) => { const m = /^(\d+) (an|year|mois|month)/i.exec(a); if (!m) return a; const n = +m[1], ans = /^[ay]/i.test(m[2]); return n + (EN ? (ans ? " YEAR" : " MONTH") + (n > 1 ? "S" : "") : ans ? (n > 1 ? " ANS" : " AN") : " MOIS"); };
const date = (s) => (s ? s.split("-").reverse().join("/") : "");
const quand = (at) => { const x = new Date(at), h = x.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); return x.toDateString() === new Date().toDateString() ? `today at ${h}` : `on ${x.toLocaleDateString("en-GB")} at ${h}`; };
const image = (f) => (f ? `<img src="${HELM}vues/${esc(f.slug)}.webp" alt="" loading="lazy">` : icon("ship"));

// ------------------------------------------------------------------ guide : l'extension, l'export, le fichier
function guide() {
  if (WEB) return `<p class="hg-note">This is done on the PC: open HANGAR in Helm and attach your file. Your ships arrive here by themselves.</p>`;
  const e = etat || {}, pas = e.export ? 3 : e.extension ? 2 : 1;
  const carte = (n, ico, t, texte, boutons, fait) => `<div class="card hg-pas${n === pas ? " on" : ""}${fait ? " fait" : ""}"><div class="hg-pas-h"><b class="num">${fait ? icon("check") : n}</b><h3>${t}</h3>${icon(ico)}</div><p>${texte}</p><div class="hg-pas-b">${boutons}</div></div>`;
  const b = (a, ico, t, fort) => `<button class="btn ${fort ? "primary" : "ghost"}" data-a="${a}">${icon(ico)}<span>${t}</span></button>`;
  return `<div class="hg-guide">
    ${carte(1, "download", "The extension", e.extension ? "Star Citizen Hangar XPLORer is installed in your browser." : "You need the <b>Star Citizen Hangar XPLORer</b> extension. It's free and made by the community. Helm recognizes it in Chrome, Edge, Brave and Vivaldi. Elsewhere, go to step 2.", b("site:extension", "link", "Open its page", pas === 1), e.extension)}
    ${carte(2, "rocket", "The export", "Sign in to the RSI site and open <b>My Hangar</b>. Let all your pledges load, then tap <b>Download JSON</b>, at the top of the list.", b("site:compte", "link", "Open My Hangar", pas === 2), !!e.export)}
    ${carte(3, "upload", "The file", e.export ? `Found in Downloads: <b>${esc(e.export.nom)}</b>, ${quand(e.export.at)}.` : "No file in Downloads yet. It's called <b>shiplist.json</b>, and Helm will spot it by itself.", (e.export ? b("prendre", "check", "Take this file", true) : "") + b("joindre", "search", e.export ? "Another one" : "Attach the file", false), false)}
  </div><p class="hg-note">Helm doesn't connect to the RSI site: it only reads this file, and keeps it on this PC. Export again when your hangar changes.</p>${d ? "" : `<div class="hg-ajout">${b("achat", "cart", "Add a ship bought in game", false)}</div>`}`;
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
  if (r.canceled || refus(r, "File rejected")) return;
  toast(`${r.n} ${r.n > 1 ? "ships" : "ship"} in your hangar`, "ok");
  if (fermer) fermer(true);
  choix = choixPret = 0;
  await recharge(true);
}
// Le même guide dans une fenêtre, pour remettre à jour un hangar déjà joint
let fermer = null;
function miseAJour() {
  sheet({
    title: "Update my hangar", ico: "refresh", size: "full", cls: "hg-sheet", onClose: () => { fermer = null; },
    body: (el, close) => { fermer = close; el.innerHTML = guide(); onTap(el, "[data-a]", (x) => action(x.dataset.a)); },
    actions: [{ label: "Remove my hangar", kind: "danger", onTap: async () => {
      if (!(await confirmHold({ title: "Remove your hangar?", text: "Helm forgets your list of ships. Your file, your RSI account, the ships bought in game and the loadout you noted don't change.", label: "Hold to remove" }))) return;
      await H.hangar.oublier(); oublie(); if (fermer) fermer(true); d = null; await recharge(true);
    } }],
  });
}

// ------------------------------------------------------------------ vaisseaux achetés en jeu
// Le site RSI ne les connaît pas, et les journaux du jeu ne disent plus ce que tu achètes (depuis la 5.0) : tu les ajoutes,
// ou Helm te pose la question quand il t'a vu voler dans un vaisseau qui n'est pas dans ton hangar.
async function ajoute(slug = "") {
  const r = await H.hangar.modeles().catch((e) => ({ ok: false, msg: e.message }));
  if (refus(r, "Ship list unavailable")) return;
  if (!slug) slug = await choose({ title: "Which ship did you buy in game?", ico: "cart", search: true, items: r.l.map((m) => ({ id: m.slug, label: m.nom, sub: m.marque, icon: "ship" })) });
  const m = r.l.find((x) => x.slug === slug);
  if (!m) return;
  // Le prix du marché pour commencer ; tu le corriges sur sa fiche si tu l'as eu à un autre prix
  const v = await H.prix.vaisseau(m.nom, []).catch(() => null), prix = v && v.ok && v.f && v.f.offres[0] ? v.f.offres[0].prix : m.auec;
  const a = await H.hangar.acheter(slug, prix).catch((e) => ({ ok: false, msg: e.message }));
  if (refus(a, "Not added")) return;
  toast(m.nom + " added to your hangar", "ok");
  await recharge(true);
  const i = d ? d.vaisseaux.findIndex((x) => x.achat && x.achat.id === a.id) : -1;
  if (i >= 0) ouvre(i);
}
async function changePrix(a) {
  const n = await numpad({ title: "Price paid, in aUEC", value: a.prix ?? "", max: 1e10, ico: "cart" });
  if (n && !refus(await H.hangar.payer(a.id, n.value), "Price rejected")) recharge(true);
}
async function retire(v) {
  if (!(await confirmHold({ title: `Remove ${titre(v)}?`, text: "Sold, or added by mistake: it leaves your hangar in Helm. Nothing changes in the game.", label: "Hold to remove" }))) return;
  await H.hangar.retirer(v.achat.id); choix = 0; await recharge(true);
}
// « Tu as volé 3 fois en Cutter… » : une question à la fois, sur cet écran seulement
function question() {
  const x = bilan && bilan.ok && bilan.inconnus[0];
  return x ? `${icon("cart")}<p>You've flown ${x.vols > 1 ? x.vols + " times" : ""} in a <b>${esc(x.nom)}</b>, which isn't in your hangar. Bought in game?</p><button class="btn primary" data-a="oui:${esc(x.slug)}">${icon("check")}<span>Yes</span></button><button class="btn ghost" data-a="non:${esc(x.slug)}">${icon("close")}<span>No, loaner or rental</span></button>` : "";
}
// Tes vols avec ce modèle : heures, crashs, gains
function vols(f) {
  const x = f && bilan && bilan.ok && bilan.l[f.slug];
  if (!x || (!x.vols && x.gagne == null)) return "";
  const c = (n, t, cls = "") => `<div class="${cls}"><b class="num">${n}</b><small>${t}</small></div>`;
  return `<div class="bp-sec">YOUR FLIGHTS WITH IT</div><div class="hg-vols">${c(heures(x.s), "IN FLIGHT")}${c(nb(x.vols), x.vols > 1 ? "FLIGHTS" : "FLIGHT")}${c(nb(x.crashs), x.crashs > 1 ? "CRASHES" : "CRASH", x.crashs ? "bad" : "")}${x.gagne != null ? c(auec(x.gagne).replace(" aUEC", ""), "aUEC EARNED", "ok") : ""}</div>`;
}

// ------------------------------------------------------------------ liste, fiche et prêts
const lignes = () => (vue === "prets" ? d.prets.map((p) => ({ f: p.f, t: p.f.nom, s: "for " + p.pour.map((i) => titre(d.vaisseaux[i])).join(", ") }))
  : d.vaisseaux.map((v) => ({ f: v.f, t: titre(v), s: (v.mien || v.petit ? v.nom : v.marque) + (v.achat ? " · bought in game" : ""), dr: v.achat ? (v.achat.prix ? auec(v.achat.prix) : "") : v.f ? usd(v.f.usd) : "", nonJeu: v.f && !v.f.jeu })));
function fiche() {
  const kv = (k, v) => (v ? `<div class="kv"><span>${k}</span><b>${v}</b></div>` : "");
  const taille = (f) => (f.dim && f.dim[0] ? kv("Length", nb(f.dim[0]) + " m") : "") + (f.scuMax ? kv("Cargo hold", f.scuMax > f.scu ? (f.scu ? `${nb(f.scu)} SCU, ${nb(f.scuMax)} with module` : `${nb(f.scuMax)} SCU with module`) : nb(f.scu) + " SCU") : "") + (f.equipage && f.equipage !== "0" ? kv("Crew", esc(f.equipage)) : "");
  if (vue === "prets") {
    const p = d.prets[choixPret]; if (!p) return "";
    return `<div class="hg-f-h"><h3>${esc(p.f.nom)}</h3><small>${esc(p.f.marque || "")}</small></div><div class="hg-f-p"><span class="pill acc">LOANER</span></div>${boutonEquip({ p: choixPret })}${vols(p.f)}
      <div class="hg-vente">${ouAcheter(p.f)}</div>
      <div class="bp-sec">THANKS TO</div>${p.pour.map((i) => `<button class="hg-lie" data-v="${i}">${image(d.vaisseaux[i].f)}<span>${esc(titre(d.vaisseaux[i]))}</span>${icon("chevron")}</button>`).join("")}
      <div class="hg-kv">${taille(p.f)}</div>`;
  }
  const v = d.vaisseaux[choix], f = v.f, lot = d.vaisseaux.filter((x) => x.lot === v.lot).length;
  const sous = v.mien || v.petit ? `${v.nom} · ${v.marque}` : v.marque;
  if (v.achat) return `<div class="hg-f-h"><h3>${esc(titre(v))}</h3><small>${esc(sous)}</small></div>
    <div class="hg-f-p"><span class="pill ok">BOUGHT IN GAME</span></div>${f ? boutonEquip({ i: choix }) : ""}${vols(f)}
    <div class="hg-kv"><button class="kv hg-prix" data-prix="1"><span>Price paid</span><b>${v.achat.prix ? auec(v.achat.prix) : "to add"}${icon("edit")}</b></button>${kv("Added on", date(v.date))}${f ? taille(f) : ""}</div>
    ${f ? `<div class="hg-vente">${ouAcheter(f)}</div>` : ""}
    <button class="btn ghost hg-retire" data-retire="1">${icon("trash")}<span>Sold, or to remove</span></button>`;
  const prets = f ? f.prets.map((s) => d.prets.findIndex((p) => p.f.slug === s)).filter((i) => i >= 0) : [];
  return `<div class="hg-f-h"><h3>${esc(titre(v))}</h3><small>${esc(sous)}</small></div>
    <div class="hg-f-p">${f ? (f.jeu ? `<span class="pill ok">IN GAME</span>` : `<span class="pill warn">NOT IN GAME YET</span>`) : `<span class="pill">NO DATA</span>`}${v.assurance ? `<span class="pill">${icon("shields")}${v.assurance === "vie" ? "LIFETIME INSURANCE" : esc(duree(v.assurance).toUpperCase()) + " OF INSURANCE"}</span>` : ""}</div>${f && f.jeu ? boutonEquip({ i: choix }) : ""}${vols(f)}
    ${f && f.jeu ? `<div class="hg-vente">${ouAcheter(f)}</div>` : ""}
    ${prets.length ? `<div class="bp-sec">${f.jeu ? "LOANED WITH IT" : "LOANED MEANWHILE"}</div>${prets.map((i) => `<button class="hg-lie" data-p="${i}">${image(d.prets[i].f)}<span>${esc(d.prets[i].f.nom)}</span>${icon("chevron")}</button>`).join("")}` : ""}
    <div class="hg-kv">${kv(lot > 1 ? `Pack of ${lot} ships` : "Your pledge", v.valeur == null ? "" : usd(v.valeur))}${kv("RSI store", f && f.usd ? usd(f.usd) : "")}${kv("Acquired on", date(v.date))}${f ? taille(f) : ""}</div>`;
}
// Vaisseau déjà en jeu, à toi ou prêté : son équipement
function boutonEquip(x) {
  const s = resume(cle(d, x)), f = (x.p != null ? d.prets[x.p] : d.vaisseaux[x.i]).f;
  return `<button class="hg-lie hg-eq" data-eq="1">${icon("workshop")}<span>Loadout${s ? `<small>${s}</small>` : ""}</span>${icon("chevron")}</button>
    <button class="hg-lie hg-eq" data-dem="1">${icon("cog")}<span>Ship settings<small>${esc(REG.resume(f.slug))}</small></span>${icon("chevron")}</button>`;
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
  const v = ventes.get(f.slug), titre = `<div class="bp-sec">WHERE TO BUY IT IN GAME, IN aUEC</div>`;
  if (v === undefined) return titre + `<p class="hg-ou dim">Fetching prices…</p>`;
  if (typeof v === "string") return titre + `<p class="hg-ou dim">${esc(v)}</p>`;
  if (!v) return titre + `<p class="hg-ou dim">No known seller in game${f.auec ? `, guide price: ${nb(f.auec)} aUEC` : ""}.</p>`;
  return titre + `<div class="hg-ou">${lignesOffres(v, 4, true)}</div>`;
}
async function chercheVente(f) {
  if (!f || !f.jeu || typeof ventes.get(f.slug) === "object") return;
  const r = await H.prix.vaisseau(f.nom, lieux(store.frame)).catch((e) => ({ ok: false, msg: e.message }));
  ventes.set(f.slug, r && r.ok ? r.f || null : "Prices unavailable: UEX isn't responding.");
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
  q(".hg-liste").innerHTML = l.length ? l.map((x, i) => `<button class="hg-l${i === s ? " on" : ""}" data-l="${i}"><span class="hg-img">${image(x.f)}</span><span class="hg-t"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span>${x.nonJeu ? `<i class="hg-non">NOT IN GAME</i>` : ""}${x.dr ? `<span class="num">${x.dr}</span>` : ""}</button>`).join("")
    : `<div class="empty">${icon("check")}<p>${d.erreur ? "Cards unavailable for now." : "No loaners: all your ships are in the game."}</p></div>`;
  choisi(false);
}
function choisi(defile = true) {
  const s = selection();
  for (const b of root.querySelectorAll(".hg-l")) { const on = Number(b.dataset.l) === s; b.classList.toggle("on", on); if (on && !defile) b.scrollIntoView({ block: "nearest" }); }
  q(".hg-fiche").innerHTML = fiche(); q(".hg-fiche").scrollTop = 0;
  const f = (lignes()[s] || {}).f, m = q(".hg-3d .hg-msg");
  chercheVente(f);
  V3D.montre(q(".hg-3d"));
  if (!f || !f.modele) { V3D.rien(); setHtml(m, f ? "No 3D model for this ship" : ""); return; }
  setHtml(m, "Loading the model…");
  V3D.seul(f).then((r) => { if (((lignes()[selection()] || {}).f || {}).slug === f.slug) setHtml(m, r === true ? "" : esc("Model unavailable: " + r)); });
}
function dessine() {
  const a = !!d;
  q(".hg-vide").hidden = a; q(".fab-top").hidden = !a;
  q(".hg-flotte").hidden = !a || vue !== "flotte"; q(".hg-deux").hidden = !a || vue === "flotte";
  if (!a) { V3D.cache(); setHtml(q(".hg-vide"), etat ? `<div class="hg-titre"><h2>MY HANGAR</h2><p>Your ships, their value and their loaners${WEB ? "" : ", in three steps"}.</p></div>${guide()}` : ""); return; }
  const nonJeu = d.vaisseaux.filter((v) => v.f && !v.f.jeu).length, achats = d.vaisseaux.length - d.pledges;
  setHtml(q(".hg-question"), question());
  setHtml(q(".hg-comptes"), `<div><b class="num">${d.vaisseaux.length}</b><small>${d.vaisseaux.length > 1 ? "SHIPS" : "SHIP"}</small></div>${achats ? `<div><b class="num">${achats}</b><small>PURCHASE${achats > 1 ? "S" : ""}</small></div>` : ""}${nonJeu ? `<div><b class="num">${nonJeu}</b><small>NOT IN GAME</small></div>` : ""}${d.prets.length ? `<div><b class="num">${d.prets.length}</b><small>ON LOAN</small></div>` : ""}${d.pledges ? `<div><b class="num">${usd(d.valeur)}</b><small>PLEDGES</small></div>` : ""}${d.boutique ? `<div><b class="num">${usd(d.boutique)}</b><small>STORE</small></div>` : ""}`);
  setHtml(q(".hg-neuf"), etat && etat.neuf ? `<button class="btn primary" data-a="prendre">${icon("download")}<span>New export</span></button>` : "");
  onglet(vue);
  if (d.erreur) toast("FleetYards cards: " + d.erreur, "warn");
  if (vue !== "flotte") return dessineListe();
  V3D.montre(q(".hg-3dtout"), q(".hg-noms"));
  const l = d.vaisseaux.map((v) => ({ ...(v.f || { slug: "", nom: v.nom, dim: null, modele: 0 }), titre: titre(v) }));
  V3D.flotte(l, ouvre);
}
function ouvre(i) { choix = i; vue = "liste"; mem.set("hangar.vue", vue); dessine(); }
function change(v) { vue = v; mem.set("hangar.vue", v); dessine(); }

async function recharge(force = false) {
  etat = await H.hangar.etat().catch(() => ({}));
  if (etat.joint || etat.enJeu !== "|0") d = await charge(force).catch((e) => { toast("Hangar unreadable: " + e.message, "warn"); return null; }); else d = null;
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
  if (!d) dessine(); else setHtml(q(".hg-neuf"), etat.neuf ? `<button class="btn primary" data-a="prendre">${icon("download")}<span>New export</span></button>` : "");
}

function mount(el) {
  root = el;
  el.innerHTML = `
  <div class="fab-top hg-top" hidden><div class="hg-onglets"></div><div class="hg-comptes"></div><span class="grow"></span><div class="hg-neuf"></div>
    <button class="btn ghost hg-plus">${icon("plus")}<span>Bought in game</span></button>
    <button class="btn ghost hg-sessions">${icon("history")}<span>Sessions</span></button>
    <button class="btn ghost hg-maj" aria-label="Update my hangar">${icon("refresh")}<span>Update</span></button></div>
  <div class="hg-question"></div>
  <div class="sp-body hg-vide scroll"></div>
  <div class="sp-body hg-flotte card" hidden><div class="hg-3dtout"><div class="hg-noms"></div></div><p class="hg-aide">All at the same scale. Tap a ship to see it on its own, drag to rotate, pinch to zoom.</p></div>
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
