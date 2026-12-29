// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Contrôle du suivi de tête par clip (core/posit.js), avec des LED simulées : une tête qui tourne, un peu de bruit, et
// de temps en temps un reflet pris pour une LED. Après un reflet, la position doit redevenir juste tout de suite.
//   node build/tete.mjs [autre posit.js]
import { pathToFileURL } from "node:url";
const { posit, modele } = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : "../src/ui/core/posit.js");
const D = Math.PI / 180, W = 640, H = 480, F = 0.5 / Math.tan(((2 * Math.atan(Math.tan((56 * D) / 2) * (W / Math.hypot(W, H))))) / 2);
const M = modele();
let g = 12345; const alea = () => ((g = (g * 1103515245 + 12345) % 2147483648) / 2147483648) - 0.5;
const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const tourne = (y, p, r) => { const [a, b, c] = [y * D, p * D, r * D]; return mul(mul([[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]], [[1, 0, 0], [0, Math.cos(b), -Math.sin(b)], [0, Math.sin(b), Math.cos(b)]]), [[Math.cos(c), -Math.sin(c), 0], [Math.sin(c), Math.cos(c), 0], [0, 0, 1]]); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Les trois LED vues par la caméra, à 60 cm
const voit = (R, t, bruit) => [[0, 0, 0], M.M01, M.M02].map((m) => { const z = t[2] + dot(R[2], m); return [(F * (dot(R[0], m) + t[0])) / z + (alea() * bruit) / W, (F * (dot(R[1], m) + t[1])) / z + (alea() * bruit) / W]; });
const range = (p) => { const s = p.slice().sort((a, b) => a[1] - b[1]); return [s[1], s[2], s[0]]; };
const ecart = (A, B) => Math.acos(Math.max(-1, Math.min(1, (A[0][0] * B[0][0] + A[0][1] * B[0][1] + A[0][2] * B[0][2] + dot(A[1], B[1]) + dot(A[2], B[2]) - 1) / 2))) / D;
let n = 0, faux = 0, pire = 0, apres = 0, colle = 0;
for (const reflet of [0, 1]) {
  let avant = null, mal = 0;
  for (let i = 0; i < 6000; i++) {
    const y = 42 * Math.sin(i / 47), p = 22 * Math.sin(i / 71), r = 12 * Math.sin(i / 97), R = tourne(y, p, r), t = [40 * Math.sin(i / 130), 25 * Math.sin(i / 90), 600 + 60 * Math.sin(i / 200)];
    const pts = voit(R, t, 0.4), triche = reflet && i % 200 < 3;
    if (triche) pts[i % 3] = [alea(), alea() * 0.75]; // une lampe ou un reflet, n'importe où, à la place d'une LED
    const X = posit(M, range(pts), F, avant); if (X) avant = { R: X.R, Z: X.Z };
    if (triche) continue;
    n++; const e = X ? ecart(X.R, R) : 180;
    if (e > 8) { faux++; mal++; if (reflet) apres++; colle = Math.max(colle, mal); } else { mal = 0; pire = Math.max(pire, e); }
  }
}
console.log(faux ? `${faux} image(s) fausse(s) sur ${n}, dont ${apres} après un reflet ; jusqu'à ${colle} de suite` : `Suivi de tête : ${n} images simulées, toutes justes (écart au pire ${pire.toFixed(1)}°)`);
process.exitCode = faux ? 1 : 0;
