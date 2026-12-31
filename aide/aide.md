@groupe Pour commencer

# Bienvenue

Helm est un tableau de bord pour Star Citizen. Il montre ce que fait ton vaisseau, et ses boutons envoient les commandes au jeu. Il se pose sur un écran tactile à côté du tien, ou sur une tablette.

:::image accueil L'écran de Helm
menu | Le menu | Un écran par usage. Celui qui est ouvert est en couleur.
aide | Le logo | Touche-le pour ouvrir cette aide, à la page de l'écran où tu es.
etat | L'état du jeu | Point vert : Helm reçoit les données du jeu. À côté, ton mode, ton vaisseau et le lieu.
demande | Les demandes du jeu | Accepter ou refuser une invitation, sans quitter le manche.
musique | Spotify | Précédent, pause, suivant. Touche le titre pour tes playlists.
pc | Ton PC et toi | Températures, mémoire, puis santé, faim et soif de ton personnage.
iris | Iris | Ton assistante. Touche son nom pour lui parler.
discord | Discord | Le salon où tu es, ton micro, ton casque et Go Live.
son | Les volumes | Jeu, Discord, musique et Iris, réglables sans quitter l'écran.
:::

## Trois choses à savoir

- **Un appui, un ordre.** Helm n'envoie une commande au jeu que si tu touches un bouton ou si tu le demandes à Iris. Rien ne part tout seul.
- **Le jeu garde la main.** Toucher Helm ne coupe ni ton clavier, ni ta souris, ni tes manches.
- **Les voyants disent vrai.** Un bouton allumé montre l'état lu dans le jeu, même si tu l'as changé au clavier.

## Par où continuer

