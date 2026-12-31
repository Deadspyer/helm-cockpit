// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les thèmes de l'interface : celui de Helm, puis un par constructeur de vaisseaux.
//
// Treize marques suivent la charte dessinée par Deadspyer pour son logiciel de stock (fond, liseré, motif de chaque
// marque), adaptée à un écran de bord : tout reste sombre. Les cinq autres (perso: false) sont une interprétation.
// Aucun logo, aucune police, aucune image du jeu.
//   h, s, l  teinte, saturation et clarté des fonds (l = 1 : la clarté du thème d'origine)
//   acc      couleur vive de l'écran COCKPIT ; les autres écrans gardent la leur, elle sert de repère
//   lis      le liseré de la marque : bords du menu et de la barre, motif du fond
//   nomc     couleur du nom du constructeur sur COCKPIT (sans elle : le liseré)
//   r        arrondi des cartes et des touches, en rem
//   motif    dessin du fond (voir MOTIFS dans core/theme.js) ; bande: true, bandes de danger en haut de l'écran
// Vert, jaune et rouge veulent dire « bon », « attention » et « danger » : un thème ne les change pas, et sa couleur
// vive ne s'en approche pas (le liseré, lui, ne porte aucune information). build/themes.mjs le vérifie.
export const THEMES = {
  helm: { nom: "Helm", dit: "Le thème d'origine" },
  aegis: { nom: "Aegis", dit: "Gris acier, alvéoles rouges", h: 0, s: 2, l: 1.5, acc: [236, 214, 214], lis: [181, 42, 42], nomc: [232, 122, 122], r: 0.3, motif: "alveoles" },
  anvil: { nom: "Anvil", dit: "Kaki et bande dorée", h: 65, s: 12, l: 1.4, acc: [226, 214, 178], lis: [196, 157, 79], r: 0.3, motif: "bandeau" },
  aopoa: { nom: "Aopoa", dit: "Gris sombre, éclats verts", h: 90, s: 3, l: 1.1, acc: [204, 232, 142], lis: [142, 184, 44], r: 1.2, motif: "eclats" },
  argo: { nom: "Argo", dit: "Graphite et orange de chantier", h: 180, s: 3, l: 1.15, acc: [255, 206, 184], lis: [255, 107, 53], r: 0.4, motif: "trajectoire" },
  banu: { nom: "Banu", dit: "Turquoise profond, mosaïque de cuivre", h: 187, s: 44, l: 1.3, acc: [176, 224, 244], lis: [208, 128, 82], nomc: [232, 158, 116], r: 1.1, motif: "mosaique", perso: false },
  outland: { nom: "Consolidated Outland", dit: "Noir et blanc, une courbe", h: 0, s: 0, l: 0.95, acc: [240, 240, 240], lis: [225, 225, 225], r: 0.7, motif: "courbe" },
  crusader: { nom: "Crusader", dit: "Bleu ciel et nuage blanc", h: 218, s: 55, l: 1.75, acc: [186, 214, 255], lis: [122, 172, 240], r: 1, motif: "nuage" },
  drake: { nom: "Drake", dit: "Noir, rouge et bandes de danger", h: 30, s: 3, l: 0.8, acc: [252, 226, 170], lis: [249, 173, 20], nomc: [240, 70, 88], r: 0.12, motif: "nu", bande: true },
  esperia: { nom: "Esperia", dit: "Ardoise et bronze ancien, repères de vitrine", h: 212, s: 14, l: 1.45, acc: [232, 220, 204], lis: [168, 124, 74], nomc: [214, 172, 122], r: 0.35, motif: "reperes", perso: false },
  gatac: { nom: "Gatac", dit: "Bleu nuit, alvéoles violettes", h: 233, s: 28, l: 1.1, acc: [214, 176, 240], lis: [139, 90, 158], nomc: [184, 134, 206], r: 0.9, motif: "alveoles" },
  greycat: { nom: "Greycat", dit: "Gris et bande orange", h: 210, s: 2, l: 1.3, acc: [214, 216, 220], lis: [255, 167, 43], r: 0.5, motif: "bandeau" },
  kruger: { nom: "Kruger", dit: "Rouge sombre et or", h: 4, s: 45, l: 1.3, acc: [255, 232, 182], lis: [254, 201, 88], r: 0.25, motif: "colonnes" },
  misc: { nom: "MISC", dit: "Gris-bleu et triangles", h: 201, s: 18, l: 1.55, acc: [196, 222, 238], lis: [92, 158, 198], r: 0.6, motif: "triangles" },
  mirai: { nom: "Mirai", dit: "Noir et blanc, un trait néon rose", h: 0, s: 0, l: 0.75, acc: [246, 246, 250], lis: [255, 46, 180], nomc: [255, 122, 208], r: 0.2, motif: "trait", perso: false },
  origin: { nom: "Origin", dit: "Ivoire et or discret", h: 40, s: 9, l: 1.2, acc: [250, 247, 238], lis: [212, 175, 55], r: 1.4, motif: "anneaux" },
  rsi: { nom: "RSI", dit: "Bleu profond, liseré ambre", h: 209, s: 47, l: 1.4, acc: [170, 206, 240], lis: [255, 160, 0], r: 0.6, motif: "pan" },
  tumbril: { nom: "Tumbril", dit: "Sable du désert", h: 38, s: 24, acc: [224, 212, 178], lis: [190, 170, 120], r: 0.3, motif: "bandeau", perso: false },
  vanduul: { nom: "Vanduul", dit: "Os et braise", h: 350, s: 36, acc: [238, 218, 214], lis: [190, 70, 90], nomc: [226, 120, 136], r: 0.1, motif: "vitesse", perso: false },
};
