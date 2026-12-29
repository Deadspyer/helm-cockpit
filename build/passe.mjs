// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Contrôle de ce qu'Iris comprend et répond sans IA : ton passé (core/iris-passe.js), sa voix coupée (core/iris-muet.js), le texte
// soufflé à Whisper (services/souffle.js). Le personnage est inventé pour l'essai.
//   node build/passe.mjs
import { createRequire } from "node:module";
globalThis.window = { helm: { mem: { all: () => ({ __migrated: true }), set() {} } }, addEventListener() {} };
globalThis.document = { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], documentElement: { style: {} } };
const P = await import("../src/ui/core/iris-passe.js"), M = await import("../src/ui/core/iris-muet.js");
const { souffle, recite, situation } = createRequire(import.meta.url)("../src/main/services/souffle.js");
let faux = 0, n = 0;
const voir = (ok, txt) => { n++; if (!ok) { faux++; console.log("  ✗ " + txt); } };

// ------------------------------------------------------------------ ton passé
const F = { lieu: "Lorville", annee: 2921, statut: "civil", metier: "mécanicien de quai", armee: "non", jeux: [], texte: "Mon père réparait des Prospector. J'ai quitté la ville à vingt ans avec un vieux sac. Ma sœur tient encore un bar là-bas." };
const Q = { metier: ["tu sais ce que je faisais avant ?", "je faisais quoi avant ?", "c'était quoi mon ancien métier ?", "tu te rappelles mon ancien boulot"], lieu: ["tu sais d'où je viens ?", "je viens d'où ?", "où est-ce que je suis né ?", "c'est quoi ma planète natale"], age: ["quel âge j'ai ?", "j'ai quel âge ?", "je suis né en quelle année ?"],
  armee: ["j'ai fait l'armée ?", "tu sais si j'ai fait l'armée"], statut: ["je suis citoyen ou civil ?"], jeux: ["qu'est-ce que j'aime faire ?", "c'est quoi mes passions"], tout: ["tu te souviens de mon histoire ?", "tu sais qui je suis ?", "raconte-moi mon histoire", "qui suis-je ?"], proche: ["tu te souviens de mon père ?", "parle-moi de ma sœur"] };
for (const [sujet, l] of Object.entries(Q)) for (const p of l) { const r = P.comprend(p); voir(r && r.sujet === sujet, `« ${p} » : attendu ${sujet}, compris ${r ? r.sujet : "rien"}`); }
for (const p of ["d'où tu viens ?", "tu faisais quoi avant ?", "quel âge tu as ?", "parle-moi de ton père", "je suis né pour ça", "je sais d'où je viens", "où est-ce que je peux vendre avant de partir", "j'ai vu ton ancien vaisseau", "sors le train", "avant je volais en Aurora", "où est ma sœur Alice sur la carte", "qu'est-ce que tu aimes faire ?"]) voir(!P.comprend(p), `« ${p} » n'est pas une question sur son passé : ${JSON.stringify(P.comprend(p))}`);
const dans = (q, re, o = {}) => { const l = P.reponses(P.comprend(q), F, o); voir(l.length && l.every((x) => re.test(x) && !/[{}]|undefined|null/.test(x)), `« ${q} » (${o.ton || "elegante"}) : ${JSON.stringify(l.filter((x) => !re.test(x) || /[{}]|undefined|null/.test(x)).slice(0, 3))}`); };
for (const ton of ["elegante", "piquante", "militaire"]) for (const femme of [false, true]) {
  const o = { ton, femme };
  dans("je faisais quoi avant ?", /mécanicien de quai/i, o); dans("je viens d'où ?", /Lorville/, o); dans("quel âge j'ai ?", /2921|\d+ ans/, o); dans("j'ai fait l'armée ?", /militaire|armée|uniforme|servi/i, o);
  dans("tu te souviens de mon père ?", /père/i, o); dans("parle-moi de ma sœur", /sœur/i, o); dans("qu'est-ce que j'aime faire ?", /./, o); dans("tu te souviens de mon histoire ?", /./, o); dans("je suis citoyen ou civil ?", /civil/i, o);
}
voir(!P.reponses({ sujet: "metier" }, F, { secret: true }).some((x) => /mécanicien|quai|Lorville/i.test(x)), "salon ouvert : elle raconte quand même");
voir(P.reponses({ sujet: "metier" }, null, {}).every((x) => x.length > 5), "sans fiche : pas de réponse");
voir(!P.reponses({ sujet: "metier" }, { ...F, metier: "", texte: "" }, {}).some((x) => /mécanicien/i.test(x)), "sans métier : elle en invente un");
voir(P.reponses({ sujet: "metier" }, { ...F, metier: "Je réparais des moteurs, et mon père aussi" }, {}).every((x) => !/tu étais je/i.test(x)), "métier écrit en phrase : mal repris");

