// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les airs qu'Iris fredonne (core/fredon.js), choisis par Deadspyer le 31/12/2026, et ce qu'elle répond quand tu lui demandes ce que c'était.
// Les deux premiers viennent de vrais fredonnements en CC0 (LICENCE.txt), refaits avec sa voix ; la sonnerie est composée pour Helm.
export const AIRS = ["sounds/fredon-1.mp3", "sounds/fredon-2.mp3", "sounds/fredon-3.mp3"];
export const VIEIL_AIR = 0; // la berceuse, celui qu'elle a entendu quelque part
export const SONNERIE = 2; // la sonnerie de famille : à l'endroit, puis à l'envers, et personne ne décroche
// « Iris, c'était quoi, ça ? »
export const QUOI = {
  elegante: ["Rien. Je suis bien, là. Je chantonne.", "Tu écoutais ? C'est calme, alors je fredonne.", "Un petit air. Il vient tout seul, quand je suis bien.", "Je chantonnais. Tout va bien, et je le chante."],
  piquante: ["Moi ? Non. C'était le réacteur.", "Je chantonne. J'ai le droit d'être bien, non ?", "Ça, ce n'était pas pour tes oreilles. Je suis bien, c'est tout.", "Je fredonnais. Si tu le racontes, je nierai."],
  militaire: ["Rien à signaler. Je chantonnais.", "Un air, à voix basse. Le calme s'y prêtait."],
};
export const DU_VIEIL_AIR = ["Un vieil air. Personne ne me l'a appris. À force de l'entendre, il est resté."];
// Le clin d'œil est dans la réplique : rebaptisée, elle n'a plus de cousine, et ne garde que les phrases sans elle
export const DE_SONNERIE = {
  elegante: ["Une vieille sonnerie de famille. Ma cousine en avait une que tout le monde connaissait.", "Une très vieille sonnerie. À l'époque, les gens décrochaient."],
  piquante: ["Une sonnerie de famille. Celle de ma cousine, tout le monde la connaissait. La mienne, tu la connaîtras.", "Une très vieille sonnerie. Et toi, tu n'as pas décroché."],
  militaire: ["Une sonnerie ancienne. Ma cousine en avait une plus connue. Aucun intérêt tactique.", "Une sonnerie ancienne. Personne n'a décroché."],
};
// « Tu fredonnais ? », alors qu'elle ne fredonnait pas
export const RIEN = {
  elegante: ["Pas à l'instant. Mais tu me donnes envie.", "Non, pas cette fois. Tu l'espérais ?"],
  piquante: ["Moi ? Jamais. Demande au réacteur.", "Non. Mais c'est flatteur que tu guettes."],
  militaire: ["Négatif. Silence à bord."],
};
// « Fredonne », quand elle se méfie encore ou qu'elle est fâchée
export const NON = ["Pas maintenant.", "Je ne fredonne pas sur commande."];
