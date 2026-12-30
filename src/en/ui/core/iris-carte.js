// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'écran CARTE à la voix : montrer un astre ou un lieu, dire où il est, le suivre, garder un repère. Tout se passe dans Helm :
// la carte du jeu (Starmap) n'est pas touchée, et rien n'est envoyé au jeu.
import { plat, WEB } from "./util.js";
import { store } from "./store.js";
import { lieuDe } from "../data/decks.js";
import { L, nomDans, nomProche, lisCarte } from "./entendu.js";
import { COULEURS, neufId } from "./carte-calcul.js";
import * as P from "./position.js";
import * as M from "./mort.js";
import * as CG from "./cargo.js";

const H = window.helm;
const DEB = "^(?:(?:tiens|bon|alors|et|ok|bah|ben|dis moi|dis|vas y|allez|tu peux|peux tu|tu veux bien|je veux que tu|j aimerais que tu|maintenant) )*";
const CARTE = "(?:sur|dans) (?:la |ta |ma |l ecran )?carte(?: (?:de |d )?(?:helm|iris))?";
const MOI = new RegExp(`${DEB}(?:(?:donne(?: moi)?|lis|relis|prends|reprends|actualise|recupere|mets a jour|verifie) ma position|(?:montre|affiche|trouve)(?: moi)? (?:ou (?:je suis|on est)|ma position)(?: ${CARTE})?|(?:ou (?:je suis|on est|suis je|est ce qu on est|est ce que je suis)|je suis ou|on est ou) ${CARTE})$`);
const MONTRE = new RegExp(`${DEB}(?:(?:me |nous )?(?:re)?(?:montres?|montrer|affiches?|afficher|trouves?|trouver|cherches?|chercher|zoomes?|centres?|voir|localises?)(?: moi| nous)?(?: (?:voir|ou est|ou se trouve|la carte (?:de|du|sur)))?|(?:c est |il est |elle est )?ou (?:est|se trouve|c est)|c est ou) (.+?)( ${CARTE})?$`);
const VERS = new RegExp(`${DEB}(?:(?:guides?|emmenes?|conduis|diriges?|menes?)(?: moi| nous)? (?:vers|a|au|jusqu a|jusqu au|sur)|(?:mets |donne moi |donne |affiche )?(?:le |un )?cap (?:sur|vers|pour)|(?:c est|on est|je suis) (?:a combien|loin)(?: de)?) (.+?)( ${CARTE})?$`);
const REPERE = new RegExp(`${DEB}(?:(?:mets|met|mettre|poses?|poser|places?|placer|ajoutes?|ajouter|crees?|creer|enregistres?|gardes?|marques?|plantes?|fais) (?:moi )?(?:(?:un|ce|le|cet|une) )?(?:nouveau )?(?:repere|marqueur|reper|repaire|balise)s?|(?:marque|enregistre|garde|note) (?:moi )?(?:cet endroit|cette position|ma position|l endroit|la position))\\b(.*)$`);
const NOM = /(?:appelle[- ]?le|appele[- ]?le|nomme[- ]?le|(?:qui s['’ ]|et )?appel(?:le|é|ée|er)|nommé|du nom de|avec (?:le|pour) nom|sous le nom(?: de)?)\s+(.+)$/i;
const NON = /\b(?:ne|n|pas|arrete|annule|retire|supprime|enleve)\b/;
const FINI = new RegExp(`${DEB}(?:arrete|stoppe?|coupe|enleve|annule|retire)(?: de (?:me|nous) guider| (?:le|ce) (?:guidage|cap)| la fleche)$`);

// « Où je suis mort ? », « guide-moi vers mon corps », « où j'ai laissé mon équipement » ; « montre la tournée sur la carte »
const MORT = new RegExp(`${DEB}(?:(?:montre|affiche|trouve|retrouve|localise|guide|emmene|conduis|mene)s?(?: moi| nous)? |(?:mets |donne moi |donne )?(?:le )?cap |c est )?(?:(?:vers|sur|a|jusqu a) )?(?:ou (?:est|se trouve|c est) )?(?:mon (?:corps|cadavre)|l endroit ou je suis (?:mort|morte)|(?:la )?ou (?:est ce que )?(?:je suis|j etais) (?:mort|morte)|(?:la )?ou (?:est ce que )?j ai laisse (?:mes affaires|mon (?:stuff|equipement|corps)))(?: ${CARTE})?$`);
const TOURNEE = new RegExp(`${DEB}(?:montre|affiche|mets|trace|dessine)s?(?: moi| nous)? (?:la |ma |les arrets de la )?(?:tournee|livraisons?|arrets)(?: de cargo)? ${CARTE}$`);

let lit = null;
export const amorce = () => (WEB || !H.carte ? Promise.resolve() : (lit = lit || lisCarte().catch((e) => { lit = null; console.warn("[carte] noms", e.message); })));
if (!WEB && H.carte && H.carte.onReperes) { H.carte.onReperes(() => { lit = null; amorce(); }); H.carte.onChange(() => { lit = null; amorce(); }); }

// Le lieu où tu es, quand le jeu en donne un que la carte sait placer
const ici = () => { const m = plat(lieuDe(store.frame)); return (m && L.carte.find((x) => x.k === "lieu" && x.lat != null && plat(x.n) === m)) || null; };

// → null, ou { quoi: "moi" | "voir" | "vers" | "repere", x : l'élément reconnu, nom : celui que tu dis }
// large : le nom peut n'être qu'à peu près le bon, à l'oreille. Au bout de la liste des ordres : tout le reste passe avant
export function comprend(brut, large = false) {
  if (WEB) return null;
  let t = plat(brut); if (!t || t.length > 110) return null;
  if (large) t = t.replace(/^(?:ou e|oue|ou )(?=[a-z]{3})(?!est |sont |se )/, "ou est "); // « où édémar », « ou des mares »
  if (FINI.test(t)) return { quoi: "fini" }; if (NON.test(t)) return null;
  if (MOI.test(t)) return { quoi: "moi" };
  if (MORT.test(t)) return { quoi: "mort", vers: /\b(?:guide|emmene|conduis|mene|cap)/.test(t) }; if (TOURNEE.test(t)) return { quoi: "tournee" };
  let m = REPERE.exec(t);
  if (m) {
    const n = NOM.exec(String(brut)), nom = n ? n[1].replace(/[.!?…\s]+$/, "").trim().slice(0, 60) : "", reste = plat(nom ? String(brut).slice(0, n.index) : brut), r = (REPERE.exec(reste) || m)[1].replace(new RegExp(` ${CARTE}`), "").trim().replace(/^(?:ici|la|a cet endroit|a ma position|ou je suis|la ou je suis|maintenant)\b */, "").replace(/ *\b(?:et|ici|la)$/, "");
    if (!r) return { quoi: "repere", x: null, nom };
    const x = nomDans(r.replace(/^(?:sur|a|au|aux|pour|chez) /, ""), L.carte.filter((y) => y.k === "lieu" && y.lat != null)); return x ? { quoi: "repere", x, nom } : null;
  }
  for (const [quoi, re] of [["vers", VERS], ["voir", MONTRE]]) if ((m = re.exec(t))) { const x = nomDans(m[1], L.carte) || ((large || m[2]) && nomProche(m[1], L.carte)); if (x) return { quoi, x }; if (m[2] && quoi === "voir") return { quoi: "rien" }; }
  return null;
}

const maj1 = (s) => s.replace(/^./, (c) => c.toUpperCase());
// → { dit, vue } : ce qu'elle répond, et ce que l'écran CARTE montre
export async function repond({ quoi, x, nom, vers }) {
  if (quoi === "tournee") return CG.enCours() ? { dit: `Here's your route. Next stop: ${CG.suite().ou}.`, vue: "tournee" } : { dit: "There's no route in progress." };
  if (quoi === "mort") {
    const m = M.morts()[0]; if (!m) return { dit: "I have no deaths on record since yesterday. Keep it up." };
    return { dit: `À ${M.heure(m.at)}: ${M.ou(m)}. ${m.lu ? (m.est ? "That's your estimated position at the time." : "That's your last known position.") : m.lat != null ? "That place is all the game gave me." : "The game didn't give me the exact spot."}`, vue: vers && m.lat != null ? "mort:vers" : "mort" };
  }
  if (quoi === "rien") return { dit: "I can't find that name on the map." };
  if (quoi === "fini") { const g = P.guide.vers; P.va(null); return { dit: g ? "All right, I'll stop." : "I'm not guiding you anywhere right now." }; }
  if (quoi === "moi" || (quoi === "repere" && !x) || (quoi === "vers" && x.lat != null && P.surAstre(x.p))) await P.demandeSiBesoin(quoi === "vers" ? 60e3 : 15e3);
  const e = P.exacte(); if (quoi === "moi" && e) return { dit: `You're on ${e.p}. I'll show you where.`, vue: "moi" };
  if (quoi === "moi") { const l = lieuDe(store.frame); return { dit: l ? `According to the game, you're here: ${l}.` : "The game isn't telling me where you are.", vue: "moi" }; }
  if (quoi === "voir") return { dit: x.k === "systeme" ? `Here's ${x.n}.` : `${maj1(x.n)}${x.sous ? ", " + x.sous : ""}.`, vue: "voir:" + (x.v || x.n) };
  if (quoi === "vers") {
    if (x.lat == null) return { dit: `${maj1(x.n)}${x.sous ? ", " + x.sous : ""}. I can show it to you, but I only give a heading to a place on the surface or a marker.`, vue: "voir:" + (x.v || x.n) };
    const d = P.depuis(x.p) ? { p: x.p, n: P.depuis(x.p).n } : ici(); return { dit: !d ? `I'll show you ${x.n}. The game isn't giving me your position, so no heading.` : d.p !== x.p ? `${x.n} is ${x.sous || "elsewhere"}, and you're not there yet.` : d.n === x.n ? "You're already there." : `Heading to ${x.n}. The distance is on screen.`, vue: "vers:" + x.n };
  }
  // Un repère : là où tu es si le jeu donne un lieu que la carte connaît, sinon la fenêtre s'ouvre et tu complètes
  const l = x || (e && { p: e.p, n: e.p, lat: e.lat, lon: e.lon, alt: Math.max(0, Math.round(e.alt)) }) || ici(); if (!l) return { dit: "The game isn't giving me your exact position. I'm opening the window: type it in, or paste it.", vue: "ici" };
  const R = await H.carte.reperes().catch(() => []), n = nom || `${l.n}, marker ${R.filter((r) => r.p === l.p).length + 1}`, r = { id: neufId(), n, p: l.p, lat: l.lat, lon: l.lon, alt: l.alt || 0, dist: null, c: COULEURS[R.length % COULEURS.length] };
  if (!(await H.carte.pose(r).catch(() => false))) return { dit: "I can't save this marker." };
  return { dit: `Noted: ${nom ? `“${nom}”, ${l === x || !e ? "at" : "on"} ${l.n}` : `a marker ${l === x || !e ? "at" : "on"} ${l.n}`}.`, vue: "voir:" + n };
}
