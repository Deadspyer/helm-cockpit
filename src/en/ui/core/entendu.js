// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Un nom propre du jeu dans ce qu'Iris a entendu : un lieu de la carte, un vaisseau, une station, une marchandise. Whisper ne
// connaît pas ces mots : « démarre » pour Daymar, « horizon » pour Orison. Un nom n'est rendu que si toute la place où on
// l'attend s'explique par lui : « montre-moi Daymar », mais pas « montre-moi comment aller sur Daymar ».
import { plat, ecart } from "./util.js";

const H = () => window.helm;
// Ce qui s'écrit à la place, là où un nom est attendu
const FAUX = [
  [/\b(?:d ay?mar[est]?|dame are|daim ?ar[est]?)\b/g, "daymar"], [/\b(?:cel+ines?|cel+ans?|ces l[ae]n[st]*|c est lent|selans?)\b/g, "cellin"], [/\bh?[au]r?r?stone?s?\b/g, "hurston"], [/\b(?:h?aberd[iy]ne?|abordine)\b/g, "aberdeen"], [/\bou?all?ah?\b/g, "wala"], [/\bgr[ie]m+e? ?h?e(?:x|xe|xes|cs|cks)\b/g, "grim hex"], [/\b(?:l )?orne? ville\b|\blorn+e? ?ville\b/g, "lorville"], [/\b(?:au|o)r[ei](?:s|ss|z)on\b/g, "orison"],
  [/\b(?:de ?marr?(?:e|es|er|ez)|day ?mar+[es]?|dey ?mar+e?|demar+e?)\b/g, "daymar"], [/\b(?:h?ori[sz]ons?|orri[sz]on)\b/g, "orison"], [/\b(?:leurs? ville|lor+e? ville|lorvile?|l or ville)\b/g, "lorville"],
  [/\b(?:le[vfw]? ?skis?|les skis?)\b/g, "levski"], [/\bnix\b/g, "nyx"], [/\b(?:yell?ah?|yela|hiela|iela|i la)\b/g, "yela"], [/\b(?:area|aria|eria|aire|are a) ?(?:18|dix huit)\b/g, "area18"], [/\b(?:new|niou|nouveau) ?ba[bp]+(?:age|ich|edge|idge)\b/g, "new babbage"],
  [/\b(?:h?ever+[eu]st?|evrus|everest) ?(?:h?arb(?:ou?r|ore?))?\b/g, "everus harbor"], [/\bsera(?:ph|f)(?:in|ins|ine|im|ime)\b/g, "seraphim"], [/\b(?:ba[iy]?[jg]in+[iy]|beijini|bagini)\b/g, "baijini"], [/\b(?:port )?tr?e(?:ss?|z)l(?:er|eur|aire)\b/g, "port tressler"], [/\bmicro ?te(?:ch?|que|k)s?\b/g, "microtech"], [/\barc ?corpe?\b/g, "arccorp"],
  [/\bnomades?\b/g, "nomad"], [/\b(?:mau?ls?|mall|moule|molle|mol)\b/g, "mole"], [/\b(?:cut ?las+e?s?|coutelas)\b/g, "cutlass"], [/\b(?:[ck]at+er? ?pil+(?:ar|er|eur|air)s?|le cat)\b/g, "caterpillar"], [/\bgalaxies?\b/g, "galaxy"], [/\b(?:hules?|halls?|houles?|hulls)\b/g, "hull"], [/\bhercules?\b/g, "hercules"], [/\b(?:[ck]arr?a[ck]k?)\b/g, "carrack"], [/\biron ?cl[ae]+d+e?s?\b/g, "ironclad"], [/\bfree ?lan(?:cer|ceur|seur)s?\b/g, "freelancer"], [/\bcor?sairs?e?\b/g, "corsair"], [/\bstar ?far+er\b/g, "starfarer"],
  [/\bdechets\b/g, "waste"], [/\bouest\b/g, "waste"], [/\bcuivre\b/g, "copper"], [/\bfer\b/g, "iron"], [/\btitane\b/g, "titanium"], [/\baluminium\b/g, "aluminum"], [/\btungstene\b/g, "tungsten"], [/\bacier\b/g, "steel"], [/\bhydrogene\b/g, "hydrogen"], [/\bferraille\b/g, "scrap"], [/\bfournitures medicales\b/g, "medical supplies"],
];
const redresse = (t) => FAUX.reduce((s, [re, par]) => s.replace(re, par), t);
const VIDE = new Set("le la les l un une de du des d a au aux en sur mon ma mes ton ta station ville planete lune systeme gare vaisseau the an of to in on at my your city planet moon system ship".split(" "));
const VAGUE = /^(?:base|camp|mines?|mining|station|outpost|poste|point|port|harbor|gateway|cent(?:er|re)|hangar|bar|array|farms?|facility|depot|shelter|site)$/; // un mot commun ne désigne rien à lui seul
const court = (s) => s.replace(/ /g, "");
const presque = (a, b) => a === b || (a.length > 4 && b.length > 3 && a[0] === b[0] && ecart(a, b) <= (a.length > 7 ? 2 : 1));

