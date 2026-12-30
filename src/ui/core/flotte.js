// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Mon hangar, côté page : les vaisseaux joints (services/hangar.js), et ce qu'Iris en dit à la voix.
import { bus, mem, plat, ecart } from "./util.js";
import * as EQ from "./equip.js";
import { total } from "./fracture-calc.js";

const H = window.helm;
export const nb = (n) => Math.round(n).toLocaleString("fr-FR");
export const titre = (v) => v.mien || v.petit || v.nom; // le nom que tu lui as donné dans Helm, sinon celui du site RSI, sinon le modèle
// 2 510 000 → « 2,51 M aUEC »
export const auec = (n) => (n == null ? "?" : Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " M aUEC" : nb(n) + " aUEC");

export const heures = (s) => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : m + " min"; };

let donnees = null, noms = [], enPret = [];
export async function charge(force = false) {
  if (donnees && !force) return donnees;
  const d = await H.hangar.tout();
  donnees = d.ok ? d : null;
  if (donnees) baptise(donnees); else noms = [];
  enPret = donnees ? donnees.prets.map((p) => p.f.nom) : [];
  return donnees;
}
// Les noms donnés dans Helm : « hangar.noms » { [vaisseau]: nom }. À la voix, « mon Orion » marche encore une fois rebaptisé
function baptise(d) {
  const n = mem.get("hangar.noms", {}) || {};
  d.vaisseaux.forEach((v, i) => { v.mien = (v.f && n[EQ.cle(d, { i })]) || ""; });
  noms = d.vaisseaux.map((v) => (v.mien || v.petit ? `${titre(v)} ${v.nom}` : v.nom));
}
export function nomme(d, i, nom) {
  const n = { ...(mem.get("hangar.noms", {}) || {}) }, c = EQ.cle(d, { i });
  if (nom) n[c] = nom; else delete n[c];
  mem.set("hangar.noms", n); baptise(d); bus.emit("noms");
}
// Le nom du vaisseau que tu pilotes. Deux du même modèle : le jeu ne dit pas lequel, donc rien
export async function nomPilote(slug) {
  const d = await charge(), l = d && !d.erreur ? d.vaisseaux.filter((v) => v.f && v.f.slug === slug) : [];
  return l.length === 1 ? l[0].mien || l[0].petit || "" : "";
}
// Au démarrage : les noms de tes vaisseaux, pour qu'Iris comprenne « combien vaut mon Carrack » avant l'ouverture de l'écran
export const amorce = () => H.hangar.etat().then((e) => (e.joint || e.enJeu !== "|0") && charge()).catch(() => {});
export function oublie() { donnees = null; noms = []; enPret = []; }

