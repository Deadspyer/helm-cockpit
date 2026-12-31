// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Boucliers de l'hologramme (COCKPIT) : neuf affichages au choix dans RÉGLAGES › Star Citizen.
//   murs      : quatre murs debout sur le plateau, ils ne bougent pas avec le vaisseau
//   coque     : une peau de cellules épouse le vaisseau ; moins il reste de charge, plus il y en a d'éteintes
//   barrettes : dix barrettes par face, une barrette vaut 10 %
//   bulle     : un film lisse tout autour, qui se troue quand la charge baisse
//   lignes    : seize courbes de niveau, allumées depuis le bas comme une jauge
//   points    : une trame de points, qui rapetissent avec la charge
//   facettes  : des triangles de verre, qui sautent un par un
//   plasma    : des filaments qui courent sur la coque, de moins en moins nombreux
//   arcs      : quatre arcs à plat autour du vaisseau, leur longueur est la charge
// Affichage seulement. Repère : +z = avant, +x = gauche.
import * as THREE from "three";

export const FACES = ["front", "back", "left", "right"]; // ordre du jeu
const CYAN = new THREE.Color(0x38d6ff), AMBER = new THREE.Color(0xffb52e), RED = new THREE.Color(0xff4b4b);
const faceColor = (x) => (x > 0.5 ? CYAN : x > 0.25 ? AMBER : RED);
const GLOW = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const STYLES = ["murs", "coque", "barrettes", "bulle", "lignes", "points", "facettes", "plasma", "arcs"];
const BASE = -2.16; // hauteur du plateau

