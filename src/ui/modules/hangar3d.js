// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Vue 3D de l'écran HANGAR : un vaisseau seul, qui tourne, ou toute la flotte garée côte à côte à la même échelle.
// Affichage seulement. Une image n'est calculée que si quelque chose bouge, et rien du tout quand l'écran est caché.
import * as THREE from "three";
import { charge, libere, acier, eclaire, moteur } from "./modele3d.js";

const H = window.helm;
const POIDS_MAX = 170e6; // octets de modèles gardés pour la flotte ; au-delà, les vaisseaux restent en silhouette
const NET = { seul: 1400, flotte: 700 }; // px : longueur des vues qui donnent leurs couleurs aux vaisseaux
const TOUCHER = 9; // px : au-delà, c'est un glisser

let rendu = null, scene, camera, sol, matiere, trait, hote = null, calque = null, actif = false;
let objets = [], mode = "", surTouche = () => {}, tour = 0, dernier = 0, sale = false, minuterie = 0, menage = 0;
const modeles = new Map(); // slug → { job, m : { groupe, taille } }
const vue = { yaw: 0, pitch: 0.4, zoom: 1, vyaw: 0, touche: 0, repos: 0 };
const boite = new THREE.Box3();

function prepare() {
  if (rendu) return;
  rendu = moteur();
  rendu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  rendu.setClearColor(0x000000, 0);
  rendu.domElement.className = "hg-toile";
  scene = new THREE.Scene(); eclaire(scene);
  camera = new THREE.PerspectiveCamera(30, 1, 0.5, 6000);
  matiere = acier();
  trait = new THREE.LineBasicMaterial({ color: 0x38d6ff, transparent: true, opacity: 0.45 });
  doigts(rendu.domElement);
}
const guetteur = new ResizeObserver(() => { if (hote && actif) taille(); });

function taille() {
  const w = hote.clientWidth, h = hote.clientHeight;
  if (!w || !h) return;
  rendu.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (mode === "flotte") range();
  demande();
}

// ------------------------------------------------------------------ vaisseaux
function modele(f) {
  let e = modeles.get(f.slug);
  if (!e) {
    e = { m: null };
    e.job = H.hangar.modele(f.slug).then((r) => { if (!r.ok) throw new Error(r.reason); return charge(r.url, matiere, r.couleurs ? f.slug : ""); }).then((m) => (e.m = m));
    e.job.catch(() => modeles.delete(f.slug)); // un raté se retente à la prochaine ouverture
    modeles.set(f.slug, e);
  }
  return e.job;
}
// Ses couleurs arrivent après lui, sans le retarder
const peins = (m) => m.peinture && m.peinture.couleurs(NET[mode] || NET.flotte).then((neuf) => neuf && demande()).catch((e) => console.warn("[hangar] couleurs", e.message));
// Un emplacement : la silhouette aux vraies dimensions, remplacée par le modèle dès qu'il est là. Unité : le mètre.
function place(f, i) {
  const [lo, la, ha] = f.dim && f.dim[0] ? f.dim : [20, 12, 5], groupe = new THREE.Group();
  const cube = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(la || lo / 2, ha || lo / 5, lo)), trait);
  groupe.add(cube); scene.add(groupe);
  return { f, i, groupe, cube, dim: new THREE.Vector3(la || lo / 2, ha || lo / 5, lo), etat: "attente" };
}
function pose(o, m) {
  const pivot = new THREE.Group(), t = m.taille;
  pivot.add(m.groupe.clone()); // les pièces sont partagées entre deux exemplaires du même vaisseau
  pivot.scale.setScalar(o.dim.z / t.z);
  pivot.rotation.y = Math.PI; // ces modèles ont le nez vers l'arrière
  o.groupe.remove(o.cube); o.cube.geometry.dispose();
  o.groupe.add(pivot);
  o.dim.set((t.x * o.dim.z) / t.z, (t.y * o.dim.z) / t.z, o.dim.z);
  o.etat = "la";
}
function vide() { for (const o of objets) { scene.remove(o.groupe); if (o.etat !== "la") o.cube.geometry.dispose(); } objets = []; if (sol) { scene.remove(sol); sol.geometry.dispose(); sol.material.dispose(); sol = null; } }

