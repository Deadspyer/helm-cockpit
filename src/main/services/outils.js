// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Outils partagés des services : lecture ligne à ligne d'un programme, commande Windows, requête web, archive.
const fs = require("fs");
const path = require("path");
const http = require("http");
const https = require("https");
const { execFile } = require("child_process");

// Le nom que Helm donne aux sites où il prend ses données : le programme et sa version, rien sur le joueur
const UA = `Helm/${require("../../../package.json").version} (unofficial Star Citizen fan project)`;

// Sortie d'un programme (ou réponse web) lue ligne à ligne. Décodage continu : un accent coupé entre deux paquets reste entier.
function lignes(flux, f) {
  let reste = "";
  flux.setEncoding("utf8");
  flux.on("data", (d) => {
    reste += d;
    for (let i; (i = reste.indexOf("\n")) >= 0;) {
      const l = reste.slice(0, i).trim();
      reste = reste.slice(i + 1);
      if (l) { try { f(l); } catch (e) { console.warn("[ligne]", e.message); } }
    }
  });
}
// Pareil quand chaque ligne est un objet JSON (une ligne illisible est ignorée)
const lignesJson = (flux, f) => lignes(flux, (l) => { let o; try { o = JSON.parse(l); } catch { return; } f(o); });

// Commande Windows brève et sans fenêtre. Ne lève jamais d'erreur : elle est dans « err »
const commande = (exe, args, { delai = 8000, ...opts } = {}) => new Promise((ok) => execFile(exe, args, { windowsHide: true, timeout: delai, maxBuffer: 8 << 20, ...opts },
  (err, out, errOut) => ok({ err, out: String(out || ""), errOut: String(errOut || "") })));

// Requête web ou vers un serveur local. Rend { status, headers, texte } quel que soit le code de réponse ; lève une erreur si la
// connexion échoue, dépasse le délai ou se coupe en pleine réponse. « signal » : de quoi l'arrêter avant la fin (AbortController). « sauts » : nombre de redirections suivies (jamais de https vers http).
function requete(cible, { methode = "GET", entetes = {}, corps = null, delai = 15000, sauts = 0, max = 0, parLigne = null, signal = null } = {}) {
  return new Promise((ok, ko) => {
    const u = cible instanceof URL ? cible : new URL(cible), sur = u.protocol === "https:";
    const h = { "User-Agent": UA, ...entetes };
    if (corps != null) h["Content-Length"] = Buffer.byteLength(corps);
    const r = (sur ? https : http).request(u, { method: methode, headers: h }, (res) => {
      const status = res.statusCode, vers = [301, 302, 303, 307, 308].includes(status) && sauts > 0 && res.headers.location;
      if (vers) {
        res.resume();
        const v = new URL(vers, u);
        if (sur && v.protocol !== "https:") return ko(new Error("redirection non sécurisée"));
        return ok(requete(v, { methode, entetes, corps, delai, sauts: sauts - 1, max, parLigne, signal }));
      }
      let texte = "";
      res.on("error", ko);
      if (parLigne && status === 200) lignes(res, parLigne);
      else { res.setEncoding("utf8"); res.on("data", (c) => { texte += c; if (max && texte.length > max) r.destroy(new Error("réponse trop longue")); }); }
      res.on("end", () => ok({ status, headers: res.headers, texte }));
    });
    r.setTimeout(delai, () => r.destroy(new Error("délai dépassé")));
    r.on("error", ko);
    if (signal) { const arret = () => r.destroy(new Error("arrêté")); if (signal.aborted) arret(); else { signal.addEventListener("abort", arret, { once: true }); r.on("close", () => signal.removeEventListener("abort", arret)); } }
    r.end(corps == null ? undefined : corps);
  });
}
// Lecture d'un JSON en ligne : l'objet, ou une erreur « HTTP n »
async function json(url, { delai = 30000, sauts = 4, entetes = {} } = {}) {
  const r = await requete(url, { delai, sauts, entetes: { Accept: "application/json", ...entetes } });
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  return JSON.parse(r.texte);
}

// Archive déballée à côté, contrôlée, puis mise à sa place d'un coup : une coupure ne laisse jamais une installation à moitié faite.
// « temoin(dossier) » : vrai si ce qui doit s'y trouver y est.
async function deballe(zip, dossier, temoin, delai = 600e3) {
  const tmp = dossier + ".tmp";
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  const r = await commande("tar", ["-xf", zip, "-C", tmp], { delai });
  if (r.err || !temoin(tmp)) { fs.rmSync(tmp, { recursive: true, force: true }); throw r.err || new Error("archive incomplète : " + path.basename(zip)); }
  fs.rmSync(dossier, { recursive: true, force: true });
  fs.renameSync(tmp, dossier);
}

module.exports = { UA, lignes, lignesJson, commande, requete, json, deballe };
