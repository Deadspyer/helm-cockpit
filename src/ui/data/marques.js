// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Constructeur d'un vaisseau, d'après ce que donne le jeu : son nom, ou le début de l'identifiant (« DRAK_Cutlass_Black »).
// Sert à Iris (ce qu'elle dit du vaisseau) et au thème de l'interface.
const MARQUES = [
  ["drake", /drake|^DRAK/i], ["origin", /\borigin\b|^ORIG/i], ["rsi", /roberts space|\brsi\b|^RSI_/i], ["aegis", /aegis|^AEGS/i], ["anvil", /anvil|^ANVL/i],
  ["crusader", /crusader|^CRUS/i], ["misc", /musashi|\bmisc\b|^MISC/i], ["argo", /\bargo\b|^ARGO/i], ["aopoa", /aopoa|^(AOPO|XNAA|XIAN)/i], ["banu", /banu|^BANU/i],
  ["esperia", /esperia|^ESPR/i], ["outland", /consolidated|outland|^CNOU/i], ["gatac", /gatac|^GAMA/i], ["mirai", /mirai|^MRAI/i], ["kruger", /kruger|^KRIG/i],
  ["tumbril", /tumbril|^TMBL/i], ["greycat", /greycat|^GRIN/i], ["vanduul", /vanduul|^VNCL/i],
];

// v : l'état du véhicule donné par le jeu. « » si la marque n'est pas connue
export function marqueDe(v) {
  const brut = [v && v.manufacturer, v && v.class_name, v && v.name].map((x) => String(x || "")), m = MARQUES.find(([, re]) => brut.some((x) => re.test(x)));
  return m ? m[0] : "";
}