// Rangées face à toi, nez alignés : le plus long au milieu, les petits vers les bords
function range() {
  const aire = 1.15, tri = [...objets].sort((a, b) => b.dim.z - a.dim.z), ecart = (o) => 6 + o.dim.x * 0.16;
  const essai = (k) => {
    const rangs = Array.from({ length: k }, () => []), cible = tri.reduce((s, o) => s + o.dim.x + ecart(o), 0) / k;
    let r = 0, l = 0;
    for (const o of tri) { if (r < k - 1 && l >= cible * 0.98) { r++; l = 0; } rangs[r].push(o); l += o.dim.x + ecart(o); }
    const large = Math.max(...rangs.map((x) => x.reduce((s, o) => s + o.dim.x + ecart(o), 0))), fond = rangs.reduce((s, x) => s + (x[0] ? x[0].dim.z + 14 : 0), 0);
    return { rangs, note: Math.max(large / camera.aspect, fond * 0.62 * aire) };
  };
  let mieux = essai(1);
  for (let k = 2; k <= Math.min(6, tri.length); k++) { const e = essai(k); if (e.note < mieux.note) mieux = e; }
  // Les grands au fond : la dernière rangée, celle des petits, est devant
  let z = 0;
  for (const rang of [...mieux.rangs].reverse()) {
    const ordre = []; rang.forEach((o, i) => (i % 2 ? ordre.push(o) : ordre.unshift(o)));
    let x = -ordre.reduce((s, o) => s + o.dim.x + ecart(o), 0) / 2;
    for (const o of ordre) { const l = o.dim.x + ecart(o); o.groupe.position.set(x + l / 2, o.dim.y / 2, z - o.dim.z / 2); x += l; }
    z -= rang.length ? rang[0].dim.z + 14 : 0;
  }
  boite.makeEmpty();
  for (const o of objets) boite.union(new THREE.Box3().setFromCenterAndSize(o.groupe.position, o.dim));
  const c = boite.getCenter(new THREE.Vector3());
  for (const o of objets) { o.groupe.position.x -= c.x; o.groupe.position.z -= c.z; }
  boite.translate(new THREE.Vector3(-c.x, 0, -c.z));
  plancher(Math.max(boite.max.x - boite.min.x, boite.max.z - boite.min.z) * 1.5);
}
function plancher(l) {
  if (sol) { scene.remove(sol); sol.geometry.dispose(); sol.material.dispose(); }
  const pas = l > 300 ? 25 : l > 80 ? 10 : 2, n = Math.max(6, Math.round(l / pas));
  sol = new THREE.GridHelper(n * pas, n, 0x2a6f91, 0x16384c);
  sol.material.transparent = true; sol.material.opacity = 0.5;
  scene.add(sol);
}

// ------------------------------------------------------------------ ce que l'écran demande
function nouveau(m) { prepare(); clearTimeout(menage); vide(); mode = m; if (calque) calque.innerHTML = ""; vue.zoom = 1; vue.vyaw = 0; return ++tour; }
// Un vaisseau seul → vrai quand son modèle est affiché, ou le texte de l'erreur
export async function seul(f) {
  const moi = nouveau("seul"), o = place(f, 0);
  if (rendu.absent) return "cet appareil n'affiche pas la 3D";
  objets = [o]; vue.yaw = 0.65; vue.pitch = 0.32;
  const cadre = () => { o.groupe.position.y = 0; boite.setFromCenterAndSize(new THREE.Vector3(), o.dim); plancher(Math.max(o.dim.x, o.dim.z) * 1.6); sol.position.y = -o.dim.y / 2 - o.dim.z * 0.06; };
  cadre(); demande();
  try { const m = await modele(f); if (moi !== tour) return true; pose(o, m); cadre(); demande(); peins(m); return true; } catch (e) { return e.message; }
}
// Rien à montrer : cadre vide
export function rien() { nouveau(""); boite.makeEmpty(); rendu.clear(); }
// Toute la flotte. touche(i) : le vaisseau touché du doigt
export async function flotte(fiches, touche) {
  const moi = nouveau("flotte");
  surTouche = touche; vue.yaw = 0; vue.pitch = 0.5;
  objets = fiches.map((f, i) => place(f, i));
  range(); etiquettes(); demande();
  if (rendu.absent) return; // les noms restent, à toucher
  // Du plus léger au plus lourd, un à la fois : l'écran se remplit vite et la carte graphique respire
  let poids = 0;
  for (const o of [...objets].sort((a, b) => a.f.modele - b.f.modele)) {
    if (!modeles.has(o.f.slug)) poids += o.f.modele;
    if (poids > POIDS_MAX || !o.f.modele) continue;
    try { const m = await modele(o.f); if (moi !== tour) return; pose(o, m); range(); demande(); await peins(m); if (moi !== tour) return; } catch (e) { if (moi !== tour) return; console.warn("[hangar] modèle", o.f.slug, e.message); }
  }
}
function etiquettes() {
  if (!calque) return;
  calque.innerHTML = "";
  for (const o of objets) {
    const b = document.createElement("button");
    b.className = "hg-nom"; b.dataset.hg = o.i; b.textContent = o.f.titre || o.f.nom;
    calque.appendChild(b); o.nom = b;
  }
}

