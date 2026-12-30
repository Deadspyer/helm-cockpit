// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Fabrique le wiki de Helm, une seule page sans rien à charger, en français (wiki/wiki.md → src/wiki) et en anglais
// (wiki/wiki-en.md → src/en/wiki). Les deux textes bougent ensemble (jumelles, dans pages.mjs). La partie Référence (fichiers,
// canaux, réglages, tables) et les chiffres sont lus dans le code : ils ne peuvent pas être périmés. Leurs phrases, écrites en
// français dans le code, ont leur anglais dans wiki/code-en.json : s'il en manque une, rien n'est fait, et wiki/a-traduire.json la donne.
// Ouvert par le bouton planète de Réglages › Mentions légales.
// Usage : npm run wiki   (package.ps1 le lance aussi avant chaque installeur). --valide : une seule des deux langues avait à changer
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { esc, slug, table, lire, gabarit, jumelles } from "./pages.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const version = JSON.parse(read("package.json")).version;

// ------------------------------------------------------------------ ce qui est lu dans le code
const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => {
  const p = `${d}/${e.name}`;
  return e.isDirectory() ? (/^(vendor|__pycache__|wiki|aide|en)$/.test(e.name) ? [] : walk(p)) : /\.([cm]?js|css|html|ps1|py|iss)$/.test(e.name) ? [p] : [];
});
// Commentaire en tête du fichier (sans la ligne de licence), rendu d'une traite
function header(text, css) {
  const out = [];
  let block = false;
  for (const l of text.split("\n").slice(0, 45)) {
    const t = l.trim();
    if (!block && !(css ? /^\/\*/ : /^(\/\/|#(?!include|ifndef|define|endif)|;|\/\*)/).test(t)) { if (out.length || (t && !/^"use strict"/.test(t))) break; continue; }
    if (t.startsWith("/*")) block = true;
    const x = t.replace(/^(\/\/+|#+|;+|\/\*+|\*+(?!\/))\s?/, "").replace(/\s*\*+\/$/, "").trim();
    if (t.endsWith("*/")) block = false;
    if (/^Helm (?:©|\(c\)) /.test(x)) continue;
    if (!x) { if (out.length) break; continue; }
    out.push(x);
  }
  return out.join(" ").replace(/\s+/g, " ").trim();
}
const NO_HEADER = { "src/ui/index.html": "La page de Helm : règle CSP, feuilles de style et point d'entrée app.js.", "src/ui/sim.html": "La page de la fenêtre du simulateur.", "src/ui/hud.html": "La page de la fenêtre par-dessus le jeu.", "src/ui/web/entree.html": "La page d'entrée d'une tablette : elle demande le code affiché sur le PC." };
const files = [...walk("src"), ...walk("mock"), ...walk("build"), ...walk("licence")].map((p) => {
  const t = read(p);
  return { p, dir: path.posix.dirname(p), lines: t.split("\n").length, what: NO_HEADER[p] || header(t, p.endsWith(".css")) };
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

const planet = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6"/><path d="M3.5 16.5c-1-2 3.5-5.5 9-7.5s9.5-2.5 8.7-.4"/></svg>';
// Les mots de la page, par langue. Les adresses (fichiers-…, reglages-…) restent les mêmes : un lien vaut dans les deux
const LANGUES = {
  fr: {
    texte: "wiki/wiki.md", sortie: "src/wiki", titre: "Wiki de Helm", cherche: "Rechercher dans le wiki", nombre: "fr-FR",
    dirs: { "src": "Racine", "src/main": "Processus principal", "src/main/services": "Services", "src/main/scripts": "Programmes d'appoint (PowerShell)", "src/main/voix": "Moteur de voix", "src/ui": "Page : la coque", "src/ui/core": "Page : outils communs", "src/ui/modules": "Page : écrans", "src/ui/data": "Page : textes et données", "src/ui/styles": "Page : styles", "src/ui/web": "Page : tablette", mock: "Faux jeu", build: "Construction et diagnostic", licence: "Licence" },
    genres: { demande: "Demande", envoi: "Envoi", annonce: "Annonce" }, chiffres: ["lignes de code, sans les bibliothèques", "fichiers dans src", "services", "canaux entre la page et Windows", "réglages", "tables dans la base"],
    compte: (v) => `Compté dans le code de la version ${v}, à la construction de ce wiki.`, fichiers: ["Fichier", "Lignes", "Rôle"], liens: ["Fichier", "Utilise", "Utilisé par"], canaux: ["Groupe", "Canaux"], reglages: ["Réglage", "Valeur de départ"], colonnes: ["Colonne", "Type", "Contenu"], rien: "rien", vide: "vide", aucune: "aucune", oui: "oui", non: "non",
  },
  en: {
    texte: "wiki/wiki-en.md", sortie: "src/en/wiki", titre: "Helm wiki", cherche: "Search the wiki", nombre: "en-US",
    dirs: { "src": "Root", "src/main": "Main process", "src/main/services": "Services", "src/main/scripts": "Helper programs (PowerShell)", "src/main/voix": "Voice engine", "src/ui": "Page: the shell", "src/ui/core": "Page: shared tools", "src/ui/modules": "Page: screens", "src/ui/data": "Page: texts and data", "src/ui/styles": "Page: styles", "src/ui/web": "Page: tablet", mock: "Fake game", build: "Building and diagnosis", licence: "Licence" },
    genres: { demande: "Request", envoi: "Send", annonce: "Notice" }, chiffres: ["lines of code, libraries not included", "files in src", "services", "channels between the page and Windows", "settings", "tables in the database"],
    compte: (v) => `Counted in the code of version ${v}, when this wiki was built.`, fichiers: ["File", "Lines", "Role"], liens: ["File", "Uses", "Used by"], canaux: ["Group", "Channels"], reglages: ["Setting", "Starting value"], colonnes: ["Column", "Type", "Content"], rien: "nothing", vide: "empty", aucune: "none", oui: "yes", non: "no",
  },
};
const code = files.filter((f) => f.p.startsWith("src/"));
const maj = (s) => s && s[0].toUpperCase() + s.slice(1);

// Les phrases du code, en anglais. Une phrase changée en français n'y est plus : elle est à traduire de nouveau
const CODE = path.join(ROOT, "wiki", "code-en.json"), RESTE = path.join(ROOT, "wiki", "a-traduire.json");
const DICO = fs.existsSync(CODE) ? JSON.parse(fs.readFileSync(CODE, "utf8")) : {};
const phrases = [...new Set([...files.map((f) => short(f.what)), ...tables.flatMap((t) => [maj(t.what), ...t.cols.map((c) => c[2])])].filter(Boolean))];
const manque = phrases.filter((s) => !DICO[s]);
fs.rmSync(RESTE, { force: true });
if (manque.length) { fs.writeFileSync(RESTE, JSON.stringify(Object.fromEntries(manque.map((s) => [s, ""])), null, 1) + "\n"); throw new Error(`wiki : ${manque.length} phrases du code sans anglais. Elles sont dans wiki/a-traduire.json : les traduire, puis les ranger dans wiki/code-en.json. La première : « ${manque[0]} »`); }
const net = JSON.stringify(Object.fromEntries(phrases.map((s) => [s, DICO[s]])), null, 1) + "\n";
if (fs.readFileSync(CODE, "utf8") !== net) fs.writeFileSync(CODE, net); // les phrases disparues du code s'en vont

let plan = null;
function fabrique(langue) {
  const M = LANGUES[langue], int = (n) => n.toLocaleString(M.nombre), dit = (s) => (langue === "en" ? DICO[s] || s : s), vide = (s) => `<span class="vide">${s}</span>`;
  const parDossier = (pre, f) => Object.entries(M.dirs).map(([d, name]) => { const x = f(d); return x ? `<h2 id="${pre}-${slug(d)}">${name}</h2><p class="path"><code>${d}</code></p>` + x : ""; }).join("\n");
  const AUTO = {
    chiffres: () => `<dl class="nums">${[code.reduce((a, f) => a + f.lines, 0), code.length, files.filter((f) => f.dir === "src/main/services").length, channels.length, flat(DEFAULTS).length, tables.length]
      .map((n, k) => `<div><dt>${M.chiffres[k]}</dt><dd>${int(n)}</dd></div>`).join("")}</dl><p class="note">${esc(M.compte(version))}</p>`,
    fichiers: () => parDossier("fichiers", (d) => { const l = files.filter((f) => f.dir === d); return l.length && table(M.fichiers, l.map((f) => [`<code>${esc(path.posix.basename(f.p))}</code>`, int(f.lines), esc(dit(short(f.what))) || "—"]), "files"); }),
    dependances: () => parDossier("dependances", (d) => {
      const l = [...uses.keys()].filter((p) => path.posix.dirname(p) === d), names = (a) => a.map((p) => `<code>${esc(path.posix.basename(p))}</code>`).join(" ") || vide(M.rien);
      return l.length && table(M.liens, l.map((p) => [names([p]), names(uses.get(p)), names([...uses].filter(([, u]) => u.includes(p)).map(([q]) => q))]), "deps");
    }),
    canaux: () => { const g = new Map(); for (const [c, k] of channels) { const p = c.split(":")[0]; if (!g.has(p)) g.set(p, []); g.get(p).push([c, k]); } return table(M.canaux, [...g].sort((a, b) => a[0].localeCompare(b[0])).map(([p, l]) => [`<code>${p}</code>`, Object.keys(M.genres).map((k) => { const x = l.filter((y) => y[1] === k); return x.length ? `<span class="ch"><i>${M.genres[k]}</i><span>${x.map((y) => `<code>${esc(y[0])}</code>`).join(" ")}</span></span>` : ""; }).join("")]), "chan"); },
    reglages: () => Object.entries(DEFAULTS).filter(([, v]) => v && typeof v === "object").map(([k, v]) => `<h2 id="reglages-${slug(k)}">${esc(k)}</h2>` + table(M.reglages, flat(v, k + ".").map(([p, x]) => [`<code>${esc(p)}</code>`, x === "" ? vide(M.vide) : x === null ? vide(M.aucune) : typeof x === "boolean" ? (x ? M.oui : M.non) : `<code>${esc(typeof x === "string" ? x : JSON.stringify(x))}</code>`]), "set")).join("\n"),
    tables: () => tables.map((t) => `<h2 id="tables-${slug(t.name)}">${esc(t.name)}</h2>${t.what ? `<p>${esc(dit(maj(t.what)))}</p>` : ""}` + table(M.colonnes, t.cols.map((c) => [`<code>${esc(c[0])}</code>`, esc(c[1]), esc(dit(c[2]))]), "cols")).join("\n"),
  };
  const lu = lire(read(M.texte), { nom: `wiki (${langue})`, blocs: AUTO, plan }), { pages, html } = lu;
  if (!plan) { plan = lu.plan; jumelles({ nom: "wiki", fr: read(LANGUES.fr.texte), en: read(LANGUES.en.texte), plan, fichier: path.join(ROOT, "wiki/jumelles.json") }); }
  const out = path.join(ROOT, M.sortie, "index.html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, gabarit({ pages, html, titre: M.titre, version, logo: planet, par: "wiki.mjs", cherche: M.cherche, langue }));
  console.log(`wiki (${langue}) : ${pages.length} pages, ${files.length} fichiers, ${channels.length} canaux, ${flat(DEFAULTS).length} réglages, ${tables.length} tables → ${path.relative(ROOT, out)}`);
}
for (const l of Object.keys(LANGUES)) fabrique(l);
