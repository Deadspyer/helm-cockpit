// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// LOGISTIQUE › ROUTES : acheter une ressource à un endroit, la revendre plus cher à un autre. Tout se calcule sur ce PC, avec les
// prix d'UEX que services/prix.js garde déjà : ni ta position, ni ton solde, ni ton vaisseau ne partent.
const { RES, plat } = require("./prix");

const JOUR = 86400, AGE = 30;     // un prix de plus de trente jours ne sert pas à choisir une route
// Les durées sont des estimations, en secondes : approcher, se poser et repartir d'une station, d'un avant-poste ou d'une ville ; le comptoir
// et l'ascenseur ; chaque caisse au rayon tracteur, un quart d'heure au plus ; un petit saut autour d'une planète ; changer de système
const POSE = [150, 240, 330], COMPTOIR = 60, CAISSE = 10, CHARGE = 900, PRES = 75, CALE = 30, TUNNEL = 120;
const MOTEUR = { v: 240, s: 7 };  // Mm/s et secondes : un moteur de taille moyenne, quand celui du vaisseau n'est pas connu
const ASSEZ = 8, MAX = 40;        // autour de toi : on s'éloigne tant qu'il n'y a pas huit ressources ; quarante lignes au plus
const serre = (s) => plat(s).replace(/ /g, "");

