// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Préparer sa tournée de cargo à la voix : le vaisseau, son module, par où on charge, une livraison en plus. La tournée elle-même
// (« où je mets les caisses », « c'est chargé »…) est dans core/cargo.js. Rien n'est envoyé au jeu.
import { bus, plat, WEB, EN } from "./util.js";
import * as C from "./cargo.js";
import { charge, titre } from "./flotte.js";
import { L, nomDans, nombre, lisCargo, MOT_NOMBRE } from "./entendu.js";
import * as PARTS from "./iris-soutes.js";
import { appelle, nomDit } from "./soute-plan.js";

const DEB = "^(?:(?:tiens|bon|alors|et|ok|bah|ben|vas y|allez|tu peux|peux tu|tu veux bien|je veux que tu|j aimerais que tu|maintenant|finalement|plutot) )*";
const POUR = "(?:pour|dans) (?:le cargo|la tournee|(?:la|les|ma|mes|cette|ces) livraisons?|le fret|le transport|transporter)";
const SOUTE = "(?:montres?|affiches?|ouvre)(?: moi)? (?:la |les |sa )?soutes? d(?:e|u|es)";
const NAVIRE = new RegExp(`${DEB}(?:${POUR} )?(?:prends?|prendre|choisis|choisir|utilises?|selectionnes?|mets|on prend|on part avec|je prends|je pars avec|passe (?:sur|au|a)|calcule (?:avec|pour)|${SOUTE}) (?:(?:le|la|l|mon|ma|un|une) )*(.+?)(?: ${POUR})?$`);
const PILOTE = new RegExp(`${DEB}(?:prends?|choisis|utilises?|suis|mets|montre(?: moi)? la soute (?:de|du)) (?:le vaisseau|celui|la soute du vaisseau|celui la)?(?: ?(?:que je pilote|ou je suis|dans lequel je suis|ou on est))(?: ${POUR})?$`);
const MODULE = new RegExp(`${DEB}(?:avec|mets|montes?|prends|choisis|utilises?|j ai(?: monte| mis)?) (?:le |la |un |les |mon |mes )?modules? (?:de |du |d )?(.+?)(?: ${POUR})?$`);
const SANS_MOD = new RegExp(`${DEB}(?:sans(?: le| aucun)? modules?(?: cargo)?|(?:enleve|retire) (?:le |les |mes |mon )?modules?(?: cargo)?)(?: ${POUR})?$`);
const PORTE = new RegExp(`${DEB}(?:(?:on|je|ca|ca se|elle se|la soute se|tu) )?(?:charges?|charger|chargement|recharge) (?:(?:le |la )?(?:cargo|soute|vaisseau) )?(?:par|de) (?:(?:l|la|le) )?(arriere|avant|(?:cote )?gauche|(?:cote )?droite?|partout|tous les cotes)$`);
const PORTE_AUTO = new RegExp(`${DEB}(?:remets|mets|passe) la porte (?:(?:du cargo|de la soute|du chargement) )?en (?:mode )?auto(?:matique)?$`);
const AJOUTE = new RegExp(`${DEB}(?:ajoutes?|ajouter|rajoutes?|rajouter|notes?|noter|prevois|mets|prepares?|preparer)(?: moi)? (.+)$`), LIVRE = /\b(?:livraisons?|transports?|livrer|livre|destination|tournee)\b/;
const QTE = new RegExp(`\\b(${MOT_NOMBRE}) ?(?:s ?c ?u|escu|scus|ess ?cu)\\b`);
const OU = "(?:pour|vers|a livrer (?:a|au|sur|vers)|a destination (?:de|du|d)|jusqu (?:a|au)|destination)", DE = "(?:depuis|en partant de|a ramasser (?:a|au|sur)|ramasses? (?:a|au|sur)|pris(?:es)? (?:a|au|sur))";
const ANNULE = new RegExp(`${DEB}(?:annule|retire|enleve|supprime) (?:la |cette |ma )?(?:derniere )?livraison$`);
const NON = /\b(?:ne|n|pas|arrete|annule|demande[rz]?|stock|qualite)\b/;
const SENS = { arriere: "arriere", avant: "avant", gauche: "gauche", droite: "droite", droit: "droite", partout: "partout", "tous les cotes": "partout" };
const DITS = { arriere: "par l'arrière", avant: "par l'avant", gauche: "par la gauche", droite: "par la droite", partout: "de partout" };
const TRAD = [["avant", "front"], ["arriere", "rear"], ["medical", "medical"], ["fret", "cargo"], ["transport", "cargo"]];

