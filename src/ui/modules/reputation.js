// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › RÉPUTATION, « Les échelons » : une ligne par échelle, un segment par rang. Toucher un segment règle ton rang.
// À droite, ce que le rang suivant t'ouvre, et les missions que Helm a comptées. Les calculs sont dans core/reputation.js.
import { icon } from "../core/icons.js";
import { esc, bus, setHtml } from "../core/util.js";
import { onTap } from "../core/touch.js";
import * as R from "../core/reputation.js";

const nb = (n) => Number(n).toLocaleString("fr-FR"), mis = (n) => (n > 1 ? "missions" : "mission");
const jour = (at) => new Date(at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

// Une vue dans une boîte : { montre, met (la recherche commune), compte }
export function monte(boite) {
  let visible = false, sel = null, cherche = "", l = [], jeton = 0;
  boite.innerHTML = `<div class="rg-vue"><div class="card rg-liste scroll"></div><div class="card rg-fiche"></div></div>`;
  const L = boite.querySelector(".rg-liste"), F = boite.querySelector(".rg-fiche");
  const garde = (t) => { const s = t.toLowerCase(); return (e) => !s || `${e.n} ${e.e} ${e.focus}`.toLowerCase().includes(s); };

  const ligne = (e) => `<div class="rg-l${e.k === sel ? " on" : ""}${e.hors ? " hors" : ""}" data-rg="f:${esc(e.k)}">
      <div class="rg-n"><b>${esc(e.n)}</b><small>${esc([e.e, e.hors ? "hors-la-loi" : ""].filter(Boolean).join(" · "))}</small></div>
      <div class="rg-ech">${e.r.map((r, i) => `<button data-rg="r:${i}:${esc(e.k)}" aria-label="${esc(r.n)}"><span><i style="transform:scaleX(${i <= e.i ? 1 : e.i >= 0 && i === e.i + 1 ? e.part.toFixed(3) : 0})"${i > e.i ? ' class="part"' : ""}></i></span></button>`).join("")}</div>
      <div class="rg-r"><b>${e.i < 0 ? "–" : esc(e.r[e.i].n)}</b><small>${e.i < 0 ? (e.vues ? `${e.vues} ${mis(e.vues)} au journal` : "à régler") : !e.suite ? "au maximum" : e.reste ? `encore ${nb(e.reste)} ${mis(e.reste)}` : `${nb(e.suite.min - e.pts)} points`}</small></div></div>`;

  function fiche(e) {
    if (!e) return `<p class="empty">Touche une faction.</p>`;
    const s = e.suite, tete = `<div class="rg-t"><h3>${esc(e.n)}</h3><small>${esc([e.e, e.hq].filter(Boolean).join(" · "))}</small></div>`;
    const ouvre = s ? `<div class="rg-ouvre"><div><b class="num">${e.i < 0 ? "" : "+"}${s.m}</b><small>${mis(s.m)}</small></div><div><b class="num">${s.p}</b><small>avec blueprint</small></div><div><b class="num">${e.i < 0 ? e.r.length : nb(s.min - e.pts)}</b><small>${e.i < 0 ? "rangs" : "points"}</small></div></div>` : "";
    const corps = e.i < 0
      ? `<p class="rg-p">Touche ton rang dans la ligne, comme il est affiché dans ton mobiGlas. Helm compte les missions réussies à partir de là.</p>${e.vues ? `<p class="rg-p">${e.vues} ${mis(e.vues)} pour eux dans tes journaux.</p>` : ""}<div class="bp-sec">POUR COMMENCER</div>${ouvre}`
      : `<div class="rg-lg"><div class="bp-sec">TON RANG</div><b class="rg-rang">${esc(e.r[e.i].n)}</b></div>
        ${s ? `<button class="rg-jauge" data-rg="j" aria-label="Où tu en es dans ce rang"><span><i style="width:${(e.part * 100).toFixed(1)}%"></i></span><small>Touche la barre pour la régler</small></button>
        <div class="rg-lg"><div class="bp-sec">ENSUITE</div><b class="rg-rang">${esc(s.n)}</b></div>${ouvre}` : `<p class="rg-p">Dernier rang atteint.</p>`}
        ${e.faites.length ? `<div class="bp-sec">COMPTÉ PAR HELM</div>${e.faites.slice(0, 8).map((m) => `<div class="rg-m"><span>${esc(m.t)}<small>${esc(jour(m.at))}</small></span><b class="num">+${nb(m.a)}</b><button data-rg="x:${esc(m.id)}" aria-label="Ne pas compter">${icon("close")}</button></div>`).join("")}` : ""}`;
    return `${tete}<div class="rg-corps scroll">${corps}</div><div class="rg-deux"><button class="btn" data-rg="moins"${e.i < 0 ? " disabled" : ""}>${icon("minus")}<span>RANG</span></button><button class="btn" data-rg="plus"${s ? "" : " disabled"}>${icon("plus")}<span>RANG</span></button></div>`;
  }

  async function dessine() {
    const moi = ++jeton;
    if (!l.length) setHtml(L, `<p class="empty">Lecture des factions…</p>`);
    let doute = [];
    try { l = await R.toutes(); doute = await R.aPreciser(); } catch (e) { if (moi === jeton) setHtml(L, `<p class="empty">Factions indisponibles : ${esc(e.message)}. Elles se lisent en ligne la première fois.</p>`); return; }
    if (moi !== jeton || !boite.isConnected) return;
    const v = l.filter(garde(cherche));
    if (!v.some((e) => e.k === sel)) sel = v.length ? v[0].k : null;
    const haut = L.scrollTop, mil = F.querySelector(".rg-corps"), bas = mil ? mil.scrollTop : 0, avant = F.dataset.k;
    setHtml(L, doute.map((m) => `<div class="rg-doute"><span><b>${esc(m.t)}</b><small>C'était pour qui ?</small></span>${m.l.map((x) => `<button class="chip" data-rg="q:${esc(m.id)}:${esc(x.c)}">${esc(x.nom)}</button>`).join("")}<button class="chip" data-rg="x:${esc(m.id)}">Ne pas compter</button></div>`).join("")
      + (v.length ? v.map(ligne).join("") : `<p class="empty">Aucune faction pour « ${esc(cherche)} ».</p>`));
    L.scrollTop = haut;
    setHtml(F, fiche(v.find((e) => e.k === sel))); F.dataset.k = sel || "";
    const apres = F.querySelector(".rg-corps"); if (apres) apres.scrollTop = avant === F.dataset.k ? bas : 0;
  }
  let t = 0;
  bus.on("reputation", () => { if (!visible) return; clearTimeout(t); t = setTimeout(dessine, 40); });
  onTap(boite, "[data-rg]", (b, ev) => {
    const v = b.dataset.rg, a = v.split(":")[0], suite = v.slice(a.length + 1), e = l.find((x) => x.k === sel);
    if (a === "f") { sel = suite; return dessine(); }
    if (a === "r") { const i = Number(suite.split(":")[0]), x = l.find((y) => y.k === suite.slice(String(i).length + 1)); if (x) { sel = x.k; if (x.i === i) dessine(); else R.regle(x, i); } return; }
    if (a === "x") return R.precise(suite, "0");
    if (a === "q") { const n = suite.indexOf(":"); return R.precise(suite.slice(0, n), suite.slice(n + 1)); }
    if (!e) return;
    if (a === "moins") return R.regle(e, e.i - 1);
    if (a === "plus") return R.regle(e, e.i + 1);
    if (a === "j" && ev && ev.clientX != null) { const c = b.querySelector("span").getBoundingClientRect(); R.regle(e, e.i, Math.max(0, Math.min(0.99, (ev.clientX - c.left) / c.width))); }
  });
  return {
    montre(on) { visible = on; if (on) dessine(); },
    met(x) { if (cherche === x) return; cherche = x; if (visible) dessine(); },
    async compte(x) { return (await R.toutes().catch(() => [])).filter(garde(x)).length; },
  };
}
