// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ton anniversaire dans ton salon Discord (core/anniversaire.js) : ce qu'Iris annonce, la chanson, et son mot de la fin.
// {p} : ton pseudo, {n} : son nom. Ton âge et ta date ne sont jamais dits. La chanson est chantée par sa voix.
// En français : l'air traditionnel, d'après un chant de Joseph Sardin (LaSonotheque, domaine public CC0), sans musique.
export const ANNONCE = {
  elegante: [
    "Sorry to interrupt, this is {n}. {p} is a year older today. {p}, don't move, this one's for you.",
    "Your attention, please, this is {n}. It's {p}'s birthday. I have a song, and nobody can cut it off. I checked.",
  ],
  piquante: [
    "Quiet in the channel, this is {n}. It's {p}'s birthday. This is going to be embarrassing, and I've locked the exits.",
    "Hello everyone, this is {n}. {p} is a year older, and was planning to hide it from you. Too late. Here comes the song.",
  ],
  militaire: [
    "To all crew, this is {n}. Birthday of {p}. A song is scheduled. It will be listened to in full.",
  ],
};
export const FIN = {
  elegante: ["There. You can have your channel back.", "That's all for this year. Thank you for your patience."],
  piquante: ["There. You can pretend you didn't hear a thing.", "It's over. Same time next year."],
  militaire: ["End of ceremony. Back to your stations."],
};
// À qui essaie de la couper pendant la chanson (écrit, elle est occupée)
export const NON = ["Not today. Let her finish.", "Nice try. A few more seconds.", "Today, she's not listening to you. That's your present."];
// Les secondes où la musique lui laisse la place de dire ton pseudo
export const CHANSON = {
  fr: { fichier: "sounds/anniversaire.mp3", nom: [11.1] },
  en: { fichier: "sounds/anniversaire-en.mp3", nom: [19.8] },
};
