// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Pour les essais en Node : charge la copie anglaise (src/en) à la place de src, comme src/main/langue.js le fait dans Helm.
//   node --import ./build/copie-en.mjs --no-warnings build/ordres.mjs --en
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
globalThis.HELM_EN = true;
const SRC = new URL("../src/", import.meta.url).href, EN = new URL("../src/en/", import.meta.url).href;
registerHooks({ load(url, contexte, suite) {
  const u = url.split("?")[0]; if (!u.startsWith(SRC) || u.startsWith(EN)) return suite(url, contexte);
  const x = EN + u.slice(SRC.length); if (!existsSync(fileURLToPath(x))) return suite(url, contexte);
  const r = suite(x, contexte); return { ...r, shortCircuit: true }; // le contenu anglais, à l'adresse du fichier français : les imports ne bougent pas
} });
