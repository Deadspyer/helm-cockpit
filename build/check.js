// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Vérifie la syntaxe de tout le code et l'empreinte CSP de l'import map, avant d'empaqueter.
// Usage : node build/check.js
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "helm-check-"));
let bad = 0, n = 0;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "vendor" && p !== path.join(ROOT, "src", "en")) walk(p, out); } // bibliothèques tierces telles quelles ; la copie anglaise est relue par langue.cjs
    else if (/\.(m?js)$/.test(e.name)) out.push(p);
  }
  return out;
}

function check(file) {
  // Les modules de l'interface sont des modules ES : on les vérifie sous l'extension .mjs
  const esm = file.includes(`${path.sep}ui${path.sep}`) && file.endsWith(".js");
  const target = esm ? path.join(tmp, `${n}-${path.basename(file, ".js")}.mjs`) : file;
  if (esm) fs.copyFileSync(file, target);
  n++;
  try { execFileSync(process.execPath, ["--check", target], { stdio: "pipe" }); }
  catch (e) { bad++; console.error(`✗ ${path.relative(ROOT, file)}\n${String(e.stderr || e.message).trim()}\n`); }
}

for (const f of [...walk(path.join(ROOT, "src")), ...walk(path.join(ROOT, "build")), ...walk(path.join(ROOT, "licence")), path.join(ROOT, "mock", "mock-server.js")]) check(f);

// L'import map est un script en ligne : son empreinte doit figurer dans la CSP
const html = fs.readFileSync(path.join(ROOT, "src", "ui", "index.html"), "utf8");
const map = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
if (!map || !csp) { bad++; console.error("✗ index.html : import map ou CSP introuvable"); }
else {
  const hash = `'sha256-${crypto.createHash("sha256").update(map[1]).digest("base64")}'`;
  if (!csp[1].includes(hash)) { bad++; console.error(`✗ index.html : empreinte CSP de l'import map à mettre à jour : ${hash}`); }
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} problème(s) sur ${n} fichiers` : `ok : ${n} fichiers, CSP à jour`);
process.exit(bad ? 1 : 0);
