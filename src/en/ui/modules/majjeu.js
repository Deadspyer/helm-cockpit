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
    title: "Game update", ico: "alert", size: "md", cls: "maj-jeu", dismiss: false, onClose: vu,
    body: (el) => (el.innerHTML = `<p class="maj-gros">Heads up, the game has been updated, check your blueprints.</p>
      <p class="maj-v"><span class="num">${esc(avant)}</span>${icon("chevron")}<b class="num">${esc(version)}</b></p>
      <p class="note">${n ? `LOGISTICS holds your tick${s(n)} for ${n} blueprint${s(n)}. A major update can reset them, and the game doesn't tell Helm.` : "No blueprint ticked in LOGISTICS for now."}</p>
      <p class="note">Your keybinds and your ships, Helm compares them by itself: it lets you know if something has changed.</p>`),
    actions: [
      ...(n ? [{ label: "Hold to untick everything", kind: "danger hold-btn", icon: "hand", hold: 1200, onTap: (close) => { plans.decoche(); voir(close); } }] : [{ label: "Close", kind: "ghost", onTap: (close) => close(true) }]),
      { label: "Open my blueprints", kind: "primary", icon: "layers", onTap: voir },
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
  if (!d) return toast("The game version hasn't changed since Helm started watching", "ok");
  const l = blocs(d, boutonTxt, plans.coches());
  return sheet({
    title: `What changed: ${d.de} → ${d.vers}`, ico: "history", size: "full", cls: "pt-sheet",
    body: (el) => (el.innerHTML = `<div class="pt-corps">${l.map(([ico, titre, html, cls]) => `<div class="card pt-b ${cls}"><h3>${icon(ico)}<span>${titre}</span></h3><div class="pt-d scroll">${html}</div></div>`).join("")}</div>`),
    actions: nbTouches(d) ? [{ label: "Open KEYBINDS", kind: "primary", icon: "keyboard", onTap: (close) => { close(true); bus.emit("go", { id: "touches", manual: true, view: "binds" }); } }] : [],
  });
}
// Dit une fois, quand Helm le voit
export async function annonce(donne = null) {
  const d = donne || (await H.jeu.change()); if (!d) return;
  if (!d.aDire.length) return;
  // Un seul bandeau pour tout : les touches d'abord, elles se remarquent en vol
  const n = d.aDire.includes("touches") ? nbTouches(d) : 0, v = d.aDire.includes("vaisseaux") ? d.vaisseaux : [], noms = v.map((x) => x.nom).join(", ");
  bandeau({ id: "patch", sec: 14, bouton: { label: "VIEW", run: () => montreChange(donne) },
    ...(n ? { lv: "danger", ico: "keyboard", titre: `${n} KEYBIND${n > 1 ? "S" : ""} TO REDO`, detail: `The game is now on ${d.vers}${v.length ? `. ${v.length > 1 ? `${v.length} of your ships` : `${noms}`} changed too` : ""}` }
      : { lv: "info", ico: "ship", titre: v.length > 1 ? `${v.length} OF YOUR SHIPS HAVE CHANGED` : `${noms.toUpperCase()} HAS CHANGED`, detail: v.length > 1 ? noms : enClair(v[0].d[0]) }) });
  for (const k of d.aDire) H.jeu.changeDit(k);
}
bus.on("patch-voir", () => montreChange());
export function suisMaj() { H.jeu.onMaj(demande); H.jeu.onChange(() => annonce()); return demande().then(() => annonce()); }

const jour = (at) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export async function montreRecus(liste = null, version = null) {
  const l = plans.manquants(liste || (await H.jeu.plans()));
  if (!l.length) return toast("Nothing more in the game logs", "ok");
  const v = version || (await H.jeu.maj()).version, pris = new Set(), vieux = v && l.some((x) => x.version && x.version !== v);
  const f = sheet({
    title: `${l.length} blueprint${s(l.length)} already in your game log${s(l.length)}`, ico: "history", size: "lg", cls: "recus",
    body: (el) => {
      el.innerHTML = `<p class="lia-mot">Blueprint${s(l.length)} found in the game logs. ${vieux ? `Blueprint${s(l.length)} received before ${esc(v)}: only tick the ones you still have.` : "Tick the ones you have."}</p>
        <div class="recus-l">${l.map((x) => `<button class="bp-ing" data-id="${esc(x.id)}"><span class="recus-c"></span><span>${esc(x.nom)}</span><b>${jour(x.at)}${x.version ? " · " + esc(x.version) : ""}</b></button>`).join("")}</div>`;
      onTap(el, "[data-id]", (b) => { const id = b.dataset.id; if (pris.has(id)) pris.delete(id); else pris.add(id); dessine(); });
    },
    actions: [
      { label: "Tick all", kind: "ghost", onTap: () => { if (pris.size === l.length) pris.clear(); else l.forEach((x) => pris.add(x.id)); dessine(); } },
      { label: "Add", kind: "primary", icon: "check", onTap: (close) => { if (!pris.size) return toast("Tick at least one blueprint", "warn"); plans.ajoute([...pris]); toast(`Item${s(pris.size)} added: ${pris.size} blueprint${s(pris.size)}`, "ok"); close(true); } },
    ],
  });
  const dessine = () => {
    for (const b of f.body.querySelectorAll("[data-id]")) { const on = pris.has(b.dataset.id); b.classList.toggle("on", on); b.firstElementChild.innerHTML = on ? icon("check") : ""; }
    const [tout, ok] = f.el.querySelectorAll(".sheet-foot .btn span");
    tout.textContent = pris.size === l.length ? "Untick all" : "Tick all";
    ok.textContent = pris.size ? `Add ${pris.size} blueprint${s(pris.size)}` : "Add";
  };
  dessine();
  return f;
}
bus.on("plans-recus", () => montreRecus());
