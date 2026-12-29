// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que la dernière mise à jour du jeu a changé pour toi (services/patch.js), en mots : pour le bandeau, la fenêtre et Iris.
import { plat, esc } from "./util.js";
import { NOMS } from "../data/binds-ordre.js";

const s = (n) => (n > 1 ? "s" : ""), nb = (n) => Math.round(n).toLocaleString("fr-FR");
// « Qu'est-ce que le patch a changé ? », « j'ai perdu des touches avec la mise à jour ? ». Pas la mise à jour de Helm lui-même
const PATCH = /\b(?:patch|(?:mise a jour|maj|version) du jeu|(?:derniere|nouvelle) (?:mise a jour|maj|version))\b/, QUOI = /\b(?:change|changement|nouveau|nouveaute|neuf|perdu|bouge|modifie|apporte|casse)(?:e|s|es)?\b/, NON = /\b(?:helm|ton|pilote|windows|spotify|quand|demain|prochaine?|attend|attends)\b/;
export const comprend = (brut) => { const t = plat(brut); return PATCH.test(t) && QUOI.test(t) && !NON.test(t); };

export const nomAction = (cle) => { const n = NOMS.get(cle); return (n && n.fr) || cle.replace(/^.*\//, "").replace(/^[vf]_/, "").replace(/_/g, " "); };
export const nbTouches = (d) => (d.touches ? d.touches.perdues.length + d.touches.changees.length : 0);
const CHAMP = { scu: "soute", scuMax: "soute avec ses modules", auec: "prix en jeu", equipage: "équipage", prets: "vaisseaux prêtés" };
const val = (k, v) => (k === "scu" || k === "scuMax" ? `${nb(v || 0)} SCU` : k === "auec" ? (v ? `${nb(v)} aUEC` : "pas en vente") : k === "prets" ? (v && v.length ? v.join(", ") : "aucun") : String(v || "?"));
// « soute 96 → 128 SCU »
export const enClair = (x) => (x.quoi === "jeu" ? (x.apres ? "maintenant en jeu" : "plus en jeu") : `${CHAMP[x.quoi]} : ${val(x.quoi, x.avant)} → ${val(x.quoi, x.apres)}`);

// La phrase d'Iris. miens : les blueprints cochés par le joueur
export function phrase(d, miens = new Set()) {
  if (!d) return "Le jeu n'a pas changé de version depuis que je regarde.";
  const l = [], n = nbTouches(d), v = d.vaisseaux, p = d.plans, partis = p.partis.filter((x) => miens.has(x.id)).length;
  if (n) l.push(`${n} touche${s(n)} à refaire`);
  if (v.length) l.push(v.length < 4 ? `du changement sur ${v.map((x) => x.nom).join(", ").replace(/, ([^,]*)$/, " et $1")}` : `du changement sur ${v.length} de tes vaisseaux`);
  if (p.neufs.length) l.push(`${p.neufs.length} blueprint${s(p.neufs.length)} de plus`);
  if (partis) l.push(`${partis} de tes blueprints en moins`);
  if (l.length) return `Depuis la ${d.de} : ${l.join(", ")}.`;
  return d.touches ? `Depuis la ${d.de}, rien n'a bougé pour toi.` : `Depuis la ${d.de}, rien de vu pour l'instant. Tes touches, je les compare quand le jeu a tourné une fois.`;
}

// Les trois blocs de la fenêtre. bouton(b, manettes) : comment TOUCHES écrit un bouton
export function blocs(d, bouton, miens = new Set()) {
  const t = d.touches, l = t ? [...t.perdues, ...t.changees] : [], partis = d.plans.partis.filter((x) => miens.has(x.id));
  const touches = !t ? `<p class="note">Helm les compare quand le jeu a tourné une fois en ${esc(d.vers)}.</p>` : !l.length ? `<p class="pt-ok">${nb(t.gardees)} touches vérifiées, aucune n'a bougé.</p>`
    : `${t.numeros.map((x) => `<p class="note">${esc(x.nom)} : le jeu l'appelle ${esc(x.a)}, avant ${esc(x.de)}. C'est sans doute la cause.</p>`).join("")}${l.map((x) => `<div class="pt-l"><b>${esc(nomAction(x.cle))}</b><span>${x.avant.map((b) => esc(bouton(b, t.devices))).join(", ")}</span></div>`).join("")}`;
  const vaisseaux = d.vaisseaux.length ? d.vaisseaux.map((v) => `<div class="pt-l haut"><b>${esc(v.nom)}</b><span>${v.d.map((x) => esc(enClair(x))).join("<br>")}</span></div>`).join("") : `<p class="pt-ok">Rien de changé dans tes fiches.</p><p class="note">Elles suivent un patch avec quelques jours de retard : Helm te préviendra.</p>`;
  const plans = `${partis.length ? `<p class="note">Cochés chez toi, et plus dans la liste :</p>${partis.map((x) => `<div class="pt-l"><b class="bad">${esc(x.nom)}</b></div>`).join("")}` : ""}${d.plans.neufs.length ? d.plans.neufs.slice(0, 60).map((x) => `<div class="pt-l"><b>${esc(x.nom)}</b></div>`).join("") + (d.plans.neufs.length > 60 ? `<p class="note">et ${d.plans.neufs.length - 60} autres.</p>` : "") : partis.length ? "" : `<p class="pt-ok">Aucun de plus pour l'instant.</p>`}`;
  return [["keyboard", l.length ? `${l.length} TOUCHE${l.length > 1 ? "S" : ""} À REFAIRE` : "TES TOUCHES", touches, l.length ? "bad" : ""], ["ship", "TES VAISSEAUX", vaisseaux, ""], ["layers", d.plans.neufs.length ? `${d.plans.neufs.length} BLUEPRINT${d.plans.neufs.length > 1 ? "S" : ""} DE PLUS` : "BLUEPRINTS", plans, ""]];
}
