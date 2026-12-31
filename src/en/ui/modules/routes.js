// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › ROUTES : quoi acheter, où, et où le revendre pour gagner le plus. PROXIMITÉ part de là où tu es et se refait quand
// tu bouges ; GLOBAL compare tous les systèmes. Classées par gain à la minute, ou par gain ; ALLER-RETOUR compte aussi ce qui se rapporte. Le calcul est dans services/routes.js, sur ce PC. PRÉPARER met le trajet dans CARGO.
// Mémoire : « routes » { mode, tri : "min" ou "gain", boucle : le retour compte aussi, systeme, budget : "solde", "libre" ou un nombre, illegal, depuis : un lieu choisi, la : ton dernier lieu vu }.
import { icon } from "../core/icons.js";
import { esc, bus, mem, setHtml } from "../core/util.js";
import { onTap } from "../core/touch.js";
import { segmented, choose, numpad, toast } from "../core/ui.js";
import { store } from "../core/store.js";
import * as EQ from "../core/equip.js";
import * as ST from "../core/stats.js";
import { lieux } from "../data/decks.js";
import * as C from "../core/cargo.js";
import { choisitVaisseau } from "./cargo.js";
import { age } from "./acheter.js";

const H = window.helm;
const nb = (n) => Math.round(n).toLocaleString("en-GB");
const LIMITE = { stock: "all their stock", demande: "all they'll take", budget: "your budget" };
const solde = () => { const a = store.frame && store.frame.actor && store.frame.actor.state, n = a && a.uec_balance != null ? Number(a.uec_balance) : NaN; return Number.isFinite(n) ? n : null; };

