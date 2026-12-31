@groupe Comprendre

# Accueil

Ce wiki explique comment Helm est construit, comment il fonctionne et pourquoi. Il s'adresse à une personne qui doit reprendre le code ou y ajouter quelque chose.

Helm est un tableau de bord tactile pour Star Citizen. Il tourne sur un deuxième écran, à côté du jeu. Il affiche l'état du vaisseau, envoie des commandes quand on touche un bouton, et fait parler Iris, l'assistante de bord.

> [!licence] Lire ce wiki ne donne aucun droit sur le code
> Le code de Helm est protégé : voir `LICENCE.txt`, à la racine. Pour l'analyser, le modifier ou le réutiliser, il faut l'accord de Deadspyer et sa phrase secrète. Elle se vérifie avec `node licence/phrase.js verifier`.

## Helm en chiffres

{{chiffres}}

## Par où commencer

| Tu veux | Va voir |
|---|---|
| Comprendre l'ensemble en dix minutes | [Architecture](#architecture), puis [Lien avec le jeu](#lien-avec-le-jeu) |
| Savoir pourquoi c'est fait comme ça | [Choix techniques](#choix-techniques) |
| Lancer Helm depuis les sources | [Développer](#developper) |
| Ajouter un bouton, un réglage ou un écran | [Recettes](#recettes) |
| Changer un texte affiché ou dit | [Les deux langues](#les-deux-langues) |
| Trouver le bon fichier | [Fichiers](#fichiers), ou la recherche en haut à gauche |
| Savoir ce qu'un changement peut toucher | [Dépendances](#dependances) |

## Les quatre idées à retenir

1. **Une touche = une commande.** Rien ne part vers le jeu sans un geste ou une phrase du joueur. Tout le code est organisé autour de cette règle.
2. **La télémétrie ne fait que de l'affichage.** Elle change un écran, une alerte ou une phrase d'Iris. Elle ne déclenche jamais une action.
3. **Tout reste sur le PC.** Voix, écoute, IA et mémoire tournent en local.
4. **Le jeu passe d'abord.** Quand Star Citizen tourne, Helm ralentit ce qu'il peut.

# Architecture

Helm est une application Electron. Elle a deux moitiés qui ne se mélangent pas : le processus principal, qui a accès à Windows, et la page, qui n'a accès à rien d'autre qu'à une liste de fonctions.

<div class="arch">
<div class="bx jeu"><b>Star Citizen</b><span>Service de télémétrie local</span><span>Game.log et actionmaps.xml, en lecture seule</span></div>
<div class="lk"><i>gRPC</i><small>127.0.0.1:2942</small></div>
<div class="bx main"><b>Processus principal</b><code>src/main</code><span>Un service par sujet : télémétrie, touches, voix, stock, Discord…</span><span>Base SQLite, secrets, fichiers</span></div>
<div class="lk"><i>IPC</i><small>src/preload.js</small></div>
<div class="bx page"><b>Page</b><code>src/ui</code><span>Écrans, hologramme, Iris</span><span>Aucun accès à Node ni à Windows</span></div>
<div class="bx sous"><b>Programmes d'appoint</b><span>PowerShell : touches, capteurs, lecture d'écran, volumes, suivi de la tête</span><span>Whisper, Ollama, et Python pour la voix</span></div>
</div>

## Le processus principal

`src/main/index.js` crée la fenêtre, démarre les services et les relie à la page. Il ne contient presque pas de logique : chaque sujet a son fichier dans `src/main/services`.

- Un service est une classe qui émet des événements. Elle ne connaît ni la page ni les autres services, sauf ceux qu'on lui passe à la création.
- `index.js` écoute ces événements et les envoie à la page avec `send("canal", données)`.
- La page appelle un service par `handle("canal", fonction)`. Une erreur ne remonte jamais en exception : la page reçoit `{ ok: false, msg }`.

## Le pont

`src/preload.js` expose `window.helm`. C'est la liste complète de ce que la page peut demander. Un canal qui n'y figure pas n'existe pas pour elle. La liste est dans [Canaux](#canaux).

## La page

| Dossier | Rôle |
|---|---|
| `src/ui/app.js` | La coque : menu, barre du haut, colonne de droite, chargement des écrans |
| `src/ui/core` | Les outils communs : état partagé, gestes, fenêtres, contexte de jeu, Iris, voix |
| `src/ui/modules` | Un fichier par écran, chargé à sa première ouverture |
| `src/ui/data` | Les textes d'Iris, les listes de commandes, les données de minage |
| `src/ui/styles` | Quatre feuilles de style : socle, coque, écrans, COCKPIT |

Il n'y a ni framework ni étape de compilation. Le navigateur charge directement les modules JavaScript du dossier. C'est ce qui permet le rechargement immédiat en développement.

## Les programmes d'appoint

Certaines choses ne se font pas bien depuis Node. Helm lance alors un petit programme, qui reste ouvert et répond ligne par ligne, en JSON.

| Programme | Ce qu'il fait |
|---|---|
| `keys.ps1` | Envoie les touches comme un vrai clavier. Pendant une ligne de chat, retient celles du joueur, puis les rend au jeu |
| `sys-reader.ps1` | Lit la carte graphique et les capteurs de HWiNFO ou d'Afterburner, et signale une copie faite avec le jeu devant |
| `helm-cout.ps1` | Mesure ce que prennent Helm et les programmes qu'il a ouverts. Lit d'abord les modèles du matériel et leurs fréquences. Seulement pendant un rapport de diagnostic |
| `ocr.ps1` | Photographie une petite zone de l'écran et y lit du texte, avec l'outil intégré à Windows |
| `audio-mixer.ps1` | Règle les volumes de Windows, et commande la lecture |
| `ft-writer.ps1` | Publie la position de la tête pour le jeu |
| `barre-taches.ps1` | Cache la barre des tâches sur l'écran de Helm, et la rend à la fermeture |
| `qwen-serveur.py` | Fabrique la voix d'Iris et des stations |
| Whisper | Transforme la parole en texte, port 11436 (11437 en jeu) |
| Ollama | Fait tourner l'IA de conversation, port 11435 |

Garder ces programmes ouverts évite de payer leur démarrage à chaque demande.

# Démarrage et arrêt

## Au lancement

:::flux
Une seule instance | Un second lancement montre la fenêtre déjà ouverte
Base et réglages | helm.db, puis les secrets
Fenêtre | Sur l'écran tactile trouvé
Services | Télémétrie, touches, capteurs, voix…
Page | app.js construit la coque
Suite différée | Voix, Whisper et IA, quelques secondes après
:::

L'écran est choisi par `pickDisplay` : celui du réglage, sinon l'écran secondaire tactile, sinon le plus petit écran secondaire.

**Première image.** La page prévient quand elle a dessiné (`app:peint`). Rien au bout de 3 s ? Helm réaffiche sa fenêtre, trois fois au plus, et l'écrit dans le journal (`veilleDessin`). C'est pour l'écran noir vu une fois après une réinstallation.

**Les données, avant d'ouvrir.** `services/ajour.js` regarde si les packs (radio, phrases d'Iris) et les données du jeu ont changé, et ne reprend que ce qui a bougé. L'écran de démarrage attend les petites lectures, jamais longtemps. Dès qu'un gros morceau commence, Helm s'ouvre et la suite se fait derrière. Un message dit ce qui a changé. Sans réseau, rien n'attend.

Les éléments lourds attendent volontairement : 4 s pour préparer les annonces fixes de la voix, 6 s pour Whisper et l'IA. L'écran s'affiche donc sans les attendre.

## Le mode démo

Il n'existe que dans le dossier des sources, en ligne de commande : l'application installée ignore `--demo` et ne contient pas `mock`.

`--demo` lance un faux jeu, `mock/mock-server.js`. Il parle le même protocole que le vrai : le reste de Helm ne voit pas la différence. La démo a sa propre base (`helm.demo.db`), ses propres réglages et un stock temporaire. Aucune touche n'est envoyée.

Passer de la démo au jeu relance Helm. La nouvelle instance s'ouvre cachée, au même endroit. L'ancienne ne se retire qu'une fois la nouvelle affichée, pour qu'on ne voie pas de trou.

## À la fermeture

`core/quitter.js` ouvre la même fenêtre depuis le menu et depuis RÉGLAGES. Iris a un mot à l'ouverture, et un autre si le joueur reste. S'il part, elle finit sa phrase, deux secondes et demie au plus, pendant que l'écran s'efface.

`stopServices` arrête les services un par un, dans un `try` chacun : un service bloqué n'empêche pas les autres de s'arrêter. La touche du frein à main est relâchée, même si Helm plante (voir [Pièges connus](#pieges-connus)). HWiNFO, que Helm a ouvert, est fermé par sa tâche Windows « HWiNFO arret ».

# Lien avec le jeu

## Recevoir

Star Citizen propose un service de télémétrie local, décrit par les fichiers `.proto` du SDK. Helm s'y connecte avec la passphrase créée dans les options du jeu. Il la trouve tout seul : le jeu la range dans le profil du joueur (`attributes.xml`), et `services/jeu.js` la relit à chaque connexion, en lecture seule. Elle n'est ni recopiée, ni affichée, ni écrite dans les logs. Celle saisie dans Réglages ne sert que si le jeu n'en donne pas. Si l'adresse du jeu est sur un autre PC, la passphrase trouvée ici ne lui est jamais envoyée.

:::flux
Jeu | Un flux continu d'images de télémétrie
telemetry.js | Se connecte et se reconnecte tout seul
index.js | 20 envois par seconde au plus
store.js | Garde la dernière image
bus « frame » | Prévient l'écran affiché, Iris, les alertes
:::

- Si le jeu est fermé, Helm réessaie après 0,5 s, puis de plus en plus lentement, jusqu'à 5 s.
- Hors ligne, l'écran dit pourquoi : jeu pas lancé, jeu qui charge, ou télémétrie coupée dans ses options. `telemetry.js` croise le programme vu par `perf.js` et le réglage lu dans `attributes.xml`.
- Les titres affichés sont dans `core/etat-jeu.js` : jeu fermé, le jeu charge, télémétrie coupée, liaison perdue.
- La liste des commandes acceptées est redemandée jusqu'à ce qu'elle arrive, puis à chaque changement de siège. Sans liste, aucun bouton n'est bloqué : le jeu refuse lui-même, et son refus va dans le journal.
- **Un état que le jeu n'envoie pas n'est jamais pris pour un « non ».** Un réglage coupé arrive avec `enabled` à faux : c'est son état, pas une interdiction.
- Les images en trop sont sautées. Les événements du jeu, eux, sont mis de côté et partent avec l'image suivante : aucun ne se perd.
- `diagnose` teste la connexion étape par étape. Il retrouve le bon port sans jamais envoyer la passphrase : sans elle, la télémétrie du jeu répond « non authentifié », et c'est à cela qu'on la reconnaît.

## Envoyer

:::flux
Ton doigt | core/touch.js reconnaît le geste
fire() | core/game.js, seul point de départ
preload.js | telemetry.trigger
telemetry.js | TriggerGameAction
Jeu | Accepte ou refuse
:::

Quand le jeu a une commande officielle pour l'action, Helm l'utilise. Sinon, il envoie la touche du clavier réglée par le joueur, par `services/keys.js` : énergie, boucliers, missiles, chat, émotes.

- `fire()` bloque la même action pendant 250 ms, car le jeu refuse les répétitions trop rapides.
- La demande de décollage passe par `core/depart.js` : posé, sans le plein ou avec une coque abîmée, la première est retenue. Rien ne part tout seul ensuite, il faut une nouvelle demande du joueur.
- Une action risquée demande un appui maintenu : 0,6 s, ou 1,5 s si elle est dangereuse.
- Une action que le jeu ne propose pas reste affichée, mais verrouillée.
- Avant d'écrire dans le chat ou la console, Helm remet Star Citizen au premier plan. S'il n'y arrive pas, rien ne part : le texte irait dans une autre fenêtre.
- La console n'accepte que deux commandes connues, vérifiées par `keys.js`.

## Refaire ses touches

L'onglet MES BINDS de TOUCHES aide à refaire ses touches après une remise à zéro. Helm lit le fichier du jeu, il ne l'écrit jamais.

- Au premier lancement, `services/binds.js` garde une photo du profil actif dans le dossier de données de Helm : c'est le départ. Un profil exporté peut aussi servir de départ.
- `data/binds-ordre.js` contient l'ordre des sections, les noms en français et les idées de touches. Il compare le départ au profil actuel.
- Une action se coche dès qu'une touche est enregistrée par le jeu. Le joueur peut aussi la cocher à la main, ou l'écarter avec PAS BESOIN.
- Quand une action a changé de section entre deux versions du jeu, elle est retrouvée par son nom.

## Ce que le jeu ne dit pas

| Il manque | Helm fait |
|---|---|
| La signature radar et le contenu d'un rocher | Lit une petite zone de l'écran (OCR), tracée une fois par le joueur. Une zone aux commandes, une autre en tourelle |
| La répartition de l'énergie | La fait recopier par le joueur, un état en SCM et un en NAV, puis suit ses appuis. Rien n'est inventé |
| Les travaux de raffinerie | Lit l'écran du terminal, à la demande |
| Les messages affichés par le jeu | Lit `Game.log`, en lecture seule |
| Les touches du joueur | Lit `actionmaps.xml` ou un profil exporté, en lecture seule |
| L'équipement monté sur le vaisseau | Le demande une fois, puis le retient par vaisseau |
| Le rang auprès des factions | Le laisse régler à la main, puis ajoute les points des missions réussies, lues dans `Game.log` (`services/reputations.js`, `core/reputation.js`) |
| Les plans gardés ou perdus à une mise à jour du jeu | Compare la version du jeu (`services/majjeu.js`), prévient, et laisse vérifier ou tout décocher |
| Les plans reçus avant Helm | Les retrouve dans les journaux que le jeu garde, et laisse cocher |
| Ce que le joueur a laissé dans chaque station, et ce qu'il porte | Suit ses gestes dans `Game.log` (`services/inventaire.js`). Le fond du sac n'y est pas |

Helm ne lit jamais la mémoire du jeu et ne modifie jamais ses fichiers.

# Interface

## Un écran est un module

Chaque fichier de `src/ui/modules` qui correspond à un écran exporte le même objet :

```js
export default {
  id, title, icon, accent,
  mount(el) {},   // construit l'écran, une seule fois
  show(opts) {},  // l'écran devient visible
  hide() {},      // l'écran est quitté
  frame(f) {},    // nouvelle image de télémétrie, seulement s'il est affiché
};
```

`app.js` tient la liste des écrans dans `SPACES`. Il charge un module à sa première ouverture. Si un module plante, son erreur s'affiche à sa place et le reste de Helm continue.

| Écran | Fichier | Contenu |
|---|---|---|
| PC | `modules/pc.js` | Processeur, carte graphique, mémoire, températures, volumes |
| COCKPIT | `modules/bord.js` | Le vaisseau à gauche, dix pages à droite |
| LOGISTIQUE | `modules/logistique.js` | Les onglets et la recherche commune. Il ouvre les écrans ci-dessous |
| … la recherche | `modules/logistique-prix.js` | Où acheter et où vendre, côte à côte (`partout`, dans `services/prix.js`) |
| … STOCK, RAFFINERIE | `modules/stock.js`, `modules/objets.js` | Ressources notées, lieux, réservations, raffinerie, et objets lus dans le journal |
| … COURSES | `modules/courses.js`, `core/courses.js` | La liste unique, le trajet, et les phrases « ajoute… à ma liste » |
| … CRAFTING | `modules/fab.js`, `modules/planif.js`, `core/recette.js` | Recettes et qualités, ce qu'elles changent, planification, missions |
| … RÉPUTATION | `modules/reputation.js`, `core/reputation.js` | Une ligne par échelle, un segment par rang, et ce que le suivant ouvre |
| … CARGO | `modules/cargo.js`, `modules/livraison.js`, `core/cargo.js` | La tournée des missions de transport et des transports du joueur, et la soute en 3D. Pas sur la tablette |
| HANGAR | `modules/hangar.js` | Les vaisseaux du compte RSI en 3D, leur valeur, leurs prêts. Module d'installation |
| CARTE | `modules/carte.js`, `modules/repere.js` | Les trois systèmes, leurs planètes et leurs lieux, le jour et la nuit, et les repères du joueur |
| TOUCHES | `modules/touches.js` | Touches du jeu et raccourcis de Helm. Affiché dans RÉGLAGES › Star Citizen |
| RÉGLAGES | `modules/reglages.js` | Tous les réglages, au doigt |

Discord, Spotify et les volumes s'ouvrent en fenêtre, par-dessus l'écran en cours.

## L'état et les messages

- `core/store.js` contient l'état partagé : dernière image, connexion, réglages, capteurs.
- `core/util.js` contient `bus`, un petit système de messages. Un module annonce (`bus.emit`), les autres écoutent (`bus.on`). Ils n'ont pas besoin de se connaître.
- `S("voice.volume", 0.7)` lit un réglage. `setSetting(chemin, valeur)` l'écrit.
- `mem` retient les petits choix d'affichage, comme le dernier onglet ouvert.

## Changer d'écran tout seul

`core/context.js` déduit la situation de la télémétrie : à pied, aux commandes, en approche, en saut, en combat… Chaque situation correspond à un écran et à une vue.

Helm ne change d'écran que si on ne l'a pas touché depuis 20 s. Sinon, un point clignote sur l'onglet conseillé. Un choix fait au doigt dans COCKPIT tient 30 s.

En vol, COCKPIT a deux états, et c'est le train qui décide : sorti, APPROCHE ; rentré, VOL. L'altitude ne compte pas. Les boutons communs gardent leur place d'une page à l'autre.

## Le toucher

`core/touch.js` fournit tous les gestes. N'utilise pas `click`.

| Fonction | Geste |
|---|---|
| `tap` | Appui court |
| `onTap` | Un seul écouteur pour toute une liste |
| `hold` | Appui maintenu, avec remplissage visible |
| `longPress` | Appui long |
| `swipe` | Glisser |

Un contact de moins de 20 ms est ignoré : c'est un parasite de la dalle, pas un doigt.

Un appui maintenu ne compte que si un seul contact est posé. Un deuxième contact, même parasite, l'annule : sinon, une action protégée pourrait partir doigt levé.

## Les tailles

L'écran de référence est une dalle de 12,3 pouces en 1920 × 720. La page y mesure 133 × 50 rem, et un rem vaut 14,4 px.

- Aucun texte sous 1,1 rem (16 px).
- Aucun bouton sous 3,2 rem (46 px).
- Les touches de jeu font au moins 60 px.

## Les thèmes

Toutes les couleurs sont des variables CSS, posées dans `styles/base.css`. `core/theme.js` les remplace selon le vaisseau.

| Fichier | Rôle |
|---|---|
| `data/themes.js` | Une ligne par thème : fond, couleur vive, liseré, motif, arrondi |
| `data/marques.js` | Du nom du vaisseau à sa marque |
| `core/theme.js` | Applique le thème, et revient à celui de Helm 30 s après la descente |
| `build/themes.mjs` | Contrôle que chaque thème reste lisible |

Le vert, le jaune et le rouge des alertes ne changent jamais. Réglages › Écran et démarrage : `display.themeShip` suit le vaisseau, `display.theme` est le choix du joueur.

## L'hologramme

`modules/hologram.js` affiche le vaisseau avec three.js. Le modèle vient de FleetYards, téléchargé au changement de vaisseau puis gardé sur le PC. La correspondance entre le nom du jeu et la fiche FleetYards est faite par `match`, dans `services/fleetyards.js`.

Rien n'est chargé tant que COCKPIT n'est pas ouvert. Deux minutes après l'avoir quitté, les modèles sont libérés (`vide`), et la mémoire de la carte graphique est rendue au jeu. Au retour, le vaisseau piloté est rechargé depuis le PC.

En atmosphère, le vaisseau penche comme le manche. `core/manche.js` lit la position du manche sans rien envoyer.

Le chargement d'un modèle et son éclairage sont dans `modules/modele3d.js`, partagés avec l'écran HANGAR.

## Mon hangar

- **Le fichier.** `services/hangar.js` lit `shiplist.json`, exporté par le joueur avec l'extension Star Citizen Hangar XPLORer. Helm ne se connecte jamais au site RSI et n'utilise ni compte ni session. Seuls le nom, la marque, l'assurance, la date et le prix sont gardés, dans `hangar/hangar.json`.
- **L'extension** est reconnue à son dossier dans le navigateur. Rien n'y est ouvert.
- **Les fiches** (prix, prêts, tailles, images) viennent de FleetYards, par `matchNom` dans `services/fleetyards.js`.
- **Les couleurs.** Les modèles de FleetYards n'en ont pas. `peinture`, dans `modules/modele3d.js`, projette sur la coque ses vues de dessus, de côté et de face (`helm://vues/<fiche>.dessus.webp`, `.cote`, `.face`), gardées sur le PC. Le côté droit est le miroir du gauche. Le dessous et l'arrière prennent la teinte voisine. Sans ces vues, ou hors ligne la première fois, le vaisseau reste en métal. COCKPIT s'en sert aussi.
- **La 3D** est dans `modules/hangar3d.js`. Une image n'est calculée que si quelque chose bouge. Au-delà de 170 Mo de modèles, les vaisseaux restent en silhouette. Deux minutes après avoir quitté l'écran, la mémoire de la carte graphique est rendue.
- **Les vaisseaux achetés en jeu** sont dans `hangar/enjeu.json`, à part du fichier du site. Le journal note les achats en boutique, mais aucun achat de vaisseau n'a été trouvé dans 74 journaux de la 4.5 à la 5.0. Helm demande donc au joueur quand il vole dans un vaisseau inconnu.
- **Les sessions** sont suivies par `core/session.js`, rangées dans la base de Helm et affichées par `modules/session.js`.
- **Les réponses d'Iris** sont dans `core/flotte.js`.

## Le loadout d'un vaisseau

- **Les emplacements et les pièces** viennent de FleetYards, par `services/equipement.js`, relus une fois par semaine au plus. Une pièce réservée à un vaisseau n'est proposée que sur lui.
- **Les limites de FleetYards** : 5 000 demandes à l'API par heure, et à part 20 000 images et fichiers. Après une erreur 429, `va`, dans `services/fleetyards.js`, n'envoie plus rien avant l'heure donnée par `Retry-After`, ou par `X-RateLimit-Reset`. Ce qui est gardé sur le PC s'affiche toujours.
- **Ce que le joueur note** (monté ou prévu) est dans `core/equip.js`. Le jeu ne donne pas cette information, et Helm n'envoie rien au jeu.
- **Les stats** : `chiffres(slug)`, dans `services/equipement.js`, lit la fiche du vaisseau (coque, vitesses, armure, pièces fixes) et les chiffres de ses pièces d'origine. `core/stats.js` additionne pour le vaisseau d'origine, monté et prévu. Une arme sans dégâts dans sa fiche est écartée. Les boucliers en trop ne comptent pas : le nombre actif vient de `services/energie.js`, sinon deux. EM et IR sont une somme par pièce, multipliée par l'armure : un ordre de grandeur.
- **Le minage** est partagé avec COCKPIT › MINAGE : même mémoire (`minage.fits`), même calcul (`core/fracture-calc.js`).
- **Le calcul** : dans un laser, les modules s'additionnent puis multiplient la tête. D'un laser à l'autre, les puissances s'additionnent et les bonus se multiplient, puis vient le gadget.
- **Les conseils** sont dans `core/minage-auto.js`. `defauts` compare une tête à un laser neutre (et sa fracturation à la plus forte tête du vaisseau), `conseil` prend le module passif qui corrige le mieux le pire défaut, `pourquoi` écrit la raison.
- **Le calcul automatique** (`calcule`) donne une note à chaque équipement selon un but (`BUTS`), et garde le meilleur. Une fenêtre plus étroite que la normale est pénalisée. Le résultat a été comparé à tous les équipements possibles d'un MOLE : c'est le même.
- **Deux lasers** : la fracturation casse le rocher, l'extraction aspire les morceaux. FLTR, Vaux, XTR et Forel n'agissent que sur l'extraction.
- **Les prix** sont ceux d'UEX, par `exacts` dans `services/prix.js`.

## La carte

Trois vues qui s'emboîtent : le système, une planète et ses lunes, un astre de près. À droite, les lieux du jeu ou les repères du joueur.

| Fichier | Rôle |
|---|---|
| `services/carte.js` | Les lieux du wiki, rangés par système, et chacun au sol en latitude et longitude |
| `services/lieux-services.js` | Ce qu'on trouve dans chaque lieu, une lettre par service, d'après UEX et le wiki de Star Citizen. Repris une fois par semaine, ou quand le jeu change de version. `main/donnees/services.json` sert sans réseau |
| `core/carte-services.js` | Les filtres de la CARTE : leurs noms, ceux qui sont choisis, et si un lieu passe. Rien n'est gardé d'une fois sur l'autre |
| `services/carte-images.js` | La surface des planètes, sortie du jeu installé |
| `main/donnees/carte.json`, `lieux.json` | Les mesures des astres (rayon, rotation, anneaux), et les lieux livrés avec Helm |
| `main/donnees/soutes.json` | Où sont les portes de soute, vaisseau par vaisseau (`partout` : un plateau, des bras dehors), et la plus grosse caisse quand la fiche se trompe. Le même fichier, plus récent, posé dans `%APPDATA%\helm-panel\donnees`, le remplace |
| `core/carte-calcul.js` | Jour et nuit, distance et cap, la ligne qu'on copie, la ligne de `/showlocation`. Aucun dessin |
| `core/regle-vaisseau.js` | Les réglages de chaque modèle (énergie, écrans, page de COCKPIT), dans `hangar.depart`. Suit le vaisseau piloté et son nom |
| `services/energie.js` | Les colonnes d'énergie et les écrans d'un modèle, d'après `api.star-citizen.wiki` et le loadout, ou FleetYards quand le wiki ne répond pas, alors sans les écrans. Gardés sur disque |
| `core/protocole.js` | Le bandeau : systèmes à l'allumage, énergie, écrans du cockpit, contrôle avant de partir. Un appui, une commande, ou une suite d'étapes. Après un FLIGHT READY du joueur, `pasChat()` masque le chat du jeu (`enchaine.chat`, touche `social.showKey`), une fois par connexion. Toutes les étapes enchaînées sont éteintes d'origine depuis la 0.6.26.1 ; un Helm déjà installé garde ce qu'il faisait (`enchaine.repris`) |
| `core/suite.js` | Enchaîner des étapes sur un ordre du joueur, arrêtables, une seule suite à la fois. Réglage `enchaine`, coupé d'origine. Aucune donnée du jeu ne lance une suite |
| `core/radada.js` | RADADA : les aides de vol à couper, et celles à rallumer |
| `core/atterrissage.js` | Demande d'atterrissage : train, vitesse lente coupée, puis la proposition de ralentir près du sol |
| `core/camera.js` | Les neuf positions de caméra du jeu et la vue de base : F4 tenue et une touche du pavé, ou les touches du joueur (`camera.v1` à `v9`, `g1` à `g9`). Au doigt et à la voix |
| `modules/fiche-vaisseau.js` | La fenêtre HANGAR › Réglages du vaisseau |
| `modules/energie-colonnes.js` | Sa fenêtre COLONNES : hauteurs, ordre, état par défaut en SCM et en NAV |
| `core/carte-schema.js`, `carte-planete.js`, `carte-globe.js`, `ruban.js` | Les dessins |

- **Les images des planètes** viennent de `Data.p4k`, sur le PC du joueur, en lecture seule. Seuls les fichiers non chiffrés sont ouverts : s'ils le devenaient, Helm reprendrait son sol inventé. Le travail se fait une fois par version du jeu, dans un processus à part, en priorité basse. Le résultat reste dans `carte`. Ces images ne partent ni dans l'installeur, ni dans l'aide, ni en ligne.
- **Le jour et la nuit** sont calculés d'après la rotation mesurée de chaque astre, depuis une date connue. Le jeu ne les donne pas. À vérifier en jeu à chaque grosse mise à jour.
- **La position du joueur** n'est connue que par le lieu que donne la télémétrie. Entre deux lieux, la carte dit qu'elle ne sait pas, et n'invente rien.
- **Les repères** sont dans la table `map_markers`. Ils se copient en une ligne de texte, lisible par un humain, que COLLER sait relire.
- **Les stations** : `K.station` écarte les relais, les plateformes laser et les postes de sécurité. Leur nom prend la première place libre autour de leur dessin. De près, les noms passent dans cet ordre : le lieu choisi, celui où est le joueur, ses repères, les villes, les stations, le reste.
- **Le dessin** tourne à trente images par seconde sous le doigt, quinze au repos, huit quand le jeu est lancé, et zéro quand un autre écran est affiché.

## La tournée de cargo

| Fichier | Rôle |
|---|---|
| `services/fret.js` | Les missions de transport, lues dans le journal du jeu. Gardées dans `journal/fret.json`, 48 heures |
| `services/soute.js` | Les grilles de chaque vaisseau et de ses modules, avec leur place, d'après FleetYards, en cases de 1,25 m. À défaut, `api.star-citizen.wiki`, sans leur place. Gardées sur disque |
| `core/soute-plan.js` | Le plan d'une soute : les grilles qui se touchent, le nom de chaque soute, le côté par où on l'atteint. Aucun dessin, il se teste seul |
| `core/soute-calcul.js` | L'ordre des arrêts et la place des caisses. Aucun dessin, aucun accès à Helm : il se teste seul |
| `core/cargo.js` | La tournée en cours, ce que le joueur a complété, et ce qu'Iris comprend et répond |
| `core/iris-cargo.js` | Préparer la tournée à la voix : le vaisseau, le module, la porte, une livraison |
| `core/iris-soutes.js` | Quelle partie de la soute le joueur veut garder vide : la phrase, puis la soute par son nom ou sa place |
| `core/iris-carte.js` | L'écran CARTE à la voix : montrer un lieu, donner le cap, poser un repère |
| `core/position.js` | La position lue par `/showlocation`, le repère suivi, la rotation mesurée de Nyx I et de Fuego, et le saut quantique en cours |
| `modules/soute-choix.js` | Le module, la porte et les soutes à laisser vides, dans CARGO et dans HANGAR |
| `core/entendu.js` | Un nom du jeu (lieu, vaisseau, marchandise) dans ce qu'Iris a entendu, et les nombres en lettres. En dernier recours, `nomProche` compare les sons : « des mars » donne Daymar |
| `modules/cargo.js` | L'écran |
| `modules/soute-dessin.js` | Le dessin de la soute (SVG, redessiné seulement quand quelque chose change) |
| `modules/livraison.js` | Les fenêtres : un transport sans mission (une ligne par destination), et le compte des caisses, taille par taille |

- **Ce que le journal donne** : le titre du contrat, et une fois sur deux « Deliver 0/47 SCU of Waste to… ». Jamais le ramassage, ni la taille des caisses. Relu sur 82 journaux le 28/12/2026 : 41 contrats, 25 sans livraison annoncée. La télémétrie complète, pour le contrat suivi, quand son objectif affiché le permet.
- **L'ordre** : toutes les routes possibles, en ramassant avant de livrer et sans dépasser la soute, de la plus courte à la plus longue. Distances : celles d'UEX, dans `services/prix.js`.
- **La soute** : FleetYards donne le centre, la taille et l'orientation de chaque grille, en mètres. x négatif : la gauche du vaisseau ; z négatif : l'avant. Vérifié sur 109 soutes le 28/12/2026 : la somme des grilles tombe toujours sur les SCU annoncés. Sa `size` se trompe parfois de hauteur, `dimensions` non.
- **Les noms** : deux grilles à moins de 0,75 m l'une de l'autre font une seule soute. Le nom garde juste ce qu'il faut pour les distinguer.
- **La place** : une caisse en gêne une autre si elle est posée dessus, ou entre elle et le côté par où on l'atteint, à la même hauteur. Le calcul essaie des rangements jusqu'à n'en déplacer aucune, 0,6 s au plus par taille de caisse, par tranches de 12 ms.
- **En route**, ce qui est à bord garde sa place : seul le reste est recalculé.
- **Une notification sur deux lignes** : le jeu écrit ainsi les objectifs remplis. `gamelog.js` les recolle. Les messages de groupe, écrits pareil, restent coupés exprès : ils portent des noms de joueurs.

## Sur une tablette

La même page s'ouvre dans le navigateur d'une tablette. Une seule interface à entretenir : rien n'est écrit deux fois.

- **Le serveur** est `services/tablette.js`, avec le `http` de Node et rien d'autre. Il est coupé au départ (`tablette.on`).
- **Le pont.** Le serveur envoie `web/pont.js`, qui contient le texte de `preload.js` tel quel. `window.helm` a donc la même forme que sur le PC. Une demande part en POST, les événements arrivent par un fil ouvert (Server-Sent Events).
- **La liste fermée.** `APPELS` dit ce qu'une tablette peut demander. Tout le reste répond « À faire sur le PC ». Un nouveau service n'est donc pas ouvert tant qu'on ne l'y ajoute pas.
- **Les commandes** portent leur heure. Au-delà de 1,5 seconde de retard, elles sont refusées. Une touche ne part que si elle est réglée dans Helm.
- **Un seul départ.** Le PC est le seul à parler au jeu. `doublon()` (`index.js`) écarte le même ordre venu d'un autre écran dans les 0,7 seconde ; deux appuis sur le même écran passent. Chaque demande porte un numéro : livrée deux fois par le réseau, la deuxième reçoit la réponse de la première.
- **La mémoire.** `PARTAGE` liste les clés communes (plans, équipements, réputations, minuteurs). Le reste est gardé par chaque appareil.
- **Dans la page**, `WEB` (`core/util.js`) vaut vrai sur une tablette. `app.js` ne lance alors ni la voix, ni l'écoute, ni le suivi de la tête.
- **La mise en page** est dans `styles/web.css` : le menu en bas, la colonne de droite en volet. `core/web.js` tient la fenêtre ÉCRAN et le voile de liaison perdue.
- **Le QR code** est dessiné par `core/qr.js`, écrit pour Helm.
- **Le type d'appareil** vient du navigateur : `systeme()` lit la marque, la version et le nom du navigateur. Un iPad se présente comme un Mac : seul l'écran tactile les distingue. Chrome sur Android annonce toujours « Android 10 » : Helm ne l'affiche donc pas.
- **Un téléphone** reçoit une autre page : `ui/tel.js`, `modules/tel-pages.js` et `styles/tel.css`. Une page à la fois, comme un MFD. C'est `services/tablette.js` qui choisit, d'après le navigateur.
- **Le sens** part avec chaque mesure de délai, et dès que l'appareil tourne. Les dessins sont dans `core/appareils.js`, faits pour Helm.
- **Un navigateur trop vieux** est refusé avant d'envoyer le code, qui reste donc valable. La limite est Chrome 94 : `three.js` ne se lit pas avant. Android 5 va jusqu'à Chrome 95, Android 4 s'arrête à 81.
- **Sans WebGL 2**, `moteur()` (`modules/modele3d.js`) rend un moteur vide : COCKPIT et HANGAR fonctionnent, sans la 3D.

## Par-dessus le jeu

Une deuxième fenêtre, petite et transparente, montre les messages sur l'écran du jeu (`hud.on`, coupé au départ).

- **La fenêtre** est `services/hud.js`. Elle est créée au premier message, visible seulement pendant un message, et fermée après 30 minutes sans rien. Cachée, elle ne dessine rien.
- **Elle ne gêne pas.** `setIgnoreMouseEvents` laisse passer la souris, `focusable: false` et `showInactive` laissent le clavier au jeu.
- **Elle reste dehors.** C'est une fenêtre de Windows posée au-dessus. Elle ne s'accroche pas au jeu, ne lit rien chez lui et n'envoie aucune touche. En plein écran exclusif, elle ne peut pas se voir.
- **Absente des captures.** `setContentProtection` évite que la lecture du scan de minage tombe sur un message de Helm. Elle manque donc aussi sur un partage d'écran. Seule exception : `expose(true)`, pendant que les clips filment l'écran.
- **Sa page** est `ui/hud.html`, avec son pont à elle, `preload-hud.js` : elle reçoit des messages et dit quand elle est vide, rien d'autre.
- **L'approche en tête haute** a sa fenêtre à elle : `services/hudvol.js` et `ui/hud-approche.html`. `core/approche.js` fait le calcul, le même que la page APPROCHE et le téléphone. Elle se cache dès que les données s'arrêtent, au bout de 1,5 s. Le cap vers un repère a la sienne aussi, `ui/hud-cap.html`, tenue par le même service.
- **Côté Helm**, `core/hud.js` choisit ce qui part. Les notifications venues du jeu portent `duJeu` et ne sont pas répétées.
- **Pour l'essayer** sans toucher aux écrans : `HELM_HUD_ECRAN="x,y,largeur,hauteur"`, en démo.

## Clips vidéo

Helm filme la fenêtre du jeu, ou son écran, sans bibliothèque de plus (`clips.on`, coupé au départ).

- **L'image** : `desktopCapturer` donne la fenêtre, reconnue par le titre exact de `StarCitizen.exe`. `core/clips.js` ouvre le flux, `core/clips.worker.js` le fait coder par la carte graphique (`VideoEncoder`, H.264, HEVC ou AV1). C'est une capture de Windows : rien n'entre dans le jeu.
- **Les sons** : le jeu par `services/appaudio.js`, pris par processus ; Iris, les stations et la radio à leur source (`setPrise` dans `core/voice.js`, `noeudRadio`) ; sa voix seulement quand la phrase était pour Iris (`setSienne` dans `core/ear.js`). Discord et Spotify n'ont aucun chemin jusque-là.
- **Douze secondes d'attente** : le worker garde tout ce temps avant d'écrire, pour qu'une phrase reconnue après coup trouve sa place. Garder un clip ou s'arrêter fait partir ce qui attend. Un PC qui s'éteint net perd donc ces douze secondes, pas le reste.
- **Le retour en arrière** : `services/clips.js` écrit des morceaux d'environ dix secondes dans le dossier temporaire, et efface le plus vieux. Garder un clip les recopie derrière un index, sans rien recoder.
- **Le direct** : un MP4 par fragments (`services/mp4.js`), lisible même coupé net. À la fin, l'index complet est posé au bout, et le fichier devient un MP4 ordinaire.
- **Image et son** : tout porte l'heure du PC. Les deux retards mesurés sont `IMAGE` (worker) et `RETARD` (`core/clips.js`). L'écart reste sous 40 ms en démo.
- **Pour l'essayer** sans le jeu, en démo : `HELM_CLIPS_FENETRE` (titre d'une fausse fenêtre), `HELM_CLIPS_SON` (nom de son programme) et `HELM_CLIPS_VIDEOS` (dossier). Sans eux, la démo ne filme jamais le vrai jeu.

@groupe Iris

# Iris

Iris est une assistante avec un nom, un caractère, des jauges cachées et une mémoire. Son moteur est `core/assistant.js`. Ses textes sont dans `src/ui/data`.

## Ses fichiers

| Fichier | Rôle |
|---|---|
| `core/assistant.js` | Mémoire, questions, ordres à la voix, choix de ses phrases, radio des stations |
| `core/iris-reactions.js` | Ce qui la fait réagir en jeu : lecture de la télémétrie, situations et délais |
| `core/iris-jauges.js` | Ses cinq jauges cachées |
| `core/missions.js` | Le contrat suivi : son genre, ce qui se lit à voix haute, le temps qu'il reste |
| `core/minuteur.js` | Les minuteurs : comptes à rebours, fenêtre, touche de MINAGE, phrases reconnues |
| `core/depart.js` | Le contrôle du plein et de la coque avant une demande de décollage |
| `core/bandeau.js` | Ses alertes, écrites en haut de l'écran quand elle ne peut pas parler |
| `core/ear.js` | Écoute le micro et découpe les phrases. `mesureForce` et `regleForce` : la force de la voix du joueur, et le seuil en dessous duquel rien n'est écouté (`assistant.proche`) |
| `core/voice.js` | Fait parler Iris, les stations et le système |
| `core/mes-phrases.js` | Les phrases ajoutées par le joueur |
| `core/externe.js`, `core/iris-vocal.js` | Iris dans le salon Discord |
| `core/consigne.js` | La consigne donnée à l'IA, dans la place disponible |
| `data/anecdotes.js` | Ce qu'elle raconte sur un endroit, à l'arrivée ou en quantum. Un fait par ligne, dit dans les trois tempéraments |
| `core/histoire.js`, `core/histoire-tri.js`, `modules/histoire.js` | Le personnage du joueur : ce qu'elle en sait, le tri de ses phrases, et la fenêtre. Les phrases sont dans `data/lore-phrases.js` et `data/lore-lieux.js` |
| `core/iris-ordres.js` | De ta phrase à un seul ordre, ou à rien |
| `core/iris-oreille.js` | Reconnaît les mots du jeu mal entendus (« cantum », « saute »), et dit quand un ordre court n'est pas compris |
| `core/iris-muet.js` | « Chut » : elle obéit toujours et répond par écrit. « Parle » la remet |
| `core/iris-passe.js` | Les questions du joueur sur son passé, répondues sans l'IA |
| `core/iris-nom.js` | Les questions sur elle (son sigle, ses papiers, l'avis de recherche), répondues sans l'IA, qui avouerait |
| `core/iris-stations.js` | Les échanges gardés pour chaque station, vaisseau et sens |
| `core/rappels.js` | « Avant de partir » : la petite liste rappelée quand le jeu se ferme |
| `build/passe.mjs` | Près de 500 essais : ton passé, sa voix, l'écoute |
| `build/recette.mjs` | Trente essais : les sommes de CRAFTING, les qualités proposées, et les rangs au retour du wiki |
| `data/ordres.js` | La liste des actions possibles à la voix |
| `build/ordres.mjs` | Plus de 11 000 essais : ce qui doit partir, et ce qui ne doit pas. Avec `--en`, les ordres en anglais (`build/ordres-en.mjs`) |
| `core/iris-anglais.js` | Une phrase anglaise devient la phrase française que le moteur connaît |
| `data/iris-phrases.js` | Ses répliques par situation |
| `data/iris-clins.js` | Ses clins d'œil aux films, séries et sketchs |
| `data/iris-saisons.js` | Ce qu'elle dit selon la période de l'année : les fêtes, les saisons, le mois d'août, la rentrée |
| `data/persona.js` | Ses répliques neutres, pour ses trois caractères |
| `data/iris-tons.js` | Ses répliques selon ses jauges, au calme et par situation |
| `data/iris-vaisseaux.js` | Ses répliques selon le vaisseau et son constructeur, quand le joueur s'assoit |
| `data/iris-acks.js` | Ses réponses quand une commande est partie |
| `data/iris-chaines.js`, `data/yesno*.js` | Ses questions et ses réactions aux réponses |
| `data/iris-histoire.js` | Son histoire |
| `data/lore.js` | Le calendrier du jeu et les lieux de naissance, relevés sur le wiki Star Citizen |
| `data/atc.js` | Les répliques des tours de contrôle |

## Comment elle réagit

:::flux
Télémétrie | Lue 4 fois par seconde
scan() | Compare avec l'image précédente
event() | Vérifie si elle peut parler
selonTon() | Choisit son ton d'après ses jauges
freshPick() | Prend une phrase pas dite depuis longtemps
say() | Bulle, visage et voix
:::

Le tableau `EV` décrit chaque situation : son délai avant de pouvoir se répéter (`cd`), si elle est urgente (`urgent`) et sa chance d'être dite (`chance`).

Une réaction non urgente attend si :

- on lui a demandé de se taire ;
- elle a parlé il y a moins de 8 s ;
- le joueur parle, ou a parlé il y a moins de 20 s ;
- il est en approche ou en combat.

Une alerte urgente passe toujours, et utilise une phrase déjà écrite pour partir sans attendre.

**Alerte rouge.** Une seule par combat : touché ou visé par un missile sans boucliers, ou coque sous 25 %. Elle remplace la phrase ordinaire du moment. Après une minute sans tir, Iris annonce la fin de l'alerte.

**Sans Iris.** Coupée, muette ou sans voix, `event()` envoie la situation à `core/bandeau.js`, qui l'écrit en haut de l'écran. Seules celles de sa table y vont : ce qu'un voyant montre déjà n'est pas répété. Les alertes du PC (`pcAlerts` dans `app.js`) passent par la voix système, pas par Iris : elles ont toujours leur bandeau.

## Ses jauges cachées

Cinq jauges de 0 à 100, gardées d'une session à l'autre. Elles bougent toutes seules et ne sont affichées nulle part : ni carte, ni réglages, ni simulateur.

| Jauge | Ce qui la remplit | Ce qui la vide |
|---|---|---|
| Boudage | Plus de 20 min de jeu sans lui parler, une question sans réponse, CHUT | Lui parler, lui répondre |
| Colère | Un boudage plein, une réponse méchante, deux CHUT dans la soirée | « Pardon », le temps |
| Mesquinerie | Une émote de drague, parler longtemps aux autres, un nouveau vaisseau | Chaque pique |
| Malice | Le calme et la bonne ambiance | Chaque blague |
| Tendresse | Lui parler, une réponse gentille, un bel atterrissage, un repas, un retour | Le temps |

- La jauge la plus pleine a le plus de chances de donner le ton. Deux jauges pleines donnent un mélange, comme la jalousie.
- Si aucune ne l'emporte, elle dit une phrase neutre de `persona.js`.
- En combat, en approche et dans les menus, rien ne bouge.
- Une seule grosse colère par soirée. Vexée, l'élégante devient piquante. La militaire ne boude pas.
- Elle exécute toujours les ordres, et les alertes ne changent jamais.

`iris-jauges.js` ne dépend pas de l'interface : l'heure et le hasard lui sont donnés, donc une soirée entière s'essaie en accéléré. En démo, la console y accède par `HelmApp.iris.essaiJauges`.

## Sa confiance

Au début, Iris se méfie : elle répond aux demandes, sans plus, avec les phrases courtes de `data/iris-sobre.js`. `core/confiance.js` compte les heures de jeu passées avec elle et les choix faits dans son petit jeu. Ses jauges ne s'éveillent qu'ensuite, et les mots d'amour de `data/iris-amour.js` se gagnent.

- Le joueur est prévenu dans RÉGLAGES › Iris : c'est un jeu, il change le comportement d'Iris, et ça se compte en heures de jeu. Les chiffres ne sont donnés nulle part, ici non plus.
- La lettre (`core/lettre.js`) est rangée brouillée. La réponse du joueur sert de clé (`core/serrure.js`) : Helm reconnaît la bonne sans la contenir en clair, et la suite de l'histoire ne s'ouvre qu'avec le dernier mot.
- Rien ne change pour les ordres ni pour les alertes.
- REPARTIR DE ZÉRO efface la confiance et les choix, jamais ses souvenirs de vol.

En démo, le simulateur fait passer les heures et les soirées. La démo a sa propre base : l'essai ne touche jamais à la vraie Iris.

## L'anniversaire du joueur

Le jour dit, si le joueur est dans un salon vocal Discord, `core/anniversaire.js` attend un moment calme et un micro ouvert, puis ouvre EXTERNE. Iris l'annonce, chante moins d'une minute, et Discord revient comme avant.

- C'est la seule chose que « stop » ne coupe pas. Les alertes du vaisseau passent quand même.
- Une fois par an, et jamais si le réglage est coupé, sous la date de naissance.
- Paroles et musique sont à Helm.

## Ses deux mémoires

| Mémoire | Durée | Contenu |
|---|---|---|
| Récente | 4 jours | Conversations, vols, commandes importantes, connexions |
| Permanente | Pour toujours | Crashs, morts, disputes, réconciliations, réponses à ses questions, journaux de vol |

Elles sont dans des tables séparées. La permanente lui sert à taquiner (« crash numéro 3 ») et à rappeler de vieilles histoires.

## Le personnage du joueur

Le joueur raconte son personnage dans RÉGLAGES › Iris. Deux usages :

- **Quand on lui parle**, un résumé entre dans sa consigne (`pourIA`).
- **Au calme**, elle dit une phrase préparée à la validation (`ecrire`). De 45 à 105 selon ce qui est rempli, en quelques secondes.
- **À l'arrivée dans sa ville de naissance**, elle en dit une, une fois par jour. Sept villes du jeu en ont.

Ces phrases sont une surprise : aucun écran, aucun journal, aucun export ne les montre. Personne ne les relit chez le joueur, donc **l'IA locale n'en écrit aucune** :

1. Environ 800 phrases sont écrites à la main, dans les trois tempéraments : lieu, statut, armée, goûts, âge, métiers.
2. Dans le récit libre, l'IA relève seulement des détails (`releves`) : un prénom, un objet, une manie, un rêve.
3. Chaque détail est vérifié mot à mot dans le récit (`detailsLus`). Ce qui n'y est pas est jeté.
4. Le détail gardé entre dans un moule écrit à la main (`parDetail`). Un récit douloureux (`grave`) n'a que des phrases sobres.

5. La voix de chaque phrase est fabriquée dans la foulée (`nv:fabrique`) et gardée en cache : ensuite, tout fonctionne IA locale éteinte. Validée en jeu, l'histoire peut attendre la fermeture du jeu (`attend` dans `histoire.json`). Le jeu se lance au milieu : le travail s'arrête et reprend plus tard.

Si l'IA ne répond pas, les réponses du formulaire comptent quand même. Seul le récit attend. `build/histoire.mjs` contrôle tout : longueur, tutoiement, réponses sans phrase, détails inventés.

- Tout est dans `histoire.json`. Ce fichier n'entre ni dans les réglages, ni dans un profil exporté, ni sur une tablette.
- Une phrase est accordée et écrite pour un tempérament. Si l'un des deux change, elles se taisent jusqu'à la prochaine validation.
- Devant les équipiers (EXTERNE allumé), rien n'en sort sans `assistant.histoireDiscord`.
- « Iris, ne dis plus ça » retire sa dernière phrase, de cette liste ou d'une autre (`iris.bannies`).

## Les ordres à la voix

Tout est dans `core/iris-ordres.js`. Une seule table, `ROUTES`, sert à deux usages : l'écoute, et la page Mes phrases › Essayer. La première route qui reconnaît la phrase gagne.

Avant de chercher, la fonction `garde` retire ce qui n'est pas un ordre : « ne sors pas le train », « je sors le train », « comment on passe en mode scan », « quand on arrive, ferme les portes ». Dans le doute, rien ne part.

- **Son nom est obligatoire.** Une phrase dite sans lui est oubliée : c'est `entendu()`, dans `core/assistant.js`, qui trie. Dire son nom seul ouvre le micro pour la phrase suivante. Toucher son œil coupe sa voix ou la remet.
- **Juste après sa réponse** (`assistant.followSec`, huit secondes), la conversation continue sans redire son nom. Aucun ordre ne peut en sortir : ni par la table, ni par l'IA. Un ordre dit sans son nom est oublié là aussi.
- **Sa question** (bulle, « Lequel ? », « On cherche quoi ? ») attend une réponse, sans son nom.
- **« Stop »** suffit seul quand elle parle, réfléchit ou qu'un épisode de la radio passe : se taire ne risque rien.
- **Ce qui vient de Discord** ne déclenche jamais rien. Elle peut seulement répondre. Une exception, dans Helm seulement : un collègue peut faire couper la musique envoyée dans le salon.
- **Les phrases du joueur** (Réglages › Mes phrases) passent avant les formules connues. Une phrase mène à une seule action, prise dans `data/ordres.js`.
- **« N'obéir qu'à ma voix »**, si c'est activé : une autre voix est oubliée. En cas de doute, elle ne fait rien et le dit.

Si aucune formule ne correspond, l'IA locale peut choisir une seule commande dans une liste fermée (`pourIA`), ou aucune. L'éjection et l'autodestruction n'y sont pas. Si la garde a retiré un ordre, la liste est vide : l'IA ne peut pas le deviner à sa place.

À la voix, la musique passe par Windows, jamais par le compte Spotify : ses conditions l'interdisent depuis le 7 janvier 2027. `lecteur()`, dans `services/mixer.js`, demande à Windows ce que fait le lecteur, puis envoie pause, lecture, suivant ou précédent. « Pause » et « lecture » ne font donc jamais l'inverse. Aucun titre n'est lu. Si Windows ne connaît aucun lecteur, sa touche multimédia prend le relais. Une playlist ne se lance qu'au doigt.

Sans l'IA locale, une phrase qui n'est pas un ordre passe par `sansIA()`. Une question reçoit une phrase de `LISTEN.sansReponse` (« Je ne peux pas répondre à cette question »). Une remarque reçoit « C'est pas faux » ou une phrase de `LISTEN.parle`. `LISTEN.noBrain`, qui propose d'installer l'IA, ne sort que si le joueur ne l'a pas coupée lui-même.

Les ordres marqués `exact` dans `data/ordres.js` (rouvrir le micro, lancer le live) ne sont jamais proposés à l'IA.

« Stop », CHUT et « tais-toi » annulent aussi un ordre que l'IA cherche encore. Pour ajouter une formule, écris-la dans `iris-ordres.js`, ajoute des phrases dans `build/ordres.mjs`, puis lance `node build/ordres.mjs`.

## Les stations

Quand une demande part vers une station, Iris joue l'échange radio. La station a toujours la même voix, le même prénom et le même visage. Le ton dépend du système : administratif chez l'UEE, brut à Pyro, indépendant à Nyx. C'est une ambiance : la vraie demande est déjà partie au jeu.

# Voix, écoute et IA

Trois moteurs, tous sur le PC, tous facultatifs. Sans eux, Helm utilise la voix de Windows et les répliques écrites. Seule la conversation peut tourner ailleurs, si le joueur le choisit.

| | Voix | Écoute | Conversation |
|---|---|---|---|
| Moteur | Qwen3-TTS 0.6B | Whisper (whisper.cpp) | Mistral NeMo, avec Ollama |
| Fichier | `services/qwenvoice.js` | `services/stt.js` | `services/localai.js`, `services/brain.js` |
| Tourne sur | Carte graphique | Carte graphique, processeur en jeu | Carte graphique |
| Dossier | `voix-ia` | `stt` | `ia` |

## La voix

Avec le moteur d'origine, fabriquer une phrase prenait deux fois sa durée, et jusqu'à 20 secondes en jeu : le modèle envoyait des milliers de petits calculs à la carte graphique, et le jeu passait entre chacun. `src/main/voix/vite.py` enregistre une fois ces calculs (un graphe CUDA par taille), puis les rejoue en un seul envoi. Le résultat est le même, en 0,5 s environ, et 1 à 2 s quand la carte est saturée. Si ce moteur rapide échoue, l'original reprend la main tout seul. Pour comparer : `HELM_VOIX_ORIGINE=1`.

Ce qui reste d'attente est réduit de quatre façons :

1. **Phrases enregistrées.** 11 000 phrases sont déjà faites, dans un pack à télécharger (voir plus bas).
2. **Préparer d'avance.** Les autres phrases écrites sont fabriquées quand le PC est libre, puis gardées en cache.
3. **Regrouper.** Plusieurs phrases fabriquées ensemble prennent à peine plus de temps qu'une seule.
4. **Découper.** Une réplique est coupée en phrases, chacune gardée à part. « Bien sûr. » sert ainsi à des dizaines de réponses.

Chaque demande a une priorité : 0 tout de suite, 1 bientôt, 2 quand le PC est libre. La priorité 2 attend que le jeu soit fermé et la carte graphique disponible.

Les treize voix sont inventées, créées à partir de descriptions en mots. Aucune ne copie une personne réelle. `services/pronounce.js` corrige la prononciation des noms anglais du jeu avant la synthèse. Les mêmes voix parlent anglais avec un accent français : c'est voulu.

### Les phrases enregistrées

Tout ce qu'Iris, les stations et la voix système disent sans avoir besoin d'un nom, d'un lieu à toi ni d'un chiffre libre : 11 000 phrases, 74 Mo, pour les trois tempéraments, les deux genres et les trois façons d'appeler le joueur.

- **Le fichier.** `phrases/phrases.zip`, sans compression. `services/phrases.js` en lit la table au démarrage, puis chaque phrase à sa place dans le fichier : rien n'est déballé.
- **Le nom d'une phrase** est celui que `qwenvoice.js` lui donne dans son cache, calculé d'après la voix et le texte. Une phrase corrigée depuis ne se trouve plus dans le pack : elle est fabriquée comme avant, sans rien casser.
- **L'ordre.** Le pack, puis le cache, puis la carte graphique. Le moteur de voix n'a pas besoin d'être installé pour lire le pack.
- **Le téléchargement** passe par `services/paquet.js`, commun avec la radio : même dépôt GitHub, `version-phrases.json` puis `Phrases_Iris.zip` (en anglais, `version-phrases-en.json` et `Phrases_Iris_EN.zip`), taille et empreinte vérifiées, l'ancien pack gardé en cas d'échec.
- **La fabrication.** Hors de l'application, dans `outils/voix-iris` : `phrases.mjs` relève les phrases dans une démo de Helm, `fabrique.mjs` les dit et les réécoute, `pack.mjs` fait le pack. À refaire quand beaucoup de phrases ont changé, ou quand une voix est refaite.

Les phrases tirées du personnage du joueur, son pseudo et son anniversaire n'y sont jamais.

**Deux mots pour une chose.** Un mot resté en anglais à l'écran se dit aussi en français : « decoy » ou « leurre », « blueprints » ou « plans ». `core/iris-ordres.js` prend les deux, `core/iris-oreille.js` rattrape ce que la reconnaissance écrit de travers, et `build/ordres.mjs` essaie les deux.

## L'écoute

`core/ear.js` repère la voix par le volume, et par RNNoise (`core/bruit.js`, `vendor/rnnoise`) qui dit si c'est une voix ou un bruit ; il garde un peu de son avant le début de la phrase, et coupe après environ une demi-seconde de silence. Whisper transcrit, avec un petit vocabulaire soufflé (`whisperPrompt`). `aplatit()` corrige ses confusions habituelles : « music », « discorde », « Iris remet ». Le son n'est pas gardé. Une phrase qui ne concerne pas Iris est oubliée aussitôt.

En jeu, Whisper passe sur le processeur avec un modèle plus petit. Avec la carte graphique saturée par le jeu, une phrase prenait plus de 20 secondes. Sur le processeur, moins d'une seconde pour une phrase courte.

## Reconnaître ta voix

`services/mavoix.js` compare chaque phrase à l'empreinte du joueur, en même temps que Whisper la transcrit. Le modèle (WeSpeaker ResNet34-LM, 25 Mo) tourne dans le Python de la voix d'Iris. L'empreinte vient d'une minute de lecture. Elle est chiffrée par Windows, jamais exportée.

## Dans Discord

`core/externe.js` mélange le micro, Iris, la radio et la musique, puis envoie le tout dans un câble audio virtuel que Discord utilise comme micro. Le mélange (`melange.worklet.js`) baisse tout le reste quand le joueur parle.

- La liste des sources est fermée. `services/appaudio.js` prend le son d'un programme par son nom, jamais « le son du PC ».
- `services/discord.js` change le micro et le traitement du son de Discord, puis remet les réglages d'avant.
- `core/oreille-discord.js` écoute Discord, et note qui parlait. Si deux personnes parlent ensemble, personne n'est nommé.
- Tout est coupé au démarrage de Helm.

## La musique qui baisse

Quand Helm parle et en combat, `core/doucement.js` demande à `services/mixer.js` de baisser Spotify dans le mélangeur de Windows, puis de lui rendre exactement son volume. Le compte Spotify n'est pas touché.

- Changé à la main entre-temps, le volume reste là où le joueur l'a mis.
- Helm fermé ou planté : le script du mélangeur voit son entrée se fermer, et rend le volume avant de s'arrêter. Il est lancé par `cmd` pour ne pas être tué avec Helm.
- PC éteint au mauvais moment : `musique-baissee.json` garde le volume d'avant, remis au démarrage suivant.

## La conversation

L'IA ne sert que lorsqu'on parle à Iris hors des commandes connues. Elle reçoit son caractère, son état en quelques mots, ses souvenirs et la situation. Elle ne produit que du texte : elle n'a accès à aucune touche.

La place est comptée : 6 000 caractères au plus pour la consigne (`SYSTEME_MAX`, dans `brain.js`). `core/consigne.js` met les règles d'abord, puis partage le reste entre l'histoire du joueur et les souvenirs, les plus récents en premier. `build/histoire.mjs` vérifie que les règles restent entières quand tout déborde.

Le modèle quitte la mémoire 90 secondes après usage.

« Iris, stop » coupe aussi la réponse que l'IA est en train d'écrire, puis sort le modèle de la carte graphique (`Brain.couper`). Le voyant s'éteint. Pendant qu'Iris parle ou réfléchit, l'écoute ne laisse passer que « stop » et un ordre clair dit avec son nom : elle s'interrompt et le fait.

### L'IA d'une autre machine, ou en ligne

`assistant.iaOu` dit où elle tourne : `pc`, `machine` ou `ligne`. Partout, elle garde les deux mêmes rôles : comprendre un ordre mal compris, dans la liste fermée, et répondre quand aucune phrase écrite ne convient. La voix reste celle d'Iris, faite sur ce PC.

| Choix | Fichier | Ce qui sort du PC |
|---|---|---|
| Ce PC | `services/brain.js` | Rien |
| Autre machine | `services/ia-reseau.js`, puis `services/brain.js` | La phrase, et l'histoire du personnage. Une adresse du réseau local seulement : Ollama, ou un serveur compatible avec OpenAI, comme LM Studio |
| En ligne | `services/ia-ligne.js`, `core/iris-ligne.js` | La phrase, le caractère d'Iris et son histoire |

- **La télémétrie reste ici.** Position, vaisseau et état du vol ne partent ni sur le réseau, ni en ligne. En ligne, le pseudo, le passé du personnage et ce que dit Discord ne partent pas non plus.
- **Rien avant l'avertissement** (`modules/ia-ailleurs.js`) : c'est payant, les mots partent sur Internet, c'est à ses risques. Son numéro est `VERSION` : s'il change, il est montré à nouveau.
- **Le plafond par jour est tenu dans le processus principal** (`PALIERS`). La page ne peut pas le dépasser. Dix demandes par minute au plus, et 6 000 caractères par demande.
- **ChatGPT et OpenRouter** : leur connexion officielle, dans le navigateur, avec un retour sur ce PC. **Mistral et Claude** : une clé. **Gemini** n'y est pas, Google refuse que son abonnement serve dans une autre appli.
- **OpenRouter** : `PRIX_MAX` borne le prix du modèle. En payant, `data_collection: "deny"` écarte ceux qui gardent les phrases. En gratuit, non : l'avertissement le dit.
- **Une panne** fait une pause, dite une seule fois. Iris reprend alors ses phrases écrites, ou l'IA de ce PC si elle est allumée.

Pour essayer sans compte : `HELM_LIGNE_ESSAI=http://127.0.0.1:<port>`, en démonstration, envoie tout à un faux service.

## La radio Fréquence Orbite

Entre deux chansons de Spotify, Helm met la musique en pause, passe un épisode, puis la relance. Ce n'est que du son : rien ne part au jeu ni dans Discord.

- **Le pack.** Les épisodes ne sont pas dans l'installeur. `services/radio.js` les télécharge (`services/paquet.js`) depuis le dépôt public GitHub `helm-packs` de l'auteur : `version.json`, puis `Frequence_Orbite.zip` (en anglais, `version-en.json` et `Frequence_Orbite_EN.zip`). La taille et l'empreinte sont vérifiées, et un pack abîmé laisse l'ancien en place. L'installeur le prend si la radio est cochée. Ensuite, Helm regarde à chaque démarrage s'il a changé.
- **La lecture.** `core/radio.js` choisit un épisode jamais entendu, et jamais deux fois de suite le même genre. Un passage revient après deux ou trois chansons, tiré au sort (réglage `radio.rythme`), et une fois sur trois ou quatre ce n'est qu'une petite phrase. Devant l'épisode, il pose toujours une annonce dite sur le jingle, de temps en temps la signature de la radio. Jamais de musique sans voix : ni devant, ni à la fin, où le fond s'éteint en une seconde. « La petite histoire » de Fernand et Gaspard (genre `histoire`) a toujours une de ses annonces, puisque c'est elle qui interrompt la musique, et aucune transition devant. Dans chaque tas, toutes les phrases passent avant qu'une revienne (`aTour`). Une transition (« Après ce long interlude musical… ») se glisse parfois avant ou après. Aucun épisode ne démarre en combat, en approche, ni dans les 45 secondes après un missile, des boucliers à zéro ou une coque critique. Celui qui passe déjà baisse, sous la voix d'Iris ou d'une station comme en combat, puis remonte au calme. Il attend seulement quand le joueur discute avec Iris.
- **Ta partie.** `iris-reactions.js` signale une arrivée, un saut, un combat fini, une mort, un atterrissage raté ou un CrimeStat (`I.vecu`), même Iris coupée. `core/radio.js` (`sujet`) cherche alors un épisode de la liste `parties` du pack, et le passe à la fin de la chanson en cours. Deux par heure au plus, le plus marquant d'abord. Une arrivée attend que le vaisseau soit posé, ou le joueur à pied : Helm n'entend pas la tour du jeu et ne doit pas parler par-dessus. Elle n'est racontée que si le joueur est encore sur place.
- **Iris.** Elle n'entend pas le son. Chaque épisode peut porter des répliques avec leur instant exact, et elle en dit une de temps en temps, selon son humeur.
- **La fabrication.** Hors de l'application, dans `outils/radio` : des textes, la voix de Helm, le montage, puis une réécoute automatique. `Frequence_Orbite/Regie.cmd` ouvre La Régie, la fenêtre pour en créer d'autres : épisodes inventés, ou d'après une nouvelle collée à la main (Helm ne lit jamais Spectrum tout seul, les conditions de RSI l'interdisent).

@groupe Sous le capot

# Données

Helm garde tout dans `%APPDATA%\helm-panel`. Ce dossier survit aux mises à jour. À la désinstallation, le joueur choisit ce qui part : rien n'est coché d'avance.

| Élément | Contenu |
|---|---|
| `helm.db` | La base SQLite : réglages, mémoire, vols, raffinerie |
| `logs` | Un fichier par mégaoctet, cinq au plus. `helm.log` est le plus récent (`src/main/journal.js`) |
| `prix` | Boutiques, prix et liste des ressources du jeu, relevés sur UEX |
| `fleetyards` | Modèles 3D téléchargés, leurs vues en couleur, emplacements des vaisseaux et liste des pièces |
| `donnees` | Minerais, matériel de minage et qualités plus récents que ceux livrés, relevés sur le wiki |
| `carte` | Les lieux relevés sur le wiki, et les images des planètes sorties du jeu |
| `voix-ia`, `stt`, `ia` | Les moteurs de voix, d'écoute et de conversation |
| `phrases`, `radio` | Les packs téléchargés : phrases enregistrées et épisodes |
| `histoire.json` | Le personnage du joueur, et les phrases qu'Iris en a tirées |
| `rapports` | Le dernier rapport de diagnostic, en une seule page |
| `*-zone.json`, `*-zone-tourelle.json` | Les zones de l'écran à lire, une par place à bord |

## Une table par usage

La règle du projet : jamais de table fourre-tout. Le détail des colonnes est dans [Tables](#tables).

- Le schéma est créé au démarrage avec `CREATE TABLE IF NOT EXISTS`.
- Une colonne ajoutée plus tard passe par un `ALTER TABLE`, sans effet si elle existe déjà.
- La base est en mode WAL avec `synchronous = NORMAL` : fiable, avec beaucoup moins d'écritures sur le disque.

## Les données du jeu

Règle du projet : une donnée du jeu ne demande jamais une nouvelle version de Helm. `services/donnees.js` tient la liste des sources.

- **Quand** : à chaque démarrage, puis une fois par jour, dès que le jeu change de version, ou avec le bouton de RÉGLAGES › Helm. Une source en panne ne bloque pas les autres.
- **Ce qui est livré avec Helm** (`src/ui/data`, `src/main/donnees`) sert sans réseau, et tant que le wiki n'a pas rattrapé la version du jeu. Un relevé plus récent le remplace sur place, sans redémarrer (`core/donnees.js`).
- **Le matériel de minage** garde ses valeurs vérifiées à la main : seules passent les différences entre le wiki d'aujourd'hui et celui de la version livrée (`ecarts`). Un nouveau vaisseau de minage est trouvé par ses lasers.
- **La lecture du journal et des notifications** : les textes reconnus sont dans `main/donnees/journal.json` et `notifications.json`. Le même fichier, avec une `date` plus récente, posé dans `%APPDATA%\helm-panel\donnees`, les remplace. Un fichier abîmé est ignoré.

### Quand le wiki ne répond pas

Le wiki sert toujours en premier. `services/wiki.js` porte son adresse et regarde s'il répond, au plus une fois toutes les dix minutes. En panne, `services/secours.js` va chercher la même chose sur FleetYards et la rend dans la forme du wiki : le reste de Helm n'y voit pas de différence.

- **Pris en relais** : les blueprints, les missions qui les donnent, les factions et leurs rangs, l'énergie des vaisseaux et des pièces.
- **Pas pris en relais** : les lieux de la CARTE, dont les positions de Pyro ne concordent pas, les minerais et le matériel de minage. Ils gardent leurs dernières données.
- **Ce qui manque alors** : la chance d'obtenir un blueprint, le donneur de la mission et les écrans du cockpit. Les points d'une mission sont lus une par une, à sa réussite.
- **Le retour** : une liste venue de FleetYards porte `fy`. Elle est rendue au wiki dès qu'il répond, au plus tôt six heures après. Un rang réglé pendant la panne reprend sa place (`retrouve`, dans `core/reputation.js`).
- **Les deux en panne** : la dernière liste reste affichée.
- **À l'écran** : CRAFTING et RÉGLAGES › Helm disent d'où viennent les données. Pour un essai, `HELM_WIKI_ESSAI` donne une autre adresse au wiki.

## CRAFTING

La recette détaillée, avec l'effet de chaque qualité, vient de FleetYards, wiki en panne ou pas : lui seul la donne en entier. Elle est lue à l'ouverture d'un objet, puis gardée une semaine. `core/recette.js` fait les sommes.

- **Une partie, une ressource, des plages.** Dans une plage de qualité, l'effet va en ligne droite d'un bout à l'autre. Hors des plages, la plus proche compte.
- **Deux parties sur la même chose** : leurs pourcentages s'additionnent. −20 % et −20 % font −40 %.
- **Des dégâts et une cadence** : ils se multiplient pour donner les dégâts par seconde.
- **Mieux ou moins bien** : le sens est celui de la plage, de la pire qualité à la meilleure. Moins de recul s'affiche donc en vert.
- **Sans qualité choisie**, une partie ne change rien : c'est l'objet de base.

Vérifié le 30/12/2026 sur la FS-9 LMG, contre un autre outil de joueurs. `build/recette.mjs` refait les sommes sur une recette inventée.

## Les réputations

Le jeu ne donne ni rang ni points. `services/reputations.js` part de la liste des missions du wiki.

- **Les échelles.** Une faction peut en avoir plusieurs (Covalex : transport, contrats, courrier). Le wiki n'en décrit qu'une par faction : les autres sont retrouvées dans les rangs que demandent ses missions.
- **Les points.** Le journal donne le titre d'une mission réussie. Un titre à trou, « Track Down [TargetName] », est reconnu par ses mots fixes. Si deux factions donnent le même titre, Helm demande.
- **Le compte.** On garde ce que le joueur a réglé et quand, jamais un total : les points sont recalculés à partir des missions réussies depuis. Retirer une mission ou corriger un rang ne laisse donc aucune erreur derrière.
- **Si le jeu change.** Seuils, rangs et points suivent le wiki. Si le jeu se met à écrire le rang dans son journal, la ligne `reputation` de `journal.json` est prête : elle est vide, un fichier plus récent suffit à la remplir.

## Le stock

Le stock n'est pas dans `helm.db`. Tant que l'application Cargo Stock est installée, Helm ouvre directement sa base : une modification faite dans l'un se voit dans l'autre, sans synchronisation à écrire. Si elle est désinstallée, le Helm installé copie cette base une fois dans son dossier `stock`, vérifie la copie, puis garde la sienne. L'originale n'est jamais modifiée ni supprimée.

Toutes les ressources du jeu sont proposées, même jamais notées : `services/marchandises.js` en livre la liste avec la catégorie, et la relit sur UEX une fois par semaine au plus. Une ressource n'entre dans la base que lorsqu'on en ajoute. La catégorie n'est demandée que pour un nom inconnu partout.

## Les réglages

`src/main/settings.js` contient `DEFAULTS`, la liste de tous les réglages avec leur valeur de départ. Un réglage absent de cette liste est refusé. La page ne peut donc pas en inventer.

`LOCAUX` est la liste des réglages propres à ce PC : adresse du jeu, écrans, micro, caméra, modules, fenêtres déjà vues. Ils ne partent pas avec un profil exporté, et un profil importé ne les change jamais. Sinon, le profil d'un autre pourrait envoyer la passphrase ailleurs.

Helm n'ouvre que deux programmes avec lui, Spotify et HWiNFO. Il n'y a pas de réglage pour en lancer d'autres.

# Modules et installeur

Dans le code, « module » a deux sens. Un **écran** est un fichier de `src/ui/modules` (voir [Interface](#interface)). Un **module d'installation** est une partie de Helm qu'on peut ne pas installer. Cette page parle du second.

## Les onze modules d'installation

| Module | Clé | Sans lui | À télécharger |
|---|---|---|---|
| Suivi de la tête | `head` | Pas de vue pilotée par la tête | Rien |
| Voix naturelle | `voice` | Iris parle avec la voix de Windows | 5,4 Go |
| Phrases enregistrées, sous Voix naturelle | `phrases` | Tout est fabriqué sur le PC, phrase par phrase | 74 Mo |
| Écoute permanente | `ear` | La reconnaissance de Windows écoute à la place | Environ 1,3 Go |
| IA locale | `ai` | Iris répond avec ses phrases écrites | Environ 7 Go |
| Mon hangar | `hangar` | Pas d'écran HANGAR, ni de questions à Iris dessus | Rien (la page de l'extension s'ouvre à la fin de l'installation) |
| Helm sur tablette | `tablette` | Pas de page Tablette dans Réglages, et rien n'écoute sur le réseau | Rien |
| Discord | `discord` | Ni salon vocal, ni chat | Rien |
| Spotify | `spotify` | Ni lecteur, ni playlists, et l'appli Spotify ne s'ouvre pas avec Helm | Rien |
| Radio Fréquence Orbite, sous Spotify | `radio` | Pas d'épisode entre deux chansons | Environ 59 Mo |
| Iris dans Discord, sous Iris | `externe` | Pas de bouton EXTERNE. Demande aussi le module Discord | 1,3 Mo (VB-CABLE, installé à la fin) |

Le reste de Helm est toujours installé.

## De la case cochée à l'écran

:::flux
Installeur | Écrit les choix dans helm-install.ini
Premier lancement | Helm lit ce fichier, puis l'efface
applyModule() | Télécharge, règle ou arrête chaque module
Réglages | Les choix sont gardés dans modules.*
Page | Ce qui manque est masqué
:::

- `applyModule` est dans `src/main/index.js`. C'est là qu'un module s'active ou se coupe.
- Dans la page, un élément marqué `data-mod="spotify"` disparaît si ce module est absent. La règle est dans `styles/base.css`.
- La voix, l'écoute et l'IA se changent aussi dans RÉGLAGES. Pour les autres, il faut relancer l'installeur.

## Ce que fait l'installeur

Il est fait avec Inno Setup (`build/helm.iss`), pour l'utilisateur seul, sans droits administrateur. Helm s'installe dans `%LOCALAPPDATA%\Programs\Helm`.

Il demande d'abord la langue, français ou anglais. La page suivante, « Avant d'installer », dit ce que fait Helm, ses limites, ce que deviennent les données et qui contacter : la licence du SDK le demande. Elle n'est montrée qu'une fois. Le lien du serveur Discord vient de `contact`, dans `package.json` : le même sert au bouton des mentions légales. Les couleurs sont posées par `Habille()`. Les images de `build/installeur` sont faites avec le logo et les écrans de l'aide par `outils\installeur\images.ps1`, à relancer si l'un d'eux change.

- La fenêtre est dessinée par-dessus celle d'Inno : une colonne avec le logo et les étapes, la page à droite, un bouton bleu en bas. Les vraies listes et les vrais boutons d'Inno restent, hors de la vue (`Loin`), et tout passe par eux.
- La page des modules montre six cartes (`Element`, genre `CARTE`) et la fiche de celle qui est choisie, avec ses options à droite. Un interrupteur coche ou décoche la ligne de `[Components]` (`Bascule`). Les deux réglages de Windows sont sur la page « Ton PC ».
- Pendant un téléchargement ou l'installation, quatre écrans de Helm se suivent (`Decor`, `Avance`). La page « Prêt à installer » se passe toute seule.
- Essayé dans un installeur sans Helm dedans : à la souris, en mise à jour avec Helm ouvert, avec un vrai téléchargement, et en silencieux.
- Les tailles sont mesurées par `package.ps1` au moment de construire, et écrites dans `build/tailles.iss`.
- Une mise à jour remplace tout le dossier du code : aucun ancien fichier ne reste.
- Les réglages sont ailleurs (voir [Données](#donnees)) : une mise à jour n'y touche pas.
- **Iris dans Discord et Discord** vont ensemble : cocher la première coche le second, décocher le second décoche les deux (`ClicCase`).
- **La dernière page** propose ce qui reste à faire, une case par chose : installer VB-CABLE, ouvrir la page de l'extension du hangar, lancer Helm. VB-CABLE est téléchargé depuis le site de son éditeur, seulement s'il n'y a ni câble ni VoiceMeeter sur le PC.
- **Les phrases d'Iris** sont téléchargées pendant l'installation (`PrendrePhrases`), seulement si Iris, sa voix naturelle et « Phrases enregistrées » sont cochées. L'installeur lit le même dépôt GitHub que `services/paquet.js`, vérifie l'empreinte, puis pose `phrases/phrases.zip` dans les données de Helm. Le même pack déjà là n'est pas repris. En cas d'échec, l'installation continue et Helm les prend à son premier lancement.
- **La radio** se télécharge de la même façon, si elle est cochée (`TeleRadio`). Les deux packs partagent la même procédure (`PrendrePack`). `/radio=coupe` et `/radio=abime` simulent les pannes.
- **La désinstallation** attend que Helm soit fermé, puis demande quoi supprimer : les réglages, les modèles, le démarrage de HWiNFO. En silencieux, tout reste.
- **Un essai** se compile avec `/DESSAI` : un fichier bidon à la place de Helm. Avec `/DDONNEES=dossier` en plus, la désinstallation travaille sur ce dossier-là, jamais sur les vraies données. `/phrases=coupe` et `/phrases=abime`, au lancement de l'essai, simulent un réseau coupé et un fichier abîmé.

## Comment il est construit

`build/package.ps1` enchaîne six étapes et s'arrête à la première erreur.

1. Vérifier le code, refaire l'aide et ce wiki, et fabriquer la copie anglaise.
2. Vérifier que l'icône est là. Elle est faite par `outils/logo/icone.py` à partir du logo.
3. Copier Electron dans `dist/Helm`.
4. Copier le code et la licence.
5. Copier les bibliothèques utiles, sans les outils de développement.
6. Compiler l'installeur.

# Les deux langues

Helm existe en français et en anglais. Le code est écrit une seule fois, en français. La copie anglaise est fabriquée à partir de lui.

> [!deux] Une modification se fait toujours dans les deux langues
> Écrans, aide, wiki, phrases d'Iris, radio, installeur : le français et l'anglais changent ensemble. Plusieurs contrôles arrêtent la construction quand l'un a bougé sans l'autre.

## Comment Helm choisit

:::flux
Installeur | Demande la langue avant tout le reste
helm-install.ini | Porte ce choix jusqu'à Helm
langue.txt | Le garde, dans les données de Helm
main/langue.js | Le lit avant tout autre fichier
src/en | Remplace chaque fichier qui a sa copie anglaise
:::

- **Un fichier demandé, une copie rendue.** Page, service, aide, wiki : `copie()` donne le fichier de `src/en` s'il existe, sinon l'original. Le reste du code ne sait pas dans quelle langue il tourne.
- **Changer de langue**, dans RÉGLAGES › Écran et démarrage, relance Helm. Les réglages, les touches et les listes ne bougent pas. Les packs de la radio et des phrases sont remplacés par ceux de la langue.
- **Une tablette ou un téléphone** suit la langue du PC.
- **Les données reprises en ligne** (lieux, minage, notifications) arrivent en français : `donnees()` remplace les mots connus, et rien d'autre.

## Où est l'anglais

| Quoi | Français | Anglais |
|---|---|---|
| Écrans et services | `src` | `src/en`, fabriqué par `build/langue.cjs` avec `langue/en.json` |
| Ordres à la voix | `core/iris-ordres.js` | `core/iris-anglais.js` |
| Personnage du joueur | `core/histoire-tri.js` | `core/histoire-anglais.js` |
| Aide | `aide/aide.md` | `aide/aide-en.md`, et ses images dans `src/en/aide/images` |
| Wiki | `wiki/wiki.md` | `wiki/wiki-en.md`, et `wiki/code-en.json` pour les phrases lues dans le code |
| Radio et phrases enregistrées | `Frequence_Orbite.zip`, `Phrases_Iris.zip` | `Frequence_Orbite_EN.zip`, `Phrases_Iris_EN.zip` |
| Installeur | `build/helm.iss` | Le même fichier, chaque texte dans les deux langues |

## Changer un texte

1. Change-le en français, dans le code.
2. `node --expose-internals build/langue.cjs ecrit` refait `src/en` et dit combien de textes n'ont pas d'anglais. `liste` les donne, `ajoute` range les traductions dans `langue/en.json`.
3. Une nouvelle phrase comprise par Iris demande sa formule dans `core/iris-anglais.js`, et son essai dans `build/ordres-en.mjs`.
4. L'aide et le wiki : la même modification dans les deux textes, ligne pour ligne.

## Les contrôles

- `langue.cjs verifie` dit si `src/en` est à jour.
- `ordres.mjs --en` dit chaque phrase en anglais, et attend la même action que sa phrase française. Chaque phrase anglaise de l'aide y passe aussi.
- `jumelles()`, dans `build/pages.mjs`, compare l'aide et le wiki ligne par ligne : mêmes titres, mêmes tableaux, mêmes images, mêmes liens. Il garde une empreinte de chaque partie. Une partie changée dans une seule langue arrête tout. `--valide` accepte une faute corrigée d'un seul côté.

## À savoir sur les deux langues

- **Les mots du jeu restent en anglais** dans le Helm français : STAGGERED, JUMP POINT, LOADOUT. Iris comprend les deux.
- **Les noms internes restent en français** (clés, canaux, noms des soutes). Seul ce qui s'affiche ou se dit est traduit.
- **Une traduction peut être propre à un fichier** : `fichier.js|texte`, dans `langue/en.json`. Elle passe avant l'autre.

# Sécurité et licence

## Les règles du SDK

La licence du SDK de Star Citizen fixe des limites. Elles expliquent beaucoup de choix du code.

| Règle | Conséquence dans Helm |
|---|---|
| Le joueur contrôle chaque action | Tout passe par `fire()` ou `keys.js`, sur un geste ou une phrase |
| Pas d'automatisation ni de macro | Toucher le troisième carré d'énergie n'envoie pas deux appuis |
| Télémétrie réservée au joueur | Elle ne quitte jamais le PC. Une IA en ligne, si le joueur en relie une, ne reçoit ni position, ni vaisseau, ni état du vol |
| Pas de données d'autres joueurs | Helm n'affiche jamais le nom d'un autre pilote |
| Gratuit et non officiel | Aucun logo ni police du jeu, mention d'indépendance partout |

Avant d'ajouter une fonction, relis `proto/LICENSE-SDK.txt`. En cas de doute, ne l'ajoute pas.

## Protéger la page

- La page tourne en bac à sable, sans Node (`sandbox`, `contextIsolation`).
- Une règle CSP, dans `index.html`, limite ce qu'elle peut charger.
- Elle ne peut ni ouvrir une fenêtre ni changer d'adresse.
- Le protocole `helm://` ne sert que des noms de fichiers vérifiés, dans une liste fermée de dossiers.
- MediaPipe contient un envoi de statistiques à Google : il est bloqué.

## Protéger l'accès d'une tablette

- Le serveur n'écoute que sur une adresse privée du PC, et refuse un appareil qui n'en a pas une.
- Un appareil entre avec un code de huit caractères, demandé sur le PC, valable cinq minutes et une seule fois. Huit erreurs l'annulent. Dans le QR code, il est après le `#` : il ne part pas dans l'adresse demandée.
- Il reçoit un jeton au hasard dans un cookie que la page ne peut pas lire. Le PC n'en garde que l'empreinte, chiffrée par Windows.
- L'en-tête `Host` doit être l'adresse du PC, et `Origin` la page de Helm : un site d'Internet ne peut pas passer par le navigateur de la tablette.
- Le pare-feu et le type de réseau de Windows sont l'affaire du joueur. Helm n'y touche pas.
- La liaison n'est pas chiffrée. Un certificat fait maison afficherait une alerte à chaque appareil : le choix est de rester sur le réseau de la maison.

La licence du SDK demande que la télémétrie reste sur l'appareil du joueur et ses périphériques. C'est pourquoi le partage est réservé à ses propres écrans, sur son réseau, et n'existe pas pour ses équipiers.

## Les secrets

La passphrase saisie à la main, le secret et le jeton Discord, le jeton Spotify, et les clés d'IA en ligne sont chiffrés par Windows (DPAPI). La page sait seulement s'ils sont renseignés. Ils ne sont ni affichés, ni écrits dans le journal, ni exportés avec un profil.

## Ce que Helm télécharge

Rien ne se télécharge sans raison visible. Les moteurs viennent de leurs sources officielles. Les modèles 3D, les images, les fiches des vaisseaux et leurs pièces viennent de FleetYards, les données de fabrication du wiki Star Citizen, les prix d'UEX (tables entières, une fois par jour au plus), les packs de la radio et des phrases d'Iris du dépôt public GitHub `helm-packs` de l'auteur. Les images des planètes ne se téléchargent pas : elles sont lues dans le jeu installé. Les demandes ne contiennent aucune information sur le joueur.

# Optimisation

Helm partage le PC avec un jeu très gourmand. Chaque mesure répond à un problème précis.

## Pendant que le jeu tourne

| Mesure | Hors jeu | En jeu |
|---|---|---|
| Hologramme | 30 images/s | 20 images/s, 30 quand le vaisseau penche |
| Capteurs du PC | Toutes les secondes | Toutes les 2 secondes |
| Écoute | Carte graphique | Processeur, modèle réduit |
| Voix préparées d'avance | Oui, si la carte graphique est libre | Suspendues |

Les capteurs, la lecture d'écran et la table de mixage tournent en priorité basse. Windows sert donc le jeu avant eux. Les touches, la voix et l'écoute gardent la priorité normale, sinon la réponse traînerait.

## L'écran de veille

`core/veille.js` décide quand il s'ouvre, `core/veille-scenes.js` dessine les onze scènes. Il ne s'ouvre jamais pendant que Star Citizen tourne. `services/perf.js` signale une fenêtre en plein écran : l'animation se fige alors, et la carte graphique ne travaille plus. L'image ou la vidéo du joueur passe par `helm://veille`, servie par `services/veille.js`, toujours sans le son.

## L'iris d'Iris

`core/iris-oeil.js` le dessine sur la carte graphique, en petit dans la colonne de droite et en grand dans une scène de l'écran de veille. En petit, c'est une image fixe tant qu'elle se tait. Quand elle parle, il se redessine trente fois par seconde, d'après le son de sa voix (`suitVoix`, dans `core/voice.js`). Les voix des stations et des alertes ne le font pas bouger. Sans 3D sur le PC, le cœur reste à sa place.

## Dessiner moins

- La télémétrie arrive au plus 20 fois par seconde à la page.
- Plusieurs images reçues entre deux rafraîchissements ne donnent qu'un seul dessin (`schedule`, dans `app.js`).
- Seul l'écran affiché se redessine.
- `setText`, `setClass`, `setHtml` et `setHidden` ne touchent à la page que si la valeur a changé. Écrire deux fois la même valeur coûterait un calcul de mise en page.
- L'hologramme attend sa prochaine image avec une minuterie. Demander chaque image de l'écran ferait travailler toute la page 165 fois par seconde.
- Pas de `transition` ni d'animation sur ce qui change à chaque image, ni sur ce qui est caché : elles ne s'arrêteraient jamais.
- Les listes utilisent un seul écouteur (`onTap`) au lieu d'un par ligne.

## Charger moins

- Un écran n'est chargé qu'à sa première ouverture.
- Les modèles 3D légers sont utilisés par défaut.
- L'index des vaisseaux est gardé une semaine.
- Les moteurs quittent la mémoire quand ils ne servent plus : 90 s pour la conversation, 5 min pour la voix (20 min en jeu, pour ne pas recharger pendant une session).
- La lecture d'écran ne tourne que sur les pages qui en ont besoin.

## Alléger l'installation

- Les moteurs lourds ne sont pas dans l'installeur : Helm les télécharge si le module est choisi.
- Seules les langues française et anglaise d'Electron sont gardées.
- Les outils de développement ne sont pas copiés.

## Mesurer ce que Helm prend

`services/rapport.js` fait un rapport de diagnostic, à la demande du joueur seulement (RÉGLAGES, Helm). Rien ne tourne le reste du temps, et rien n'est lu avant son accord : `previens`, dans `core/rapport.js`, lui donne à chaque fois la liste de ce qui est relevé.

- Toutes les cinq secondes, une heure au plus, `helm-cout.ps1` relève le processeur, la carte graphique et la mémoire de Helm et des programmes qu'il a ouverts. La charge du PC vient de `perf.js`.
- La mesure ne se compte pas elle-même. Elle prend environ huit millisecondes de processeur par seconde sur un i9-14900K.
- `services/rapport-avis.js` en tire un verdict et des conseils. Helm pèse peu sous 5 % du processeur et 8 % de la carte graphique, et lourd à partir de 12 % et 20 %. Une mémoire vidéo pleine dont Helm tient plus de 15 % compte aussi contre lui.
- La chaleur se compare avant et pendant le jeu, si la mesure a démarré une minute avant lui. La carte graphique est signalée à 84 °C, le processeur à 95 °C. La température du processeur vient de HWiNFO, celle de la carte de NVIDIA.
- La page dit aussi quel écran était affiché. Elle tient dans un seul fichier, bien en dessous des 10 Mo d'un message Discord.
- `services/rapport-reglages.js` y ajoute les réglages : l'IA, la voix, l'écoute, les modules, puis ce qui a changé depuis l'installation. Seulement des cases, des nombres et des choix dans une liste fermée. Pour la liaison du jeu, Discord et Spotify, la page dit s'ils sont réglés, jamais avec quoi.
- Le pseudo, les chemins de dossier et les paroles n'y sont jamais. La télémétrie non plus, images par seconde comprises : la licence du SDK la garde sur le PC du joueur.

# Choix techniques

Pour chaque choix, ce qui a été retenu et pourquoi.

## Le socle

| Choix | Pourquoi |
|---|---|
| **Electron** | Un seul langage pour l'écran et les services, la 3D incluse, et un accès complet à Windows par Node |
| **Pas de framework** | L'interface se redessine jusqu'à 20 fois par seconde : écrire directement dans la page est plus léger et plus prévisible |
| **Pas de compilation** | On modifie un fichier, la fenêtre se recharge. Rien à construire, rien à casser |
| **Deux langues, un seul code** | La copie anglaise est fabriquée : il n'y a pas un deuxième Helm à entretenir |
| **SQLite intégré à Node** | Aucun module à compiler, une vraie base, un seul fichier à sauvegarder |
| **PowerShell pour Windows** | Déjà présent sur chaque PC : aucun programme tiers à installer ni à signer |

## Le jeu

| Choix | Pourquoi |
|---|---|
| **La télémétrie officielle** | C'est la seule source autorisée. Lire la mémoire du jeu est interdit et déclencherait l'anti-triche |
| **La lecture d'écran pour le reste** | Elle ne voit que ce que le joueur voit déjà, comme un logiciel de streaming |
| **Une fenêtre qui ne prend jamais le focus** | Toucher Helm ne fait pas sortir du jeu, et les touches envoyées arrivent au bon endroit |
| **Un clavier à l'écran** | Conséquence du choix précédent : le clavier physique reste au jeu |
| **Un faux jeu complet** | On développe et on teste sans lancer Star Citizen, avec le même protocole |

## Iris

| Choix | Pourquoi |
|---|---|
| **Des répliques écrites d'abord** | Elles sont instantanées, contrôlées et préparées d'avance par la voix. L'IA est réservée à la conversation |
| **Une IA locale d'origine** | La licence garde la télémétrie sur le PC, et rien ne dépend d'un abonnement. Celle d'un autre PC ou d'un compte en ligne est un choix du joueur |
| **Une seule voix de synthèse** | Un seul moteur à installer et à entretenir. Les treize voix sont des échantillons du même modèle |
| **Une liste fermée de commandes** | L'IA peut se tromper de phrase, jamais inventer une action |
| **Une rancune limitée** | Elle boude pour rire. Un ordre est toujours exécuté et confirmé |

## Ce qui a été abandonné

| Abandonné | Remplacé par | Raison |
|---|---|---|
| VoiceAttack | Ordres à la voix d'Iris | Un programme de moins à installer |
| OpenTrack obligatoire | Suivi de la tête intégré | Une caméra ne sert qu'à un programme à la fois |
| Piper | Qwen3-TTS | Une voix plus naturelle, et une seule pour tout |
| `settings.json` | Base SQLite | Un fichier unique grossissait et mélangeait tout |
| Bascule automatique en COMBAT | Bouton COMBAT | Un impact ne doit pas changer l'écran tout seul |

@groupe Développer

# Histoire et méthode

## Les versions

| Version | Date | Ce qui change |
|---|---|---|
| 5 | 19/12/2026 | Premier panneau : télémétrie, hologramme, lecture de la signature radar |
| 0.6.0.0 | 22/12/2026 | Réécriture complète : services séparés, écrans en modules, réglages au doigt, Iris, base SQLite, installeur |
| 0.6.1.0 | 23/12/2026 | BORD refait, tailles adaptées à la dalle, frein à main, radio, licence du code, ce wiki |
| 0.6.2.0 | 26/12/2026 | Contrôle avant décollage, alerte rouge, bandeau d'alerte sans Iris, annonces de la radio à part |
| 0.6.3.0 | 26/12/2026 | Ordres Discord et Spotify à la voix, « Iris, stop » qui éteint l'IA, barre des tâches cachée sur l'écran de Helm |
| 0.6.4.0 | 26/12/2026 | Écran HANGAR : les vaisseaux du joueur en 3D, leur valeur, leurs prêts et leur équipement. Modules d'extraction corrigés dans BORD › MINAGE |
| 0.6.4.1 | 26/12/2026 | Équipement de minage : calcul automatique et modules conseillés. BORD libère ses modèles 3D. « Iris, dis bonjour » |
| 0.6.5.0 | 26/12/2026 | Helm sur une tablette couchée : serveur local, QR code, appareils autorisés, mise en page à elle. Notifications par-dessus le jeu |
| 0.6.5.1 | 26/12/2026 | Plusieurs écrans : un ordre ne part jamais deux fois |
| 0.6.6.0 | 26/12/2026 | L'aide de Helm, ouverte depuis le logo. Chaque tablette suit le jeu ou reste sur sa page |
| 0.6.7.0 | 26/12/2026 | Approche refaite et en tête haute, téléphone, fin de session, achats en jeu, planification, prix d'achat et de vente, réglages rangés. Écran de veille, missions lues par Iris, minuteurs |
| 0.6.8.0 | 26/12/2026 | Écran LOGISTIQUE à la place de STOCK et ATELIER. Objets par station lus dans le journal, liste de courses unique avec le trajet, rappel de l'équipement au départ, réputations par échelons avec les points des missions réussies, données du jeu reprises sans mise à jour |
| 0.6.9.0 | 26/12/2026 | Le personnage du joueur, dont Iris s'inspire. Une seule recherche dans LOGISTIQUE. Désinstallation qui demande quoi supprimer, VB-CABLE et l'extension du hangar proposés à l'installation. Corrections : Discord décoché, HWiNFO à la fermeture, messages hors ligne, écran noir |
| 0.6.10.0 | 27/12/2026 | Écran de veille revu : dix scènes, diapo et vues prises en jeu |
| 0.6.11.0 | 27/12/2026 | Corrections des essais en jeu : boutons bloqués, commandes en tourelle, énergie recopiée, lecture d'écran refaite, conseil pour un rocher, ordres de moteurs et de boucliers, voix coupée, toutes les manettes et tous leurs axes, suivi de tête qui ne s'inverse plus |
| 0.6.12.0 | 27/12/2026 | 11 000 phrases d'Iris enregistrées d'avance, téléchargées par l'installeur. Iris sans l'IA locale |
| 0.6.13.0 | 28/12/2026 | Corrections des essais de la nuit : approche au train, verrous en deux boutons, scan durci, réponses sans son nom, deux ordres dans une phrase, volumes à la voix, musique d'EXTERNE à niveau constant, claviers numériques |
| 0.6.14.0 | 28/12/2026 | Écran CARTE et repères, données vérifiées au démarrage, radio téléchargée par l'installeur, mots du jeu en anglais compris dans les deux langues |
| 0.6.15.0 | 28/12/2026 | Démarrage réglé par vaisseau dans HANGAR, bandeau des systèmes, écrans du cockpit guidés, position lue sur une ligne de `/showlocation` |
| 0.6.16.0 | 28/12/2026 | Réglages du vaisseau dans HANGAR : énergie, écrans du cockpit, nom |
| 0.6.17.0 | 28/12/2026 | Écran GESTION CARGO : tournée des missions de transport, soute en 3D, guidée par Iris |
| 0.6.17.1 | 28/12/2026 | CARGO passe dans LOGISTIQUE, les stations sur la CARTE. Installeur : la liste des modules se plie et se déplie |
| 0.6.18.0 | 28/12/2026 | CARGO : tes propres marchandises, sans mission, et les caisses comptées taille par taille |
| 0.6.19.0 | 28/12/2026 | CARGO : la vraie forme des soutes, à leur place, avec les modules |
| 0.6.20.0 | 28/12/2026 | Iris se sert de la CARTE et prépare la tournée ; les deux suivent le lieu et le vaisseau |
| 0.6.21.0 | 29/12/2026 | Voix au loin ignorées, filtre de bruit RNNoise, noms de lieux dits à la française |
| 0.6.22.0 | 29/12/2026 | Démarrage avec MON RÉGLAGE, puissance totale réglable, chat du jeu masqué après le FLIGHT READY |
| 0.6.23.0 | 29/12/2026 | BORD à deux états selon le train, touches manquantes, MA POSITION sur Tab, trajet dès le calibrage, anecdotes d'Iris, voix de l'histoire enregistrées d'avance |
| 0.6.24.0 | 29/12/2026 | I.R.I.S. est un sigle, son histoire complétée |
| 0.6.25.0 | 29/12/2026 | Crâne là où le joueur est mort, tournée sur la CARTE, oxygène, ce qu'un patch a changé, chiffres depuis toujours |
| 0.6.26.0 | 29/12/2026 | Clips vidéo : retour en arrière et direct, dossier au choix |
| 0.6.26.1 | 29/12/2026 | Installeur aux couleurs de Helm, page « Avant d'installer », mentions légales complètes, étapes enchaînées éteintes d'origine |
| 0.6.27.0 | 29/12/2026 | L'installeur regarde si le PC suffit pour la voix et l'IA. Star Citizen à 60 images par seconde, expliqué. La cousine d'Iris |
| 0.6.27.1 | 29/12/2026 | Sur le téléphone, l'état d'un bouton s'écrit sous son nom |
| 0.6.28.0 | 29/12/2026 | Points de la CARTE redessinés en balises marines, pavillon noir, déchirure des jump points |
| 0.6.29.0 | 29/12/2026 | Helm en anglais, choisi dans l'installeur ou dans RÉGLAGES |
| 0.6.30.0 | 30/12/2026 | Radio et phrases d'Iris en anglais : chaque langue a ses packs |
| 0.6.31.0 | 30/12/2026 | L'aide et ce wiki en anglais |
| 0.6.31.1 | 30/12/2026 | Limites de FleetYards respectées, ligne de crédit |
| 0.6.31.2 | 30/12/2026 | « Made By The Community » sur l'écran de veille |
| 0.6.32.0 | 30/12/2026 | Filtres de la CARTE, stats du vaisseau dans Loadout |
| 0.6.33.0 | 30/12/2026 | CRAFTING dans LOGISTIQUE, FleetYards en secours du wiki |
| 0.6.34.0 | 30/12/2026 | Le petit jeu d'Iris et sa confiance, l'anniversaire du joueur sur Discord, le rapport de diagnostic |
| 0.6.35.0 | 31/12/2026 | Six nouveaux boucliers en 3D, l'Arrow sur COCKPIT sans vaisseau, la notification d'une vidéo ouvre son dossier, « Macros » |

La version 5 tenait dans quelques gros fichiers. La 6 sépare chaque sujet, pour pouvoir en changer un sans toucher aux autres.

## La façon de travailler

Helm a été développé avec Claude, l'IA d'Anthropic. Deadspyer décide, décrit ce qu'il faut et essaie sur la vraie dalle et en jeu. Claude écrit le code et le vérifie en démo.

1. Une demande est notée, puis discutée si elle change beaucoup de choses.
2. Le code est écrit et essayé dans une copie de travail.
3. Chaque écran est vérifié en démo, en plein écran et en fenêtre.
4. Les changements arrivent d'un coup dans le vrai dossier.
5. La revue se fait élément par élément, et les corrections sont appliquées ensemble.
6. L'installeur n'est construit qu'à la fin d'une série.

`SUIVI.md` dit ce qui est fait, et si c'est vérifié en démo ou en jeu. `NOUVEAUTES.md` liste les changements par version.

## Numéros de version

Quatre chiffres. Le troisième change pour des nouveautés, le quatrième pour des corrections. La 1.0.0.0 sera la première version publique, une fois Helm terminé et testé.

# Développer

## Préparer

Il faut Windows 10 ou 11 et Node.js. Inno Setup 6 ne sert qu'à construire l'installeur.

```
npm install
npm run demo
```

## Lancer

| Commande | Effet |
|---|---|
| `npm run demo` | Helm avec le faux jeu. Aucune touche envoyée |
| `lancer-dev.cmd` | La démo en fenêtre, avec rechargement automatique. Peut tourner à côté du Helm installé |
| `npm run check` | Vérifie la syntaxe de tout le code et la règle CSP |
| `npm run wiki` | Refait ce wiki, dans les deux langues |
| `npm run aide` | Refait l'aide de ceux qui se servent de Helm, dans les deux langues |
| `npm run dist` | Construit l'installeur dans `dist` |

Avec `--live`, un fichier de `src/ui` modifié recharge la fenêtre. Un fichier de `src/main` modifié redémarre Helm.

## Options utiles

| Option | Effet |
|---|---|
| `--demo` | Faux jeu |
| `--langue=en` | Helm en anglais, pour cet essai seulement |
| `--size=1920x720` | Fenêtre de cette taille |
| `--mock-at=20` | Rejoue le scénario du faux jeu à partir de 20 s |
| `--profil=dossier` | Données à part, pour un essai isolé et muet |
| `--capture=image.png` | Prend une photo, puis quitte |
| `--space=stock` | Écran à ouvrir avant la photo |
| `--click=A\|B` | Boutons à toucher avant la photo |
| `--avec-son` | Rétablit Iris et les alertes pendant un essai |

Le simulateur de la démo change la situation : décollage, saut, impact, missile… Dans la console de la page, `HelmApp.iris.event("hit")` fait réagir Iris directement.

## Conventions

- Chaque fichier commence par la mention de licence, puis par un commentaire qui dit à quoi il sert. La page [Fichiers](#fichiers) est faite à partir de ces commentaires.
- Le code et les commentaires sont en français. Ce qui s'affiche ou se dit existe aussi en anglais : voir [Les deux langues](#les-deux-langues).
- Un commentaire explique pourquoi, pas ce que la ligne fait déjà voir.
- Un texte venu de l'extérieur passe par `esc()` avant d'aller dans du HTML.
- Une nouvelle bibliothèque ou source de données s'ajoute à l'article 4 de `LICENCE.txt`.
- Pas de chemin de dossier écrit en dur.

Avant d'écrire une petite fonction, regarde si elle existe :

| Besoin | Où |
|---|---|
| Commande Windows, téléchargement JSON, script lu ligne par ligne | `services/outils.js` |
| Dossier du jeu et canal (LIVE, PTU…) | `services/jeu.js` |
| Moteur local qui répond en HTTP (Whisper, Ollama) | `services/serveur-local.js` |
| Texte, classe, HTML, éclat d'un bouton, comparaison de noms | `core/util.js` |
| Lieu du joueur, contrat suivi, état du vaisseau | `data/decks.js` |
| Zone de lecture de l'écran | `core/zone.js`, et `services/zonesouris.js` pour la tracer à la souris sur l'écran du jeu |
| Position de la tête à partir de trois points | `core/posit.js` |
| Page qui ne répond plus, écrite au journal | `core/battement.js` et `main/index.js` |
| Vocabulaire soufflé à Whisper, selon la situation | `services/souffle.js` |

## Vérifier avant de livrer

1. `npm run check`, puis, dans `build` : `themes.mjs`, `ordres.mjs`, `histoire.mjs`, `passe.mjs`, `recette.mjs` et `tete.mjs`. En anglais : `langue.cjs ecrit`, puis `ordres.mjs --en`.
2. L'écran modifié, en démo, en 1920 × 720 puis en fenêtre, dans les deux langues.
3. Aucun texte coupé, aucun bouton trop petit.
4. Ce qui envoie une touche : à essayer en jeu, et à noter dans `SUIVI.md`.

## Mettre à jour ce wiki

Les textes sont dans `wiki/wiki.md` et, ligne pour ligne, dans `wiki/wiki-en.md`. Les pages de la partie Référence et les chiffres de l'accueil sont lus dans le code par `build/wiki.mjs`. L'installeur refait le wiki à chaque construction.

Un commentaire changé en tête d'un fichier demande aussi son anglais : `wiki/a-traduire.json` donne les phrases qui manquent, et `wiki/code-en.json` les garde une fois traduites.

## L'aide, pour ceux qui s'en servent

Le wiki parle à ceux qui modifient Helm. L'aide explique chaque écran à celui qui s'en sert. Ses textes sont dans `aide/aide.md` et `aide/aide-en.md`, avec la même écriture que le wiki. `build/aide.mjs` en fait `src/aide/index.html` et `src/en/aide/index.html`. Les deux partagent leur mise en page : `build/pages.mjs`.

- **Les entrées** : le logo, Réglages › Application, et ÉCRAN sur une tablette. `src/ui/core/aide.js` dit quelle page ouvrir pour chaque écran.
- **Sur le PC**, Windows perd le `#page` d'une adresse de fichier. Une petite page par sujet, dans `src/aide/p`, y mène.
- **Sur une tablette**, `tablette.js` la sert à l'adresse `/aide/index.html`, aux appareils autorisés seulement.
- **Les images** viennent de la démo, photographiée par `outils/aide/captures.mjs`, hors de l'application, avec `LANGUE=en` pour les anglaises. Il note aussi la place de chaque numéro, dans `aide/reperes.json` et `aide/reperes-en.json`. Aucune image de FleetYards n'y entre : l'installeur part chez des amis.
- **Les contrôles** : `build/aide.mjs` s'arrête si une page, une image ou un repère manque. `build/ordres.mjs` vérifie que chaque phrase écrite dans l'aide lance bien un ordre, dans les deux langues.

Un écran change ? Corrige les deux textes, refais ses deux images, puis lance `npm run aide`.

# Recettes

## Ajouter une commande du jeu

1. Trouve le nom de l'action dans `actions-jeu.json`, ou dans la liste que Helm enregistre dans son dossier de données.
2. Ajoute-la dans `src/ui/data/decks.js` : nom, texte, icône et état.
3. Affiche-la avec `keyFor("nom_action")` et `keyRow`. Ajoute `guard: "hold"` si elle est risquée.

Pour une touche du clavier, ajoute d'abord un réglage, puis appelle `window.helm.keys.combo` depuis un appui.

## Ajouter un réglage

1. Sa valeur de départ va dans `DEFAULTS`, dans `src/main/settings.js`.
2. Sa ligne va dans la bonne rubrique de `src/ui/modules/reglages.js`.
3. Lis-le avec `S("rubrique.nom", valeur)`.
4. Si un service en dépend, écoute-le avec `quand(/^rubrique\.nom$/, fonction)` dans `index.js`. Un profil importé déclenche aussi cette écoute.
5. S'il n'a de sens que sur ce PC, ajoute-le à `LOCAUX`.

## Ajouter un écran

1. Crée `src/ui/modules/nom.js` avec `mount`, `show`, `hide` et `frame`.
2. Ajoute une ligne dans `SPACES`, dans `app.js`.
3. Pour qu'Iris puisse l'ouvrir, complète `ECRANS` dans `iris-ordres.js`, et la liste des actions dans `data/ordres.js`.

## Ajouter un service

1. Crée `src/main/services/nom.js`, avec une classe et une méthode `stop`.
2. Démarre-le dans `index.js` et ajoute son nom à la liste de `stopServices`.
3. Ouvre ses canaux avec `handle` et `send`.
4. Expose-les dans `src/preload.js`.

## Ajouter une réaction d'Iris

1. Déclare la situation dans `EV`, dans `iris-reactions.js`.
2. Écris ses phrases neutres dans `EVENTS`, dans `data/persona.js`, pour les trois caractères. Celles de ses jauges vont dans `SITUATIONS`, dans `data/iris-tons.js`.
3. Détecte le changement dans `scan`, en comparant avec `prev`, et appelle `event("nom")`.
4. Essaie avec `HelmApp.iris.event("nom")`.

La voix prépare toute seule les nouvelles phrases, sauf celles qui contiennent une valeur variable.

## Ajouter une table

1. Ajoute-la à `SCHEMA`, dans `services/helmdb.js`, avec un commentaire par colonne peu claire.
2. Une colonne ajoutée à une table existante demande aussi un `ALTER TABLE`.

# Pièges connus

## Windows

- **La fenêtre sans focus disparaît de la barre des tâches.** Helm l'y remet après l'affichage, et la retire avant de fermer. Un seul ajout, sinon chaque appel crée un bouton de plus.
- **Un processus enfant meurt avec Helm.** Si la touche du frein est enfoncée, elle le resterait. `keys.ps1` est donc lancé à travers `cmd` : il survit le temps de la relâcher.
- **Une touche tapée pendant que Helm écrit dans le chat s'écrirait dedans.** `keys.ps1` pose un crochet clavier de Windows le temps de la ligne, avec une durée limite. Ce que le joueur tient encore, ou a tapé entre-temps, repart vers le jeu à la fin.
- **`/showlocation` ne part que sur un appui ou une phrase du joueur**, une ligne à chaque fois. Jamais de boucle : ce serait une macro.
- **La touche de MA POSITION est regardée, pas prise.** `keys.ps1` (`Guette`) lit l'état de cette seule touche, et seulement à pied, jeu devant. Le jeu la reçoit comme avant. Celles du chat et Échap sont lues aussi, pour savoir si le chat est ouvert.
- **Une touche pour le jeu ne part que si le jeu est devant.** Sinon elle irait à Chrome ou à Discord. Le frein à main se resserre après une ligne de chat ou un Alt+Tab.
- **Le jeu nomme ses touches par leur place sur un clavier américain.** `binds.js` (`FRANCAIS`) les traduit si Windows a un clavier français : « semicolon » est la touche M.
- **Le quantum calibre en se disant prêt** (`IDLE` avec un `calibration_ratio`). `ALIGNING` ne vient qu'une fois le saut lancé.
- **Une touche relâchée quand le jeu n'est plus devant n'est jamais vue par lui.** Le jeu garde alors le frein serré. `keys.ps1` attend que le jeu revienne au premier plan pour la relâcher.
- **Photographier un écran coûte cher.** `desktopCapturer` prend tous les écrans du PC en taille réelle. `scanreader.js` ne copie que la zone, et ne garde cette voie qu'en secours, avec une limite de temps.
- **La barre des tâches reste devant Helm.** Windows ne la cache que devant une fenêtre plein écran qui a la main, et Helm ne la prend jamais. `services/barre.js` lance `barre-taches.ps1`, qui cache la barre de l'écran de Helm et regarde toutes les 150 ms si elle est revenue. Il ne touche jamais à l'écran principal, et ne fait rien en mode fenêtré. Lui aussi passe par `cmd` : si Helm plante, il rend la barre avant de s'arrêter.
- **Le jeu en plein écran exclusif** sort de cet état si Helm prend le clavier. Dans ce cas, Helm garde son clavier à l'écran.
- **Surveiller un dossier signale aussi les lectures.** Le mode `--live` compare la date et la taille avant de recharger.
- **PowerShell 5.1 lit un `.ps1` sans BOM en ANSI.** Un script avec des accents doit être en UTF-8 avec BOM.
- **PowerShell échange ses textes en page 850.** Un script qui parle avec Node doit régler son entrée et sa sortie en UTF-8, sinon les accents arrivent abîmés.
- **PowerShell ne distingue pas les majuscules.** `$watch` et `$Watch` sont la même variable. Un paramètre typé `[string]` le reste : y ranger une liste la recolle en un seul texte.
- **HWiNFO coupe son partage** après 12 heures dans sa version gratuite. L'écran PC le signale.

## Electron et la page

- **`handle()` retire déjà l'événement.** La fonction reçoit seulement les paramètres de la page : écris `(c) => …`, pas `(_e, c) => …`. Avec `ipcMain.on`, au contraire, l'événement est là.
- **L'import map est protégée par une empreinte.** Si tu la modifies, `npm run check` donne la nouvelle empreinte à mettre dans la règle CSP.
- **La classe `space` est celle des écrans.** Ailleurs, elle cache l'élément. La barre d'espace du clavier a disparu comme ça.
- **`backgroundThrottling` est coupé.** Sinon, la page ralentit quand le jeu la recouvre, et le suivi de la tête s'arrête.

- **Une fenêtre peut ne rien dessiner.** Chromium la croit cachée et attend. Si rien n'arrive en 3 s, `veilleDessin` la réaffiche.

## Le jeu

- **Un mode réservé à SCM ou à NAV est refusé dans l'autre.** Le champ `needMm` l'annonce avant d'envoyer la commande.
- **Les détails d'un contrat n'arrivent que dans une seule image.** `index.js` les garde pour les suivantes.
- **Après une mise à jour du jeu,** les données de minage, les signatures radar et les qualités sont à refaire. Chaque fichier de `src/ui/data` donne sa source et sa version.

## Restes d'anciennes versions

- Le pupitre n'a plus d'écran. Il n'en reste qu'une table, gardée parce qu'elle peut contenir des données du joueur.
- `README.md` décrit encore certains anciens écrans. En cas de doute, le code a raison.

@groupe Référence

# Fichiers

Cette page est faite automatiquement à partir du commentaire en tête de chaque fichier. Seul le début est repris : la suite est dans le fichier.

{{fichiers}}

# Dépendances

Avant de modifier un fichier, regarde qui s'en sert. Les liens sont lus dans les `import` et les `require`. Les fichiers de textes et de données y sont aussi. Les échanges par messages (`bus` et canaux) n'y figurent pas.

{{dependances}}

# Canaux

Tout ce qui passe entre la page et le processus principal, lu dans `src/main/index.js`.

- **Demande :** la page appelle et attend une réponse.
- **Envoi :** la page prévient, sans réponse.
- **Annonce :** le processus principal prévient la page.

{{canaux}}

# Réglages

Les valeurs de départ, lues dans `DEFAULTS`. Les secrets n'y figurent pas.

{{reglages}}

# Tables

Les tables de `helm.db`, lues dans `services/helmdb.js`.

{{tables}}
