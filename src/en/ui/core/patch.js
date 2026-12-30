// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que la dernière mise à jour du jeu a changé pour toi (services/patch.js), en mots : pour le bandeau, la fenêtre et Iris.
import { plat, esc } from "./util.js";
import { NOMS } from "../data/binds-ordre.js";

const s = (n) => (n > 1 ? "s" : ""), nb = (n) => Math.round(n).toLocaleString("en-GB");
// « Qu'est-ce que le patch a changé ? », « j'ai perdu des touches avec la mise à jour ? ». Pas la mise à jour de Helm lui-même
const PATCH = /\b(?:patch|(?:mise a jour|maj|version) du jeu|(?:derniere|nouvelle) (?:mise a jour|maj|version))\b/, QUOI = /\b(?:change|changement|nouveau|nouveaute|neuf|perdu|bouge|modifie|apporte|casse)(?:e|s|es)?\b/, NON = /\b(?:helm|ton|pilote|windows|spotify|quand|demain|prochaine?|attend|attends)\b/;
export const comprend = (brut) => { const t = plat(brut); return PATCH.test(t) && QUOI.test(t) && !NON.test(t); };

export const nomAction = (cle) => { const n = NOMS.get(cle); return (n && n.fr) || cle.replace(/^.*\//, "").replace(/^[vf]_/, "").replace(/_/g, " "); };
export const nbTouches = (d) => (d.touches ? d.touches.perdues.length + d.touches.changees.length : 0);
const CHAMP = { scu: "cargo hold", scuMax: "cargo hold with its modules", auec: "in-game price", equipage: "crew", prets: "loaners" };
const val = (k, v) => (k === "scu" || k === "scuMax" ? `${nb(v || 0)} SCU` : k === "auec" ? (v ? `${nb(v)} aUEC` : "not for sale") : k === "prets" ? (v && v.length ? v.join(", ") : "none") : String(v || "?"));
// « soute 96 → 128 SCU »
export const enClair = (x) => (x.quoi === "jeu" ? (x.apres ? "now in the game" : "no longer in the game") : `${CHAMP[x.quoi]}: ${val(x.quoi, x.avant)} → ${val(x.quoi, x.apres)}`);

// La phrase d'Iris. miens : les blueprints cochés par le joueur
export function phrase(d, miens = new Set()) {
  if (!d) return "The game hasn't changed version since I started watching.";
  const l = [], n = nbTouches(d), v = d.vaisseaux, p = d.plans, partis = p.partis.filter((x) => miens.has(x.id)).length;
  if (n) l.push(`${n} keybind${s(n)} to redo`);
  if (v.length) l.push(v.length < 4 ? `changes on ${v.map((x) => x.nom).join(", ").replace(/, ([^,]*)$/, " and $1")}` : `changes on ${v.length} of your ships`);
  if (p.neufs.length) l.push(`${p.neufs.length} more blueprint${s(p.neufs.length)}`);
  if (partis) l.push(`${partis} of your blueprints gone`);
  if (l.length) return `Since ${d.de}: ${l.join(", ")}.`;
  return d.touches ? `Since ${d.de}, nothing has changed for you.` : `Since ${d.de}, nothing spotted for now. As for your keybinds, I compare them once the game has run.`;
}

// Les trois blocs de la fenêtre. bouton(b, manettes) : comment TOUCHES écrit un bouton
export function blocs(d, bouton, miens = new Set()) {
  const t = d.touches, l = t ? [...t.perdues, ...t.changees] : [], partis = d.plans.partis.filter((x) => miens.has(x.id));
  const touches = !t ? `<p class="note">Helm compares them once the game has run in ${esc(d.vers)}.</p>` : !l.length ? `<p class="pt-ok">${nb(t.gardees)} keybinds checked, none of them changed.</p>`
    : `${t.numeros.map((x) => `<p class="note">${esc(x.nom)}: the game calls it ${esc(x.a)}, it used to be ${esc(x.de)}. That's probably the cause.</p>`).join("")}${l.map((x) => `<div class="pt-l"><b>${esc(nomAction(x.cle))}</b><span>${x.avant.map((b) => esc(bouton(b, t.devices))).join(", ")}</span></div>`).join("")}`;
  const vaisseaux = d.vaisseaux.length ? d.vaisseaux.map((v) => `<div class="pt-l haut"><b>${esc(v.nom)}</b><span>${v.d.map((x) => esc(enClair(x))).join("<br>")}</span></div>`).join("") : `<p class="pt-ok">Nothing changed in your cards.</p><p class="note">They follow a patch a few days late: Helm will let you know.</p>`;
  const plans = `${partis.length ? `<p class="note">Checked on your side, and no longer in the list:</p>${partis.map((x) => `<div class="pt-l"><b class="bad">${esc(x.nom)}</b></div>`).join("")}` : ""}${d.plans.neufs.length ? d.plans.neufs.slice(0, 60).map((x) => `<div class="pt-l"><b>${esc(x.nom)}</b></div>`).join("") + (d.plans.neufs.length > 60 ? `<p class="note">and ${d.plans.neufs.length - 60} others.</p>` : "") : partis.length ? "" : `<p class="pt-ok">No new ones for now.</p>`}`;
  return [["keyboard", l.length ? `${l.length} KEYBIND${l.length > 1 ? "S" : ""} TO REDO` : "YOUR KEYBINDS", touches, l.length ? "bad" : ""], ["ship", "YOUR SHIPS", vaisseaux, ""], ["layers", d.plans.neufs.length ? `${d.plans.neufs.length} MORE BLUEPRINT${d.plans.neufs.length > 1 ? "S" : ""}` : "BLUEPRINTS", plans, ""]];
}
