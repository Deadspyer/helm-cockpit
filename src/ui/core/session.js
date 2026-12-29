// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Session de jeu : de ta première image en jeu à la fermeture de Star Citizen. Solde au début et à la fin, gains et dépenses,
// vols, distance, activités, crashs, objectifs. Gardée pour toujours dans la base (table sessions, services/helmdb.js).
// Quand le jeu se ferme, le récapitulatif s'affiche tout seul (modules/session.js). Le solde vient de la télémétrie.
// Affichage et mémoire seulement : rien n'est envoyé au jeu, et rien ne quitte ce PC.
import { bus, plat } from "./util.js";
import { store } from "./store.js";
import { veh, lieuDe, contratDe } from "../data/decks.js";
import * as flightlog from "./flightlog.js";

const H = window.helm;
const REPRISE = 15 * 60000; // jeu planté puis relancé dans le quart d'heure : la même session continue
const COURTE = 180;         // moins de trois minutes en jeu : pas une session
const POINTS = 120;         // points gardés pour la courbe du solde

let s = null, vuA = 0, garde = 0, zero = 0, navire = null, contrat = { id: "", n: 0 }, fin = 0, dernier = null; // dernier : la session qui vient de finir
export const enCours = () => s;

// « Iris, montre ma session », « combien j'ai gagné aujourd'hui ? »
const NON = /\b(?:ne|n|pas|arrete|evite|oublie)\b/;
const VOIR = /^(?:(?:affiche|montre|ouvre|revois|revoir|voir|va sur|refais voir)(?: moi)? )?(?:(?:le |un )?(?:bilan|recap|recapitulatif|resume) (?:de |de la |de ma |de cette )?(?:derniere )?session|(?:la |ma |cette |l ecran de )?(?:derniere |fin de )?session)(?: de (?:vol|jeu))?$/;
const GAINS = /^(?:j ai |on a |c est )?(?:combien|quoi)(?: est ce qu(?:e j|on|e on) ?| j| on)? ?(?:ai|a)? ?(?:j |on )?(?:gagne|fait de gains?|gagner)(?: (?:aujourd hui|ce soir|cette session|dans la session|pendant la session|depuis le debut))?$/;
const GAINS2 = /^(?:j ai|on a) (?:gagne|fait) combien(?: (?:aujourd hui|ce soir|cette session|dans la session|pendant la session|depuis le debut))?$/;
// « Combien d'heures j'ai joué en tout ? », « mes statistiques » : les journaux du jeu, depuis le premier (services/parcours.js)
const TOUJOURS = /^(?:(?:affiche|montre|ouvre|voir|donne|dis)(?: moi)? )?(?:toutes )?(?:mes|mon|les) (?:stats?|statistiques?|chiffres|parcours)(?: (?:depuis (?:toujours|le debut)|de jeu|globales?|en tout))?$|\b(?:combien (?:d heures?|de temps)|depuis combien de temps)\b.*\b(?:je joue|j ai joue|on a joue|jouees?|passe (?:sur|dans|en) (?:le |en )?(?:jeu|star citizen|vol))\b/;
export function comprend(brut) { const t = plat(brut); return !t || NON.test(t) ? null : TOUJOURS.test(t) && !/\b(?:aujourd hui|ce soir|session|hier|cette semaine)\b/.test(t) ? "toujours" : VOIR.test(t) ? "voir" : GAINS.test(t) || GAINS2.test(t) ? "gains" : null; }
const argent = (n) => Math.abs(Math.round(n)).toLocaleString("fr-FR") + " crédits";
export async function raconte(quoi = "") {
  if (quoi === "toujours") {
    const p = await H.session.toujours().catch(() => null);
    if (!p || !p.ok) return "Je ne trouve pas les journaux du jeu.";
    const h = Math.round(p.s / 3600), b = p.vaisseaux[0];
    return `Depuis le ${new Date(p.depuis).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}, Star Citizen est resté ouvert ${h} heure${h > 1 ? "s" : ""}, en ${p.n} fois.${b ? ` Le vaisseau que tu pilotes le plus : ${b.nom}.` : ""}`;
  }
  const x = s || (await H.session.liste(1).catch(() => []))[0];
  if (!x) return "Je n'ai pas encore de session en mémoire. Joue un peu, on en reparle.";
  if (x === s) await ecrit();
  const d = x.uec0 == null ? null : x.uec1 - x.uec0, vols = x.vols ? `, en ${x.vols === 1 ? "un vol" : x.vols + " vols"}` : "";
  const quand = x === s ? "Depuis le début de la session" : "La dernière fois";
  return d == null ? `${quand}, le jeu ne m'a pas donné ton solde.` : d > 0 ? `${quand}, tu as gagné ${argent(d)}${vols}.` : d < 0 ? `${quand}, tu as perdu ${argent(d)}${vols}.` : `${quand}, ton solde n'a pas bougé${vols}.`;
}

const neuve = (at) => ({ started_at: at, ended_at: at, jeu: 0, uec0: null, uec1: null, gagne: 0, depense: 0, courbe: [], vols: 0, vol: 0, km: 0, vmax: 0, sauts: 0, act: {}, impacts: 0, crashs: 0, morts: 0, objectifs: 0, stock: {}, ships: {}, lieux: [] });
const bateau = (nom, code) => { const o = (s.ships[nom] = s.ships[nom] || { s: 0, vols: 0, crashs: 0, gagne: 0, code: "" }); if (code) o.code = code; return o; };

