# Configurations conseillées

*[English below](#requirements)*

| | Configuration minimum | Configuration recommandée | Tout activé |
|---|---|---|---|
| **Ce que tu as** | Helm et ses écrans, Iris avec la voix de Windows | Avec la vraie voix d'Iris | Avec sa voix, et des conversations libres |
| **Mémoire vive** | 16 Go | 32 Go | 32 Go |
| **Carte graphique** | 4 Go, toutes marques | **NVIDIA**, 12 Go | **NVIDIA**, 16 Go |
| **Processeur** | 4 cœurs : Intel i7 Haswell, AMD Excavator, ou plus récent | 4 à 8 cœurs | 4 à 8 cœurs |
| **Disque SSD, jeu compris** | 155 Go | 160 Go | 170 Go |

- **Entre deux ?** La voix d'Iris passe dès 8 Go sur une carte NVIDIA, et ses conversations dès 12 Go. Le jeu peut alors ralentir quand elle répond.
- **Carte AMD** : Helm fonctionne, Iris garde la voix de Windows. Pour le jeu, 8 Go sont conseillés.
- **Windows 11.** Le jeu accepte Windows 10, mais Helm n'y a pas été essayé.
- La carte graphique doit gérer **Direct3D 11.1 et Vulkan 1.2** : c'est le jeu qui le demande.
- Helm seul prend environ 2 Go de mémoire vive, et presque rien sur la carte graphique.
- Iris t'écoute avec un module à part : 2 Go sur le disque. En jeu, il tourne sur le processeur.
- Un écran tactile, c'est mieux. Une souris suffit.

**Un PC plus léger ?** Prends Helm sans la voix naturelle ni l'IA locale. Iris parle alors avec la voix de Windows. L'installeur regarde ta carte graphique et ta mémoire, et te prévient.

**Pour laisser de la place à Iris**, limite Star Citizen à 60 images par seconde : RÉGLAGES, Star Citizen, « Me montrer ».

### D'où viennent ces chiffres

- Pour le jeu : la [page officielle de Roberts Space Industries](https://support.robertsspaceindustries.com/hc/en-us/articles/360042417374-Star-Citizen-Minimum-System-Requirements). Le jeu est en développement, ils peuvent changer.
- Pour Helm : mesurés sur un seul PC, avec une RTX 4090 et 64 Go. La voix prend 2,1 Go sur la carte graphique, les conversations 7,5 Go. Le reste est calculé à partir de là : **aucun autre PC n'a encore été essayé.**

### Ton matériel

Une IA à côté du jeu fait travailler et chauffer la carte graphique, le processeur et la mémoire. Surveille les températures. Helm est fourni tel quel : dans les limites permises par la loi, son auteur n'est pas responsable d'une panne, d'un dégât matériel ou d'une perte de données, en particulier si ces configurations ne sont pas respectées.

---

# Requirements

| | Minimum | Recommended | Everything on |
|---|---|---|---|
| **What you get** | Helm and its screens, Iris with the Windows voice | With Iris's real voice | With her voice and free conversations |
| **RAM** | 16 GB | 32 GB | 32 GB |
| **Graphics card** | 4 GB, any brand | **NVIDIA**, 12 GB | **NVIDIA**, 16 GB |
| **Processor** | 4 cores: Intel i7 Haswell, AMD Excavator, or newer | 4 to 8 cores | 4 to 8 cores |
| **SSD, game included** | 155 GB | 160 GB | 170 GB |

- **In between?** Iris's voice works from 8 GB on an NVIDIA card, and conversations from 12 GB. The game may then slow down while she answers.
- **AMD card**: Helm works, Iris keeps the Windows voice. The game recommends 8 GB.
- **Windows 11.** The game accepts Windows 10, but Helm has not been tested on it.
- The graphics card must support **Direct3D 11.1 and Vulkan 1.2**. This comes from the game.
- Helm alone uses about 2 GB of RAM and next to nothing on the graphics card.
- Listening is a separate module: 2 GB on disk. In game, it runs on the processor.
- A touchscreen is better. A mouse is enough.

**Lighter PC?** Install Helm without the natural voice and the local AI. Iris will use the Windows voice instead. The installer checks your graphics card and memory, and warns you.

**To leave room for Iris**, cap Star Citizen at 60 FPS: RÉGLAGES, Star Citizen, "Me montrer".

### Where these numbers come from

- For the game: the [official Roberts Space Industries page](https://support.robertsspaceindustries.com/hc/en-us/articles/360042417374-Star-Citizen-Minimum-System-Requirements). The game is in development, so they may change.
- For Helm: measured on a single PC with an RTX 4090 and 64 GB of RAM. The voice uses 2.1 GB on the graphics card, conversations use 7.5 GB. Everything else is worked out from there: **no other PC has been tested yet.**

### Your hardware

Running an AI next to the game puts load and heat on the graphics card, processor and memory. Keep an eye on temperatures. Helm is provided as is: to the extent permitted by law, its author is not liable for any breakdown, hardware damage or data loss, in particular if these requirements are not met.
