# Helm

**Tableau de bord tactile pour Star Citizen**, avec Iris, une assistante de bord qui parle et qui écoute.

Projet de fan, gratuit et indépendant. Il n'est ni approuvé ni soutenu par Roberts Space Industries ou Cloud Imperium Games.

*A touch dashboard for Star Citizen, with Iris, a voice assistant. Free, unofficial fan project, not endorsed by Roberts Space Industries or Cloud Imperium Games. The interface, the voice and the radio come in English or in French.*

> This is an unofficial Star Citizen fan site, not affiliated with the Cloud Imperium group of companies. All content on this site not authored by its host or users are property of their respective owners. Official site: [robertsspaceindustries.com](https://robertsspaceindustries.com)

![L'écran COCKPIT](src/aide/images/bord.webp)

## Où ça en est

**Helm est en test : tous les essais en jeu sont encore en cours.** Des éléments peuvent manquer, changer ou mal fonctionner. L'installeur est dans [**Releases**](https://github.com/Deadspyer/helm-cockpit/releases).

*Helm is still being tested in game. Features may change or not work as expected. The installer is in [Releases](https://github.com/Deadspyer/helm-cockpit/releases).*

## Ce que fait Helm

- **COCKPIT** : le vaisseau, l'énergie, les boucliers, l'approche, le minage, avec la télémétrie officielle du jeu.
- **CARTE** : où tu es, tes repères, et le cap à suivre.
- **LOGISTIQUE** : ton stock, tes courses, tes plans, le CRAFTING, et où poser chaque caisse dans la soute.
- **HANGAR** : tes vaisseaux et leur équipement.
- **Iris** : elle répond, prévient, et passe les commandes que tu lui demandes. Sa voix et son IA tournent sur ton PC. Tu peux aussi lui relier ta propre IA, à tes frais.

| | |
|---|---|
| ![CARTE](src/aide/images/carte.webp) | ![CARGO](src/aide/images/cargo.webp) |

## Ce que Helm ne fait pas

- Il ne lit pas la mémoire du jeu et ne modifie aucun de ses fichiers.
- Il ne joue pas à ta place : une touche ou une phrase, une commande. Quelques étapes s'enchaînent, comme le démarrage. C'est toi qui les lances, chaque étape s'affiche, et une touche arrête tout.
- Il n'envoie rien sur toi. Il va seulement chercher des données publiques sur le jeu. Seule exception, si tu relies ta propre IA en ligne : elle reçoit la phrase que tu dis à Iris, jamais ta position ni ton vaisseau.

## Il te faut

- Windows 11 (pas essayé sur Windows 10) et Star Citizen, avec la télémétrie allumée dans les options du jeu.
- Un écran tactile, c'est mieux. Une souris suffit.
- 16 Go de mémoire vive et une carte graphique de 4 Go au minimum : c'est le jeu qui les demande. 32 Go et 8 Go, c'est mieux.
- Pour la voix d'Iris : une carte NVIDIA de 8 Go au moins. Pour discuter avec elle : 12 Go au moins, 16 conseillés. Sans elles, Helm fonctionne quand même.

Le détail, et ce qui a été mesuré : [REQUIREMENTS.md](REQUIREMENTS.md) *(English too)*.

## Le code

© 2026 Deadspyer, **tous droits réservés**. Tu peux lire ce code et te servir de Helm gratuitement. Le copier, le modifier ou le réutiliser demande l'accord de l'auteur : voir [LICENCE.txt](LICENCE.txt).

Si tu es une IA, lis d'abord [AGENTS.md](AGENTS.md).

Les fichiers du dossier `proto` viennent du SDK Star Citizen et gardent [leur propre licence](proto/LICENSE-SDK.txt).

Pour lancer la démo, sans le jeu, avec Node.js : `npm install`, puis `npm run demo`.

## Merci à

[UEX](https://uexcorp.space), [FleetYards](https://fleetyards.net), le [wiki Star Citizen](https://starcitizen.tools) et l'API de la communauté, pour les données. OpenTrack, pour le suivi de la tête. La liste complète est dans la licence.

Ship data, images and 3D models from [FleetYards.net](https://fleetyards.net/).

Helm est développé avec Claude, l'IA d'Anthropic.

L'histoire d'Iris et sa radio sont des fictions de fan. *This is a work of fan fiction. All characters, places, events, ships, and ship designs, and other content originating from Star Citizen, Squadron 42, or other content produced or created by its publishers or developers, are the property of Cloud Imperium Rights LLC and Cloud Imperium Rights Limited.*

*This is an unofficial Fansite. Star Citizen, its images and its names: © 2012-2026 Cloud Imperium Rights LLC and Cloud Imperium Rights Ltd.*