// Une vue dans une boîte : { montre, frame }. ouvre(vue) : l'onglet CARGO
export function monte(boite, { ouvre }) {
  let R = { mode: "moi", tri: "min", boucle: false, systeme: "", budget: "solde", illegal: false, depuis: "", la: [], ...mem.get("routes", {}) }, visible = false, res = null, choisi = null, vue = null, dit = "", jeton = 0, t = 0, vu = { solde: null, at: 0 };
  const garde = (o) => { R = { ...R, ...o }; mem.set("routes", R); bientot(); };
  boite.innerHTML = `<div class="rt"><div class="rt-tete"><div class="rt-mode"></div><button class="btn cg-h2" data-rt="lieu"></button><button class="btn cg-h2" data-rt="vaisseau"></button><button class="btn cg-h2" data-rt="budget"></button><div class="rt-tri"></div><button class="btn rt-ret" data-rt="boucle"><span>ROUND TRIP</span></button><button class="btn rt-ill" data-rt="illegal"><span>ILLEGAL</span></button></div>
    <div class="rt-vue"><div class="card rt-liste scroll"></div><div class="card rt-fiche"></div></div></div>`;
  const q = (s) => boite.querySelector(s), L = q(".rt-liste"), F = q(".rt-fiche");
  const mode = segmented(q(".rt-mode"), [{ id: "moi", label: "PROXIMITY" }, { id: "tout", label: "GLOBAL" }], R.mode, (m) => { choisi = null; garde({ mode: m }); });

  const tri = segmented(q(".rt-tri"), [{ id: "min", label: "PROFIT / MIN" }, { id: "gain", label: "PROFIT" }], R.tri, (t) => { choisi = null; garde({ tri: t }); });

  // Où tu es, du système à la station. En plein espace, ou jeu fermé : le dernier lieu précis que le jeu a donné
  function ici() {
    const l = lieux(store.frame); if (l.length > 1) { if (l.join() !== R.la.join()) { R.la = l; mem.set("routes", R); } return l; }
    return R.la.length && (!l.length || l[0] === R.la[0]) ? R.la : l;
  }
  // Son moteur quantique : celui que tu as noté dans HANGAR, sinon celui d'origine. Sans lui, un moteur moyen sert au calcul
  const moteurs = {};
  async function moteur(slug) {
    const m = (await EQ.changes(slug, slug).catch(() => [])).find((x) => x.k === "quantique"), k = slug + "|" + (m ? m.n : ""); if (moteurs[k]) return moteurs[k];
    const b = await ST.lit(slug), o = Object.keys(b.orig).find((x) => x.startsWith("quantique|")), v = (m && b.de({ k: "quantique", min: 0, max: 9 }, m.n)) || (o && b.orig[o]); return v && v.v ? (moteurs[k] = { v: v.v, s: v.s || 0 }) : null;
  }
  const budget = () => (R.budget === "libre" ? null : R.budget === "solde" ? solde() : R.budget);
  const cle = (r) => [r.zone, r.q, r.a.lieu, r.v.lieu].join("|");
  const trouve = (k) => { for (const r of (res && res.routes) || []) for (const x of [r, ...r.autres]) if (cle(x) === k) return { r, x }; return null; };

  // ---------------------------------------------------------------- dessin
  function tete() {
    const v = C.vaisseau(), b = budget(), moi = R.mode === "moi", ou = R.depuis || ici().slice(-1)[0] || "";
    const bouton = (a, titre, texte) => setHtml(q(`[data-rt="${a}"]`), `<small>${titre}</small><b>${esc(texte)}</b>${icon("chevron")}`);
    mode(R.mode); tri(R.tri); bouton("lieu", moi ? "FROM" : "SYSTEM", moi ? C.lieuCourt(ou || "To choose") : R.systeme || "All");
    bouton("vaisseau", v && v.total ? `SHIP · ${v.total} SCU` : "SHIP", v ? v.nom : "To choose");
    bouton("budget", b != null && R.budget === "solde" ? "MY BALANCE" : "BUDGET", b == null ? "No limit" : nb(b));
    q(".rt-ill").classList.toggle("on", R.illegal); q(".rt-ret").classList.toggle("on", R.boucle);
  }
  // D'où l'on part, et le système d'arrivée quand ce n'est pas le même
  const ou = (r) => { const s = r.a.systeme !== r.v.systeme; return R.mode === "moi" && !(res && res.flou) ? ["Starts here", "Starts close by", `Starts ${r.la} Gm away`][r.zone] + (s ? ` → ${r.v.systeme}` : "") : s ? `${r.a.systeme} → ${r.v.systeme}` : R.systeme ? "" : r.a.systeme; };
  const somme = (r) => r.boucle || r; // l'aller et le retour ensemble, si tu les comptes
  const trajet = (r) => { const [a, b, c] = [r.a, r.v, r.boucle && r.retour ? r.retour.v : r.a].map((x) => C.lieuCourt(x.lieu)); return !r.boucle ? `${a} → ${b}` : a === c ? `${a} ⇄ ${b}` : `${a} → ${b} → ${c}`; };
  const ligne = (r) => { const z = somme(r); return `<button class="rt-l${vue && vue.r === r ? " on" : ""}" data-rt="voir:${esc(cle(r))}"><span><b>${esc(r.q)}${!r.boucle ? "" : r.retour ? `<i>then ${esc(r.retour.q)}</i>` : "<i>empty way back</i>"}</b><small>${esc(trajet(r))}</small></span><em${R.mode === "moi" && !r.zone ? ' class="ici"' : ""}><b class="num">≈ ${nb(z.min)} min</b><small>${esc(ou(r))}</small></em><span class="rt-g num"><b>+${nb(R.tri === "gain" ? z.gain : z.parMin)}${R.tri === "gain" ? "" : "<i> / min</i>"}</b><small>${R.tri === "gain" ? `${nb(z.parMin)} / min` : `+${nb(z.gain)}`}</small></span></button>`; };
  const vide = (texte, action, nom) => `<div class="empty">${icon("nav")}<p>${texte}</p>${action ? `<button class="btn primary" data-rt="${action}"><span>${nom}</span></button>` : ""}</div>`;
  const comptoir = (x) => [x.boutique, x.systeme].filter(Boolean).join(" · ");
  function fiche(x, r) {
    const etape = (n, verbe, y, signe, total, plus) => `<div class="rt-e"><i class="num">${n}</i><span><b>${verbe} ${esc(C.lieuCourt(y.lieu))}</b><small>${esc([comptoir(y), plus].filter(Boolean).join(" · "))}</small></span><em class="num">${signe}${nb(total)}<small>${nb(y.prix)} per SCU</small></em></div>`;
    const autres = [r, ...r.autres].filter((y) => y !== x), z = somme(x), b = x.boucle, w = x.retour, vieux = b && w ? Math.min(x.at, w.at) : x.at;
    return `<div class="rt-h"><h3>${esc(x.q)}</h3><span class="num"><b>+${nb(z.gain)}<small> aUEC</small></b><small>${nb(z.parMin)} / min</small></span></div><div class="rt-corps scroll">
      ${etape(1, "Buy at", x.a, "−", x.mise, x.a.scu ? `${nb(x.a.scu)} SCU in stock` : "")}${etape(2, "Sell at", x.v, "+", x.mise + x.gain, x.v.scu ? `${nb(x.v.scu)} SCU wanted` : "")}
      <div class="rt-c"><span><b class="num">${nb(x.scu)} SCU</b><small>${x.limite ? LIMITE[x.limite] : "full hold"}</small></span><span><b class="num">≈ ${nb(z.min)} min</b><small>${b ? `out ${nb(x.min)}, back ${nb(w ? w.min : b.vide)}` : x.gm > 1 ? `${nb(x.gm)} Gm` : "close by"}</small></span><span><b>${esc(age(vieux))}</b><small>prices seen</small></span></div>
      ${b && !w ? `<div class="bp-sec">ON THE WAY BACK</div><div class="rt-e"><i>${icon("refresh")}</i><span><b>Empty</b><small>Nothing worth the loading time · ≈ ${nb(b.vide)} min</small></span></div>` : ""}${w ? `<div class="bp-sec">ON THE WAY BACK</div><div class="rt-e"><i>${icon("refresh")}</i><span><b>${esc(x.retour.q)}</b><small>to ${esc(C.lieuCourt(x.retour.v.lieu))} · ${nb(x.retour.scu)} SCU · ≈ ${nb(x.retour.min)} min</small></span><em class="num">+${nb(x.retour.gain)}</em></div>` : ""}
      ${autres.length ? `<div class="bp-sec">OTHER OPTIONS</div>${autres.map((y) => `<button class="rt-a" data-rt="voir:${esc(cle(y))}"><span>${esc(C.lieuCourt(y.a.lieu))} → ${esc(C.lieuCourt(y.v.lieu))}</span><i class="num">≈ ${nb(somme(y).min)} min</i><b class="num">+${nb(somme(y).gain)}</b></button>`).join("")}` : ""}
      <p class="note">Prices reported by players on UEX: they may have changed.</p></div>
      <div class="rt-bas"><button class="btn primary" data-rt="${b && w ? "retour" : "prepare"}"><span>SET UP</span></button>${w ? `<button class="btn" data-rt="${b ? "prepare" : "retour"}"><span>${b ? "OUTBOUND ONLY" : "WITH THE WAY BACK"}</span></button>` : ""}</div>`;
  }
  function peint() {
    tete();
    const v = C.vaisseau(), l = (res && res.routes) || []; vue = (choisi && trouve(choisi)) || (l.length ? { r: l[0], x: l[0] } : null); // celle que tu as touchée, sinon la première
    const texte = !v ? vide("Pick your ship: Helm fills its hold.", "vaisseau", "PICK MY SHIP") : !v.total ? vide(`<b>${esc(v.nom)}</b> has no cargo hold.`, "vaisseau", "PICK ANOTHER ONE")
      : !res ? vide("Reading prices…") : !res.ok ? vide("Prices unavailable: UEX isn't responding.", "encore", "TRY AGAIN") : res.perdu ? vide("Helm doesn't know where you are yet. Start the game, or pick where you leave from.", "lieu", "PICK A START")
        : !l.length ? vide(budget() != null ? "Nothing to earn with this budget." : "No known route here.", budget() != null ? "budget" : "", "CHANGE THE BUDGET") : "";
    if (texte) { dit = ""; setHtml(L, texte); return setHtml(F, ""); }
    const haut = L.scrollTop; setHtml(L, l.map(ligne).join("")); L.scrollTop = haut;
    const k = cle(vue.x); setHtml(F, fiche(vue.x, vue.r)); if (dit !== k) { dit = k; q(".rt-corps").scrollTop = 0; }
  }

  // ---------------------------------------------------------------- calcul
  async function dessine() {
    const moi = ++jeton, v = C.vaisseau(); vu = { solde: solde(), at: performance.now() }; tete();
    if (!v || !v.total) { res = null; return peint(); }
    if (!res) peint();
    const qt = await Promise.race([moteur(v.slug).catch(() => null), new Promise((ok) => setTimeout(ok, 2500, null))]); if (moi !== jeton) return;
    if (!qt) moteur(v.slug).then((x) => { if (x && moi === jeton) bientot(); }, () => {});
    const r = await H.prix.routes({ scu: v.total, qt, tri: R.tri, boucle: R.boucle, budget: budget(), pres: R.mode === "moi", depuis: R.mode === "moi" ? R.depuis : "", systeme: R.mode === "moi" ? "" : R.systeme, illegal: R.illegal }, ici()).catch(() => ({ ok: false }));
    if (moi !== jeton || !boite.isConnected) return;
    res = r; if (choisi && !trouve(choisi)) choisi = null;
    peint();
  }
  const bientot = () => { if (!visible) return; clearTimeout(t); t = setTimeout(dessine, 60); };
  let soute = ""; // CARGO parle souvent : seule une autre soute change les routes
  bus.on("lieu", () => { ici(); bientot(); }); bus.on("cargo", () => { const v = C.vaisseau(), k = v ? v.slug + v.total : ""; if (k !== soute) { soute = k; bientot(); } });

  async function lieu() {
    if (R.mode !== "moi") { const r = await choose({ title: "Which system?", ico: "map", value: R.systeme || "_", items: [{ id: "_", label: "All", sub: "From one system to another too", icon: "map" }, ...((res && res.systemes) || []).map((s) => ({ id: s, label: s, icon: "pin" }))] }); if (r != null) garde({ systeme: r === "_" ? "" : r }); return; }
    const P = await H.prix.places().catch(() => []), la = ici().slice(-1)[0] || "";
    const r = await choose({ title: "Where do you leave from?", ico: "pin", search: true, value: R.depuis || "_", items: [{ id: "_", label: "Where I am", sub: la || "As soon as the game says so", icon: "nav" }, ...(P || []).map((p) => ({ id: p.n, label: p.n, sub: p.s })).sort((a, b) => a.label.localeCompare(b.label, "en"))] });
    if (r != null) { choisi = null; garde({ depuis: r === "_" ? "" : r }); }
  }
  async function argent() {
    const s = solde(), r = await choose({ title: "How much do you want to put in?", ico: "cart", value: typeof R.budget === "number" ? "n" : R.budget, items: [{ id: "solde", label: "My balance", sub: s == null ? "When the game is connected" : `${nb(s)} aUEC`, icon: "check" }, { id: "n", label: "An amount", sub: typeof R.budget === "number" ? `${nb(R.budget)} aUEC` : "", icon: "edit" }, { id: "libre", label: "No limit", icon: "nav" }] });
    if (r == null) return; if (r !== "n") return garde({ budget: r });
    const n = await numpad({ title: "Your budget", value: typeof R.budget === "number" ? R.budget : "", min: 1, max: 1e9, presets: [50000, 100000, 500000, 1000000], hint: "In aUEC", ico: "cart" }); if (n) garde({ budget: Math.round(n.value) });
  }
  function prepare(avec) {
    const c = vue; if (!c) return; const met = (x) => C.ajoute({ q: x.q, scu: x.scu, de: x.a.lieu, vers: x.v.lieu, plaf: x.caisse });
    met(c.x); if (avec && c.x.retour) met(c.x.retour); toast(avec ? "The trip out and the trip back are in your route" : "Added to your route"); ouvre("tour");
  }
  onTap(boite, "[data-rt]", (b) => {
    const [a, k] = b.dataset.rt.split(/:(.*)/s);
    if (a === "voir") { choisi = k; return peint(); }
    if (a === "lieu") return lieu(); if (a === "vaisseau") return choisitVaisseau(); if (a === "budget") return argent();
    if (a === "illegal") return garde({ illegal: !R.illegal }); if (a === "boucle") { choisi = null; return garde({ boucle: !R.boucle }); } if (a === "encore") { res = null; return dessine(); }
    if (a === "prepare" || a === "retour") return prepare(a === "retour");
  });
  return {
    montre(on) { visible = on; clearTimeout(t); if (on) { C.relit(); dessine(); } },
    // Ton solde a bougé : les routes suivent, cinq secondes après la dernière fois au plus tôt
    frame() { if (visible && R.budget === "solde" && solde() !== vu.solde && performance.now() - vu.at > 5000) dessine(); },
  };
}
