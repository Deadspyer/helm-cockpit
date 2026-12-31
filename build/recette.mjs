// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Contrôle de CRAFTING (core/recette.js) et des rangs réglés pendant une panne du wiki (core/reputation.js). Recettes et factions inventées pour l'essai.
//   node build/recette.mjs
const garde = new Map([["__migrated", true]]);
let echelles = [];
globalThis.window = { helm: { mem: { all: () => Object.fromEntries(garde), set() {} }, rep: { etat: async () => ({ ech: echelles, missions: [], rangs: [] }) } }, addEventListener() {} };
globalThis.document = { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], documentElement: { style: {} } };
const R = await import("../src/ui/core/recette.js"), { mem } = await import("../src/ui/core/util.js"), REP = await import("../src/ui/core/reputation.js");
let faux = 0, n = 0;
const voir = (ok, txt) => { n++; if (!ok) { faux++; console.log("  ✗ " + txt); } };
const N = (s) => String(s).replace(/[  ]/g, " ");

// ------------------------------------------------------------------ une arme inventée : trois parties, dont deux qui jouent sur le recul
const plage = (k, a, b, base = null, plus = false, d = 0, f = 1000) => ({ k, n: k, d, f, a, b, plus, base, u: "" });
const ARME = { p: [
  { n: "Frame", m: "Iron", scu: 0.05, min: 0, e: [plage("gpp_weapon_recoil_kick", 1.2, 0.8)] },
  { n: "Stock", m: "Copper", scu: 0.05, min: 0, e: [plage("gpp_weapon_recoil_kick", 1.2, 0.8)] },
  { n: "Barrel", m: "Gold", scu: 0.05, min: 300, e: [plage("gpp_weapon_damage", 0.9, 1.1, 20), plage("gpp_weapon_firerate", 0.8, 1.2, 999)] },
], arme: { d: 100, c: 600 } };
const lu = (qs, r = ARME) => Object.fromEntries(R.calcule(r, qs).map((x) => [x.k || "dps", { ...x, avant: N(x.avant), apres: N(x.apres), ecart: N(x.ecart) }]));
const base = lu([null, null, null]), haut = lu([1000, 1000, 1000]), bas = lu([0.001, null, null]);
voir(Object.values(base).every((x) => !x.ecart && !x.c), "sans qualité : l'objet de base, aucun écart");
voir(haut.gpp_weapon_recoil_kick.ecart === "−40 %" && haut.gpp_weapon_recoil_kick.c === "ok", `deux parties sur le même effet s'additionnent : ${haut.gpp_weapon_recoil_kick.ecart}`);
voir(haut.dps.ecart === "+32 %" && haut.dps.apres === "132", `dégâts et cadence se multiplient : ${haut.dps.apres} ${haut.dps.ecart}`);
voir(haut.gpp_weapon_firerate.apres === "720 coups/min", `la cadence part de celle des dégâts par seconde : ${haut.gpp_weapon_firerate.apres}`);
voir(bas.gpp_weapon_recoil_kick.c === "bad" && bas.gpp_weapon_recoil_kick.ecart === "+20 %", `une mauvaise qualité fait moins bien : ${bas.gpp_weapon_recoil_kick.ecart}`);
voir(lu([null, null, 500]).dps.ecart === "", "à mi-chemin d'une plage centrée, rien ne change");

// Des plages qui se suivent, avec un nombre à ajouter ; hors des plages, la plus proche
const POWR = { p: [{ n: "Core", m: "Iron", scu: 1, min: 0, e: [plage("gpp_itemresource_powergeneration", 0, 1, 10, true, 200, 600), plage("gpp_itemresource_powergeneration", 1, 3, 10, true, 601, 1000)] }] };
voir(lu([1000], POWR).gpp_itemresource_powergeneration.apres === "13" && lu([1000], POWR).gpp_itemresource_powergeneration.ecart === "+3", "un nombre à ajouter s'ajoute, sans pourcentage");
voir(lu([100], POWR).gpp_itemresource_powergeneration.ecart === "", "sous la première plage : son début");
voir(R.agit(ARME.p[0]).join() === "recul" && R.agit(ARME.p[2]).length === 2, `ce que joue une partie : ${R.agit(ARME.p[2])}`);

