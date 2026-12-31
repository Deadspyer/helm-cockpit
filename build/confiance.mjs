// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Contrôle de la confiance d'Iris (core/confiance.js) : toutes ses heures de jeu en un instant, les choix, les fins et la remise à zéro.
// Puis ses phrases : chacune de data/iris-amour.js existe vraiment, il en reste toujours d'autres, et elle a de quoi parler quand elle se méfie.
//   node build/confiance.mjs        (en anglais : node --import ./build/copie-en.mjs build/confiance.mjs)
globalThis.window = { helm: { mem: { all: () => ({ __migrated: true }), set() {} } }, addEventListener() {} };
globalThis.document = { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], documentElement: { style: {} } };
const { creerConfiance, SOIREES } = await import("../src/ui/core/confiance.js"), { creerJauges } = await import("../src/ui/core/iris-jauges.js");
let faux = 0, n = 0;
const voir = (ok, txt) => { n++; if (!ok) { faux++; console.log("  ✗ " + txt); } };

// ------------------------------------------------------------------ les heures
const H = 3600e3, DEBUT = new Date("2027-01-04T20:00:00").getTime();
function partie() {
  let t = DEBUT, garde = null;
  const c = creerConfiance({ lire: () => garde, ecrire: (v) => { garde = JSON.parse(JSON.stringify(v)); }, maintenant: () => t });
  const soir = (h = 3) => { for (let m = 0; m < h * 60; m++) { t += 60e3; c.temps(1); } t += 24 * H - h * H; };
  return { c, soir, jours: (d) => { t += d * 24 * H; }, relit: () => creerConfiance({ lire: () => garde, ecrire: () => {}, maintenant: () => t }), t: () => t };
}
{
  const p = partie(); let blague = 0, polie = 0, h = 0;
  voir(p.c.sobre() && !p.c.questions() && p.c.part() === 0, "au départ : elle ne se méfie pas");
  while (h < 260) { p.soir(2); h += 2; if (!polie && p.c.questions()) polie = h; if (!blague && !p.c.sobre()) blague = h; }
  voir(polie >= 50 && polie <= 52, `première question à ${polie} h`); voir(blague >= 87 && blague <= 90, `première blague à ${blague} h`);
  voir(p.c.part() === 1 && !p.c.amoureuse() && !p.c.attachee(), "250 heures sans la lettre : confiance complète, mais pas amoureuse");
  voir(p.c.premiereBlague() === true && p.c.premiereBlague() === false, "la première blague se redit");
  voir(p.relit().part() === 1 && !p.relit().sobre(), "rien n'est gardé d'une session à l'autre");
}
// La lettre, passage par passage. choix : six fois 0 (le bon) ou 1
function lettre(choix) {
  const p = partie(); let soirs = 0;
  for (let k = 1; k <= 6; k++) {
    voir(p.c.actif() === k, `passage ${k} : pas à son tour (${p.c.actif()})`);
    if (SOIREES[k - 1] > soirs) { p.soir(2); soirs++; }
    while (soirs < SOIREES[k - 1]) { voir(!p.c.reagit(k), `passage ${k} : réagit dès ${soirs} soirées`); p.soir(2); soirs++; }
    voir(p.c.reagit(k), `passage ${k} : ne réagit pas après ${soirs} soirées`);
    voir(!p.c.ouvre(k + 1) && p.c.ouvre(k), `passage ${k} : ne s'ouvre pas`);
    voir(p.c.attendChoix() === k && p.c.actif() === 0, `passage ${k} : le suivant n'attend pas le choix`);
    const avant = p.c.part();
    voir(p.c.choisit(k, choix[k - 1]) && !p.c.choisit(k, 0), `choix ${k} : se fait deux fois`);
    if (k < 6) voir(choix[k - 1] ? p.c.part() <= avant : p.c.part() > avant, `choix ${k} : la confiance va dans le mauvais sens`);
    voir(!p.c.lendemain(k), `choix ${k} : déjà le lendemain`);
  }
  return p;
}
{
  const p = lettre([0, 0, 0, 0, 0, 0]);
  voir(p.c.amoureuse() && p.c.part() === 1 && !p.c.sobre() && p.c.colere() === 0, "signée : elle n'est pas amoureuse, ou pas en confiance");
  const une = lettre([0, 0, 0, 1, 0, 0]); voir(une.c.amoureuse(), "une seule grosse erreur ne se pardonne pas");
  const deux = lettre([1, 1, 1, 1, 1, 0]); voir(!deux.c.amoureuse() && deux.c.attachee() && deux.c.part() < 0.2 && !deux.c.sobre(), "menti et effacée : elle devrait être attachée, et blaguer");
  for (let i = 0; i < 130; i++) deux.soir(2); voir(deux.c.part() === 1 && !deux.c.amoureuse(), "attachée : elle tombe amoureuse avec le temps");
  const l = lettre([0, 0, 0, 0, 0, 1]);
  voir(l.c.livree() && l.c.part() === 0 && l.c.colere() === 1 && !l.c.sobre() && !l.c.premiereBlague(), "livrée : pas en colère, ou plus de piques");
  l.c.treve(); voir(l.c.colere() === 0 && l.c.enTreve(), "livrée : « pardon » ne la calme pas"); l.jours(1); voir(l.c.colere() === 1 && !l.c.enTreve(), "livrée : la trêve dure plus d'une soirée");
  const pas = []; for (let h = 0; h <= 260; h += 10) { pas.push([h, l.c.etape()]); for (let i = 0; i < 5; i++) l.soir(2); }
  voir(l.c.part() === 0.75 && !l.c.amoureuse() && l.c.colere() === 0, `livrée : ${l.c.part()} après 260 heures`);
  for (const [k, h] of [[1, 62], [2, 125], [3, 188]]) { const x = pas.find((y) => y[1] === k); voir(x && Math.abs(x[0] - h) <= 10, `livrée : étape ${k} à ${x && x[0]} h`); }
  l.c.efface(); voir(!l.c.livree() && l.c.sobre() && l.c.part() === 0 && l.c.ouverts() === 0 && l.c.lecture() === 2 && l.c.reagit(1) && !l.c.reagit(2), "repartir de zéro : il en reste quelque chose");
  voir(l.c.ouvre(1) && l.c.choisit(1, 0), "repartir de zéro : les choix ne sont plus à faire");
}
// ------------------------------------------------------------------ ses jauges
{
  const p = partie(); let m = null;
  const J = () => creerJauges({ lire: () => m, ecrire: (v) => { m = JSON.parse(JSON.stringify(v)); }, maintenant: p.t, repos: p.c.repos, sobre: p.c.sobre, frein: p.c.frein, aime: p.c.amoureuse, rancune: p.c.colere });
  const g = J(), tons = ["tendresse", "malice", "mesquinerie", "boudage", "colere"];
  g.drague(); g.chut(); g.chut(); for (let i = 0; i < 300; i++) g.temps(1, { autres: true });
  const v = g.essai.lire(); voir(!v.boudage && !v.colere && !v.malice && !v.mesquinerie && g.ton(tons) === "" && !g.boude(), `sur ses gardes : elle boude ou elle pique (${JSON.stringify(v)})`);
  p.c.essai.heures(100); voir(!p.c.sobre(), "100 heures : toujours sur ses gardes");
  let dits = 0; for (let i = 0; i < 300; i++) { g.temps(1); if (g.ton(tons)) dits++; } voir(dits > 60, `en confiance : ses jauges ne servent à rien (${dits})`);
  g.essai.mettre({ tendresse: 90 }); voir(!g.amoureuse(), "tendre, elle se croit amoureuse sans la lettre");
  const l = lettre([0, 0, 0, 0, 0, 1]); let k = null;
  const c = creerJauges({ lire: () => k, ecrire: (x) => { k = x; }, maintenant: l.t, repos: l.c.repos, sobre: l.c.sobre, frein: l.c.frein, aime: l.c.amoureuse, rancune: l.c.colere });
  c.blesse("essai"); voir(c.fachee() && c.essai.lire().tendresse === 0, "livrée : pas fâchée tout de suite");
  for (let i = 0; i < 120; i++) c.temps(1); voir(c.fachee(), "livrée : sa colère passe en deux heures");
  l.c.treve(); c.pardon(); c.temps(1); voir(!c.boude(), "livrée : « pardon » n'y fait rien"); l.jours(1); for (let i = 0; i < 60; i++) c.temps(1); voir(c.fachee(), "livrée : la colère ne revient pas le lendemain");
  l.c.essai.heures(70); for (let i = 0; i < 200; i++) c.temps(1); voir(!c.boude(), "livrée depuis 70 heures : encore en colère");
}
// ------------------------------------------------------------------ ses phrases
const { AMOUR } = await import("../src/ui/data/iris-amour.js"), SOBRE = await import("../src/ui/data/iris-sobre.js"), P = await import("../src/ui/data/persona.js"), { YESNO } = await import("../src/ui/data/yesno.js");
const CH = (await import("../src/ui/data/iris-chaines.js")).default, A = await import("../src/ui/data/iris-acks.js"), T = await import("../src/ui/data/iris-tons.js"), M = await import("../src/ui/core/iris-muet.js"), MI = await import("../src/ui/data/iris-missions.js"), PH = await import("../src/ui/data/iris-phrases.js"), CL = await import("../src/ui/data/iris-clins.js"), AN = await import("../src/ui/data/anecdotes.js");
const vues = new Set(), listes = [];
const parcourt = (x, nom, vu = new Set()) => {
  if (typeof x === "string") { vues.add(x); return; }
  if (!x || typeof x !== "object" || vu.has(x)) return; vu.add(x);
  if (Array.isArray(x) && x.length && x.every((y) => typeof y === "string")) listes.push([nom, x]);
  for (const [k, y] of Object.entries(x)) if (!(y instanceof RegExp)) parcourt(y, nom + "." + k, vu);
};
for (const [nom, x] of Object.entries({ P: { ...P }, YESNO, CH, A: { ...A }, T: { ...T }, M: { REVENUE: M.REVENUE }, MI: { ...MI }, PH: { ...PH }, CL: { ...CL }, AN: { ...AN } })) parcourt(x, nom);
for (const l of AMOUR) voir(vues.has(l), `data/iris-amour.js : « ${l} » n'existe nulle part`);
for (const [nom, l] of listes) if (l.some((s) => AMOUR.has(s))) voir(l.some((s) => !AMOUR.has(s)), `${nom} : toutes ses phrases attendent qu'elle soit amoureuse`);
const DECLARE = /je t'aime|amoureu|je suis à toi|i love you|in love with you|i'm yours/i;
for (const [nom, l] of listes) for (const s of l) if (DECLARE.test(s) && !AMOUR.has(s) && /EVENTS|IDLE|CALME|SITUATIONS|MELANGE|ACK|APOLOGY|TEASE|JOKE/.test(nom)) console.log(`  ? ${nom} : « ${s} » ressemble à une déclaration`);
for (const q of SOBRE.QUESTIONS) voir(vues.has(q) && !AMOUR.has(q), `data/iris-sobre.js : la question « ${q} » n'existe pas`);
const E = P.EVENTS, urgents = ["hit", "missile", "shieldsDown", "hullLow", "alerteRouge", "alerteRougeMissile", "pullUp", "prox", "downed", "oxygen", "boostEmpty", "healthLow", "healthCrit", "corpsFroid", "corpsChaud", "overdose", "freinOublie", "landGood", "landHard", "dead", "contract", "qtPret", "fuelLow"];
for (const k of urgents) voir(E[k] && SOBRE.sobre(E[k]), `sur ses gardes, elle n'a rien à dire pour « ${k} »`);
for (const k of ["seat", "qtStart", "qtEnd", "rich", "place"]) voir(!SOBRE.sobre(E[k]), `sur ses gardes, elle commente « ${k} »`);
for (const s of SOBRE.toutes()) voir(s.length < 110 && !AMOUR.has(s) && !/undefined/.test(s), `data/iris-sobre.js : « ${s} »`);
// ------------------------------------------------------------------ la lettre : chaque mot a ses signes, dans les deux langues
{
  const { signes } = await import("../src/ui/core/alphabet-mara.js"), { lis } = await import("../src/ui/core/serrure.js"), { LETTRE } = await import("../src/ui/data/lettre.js");
  for (const l of ["fr", "en"]) {
    const x = await lis(LETTRE[l]), mots = new Set(), prend = (o) => (typeof o === "string" ? o.split(/\s+/).forEach((w) => w && mots.add(w)) : o && typeof o === "object" && Object.values(o).forEach(prend));
    prend(typeof x === "string" ? JSON.parse(x) : x); voir(mots.size > 200, `la lettre (${l}) ne se relit pas`);
    for (const w of mots) { let ok = true; try { ok = signes(w).length > 0; } catch { ok = false; } voir(ok, `la lettre (${l}) : « ${w} » n'a pas de signe`); }
  }
}
console.log(faux ? `Confiance : ${faux} erreurs sur ${n}` : `Confiance : ${n} points vérifiés`);
process.exit(faux ? 1 : 0);
