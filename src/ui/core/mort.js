// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Où tu es mort : un crâne se pose tout seul sur la CARTE dès que ta santé tombe à zéro, ou que le jeu annonce ta mort. Relevé sur
// place par quelqu'un, il s'enlève. Le jeu ne donne pas le point exact : c'est ta dernière position lue sur cet astre, sinon le lieu
// qu'il nomme, sinon l'astre. Rien n'est demandé au jeu.
import { bus, mem, WEB } from "./util.js";
import { store } from "./store.js";
import { lieux as chemin } from "../data/decks.js";
import { bandeau } from "./bandeau.js";
import * as P from "./position.js";

const MAX = 3, JOUR = 86400e3; // les trois dernières, un jour au plus : après, il ne reste rien à aller chercher
const TIENT = 500, DEBOUT = 10000; // zéro tenu une demi-seconde ; en vie depuis dix secondes : relevé, ou réapparu
let vuA = -1e9, neuf = null; // neuf : la mort en cours, jusqu'au retour
let vivant = false, zeroA = 0, vieA = 0, annonce = false, aZero = false, nommee = null; // annonce : le jeu l'a dite ; nommee : le dernier lieu nommé
// { id, at, noms (ce que le jeu nommait), p, lat, lon, alt, lu (heure de la lecture, ou 0), est (estimée depuis), pres (le lieu nommé), de (dans l'espace : la place du dernier endroit connu) }
export const morts = () => mem.get("carte.morts", []).filter((x) => Date.now() - x.at < JOUR);
const garde = (l) => { mem.set("carte.morts", l.slice(0, MAX)); bus.emit("morts"); };
export const efface = (id) => garde(morts().filter((x) => x.id !== id));
export const heure = (at) => { const d = new Date(at); return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, "0")}`; };
export const de = (n) => (/^[aeiouéè]/i.test(n) ? "d'" : "de ") + n; // « près d'Orison »
// En clair : « Daymar, près de Shubin SCD-1 »
export const ou = (x) => (x.pres && x.pres !== x.p ? (x.p ? `${x.p}, près ${de(x.pres)}` : x.pres) : x.p || x.noms[x.noms.length - 1] || "Dans l'espace");

export function note(f, at = Date.now()) {
  const noms = chemin(f), e = P.exacte(), l = e ? null : P.lieuNomme(), x = { id: "m" + at.toString(36), at, noms: noms.length || !nommee || at - nommee.at > 120e3 ? noms : nommee.noms, p: "", lat: null, lon: null, alt: 0, lu: 0, est: false, pres: "", de: null };
  if (e) Object.assign(x, { p: e.p, lat: e.lat, lon: e.lon, alt: Math.max(0, Math.round(e.alt || 0)), lu: e.at, est: e.km > 0.05 });
  else if (l) Object.assign(x, { p: l.p, lat: l.lat, lon: l.lon, pres: l.n });
  else x.de = P.dernierLieu();
  garde([x, ...morts()]); console.log(`[mort] ${e ? "position lue" : l ? "lieu nommé par le jeu" : x.de ? "dernier endroit connu" : "astre ou système seulement"}`);
  return x;
}

// De retour : où c'était, et la carte à un doigt
function retour() {
  const x = neuf; neuf = null; annonce = aZero = false; vieA = 0; if (!x) return;
  setTimeout(() => bandeau({ id: "mort", lv: "warn", ico: "crane", titre: `MORT À ${heure(x.at).toUpperCase()}`, detail: ou(x), sec: 14, bouton: { label: "LA CARTE", run: () => bus.emit("go", { id: "carte", manual: true, view: "mort" }) } }), 5000);
}
// La santé, image par image. Il faut l'avoir vue au-dessus de zéro : une arrivée en jeu, jauges encore vides, ne pose rien
function sante(f, t) {
  const g = f.actor && f.actor.vitals && f.actor.vitals.health, v = g && g.max > 0 ? g.current / g.max : null;
  if (v == null) { zeroA = 0; return; }
  if (v > 0) {
    vivant = true; zeroA = 0; if (!neuf || !aZero) return;
    vieA = vieA || t; if (t - vieA < DEBOUT) return;
    // Ni mort ni réapparition annoncées, et toujours au même endroit : on t'a relevé
    if (!annonce && chemin(f).join() === neuf.noms.join()) { efface(neuf.id); neuf = null; aZero = false; vieA = 0; console.log("[mort] relevé sur place : crâne retiré"); } else retour();
    return;
  }
  vieA = 0; if (neuf) { aZero = true; vivant = false; return; }
  if (!vivant) return; zeroA = zeroA || t;
  if (t - zeroA >= TIENT) { vivant = false; zeroA = 0; aZero = true; annonce = false; neuf = note(f); }
}

export function initMort() {
  if (WEB) return;
  setTimeout(P.amorce, 15000); // les lieux du jeu, pour reconnaître celui qu'il nomme
  bus.on("frame", () => {
    const f = store.frame, t = performance.now(); if (!f) return;
    const h = f.actor && f.actor.state && f.actor.state.location && f.actor.state.location.hierarchy; if (h && h.length && !neuf) nommee = { noms: chemin(f), at: Date.now() };
    for (const e of (f.events && f.events.events) || []) {
      // Déjà posé quand la santé est tombée à zéro : c'est la même mort, le jeu la confirme
      if (/ACTOR_DEAD$/.test(e.type) && t - vuA > 3000) { vuA = t; if (!neuf || annonce) { neuf = note(f); aZero = false; vieA = 0; } annonce = true; }
      else if (/ACTOR_RESPAWN$/.test(e.type) && neuf) retour();
    }
    sante(f, t);
  });
}