// dit : la place du nom, mise à plat. liste : [{ n, … }], le plus important d'abord. Rend l'élément reconnu, ou null
export function nomDans(dit, liste) {
  let mieux = null, note = 0;
  for (const t of new Set([plat(dit), redresse(plat(dit))])) {
    const D = t.split(" ").filter(Boolean), c = court(D.filter((x, i) => i || !VIDE.has(x)).join(" ")); if (!c || D.length > 7) continue;
    for (const o of liste) {
      const n = o.m || (o.m = plat(o.n)), N = n.split(" "), nc = court(n); let bon = 0;
      if (c === nc || court(t) === nc) bon = 10;
      else if (c.length > 3 && nc.startsWith(c) && /\d$/.test(c) && !/^\d/.test(nc.slice(c.length))) bon = 5; // « area 18 », « hur l1 »
      else {
        const pris = new Set(); let lettres = 0, vrai = false, tout = true;
        for (const m of D) { const i = N.findIndex((x, k) => !pris.has(k) && presque(x, m)); if (i >= 0) { pris.add(i); lettres += N[i].length * (N[i] === m ? 1 : 0.8); if (!VIDE.has(m) && !VAGUE.test(m) && (m.length > 2 || /\d/.test(m))) vrai = true; } else if (!VIDE.has(m)) { tout = false; break; } }
        if (tout && vrai && lettres / nc.length >= 0.2) bon = lettres / 100; // à égalité, le premier de la liste
      }
      if (bon > note + 0.001) { note = bon; mieux = o; }
    }
  }
  return mieux;
}

// ------------------------------------------------------------------ à l'oreille
// « Des marques », « démarche » ou « dès mars » pour Daymar : ce qui sonne pareil, à une lettre près. Seulement quand la phrase
// n'a rien donné d'autre, et jamais pour une chose à toi (« où est mon… »)
const muettes = (m) => (m.length < 3 ? m : m.replace(/[stdxzp]+$/, "").replace(/(.{2,})e$/, "$1"));
const sonMot = (m) => muettes(m.replace(/c(?=[eiy])/g, "s").replace(/g(?=[eiy])/g, "j")).replace(/ph/g, "f").replace(/qu|ck|q/g, "k").replace(/sch|[cs]h/g, "q").replace(/c/g, "k").replace(/h/g, "")
  .replace(/eau|au/g, "o").replace(/ou|oo|w/g, "u").replace(/[ae][iy]|ee|oe/g, "e").replace(/y/g, "i").replace(/([aeiou])s(?=[aeiou])/g, "$1z");
export const son = (t) => t.split(" ").map((m) => (/\d/.test(m) ? m : sonMot(m))).join("").replace(/([a-z])\1+/g, "$1");
// Ce qui se confond à l'oreille coûte 1, deux sons différents 2. Dans un nom court, une lettre en trop passe, une qui manque non
const VOISINS = ["ei", "ou", "mn", "bp", "dt", "fv", "sz", "kg", "jq", "sq"], voisins = (a, b) => VOISINS.some((x) => x.includes(a) && x.includes(b));
function ecartSon(dit, n) {
  const manque = n.length > 8 ? 1 : 2; let av = Array.from({ length: n.length + 1 }, (_, j) => j * manque);
  for (let i = 1; i <= dit.length; i++) { const l = [i]; for (let j = 1; j <= n.length; j++) l[j] = Math.min(av[j] + 1, l[j - 1] + manque, av[j - 1] + (dit[i - 1] === n[j - 1] ? 0 : voisins(dit[i - 1], n[j - 1]) ? 1 : 2)); av = l; }
  return av[n.length];
}
const A_TOI = /^(?:mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leurs?|ce|cet|cette|ces)\b/, GENRE = /^(?:(?:la|le|l) )?(?:planete|lune|station|ville|systeme|gare)s? (?:de la |de |du |d )?(?=\S)/;
export function nomProche(dit, liste) {
  const t = plat(dit).replace(GENRE, ""); if (!t || A_TOI.test(t) || t.split(" ").length > 4) return null;
  const k = son(t), chiffres = k.replace(/\D/g, ""); if (k.length < 3) return null;
  let mieux = null, note = 9;
  for (const o of liste) {
    const n = o.s || (o.s = son(o.m || (o.m = plat(o.n)))); if (n === k) return o;
    if (n[0] !== k[0] || Math.min(n.length, k.length) < 5 || Math.abs(n.length - k.length) > 2 || n.replace(/\D/g, "") !== chiffres) continue;
    const e = ecartSon(k, n); if (e <= (n.length > 8 ? 2 : 1) && e < note) { note = e; mieux = o; }
  }
  return mieux;
}

