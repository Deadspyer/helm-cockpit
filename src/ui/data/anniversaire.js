// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ton anniversaire dans ton salon Discord (core/anniversaire.js) : ce qu'Iris annonce, la chanson, et son mot de la fin.
// {p} : ton pseudo, {n} : son nom. Ton âge et ta date ne sont jamais dits. La chanson est chantée par sa voix.
// En français : l'air traditionnel, d'après un chant de Joseph Sardin (LaSonotheque, domaine public CC0), sans musique.
export const ANNONCE = {
  elegante: [
    "Pardon de vous interrompre, ici {n}. {p} prend un an de plus aujourd'hui. {p}, ne bouge pas, c'est pour toi.",
    "Votre attention, ici {n}. C'est l'anniversaire de {p}. J'ai une chanson, et personne ne peut la couper. J'ai vérifié.",
  ],
  piquante: [
    "Silence dans le salon, ici {n}. C'est l'anniversaire de {p}. Ça va être gênant, et j'ai bloqué les sorties.",
    "Bonjour tout le monde, ici {n}. {p} a un an de plus, et comptait vous le cacher. Raté. En chanson.",
  ],
  militaire: [
    "À tout l'équipage, ici {n}. Anniversaire de {p}. Une chanson est prévue. Elle sera écoutée en entier.",
  ],
};
export const FIN = {
  elegante: ["Voilà. Je vous rends votre salon.", "C'est tout pour cette année. Merci de votre patience."],
  piquante: ["Voilà. Vous pouvez faire semblant de n'avoir rien entendu.", "C'est fini. À l'année prochaine, même heure."],
  militaire: ["Fin de la cérémonie. Reprenez vos postes."],
};
// À qui essaie de la couper pendant la chanson (écrit, elle est occupée)
export const NON = ["Pas aujourd'hui. Laisse-la finir.", "Bien essayé. Encore quelques secondes.", "Aujourd'hui, elle ne t'écoute pas. C'est ton cadeau."];
// Les secondes où la musique lui laisse la place de dire ton pseudo
export const CHANSON = {
  fr: { fichier: "sounds/anniversaire.mp3", nom: [11.1] },
  en: { fichier: "sounds/anniversaire-en.mp3", nom: [19.8] },
};