// ------------------------------------------------------------------ à la voix
// « Prêt » veut dire deux choses : ici, toujours « en prêt », « le prêt de », « mes prêts ». Whisper écrit « loaner » comme il peut.
const MIEN = "(?:mon|ma|mes|notre|nos)";
const MOT_PRET = "(?:loa?n[eu]+rs?|l(?:oa|o)ners?|lon[eu]+rs?|low?ner?s?|l ?honneurs?)";
const PRETS = new RegExp(`\\ben prets?\\b(?=.*\\b(?:vaisseau|hangar|pour|avec|quoi|quels?|${MIEN})\\b)|\\b(?:quoi|quels?|qu|mes|ai|vaisseaux?)\\b.*\\b(?:en|de) prets?\\b|\\b(?:le|les|un|des|mes|quels?)(?: est| sont)?(?: le| les)? prets? (?:de|du|pour|avec) (?:${MIEN}|l)\\b|\\bmes prets\\b|\\b${MOT_PRET}\\b(?=.*\\b(?:de|du|pour|avec|vaisseaux?|${MIEN}|j ai)\\b)|\\b(?:${MIEN}|quels?|les) (?:sont )?(?:${MIEN} |les )?${MOT_PRET}\\b`);
const VALEUR = /\b(?:combien|valeur|vaut|valent|vaudrait|prix|coute|coutent)\b/;
const TOUT = new RegExp(`\\b(?:${MIEN} hangar|${MIEN} flotte|${MIEN} vaisseaux)\\b`);
const OUVRE = new RegExp(`^(?:(?:affiche|montre|ouvre|voir|va|passe)(?: moi)?(?: (?:sur|dans|a))? )?(?:(?:l |la |le )?(?:ecran|page|menu|vue) (?:de )?)?(?:${MIEN} hangar|${MIEN} flotte|(?:l )?ecran hangar|page hangar|menu hangar)$`);
const PAS = /\b(?:ne|n|pas|arrete|evite)\b/;
// « Qu'est-ce que j'ai sur mon MOLE ? », « quelles têtes sur mon MOLE ? » : l'équipement que tu as noté
const DEMANDE = /\b(?:qu est ce qu\w*|ce qu\w*|quoi|quel(?:le)?s?|c est quoi|equipements?|lo(?:ad|de?) ?(?:outs?|aoutes?))\b/;
const SUR = new RegExp(`\\bsur (?:${MIEN}|le|la|l)\\b`);
const AUTRE = /\b(?:cargo|scu|soute|cales?|minerais?|carburant|essence|degats?|coque|contrats?|missions?|chargement|argent|credits?)\b/;
const RUBRIQUES = [["minage", /\b(?:tetes?|lasers?|modules?|minage)\b/], ["arme", /\b(?:armes?|armement|canons?|tourelles?)\b/], ["bouclier", /\bboucliers?\b/], ["generateur", /\b(?:generateurs?|centrales?|power ?plan(?:te?)?s?)\b/], ["refroidisseur", /\b(?:refroidisseurs?|coolers?)\b/], ["quantique", /\b(?:quantique|quantum)\b/], ["radar", /\bradars?\b/]];
const COURSES = /\bliste (?:de |des )?courses?\b|\b(?:reste|resterait|quoi|qu est ce qu\w*|quelles? pieces?)\b.*\b(?:a acheter|dois acheter|faut que j achete|dois j acheter|prevu d acheter)\b/;