// ------------------------------------------------------------------ les nombres
const UN = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
export const MOT_NOMBRE = `(?:\\d[\\d ]*|(?:(?:${Object.keys(UN).join("|")}|cent|cents|mille|et) ?)+)`;
// « cent vingt-huit », « quatre-vingt-dix », « 1 200 » → un nombre, ou 0
export function nombre(t) {
  const s = plat(t), c = s.replace(/ /g, ""); if (/^\d+$/.test(c)) return Number(c);
  let tout = 0, n = 0;
  for (const m of s.split(" ")) { if (m === "et") continue; if (m === "mille") { tout += (n || 1) * 1000; n = 0; } else if (/^cents?$/.test(m)) n = (n || 1) * 100; else if (UN[m] == null) return 0; else if (/^vingts?$/.test(m) && n % 10 === 4 && n % 100 < 10) n += 76; else n += UN[m]; }
  return tout + n;
}

// ------------------------------------------------------------------ les listes, lues une fois, peu après le démarrage
export const L = { carte: [], vaisseaux: [], lieux: [], choses: [] }; // carte : { n, k, p, lat, lon, sous }

export function ranger(d, reperes = []) {
  const A = (d.mesures && d.mesures.astres) || {}, l = [];
  for (const s of d.systemes || []) {
    for (const p of s.planetes) { l.push({ n: p.n, k: "astre", p: p.n, sous: `in the ${s.n} system` }); for (const m of p.lunes) l.push({ n: m.n, k: "astre", p: m.n, sous: /^Planète/.test((A[m.n] || {}).k || "") ? `near ${p.n}` : `a moon of ${p.n}` }); }
    for (const x of s.lagrange || []) { l.push({ n: x.n, k: "lieu", sous: x.st || "a Lagrange point" }, { n: `${x.p} L${x.no}`, k: "lieu", v: x.n, sous: x.st || "a Lagrange point" }); if (x.st) l.push({ n: x.st, k: "lieu", v: x.n, sous: "at " + x.n }); }
    for (const x of s.espace || []) l.push({ n: x.n, k: "lieu", sous: `in the ${s.n} system` });
    l.push({ n: s.n, k: "systeme", id: s.id, sous: "the system" });
  }
  L.carte = [...reperes.map((r) => ({ n: r.n, k: "repere", id: r.id, p: r.p, lat: r.lat, lon: r.lon, xyz: r.xyz || null, sous: r.xyz ? "your marker in space" : r.p ? `your marker on ${r.p}` : "your marker" })), ...l, ...(d.lieux || []).map((x) => ({ n: x.n, k: "lieu", p: x.p, lat: x.lat, lon: x.lon, o: x.o, sous: x.p ? (x.o ? `above ${x.p}` : `on ${x.p}`) : "" }))];
}
export async function lisCarte() { const h = H(); if (h.carte && h.carte.tout) ranger(await h.carte.tout(), await h.carte.reperes().catch(() => [])); }
// miens : [{ slug, n }], tes vaisseaux avec le nom que tu leur as donné. Ils passent devant les autres
export async function lisCargo(miens = []) {
  const h = H(), [m, p, c] = await Promise.all([h.hangar.modeles().catch(() => null), h.prix.places().catch(() => []), h.prix.noms(true).catch(() => [])]);
  if (m && m.ok) L.vaisseaux = [...miens, ...m.l.map((x) => ({ slug: x.slug, n: x.nom }))];
  L.lieux = (p || []).map((x) => ({ n: x.n })); L.choses = (c || []).map((x) => ({ n: typeof x === "string" ? x : x.n || x.nom })).filter((x) => x.n);
}