// ------------------------------------------------------------------ caméra et images
const v = new THREE.Vector3(), droite = new THREE.Vector3(), haut = new THREE.Vector3();
let coins = [];
function releve() {
  // Seul, il tourne : on garde la place de son tour complet, sinon la vue respire
  if (mode === "seul") { const { x, y, z } = objets[0].dim, r = Math.hypot(x, z) / 2; coins = Array.from({ length: 32 }, (_, i) => new THREE.Vector3(Math.cos((i * Math.PI) / 8) * r, i < 16 ? y / 2 : -y / 2, Math.sin((i * Math.PI) / 8) * r)); return; }
  coins = objets.flatMap((o) => { const p = o.groupe.position, d = o.dim; return Array.from({ length: 8 }, (_, i) => new THREE.Vector3(p.x + (i & 1 ? 0.5 : -0.5) * d.x, p.y + (i & 2 ? 0.5 : -0.5) * d.y, p.z + (i & 4 ? 0.5 : -0.5) * d.z)); });
}
// Le cadre de l'image (−1 à 1) où les vaisseaux doivent tenir : plus de place en bas, pour leurs noms
const CADRES = { flotte: [-0.96, 0.96, -0.8, 0.86], seul: [-0.88, 0.88, -0.84, 0.84] };
function vise() {
  const [x0, x1, y0, y1] = CADRES[mode], c = boite.getCenter(new THREE.Vector3()), t = Math.tan((camera.fov * Math.PI) / 360);
  const dir = new THREE.Vector3(Math.sin(vue.yaw) * Math.cos(vue.pitch), Math.sin(vue.pitch), Math.cos(vue.yaw) * Math.cos(vue.pitch));
  const vers = (d) => { camera.position.copy(c).addScaledVector(dir, d); camera.lookAt(c); camera.updateMatrixWorld(); };
  let d = 1000;
  camera.near = 0.5; camera.far = 9000; camera.updateProjectionMatrix();
  // Trois fois : la plus courte distance où tout tient, puis la visée glissée au milieu de ce qui se voit
  for (let tour = 0; tour < 3; tour++) {
    let a = 1, b = 6000, l, h;
    const large = x1 - x0, haute = y1 - y0;
    for (let k = 0; k < 16; k++) {
      d = (a + b) / 2; vers(d);
      l = [9, -9]; h = [9, -9]; let bon = true;
      for (const p of coins) { v.copy(p).applyMatrix4(camera.matrixWorldInverse); if (v.z > -1) { bon = false; break; } v.applyMatrix4(camera.projectionMatrix); l = [Math.min(l[0], v.x), Math.max(l[1], v.x)]; h = [Math.min(h[0], v.y), Math.max(h[1], v.y)]; }
      if (bon && l[1] - l[0] < large && h[1] - h[0] < haute) b = d; else a = d;
    }
    d = b; vers(d);
    l = [9, -9]; h = [9, -9];
    for (const p of coins) { v.copy(p).project(camera); l = [Math.min(l[0], v.x), Math.max(l[1], v.x)]; h = [Math.min(h[0], v.y), Math.max(h[1], v.y)]; }
    camera.matrixWorld.extractBasis(droite, haut, v);
    c.addScaledVector(droite, ((l[0] + l[1] - x0 - x1) / 2) * d * t * camera.aspect).addScaledVector(haut, ((h[0] + h[1] - y0 - y1) / 2) * d * t);
  }
  vers(d / vue.zoom); camera.near = Math.max(0.5, d / 500); camera.far = d * 6; camera.updateProjectionMatrix();
}
function demande() { sale = true; if (actif && !minuterie) boucle(); }
function boucle() {
  // Le vaisseau seul tourne lentement : 30 images par seconde, 20 quand le jeu est ouvert
  const pause = document.body.classList.contains("game-up") ? 44 : 27;
  minuterie = setTimeout(() => requestAnimationFrame((t) => {
    minuterie = 0;
    if (!actif) return;
    const dt = Math.min(0.1, (t - dernier) / 1000); dernier = t;
    const tourne = mode === "seul" && !vue.touche && t - vue.repos > 2500;
    if (!vue.touche && Math.abs(vue.vyaw) > 0.0004) { vue.yaw += vue.vyaw; vue.vyaw *= 0.92; sale = true; }
    if (tourne) { vue.yaw += dt * 0.22; sale = true; }
    if (sale) { sale = false; image(); }
    if (mode === "seul" || sale || vue.touche || Math.abs(vue.vyaw) > 0.0004) boucle();
  }), pause);
}
function image() {
  if (!mode || !objets.length) return;
  releve(); vise();
  rendu.render(scene, camera);
  if (mode !== "flotte" || !calque) return;
  // Noms posés devant le nez de chaque vaisseau, décalés s'ils se marchent dessus
  const w = hote.clientWidth, h = hote.clientHeight, mis = [];
  for (const o of objets) {
    if (!o.nom) continue;
    v.set(o.groupe.position.x, 0, o.groupe.position.z + o.dim.z / 2).project(camera);
    const l = (o.large = o.large || o.nom.offsetWidth), t = (o.haut = o.haut || o.nom.offsetHeight);
    mis.push({ o, l, t, x: Math.max(l / 2 + 4, Math.min(w - l / 2 - 4, ((v.x + 1) / 2) * w)), y: ((1 - v.y) / 2) * h + 6 });
  }
  mis.sort((a, b) => a.y - b.y || a.x - b.x);
  mis.forEach((m, i) => {
    m.y = Math.min(m.y, h - m.t - 6);
    // Un nom en touche un autre : il glisse sur le côté, ou passe au-dessus quand ils sont presque l'un sur l'autre
    for (let tour = 0; tour < 4; tour++) for (let k = 0; k < i; k++) {
      const p = mis[k], pas = (p.l + m.l) / 2 + 6, dx = m.x - p.x;
      if (Math.abs(dx) >= pas || Math.abs(m.y - p.y) >= m.t + 4) continue;
      const x = p.x + (dx < 0 ? -pas : pas);
      if (Math.abs(dx) > pas * 0.35 && x > m.l / 2 && x < w - m.l / 2) m.x = x; else m.y = p.y - m.t - 5;
    }
    m.o.nom.style.transform = `translate(${Math.round(m.x - m.l / 2)}px, ${Math.round(m.y)}px)`;
  });
}

