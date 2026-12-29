// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Toutes les ressources du jeu, avec leur catégorie, pour l'écran STOCK. Liste livrée avec Helm, puis relue au plus une fois par
// semaine sur l'API publique d'UEX (uexcorp.space) quand STOCK sert : les nouveautés d'une mise à jour du jeu arrivent seules.
const fs = require("fs");
const path = require("path");
const { json } = require("./outils");

const URL_UEX = "https://api.uexcorp.space/2.0/commodities", SEMAINE = 7 * 24 * 3600e3;
// Sorte donnée par UEX → catégorie de Cargo Stock
const SORTES = {
  mineral: "minerai_precieux", minteral: "minerai_precieux", metal: "metaux", alloy: "metaux", agricultural: "agricole", seed: "agricole",
  natural: "organique", organic: "organique", organics: "organique", animal: "organique", waste: "organique",
  food: "consommables", medical: "consommables", medicine: "consommables", vice: "consommables", drug: "consommables", commodity: "consommables",
  gas: "carburant", fuel: "carburant", halogen: "carburant", "man-made": "construction", scrap: "construction",
  ammunition: "armement", explosive: "armement", electronics: "electronique", cryptokey: "electronique",
};
// Les plus chères passent en minerai précieux, même quand UEX les dit « métal »
const PRECIEUX = /^(?:quantai?nium|laranite|agricium|borase|diamond|gold|taranite|bexalite|stileron|riccite|savrilium|lindinium|torite)\b(?! laminate)/i;
const COMMUNS = /^(?:cobalt|potassium)\b/i; // « minéral » pour UEX, mais de simples métaux
const range = (nom, sorte) => (PRECIEUX.test(nom) ? "minerai_precieux" : COMMUNS.test(nom) ? "metaux" : SORTES[String(sorte || "").trim().toLowerCase()] || "divers");
// Même ressource malgré la casse, les accents, la ponctuation, et l'ancienne orthographe du Quantainium
const cle = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").replace("quantanium", "quantainium");

// Relevé du 26/12/2026 (jeu 5.0.0)
const BASE = {
  agricole: "Agricultural Supplies|CK13-GID Seed Blend|DCSR2|Ranta Dung",
  armement: "Detatrine|Dymantium|Ship Ammunition|Ship Ammunition - Size 1|Ship Ammunition - Size 2|Ship Ammunition - Size 3|Ship Ammunition - Size 4|Ship Ammunition - Size 5|Ship Ammunition - Size 6|Ship Ammunition - Size 7|Ship Decoy Countermeasures|Ship Noise Countermeasures",
  carburant: "Anti-Hydrogen|Argon|Astatine|Chlorine|Fluorine|Helium|Hydrogen|Hydrogen Fuel|Iodine|Krypton|Methane|Nitrogen|Partillium|Quantum Fuel|Tritium|Xenon",
  consommables: "Altruciatoxin|Blue Bilva|Cave Kopion Horn|CryoPod|Distilled Spirits|Dopple|E'tam|Freeze|Fresh Food|Glow|Human Food Bars|Jumping Limes|Kopion Horn|LifeCure Medsticks|Lunes|Mala|Maze|Medical Supplies|Molina Mold Samples|Molina Mold Treatment|Molina Ventilation Filters|Neon|Osoian Hides|Pitambu|Processed Food|Revenant Tree Pollen|SLAM|Stims|Thrust|Tundra Kopion Horn|WiDoW|Zip",
  construction: "AcryliPlex Composite|Bioplastic|Cadmium Allinide|Compboard|Construction Material Pebbles|Construction Material Rubble|Construction Material Salvage|Construction Materials|Construction Pieces|Diamond Laminate|Diluthermex|DynaFlex|Elespo|Lastaphrene|Lycara|Neograph|Omnapoxy|Recycled Material Composite|Sarilus|Scrap|Silnex|Thermalfoam|Zeta-Prolanide",
  divers: "Ammonia|Apoxygenite|Arsenic|Audio-Visual Equipment|Carbon|Coal|Crude Oil|Fireworks|HexaPolyMesh Coating|Ice (Raw)|Inert Materials|Luminalia Gift|Party Favors|Phosphorus|Pressurized Ice|Selenium|Silicon|Silicon (Raw)|Souvenirs|Tellurium|Year of the Dog Envelope|Year of the Monkey Envelope|Year of the Pig Envelope|Year of the Rat Envelope|Year of the Rooster Envelope",
  electronique: "Funt Cryptokey (Recalled)|Icepick Cryptokey (Recalled)|Re-Authorizer Cryptokey (Recalled)|Redfin Energy Modulators|Walesko Cryptokey (Recalled)",
  metaux: "Aluminum|Aluminum (Ore)|Atlasium|Cobalt|Cobalt (Raw)|Copper|Copper (Ore)|Iron|Iron (Ore)|Jahlium|Magnesium|Mercury|Potassium|Quartz|Quartz (Raw)|Steel|Tin|Tin (Ore)|Titanium|Titanium (Ore)|Tungsten|Tungsten (Ore)|Xa'Pyen",
  minerai_precieux: "Agricium|Agricium (Ore)|Aphorite|Aslarite|Aslarite (Raw)|Atacamite|Beradom|Beryl|Beryl (Raw)|Bexalite|Bexalite (Raw)|Borase|Borase (Ore)|Caranite|Caranite (Raw)|Carinite|Carinite (Pure)|Corundum|Corundum (Raw)|Diamond|Diamond (Raw)|Dolivine|Feynmaline|Glacosite|Gold|Gold (Ore)|Hadanite|Hephaestanite|Hephaestanite (Raw)|Jaclium|Jaclium (Ore)|Janalite|Laranite|Laranite (Raw)|Lindinium|Lindinium (Ore)|Ouratite|Ouratite (Raw)|Quantainium|Quantainium (Raw)|Riccite|Riccite (Ore)|Sadaryx|Sadaryx (Raw)|Saldynium (Ore)|Savrilium|Savrilium (Ore)|Stileron|Stileron (Raw)|Taranite|Taranite (Raw)|Torite|Torite (Ore)",
  organique: "Amioshi Plague|Carbon-Silk|Decari Pod|Degnous Root|Gasping Weevil Eggs|Golden Medmon|Heart of the Woods|Irradiated Kopion Horn|Marok Gem|Organics|Prota|Revenant Pod|Stone Bug Shell|Sunset Berries|Waste|Wuotan Seed",
};

