// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Français ou anglais. Le code est écrit en français ; src/en en porte la copie anglaise, fabriquée par build/langue.cjs.
// En anglais, chaque fichier demandé est remplacé par sa copie si elle existe, et tout le reste ne change pas.
// La langue tient dans un petit fichier des données de Helm (langue.txt), lu avant tout le reste : l'installeur la choisit,
// RÉGLAGES › Écran et démarrage la change, et Helm redémarre.
const fs = require("fs");
const path = require("path");
const Module = require("module");
const { fileURLToPath } = require("url");
const { app, protocol, net } = require("electron");

const SRC = path.join(__dirname, ".."), EN = path.join(SRC, "en"), LANGUES = ["fr", "en"];
const TYPES = { ".js": "text/javascript; charset=utf-8", ".html": "text/html; charset=utf-8" };
let code = "fr", mots = null;

const fichier = () => path.join(app.getPath("userData"), "langue.txt");
const lue = (f) => { try { const t = fs.readFileSync(f, "utf8").trim().toLowerCase(); return LANGUES.includes(t) ? t : null; } catch { return null; } };
function garde(l) {
  if (!LANGUES.includes(l)) return false;
  try { fs.mkdirSync(app.getPath("userData"), { recursive: true }); fs.writeFileSync(fichier(), l); return true; } catch (e) { console.warn("[helm] langue non gardée :", e.message); return false; }
}

// Le fichier à lire à la place de f : sa copie anglaise, ou lui-même
function copie(f) {
  if (code !== "en" || !f) return f;
  const r = path.relative(SRC, f); if (!r || r.startsWith("..") || path.isAbsolute(r)) return f;
  const g = path.join(EN, r); return fs.existsSync(g) ? g : f;
}
// Les données (lieux, minage, notifications…) arrivent en français, même mises à jour : les mots connus sont remplacés, rien d'autre
function donnees(o) {
  if (code !== "en") return o;
  if (!mots) { try { mots = JSON.parse(fs.readFileSync(path.join(EN, "donnees.json"), "utf8")); } catch { mots = {}; } }
  const passe = (x) => (typeof x === "string" ? (Object.hasOwn(mots, x) ? mots[x] : x) : Array.isArray(x) ? x.map(passe) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, passe(v)])) : x);
  return passe(o);
}

// « capitaine », gardé dans les réglages, suit la langue. Un nom à toi ne bouge pas
const APPELS = [["capitaine", "captain"], ["commandant", "commander"], ["pilote", "pilot"], ["mon cœur", "sweetheart"]];
const appel = (x) => { const p = APPELS.find((l) => l.includes(String(x || "").trim().toLowerCase())); return p ? p[code === "en" ? 1 : 0] : x; };

// À appeler une fois, avant de charger index.js et avant que Helm soit prêt
function installe({ choix = null } = {}) {
  // Choisie dans l'installeur : lue à chaque lancement tant que son fichier est là (index.js le lit puis l'efface)
  let ini = null;
  if (app.isPackaged) try { const m = fs.readFileSync(path.join(path.dirname(process.execPath), "helm-install.ini"), "utf8").match(/^\s*langue\s*=\s*(fr|en)\s*$/m); ini = m && m[1]; } catch {}
  if (ini) garde(ini);
  code = [choix, ini, lue(fichier()), "fr"].find((x) => LANGUES.includes(x));
  if (code !== "en") return code;
  const charge = Module._extensions[".js"];
  Module._extensions[".js"] = (m, f) => { const g = copie(f); return g === f ? charge(m, f) : m._compile(fs.readFileSync(g, "utf8"), f); };
  app.whenReady().then(() => protocol.handle("file", (req) => {
    let f = null; try { f = fileURLToPath(req.url.replace(/[?#].*$/, "")); } catch {}
    const g = f && copie(f);
    if (!g || g === f || !TYPES[path.extname(g)]) return net.fetch(req, { bypassCustomProtocolHandlers: true });
    return new Response(fs.readFileSync(g), { headers: { "Content-Type": TYPES[path.extname(g)], "Cache-Control": "no-store" } });
  }));
  return code;
}

module.exports = { installe, copie, donnees, garde, appel, LANGUES, get code() { return code; }, get EN() { return code === "en"; } };
