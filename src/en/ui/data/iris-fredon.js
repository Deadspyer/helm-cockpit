// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les airs qu'Iris fredonne (core/fredon.js), choisis par Deadspyer le 31/12/2026, et ce qu'elle répond quand tu lui demandes ce que c'était.
// Les deux premiers viennent de vrais fredonnements en CC0 (LICENCE.txt), refaits avec sa voix ; la sonnerie est composée pour Helm.
export const AIRS = ["sounds/fredon-1.mp3", "sounds/fredon-2.mp3", "sounds/fredon-3.mp3"];
export const VIEIL_AIR = 0; // la berceuse, celui qu'elle a entendu quelque part
export const SONNERIE = 2; // la sonnerie de famille : à l'endroit, puis à l'envers, et personne ne décroche
// « Iris, c'était quoi, ça ? »
export const QUOI = {
  elegante: ["Nothing. I feel good right now. I'm humming.", "You were listening? It's quiet, so I hum.", "A little tune. It comes by itself, when I feel good.", "I was humming. All is well, and I'm singing about it."],
  piquante: ["Me? No. That was the reactor.", "I'm humming. I'm allowed to feel good, aren't I?", "That wasn't meant for your ears. I feel good, that's all.", "I was humming. If you tell anyone, I'll deny it."],
  militaire: ["Nothing to report. I was humming.", "A tune, under my breath. The quiet called for it."],
};
export const DU_VIEIL_AIR = ["An old tune. Nobody taught it to me. I heard it so often that it stayed."];
// Le clin d'œil est dans la réplique : rebaptisée, elle n'a plus de cousine, et ne garde que les phrases sans elle
export const DE_SONNERIE = {
  elegante: ["An old family ringtone. My cousin had one that everybody knew.", "A very old ringtone. Back in the day, people used to pick up."],
  piquante: ["A family ringtone. My cousin's, everybody knew. Mine, you'll get to know.", "A very old ringtone. And you didn't pick up."],
  militaire: ["An old ringtone. My cousin had a more famous one. No tactical value.", "An old ringtone. Nobody picked up."],
};
// « Tu fredonnais ? », alors qu'elle ne fredonnait pas
export const RIEN = {
  elegante: ["Not just now. But you make me want to.", "No, not this time. Were you hoping?"],
  piquante: ["Me? Never. Ask the reactor.", "No. But I'm flattered that you're listening for it."],
  militaire: ["Negative. Silence on board."],
};
// « Fredonne », quand elle se méfie encore ou qu'elle est fâchée
export const NON = ["Not now.", "I don't hum on command."];