class Marchandises {
  constructor(userData) { this.fichier = path.join(userData, "prix", "marchandises.json"); this.l = null; this.at = 0; this.job = null; }
  liste() {
    if (this.l) return this.l;
    const m = new Map();
    const met = (nom, categorie) => { const k = cle(nom); if (k && !m.has(k)) m.set(k, { nom, categorie }); };
    try { const d = JSON.parse(fs.readFileSync(this.fichier, "utf8")); this.at = Number(d.at) || 0; for (const [nom, c] of d.l) if (typeof nom === "string") met(nom.slice(0, 60), String(c)); } catch {}
    for (const [c, noms] of Object.entries(BASE)) for (const nom of noms.split("|")) met(nom, c);
    return (this.l = [...m.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr")));
  }
  // Le catalogue du stock, complété par ce que le jeu propose et qui n'y est pas encore (jeu : vrai)
  complete(catalogue, categories) {
    const ids = new Set(categories.map((c) => c.id)), la = new Set(catalogue.map((c) => cle(c.nom)));
    return [...catalogue, ...this.liste().filter((x) => !la.has(cle(x.nom))).map((x) => ({ id: null, nom: x.nom, categorie: ids.has(x.categorie) ? x.categorie : "divers", jeu: true }))];
  }
  // → vrai si la liste a changé
  async rafraichis(force = false) {
    this.liste();
    if (this.job || (!force && Date.now() - this.at < SEMAINE)) return false;
    this.job = json(URL_UEX).then((r) => {
      const l = (Array.isArray(r.data) ? r.data : []).filter((x) => x && x.name).map((x) => [String(x.name).trim(), range(String(x.name).trim(), x.kind)]);
      if (l.length < 100) throw new Error("liste incomplète");
      const avant = this.l.length;
      fs.mkdirSync(path.dirname(this.fichier), { recursive: true });
      fs.writeFileSync(this.fichier + ".tmp", JSON.stringify({ at: Date.now(), l })); fs.renameSync(this.fichier + ".tmp", this.fichier);
      this.l = null;
      const n = this.liste().length;
      if (n !== avant) console.log(`[stock] ${n} ressources du jeu connues (${n - avant} de plus)`);
      return n !== avant;
    }).catch((e) => { this.at = Date.now() - SEMAINE + 3600e3; console.warn("[stock] liste des ressources :", e.message); return false; }).finally(() => { this.job = null; }); // nouvel essai dans une heure
    return this.job;
  }
}

module.exports = { Marchandises, range, cle };
