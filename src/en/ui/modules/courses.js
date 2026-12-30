// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › COURSES : ta liste à gauche, le trajet le plus court à droite. Aussi sur le téléphone (tel-pages.js).
// Le contenu et les calculs sont dans core/courses.js.
import { icon } from "../core/icons.js";
import { esc, bus, setHtml } from "../core/util.js";
import { onTap } from "../core/touch.js";
import { toast, keyboard, numpad } from "../core/ui.js";
import * as K from "../core/courses.js";
import { propose } from "./acheter.js";

const H = window.helm;
const nb = (n) => Math.round(n).toLocaleString("en-GB");
const qte = (x) => (x.v ? "" : x.u === "scu" || x.scu ? `${String(+(+x.q).toFixed(2)).replace(".", ".")} SCU` : `× ${x.q}`);
const SRC = { moi: ["cart", "MY LIST"], hangar: ["rocket", "HANGAR"], craft: ["workshop", "CRAFTING"] };
const boutique = (b) => (b === "Refinery Shop" ? "Refinery" : b);

// Ajouter : le nom proposé pendant la saisie, puis la quantité
export async function ajouter() {
  const noms = [...new Set((await H.prix.noms(false).catch(() => [])) || [])];
  const v = await keyboard({ title: "Add to my list", value: "", ico: "cart", okLabel: "Add", placeholder: "e.g. MedPen, Iron, Torrent III", max: 80, suggest: (x) => propose(noms, x) });
  if (!v || !v.trim()) return;
  // Écrit à moitié : le nom complet s'il n'y en a qu'un qui commence ainsi
  const t = v.trim(), p = propose(noms, t), exact = noms.find((n) => n.toLowerCase() === t.toLowerCase()) || (p.length === 1 ? p[0] : ""), res = exact ? await H.prix.ressources([exact], []).catch(() => null) : null;
  const scu = !!(res && res.ok && res.l && Object.keys(res.l).length);
  const q = await numpad({ title: exact || t, value: 1, min: 1, max: K.MAX, presets: [1, 2, 5, 10, 20], hint: scu ? "In SCU" : "How many?", ico: "cart" });
  if (!q) return;
  K.ajoute({ n: exact || t, q: q.value, u: scu ? "scu" : "" });
  if (!exact && !p.length) toast("Noted. That name isn't in any known shop.", "warn");
}