// ------------------------------------------------------------------ murs
function wallMaterial(uTime) {
  return new THREE.ShaderMaterial({
    ...GLOW,
    uniforms: {
      uColor: { value: CYAN.clone() }, uLevel: { value: 1 }, uOpacity: { value: 1 },
      uHit: { value: 0 }, uHitPos: { value: new THREE.Vector2(0.5, 0.4) }, uAspect: { value: 3 }, uTime,
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uLevel, uOpacity, uHit, uAspect, uTime; uniform vec2 uHitPos;
      varying vec2 vUv;
      void main() {
        float y = vUv.y, x = vUv.x;
        // fondu vers le haut et aux deux bouts du mur
        float fade = pow(1.0 - y, 1.7) * smoothstep(0.0, 0.08, x) * smoothstep(1.0, 0.92, x);
        // lignes de balayage qui montent, fines rayures verticales
        float scan = 0.65 + 0.35 * sin(y * 90.0 - uTime * 4.0);
        float ribs = 0.75 + 0.25 * smoothstep(0.85, 1.0, abs(sin(x * 3.1416 * 26.0)));
        float base = smoothstep(0.06, 0.0, y) * 1.4; // liseré lumineux au sol
        // impact : éclat au point touché + onde qui s'élargit
        vec2 d = vec2((x - uHitPos.x) * uAspect, y - uHitPos.y);
        float r = length(d);
        float wave = exp(-pow((r - (1.0 - uHit) * 0.9) * 9.0, 2.0)) * uHit;
        float core = exp(-r * 9.0) * uHit * 1.6;
        float a = (fade * scan * ribs * (0.25 + 0.75 * uLevel) + base * (0.3 + 0.7 * uLevel)) * uOpacity;
        vec3 col = uColor * a + (uColor + vec3(0.6)) * (wave + core) * uOpacity * (0.4 + 0.6 * (1.0 - y));
        // alpha = luminosité : le noir reste transparent (la toile de l'hologramme est transparente)
        gl_FragColor = vec4(col, clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0));
      }`,
  });
}
function buildWalls(radius, uTime) {
  const g = new THREE.Group(), faces = {};
  // Rayon : juste autour de l'emprise du vaisseau, sans dépasser l'anneau du plateau
  const R = Math.min(7.2, Math.max(3.2, Math.max(radius[0], radius[2]) * 0.92));
  const H = Math.min(5.2, Math.max(3.0, radius[1] * 1.15 + 2.4));
  const gap = 0.07, span = Math.PI / 2 - 2 * gap;
  const defs = { front: -Math.PI / 4, left: Math.PI / 4, back: (3 * Math.PI) / 4, right: (5 * Math.PI) / 4 };
  for (const [k, start] of Object.entries(defs)) {
    const geo = new THREE.CylinderGeometry(R * 1.04, R, H, 40, 1, true, start + gap, span);
    geo.translate(0, BASE + H / 2, 0);
    const mat = wallMaterial(uTime);
    mat.uniforms.uAspect.value = (R * span) / H;
    const mesh = new THREE.Mesh(geo, mat);
    // Trait lumineux au sol, sous le mur
    const pts = [];
    for (let i = 0; i <= 32; i++) { const a = start + gap + (span * i) / 32; pts.push(new THREE.Vector3(Math.sin(a) * R, BASE + 0.01, Math.cos(a) * R)); }
    const foot = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ ...GLOW, color: CYAN, opacity: 0.9 }));
    g.add(mesh, foot);
    faces[k] = { mesh, mat, foot };
  }
  return { group: g, faces };
}

// ------------------------------------------------------------------ peau de la coque
// Sphère de base (icosaèdre subdivisé), calculée une fois
let _ball = null;
function ball() {
  if (_ball) return _ball;
  const t = (1 + Math.sqrt(5)) / 2, unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const vs = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < 5; k++) {
    const m = new Map(), g = [];
    const mid = (i, j) => {
      const y = i < j ? i + "_" + j : j + "_" + i;
      if (!m.has(y)) { vs.push(unit(vs[i].map((x, q) => x + vs[j][q]))); m.set(y, vs.length - 1); }
      return m.get(y);
    };
    for (const [x, y, z] of f) { const q = mid(x, y), r = mid(y, z), s = mid(z, x); g.push([x, q, s], [y, r, q], [z, s, r], [q, r, s]); }
    f = g;
  }
  return (_ball = { vs, idx: new Uint16Array(f.flat()) });
}

// Surface lisse qui suit le vaisseau : dans chaque direction, un maximum adouci des points du modèle.
// Calcul découpé en petits morceaux : l'écran ne se fige jamais (quelques dixièmes de seconde en tout).
const pause = () => new Promise((r) => setTimeout(r, 0));
async function skinGeometry(model) {
  const toGroup = new THREE.Matrix4().copy(model.group.matrixWorld).invert();
  const skip = new Set([...model.anim.plumes, ...model.anim.lights]), meshes = [];
  const walk = (o) => { if (skip.has(o) || model.anim.gear.includes(o)) return; if (o.isMesh) meshes.push(o); o.children.forEach(walk); };
  walk(model.group);
  const total = meshes.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
  const step = Math.max(1, Math.floor(total / 160000)); // très gros modèles : un point sur n
  const h = model.half, bins = new Map(), v = new THREE.Vector3();
  // Placement de chaque pièce relevé d'un coup : le vaisseau peut pencher pendant le calcul
  const place = meshes.map((o) => new THREE.Matrix4().multiplyMatrices(toGroup, o.matrixWorld));
  let t0 = performance.now();
  for (const [n, o] of meshes.entries()) {
    const p = o.geometry.attributes.position, mat = place[n];
    for (let i = 0; i < p.count; i += step) {
      v.fromBufferAttribute(p, i).applyMatrix4(mat);
      const x = v.x / h[0], y = v.y / h[1], z = v.z / h[2], r = Math.hypot(x, y, z);
      if (r < 0.05) continue;
      const k = (Math.round((x / r) * 16) + 16) * 4096 + (Math.round((y / r) * 16) + 16) * 64 + Math.round((z / r) * 16) + 16, b = bins.get(k);
      if (!b || b.r < r) bins.set(k, { r, x: x / r, y: y / r, z: z / r });
      if ((i & 1023) === 0 && performance.now() - t0 > 6) { await pause(); t0 = performance.now(); }
    }
  }
  const smp = [...bins.values()], P = 14, sig = 0.34 ** 2, { vs, idx } = ball(), pos = new Float32Array(vs.length * 3);
  for (const q of smp) q.l = Math.log(q.r);
  for (let i = 0; i < vs.length; i++) {
    const d = vs[i]; let s = 0;
    for (const q of smp) { const c = d[0] * q.x + d[1] * q.y + d[2] * q.z; if (c > 0.2) s += Math.exp(P * ((c - 1) / sig + q.l)); }
    const r = Math.pow(s, 1 / P);
    for (let j = 0; j < 3; j++) pos[i * 3 + j] = d[j] * r * h[j] + d[j] * 0.3;
    if ((i & 63) === 0 && performance.now() - t0 > 6) { await pause(); t0 = performance.now(); }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
const PEAU = { coque: 1, bulle: 2, lignes: 3, points: 4, facettes: 5, plasma: 6 };
const skinMaterial = (U, half, style = "coque", bas = -1, haut = 1) => new THREE.ShaderMaterial({
  ...GLOW, defines: { MODE: PEAU[style] }, uniforms: { ...U, uHalf: { value: new THREE.Vector3(...half) }, uY: { value: new THREE.Vector2(bas, haut) } },
  vertexShader: /* glsl */ `
    varying vec3 p, n, v, o;
    void main() { p = position; o = normal; vec4 m = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = -m.xyz; gl_Position = projectionMatrix * m; }`,
  fragmentShader: /* glsl */ `
    uniform float uTime, uFade, uL[4], uH[4]; uniform vec3 uP[4], uC[4], uHalf; uniform vec2 uY; varying vec3 p, n, v, o;
    vec4 hex(vec2 q) {
      const vec2 s = vec2(1.0, 1.7320508);
      vec4 c = floor(vec4(q, q - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
      vec4 h = vec4(q - c.xy * s, q - (c.zw + 0.5) * s);
      return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + 0.5);
    }
    float rnd(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
    float h3(vec3 q) { return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float n3(vec3 q) {
      vec3 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); const vec2 e = vec2(0.0, 1.0);
      return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z);
    }
    void main() {
      vec3 a = abs(normalize(o)), d = p / uHalf;
      int f = abs(d.z) >= abs(d.x) ? (d.z > 0.0 ? 0 : 1) : (d.x > 0.0 ? 2 : 3); // avant, arrière, gauche, droite
      float L = f == 0 ? uL[0] : f == 1 ? uL[1] : f == 2 ? uL[2] : uL[3];
      vec3 C = f == 0 ? uC[0] : f == 1 ? uC[1] : f == 2 ? uC[2] : uC[3];
      vec2 q = a.y > a.x && a.y > a.z ? p.xz : a.x > a.z ? p.zy : p.xy;
      float rim = 1.0 - abs(dot(normalize(n), normalize(v))), line = 0.0, k = 0.0, on = step(0.02, L);
#if MODE == 1
      vec4 h = hex(q * 1.75); vec2 e = abs(h.xy); float dist = max(dot(e, vec2(0.5, 0.8660254)), e.x);
      float lit = smoothstep(-0.05, 0.05, L * 1.06 - rnd(h.zw + float(f) * 17.0)); // cellules éteintes selon la charge
      line = smoothstep(0.40, 0.485, dist); float rimf = pow(rim, 2.2);
      float seam = smoothstep(0.05, 0.0, abs(abs(d.z) - abs(d.x)));
      float pulse = 0.85 + 0.15 * sin(uTime * 1.6 + rnd(h.zw) * 6.283);
      k = lit * (line * (0.30 + 0.80 * rimf) + 0.055 + 0.42 * rimf) * pulse + seam * 0.16 * step(0.02, L);
#elif MODE == 2
      // bulle : un film lisse, qui se troue quand la charge baisse
      float N = n3(p * 0.75 + vec3(0.0, uTime * 0.16, 0.0)) * 0.68 + n3(p * 1.9 - vec3(uTime * 0.12)) * 0.32, E = L * 1.10 - clamp((N - 0.24) / 0.52, 0.0, 1.0);
      float lit = smoothstep(0.0, 0.06, E), bord = smoothstep(0.075, 0.0, abs(E - 0.03)) * step(L, 0.97) * on, film = 0.5 + 0.5 * sin(N * 30.0 + uTime * 0.8);
      k = lit * (0.035 + 1.05 * pow(rim, 3.0) + 0.10 * film * (0.35 + rim)) + bord * 0.60; line = bord;
#elif MODE == 3
      // lignes : seize courbes de niveau, allumées depuis le bas comme une jauge
      float Y = clamp((p.y - uY.x) / (uY.y - uY.x), 0.0, 0.9999), z = Y * 16.0, w = fwidth(z), T = (floor(z) + 0.5) / 16.0;
      line = 1.0 - smoothstep(0.9, 1.9, abs(fract(z) - 0.5) / max(w, 0.0005)); float lit = step(T, L), tete = lit * step(L - 0.0625, T) * step(L, 0.97), m = Y - fract(uTime * 0.28) * 1.3 + 0.15;
      k = line * (lit * (0.42 + 0.65 * rim * rim + 0.55 * exp(-m * m * 90.0) + 0.5 * tete) + 0.07 * on) + lit * 0.03;
#elif MODE == 4
      // points : une trame, le point grossit avec la charge
      vec4 h = hex(q * 2.5); float vague = 0.5 + 0.5 * sin(p.z * 1.3 - uTime * 2.0), R = 0.07 + 0.30 * L + 0.045 * vague * L;
      line = smoothstep(R, R - 0.09, length(h.xy)); k = line * on * (0.40 + 0.85 * pow(rim, 1.8) + 0.10 * vague);
#elif MODE == 5
      // facettes : des triangles de verre, qui sautent un par un
      vec2 g = q * 0.85, s = vec2(g.x - g.y * 0.5773503, g.y * 1.1547005), i2 = floor(s), F = fract(s); float up = step(1.0, F.x + F.y), r1 = rnd(i2 * 2.0 + up + float(f) * 13.0);
      float b = up > 0.5 ? min(min(1.0 - F.x, 1.0 - F.y), F.x + F.y - 1.0) : min(min(F.x, F.y), 1.0 - F.x - F.y);
      line = smoothstep(0.060, 0.022, b); float lit = smoothstep(-0.04, 0.04, L * 1.05 - r1), eclat = 0.5 + 0.5 * sin(uTime * 0.9 + r1 * 40.0);
      k = lit * (line * (0.42 + 0.65 * rim) + (0.10 + 0.62 * eclat * eclat * fract(r1 * 7.0)) * (0.30 + 0.9 * rim)) + (1.0 - lit) * line * 0.05 * on;
#elif MODE == 6
      // plasma : des filaments qui courent sur la coque, de moins en moins nombreux
      float A = n3(p * 0.7 + vec3(0.0, 0.0, uTime * 0.35)), D = n3(p * 1.5 + A * 2.6 - vec3(uTime * 0.22, 0.0, 0.0)), G = n3(p * 3.1 - A * 3.0 + vec3(0.0, uTime * 0.5, 0.0));
      float fil = pow(1.0 - abs(2.0 * D - 1.0), 9.0) + 0.55 * pow(1.0 - abs(2.0 * G - 1.0), 12.0), lit = smoothstep(-0.10, 0.10, L * 1.15 - clamp((A - 0.22) / 0.56, 0.0, 1.0));
      line = min(fil, 1.0); k = lit * on * (fil * (0.42 + 0.75 * rim) + 0.30 * pow(rim, 2.5) + 0.03);
#endif
      vec3 c = C * k;
      // impact : les cellules touchées s'allument, puis une onde court sur la peau
      for (int i = 0; i < 4; i++) {
        float H = uH[i]; if (H <= 0.0) continue;
        float r = length(p - uP[i]);
        float w = exp(-pow((r - (1.0 - H) * 6.5) * 1.5, 2.0)) * H, s = exp(-r * 1.3) * H * H * 2.0;
        c += (uC[i] * 0.8 + 0.35) * (w * (0.25 + line) + s * (0.35 + line));
      }
      c *= uFade;
      gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0));
    }`,
});

// ------------------------------------------------------------------ barrettes
function buildBars(half) {
  const g = new THREE.Group(), slats = {}, n = 10, span = 1.16;
  const rx = half[0] * 1.24 + 0.35, rz = half[2] * 1.153, hy = Math.min(2.6, Math.max(1, half[1]));
  for (const [k, mid] of Object.entries({ front: 0, left: Math.PI / 2, back: Math.PI, right: -Math.PI / 2 })) {
    slats[k] = [];
    for (let i = 0; i < n; i++) {
      const a = mid - span / 2 + (span * (i + 0.5)) / n, w = (span / n) * 0.72;
      const geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true, a - w / 2, w);
      geo.scale(rx, hy, rz); geo.translate(0, -0.1, 0);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: CYAN, opacity: 0.5, ...GLOW }));
      m.userData.rank = Math.abs(i - (n - 1) / 2) + (i > (n - 1) / 2 ? 0.1 : 0); // s'éteignent par les bouts
      g.add(m); slats[k].push(m);
    }
    slats[k].sort((x, y) => x.userData.rank - y.userData.rank);
  }
  return { group: g, slats };
}

// ------------------------------------------------------------------ arcs
// Quatre arcs à plat autour du vaisseau : la longueur allumée est la charge de la face
function buildArcs(U, half) {
  const geo = new THREE.RingGeometry(0.80, 1, 128, 1), group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    ...GLOW, uniforms: { ...U },
    vertexShader: "varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform float uTime, uFade, uL[4], uH[4]; uniform vec3 uC[4]; varying vec2 q;
      float bande(float r, float a, float b) { return smoothstep(a - 0.004, a + 0.004, r) * smoothstep(b + 0.004, b - 0.004, r); }
      void main() {
        float r = length(q); vec2 d = q / r; int f = abs(d.y) >= abs(d.x) ? (d.y > 0.0 ? 0 : 1) : (d.x > 0.0 ? 2 : 3);
        float u = asin(clamp(abs(f < 2 ? d.x : d.y), 0.0, 0.7071)) / 0.7854;
        float L = f == 0 ? uL[0] : f == 1 ? uL[1] : f == 2 ? uL[2] : uL[3], H = f == 0 ? uH[0] : f == 1 ? uH[1] : f == 2 ? uH[2] : uH[3];
        vec3 C = f == 0 ? uC[0] : f == 1 ? uC[1] : f == 2 ? uC[2] : uC[3];
        float dans = step(u, 0.92), lit = step(u, 0.92 * L), pas = step(0.12, fract(u / 0.92 * 5.0 + 0.06));
        float gros = bande(r, 0.90, 0.955), fin = bande(r, 0.985, 0.995), int1 = bande(r, 0.865, 0.873);
        float k = dans * (gros * pas * (lit * 0.95 + 0.10) + fin * (0.25 + 0.5 * lit) + int1 * (0.12 + 0.35 * lit));
        k += dans * H * (bande(r, 0.80 + 0.19 * (1.0 - H), 0.82 + 0.18 * (1.0 - H)) + gros * 0.9);
        vec3 c = (C + 0.3 * H) * k * uFade; gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0));
      }`,
  });
  const m = new THREE.Mesh(geo, mat); m.rotation.x = Math.PI / 2; m.scale.set(half[0] * 1.22 + 0.7, half[2] * 1.12 + 0.5, 1); group.add(m);
  return { group, mat };
}
// La bulle : un œuf lisse autour du vaisseau
function bulleGeometry(half) {
  const { vs, idx } = ball(), r = [half[0] * 1.22 + 0.45, half[1] * 1.45 + 0.55, half[2] * 1.16 + 0.35], pos = new Float32Array(vs.length * 3), g = new THREE.BufferGeometry();
  vs.forEach((d, i) => { for (let j = 0; j < 3; j++) pos[i * 3 + j] = d[j] * r[j]; });
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------------ ensemble
const dispose = (g) => g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });

