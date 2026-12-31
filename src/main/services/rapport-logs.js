// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les logs de Helm dans le rapport de diagnostic (rapport.js) : les erreurs et les avertissements d'abord, comptés, puis les dernières lignes.
// Seulement les logs de Helm (journal.js), jamais ceux du jeu. Le rapport se donne à quelqu'un, alors on trie une seconde fois :
//  · Une ligne ordinaire n'y est que si elle parle du fonctionnement de Helm (SUJETS). Ni ce que tu dis à Iris, ni où tu es, ni tes contrats,
//    tes achats, tes appareils ou les épisodes de la radio.
//  · Dans ce qui reste, ton nom d'utilisateur, celui du PC, tes dossiers, ton pseudo, les adresses et les codes sont remplacés.
const fs = require("fs");
const os = require("os");
const path = require("path");

const LIGNES = 300, SOUCIS = 40, LU = 1.5e6; // lignes gardées, soucis différents, octets relus au plus
const DEBUT = /^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)\.\d{3} (INFO|AVERT|ERREUR|ERROR) +(.*)$/, LANCE = /^===== (.*) =====$/;
const SUJETS = /^\[(helm|écran|page|ajour|apps|clips|externe|discord|voix|ia|stt|perf|lecture|carte|donnees|wiki|version|phrases|rapport|télémétrie|démarrage|settings|patch|hud|tête haute)\b/;
const JAMAIS = /^\[(ocr|capture|position|mort|autoland|bord|suite|inventaire|parcours|stock|fret|histoire|radio|iris|simulateur|page tablette)\b/; // même en cas de souci
const ETAT_JEU = /^\[jeu\] (connecté|pas connecté|coupé|refusé|mise à jour)/, ECOUTE = /^\[iris\] (écoute permanente|Whisper)/, APPAREIL = /^\[tablette\] (appareil|à l'écoute)/;
const echappe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// noms : ce que Helm sait de toi (ton pseudo, le nom de tes appareils)
function nettoie(noms = []) {
  const qui = [...new Set([os.userInfo().username, os.hostname(), ...noms].map((x) => String(x || "").trim()).filter((x) => x.length > 2))].sort((a, b) => b.length - a.length);
  const re = qui.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${qui.map(echappe).join("|")})(?![\\p{L}\\p{N}])`, "giu") : null;
  return (l) => {
    let s = l.replace(/«[^»]*»/g, "« … »").replace(/(["'])(?:(?!\1).)*\1(?= is not valid JSON)/g, "…")
      .replace(/file:\/\/\/[^\s)"']*\//gi, "").replace(/(?:[A-Za-z]:|%USERPROFILE%|\\\\[\w.$-]+)[\\/](?:[^\r\n"'«»<>|?*:]*[\\/])?/g, "")
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "(adresse)").replace(/(?<!Helm )\b(?!127\.0\.0\.1\b|0\.)\d{1,3}(?:\.\d{1,3}){3}\b/g, "(adresse)")
      .replace(/([?&](?:code|token|key|state|secret)=)[^\s&]+/gi, "$1•••").replace(/\b(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{28,}\b/gi, "•••");
    if (re) s = s.replace(re, "•••");
    return s;
  };
}
// → { lignes : [texte], soucis : [{ n, niveau, dernier, texte }] } ; dossier : celui des logs
function releve(dossier, noms) {
  let t = "";
  for (const f of ["helm.1.log", "helm.log"]) try { t += fs.readFileSync(path.join(dossier, f), "utf8") + "\n"; } catch {}
  const propre = nettoie(noms), lignes = [], soucis = new Map();
  let garde = false;
  for (const l of t.slice(-LU).split(/\r?\n/)) {
    const a = LANCE.exec(l), m = DEBUT.exec(l);
    if (a) { garde = false; lignes.push("", propre(a[1])); continue; }
    if (!m) { if (garde && l.trim()) lignes.push("    " + propre(l.trim())); continue; } // la suite d'une erreur
    const [, quand, niveau, brut] = m, dit = brut.replace(/^\[page\] (?=\[)/, ""), mal = niveau !== "INFO"; // ce qu'écrit la page porte aussi son sujet
    garde = ETAT_JEU.test(dit) || (mal && ECOUTE.test(dit)) || (!JAMAIS.test(dit) && !APPAREIL.test(dit) && !/^\[jeu\]/.test(dit) && (mal || SUJETS.test(dit)));
    if (!garde) continue;
    const x = propre(dit); lignes.push(`${quand} ${niveau.padEnd(6)} ${x}`);
    if (!mal) continue;
    const cle = niveau + x.replace(/\d+/g, "0"), s = soucis.get(cle) || { n: 0, niveau, texte: x };
    s.n++; s.dernier = quand; s.texte = x; soucis.set(cle, s);
  }
  return { lignes: lignes.slice(-LIGNES), soucis: [...soucis.values()].sort((a, b) => (a.niveau === b.niveau ? 0 : /^ERR/.test(a.niveau) ? -1 : 1) || (a.dernier < b.dernier ? 1 : -1)).slice(0, SOUCIS) };
}
module.exports = { releve, nettoie };
