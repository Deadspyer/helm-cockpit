// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Helm en anglais : le code reste écrit en français, et ce script en fabrique la copie anglaise (src/en) avec le dictionnaire langue/en.json.
//   node --expose-internals build/langue.cjs liste <dossier> [filtre]   les textes sans traduction, en paquets à traduire (filtre : regex sur le fichier)
//   node --expose-internals build/langue.cjs ajoute <paquet> <traductions>   range les réponses ({ "12": "text", "13": "=" }) dans le dictionnaire
//                                               « ? » : à faire à la main, reste sans traduction. « controle » vérifie sans ranger
//   node --expose-internals build/langue.cjs ecrit     fabrique src/en
//   node --expose-internals build/langue.cjs verifie   src/en à jour ? combien de textes encore en français ?
// Une traduction propre à un fichier : « fichier.js|texte », ou « dossier/fichier.js|texte ». Elle passe avant l'autre.
// Dans le dictionnaire, « = » veut dire : reste tel quel (nom du jeu, code). {0}, {1}… : les valeurs glissées dans le texte, dans l'ordre qu'on veut.
const fs = require("fs"), path = require("path");
let acorn; try { acorn = require("internal/deps/acorn/acorn/dist/acorn"); } catch { console.error("À lancer avec : node --expose-internals build/langue.cjs"); process.exit(2); }
const ROOT = path.join(__dirname, ".."), SRC = path.join(ROOT, "src"), EN = path.join(SRC, "en"), DICO = path.join(ROOT, "langue", "en.json");
const D = fs.existsSync(DICO) ? JSON.parse(fs.readFileSync(DICO, "utf8")) : {};
const slash = (p) => p.replaceAll("\\", "/");
let ICI = ""; const dico = (s) => { for (const k of [ICI + "|" + s, ICI.split("/")[1] + "|" + s, s]) if (Object.hasOwn(D, k)) return D[k]; return null; };
// Un texte sans traduction garde quand même une ponctuation anglaise : « 12 % » → 12%, « {0} : {1} » → {0}: {1}
const soigne = (s) => (/^[^\\^$]*$/.test(s) ? s.replace(/(\}|\d|^)[ \u00a0]%/g, "$1%").replace(/(\}|>|[\wÀ-ÿ"”)]|^)[ \u00a0]: /g, "$1: ").replace(/«[ \u00a0]?/g, "“").replace(/[ \u00a0]?»/g, "”").replace(/(\}|[\wÀ-ÿ])[ \u00a0]([?!])(?=$|[ <])/g, "$1$2") : s);

function fichiers(d = SRC, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name), r = slash(path.relative(SRC, p));
    if (e.isDirectory()) { if (!/^(en|aide|wiki)$/.test(r) && e.name !== "vendor") fichiers(p, out); } else if (/^main\/(langue|depart)\.js$|(?:iris|histoire)-anglais\.js$|main\/services\/(pronounce|souffle)\.js$|^ui\/data\/lettre\.js$/.test(r)) continue; else if (/\.(js|html)$/.test(e.name) || /^main\/donnees\/.*\.json$/.test(r)) out.push(r);
  }
  return out;
}