function point(t) {
  const x = Math.round((t - s.started_at) / 1000), l = s.courbe, d = l[l.length - 1];
  if (d && x - d[0] < 5) d[1] = s.uec1; else l.push([x, s.uec1]);
  // Trop de points : un sur deux, en gardant les bouts
  if (l.length > POINTS) s.courbe = l.filter((_, i) => i % 2 === 0 || i === l.length - 1);
}
function solde(n, t) {
  if (!Number.isFinite(n)) return;
  if (s.uec0 == null) { s.uec0 = s.uec1 = n; return point(t); }
  // Le solde peut passer par zéro le temps d'un chargement : il doit y rester pour compter
  if (n === 0 && s.uec1 > 0) { zero = zero || t; if (t - zero < 20000) return; } else zero = 0;
  if (n === s.uec1) return;
  if (!s.uec1 && !s.gagne && !s.depense && s.jeu < 120) { s.uec0 = s.uec1 = n; s.courbe = []; return point(t); }
  const d = n - s.uec1;
  s.uec1 = n;
  if (d > 0) { s.gagne += d; if (navire) bateau(navire.nom, navire.code).gagne += d; } else s.depense -= d; // un gain va au dernier vaisseau piloté
  point(t);
}

function image(f) {
  const t = Date.now(), ingame = f && f.game && f.game.state === "GAME_STATE_IN_GAME";
  if (!ingame) { vuA = 0; return; }
  if (!s) { // relancé dans le quart d'heure : la même session continue
    s = dernier && t - dernier.ended_at < REPRISE ? dernier : neuve(t);
    navire = null; contrat = { id: "", n: 0 };
  }
  if (vuA) s.jeu += Math.min(5, (t - vuA) / 1000);
  vuA = s.ended_at = t;
  const st = (f.actor && f.actor.state) || {}, v = veh(f);
  if (v && st.operator_mode) navire = { nom: v.name || v.class_name || "", code: v.class_name || "" };
  if (navire && !navire.nom) navire = null;
  if (st.uec_balance != null) solde(Number(st.uec_balance), t);
  for (const e of (f.events && f.events.events) || []) if (/ACTOR_DEAD$/.test(e.type)) s.morts++;
  const p = lieuDe(f);
  if (p && s.lieux[s.lieux.length - 1] !== p && s.lieux.length < 60) s.lieux.push(p);
  const c = contratDe(f), id = c ? c.contract_id || c.title || "" : "", n = Number(c && c.objectives_completed) || 0;
  if (id && id === contrat.id && n > contrat.n) s.objectifs += n - contrat.n;
  contrat = { id, n };
  if (t - garde > 60000) { garde = t; ecrit(); }
}
const ecrit = () => (s && s.jeu >= COURTE ? H.session.garde(s).then((r) => r && r.ok === false && console.warn("[session]", r.msg)).catch((e) => console.warn("[session]", e.message)) : null);

// Un vol vient de finir (core/flightlog.js)
bus.on("vol", (r) => {
  if (!s) return;
  const crash = r.data.end === "crash" ? 1 : 0;
  s.vols++; s.vol += r.duration_s; s.km += r.distance_km || 0; s.vmax = Math.max(s.vmax, r.max_speed || 0); s.sauts += r.qt_jumps || 0; s.impacts += r.data.hits || 0; s.crashs += crash;
  for (const [k, x] of Object.entries(r.data.act)) s.act[k] = (s.act[k] || 0) + x;
  if (r.ship) { const o = bateau(r.ship, r.data.code); o.s += r.duration_s; o.vols++; o.crashs += crash; }
});
bus.on("stock-added", (l) => {
  if (!s || !Array.isArray(l)) return;
  for (const x of l) { const n = Number(x.qte) || 0; if (n && x.nom && (s.stock[x.nom] || Object.keys(s.stock).length < 40)) s.stock[x.nom] = (s.stock[x.nom] || 0) + (/cscu/i.test(x.unite || "") ? n / 100 : n); }
});

// Le jeu s'est fermé : on laisse passer dix secondes (deux minutes si Helm ne voit pas les programmes : la connexion seule
// se coupe aussi en changeant de serveur), puis la session se clôt et se montre.
function ferme() {
  if (store.gameUp || !s) return;
  flightlog.clos();
  const x = s, montre = x.jeu >= COURTE;
  s = null; vuA = 0;
  if (!montre) return;
  dernier = x;
  H.session.garde(x).catch((e) => console.warn("[session]", e.message)).then(() => bus.emit("session-finie", x));
}
bus.on("jeu", (la) => {
  clearTimeout(fin);
  if (la) return;
  const voit = !!(store.perf && (store.perf.procs || []).length);
  if (s) fin = setTimeout(ferme, voit ? 10000 : 120000);
});

export async function init() {
  // Helm relancé en pleine partie : la session d'il y a moins d'un quart d'heure reprend
  const l = await H.session.liste(1).catch(() => []);
  if (l[0] && !s && Date.now() - l[0].ended_at < REPRISE) dernier = { ...neuve(l[0].started_at), ...l[0] };
  bus.on("frame", (f) => { try { image(f); } catch (e) { console.error("[session]", e); } });
}
