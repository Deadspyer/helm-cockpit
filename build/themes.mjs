// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Vérifie les thèmes : textes lisibles, couleur vive loin du vert, du jaune et du rouge d'état. node build/themes.mjs
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const UI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "ui");
const lire = (f) => fs.readFileSync(path.join(UI, f), "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
const { THEMES, variables } = new Function(`${lire("data/themes.js")}\nconst bus={},store={},S=(k,d)=>d,veh=()=>null,marqueDe=()=>"";\n${lire("core/theme.js")}\nreturn { THEMES, variables };`)();
const base = Object.fromEntries([...fs.readFileSync(path.join(UI, "styles/base.css"), "utf8").matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6}|\d+, \d+, \d+)\s*;/g)].map((m) => [m[1], m[2]]));
const rgb = (x) => (Array.isArray(x) ? x : x[0] === "#" ? [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)) : x.split(",").map(Number));
const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (c) => { const [r, g, b] = rgb(c).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const oklab = (c) => { const [r, g, b] = rgb(c).map(lin), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const ecart = (a, b) => Math.hypot(...oklab(a).map((x, i) => x - oklab(b)[i]));
let faux = 0;
for (const [id, t] of Object.entries(THEMES)) {
  const v = { ...base, ...variables(id) }, acc = t.acc || base["--acc-rgb"], pire = ["--ok", "--warn", "--bad"].map((e) => [e, ecart(acc, base[e])]).sort((a, b) => a[1] - b[1])[0];
  const c = { texte: contraste(v["--text"], v["--panel2"]), discret: contraste(v["--dim"], v["--panel2"]), pale: contraste(v["--mute"], v["--panel"]), vive: contraste(acc, v["--panel2"]), encre: contraste(acc, v["--acc-ink"]) };
  const pb = [c.texte < 12 && "texte", c.discret < 5.5 && "discret", c.pale < 3.4 && "pâle", c.vive < 6 && "vive", c.encre < 6 && "encre", pire[1] < 0.115 && "trop près de " + pire[0]].filter(Boolean);
  if (pb.length) faux++;
  console.log(`${id.padEnd(9)} texte ${c.texte.toFixed(1)}  discret ${c.discret.toFixed(1)}  pâle ${c.pale.toFixed(1)}  vive ${c.vive.toFixed(1)}  encre ${c.encre.toFixed(1)}  état le plus proche ${pire[0]} ${pire[1].toFixed(3)}${pb.length ? "  ← " + pb.join(", ") : ""}`);
}
console.log(faux ? `${faux} thème(s) à revoir` : `ok : ${Object.keys(THEMES).length} thèmes`); process.exitCode = faux ? 1 : 0;
