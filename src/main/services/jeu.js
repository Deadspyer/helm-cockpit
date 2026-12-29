// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Où est Star Citizen sur ce PC, et ses fichiers utiles (profil de touches, journal). Lecture seule : rien n'y est écrit.
// Ordre : le jeu d'où vient le profil de touches choisi dans TOUCHES, sinon Program Files, sinon les autres disques.
const fs = require("fs");
const path = require("path");

const CANAUX = ["LIVE", "PTU", "EPTU", "TECH-PREVIEW", "HOTFIX"];
const JEU = path.join("Roberts Space Industries", "StarCitizen"); // dossier que crée le lanceur RSI
const PF = path.join(process.env.ProgramFiles || "C:\\Program Files", JEU);
let ailleurs = ""; // trouvé sur un autre disque (cherche)

// Le jeu est là : un profil de touches copié dans un dossier « LIVE » de sauvegarde ne suffit pas
const contient = (rac, c) => ["Bin64", "Data.p4k", "Game.log"].some((f) => fs.existsSync(path.join(rac, c, f)));
const estLe = (rac) => CANAUX.some((c) => contient(rac, c));
// Dossier du jeu et canal d'où vient un réglage de TOUCHES (« …\StarCitizen\PTU\user\… »), ou null
function depuis(chemin) {
  const p = String(chemin || "").split(/[\\/]/);
  for (let i = p.length - 1; i > 0; i--) {
    const rac = p.slice(0, i).join(path.sep) + path.sep, c = p[i].toUpperCase();
    if (CANAUX.includes(c) && estLe(rac)) return { rac, canal: c };
  }
  return null;
}

function racine(settings) {
  const d = depuis(settings.get("binds.file")) || depuis(settings.get("binds.dir"));
  return d ? d.rac : ailleurs && !estLe(PF) ? ailleurs : PF;
}
// Canal choisi dans TOUCHES
function canal(settings) { const c = settings.get("binds.channel"); return CANAUX.includes(c) ? c : "LIVE"; }
const canaux = (settings) => { const r = racine(settings); return CANAUX.filter((c) => fs.existsSync(path.join(r, c))); };
const dossier = (settings, ...suite) => path.join(racine(settings), canal(settings), ...suite);

const profil = (settings) => dossier(settings, "user", "client", "0", "Profiles", "default", "actionmaps.xml");
// Dossier où le jeu range les profils exportés (Options › Commandes › Enregistrer le profil)
const exportes = (settings) => dossier(settings, "user", "client", "0", "controls", "mappings");
// Le journal suit le canal du profil de touches importé, sinon le canal choisi
function journal(settings) {
  const d = depuis(settings.get("binds.file"));
  return d ? path.join(d.rac, d.canal, "Game.log") : dossier(settings, "Game.log");
}

// Réglages de télémétrie du jeu, tels que le jeu les a rangés dans le profil du joueur : { active, passphrase }, un par canal.
// Le canal en cours d'abord : c'est celui dont le journal vient d'être écrit. Lu à chaque connexion, jamais gardé ni noté ailleurs.
const NOMS = { active: "GameTelemetryEnabled", passphrase: "GameTelemetryPassphrase" };
const ENTITES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const clair = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|lt|gt|quot|apos));/gi, (_, d, h, n) => (n ? ENTITES[n.toLowerCase()] : String.fromCodePoint(d ? Number(d) : parseInt(h, 16))));
function telemetrie(settings) {
  const r = racine(settings), date = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
  return CANAUX.map((c) => {
    let t = "";
    try { t = fs.readFileSync(path.join(r, c, "user", "client", "0", "Profiles", "default", "attributes.xml"), "utf8"); } catch { return null; }
    const lit = (nom) => { const m = new RegExp(`<Attr\\s+name="${nom}"\\s+value="([^"]*)"`, "i").exec(t); return m ? clair(m[1]).trim() : null; };
    const p = lit(NOMS.passphrase) || "", a = lit(NOMS.active);
    // Ce que le jeu accepte : 128 caractères au plus, imprimables
    return { canal: c, active: a == null ? null : a !== "0", passphrase: /^[\x20-\x7e]{1,128}$/.test(p) ? p : "", vu: date(path.join(r, c, "Game.log")) };
  }).filter(Boolean).sort((a, b) => b.vu - a.vu);
}

// Le champ de vision du jeu (réglages graphiques) : quand il change, ses panneaux changent de place à l'écran. null si on ne sait pas
function champ(settings) {
  try { const m = /<Attr\s+name="FOV"\s+value="([\d.]+)"/i.exec(fs.readFileSync(path.join(racine(settings), canal(settings), "user", "client", "0", "Profiles", "default", "attributes.xml"), "utf8")); return m ? Number(m[1]) : null; } catch { return null; }
}

// Une fois, au démarrage, et seulement si le jeu n'est ni dans les réglages ni dans Program Files : les autres disques,
// un par un et sans bloquer Helm (un disque réseau absent met longtemps à répondre). Vrai si le jeu vient d'être trouvé.
async function cherche(settings, disques = "CDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((l) => l + ":\\")) {
  if (ailleurs || estLe(racine(settings))) return false;
  for (const d of disques) {
    if (!await fs.promises.access(d).then(() => true, () => false)) continue;
    for (const s of ["", "Program Files", "Games", "Jeux"]) {
      const r = path.join(d, s, JEU);
      if (await fs.promises.access(r).then(() => true, () => false) && estLe(r)) { ailleurs = r; return true; }
    }
  }
  return false;
}

module.exports = { CANAUX, racine, canal, canaux, profil, exportes, journal, telemetrie, champ, cherche };