export class Shields {
  // plate : groupe posé sur le plateau (murs) ; ship : groupe qui penche avec le vaisseau (coque, barrettes)
  constructor(plate, ship, uTime) {
    this.plate = plate; this.ship = ship; this.uTime = uTime;
    this.style = "coque"; this.model = null; this.view = null; this.skinWait = null;
    this.st = {}; for (const k of FACES) this.st[k] = { level: 1, flash: 0, queued: false };
    const four = (f) => FACES.map(f);
    this.U = { uTime, uFade: { value: 0 }, uL: { value: four(() => 1) }, uH: { value: four(() => 0) }, uP: { value: four(() => new THREE.Vector3()) }, uC: { value: four(() => CYAN.clone()) } };
  }
  setStyle(s) { if (!STYLES.includes(s) || s === this.style) return; this.style = s; if (this.model) this.build(); }
  setModel(m) { this.model = m; this.build(); }
  show(on) { if (this.view) this.view.group.visible = on; this.on = on; }
  clear() {
    if (!this.view) return;
    this.view.group.removeFromParent();
    if (this.view.own) dispose(this.view.group); else this.view.mat.dispose();
    this.view = null;
  }
  build() {
    this.clear();
    const m = this.model;
    if (this.style === "murs") { this.view = { ...buildWalls(m.radius, this.uTime), kind: "murs", own: true }; this.plate.add(this.view.group); }
    else if (this.style === "barrettes") { this.view = { ...buildBars(m.half), kind: "barrettes", own: true }; this.ship.add(this.view.group); }
    else if (this.style === "arcs") { this.U.uFade.value = 0; this.view = { ...buildArcs(this.U, m.half), kind: "arcs", own: true, fondu: true }; this.ship.add(this.view.group); }
    else if (this.style === "bulle") { this.U.uFade.value = 0; const group = new THREE.Group(), mat = skinMaterial(this.U, m.half, "bulle"); group.add(new THREE.Mesh(bulleGeometry(m.half), mat)); this.view = { group, mat, kind: "bulle", own: true, fondu: true }; this.ship.add(group); }
    else {
      const style = this.style, go = () => {
        if (this.model !== m || this.style !== style || this.view) return;
        if (!m.skin.boundingBox) m.skin.computeBoundingBox();
        const mat = skinMaterial(this.U, m.half, style, m.skin.boundingBox.min.y, m.skin.boundingBox.max.y), group = new THREE.Group();
        group.add(new THREE.Mesh(m.skin, mat)); this.U.uFade.value = 0;
        this.view = { group, mat, kind: style, own: false, fondu: true }; this.ship.add(group); group.visible = this.on !== false;
      };
      // La peau est gardée avec le modèle : calculée une seule fois par vaisseau
      if (m.skin) go();
      else { m.skinJob = m.skinJob || skinGeometry(m).then((g) => { m.skin = g; }).catch((e) => console.warn("[hologramme] peau", e.message)); m.skinJob.then(() => { if (m.skin) go(); }); }
      return;
    }
    this.view.group.visible = this.on !== false;
  }
  hit(k) { if (this.st[k]) this.st[k].queued = true; }
  // want : charge de chaque face (0 à 1), present : un vaisseau est signalé par le jeu. Rend true si un impact démarre.
  frame(dt, want, present, t) {
    let struck = false;
    const h = this.model ? this.model.half : [1, 1, 1], v = this.view;
    FACES.forEach((k, i) => {
      const s = this.st[k];
      s.level += (want[k] - s.level) * Math.min(1, dt * 4);
      if (s.queued) {
        s.queued = false; s.flash = 1; struck = true;
        const j = (a) => (Math.random() - 0.5) * a, side = { front: [0, 1], back: [0, -1], left: [1, 0], right: [-1, 0] }[k];
        this.U.uP.value[i].set(side[0] * h[0] * 1.08 + j(1.6), h[1] * 0.25 + Math.random() * 0.7, side[1] * h[2] * 1.02 + j(1.6));
        if (v && v.kind === "murs") v.faces[k].mat.uniforms.uHitPos.value.set(0.25 + Math.random() * 0.5, 0.18 + Math.random() * 0.35);
      }
      s.flash = Math.max(0, s.flash - dt * 1.0);
      const col = faceColor(s.level);
      this.U.uL.value[i] = s.level < 0.02 ? 0 : s.level; this.U.uH.value[i] = s.flash; this.U.uC.value[i].lerp(col, Math.min(1, dt * 5));
      if (!v) return;
      if (v.kind === "murs") {
        const f = v.faces[k], u = f.mat.uniforms, weak = s.level < 0.25 && Math.random() < 0.12; // mur faible : grésille
        u.uColor.value.copy(col); u.uLevel.value = s.level; u.uHit.value = s.flash;
        u.uOpacity.value = (0.35 + 0.65 * Math.min(1, s.level * 1.5)) * (weak ? 0.35 : 1) * (present ? 1 : 0.5);
        f.mesh.visible = f.foot.visible = s.level > 0.02 || s.flash > 0.02;
        f.foot.material.color.copy(col); f.foot.material.opacity = 0.35 + 0.6 * s.level;
      } else if (v.kind === "barrettes") {
        v.slats[k].forEach((m, n) => {
          const lit = s.level * 10 > n + 0.05;
          m.material.color.copy(lit ? col : CYAN); m.material.opacity = (lit ? 0.55 + 0.45 * s.flash : 0.07 + 0.25 * s.flash) * (present ? 1 : 0.4);
        });
      }
    });
    if (v && v.fondu) this.U.uFade.value += ((present ? 1 : 0.4) - this.U.uFade.value) * Math.min(1, dt * 3);
    if (v && v.kind === "murs") { const p = 1 + 0.006 * Math.sin(t * 2.5); v.group.scale.set(p, 1, p); }
    return struck;
  }
}
