// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Position du manche qui pilote le vaisseau, pour l'hologramme de COCKPIT. Lecture seule : rien n'est envoyé.
// Le profil de touches du jeu dit quel manche et quels axes font le roulis, le tangage et le lacet ;
// ce manche est retrouvé parmi ceux branchés par ses numéros de fabricant et de produit.
const H = window.helm;

// Axes du jeu → rang dans l'API manettes du navigateur
export const AXES = { x: 0, y: 1, z: 2, rotx: 3, roty: 4, rotz: 5, slider1: 6, slider2: 7 };
// Reconnaît une manette branchée à ses numéros de fabricant et de produit
export const motifDe = (ids) => (ids ? new RegExp(`vendor:\\s*${ids.vendor}\\b.*product:\\s*${ids.product}\\b`, "i") : null);
const ROLES = { roll: "v_roll", pitch: "v_pitch", yaw: "v_yaw" };
const DEAD = 0.06;

let map = null; // { roll: { motif, name, axis }, pitch: …, yaw: … }
let asked = false;
const rest = new Map(); // position au repos d'un axe de lacet (certains manches ne reviennent pas à zéro)

async function load() {
  asked = true; rest.clear();
  const d = await H.binds.read().catch(() => null);
  const out = {};
  if (d && d.ok) {
    const m = d.maps.find((x) => x.name === "spaceship_movement");
    for (const [role, act] of Object.entries(ROLES)) {
      const a = m && m.actions.find((x) => x.name === act);
      const b = a && a.binds.find((x) => x.dev.startsWith("js") && x.key in AXES);
      if (b) out[role] = { motif: motifDe((d.ids || {})[b.dev]), name: d.devices[b.dev] || "", axis: AXES[b.key] };
    }
  }
  map = out;
}
if (H && H.binds) H.binds.onChanged(() => { asked = false; });

const words = (s) => String(s).toLowerCase().replace(/\(.*$/, "").split(/[^a-z0-9]+/).filter((w) => w.length > 1);
function find(pads, want) {
  if (want && want.motif) { const g = pads.find((p) => want.motif.test(p.id)); if (g) return g; }
  if (want && want.name) { const w = words(want.name); const g = pads.find((p) => { const n = words(p.id); return w.length && w.every((x) => n.includes(x)); }); if (g) return g; }
  return null;
}

// [roulis, tangage, lacet] de −1 à 1, ou null si aucun manche de pilotage n'est branché
export function readStick() {
  if (!asked) load();
  if (!map || !navigator.getGamepads) return null;
  const pads = [...navigator.getGamepads()].filter((g) => g && g.connected && g.axes.length >= 2);
  if (!pads.length) return null;
  // Rien dans le profil (touches d'origine du jeu) : le seul manche branché, ou celui de droite
  const known = map.roll || map.pitch;
  const free = known ? null : pads.find((g) => /^r-|\bright\b/i.test(g.id)) || (pads.length === 1 ? pads[0] : null);
  let seen = false;
  const one = (role, dflt) => {
    const w = map[role], g = known ? find(pads, w) : free;
    if (!g) return 0;
    const v = g.axes[w ? w.axis : dflt];
    if (v == null) return 0;
    seen = true;
    if (role !== "yaw") return Math.abs(v) < DEAD ? 0 : v;
    const k = g.id + dflt;
    if (!rest.has(k)) rest.set(k, v);
    const r = rest.get(k);
    return Math.abs(r) > 0.5 || Math.abs(v - r) < DEAD ? 0 : Math.max(-1, Math.min(1, v - r));
  };
  const out = [one("roll", 0), one("pitch", 1), one("yaw", 2)];
  return seen ? out : null;
}
