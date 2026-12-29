// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// À chaque lancement, Helm regarde si ses données ont changé : les packs (radio, phrases d'Iris) et les données du jeu (donnees.js),
// puis reprend seulement ce qui a bougé. L'écran de démarrage attend les petites lectures, jamais longtemps. Dès qu'un gros morceau
// commence (« long »), Helm s'ouvre et la suite se fait derrière. Sans réseau, rien n'attend.
const { EventEmitter } = require("events");

class AJour extends EventEmitter {
  // paquets : [service, nom] (paquet.js)
  constructor({ donnees, paquets = [] }) {
    super();
    Object.assign(this, { donnees, paquets, neuf: [], fini: false, parti: false });
    donnees.on("etat", () => this.dire());
    for (const [p] of paquets) p.on("status", () => this.dire());
  }
  etat() {
    const p = this.paquets.find(([x]) => x.travail === "telechargement"), d = this.donnees;
    return { fini: this.fini, long: !!p || !!(d.job && d.lourd), etape: p ? `${p[1]}, ${p[0].pct} %` : (d.job && d.etape) || "", neuf: this.neuf };
  }
  dire() { if (this.parti && !this.fini) this.emit("etat", this.etat()); }
  async lance() {
    if (this.parti) return;
    this.parti = true;
    const t = Date.now(), pris = async (f, noms) => { try { const r = await f(); if (r) this.neuf.push(...noms(r)); } catch (e) { console.warn("[ajour]", e.message); } };
    await Promise.all([
      ...this.paquets.map(([p, nom]) => pris(() => p.tour(), () => [nom])),
      pris(() => !this.donnees.demo && this.donnees.rafraichis(false, 0), () => this.donnees.neuf),
    ]);
    this.fini = true;
    console.log(`[ajour] vérifié en ${((Date.now() - t) / 1000).toFixed(1)} s ; repris : ${this.neuf.join(", ") || "rien"}`);
    this.emit("etat", this.etat());
  }
}

module.exports = { AJour };
