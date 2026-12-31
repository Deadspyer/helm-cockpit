// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// HANGAR › Réglages du vaisseau › ÉNERGIE › COLONNES : la hauteur de chaque colonne, leur ordre, et les carrés que le jeu allume
// de lui-même en SCM et en NAV. C'est l'état où revient PAR DÉFAUT, dans COCKPIT. Rien n'est envoyé au jeu.
import { icon } from "../core/icons.js";
import { onTap } from "../core/touch.js";
import { bus, mem } from "../core/util.js";
import { toast, sheet, choose } from "../core/ui.js";
import { SYS, defMax, pwHabituel, pwEtat, pwNoteEtat, sansTouche } from "../core/vaisseau.js";

const MODES = ["scm", "nav"];
// Une colonne remise reprend sa place d'origine : juste après sa voisine de gauche, même si tu as changé l'ordre des autres
const ORDRE = Object.keys(SYS);
function range(cols, c) {
  const avant = ORDRE.slice(0, ORDRE.indexOf(c.s)).reverse().find((s) => cols.some((x) => x.s === s));
  cols.splice(cols.findIndex((x) => x.s === avant) + 1, 0, c);
}
const ecris = (classe, v) => { const t = { ...(mem.get("power.ships", {}) || {}) }; if (v) t[classe] = v; else delete t[classe]; mem.set("power.ships", t); bus.emit("mem", "power.ships"); }; // COCKPIT le relit

// cfg : { total, cols } affichés. mienne : ce qui est déjà noté pour ce vaisseau. fiche : la base et ton loadout. fait : redessine HANGAR
export function colonnes({ nom, cfg, mienne, fiche, fait }) {
  const n = cfg.cols.length, etats = Object.fromEntries(MODES.map((m) => [m, pwEtat(fiche.classe, m, n)]));
  let cols = cfg.cols.map((c, i) => {
    const v = {}, prop = {};
    for (const m of MODES) {
      const { ref, lv } = etats[m], l = sansTouche(SYS[c.s] || SYS.wpn) ? [lv[i], ref[i]] : [ref[i], lv[i]], x = l.find((y) => y != null);
      prop[m] = x == null; v[m] = Math.min(c.max, x == null ? pwHabituel(c, m) : x);
    }
    return { ...c, de: i, v, prop, mis: {} };
  });
  sheet({
    title: "Power columns · " + nom, ico: "power", size: "lg", cls: "pw2-cfg",
    body: (el) => {
      const pas = (i, k, x, cls = "") => `<div class="pwc-n"><button class="btn small ghost" data-c1="${i}:${k}:-1" aria-label="moins">−</button><b class="num${cls}">${x}</b><button class="btn small ghost" data-c1="${i}:${k}:1" aria-label="plus">+</button></div>`;
      const draw = () => {
        el.innerHTML = `<p class="note">Compare with the game's power panel. <b>Height</b>: how many squares the column has, lit or not. <b>Default</b>: the ones the game lights by itself when you spawn the ship, in SCM and in NAV.${fiche.cols.length ? " The heights come from your loadout and the Star Citizen Wiki database." : ""}${cols.some((c) => MODES.some((m) => c.prop[m])) ? " <b class=\"pwc-vide\">In yellow</b>, what the game usually sets, to be checked." : ""}</p>
          <div class="pwc-row pwc-t"><span></span><em>HEIGHT</em><em>DEFAULT IN SCM</em><em>DEFAULT IN NAV</em><i></i></div>
          ${cols.map((c, i) => { const y = SYS[c.s] || SYS.wpn; return `<div class="pwc-row pwc-c" data-c="${i}"><i class="pwc-g" aria-label="Drag to change the order"></i>${icon(y.ico)}<span>${y.name}</span>${pas(i, "max", c.max)}${MODES.map((m) => pas(i, m, c.v[m], c.prop[m] ? " pwc-vide" : "")).join("")}<button class="btn small ghost" data-x="${i}" aria-label="Remove">${icon("close")}</button></div>`; }).join("")}
          <button class="btn ghost pwc-add">${icon("plus")}<span>ADD A COLUMN</span></button>`;
      };
      draw();
      onTap(el, "[data-c1]", (b) => {
        const [i, k, d] = b.dataset.c1.split(":"), c = cols[+i];
        if (k === "max") { c.max = Math.max(0, Math.min(20, c.max + Number(d))); for (const m of MODES) c.v[m] = Math.min(c.v[m], c.max); }
        else { c.v[k] = Math.max(0, Math.min(c.max, c.v[k] + Number(d))); c.prop[k] = false; c.mis[k] = true; }
        draw();
      });
      onTap(el, "[data-x]", (b) => { if (cols.length > 1) cols.splice(+b.dataset.x, 1); draw(); });
      onTap(el, ".pwc-add", async () => {
        const s = await choose({ title: "System", items: Object.entries(SYS).map(([id, x]) => ({ id, label: x.name, icon: x.ico })) });
        if (!s) return;
        const c = { s, max: defMax() }; range(cols, { ...c, de: null, v: Object.fromEntries(MODES.map((m) => [m, pwHabituel(c, m)])), prop: { scm: true, nav: true }, mis: {} }); draw();
      });
      ordonne(el, (l) => { cols = l.map((k) => cols[k]); draw(); });
    },
    actions: [
      ...(mienne && mienne.cols && fiche.cols.length ? [{ label: "Original columns", icon: "refresh", kind: "ghost", onTap: (close) => { ecris(fiche.classe, mienne.total && mienne.total !== fiche.total ? { total: mienne.total, pour: mienne.pour } : null); close(); fait(); } }] : []),
      { label: "Save", icon: "check", kind: "primary", onTap: (close) => {
        ecris(fiche.classe, { total: cfg.total, pour: fiche.total, cols: cols.map(({ s, max, min }) => (min == null ? { s, max } : { s, max, min: Math.min(min, max) })) });
        pwNoteEtat(fiche.classe, n, cols); close(); fait(); toast(`Columns saved for ${nom}`, "ok");
      } },
    ],
  });
}

// Changer l'ordre des colonnes : la poignée de gauche se glisse au doigt. Le contact est tenu par la fenêtre, la ligne bouge
function ordonne(el, pose) {
  let ligne = null, doigt = null;
  el.addEventListener("pointerdown", (e) => {
    const g = e.target.closest(".pwc-g");
    if (!g || doigt != null || e.button > 0) return;
    ligne = g.closest(".pwc-c"); doigt = e.pointerId; ligne.classList.add("tient"); el.setPointerCapture(doigt); e.preventDefault();
  });
  el.addEventListener("pointermove", (e) => {
    if (e.pointerId !== doigt) return;
    const sous = [...el.querySelectorAll(".pwc-c")].find((l) => { const r = l.getBoundingClientRect(); return l !== ligne && e.clientY > r.top && e.clientY < r.bottom; });
    if (sous) (sous.compareDocumentPosition(ligne) & Node.DOCUMENT_POSITION_FOLLOWING ? sous.before(ligne) : sous.after(ligne));
  });
  const leve = (e) => { if (e.pointerId !== doigt) return; doigt = null; ligne.classList.remove("tient"); pose([...el.querySelectorAll(".pwc-c")].map((l) => +l.dataset.c)); };
  el.addEventListener("pointerup", leve); el.addEventListener("pointercancel", leve);
}