- C'est la première fois : [le premier lancement](#premier-lancement).
- Tu veux savoir à quoi sert un écran : choisis-le dans le menu de gauche.
- Quelque chose ne marche pas : [les solutions](#ca-ne-marche-pas).

# Premier lancement

## Dans Star Citizen

1. Ouvre **Options**, puis **Comms, FOIP, VR & Head Tracking**.
2. Mets **Game Telemetry** sur Yes. Helm peut lire l'état de ton vaisseau.
3. Mets **Game Telemetry Actions** sur Yes. Les boutons de Helm peuvent agir.
4. Mets **Game Telemetry Debug Info** sur Yes, si tu veux les images par seconde dans l'écran PC.
5. Mets le jeu en **Fenêtré sans bordure**.

Le jeu crée un mot de passe pour cette liaison. Helm le trouve tout seul : tu n'as rien à taper.

## Dans Helm

**Bien démarrer** s'ouvre au premier lancement : la liaison avec le jeu, les boutons, la CARTE et son ping, l'énergie. Pour revoir ces pages : **RÉGLAGES**, **Helm**, **Bien démarrer**.

1. Ouvre **RÉGLAGES**, puis **Écran et démarrage**, et choisis ton écran tactile.
2. Au même endroit, active **Démarrer avec Windows** si tu veux l'avoir à chaque session.
3. Toujours dans **RÉGLAGES**, ouvre **Star Citizen**, **TOUCHES**, puis **HELM**, et touche **REPRENDRE DU PROFIL**. Helm récupère les touches que tu as réglées dans le jeu.
4. Si Discord ou Spotify sont installés avec Helm, une fenêtre propose de les relier.
5. **Faisons connaissance** : la fiche de ton personnage s'ouvre toute seule. Remplis ce que tu veux, ou touche **PLUS TARD**. [À quoi elle sert](#parler-a-iris-ton-personnage).

> [!info] Comment savoir que ça marche ?
> En haut à gauche, le point passe au vert. Assieds-toi dans ton vaisseau, ouvre COCKPIT et touche TRAIN : le train bouge, et le voyant suit.

# Les gestes

| Ce que tu vois | Ce que ça veut dire |
|---|---|
| Un bouton simple | Un appui suffit |
| Des rayures jaunes | Maintiens le doigt jusqu'au bout : ça évite de couper les moteurs par erreur |
| Des rayures rouges | Même chose, pour ce qui ne se rattrape pas, comme larguer la cargaison |
| Un trait lumineux sous le bouton | C'est activé dans le jeu |
| Un bouton grisé | Le jeu ne propose pas cette commande en ce moment, ou sa touche n'est pas réglée. Touche-le : Helm te dit pourquoi |
| Un point qui clignote dans le menu | Helm te conseille cet écran, sans t'y emmener de force |

Si tu glisses le doigt en dehors du bouton avant de le lever, rien ne part.

## L'écran change tout seul

Tu sors le train : la page APPROCHE arrive. Tu sautes : QUANTUM. Tu passes en minage : MINAGE. Helm ne le fait pas si tu viens de toucher l'écran.

Pour choisir : **RÉGLAGES**, **Écran et démarrage**, **Suivre ce que tu fais**. Jamais, si inactif, ou toujours.

## Écrire

Un clavier apparaît à l'écran quand il faut du texte, un pavé quand il faut un nombre. Pas besoin du vrai clavier.

@groupe Les écrans

# PC

L'état de ton ordinateur pendant que tu joues, et le volume de chaque programme. C'est l'écran d'accueil de Helm.

:::image pc L'écran PC
cpu | Processeur | Charge et température. Il passe en rouge s'il chauffe trop.
gpu | Carte graphique | Charge, température, point le plus chaud et mémoire vidéo.
jeu | Le jeu | Images par seconde, délai avec le serveur et état du serveur.
memoire | Mémoire | Ce qui est utilisé, et les programmes les plus gourmands.
manettes | Manettes | VÉRIFIER dit s'il en manque une. ÉCHANGER remet deux manches dans le bon ordre.
capteurs | Capteurs | Ventilateurs, disques et carte mère, si HWiNFO est ouvert.
volumes | Volumes | Glisse un curseur. Une pression sur l'icône du dessous coupe le son.
applis | Applis | Choisis les programmes qui ont leur curseur.
:::

Si une température ou la mémoire dépasse son seuil, une voix te prévient et un bandeau s'affiche. Les seuils se règlent dans **RÉGLAGES**, **Iris**, **ALERTES**.

# COCKPIT

L'écran du pilote. À gauche ton vaisseau, au milieu la page choisie, en bas les commandes qui servent tout le temps.

:::image bord Ce qui ne bouge pas dans COCKPIT
onglets | Les pages | Une par situation. VOL, ARMES, QUANTUM, SCAN, MINAGE et SALVAGE changent aussi le mode dans le jeu.
activites | Activités affichées | Cache MINAGE ou SALVAGE si tu n'en fais pas.
vaisseau | Ton vaisseau | Il penche comme le tien, même dans l'espace. Autour : boucliers, vitesse, cap, altitude, hydrogène à gauche et quantum à droite.
coque | Coque et boost | La coque passe à l'orange puis au rouge avec les dégâts.
mode | SCM / NAV | SCM pour se battre, NAV pour voyager.
pret | FLIGHT READY | Allume tout d'un coup. À maintenir.
starmap | STARMAP | Ouvre la Starmap du jeu. L'écran [CARTE](#carte), lui, est dans Helm.
train | TRAIN | Sort ou rentre le train.
atc | ATC | Demande à décoller ou à te poser. Elle vérifie d'abord ton plein et ta coque.
nuit | NIGHT VISION | Allume ou éteint.
contrats | CONTRATS | Le contrat que tu suis, ses étapes et le temps qui reste.
:::

## Les pages

- [Voler](#cockpit-voler) : VOL, QUANTUM et APPROCHE.
- [Énergie et combat](#cockpit-energie-et-combat) : ÉNERGIE, BOUCLIERS, ARMES et SYSTÈMES.
- [Scanner et miner](#cockpit-scanner-et-miner) : SCAN, MINAGE et SALVAGE.
- [À pied](#cockpit-a-pied) : ta santé et ton équipement.

# COCKPIT : voler

## VOL

:::image vol La page VOL
energie | Énergie | La répartition actuelle. Touche la carte pour la changer.
armes | Armes | Combien sont prêtes, tes decoys et tes noises.
trajet | Trajet | Ta destination et l'heure d'arrivée.
contrat | Contrat | Celui que tu suis dans ton mobiGlas.
aides | Assistances de vol | Couplé, ESP, G-Safe, stabilité… Trait allumé : l'aide est active.
cameras | CAMÉRAS | Les neuf positions de la vue extérieure.
frein | FREIN À MAIN | Tient le vaisseau freiné, comme si tu gardais la touche enfoncée. Tant qu'il est serré, tes manches ne répondent plus : FREIN SERRÉ reste affiché en haut.
:::

### Les aides de vol, en clair

| Aide | Allumée | Éteinte |
|---|---|---|
| COUPLÉ | Le vaisseau va là où pointe son nez | Il garde son élan, même si tu tournes |
| ESP | Ta visée ralentit près d'une cible, pour l'attraper | Tes manches répondent toujours pareil |
| G-SAFE | Les virages sont limités, tu ne perds pas connaissance | Tu tournes plus fort, à tes risques |
| PROX. | Le vaisseau ralentit s'il va heurter quelque chose | Rien ne te freine |
| STABILITÉ | L'ordinateur de bord garde des vitesses stables | Plus nerveux, moins sûr |
| COMP. GRAV | Le vaisseau tient en l'air tout seul | Il tombe, à toi de le tenir |
| COMP. VENT | Le vent ne te pousse pas | Il te pousse |
| LIMITEUR | Ta vitesse ne dépasse pas ce que tu as réglé sur ta manette | Pas de limite |
| CRUISE | Il garde ta vitesse du moment, sans tenir la manette des gaz | Lâche les gaz, le vaisseau ralentit |

CRUISE ne fait pas avancer un vaisseau arrêté. Avance d'abord, puis allume-le : il garde ta vitesse.

**EN ATTENTE** veut dire que l'aide est allumée, mais qu'elle n'a rien à faire pour l'instant. PROX. et STABILITÉ ne marchent que par une touche de clavier : donne-la dans **TOUCHES**, carte **Pilotage**.

### RADADA

**RADADA** : voler au ras du sol. Helm arrête de te dire de remonter, et coupe pour toi COUPLÉ, ESP et PROX. Un deuxième appui rallume celles qu'il a coupées. Garde le doigt dessus pour choisir d'autres aides. Iris réagit à chaque fois, au doigt comme à la voix. L'ESP et PROX. demandent chacun une touche de clavier, dans **TOUCHES** ; sinon, coupe-les sur ton manche. Pour qu'il les coupe, allume **RADADA coupe les aides**, dans **RÉGLAGES**, **Star Citizen**, **JEU**. Éteint, comme au départ, Helm les encadre en orange et te laisse faire. Le nom est un clin d'œil au streamer Seb de Cormédia.

### Les positions de caméra

Le jeu garde neuf angles de vue extérieure. Dans **CAMÉRAS** :

- un appui : la caméra y va ;
- le doigt gardé : l'angle du moment est gardé à cette place ;
- le crayon : tu lui donnes un nom ;
- **VUE DE BASE** : la caméra revient comme au départ.

Helm envoie les touches d'origine du jeu : **F4** tenue, puis un chiffre du pavé numérique, ou son étoile pour la vue de base. Tu les as changées ? Reporte-les dans **TOUCHES**, carte **Caméra extérieure** : une ligne pour enregistrer et une ligne pour y aller, pour chacune des neuf vues. Le jeu ne dit pas à Helm si la caméra a bougé.

Le vaisseau n'avance plus ? Regarde d'abord le frein : tape **X** au clavier. Regarde ensuite le limiteur de vitesse.

## QUANTUM

:::image quantum La page QUANTUM
dest | Ta destination | Trace d'abord ta route dans la Starmap du jeu.
infos | Le voyage | Arrivée, distance et carburant qui reste.
route | Mise en route et calibrage | Quand les deux sont pleins, tu peux sauter.
saut | SAUT QUANTIQUE | Lance le saut. Pendant le voyage, il devient **COUPER LE SAUT**, à maintenir : tu sors là où tu es.
:::

## APPROCHE

COCKPIT a deux états. **Train sorti : APPROCHE. Train rentré : VOL.** La page suit ton train toute seule, et les aides de vol restent au même endroit d'une page à l'autre.

:::image approche La page APPROCHE
scene | La descente | Ton vaisseau descend vers le sol. Vert, tout va bien. Orange, freine. Rouge, trop vite.
sol | Distance au sol | Mesurée juste sous le vaisseau.
descente | Descente | Plus le curseur va à droite, plus tu tombes vite pour ta hauteur.
contact | Contact et dérive | Le temps avant de toucher, et ta vitesse de côté.
train | Train et proximité | Le voyant du train passe en rouge si tu l'as oublié.
lente | VITESSE LENTE | Allumé, le jeu te ralentit tant que le train est sorti. Éteins-le pour garder ta vitesse.
boutons | Pour se poser | AUTOLAND, VTOL, DOCKING, feux, et PLEIN ET RÉPARATIONS, qui ouvre ton mobiGlas.
:::

> [!attention] AUTOLAND
> C'est le jeu qui pose le vaisseau, et seulement au-dessus de l'aire qu'on t'a donnée, sous 20 m environ. Plus haut, Helm te dit de descendre. S'il ne prend pas la main en dessous, refais une demande d'atterrissage.

### En tête haute

La tête haute pose deux règles sur l'écran du jeu, sans cadre : ta vitesse d'approche à gauche, ta distance au sol à droite, et ton altimètre en dessous. Elles arrivent train sorti, sous 300 m, et s'effacent quand tu es posé.

Elle s'allume, se place et se règle au même endroit : **RÉGLAGES**, **Star Citizen**, **PAR-DESSUS LE JEU**. Le jeu doit être en « Fenêtré sans bordure ».

> [!attention] Une limite
> Le jeu ne donne que la distance juste sous le vaisseau. Helm ne voit pas un mur ni un autre vaisseau à côté de toi.

# COCKPIT : énergie et combat

## ÉNERGIE

:::image energie La page ÉNERGIE
centrale | Power plant | Coupe ou rallume tout. À maintenir.
colonnes | Les systèmes | Touche un carré, ou glisse le doigt : la colonne y va. Touche son nom pour seulement la choisir.
plus | + et − | Ajoute ou retire un cran au système choisi.
maxi | MAX et MIN | Tout, ou le minimum.
couper | COUPER | Éteint le système choisi.
defaut | PAR DÉFAUT | Le jeu répartit lui-même.
mien | MON RÉGLAGE | Ta répartition pour ce vaisseau, choisie dans HANGAR. Un bandeau te guide, ou tout part d'un appui avec les étapes enchaînées.
:::

- **RESTE**, en haut à droite, dit ce qui n'est pas encore distribué, comme dans le jeu.
- Helm connaît la hauteur des colonnes de la plupart des vaisseaux. Dans **HANGAR**, ton vaisseau, **Réglages du vaisseau**, **ÉNERGIE**, ouvre **COLONNES** une fois : en jaune, ce que le jeu allume d'habitude. Compare, corrige, enregistre.
- Le jeu n'envoie pas ses niveaux d'énergie : Helm les estime d'après ce qu'il a envoyé. L'affichage est faux ? Garde le doigt sur le bon carré : il se cale, sans rien envoyer au jeu.
- Helm garde deux répartitions par vaisseau : une en SCM, une en NAV.
- Il manque un nombre pour calculer **RESTE** ? La page dit lequel : touche le message, il t'emmène au bon endroit. Dans **COLONNES**, l'ordre se change en glissant une ligne, pour les ranger comme dans le jeu.
- Quantum, radar, coolers et life support : le jeu n'a pas encore de touche pour eux. Leurs boutons le disent quand tu les touches.
- Un autre bouton ne répond pas ? Sa touche n'est pas réglée : **RÉGLER** t'y emmène.

## BOUCLIERS

:::image boucliers La page BOUCLIERS
mur | Un côté | Touche-le pour y envoyer plus de bouclier : avant, arrière, gauche ou droite.
equilibre | ÉQUILIBRER | Remet la même chose partout.
energie | Énergie | La part des boucliers, sans changer de page.
:::

## ARMES

:::image armes La page ARMES
liste | Tes armes | Leur état, et tous les groupes de tir où elles sont. Le groupe en service est écrit en haut.
leurres | DECOY et NOISE | Un tir par appui, avec les touches d'origine du jeu, H et J. Le nombre qui reste est au-dessus.
tir | Aides au tir | Gimbals, staggered et PIP lag.
missiles | Missiles | Mode, type, et combien partent à la fois.
tourelles | Tourelles | Prendre une tourelle, la recentrer, la stabiliser.
:::

**GROUPE SUIV.** s'arrête au dernier groupe, puis revient au premier. Tu viens d'en ajouter un dans le jeu ? Garde le doigt sur le bouton : Helm oublie l'ancien compte.

## SYSTÈMES

:::image systemes La page SYSTÈMES
gros | Les quatre gros | Power plant, moteurs, boucliers et armes. À maintenir pour couper ou rallumer.
petits | Le reste | Vert : tout va bien. Orange ou rouge : abîmé ou en panne.
portes | Ouvertures | Feux, portes et verrous des portes.
composants | Composants | Verrouille tes pièces pour qu'on ne te les vole pas.
:::

**VERROUILLER** ne bloque que les autres joueurs : toi, tu ouvres toujours tes portes. Le jeu ne dit pas à Helm si elles sont verrouillées. L'écran montre donc le dernier ordre donné, pas ce que voit le jeu.

# COCKPIT : scanner et miner

## SCAN

:::image scan La page SCAN
signature | La signature | Le nombre que le jeu affiche sur un rocher. Helm le lit à l'écran, ou tu le tapes.
zone | ZONE | À faire une fois par poste, cockpit ou tourelle : trace à la souris, sur l'écran du jeu, le cadre où ce nombre s'affiche.
resultat | Le résultat | Le minerai, et combien de rochers.
boutons | Le scanner | Scanner, mode scan, ping et angle. Un appui long sur PING envoie un ping chargé, qui porte plus loin.
auto | LECTURE AUTO et ANNONCE | Helm lit sans rien toucher, et Iris te dit ce que c'est.
ou | OÙ MINER | Choisis un minerai : les lieux où il est, avec tes chances.
cherche | RECHERCHÉS | Coche un minerai : Helm te prévient quand tu tombes dessus.
:::

## MINAGE

:::image minage La page MINAGE
roche | Le rocher | Masse, résistance et instabilité, lues à l'écran ou tapées.
verdict | Cassable ou pas | Et la puissance à viser avec ton laser.
calcul | Le détail | Puissance qu'il faut, puissance que tu as.
gadget | GADGET | Lequel aide pour ce rocher.
equip | LOADOUT | Ton vaisseau, tes lasers et tes modules. Le calcul en dépend : règle-le d'abord.
minuteur | MINUTEUR | Lance le compte à rebours du Quantainium. S'il tourne déjà, ouvre la fenêtre des minuteurs.
boutons | Le laser | Mode minage, puissance, modules, fracturer ou extraire.
largue | LARGUER CARGO | Rayures rouges : la cargaison part pour de bon. À maintenir.
:::

### Ce que disent les boutons du haut

- **?** : ce qu'il te faut pour ce rocher, et ce qui l'aiderait, avec la boutique. À la voix : « Iris, qu'est-ce qu'il me faut pour ce rocher ? »
- **SANS LASER** ou **LASER DESSUS** : le jeu change la résistance affichée dès que ton laser touche le rocher. Dis à Helm dans quel cas tu as lu les nombres.
- **TÊTES** : combien de lasers tirent ensemble, si ton vaisseau en a plusieurs.
- **ZONE** : une par poste, tracée à la souris. La fenêtre dit laquelle tu règles, celle du pilote ou celle de la tourelle. Échap ou clic droit pour quitter le tracé. Tu changes le champ de vision du jeu ? Refais-la.
- **RÉSISTANCE ?** : la masse est lue, pas la résistance. Tape-la, ou attends : Helm relit.

> [!attention] Pas d'infos sur le rocher, en tourelle
> Ni contour ni nombres, à bonne distance ? Éteins puis rallume la tourelle. C'est un défaut du jeu.

### Les minuteurs

Le Quantainium devient instable, puis il explose. Lance le minuteur dès que tu en charges : il se voit ensuite en haut de tous les écrans. Iris prévient à cinq, deux et une minute.

- Il compte 15 minutes. Le jeu ne donne pas la vraie durée, et chaque choc la raccourcit : garde de la marge. Pour la changer, touche **15 MIN** dans la fenêtre.
- **AUTRE…** en lance un pour ce que tu veux, avec son nom et sa durée. Helm les retient pour la fois d'après.
- Cinq minuteurs peuvent tourner en même temps. Ils continuent si tu fermes Helm.

## SALVAGE

La page SALVAGE choisit la tête de recyclage, règle l'écart des faisceaux, et lance la fracture ou la désintégration. Si tu ne la vois pas, touche **Activités affichées**, à droite des onglets.

# COCKPIT : à pied

Elle s'ouvre quand tu te lèves du siège, et laisse la place à VOL quand tu te rassieds.

:::image pied La page À PIED
sante | Ta santé | Et ton rythme cardiaque.
corps | Ton corps et l'air | Oxygène, température, faim, soif, pression, gravité et radiations. Quand l'oxygène descend, le temps qu'il tient encore à ce rythme.
statut | Ton statut | Argent, CrimeStat, et ce que tu as dans le sang.
zone | La zone | Ouverte, ou d'armistice : là, pas d'armes.
equip | Ton équipement | Lampe, casque, visière, mobiGlas, armes et soin. RANGER remet à sa place ce que tu as en main.
emotes | Tes émotes | Cinq raccourcis. TOUTES ouvre la liste, et te laisse choisir tes cinq. Elles passent par le chat du jeu : sa touche doit être réglée.
:::

# LOGISTIQUE

Ce que tu as, ce que tu dois acheter, ce que tu peux fabriquer, et qui te fait confiance. Tout est dans le même écran.

:::image stock LOGISTIQUE, ouvert sur STOCK
menu | Les sept pages | STOCK, COURSES, ROUTES, CARGO, CRAFTING, RAFFINERIE et RÉPUTATION. Le chiffre de COURSES dit ce qu'il reste à acheter.
partout | La recherche | Un nom, et Helm te dit où l'acheter, où le vendre, si tu en as, et quel blueprint s'en sert.
onglets | Les vues de STOCK | Par ressource, par lieu, tes objets, ce que tu comptes sortir, et ce qui a bougé.
totaux | Le total | Tout ce que tu as noté, en SCU.
outils | Les outils | Transférer, faire l'inventaire d'un lieu, exporter ou importer un tableau.
ajouter | AJOUTER et RETIRER | Une ressource, un lieu, une quantité. Tu peux en préparer plusieurs et valider d'un coup.
filtres | Les filtres | Par catégorie, par nom ou par quantité.
carte | Une ressource | Touche-la : où elle est, ± 1 SCU, déplacer, ou réserver pour une sortie.
:::

## Où acheter, où vendre

Touche la recherche, en haut à droite, et écris un nom : un objet, une pièce, une marchandise. Les noms du jeu sont en anglais, et Helm les propose dès les premières lettres.

:::image recherche La recherche, ici avec « Iron »
partout | Ce que tu cherches | Touche pour changer. La croix efface et te ramène où tu étais.
puces | Où la réponse se trouve | Les boutiques, ton stock, les blueprints, les factions. Le chiffre dit combien de réponses il y a.
noms | Les noms trouvés | Plusieurs objets se ressemblent ? Touche le bon.
acheter | Où l'acheter | Le plus près d'abord, puis du moins cher au plus cher.
vendre | Où le vendre | Le plus près d'abord, puis celui qui paie le mieux.
ajoute | Ajouter à ma liste | L'objet part dans COURSES.
:::

Un nom de station ouvre ce que tu y as laissé, un nom de faction ouvre sa réputation. Les prix sont relevés par les joueurs sur UEX : ils peuvent avoir changé.

## STOCK

Les ressources, au centième de SCU près. Le jeu ne les dit pas à Helm : c'est toi qui notes.

Pour préparer une sortie :

1. Ouvre une ressource et touche **SORTIR**. Elle est réservée, elle reste dans le stock.
2. Dans **À SORTIR**, sélectionne ce que tu as vraiment chargé.
3. **VALIDER LA SORTIE**. Le stock baisse.

### Tes objets

**OBJETS** montre ce que tu as laissé dans chaque station : armes, armures, MedPen, nourriture. Helm le lit dans le journal du jeu, quand tu ranges, reprends ou achètes quelque chose.

- Il ne connaît que ce qu'il t'a vu faire. Un objet rangé avant, il ne le voit pas.
- Un nombre est faux ? Corrige-le avec **−** et **+**. **REPARTIR DE ZÉRO** efface tout et recommence d'aujourd'hui.
- Après une grosse mise à jour, le jeu vide parfois les stations. Helm te dit de quelle version date son relevé.

## COURSES

Une seule liste pour tout ce que tu dois acheter.

:::image courses La liste, et le trajet
liste | À acheter | Touche la case quand c'est acheté. **−** et **+** changent la quantité.
vivres | BOIRE ET MANGER | Ajoute de quoi boire et manger, sans choisir quoi.
ajouter | AJOUTER | Un objet, une pièce de vaisseau ou une ressource.
total | Le total | La distance à faire, et l'argent à prévoir.
trajet | Ton trajet | Les boutiques dans l'ordre le plus court, depuis l'endroit où tu es.
article | Un article | Touche-le quand tu l'as pris : il est rayé, et la suite s'affiche.
:::

- Les pièces marquées « à acheter » dans HANGAR y arrivent toutes seules. Les ressources qui manquent dans PLANIFIER aussi.
- Tu achètes l'objet dans le jeu : Helm le voit dans le journal, et le raye.
- En arrivant dans une station, Iris te rappelle ce que tu devais y acheter. Une fois fini, elle annonce la prochaine étape.
- C'est toi qui règles la destination dans le jeu. Helm ne le fait jamais.

## ROUTES

Quoi acheter, où, et où le revendre pour gagner le plus avec ton vaisseau.

:::image routes Les routes autour de toi
mode | PROXIMITÉ ou GLOBAL | Les achats les plus proches de toi, refaits quand tu bouges, ou les meilleurs de tous les systèmes.
reglages | Tes réglages | D'où tu pars, ton vaisseau et ton budget : ton solde, un montant, ou sans limite.
tri | Le classement | Par gain à la minute, ou par gain tout court.
retour | ALLER-RETOUR | Allumé, le retour compte aussi : ce que tu rapportes, et le temps de revenir.
illegal | ILLÉGAL | Éteint, les marchandises interdites n'apparaissent pas.
route | Une route | Une marchandise, le trajet, sa durée, ce qu'elle rapporte.
fiche | Celle que tu regardes | Où acheter, où vendre, pour combien, et quoi rapporter au retour.
preparer | PRÉPARER | Elle passe dans CARGO, qui range les caisses et compte les arrêts.
:::

- La durée est une estimation : le voyage avec le moteur quantique de ton vaisseau, se poser, charger et décharger caisse par caisse. Un combat ou une file d'attente n'y sont pas.
- Avec ALLER-RETOUR, le gain et la durée sont ceux des deux trajets ensemble. Quand rien ne vaut la peine d'être rapporté, le retour se fait à vide, et son temps compte quand même.
- Le nombre de SCU tient compte de ta soute, de ton budget, du stock du vendeur et de ce que l'acheteur prend encore.
- Les prix sont relevés par les joueurs sur UEX : regarde leur âge avant de tout miser. Ta position et ton solde restent sur ce PC.

## CRAFTING

Tout ce que le jeu te laisse fabriquer : la recette, ce que change la qualité de tes ressources, et les missions qui donnent le blueprint.

:::image plans La page CRAFTING
vue | BLUEPRINTS et PLANIFIER | Les objets à fabriquer, ou ta liste de fabrication.
mes | Mes blueprints et Favoris | Ceux que tu as, ceux que tu vises.
types | Le type | Arme, bouclier, armure, module…
plan | Un blueprint | Touche-le pour sa recette. L'étoile le met dans tes favoris, la coche dit que tu l'as.
tout | Les raccourcis | La meilleure qualité de ton stock, tout à 1000, ou l'objet de base.
ressource | Une ressource | Sa quantité, la partie qu'elle fait et sur quoi elle joue. En jaune : ce qui te manque.
qualite | Sa qualité | Touche un chiffre, ou le clavier pour en taper un autre. Ceux de ton stock sont en vert, avec ce qu'il t'en reste.
donne | Ce que ça donne | L'objet de base barré, le tien à côté, et l'écart. Vert, c'est mieux. Rouge, c'est moins bien.
missions | Les missions | Qui le donne, et le rang qu'il faut.
:::

- Une ressource sans qualité choisie ne change rien : tu vois l'objet de base.
- Certaines ressources demandent une qualité minimale : les chiffres trop bas sont éteints.
- Tes choix restent sur chaque objet, même après un redémarrage.

**Mes blueprints**, puis **Retrouver mes blueprints** : Helm retrouve ceux que le jeu t'a déjà donnés. Cherche un minerai : tu vois tout ce qu'il permet de faire.

### Planifier

1. Dans **PLANIFIER**, touche **AJOUTER UN OBJET**, ou **PLANIFIER** sur une recette.
2. Choisis combien tu en veux.
3. Helm additionne les ressources, retire ce que tu as dans STOCK, et dit où acheter ou miner le reste.

Coche une ressource quand tu l'as réunie ailleurs.

## RAFFINERIE

Note ce que tu as mis à raffiner, ou laisse Helm lire l'écran du terminal. Il compte le temps, Iris te prévient quand c'est prêt, et la récolte passe dans ton stock d'un appui.

Tu peux aussi le dire : « Iris, ajoute douze SCU de titane à Area18 ». La fiche s'ouvre remplie, il ne reste qu'à valider.

## RÉPUTATION

Une ligne par faction, un trait par rang. Une faction qui a plusieurs échelles, comme Covalex, a plusieurs lignes.

:::image reputation La page RÉPUTATION
faction | Une faction | Touche-la pour voir sa fiche à droite. Les tiennes sont en haut, puis celles pour qui tu as déjà travaillé.
trait | Un rang | Touche le trait qui correspond à ton rang, et c'est réglé.
rang | Ton rang | Et le nombre de missions, environ, avant le suivant.
barre | Ta barre | Touche-la à l'endroit où elle en est dans ton mobiGlas.
ouvre | Ensuite | Ce que le rang suivant t'ouvre : les missions, et celles qui donnent un blueprint.
compte | Compté par Helm | Tes missions réussies, avec leurs points. La croix retire une mission du compte.
boutons | − RANG et + RANG | Descendre ou monter d'un rang, quand tu veux.
:::

- Le jeu ne donne ton rang à aucune application. Tu le règles une fois, puis Helm ajoute les points des missions que tu réussis.
- C'est une estimation. Si elle s'éloigne de ton mobiGlas, corrige-la d'un appui : le compte repart de là.
- Une mission ratée ou abandonnée n'est pas comptée. Baisse ton rang à la main si le jeu te l'a baissé.
- « C'était pour qui ? » : deux factions donnent une mission du même nom. Touche la bonne.
- CRAFTING s'en sert pour dire quelles missions te sont ouvertes.

# LOGISTIQUE : cargo

La page **CARGO** de LOGISTIQUE : tes missions de transport et tes propres marchandises, dans l'ordre le plus court, et la soute rangée pour que la première livraison sorte en premier.

:::image cargo TOURNÉE : les arrêts et la soute
arrets | Les arrêts | Dans l'ordre. Touche-en un pour voir la soute à ce moment-là.
vaisseau | Le vaisseau | Celui que tu pilotes. Tu peux en choisir un autre pour préparer ta tournée. Si tu montes ensuite dans un vaisseau de 8 SCU ou plus, la tournée passe sur lui, sauf quand des caisses sont déjà à bord.
porte | La porte | Par où tu charges : c'est le trait vert. Automatique : ses vraies portes quand Helm les connaît, sinon l'allée entre deux soutes, ou l'arrière. Règle-la une fois pour chaque vaisseau.
soute | La soute | Une couleur par destination, et une nuance par marchandise s'il y en a plusieurs. Le chiffre est le numéro de l'arrêt où la caisse descend.
tourner | Tourner | Un quart de tour à chaque appui.
caisses | Les caisses | À décharger, puis à charger, dans l'ordre où les porter. Touche une ligne pour la voir dans la soute.
fait | C'EST FAIT | L'arrêt est terminé, Helm passe au suivant.
:::

**Gauche, droite, avant, arrière** : ceux du vaisseau, quand tu regardes vers l'avant.

**CAISSE PAR CAISSE** montre la caisse à porter en blanc, et la place des suivantes en transparence.

## Les soutes de ton vaisseau

Chaque soute est dessinée à sa vraie place, avec les vides entre elles.

:::image cargo-soutes Un vaisseau à plusieurs soutes
module | Le module | Celui qui est monté, pour les vaisseaux qui en ont. Helm prend d'office celui qui porte le plus.
nom | Le nom d'une soute | Et sa place, en SCU. Touche une soute pour la voir en grand.
trait | Le trait vert | Le côté par où tu poses ses caisses.
vide | Le vide | L'allée, là où tu marches.
:::

- **NE RIEN Y METTRE**, quand une soute est en grand : Helm range tout ailleurs. Pratique pour garder l'élévateur du Galaxy libre, ou le stockage sécurisé de l'Ironclad.
- Un trait vert tout autour d'une soute : tu l'atteins de partout. C'est le cas d'un plateau ouvert comme celui du Nomad, des bras d'un Hull, ou d'un élévateur.
- Un vaisseau tout en longueur, comme le Caterpillar : ses soutes portent des lettres. **A** est la plus à l'avant, donc le nez, et **E** la dernière à l'arrière.
- **PORTE** sur Automatique : Helm prend les vraies portes quand il les connaît. Sinon, choisis le bon côté.
- En grand, « 96 · MAX 24 » veut dire 96 SCU, avec des caisses de 24 au plus.
- Un très long vide est raccourci sur le dessin.
- Pour quelques vaisseaux, comme le 135c ou le Retaliator, la place des grilles n'est pas connue : elles sont dessinées côte à côte.

## Tes missions

:::image cargo-missions LIVRAISONS : ce que tu complètes
marchandise | La marchandise | Lue dans le jeu quand tu acceptes la mission.
ramassage | Le ramassage | Le jeu ne l'écrit pas : c'est à toi de le dire. Il vaut pour toute la mission.
livraison | La livraison | Lue dans le jeu. Entre deux systèmes, il ne dit que « Nyx System » : choisis le lieu.
taille | Les caisses | Combien, d'après Helm. Touche pour les compter toi-même, taille par taille.
ajouter | AJOUTER | Un transport à toi, sans mission.
:::

- Pour certaines missions, le jeu ne donne que le titre. **DIRE CE QU'ELLE TRANSPORTE** te demande la marchandise, les SCU et les lieux.
- Une mission de plus en route : le plan se refait, sans toucher à ce qui est déjà à bord.
- Trop pour une seule fois : Helm fait plusieurs voyages.
- Une caisse gêne quand même ? Il te dit laquelle sortir et remettre.

## Tes marchandises, sans mission

Touche **AJOUTER**, dans TOURNÉE ou dans LIVRAISONS.

:::image cargo-transport Un transport à toi
ramassage | Le ramassage | Un seul par transport. Il se remplit tout seul si la marchandise est dans ton stock.
marchandise | La marchandise | Dans ton stock, ou écrite.
scu | Les SCU | Ce qui part à cette destination.
livraison | La livraison | Une destination par ligne.
caisses | Les caisses | Au plus gros que ta soute accepte. Touche pour les compter.
ligne | UNE AUTRE LIGNE | La même marchandise ailleurs, ou une autre.
total | Le total | Si ça dépasse ta soute, Helm fait plusieurs voyages.
ajouter | AJOUTER À LA TOURNÉE | Tes lignes rejoignent tes missions dans la tournée.
:::

:::image cargo-caisses Les caisses, taille par taille
compte | Le compte | Et ce qu'il manque pour arriver à ta quantité.
completer | COMPLÉTER | Le reste, dans les plus grosses caisses possibles.
plus | + et – | Une caisse de plus ou de moins.
nombre | Le nombre | Touche-le pour l'écrire.
tout | TOUT EN 16 | Tout dans cette taille, et le reste en plus petit.
:::

- Une taille grisée ne rentre pas dans la soute de ton vaisseau.
- Pour un transport à toi, la quantité suit les caisses. Pour une mission, le compte doit tomber juste.
- Ton stock ne bouge pas tout seul : une fois livré, déplace la ligne dans STOCK.

Les soutes viennent de la base de FleetYards. Elle ne dit pas où sont les portes. Une caisse qui ne va pas là où Helm la met : pose-la ailleurs, la tournée reste bonne.

Iris te guide aussi : [ce que tu peux lui dire](#les-phrases-qu-elle-comprend).

# HANGAR

Tes vaisseaux, achetés sur le site ou dans le jeu, ceux qu'on te prête en attendant, leur loadout, et ce que tu fais avec.

## Le remplir

1. Installe l'extension gratuite **Star Citizen Hangar XPLORer** dans Chrome, Edge, Brave ou Vivaldi. L'installeur de Helm ouvre sa page à la fin.
2. Va sur le site du jeu, ouvre **My Hangar**, laisse tout s'afficher, puis touche **Download JSON**.
3. Reviens dans HANGAR et touche **Prendre ce fichier**.

Helm ne se connecte jamais à ton compte. Il lit ce fichier, et le garde sur ce PC.

## S'en servir

| Onglet | Ce qu'il montre |
|---|---|
| FLOTTE | Tous tes vaisseaux côte à côte, à la même échelle |
| LISTE | Un vaisseau à la fois, avec sa fiche et sa valeur |
| PRÊTS | Les vaisseaux que le jeu te prête, et grâce auquel |
| ACHETÉ EN JEU | Ajouter un vaisseau payé en aUEC, avec son prix |
| SESSIONS | Le bilan de tes sessions de jeu |

La fiche d'un vaisseau montre aussi **OÙ L'ACHETER EN JEU**, et **TES VOLS AVEC LUI** : heures, vols, crashs et argent gagné.

Tu voles plusieurs fois dans un vaisseau absent de ton hangar ? Helm demande s'il est à toi. Le jeu ne le dit pas lui-même.

## Le loadout

Ouvre un vaisseau, puis **Loadout**. C'est ton carnet : le jeu ne dit pas à Helm ce qui est monté.

:::image equipement La fenêtre Loadout
places | Les emplacements | Touche-en un pour choisir une pièce, puis dis si elle est montée ou à acheter.
bonus | BONUS | Vaisseau de minage : ce que tes lasers et tes modules changent vraiment.
stats | STATS | Ce que vaut ton vaisseau avec ses pièces.
acheter | À ACHETER | Ta liste de courses, avec la boutique, le prix et le total.
auto | Calcul auto | Trois loadouts proposés : équilibré, casser gros, ou remplir vite.
:::

**Loadout d'origine** remet la fiche comme à l'achat. **Remettre le mien** annule. Rien ne change dans le jeu.

## Les stats du vaisseau

Dans **Loadout**, l'onglet **STATS** additionne tes pièces : dégâts par seconde, boucliers, énergie, moteur quantique et signatures. Dès qu'une pièce change, il met côte à côte le vaisseau **D'ORIGINE**, **MONTÉ** et **PRÉVU**. En vert, c'est mieux que d'origine. En rouge, c'est moins bien.

:::image stats Les stats, avec un bouclier prévu
onglet | STATS | Les chiffres du vaisseau.
place | Un emplacement | Touche-le pour essayer une autre pièce.
origine | D'ORIGINE | Le vaisseau tel qu'on l'achète.
prevu | PRÉVU | Avec ce que tu as mis à acheter.
:::

Pour comparer avant d'acheter, touche un emplacement, puis une pièce : **TON VAISSEAU AVEC CETTE PIÈCE** montre seulement ce qui change, avant et après.

- Les chiffres des pièces viennent de FleetYards, les totaux sont calculés par Helm. Rien n'est lu dans le jeu.
- **EM** et **IR**, avec le signe ≈, sont un ordre de grandeur. En jeu, ta signature suit ta répartition d'énergie.
- Un bouclier de secours n'est pas compté : le jeu n'en alimente que quelques-uns à la fois.
- Les missiles ne sont pas dans les dégâts par seconde.

## Les réglages du vaisseau

Ouvre un vaisseau, puis **Réglages du vaisseau** : son nom, ton énergie, les écrans de son cockpit et sa soute. **COPIER VERS…** les donne à un autre vaisseau, sauf le nom et la soute.

- **SON NOM** : Helm et Iris l'emploient à la place du modèle. Si tu as deux vaisseaux du même modèle, le nom ne s'affiche que dans HANGAR : en vol, le jeu ne dit pas lequel des deux tu pilotes.
- L'onglet **PAGE INITIALE** : la page de COCKPIT que Helm ouvre quand ton vaisseau vient de démarrer.
- L'onglet **SOUTE**, pour un vaisseau qui transporte : le module monté, comme sur le Galaxy, la porte par où tu charges, et les soutes où tu ne mets rien. LOGISTIQUE, **CARGO**, s'en sert.

### Son énergie

:::image vaisseau-energie L'onglet ÉNERGIE
colonnes | Les colonnes | Leur hauteur vient de ton loadout.
pas | − et + | Ce que tu veux allumer. Tu peux aussi toucher la colonne.
gris | En gris | Le jeu n'a pas encore de touche pour elles.
mode | SCM et NAV | Une répartition pour chacun.
reste | RESTE | Ce qui n'est pas distribué, d'après la base du Star Citizen Wiki.
jeu | COMME LE JEU | Oublie ton réglage.
:::

Une fois le vaisseau en ligne, un bandeau te guide : un appui, une touche du jeu. Plus tard, **MON RÉGLAGE**, dans **COCKPIT**, **ÉNERGIE**, y revient de la même façon.

Les colonnes en gris (radar, froid, vie, quantum) n'ont pas de touche dans le jeu : Helm n'envoie rien. Mets-y ce que tu lis dans le jeu, en SCM puis en NAV, et **RESTE** sera juste, ici et dans **COCKPIT**.

**COLONNES** règle la hauteur de chaque colonne, leur ordre, et les carrés que le jeu allume de lui-même quand tu sors le vaisseau, en SCM et en NAV. C'est là que revient **PAR DÉFAUT**, dans **COCKPIT**.

**PUISSANCE TOTALE** est le chiffre de droite, en haut du panneau d'énergie du jeu. Helm le connaît d'après le power plant de ton loadout. S'il n'est pas bon, touche-le et donne le tien : il reste jusqu'à ce que tu montes un autre power plant.

### Ses écrans du cockpit

:::image vaisseau-ecrans L'onglet ÉCRANS DU COCKPIT
tableau | Ton tableau de bord | Touche une place vide pour ajouter un écran.
numero | NUMÉRO DANS LE JEU | Celui que le jeu donne à cet écran, de 1 à 10.
page | CE QUE TU VEUX DESSUS | La page de cet écran.
deplacer | DÉPLACER | Change sa place sur le schéma.
:::

1. Range les écrans comme dans ton cockpit, puis choisis une page pour chacun. **NE PAS Y TOUCHER** le laisse comme il est.
2. Le jeu ne propose pas ces commandes à Helm : il leur faut une touche du clavier. Donne-les dans le jeu, partie **Multi Function Displays**, puis **PRENDRE** dans **RÉGLAGES**, **Star Citizen**, **TOUCHES**.
3. À bord, **VÉRIFIER LES NUMÉROS** choisit les écrans un par un. Touche sur le schéma celui qui a réagi. C'est à faire une seule fois.
4. Une fois le vaisseau en ligne, le bandeau te guide : un appui choisit l'écran, un appui met sa page. **PASSER** saute un écran.

## Au démarrage

Quand tu allumes un vaisseau, un bandeau montre les systèmes passer au vert, un par un. Viennent ensuite ton énergie, puis tes écrans. Helm n'envoie rien au jeu tout seul.

## Les étapes enchaînées

Tu peux demander à Helm de tout faire à la suite. Allume **Activer les macros**, dans **RÉGLAGES**, **Star Citizen**, **JEU**. Un seul ordre de ta part lance alors :

- **« Protocole de démarrage »** : les systèmes, ton énergie, puis tes écrans. Pareil après ton **FLIGHT READY**, au doigt dans Helm. Allumé depuis le jeu, rien ne part : le bandeau écrit ce qui serait réglé, par exemple « Armes 1 · écrans 1 et 3 », et te propose **TOUT RÉGLER**.

- **Le chat du jeu** : il se masque à la fin de ton FLIGHT READY, une seule fois par connexion. Éteint au départ : allume **Masquage du chat**, au même endroit. Il fonctionne sans allumer les macros. Il lui faut sa touche, dans **RÉGLAGES**, **Touches**, « Chat masqué dans le jeu ». Vaisseau allumé depuis le jeu, Helm n'y touche pas.

- **La demande d'atterrissage** : le train sort, et la vitesse lente se coupe. Sous 100 m, Helm te propose de la remettre. Il ne le fait pas sans ta réponse.

Le bandeau montre chaque étape. **ARRÊTER**, ou « Iris, stop », coupe tout.

> [!attention] C'est à toi de choisir
> Les conditions d'utilisation du jeu interdisent les logiciels de macros, sans dire ce qui en est une. CIG n'a pas encore précisé. C'est pour cela que ce réglage est coupé au départ : le bandeau pas à pas fait la même chose, un appui par commande. Rien ne vise, ne tire ni ne pilote à ta place.

Deux réglages valent pour tous les vaisseaux, dans **RÉGLAGES** : **Annoncer chaque système**, avec les alertes d'Iris, et **La lancer au démarrage du vaisseau**, avec Fréquence Orbite.

## La fin de session

Quand tu fermes Star Citizen, Helm affiche le bilan : argent gagné et dépensé, temps de vol, vaisseaux, et ce qui est entré dans ton stock. Un appui le ferme. Tu le retrouves dans **SESSIONS**.

**DEPUIS TOUJOURS**, en haut à droite, additionne tout ce que le jeu a gardé dans ses journaux : heures, lancements, sauts, contrats, vaisseaux pilotés. Le jeu n'y écrit pas tes morts : elles sont comptées depuis que tu as Helm.

# CARTE

Stanton, Pyro et Nyx, leurs planètes, leurs lunes et leurs lieux. Tu y gardes aussi tes propres repères.

:::image carte Un système
systemes | Les systèmes | Stanton, Pyro ou Nyx.
planete | Une planète | Touche-la pour voir ses lunes, puis une lune pour la voir de près. Glisse le doigt pour tourner.
saut | Un jump point | Une déchirure, à la couleur du système où elle mène. Touche-la pour y passer.
cherche | La recherche | Une ville, une station, un avant-poste, une planète ou un de tes repères.
filtres | FILTRES | Ne garder que les lieux où l'on peut faire ce que tu cherches.
liste | La liste | Ce qu'il y a là où tu regardes. Touche un lieu : la carte y va.
:::

La balise plantée sur une planète ou une lune est sa station : touche-la, la carte y va. Une petite rose des vents est un point de Lagrange, cerclée quand il y a une station. Le dessin d'un système n'est pas à l'échelle. **ASTÉROÏDES** montre ou cache les ceintures et les anneaux. **TOI** marque l'endroit où tu es, quand le jeu le donne.

La carte s'ouvre sur la planète ou la lune où tu es, et te suit quand tu en changes. Si tu viens de la toucher, elle attend une minute.

## Une planète ou une lune

:::image astre Une lune de près
lieux | Les lieux | Chaque sorte a son dessin, le même que dans la liste : une barre de navire pour une ville, une bouée pour une station, un fanion pour un avant-poste. Un point est un lieu sans la place d'écrire son nom. Une ancre est un de tes repères. Touche-en un pour le choisir.
nuit | JOUR / NUIT | Assombrit la partie où il fait nuit.
plus | + 30 MIN | Avance le temps, pour savoir s'il fera jour à ton arrivée. **MAINTENANT** revient en direct.
fiche | Le lieu choisi | Sa latitude, sa longitude, et le temps avant la nuit ou le jour.
aller | ALLER | La distance et le cap, avec une boussole à suivre.
position | MA POSITION | Ta position exacte, demandée au jeu.
retour | Revenir | À la planète, ou au système entier.
:::

- Les images des planètes sont lues dans ton jeu, une seule fois, et restent sur ce PC. En attendant, ou si le jeu n'est pas installé ici, Helm les dessine.
- Le jour et la nuit sont calculés par Helm : le jeu ne les donne pas.
- **ALLER** mesure depuis ta position exacte si tu l'as demandée, sinon depuis le lieu où tu es.

## Les filtres

Ne garder que les lieux où tu peux faire ce que tu cherches : prendre un freight elevator, sortir un vaisseau, vendre ta cargaison…

:::image filtres Les filtres de la carte
ouvre | FILTRES | Ouvre et ferme les filtres. Le chiffre dit combien sont allumés.
touche | Un filtre | Touche-le pour l'allumer, encore une fois pour l'éteindre.
nombre | Le nombre | Les lieux qui resteraient avec ce filtre en plus.
tout | TOUT AFFICHER | Enlève tous les filtres.
voir | VOIR LES LIEUX | Ferme les filtres et montre la liste.
:::

- Plusieurs filtres à la fois : le lieu doit tout avoir.
- Ils valent pour la planète, la lune ou le système que tu regardes. Dans un système, chaque planète dit combien de lieux elle garde.
- Ils s'enlèvent tout seuls quand tu fermes Helm.
- Touche un lieu : une ligne, sous son nom, dit tout ce qu'on y trouve.

D'où ça vient : d'UEX, et du wiki de Star Citizen pour les véhicules. Helm les reprend une fois par semaine, et quand le jeu change de version. **Sortir un vaisseau** est déduit : les villes, et les stations où l'on peut dormir. Si un lieu se trompe, c'est sans doute là.

## Les dessins de la carte

Les lieux se lisent comme des balises sur une carte marine. Le même dessin sert dans la liste.

| Dessin | Ce que c'est |
|---|---|
| Une barre de navire | Une ville |
| Une bouée | Une station |
| Un phare | Un relais de communication |
| Un ponton | Une plateforme en orbite |
| Un fanion | Un avant-poste |
| Un foret | Une mine |
| Des galons | Un poste de sécurité |
| Une lanterne | Un abri |
| Une rose des vents | Un point de Lagrange, cerclé s'il y a une station |
| Une ancre | Un de tes repères, à sa couleur |
| Un pavillon noir | Là où tu es mort |
| Une déchirure | Un jump point |

## Ta position exacte

Le jeu ne donne sa position que par une ligne dans le chat, **/showlocation**. Touche **MA POSITION** : Helm la tape pour toi, lit la réponse, et te place au point exact, avec ta latitude et ta longitude.

- Une seule fois par appui. Helm ne le fait jamais de lui-même.
- **À pied, la touche Tab** la demande aussi, sans regarder Helm. La touche garde son effet dans le jeu. Aux commandes ou chat ouvert, elle ne compte pas.
- **Ton ping du jeu** la demande aussi, au clavier, à la manette ou au joystick, comme le bouton PING de Helm : un ping, une ligne dans le chat. Pour le couper : **RÉGLAGES**, **TOUCHES**, **HELM**, carte **Ma position**, **À chaque ping du jeu**.
- **Un bouton de ta manette** peut le faire partout, sans ping. Il se choisit, comme la touche, dans **TOUCHES**, carte **Ma position**. Prends un bouton libre.
- Si tu te sers du clavier à ce moment-là, tes touches ne s'écrivent pas dans le chat : Helm les retient, une seconde environ, puis les rend au jeu.
- La réponse du jeu remplace ce que tu avais copié.
- Aux commandes, Helm fait ensuite avancer ta position avec ton cap et ta vitesse : elle est alors notée « estimé ». À pied, elle ne bouge plus jusqu'à ta prochaine demande.
- Un saut quantique l'efface.

Tu peux aussi taper **/showlocation** toi-même : Helm la lit pareil. Ça se coupe dans **RÉGLAGES**, **Star Citizen**, **PAR-DESSUS LE JEU**.

La rotation de Nyx I et de Fuego n'est pas encore connue. Reste au même endroit et demande ta position deux fois, à dix minutes d'intervalle : Helm la mesure.

## Aller à un repère

Choisis un repère ou un lieu au sol, puis **ALLER**. L'azimut, une flèche et la distance s'affichent en haut de l'écran du jeu.

- Ça marche sur une planète ou une lune, au sol comme au-dessus. Dans l'espace, c'est un peu différent : voir juste après.
- Aux commandes seulement. À pied, le jeu ne dit pas à Helm où tu regardes : rien ne s'affiche sur l'écran du jeu. L'azimut et la distance restent sur la CARTE, depuis ta dernière position lue.
- **ARRÊTER** la retire. Sa place et sa taille se règlent dans **PAR-DESSUS LE JEU**.

## Un repère dans l'espace

Une épave, un point de rendez-vous, loin de toute planète : touche **ICI**, le repère garde l'endroit exact. Sa fiche dit à combien il est de la destination de saut la plus proche.

- **Pour y retourner** : ouvre le repère, **ALLER**, et saute vers la destination que Helm te donne.
- **À la sortie du quantum**, la distance se met à jour toute seule, à peu près. **Fais un ping** : Helm lit ta position exacte, et te dit où regarder, par exemple « à 8° de CRU L4, vers Daymar ».
- **Avance quelques secondes tout droit, puis refais un ping** : avec deux positions, Helm connaît ta vraie route. « Dans l'axe » : continue. « Pas dans l'axe » : tourne vers ce qu'il indique, avance, et refais un ping.
- **Sur l'écran du jeu**, une cible remplace le ruban. Son point s'allume quand ta route mène au repère.

Le ping, c'est celui du jeu : au clavier, à la manette ou au joystick, que Helm lit dans ton profil, ou le bouton PING de Helm. S'il ne le trouve pas : **RÉGLAGES**, **TOUCHES**, **HELM**, carte **Ma position**, puis **DÉFINIR**. MA POSITION fait pareil.

Dans l'espace, le jeu ne dit pas à Helm où pointe ton vaisseau. La cible ne bouge donc pas quand tu tournes : elle change à chaque ping. La distance à une planète est comptée depuis son centre.

## Ton trajet quantique

La CARTE trace ton trajet, du départ à l'arrivée, avec le temps qui reste.

- **Avec une route posée dans la Starmap**, le jeu dit où tu vas : le trajet se voit dès le calibrage.
- **Sans route**, le jeu ne donne que la distance, et seulement une fois parti. Pendant le calibrage, la CARTE te le dit. Helm cherche ce qui se trouve à cette distance de ton départ, et trace le trajet dès que tu sautes. Il écrit « sans doute » quand un astéroïde est à la même distance.
- **S'il ne trouve pas**, touche MA POSITION pendant le saut : ta position donne ta direction, donc l'arrivée. Si Helm ne sait pas d'où tu es parti, il en faut deux, à quelques secondes l'une de l'autre.

Quand tu sors d'un jump point, la CARTE passe toute seule au nouveau système.

## Tes repères

Une grotte, une épave, un bon coin à minerai : pose un repère, il reste sur la carte.

| Bouton | Ce qu'il fait |
|---|---|
| ICI | Un repère là où tu es, au sol ou dans l'espace. Helm demande d'abord ta position au jeu |
| À LA MAIN | Tu écris la latitude et la longitude |
| COLLER | Reprend un repère qu'un ami t'a envoyé, ou la ligne que le jeu copie quand il donne ta position |
| Le crayon | Change son nom, sa couleur ou sa place |
| La corbeille | Le supprime. Helm te demande de maintenir le bouton |
| Les deux feuilles | Copie le repère en une ligne, à coller dans Discord |

Tes repères restent sur ce PC. Seul ce que tu copies en sort.

## Là où tu es mort

Dès que ta santé tombe à zéro, un pavillon noir, avec un crâne, se plante tout seul au dernier endroit connu, avec l'heure. Si on te relève sur place, il s'enlève. Mort plusieurs fois au même endroit : un seul pavillon, avec le nombre. L'endroit : ta position exacte si Helm l'avait lue, sinon le lieu ou la planète que le jeu nommait. À ton retour, un bandeau te le dit, et **LA CARTE** t'y emmène. **ALLER** donne le cap, si l'endroit est connu.

Les trois derniers restent, un jour au plus. Ils sont en haut de **MES REPÈRES**, où tu peux les effacer.

## Ta tournée de cargo

Prépare-la dans [CARGO](#logistique-cargo), puis touche **SUR LA CARTE** : chaque arrêt porte son numéro, celui où tu vas est en jaune. **TOURNÉE**, à droite, les montre ou les cache.

# TOUCHES

Les touches, côté Helm et côté jeu. L'écran est dans **RÉGLAGES**, **Star Citizen**, **TOUCHES**.

:::image touches L'écran TOUCHES
helm | HELM | Les touches que Helm envoie pour ses boutons.
binds | MES BINDS | T'aide à refaire tes touches après une remise à zéro, section par section. **CHERCHER** trouve une commande par son nom ou son bouton.
manettes | MANETTES | Toutes tes manettes, axe par axe. Le test trouve un axe qui dérive ou qui bouge tout seul, et donne la zone morte à mettre.
profil | PROFIL DU JEU | Toutes tes touches du jeu, avec une recherche et les conflits.
reprendre | REPRENDRE DU PROFIL | Remplit les touches de Helm avec celles du jeu.
groupe | Un groupe | Le nombre dit combien sont réglées. Touche pour voir le détail.
:::

- Pour changer une touche de Helm, touche son crayon, puis appuie sur la touche : Helm l'écrit.
- **Facultative** : la commande est déjà sur ta manette. Une touche de clavier en plus servirait à Iris et aux boutons de Helm.
- Le test de MANETTES dure une minute et quart au plus. Il parle comme les options du jeu : « Deadzone Joystick Z Axis », 0.21.

> [!attention] Une touche dans Helm doit exister dans le jeu
> Helm appuie sur la touche, le jeu y répond. Si tu changes une touche dans le jeu, reprends le profil dans Helm.

# RÉGLAGES

| Section | Ce que tu y fais |
|---|---|
| Star Citizen, JEU | La liaison avec le jeu, et l'affichage du vaisseau |
| Star Citizen, TOUCHES | [Les touches](#touches) de Helm et du jeu |
| Star Citizen, PAR-DESSUS LE JEU | Les messages, l'œil d'Iris et l'approche sur l'écran du jeu |
| Star Citizen, CLIPS | [Filmer ta partie](#clips-video), et où vont les vidéos |
| Iris, ASSISTANTE | Son caractère, le micro, et ce qu'elle a le droit de faire |
| Iris, VOIX | La voix, son volume et ses effets |
| Iris, ALERTES | Tout ce qui te prévient : vol, santé, carburant, températures |
| Iris, MES PHRASES | Tes propres ordres à la voix |
| Suivi de la tête | Bouger la vue du jeu avec ta tête |
| Mes applications | Relier Discord et Spotify, et la radio |
| Écran et démarrage | L'écran de Helm, sa taille, la langue, le thème, l'écran de veille, le démarrage avec Windows |
| Tablette et téléphone | Helm sur un appareil de la maison |
| Helm | Mettre à jour les données du jeu, exporter tes réglages, mesurer ce que Helm prend au PC, les logs, et cette aide |

Un réglage n'est pas clair ? Active **Explications sous les réglages**, dans **Écran et démarrage**.

## La langue

Helm parle français ou anglais : ses écrans, son aide, Iris, la radio et les ordres à la voix. Tu choisis à l'installation, puis quand tu veux dans **RÉGLAGES**, **Écran et démarrage**, **Langue · Language**. Helm redémarre, et tes réglages ne bougent pas.

Les phrases enregistrées d'Iris et les épisodes de Fréquence Orbite ne sont pas les mêmes d'une langue à l'autre. S'ils sont installés, Helm télécharge à ce moment-là ceux de la nouvelle langue.

## Les données du jeu

Prix, boutiques, blueprints, vaisseaux, minerais, carte : Helm les vérifie à chaque démarrage, puis chaque jour, et dès que le jeu change de version. Il ne reprend que ce qui a changé, et te le dit. Tu n'as rien à réinstaller.

Ces données viennent surtout du wiki Star Citizen. S'il ne répond pas, FleetYards prend le relais pour les blueprints, les missions, les factions et l'énergie des vaisseaux. Le reste garde ses dernières données, et tout revient au wiki dès qu'il répond.

Les voix d'Iris et les épisodes de Fréquence Orbite suivent le même chemin, si tu les as installés. Sans Internet, Helm démarre avec ce qu'il a déjà.

**Une nouvelle version de Helm ?** Il regarde au démarrage la liste de ses versions sur GitHub. S'il y en a une plus récente, une fenêtre te dit ce qui change. **METTRE À JOUR** la télécharge, ferme Helm et ouvre l'installeur ; **PLUS TARD** la remet au démarrage suivant. Rien ne s'installe tout seul, et rien ne s'affiche si le jeu tourne. Pour chercher toi-même, ou pour ne plus être prévenu : **RÉGLAGES**, **Helm**.

Après une mise à jour du jeu, Helm compare aussi tes touches et tes vaisseaux à ce qu'ils étaient. Des touches ont sauté ? Un bandeau te le dit, et **VOIR** donne la liste, avec le bouton que tu avais. Tes touches se comparent une fois que tu as relancé le jeu ; les fiches des vaisseaux suivent quelques jours après. Tu retrouves tout dans **RÉGLAGES**, **Helm**, **Ce qui a changé**.

Pour le faire tout de suite : **RÉGLAGES**, **Helm**, **DONNÉES DU JEU**, **Mettre à jour**. Tu y vois aussi d'où vient chaque liste, et de quand elle date.

## L'écran de veille

Quand tu ne touches plus à Helm, des scènes animées prennent l'écran. Touche n'importe où pour revenir : ce premier appui ne lance rien.

- Il ne s'affiche jamais pendant que Star Citizen tourne. Dans un autre jeu en plein écran, l'image se fige.
- Il ne fait aucun bruit. Iris et Fréquence Orbite, elles, continuent.
- Dans la scène **Iris te regarde**, son iris s'ouvre quand elle parle.
- Dans **Écran et démarrage**, choisis les scènes, l'attente, ou mets ton image ou ta vidéo. **Rien** le coupe.

@groupe Iris

# Parler à Iris

Iris est ton assistante de bord. Elle réagit à ce qui t'arrive, répond à tes questions et lance des commandes. Elle a son caractère : sois poli.

## Lui parler

- **À la voix** : commence toujours par « Iris ». « Iris, sors le train », « Iris, où acheter un Torrent trois ? »
- **Au doigt** : touche son nom, dans la colonne de droite, puis parle.
- **Pour la faire taire** : « Iris, stop ».

Sans son nom, aucun ordre ne part. Tu peux discuter avec tes équipiers tranquillement, et même parler d'elle : « les sous-titres d'Iris » n'est pas pour elle.

Son œil est dans la colonne de droite. Il s'anime quand elle parle.

Un point vert à côté de son œil veut dire qu'elle écoute. Ta voix reste sur ton PC, et rien n'est enregistré. Tes mots n'en sortent que si tu lui as relié [une IA ailleurs](#parler-a-iris-ou-tourne-son-ia).

## Elle, moins ou plus

| Tu veux | Fais |
|---|---|
| Qu'elle se taise une demi-heure | Touche CHUT quand elle parle |
| Couper sa voix, garder ses bulles | Un appui sur son œil, ou dis « Iris, chut ». Elle obéit toujours. Un autre appui, ou « Iris, parle », la remet. RÉGLAGES, Iris, ASSISTANTE : un bouton de ton joystick peut le faire aussi |
| Qu'elle réponde plus vite | RÉGLAGES, Iris, VOIX : télécharge les Phrases enregistrées |
| Rendre la carte graphique au jeu | RÉGLAGES, Iris, VOIX : Laisser la carte graphique au jeu. Avec les Phrases enregistrées, elle garde presque toute sa voix |
| La désactiver | Appui long sur son œil, ou « Iris, dodo ». Pour la rallumer, appui long : endormie, elle n'entend plus rien |
| L'entendre sans ses bulles | RÉGLAGES, Iris, ASSISTANTE : Ses sous-titres. Ses questions s'affichent quand même |
| Voir son portrait dans sa bulle, à la place de son œil | RÉGLAGES, Iris, ASSISTANTE : Dans sa bulle |
| Changer son caractère | RÉGLAGES, Iris, ASSISTANTE : Tempérament |
| Qu'elle n'obéisse qu'à toi | RÉGLAGES, Iris : apprends-lui ta voix, une minute de lecture |

## Où tourne son IA

Quand Iris n'a pas de phrase prête, une IA l'aide : elle comprend un ordre mal dit, ou trouve quoi te répondre. Rien de plus. La voix reste celle d'Iris, faite sur ton PC.

Le choix est dans **RÉGLAGES**, **Iris**, **ASSISTANTE**, **Elle te répond librement**.

| Où | Ce que ça donne |
|---|---|
| Ce PC | L'IA locale, sur ta carte graphique. Rien ne sort de la machine |
| Autre machine | Un autre PC de la maison la fait tourner, avec Ollama ou LM Studio, et ta carte graphique reste au jeu. **COMMENT FAIRE** donne les étapes. Rien ne sort de ton réseau |
| En ligne | Ton compte ChatGPT, Mistral, Claude ou OpenRouter |

**En ligne, c'est payant, et à tes risques.** Avant de relier quoi que ce soit, Helm t'explique ce que ça coûte.

- Tu choisis ton plafond : 30, 100, 300 ou 1000 demandes par jour. Au-delà, Iris reprend ses phrases à elle jusqu'à demain.
- ChatGPT et OpenRouter se relient sur leur page, dans ton navigateur. Mistral et Claude demandent une clé, à faire sur leur site.
- Ta phrase part chez eux, avec le caractère d'Iris et son histoire. Jamais ta position, ton vaisseau, ton pseudo, le passé de ton personnage, ni ce qui se dit dans Discord.
- OpenRouter a aussi des modèles gratuits. Ils sont plus lents, limités à 50 demandes par jour, et ceux qui les prêtent peuvent garder tes phrases.
- **DÉLIER** efface ta clé de ce PC. Pour l'annuler partout, supprime-la aussi sur leur site.

## Ton personnage

Raconte à Iris qui tu es dans le jeu : elle s'en sert quand vous parlez, et elle y fait allusion quand le vol est calme.

1. La fiche s'ouvre toute seule au premier démarrage, et au premier démarrage d'une nouvelle version si elle est encore vide. Trois fois au plus. Sinon : **RÉGLAGES**, **Iris**, **ASSISTANTE**, puis **Toi**, et **Écrire le lore de mon personnage**.
2. Date et lieu de naissance, métier, armée, ce que tu aimes faire, et ton histoire avec tes mots. Remplis ce que tu veux. Ta vraie année de naissance devient celle du jeu : 1992 donne 2922. Le jour et le mois sont facultatifs.
3. **VALIDER**, de préférence jeu fermé. L'IA de ton PC lit ton histoire, puis Iris enregistre la voix de chaque phrase. Compte quelques minutes. Tu ne verras pas ce qui en sort, c'est une surprise.

- Sans le module **IA locale**, Iris se sert de tes réponses, mais pas de ton histoire écrite. Une fois les voix enregistrées, tu peux l'éteindre : elle dit ses phrases quand même.
- Star Citizen tourne ? Choisis **QUAND JE FERME LE JEU** : Helm s'y met tout seul à ce moment-là. Si tu relances le jeu au milieu, il s'arrête, et finit la fois suivante.
- Une phrase te déplaît ? « Iris, ne dis plus ça ». Elle ne reviendra pas.
- Tu peux la questionner : « Iris, je suis né où ? », « Iris, quel âge j'ai ? »
- Ton histoire reste sur ce PC. Devant tes équipiers, quand EXTERNE est ouvert, Iris n'en parle que si tu l'as permis.
- Tu changes son tempérament, ou « Tu es » ? Ouvre ton histoire et valide-la à nouveau.
- Le jour de ton anniversaire, si tu es dans un salon vocal Discord, Iris ouvre EXTERNE, l'annonce à tes équipiers et te chante une chanson. Une seule fois, moins d'une minute, et « stop » n'y fera rien. Tu n'en veux pas ? Coupe-le avant, sous ta date de naissance.

## Ses anecdotes

En arrivant quelque part, ou pendant un long saut quantique, Iris raconte parfois ce qu'elle sait de l'endroit : d'où vient son nom, ce qu'il y avait avant.

- Jamais pendant un combat ou une approche, et jamais deux fois la même en quinze jours.
- Ça se coupe dans **RÉGLAGES**, **Iris**, **ALERTES** : **Anecdotes sur les lieux**.

## Son nom

Au démarrage, Helm affiche « I.R.I.S. · prototype ». Demande-lui ce que veut dire son nom, si elle est en règle, ou si c'est elle qu'on recherche à la radio : elle a toujours une réponse, pas forcément la bonne.

Si tu l'as rebaptisée, elle n'en parle plus.

## Son petit jeu

Iris cache un petit jeu : une lettre à déchiffrer, et des choix à faire. Il change vraiment son comportement avec toi, petit à petit : ça se compte en dizaines d'heures de jeu. Méfiante au début, elle peut finir par te faire confiance. Ou pas.

- Tout part de l'étiquette collée sur sa carte, dans la colonne de droite. Touche-la, ou dis « Iris, montre-moi l'étiquette ».
- La lettre se lit en plusieurs soirées de jeu. Tu cales ? Écoute ce qu'elle raconte quand le vol est calme.
- Un choix est définitif. Pour tout refaire : **RÉGLAGES**, **Iris**, **ASSISTANTE**, **REPARTIR DE ZÉRO**. Elle garde ses souvenirs de vol.
- Quoi que tu choisisses, elle exécute toujours tes ordres et te prévient toujours du danger.
- Si tu l'as rebaptisée, l'étiquette disparaît, et le jeu avec.

## Tes missions

Tu suis un nouveau contrat dans ton mobiGlas : Iris lit son titre et te dit ce qu'elle en pense. Un objectif rempli : elle annonce le suivant.

- Le titre est lu tel que le jeu l'écrit, donc en anglais si ton jeu est en anglais.
- Le temps est limité ? Elle le dit, puis te prévient à quinze et à cinq minutes de la fin.
- Trop de caisses pour ton vaisseau ? Elle te le dit aussi.
- L'objectif est ailleurs ? Elle donne la prochaine destination. C'est toi qui la règles dans le jeu.
- Pour qu'elle n'en parle plus : **RÉGLAGES**, **Iris**, **ALERTES**, **Missions**.

## Avant de décoller

Si tu demandes à décoller sans avoir fait le plein ou avec une coque abîmée, elle te le dit et ne demande rien. Réponds « fais la demande », ou touche ATC une deuxième fois, pour partir quand même.

Tu allumes les moteurs dans une station ? Elle regarde ce que tu portes, et te dit s'il te manque de quoi boire et manger, un MedPen, des munitions de rechange ou un multitool. Une seule fois par départ. Tu peux répondre :

- « Je vais pas loin » : elle n'insiste pas.
- « J'en achèterai là-bas » : c'est noté dans ta liste de courses.
- « C'est dans mon sac » : elle te croit. Le jeu ne dit pas à Helm ce qu'il y a au fond de ton sac.

Chaque rappel se coupe à part : **RÉGLAGES**, **Iris**, **ALERTES**.

## Avant de partir

Écris ta petite liste dans **RÉGLAGES**, **Iris**, **ASSISTANTE**, **Avant de partir** : ranger ton équipement, vendre, recharger un manche. Iris te la rappelle une fois, quand tu fermes le jeu.

# Les phrases qu'elle comprend

Commence toujours par « Iris ». Tu peux dire la même chose avec d'autres mots : elle comprend la plupart des tournures.

- **Elle te pose une question** ? Réponds sans redire son nom, dans les vingt secondes.
- **Deux ordres dans une phrase** ? Elle fait le premier, puis te demande pour le second. Un oui, une commande.
- **Un ordre n'a pas marché** ? Elle regarde ce que fait le jeu, et te dit quand il n'a pas suivi.

## Le vaisseau

| Dis | Ce qui se passe |
|---|---|
| « sors le train », « rentre le train » | Le train bouge |
| « allume le vaisseau », « éteins le vaisseau » | Tout s'allume, ou tout s'éteint. « coupe tout », « coupe les systèmes » et « coupe l'alimentation » éteignent aussi |
| « coupe les moteurs », « rallume les moteurs » | Les moteurs seulement. Pareil pour les boucliers et les armes |
| « mets mon réglage », « active mes réglages » | Ta répartition d'énergie pour ce vaisseau, en SCM ou en NAV. Comme **MON RÉGLAGE**, dans **COCKPIT** |
| « protocole de démarrage » | Éteint, le vaisseau s'allume. Allumé, elle vérifie tout. Avec les étapes enchaînées, elle règle aussi ton énergie et tes écrans |
| « on est bon pour décoller ? » | Elle regarde ton plein, ta coque et tes systèmes, et les affiche en haut de l'écran |
| « demande de décollage », « demande d'atterrissage » | La demande part à la station |
| « demande la zone de chargement » | La demande part à la station |
| « pose le vaisseau » | L'Autoland du jeu, au-dessus de ta place, sous 20 m |
| « serre le frein », « desserre le frein » | Le frein à main |
| « ouvre les portes », « ferme les portes » | Les portes et les rampes |
| « allume les phares », « éteins les phares » | Les feux |
| « verrouille les portes », « déverrouille les portes » | Les verrous des portes. Pareil pour les composants |
| « mode nav », « mode SCM » | Le mode de vol |
| « quitte le scan », « quitte le minage » | Retour au pilotage |
| « mode quantum » | Le moteur quantique se prépare, sans sauter |
| « saut quantique », « coupe le saut » | Le saut part, ou s'arrête |
| « ouvre la starmap » | La Starmap du jeu |
| « demande de docking » | La demande part à la station ou au vaisseau |
| « mode cruise » | Le cruise s'allume ou s'éteint |
| « mode Radada », « sors du Radada » | Le vol au ras du sol |
| « vue de base » | La caméra revient comme au départ |
| « position 3 » | La caméra va à cette position. Le nom que tu lui as donné marche aussi : « caméra atterrissage » |
| « sauvegarde cette vue en position 2 » | L'angle du moment est gardé à cette place |
| « active la night vision », « coupe la night vision » | La vision de nuit |

## Le combat et le minage

| Dis | Ce qui se passe |
|---|---|
| « énergie aux armes », « énergie aux boucliers », « énergie aux moteurs » | L'énergie bouge |
| « équilibre l'énergie » | Répartition par défaut |
| « boucliers à l'avant », « équilibre les boucliers » | Les boucliers suivent |
| « mode combat », « mode missile » | Le mode change |
| « un missile de plus », « un missile de moins » | Combien partent à la fois |
| « lance un decoy », « lance un noise » | Un tir par demande |
| « active le staggered », « active les gimbals » | Les aides au tir. Pareil pour les couper |
| « mode scan », « mode minage », « mode salvage » | Le mode change |
| « envoie un ping » | Un ping |
| « où miner du Quantainium ? » | Les lieux où il est, avec tes chances |
| « qu'est-ce qu'il me faut pour ce rocher ? » | Ce qui manque pour le casser, et où l'acheter |
| « qu'est-ce qu'on trouve à Nyx ? » | Les minerais d'un système ou d'un lieu |

## Les missions et les minuteurs

| Dis | Ce qui se passe |
|---|---|
| « lis la mission » | Le titre, l'objectif, où tu en es |
| « on va où maintenant ? » | La prochaine étape de ta mission, ou de tes courses |
| « il reste combien de temps pour la mission ? » | Le temps avant la fin du contrat |
| « lance le minuteur » | Le compte à rebours du Quantainium |
| « minuteur de 20 minutes pour le Savrilium » | Un autre, avec sa durée |
| « on en est où dans le minuteur ? » | Le temps qu'il reste |
| « relance le minuteur », « arrête le minuteur » | Il repart de zéro, ou il s'arrête. Plusieurs tournent ? Elle demande lequel |
| « arrête tous les minuteurs » | Tous d'un coup |

## La tournée de cargo

| Dis | Ce qui se passe |
|---|---|
| « prochain arrêt », « on va où ? » | Le lieu, et ce qu'on y fait |
| « qu'est-ce qu'on charge ici ? » | Ce qui descend et ce qui monte |
| « où je mets les caisses ? » | La première place, et l'écran la montre |
| « caisse suivante » | La place d'après |
| « c'est chargé », « c'est livré » | L'arrêt est terminé, elle dit le suivant |
| « il reste combien d'arrêts ? » | Ceux qui restent, dans l'ordre |
| « affiche le cargo », « affiche mes livraisons » | L'écran s'ouvre |
| « prends le Caterpillar », « prends le vaisseau que je pilote » | La tournée se calcule avec sa soute |
| « avec le module cargo », « sans module » | Pour les vaisseaux qui en ont |
| « on charge par l'arrière », « on charge de partout » | La porte de ce vaisseau |
| « ne mets rien dans la soute du haut », « la soute C, je ne peux pas l'utiliser » | Cette partie reste vide, pour ce vaisseau. Dis avant, arrière, gauche, droite, haut, ou son nom sur le dessin |
| « cette partie-là, je mets rien » | Celle que tu viens de toucher sur le dessin |
| « remets la soute du haut », « utilise toutes les soutes » | Elles servent de nouveau |
| « ajoute 40 SCU de Quartz pour Baijini Point » | La livraison rejoint la tournée. Le ramassage est là où tu es, ou dis « depuis Lorville » |
| « ajoute une livraison » | La fenêtre s'ouvre, tu la remplis |
| « annule la dernière livraison » | Elle retire la dernière que tu as ajoutée |

S'il lui manque quelque chose, la fenêtre s'ouvre avec ce qu'elle a compris, et rien n'est ajouté sans toi. « Ajoute 12 SCU de titane à Area18 », sans « pour » ni « livraison », c'est ton stock.

À l'arrivée, elle dit ce qu'il y a à faire. Ça se coupe dans **RÉGLAGES**, **Iris**, **ALERTES**, « Ta tournée de cargo ».

## La carte et tes repères

| Dis | Ce qui se passe |
|---|---|
| « montre-moi Daymar », « où est Lorville ? » | L'écran CARTE y va, et elle dit où c'est |
| « donne-moi ma position », « montre-moi où je suis » | Helm la demande au jeu, et la CARTE y va |
| « on est où ? », « c'est quoi ma position ? » | Elle te dit le lieu que donne le jeu, sans ouvrir la CARTE |
| « mets un repère ici » | Il est posé au point exact. Si le jeu ne répond pas, la fenêtre s'ouvre et tu donnes la position |
| « mets un repère ici, appelle-le la planque » | Pareil, avec son nom |
| « montre-moi la planque » | Elle connaît tes repères |
| « guide-moi vers Lorville », « active un suivi vers la planque » | Le cap et la distance, si tu es sur la même planète, et la flèche sur l'écran du jeu |
| « arrête le suivi », « ne me guide plus » | La flèche s'en va |
| « où je suis mort ? », « guide-moi vers mon corps » | Le pavillon noir sur la CARTE, ou le cap pour y retourner |

« Ouvre la carte » reste la Starmap du jeu.

## À pied

| Dis | Ce qui se passe |
|---|---|
| « allume ta lampe », « mets ton casque » | L'équipement suit |
| « soigne-moi » | Tu sors ton soin |
| « il me reste combien d'oxygène ? » | Son niveau, et le temps qu'il tient s'il descend. Le jeu donne l'oxygène de ton sang, pas la réserve de ta combinaison |
| « sors le multitool », « sors le pistolet » | Tu prends l'objet |
| « range ton arme » | Ce que tu as en main retourne à sa place |
| « ouvre le mobiglas » | Il s'ouvre |

## La musique, Discord et Helm

« Mes statistiques », « combien d'heures j'ai joué en tout ? » : tes chiffres depuis toujours. « Qu'est-ce que le patch a changé ? » : tes touches, tes vaisseaux et les blueprints depuis la dernière mise à jour du jeu.

| Dis | Ce qui se passe |
|---|---|
| « pause », « lecture », « suivante », « précédente » | La musique suit, par les commandes de Windows : pas besoin de relier ton compte |
| « joue-moi la playlist » | La fenêtre Spotify s'ouvre. Touche celle que tu veux |
| « mets Fréquence Orbite », « coupe la radio » | La radio de Helm |
| « coupe mon micro », « remets mon micro » | Ton micro Discord |
| « clip », « garde les deux dernières minutes » | Les [clips](#clips-video) de Helm gardent ce qui vient de se passer. S'ils sont éteints, « clip » demande à Discord de le faire |
| « lance l'enregistrement », « arrête l'enregistrement » | Helm filme en direct |
| « monte la musique », « baisse le jeu », « coupe Discord » | Le volume bouge. Pareil pour la radio, sa voix ou tout le PC |
| « monte le son » | Elle demande lequel |
| « affiche la logistique », « affiche le cockpit », « affiche le PC » | L'écran s'ouvre |
| « affiche l'énergie », « affiche le crafting », « affiche les manettes » | La page s'ouvre, où qu'elle soit dans Helm |
| « affiche l'écran carte », « affiche mes repères » | L'écran CARTE, ou la liste de tes repères |
| « où acheter un Torrent trois ? » | La boutique la plus proche, et le prix |
| « ne dis plus ça » | Sa dernière phrase ne revient plus |
| « chut », « parle » | Elle se tait et obéit toujours, puis elle reparle |
| « dodo » | Elle se désactive. Appui long sur son nom pour la réveiller |
| « silence pendant dix minutes » | Pareil, puis sa voix revient toute seule |
| « ma liste de courses » | Ce qu'il te reste à acheter, et par où commencer |
| « affiche les routes commerciales », « quelle est la meilleure route commerciale ? » | La page ROUTES s'ouvre |
| « ajoute trois MedPen à ma liste » | C'est noté |
| « j'ai pris les MedPen » | C'est rayé |
| « prochaine étape des courses » | La boutique suivante, au plus court |

Elle comprend le mot anglais du jeu comme le mot français : « lance un decoy » ou « lance un leurre », « affiche les blueprints » ou « affiche les plans ».

Il te manque une phrase ? Ajoute la tienne dans **RÉGLAGES**, **Iris**, **MES PHRASES**.

@groupe Autour du jeu

# Discord

Relie ton compte dans **RÉGLAGES**, **Mes applications**, **DISCORD** : Helm te guide en quatre étapes.

- **MICRO, SON et LIVE** sont toujours à droite, quel que soit l'écran.
- **Touche la carte Discord** pour voir qui parle, changer de salon, ou écrire dans le chat du jeu.
- **Go Live** demande un raccourci : règle le même dans Discord et dans Helm.

## EXTERNE

EXTERNE fait entendre Iris à tes équipiers. Ils peuvent lui parler et elle leur répond, mais elle n'obéit qu'à toi. Il faut un câble audio virtuel sur le PC : l'installeur de Helm propose VB-CABLE, et les réglages de Discord dans Helm disent s'il est là.

Le bouton **♪**, à côté, leur fait entendre ta musique et la radio.

- **Chez toi, chez eux** : deux volumes séparés. Tu baisses Spotify pour toi, ils l'entendent toujours pareil. Tout se règle dans **RÉGLAGES**, **Mes applications**, **DISCORD**.
- **Quelqu'un parle** ? La musique baisse un peu chez eux, puis remonte doucement.
- **Un équipier n'en veut plus** ? Il dit « Hé Iris, coupe la musique ». C'est la seule chose qu'elle fait pour eux.

# Musique et radio

## Spotify

Relie ton compte dans **RÉGLAGES**, **Mes applications**, **SPOTIFY**. La barre du haut commande la musique, et ses playlists s'ouvrent en touchant le titre. Dans cette fenêtre, **OUVRIR SPOTIFY** montre le morceau dans l'appli. La musique baisse toute seule quand Iris parle ou pendant un combat.

## Fréquence Orbite

La radio de Helm : flashs, fausses pubs et petites histoires, entre deux chansons. Elle a besoin de Spotify.

1. Coche **Radio Fréquence Orbite** pendant l'installation de Helm : les épisodes se téléchargent avec. Les nouveaux arrivent tout seuls, au démarrage.
2. Lance ta musique. Un épisode passe toutes les deux ou trois chansons.
3. **PASSER** saute l'épisode.

Elle suit ta partie : atterris quelque part, et elle peut en parler à la chanson suivante.

# Helm sur une tablette

Le même Helm, dans le navigateur d'une tablette ou d'un téléphone, sur le réseau de la maison.

| Ton appareil | Ce qu'il faut |
|---|---|
| iPad, iPhone | iPadOS ou iOS 16.4, ou plus récent |
| Android | Android 5 ou plus récent, avec Chrome 94 ou plus récent |

## L'ajouter

1. Sur le PC : **RÉGLAGES**, **Tablette et téléphone**, allume le partage. Windows demande s'il laisse passer Helm : accepte.
2. Touche **Montrer le QR code**.
3. Avec l'appareil, scanne le code et ouvre le lien.
4. Une tablette se tient couchée. Un téléphone, comme tu veux.

Ajoute ensuite Helm à l'écran d'accueil de l'appareil : il s'ouvre en grand, comme une application.

## Sur un téléphone

L'affichage change : une page à la fois, avec de gros boutons, comme un écran de cockpit.

- **◀** et **▶** passent d'une page à l'autre. Glisser le doigt de côté fait pareil.
- Touche le nom de la page pour voir toute la liste, et cacher celles qui ne te servent pas.
- La première fois, Helm demande dans quel sens tu le tiens : debout, couché, ou les deux.

## Plusieurs écrans à la fois

- Chaque écran affiche la page que tu veux : COCKPIT sur l'un, HANGAR sur l'autre.
- Le PC est le seul à parler au jeu. Le même bouton touché sur deux écrans en même temps ne part qu'une fois.
- Sur la tablette, touche **ÉCRAN** : elle suit le jeu, ou elle reste sur ta page.
- **ÉCRAN** ouvre aussi cette aide, et règle la taille des boutons.
- Iris, le micro, les touches et les réglages restent sur le PC.

> [!attention] Chez toi seulement
> La liaison n'est pas chiffrée. Ne l'allume pas sur le Wi-Fi d'un hôtel ou d'un ami.

# Par-dessus le jeu

Les phrases d'Iris, les alertes et les messages de Helm peuvent s'afficher sur l'écran du jeu, puis s'effacer.

1. Mets Star Citizen en **Fenêtré sans bordure**, dans ses options graphiques.
2. Dans **RÉGLAGES**, **Star Citizen**, **PAR-DESSUS LE JEU**, allume.
3. Glisse le bloc où tu veux sur la miniature, et choisis la taille et la transparence.

La souris passe au travers : tu peux cliquer dans le jeu même si un message est affiché. Rien n'apparaît dans tes captures ni dans tes partages d'écran.

**L'œil d'Iris** peut s'y poser seul, à la taille et à la place que tu veux. Dis « Iris, tête haute » pour le faire apparaître, « Iris, quitte la tête haute » pour le retirer. Donne-lui deux ou trois places, et elle passe de l'une à l'autre toute seule, au calme. Toujours là, ou seulement quand elle parle. Ses sous-titres s'écrivent dessous si tu les allumes ici : ils sont à part de ceux de sa bulle dans Helm.

L'approche peut s'y afficher aussi : [la tête haute](#cockpit-voler). Elle s'allume et se place ici. Pareil pour le cap vers un repère de la [CARTE](#carte).

# Clips vidéo

Helm peut filmer ta partie, sans autre logiciel. C'est éteint d'origine : allume-le dans **RÉGLAGES**, **Star Citizen**, **CLIPS**.

- **CLIP** garde ce qui vient de se passer, jusqu'à cinq minutes en arrière. Tu choisis combien.
- **FILMER** enregistre en direct, jusqu'à ce que tu touches à nouveau le bouton.

Les deux touches arrivent dans la colonne de droite. Tu peux aussi leur donner une touche du clavier ou un bouton de ta manette, ou le demander à Iris.

## Où vont les vidéos

Dans **Vidéos**, **Helm**, ou dans le **dossier de sortie** que tu choisis. S'il ne répond plus, un disque débranché par exemple, la vidéo va dans celui d'origine et Helm te le dit.

Une vidéo terminée, un bandeau s'affiche en haut de Helm. Appuie dessus : le dossier s'ouvre, la vidéo déjà choisie dedans.

## Ce qu'on voit

- **Le jeu** : sa fenêtre, et elle seule.
- **L'écran du jeu** : tout ce qui s'y affiche, avec la tête haute de Helm. Une autre fenêtre ouverte dessus y sera aussi.

## Ce qu'on entend

| Le son | Dans la vidéo |
|---|---|
| Le jeu | Oui, avec ce que les joueurs disent près de toi dans le jeu |
| Iris, les stations et Fréquence Orbite | Oui |
| Ta voix | Seulement les phrases que tu dis à Iris |
| Discord et Spotify | Jamais |

Chacun des sons du « oui » se coupe dans les réglages.

> La vidéo est codée par ta carte graphique. Si le jeu perd des images, baisse la **Qualité** ou la **Hauteur de l'image**, ou passe à 30 images par seconde.

# Suivi de la tête

Helm peut suivre ta tête et faire bouger la vue du jeu, avec un clip infrarouge ou une simple webcam.

1. Ouvre **RÉGLAGES**, **Suivi de la tête**, et active-le.
2. Regarde droit devant toi et touche **CENTRER**.
3. Un mouvement part à l'envers ? **Inverser un mouvement**.

En vol, **RECENTRER** reste dans la colonne de droite.

@groupe En cas de souci

# Ça ne marche pas

## Helm et le jeu

| Le problème | Quoi faire |
|---|---|
| JEU FERMÉ | Star Citizen n'est pas lancé |
| LE JEU CHARGE | Rien à faire : Helm se relie dès que tu es dans le jeu |
| TÉLÉMÉTRIE COUPÉE | Dans le jeu, page Comms des options : mets Game Telemetry sur Yes |
| LIAISON PERDUE | Helm essaie de se relier tout seul. Si ça dure, relance le jeu |
| PASSPHRASE | Ouvre les options du jeu, page Comms, et crée la passphrase. Helm la prend tout seul |
| Les données arrivent, mais les boutons ne font rien | Game Telemetry Actions doit être sur Yes |
| Un seul bouton ne fait rien | Sa touche n'est pas réglée : RÉGLAGES, Star Citizen, TOUCHES, puis REPRENDRE DU PROFIL |
| Le vaisseau n'avance plus | Regarde d'abord le frein : tape X. Puis le limiteur de vitesse. Puis TOUCHES, MANETTES : un axe marqué À FOND appuie sur le frein sans arrêt |
| Helm lit mal les nombres à l'écran | Refais la ZONE, plus serrée. Essaie aussi, dans les options graphiques du jeu, Film Grain et Motion Blur sur No, et Chromatic Aberration à 0 |
| Le jeu perd le clavier quand tu touches Helm | RÉGLAGES, Écran et démarrage : Laisser le clavier et la souris au jeu |
| Helm s'ouvre sur le mauvais écran | RÉGLAGES, Écran et démarrage : Écran de Helm |
| Un écran s'affiche mal | RÉGLAGES, Helm : Recharger l'interface |
| REPRENDRE DU PROFIL ne trouve rien | Ton profil du jeu est neuf : refais d'abord tes touches dans MES BINDS |
| Tu veux désinstaller Helm | À la fin, il te demande quoi supprimer : tes réglages, les modèles d'Iris, ou rien |

## Iris

| Le problème | Quoi faire |
|---|---|
| Elle n'entend rien | RÉGLAGES, Iris, ASSISTANTE : choisis le bon micro, puis « Est-ce qu'elle t'entend ? » |
| Elle ne réagit pas | Commence par son nom. Regarde aussi si son point est vert |
| Elle dit qu'elle n'est pas sûre de ta voix | Rapproche-toi du micro, ou baisse l'exigence dans ses réglages |
| Elle écoute la télé, un téléphone ou quelqu'un à côté | RÉGLAGES, Iris, ASSISTANTE, « Ignorer les voix au loin » : touche Mesurer ma voix |
| Elle se réveille au bruit du clavier, ou rate le début de tes phrases | RÉGLAGES, Iris, ASSISTANTE, « Exigence du filtre » : Strict pour le bruit, Souple si elle te rate |
| Elle parle trop | RÉGLAGES, Iris, ASSISTANTE : Bavardage |

## Le reste

| Le problème | Quoi faire |
|---|---|
| Pas de température du processeur | Ouvre HWiNFO, avec Shared Memory Support coché. Sa version gratuite le coupe au bout de 12 heures |
| HWiNFO reste ouvert quand tu fermes Helm | Écran PC : touche **Refaire le réglage**, une seule fois |
| La tablette ou le téléphone ne trouve pas Helm | L'appareil doit être sur le même réseau que le PC, et Windows doit laisser passer Helm |
| La tablette affiche LIAISON PERDUE | Elle revient toute seule dès que le Wi-Fi ou Helm est de retour |
| Les messages par-dessus le jeu ne s'affichent pas | Le jeu doit être en « Fenêtré sans bordure » |
| Le vaisseau descend tout seul | RÉGLAGES, Star Citizen, TOUCHES, MANETTES : le test dit quel axe dérive, et quelle zone morte mettre |
| La musique baisse toute seule quand quelqu'un parle | C'est l'Atténuation de Discord. Dans Discord : Paramètres, Voix et vidéo, Atténuation à 0 % |
| Une planète de la CARTE n'a pas sa vraie surface | Helm la dessine tant qu'il n'a pas lu son image dans le jeu. Il lui faut Star Citizen installé sur ce PC, et quelques minutes la première fois |
| Un clip est muet, ou refuse de se faire | RÉGLAGES, Star Citizen, CLIPS, En ce moment : Helm dit ce qui bloque. Le jeu doit être lancé, et sa fenêtre ne doit pas être réduite |
| EXTERNE a disparu | Helm ne voit plus de câble audio virtuel. Il revient dès que VB-CABLE est là |

## Si le jeu rame avec Helm

La plupart du temps, le jeu prend déjà toute la carte graphique et n'en laisse plus à personne. Le plus efficace est de limiter ses images par seconde, un peu sous ce que ton PC tient d'habitude.

1. Avec une carte NVIDIA, ouvre le **Panneau de configuration NVIDIA**, puis **Gérer les paramètres 3D**, onglet **Paramètres de programme**.
2. Choisis Star Citizen dans la liste.
3. Mets **Nombre d'images par seconde maximal** sur **Activé**, à 60 par exemple, puis **Appliquer**.
4. Relance le jeu.

Dans Helm, tu peux aussi :

- allumer **Laisser la carte graphique au jeu**, dans **RÉGLAGES**, **Iris**, **VOIX** : elle ne dit alors que ses phrases enregistrées, et écrit les réponses de l'IA ;
- couper l'**IA locale**, ou ne pas l'installer ;
- alléger ou éteindre les [clips vidéo](#clips-video), si tu les as allumés.

Helm ne change jamais ces réglages à ta place.

Pour savoir si ça vient de Helm, ou si ton PC chauffe à cause de lui, ouvre **RÉGLAGES**, **Helm**, **Rapport de diagnostic** :

1. Touche **Démarrer** une ou deux minutes avant d'ouvrir le jeu. Helm te montre la liste de ce qu'il va relever, et ne lit rien avant ton accord. Joue ensuite comme d'habitude. Une demi-heure est une bonne durée. La mesure s'arrête seule au bout d'une heure.
2. Touche **Arrêter**. Helm prépare une page qui dit d'abord combien il pèse et quoi faire. Dessous, elle compare la charge du PC à la sienne, montre les températures, et détaille partie par partie et écran par écran. À la fin, elle donne ton matériel (processeur, mémoire et sa fréquence, carte graphique et son pilote) tes réglages de Helm et ses derniers logs : c'est ce qu'il nous faut pour t'aider.
3. **Ouvrir** la montre. **Enregistrer** la met où tu veux, pour la joindre à un message sur Discord par exemple.

Ton nom, tes dossiers, tes mots de passe et ce que tu dis n'y sont pas. Rien de ce que le jeu envoie non plus, images par seconde comprises. Helm n'envoie jamais ce fichier lui-même.

Toujours bloqué ? **RÉGLAGES**, **Helm**, **Ouvrir les logs**. Le fichier helm.log dit ce qui a coincé. Ni tes mots de passe ni ce que tu dis à Iris n'y sont écrits.

# Ce que Helm ne fait pas

- **Il ne joue pas à ta place.** Un appui ou une phrase, une commande. Seule exception, si tu l'allumes : [les étapes enchaînées](#hangar-les-etapes-enchainees), que tu lances toi-même. Aucun automatisme.
- **Il ne lit pas la mémoire du jeu** et ne modifie aucun de ses fichiers. Il utilise la télémétrie que Star Citizen propose dans ses options.
- **Il n'envoie pas tes données.** Ta voix, ta partie, tes vidéos et ton stock restent sur ton PC.
- **Il n'éjecte pas et ne lance pas l'autodestruction**, même si tu le demandes à Iris.

Helm est gratuit, indépendant et non officiel. Il n'est ni approuvé ni soutenu par Roberts Space Industries ou Cloud Imperium Games.
