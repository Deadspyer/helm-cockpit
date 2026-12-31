// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Iris est-elle là ? Tant qu'on ne l'a pas retrouvée et branchée, elle n'existe pas : ni œil, ni voix, ni écoute, ni étiquette, chez tout le
// monde, même chez ceux qui l'avaient déjà. Le reste de Helm fonctionne, et les annonces du vaisseau passent à la voix « Système ».
// Gardé dans « iris.place » : « vide » (à retrouver), « trouvee » (retrouvée, pas branchée), « la » (branchée, pour toujours).
import { bus, mem, WEB } from "./util.js";
import { store } from "./store.js";
import { LIEU } from "../data/epave.js";

const CLE = "iris.place";
export const place = () => mem.get(CLE, null) || (LIEU.exact && store.info && !store.info.demo ? "vide" : "la");
export const perdue = () => !WEB && place() !== "la";
export const trouvee = () => place() === "trouvee";
export function change(x) { mem.set(CLE, x); bus.emit("iris-place", x); }
// Au démarrage : ce qui n'était pas encore décidé s'écrit, l'écoute de secours de Windows le lit aussi (main/index.js)
export function decide() { if (!WEB && mem.get(CLE, null) == null && place() === "vide") change("vide"); }
