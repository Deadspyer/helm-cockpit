// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'API du Star Citizen Wiki : son adresse, si elle répond, et ce qu'on fait quand elle ne répond pas. Le wiki sert toujours en premier ;
// en panne, FleetYards prend le relais là où il sait faire (services/secours.js). L'état est revu au plus toutes les dix minutes.
const { json } = require("./outils");

const API = process.env.HELM_WIKI_ESSAI || "https://api.star-citizen.wiki/api/"; // l'autre adresse ne sert qu'aux essais
const DIX = 10 * 60e3;
let vu = { at: 0, ok: true, version: "", depuis: 0 }, job = null;

// → { ok, version : celle du jeu que le wiki connaît, depuis : début de la panne }
async function etat(force = false) {
  if (!force && Date.now() - vu.at < DIX) return vu;
  return (job = job || json(API + "game-versions", { delai: 8000 }).then((r) => {
    const l = r.data || [], v = (/(\d+(?:\.\d+)+)/.exec(String((l.find((x) => x.is_default) || l[0] || {}).code || "")) || [])[1] || "";
    if (!v) throw new Error("version can't be read");
    return { at: Date.now(), ok: true, version: v, depuis: 0 };
  }).catch((e) => ({ at: Date.now(), ok: false, version: vu.version, depuis: vu.depuis || Date.now(), erreur: e.message })).then((x) => { if (x.ok !== vu.ok) console.log(x.ok ? "[wiki] it answers" : `[wiki] not answering (${x.erreur}): FleetYards takes over`); vu = x; job = null; return x; }));
}
// Le dernier état connu, sans rien demander
const enPanne = () => !vu.ok;
// Une liste prise chez FleetYards pendant une panne (d.fy) se redemande au wiki quand il est revenu, pas plus d'une fois toutes les six heures
const aReprendre = async (d) => !!(d && d.fy) && Date.now() - d.at > 6 * 3600e3 && (await etat()).ok;

// Le wiki d'abord. En panne, ou s'il ne connaît pas ce qu'on cherche : le secours. Si les deux échouent, l'erreur du wiki
async function ouSecours(wiki, secours) {
  let erreur = null;
  if ((await etat()).ok) try { return await wiki(); } catch (e) { erreur = e; }
  try { return await secours(); } catch (e) { console.warn("[secours]", e.message); throw erreur || new Error("neither the wiki nor FleetYards is answering"); }
}

module.exports = { API, etat, enPanne, aReprendre, ouSecours };
