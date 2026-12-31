// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Le ping du jeu, vu passer : clavier, manette ou joystick, d'après ton profil Star Citizen. Helm ne le retient pas et n'en envoie pas :
// il sait seulement que tu viens d'en faire un, une fois relâché. core/position.js s'en sert pour relire ta position.
import { bus } from "./util.js";
import { S } from "./store.js";
import { motifDe } from "./manche.js";

const H = window.helm, ACTE = "v_invoke_ping", ORIGINE = "tab", APRES = 250; // ms : le jeu a fini de lire le ping
// Une manette de jeu, telle que le navigateur range ses boutons ; et le chapeau d'un joystick, qu'il lit comme un axe (au repos : au-delà de 1)
const MANETTE = { a: 0, b: 1, x: 2, y: 3, shoulderl: 4, shoulderr: 5, triggerl_btn: 6, triggerr_btn: 7, back: 8, start: 9, thumbl: 10, thumbr: 11, dpad_up: 12, dpad_down: 13, dpad_left: 14, dpad_right: 15 };
const CHAPEAU = { axe: 9, up: -1, right: -3 / 7, down: 1 / 7, left: 5 / 7 };
// « button3+button30 », « hat1_up », « shoulderl+a » → ce qu'il faut tenir ensemble : [{ b }, { h }], ou null si Helm ne sait pas le lire
function lisCle(dev, cle) {
  const l = cle.split("+").map((p) => { const n = /^button(\d+)$/.exec(p), c = /^hat1_(up|down|left|right)$/.exec(p); return dev.startsWith("gp") ? (p in MANETTE ? { b: MANETTE[p] } : null) : n ? { b: Number(n[1]) - 1 } : c ? { h: CHAPEAU[c[1]] } : null; });
  return l.length && l.every(Boolean) ? l : null;
}
// Ce que dit un profil : { kb: la touche ("" : aucune), pads: [{ motif, gp, l (à tenir), dev, nom, cle }] }. Rien au clavier : la touche d'origine
export function lisPing(d) {
  const t = ((d && d.ok && d.maps) || []).flatMap((m) => m.actions).filter((a) => a.name === ACTE).flatMap((a) => a.binds), kb = t.filter((b) => b.dev.startsWith("kb"));
  const pads = t.filter((b) => /^(js|gp)/.test(b.dev) && b.key).map((b) => ({ motif: motifDe((d.ids || {})[b.dev]), gp: b.dev.startsWith("gp"), l: lisCle(b.dev, b.key), dev: b.dev, nom: (d.devices || {})[b.dev] || "", cle: b.key })).filter((p) => p.l && (p.motif || p.gp));
  return { kb: kb.length ? (kb.find((b) => b.helm) || {}).helm || "" : ORIGINE, pads };
}
const tient = (g, x) => (x.b != null ? !!(g.buttons[x.b] && g.buttons[x.b].pressed) : Math.abs((g.axes[CHAPEAU.axe] ?? 9) - x.h) < 0.1);
const estLa = (g, p) => (p.id ? g.id === p.id : p.motif ? p.motif.test(g.id) : g.mapping === "standard");
export const tenu = (p, pads) => pads.some((g) => estLa(g, p) && p.l.every((x) => tient(g, x)));

let P = { kb: "", pads: [] }, dit = null, minuterie = 0, bas = false, pied = false;
const relis = () => H.binds.read().then((d) => { P = lisPing(d); bus.emit("ping-touche", P); }).catch(() => {});
const branches = () => [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((g) => g && g.connected);
// Ceux de ton profil, et le bouton que tu as montré à Helm (TOUCHES, HELM, Ma position)
const tous = () => { const m = S("position.pingPad", null); return m && !P.pads.some((p) => p.cle === "button" + (m.button + 1) && estLa({ id: m.id }, p)) ? [...P.pads, { id: m.id, l: [{ b: m.button }], dev: "js", nom: m.name, cle: "button" + (m.button + 1) }] : P.pads; };
export const touche = () => P.kb;
// Les pings que Helm peut voir maintenant : [{ kb }] au clavier, [{ dev, nom, cle }] sur ce qui est branché. Vide si le tien est sur un appareil absent
export function vus() { const l = tous(), g = l.length ? branches() : [], p = l.filter((x) => g.some((y) => estLa(y, x))); return l.length && !p.length ? [] : [...(P.kb ? [{ kb: P.kb }] : []), ...p]; }
export const fait = () => setTimeout(() => dit && dit(), APRES);
// Le même bouton que celui de MA POSITION : il l'a déjà demandée à l'appui
const double = (p) => { const m = S("position.pad", null); return !!m && p.l.length === 1 && p.l[0].b === m.button && estLa({ id: m.id, mapping: "" }, p); };
// À pied, une manette de jeu se sert de ce bouton pour autre chose : seul un joystick compte
function bouton() { const g = branches().filter((x) => !pied || x.mapping !== "standard"), b = tous().some((p) => !double(p) && tenu(p, g)); if (bas && !b) fait(); bas = b; }
// Seulement pendant qu'il sert : rien n'est lu le reste du temps
export function guette(on, aPied = false) { if (aPied !== pied) { pied = aPied; bas = false; } if (on === !!minuterie) return; clearInterval(minuterie); bas = false; minuterie = on ? setInterval(bouton, 50) : 0; }
export function initPing(quand) { dit = quand; branches(); relis(); H.binds.onChanged(relis); bus.on("fired", (a) => { if (a === ACTE) fait(); }); }