// ------------------------------------------------------------------ elle : son secret ne sort nulle part
const ELLE = await import("../src/ui/core/iris-nom.js"), H = await import("../src/ui/data/iris-histoire.js");
const COUSINE = await import("../src/ui/core/iris-cousine.js");
for (const ton of ["elegante", "piquante", "militaire"]) {
  for (const q of [["cousine", 0], ["reproche", 0], ["reproche", 0.9]]) { const l = COUSINE.reponses({ sujet: q[0] }, ton, q[1]); voir(l.length > 1 && l.every((x) => x.length < 150), `sa cousine : ${q}, ${ton}`); if (ton === "militaire") voir(!l.some((x) => /\b(?:tu|toi|ton)\b/i.test(x)), `sa cousine : ${q}, le caractère militaire tutoie`); }
  for (const x of COUSINE.toutes(ton)) voir(!/siri|apple|iphone|c'est fait|voilà, fait/i.test(x), `sa cousine : « ${x} » dit un nom, ou que c'est fait`);
}
voir(!COUSINE.RADIO.some((x) => /[{}]/.test(x)), "sa cousine, à la radio : un trou dans une phrase");
const ecrit = [...COUSINE.toutes("elegante"), ...COUSINE.toutes("piquante"), ...COUSINE.toutes("militaire"), ...ELLE.toutes("elegante"), ...ELLE.toutes("militaire"), ...H.STORY, ...H.default.flat().filter((x) => typeof x === "string")];
for (const x of ecrit) voir(!/refused|refus[ée]|interdite?\b|ill[ée]gale|c'est moi qu/i.test(x), `elle se trahit : « ${x} »`);
for (const k of ["sigle", "prototype", "ia", "papiers", "recherche"]) for (const ton of ["elegante", "piquante", "militaire"]) { const l = ELLE.reponses({ sujet: k }, ton); voir(l.length > 1 && l.every((x) => x.length < 150), `sur elle : ${k}, ${ton}`); if (ton === "militaire") voir(!l.some((x) => /\b(?:tu|toi|ton)\b/i.test(x)), `sur elle : ${k}, le caractère militaire tutoie`); }

// ------------------------------------------------------------------ sa voix
for (const [p, r] of [["coupe ta voix", [true, 0]], ["Iris, coupe ta voix.", [true, 0]], ["silence pendant dix minutes", [true, 10]], ["tais-toi pendant une heure", [true, 60]], ["coupe ta voix cinq minutes", [true, 5]], ["ne parle plus pendant un quart d'heure", [true, 15]], ["remets ta voix", [false, 0]], ["tu peux reparler", [false, 0]],
  ["silence", null], ["tais-toi", null], ["coupe mon micro", null], ["coupe le son", null], ["coupe la voix de la station", null], ["ne parle plus de ça", null], ["parle plus fort", null], ["ne coupe pas ta voix", null], ["mets de la musique pendant dix minutes", null]]) {
  const x = M.comprend(p); voir(r ? x && x.coupe === r[0] && (x.min || 0) === r[1] : !x, `sa voix : « ${p} » donne ${JSON.stringify(x)}`);
}

// ------------------------------------------------------------------ ce qu'on souffle à Whisper
const vol = (plus = {}, st = {}) => ({ actor: { state: { operator_mode: "ACTOR_OPERATOR_MODE_FLIGHT", ...st } }, vehicle: { state: { flight: { state: { is_landed: false } }, ...plus } } });
for (const [f, s] of [[null, "autre"], [vol(), "vol"], [vol({ flight: { state: { is_landed: true } } }), "pose"], [vol({}, { operator_mode: "ACTOR_OPERATOR_MODE_MINING" }), "minage"], [vol({}, { crew_role: "CREW_ROLE_GUNNER" }), "minage"], [{ actor: { state: {} } }, "pied"]]) {
  voir(situation(f) === s, `situation : ${situation(f)} au lieu de ${s}`);
  const t = souffle("Iris", "capitaine", f);
  voir(t.length < 760 && t.startsWith("Iris, capitaine."), `soufflé (${s}) : ${t.length} caractères`);
  voir(recite(t, t) && recite(t.slice(0, 200), t), `soufflé (${s}) : récité, et pas reconnu`);
}
const T = souffle("Iris", "capitaine", vol());
for (const p of ["Iris, lance le saut quantique.", "Iris, mode nav.", "Iris, sors le train. Merci.", "Iris, on arrive quand ?", "Demande d'atterrissage.", "Iris, mode SCM. Et sors le train."]) voir(!recite(p, T), `« ${p} » pris pour une récitation`);
console.log(faux ? `\n${faux} défaut(s) sur ${n} essais` : `Ton passé, sa voix, l'écoute : ${n} essais, tout est bon`);
process.exitCode = faux ? 1 : 0;