// Une vue dans une boîte : { dessine, montre }
export function monte(boite) {
  let lignes = [], jeton = 0, visible = false;
  boite.innerHTML = `<div class="cr-vue"><div class="card cr-liste"><div class="card-h">${icon("cart")}<h3>To buy</h3><span class="grow"></span>
      <button class="btn small ghost" data-cr="vivres">${icon("life")}<span>FOOD AND DRINK</span></button><button class="btn small primary" data-cr="ajoute">${icon("plus")}<span>ADD</span></button></div><div class="cr-l scroll"></div></div>
    <div class="card cr-trajet"><div class="card-h">${icon("nav")}<h3>Your trip</h3><span class="grow"></span><span class="cr-tot"></span></div><div class="cr-t scroll"></div></div></div>`;
  const L = boite.querySelector(".cr-l"), T = boite.querySelector(".cr-t"), tot = boite.querySelector(".cr-tot");
  const ligne = (x) => `<div class="cr-x${x.fait ? " fait" : ""}"><button class="cr-c" data-cr="coche:${esc(x.cle)}" aria-label="Bought">${icon("check")}</button><span class="cr-n"><b>${esc(x.n)}</b>${x.pour ? `<small>${esc(x.pour)}</small>` : ""}</span>
    ${x.src === "moi" && !x.fait ? `${x.v ? "" : `<button class="cr-b" data-cr="moins:${x.id}" aria-label="Less">${icon("minus")}</button>`}<b class="cr-q num">${qte(x)}</b>${x.v ? "" : `<button class="cr-b" data-cr="plus:${x.id}" aria-label="More">${icon("plus")}</button>`}<button class="cr-b" data-cr="retire:${x.id}" aria-label="Remove">${icon("trash")}</button>` : `<b class="cr-q num">${qte(x)}</b>`}</div>`;
  async function dessine() {
    const moi = ++jeton;
    lignes = await K.tout();
    if (moi !== jeton || !boite.isConnected) return;
    const reste = lignes.filter((x) => !x.fait), faits = lignes.filter((x) => x.fait);
    setHtml(L, !lignes.length ? `<div class="empty">${icon("cart")}<p>Nothing to buy. Tap <b>ADD</b>, or say “Iris, add three MedPens to my list”. Parts planned in HANGAR and resources from PLANNER arrive here by themselves.</p></div>`
      : ["moi", "hangar", "craft"].map((s) => { const l = reste.filter((x) => x.src === s); return l.length ? `<div class="bp-sec">${SRC[s][1]}</div>${l.map(ligne).join("")}` : ""; }).join("")
        + (faits.length ? `<div class="bp-sec cr-sec">BOUGHT${faits.some((x) => x.src === "moi") ? `<button class="btn small ghost" data-cr="vide">${icon("close")}<span>REMOVE</span></button>` : ""}</div>${faits.map(ligne).join("")}` : ""));
    if (!reste.length) { setHtml(tot, ""); return setHtml(T, `<p class="empty">${lignes.length ? "Everything is bought." : "The shortest trip will show here, from one shop to the next."}</p>`); }
    if (!T.innerHTML) setHtml(T, `<p class="empty">Working out the trip…</p>`);
    const r = await K.trajet();
    if (moi !== jeton || !boite.isConnected) return;
    if (!r.ok) { setHtml(tot, ""); return setHtml(T, `<p class="empty">${esc(r.msg)}</p>`); }
    setHtml(tot, r.etapes.length ? `<b class="num">${r.gm ? nb(r.gm) + " Gm · " : ""}${nb(r.total)} aUEC</b>` : "");
    setHtml(T, `${r.depuis ? `<p class="cr-dep">${icon("pin")}<span>From <b>${esc(K.lieuDit(r.depuis))}</b></span></p>` : r.etapes.length ? `<p class="cr-dep">${icon("pin")}<span>Out of the game: the order is worked out again as soon as Helm knows where you are.</span></p>` : ""}
      ${r.etapes.map((s, i) => `<div class="cr-e${i === 0 ? " suivante" : ""}${s.ici ? " ici" : ""}"><span class="cr-num num">${i + 1}</span><div class="cr-et"><b>${esc(s.lieu)}</b><small>${s.ici ? "YOU'RE HERE" : `${esc(s.systeme)}${s.gm ? ` · ${nb(s.gm)} Gm` : s.gm === 0 ? " · close by" : ""}`}</small>
        ${s.articles.map((a) => `<button class="cr-a" data-cr="etape:${i}:${a.k}">${icon("check")}<span><b>${esc(a.vivres ? K.VIVRES : a.n)}</b><small>${a.vivres ? "Bar or restaurant" : esc(boutique(a.boutique))}</small></span><em class="num">${a.vivres ? "" : `${qte(a)}<small>${nb(a.total)} aUEC</small>`}</em></button>`).join("")}</div></div>`).join("")}
      ${r.sansBoutique.length ? `<div class="bp-sec">NOT IN SHOPS</div><p class="note">${r.sansBoutique.map((x) => esc(x.n)).join(", ")}: to mine, find or craft.</p>` : ""}
      ${r.etapes.length ? `<p class="note">Prices reported by players on UEX. Set the destination yourself in the game.</p>` : ""}`);
  }
  let t = 0;
  const bientot = () => { if (!visible) return; clearTimeout(t); t = setTimeout(dessine, 60); };
  bus.on("courses", bientot); bus.on("lieu", bientot);
  onTap(boite, "[data-cr]", async (b) => {
    const [a, id, k] = b.dataset.cr.split(/:(.*)/s).flatMap((x, i) => (i === 1 && b.dataset.cr.startsWith("etape:") ? x.split(":") : [x]));
    if (a === "ajoute") return ajouter();
    if (a === "vivres") return K.ajoute({ n: K.VIVRES, v: 1 });
    if (a === "vide") return K.vide();
    if (a === "retire") return K.retire(id);
    if (a === "moins" || a === "plus") { const x = K.miennes().find((y) => y.id === id); return x && K.regle(id, x.q + (a === "plus" ? 1 : -1)); }
    if (a === "coche") { const x = lignes.find((y) => y.cle === id); return x && K.coche(x); }
    if (a === "etape") { const r = await K.trajet(), s = r.etapes && r.etapes[Number(id)], x = s && s.articles.find((y) => String(y.k) === k); if (x) { x.lignes.forEach((y) => K.coche(y, true)); bus.emit("courses-coche"); } }
  });
  return { dessine, montre(on) { visible = on; if (on) dessine(); } };
}