let lit = null, derniere = "";
export const amorce = () => (WEB ? Promise.resolve() : (lit = lit || (async () => { const d = await charge().catch(() => null), miens = d && !d.erreur ? d.vaisseaux.filter((v) => v.f && v.f.scuMax > 0).flatMap((v) => [...new Set([titre(v), v.f.nom])].map((n) => ({ slug: v.f.slug, n }))) : []; await lisCargo(miens); })().catch((e) => { lit = null; console.warn("[cargo] noms", e.message); })));
bus.on("noms", () => { lit = null; amorce(); });

// Une livraison dite → { q, scu, vers, de }, ce qui manque reste vide. null : ce n'en est pas une
function livraison(t) {
  const m = AJOUTE.exec(t); if (!m) return null; const s = m[1], q = QTE.exec(s), mot = LIVRE.test(s); if (!q && !mot) return null;
  const ici = new RegExp(`\\b${DE} (.+?)(?= ${OU} |$)`).exec(s), sans = ici ? s.replace(ici[0], " ").replace(/\s+/g, " ").trim() : s, o = new RegExp(`\\b${mot ? `(?:${OU}|a|au|sur)` : OU} (.+)$`).exec(sans.replace(/^.*?\b(?:s ?c ?u|escu|scus|ess ?cu)\b/, (x) => " ".repeat(x.length)));
  const vers = o && nomDans(o[1], L.lieux), de = ici && nomDans(ici[1], L.lieux); if (!mot && !vers) return null; // « ajoute 12 SCU de titane à Area18 » : c'est le stock
  const c = new RegExp(`\\b(?:s ?c ?u|escu|scus|ess ?cu)\\b (?:de |du |d |des )?(.+?)(?: ${mot ? `(?:${OU}|a|au|sur)` : OU} |$)`).exec(sans + " "), chose = c && nomDans(c[1], L.choses);
  return { q: chose ? chose.n : "", scu: q ? Math.min(9999, nombre(q[1])) : 0, vers: vers ? vers.n : "", de: de ? de.n : "" };
}

// → null, ou { quoi, … }
export function comprend(brut) {
  if (WEB) return null;
  const t = plat(brut); if (!t || t.length > 140) return null;
  if (ANNULE.test(t)) return { quoi: "annule" };
  // Une partie de la soute à laisser vide. Sans le mot « soute », il faut un vaisseau qui en a plusieurs
  const s = PARTS.comprend(t, (n) => nomDans(n, L.vaisseaux)), c = s && C.laSoute(); if (s && (s.sur || s.x || (c && c.S.length > 1)) && !(s.cette && !s.sur && C.regardee() < 0)) return { quoi: "parts", s };
  if (NON.test(t)) return null;
  if (PILOTE.test(t)) return { quoi: "navire", x: { slug: "", n: "" } };
  let m;
  if (PORTE_AUTO.test(t)) return { quoi: "porte", v: "auto" };
  if ((m = PORTE.exec(t))) return { quoi: "porte", v: SENS[m[1].replace("cote ", "")] };
  if (C.montages().length > 1) {
    if (SANS_MOD.test(t)) return { quoi: "module", id: "" };
    if ((m = MODULE.exec(t))) { const l = C.montages().filter((x) => x.id), dit = TRAD.reduce((s, [a, b]) => s.replace(new RegExp(`\\b${a}\\b`, "g"), b), m[1]), x = /^cargo$/.test(dit) ? [...l].sort((a, b) => b.scu - a.scu)[0] : nomDans(dit + " module", l.map((y) => ({ n: y.nom, id: y.id }))); if (x) return { quoi: "module", id: x.id }; }
  } else if (SANS_MOD.test(t) || ((m = MODULE.exec(t)) && /^(?:cargo|fret|transport)$/.test(m[1]))) return { quoi: "module", id: null };
  if ((m = NAVIRE.exec(t))) { const x = nomDans(m[1], L.vaisseaux); if (x) return { quoi: "navire", x }; }
  const l = livraison(t); return l && (l.scu || l.vers || l.q || LIVRE.test(t)) ? { quoi: "ajoute", l } : null;
}

