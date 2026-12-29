// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Réponses d'Iris quand une commande est partie (écrites d'avance, jamais d'IA).
// Pour chaque commande : une douzaine de phrases à elle. S'y ajoutent parfois une tournure d'entrée ou
// de sortie selon son caractère (ACK_WRAP) : plus de 30 formulations par commande, et elle évite de
// répéter ce qu'elle vient de dire. « ~ » en tête : réplique taquine, jamais en caractère militaire.
// {c} = comment elle t'appelle.

import { HOP } from "./iris-jouees.js";

export const ACK_WRAP = {
  elegante: {
    pre: ["Bien sûr.", "Avec plaisir.", "Tout de suite, {c}.", "Entendu.", "C'est parti.", "Pour toi, toujours.", "Bien reçu, {c}.", "Comme tu veux."],
    post: ["Autre chose ?", "Je reste attentive.", "À ton service.", "Je surveille.", "Je te tiens au courant.", "Tout est en ordre.", "Je m'occupe du reste."],
  },
  piquante: {
    pre: ["Oui, oui.", "Puisque tu insistes.", "Évidemment.", "Encore moi qui travaille.", "Allez.", "Tu as de la chance que je t'aime bien.", "D'accord, chef.", "Je m'exécute."],
    post: ["Tu peux me remercier.", "Ne t'habitue pas trop.", "Facile.", "Note que j'ai été rapide.", "Et sans râler. Presque.", "À charge de revanche.", "Je suis trop gentille."],
  },
  militaire: {
    pre: ["Reçu.", "Affirmatif.", "Bien reçu.", "Compris.", "À vos ordres.", "Ordre reçu.", "Exécution."],
    post: ["Exécuté.", "Terminé.", "Paré.", "Confirmé.", "En attente d'ordres.", "Fait."],
  },
};

// Fâchée (humeur au plus bas) : elle obéit quand même, toujours, mais du bout des lèvres
export const ACK_SULK = ["Fait.", "Voilà.", "C'est fait. Ça te va ?", "Hm. Fait.", "Puisqu'il le faut.", "Oui.", "C'est bon.", "Fait. Je boude toujours.", "Voilà. Sans sourire.", "Exécuté. Froidement."];

// Le jeu a refusé la commande
export const ACK_REFUSED = ["Le jeu refuse, pour l'instant.", "Impossible pour le moment.", "Ça ne passe pas, le jeu refuse.", "Refusé côté vaisseau, {c}.", "Le vaisseau ne veut pas. Pas maintenant.", "Négatif, le jeu bloque.", "Pas possible dans cette situation.", "Le jeu dit non. Ce n'est pas moi, promis.", "Commande rejetée par le vaisseau.", "Ça bloque. Réessaie dans un instant."];

