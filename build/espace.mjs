// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Contrôle des repères dans l'espace (core/carte-calcul.js) : la distance, l'écart de route, la direction d'après le ciel, la ligne copiée, et le ping lu dans ton profil.
// Le vaisseau de l'essai suit ce que Helm lui dit, une position à la fois : il doit finir sur le repère.
//   node build/espace.mjs
import * as K from "../src/ui/core/carte-calcul.js";
import fs from "node:fs";
let faux = 0; const voit = (n, ok, plus = "") => { if (!ok) { faux++; console.log("  RATÉ : " + n + (plus ? " : " + plus : "")); } };
const pres = (a, b, e) => Math.abs(a - b) <= e;

// Un ciel simple : quatre points autour de l'origine, à 10 millions de km
const G = 1e10, C = [{ n: "A", x: [G, 0, 0] }, { n: "B", x: [0, G, 0] }, { n: "C", x: [-G, 0, 0] }, { n: "D", x: [0, -G, 0] }, { n: "Collé", x: [2e4, 0, 0] }], moi = [0, 0, 0], a = (d, l = 1e6) => [Math.cos(d * K.RAD) * l, Math.sin(d * K.RAD) * l, 0];
let r = K.versPoint(moi, a(8), C); voit("8° de A vers B", r.pres.n === "A" && pres(r.pres.a, 8, 0.1) && r.pres.vers === "B", JSON.stringify(r.pres)); voit("sans trace, pas de route", r.axe === null); voit("distance", pres(r.m, 1e6, 1));
r = K.versPoint(moi, a(-8), C); voit("8° de A vers D", r.pres.n === "A" && r.pres.vers === "D");
r = K.versPoint(moi, a(8), C, [a(188, 5000)]); voit("dans l'axe", pres(r.axe, 0, 0.01), String(r.axe));
r = K.versPoint(moi, a(8), C, [a(158, 5000)]); voit("30° à côté, corriger vers B", pres(r.axe, 30, 0.1) && r.tourne === "B", r.axe + " " + r.tourne);
r = K.versPoint(moi, a(8), C, [a(8, 5000)]); voit("à l'opposé", pres(r.axe, 180, 0.01));
r = K.versPoint(moi, a(8), C, [a(158, 100), a(188, 5000)]); voit("une trace trop courte ne compte pas", pres(r.axe, 0, 0.01));
r = K.versPoint(moi, [0, 0, 1e6], C); voit("au-dessus de tout : aucun point vers lequel tourner", r.pres && pres(r.pres.a, 90, 0.1) && r.pres.vers === "" && r.pres.et && r.pres.et.n !== r.pres.n);
voit("sans ciel", K.versPoint(moi, a(8), []).pres === null);

// La ligne copiée revient pareille, et une ligne au sol reste au sol
const x = { n: "L'épave · 2", p: "Crusader", xyz: [-18987654321, -2654321098, 45012] }, y = K.lisLigne(K.ligne({ ...x, n: "L'épave" }), ["Daymar", "Crusader"]);
voit("ligne de l'espace", y && y.n === "L'épave" && y.p === "Crusader" && y.xyz.join() === x.xyz.join(), JSON.stringify(y));
voit("Helm ne la prend pas pour ta position", K.lisPosition(K.ligne(x)) === null);
const s = K.lisLigne("La grotte · Daymar · 12,43 N · 45,21 O", ["Daymar"]); voit("ligne au sol", s && !s.xyz && pres(s.lat, 12.43, 0.001) && pres(s.lon, -45.21, 0.001));
for (const [m, d] of [[850, "850 m"], [12400, "12,4 km"], [1.24e9, "1,24 Gm"]]) voit("distance " + m, K.espaceDit(m).join(" ") === d, K.espaceDit(m).join(" "));
const pl = K.polaire(K.centre({ d: 19.149, a: 112 })); voit("place sur le dessin", pres(pl.d, 19.149, 1e-6) && pres(K.demi(pl.a - 112), 0, 1e-6));