const scu = (v) => `${v.total} SCU`, de1 = (n, lieu) => (EN ? (lieu ? "from " : "of ") : /^[aeiouyéè]/i.test(n) ? "d'" : "de ") + n; // « d'Orison », « de Lorville »
// « la soute avant gauche et l'élévateur »
const liste = (l) => l.map((s) => (s.nom === "élévateur" ? "l'élévateur" : "la " + appelle(s))).join(", ").replace(/, ([^,]*)$/, " et $1");
async function parts({ vide, l, cette, toutes, x }) {
  if (x && (C.vaisseau() || {}).slug !== x.slug) { const r = await C.choisisVaisseau(x.slug); if (r && !r.ok) return { dit: `Je n'arrive pas à lire la soute de ce vaisseau : ${x.n}.` }; }
  const c = C.laSoute(), n = C.vaisseau(); if (!c) return { dit: "Dis-moi d'abord quel vaisseau tu prends." };
  if (c.S.length < 2) return { dit: `${n.nom} n'a qu'une seule soute.` };
  const vue = C.regardee(), i = toutes ? c.S.map((_, k) => k) : cette ? (vue >= 0 ? [vue] : []) : PARTS.lesquelles(l, c.S, c.place), noms = c.S.map((s) => nomDit(s.nom)).sort((a, b) => (a.length === 1 && b.length === 1 ? a.localeCompare(b) : 0)).join(", ");
  if (!i.length) return { dit: cette ? `Laquelle ? Touche-la sur le dessin, ou dis son nom : ${noms}.` : `Je ne vois pas cette partie sur ce vaisseau. Il a : ${noms}.` };
  const change = i.filter((k) => c.S[k].ferme !== vide); if (!change.length) return { dit: vide ? "C'est déjà noté, rien n'y va." : "Elle sert déjà." };
  if (vide && c.S.every((s, k) => s.ferme || change.includes(k))) return { dit: "Il ne resterait plus de place pour charger. J'en laisse au moins une." };
  for (const k of change) C.ferme(k);
  const S = change.map((k) => c.S[k]), t = scu(C.vaisseau());
  return { dit: vide ? `C'est noté : rien dans ${liste(S)}. Il reste ${t}.` : `${liste(S).replace(/^./, (a) => a.toUpperCase())} ${S.length > 1 ? "servent" : "sert"} de nouveau : ${t}.` };
}
// → { dit, fiche } : fiche, une livraison à finir au doigt dans sa fenêtre
export async function repond({ quoi, x, id, v, l, s }) {
  if (quoi === "parts") return parts(s);
  const n = C.vaisseau();
  if (quoi === "navire") {
    const r = await C.choisisVaisseau(x.slug), s = C.vaisseau();
    if ((r && !r.ok) || !s) return { dit: x.slug ? `Je n'arrive pas à lire la soute de ce vaisseau : ${x.n}.` : "Je ne sais pas dans quel vaisseau tu es." };
    return { dit: s.total ? `C'est noté : ${s.nom}, ${scu(s)}.` : `${s.nom} n'a pas de soute.` };
  }
  if (!n && quoi !== "ajoute" && quoi !== "annule") return { dit: "Dis-moi d'abord quel vaisseau tu prends." };
  if (quoi === "module" && id == null) return { dit: `${n.nom} n'a pas de module pour le cargo.` };
  if (quoi === "module") { C.choisisModule(id); const s = C.vaisseau(), y = C.montages().find((z) => z.id === id); return { dit: `${n.nom}, ${id ? "avec " + y.nom : "sans module"} : ${scu(s)}.` }; }
  if (quoi === "porte") { C.choisisPorte(v); return { dit: v === "auto" ? `${n.nom} : la porte est en automatique.` : `C'est noté : ${n.nom} se charge ${DITS[v]}.` }; }
  if (quoi === "annule") { const y = C.livraisons().filter((z) => z.mien && !z.id && !C.livree(z)), d = y.find((z) => z.k === derniere) || y[y.length - 1]; if (!d) return { dit: "Tu n'as pas ajouté de livraison." }; if (C.bordDe(d.k)) return { dit: "Ses caisses sont à bord. Retire-la à l'écran, si tu es sûr." }; C.retire(d.k); derniere = ""; return { dit: `Retirée : ${d.scu} SCU ${de1(d.q)}, pour ${C.lieuCourt(d.vers)}.` }; }
  const de = l.de || C.lieuIci(), tout = l.q && l.scu && l.vers && de && !C.memeLieu(de, l.vers);
  if (!tout) return { dit: "Je te prépare la livraison, complète et valide.", fiche: { de, l: [{ q: l.q, scu: l.scu, vers: l.vers }] } };
  derniere = C.ajoute({ q: l.q, scu: l.scu, vers: l.vers, de }); return { dit: `Ajouté : ${l.scu} SCU ${de1(l.q)}, ${de1(C.lieuCourt(de), true)} à ${C.lieuCourt(l.vers)}.` };
}
