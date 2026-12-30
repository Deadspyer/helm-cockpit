// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le module monté et la porte d'une soute : les mêmes questions dans CARGO et dans HANGAR › Réglages du vaisseau.
// s : sa soute (hangar:grilles). Sans s : celle de la tournée. Les choix se gardent par modèle, dans core/cargo.js.
import { choose } from "../core/ui.js";
import * as C from "../core/cargo.js";

export async function choisitModule(s) {
  const r = await choose({ title: "Which module is fitted?", ico: "crate", value: C.moduleDe(s), items: C.montages(s).map((y) => ({ id: y.id, label: y.nom, sub: `${y.scu} SCU in total` })) });
  if (r != null) C.choisisModule(r, s);
}
export async function choisitPorte(s) {
  const r = await choose({ title: "Where do you load from?", ico: "doors", value: C.porteDe(s), items: C.PORTES.map(([id, label, sub]) => ({ id, label, sub })) });
  if (r) C.choisisPorte(r, s);
}
