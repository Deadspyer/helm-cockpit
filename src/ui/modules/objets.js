// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › STOCK › OBJETS : tes objets station par station, d'après le journal du jeu (services/inventaire.js) : ce que tu
// achètes, ranges et reprends. Ce qui était déjà rangé avant n'y est pas : la quantité se corrige avec − et +.
import { icon } from "../core/icons.js";
import { esc, bus, norm, setHtml } from "../core/util.js";
import { onTap } from "../core/touch.js";
import { confirmHold, toast } from "../core/ui.js";
import { store } from "../core/store.js";
import { lieuDe } from "../data/decks.js";

const J = window.helm.journal;
const nb = (n) => Math.round(n).toLocaleString("fr-FR");
const jour = (at) => (at ? new Date(at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "");
let d = null, choix = "", boite = null, jeu = "", filtre = "";
const ici = (l) => { const p = norm(lieuDe(store.frame)); return !!p && (p.includes(norm(l.nom)) || norm(l.nom).includes(p)); };

export async function monte(el, q = "") {
  filtre = norm(q);
  if (boite !== el || !el.querySelector(".ob-vue")) {
    boite = el;
    el.innerHTML = `<div class="ob-vue"><div class="ob-lieux scroll"></div><div class="card ob-det"><div class="ob-h"></div><div class="ob-l scroll"></div></div></div>`;
    onTap(el, "[data-ob]", touche);
  }
  [d, jeu] = await Promise.all([J.etat(), window.helm.jeu.maj().then((e) => e.version).catch(() => "")]);
  if (boite === el && el.isConnected) dessine();
}
export const compte = () => (d ? [...d.lieux, { objets: d.sac }].reduce((n, l) => n + l.objets.filter(passe).length, 0) : 0);
const passe = (o) => !filtre || norm(o.nom).includes(filtre);

function dessine() {
  const lieux = d.lieux.map((l) => ({ ...l, objets: l.objets.filter(passe) })).filter((l) => l.objets.length), sac = d.sac.filter(passe), achats = d.achats.filter(passe);
  const tous = [...(sac.length ? [{ code: "S", nom: "Sur toi", ico: "inventory", objets: sac, at: "" }] : []), ...lieux.map((l) => ({ ...l, ico: "station" })).sort((a, b) => ici(b) - ici(a)), ...(achats.length ? [{ code: "A", nom: "Derniers achats", ico: "history", achats }] : [])];
  const L = boite.querySelector(".ob-lieux"), T = boite.querySelector(".ob-h"), O = boite.querySelector(".ob-l");
  if (!tous.length) {
    setHtml(L, ""); setHtml(T, "");
    return setHtml(O, `<div class="empty">${icon("inventory")}<p>${filtre ? "Aucun objet à ce nom." : d.encours ? "Lecture des journaux du jeu…" : "Rien pour l'instant. Achète, range ou reprends un objet dans une station : Helm le lit dans le journal du jeu et le note ici."}</p></div>`);
  }
  const c = tous.find((x) => x.code === choix) || tous[0]; choix = c.code;
  setHtml(L, tous.map((x) => `<button class="${x.code === choix ? "on" : ""}" data-ob="lieu:${esc(x.code)}">${icon(x.ico)}<span><b>${esc(x.nom)}</b><small>${x.achats ? `${x.achats.length} achat${x.achats.length > 1 ? "s" : ""}` : `${x.objets.length} objet${x.objets.length > 1 ? "s" : ""}${x.at ? " · " + jour(x.at) : ""}`}${x.code !== "S" && x.code !== "A" && ici(x) ? " · tu y es" : ""}</small></span></button>`).join(""));
  const vieux = jeu && d.version && jeu.split(".")[0] !== d.version.split(".")[0];
  setHtml(T, `<div class="ob-t"><h3>${esc(c.nom)}</h3><small>Lu dans le journal du jeu${d.dernier ? `, dernier geste le ${jour(d.dernier)}` : ""}. Seulement ce que Helm t'a vu acheter ou ranger.</small></div>
    ${c.code === "A" ? "" : `<button class="btn small ghost" data-ob="vide:${esc(c.code)}">${icon("trash")}<span>VIDER</span></button>`}<button class="btn small ghost" data-ob="zero">${icon("refresh")}<span>REPARTIR DE ZÉRO</span></button>
    ${vieux ? `<p class="ob-av">${icon("alert")}<span>Relevé en ${esc(d.version)}, le jeu est passé en ${esc(jeu)} : vérifie, ou repars de zéro.</span></p>` : ""}`);
  setHtml(O, c.achats ? c.achats.map((a) => `<div class="ob-x"><span><b>${esc(a.nom)}</b><small>${esc(a.lieu || "?")} · ${jour(a.at)}</small></span><b class="num">× ${a.n}</b><em class="num">${nb(a.prix)} aUEC</em></div>`).join("")
    : c.objets.map((o) => `<div class="ob-x"><span><b>${esc(o.nom)}</b><small>${o.achat ? "Acheté" : "Rangé"} le ${jour(o.at)}</small></span><button class="cr-b" data-ob="moins:${esc(o.classe)}" aria-label="Moins">${icon("minus")}</button><b class="num">${o.n}</b><button class="cr-b" data-ob="plus:${esc(o.classe)}" aria-label="Plus">${icon("plus")}</button></div>`).join(""));
}
async function touche(b) {
  const [, a, x] = /^(\w+):?(.*)$/s.exec(b.dataset.ob);
  if (a === "lieu") { choix = x; return dessine(); }
  if (a === "moins" || a === "plus") { const l = choix === "S" ? d.sac : (d.lieux.find((y) => y.code === choix) || { objets: [] }).objets, o = l.find((y) => y.classe === x); if (!o) return; o.n += a === "plus" ? 1 : -1; if (o.n <= 0) l.splice(l.indexOf(o), 1); dessine(); return J.regle(choix, x, Math.max(0, o.n)); }
  const tout = a === "zero", nom = tout ? "" : (boite.querySelector(".ob-t h3") || {}).textContent;
  if (await confirmHold({ title: tout ? "Repartir de zéro ?" : `Vider « ${nom} » ?`, text: tout ? "Toutes les stations et ce que tu as sur toi seront effacés de ce relevé. Tes achats restent notés, et ton stock de ressources n'est pas touché." : "Ce relevé seulement : rien ne change dans le jeu.", label: "Maintenir pour effacer" })) { await J.oublie(tout ? "" : x); toast("Relevé effacé", "ok"); }
}
if (J) J.onChange(() => { if (boite && boite.isConnected && boite.querySelector(".ob-vue") && boite.offsetParent) J.etat().then((e) => { d = e; dessine(); }).catch(() => {}); });
