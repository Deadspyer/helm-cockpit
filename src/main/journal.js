// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Logs de Helm : un fichier lisible, dans son dossier à part (Réglages › Helm › Ouvrir les logs).
// Une ligne par événement : heure de ce PC, niveau (INFO, AVERT, ERREUR), partie de Helm entre crochets, message.
// Jamais dedans : tes secrets (effacés ici, au cas où un message en citerait un), tes phrases, ton nom d'utilisateur Windows.
// Rien n'est envoyé : ces fichiers restent sur ce PC.
const fs = require("fs");
const os = require("os");
const path = require("path");

const TAILLE = 1e6, GARDES = 4; // helm.log, puis helm.1.log (le plus récent) à helm.4.log
const NIVEAU = { info: "INFO  ", warn: "AVERT ", error: "ERREUR" };
const MAISON = os.homedir();

let fichier = "", secrets = () => [], derniere = "", fois = 0;

const deux = (n, l = 2) => String(n).padStart(l, "0");
function heure(d = new Date()) {
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())} ${deux(d.getHours())}:${deux(d.getMinutes())}:${deux(d.getSeconds())}.${deux(d.getMilliseconds(), 3)}`;
}
const ancien = (n) => fichier.replace(/\.log$/, `.${n}.log`);

// Fichier plein : il devient helm.1.log, les autres reculent d'un rang, le plus vieux part
function tourne() {
  let t = 0;
  try { t = fs.statSync(fichier).size; } catch { return; }
  if (t < TAILLE) return;
  try {
    fs.rmSync(ancien(GARDES), { force: true });
    for (let n = GARDES - 1; n >= 1; n--) if (fs.existsSync(ancien(n))) fs.renameSync(ancien(n), ancien(n + 1));
    fs.renameSync(fichier, ancien(1));
  } catch {}
}

const texte = (x) => {
  if (x instanceof Error) return x.stack || x.message;
  if (typeof x === "string") return x;
  try { return JSON.stringify(x); } catch { return String(x); }
};
function propre(l) {
  let s = l;
  for (const v of secrets()) if (v && String(v).length > 3) s = s.split(String(v)).join("•••");
  if (MAISON) s = s.split(MAISON).join("%USERPROFILE%").split(MAISON.replace(/\\/g, "/")).join("%USERPROFILE%").split(MAISON.replace(/\\/g, "\\\\")).join("%USERPROFILE%");
  // Lignes suivantes (détail d'une erreur) : en retrait, pour que chaque événement commence par son heure
  return s.trim().slice(0, 3000).replace(/\r?\n\s*/g, "\n                                 ");
}

function ajoute(niveau, a) {
  if (!fichier) return;
  const l = propre(a.map(texte).join(" "));
  if (!l || /^\(electron\).*deprecated/.test(l)) return; // remarques d'Electron à ses développeurs
  // La même ligne en boucle (jeu fermé, Discord absent) : comptée, pas recopiée
  if (niveau + l === derniere) { fois++; return; }
  const redite = fois ? `${heure()} ${NIVEAU.info} (ligne précédente répétée ${fois} fois)\n` : "";
  derniere = niveau + l; fois = 0;
  try { tourne(); fs.appendFileSync(fichier, `${redite}${heure()} ${NIVEAU[niveau]} ${l}\n`); } catch {}
}

// « base » : dossier de données de Helm. L'ancien helm.log (à la racine de ce dossier) rejoint les autres.
function ouvre(base) {
  const dir = path.join(base, "logs");
  try { fs.mkdirSync(dir, { recursive: true }); } catch {}
  fichier = path.join(dir, "helm.log");
  for (const [vieux, neuf] of [["helm.log", fichier], ["helm.log.1", ancien(1)]]) {
    const v = path.join(base, vieux);
    try { if (fs.existsSync(v)) { if (fs.existsSync(neuf)) fs.rmSync(v, { force: true }); else fs.renameSync(v, neuf); } } catch {}
  }
  // Tout ce que Helm écrit dans sa console va aussi dans le fichier
  for (const [k, niveau] of [["log", "info"], ["warn", "warn"], ["error", "error"]]) {
    const orig = console[k].bind(console);
    console[k] = (...a) => { orig(...a); ajoute(niveau, a); };
  }
  process.on("uncaughtException", (e) => console.error("[helm] exception :", e));
  process.on("unhandledRejection", (e) => console.error("[helm] promesse rejetée :", e));
}

// Valeurs à effacer de chaque ligne (demandées à chaque fois : elles changent dans Réglages)
const cache = (f) => { secrets = () => { try { return f(); } catch { return []; } }; };
// Repère d'un lancement, facile à retrouver dans le fichier
function titre(l) { derniere = ""; fois = 0; try { tourne(); fs.appendFileSync(fichier, `\n===== ${heure()} · ${propre(l)} =====\n`); } catch {} }

module.exports = { ouvre, cache, titre, fichier: () => fichier, dossier: () => path.dirname(fichier) };