// o : { scu : la place, qt : son moteur quantique { v, s }, tri : "gain" ou par minute, boucle : l'aller et le retour comptent ensemble, budget (null : sans limite), pres : autour de toi, depuis : un lieu choisi, systeme ("" : tous), illegal }
// ici : tes lieux, du système à la station, comme le jeu les donne
// → { ok, at, depuis, systemes, routes : [{ zone, q, a, v, scu, mise, gain, min, gm, la, at, caisse, limite, autres, retour, boucle }] }
// retour : ce qui se rapporte de là-bas, ou null. boucle : { gain, min, parMin, vide }, l'aller et le retour ensemble ; vide : les minutes d'un retour sans rien.
// zone, autour de toi : 0 là où tu es, 1 même planète, 2 plus loin. a et v : { lieu, boutique, systeme, prix, scu }.
function routes(prix, o = {}, ici = []) {
  if (!prix.charge()) return { ok: false, msg: "prices unavailable, UEX isn't responding" };
  const L = prix.d.lieux, soute = Math.floor(Number(o.scu) || 0), budget = o.budget == null ? Infinity : Math.max(0, Number(o.budget) || 0), vieux = Date.now() / 1000 - AGE * JOUR;
  const choisi = o.depuis && Object.values(L).find((t) => serre(t.l) === serre(o.depuis)), la = prix.ou(choisi ? [choisi.s, choisi.p, choisi.l].filter(Boolean) : ici), moi = la && (la.k ? Object.values(L).find((t) => serre(t.l) === la.k.split("|")[1]) : null), lune = !la ? "" : moi ? (moi.a.slice(moi.f).length > 1 ? serre(moi.a[moi.f]) : "") : serre(la.lieu);
  const N = new Map(), noeud = (id) => { if (!N.has(id)) { const t = L[id]; N.set(id, t && t.s ? { k: serre(t.s) + "|" + serre(t.l || t.b), lieu: t.l || t.b, boutique: serre(t.b) === serre(t.l) ? "" : t.b, systeme: t.s, or: t.or, c: t.c || 0, g: t.g || 0, lune: t.a.slice(t.f).length > 1 ? serre(t.a[t.f]) : "" } : null); } return N.get(id); };

  // Tous les trajets qui rapportent, avec ce que la soute, le stock et la demande laissent passer (max), puis le budget (scu).
  // dep : ceux qui partent d'un endroit, même trop chers au départ : au retour, l'aller est déjà vendu
  const tous = [], systemes = new Set(), dep = new Map(), chez = (n) => n.or || n.k;
  for (const x of prix.d.objets) {
    if (x.c !== RES || (x.x && !o.illegal)) continue;
    const V = (x.v || []).filter(([, , at, etat]) => at > vieux && etat !== 7); // 7 : comptoir plein, il n'achète plus
    for (const [ia, pa, ta, ea, sa] of x.o) {
      const a = noeud(ia); if (!a || ta <= vieux || ea === 1) continue; // 1 : plus rien à vendre
      systemes.add(a.systeme);
      const peut = Math.min(soute, sa > 0 ? sa : Infinity); if (peut < 1) continue;
      for (const [iv, pv, tv, , sv] of V) {
        const v = noeud(iv); if (!v || v.k === a.k || pv <= pa) continue;
        const max = Math.floor(Math.min(peut, sv > 0 ? sv : Infinity)); if (max < 1) continue;
        const scu = Math.min(max, Math.floor(budget / pa)), r = { q: x.n, a, v, pa, pv, sa: sa || 0, sv: sv || 0, max, scu, gain: (pv - pa) * scu, at: Math.min(ta, tv) }, k = a.k + ">" + chez(v);
        if (scu >= 1) tous.push(r); if (!dep.has(k)) dep.set(k, []); dep.get(k).push(r);
      }
    }
  }

  let l = tous; const loin = new Map(), dela = (r) => { if (!loin.has(r.a.k)) loin.set(r.a.k, !la ? null : la.or && r.a.or === la.or && r.a.k !== la.k && r.a.lune && r.a.lune === lune ? 0.5 : prix.gm(la, r.a)); return loin.get(r.a.k); }, gm = (r) => (r.gm == null ? (r.gm = prix.gm(r.a, r.v)) : r.gm);
  const qt = o.qt && o.qt.v > 0 ? o.qt : MOTEUR, vol = (g, saut) => (!g ? 0 : g <= 1 ? PRES : (g * 1000) / qt.v + (qt.s || 0) + CALE + (saut ? TUNNEL : 0)), caisse = (r) => Math.min(...[r.a.c, r.v.c].filter(Boolean), 32);
  // D'où tu es jusqu'à la vente, chargement compris. GLOBAL : à partir de l'achat
  const duree = (r) => { if (r.t == null) { const g = o.pres && la && la.or ? dela(r) : null; r.t = (g === 0 ? 0 : (g ? vol(g, la.systeme !== r.a.systeme) : 0) + POSE[r.a.g]) + route(r); } return r.t; };
  const route = (r, scu = r.scu) => vol(gm(r), r.a.systeme !== r.v.systeme) + POSE[r.v.g] + 2 * (COMPTOIR + Math.min(CHARGE, Math.ceil(scu / caisse(r)) * CAISSE));
  // L'aller, puis le meilleur retour vers le départ ou sa planète, payé avec la vente. Revenir sans rien prend du temps aussi
  const juge = (gain, s) => (o.tri === "gain" ? gain : gain / s);
  const boucle = (r) => {
    if (r.b) return r.b;
    const t = duree(r), seul = { y: null, gain: r.gain, t: t + vol(gm(r), r.a.systeme !== r.v.systeme) + POSE[r.a.g] }; let m = null;
    for (const y of dep.get(r.v.k + ">" + chez(r.a)) || []) { if (y.q === r.q) continue; const scu = Math.min(y.max, Math.floor((budget + r.gain) / y.pa)); if (scu < 1) continue; const g = (y.pv - y.pa) * scu, b = { y, scu, plus: g, gain: r.gain + g, t: t + route(y, scu) }; if (!m || (o.boucle ? juge(b.gain, b.t) > juge(m.gain, m.t) : g > m.plus)) m = b; } // seulement proposé : celui qui rapporte le plus
    return (r.b = { charge: m, mieux: m && juge(m.gain, m.t) >= juge(seul.gain, seul.t) ? m : seul, seul });
  };
  const zone = (r) => (!o.pres || !la ? 0 : la.k && r.a.k === la.k ? 0 : la.or && r.a.or === la.or ? 1 : 2), note = (r) => { if (!o.boucle) return juge(r.gain, duree(r)); const b = boucle(r).mieux; return juge(b.gain, b.t); };
  if (o.pres) {
    if (!la) return { ok: true, at: prix.d.at, depuis: "", systemes: [], routes: [], perdu: true };
    // Toute ta planète, et de plus en plus loin jusqu'à avoir assez de choix. Sur ta lune : 0,5 ; ailleurs sur la planète : 1
    const pas = new Map(); for (const r of tous) { const g = dela(r); if (!pas.has(g)) pas.set(g, new Set()); pas.get(g).add(r.q); }
    const vues = new Set(); let bord = 0; for (const g of [...pas.keys()].sort((x, y) => x - y)) { bord = g; for (const q of pas.get(g)) vues.add(q); if (g >= 1 && vues.size >= ASSEZ) break; }
    l = tous.filter((r) => dela(r) <= bord);
  } else if (o.systeme) l = tous.filter((r) => r.a.systeme === o.systeme && r.v.systeme === o.systeme);

  // Une ligne par ressource : la meilleure. Les autres départs ou arrivées se lisent dans sa fiche. Une boucle se lit dans les deux sens : une seule ligne
  const mieux = (x, y) => note(y) - note(x) || y.at - x.at, groupes = new Map(); l = [...l].sort(mieux); for (const r of l) { if (!groupes.has(r.q)) groupes.set(r.q, []); groupes.get(r.q).push(r); }
  const bout = (n, p, scu) => ({ lieu: n.lieu, boutique: n.boutique, systeme: n.systeme, prix: p, scu });
  const temps = (gain, t) => ({ gain: Math.round(gain), min: Math.max(1, Math.round(t / 60)), parMin: Math.round((gain * 60) / t) });
  const forme = (r, t = duree(r), scu = r.scu) => ({
    q: r.q, a: bout(r.a, r.pa, r.sa), v: bout(r.v, r.pv, r.sv), scu, mise: Math.round(r.pa * scu), ...temps((r.pv - r.pa) * scu, t), gm: Math.round(gm(r)), la: la ? Math.round(dela(r)) : null, at: r.at * 1000,
    caisse: caisse(r), limite: scu >= soute ? "" : scu === r.sa ? "stock" : scu === r.sv ? "demande" : "budget",
  });
  // L'aller, son retour et les deux ensemble. Sans boucle, le retour est seulement proposé
  const entier = (r) => { const b = boucle(r), c = o.boucle ? b.mieux : b.charge, y = c && c.y; return { ...forme(r), zone: zone(r), retour: y ? forme(y, route(y, c.scu), c.scu) : null, boucle: o.boucle ? { ...temps(c.gain, c.t), vide: y ? 0 : Math.max(1, Math.round((c.t - duree(r)) / 60)) } : null }; };
  const sens = (r) => { const y = o.boucle && boucle(r).mieux.y; return y ? [r, y].map((x) => [x.q, x.a.k, x.v.k].join(">")).sort().join("|") : ""; };
  const lignes = [], vues = new Set(), prises = new Set(), bouts = (y) => y.a.k + ">" + y.v.k;
  for (const r of l) {
    if (lignes.length >= MAX) break; if (prises.has(r.q)) continue; const s = sens(r); if (s && vues.has(s)) continue;
    prises.add(r.q); if (s) vues.add(s); const autres = [], vu = new Set([bouts(r)]);
    for (const y of groupes.get(r.q)) { if (autres.length >= 3) break; if (!vu.has(bouts(y))) { vu.add(bouts(y)); autres.push(y); } }
    lignes.push({ ...entier(r), autres: autres.map(entier) });
  }
  // flou : le jeu n'a donné que le système, la distance jusqu'au départ n'est pas connue
  return { ok: true, at: prix.d.at, depuis: la ? la.lieu : "", flou: !la || !la.or, systemes: [...systemes].sort(), routes: lignes };
}

module.exports = { routes };
