// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Hologramme 3D du vaisseau (three.js). Modèle du vaisseau piloté téléchargé depuis FleetYards
// (usage perso, cache local) et rendu en hologramme ; modèle procédural maison en secours.
// Tout ce qui bouge ici suit la télémétrie : boucliers par face, coque, train, rampe (portes),
// moteurs, feux, saut quantique. Le vaisseau penche comme ton manche, dans l'air comme dans l'espace.
// Affichage seulement : rien ici n'envoie d'action au jeu.
import * as THREE from "three";
import { S } from "../core/store.js";
import { bus, mem } from "../core/util.js";
import { readStick } from "../core/manche.js";
import { Shields, FACES } from "./boucliers3d.js";
import { charge, libere, acier, eclaire, moteur, GRIS } from "./modele3d.js";

const C = {
  cyan: new THREE.Color(0x38d6ff),
  amber: new THREE.Color(0xffb52e),
  red: new THREE.Color(0xff4b4b),
  green: new THREE.Color(0x45f0a0),
};

// ---------------------------------------------------------------------------
// Matériau holographique : contour de Fresnel + lignes de balayage + bande lumineuse
// ---------------------------------------------------------------------------
const holoUniforms = { uTime: { value: 0 }, uSweep: { value: 0 } };

function holoMaterial(color, { base = 0.06, rim = 1.0, power = 2.2, opacity = 1 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: color.clone() }, uBase: { value: base }, uRim: { value: rim }, uPower: { value: power },
      uOpacity: { value: opacity }, uFlash: { value: 0 },
      uTime: holoUniforms.uTime, uSweep: holoUniforms.uSweep,
    },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = -mv.xyz;
        vY = (modelMatrix * vec4(position, 1.0)).y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uBase, uRim, uPower, uOpacity, uFlash, uTime, uSweep;
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPower);
        float scan = 0.78 + 0.22 * sin(vY * 38.0 - uTime * 3.0);
        float band = exp(-pow((vY - uSweep) * 3.5, 2.0));
        vec3 col = uColor * (uBase + f * uRim + band * 0.35) * scan + vec3(1.0) * uFlash * f;
        gl_FragColor = vec4(col * uOpacity, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

const lineMat = (color, opacity = 0.9) =>
  new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

// Une pièce = surface holographique + arêtes lumineuses
function part(geo, mat, edgeMat, edgeAngle = 28) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, mat));
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edgeAngle), edgeMat));
  return g;
}