// Un doigt : tourner (ou toucher un vaisseau). Deux doigts, ou la molette : zoomer.
function doigts(el) {
  const l = new Map(); let depart = null, ecart = 0;
  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId); l.set(e.pointerId, { x: e.clientX, y: e.clientY });
    depart = l.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
    vue.touche = l.size; vue.vyaw = 0; ecart = 0; demande();
  });
  el.addEventListener("pointermove", (e) => {
    const p = l.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (l.size === 1) { vue.yaw -= dx * 0.006; vue.vyaw = -dx * 0.006; vue.pitch = Math.max(0.02, Math.min(1.5, vue.pitch + dy * 0.005)); }
    else { const [a, b] = [...l.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (ecart) zoome(d / ecart); ecart = d; }
    demande();
  });
  const fin = (e) => {
    if (!l.delete(e.pointerId)) return;
    vue.touche = l.size; ecart = 0; vue.repos = performance.now();
    if (e.type === "pointerup" && depart && mode === "flotte" && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) < TOUCHER && performance.now() - depart.t < 500) { vue.vyaw = 0; const i = sous(e); if (i != null) surTouche(i); }
    depart = null; demande();
  };
  el.addEventListener("pointerup", fin); el.addEventListener("pointercancel", fin);
  el.addEventListener("wheel", (e) => { e.preventDefault(); zoome(e.deltaY < 0 ? 1.12 : 1 / 1.12); demande(); }, { passive: false });
}
function zoome(k) { vue.zoom = Math.max(0.7, Math.min(5, vue.zoom * k)); vue.repos = performance.now(); }
const rayon = new THREE.Raycaster();
function sous(e) {
  const r = rendu.domElement.getBoundingClientRect();
  rayon.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
  let mieux = null, d = Infinity;
  for (const o of objets) { const p = rayon.ray.intersectBox(new THREE.Box3().setFromCenterAndSize(o.groupe.position, o.dim), v.clone()); if (p && p.distanceTo(camera.position) < d) { d = p.distanceTo(camera.position); mieux = o.i; } }
  return mieux;
}

// ------------------------------------------------------------------ l'écran s'affiche, se cache
export function montre(el, noms = null) {
  prepare(); clearTimeout(menage);
  calque = noms;
  if (hote !== el) { if (hote) guetteur.unobserve(hote); hote = el; el.prepend(rendu.domElement); guetteur.observe(el); }
  actif = true; dernier = performance.now();
  taille(); demande();
}
export function cache() {
  actif = false; clearTimeout(minuterie); minuterie = 0;
  // Écran quitté depuis deux minutes : la mémoire de la carte graphique est rendue au jeu
  clearTimeout(menage);
  menage = setTimeout(() => { tour++; if (rendu) vide(); mode = ""; for (const e of modeles.values()) if (e.m) libere(e.m); modeles.clear(); if (rendu) rendu.renderLists.dispose(); }, 120e3);
}
// Déjà à l'écran ? (retour sur HANGAR avant le ménage) ; état : pour les essais
export const enPlace = () => mode;
export const etat = () => ({ mode, actif, la: objets.filter((o) => o.etat === "la").length, n: objets.length, modeles: modeles.size, dims: objets.map((o) => [o.f.nom, ...o.dim.toArray().map((x) => Math.round(x))]), triangles: rendu ? rendu.info.render.triangles : 0 });