// Ce qu'on lit dans un bout de page : le texte, et les attributs qui s'affichent
const lu = (s) => s.replace(/<[^>]*>/g, (b) => " " + [...b.matchAll(/(?:title|placeholder|aria-label|alt|data-(?:dit|txt|label|nom))="([^"]*)"/g)].map((m) => m[1]).join(" ") + " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\{\d+\}/g, " ").trim();
function lisible(s) {
  if (/\(\?[:=!<]|\\[bwpds]/.test(s)) return false; // une regex : ce que tu dis à Iris passe par le français (core/iris-anglais.js)
  const t = lu(s); if (!/[a-zà-ÿ]{2}/i.test(t)) return false;
  if (/^[\w./:#@*-]+$/.test(t) && !/^[A-Z][a-z]{2,}$|^[A-Z]{3,}$/.test(t)) return false; // un identifiant, un chemin
  if (/^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/.test(t) || /^(rgba?|url|var|calc|translate|scale|rotate|M\d|inset:|precision highp|attribute vec)/.test(t)) return false;
  if (/[-.#[]/.test(t) && !/[.!?…]$/.test(t) && !/[À-ÿ’']/.test(t) && t.split(/[ ,>+~]+/).filter(Boolean).every((x) => /^[.#]?[a-z][\w-]*(?:[.:#[]\S*)?$/.test(x))) return false; // un sélecteur, des classes
  return /[À-ÿœŒ]/.test(t) || /[a-zà-ÿ’']{2,}[ ,.:]+[a-zà-ÿ’']{2,}/i.test(t) || /^[A-Z][a-z]{2,}\b/.test(t) || /^[A-Z]{3,}\b/.test(t);
}
const TECHNIQUE = new Set(["querySelector", "querySelectorAll", "$", "$$", "closest", "matches", "addEventListener", "removeEventListener", "getAttribute", "setProperty", "require", "createElement", "getElementById", "handle", "invoke", "call", "RegExp", "re", "getContext", "exec"]);
const nomAppel = (n) => (n.callee.type === "Identifier" ? n.callee.name : n.callee.type === "MemberExpression" && n.callee.property.type === "Identifier" ? n.callee.property.name : "");
// classList.add("on") : une classe. journal.add("Air respirable") : un texte
const classe = (n) => n.callee.type === "MemberExpression" && n.callee.object.type === "MemberExpression" && n.callee.object.property.name === "classList";
const estTechnique = (n) => TECHNIQUE.has(nomAppel(n)) || classe(n);
const cleDe = (n) => n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : "")).join("");

function lis(src, r) {
  let err = null;
  for (const sourceType of ["module", "script"]) { try { return acorn.parse(src, { ecmaVersion: "latest", sourceType, allowReturnOutsideFunction: true, allowHashBang: true, allowAwaitOutsideFunction: sourceType === "module" }); } catch (e) { err = e; } }
  throw new Error(r + " : " + err.message);
}
const enfants = (n) => Object.keys(n).filter((k) => !["type", "start", "end"].includes(k)).flatMap((k) => (Array.isArray(n[k]) ? n[k] : [n[k]]).filter((x) => x && typeof x.type === "string").map((x) => [x, k]));

// Les remplacements d'un morceau de code. vu(texte, nœud) est appelé pour chaque texte rencontré
const applique = (src, a, b, reps) => { let o = "", i = a; for (const x of reps.sort((p, q) => p.a - q.a)) { o += src.slice(i, x.a) + x.t; i = x.b; } return o + src.slice(i, b); };
const brut = (s) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
function visite(n, src, vu, parent = null, cle = "", clefs = []) {
  if (n.type === "ImportDeclaration" || n.type === "ImportExpression" || n.type === "ExportAllDeclaration" || n.type === "TaggedTemplateExpression") return [];
  const technique = parent && parent.type === "CallExpression" && cle === "arguments" && estTechnique(parent);
  // La virgule décimale : .replace(".", ",") ne change plus rien
  if (n.type === "CallExpression" && nomAppel(n) === "replace" && n.arguments.length === 2 && n.arguments[0].value === "." && n.arguments[1].value === ",") return [...visite(n.callee, src, vu, n, "callee", clefs), { a: n.arguments[1].start, b: n.arguments[1].end, t: '"."' }];
  if (n.type === "Literal") {
    if (typeof n.value !== "string" || (parent && parent.type === "ExpressionStatement") || (parent && parent.type === "ExportNamedDeclaration")) return [];
    // Une clé entre guillemets porte un texte : elle suit sa traduction, comme les valeurs avec lesquelles on la cherche
    if (parent && parent.type === "Property" && cle === "key" && !parent.computed) { const t = dico(n.value); if (t == null || t === "=" || t === n.value) return []; CLES.add(n.value); return [{ a: n.start, b: n.end, t: JSON.stringify(t) }]; }
    if (!technique) vu(n.value, n); const d = dico(n.value), t = d == null || d === "=" ? soigne(n.value) : d; return t === n.value || technique ? [] : [{ a: n.start, b: n.end, t: JSON.stringify(t) }];
  }
  if (n.type === "TemplateLiteral") {
    const k = cleDe(n); if (!technique) vu(k, n); const d = technique ? null : dico(k), p = technique ? k : soigne(k), t = d != null && d !== "=" ? d : p !== k ? p : null, dedans = n.expressions.map((e) => visite(e, src, vu, n, "expressions", clefs));
    if (t == null || t === "=") return dedans.flat();
    const bouts = t.split(/\{(\d+)\}/); return [{ a: n.start, b: n.end, t: "`" + bouts.map((x, i) => { if (!(i % 2)) return brut(x); const e = n.expressions[+x]; if (!e) throw new Error(`{${x}} de trop dans « ${t.slice(0, 80)} »`); return "${" + applique(src, e.start, e.end, [...dedans[+x]]) + "}"; }).join("") + "`" }];
  }
  if (n.type === "Property" && !n.computed && n.key.type === "Identifier") clefs.push(n.key.name);
  return enfants(n).flatMap(([x, k]) => visite(x, src, vu, n, k, clefs));
}

function traduis(r, vu = () => {}, clefs = []) {
  const src = fs.readFileSync(path.join(SRC, r), "utf8"); ICI = r.split("/").slice(-2).join("/");
  // Les données du jeu : leurs mots vont dans src/en/donnees.json, et langue.js les remplace à la lecture
  if (r.endsWith(".json")) { const passe = (x) => { if (typeof x === "string") { vu(x, { start: Math.max(0, src.indexOf(JSON.stringify(x))) }); if (D[x] && D[x] !== "=") MOTS[x] = D[x]; } else if (x && typeof x === "object") Object.values(x).forEach(passe); }; passe(JSON.parse(src)); return src; }
  if (r.endsWith(".html")) return src.replace('<html lang="fr">', '<html lang="en">').replace(/>([^<>{}]*[a-zà-ÿ][^<>{}]*)</gi, (m, t) => { const k = t.trim(); if (!k || !lisible(k)) return m; vu(k, { start: src.indexOf(t) }); return D[k] && D[k] !== "=" ? ">" + t.replace(k, () => D[k]) + "<" : m; });
  const a = lis(src, r); return applique(src, 0, src.length, visite(a, src, vu, null, "", clefs));
}

const MOTS = {}, CLES = new Set(), [quoi, A, B] = process.argv.slice(2), tous = fichiers();
if (quoi === "liste") {
  const re = new RegExp(B || "."), T = new Map(); let connus = 0;
  for (const r of tous.filter((x) => re.test(x))) {
    const src = fs.readFileSync(path.join(SRC, r), "utf8");
    traduis(r, (s, n) => { if (dico(s) != null) { connus++; return; } if (!lisible(s) || T.has(s)) return; const l = src.lastIndexOf("\n", n.start) + 1, f = src.indexOf("\n", n.start); T.set(s, { fr: s, f: `${r}:${src.slice(0, n.start).split("\n").length}`, x: src.slice(Math.max(l, n.start - 70), Math.min(f < 0 ? src.length : f, n.start + Math.min(s.length, 60) + 50)).trim() }); });
  }
  fs.mkdirSync(A, { recursive: true }); const l = [...T.values()], TAILLE = 420; let k = 0;
  for (let i = 0; i < l.length; i += TAILLE) fs.writeFileSync(path.join(A, `paquet-${String(++k).padStart(2, "0")}.json`), "[\n" + l.slice(i, i + TAILLE).map((x, j) => JSON.stringify({ i: j, ...x })).join(",\n") + "\n]\n");
  console.log(`${l.length} textes à traduire, ${l.reduce((n, x) => n + (lu(x.fr).match(/[a-zà-ÿœ]{2,}/gi) || []).length, 0)} mots, ${k} paquets ; ${connus} déjà traduits`);
} else if (quoi === "ajoute" || quoi === "controle") {
  const p = JSON.parse(fs.readFileSync(A, "utf8")), t = JSON.parse(fs.readFileSync(B, "utf8")), soucis = []; let main = 0;
  for (const { i, fr } of p) {
    const en = t[i]; if (en == null || en === "") { soucis.push(`${i} : manque`); continue; } if (en === "?") { main++; continue; }
    if (en !== "=") { const a = [...new Set(fr.match(/\{\d+\}/g) || [])].sort().join(), b = [...new Set(en.match(/\{\d+\}/g) || [])].sort().join(); if (a !== b) { soucis.push(`${i} : ${a || "rien"} devient ${b || "rien"}`); continue; } const ba = (fr.match(/<[^>]*>/g) || []).length, bb = (en.match(/<[^>]*>/g) || []).length; if (ba !== bb) { soucis.push(`${i} : ${ba} balises deviennent ${bb}`); continue; } }
    D[fr] = en;
  }
  if (quoi === "ajoute") fs.mkdirSync(path.dirname(DICO), { recursive: true }), fs.writeFileSync(DICO, "{\n" + Object.entries(D).map(([k, v]) => JSON.stringify(k) + ": " + JSON.stringify(v)).join(",\n") + "\n}\n");
  console.log(`${p.length - soucis.length - main} bons, ${main} à faire à la main, ${soucis.length} à revoir`); for (const s of soucis) console.log("  " + s);
} else if (quoi === "ecrit" || quoi === "verifie") {
  let restent = 0, ecrits = 0, vieux = 0; const clefs = new Map(), garde = new Set();
  for (const r of tous) {
    const c = [], src = fs.readFileSync(path.join(SRC, r), "utf8"), t = traduis(r, (s) => { if (dico(s) == null && lisible(s)) restent++; }, c), f = path.join(EN, r);
    ICI = r.split("/").slice(-2).join("/"); for (const k of c) if (dico(k) && dico(k) !== "=" && dico(k) !== k) clefs.set(k, (clefs.get(k) || new Set()).add(r));
    if (t === src) continue; garde.add(r);
    if (quoi === "verifie") { if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== t) vieux++; continue; }
    if (r.endsWith(".js")) lis(t, "en/" + r); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); ecrits++;
  }
  // Des mots lus par un autre programme : traduits, ils le cassent (« English » était devenu « Français » : plus de voix naturelle en anglais)
  const INTACTS = [["main/services/qwenvoice.js", 'HELM_LANGUE: EN ? "English" : "French"']];
  for (const [r, x] of INTACTS) if (!traduis(r, () => {}, []).includes(x)) { console.error(`${r} : « ${x} » doit rester tel quel dans la copie anglaise`); process.exit(1); }
  // Trois fichiers sans copie anglaise : leurs mots sont remplacés à la sortie (langue.donnees)
  for (const f of ["src/main/vendor/cargo-db.mjs", "mock/mock-server.js", "src/main/voix/voix.json"]) for (const [, x] of fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/"((?:[^"\\\n]|\\.)+)"/g)) { const v = D[path.basename(f) + "|" + x] ?? (Object.hasOwn(D, x) ? D[x] : null); if (v != null && v !== "=") MOTS[x] = v; }
  const m = JSON.stringify(MOTS, null, 1) + "\n", fm = path.join(EN, "donnees.json"); garde.add("donnees.json");
  if (quoi === "ecrit") { fs.mkdirSync(EN, { recursive: true }); fs.writeFileSync(fm, m); } else if (!fs.existsSync(fm) || fs.readFileSync(fm, "utf8") !== m) vieux++;
  if (quoi === "ecrit" && fs.existsSync(EN)) for (const e of fs.readdirSync(EN, { recursive: true, withFileTypes: true })) { const f = path.join(e.parentPath, e.name), r = slash(path.relative(EN, f)); if (e.isFile() && !garde.has(r) && !/^(aide|wiki)\//.test(r)) fs.unlinkSync(f); } // l'aide et le wiki : build/aide.mjs et build/wiki.mjs les font
  console.log(quoi === "ecrit" ? `src/en : ${ecrits} fichiers, ${restent} textes encore en français` : `src/en : ${garde.size} fichiers, ${vieux} pas à jour, ${restent} textes encore en français`);
  if (quoi === "ecrit" && clefs.size) console.log("clés d'objet qui portent un texte traduit, à regarder :", [...clefs].map(([k, v]) => `${k} (${[...v].slice(0, 3).join(", ")})`).join(" · "));
  if (quoi === "ecrit" && CLES.size) console.log("clés traduites :", [...CLES].join(" · "));
  if (vieux) process.exit(1);
} else if (quoi === "petits") {
  // Les textes courts que « liste » laisse de côté : un mot français (vu dans les textes traduits, jamais dans leur version anglaise), un mot entouré d'espaces
  const re = new RegExp(A || "^(main|ui/(app|tel|web|modules|core))"), T = new Map(), decoupe = (s) => s.toLowerCase().match(/[a-zà-ÿœ]{2,}/g) || [], FR = new Set(), ANG = new Set();
  for (const [k, v] of Object.entries(D)) if (v !== "=" && v !== k) { for (const m of decoupe(lu(k))) FR.add(m); for (const m of decoupe(lu(v))) ANG.add(m); }
  for (const r of tous.filter((x) => re.test(x) && !/\.json$/.test(x))) { const src = fs.readFileSync(path.join(SRC, r), "utf8"); traduis(r, (s, n) => {
    const t = lu(s); if (dico(s) != null || lisible(s) || s.length > 90 || /[\\^$]|\(\?/.test(s)) return; const m = decoupe(t); if (!m.length || !(/[À-ÿ]/.test(t) || m.some((x) => FR.has(x) && !ANG.has(x)))) return;
    const l = src.lastIndexOf("\n", n.start) + 1, ou = path.basename(r) + ":" + src.slice(0, n.start).split("\n").length; if (!T.has(s)) T.set(s, { ou: [], x: src.slice(Math.max(l, n.start - 45), n.end + 25).split("\n")[0].trim() }); T.get(s).ou.push(ou); }); }
  for (const [s, { ou, x }] of T) console.log(JSON.stringify(s) + "  " + ou.slice(0, 6).join(" ") + (ou.length > 6 ? " …" + ou.length : "") + (B ? "  ‹" + x + "›" : ""));
} else if (quoi === "caches") {
  // Les mots français restés dans un bout de page ou dans un texte en capitales, que « liste » n'a pas vus
  const T = new Map(), decoupe = (s) => s.toLowerCase().match(/[a-zà-ÿœ]{2,}/g) || [], FR = new Set(), ANG = new Set();
  for (const [k, v] of Object.entries(D)) if (v !== "=" && v !== k) { for (const m of decoupe(lu(k))) FR.add(m); for (const m of decoupe(lu(v))) ANG.add(m); }
  for (const r of tous.filter((x) => !/\.json$/.test(x))) { const src = fs.readFileSync(path.join(SRC, r), "utf8"); traduis(r, (s, n) => {
    if (dico(s) != null || lisible(s) || /\(\?[:=!<]|\\[bwpds]/.test(s) || !(/</.test(s) || /[A-ZÀ-Ý]{3}/.test(s) || / /.test(s.trim()))) return; const t = lu(s), m = decoupe(t).filter((x) => /[à-ÿ]/.test(x) || (FR.has(x) && !ANG.has(x))); if (!m.length || T.has(s)) return;
    T.set(s, path.basename(r) + ":" + src.slice(0, n.start).split("\n").length + " [" + [...new Set(m)].join(",") + "]"); }); }
  for (const [s, o] of T) console.log(o + "  " + JSON.stringify(s)); console.log(T.size);
} else if (quoi === "risques") {
  // Les mots seuls, en minuscules, qui sont traduits : l'un d'eux sert peut-être d'identifiant dans le code
  const T = new Map(); for (const r of tous.filter((x) => /\.js$/.test(x))) { const src = fs.readFileSync(path.join(SRC, r), "utf8"); traduis(r, (s, n) => { const d = dico(s); if (d == null || d === "=" || d === s || !/^[a-zà-ÿ]+$/.test(s)) return; const l = src.lastIndexOf("\n", n.start) + 1; if (!T.has(s)) T.set(s, []); T.get(s).push(ICI + ":" + src.slice(0, n.start).split("\n").length + " ‹" + src.slice(Math.max(l, n.start - 34), n.end + 16).split("\n")[0].trim() + "›"); }); }
  for (const [s, l] of T) console.log(s + " → " + l.length + " : " + l.slice(0, 7).join("  "));
} else { console.error("liste, petits, ajoute, ecrit ou verifie"); process.exit(2); }