// Le vrai ciel de Stanton : un repère à 1 200 km d'un point de saut, et un pilote qui corrige comme Helm le dit
const L = JSON.parse(fs.readFileSync(new URL("../src/main/donnees/lieux.json", import.meta.url), "utf8")), St = (L.systemes || L).find((q) => q.id === "stanton");
const ciel = [...St.planetes.filter((p) => p.d != null).map((p) => ({ n: p.n, x: K.centre(p) })), ...St.lagrange.filter((o) => o.st).map((o) => ({ n: o.n, x: K.centre(o) })), ...St.sauts.map((o) => ({ n: o.n + " Gateway", x: K.centre(o) }))];
let g = 4242; const alea = () => ((g = (g * 1103515245 + 12345) % 2147483648) / 2147483648) * 2 - 1, unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
let pire = 0, muets = 0, essais = 0;
for (const dep of St.lagrange.filter((o) => o.st)) for (let k = 0; k < 6; k++) {
  essais++; const c = K.centre(dep), cible = c.map((v, i) => v + unit([alea(), alea(), alea() * 0.5])[i] * 1.2e6); let ici = c.map((v) => v + alea() * 2e4), v = unit([alea(), alea(), alea()]), T = [], n = 0;
  for (; n < 40; n++) {
    const q = K.versPoint(ici, cible, ciel, T); if (q.m < 5000) break; if (!q.pres) muets++;
    // Il tourne vers le repère, à 15 % près, de ce que Helm lui dit d'écart ; puis il vole un quart du chemin
    const t = unit(cible.map((o, i) => o - ici[i])), e = q.axe == null ? 0.5 : 0.15; v = unit(t.map((o, i) => o * (1 - e) + v[i] * e)); T = [ici, ...T].slice(0, 6); ici = ici.map((o, i) => o + v[i] * Math.max(3000, q.m * 0.4));
  }
  pire = Math.max(pire, n);
}
voit("un pilote qui corrige arrive toujours", pire < 40, pire + " positions lues au pire"); voit("il y a toujours une direction", muets === 0, String(muets));
// La distance estimée à la sortie d'un saut, et le ping lu dans un profil du jeu
for (const [m, d] of [[1193600, 1.2e6], [87, 87], [12449, 12000], [0, 0]]) voit("arrondi " + m, K.arrondi(m) === d, String(K.arrondi(m)));
globalThis.window = globalThis.window || { helm: {} }; globalThis.document = globalThis.document || { documentElement: { lang: "fr" }, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} }; globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {} };
const { lisPing, tenu } = await import("../src/ui/core/ping.js"), prof = (binds) => ({ ok: true, ids: { js4: { vendor: "3344", product: "40cc" } }, devices: { js4: "RIGHT VPC Stick WarBRD" }, maps: [{ name: "seat_general", actions: [{ name: "v_invoke_ping", binds }, { name: "v_scanning_trigger_scan", binds: [{ dev: "js4", key: "button3" }] }] }] });
let q = lisPing(prof([{ dev: "js4", key: "button30" }])); voit("ping sur un manche", q.kb === "tab" && q.pads.length === 1 && q.pads[0].l[0].b === 29 && q.pads[0].motif.test("RIGHT VPC Stick WarBRD (Vendor: 3344 Product: 40cc)") && !q.pads[0].motif.test("LEFT VPC Stick WarBRD (Vendor: 3344 Product: 80cc)"), JSON.stringify(q));
q = lisPing(prof([{ dev: "kb1", key: "", cleared: true, helm: null }])); voit("ping retiré du clavier", q.kb === "" && !q.pads.length); q = lisPing(prof([{ dev: "kb1", key: "g", helm: "g" }])); voit("ping sur une autre touche", q.kb === "g"); const stick = (bas, axe9 = 1.286) => [{ id: "RIGHT VPC Stick WarBRD (Vendor: 3344 Product: 40cc)", mapping: "", buttons: Array.from({ length: 32 }, (_, i) => ({ pressed: bas.includes(i) })), axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, axe9] }], xbox = (bas) => [{ id: "Xbox 360 Controller (XInput STANDARD GAMEPAD)", mapping: "standard", buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: bas.includes(i) })), axes: [0, 0, 0, 0] }];
q = lisPing(prof([{ dev: "js4", key: "button3+button30" }])); voit("combinaison de joystick", tenu(q.pads[0], stick([2, 29])) && !tenu(q.pads[0], stick([29])) && !tenu(q.pads[0], xbox([2, 29])));
q = lisPing(prof([{ dev: "js4", key: "hat1_left" }])); voit("chapeau", tenu(q.pads[0], stick([], 0.714)) && !tenu(q.pads[0], stick([])) && !tenu(q.pads[0], stick([], -1)));
q = lisPing(prof([{ dev: "gp1", key: "shoulderl+dpad_up" }])); voit("manette de jeu", q.pads.length === 1 && tenu(q.pads[0], xbox([4, 12])) && !tenu(q.pads[0], xbox([12])) && !tenu(q.pads[0], stick([4, 12])));
q = lisPing(prof([{ dev: "js4", key: "slider1" }])); voit("un axe ne compte pas", !q.pads.length); q = lisPing({ ok: false }); voit("sans profil : la touche d'origine", q.kb === "tab" && !q.pads.length);
console.log(faux ? `Repères dans l'espace : ${faux} raté(s)` : `Repères dans l'espace : tout est bon (${essais} trajets, ${pire} positions lues au pire)`); process.exit(faux ? 1 : 0);
