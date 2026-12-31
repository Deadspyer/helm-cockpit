// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Chargement d'un modèle 3D de vaisseau (fichier .glb gardé sur ce PC), pour l'hologramme de COCKPIT et pour HANGAR.
import * as THREE from "three";
import { GLTFLoader } from "../../../node_modules/three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "../../../node_modules/three/examples/jsm/loaders/DRACOLoader.js";
import { HELM } from "../core/util.js";

const lecteur = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(HELM + "draco/"));

// Le moteur 3D. Sans WebGL 2 (vieille tablette, pilote graphique en panne), un moteur vide : l'écran s'ouvre sans la 3D
export function moteur() {
  try { return new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); }
  catch (e) {
    console.warn("[3D] indisponible sur cet appareil :", e.message);
    const rien = () => {};
    return { absent: true, domElement: document.createElement("canvas"), setPixelRatio: rien, setClearColor: rien, setSize: rien, clear: rien, render: rien, renderLists: { dispose: rien }, info: { memory: {}, render: { triangles: 0 } } };
  }
}

// Rendu plein, opaque et éclairé (pas de vue « rayons X »)
export const GRIS = 0x9aa7b4;
export const acier = () => new THREE.MeshStandardMaterial({ color: GRIS, metalness: 0.55, roughness: 0.45, side: THREE.DoubleSide });
export function eclaire(scene) {
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x1a2430, 1.6));
  const face = new THREE.DirectionalLight(0xffffff, 2.2); face.position.set(6, 10, 8); scene.add(face);
  const dos = new THREE.DirectionalLight(0x7fd8ff, 1.2); dos.position.set(-8, 4, -10); scene.add(dos);
}

// Les vraies couleurs. Les modèles n'en ont pas : elles viennent des vues de dessus, de côté et de face, projetées sur la coque.
// Le dessous et l'arrière n'ont pas de vue : ils prennent la teinte voisine, floue. Rien de plus lourd à dessiner, trois images à garder.
const FACES = ["dessus", "cote", "face"];
const TEINTE = `
  vec3 sens = normalize(vSens), poids = pow(abs(sens), vec3(6.0)); poids /= poids.x + poids.y + poids.z;
  vec2 uvD = vec2(vLieu.z, 1.0 - vLieu.x), uvC = vec2(vLieu.z, 1.0 - vLieu.y), uvF = vec2(1.0 - vLieu.x, 1.0 - vLieu.y); // le haut des vues est à zéro
  vec3 hautBas = sens.y > 0.0 ? texture2D(dessus, uvD).rgb : textureLod(dessus, uvD, 5.0).rgb * 0.6;
  vec3 devant = sens.z < 0.0 ? texture2D(face, uvF).rgb : textureLod(cote, uvC, 5.0).rgb * 0.8;
  vec3 peint = texture2D(cote, uvC).rgb * poids.x + hautBas * poids.y + devant * poids.z;
  diffuseColor.rgb *= mix(vec3(0.32, 0.38, 0.45), peint * force, arrive);`;
// Une vue réduite à la bonne taille, sans transparence : autour du vaisseau, ses couleurs débordent, sinon ses bords seraient noirs
async function toile(adresse, px) {
  const r = await fetch(adresse);
  if (!r.ok) throw new Error("vue " + r.status);
  const im = await createImageBitmap(await r.blob()), k = Math.min(1, px / im.width), w = Math.max(4, Math.round(im.width * k)), h = Math.max(4, Math.round(im.height * k));
  const c = new OffscreenCanvas(w, h), x = c.getContext("2d"); x.imageSmoothingQuality = "high";
  for (let n = 256; n >= 4; n /= 4) {
    const p = new OffscreenCanvas(Math.max(2, Math.round(w / n)), Math.max(2, Math.round(h / n))), y = p.getContext("2d");
    y.imageSmoothingQuality = "high"; y.drawImage(im, 0, 0, p.width, p.height); x.drawImage(p, 0, 0, w, h); x.drawImage(p, 0, 0, w, h);
  }
  x.drawImage(im, 0, 0, w, h); im.close();
  const t = new THREE.CanvasTexture(c.transferToImageBitmap());
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function peinture(slug, boite) {
  const u = { dessus: { value: null }, cote: { value: null }, face: { value: null }, coin: { value: boite.min.clone() }, cotes: { value: boite.getSize(new THREE.Vector3()) }, arrive: { value: 0 }, force: { value: 2.3 } };
  const coque = new THREE.MeshStandardMaterial({ metalness: 0.12, roughness: 0.62, side: THREE.DoubleSide });
  const verre = new THREE.MeshStandardMaterial({ color: 0x10202e, metalness: 0.9, roughness: 0.18, side: THREE.DoubleSide });
  coque.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = "uniform vec3 coin, cotes; varying vec3 vLieu, vSens;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vLieu = (position - coin) / cotes; vSens = normal;");
    s.fragmentShader = "uniform sampler2D dessus, cote, face; uniform float arrive, force; varying vec3 vLieu, vSens;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>" + TEINTE);
  };
  coque.customProgramCacheKey = () => "helm-couleurs";
  let px = 0, mort = false;
  const vide = () => { for (const f of FACES) if (u[f].value) { const im = u[f].value.image; u[f].value.dispose(); if (im && im.close) im.close(); u[f].value = null; } };
  return {
    coque, verre, get arrive() { return !!u.arrive.value; },
    // Vues à la bonne taille (la plus grande demandée est gardée) → vrai quand les couleurs viennent d'arriver
    async couleurs(taille) {
      if (taille <= px || mort) return false;
      px = taille;
      const l = await Promise.all(FACES.map((f) => toile(`${HELM}vues/${slug}.${f}.webp`, taille))).catch((e) => { px = 0; throw e; });
      if (mort || px !== taille) { l.forEach((t) => t.dispose()); return false; }
      vide(); FACES.forEach((f, i) => (u[f].value = l[i])); u.arrive.value = 1;
      return true;
    },
    libere() { mort = true; vide(); coque.dispose(); verre.dispose(); },
  };
}

// Adresse → { groupe : le modèle centré sur zéro, taille : ses trois côtés, peinture }. Toutes ses pièces prennent la matière donnée,
// ou, avec « couleurs » (le nom de sa fiche), sa vraie peinture et des vitres.
export async function charge(url, matiere, couleurs = "") {
  const groupe = new THREE.Group(), pieces = [];
  groupe.add((await lecteur.loadAsync(url)).scene);
  groupe.updateMatrixWorld(true);
  const boite = new THREE.Box3().setFromObject(groupe);
  groupe.traverse((o) => { if (o.isMesh) pieces.push(o); });
  const peint = couleurs ? peinture(couleurs, boite) : null;
  for (const o of pieces) {
    const vitre = /glass/i.test((o.material && o.material.name) || "");
    // Les vues se posent d'après la place dans le vaisseau : chaque pièce est ramenée au même repère
    if (peint) o.geometry.applyMatrix4(o.matrixWorld);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (m.map) m.map.dispose(); m.dispose(); }
    o.material = peint ? (vitre ? peint.verre : peint.coque) : matiere;
  }
  if (peint) { const plat = new THREE.Group(); for (const o of pieces) plat.add(new THREE.Mesh(o.geometry, o.material)); groupe.clear(); groupe.add(plat); }
  groupe.position.copy(boite.getCenter(new THREE.Vector3())).negate();
  return { groupe, taille: boite.getSize(new THREE.Vector3()), peinture: peint };
}
export function libere(m) { m.groupe.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); if (m.peinture) m.peinture.libere(); }
