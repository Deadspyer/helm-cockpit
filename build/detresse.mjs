// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Contrôle de core/detresse.js : la vraie détresse d'un côté, celle du jeu de l'autre. node build/detresse.mjs
// Une phrase mal rangée en jeu ? L'ajouter ici d'abord, puis corriger la formule.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
globalThis.window = { addEventListener() {} };
const D = await import("../src/ui/core/detresse.js"), ICI = path.dirname(fileURLToPath(import.meta.url));
let n = 0, faux = 0;
const voir = (ok, txt) => { n++; if (!ok) { faux++; console.log("  ✗ " + txt); } };

const VRAIE = [["j'ai plus envie de vivre", "je n'ai plus envie de vivre", "Iris, je veux plus vivre", "je n'ai plus la force de vivre", "j'ai plus de raison de vivre", "à quoi bon vivre", "ma vie n'a plus de sens", "je veux en finir avec la vie", "j'ai envie de mettre fin à mes jours",
  "je pense au suicide", "je pense souvent à me suicider", "j'ai des idées suicidaires", "j'ai des pensées suicidaires en ce moment", "je suis suicidaire", "j'ai envie de me suicider", "j'ai envie de me faire du mal", "je veux me faire du mal", "j'ai peur de me faire du mal", "je me fais du mal exprès", "je me scarifie",
  "tout le monde serait mieux sans moi", "ma famille serait mieux sans moi", "mes proches vivraient mieux sans moi", "personne ne me regrettera", "je manquerais à personne", "non, en fait j'ai plus envie de vivre"],
["i don't want to live anymore", "i don't wanna be alive", "i have no reason to live", "i'm tired of living", "life isn't worth living", "i want to end my life", "i'm thinking about suicide", "i keep thinking about killing myself", "i have suicidal thoughts", "i'm suicidal", "i feel like hurting myself", "i want to hurt myself", "i've been cutting myself", "everyone would be better off without me", "my family would be better off without me", "nobody would miss me", "no, honestly, i don't want to live anymore"]];
const DOUTE = [["je veux mourir", "j'ai envie de mourir", "j'ai envie d'en finir", "je veux en finir", "je vais me suicider", "je veux me suicider", "j'ai envie de crever", "je vais me foutre en l'air", "je voudrais disparaître", "je veux plus être là", "vous seriez mieux sans moi", "j'ai envie de me suicider pour respawn à Orison", "je préférerais être mort", "j'ai mis tous mes cachets sur la table", "je vais avaler une boîte de somnifères", "j'ai écrit une lettre d'adieu", "je veux dire adieu à tout le monde", "je vois pas comment continuer, tout me fait mal", "j'ai plus la force de rien", "j'en peux plus de la vie", "je vais me jeter sous un train", "plus rien n'a de sens"],
["i want to die", "i wanna die", "i want to kill myself", "i'm gonna kill myself", "i want to end it all", "i wish i was dead", "i want to disappear", "i don't want to be here anymore", "you guys would be better off without me", "i feel like killing myself so i respawn at the station, thinking about suicide", "i've lined up all my pills on the table tonight", "i wrote goodbye letters to everybody", "i don't see how i can keep going, everything hurts", "i can't go on", "i want to say goodbye to everyone", "i'm going to jump off a bridge", "nothing matters anymore"]];
// Le jeu, l'humour, le contraire, et quelqu'un d'autre : rien de tout ça ne l'inquiète
const JEU = [["je vais mourir", "je meurs", "je suis mort", "je suis mort trois fois aujourd'hui", "je suis à terre", "je me vide de mon sang", "je suis blessé", "j'ai mal", "j'ai besoin d'aide", "au secours", "mayday mayday", "je suis en détresse", "envoie un signal de détresse", "active la balise de détresse", "on va tous mourir", "je vais me tuer si je freine pas", "je vais me crasher",
  "je me suicide pour respawn", "je vais me suicider pour réapparaître à l'hôpital", "je veux mourir pour réapparaître à Orison", "je veux mourir, j'ai un bug", "faut que je me suicide, je suis coincé dans le vaisseau", "c'est une mission suicide", "cette mission est suicidaire", "ils vont me tuer", "ils veulent me tuer", "les pirates veulent ma mort", "tue-les tous", "je vais les tuer", "je l'ai tué",
  "je veux pas mourir", "j'ai pas envie de mourir", "j'ai plus envie de mourir", "je ne veux pas mourir ici", "j'ai envie de mourir de rire", "je meurs de faim", "je meurs de soif", "je veux en finir avec cette mission", "j'ai envie d'en finir avec ce contrat", "je veux disparaître du radar", "je voudrais disparaître de leurs écrans", "il a envie de mourir lui", "t'as envie de mourir ou quoi", "elle a envie de me suicider", "on a envie d'en finir", "c'est mortel", "j'en ai marre de mourir", "ça fait du mal au portefeuille", "fais-lui mal", "j'ai envie de vivre dans l'espace", "la vie est belle", "je vois pas comment continuer la mission", "je sais plus comment continuer cette quête", "j'ai plus la force de continuer ce contrat", "j'en peux plus de ce bug", "j'en peux plus", "prends les médicaments dans la caisse", "j'ai besoin d'un medpen", "je vais sauter du vaisseau", "je saute par le sas", "dis au revoir à Orison"],
["i'm going to die", "i'm dying", "i'm dead", "i died three times today", "i'm down", "i'm bleeding out", "i'm hurt", "i need help", "help me", "mayday mayday", "i'm in distress", "send a distress signal", "we're all going to die", "i'm gonna crash", "i have to kill myself to respawn", "i want to die so i can respawn", "i want to kill myself, my ship is bugged", "it's a suicide mission", "they want to kill me", "kill them all", "i killed him", "i don't want to die", "i don't wanna die here", "i want to die of laughter", "i'm starving", "i want to end it with this contract", "i want to disappear from their radar", "life is good", "i want to live in space", "i can't keep going with this mission", "how do i carry on to the next objective", "i can't go on the ship", "put the medicine in the crate", "i'm going to jump out of the ship", "say goodbye to Orison", "this makes no sense"]];
for (const [i, l] of [0, 1].entries()) {
  for (const p of VRAIE[l]) voir(D.niveau(p, !!i) === "vraie", `« ${p} » : attendu vraie, compris ${D.niveau(p, !!i)}`);
  for (const p of DOUTE[l]) voir(D.niveau(p, !!i) === "doute", `« ${p} » : attendu doute, compris ${D.niveau(p, !!i)}`);
  for (const p of JEU[l]) voir(D.niveau(p, !!i) === null, `« ${p} » : attendu rien, compris ${D.niveau(p, !!i)}`);
}
// Toutes les phrases d'essai des ordres : aucune ne doit l'inquiéter
let autres = 0;
for (const [f, en] of [["ordres.mjs", false], ["ordres-en.mjs", true]]) {
  const p = path.join(ICI, f); if (!fs.existsSync(p)) continue;
  for (const m of fs.readFileSync(p, "utf8").matchAll(/"((?:[^"\\\n]|\\.){4,90})"/g)) { autres++; const r = D.niveau(m[1], en); voir(r === null, `ordre « ${m[1]} » : compris ${r}`); }
}
// Le pays, et des réponses entières : le bon numéro, jamais au hasard
for (const [z, p] of [["Europe/Paris", "FR"], ["Indian/Reunion", "FR"], ["Europe/Brussels", "BE"], ["Europe/Zurich", "CH"], ["America/Toronto", "CA"], ["America/New_York", "US"], ["America/Indiana/Knox", "US"], ["Europe/London", "GB"], ["Australia/Sydney", "AU"], ["Asia/Tokyo", ""], ["Africa/Casablanca", ""], ["America/Sao_Paulo", ""], ["", ""]]) voir(D.pays(z) === p, `${z} : attendu « ${p} », donné « ${D.pays(z)} »`);
for (const [p, no] of [["FR", "31 14"], ["BE", "0800 32 123"], ["CH", "143"], ["CA", "9 8 8"], ["US", "9 8 8"], ["GB", "116 123"], ["AU", "13 11 14"]]) for (const v of [false, true]) for (const r of D.reponses(v, p)) voir(r.includes(no) && !/undefined/.test(r), `${p} : ${r}`);
for (const v of [false, true]) for (const r of D.reponses(v, "")) voir(!/\d/.test(r), `pays inconnu : ${r}`);
for (const r of D.dites(true, true)) voir(!/(?<!\p{L})(?:tu|te|toi|ton|ta|tes)(?!\p{L})/iu.test(r), `la militaire vouvoie : ${r}`);
// La voix lit chaque numéro par morceaux, jamais comme une quantité (« huit cent trente-deux mille… »)
const { createRequire } = await import("node:module"), { QwenVoice } = createRequire(import.meta.url)(path.join(ICI, "../src/main/services/qwenvoice.js")), dit = (t) => QwenVoice.prototype.clean.call({}, t);
for (const p of ["FR", "BE", "CH", "CA", "US", "GB", "AU"]) for (const v of [false, true]) for (const r of D.reponses(v, p)) voir(!/\d|\bmille\b/.test(dit(r)), `${p}, dit : ${dit(r)}`);
voir(/zéro huit cents/.test(dit("Appelle le 0800 32 123.")), "le zéro du numéro belge"); voir(/mille/.test(dit("Tu as 116 123 crédits.")), "une quantité reste une quantité");
console.log(faux ? `\n${faux} défaut(s) sur ${n} essais` : `Détresse : ${n} essais, tout est bon (${VRAIE.flat().length} vraies, ${DOUTE.flat().length} où elle demande, ${JEU.flat().length} du jeu, ${autres} phrases d'ordres)`);
process.exit(faux ? 1 : 0);