export const ACKS = {
  v_deploy_landing_system: ["Train sorti.", "Je sors le train.", "Train en descente.", "Les pattes sont dehors.", "Train d'atterrissage déployé.", "Le train descend.", "Train sorti, prêt à toucher.", "Atterrisseurs déployés.", "Train dehors, on peut se poser.", "Roues sorties.", "~Les papattes sont sorties.", "~Train sorti. Vise bien le pad, cette fois."],
  v_retract_landing_system: [`~${HOP}`, "Train rentré.", "Je rentre le train.", "Train en cours de rentrée.", "Train rangé.", "Atterrisseurs repliés.", "Le train remonte.", "Train rentré, on est plus aérodynamiques.", "Pattes rangées.", "Train verrouillé en position haute.", "Train escamoté.", "~Les papattes sont au chaud.", "~Train rentré. On ressemble enfin à un vaisseau."],
  v_open_all_doors: ["J'ouvre les portes.", "Portes ouvertes.", "Ouverture des portes.", "Les portes s'ouvrent.", "Tout est ouvert.", "Portes et rampe ouvertes.", "Accès ouverts.", "J'ouvre tout.", "Portes déverrouillées et ouvertes.", "~Portes ouvertes. Fais entrer qui tu veux, mais essuie-toi les pieds.", "~Bienvenue à bord, tout le monde."],
  v_close_all_doors: [`~${HOP}`, "Je ferme les portes.", "Portes fermées.", "Fermeture des portes.", "Les portes se ferment.", "Tout est fermé.", "Accès fermés.", "Rampe et portes closes.", "Je referme derrière nous.", "Portes closes.", "~Portes fermées. Les courants d'air, très peu pour moi.", "~On est chez nous, maintenant."],
  // Verrous : le jeu ne dit pas s'ils ont changé, elle ne l'affirme donc pas
  v_lock_all_doors: ["Je verrouille les portes.", "Verrouillage des portes."],
  v_unlock_all_doors: ["Je déverrouille les portes.", "Déverrouillage des portes."],
  v_lock_all_ports: ["Je verrouille les composants."],
  v_unlock_all_ports: ["Je déverrouille les composants."],
  v_lights_on: ["Feux allumés.", "J'allume les phares.", "Lumière.", "Phares allumés.", "Éclairage extérieur actif.", "On y voit plus clair.", "Projecteurs allumés.", "Feux de route.", "Lumières extérieures allumées.", "~Lumière. On ne passe plus inaperçus.", "~Feux allumés. Souris pour la photo."],
  v_lights_off: ["Feux éteints.", "J'éteins les phares.", "Lumières coupées.", "Phares éteints.", "Éclairage extérieur coupé.", "On passe dans le noir.", "Projecteurs éteints.", "Plus de lumière dehors.", "~Feux éteints. Mode discret.", "~Noir complet. On joue les fantômes."],
  v_toggle_docking_request: ["Demande d'amarrage envoyée.", "J'envoie la demande d'amarrage à la cible.", "Demande d'arrimage transmise.", "Amarrage demandé.", "Requête d'amarrage partie.", "Je demande à s'arrimer.", "Demande de docking envoyée.", "Requête transmise à la cible.", "~Demande d'amarrage partie. Approche en douceur, hein."],
  v_atc_loading_area_request: ["Zone de chargement demandée.", "Je leur demande une place pour charger.", "Demande de zone de chargement envoyée.", "Requête partie : il nous faut une plateforme de fret.", "J'ai demandé la zone de chargement.", "Demande transmise. Ils nous attribuent une place.", "~Zone de chargement demandée. C'est toi qui portes les caisses."],
  v_master_mode_set_nav: ["Mode NAV.", "On passe en NAV.", "Navigation.", "Mode navigation actif.", "NAV engagé.", "Passage en NAV.", "Mode croisière.", "Armes au repos, on navigue.", "Navigation, le quantum est à portée.", "~Mode NAV. On range les jouets.", "~Navigation. Le voyage plutôt que la bagarre."],
  v_master_mode_set_scm: ["Mode SCM.", "On passe en SCM.", "Passage en SCM.", "SCM actif.", "Mode combat spatial prêt.", "Retour en SCM.", "SCM engagé.", "On passe en manœuvre.", "SCM, boucliers et armes disponibles.", "~SCM. Prêt à jouer des coudes.", "~Mode SCM. Je sens que ça va chauffer."],
  v_set_guns_mode: ["Mode combat. Armes prêtes.", "Armes prêtes.", "Mode armes.", "Canons parés.", "Armement actif.", "On passe en combat.", "Armes en ligne.", "Prêt au tir.", "Système d'armes actif.", "Mode combat engagé.", "~Armes prêtes. Montre-leur.", "~Canons parés. Essaie de toucher autre chose que les astéroïdes."],
  v_set_scan_mode: ["Mode scan.", "Scanner prêt.", "Scanner actif.", "Passage en mode scan.", "On scanne.", "Détection en cours.", "Mode scanner.", "Je balaie les alentours.", "Capteurs en mode scan.", "~Mode scan. Voyons ce qui se cache.", "~Scanner prêt. Je suis tout yeux."],
  v_set_mining_mode: ["Mode minage.", "Laser de minage prêt.", "On passe en minage.", "Mode extraction.", "Minage actif.", "Tête de minage prête.", "Laser prêt, surveille la chaleur.", "Mode minage engagé.", "Prêt à fracturer.", "~Mode minage. Les rochers n'ont qu'à bien se tenir.", "~Minage. Doucement avec la puissance."],
  v_set_salvage_mode: ["Mode salvage.", "Récupération prête.", "On passe en salvage.", "Mode récupération.", "Têtes de récupération actives.", "Salvage engagé.", "Prêt à gratter les coques.", "Mode récupération actif.", "~Salvage. Les épaves sont à nous.", "~Mode récupération. Rien ne se perd."],
  v_set_flight_mode: ["Mode vol.", "Retour au pilotage.", "On reprend le vol.", "Mode pilotage.", "Les commandes sont à toi.", "Mode vol actif.", "Pilotage normal.", "Retour aux commandes.", "~Mode vol. À toi de jouer.", "~On reprend les choses sérieuses."],
  v_toggle_qdrive_engagement: ["Saut quantique engagé.", "Quantum enclenché.", "On saute.", "Saut lancé.", "Moteur quantique engagé.", "C'est parti pour le saut.", "Saut quantique.", "Quantum lancé, accroche-toi.", "Départ en quantique.", "Le saut commence.", "~Quantum. À tout à l'heure, le reste de l'univers.", "~Saut lancé. Ne touche à rien pendant le voyage."],
  v_set_quantum_mode: ["Mode quantum.", "Moteur quantique prêt.", "Passage en mode quantum.", "Quantum en préparation.", "Mode quantique actif.", "Choisis ta destination.", "Quantum en charge.", "Prêt à viser une destination.", "~Mode quantum. Dis-moi où on file.", "~Quantum prêt. L'univers n'attend que nous."],
  v_invoke_ping: ["Ping envoyé.", "Ping radar.", "Impulsion radar.", "Je balaie.", "Ping parti.", "Impulsion envoyée.", "Balayage radar.", "Ping lancé, j'écoute.", "Écho en attente.", "~Ping. Toc toc, qui est là ?", "~Impulsion envoyée. Discrétion zéro."],
  v_starmap: ["J'ouvre la carte.", "La carte est à toi.", "Carte ouverte.", "~La carte. Ne te perds pas dedans."],
  v_light_amplification_on: ["Vision nocturne.", "Amplification allumée.", "Vision de nuit active.", "J'éclaire la verrière.", "Amplification lumineuse.", "Vision nocturne en route.", "On y voit dans le noir.", "~Vision nocturne. Plus d'excuse pour rater le pad."],
  v_light_amplification_off: ["Vision nocturne coupée.", "Amplification éteinte.", "Vision de nuit coupée.", "Retour à la normale.", "Amplification coupée.", "Fin de la vision nocturne.", "~Vision nocturne coupée. Tes yeux te remercient."],
  toggle_flashlight: ["Lampe.", "C'est fait.", "Lampe torche.", "Lumière.", "Lampe basculée.", "Voilà ta lampe.", "Torche.", "~Lampe. Gare aux monstres.", "~Lumière. Les grottes n'ont qu'à bien se tenir."],
  toggleEquipHelmet: ["Casque.", "C'est fait.", "Casque basculé.", "Ton casque.", "Voilà pour le casque.", "Casque ajusté.", "Fait pour le casque.", "~Casque. Ta coiffure est sauve.", "~Casque. Il te va bien, entre nous."],
  visor_wipe: ["Visière propre.", "Je nettoie la visière.", "Visière essuyée.", "Comme neuve.", "On y voit mieux.", "Visière nette.", "Coup de chiffon.", "~Visière propre. Arrête de mettre tes doigts dessus.", "~Nettoyée. Tu faisais quoi, avec, au juste ?"],
  mobiglas: ["MobiGlas.", "Voilà ton mobiGlas.", "MobiGlas basculé.", "Ton mobiGlas.", "C'est fait.", "Écran du mobiGlas.", "~MobiGlas. Encore les contrats ?", "~MobiGlas. Ne passe pas la nuit dessus."],
  v_vtol_on: ["VTOL actif.", "Mode vertical.", "VTOL engagé.", "Poussée verticale.", "Moteurs en vertical.", "VTOL en route.", "Décollage vertical prêt.", "~VTOL. On fait l'hélicoptère."],
  v_vtol_off: ["VTOL coupé.", "Retour en poussée normale.", "VTOL désactivé.", "Fin du mode vertical.", "Moteurs en position normale.", "VTOL rangé.", "~VTOL coupé. On redevient un avion."],
  v_ifcs_vector_decoupling_toggle: ["Découplé.", "Mode découplé basculé.", "Découplage basculé.", "Vol découplé.", "Assistance de vol basculée.", "Inertie à toi.", "~Découplé. Attention aux tête-à-queue.", "~Découplé. Montre-moi tes figures."],
  v_flightready: ["Systèmes en route.", "Prêt au vol.", "Démarrage du vaisseau.", "Tout s'allume.", "Systèmes en ligne.", "Moteurs en préchauffe.", "Séquence de démarrage.", "Le vaisseau se réveille.", "Alimentation générale.", "Mise sous tension.", "~Prêt au vol. Enfin un peu d'action.", "~Systèmes en route. Le café aussi, j'espère."],
  // Énergie
  "pw.wpn": ["Énergie aux armes.", "Plus de jus aux armes.", "Armes prioritaires.", "Puissance aux canons.", "Les armes passent en premier.", "Énergie basculée sur l'armement.", "Canons gonflés à bloc.", "~Énergie aux armes. Fais-les danser.", "~Armes à fond. Vise juste."],
  "pw.shd": ["Énergie aux boucliers.", "Boucliers renforcés.", "Boucliers prioritaires.", "Puissance aux boucliers.", "On se protège.", "Énergie basculée sur les boucliers.", "Défense renforcée.", "~Boucliers d'abord. Sage décision.", "~Boucliers à fond. Je tiens à toi."],
  "pw.eng": ["Énergie aux moteurs.", "Plus de poussée.", "Moteurs prioritaires.", "Puissance aux propulseurs.", "On accélère.", "Énergie basculée sur la propulsion.", "Propulseurs gonflés.", "~Moteurs à fond. On file.", "~Plus de poussée. Accroche-toi."],
  "pw.reset": ["Énergie rééquilibrée.", "Répartition par défaut.", "Tout est équilibré.", "Puissance répartie.", "Retour à l'équilibre.", "Énergie remise à plat.", "~Équilibre retrouvé. Comme moi, presque."],
  // Boucliers, missiles, à pied, musique
  "shields.front": ["Boucliers à l'avant.", "Tout devant.", "Protection avant.", "Boucliers vers l'avant.", "Face à l'ennemi.", "Avant renforcé.", "Bouclier frontal.", "Je blinde l'avant.", "Nez protégé.", "Boucliers devant.", "~Boucliers devant. On fonce.", "~Tout à l'avant. Charge !"],
  "shields.back": ["Boucliers à l'arrière.", "Tout derrière.", "Protection arrière.", "Boucliers vers l'arrière.", "On couvre nos arrières.", "Arrière renforcé.", "Je blinde l'arrière.", "Queue protégée.", "Boucliers derrière.", "Dos couvert.", "~Boucliers derrière. On prend la fuite avec style.", "~Arrière blindé. Repli élégant."],
  "shields.left": ["Boucliers à gauche.", "Tout à gauche.", "Protection à gauche.", "Boucliers sur le flanc gauche.", "Je blinde la gauche.", "Flanc gauche renforcé.", "Bouclier à bâbord.", "Côté gauche couvert.", "Gauche protégée.", "Boucliers côté gauche.", "~À gauche toute. Pour les boucliers, hein.", "~Flanc gauche blindé. Présente-leur ce profil."],
  "shields.right": ["Boucliers à droite.", "Tout à droite.", "Protection à droite.", "Boucliers sur le flanc droit.", "Je blinde la droite.", "Flanc droit renforcé.", "Bouclier à tribord.", "Côté droit couvert.", "Droite protégée.", "Boucliers côté droit.", "~À droite. Ton meilleur profil.", "~Flanc droit blindé. Qu'ils essaient."],
  "brake.on": ["Frein serré.", "Je serre le frein.", "Frein à main serré.", "On ne bouge plus.", "Vaisseau immobilisé.", "Je tiens la position.", "Frein engagé.", "Position tenue.", "Arrêt.", "C'est serré.", "~Frein serré. On fait du camping ?", "~On ne bouge plus. Souris."],
  "brake.off": ["Frein desserré.", "Je lâche le frein.", "Frein à main desserré.", "Vaisseau libéré.", "On peut bouger.", "Frein relâché.", "C'est lâché.", "Libre de manœuvre.", "Position quittée.", "Plus de frein.", "~Frein lâché. En avant.", "~C'est lâché. Doucement, tout de même."],
  "shields.reset": ["Boucliers équilibrés.", "Boucliers répartis.", "Protection égale partout.", "Boucliers remis à plat.", "Répartition des boucliers par défaut.", "Boucliers tout autour.", "Protection uniforme.", "Boucliers recentrés.", "Équilibre des boucliers.", "~Boucliers équilibrés. Prête à tout.", "~Partout pareil. Pas de jaloux."],
  "missiles.mode": ["Missiles.", "Mode missiles.", "Lanceurs prêts.", "Missiles parés.", "Verrouillage disponible.", "Missiles en ligne.", "Prête à verrouiller.", "Lanceurs actifs.", "Missiles armés.", "~Missiles. Choisis bien ta cible.", "~Mode missiles. Ça va faire du bruit."],
  "missiles.type": ["Type de missile changé.", "Autre missile.", "Changement de missile.", "Nouveau type sélectionné.", "Missile suivant.", "Autre modèle.", "Type changé.", "Je change de munition.", "Missile sélectionné.", "~Autre missile. Toujours aussi explosif."],
  "missiles.more": ["Un de plus.", "Un missile de plus.", "Salve augmentée.", "Un autre en charge.", "Encore un.", "Plus un.", "Salve renforcée.", "Un missile ajouté.", "Deux fois plus de raisons de fuir.", "~Un de plus. Quelle gourmandise."],
  "=media_next": ["Morceau suivant.", "Suivant.", "On change de morceau.", "Au suivant.", "Piste suivante.", "On passe.", "Morceau d'après.", "Changement de piste.", "~Suivant. Celui-là ne te plaisait pas, hein ?", "~On zappe."],
  "=media_prev": ["Morceau précédent.", "Précédent.", "On revient en arrière.", "Piste précédente.", "On réécoute.", "Celui d'avant.", "Retour au morceau d'avant.", "~Précédent. Tu l'aimais tant que ça ?", "~On remet ça."],
  "musique.pause": ["En pause.", "Pause.", "Je mets en pause.", "Musique en pause.", "On fait silence.", "C'est en pause.", "~En pause. J'aimais bien, pourtant."],
  "musique.lecture": ["C'est reparti.", "Lecture.", "La musique reprend.", "Je relance.", "On remet le son.", "Et ça repart.", "~C'est reparti. Le silence me pesait."],
  "=media_play": ["C'est fait.", "Musique.", "Lecture basculée.", "Voilà pour la musique.", "Musique basculée.", "Le son.", "Lecture.", "Voilà.", "~Musique. Je fredonne avec toi.", "~Le silence ou la fête, à toi de voir."],
  tool: ["Multitool.", "Voilà ton multitool.", "Multi-outil en main.", "Outil prêt.", "Multitool sorti.", "Ton outil.", "Outil en main.", "Le multitool est à toi.", "~Multitool. Toujours à bricoler.", "~Outil prêt. Répare, ne casse pas."],
  heal: ["Je te soigne.", "Soin.", "Injection.", "Je te remets d'aplomb.", "Soin en cours.", "Médicaments administrés.", "Je te rafistole.", "Piqûre faite.", "Soin injecté.", "Ça va aller.", "~Je te soigne. Encore. Tu le fais exprès ?", "~Soin. Arrête de te faire mal."],
  w1: ["Arme principale.", "Fusil en main.", "Arme principale prête.", "Ton fusil.", "Principale sortie.", "Fusil prêt.", "Arme en main.", "Principale.", "~Arme principale. Ça va secouer.", "~Le gros calibre."],
  w2: ["Arme secondaire.", "Secondaire en main.", "Arme secondaire prête.", "Secondaire.", "Deuxième arme.", "Secondaire sortie.", "Arme de secours prête.", "~Arme secondaire. Plan B.", "~Secondaire. Toujours un plan de rechange."],
  w3: ["Pistolet.", "Arme de poing.", "Pistolet en main.", "Pistolet prêt.", "Ton pistolet.", "Arme de poing sortie.", "Pistolet sorti.", "~Pistolet. Petit mais efficace.", "~Pistolet. Pour les conversations rapprochées."],
  // Utilitaires
  "util.center": ["Vue recentrée.", "C'est recentré.", "Recentré.", "Regard remis droit.", "Vue remise au centre.", "Tête recentrée.", "~Recentré. Tu regardais où, au juste ?"],
  "util.clip": [`~${HOP}`, "Clip enregistré.", "C'est dans la boîte.", "Clip pris.", "Moment sauvegardé.", "Clip gardé.", "~Clip enregistré. Celui-là, on le montrera.", "~Dans la boîte. Pour la postérité."],
};