// Coque par sections successives (anneaux "super-ellipse" le long de z)
function loft(sections, n = 12, p = 0.55) {
  const pos = [];
  const idx = [];
  for (const s of sections) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = Math.cos(a), si = Math.sin(a);
      pos.push(s.w * Math.sign(c) * Math.pow(Math.abs(c), p), (s.y || 0) + s.h * Math.sign(si) * Math.pow(Math.abs(si), p), s.z);
    }
  }
  for (let r = 0; r < sections.length - 1; r++) {
    for (let i = 0; i < n; i++) {
      const a = r * n + i, b = r * n + ((i + 1) % n), c = (r + 1) * n + i, d = (r + 1) * n + ((i + 1) % n);
      idx.push(a, c, b, b, c, d);
    }
  }
  const capEnd = (r, flip) => {
    const center = pos.length / 3;
    const s = sections[r];
    pos.push(0, s.y || 0, s.z);
    for (let i = 0; i < n; i++) {
      const a = r * n + i, b = r * n + ((i + 1) % n);
      flip ? idx.push(center, b, a) : idx.push(center, a, b);
    }
  };
  capEnd(0, false);
  capEnd(sections.length - 1, true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function extrudeShape(points, depth) {
  const sh = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
}

// ---------------------------------------------------------------------------
// Modèles
// ---------------------------------------------------------------------------
function buildShip(hullMat, edge, accentEdge) {
  const ship = new THREE.Group();
  const anim = {};

  // Fuselage (nez vers +z)
  ship.add(part(loft([
    { z: 5.4, w: 0.04, h: 0.04, y: -0.1 }, { z: 4.4, w: 0.55, h: 0.42, y: -0.05 }, { z: 2.9, w: 0.95, h: 0.72 },
    { z: 0.6, w: 1.22, h: 0.88, y: 0.05 }, { z: -2.0, w: 1.28, h: 0.92, y: 0.05 }, { z: -3.7, w: 1.08, h: 0.8 },
    { z: -4.4, w: 0.82, h: 0.6 },
  ], 14), hullMat, edge));

  // Verrière
  const canopyMat = holoMaterial(C.cyan, { base: 0.18, rim: 1.4 });
  const canopy = part(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), canopyMat, accentEdge, 40);
  canopy.scale.set(0.55, 0.42, 1.35);
  canopy.position.set(0, 0.68, 2.6);
  ship.add(canopy);

  // Ailes (forme dans le plan XZ, épaisseur vers le bas)
  const wingGeo = extrudeShape([[1.0, 1.0], [4.4, -1.7], [4.6, -2.7], [1.1, -2.5]], 0.12);
  wingGeo.rotateX(Math.PI / 2);
  for (const sx of [1, -1]) {
    const w = part(wingGeo, hullMat, edge);
    w.scale.x = sx;
    w.position.y = 0.15;
    w.rotation.z = sx * -0.06;
    ship.add(w);
    // Saumons d'aile
    const tip = part(new THREE.BoxGeometry(0.12, 0.5, 1.4), hullMat, edge);
    tip.position.set(sx * 4.5, 0.35, -2.15);
    ship.add(tip);
  }

  // Dérives
  const finGeo = extrudeShape([[-2.4, 0], [-4.2, 0], [-4.6, 1.45], [-3.7, 1.45]], 0.08);
  finGeo.rotateY(-Math.PI / 2);
  for (const sx of [1, -1]) {
    const fin = part(finGeo, hullMat, edge);
    fin.position.set(sx * 0.95, 0.7, 0);
    fin.rotation.z = sx * -0.28;
    ship.add(fin);
  }

  // Nacelles moteurs + tuyères + flammes
  anim.plumes = [];
  const plumeMat = holoMaterial(C.cyan, { base: 0.9, rim: 0.6, power: 1.0 });
  for (const sx of [1, -1]) {
    const nac = part(new THREE.CylinderGeometry(0.42, 0.5, 2.8, 16, 1), hullMat, edge, 20);
    nac.rotation.x = Math.PI / 2;
    nac.position.set(sx * 1.6, 0.05, -3.0);
    ship.add(nac);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.06, 8, 24), holoMaterial(C.cyan, { base: 0.8, rim: 1 }));
    ring.position.set(sx * 1.6, 0.05, -4.42);
    ship.add(ring);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1, 16, 1, true), plumeMat);
    plume.geometry.translate(0, 0.5, 0); // base à la tuyère, pointe vers l'arrière
    plume.rotation.x = -Math.PI / 2;
    plume.position.set(sx * 1.6, 0.05, -4.45);
    ship.add(plume);
    anim.plumes.push(plume);
  }
  anim.plumeMat = plumeMat;

  // Train d'atterrissage (avant + 2 arrière)
  anim.gear = [];
  const legGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8);
  legGeo.translate(0, -0.55, 0);
  const padGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.08, 14);
  padGeo.translate(0, -1.12, 0);
  for (const [x, z] of [[0, 2.6], [1.05, -2.3], [-1.05, -2.3]]) {
    const g = new THREE.Group();
    g.add(part(legGeo, hullMat, accentEdge, 40));
    g.add(part(padGeo, hullMat, accentEdge, 40));
    g.position.set(x, -0.72, z);
    ship.add(g);
    anim.gear.push(g);
  }

  // Rampe arrière (charnière en bas, s'ouvre vers l'arrière)
  const rampPivot = new THREE.Group();
  rampPivot.position.set(0, -0.62, -4.38);
  const rampGeo = new THREE.BoxGeometry(1.15, 1.25, 0.07);
  rampGeo.translate(0, 0.62, 0);
  anim.rampMat = holoMaterial(C.cyan, { base: 0.12, rim: 1.2 });
  anim.rampEdge = lineMat(C.cyan);
  rampPivot.add(part(rampGeo, anim.rampMat, anim.rampEdge));
  ship.add(rampPivot);
  anim.ramp = rampPivot;

  // Feux : nez + saumons (clignotants)
  anim.lights = [];
  const lightGeo = new THREE.SphereGeometry(0.09, 8, 6);
  for (const [x, y, z, col] of [[0, -0.1, 5.4, 0xffffff], [4.55, 0.6, -2.2, 0xff4b4b], [-4.55, 0.6, -2.2, 0x45f0a0], [0, 1.0, -3.9, 0xffffff]]) {
    const l = new THREE.Mesh(lightGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending }));
    l.position.set(x, y, z);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    halo.scale.setScalar(0.9);
    l.add(halo);
    ship.add(l);
    anim.lights.push(l);
  }
  return { group: ship, anim, radius: [5.2, 2.5, 6.0], half: [4.6, 1.6, 5.4] };
}

