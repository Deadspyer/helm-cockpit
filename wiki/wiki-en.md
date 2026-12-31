@groupe Understanding

# Home

This wiki explains how Helm is built, how it works and why. It's for someone who has to take over the code or add something to it.

Helm is a touch dashboard for Star Citizen. It runs on a second screen, next to the game. It shows the state of the ship, sends commands when you tap a button, and gives a voice to Iris, the on-board assistant.

> [!licence] Reading this wiki gives no right over the code
> Helm's code is protected: see `LICENCE.txt`, at the root. To analyze it, change it or reuse it, you need Deadspyer's agreement and your secret phrase. It's checked with `node licence/phrase.js verifier`.

## Helm in figures

{{chiffres}}

## Where to start

| You want to | Go to |
|---|---|
| Understand the whole in ten minutes | [Architecture](#architecture), then [Link with the game](#lien-avec-le-jeu) |
| Know why it's done this way | [Technical choices](#choix-techniques) |
| Run Helm from the sources | [Developing](#developper) |
| Add a button, a setting or a screen | [Recipes](#recettes) |
| Change a text shown or spoken | [The two languages](#les-deux-langues) |
| Find the right file | [Files](#fichiers), or the search at the top left |
| Know what a change can affect | [Dependencies](#dependances) |

## The four ideas to remember

1. **One tap = one command.** Nothing goes to the game without a gesture or a phrase from the player. All the code is organized around this rule.
2. **Telemetry is only for display.** It changes a screen, an alert or something Iris says. It never triggers an action.
3. **Everything stays on the PC.** Voice, listening, AI and memory run locally.
4. **The game comes first.** When Star Citizen is running, Helm slows down whatever it can.

# Architecture

Helm is an Electron application. It has two halves that never mix: the main process, which has access to Windows, and the page, which has access to nothing but a list of functions.

<div class="arch">
<div class="bx jeu"><b>Star Citizen</b><span>Local telemetry service</span><span>Game.log and actionmaps.xml, read only</span></div>
<div class="lk"><i>gRPC</i><small>127.0.0.1:2942</small></div>
<div class="bx main"><b>Main process</b><code>src/main</code><span>One service per subject: telemetry, keys, voice, stock, Discord…</span><span>SQLite database, secrets, files</span></div>
<div class="lk"><i>IPC</i><small>src/preload.js</small></div>
<div class="bx page"><b>Page</b><code>src/ui</code><span>Screens, hologram, Iris</span><span>No access to Node or to Windows</span></div>
<div class="bx sous"><b>Helper programs</b><span>PowerShell: keys, sensors, screen reading, volumes, head tracking</span><span>Whisper, Ollama, and Python for the voice</span></div>
</div>

## The main process

`src/main/index.js` creates the window, starts the services and connects them to the page. It holds almost no logic: each subject has its own file in `src/main/services`.

- A service is a class that emits events. It knows neither the page nor the other services, except the ones it's given when created.
- `index.js` listens to these events and sends them to the page with `send("canal", données)`.
- The page calls a service through `handle("canal", fonction)`. An error never comes back as an exception: the page gets `{ ok: false, msg }`.

## The bridge

`src/preload.js` exposes `window.helm`. It's the complete list of what the page can ask for. A channel that isn't in it doesn't exist for the page. The list is in [Channels](#canaux).

## The page

| Folder | Role |
|---|---|
| `src/ui/app.js` | The shell: menu, top bar, right-hand column, loading of the screens |
| `src/ui/core` | The shared tools: shared state, gestures, windows, game context, Iris, voice |
| `src/ui/modules` | One file per screen, loaded the first time it's opened |
| `src/ui/data` | Iris's texts, the lists of commands, the mining data |
| `src/ui/styles` | Four style sheets: base, shell, screens, COCKPIT |

There's no framework and no build step. The browser loads the JavaScript modules straight from the folder. That's what makes instant reloading possible during development.

## The helper programs

Some things aren't easily done from Node. Helm then starts a small program, which stays open and answers line by line, in JSON.

| Program | What it does |
|---|---|
| `keys.ps1` | Sends keys like a real keyboard. While a chat line is being typed, holds back the player's keys, then gives them to the game |
| `sys-reader.ps1` | Reads the graphics card and the HWiNFO or Afterburner sensors, and reports a copy made with the game in front |
| `helm-cout.ps1` | Measures what Helm and the programs it opened are using. First reads the hardware models and their speeds. Only during a diagnostic report |
| `ocr.ps1` | Photographs a small area of the screen and reads the text in it, with the tool built into Windows |
| `audio-mixer.ps1` | Sets the Windows volumes, and controls playback |
| `ft-writer.ps1` | Publishes the head position for the game |
| `barre-taches.ps1` | Hides the taskbar on Helm's screen, and gives it back on closing |
| `qwen-serveur.py` | Makes the voice of Iris and the stations |
| Whisper | Turns speech into text, port 11436 (11437 in game) |
| Ollama | Runs the conversation AI, port 11435 |

Keeping these programs open avoids paying for their start at each request.

# Starting and stopping

## At launch

:::flux
A single instance | A second launch shows the window already open
Database and settings | helm.db, then the secrets
Window | On the touchscreen found
Services | Telemetry, keys, sensors, voice…
Page | app.js builds the shell
Later on | Voice, Whisper and AI, a few seconds after
:::

The screen is chosen by `pickDisplay`: the one in the settings, otherwise the secondary touchscreen, otherwise the smallest secondary screen.

**First picture.** The page says when it has drawn (`app:peint`). Nothing after 3 s? Helm shows its window again, three times at most, and writes it in the log (`veilleDessin`). It's there because of the black screen seen once after a reinstall.

**The data, before opening.** `services/ajour.js` looks at whether the packs (radio, Iris's phrases) and the game data have changed, and only fetches what has moved. The start screen waits for the small reads, never for long. As soon as a big piece starts, Helm opens and the rest happens behind. A message says what has changed. With no network, nothing waits.

Heavy elements wait on purpose: 4 s to prepare the voice's fixed announcements, 6 s for Whisper and the AI. So the screen shows up without waiting for them.

## Demo mode

It only exists in the source folder, on the command line: the installed application ignores `--demo` and doesn't contain `mock`.

`--demo` starts a fake game, `mock/mock-server.js`. It speaks the same protocol as the real one: the rest of Helm can't tell the difference. The demo has its own database (`helm.demo.db`), its own settings and a temporary stock. No key is sent.

Going from the demo to the game restarts Helm. The new instance opens hidden, in the same place. The old one only leaves once the new one is showing, so that no gap can be seen.

## On closing

`core/quitter.js` opens the same window from the menu and from SETTINGS. Iris has a word when it opens, and another if the player stays. If they leave, she finishes her sentence, two and a half seconds at most, while the screen fades out.

`stopServices` stops the services one by one, each in its own `try`: a stuck service doesn't keep the others from stopping. The parking brake key is released, even if Helm crashes (see [Known pitfalls](#pieges-connus)). HWiNFO, which Helm opened, is closed by its Windows task “HWiNFO arret”.

# Link with the game

## Receiving

Star Citizen offers a local telemetry service, described by the SDK's `.proto` files. Helm connects to it with the passphrase created in the game's options. It finds it by itself: the game keeps it in the player's profile (`attributes.xml`), and `services/jeu.js` reads it again at each connection, read only. It's never copied, shown or written in the logs. The one typed in Settings is only used if the game doesn't give one. If the game's address is on another PC, the passphrase found here is never sent to it.

:::flux
Game | A continuous stream of telemetry frames
telemetry.js | Connects and reconnects by itself
index.js | 20 sends per second at most
store.js | Keeps the last frame
bus “frame” | Tells the screen being shown, Iris, the alerts
:::

- If the game is closed, Helm tries again after 0.5 s, then more and more slowly, up to 5 s.
- Offline, the screen says why: game not running, game loading, or telemetry turned off in its options. `telemetry.js` compares the program seen by `perf.js` with the setting read in `attributes.xml`.
- The titles shown are in `core/etat-jeu.js`: game closed, the game is loading, telemetry off, connection lost.
- The list of accepted commands is asked for until it arrives, then again at each change of seat. Without the list, no button is blocked: the game itself says no, and that goes in the log.
- **A state the game doesn't send is never taken for a “no”.** A setting that's off arrives with `enabled` at false: that's its state, not a ban.
- Extra frames are skipped. The game's events, on the other hand, are set aside and leave with the next frame: none is lost.
- `diagnose` tests the connection step by step. It finds the right port without ever sending the passphrase: without it, the game's telemetry answers “not authenticated”, and that's how it's recognized.

## Sending

:::flux
Your finger | core/touch.js recognizes the gesture
fire() | core/game.js, the only starting point
preload.js | telemetry.trigger
telemetry.js | TriggerGameAction
Game | Accepts or declines
:::

When the game has an official command for the action, Helm uses it. Otherwise, it sends the keyboard key set by the player, through `services/keys.js`: power, shields, missiles, chat, emotes.

- `fire()` blocks the same action for 250 ms, because the game turns down repeats that are too fast.
- The takeoff request goes through `core/depart.js`: landed, without a full tank or with a damaged hull, the first one is held back. Nothing leaves by itself afterwards, the player has to ask again.
- A risky action needs a press and hold: 0.6 s, or 1.5 s if it's dangerous.
- An action the game doesn't offer stays on screen, but locked.
- Before writing in the chat or the console, Helm brings Star Citizen back to the front. If it can't, nothing is sent: the text would go to another window.
- The console only accepts two known commands, checked by `keys.js`.

## Redoing your keybinds

The MY BINDS tab of KEYBINDS helps you redo your keys after a reset. Helm reads the game's file, it never writes to it.

- On first launch, `services/binds.js` keeps a photo of the active profile in Helm's data folder: that's the starting point. An exported profile can also serve as one.
- `data/binds-ordre.js` holds the order of the sections, their names and the key suggestions. It compares the starting point with the current profile.
- An action is ticked as soon as a key is saved by the game. The player can also tick it by hand, or set it aside with NOT NEEDED.
- When an action has changed section between two versions of the game, it's found by its name.

## What the game doesn't say

| What's missing | What Helm does |
|---|---|
| A rock's radar signature and contents | Reads a small area of the screen (OCR), drawn once by the player. One area at the controls, another in a turret |
| The power split | Has the player copy it, one state in SCM and one in NAV, then follows their taps. Nothing is made up |
| Refinery jobs | Reads the terminal's screen, on request |
| The messages shown by the game | Reads `Game.log`, read only |
| The player's keys | Reads `actionmaps.xml` or an exported profile, read only |
| The gear fitted on the ship | Asks once, then remembers it per ship |
| The rank with the factions | Lets you set it by hand, then adds the points of completed missions, read in `Game.log` (`services/reputations.js`, `core/reputation.js`) |
| The blueprints kept or lost with a game update | Compares the game version (`services/majjeu.js`), warns, and lets you check them or untick everything |
| The blueprints received before Helm | Finds them in the logs the game keeps, and lets you tick them |
| What the player left in each station, and what they carry | Follows their actions in `Game.log` (`services/inventaire.js`). The bottom of the bag isn't in it |

Helm never reads the game's memory and never changes its files.

# Interface

## A screen is a module

Each file in `src/ui/modules` that matches a screen exports the same object:

```js
export default {
  id, title, icon, accent,
  mount(el) {},   // builds the screen, only once
  show(opts) {},  // the screen becomes visible
  hide() {},      // the screen is left
  frame(f) {},    // new telemetry frame, only if it's being shown
};
```

`app.js` holds the list of screens in `SPACES`. It loads a module the first time it's opened. If a module crashes, its error is shown in its place and the rest of Helm goes on.

| Screen | File | Contents |
|---|---|---|
| PC | `modules/pc.js` | Processor, graphics card, memory, temperatures, volumes |
| COCKPIT | `modules/bord.js` | The ship on the left, ten pages on the right |
| LOGISTICS | `modules/logistique.js` | The tabs and the shared search. It opens the screens below |
| … the search | `modules/logistique-prix.js` | Where to buy and where to sell, side by side (`partout`, in `services/prix.js`) |
| … STOCK, REFINERY | `modules/stock.js`, `modules/objets.js` | Resources noted, places, reservations, refinery, and items read in the log |
| … SHOPPING | `modules/courses.js`, `core/courses.js` | The single list, the route, and the phrases “add… to my list” |
| … CRAFTING | `modules/fab.js`, `modules/planif.js`, `core/recette.js` | Recipes and qualities, what they change, planning, missions |
| … REPUTATION | `modules/reputation.js`, `core/reputation.js` | One line per ladder, one segment per rank, and what the next one opens |
| … CARGO | `modules/cargo.js`, `modules/livraison.js`, `core/cargo.js` | The route for hauling missions and the player's own hauls, and the hold in 3D. Not on the tablet |
| HANGAR | `modules/hangar.js` | The ships of the RSI account in 3D, their value, their loaners. Installation module |
| MAP | `modules/carte.js`, `modules/repere.js` | The three systems, their planets and places, day and night, and the player's markers |
| KEYBINDS | `modules/touches.js` | Game keys and Helm shortcuts. Shown in SETTINGS › Star Citizen |
| SETTINGS | `modules/reglages.js` | All the settings, by finger |

Discord, Spotify and the volumes open in a window, over the current screen.

## State and messages

- `core/store.js` holds the shared state: last frame, connection, settings, sensors.
- `core/util.js` holds `bus`, a small message system. One module announces (`bus.emit`), the others listen (`bus.on`). They don't need to know each other.
- `S("voice.volume", 0.7)` reads a setting. `setSetting(chemin, valeur)` writes it.
- `mem` remembers small display choices, like the last tab opened.

## Changing screen by itself

`core/context.js` works out the situation from telemetry: on foot, at the controls, on approach, jumping, in combat… Each situation matches a screen and a view.

Helm only changes screen if you haven't touched it for 20 s. Otherwise, a dot blinks on the suggested tab. A choice made by finger in COCKPIT holds for 30 s.

In flight, COCKPIT has two states, and the gear decides: down, APPROACH; up, FLIGHT. Altitude doesn't count. Shared buttons keep their place from one page to the next.

## Touch

`core/touch.js` provides all the gestures. Don't use `click`.

| Function | Gesture |
|---|---|
| `tap` | Short tap |
| `onTap` | A single listener for a whole list |
| `hold` | Press and hold, with a visible fill |
| `longPress` | Long press |
| `swipe` | Swipe |

A contact shorter than 20 ms is ignored: that's noise from the panel, not a finger.

A press and hold only counts if there's a single contact. A second contact, even noise, cancels it: otherwise, a protected action could go off with the finger lifted.

## Sizes

The reference screen is a 12.3-inch panel at 1920 × 720. The page there is 133 × 50 rem, and one rem is 14.4 px.

- No text under 1.1 rem (16 px).
- No button under 3.2 rem (46 px).
- Game keys are at least 60 px.

## Themes

All the colors are CSS variables, set in `styles/base.css`. `core/theme.js` replaces them according to the ship.

| File | Role |
|---|---|
| `data/themes.js` | One line per theme: background, bright color, edge, pattern, rounding |
| `data/marques.js` | From the ship's name to its brand |
| `core/theme.js` | Applies the theme, and goes back to Helm's own 30 s after you get out |
| `build/themes.mjs` | Checks that each theme stays readable |

The green, yellow and red of alerts never change. Settings › General: `display.themeShip` follows the ship, `display.theme` is the player's choice.

## The hologram

`modules/hologram.js` shows the ship with three.js. The model comes from FleetYards, downloaded when the ship changes then kept on the PC. Matching the game's name with the FleetYards page is done by `match`, in `services/fleetyards.js`.

Nothing is loaded as long as COCKPIT hasn't been opened. Two minutes after you leave it, the models are freed (`vide`), and the graphics card's memory goes back to the game. When you return, the ship you're flying is loaded again from the PC.

In atmosphere, the ship tilts like the stick. `core/manche.js` reads the stick's position without sending anything.

Loading a model and lighting it are in `modules/modele3d.js`, shared with the HANGAR screen.

## My hangar

- **The file.** `services/hangar.js` reads `shiplist.json`, exported by the player with the Star Citizen Hangar XPLORer extension. Helm never connects to the RSI website and uses neither account nor session. Only the name, brand, insurance, date and price are kept, in `hangar/hangar.json`.
- **The extension** is recognized by its folder in the browser. Nothing is opened in it.
- **The ship pages** (price, loaners, sizes, pictures) come from FleetYards, through `matchNom` in `services/fleetyards.js`.
- **The colors.** FleetYards models have none. `peinture`, in `modules/modele3d.js`, projects onto the hull its views from above, from the side and from the front (`helm://vues/<fiche>.dessus.webp`, `.cote`, `.face`), kept on the PC. The right side mirrors the left. The underside and the back take the neighboring shade. Without these views, or offline the first time, the ship stays metal. COCKPIT uses it too.
- **The 3D** is in `modules/hangar3d.js`. A picture is only worked out if something moves. Beyond 170 MB of models, ships stay as silhouettes. Two minutes after leaving the screen, the graphics card's memory is given back.
- **Ships bought in game** are in `hangar/enjeu.json`, apart from the website's file. The log records shop purchases, but no ship purchase was found in 74 logs from 4.5 to 5.0. So Helm asks the player when they fly a ship it doesn't know.
- **Sessions** are followed by `core/session.js`, stored in Helm's database and shown by `modules/session.js`.
- **Iris's answers** are in `core/flotte.js`.

## A ship's loadout

- **The slots and the parts** come from FleetYards, through `services/equipement.js`, read again once a week at most. A part reserved for one ship is only offered on that ship.
- **FleetYards limits**: 5,000 API requests per hour, and 20,000 images and files counted apart. After a 429 error, `va`, in `services/fleetyards.js`, sends nothing more before the time given by `Retry-After`, or by `X-RateLimit-Reset`. What is kept on the PC still shows.
- **What the player notes** (fitted or planned) is in `core/equip.js`. The game doesn't give this information, and Helm sends nothing to the game.
- **The stats**: `chiffres(slug)`, in `services/equipement.js`, reads the ship page (hull, speeds, armor, fixed parts) and the figures of its stock parts. `core/stats.js` adds them up for the ship as stock, fitted and planned. A weapon with no damage on its page is left out. Extra shields don't count: the active number comes from `services/energie.js`, otherwise two. EM and IR are a sum by part, multiplied by the armor: a rough guide.
- **Mining** is shared with COCKPIT › MINING: same memory (`minage.fits`), same calculation (`core/fracture-calc.js`).
- **The calculation**: in one laser, the modules add up then multiply the head. From one laser to the next, powers add up and bonuses multiply, then comes the gadget.
- **The advice** is in `core/minage-auto.js`. `defauts` compares a head with a neutral laser (and its fracturing with the ship's strongest head), `conseil` picks the passive module that best makes up for the worst weakness, `pourquoi` writes the reason.
- **The automatic calculation** (`calcule`) scores each loadout against a goal (`BUTS`), and keeps the best. A window narrower than normal is penalized. The result was compared with every possible loadout of a MOLE: it's the same.
- **Two lasers**: fracturing breaks the rock, extraction sucks up the pieces. FLTR, Vaux, XTR and Forel only act on extraction.
- **The prices** are UEX's, through `exacts` in `services/prix.js`.

## The map

Three views, one inside the other: the system, a planet and its moons, a body up close. On the right, the game's places or the player's markers.

| File | Role |
|---|---|
| `services/carte.js` | The wiki's places, sorted by system, and each one on the ground in latitude and longitude |
| `services/lieux-services.js` | What each place offers, one letter per service, from UEX and the Star Citizen wiki. Read again once a week, or when the game changes version. `main/donnees/services.json` is used without a network |
| `core/carte-services.js` | The MAP filters: their names, the ones selected, and whether a place passes. Nothing is kept from one time to the next |
| `services/carte-images.js` | The surface of the planets, taken from the installed game |
| `main/donnees/carte.json`, `lieux.json` | The measurements of the bodies (radius, rotation, rings), and the places shipped with Helm |
| `main/donnees/soutes.json` | Where the cargo doors are, ship by ship (`partout`: a flatbed, arms outside), and the biggest box when the ship page is wrong. The same file, more recent, placed in `%APPDATA%\helm-panel\donnees`, replaces it |
| `core/carte-calcul.js` | Day and night, distance and heading, the line you copy, the `/showlocation` line. No drawing |
| `core/regle-vaisseau.js` | Each model's settings (power, screens, COCKPIT page), in `hangar.depart`. Follows the ship being flown and its name |
| `services/energie.js` | A model's power columns and screens, from `api.star-citizen.wiki` and the loadout, or from FleetYards when the wiki isn't answering, then without the screens. Kept on disk |
| `core/protocole.js` | The banner: systems at power-up, power, cockpit screens, check before leaving. One tap, one command, or a series of steps. After a FLIGHT READY from the player, `pasChat()` hides the game chat (`enchaine.chat`, key `social.showKey`), once per connection. All chained steps have been off by default since 0.6.26.1; a Helm that was already installed keeps doing what it did (`enchaine.repris`) |
| `core/suite.js` | Chaining steps on an order from the player, which can be stopped, one series at a time. Setting `enchaine`, off by default. No game data starts a series |
| `core/radada.js` | RADADA: the flight assists to turn off, and the ones to turn back on |
| `core/atterrissage.js` | Landing request: gear, slow speed off, then the offer to slow down near the ground |
| `core/camera.js` | The game's nine camera positions and the default view: F4 held and a numpad key, or the player's keys (`camera.v1` to `v9`, `g1` to `g9`). By finger and by voice |
| `modules/fiche-vaisseau.js` | The HANGAR › Ship settings window |
| `modules/energie-colonnes.js` | Its COLUMNS window: heights, order, default state in SCM and NAV |
| `core/carte-schema.js`, `carte-planete.js`, `carte-globe.js`, `ruban.js` | The drawings |

- **The pictures of the planets** come from `Data.p4k`, on the player's PC, read only. Only unencrypted files are opened: if they became encrypted, Helm would go back to its invented ground. The work is done once per game version, in a separate process, at low priority. The result stays in `carte`. These pictures never go into the installer, the help or online.
- **Day and night** are worked out from the measured rotation of each body, since a known date. The game doesn't give them. To be checked in game at each big update.
- **The player's position** is only known through the place telemetry gives. Between two places, the map says it doesn't know, and makes nothing up.
- **Markers** are in the table `map_markers`. They're copied as one line of text, readable by a human, that PASTE can read back.
- **Stations**: `K.station` leaves out relays, laser platforms and security posts. Their name takes the first free spot around their drawing. Up close, names go in this order: the chosen place, the one where the player is, their markers, the cities, the stations, the rest.
- **The drawing** runs at thirty frames per second under the finger, fifteen at rest, eight when the game is running, and zero when another screen is showing.

## The cargo route

| File | Role |
|---|---|
| `services/fret.js` | Hauling missions, read in the game log. Kept in `journal/fret.json`, 48 hours |
| `services/soute.js` | The grids of each ship and its modules, with their place, from FleetYards, in 1.25 m squares. Failing that, `api.star-citizen.wiki`, without their place. Kept on disk |
| `core/soute-plan.js` | The plan of a hold: the grids that touch, the name of each hold, the side it's reached from. No drawing, it can be tested alone |
| `core/soute-calcul.js` | The order of the stops and the place of the boxes. No drawing, no access to Helm: it can be tested alone |
| `core/cargo.js` | The current route, what the player filled in, and what Iris understands and answers |
| `core/iris-cargo.js` | Preparing the route by voice: the ship, the module, the door, a delivery |
| `core/iris-soutes.js` | Which part of the hold the player wants to keep empty: the phrase, then the hold by its name or its place |
| `core/iris-carte.js` | The MAP screen by voice: showing a place, giving the heading, dropping a marker |
| `core/position.js` | The position read through `/showlocation`, the marker being followed, the measured rotation of Nyx I and Fuego, and the current quantum jump |
| `modules/soute-choix.js` | The module, the door and the holds to leave empty, in CARGO and in HANGAR |
| `core/entendu.js` | A game name (place, ship, goods) in what Iris heard, and numbers in words. As a last resort, `nomProche` compares the sounds: “des mars” gives Daymar |
| `modules/cargo.js` | The screen |
| `modules/soute-dessin.js` | The drawing of the hold (SVG, only redrawn when something changes) |
| `modules/livraison.js` | The windows: a haul without a mission (one line per destination), and the box count, size by size |

- **What the log gives**: the contract's title and, one time in two, “Deliver 0/47 SCU of Waste to…”. Never the pick-up, nor the size of the boxes. Read again over 82 logs on 12/28/2026: 41 contracts, 25 with no delivery announced. Telemetry fills in the rest, for the contract being followed, when the objective shown allows it.
- **The order**: every possible route, picking up before delivering and without going over the hold, from the shortest to the longest. Distances: UEX's, in `services/prix.js`.
- **The hold**: FleetYards gives the center, size and orientation of each grid, in meters. Negative x: the ship's left; negative z: the front. Checked on 109 holds on 12/28/2026: the sum of the grids always matches the SCU announced. Its `size` is sometimes wrong about height, `dimensions` isn't.
- **The names**: two grids less than 0.75 m apart make a single hold. The name keeps just what it takes to tell them apart.
- **The place**: a box is in the way of another if it's on top of it, or between it and the side it's reached from, at the same height. The calculation tries arrangements until none has to be moved, 0.6 s at most per box size, in slices of 12 ms.
- **On the way**, what is on board keeps its place: only the rest is worked out again.
- **A notification on two lines**: that's how the game writes completed objectives. `gamelog.js` puts them back together. Group messages, written the same way, stay cut on purpose: they carry players' names.

## On a tablet

The same page opens in a tablet's browser. A single interface to maintain: nothing is written twice.

- **The server** is `services/tablette.js`, with Node's `http` and nothing else. It's off by default (`tablette.on`).
- **The bridge.** The server sends `web/pont.js`, which contains the text of `preload.js` as it is. So `window.helm` has the same shape as on the PC. A request goes out as a POST, events arrive through an open line (Server-Sent Events).
- **The closed list.** `APPELS` says what a tablet can ask for. Everything else answers “Do this on the PC”. So a new service isn't open until you add it there.
- **Commands** carry their time. More than 1.5 seconds late, they're dropped. A key is only sent if it's set in Helm.
- **A single starting point.** The PC is the only one talking to the game. `doublon()` (`index.js`) drops the same command coming from another screen within 0.7 seconds; two taps on the same screen go through. Each request carries a number: delivered twice by the network, the second one gets the answer to the first.
- **Memory.** `PARTAGE` lists the shared keys (blueprints, loadouts, reputations, timers). The rest is kept by each device.
- **In the page**, `WEB` (`core/util.js`) is true on a tablet. `app.js` then starts neither the voice, nor listening, nor head tracking.
- **The layout** is in `styles/web.css`: the menu at the bottom, the right-hand column as a drawer. `core/web.js` holds the SCREEN window and the connection-lost veil.
- **The QR code** is drawn by `core/qr.js`, written for Helm.
- **The type of device** comes from the browser: `systeme()` reads the brand, the version and the browser's name. An iPad introduces itself as a Mac: only the touchscreen tells them apart. Chrome on Android always says “Android 10”: so Helm doesn't show it.
- **A phone** gets another page: `ui/tel.js`, `modules/tel-pages.js` and `styles/tel.css`. One page at a time, like an MFD. `services/tablette.js` chooses, according to the browser.
- **The orientation** leaves with each delay measurement, and as soon as the device turns. The drawings are in `core/appareils.js`, made for Helm.
- **A browser that's too old** is turned away before sending the code, which therefore stays valid. The limit is Chrome 94: `three.js` can't be read before that. Android 5 goes up to Chrome 95, Android 4 stops at 81.
- **Without WebGL 2**, `moteur()` (`modules/modele3d.js`) returns an empty engine: COCKPIT and HANGAR work, without the 3D.

## Over the game

A second window, small and transparent, shows the messages on the game's screen (`hud.on`, off by default).

- **The window** is `services/hud.js`. It's created at the first message, visible only during a message, and closed after 30 minutes with nothing. Hidden, it draws nothing.
- **It doesn't get in the way.** `setIgnoreMouseEvents` lets the mouse through, `focusable: false` and `showInactive` leave the keyboard to the game.
- **It stays outside.** It's a Windows window placed on top. It doesn't hook into the game, reads nothing from it and sends no key. In exclusive full screen, it can't be seen.
- **Absent from captures.** `setContentProtection` keeps the mining scan reading from landing on a Helm message. So it's also missing from a screen share. Only exception: `expose(true)`, while clips are filming the screen.
- **Its page** is `ui/hud.html`, with its own bridge, `preload-hud.js`: it receives messages and says when it's empty, nothing else.
- **The approach on the HUD** has its own window: `services/hudvol.js` and `ui/hud-approche.html`. `core/approche.js` does the calculation, the same as the APPROACH page and the phone. It hides as soon as the data stops, after 1.5 s. The heading to a marker also has its own, `ui/hud-cap.html`, held by the same service.
- **On Helm's side**, `core/hud.js` chooses what is sent. Notifications that came from the game carry `duJeu` and aren't repeated.
- **To try it** without touching the screens: `HELM_HUD_ECRAN="x,y,largeur,hauteur"`, in demo.

## Video clips

Helm films the game's window, or its screen, with no extra library (`clips.on`, off by default).

- **The picture**: `desktopCapturer` gives the window, recognized by the exact title of `StarCitizen.exe`. `core/clips.js` opens the stream, `core/clips.worker.js` has it encoded by the graphics card (`VideoEncoder`, H.264, HEVC or AV1). It's a Windows capture: nothing goes into the game.
- **The sounds**: the game through `services/appaudio.js`, taken per process; Iris, the stations and the radio at their source (`setPrise` in `core/voice.js`, `noeudRadio`); the player's voice only when the phrase was for Iris (`setSienne` in `core/ear.js`). Discord and Spotify have no way in.
- **Twelve seconds of waiting**: the worker keeps all that time before writing, so that a phrase recognized afterwards finds its place. Keeping a clip or stopping sends out what is waiting. So a PC that loses power loses those twelve seconds, not the rest.
- **Looking back**: `services/clips.js` writes pieces of about ten seconds in the temporary folder, and deletes the oldest. Keeping a clip copies them behind an index, without encoding anything again.
- **Live recording**: a fragmented MP4 (`services/mp4.js`), readable even if cut short. At the end, the complete index is added, and the file becomes an ordinary MP4.
- **Picture and sound**: everything carries the PC's time. The two measured delays are `IMAGE` (worker) and `RETARD` (`core/clips.js`). The gap stays under 40 ms in demo.
- **To try it** without the game, in demo: `HELM_CLIPS_FENETRE` (title of a fake window), `HELM_CLIPS_SON` (name of its program) and `HELM_CLIPS_VIDEOS` (folder). Without them, the demo never films the real game.

@groupe Iris

# Iris

Iris is an assistant with a name, a temper, hidden gauges and a memory. Her engine is `core/assistant.js`. Her texts are in `src/ui/data`.

## Her files

| File | Role |
|---|---|
| `core/assistant.js` | Memory, questions, voice commands, choice of her phrases, station radio |
| `core/iris-reactions.js` | What makes her react in game: reading telemetry, situations and delays |
| `core/iris-jauges.js` | Her five hidden gauges |
| `core/missions.js` | The contract being followed: its kind, what is read aloud, the time left |
| `core/minuteur.js` | Timers: countdowns, window, MINING button, phrases recognized |
| `core/depart.js` | The check of fuel and hull before a takeoff request |
| `core/bandeau.js` | Her alerts, written at the top of the screen when she can't speak |
| `core/ear.js` | Listens to the microphone and cuts out the phrases. `mesureForce` and `regleForce`: how strong the player's voice is, and the level below which nothing is listened to (`assistant.proche`) |
| `core/voice.js` | Makes Iris, the stations and the system speak |
| `core/mes-phrases.js` | The phrases added by the player |
| `core/externe.js`, `core/iris-vocal.js` | Iris in the Discord channel |
| `core/consigne.js` | The instructions given to the AI, within the space available |
| `data/anecdotes.js` | What she says about a place, on arrival or in quantum. One fact per line, told in the three tempers |
| `core/histoire.js`, `core/histoire-tri.js`, `modules/histoire.js` | The player's character: what she knows about it, the sorting of its phrases, and the window. The phrases are in `data/lore-phrases.js` and `data/lore-lieux.js` |
| `core/iris-ordres.js` | From your phrase to a single command, or to nothing |
| `core/iris-oreille.js` | Recognizes misheard game words (“cantum”, “saute”), and says when a short command isn't understood |
| `core/iris-muet.js` | “Hush”: she still obeys and answers in writing. “Speak” brings her back |
| `core/iris-passe.js` | The player's questions about their own past, answered without the AI |
| `core/iris-nom.js` | Questions about her (her acronym, her papers, the wanted notice), answered without the AI, which would confess |
| `core/iris-stations.js` | The exchanges kept for each station, ship and direction |
| `core/rappels.js` | “Before you go”: the little list repeated when the game closes |
| `build/passe.mjs` | Nearly 500 tests: your past, her voice, listening |
| `build/recette.mjs` | Thirty tests: CRAFTING's sums, the qualities offered, and the ranks when the wiki comes back |
| `data/ordres.js` | The list of actions possible by voice |
| `build/ordres.mjs` | More than 11,000 tests: what must go out, and what must not. With `--en`, the commands in English (`build/ordres-en.mjs`) |
| `core/iris-anglais.js` | An English phrase becomes the French phrase the engine knows |
| `data/iris-phrases.js` | Her lines for each situation |
| `data/iris-clins.js` | Her nods to films, series and sketches |
| `data/iris-saisons.js` | What she says depending on the time of year: holidays, seasons, August, back to school |
| `data/persona.js` | Her neutral lines, for her three tempers |
| `data/iris-tons.js` | Her lines according to her gauges, at quiet times and per situation |
| `data/iris-vaisseaux.js` | Her lines according to the ship and its manufacturer, when the player sits down |
| `data/iris-acks.js` | Her answers when a command has gone out |
| `data/iris-chaines.js`, `data/yesno*.js` | Her questions and her reactions to the answers |
| `data/iris-histoire.js` | Her story |
| `data/lore.js` | The game's calendar and the birthplaces, taken from the Star Citizen wiki |
| `data/atc.js` | The control towers' lines |

## How she reacts

:::flux
Telemetry | Read 4 times per second
scan() | Compares with the previous frame
event() | Checks whether she can speak
selonTon() | Chooses her tone according to her gauges
freshPick() | Takes a phrase not said for a long time
say() | Bubble, face and voice
:::

The table `EV` describes each situation: how long before it can repeat (`cd`), whether it's urgent (`urgent`) and its chance of being said (`chance`).

A reaction that isn't urgent waits if:

- she's been asked to be quiet;
- she spoke less than 8 s ago;
- the player is speaking, or spoke less than 20 s ago;
- they're on approach or in combat.

An urgent alert always goes through, and uses a phrase already written so it can leave without waiting.

**Red alert.** Only one per fight: hit or targeted by a missile with no shields, or hull under 25%. It replaces the ordinary phrase of the moment. After a minute without a shot, Iris announces the end of the alert.

**Without Iris.** Turned off, muted or without a voice, `event()` sends the situation to `core/bandeau.js`, which writes it at the top of the screen. Only the ones in its table go there: what a light already shows isn't repeated. PC alerts (`pcAlerts` in `app.js`) go through the system voice, not through Iris: they always have their banner.

## Her hidden gauges

Five gauges from 0 to 100, kept from one session to the next. They move by themselves and aren't shown anywhere: not in the card, the settings or the simulator.

| Gauge | What fills it | What empties it |
|---|---|---|
| Sulking | More than 20 min of play without talking to her, an unanswered question, HUSH | Talking to her, answering her |
| Anger | A full sulk, a nasty answer, two HUSHes in one evening | “Sorry”, time |
| Pettiness | A flirting emote, talking to others for a long time, a new ship | Each dig |
| Mischief | Quiet times and a good mood | Each joke |
| Tenderness | Talking to her, a kind answer, a nice landing, a meal, a return | Time |

- The fullest gauge has the best chance of setting the tone. Two full gauges give a mix, like jealousy.
- If none stands out, she says a neutral phrase from `persona.js`.
- In combat, on approach and in menus, nothing moves.
- Only one big fit of anger per evening. When hurt, the elegant one gets sharp. The military one doesn't sulk.
- She always carries out orders, and alerts never change.

`iris-jauges.js` doesn't depend on the interface: time and chance are given to it, so a whole evening can be tested at high speed. In demo, the console reaches it through `HelmApp.iris.essaiJauges`.

## Her trust

At first, Iris is wary: she answers requests and nothing more, with the short lines of `data/iris-sobre.js`. `core/confiance.js` counts the hours of play spent with her and the choices made in her little game. Her gauges only wake up later, and the words of love in `data/iris-amour.js` have to be earned.

- The player is told in SETTINGS › Iris: it's a game, it changes how Iris behaves, and it's counted in hours of play. The figures aren't given anywhere, not here either.
- The letter (`core/lettre.js`) is stored scrambled. The player's answer is the key (`core/serrure.js`): Helm recognizes the right one without holding it in plain text, and the rest of the story only opens with the last word.
- Nothing changes for orders or for alerts.
- START FROM SCRATCH erases the trust and the choices, never her flight memories.

In demo, the simulator makes hours and evenings go by. The demo has its own database: the trial never touches the real Iris.

## The player's birthday

On the day, if the player is in a Discord voice channel, `core/anniversaire.js` waits for a calm moment and an open microphone, then opens EXTERNAL. Iris announces it, sings for less than a minute, and Discord goes back to how it was.

- It's the only thing “stop” doesn't cut. The ship's alerts still go through.
- Once a year, and never if the setting is off, under the date of birth.
- Lyrics and music belong to Helm.

## Her two memories

| Memory | How long | Contents |
|---|---|---|
| Recent | 4 days | Conversations, flights, important commands, connections |
| Permanent | Forever | Crashes, deaths, arguments, making up, answers to her questions, flight logs |

They're in separate tables. The permanent one lets her tease you (“crash number 3”) and bring up old stories.

## The player's character

The player tells their character's story in SETTINGS › Iris. It's used in three ways:

- **When you talk to her**, a summary goes into her instructions (`pourIA`).
- **At quiet times**, she says a phrase prepared when you confirmed (`ecrire`). From 45 to 105 depending on what is filled in, in a few seconds.
- **On arrival in the city where the character was born**, she says one about it, once a day. Seven cities in the game have some.

These phrases are a surprise: no screen, no log, no export shows them. Nobody proofreads them on the player's PC, so **the local AI writes none of them**:

1. About 800 phrases are written by hand, in the three tempers: place, status, army, tastes, age, jobs.
2. In the free story, the AI only picks out details (`releves`): a first name, an object, a habit, a dream.
3. Each detail is checked word for word in the story (`detailsLus`). What isn't there is thrown away.
4. The detail kept goes into a mold written by hand (`parDetail`). A painful story (`grave`) only gets sober phrases.

5. The voice of each phrase is made right after (`nv:fabrique`) and kept in cache: from then on, everything works with the local AI off. Confirmed in game, the story can wait until the game closes (`attend` in `histoire.json`). The game starts halfway through: the work stops and picks up later.

If the AI doesn't answer, the answers in the form count all the same. Only the story waits. `build/histoire.mjs` checks everything: length, form of address, answers with no phrase, made-up details.

- Everything is in `histoire.json`. This file goes neither into the settings, nor into an exported profile, nor onto a tablet.
- A phrase is written for one form of address and one temper. If either changes, they go quiet until the next time you confirm.
- In front of teammates (EXTERNAL on), nothing of it comes out without `assistant.histoireDiscord`.
- “Iris, don't say that again” removes her last phrase, from this list or another (`iris.bannies`).

## Voice commands

Everything is in `core/iris-ordres.js`. A single table, `ROUTES`, has two uses: listening, and the “try a phrase” box in My phrases. The first route that recognizes the phrase wins.

Before searching, the function `garde` removes what isn't a command: “don't lower the gear”, “I'm lowering the gear”, “how do you switch to scan mode”, “when we get there, close the doors”. When in doubt, nothing goes out.

- **Her name is required.** A phrase said without it is forgotten: `entendu()`, in `core/assistant.js`, does the sorting. Saying just her name opens the mic for the next phrase. Tapping her eye cuts her voice or brings it back.
- **Right after her answer** (`assistant.followSec`, eight seconds), the conversation goes on without saying her name again. No command can come out of it: not through the table, not through the AI. A command said without her name is forgotten there too.
- **Her own question** (bubble, “Which one?”, “What are we looking for?”) waits for an answer, without her name.
- **“Stop”** is enough by itself when she's speaking, thinking or when a radio episode is playing: going quiet carries no risk.
- **What comes from Discord** never triggers anything. She can only answer. One exception, inside Helm only: a teammate can have the music sent to the channel cut.
- **The player's phrases** (Settings › My phrases) come before the known wordings. One phrase leads to a single action, taken from `data/ordres.js`.
- **“Obey only my voice”**, if it's on: another voice is forgotten. When in doubt, she does nothing and says so.

If no wording matches, the local AI can choose a single command from a closed list (`pourIA`), or none. Ejecting and self-destruct aren't in it. If the guard removed a command, the list is empty: the AI can't guess it instead.

By voice, the music goes through Windows, never through the Spotify account: its terms forbid it since 7 January 2027. `lecteur()`, in `services/mixer.js`, asks Windows what the player is doing, then sends pause, play, next or previous. “Pause” and “play” therefore never do the opposite. No title is read. If Windows knows no player, its media key takes over. A playlist only starts with a tap.

Without the local AI, a phrase that isn't a command goes through `sansIA()`. A question gets a phrase from `LISTEN.sansReponse` (“I can't answer that question”). A remark gets “You're not wrong” or a phrase from `LISTEN.parle`. `LISTEN.noBrain`, which suggests installing the AI, only comes out if the player didn't turn it off themselves.

Commands marked `exact` in `data/ordres.js` (opening the microphone again, going live) are never offered to the AI.

“Stop”, HUSH and “be quiet” also cancel a command the AI is still looking for. To add a wording, write it in `iris-ordres.js`, add phrases in `build/ordres.mjs`, then run `node build/ordres.mjs`.

## The stations

When a request goes to a station, Iris plays the radio exchange. The station always has the same voice, the same first name and the same face. The tone depends on the system: bureaucratic in the UEE, rough in Pyro, independent in Nyx. It's for atmosphere: the real request has already gone to the game.

# Voice, listening and AI

Three engines, all on the PC, all optional. Without them, Helm uses the Windows voice and the written lines. Only the conversation can run elsewhere, if the player chooses so.

| | Voice | Listening | Conversation |
|---|---|---|---|
| Engine | Qwen3-TTS 0.6B | Whisper (whisper.cpp) | Mistral NeMo, with Ollama |
| File | `services/qwenvoice.js` | `services/stt.js` | `services/localai.js`, `services/brain.js` |
| Runs on | Graphics card | Graphics card, processor in game | Graphics card |
| Folder | `voix-ia` | `stt` | `ia` |

## The voice

With the original engine, making a phrase took twice as long as the phrase itself, and up to 20 seconds in game: the model sent thousands of small calculations to the graphics card, and the game slipped in between each one. `src/main/voix/vite.py` records these calculations once (one CUDA graph per size), then replays them in a single send. The result is the same, in about 0.5 s, and 1 to 2 s when the card is full. If this fast engine fails, the original takes over by itself. To compare: `HELM_VOIX_ORIGINE=1`.

What's left of the wait is reduced in four ways:

1. **Recorded lines.** 11,000 phrases are already made, in a pack to download (see below).
2. **Preparing ahead.** The other written phrases are made when the PC is free, then kept in cache.
3. **Grouping.** Several phrases made together take barely longer than a single one.
4. **Splitting.** A line is cut into sentences, each kept separately. So “Of course.” is used in dozens of answers.

Each request has a priority: 0 right now, 1 soon, 2 when the PC is free. Priority 2 waits for the game to be closed and the graphics card to be available.

The thirteen voices are invented, created from descriptions in words. None copies a real person. `services/pronounce.js` corrects the pronunciation of the game's English names before synthesis. The same voices speak English with a French accent: that's on purpose.

### Recorded lines

Everything Iris, the stations and the system voice say without needing a name, a place of yours or a free number: 11,000 phrases, 74 MB, for the three tempers, both genders and the three ways of calling the player.

- **The file.** `phrases/phrases.zip`, uncompressed. `services/phrases.js` reads its table at start-up, then each phrase at its place in the file: nothing is unpacked.
- **A phrase's name** is the one `qwenvoice.js` gives it in its cache, worked out from the voice and the text. A phrase corrected since then is no longer found in the pack: it's made as before, without breaking anything.
- **The order.** The pack, then the cache, then the graphics card. The voice engine doesn't need to be installed to read the pack.
- **The download** goes through `services/paquet.js`, shared with the radio: same GitHub repository, `version-phrases.json` then `Phrases_Iris.zip` (in English, `version-phrases-en.json` and `Phrases_Iris_EN.zip`), size and hash checked, the old pack kept if it fails.
- **How it's made.** Outside the application, in `outils/voix-iris`: `phrases.mjs` collects the phrases in a Helm demo, `fabrique.mjs` says them and listens to them again, `pack.mjs` makes the pack. To be done again when many phrases have changed, or when a voice is redone.

Phrases drawn from the player's character, their name and their birthday are never in it.

**Two words for one thing.** A word left in English on screen can also be said in French: “decoy” or “leurre”, “blueprints” or “plans”. `core/iris-ordres.js` takes both, `core/iris-oreille.js` catches what recognition writes wrong, and `build/ordres.mjs` tries both.

## Listening

`core/ear.js` spots the voice by its volume, and with RNNoise (`core/bruit.js`, `vendor/rnnoise`), which says whether it's a voice or a noise; it keeps a little sound from before the start of the phrase, and cuts after about half a second of silence. Whisper transcribes, with a small vocabulary whispered to it (`whisperPrompt`). `aplatit()` corrects its usual mix-ups: “music”, “discorde”, “Iris remet”. The sound isn't kept. A phrase that doesn't concern Iris is forgotten at once.

In game, Whisper moves to the processor with a smaller model. With the graphics card filled up by the game, a phrase took more than 20 seconds. On the processor, less than a second for a short phrase.

## Recognizing your voice

`services/mavoix.js` compares each phrase with the player's voiceprint, while Whisper transcribes it. The model (WeSpeaker ResNet34-LM, 25 MB) runs in the Python of Iris's voice. The voiceprint comes from one minute of reading. It's encrypted by Windows, never exported.

## In Discord

`core/externe.js` mixes the microphone, Iris, the radio and the music, then sends it all into a virtual audio cable that Discord uses as a microphone. The mix (`melange.worklet.js`) lowers everything else when the player speaks.

- The list of sources is closed. `services/appaudio.js` takes a program's sound by its name, never “the PC's sound”.
- `services/discord.js` changes Discord's microphone and sound processing, then puts the earlier settings back.
- `core/oreille-discord.js` listens to Discord, and notes who was speaking. If two people speak at once, nobody is named.
- Everything is off when Helm starts.

## Music that goes down

When Helm speaks and in combat, `core/doucement.js` asks `services/mixer.js` to lower Spotify in the Windows mixer, then to give it back its exact volume. The Spotify account isn't touched.

- Changed by hand in the meantime, the volume stays where the player put it.
- Helm closed or crashed: the mixer script sees its input close, and gives the volume back before stopping. It's started through `cmd` so as not to be killed along with Helm.
- PC switched off at the wrong moment: `musique-baissee.json` keeps the earlier volume, put back at the next start.

## Conversation

The AI is only used when you talk to Iris outside the known commands. It receives her temper, her state in a few words, her memories and the situation. It only produces text: it has access to no key.

Space is limited: 6,000 characters at most for the instructions (`SYSTEME_MAX`, in `brain.js`). `core/consigne.js` puts the rules first, then shares the rest between the player's story and the memories, the most recent first. `build/histoire.mjs` checks that the rules stay whole when everything overflows.

The model leaves memory 90 seconds after use.

“Iris, stop” also cuts the answer the AI is writing, then takes the model off the graphics card (`Brain.couper`). The light goes out. While Iris is speaking or thinking, listening only lets through “stop” and a clear command said with her name: she breaks off and does it.

### The AI of another machine, or online

`assistant.iaOu` says where it runs: `pc`, `machine` or `ligne`. Everywhere, it keeps the same two roles: understanding a misheard command, within the closed list, and answering when no written line fits. The voice is still Iris's, made on this PC.

| Choice | File | What leaves the PC |
|---|---|---|
| This PC | `services/brain.js` | Nothing |
| Other machine | `services/ia-reseau.js`, then `services/brain.js` | The sentence, and the character's story. A local network address only: Ollama, or a server compatible with OpenAI, such as LM Studio |
| Online | `services/ia-ligne.js`, `core/iris-ligne.js` | The sentence, Iris's temper and her story |

- **Telemetry stays here.** Position, ship and flight state go neither over the network nor online. Online, the handle, the character's past and what Discord says don't go either.
- **Nothing before the warning** (`modules/ia-ailleurs.js`): it costs money, the words go online, it's at the player's own risk. Its number is `VERSION`: if it changes, it's shown again.
- **The daily limit is held in the main process** (`PALIERS`). The page can't go beyond it. Ten requests a minute at most, and 6,000 characters per request.
- **ChatGPT and OpenRouter**: their official sign-in, in the browser, coming back to this PC. **Mistral and Claude**: a key. **Gemini** isn't there, Google doesn't allow its subscription to be used in another app.
- **OpenRouter**: `PRIX_MAX` caps the model's price. When paid, `data_collection: "deny"` rules out those who keep the sentences. When free, it doesn't: the warning says so.
- **A failure** makes a pause, mentioned only once. Iris then goes back to her written lines, or to this PC's AI if it's on.

To try without an account: `HELM_LIGNE_ESSAI=http://127.0.0.1:<port>`, in demo mode, sends everything to a fake service.

## Fréquence Orbite, the radio

Between two Spotify songs, Helm pauses the music, plays an episode, then starts it again. It's only sound: nothing goes to the game or into Discord.

- **The pack.** The episodes aren't in the installer. `services/radio.js` downloads them (`services/paquet.js`) from the author's public GitHub repository `helm-packs`: `version.json`, then `Frequence_Orbite.zip` (in English, `version-en.json` and `Frequence_Orbite_EN.zip`). The size and the hash are checked, and a damaged pack leaves the old one in place. The installer takes it if the radio is ticked. After that, Helm checks at each start whether it has changed.
- **Playing.** `core/radio.js` picks an episode never heard, and never the same kind twice in a row. A slot comes back after two or three songs, drawn at random (setting `radio.rythme`), and one time in three or four it's only a short line. Before the episode, it always puts an announcement spoken over the jingle, and now and then the radio's signature. Never music without a voice: neither in front, nor at the end, where the background fades in one second. Fernand and Gaspard's “little story” (kind `histoire`) always has one of its own announcements, since it's the one interrupting the music, and no transition in front. In each pile, every phrase goes by before one comes back (`aTour`). A transition (“After that long musical interlude…”) sometimes slips in before or after. No episode starts in combat, on approach, or in the 45 seconds after a missile, shields at zero or a critical hull. One already playing goes down, under the voice of Iris or a station as in combat, then comes back up when it's quiet. It only waits when the player is chatting with Iris.
- **Your game.** `iris-reactions.js` reports an arrival, a jump, a fight that's over, a death, a bad landing or a CrimeStat (`I.vecu`), even with Iris off. `core/radio.js` (`sujet`) then looks for an episode in the pack's `parties` list, and plays it at the end of the current song. Two per hour at most, the most striking first. An arrival waits until the ship has landed, or the player is on foot: Helm doesn't hear the game's tower and mustn't talk over it. It's only told if the player is still there.
- **Iris.** She doesn't hear the sound. Each episode can carry lines with their exact moment, and she says one now and then, depending on her mood.
- **How it's made.** Outside the application, in `outils/radio`: texts, Helm's voice, the editing, then an automatic second listening. `Frequence_Orbite/Regie.cmd` opens La Régie, the window for making more: invented episodes, or ones based on a news item pasted by hand (Helm never reads Spectrum by itself, RSI's terms forbid it).

@groupe Under the hood

# Data

Helm keeps everything in `%APPDATA%\helm-panel`. This folder survives updates. When uninstalling, the player chooses what goes: nothing is ticked in advance.

| Item | Contents |
|---|---|
| `helm.db` | The SQLite database: settings, memory, flights, refinery |
| `logs` | One file per megabyte, five at most. `helm.log` is the most recent (`src/main/journal.js`) |
| `prix` | Shops, prices and list of the game's resources, taken from UEX |
| `fleetyards` | Downloaded 3D models, their color views, ship slots and list of parts |
| `donnees` | Ores, mining gear and qualities more recent than the ones shipped, taken from the wiki |
| `carte` | The places taken from the wiki, and the pictures of the planets taken from the game |
| `voix-ia`, `stt`, `ia` | The voice, listening and conversation engines |
| `phrases`, `radio` | The downloaded packs: recorded lines and episodes |
| `histoire.json` | The player's character, and the phrases Iris drew from it |
| `rapports` | The last diagnostic report, in a single page |
| `*-zone.json`, `*-zone-tourelle.json` | The areas of the screen to read, one per seat on board |

## One table per use

The project's rule: never a catch-all table. The columns are detailed in [Tables](#tables).

- The schema is created at start-up with `CREATE TABLE IF NOT EXISTS`.
- A column added later goes through an `ALTER TABLE`, with no effect if it already exists.
- The database is in WAL mode with `synchronous = NORMAL`: reliable, with far fewer writes to disk.

## Game data

The project's rule: game data never requires a new version of Helm. `services/donnees.js` holds the list of sources.

- **When**: at each start, then once a day, as soon as the game changes version, or with the button in SETTINGS › Helm. A source that's down doesn't block the others.
- **What is shipped with Helm** (`src/ui/data`, `src/main/donnees`) is used without a network, and as long as the wiki hasn't caught up with the game version. A more recent record replaces it on the spot, without restarting (`core/donnees.js`).
- **Mining gear** keeps its values checked by hand: only the differences between today's wiki and that of the version shipped go through (`ecarts`). A new mining ship is found by its lasers.
- **Reading the log and the notifications**: the texts recognized are in `main/donnees/journal.json` and `notifications.json`. The same file, with a more recent `date`, placed in `%APPDATA%\helm-panel\donnees`, replaces them. A damaged file is ignored.

### When the wiki isn't answering

The wiki always comes first. `services/wiki.js` holds its address and checks whether it answers, at most once every ten minutes. When it is down, `services/secours.js` gets the same thing from FleetYards and returns it in the wiki's form: the rest of Helm sees no difference.

- **Taken over**: the blueprints, the missions that give them, the factions and their ranks, the power of ships and components.
- **Not taken over**: the places on the MAP, whose Pyro positions don't match, the ores and the mining gear. They keep their last data.
- **What is then missing**: the chance of getting a blueprint, the mission giver and the cockpit screens. A mission's points are read one by one, when it succeeds.
- **The return**: a list that came from FleetYards carries `fy`. It goes back to the wiki as soon as it answers, six hours later at the earliest. A rank set during the outage goes back to its place (`retrouve`, in `core/reputation.js`).
- **Both down**: the last list stays on screen.
- **On screen**: CRAFTING and SETTINGS › Helm say where the data comes from. For a test, `HELM_WIKI_ESSAI` gives the wiki another address.

## CRAFTING

The detailed recipe, with the effect of each quality, comes from FleetYards, whether the wiki is down or not: it is the only one that gives it in full. It is read when an item is opened, then kept for a week. `core/recette.js` does the sums.

- **One part, one material, some ranges.** Within a quality range, the effect goes in a straight line from one end to the other. Outside the ranges, the nearest one counts.
- **Two parts on the same thing**: their percentages add up. −20% and −20% make −40%.
- **Damage and a fire rate**: they multiply to give the damage per second.
- **Better or worse**: the direction is the range's own, from the worst quality to the best. So less recoil shows in green.
- **With no quality chosen**, a part changes nothing: it is the base item.

Checked on 12/30/2026 on the FS-9 LMG, against another player-made tool. `build/recette.mjs` redoes the sums on a made-up recipe.

## Reputations

The game gives neither rank nor points. `services/reputations.js` starts from the wiki's list of missions.

- **The ladders.** A faction can have several (Covalex: hauling, contracts, courier). The wiki only describes one per faction: the others are found in the ranks its missions ask for.
- **The points.** The log gives the title of a completed mission. A title with a gap, “Track Down [TargetName]”, is recognized by its fixed words. If two factions give the same title, Helm asks.
- **The count.** What is kept is what the player set and when, never a total: the points are worked out again from the missions completed since. So removing a mission or correcting a rank leaves no error behind.
- **If the game changes.** Thresholds, ranks and points follow the wiki. If the game starts writing the rank in its log, the `reputation` line of `journal.json` is ready: it's empty, a more recent file is enough to fill it in.

## The stock

The stock isn't in `helm.db`. As long as the Cargo Stock application is installed, Helm opens its database directly: a change made in one shows in the other, with no syncing to write. If it's uninstalled, the installed Helm copies that database once into its `stock` folder, checks the copy, then keeps its own. The original is never changed or deleted.

All the game's resources are offered, even those never noted: `services/marchandises.js` ships the list with the category, and reads it again on UEX once a week at most. A resource only enters the database when you add some. The category is only asked for a name unknown everywhere.

## The settings

`src/main/settings.js` contains `DEFAULTS`, the list of all the settings with their starting value. A setting missing from this list is rejected. So the page can't invent any.

`LOCAUX` is the list of settings that belong to this PC: game address, screens, microphone, camera, modules, windows already seen. They don't leave with an exported profile, and an imported profile never changes them. Otherwise, someone else's profile could send the passphrase elsewhere.

Helm only opens two programs with itself, Spotify and HWiNFO. There's no setting to start others.

# Modules and installer

In the code, “module” has two meanings. A **screen** is a file in `src/ui/modules` (see [Interface](#interface)). An **installation module** is a part of Helm you can choose not to install. This page is about the second one.

## The eleven installation modules

| Module | Key | Without it | To download |
|---|---|---|---|
| Head tracking | `head` | No view driven by the head | Nothing |
| Natural voice | `voice` | Iris speaks with the Windows voice | 5.4 GB |
| Recorded lines, under Natural voice | `phrases` | Everything is made on the PC, phrase by phrase | 74 MB |
| Always listening | `ear` | Windows recognition listens instead | About 1.3 GB |
| Local AI | `ai` | Iris answers with her written phrases | About 7 GB |
| My hangar | `hangar` | No HANGAR screen, and no questions to Iris about it | Nothing (the extension's page opens at the end of the installation) |
| Helm on a tablet | `tablette` | No Tablet page in Settings, and nothing listens on the network | Nothing |
| Discord | `discord` | No voice channel, no chat | Nothing |
| Spotify | `spotify` | No player, no playlists, and the Spotify app doesn't open with Helm | Nothing |
| Fréquence Orbite radio, under Spotify | `radio` | No episode between two songs | About 59 MB |
| Iris in Discord, under Iris | `externe` | No EXTERNAL button. Also needs the Discord module | 1.3 MB (VB-CABLE, installed at the end) |

The rest of Helm is always installed.

## From the ticked box to the screen

:::flux
Installer | Writes the choices in helm-install.ini
First launch | Helm reads this file, then deletes it
applyModule() | Downloads, sets up or stops each module
Settings | The choices are kept in modules.*
Page | What is missing is hidden
:::

- `applyModule` is in `src/main/index.js`. That's where a module is turned on or off.
- In the page, an element marked `data-mod="spotify"` disappears if that module is missing. The rule is in `styles/base.css`.
- The voice, listening and the AI can also be changed in SETTINGS. For the others, you have to run the installer again.

## What the installer does

It's made with Inno Setup (`build/helm.iss`), for the user only, without administrator rights. Helm installs in `%LOCALAPPDATA%\Programs\Helm`.

It first asks for the language, French or English. The next page, “Before installing”, says what Helm does, its limits, what becomes of the data and who to contact: the SDK license asks for it. It's only shown once. The link to the Discord server comes from `contact`, in `package.json`: the same one is used for the button in the legal notice. The colors are set by `Habille()`. The pictures in `build/installeur` are made with the logo and the help's screens by `outils\installeur\images.ps1`, to be run again if one of them changes.

- The window is drawn over Inno's own: a column with the logo and the steps, the page on the right, a blue button at the bottom. Inno's real lists and real buttons are still there, out of sight (`Loin`), and everything goes through them.
- The modules page shows six cards (`Element`, kind `CARTE`) and the details of the chosen one, with its options on the right. A switch ticks or unticks the line in `[Components]` (`Bascule`). The two Windows settings are on the “Your PC” page.
- During a download or the installation, four Helm screens follow one another (`Decor`, `Avance`). The “Ready to install” page goes by on its own.
- Tried in an installer with no Helm inside: with the mouse, as an update with Helm open, with a real download, and silently.
- The sizes are measured by `package.ps1` when building, and written in `build/tailles.iss`.
- An update replaces the whole code folder: no old file is left.
- The settings are elsewhere (see [Data](#donnees)): an update doesn't touch them.
- **Iris in Discord and Discord** go together: ticking the first ticks the second, unticking the second unticks both (`ClicCase`).
- **The last page** offers what is left to do, one box per thing: installing VB-CABLE, opening the hangar extension's page, launching Helm. VB-CABLE is downloaded from its publisher's website, only if there's neither a cable nor VoiceMeeter on the PC.
- **Iris's phrases** are downloaded during the installation (`PrendrePhrases`), only if Iris, her natural voice and “Recorded lines” are ticked. The installer reads the same GitHub repository as `services/paquet.js`, checks the hash, then places `phrases/phrases.zip` in Helm's data. The same pack already there isn't fetched again. If it fails, the installation goes on and Helm takes them at its first launch.
- **The radio** downloads the same way, if it's ticked (`TeleRadio`). The two packs share the same procedure (`PrendrePack`). `/radio=coupe` and `/radio=abime` simulate failures.
- **Uninstalling** waits for Helm to be closed, then asks what to delete: the settings, the models, the HWiNFO start-up task. Silently, everything stays.
- **A test** is compiled with `/DESSAI`: a dummy file in place of Helm. With `/DDONNEES=dossier` as well, uninstalling works on that folder, never on the real data. `/phrases=coupe` and `/phrases=abime`, when starting the test, simulate a cut network and a damaged file.

## How it's built

`build/package.ps1` goes through six steps and stops at the first error.

1. Check the code, make the help and this wiki again, and build the English copy.
2. Check that the icon is there. It's made by `outils/logo/icone.py` from the logo.
3. Copy Electron into `dist/Helm`.
4. Copy the code and the license.
5. Copy the useful libraries, without the development tools.
6. Compile the installer.

# The two languages

Helm exists in French and in English. The code is written only once, in French. The English copy is made from it.

> [!deux] A change is always made in both languages
> Screens, help, wiki, Iris's phrases, radio, installer: French and English change together. Several checks stop the build when one has moved without the other.

## How Helm chooses

:::flux
Installer | Asks for the language before anything else
helm-install.ini | Carries that choice to Helm
langue.txt | Keeps it, in Helm's data
main/langue.js | Reads it before any other file
src/en | Replaces each file that has an English copy
:::

- **One file asked for, one copy given.** Page, service, help, wiki: `copie()` gives the file from `src/en` if it exists, otherwise the original. The rest of the code doesn't know which language it's running in.
- **Changing the language**, in SETTINGS › General, restarts Helm. The settings, the keys and the lists don't move. The radio and phrase packs are replaced by the ones in that language.
- **A tablet or a phone** follows the PC's language.
- **The data fetched online** (places, mining, notifications) arrives in French: `donnees()` replaces the words it knows, and nothing else.

## Where the English is

| What | French | English |
|---|---|---|
| Screens and services | `src` | `src/en`, made by `build/langue.cjs` with `langue/en.json` |
| Voice commands | `core/iris-ordres.js` | `core/iris-anglais.js` |
| The player's character | `core/histoire-tri.js` | `core/histoire-anglais.js` |
| Help | `aide/aide.md` | `aide/aide-en.md`, and its pictures in `src/en/aide/images` |
| Wiki | `wiki/wiki.md` | `wiki/wiki-en.md`, and `wiki/code-en.json` for the sentences read in the code |
| Radio and recorded lines | `Frequence_Orbite.zip`, `Phrases_Iris.zip` | `Frequence_Orbite_EN.zip`, `Phrases_Iris_EN.zip` |
| Installer | `build/helm.iss` | The same file, each text in both languages |

## Changing a text

1. Change it in French, in the code.
2. `node --expose-internals build/langue.cjs ecrit` makes `src/en` again and says how many texts have no English. `liste` gives them, `ajoute` puts the translations in `langue/en.json`.
3. A new phrase understood by Iris needs its wording in `core/iris-anglais.js`, and its test in `build/ordres-en.mjs`.
4. The help and the wiki: the same change in both texts, line for line.

## The checks

- `langue.cjs verifie` says whether `src/en` is up to date.
- `ordres.mjs --en` says each phrase in English, and expects the same action as its French phrase. Each English phrase in the help goes through it too.
- `jumelles()`, in `build/pages.mjs`, compares the help and the wiki line by line: same headings, same tables, same pictures, same links. It keeps a fingerprint of each part. A part changed in only one language stops everything. `--valide` accepts a mistake corrected on one side only.

## Good to know about the two languages

- **The game's words stay in English** in the French Helm: STAGGERED, JUMP POINT, LOADOUT. Iris understands both.
- **Internal names stay in French** (keys, channels, names of the holds). Only what is shown or spoken is translated.
- **A translation can belong to one file**: `fichier.js|texte`, in `langue/en.json`. It comes before the other one.

# Security and license

## The SDK's rules

The Star Citizen SDK license sets limits. They explain many of the choices in the code.

| Rule | What it means in Helm |
|---|---|
| The player controls each action | Everything goes through `fire()` or `keys.js`, on a gesture or a phrase |
| No automation, no macros | Tapping the third power square doesn't send two presses |
| Telemetry reserved for the player | It never leaves the PC. An online AI, if the player links one, receives neither position, nor ship, nor flight state |
| No data about other players | Helm never shows another pilot's name |
| Free and unofficial | No game logo or font, a note of independence everywhere |

Before adding a feature, read `proto/LICENSE-SDK.txt` again. When in doubt, don't add it.

## Protecting the page

- The page runs in a sandbox, without Node (`sandbox`, `contextIsolation`).
- A CSP rule, in `index.html`, limits what it can load.
- It can neither open a window nor change address.
- The `helm://` protocol only serves checked file names, in a closed list of folders.
- MediaPipe contains a call that sends statistics to Google: it's blocked.

## Protecting a tablet's access

- The server only listens on a private address of the PC, and turns away a device that doesn't have one.
- A device comes in with an eight-character code, asked for on the PC, valid for five minutes and only once. Eight mistakes cancel it. In the QR code, it comes after the `#`: it doesn't go into the address requested.
- It gets a random token in a cookie the page can't read. The PC only keeps its hash, encrypted by Windows.
- The `Host` header must be the PC's address, and `Origin` Helm's page: a website can't go through the tablet's browser.
- The firewall and the Windows network type are up to the player. Helm doesn't touch them.
- The connection isn't encrypted. A home-made certificate would show a warning on each device: the choice is to stay on the home network.

The SDK license asks for telemetry to stay on the player's device and its peripherals. That's why sharing is reserved for the player's own screens, on their own network, and doesn't exist for their teammates.

## Secrets

The passphrase typed by hand, the Discord secret and token, the Spotify token, and the online AI keys are encrypted by Windows (DPAPI). The page only knows whether they're filled in. They're never shown, written in the log or exported with a profile.

## What Helm downloads

Nothing is downloaded without a visible reason. The engines come from their official sources. The 3D models, pictures, ship pages and parts come from FleetYards, the crafting data from the Star Citizen wiki, the prices from UEX (whole tables, once a day at most), the radio and Iris's phrase packs from the author's public GitHub repository `helm-packs`. The pictures of the planets aren't downloaded: they're read in the installed game. The requests contain no information about the player.

# Optimization

Helm shares the PC with a very demanding game. Each measure answers a specific problem.

## While the game is running

| Measure | Out of game | In game |
|---|---|---|
| Hologram | 30 frames/s | 20 frames/s, 30 when the ship tilts |
| PC sensors | Every second | Every 2 seconds |
| Listening | Graphics card | Processor, smaller model |
| Voices prepared ahead | Yes, if the graphics card is free | Suspended |

The sensors, screen reading and the mixer run at low priority. So Windows serves the game before them. Keys, voice and listening keep normal priority, otherwise answers would drag.

## The screensaver

`core/veille.js` decides when it opens, `core/veille-scenes.js` draws the eleven scenes. It never opens while Star Citizen is running. `services/perf.js` reports a full-screen window: the animation then freezes, and the graphics card stops working. The player's picture or video goes through `helm://veille`, served by `services/veille.js`, always without sound.

## Iris's iris

`core/iris-oeil.js` draws it on the graphics card, small in the right-hand column and large in one of the screensaver scenes. When small, it is a still picture as long as she is silent. When she speaks, it is redrawn thirty times per second, from the sound of her voice (`suitVoix`, in `core/voice.js`). Station and alert voices do not make it move. Without 3D on the PC, the heart stays in place.

## Drawing less

- Telemetry reaches the page 20 times per second at most.
- Several frames received between two refreshes only give one drawing (`schedule`, in `app.js`).
- Only the screen being shown is redrawn.
- `setText`, `setClass`, `setHtml` and `setHidden` only touch the page if the value has changed. Writing the same value twice would cost a layout calculation.
- The hologram waits for its next frame with a timer. Asking for every frame of the screen would make the whole page work 165 times per second.
- No `transition` or animation on what changes at each frame, or on what is hidden: they'd never stop.
- Lists use a single listener (`onTap`) instead of one per line.

## Loading less

- A screen is only loaded the first time it's opened.
- Light 3D models are used by default.
- The ship index is kept for a week.
- Engines leave memory when they're no longer used: 90 s for conversation, 5 min for the voice (20 min in game, so as not to load it again during a session).
- Screen reading only runs on the pages that need it.

## A lighter installation

- The heavy engines aren't in the installer: Helm downloads them if the module is chosen.
- Only Electron's French and English languages are kept.
- The development tools aren't copied.

## Measuring what Helm takes

`services/rapport.js` makes a diagnostic report, only when the player asks for it (SETTINGS, Helm). Nothing runs the rest of the time, and nothing is read before they agree: `previens`, in `core/rapport.js`, gives them the list of what is collected every time.

- Every five seconds, for an hour at most, `helm-cout.ps1` records the processor, graphics card and memory use of Helm and of the programs it opened. The PC's load comes from `perf.js`.
- The recording doesn't count itself. It takes about eight milliseconds of processor time per second on an i9-14900K.
- `services/rapport-avis.js` draws a verdict and advice from it. Helm is light under 5% of the processor and 8% of the graphics card, and heavy from 12% and 20%. Full video memory with more than 15% held by Helm also counts against it.
- Heat is compared before and during the game, if the recording started a minute before it. The graphics card is flagged at 84 °C, the processor at 95 °C. The processor's temperature comes from HWiNFO, the card's from NVIDIA.
- The page also says which screen was showing. It fits in a single file, well under the 10 MB of a Discord message.
- `services/rapport-reglages.js` adds the settings: AI, voice, listening, modules, then what has changed since installation. Only switches, numbers and choices from a closed list. For the game link, Discord and Spotify, the page says whether they are set up, never with what.
- The player's name, folder paths and spoken words are never in it. Neither is telemetry, frames per second included: the SDK license keeps it on the player's PC.

# Technical choices

For each choice, what was picked and why.

## The base

| Choice | Why |
|---|---|
| **Electron** | A single language for the screen and the services, 3D included, and full access to Windows through Node |
| **No framework** | The interface redraws up to 20 times per second: writing straight into the page is lighter and more predictable |
| **No build step** | You change a file, the window reloads. Nothing to build, nothing to break |
| **Two languages, one codebase** | The English copy is generated: there isn't a second Helm to maintain |
| **SQLite built into Node** | No module to compile, a real database, a single file to back up |
| **PowerShell for Windows** | Already there on every PC: no third-party program to install or sign |

## The game

| Choice | Why |
|---|---|
| **The official telemetry** | It's the only authorized source. Reading the game's memory is forbidden and would set off the anti-cheat |
| **Screen reading for the rest** | It only sees what the player already sees, like streaming software |
| **A window that never takes the focus** | Touching Helm doesn't take you out of the game, and the keys sent land in the right place |
| **An on-screen keyboard** | It follows from the previous choice: the physical keyboard stays with the game |
| **A complete fake game** | You develop and test without launching Star Citizen, with the same protocol |

## Iris

| Choice | Why |
|---|---|
| **Written lines first** | They're instant, controlled and prepared ahead by the voice. The AI is kept for conversation |
| **A local AI by default** | The license keeps telemetry on the PC, and nothing depends on a subscription. Another PC's AI, or an online account, is the player's choice |
| **A single synthetic voice** | One engine to install and maintain. The thirteen voices are samples of the same model |
| **A closed list of commands** | The AI can get a phrase wrong, never invent an action |
| **A limited grudge** | She sulks for fun. An order is always carried out and confirmed |

## What was dropped

| Dropped | Replaced by | Reason |
|---|---|---|
| VoiceAttack | Iris's voice commands | One less program to install |
| OpenTrack required | Built-in head tracking | A camera only serves one program at a time |
| Piper | Qwen3-TTS | A more natural voice, and a single one for everything |
| `settings.json` | SQLite database | A single file kept growing and mixed everything |
| Automatic switch to COMBAT | COMBAT button | A hit mustn't change the screen by itself |

@groupe Developing

# History and method

## The versions

| Version | Date | What changes |
|---|---|---|
| 5 | 12/19/2026 | First panel: telemetry, hologram, reading of the radar signature |
| 0.6.0.0 | 12/22/2026 | Complete rewrite: separate services, screens as modules, settings by finger, Iris, SQLite database, installer |
| 0.6.1.0 | 12/23/2026 | COCKPIT redone, sizes suited to the panel, parking brake, radio, code license, this wiki |
| 0.6.2.0 | 12/26/2026 | Check before takeoff, red alert, alert banner without Iris, separate radio announcements |
| 0.6.3.0 | 12/26/2026 | Discord and Spotify commands by voice, “Iris, stop” turns off the AI, taskbar hidden on Helm's screen |
| 0.6.4.0 | 12/26/2026 | HANGAR screen: the player's ships in 3D, their value, loaners and loadout. Extraction modules corrected in COCKPIT › MINING |
| 0.6.4.1 | 12/26/2026 | Mining gear: automatic calculation and suggested modules. COCKPIT frees its 3D models. “Iris, say hello” |
| 0.6.5.0 | 12/26/2026 | Helm on a tablet lying down: local server, QR code, authorized devices, its own layout. Notifications over the game |
| 0.6.5.1 | 12/26/2026 | Several screens: a command never goes out twice |
| 0.6.6.0 | 12/26/2026 | Helm's help, opened from the logo. Each tablet follows the game or stays on its page |
| 0.6.7.0 | 12/26/2026 | Approach redone and on the HUD, phone, end of session, purchases in game, planning, buying and selling prices, settings tidied up. Screensaver, missions read by Iris, timers |
| 0.6.8.0 | 12/26/2026 | LOGISTICS screen in place of STOCK and WORKSHOP. Items per station read in the log, a single shopping list with the route, gear reminder on leaving, reputations by rungs with the points of completed missions, game data fetched without an update |
| 0.6.9.0 | 12/26/2026 | The player's character, which inspires Iris. A single search in LOGISTICS. Uninstalling asks what to delete, VB-CABLE and the hangar extension offered at installation. Fixes: Discord unticked, HWiNFO on closing, offline messages, black screen |
| 0.6.10.0 | 12/27/2026 | Screensaver reworked: ten scenes, slide show and views taken in game |
| 0.6.11.0 | 12/27/2026 | Fixes from the in-game tests: stuck buttons, commands in a turret, copied power, screen reading redone, advice for a rock, engine and shield commands, muted voice, all controllers and all their axes, head tracking that no longer flips |
| 0.6.12.0 | 12/27/2026 | 11,000 of Iris's phrases recorded ahead, downloaded by the installer. Iris without the local AI |
| 0.6.13.0 | 12/28/2026 | Fixes from the night's tests: approach by the gear, locks with two buttons, sturdier scan, answers without her name, two commands in one phrase, volumes by voice, EXTERNAL music at a steady level, number pads |
| 0.6.14.0 | 12/28/2026 | MAP screen and markers, data checked at start-up, radio downloaded by the installer, the game's English words understood in both languages |
| 0.6.15.0 | 12/28/2026 | Start-up set per ship in HANGAR, systems banner, guided cockpit screens, position read on a `/showlocation` line |
| 0.6.16.0 | 12/28/2026 | Ship settings in HANGAR: power, cockpit screens, name |
| 0.6.17.0 | 12/28/2026 | CARGO MANAGEMENT screen: route for hauling missions, hold in 3D, guided by Iris |
| 0.6.17.1 | 12/28/2026 | CARGO moves into LOGISTICS, stations onto the MAP. Installer: the list of modules folds and unfolds |
| 0.6.18.0 | 12/28/2026 | CARGO: your own goods, without a mission, and boxes counted size by size |
| 0.6.19.0 | 12/28/2026 | CARGO: the real shape of the holds, in their place, with the modules |
| 0.6.20.0 | 12/28/2026 | Iris uses the MAP and prepares the route; both follow the place and the ship |
| 0.6.21.0 | 12/29/2026 | Distant voices ignored, RNNoise noise filter, place names said the French way |
| 0.6.22.0 | 12/29/2026 | Start-up with MY SETUP, adjustable total power, game chat hidden after FLIGHT READY |
| 0.6.23.0 | 12/29/2026 | COCKPIT with two states according to the gear, missing keys, MY POSITION on Tab, route from calibration on, Iris's anecdotes, the story's voices recorded ahead |
| 0.6.24.0 | 12/29/2026 | I.R.I.S. is an acronym, her story completed |
| 0.6.25.0 | 12/29/2026 | Skull where the player died, route on the MAP, oxygen, what a patch changed, all-time figures |
| 0.6.26.0 | 12/29/2026 | Video clips: looking back and live, folder of your choice |
| 0.6.26.1 | 12/29/2026 | Installer in Helm's colors, “Before installing” page, complete legal notice, chained steps off by default |
| 0.6.27.0 | 12/29/2026 | The installer checks whether the PC is enough for the voice and the AI. Star Citizen at 60 frames per second, explained. Iris's cousin |
| 0.6.27.1 | 12/29/2026 | On the phone, a button's state is written under its name |
| 0.6.28.0 | 12/29/2026 | MAP points redrawn as sea marks, black flag, tear for the jump points |
| 0.6.29.0 | 12/29/2026 | Helm in English, chosen in the installer or in SETTINGS |
| 0.6.30.0 | 12/30/2026 | Radio and Iris's phrases in English: each language has its packs |
| 0.6.31.0 | 12/30/2026 | The help and this wiki in English |
| 0.6.31.1 | 12/30/2026 | FleetYards limits respected, credit line |
| 0.6.31.2 | 12/30/2026 | “Made By The Community” on the screensaver |
| 0.6.32.0 | 12/30/2026 | MAP filters, ship stats in Loadout |
| 0.6.33.0 | 12/30/2026 | CRAFTING in LOGISTICS, FleetYards as a backup for the wiki |
| 0.6.34.0 | 12/30/2026 | Iris's little game and her trust, the player's birthday on Discord, the diagnostic report |
| 0.6.35.0 | 31/12/2026 | Six new shields in 3D, the Arrow on COCKPIT without a ship, a video's notification opens its folder, “Macros” |

Version 5 fit in a few big files. Version 6 separates each subject, so that one can be changed without touching the others.

## How we work

Helm was developed with Claude, Anthropic's AI. Deadspyer decides, describes what is needed and tries it on the real panel and in game. Claude writes the code and checks it in demo.

1. A request is noted, then discussed if it changes a lot of things.
2. The code is written and tried in a working copy.
3. Each screen is checked in demo, full screen and in a window.
4. The changes arrive all at once in the real folder.
5. The review goes item by item, and the corrections are applied together.
6. The installer is only built at the end of a series.

`SUIVI.md` says what is done, and whether it has been checked in demo or in game. `NOUVEAUTES.md` lists the changes per version.

## Version numbers

Four digits. The third changes for new features, the fourth for fixes. 1.0.0.0 will be the first public version, once Helm is finished and tested.

# Developing

## Getting ready

You need Windows 10 or 11 and Node.js. Inno Setup 6 is only used to build the installer.

```
npm install
npm run demo
```

## Running it

| Command | Effect |
|---|---|
| `npm run demo` | Helm with the fake game. No key sent |
| `lancer-dev.cmd` | The demo in a window, with automatic reloading. Can run next to the installed Helm |
| `npm run check` | Checks the syntax of all the code and the CSP rule |
| `npm run wiki` | Makes this wiki again, in both languages |
| `npm run aide` | Makes the help for Helm's users again, in both languages |
| `npm run dist` | Builds the installer in `dist` |

With `--live`, a changed file in `src/ui` reloads the window. A changed file in `src/main` restarts Helm.

## Useful options

| Option | Effect |
|---|---|
| `--demo` | Fake game |
| `--langue=en` | Helm in English, for this run only |
| `--size=1920x720` | Window of this size |
| `--mock-at=20` | Replays the fake game's scenario from 20 s on |
| `--profil=dossier` | Separate data, for an isolated, silent test |
| `--capture=image.png` | Takes a photo, then quits |
| `--space=stock` | Screen to open before the photo |
| `--click=A\|B` | Buttons to tap before the photo |
| `--avec-son` | Brings back Iris and the alerts during a test |

The demo's simulator changes the situation: takeoff, jump, hit, missile… In the page's console, `HelmApp.iris.event("hit")` makes Iris react directly.

## Conventions

- Each file starts with the license notice, then with a comment that says what it's for. The [Files](#fichiers) page is made from these comments.
- The code and the comments are in French. What is shown or spoken also exists in English: see [The two languages](#les-deux-langues).
- A comment explains why, not what the line already shows.
- A text from outside goes through `esc()` before going into HTML.
- A new library or data source is added to article 4 of `LICENCE.txt`.
- No hard-coded folder path.

Before writing a small function, check whether it exists:

| Need | Where |
|---|---|
| Windows command, JSON download, script read line by line | `services/outils.js` |
| Game folder and channel (LIVE, PTU…) | `services/jeu.js` |
| Local engine that answers over HTTP (Whisper, Ollama) | `services/serveur-local.js` |
| Text, class, HTML, flash of a button, comparing names | `core/util.js` |
| Player's place, contract being followed, state of the ship | `data/decks.js` |
| Screen reading area | `core/zone.js`, and `services/zonesouris.js` to draw it with the mouse on the game screen |
| Head position from three points | `core/posit.js` |
| Page that stops responding, written in the log | `core/battement.js` and `main/index.js` |
| Vocabulary whispered to Whisper, according to the situation | `services/souffle.js` |

## Checking before delivering

1. `npm run check`, then, in `build`: `themes.mjs`, `ordres.mjs`, `histoire.mjs`, `passe.mjs`, `recette.mjs` and `tete.mjs`. In English: `langue.cjs ecrit`, then `ordres.mjs --en`.
2. The changed screen, in demo, at 1920 × 720 then in a window, in both languages.
3. No text cut off, no button too small.
4. What sends a key: to be tried in game, and noted in `SUIVI.md`.

## Updating this wiki

The texts are in `wiki/wiki.md` and, line for line, in `wiki/wiki-en.md`. The pages of the Reference part and the figures on the home page are read in the code by `build/wiki.mjs`. The installer makes the wiki again at each build.

A comment changed at the top of a file also needs its English: `wiki/a-traduire.json` gives the missing sentences, and `wiki/code-en.json` keeps them once translated.

## The help, for those who use Helm

The wiki speaks to those who change Helm. The help explains each screen to the person using it. Its texts are in `aide/aide.md` and `aide/aide-en.md`, written the same way as the wiki. `build/aide.mjs` turns them into `src/aide/index.html` and `src/en/aide/index.html`. Both share their layout: `build/pages.mjs`.

- **The ways in**: the logo, Settings › Application, and SCREEN on a tablet. `src/ui/core/aide.js` says which page to open for each screen.
- **On the PC**, Windows loses the `#page` of a file address. A small page per subject, in `src/aide/p`, leads there.
- **On a tablet**, `tablette.js` serves it at the address `/aide/index.html`, to authorized devices only.
- **The pictures** come from the demo, photographed by `outils/aide/captures.mjs`, outside the application, with `LANGUE=en` for the English ones. It also notes the place of each number, in `aide/reperes.json` and `aide/reperes-en.json`. No FleetYards picture goes in: the installer is given to friends.
- **The checks**: `build/aide.mjs` stops if a page, a picture or a marker is missing. `build/ordres.mjs` checks that each phrase written in the help really starts a command, in both languages.

A screen changes? Correct both texts, make its two pictures again, then run `npm run aide`.

# Recipes

## Adding a game command

1. Find the action's name in `actions-jeu.json`, or in the list Helm saves in its data folder.
2. Add it in `src/ui/data/decks.js`: name, text, icon and state.
3. Show it with `keyFor("nom_action")` and `keyRow`. Add `guard: "hold"` if it's risky.

For a keyboard key, first add a setting, then call `window.helm.keys.combo` from a tap.

## Adding a setting

1. Its starting value goes in `DEFAULTS`, in `src/main/settings.js`.
2. Its line goes in the right section of `src/ui/modules/reglages.js`.
3. Read it with `S("rubrique.nom", valeur)`.
4. If a service depends on it, listen to it with `quand(/^rubrique\.nom$/, fonction)` in `index.js`. An imported profile also sets off this listener.
5. If it only makes sense on this PC, add it to `LOCAUX`.

## Adding a screen

1. Create `src/ui/modules/nom.js` with `mount`, `show`, `hide` and `frame`.
2. Add a line in `SPACES`, in `app.js`.
3. So that Iris can open it, complete `ECRANS` in `iris-ordres.js`, and the list of actions in `data/ordres.js`.

## Adding a service

1. Create `src/main/services/nom.js`, with a class and a `stop` method.
2. Start it in `index.js` and add its name to the `stopServices` list.
3. Open its channels with `handle` and `send`.
4. Expose them in `src/preload.js`.

## Adding a reaction for Iris

1. Declare the situation in `EV`, in `iris-reactions.js`.
2. Write its neutral phrases in `EVENTS`, in `data/persona.js`, for the three tempers. The ones for her gauges go in `SITUATIONS`, in `data/iris-tons.js`.
3. Detect the change in `scan`, by comparing with `prev`, and call `event("nom")`.
4. Try it with `HelmApp.iris.event("nom")`.

The voice prepares new phrases by itself, except those that contain a variable value.

## Adding a table

1. Add it to `SCHEMA`, in `services/helmdb.js`, with a comment for each column that isn't clear.
2. A column added to an existing table also needs an `ALTER TABLE`.

# Known pitfalls

## Windows

- **A window without focus disappears from the taskbar.** Helm puts it back after showing it, and removes it before closing. Only one addition, otherwise each call creates one more button.
- **A child process dies with Helm.** If the brake key is held down, it would stay that way. So `keys.ps1` is started through `cmd`: it survives long enough to release it.
- **A key typed while Helm is writing in the chat would be written in it.** `keys.ps1` sets a Windows keyboard hook for the length of the line, with a time limit. What the player is still holding, or typed in the meantime, goes to the game at the end.
- **`/showlocation` only goes out on a tap or a phrase from the player**, one line each time. Never a loop: that would be a macro.
- **The MY POSITION key is watched, not taken.** `keys.ps1` (`Guette`) reads the state of that key alone, and only on foot, with the game in front. The game receives it as before. The chat keys and Escape are read too, to know whether the chat is open.
- **A key for the game is only sent if the game is in front.** Otherwise it would go to Chrome or Discord. The parking brake sets itself again after a chat line or an Alt+Tab.
- **The game names its keys by their place on an American keyboard.** `binds.js` (`FRANCAIS`) translates them if Windows has a French keyboard: “semicolon” is the M key.
- **Quantum calibrates while saying it's ready** (`IDLE` with a `calibration_ratio`). `ALIGNING` only comes once the jump has started.
- **A key released when the game is no longer in front is never seen by it.** The game then keeps the brake on. `keys.ps1` waits for the game to come back to the front before releasing it.
- **Photographing a screen is expensive.** `desktopCapturer` takes all the PC's screens at full size. `scanreader.js` only copies the area, and only keeps this way as a fallback, with a time limit.
- **The taskbar stays in front of Helm.** Windows only hides it in front of a full-screen window that has the focus, and Helm never takes it. `services/barre.js` starts `barre-taches.ps1`, which hides the bar on Helm's screen and checks every 150 ms whether it's back. It never touches the main screen, and does nothing in windowed mode. It goes through `cmd` too: if Helm crashes, it gives the bar back before stopping.
- **The game in exclusive full screen** leaves that state if Helm takes the keyboard. In that case, Helm keeps its on-screen keyboard.
- **Watching a folder also reports reads.** `--live` mode compares the date and size before reloading.
- **PowerShell 5.1 reads a `.ps1` without a BOM as ANSI.** A script with accents must be in UTF-8 with a BOM.
- **PowerShell exchanges its texts in code page 850.** A script that talks with Node must set its input and output to UTF-8, otherwise accents arrive damaged.
- **PowerShell doesn't tell upper and lower case apart.** `$watch` and `$Watch` are the same variable. A parameter typed `[string]` stays that way: putting a list in it glues it back into a single text.
- **HWiNFO cuts its sharing** after 12 hours in its free version. The PC screen says so.

## Electron and the page

- **`handle()` already removes the event.** The function only receives the page's parameters: write `(c) => …`, not `(_e, c) => …`. With `ipcMain.on`, on the contrary, the event is there.
- **The import map is protected by a hash.** If you change it, `npm run check` gives the new hash to put in the CSP rule.
- **The class `space` belongs to the screens.** Elsewhere, it hides the element. The keyboard's space bar disappeared that way.
- **`backgroundThrottling` is off.** Otherwise, the page slows down when the game covers it, and head tracking stops.

- **A window may draw nothing.** Chromium thinks it's hidden and waits. If nothing comes within 3 s, `veilleDessin` shows it again.

## The game

- **A mode reserved for SCM or NAV isn't accepted in the other.** The `needMm` field says so before the command is sent.
- **A contract's details only arrive in a single frame.** `index.js` keeps them for the next ones.
- **After a game update,** the mining data, the radar signatures and the qualities have to be redone. Each file in `src/ui/data` gives its source and its version.

## Leftovers from old versions

- The button deck no longer has a screen. Only a table is left of it, kept because it may contain the player's data.
- `README.md` still describes some old screens. When in doubt, the code is right.

@groupe Reference

# Files

This page is made automatically from the comment at the top of each file. Only the beginning is used: the rest is in the file.

{{fichiers}}

# Dependencies

Before changing a file, look at who uses it. The links are read in the `import` and `require` lines. The text and data files are there too. Exchanges by messages (`bus` and channels) aren't.

{{dependances}}

# Channels

Everything that goes between the page and the main process, read in `src/main/index.js`.

- **Request:** the page calls and waits for an answer.
- **Send:** the page tells, with no answer.
- **Notice:** the main process tells the page.

{{canaux}}

# Settings

The starting values, read in `DEFAULTS`. Secrets aren't in it.

{{reglages}}

# Tables

The tables of `helm.db`, read in `services/helmdb.js`.

{{tables}}
