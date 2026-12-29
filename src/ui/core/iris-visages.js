// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les visages d'Iris (images/iris/<nom>.webp) : plusieurs portraits par humeur, un tiré au sort à chaque
// phrase, jamais deux fois de suite le même quand elle a le choix.

export const VISAGES = ["ok", "listen", "think", "alert", "love", "moved", "tender", "laugh", "mischief", "skeptical", "pout", "sulk", "letdown", "ignore", "sideeye", "jealous", "cold", "angry", "worried"];

export const HUMEURS = {
  // Ses tons
  tendresse: ["love", "moved", "tender"],
  malice: ["mischief", "laugh"],
  mesquinerie: ["sideeye", "skeptical", "jealous"],
  "boudage-leger": ["skeptical", "pout"],
  "boudage-moyen": ["pout", "sulk", "letdown"],
  "boudage-plein": ["ignore", "letdown", "sulk"],
  agacee: ["cold", "skeptical"],
  fachee: ["angry", "cold"],
  "tendresse+mesquinerie": ["jealous", "sideeye"],
  "tendresse+colere": ["letdown", "cold"],
  "malice+mesquinerie": ["mischief", "sideeye"],
  "malice+boudage": ["skeptical", "mischief"],
  // Ce qui se passe
  contente: ["love", "tender", "laugh"],
  retour: ["moved", "love"],
  peine: ["letdown", "pout"],
  reproche: ["skeptical", "sulk"],
  moquerie: ["mischief", "skeptical"],
  inquiete: ["worried"],
  secouee: ["worried", "skeptical"],
};
// Quand elle boude ou qu'elle est fâchée, elle ne montre pas ces visages-là
export const DOUX = new Set(["tendresse", "malice", "contente"]);

export function tirer(humeur, dernier = "", hasard = Math.random) {
  const l = HUMEURS[humeur] || ["ok"], reste = l.filter((v) => v !== dernier), choix = reste.length ? reste : l;
  return choix[Math.floor(hasard() * choix.length)];
}