function buildRover(hullMat, edge, accentEdge) {
  const g = new THREE.Group();
  const body = part(new THREE.BoxGeometry(2.4, 1.0, 4.2), hullMat, edge);
  body.position.y = 0.4;
  g.add(body);
  const cab = part(new THREE.BoxGeometry(1.9, 0.8, 1.6), holoMaterial(C.cyan, { base: 0.18, rim: 1.3 }), accentEdge);
  cab.position.set(0, 1.2, 0.9);
  g.add(cab);
  const wheel = new THREE.CylinderGeometry(0.6, 0.6, 0.5, 18);
  wheel.rotateZ(Math.PI / 2);
  for (const [x, z] of [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) {
    const w = part(wheel, hullMat, accentEdge, 30);
    w.position.set(x, -0.1, z);
    g.add(w);
  }
  return { group: g, anim: { plumes: [], gear: [], lights: [] }, radius: [2.6, 1.6, 3.0], half: [1.7, 1.6, 2.1] };
}

let _glow = null;
function glowTexture() {
  if (_glow) return _glow;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.3, "rgba(255,255,255,0.35)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  _glow = new THREE.CanvasTexture(c);
  return _glow;
}

// ---------------------------------------------------------------------------
// Scène
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
const renderer = moteur();
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
renderer.domElement.className = "holo-canvas";

const root = new THREE.Group();
scene.add(root);
// Ce qui penche avec le manche : le vaisseau, et les boucliers collés à lui
const ship = new THREE.Group();
ship.rotation.order = "YXZ";
root.add(ship);

// Plateau de projection
const grid = new THREE.PolarGridHelper(8, 16, 6, 64, 0x1d5a78, 0x123a50);
grid.material.transparent = true;
grid.material.opacity = 0.55;
grid.material.blending = THREE.AdditiveBlending;
grid.position.y = -2.2;
scene.add(grid);
const sweep = new THREE.Mesh(
  new THREE.RingGeometry(0.3, 8, 48, 1, 0, Math.PI / 5),
  new THREE.MeshBasicMaterial({ color: C.cyan, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }),
);
sweep.rotation.x = -Math.PI / 2;
sweep.position.y = -2.19;
scene.add(sweep);
const ringPulse = new THREE.Mesh(
  new THREE.RingGeometry(7.6, 7.75, 96),
  new THREE.MeshBasicMaterial({ color: C.cyan, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
);
ringPulse.rotation.x = -Math.PI / 2;
ringPulse.position.y = -2.2;
scene.add(ringPulse);

// Traînées du saut quantique
const STREAKS = 140;
const streakGeo = new THREE.BufferGeometry();
const streakPos = new Float32Array(STREAKS * 6);
const streakSeed = [];
for (let i = 0; i < STREAKS; i++) {
  const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 9;
  streakSeed.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.6, z: Math.random() * 60 - 30, len: 2 + Math.random() * 5 });
}
streakGeo.setAttribute("position", new THREE.BufferAttribute(streakPos, 3));
const streaks = new THREE.LineSegments(streakGeo, lineMat(C.cyan, 0));
scene.add(streaks);

// Matériaux partagés de la coque (couleur suivant l'état)
const hullMat = holoMaterial(C.cyan, { base: 0.05, rim: 1.0 });
const hullEdge = lineMat(C.cyan, 0.85);
const accentEdge = lineMat(C.cyan, 1.0);
// Modèles FleetYards : rendu plein, opaque et éclairé (modele3d.js)
const extMat = acier();
eclaire(scene);
const EXT_GREY = new THREE.Color(GRIS);

let model = null;
const shields = new Shields(scene, ship, holoUniforms.uTime);
let modelKey = null;
let modelKind = "ship";

// ---------------------------------------------------------------------------
// Modèle FleetYards du vaisseau piloté (désactivable : RÉGLAGES › Star Citizen › Modèles holographiques)
// ---------------------------------------------------------------------------
const fy = { cls: null, slug: null, model: null, info: null, cache: new Map() };
let menage = 0, tour = 0; // ménage prévu après avoir quitté COCKPIT, et combien ont été faits

// Taille commune : le plus grand côté du modèle mesure SPAN unités (comme le modèle maison)
const SPAN = 10.4;
const NET = 900; // px : longueur des vues qui donnent ses couleurs au vaisseau
function monte({ groupe: inner, taille: size, peinture }) {
  const s = SPAN / Math.max(size.x, size.y, size.z);
  const pivot = new THREE.Group();
  pivot.add(inner);
  pivot.scale.setScalar(s);
  pivot.rotation.y = Math.PI; // ces modèles ont le nez vers l'arrière
  const group = new THREE.Group();
  group.add(pivot);
  const r = (v, k) => Math.max(1.2, (v * s) / 2 * k);
  return {
    group, external: true, peinture,
    anim: { plumes: [], gear: [], lights: [] },
    radius: [r(size.x, 1.25), r(size.y, 1.6), r(size.z, 1.2)],
    half: [size.x, size.y, size.z].map((v) => Math.max(0.3, (v * s) / 2)),
  };
}

function disposeModel(m) {
  libere({ groupe: m.group, peinture: m.peinture });
  if (m.skin) m.skin.dispose();
}

async function requestFleet(className, name) {
  const key = className || name, t = tour;
  fy.model = null; fy.slug = null; fy.info = null;
  setModel(modelKind);
  if (!key || !window.helm) return;
  fy.info = { ok: false, loading: true };
  const res = await window.helm.fleet.model(className, name).catch((e) => ({ ok: false, reason: e.message }));
  if (fy.cls !== key) return; // le joueur a changé de vaisseau entre-temps
  if (!res.ok) { fy.info = res; return; }
  try {
    let m = fy.cache.get(res.slug);
    if (!m) {
      m = monte(await charge(res.url, extMat, res.couleurs ? res.slug : ""));
      if (t !== tour) return disposeModel(m); // COCKPIT quitté depuis deux minutes : il n'a plus à être là
      m.pret = m.peinture ? m.peinture.couleurs(NET).catch((e) => console.warn("[holo] couleurs", e.message)) : Promise.resolve(); // elles arrivent après lui
      fy.cache.set(res.slug, m);
      // Garde au plus 3 modèles en mémoire
      for (const [slug, old] of fy.cache) {
        if (fy.cache.size <= 3) break;
        if (old !== model) { disposeModel(old); fy.cache.delete(slug); }
      }
    }
    if (fy.cls !== key) return;
    fy.model = m; fy.slug = res.slug; fy.info = res;
  } catch (e) {
    fy.info = { ok: false, reason: "modèle illisible : " + e.message };
  }
  setModel(modelKind);
  const m = fy.model;
  if (m) m.pret.then(() => { if (m === model && fy.cls === key) garde(key, dessine(m)); }).catch((e) => console.warn("[holo] portrait", e.message));
}

// Le logo de COCKPIT, dans le menu : le vaisseau piloté, de trois quarts avant et d'un peu plus haut. Une image par vaisseau, les six derniers
// gardés sur ce PC. Sans vaisseau piloté, à pied compris : l'Arrow (décidé le 31/12/2026). Son modèle est téléchargé une seule
// fois chez FleetYards, comme les autres : rien de chez eux dans l'installeur
function garde(cle, url) {
  if (!url) return;
  const { defaut, ...l } = mem.get("portraits", {}) || {}; delete l[cle];
  const n = cle === "defaut" ? l : Object.fromEntries([...Object.entries(l), [cle, url]].slice(-6));
  mem.set("portraits", { ...n, defaut: cle === "defaut" ? url : defaut }); bus.emit("portrait");
}
let logoEnCours = null;
const logo = () => logoEnCours || (logoEnCours = (async () => {
  const r = await window.helm.fleet.model("ANVL_Arrow", "Anvil Arrow"); if (!r.ok) return false;
  const m = monte(await charge(r.url, extMat, r.couleurs ? r.slug : ""));
  try { if (m.peinture) await m.peinture.couleurs(NET); garde("defaut", dessine(m)); } finally { disposeModel(m); }
  return true;
})().catch((e) => { console.warn("[holo] logo", e.message); return false; }).finally(() => { logoEnCours = null; }));
const PORTRAIT = { yaw: -0.7, pitch: 0.42, dist: 24, cote: 720, large: 280, haut: 150 };
function dessine(m) {
  const autre = m === model ? null : model; if (autre) { ship.remove(autre.group); ship.add(m.group); }
  const nus = [grid, sweep, ringPulse, streaks], vus = nus.map((o) => o.visible), ratio = renderer.getPixelRatio(), { yaw, pitch, dist, cote } = PORTRAIT;
  nus.forEach((o) => { o.visible = false; }); shields.show(false); m.group.visible = true;
  ship.rotation.set(0, 0, 0); ship.position.set(0, 0, 0); root.position.y = 0;
  extMat.color.copy(EXT_GREY); extMat.emissive.setRGB(0, 0, 0);
  if (m.peinture) { m.peinture.coque.color.setRGB(1, 1, 1); m.peinture.coque.emissive.setRGB(0, 0, 0); }
  renderer.setPixelRatio(1); renderer.setSize(cote, cote, false);
  camera.aspect = 1; camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
  c.width = c.height = cote; x.drawImage(renderer.domElement, 0, 0);
  // L'écran reprend tout de suite la main : même taille, même vue
  if (autre) { ship.remove(m.group); ship.add(autre.group); }
  nus.forEach((o, i) => { o.visible = vus[i]; }); shields.show(vis.present); model.group.visible = vis.present;
  renderer.setPixelRatio(ratio); resize(); if (running) frame(performance.now());
  // Rogné au plus près du vaisseau
  const p = x.getImageData(0, 0, cote, cote).data; let g = cote, d = -1, h = cote, b = -1;
  for (let j = 0; j < cote; j++) for (let i = 0; i < cote; i++) if (p[(j * cote + i) * 4 + 3] > 40) { if (i < g) g = i; if (i > d) d = i; if (j < h) h = j; if (j > b) b = j; }
  if (d - g < 40) return "";
  const l = d - g + 1, t = b - h + 1, k = Math.min(PORTRAIT.large / l, PORTRAIT.haut / t), o = document.createElement("canvas"), y = o.getContext("2d");
  o.width = Math.round(l * k); o.height = Math.round(t * k); y.imageSmoothingQuality = "high"; y.drawImage(c, g, h, l, t, 0, 0, o.width, o.height);
  return o.toDataURL("image/webp", 0.92);
}

// Modèles maison : un vaisseau et un véhicule, faits une fois et gardés avec leur peau de boucliers (jamais libérés)
const maison = {};
const modeleMaison = (kind) => maison[kind] || (maison[kind] = (kind === "ground" ? buildRover : buildShip)(hullMat, hullEdge, accentEdge));

function setModel(kind) {
  modelKind = kind;
  const ext = fy.model; // FleetYards a aussi les véhicules au sol
  const key = ext ? "fy:" + fy.slug : kind;
  if (key === modelKey) return;
  modelKey = key;
  if (model) ship.remove(model.group);
  model = ext || modeleMaison(kind);
  ship.add(model.group);
  model.group.updateWorldMatrix(true, true);
  shields.setModel(model);
}
setModel("ship");

// ---------------------------------------------------------------------------
// État visuel (lissé), alimenté par update(frame)
// ---------------------------------------------------------------------------
const vis = {
  present: false, health: 1, power: true, engines: true, shieldsOn: true,
  faces: { front: 1, back: 1, left: 1, right: 1 }, hasFaces: false,
  gearT: 1, gearTarget: 1, rampT: 0, rampTarget: 0, locked: true,
  thrust: 0.2, boost: false, lights: false, hit: false, qt: false, qtAlign: false, air: false,
};

// Réglages (Star Citizen › Vaisseau en 3D) : boucliers, inclinaison avec le manche
const TILT = { leger: 0.25, moyen: 0.45, fort: 0.75 };
const opt = { amp: TILT.fort, follow: true, invert: false };
function options() {
  opt.amp = TILT[S("holo.tilt", "fort")] || TILT.fort;
  opt.follow = S("holo.follow", true) !== false; opt.invert = !!S("holo.invert", false);
  shields.setStyle(S("holo.shields", "coque"));
}
bus.on("settings", options);
const tilt = { r: 0, p: 0, y: 0, moving: false };
let shake = 0;
function lean(dt) {
  const g = opt.follow && vis.present && vis.air ? readStick() : null, k = 1 - Math.exp(-dt * 6);
  const sx = g ? g[0] : 0, sy = g ? g[1] * (opt.invert ? -1 : 1) : 0, sz = g ? g[2] : 0;
  tilt.r += (sx * opt.amp - tilt.r) * k; tilt.p += (-sy * opt.amp * 0.6 - tilt.p) * k; tilt.y += (sz * opt.amp * 0.8 - tilt.y) * k;
  tilt.moving = Math.abs(tilt.r) + Math.abs(tilt.p) + Math.abs(tilt.y) > 0.02;
  shake = Math.max(0, shake - dt * 2.2);
  const j = () => (Math.random() - 0.5) * 0.035 * shake; // un impact secoue un peu le vaisseau
  ship.rotation.set(tilt.p + j(), -tilt.r * 0.22 - tilt.y, tilt.r + j());
  ship.position.set(-tilt.r * 0.5 + j() * 2, j() * 2, 0);
}

function deployTarget(s, cur) {
  if (!s) return cur;
  if (s.endsWith("_DEPLOYED") || s.endsWith("_DEPLOYING")) return 1;
  if (s.endsWith("_RETRACTED") || s.endsWith("_RETRACTING")) return 0;
  return cur;
}

// Aucun vaisseau signalé par le jeu : rien n'est affiché, plutôt qu'un vaisseau qui n'est pas le tien
function showModel(on) { if (model) model.group.visible = on; shields.show(on); }

function update(f) {
  const v = f && f.vehicle && f.vehicle.state;
  vis.present = !!v;
  if (!v) {
    if (fy.cls !== null) { fy.cls = null; fy.model = null; fy.info = null; setModel(modelKind); }
    return showModel(false);
  }
  showModel(true);
  const cls = v.class_name || v.name || null;
  if (running && cls !== fy.cls) { fy.cls = cls; requestFleet(v.class_name, v.name); }
  setModel(v.type && v.type.endsWith("GROUND") ? "ground" : "ship");
  vis.health = v.health != null ? v.health : 1;
  const p = v.power;
  vis.power = p ? p.powerplants : true;
  vis.engines = p ? p.engines : true;
  vis.shieldsOn = p ? p.shield_generators : true;
  const faces = v.shields && v.shields.faces ? v.shields.faces : [];
  vis.hasFaces = faces.length > 0;
  const prev = { ...vis.faces };
  if (faces.length === 1) vis.faces = { front: faces[0], back: faces[0], left: faces[0], right: faces[0] };
  else if (faces.length === 2) vis.faces = { front: faces[0], back: faces[1], left: (faces[0] + faces[1]) / 2, right: (faces[0] + faces[1]) / 2 };
  else if (faces.length >= 4) vis.faces = { front: faces[0], back: faces[1], left: faces[2], right: faces[3] };
  const fs = v.flight && v.flight.state;
  vis.gearTarget = deployTarget(fs && fs.gear, vis.gearTarget);
  vis.rampTarget = v.doors && v.doors.open_state.endsWith("OPENED") ? 1 : 0;
  vis.locked = !!(v.doors && v.doors.lock_state.endsWith("_LOCKED"));
  const ins = v.flight && v.flight.instruments;
  vis.thrust = ins ? Math.min(1, 0.15 + ins.speed / 350) : 0.2;
  vis.boost = !!(ins && ins.boost && ins.boost.engaged);
  vis.air = !!(ins && ins.atmospheric_density > 0);
  vis.lights = !!v.lights_enabled;
  const an = v.annunciators;
  const wasHit = vis.hit;
  vis.hit = !!(an && /MAJOR|MINOR/.test(an.hit || ""));
  if (vis.hasFaces) {
    let worst = null, drop = 0;
    for (const k of FACES) { const dd = (prev[k] ?? vis.faces[k]) - vis.faces[k]; if (dd > 0.004) { shields.hit(k); if (dd > drop) { drop = dd; worst = k; } } }
    if (vis.hit && !wasHit && !worst) shields.hit(FACES[Math.floor(Math.random() * 4)]);
  }
  const qt = v.quantum_travel && v.quantum_travel.state;
  vis.qt = !!qt && qt.endsWith("TRAVELING");
  vis.qtAlign = !!qt && qt.endsWith("ALIGNING");
}

// ---------------------------------------------------------------------------
// Caméra orbitale (glisser pour tourner : affichage uniquement)
// ---------------------------------------------------------------------------
const orbit = { yaw: 0.9, pitch: 0.38, dist: 17, vyaw: 0, dragging: false, lastX: 0, lastY: 0, idleAt: 0 };
// Vue « poursuite » : caméra fixe derrière et au-dessus du vaisseau (comme en 3e personne) ;
// un glisser fait tourner, puis la vue revient se placer derrière. Boucliers dessinés en 2D par l'écran COCKPIT.
let chase = false;
const CHASE = { yaw: Math.PI, pitch: 0.42 };
function setView(v) { chase = v === "chase"; if (chase) { orbit.yaw = CHASE.yaw; orbit.pitch = CHASE.pitch; orbit.vyaw = 0; } }
renderer.domElement.addEventListener("pointerdown", (e) => {
  orbit.dragging = true; orbit.lastX = e.clientX; orbit.lastY = e.clientY;
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener("pointermove", (e) => {
  if (!orbit.dragging) return;
  const dx = e.clientX - orbit.lastX, dy = e.clientY - orbit.lastY;
  orbit.lastX = e.clientX; orbit.lastY = e.clientY;
  orbit.yaw -= dx * 0.008;
  orbit.vyaw = -dx * 0.008;
  orbit.pitch = Math.max(-0.1, Math.min(1.2, orbit.pitch + dy * 0.006));
  orbit.idleAt = performance.now();
});
const endDrag = () => { orbit.dragging = false; };
renderer.domElement.addEventListener("pointerup", endDrag);
renderer.domElement.addEventListener("pointercancel", endDrag);

// ---------------------------------------------------------------------------
// Boucle d'animation
// ---------------------------------------------------------------------------
const tmp = new THREE.Color();
function healthColor(h) {
  if (h > 0.6) return tmp.copy(C.cyan);
  if (h > 0.35) return tmp.copy(C.cyan).lerp(C.amber, (0.6 - h) / 0.25);
  return tmp.copy(C.amber).lerp(C.red, Math.min(1, (0.35 - h) / 0.2));
}

let last = performance.now();
let host = null;
let running = false;

// 30 images/s suffisent à l'hologramme, 20 quand le jeu tourne et que le vaisseau ne penche pas : le GPU reste au jeu.
// Entre deux images, une minuterie : demander chaque image de l'écran ferait travailler toute la page 165 fois par seconde.
let attente = 0;
const suivante = () => { clearTimeout(attente); attente = setTimeout(() => requestAnimationFrame(frame), document.body.classList.contains("game-up") && !tilt.moving ? 44 : 27); };
function frame(now) {
  if (!running) return;
  suivante();
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  holoUniforms.uTime.value = t;
  holoUniforms.uSweep.value = -2 + ((t * 1.3) % 5.5);

  // Caméra : rotation lente automatique, reprise 3 s après un glisser
  if (!orbit.dragging) {
    orbit.vyaw *= 0.94;
    orbit.yaw += orbit.vyaw;
    if (chase) {
      if (now - orbit.idleAt > 2500) {
        const d = Math.atan2(Math.sin(CHASE.yaw - orbit.yaw), Math.cos(CHASE.yaw - orbit.yaw));
        orbit.yaw += d * Math.min(1, dt * 2.5); orbit.vyaw *= 0.5;
        orbit.pitch += (CHASE.pitch - orbit.pitch) * Math.min(1, dt * 2.5);
      }
    } else if (now - orbit.idleAt > 3000) orbit.yaw += dt * 0.18;
  }
  camera.position.set(
    Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist,
    Math.sin(orbit.pitch) * orbit.dist,
    Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist,
  );
  if (chase) camera.position.multiplyScalar(1.14);
  camera.lookAt(0, chase ? 0.35 : -0.3, 0);
  lean(dt);

  sweep.rotation.z = -t * 1.6;
  ringPulse.material.opacity = 0.35 + 0.25 * Math.sin(t * 2);
  root.position.y = chase ? 0 : 0.12 * Math.sin(t * 0.9); // flottement (pas en vue poursuite)

  // Coque
  const alive = vis.present ? (vis.power ? 1 : 0.35) : 0.12;
  const hc = healthColor(vis.health);
  const crit = vis.health < 0.35 && Math.random() < 0.08; // grésillement
  hullMat.uniforms.uColor.value.copy(hc);
  hullMat.uniforms.uOpacity.value = alive * (crit ? 0.4 : 1);
  hullEdge.color.copy(hc);
  hullEdge.opacity = 0.85 * alive * (crit ? 0.3 : 1);
  accentEdge.color.copy(hc);
  accentEdge.opacity = alive;
  // Coque pleine : gris métal, teintée vers la couleur d'état quand elle est abîmée, plus sombre hors tension
  extMat.color.copy(EXT_GREY).lerp(hc, vis.present && vis.health < 0.6 ? 0.55 : 0.08).multiplyScalar(0.45 + 0.55 * Math.min(1, alive / 0.55));
  extMat.emissive.setRGB(crit ? 0.25 : 0, 0, 0);
  // En couleur : sa peinture telle quelle, teintée elle aussi quand il est abîmé
  const peint = model && model.peinture;
  if (peint) { peint.coque.color.setRGB(1, 1, 1).lerp(hc, vis.present && vis.health < 0.6 ? 0.55 : 0).multiplyScalar(0.45 + 0.55 * Math.min(1, alive / 0.55)); peint.coque.emissive.copy(extMat.emissive); }

  if (model) {
    const a = model.anim;
    // Train
    vis.gearT += Math.sign(vis.gearTarget - vis.gearT) * Math.min(Math.abs(vis.gearTarget - vis.gearT), dt * 0.65);
    for (const g of a.gear) { g.scale.y = Math.max(0.001, vis.gearT); g.visible = vis.gearT > 0.02; }
    // Rampe
    if (a.ramp) {
      vis.rampT += Math.sign(vis.rampTarget - vis.rampT) * Math.min(Math.abs(vis.rampTarget - vis.rampT), dt * 0.6);
      a.ramp.rotation.x = -1.15 * vis.rampT;
      const rc = vis.rampT > 0.01 ? C.amber : vis.locked ? C.green : C.cyan;
      a.rampMat.uniforms.uColor.value.copy(rc);
      a.rampMat.uniforms.uOpacity.value = alive;
      a.rampEdge.color.copy(rc);
      a.rampEdge.opacity = alive;
    }
    // Moteurs
    const thrust = vis.present && vis.engines && vis.power ? vis.thrust * (vis.boost ? 1.7 : 1) : 0;
    for (const p of a.plumes) {
      p.visible = thrust > 0.01;
      p.scale.set(1, thrust * (2.2 + 0.25 * Math.sin(t * 40 + p.id)), 1);
    }
    if (a.plumeMat) a.plumeMat.uniforms.uColor.value.copy(vis.boost ? C.amber : C.cyan);
    // Feux
    a.lights.forEach((l, i) => {
      const strobe = i === 0 ? 1 : Math.sin(t * 6 + i) > 0.6 ? 1 : 0.15;
      l.visible = vis.present && vis.lights;
      l.material.opacity = strobe;
      l.children[0].material.opacity = strobe;
    });
  }

  // Boucliers (neuf affichages : boucliers3d.js)
  const want = {};
  for (const k of FACES) want[k] = vis.present && vis.shieldsOn && vis.hasFaces ? vis.faces[k] : 0;
  if (shields.frame(dt, want, vis.present, t)) shake = 1;

  // Saut quantique : traînées qui défilent
  const qtTarget = vis.qt ? 0.75 : vis.qtAlign ? 0.15 : 0;
  streaks.material.opacity += (qtTarget - streaks.material.opacity) * Math.min(1, dt * 2);
  streaks.visible = streaks.material.opacity > 0.01;
  if (streaks.visible) {
    const speed = vis.qt ? 70 : 8;
    for (let i = 0; i < STREAKS; i++) {
      const s = streakSeed[i];
      s.z -= speed * dt;
      if (s.z < -30) s.z += 60;
      const len = s.len * (vis.qt ? 2.2 : 0.4);
      streakPos.set([s.x, s.y, s.z, s.x, s.y, s.z + len], i * 6);
    }
    streakGeo.attributes.position.needsUpdate = true;
  }

  renderer.render(scene, camera);
}

// ---------------------------------------------------------------------------
// Placement : un seul rendu WebGL, déplacé dans le cadre de l'écran affiché
// ---------------------------------------------------------------------------
const ro = new ResizeObserver(() => resize());
function resize() {
  if (!host) return;
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Plus le cadre est étroit, plus on recule la caméra pour garder le vaisseau entier
  orbit.dist = 17 * Math.max(1, 1.25 / camera.aspect);
  camera.updateProjectionMatrix();
}

function attach(el) {
  if (!el) return;
  clearTimeout(menage); menage = 0;
  options();
  if (el !== host) {
    if (host) ro.unobserve(host);
    host = el;
    host.prepend(renderer.domElement);
    ro.observe(host);
  }
  resize();
  if (!running) { running = true; last = performance.now(); clearTimeout(attente); requestAnimationFrame(frame); }
}

// Écran caché : plus aucun calcul ni rendu. Deux minutes après, la mémoire de la carte graphique est rendue au jeu.
function pause() {
  running = false; clearTimeout(attente);
  if (!menage) menage = setTimeout(vide, 120e3);
}
function vide() {
  menage = 0;
  if (!fy.cls && !fy.cache.size) return;
  tour++;
  fy.cls = null; fy.model = null; fy.slug = null; fy.info = null; // au retour, update() redemande le vaisseau piloté
  setModel(modelKind); // le modèle maison prend la place : rien de libéré ne reste affiché
  for (const m of fy.cache.values()) disposeModel(m);
  fy.cache.clear(); renderer.renderLists.dispose();
}

// hit("left") : montre un impact sur un mur (essais en démo ; affichage seulement)
const testHit = (k = "front") => shields.hit(k);
// state() : ce qui est affiché ; fleet() : la réponse de FleetYards (essais)
const state = () => ({ style: shields.style, shown: shields.view ? shields.view.kind : null, air: vis.air, ...opt, r: +tilt.r.toFixed(3), p: +tilt.p.toFixed(3), y: +tilt.y.toFixed(3), kind: modelKey, half: model && model.half, faces: { ...vis.faces }, modeles: fy.cache.size, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures });
// Sans 3D : COCKPIT garde ses chiffres et ses boutons, et aucun modèle n'est demandé
const sans3d = (el) => { if (el && !el.querySelector(".holo-sans")) el.insertAdjacentHTML("beforeend", '<small class="holo-sans">Pas de 3D sur cet appareil</small>'); };
const RIEN = () => {};
window.Hologram = renderer.absent ? { attach: sans3d, update: RIEN, pause: RIEN, setView: RIEN, fleet: () => null, hit: RIEN, logo: async () => false, state: () => ({ absent: true }) }
  : { attach, update, pause, setView, fleet: () => fy.info, hit: testHit, logo, state };
window.dispatchEvent(new Event("hologram-ready"));
