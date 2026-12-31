// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// L'endroit où l'on retrouve Iris (core/retrouver.js) : un endroit précis de l'épave, pas autour. metres : à quelle distance du point ;
// haut : l'écart de hauteur permis, en mètres, pour rester à ce niveau. D'est en ouest, la lune tourne de 200 mètres par seconde : une
// position lue n'y est bonne qu'à quelques kilomètres près (large, en km). C'est la latitude, avec la hauteur, qui fait l'endroit.
// autour : en km, l'épave est tout près, Helm dit que c'est tout près. alt : la hauteur du point, en mètres.
// Lu sur place, à pied, le 31/12/2026, avec deux autres points qui l'encadrent : 45 m au nord, 51 m au sud, à la même hauteur.
// vue : en km, du nord au sud puis d'est en ouest, à partir d'où Helm dit qu'on vient de trouver l'épave.
// exact : le point a été lu sur place. Tant que c'est faux, personne ne la perd : seule la démo montre l'emplacement vide.
export const LIEU = { n: "Épave du Flyssa", p: "Daymar", lat: -13.92779, lon: -110.3, alt: 49.4, metres: 10, haut: 4, large: 8, autour: 0.6, vue: [1, 3], exact: true };