// ------------------------------------------------------------------ les qualités proposées, et le stock
const stock = [{ nom: "Iron", lignes: [{ qualite: 640, availableCscu: 200 }, { qualite: 910, availableCscu: 2 }, { qualite: 0, availableCscu: 500 }] }], fer = ARME.p[0];
for (const q of [null, 777, 1000, 1, 640]) { const l = R.choix(fer, stock, q); voir(l.length <= 8 && l.includes(1000) && l.includes(640) && l.includes(910) && (!q || l.includes(q)), `qualités proposées avec ${q} : ${l}`); voir(l.every((x, i) => !i || x > l[i - 1]), `qualités dans l'ordre : ${l}`); }
voir(R.choix({ m: "Inconnu", min: 0 }, [], 333).includes(333), "une ressource sans relevé garde des valeurs rondes");
voir(R.duStock(fer, stock) === 640, `la meilleure qualité qui suffit : ${R.duStock(fer, stock)}`);
voir(R.duStock({ ...fer, min: 700 }, stock) === null, "sous la qualité minimale : rien ne convient");
voir(R.manque(fer, stock, 910) === 0.03 && R.manque(fer, stock, 640) === 0 && R.manque(fer, [], null) === 0.05, `ce qui manque : ${R.manque(fer, stock, 910)}`);
voir(R.manque({ m: "Iron", q: 1, min: 0 }, stock, null) === null, "à la pièce, rien n'est compté");
R.choisit("objet", [640, null, 1000]); voir(JSON.stringify(R.choisies("objet", ARME)) === "[640,null,1000]", "les qualités choisies sont gardées");
voir(R.choisies("objet", POWR) === null, "une recette qui a changé de forme oublie les qualités choisies");

// ------------------------------------------------------------------ un rang réglé pendant la panne, puis le wiki revient
const rangs = [{ n: "Applicant", min: 0, m: 0, p: 0, g: 10 }, { n: "Junior", min: 100, m: 0, p: 0, g: 10 }, { n: "Member", min: 500, m: 0, p: 0, g: 10 }];
const ech = (k, nom) => ({ k, f: k.split("|")[0], n: nom, e: "", r: rangs, hors: false });
mem.set("rep", { "@Essai|Hauling": { n: "Junior", min: 100, pts: 250, at: "2026-01-01" }, "@Perdue|Contrats": { n: "Junior", min: 100, pts: 100, at: "2026-01-01" } }); mem.set("rep.m", { m1: "@Essai|Hauling", m2: "@Perdue|Contrats", m3: "0" });
echelles = [ech("@Essai|Hauling", "Essai"), ech("@Perdue|Contrats", "Perdue")]; await REP.lis(true);
voir(!!REP.regles()["@Essai|Hauling"], "pendant la panne, le rang reste où il est");
echelles = [ech("f-1|Courier", "Essai"), ech("f-1|Hauling", "Essai"), ech("f-2|X", "Autre")]; await REP.lis(true);
const l = REP.regles(), c = mem.get("rep.m", {});
voir(l["f-1|Hauling"] && l["f-1|Hauling"].pts === 250 && !l["@Essai|Hauling"], `au retour du wiki, le rang suit : ${Object.keys(l)}`);
voir(!!l["@Perdue|Contrats"], "une faction que le wiki n'a pas garde son rang de côté");
voir(c.m1 === "f-1|Hauling" && !c.m2 && c.m3 === "0", `les missions aussi : ${JSON.stringify(c)}`);

console.log(faux ? `\n${faux} défaut(s) sur ${n} essais` : `CRAFTING et rangs : ${n} essais, tout est bon`);
process.exitCode = faux ? 1 : 0;