// Le vaisseau dont tu parles, à une ou deux lettres près
function lequel(t, liste = noms) {
  const m = t.split(" "); let mieux = -1, note = 0;
  liste.forEach((n, i) => {
    const l = plat(n).split(" ").filter((x) => x.length > 2);
    const s = l.filter((x) => m.some((y) => y === x || (x.length > 4 && y.length > 3 && ecart(x, y) <= (x.length > 6 ? 2 : 1)))).length;
    if (s > note) { note = s; mieux = i; }
  });
  lequel.note = note;
  return mieux;
}
// À toi ou prêté : le nom le mieux reconnu. À égalité, celui qui est en jeu.
function duquel(t) {
  const i = lequel(t), ni = lequel.note, p = lequel(t, enPret), np = lequel.note, f = i >= 0 && donnees && donnees.vaisseaux[i].f;
  return np > ni || (np && np === ni && f && !f.jeu) ? { p } : i >= 0 ? { i } : null;
}
// → null, ou { quoi: "ouvre" | "prets" | "valeur" | "equip" | "courses", i } (equip et courses : v = { i } ou { p }, g = la rubrique)
export function comprend(brut) {
  const t = plat(brut);
  if (!t || PAS.test(t)) return null;
  if (OUVRE.test(t)) return { quoi: "ouvre", i: -1 };
  const i = lequel(t);
  if (PRETS.test(t)) return { quoi: "prets", i };
  if (VALEUR.test(t) && (TOUT.test(t) || (i >= 0 && new RegExp(`\\b${MIEN}\\b`).test(t)))) return { quoi: "valeur", i: TOUT.test(t) ? -1 : i };
  const v = duquel(t);
  if (COURSES.test(t)) return { quoi: "courses", v };
  if (!v || !DEMANDE.test(t) || AUTRE.test(t)) return null;
  const g = (RUBRIQUES.find(([, re]) => re.test(t)) || [""])[0];
  return /\b(?:equipements?|lo(?:ad|de?) ?(?:outs?|aoutes?))\b/.test(t) || SUR.test(t) || (g && new RegExp(`\\b(?:de|du) (?:${MIEN}|la|l)?\\b`).test(t)) ? { quoi: "equip", v, g } : null;
}
const liste = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " et " + l[l.length - 1]);
const NOMBRES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"];
const combien = (l) => { const m = new Map(); for (const n of l) m.set(n, (m.get(n) || 0) + 1); return liste([...m].map(([n, k]) => `${NOMBRES[k] || k} ${n}`)); };
const COTES = { "GAUCHE": "à gauche", "CENTRE": "au centre", "DROITE": "à droite" };
// L'équipement dit à voix haute : le minage et ce qui a changé, ou toute une rubrique
function equipement(e, g) {
  const tetes = e.slots.filter((s) => s.k === "minage"), mods = e.slots.filter((s) => s.k === "minemod" && s.monte).map((s) => s.monte), l = [];
  if (tetes.length && (!g || g === "minage")) {
    const memes = tetes.every((s) => s.monte === tetes[0].monte);
    l.push(`${memes ? (tetes.length > 1 ? combien(tetes.map((s) => s.monte)) : "une tête " + tetes[0].monte) : liste(tetes.map((s) => `${COTES[s.p] || ""} ${s.monte}`.trim()))}, ${mods.length ? "avec " + combien(mods) : "sans module"}`);
    if (e.mine) l.push(`ça donne ${nb(total(EQ.lasers(e)).power)} de fracturation`);
  }
  if (g === "minage") return l.length ? l.join(". ") : "pas de laser de minage";
  const gr = EQ.GROUPES.find((x) => x[0] === g), reste = e.slots.filter((s) => !["minage", "minemod"].includes(s.k) && s.monte);
  if (gr) { const x = reste.filter((s) => gr[3].includes(s.k) && s.k !== "saut"); return x.length ? combien(x.map((s) => s.monte)) : "rien de noté là"; }
  const change = reste.filter((s) => s.monte !== s.o);
  if (change.length) l.push(`côté composants, tu as monté ${combien(change.map((s) => s.monte))}`, "le reste est d'origine"); else l.push(l.length ? "le reste est d'origine" : "tout est d'origine");
  return l.join(". ");
}
const phrase = (t) => t.replace(/(^|\. )(\S)/g, (_, a, b) => a + b.toUpperCase());
async function surLesVaisseaux(d, { quoi, v, g }) {
  const de = (x) => (x.p != null ? { x, f: d.prets[x.p].f, n: d.prets[x.p].f.nom, vue: "p" + x.p } : { x, f: d.vaisseaux[x.i].f, n: titre(d.vaisseaux[x.i]), vue: "v" + x.i });
  let l = v ? [de(v)] : [...d.vaisseaux.map((o, i) => ({ i, f: o.f })).filter((o) => o.f && o.f.jeu).map((o) => ({ i: o.i })), ...d.prets.map((_, p) => ({ p }))].map(de).filter((o) => EQ.nbPrevus(EQ.cle(d, o.x)));
  if (v && l[0].f && v.i != null && !l[0].f.jeu) {
    bus.emit("go", { id: "hangar", manual: true, view: "v:" + v.i });
    const p = d.prets.find((o) => o.pour.includes(v.i));
    return `Ton ${l[0].n} n'est pas encore en jeu.${p ? ` Demande-moi plutôt pour ton ${p.f.nom}, celui qu'on te prête.` : ""}`;
  }
  if (!l.length) return "Ta liste de courses est vide.";
  if (!l[0].f) return `Je n'ai pas de fiche pour ton ${l[0].n}.`;
  bus.emit("go", { id: "hangar", manual: true, view: `${quoi === "courses" ? "c" : "e"}:${l[0].vue}` });
  const fiches = await Promise.all(l.map((o) => EQ.lit(EQ.cle(d, o.x), o.f)));
  if (quoi === "equip") {
    const n = EQ.courses(fiches[0]).reduce((s, o) => s + o.nb, 0);
    return `Sur ton ${l[0].n} : ${equipement(fiches[0], g)}.`.replace(/\. (\S)/g, (_, b) => ". " + b.toUpperCase()) + (n && !g ? ` Il te reste ${n > 1 ? `${NOMBRES[n] || n} pièces` : "une pièce"} à acheter.` : "");
  }
  const achats = fiches.map(EQ.courses), tout = achats.flat();
  if (!tout.length) return `Rien à acheter pour ton ${l[0].n}.`;
  const r = await EQ.prix(tout.map((o) => o.vente), []).catch(() => ({ ok: false })), prix = (o) => r.ok && r.l[o.vente] && r.l[o.vente].offres[0].prix * o.nb;
  const somme = tout.reduce((s, o) => s + (prix(o) || 0), 0), sans = r.ok ? tout.filter((o) => !prix(o)).length : 0;
  return l.map((o, i) => `Pour ton ${o.n} : ${liste(achats[i].map((a) => `${NOMBRES[a.nb] || a.nb} ${a.n}`))}.`).join(" ") + (somme ? ` Au meilleur prix, ${nb(somme)} crédits.` : "") + (sans ? ` ${sans > 1 ? `${phrase(NOMBRES[sans] || String(sans))} pièces ne se vendent` : "Une pièce ne se vend"} pas en boutique.` : "");
}
export async function repond(m) {
  const { quoi, i } = m, d = await charge();
  if (!d) { bus.emit("go", { id: "hangar", manual: true }); return "Je n'ai pas encore ton hangar. L'écran t'explique comment me le donner."; }
  if (d.erreur) return "Je n'arrive pas à lire les fiches des vaisseaux. Réessaie plus tard.";
  if (quoi === "equip" || quoi === "courses") return surLesVaisseaux(d, m);
  const x = i >= 0 ? d.vaisseaux[i] : null, un = (s) => `un ${d.prets.find((p) => p.f.slug === s)?.f.nom || s}`;
  bus.emit("go", { id: "hangar", manual: true, view: quoi === "prets" && !x ? "prets" : x ? "v:" + i : "liste" });
  if (quoi === "valeur") {
    const jeu = d.vaisseaux.filter((o) => o.achat), somme = jeu.reduce((s, o) => s + (o.achat.prix || 0), 0);
    const enJeu = jeu.length ? ` ${phrase(NOMBRES[jeu.length] || String(jeu.length))} ${jeu.length > 1 ? "autres achetés" : "autre acheté"} en jeu${somme ? `, pour ${nb(somme)} crédits` : ""}.` : "";
    if (!x) return d.pledges ? `Ton hangar vaut ${nb(d.valeur)} dollars de pledges, pour ${d.pledges} ${d.pledges > 1 ? "vaisseaux" : "vaisseau"}. En boutique, il y en a pour ${nb(d.boutique)}.${enJeu}` : `Tu as ${NOMBRES[jeu.length] || jeu.length} ${jeu.length > 1 ? "vaisseaux achetés" : "vaisseau acheté"} en jeu${somme ? `, pour ${nb(somme)} crédits` : ""}.`;
    if (x.achat) return `Ton ${titre(x)}, tu l'as acheté en jeu${x.achat.prix ? ` ${nb(x.achat.prix)} crédits` : ""}.`;
    const seul = d.vaisseaux.filter((o) => o.lot === x.lot).length < 2, b = x.f && x.f.usd;
    return `Ton ${titre(x)} : ${x.valeur ? `${nb(x.valeur)} dollars ${seul ? "au pledge" : "pour tout le pack"}` : "il ne t'a rien coûté"}${b ? `, ${nb(b)} en boutique` : ""}.`;
  }
  if (x) {
    if (!x.f) return `Je n'ai pas de fiche pour ton ${titre(x)}.`;
    const l = x.f.prets.map(un);
    if (x.f.jeu) return l.length ? `Ton ${titre(x)} est déjà en jeu, et on te prête aussi ${liste(l)}.` : `Ton ${titre(x)} est déjà en jeu. Pas besoin de prêt.`;
    return l.length ? `Ton ${titre(x)} n'est pas encore en jeu. En attendant, on te prête ${liste(l)}.` : `Ton ${titre(x)} n'est pas encore en jeu, et je ne vois pas de prêt pour lui.`;
  }
  return d.prets.length ? `En prêt, tu as ${liste(d.prets.map((p) => `un ${p.f.nom}`))}.` : "Aucun vaisseau en prêt : tous les tiens sont en jeu.";
}
