// Signatures radar (RS) par ressource, valeurs de la version 5.0.0 (relevées par la communauté,
// voir cryon.rocks/ops/signal). Un amas de N rochers renvoie N × la signature d'un rocher.
// Le jeu ne transmet pas les résultats du scan à l'API : la valeur se saisit sur le pavé ou se lit à l'écran (OCR).
export const SIGNALS = [
  ["Quantainium", 3170, "legendary"], ["Stileron", 3185, "legendary"], ["Savrilium", 3200, "legendary"],
  ["Ouratite", 3370, "epic"], ["Riccite", 3385, "epic"], ["Lindinium", 3400, "epic"],
  ["Beryl", 3540, "rare"], ["Taranite", 3555, "rare"], ["Borase", 3570, "rare"], ["Gold", 3585, "rare"],
  ["Bexalite", 3600, "rare"], ["Corundum", 4225, "rare"],
  ["Laranite", 3825, "uncommon"], ["Aslarite", 3840, "uncommon"], ["Titanium", 3855, "uncommon"],
  ["Tungsten", 3870, "uncommon"], ["Agricium", 3885, "uncommon"], ["Torite", 3900, "uncommon"],
  ["Hephaestanite", 4180, "common"], ["Tin", 4195, "common"], ["Quartz", 4210, "common"],
  ["Copper", 4240, "common"], ["Raw Silicon", 4255, "common"], ["Iron", 4270, "common"],
  ["Aluminum", 4285, "common"], ["Raw Ice", 4300, "common"],
  ["Gemmes (à pied)", 3000, "fps"], ["Gemmes (ROC)", 4000, "roc"], ["Épave (salvage)", 2000, "salvage"],
].map(([name, sig, tier]) => ({ name, sig, tier }));

const RELEVE = "5.0.0", RARETE = ["", "common", "uncommon", "rare", "epic", "legendary"]; // version du jeu de ce relevé
// Signatures plus récentes que ce relevé (services/donnees.js) : reprises des fiches du wiki, avec les nouveaux minerais
export function suisSignatures({ version, l }, recente) {
  if (!recente(version, RELEVE)) return;
  for (const o of l) {
    if (!o.sig || !o.how.includes("v") || !o.tier) continue;
    const s = SIGNALS.find((x) => x.name === o.id || x.name === "Raw " + o.id);
    if (s) s.sig = o.sig; else SIGNALS.push({ name: o.id, sig: o.sig, tier: RARETE[o.tier] });
  }
}

export const TIER_FR = {
  legendary: "LÉGENDAIRE", epic: "ÉPIQUE", rare: "RARE", uncommon: "PEU COMMUN", common: "COMMUN",
  fps: "MINAGE À PIED", roc: "MINAGE ROC", salvage: "SALVAGE",
};
// Couleur et cristal par rareté (dessinés par Helm)
export const TIER_COLOR = { legendary: "#f5b13d", epic: "#b48cff", rare: "#5aa9ff", uncommon: "#3fd0a0", common: "#9aa7b4", fps: "#e879f9", roc: "#e879f9", salvage: "#fb923c" };
export function oreIcon(tier, size = "1.6rem") {
  const c = TIER_COLOR[tier] || "#9aa7b4";
  const facets = tier === "legendary" ? 3 : tier === "epic" ? 2 : 1;
  return `<svg class="ore-ico" viewBox="0 0 24 24" style="width:${size};height:${size}"><path d="M12 2 20 8 17 21H7L4 8Z" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M4 8h16M12 2 9 8l3 13 3-13-3-6" fill="none" stroke="${c}" stroke-width="1.1" stroke-opacity="0.8"/>` +
    (facets > 1 ? `<circle cx="18.5" cy="4.5" r="1.6" fill="${c}"/>` : "") + (facets > 2 ? `<circle cx="5.5" cy="4" r="1.2" fill="${c}"/>` : "") + `</svg>`;
}
// Noms français affichés (le jeu garde ses noms anglais)
export const ORE_FR = { Gold: "Or", Copper: "Cuivre", Iron: "Fer", Tin: "Étain", Aluminum: "Aluminium", "Raw Silicon": "Silicium brut", "Raw Ice": "Glace brute", Titanium: "Titane", Tungsten: "Tungstène", Corundum: "Corindon", Quartz: "Quartz", Beryl: "Béryl" };
export const oreName = (n) => ORE_FR[n] || n;
const TIER_RANK = { legendary: 0, epic: 1, rare: 2, uncommon: 3, common: 4, roc: 5, fps: 6, salvage: 7 };

// Le bon nombre parmi ceux qu'une lecture de l'écran propose, ou null si aucun ne tombe juste (une signature est toujours un multiple
// exact). L'icône devant le nombre est parfois lue « 2 » : 216 000 pour 16 000. Quand le grand nombre demande plus de vingt rochers et
// que le même, sans son premier chiffre, tombe juste aussi, c'est le petit. 12 680 et 16 000 restent ce qu'ils sont.
const AMAS = 20;
const rochers = (n) => Math.min(...matchSignal(n).filter((m) => m.exact).map((m) => m.count)); // Infinity : ne tombe pas juste
export function bonneSignature(valeurs) {
  const n = (valeurs || []).find((v) => rochers(v) < Infinity);
  if (n == null) return null;
  const court = Number(String(n).slice(1));
  return rochers(n) > AMAS && String(court).length === String(n).length - 1 && rochers(court) < Infinity ? court : n;
}

// Toutes les explications possibles d'une lecture : ressource × nombre de rochers.
// Exact d'abord, puis écart croissant (tolérance 0,2 % pour les arrondis d'affichage).
export function matchSignal(value) {
  const out = [];
  if (!value || value < 1000) return out;
  for (const s of SIGNALS) {
    const count = Math.round(value / s.sig);
    if (count < 1 || count > 60) continue;
    const diff = Math.abs(value - count * s.sig);
    if (diff <= value * 0.002) out.push({ ...s, count, diff, exact: diff === 0 });
  }
  return out.sort((a, b) => a.diff - b.diff || TIER_RANK[a.tier] - TIER_RANK[b.tier]);
}
