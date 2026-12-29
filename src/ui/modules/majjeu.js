// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Mise à jour du jeu : une fenêtre par version, pour vérifier les plans cochés dans LOGISTIQUE (Helm ne peut pas savoir si le jeu
// les a remis à zéro). Et les plans déjà reçus, retrouvés dans les journaux du jeu, à cocher soi-même.
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { esc, bus } from "../core/util.js";
import { toast, sheet } from "../core/ui.js";
import { bandeau } from "../core/bandeau.js";
import { nbTouches, blocs, enClair } from "../core/patch.js";
import { plans } from "./fab.js";
import { boutonTxt } from "./touches.js";

const H = window.helm;
const s = (n) => (n > 1 ? "s" : "");

export function montreMaj({ version, avant }, vu = () => H.jeu.vue()) {
  const n = plans.nombre();
  const voir = (close) => { close(true); plans.miens(); bus.emit("go", { id: "fab", manual: true }); };
  return sheet({
    title: "Mise à jour du jeu", ico: "alert", size: "md", cls: "maj-jeu", dismiss: false, onClose: vu,
    body: (el) => (el.innerHTML = `<p class="maj-gros">Attention, mise à jour du jeu, vérifie tes blueprints.</p>
      <p class="maj-v"><span class="num">${esc(avant)}</span>${icon("chevron")}<b class="num">${esc(version)}</b></p>
      <p class="note">${n ? `Tu as ${n} blueprint${s(n)} coché${s(n)} dans LOGISTIQUE. Une grande mise à jour peut les remettre à zéro, et le jeu ne le dit pas à Helm.` : "Aucun blueprint coché dans LOGISTIQUE pour l'instant."}</p>
      <p class="note">Tes touches et tes vaisseaux, Helm les compare tout seul : il te prévient si quelque chose a bougé.</p>`),
    actions: [
      ...(n ? [{ label: "Maintenir pour tout décocher", kind: "danger hold-btn", icon: "hand", hold: 1200, onTap: (close) => { plans.decoche(); voir(close); } }] : [{ label: "Fermer", kind: "ghost", onTap: (close) => close(true) }]),
      { label: "Ouvrir mes blueprints", kind: "primary", icon: "layers", onTap: voir },
    ],
  });
}
// Une seule fenêtre à la fois : celle-ci attend que les autres soient fermées
let ouverte = false;
async function demande() {
  if (ouverte) return;
  const e = await H.jeu.maj();
  if (!e || !e.avant) return;
  if (document.querySelector(".sheet-wrap")) return setTimeout(demande, 5000);
  ouverte = true;
  montreMaj(e, () => { ouverte = false; H.jeu.vue(); });
}
// Ce qui a changé pour toi : tes touches perdues, tes vaisseaux, les blueprints (services/patch.js)
export async function montreChange(donne = null) {
  const d = donne || (await H.jeu.change());
  if (!d) return toast("Le jeu n'a pas changé de version depuis que Helm regarde", "ok");
  const l = blocs(d, boutonTxt, plans.coches());
  return sheet({
    title: `Ce qui a changé : ${d.de} → ${d.vers}`, ico: "history", size: "full", cls: "pt-sheet",
    body: (el) => (el.innerHTML = `<div class="pt-corps">${l.map(([ico, titre, html, cls]) => `<div class="card pt-b ${cls}"><h3>${icon(ico)}<span>${titre}</span></h3><div class="pt-d scroll">${html}</div></div>`).join("")}</div>`),
    actions: nbTouches(d) ? [{ label: "Ouvrir TOUCHES", kind: "primary", icon: "keyboard", onTap: (close) => { close(true); bus.emit("go", { id: "touches", manual: true, view: "binds" }); } }] : [],
  });
}
// Dit une fois, quand Helm le voit
export async function annonce(donne = null) {
  const d = donne || (await H.jeu.change()); if (!d) return;
  if (!d.aDire.length) return;
  // Un seul bandeau pour tout : les touches d'abord, elles se remarquent en vol
  const n = d.aDire.includes("touches") ? nbTouches(d) : 0, v = d.aDire.includes("vaisseaux") ? d.vaisseaux : [], noms = v.map((x) => x.nom).join(", ");
  bandeau({ id: "patch", sec: 14, bouton: { label: "VOIR", run: () => montreChange(donne) },
    ...(n ? { lv: "danger", ico: "keyboard", titre: `${n} TOUCHE${n > 1 ? "S" : ""} À REFAIRE`, detail: `Le jeu est passé en ${d.vers}${v.length ? `. ${v.length > 1 ? `${v.length} de tes vaisseaux ont` : `${noms} a`} changé aussi` : ""}` }
      : { lv: "info", ico: "ship", titre: v.length > 1 ? `${v.length} DE TES VAISSEAUX ONT CHANGÉ` : `${noms.toUpperCase()} A CHANGÉ`, detail: v.length > 1 ? noms : enClair(v[0].d[0]) }) });
  for (const k of d.aDire) H.jeu.changeDit(k);
}
bus.on("patch-voir", () => montreChange());
export function suisMaj() { H.jeu.onMaj(demande); H.jeu.onChange(() => annonce()); return demande().then(() => annonce()); }

const jour = (at) => new Date(at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
export async function montreRecus(liste = null, version = null) {
  const l = plans.manquants(liste || (await H.jeu.plans()));
  if (!l.length) return toast("Rien de plus dans les journaux du jeu", "ok");
  const v = version || (await H.jeu.maj()).version, pris = new Set(), vieux = v && l.some((x) => x.version && x.version !== v);
  const f = sheet({
    title: `${l.length} blueprint${s(l.length)} déjà reçu${s(l.length)}`, ico: "history", size: "lg", cls: "recus",
    body: (el) => {
      el.innerHTML = `<p class="lia-mot">Retrouvé${s(l.length)} dans les journaux du jeu. ${vieux ? `Reçu${s(l.length)} avant la ${esc(v)} : coche seulement ceux que tu as encore.` : "Coche ceux que tu as."}</p>
        <div class="recus-l">${l.map((x) => `<button class="bp-ing" data-id="${esc(x.id)}"><span class="recus-c"></span><span>${esc(x.nom)}</span><b>${jour(x.at)}${x.version ? " · " + esc(x.version) : ""}</b></button>`).join("")}</div>`;
      onTap(el, "[data-id]", (b) => { const id = b.dataset.id; if (pris.has(id)) pris.delete(id); else pris.add(id); dessine(); });
    },
    actions: [
      { label: "Tout cocher", kind: "ghost", onTap: () => { if (pris.size === l.length) pris.clear(); else l.forEach((x) => pris.add(x.id)); dessine(); } },
      { label: "Ajouter", kind: "primary", icon: "check", onTap: (close) => { if (!pris.size) return toast("Coche au moins un blueprint", "warn"); plans.ajoute([...pris]); toast(`${pris.size} blueprint${s(pris.size)} ajouté${s(pris.size)}`, "ok"); close(true); } },
    ],
  });
  const dessine = () => {
    for (const b of f.body.querySelectorAll("[data-id]")) { const on = pris.has(b.dataset.id); b.classList.toggle("on", on); b.firstElementChild.innerHTML = on ? icon("check") : ""; }
    const [tout, ok] = f.el.querySelectorAll(".sheet-foot .btn span");
    tout.textContent = pris.size === l.length ? "Tout décocher" : "Tout cocher";
    ok.textContent = pris.size ? `Ajouter ${pris.size} blueprint${s(pris.size)}` : "Ajouter";
  };
  dessine();
  return f;
}
bus.on("plans-recus", () => montreRecus());
