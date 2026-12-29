// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce que toi et chaque station vous êtes déjà dit. Pour une station, un vaisseau et un sens (arrivée, départ) : trois échanges au
// plus, gardés avec leur voix déjà enregistrée. On rejoue ceux-là, à tour de rôle : la réponse part sans attendre, même quand la
// carte graphique est au jeu. Une formule de plus ne se fabrique que quand le PC est libre.
//   o : { cle, kind, style, voice, cs, … } : si le contrôleur, son ton ou ton indicatif change, l'ancien échange est oublié
export const MAX = 3, CLES = 24;
export function creerStations({ lire, ecrire, pret, prepare, tirer }) {
  const m = { ...(lire() || {}) };
  const de = (o) => { const e = m[o.cle]; return e && ["kind", "style", "voice", "cs"].every((k) => e[k] === o[k]) ? e.l : []; };
  const voix = (v, l) => l.flatMap((x) => [{ text: x.iris }, { text: x.tower, who: "atc:" + v }]);
  function garde() {
    const vieux = Object.keys(m).sort((a, b) => m[b].at - m[a].at).slice(CLES);
    for (const k of vieux) delete m[k];
    ecrire(m);
  }
  function ajoute(o) {
    const l = de(o);
    let x = null;
    for (let i = 0; i < 8; i++) { // les deux phrases neuves si possible, au moins une sinon
      const y = tirer(o), a = l.some((z) => z.iris === y.iris), b = l.some((z) => z.tower === y.tower);
      if (l.some((z) => z.iris === y.iris && z.tower === y.tower)) continue;
      x = y;
      if (!a && !b) break;
    }
    if (!x) return null;
    x = { iris: x.iris, tower: x.tower, u: 0 };
    m[o.cle] = { kind: o.kind, style: o.style, voice: o.voice, cs: o.cs, at: Date.now(), l: [...l, x] };
    garde();
    return x;
  }
  async function prets(o) {
    const r = [];
    for (const x of de(o)) if (await pret(x.iris) && await pret(x.tower, "atc:" + o.voice)) r.push(x);
    return r;
  }
  return {
    // Fait préparer ce qu'on se dira. plus : en ajouter une, si toutes celles d'avant sont prêtes
    async prevoit(o, prio, plus = false) {
      const l = de(o);
      if (!l.length || (plus && l.length < MAX && (await prets(o)).length === l.length)) ajoute(o);
      prepare(voix(o.voice, de(o)), prio);
    },
    // L'échange à jouer, le moins récent d'abord. pret : tout est déjà enregistré
    async choisit(o) {
      const p = await prets(o), l = p.length ? p : de(o).length ? de(o) : [ajoute(o)];
      const x = [...l].sort((a, b) => a.u - b.u)[0];
      x.u = m[o.cle].at = Date.now();
      garde();
      return { x, pret: p.length > 0 };
    },
    // Tout ce qu'on garde, la station la plus récente en tête (à refaire si le cache a été vidé)
    tout: () => Object.values(m).sort((a, b) => b.at - a.at).flatMap((e) => voix(e.voice, e.l)),
  };
}
