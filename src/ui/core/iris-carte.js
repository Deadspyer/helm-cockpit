// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'écran CARTE à la voix : montrer un astre ou un lieu, dire où il est, le suivre, garder un repère. Tout se passe dans Helm :
// la carte du jeu (Starmap) n'est pas touchée, et rien n'est envoyé au jeu.
import { plat, WEB } from "./util.js";
import { store } from "./store.js";
import { lieuDe } from "../data/decks.js";
import { L, nomDans, nomProche, lisCarte } from "./entendu.js";
import { COULEURS, neufId, espaceVoix } from "./carte-calcul.js";
import * as P from "./position.js";
import * as M from "./mort.js";
import * as CG from "./cargo.js";

const H = window.helm;
const DEB = "^(?:(?:tiens|bon|alors|et|ok|bah|ben|dis moi|dis|vas y|allez|tu peux|peux tu|tu veux bien|je veux que tu|j aimerais que tu|maintenant) )*";
const CARTE = "(?:sur|dans) (?:la |ta |ma |l ecran )?carte(?: (?:de |d )?(?:helm|iris))?";
const MOI = new RegExp(`${DEB}(?:(?:donne(?: moi)?|lis|relis|prends|reprends|actualise|recupere|mets a jour|verifie) ma position|(?:montre|affiche|trouve)(?: moi)? (?:ou (?:je suis|on est)|ma position)(?: ${CARTE})?|(?:ou (?:je suis|on est|suis je|est ce qu on est|est ce que je suis)|je suis ou|on est ou) ${CARTE})$`);
// « On est où ? » : le lieu que donne le jeu, dit à voix haute. Ni la CARTE, ni le chat
const ICI = new RegExp(`${DEB}(?:ou (?:je suis|on est|suis je|sommes nous|est ce qu on est|est ce que je suis)|(?:je suis|on est) ou|(?:quelle est|c est quoi) (?:ma|notre) position)(?: la| ici| maintenant| actuellement| exactement)?$`);
const MONTRE = new RegExp(`${DEB}(?:(?:me |nous )?(?:re)?(?:montres?|montrer|affiches?|afficher|trouves?|trouver|cherches?|chercher|zoomes?|centres?|voir|localises?)(?: moi| nous)?(?: (?:voir|ou est|ou se trouve|la carte (?:de|du|sur)))?|(?:c est |il est |elle est )?ou (?:est|se trouve|c est)|c est ou) (.+?)( ${CARTE})?$`);
const VERS = new RegExp(`${DEB}(?:(?:guides?|emmenes?|conduis|diriges?|menes?)(?: moi| nous)? (?:vers|a|au|jusqu a|jusqu au|sur)|(?:mets |donne moi |donne |affiche )?(?:le |un )?cap (?:sur|vers|pour)|(?:c est|on est|je suis) (?:a combien|loin)(?: de)?|(?:(?:actives?|activer|lances?|lancer|demarres?|demarrer|commences?|commencer|mets|mettre|fais|faire)(?: moi)? )?(?:un |le |mon )?(?:suivi[est]?|guidage) (?:vers|sur|pour|jusqu a|jusqu au|de|du|d)|suis(?= (?:le |la |mon |ma )?(?:repere|marqueur|balise))) (.+?)( ${CARTE})?$`);
// « Le marqueur la planque », « mon repère qui s'appelle la planque » : le nom seul
const DIT_REPERE = /^(?:(?:le|la|mon|ma|ce|un) )?(?:repere|marqueur|reper|repaire|balise)s? (?:(?:qui s appelle|appele|nomme|de|du|sur) )?/;
const REPERE = new RegExp(`${DEB}(?:(?:mets|met|mettre|poses?|poser|places?|placer|ajoutes?|ajouter|crees?|creer|enregistres?|gardes?|marques?|plantes?|fais) (?:moi )?(?:(?:un|ce|le|cet|une) )?(?:nouveau )?(?:repere|marqueur|reper|repaire|balise)s?|(?:marque|enregistre|garde|note) (?:moi )?(?:cet endroit|cette position|ma position|l endroit|la position))\\b(.*)$`);
const NOM = /(?:appelle[- ]?le|appele[- ]?le|nomme[- ]?le|(?:qui s['’ ]|et )?appel(?:le|é|ée|er)|nommé|du nom de|avec (?:le|pour) nom|sous le nom(?: de)?)\s+(.+)$/i;
const NON = /\b(?:ne|n|pas|arrete|annule|retire|supprime|enleve)\b/;
// « Arrête le suivi », « coupe le cap », « ne me guide plus ». Suivi d'un nom, il faut un lieu ou un repère : « le suivi de tête », c'est autre chose
const FINI = new RegExp(`${DEB}(?:(?:arretes?|arreter|stop(?:pe?s?|per)?|coupes?|couper|enleves?|enlever|annules?|annuler|retires?|retirer|desactives?|desactiver)(?: de (?:(?:me|nous) guider|(?:le |la |les )?suivre)| (?:(?:le|ce|mon|notre) )?(?:guidage|cap|suivi[est]?)| la fleche)|ne (?:me|nous) guides? plus)(?: (?:vers|jusqu a|jusqu au|de la|de l|de|du|des|d|sur|la|le|l) (.+?))?( ${CARTE})?$`);
const CIBLE = /^(?:(?:la|le|l|ce|cet|cette|mon|ma|notre) )?(?:reperes?|marqueurs?|balises?|points?|lieu|endroit|destination|cap|carte)$/;

// « Où je suis mort ? », « guide-moi vers mon corps », « où j'ai laissé mon équipement » ; « montre la tournée sur la carte »
const MORT = new RegExp(`${DEB}(?:(?:montre|affiche|trouve|retrouve|localise|guide|emmene|conduis|mene)s?(?: moi| nous)? |(?:mets |donne moi |donne )?(?:le )?cap |c est )?(?:(?:vers|sur|a|jusqu a) )?(?:ou (?:est|se trouve|c est) )?(?:mon (?:corps|cadavre)|l endroit ou je suis (?:mort|morte)|(?:la )?ou (?:est ce que )?(?:je suis|j etais) (?:mort|morte)|(?:la )?ou (?:est ce que )?j ai laisse (?:mes affaires|mon (?:stuff|equipement|corps)))(?: ${CARTE})?$`);
const TOURNEE = new RegExp(`${DEB}(?:montre|affiche|mets|trace|dessine)s?(?: moi| nous)? (?:la |ma |les arrets de la )?(?:tournee|livraisons?|arrets)(?: de cargo)? ${CARTE}$`);

let lit = null;
export const amorce = () => (WEB || !H.carte ? Promise.resolve() : (lit = lit || lisCarte().catch((e) => { lit = null; console.warn("[carte] noms", e.message); })));
if (!WEB && H.carte && H.carte.onReperes) { H.carte.onReperes(() => { lit = null; amorce(); }); H.carte.onChange(() => { lit = null; amorce(); }); }

// Le lieu où tu es, quand le jeu en donne un que la carte sait placer
const ici = () => { const m = plat(lieuDe(store.frame)); return (m && L.carte.find((x) => x.k === "lieu" && x.lat != null && plat(x.n) === m)) || null; };

// → null, ou { quoi: "moi" | "ici" | "voir" | "vers" | "repere", x : l'élément reconnu, nom : celui que tu dis }
// large : le nom peut n'être qu'à peu près le bon, à l'oreille. Au bout de la liste des ordres : tout le reste passe avant
export function comprend(brut, large = false) {
  if (WEB) return null;
  let t = plat(brut); if (!t || t.length > 110) return null;
  if (large) t = t.replace(/^(?:ou e|oue|ou )(?=[a-z]{3})(?!est |sont |se )/, "ou est "); // « où édémar », « ou des mares »
  const f = FINI.exec(t); if (f && (!f[1] || CIBLE.test(f[1]) || nomDans(f[1], L.carte))) return { quoi: "fini" }; if (NON.test(t)) return null;
  if (MOI.test(t)) return { quoi: "moi" }; if (ICI.test(t)) return { quoi: "ici" };
  if (MORT.test(t)) return { quoi: "mort", vers: /\b(?:guide|emmene|conduis|mene|cap)/.test(t) }; if (TOURNEE.test(t)) return { quoi: "tournee" };
  let m = REPERE.exec(t);
  if (m) {
    const n = NOM.exec(String(brut)), nom = n ? n[1].replace(/[.!?…\s]+$/, "").trim().slice(0, 60) : "", reste = plat(nom ? String(brut).slice(0, n.index) : brut), r = (REPERE.exec(reste) || m)[1].replace(new RegExp(` ${CARTE}`), "").trim().replace(/^(?:ici|la|a cet endroit|a ma position|ou je suis|la ou je suis|maintenant)\b */, "").replace(/ *\b(?:et|ici|la)$/, "");
    if (!r) return { quoi: "repere", x: null, nom };
    const x = nomDans(r.replace(/^(?:sur|a|au|aux|pour|chez) /, ""), L.carte.filter((y) => y.k === "lieu" && y.lat != null)); return x ? { quoi: "repere", x, nom } : null;
  }
  for (const [quoi, re] of [["vers", VERS], ["voir", MONTRE]]) if ((m = re.exec(t))) {
    const seul = quoi === "vers" ? m[1].replace(DIT_REPERE, "") : m[1], x = nomDans(m[1], L.carte) || (seul !== m[1] && nomDans(seul, L.carte)) || ((large || m[2]) && nomProche(seul, L.carte)); if (x) return { quoi, x };
    if ((m[2] && quoi === "voir") || (large && seul !== m[1])) return { quoi: "rien" };
  }
  return null;
}

const maj1 = (s) => s.replace(/^./, (c) => c.toUpperCase());
// → { dit, vue } : ce qu'elle répond, et ce que l'écran CARTE montre
export async function repond({ quoi, x, nom, vers }) {
  if (quoi === "tournee") return CG.enCours() ? { dit: `Voilà ta tournée. Prochain arrêt : ${CG.suite().ou}.`, vue: "tournee" } : { dit: "Il n'y a pas de tournée en cours." };
  if (quoi === "mort") {
    const m = M.morts()[0]; if (!m) return { dit: "Je n'ai aucune mort en mémoire depuis hier. Garde ce rythme." };
    return { dit: `À ${M.heure(m.at)} : ${M.ou(m)}. ${m.lu ? (m.est ? "C'est ta position estimée à ce moment-là." : "C'est ta dernière position lue.") : m.lat != null ? "Le jeu ne m'a donné que ce lieu." : "Le point exact, le jeu ne me l'a pas donné."}`, vue: vers && m.lat != null ? "mort:vers" : "mort" };
  }
  if (quoi === "rien") return { dit: "Je ne trouve pas ce nom sur la carte." };
  if (quoi === "fini") { const g = P.guide.vers; P.va(null); return { dit: g ? "D'accord, j'arrête." : "Je ne te guide vers rien, là." }; }
  if (quoi === "moi" || (quoi === "repere" && !x) || (quoi === "vers" && (x.xyz || (x.lat != null && P.surAstre(x.p))))) await P.demandeSiBesoin(quoi === "vers" ? 60e3 : 15e3);
  const e = P.exacte(); if (quoi === "moi" && e) return { dit: `Tu es sur ${e.p}. Je te montre où.`, vue: "moi" };
  const es = e ? null : P.espace(), re = es && P.repereEspace(es.x, es.s), pe = re && P.pres(re);
  if (quoi === "moi" && pe) return { dit: `Tu es dans l'espace, à ${espaceVoix(pe.m)} ${M.de(pe.n)}.`, vue: "moi" };
  if (quoi === "moi" || quoi === "ici") { const l = lieuDe(store.frame); return { dit: l ? `D'après le jeu, tu es ici : ${l}.` : "Le jeu ne me dit pas où tu es.", vue: quoi === "moi" ? "moi" : "" }; }
  if (quoi === "voir") return { dit: x.k === "systeme" ? `Voilà ${x.n}.` : `${maj1(x.n)}${x.sous ? ", " + x.sous : ""}.`, vue: "voir:" + (x.v || x.n) };
  if (quoi === "vers" && x.xyz) {
    const r = P.versEspace(x), vue = "vers:" + x.n; if (!r) return { dit: `Je te montre ${x.n}. Demande ta position une fois dans le même système : je te dirai à combien il est.`, vue };
    if (r.estime && !r.saute) return { dit: `${maj1(x.n)} est à environ ${espaceVoix(r.m)}, d'après ton saut. Redemande ta position : je te dirai où regarder.`, vue };
    return { dit: r.la ? "Tu y es déjà." : `${maj1(x.n)} est à ${espaceVoix(r.m)}. ${r.saute ? `Saute d'abord vers ${r.saute}` : (P.ditRoute(r) || P.ditCiel(r)).replace(/°/g, " degrés")}.`, vue };
  }
  if (quoi === "vers") {
    if (x.lat == null) return { dit: `${maj1(x.n)}${x.sous ? ", " + x.sous : ""}. Je te le montre, mais le cap, je ne le donne que vers un lieu au sol ou un repère.`, vue: "voir:" + (x.v || x.n) };
    const d = P.depuis(x.p) ? { p: x.p, n: P.depuis(x.p).n } : ici(); return { dit: !d ? `Je te montre ${x.n}. Le jeu ne me donne pas ta position, alors pas de cap.` : d.p !== x.p ? `${x.n} est ${x.sous || "ailleurs"}, et tu n'y es pas encore.` : d.n === x.n ? "Tu y es déjà." : `Cap sur ${x.n}. La distance est à l'écran.`, vue: "vers:" + x.n };
  }
  // Un repère : là où tu es si le jeu donne un lieu que la carte connaît, sinon la fenêtre s'ouvre et tu complètes
  const l = x || (pe && { ...re, n: pe.n, de: `dans l'espace, à ${espaceVoix(pe.m)} ${M.de(pe.n)}` }) || (e && { p: e.p, n: e.p, lat: e.lat, lon: e.lon, alt: Math.max(0, Math.round(e.alt)) }) || ici(); if (!l) return { dit: "Le jeu ne me donne pas ta position exacte. J'ouvre la fenêtre : écris-la, ou colle-la.", vue: "ici" };
  const R = await H.carte.reperes().catch(() => []), n = nom || `${l.n}, repère ${R.filter((r) => r.p === l.p).length + 1}`, r = { id: neufId(), n, p: l.p, lat: l.lat, lon: l.lon, alt: l.alt || 0, dist: l.dist || null, xyz: l.xyz || null, c: COULEURS[R.length % COULEURS.length] };
  if (!(await H.carte.pose(r).catch(() => false))) return { dit: "Je n'arrive pas à garder ce repère." };
  if (l.xyz) return { dit: `C'est noté : ${nom ? `« ${nom} »` : "un repère"}, ${l.de}.`, vue: "voir:" + n };
  return { dit: `C'est noté : ${nom ? `« ${nom} », ${l === x || !e ? "à" : "sur"} ${l.n}` : `un repère ${l === x || !e ? "à" : "sur"} ${l.n}`}.`, vue: "voir:" + n };
}
