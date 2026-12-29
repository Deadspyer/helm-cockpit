// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fabrique le wiki de Helm (src/wiki/index.html, une seule page sans rien à charger) à partir de wiki/wiki.md.
// La partie Référence (fichiers, canaux, réglages, tables) et les chiffres sont lus dans le code : ils ne
// peuvent pas être périmés. Ouvert par le bouton planète de Réglages › Mentions légales.
// Usage : npm run wiki   (package.ps1 le lance aussi avant chaque installeur)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { esc, slug, table, lire, gabarit } from "./pages.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const int = (n) => n.toLocaleString("fr-FR");
const version = JSON.parse(read("package.json")).version;

// ------------------------------------------------------------------ ce qui est lu dans le code
const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => {
  const p = `${d}/${e.name}`;
  return e.isDirectory() ? (/^(vendor|__pycache__|wiki|aide)$/.test(e.name) ? [] : walk(p)) : /\.(m?js|css|html|ps1|py|iss)$/.test(e.name) ? [p] : [];
});
// Commentaire en tête du fichier (sans la ligne de licence), rendu d'une traite
function header(text) {
  const out = [];
  let block = false;
  for (const l of text.split("\n").slice(0, 45)) {
    const t = l.trim();
    if (!block && !/^(\/\/|#(?!include|ifndef|define|endif)|;|\/\*)/.test(t)) { if (out.length || (t && !/^"use strict"/.test(t))) break; continue; }
    if (t.startsWith("/*")) block = true;
    const x = t.replace(/^(\/\/+|#+|;+|\/\*+|\*+(?!\/))\s?/, "").replace(/\s*\*+\/$/, "").trim();
    if (t.endsWith("*/")) block = false;
    if (/^Helm © /.test(x)) continue;
    if (!x) { if (out.length) break; continue; }
    out.push(x);
  }
  return out.join(" ").replace(/\s+/g, " ").trim();
}
const NO_HEADER = { "src/ui/index.html": "La page de Helm : règle CSP, feuilles de style et point d'entrée app.js.", "src/ui/sim.html": "La page de la fenêtre du simulateur.", "src/ui/hud.html": "La page de la fenêtre par-dessus le jeu.", "src/ui/web/entree.html": "La page d'entrée d'une tablette : elle demande le code affiché sur le PC." };
const files = [...walk("src"), ...walk("mock"), ...walk("build"), ...walk("licence")].map((p) => {
  const t = read(p);
  return { p, dir: path.posix.dirname(p), lines: t.split("\n").length, what: NO_HEADER[p] || header(t) };
});
// Rôle : les premières phrases du commentaire suffisent
const short = (s) => { let o = ""; for (const x of s.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý«])/)) { if (o && (o + x).length > 230) break; o += (o ? " " : "") + x; } return o; };
// Qui utilise qui : import, import() et require vers un autre fichier de src
const uses = new Map(files.filter((f) => f.p.startsWith("src/") && f.p.endsWith("js")).map((f) => {
  const l = [...read(f.p).matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\(\s*)"(\.[^"]+)"/g)].map((m) => path.posix.join(f.dir, m[1])).map((p) => (/\.\w+$/.test(p) ? p : p + ".js"));
  return [f.p, [...new Set(l)].filter((p) => p !== f.p && files.some((g) => g.p === p))];
}));
const index = read("src/main/index.js");
const channels = [
  ...[...index.matchAll(/^\s*handle\("([^"]+)"/gm)].map((m) => [m[1], "demande"]),
  ...[...index.matchAll(/ipcMain\.on\("([^"]+)"/g)].map((m) => [m[1], "envoi"]),
  ...[...new Set([...index.matchAll(/\b(?:send|versPage)\("([^"]+)"/g)].map((m) => m[1]))].map((c) => [c, "annonce"]),
];
const db = read("src/main/services/helmdb.js");
const roles = Object.fromEntries([...db.split("const fs")[0].replace(/\n\/\/ {6,}/g, " ").matchAll(/^\/\/\s{2,}([a-z_ /]+?)\s*:\s*(.+)$/gm)].flatMap((m) => m[1].split("/").map((n) => [n.trim(), m[2].trim()])));
const tables = [...db.matchAll(/CREATE TABLE IF NOT EXISTS (\w+) \(\n([\s\S]*?)\n\);/g)].map((m) => ({
  name: m[1], what: roles[m[1]] || "",
  cols: m[2].split("\n").map((l) => { const c = l.match(/^\s*(\w+)\s+([A-Z]+)[^-]*?(?:,)?\s*(?:--\s*(.*))?$/) || l.match(/^\s*(\w+)\s+([A-Z]+).*?(?:--\s*(.*))?$/); return c ? [c[1], c[2], c[3] || (/PRIMARY KEY/.test(l) ? "Identifiant" : "")] : null; }).filter(Boolean),
}));
const defSrc = read("src/main/settings.js").match(/const DEFAULTS = (\{[\s\S]*?\n\});/);
if (!defSrc || !tables.length || !channels.length) throw new Error("wiki : réglages, tables ou canaux introuvables dans le code");
const DEFAULTS = vm.runInNewContext("(" + defSrc[1] + ")");
const flat = (o, pre = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length ? flat(v, pre + k + ".") : [[pre + k, v]]));

const DIRS = { "src": "Racine", "src/main": "Processus principal", "src/main/services": "Services", "src/main/scripts": "Programmes d'appoint (PowerShell)", "src/main/voix": "Moteur de voix", "src/ui": "Page : la coque", "src/ui/core": "Page : outils communs", "src/ui/modules": "Page : écrans", "src/ui/data": "Page : textes et données", "src/ui/styles": "Page : styles", "src/ui/web": "Page : tablette", mock: "Faux jeu", build: "Construction et diagnostic", licence: "Licence" };
const KIND = { demande: "Demande", envoi: "Envoi", annonce: "Annonce" };
const code = files.filter((f) => f.p.startsWith("src/"));
const AUTO = {
  chiffres: () => `<dl class="nums">${[
    [int(code.reduce((a, f) => a + f.lines, 0)), "lignes de code, sans les bibliothèques"], [int(code.length), "fichiers dans src"],
    [int(files.filter((f) => f.dir === "src/main/services").length), "services"], [int(channels.length), "canaux entre la page et Windows"],
    [int(flat(DEFAULTS).length), "réglages"], [int(tables.length), "tables dans la base"],
  ].map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join("")}</dl><p class="note">Compté dans le code de la version ${esc(version)}, à la construction de ce wiki.</p>`,
  fichiers: () => Object.entries(DIRS).map(([d, name]) => { const l = files.filter((f) => f.dir === d); return l.length ? `<h2 id="fichiers-${slug(d)}">${name}</h2><p class="path"><code>${d}</code></p>` + table(["Fichier", "Lignes", "Rôle"], l.map((f) => [`<code>${esc(path.posix.basename(f.p))}</code>`, int(f.lines), esc(short(f.what)) || "—"]), "files") : ""; }).join("\n"),
  dependances: () => Object.entries(DIRS).map(([d, name]) => {
    const l = [...uses.keys()].filter((p) => path.posix.dirname(p) === d), names = (a) => a.map((p) => `<code>${esc(path.posix.basename(p))}</code>`).join(" ") || '<span class="vide">rien</span>';
    return l.length ? `<h2 id="dependances-${slug(d)}">${name}</h2><p class="path"><code>${d}</code></p>` + table(["Fichier", "Utilise", "Utilisé par"], l.map((p) => [names([p]), names(uses.get(p)), names([...uses].filter(([, u]) => u.includes(p)).map(([q]) => q))]), "deps") : "";
  }).join("\n"),
  canaux: () => { const g = new Map(); for (const [c, k] of channels) { const p = c.split(":")[0]; if (!g.has(p)) g.set(p, []); g.get(p).push([c, k]); } return table(["Groupe", "Canaux"], [...g].sort((a, b) => a[0].localeCompare(b[0])).map(([p, l]) => [`<code>${p}</code>`, Object.keys(KIND).map((k) => { const x = l.filter((y) => y[1] === k); return x.length ? `<span class="ch"><i>${KIND[k]}</i><span>${x.map((y) => `<code>${esc(y[0])}</code>`).join(" ")}</span></span>` : ""; }).join("")]), "chan"); },
  reglages: () => Object.entries(DEFAULTS).filter(([, v]) => v && typeof v === "object").map(([k, v]) => `<h2 id="reglages-${slug(k)}">${esc(k)}</h2>` + table(["Réglage", "Valeur de départ"], flat(v, k + ".").map(([p, x]) => [`<code>${esc(p)}</code>`, x === "" ? '<span class="vide">vide</span>' : x === null ? '<span class="vide">aucune</span>' : typeof x === "boolean" ? (x ? "oui" : "non") : `<code>${esc(typeof x === "string" ? x : JSON.stringify(x))}</code>`]), "set")).join("\n"),
  tables: () => tables.map((t) => `<h2 id="tables-${slug(t.name)}">${esc(t.name)}</h2>${t.what ? `<p>${esc(t.what[0].toUpperCase() + t.what.slice(1))}</p>` : ""}` + table(["Colonne", "Type", "Contenu"], t.cols.map((c) => [`<code>${esc(c[0])}</code>`, esc(c[1]), esc(c[2])]), "cols")).join("\n"),
};


const planet = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6"/><path d="M3.5 16.5c-1-2 3.5-5.5 9-7.5s9.5-2.5 8.7-.4"/></svg>';
const { pages, html } = lire(read("wiki/wiki.md"), { nom: "wiki", blocs: AUTO });
const out = path.join(ROOT, "src", "wiki", "index.html");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, gabarit({ pages, html, titre: "Wiki de Helm", version, logo: planet, par: "wiki.mjs", cherche: "Rechercher dans le wiki" }));
console.log(`wiki : ${pages.length} pages, ${files.length} fichiers, ${channels.length} canaux, ${flat(DEFAULTS).length} réglages, ${tables.length} tables → ${path.relative(ROOT, out)}`);
