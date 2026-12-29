// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Position de la tête d'après les trois LED du clip : POSIT pour points coplanaires (Oberkampf, DeMenthon, Davis),
// la méthode du PointTracker d'OpenTrack. Calcul pur, sans caméra ni réglage (essais : build/tete.mjs).
//
// Trois points dans un même plan donnent toujours deux réponses, en miroir : la bonne, et une où la tête tournerait le
// dos à la caméra. Les LED ne se voient que de face : c'est ce qui tranche. Avant, Helm gardait celle qui ressemblait à
// l'image d'avant : un seul reflet pris pour une LED, et il restait du mauvais côté, lacet à l'envers.
export function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
export function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
export function norm(a) { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); }
export function scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
export function tr(A) { return [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]]; }
export function mul33(A, B) { return A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])); }
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function mul22(P, v) { return [P[0][0] * v[0] + P[0][1] * v[1], P[1][0] * v[0] + P[1][1] * v[1]]; }
function rows(I, J) { return [I, J, cross(I, J)]; }
// || Id − A·Bᵀ || (norme de Frobenius)
function dev(A, B) { const M = mul33(A, tr(B)); let s = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const v = (i === j ? 1 : 0) - M[i][j]; s += v * v; } return Math.sqrt(s); }

// Modèle du clip (mm) comme OpenTrack : LED du milieu à l'origine, haute et basse en arrière
export function modele({ ty = 40, tz = 30, by = 70, bz = 80 } = {}) {
  const M01 = [0, ty, -tz], M02 = [0, -by, -bz];
  const u = norm(cross(M01, M02));
  const s11 = dot(M01, M01), s12 = dot(M01, M02), s22 = dot(M02, M02), k = 1 / (s11 * s22 - s12 * s12);
  return { M01, M02, u, P: [[s22 * k, -s12 * k], [-s12 * k, s11 * k]] };
}

const FACE = 0.05; // sous cet écart, la tête est presque de profil : là seulement, l'image d'avant départage
// order : les trois points (milieu, haut, bas) ; f : focale ; avant : { R, Z } de l'image précédente, ou null
export function posit(model, order, f, avant) {
  const Rexp = (avant && avant.R) || [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  let k = Rexp[2].slice();
  let Z0 = avant && avant.Z > 1e-4 ? avant.Z : 1000;
  let old1 = 0, old2 = 0, R = null;
  for (let it = 1; it < 100; it++) {
    const e1 = dot(k, model.M01) / Z0, e2 = dot(k, model.M02) / Z0;
    const I0M = [order[1][0] * (1 + e1) - order[0][0], order[2][0] * (1 + e2) - order[0][0]];
    const J0M = [order[1][1] * (1 + e1) - order[0][1], order[2][1] * (1 + e2) - order[0][1]];
    const Ic = mul22(model.P, I0M), Jc = mul22(model.P, J0M);
    const I0 = add(scale(model.M01, Ic[0]), scale(model.M02, Ic[1]));
    const J0 = add(scale(model.M01, Jc[0]), scale(model.M02, Jc[1]));
    const II = dot(I0, I0), IJ = dot(I0, J0), JJ = dot(J0, J0);
    let rho, theta;
    if (JJ === II) { rho = Math.sqrt(Math.abs(2 * IJ)); theta = IJ < 0 ? Math.PI / 4 : -Math.PI / 4; }
    else {
      rho = Math.sqrt(Math.sqrt((JJ - II) * (JJ - II) + 4 * IJ * IJ));
      theta = Math.atan(-2 * IJ / (JJ - II));
      if (JJ - II < 0) theta += Math.PI;
      theta *= 0.5;
    }
    const c = rho * Math.cos(theta), s = rho * Math.sin(theta);
    const I1 = add(I0, scale(model.u, c)), I2 = add(I0, scale(model.u, -c));
    const J1 = add(J0, scale(model.u, s)), J2 = add(J0, scale(model.u, -s));
    const nI = Math.hypot(...I1);
    if (!(nI > 0)) return null;
    const nc = 1 / nI;
    const R1 = rows(scale(I1, nc), scale(J1, nc)), R2 = rows(scale(I2, nc), scale(J2, nc));
    Z0 = nc * f;
    const face = R1[0][0] - R2[0][0];
    R = Math.abs(face) > FACE ? (face > 0 ? R1 : R2) : dev(Rexp, R1) < dev(Rexp, R2) ? R1 : R2;
    k = R[2];
    if (Math.abs(e1 - old1) + Math.abs(e2 - old2) < 1e-4) break;
    old1 = e1; old2 = e2;
  }
  if (!R || !Number.isFinite(Z0)) return null;
  return { R, Z: Z0, t: [order[0][0] * Z0 / f, order[0][1] * Z0 / f, Z0] };
}
