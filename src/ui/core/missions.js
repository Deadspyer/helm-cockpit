// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le contrat suivi, pour Iris : de quel genre il est, ce qu'elle en lit, et le temps qu'il reste.
// Tout vient de ce que le jeu affiche déjà (titre, objectif, heure de fin). Elle lit et commente, rien n'est envoyé au jeu.
import { plat } from "./util.js";

// Le genre, d'après le titre d'abord (vrais titres de la 4.10, en anglais), puis l'objectif et le donneur d'ordre.
// La première ligne qui reconnaît la phrase gagne.
const GENRES = [
  ["combat", /^(?:destroy|eliminate|detrui|elimine)|\bstolen data\b/],
  ["cargo", /\b(?:cargo|haul(?:ing|er|ers)?|freight|scu|fret|cargaison|marchandises?|transport)\b/],
  ["minage", /\b(?:min(?:ing|ed|er|erals?)|ores?|harvest|gather|collect\w* .*resources?|supply of .*resources?|minage|minerais?|recolte|ressources?)\b/],
  ["salvage", /\b(?:salvage|scrap|reclaim|recuperation|epaves?|ferraille)\b/],
  ["course", /\b(?:race|racing|time trial|course|contre la montre)\b/],
  ["sauvetage", /\b(?:rescue|distress|under attack|in trouble|assistance|medical (?:beacon|emergency)|save|sauvetage|secours|detresse|au secours)\b/],
  ["prime", /\b(?:bounty|bounties|hit|hitter|wanted|track down|taken out|target|assassinat\w*|prime|cible)\b/],
  ["defense", /\b(?:defend|defen[cs]e|protect|escort|guard|stand up|defends?|protege|proteger|escorte)\b/],
  ["enquete", /\b(?:investigat\w*|missing|lost|search|find|locate|dossier|black box|evidence|clues?|mystery|access|enquete|disparus?|boite noire|indices?|recherche)\b/],
  ["combat", /\b(?:destroy|eliminate|attack|assault|strike|ambush|swarm|stop|halt|disable|block|clear|neutrali[sz]e|patrol|bunker|pirates?|outlaws?|vanduul|xenothreat|hostil\w*|reprisal|take out|taking out|security|combat|detrui\w*|elimin\w*|attaque\w*|patrouille)\b/],
  ["livraison", /\b(?:deliver\w*|courier|package|parcel|box(?:es)?|retrieve|recover|livr\w*|colis|coursier|caisses?)\b/],
];
const dans = (t) => { const p = plat(t); const g = p && GENRES.find(([, re]) => re.test(p)); return g ? g[0] : ""; };
export function genre(c) {
  if (!c) return "";
  const o = c.current_objective ? c.current_objective.text : "";
  return dans(c.title) || dans(o) || dans(c.giver_name) || "autre";
}

// Le titre, prêt à être lu : sans parenthèses ni signes. Un contrat contre un autre joueur garde son nom pour lui
export function titreLu(t) {
  let s = String(t || "").replace(/\[[^\]]*\]|\([^)]*\)|\*+/g, " ");
  if (/\bpvp\b|\bplayer\b|\bjoueur\b/i.test(s)) s = s.split(/[:|]/)[0];
  return phrase(s.split("|")[0].replace(/\s+[-–—]\s+/g, ", ").replace(/_/g, " "));
}
// L'objectif : « 0/16 » se lit « 16 »
export const objectifLu = (t) => phrase(String(t || "").replace(/\[[^\]]*\]|\*+/g, " ").replace(/\b\d+\s*\/\s*(\d+)/g, "$1").replace(/\s+[-–—]\s+/g, ", "));
const phrase = (s) => { const x = s.replace(/\s+/g, " ").replace(/^[\s,:;.-]+|[\s,:;.-]+$/g, "").replace(/([.!?])\s+/g, ", "); return x && (/[!?]$/.test(x) ? x : x + "."); };
// Deux objectifs qui ne diffèrent que par leurs nombres (« 2/5 » puis « 3/5 ») : le même
export const memeObjectif = (a, b) => plat(String(a || "").replace(/\d+/g, "")) === plat(String(b || "").replace(/\d+/g, ""));

// SCU demandés par l'objectif en cours (0 : le texte ne le dit pas)
export function scuDemandes(c) { const m = /(?:\d+\s*\/\s*)?(\d+)\s*SCU\b/i.exec((c && c.current_objective && c.current_objective.text) || ""); return m ? Number(m[1]) : 0; }

// Secondes avant la fin du contrat, ou null
export const reste = (c, t = Date.now()) => (c && c.ends_at_unix_ms ? (Number(c.ends_at_unix_ms) - t) / 1000 : null);
export function dureeDite(s) {
  if (s < 55) return `${Math.max(1, Math.round(s / 5) * 5)} secondes`;
  const m = Math.floor(s / 60 + 0.08), h = Math.floor(m / 60), r = m % 60, min = (n) => (n === 1 ? "une minute" : `${n} minutes`);
  return !h ? min(m) : (h === 1 ? "une heure" : `${h} heures`) + (r >= 5 ? ` et ${min(r)}` : "");
}

// ------------------------------------------------------------------ tes demandes
// « Iris, lis la mission », « c'est quoi l'objectif ? », « combien de temps il reste pour la mission ? »
// (l'écoute écrit souvent « l'émission » pour « la mission »)
const M = "(?:(?:la |l |ma |notre |cette |le |mon |ce |les )?(?:e?missions?|contrats?|objectifs?|intitules?|titre)(?: (?:de |du |d )?(?:la |l |ma |mon |notre )?(?:e?mission|contrat|objectif))?(?: (?:en cours|actuelle?|suivie?|du moment|de maintenant))?)";
const NON = /\b(?:ne|n|pas|arrete|oublie|annule|abandonne)\b/;
const DEBUT = "^(?:(?:tiens|bon|alors|et|ok|bah|ben|dis moi|vas y|allez) )*(?:(?:tu peux|peux tu|tu pourrais|tu veux bien|il faut que tu|je veux que tu|j aimerais que tu) )?";
const LIRE = [
  new RegExp(`${DEBUT}(?:me |nous )?(?:re)?(?:lis|lit|lire|lise|dis|dire|dises|redis|rappelle|rappeler|donne|resume|raconte|explique)(?: moi| nous)?(?: c est quoi)? ${M}$`),
  new RegExp(`${DEBUT}(?:c est quoi|c etait quoi|quelle est|quel est|quels sont|qu est ce que c est) (?:deja )?${M}(?: deja)?$`),
  new RegExp(`${DEBUT}on en est ou (?:dans|de|avec|sur) ${M}$`), new RegExp(`${DEBUT}(?:on fait quoi|on a quoi|qu est ce qu on (?:a|fait)) comme mission(?: deja)?$`),
  new RegExp(`${DEBUT}(?:qu est ce qu on doit faire|on doit faire quoi|qu est ce qu on a a faire|c est quoi la suite|c est quoi la prochaine (?:etape|destination)|on va ou(?: maintenant)?|(?:la )?prochaine (?:etape|destination))(?: deja| maintenant)?$`),
];
const TEMPS = [new RegExp(`${DEBUT}(?:il (?:me |nous )?reste combien de temps|combien de temps (?:il |qu il )?(?:me |nous )?reste(?: t il)?) (?:pour|sur|dans) ${M}$`)];
export function comprend(brut) {
  const t = plat(brut);
  return !t || NON.test(t) ? null : TEMPS.some((r) => r.test(t)) ? "temps" : LIRE.some((r) => r.test(t)) ? "lire" : null;
}
