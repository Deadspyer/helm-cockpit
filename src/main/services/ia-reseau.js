// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'IA sur une autre machine de la maison : l'adresse donnée par le joueur, vérifiée avant chaque liaison (brain.js s'en sert).
// Seulement une adresse du réseau local. Un nom est d'abord traduit en adresse, et c'est cette adresse qui sert : un nom qui mène
// à Internet est refusé, donc rien de ce que dit le joueur ne sort de chez lui.
const dns = require("dns").promises;
const net = require("net");

const PORT = 11434; // celui d'Ollama, quand le joueur n'en donne pas

// Les plages réservées aux réseaux privés, et ce PC lui-même (LM Studio à côté de Helm, par exemple)
function privee(ip) {
  if (net.isIP(ip) !== 4) return false;
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254);
}

// « 192.168.1.20 », « pc-salon:1234 », « http://192.168.1.20:11434/ » → { nom, port }, ou null
function lit(texte) {
  const m = String(texte || "").trim().match(/^(?:http:\/\/)?([a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?)(?::(\d{1,5}))?(?:\/(?:v1\/?)?)?$/i);
  const port = m && m[2] ? Number(m[2]) : PORT;
  return m && port >= 1 && port <= 65535 ? { nom: m[1].toLowerCase(), port } : null;
}

// L'adresse à appeler, « http://192.168.1.20:11434 ». Lève une erreur qui dit au joueur ce qui ne va pas
async function trouve(texte) {
  const a = lit(texte);
  if (!a) throw new Error(String(texte || "").trim() ? "adresse illisible" : "adresse à donner");
  let ip = a.nom;
  if (net.isIP(ip) !== 4) {
    try { ip = (await dns.lookup(a.nom, { family: 4 })).address; } catch { throw new Error("machine introuvable sur le réseau"); }
  }
  if (!privee(ip)) throw new Error("cette adresse n'est pas sur ton réseau local");
  return `http://${ip}:${a.port}`;
}

module.exports = { privee, lit, trouve, PORT };
