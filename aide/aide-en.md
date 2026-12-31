@groupe Getting started

# Welcome

Helm is a dashboard for Star Citizen. It shows what your ship is doing, and its buttons send commands to the game. It lives on a touchscreen next to yours, or on a tablet.

:::image accueil The Helm screen
menu | The menu | One screen per use. The one that's open is in color.
aide | The logo | Tap it to open this help, on the page for the screen you're on.
etat | The state of the game | Green dot: Helm is receiving the game's data. Next to it, your mode, your ship and the place.
demande | Requests from the game | Accept or decline an invite without letting go of the stick.
musique | Spotify | Previous, pause, next. Tap the title for your playlists.
pc | Your PC and you | Temperatures, memory, then your character's health, hunger and thirst.
iris | Iris | Your assistant. Tap her name to talk to her.
discord | Discord | The channel you're in, your mic, your headphones and Go Live.
son | The volumes | Game, Discord, music and Iris, adjustable without leaving the screen.
:::

## Three things to know

- **One tap, one command.** Helm only sends a command to the game when you tap a button or ask Iris. Nothing is sent on its own.
- **The game stays in charge.** Touching Helm doesn't cut off your keyboard, your mouse or your sticks.
- **The lights tell the truth.** A lit button shows the state read from the game, even if you changed it with the keyboard.

## Where to go next

- It's your first time: [first launch](#premier-lancement).
- You want to know what a screen is for: pick it in the menu on the left.
- Something isn't working: [the solutions](#ca-ne-marche-pas).

# First launch

## In Star Citizen

1. Open **Options**, then **Comms, FOIP, VR & Head Tracking**.
2. Set **Game Telemetry** to Yes. Helm can read the state of your ship.
3. Set **Game Telemetry Actions** to Yes. Helm's buttons can act.
4. Set **Game Telemetry Debug Info** to Yes if you want the frames per second on the PC screen.
5. Set the game to **Borderless**.

The game creates a password for this connection. Helm finds it by itself: you have nothing to type.

## In Helm

**Getting started** opens on the first launch: the connection with the game, the buttons, the MAP and its ping, power. To see these pages again: **SETTINGS**, **Helm**, **Getting started**.

1. Open **SETTINGS**, then **General**, and choose your touchscreen.
2. In the same place, turn on **Start with Windows** if you want it for every session.
3. Still in **SETTINGS**, open **Star Citizen**, **KEYBINDS**, then **HELM**, and tap **TAKE FROM PROFILE**. Helm picks up the keys you've set in the game.
4. If Discord or Spotify were installed with Helm, a window offers to connect them.
5. **Let's get acquainted**: your character's sheet opens by itself. Fill in what you like, or tap **LATER**. [What it's for](#parler-a-iris-ton-personnage).

> [!info] How do I know it works?
> At the top left, the dot turns green. Sit down in your ship, open COCKPIT and tap GEAR: the gear moves, and the light follows.

# Gestures

| What you see | What it means |
|---|---|
| A plain button | One tap is enough |
| Yellow stripes | Hold your finger down until the end: that keeps you from cutting the engines by mistake |
| Red stripes | Same thing, for what can't be undone, like jettisoning the cargo |
| A bright line under the button | It's on in the game |
| A grayed-out button | The game isn't offering this command right now, or its key isn't set. Tap it: Helm tells you why |
| A blinking dot in the menu | Helm recommends this screen, without forcing you there |

If you slide your finger off the button before lifting it, nothing is sent.

## The screen changes by itself

You lower the gear: the APPROACH page comes up. You jump: QUANTUM. You switch to mining: MINING. Helm doesn't do it if you've just touched the screen.

To choose: **SETTINGS**, **General**, **Follow what you do**. Never, when idle, or always.

## Typing

A keyboard appears on screen when text is needed, a keypad when a number is needed. No need for the real keyboard.

@groupe The screens

# PC

The state of your computer while you play, and the volume of each program. It's Helm's home screen.

:::image pc The PC screen
cpu | Processor | Load and temperature. It turns red if it gets too hot.
gpu | Graphics card | Load, temperature, hottest point and video memory.
jeu | The game | Frames per second, delay to the server and state of the server.
memoire | Memory | What's in use, and the hungriest programs.
manettes | Controllers | CHECK tells you if one is missing. SWAP puts two sticks back in the right order.
capteurs | Sensors | Fans, drives and motherboard, if HWiNFO is open.
volumes | Volumes | Slide a fader. A press on the icon underneath mutes it.
applis | Apps | Choose the programs that get their own fader.
:::

If a temperature or the memory goes over its limit, a voice warns you and a banner shows up. The limits are set in **SETTINGS**, **Iris**, **ALERTS**.

# COCKPIT

The pilot's screen. Your ship on the left, the chosen page in the middle, and the commands you always need at the bottom.

:::image bord What stays put in COCKPIT
onglets | The pages | One per situation. FLIGHT, WEAPONS, QUANTUM, SCAN, MINING and SALVAGE also change the mode in the game.
activites | Activities shown | Hides MINING or SALVAGE if you don't do any.
vaisseau | Your ship | It tilts like yours, even in space. Around it: shields, speed, heading, altitude, hydrogen on the left and quantum on the right.
coque | Hull and boost | The hull turns orange, then red, as it takes damage.
mode | SCM / NAV | SCM for fighting, NAV for traveling.
pret | FLIGHT READY | Turns everything on at once. Hold it down.
starmap | STARMAP | Opens the game's Starmap. The [MAP](#carte) screen is inside Helm.
train | GEAR | Lowers or raises the gear.
atc | ATC | Requests takeoff or landing. It checks your fuel and your hull first.
nuit | NIGHT VISION | Turns it on or off.
contrats | CONTRACTS | The contract you're tracking, its steps and the time left.
:::

## The pages

- [Flying](#cockpit-voler): FLIGHT, QUANTUM and APPROACH.
- [Power and combat](#cockpit-energie-et-combat): POWER, SHIELDS, WEAPONS and SYSTEMS.
- [Scanning and mining](#cockpit-scanner-et-miner): SCAN, MINING and SALVAGE.
- [On foot](#cockpit-a-pied): your health and your gear.

# COCKPIT: flying

## FLIGHT

:::image vol The FLIGHT page
energie | Power | The current split. Tap the card to change it.
armes | Weapons | How many are ready, your decoys and your noises.
trajet | Trip | Your destination and arrival time.
contrat | Contract | The one you're tracking in your mobiGlas.
aides | Flight assists | Coupled, ESP, G-Safe, stability… Line lit: the assist is on.
cameras | CAMERAS | The nine positions of the external view.
frein | HANDBRAKE | Keeps the ship braked, as if you were holding the key down. While it's on, your sticks no longer respond: BRAKE ON stays at the top.
:::

### Flight assists, in plain words

| Assist | On | Off |
|---|---|---|
| COUPLED | The ship goes where its nose points | It keeps its momentum, even if you turn |
| ESP | Your aim slows down near a target, to help you catch it | Your sticks always respond the same way |
| G-SAFE | Turns are limited, you don't black out | You turn harder, at your own risk |
| PROX. | The ship slows down if it's about to hit something | Nothing holds you back |
| STABILITY | The ship's computer keeps your speeds steady | Twitchier, less safe |
| GRAV COMP | The ship holds itself up | It falls, and holding it is up to you |
| WIND COMP | The wind doesn't push you | It does |
| LIMITER | Your speed doesn't go over what you've set on your controller | No limit |
| CRUISE | It keeps your current speed, without holding the throttle | Let go of the throttle and the ship slows down |

CRUISE doesn't get a stopped ship moving. Move forward first, then turn it on: it keeps your speed.

**WAITING** means the assist is on but has nothing to do for now. PROX. and STABILITY only work through a keyboard key: give it in **KEYBINDS**, **Flight** card.

### RADADA

**RADADA**: flying right above the ground. Helm stops telling you to pull up, and turns off COUPLED, ESP and PROX. for you. A second tap turns back on the ones it turned off. Hold your finger on it to choose other assists. Iris reacts every time, by touch or by voice. ESP and PROX. each need a keyboard key, in **KEYBINDS**; otherwise, turn them off on your stick. To let it turn them off, switch on **RADADA turns off the assists**, in **SETTINGS**, **Star Citizen**, **GAME**. When that's off, as it is at first, Helm outlines them in orange and leaves it to you. The name comes from French low-flying slang, and it's a nod to the streamer Seb from Cormédia.

### Camera positions

The game keeps nine external view angles. In **CAMERAS**:

- one tap: the camera goes there;
- finger held down: the current angle is saved in that slot;
- the pencil: you give it a name;
- **DEFAULT VIEW**: the camera goes back to where it was at first.

Helm sends the game's original keys: **F4** held down, then a digit on the numeric keypad, or its star for the default view. Did you change them? Copy them into **KEYBINDS**, **External camera** card: one line to save and one line to go there, for each of the nine views. The game doesn't tell Helm whether the camera moved.

Ship won't move forward anymore? Check the brake first: press **X** on the keyboard. Then check the speed limiter.

## QUANTUM

:::image quantum The QUANTUM page
dest | Your destination | Plot your route in the game's Starmap first.
infos | The trip | Arrival, distance and fuel left.
route | Spooling and calibration | When both are full, you can jump.
saut | QUANTUM JUMP | Starts the jump. During the trip it becomes **CANCEL JUMP**, to be held down: you drop out where you are.
:::

## APPROACH

COCKPIT has two states. **Gear down: APPROACH. Gear up: FLIGHT.** The page follows your gear by itself, and the flight assists stay in the same place from one page to the other.

:::image approche The APPROACH page
scene | The descent | Your ship goes down toward the ground. Green, all good. Orange, slow down. Red, too fast.
sol | Distance to ground | Measured right under the ship.
descente | Descent | The further right the marker goes, the faster you're falling for your height.
contact | Contact and drift | The time before you touch down, and your sideways speed.
train | Gear and proximity | The gear light turns red if you forgot it.
lente | SLOW SPEED | On, the game slows you down while the gear is out. Turn it off to keep your speed.
boutons | For landing | AUTOLAND, VTOL, DOCKING, lights, and REFUEL AND REPAIR, which opens your mobiGlas.
:::

> [!attention] AUTOLAND
> The game is what lands the ship, and only above the pad you were given, under about 20 m. Higher up, Helm tells you to go down. If it doesn't take over below that, request landing again.

### On the HUD

The HUD puts two frameless scales on the game's screen: your approach speed on the left, your distance to ground on the right, and your altimeter underneath. They come up with the gear down, under 300 m, and fade away once you've landed.

You turn it on, place it and adjust it all in one place: **SETTINGS**, **Star Citizen**, **OVER THE GAME**. The game must be set to “Borderless”.

> [!attention] One limit
> The game only gives the distance right under the ship. Helm can't see a wall or another ship next to you.

# COCKPIT: power and combat

## POWER

:::image energie The POWER page
centrale | Power plant | Turns everything off or back on. Hold it down.
colonnes | The systems | Tap a square, or slide your finger: the column goes there. Tap its name just to select it.
plus | + and − | Adds or removes one step for the selected system.
maxi | MAX and MIN | Everything, or the minimum.
couper | TURN OFF | Shuts down the selected system.
defaut | DEFAULT | The game splits the power itself.
mien | MY SETUP | Your own split for this ship, chosen in HANGAR. A banner guides you, or everything goes with one tap if chained steps are on.
:::

- **REMAINING**, at the top right, tells you what hasn't been handed out yet, as in the game.
- Helm knows the height of the columns for most ships. In **HANGAR**, your ship, **Ship settings**, **POWER**, open **COLUMNS** once: in yellow, what the game usually turns on. Compare, correct, save.
- The game doesn't send its power levels: Helm works them out from what it has sent. The display is wrong? Hold your finger on the right square: it lines up, without sending anything to the game.
- Helm keeps two splits per ship: one in SCM, one in NAV.
- A number is missing to work out **REMAINING**? The page says which one: tap the message, it takes you to the right place. In **COLUMNS**, slide a line to change the order and sort them as in the game.
- Quantum, radar, coolers and life support: the game has no key for them yet. Their buttons say so when you tap them.
- Another button doesn't respond? Its key isn't set: **SET** takes you there.

## SHIELDS

:::image boucliers The SHIELDS page
mur | One side | Tap it to send more shield there: front, rear, left or right.
equilibre | BALANCE | Puts the same amount everywhere.
energie | Power | The shields' share, without changing pages.
:::

## WEAPONS

:::image armes The WEAPONS page
liste | Your weapons | Their state, and every fire group they're in. The active group is written at the top.
leurres | DECOY and NOISE | One shot per tap, with the game's original keys, H and J. How many are left is shown above.
tir | Firing aids | Gimbals, staggered and PIP lag.
missiles | Missiles | Mode, type, and how many go at once.
tourelles | Turrets | Take a turret, recenter it, stabilize it.
:::

**NEXT GROUP** stops at the last group, then goes back to the first. Just added one in the game? Hold your finger on the button: Helm forgets the old count.

## SYSTEMS

:::image systemes The SYSTEMS page
gros | The big four | Power plant, engines, shields and weapons. Hold down to turn off or back on.
petits | The rest | Green: all good. Orange or red: damaged or broken.
portes | Doors and locks | Lights, doors and door locks.
composants | Components | Locks your parts so nobody steals them.
:::

**LOCK** only stops other players: you can always open your own doors. The game doesn't tell Helm whether they're locked. So the screen shows the last command given, not what the game sees.

# COCKPIT: scanning and mining

## SCAN

:::image scan The SCAN page
signature | The signature | The number the game shows on a rock. Helm reads it off the screen, or you type it in.
zone | ZONE | To do once per station, cockpit or turret: with the mouse, on the game's screen, draw the box where that number appears.
resultat | The result | The ore, and how many rocks.
boutons | The scanner | Scan, scan mode, ping and angle. A long press on PING sends a charged ping, which reaches further.
auto | AUTO READ and CALLOUT | Helm reads without a touch, and Iris tells you what it is.
ou | WHERE TO MINE | Pick an ore: the places where it's found, with your odds.
cherche | WANTED | Check an ore: Helm lets you know when you come across it.
:::

## MINING

:::image minage The MINING page
roche | The rock | Mass, resistance and instability, read off the screen or typed in.
verdict | Breakable or not | And the power to aim for with your laser.
calcul | The details | Power you need, power you have.
gadget | GADGET | Which one helps with this rock.
equip | LOADOUT | Your ship, your lasers and your modules. The calculation depends on it: set it first.
minuteur | TIMER | Starts the Quantainium countdown. If it's already running, opens the timers window.
boutons | The laser | Mining mode, power, modules, fracture or extract.
largue | JETTISON CARGO | Red stripes: the cargo is gone for good. Hold it down.
:::

### What the top buttons say

- **?**: what you need for this rock, and what would help, with the shop. By voice: “Iris, what do I need for this rock?”
- **LASER OFF** or **LASER ON**: the game changes the resistance shown as soon as your laser touches the rock. Tell Helm which case you read the numbers in.
- **HEADS**: how many lasers fire together, if your ship has several.
- **ZONE**: one per station, drawn with the mouse. The window says which one you're setting, the pilot's or the turret's. Esc or right-click to stop drawing. Changed the game's field of view? Do it again.
- **RESISTANCE?**: the mass has been read, but not the resistance. Type it in, or wait: Helm reads again.

> [!attention] No rock info, in a turret
> No outline and no numbers, at the right distance? Turn the turret off and on again. It's a bug in the game.

### Timers

Quantainium becomes unstable, then it explodes. Start the timer as soon as you load some: it then shows at the top of every screen. Iris warns you at five, two and one minute.

- It counts 15 minutes. The game doesn't give the real time, and every bump shortens it: keep some margin. To change it, tap **15 MIN** in the window.
- **OTHER…** starts one for whatever you like, with its own name and length. Helm remembers them for next time.
- Five timers can run at the same time. They keep going if you close Helm.

## SALVAGE

The SALVAGE page picks the salvage head, sets the spacing of the beams, and starts fracturing or disintegrating. If you don't see it, tap **Activities shown**, to the right of the tabs.

# COCKPIT: on foot

It opens when you get up from the seat, and makes way for FLIGHT when you sit back down.

:::image pied The ON FOOT page
sante | Your health | And your heart rate.
corps | Your body and the air | Oxygen, temperature, hunger, thirst, pressure, gravity and radiation. When oxygen drops, how long it will still last at this rate.
statut | Your status | Money, CrimeStat, and what's in your blood.
zone | The area | Open, or armistice: no weapons there.
equip | Your gear | Flashlight, helmet, visor, mobiGlas, weapons and healing. HOLSTER puts away what you're holding.
emotes | Your emotes | Five shortcuts. ALL opens the list, and lets you pick your five. They go through the game's chat: its key must be set.
:::

# LOGISTICS

What you have, what you need to buy, what you can craft, and who trusts you. It's all on the same screen.

:::image stock LOGISTICS, open on STOCK
menu | The seven pages | STOCK, SHOPPING, TRADE, CARGO, CRAFTING, REFINERY and REPUTATION. The number on SHOPPING says what's left to buy.
partout | The search | Type a name, and Helm tells you where to buy it, where to sell it, whether you have any, and which blueprint uses it.
onglets | The views of STOCK | By resource, by place, your items, what you plan to take out, and what has moved.
totaux | The total | Everything you've noted down, in SCU.
outils | The tools | Transfer, take inventory of a place, export or import a spreadsheet.
ajouter | ADD and REMOVE | A resource, a place, a quantity. You can prepare several and confirm them all at once.
filtres | The filters | By category, by name or by quantity.
carte | A resource | Tap it: where it is, ± 1 SCU, move it, or set it aside to take out.
:::

## Where to buy, where to sell

Tap the search box, at the top right, and type a name: an item, a part, a commodity. Helm suggests the game's names from the first letters.

:::image recherche The search, here with “Iron”
partout | What you're looking for | Tap to change it. The cross clears it and takes you back to where you were.
puces | Where the answer is | The shops, your stock, the blueprints, the factions. The number says how many answers there are.
noms | The names found | Several items look alike? Tap the right one.
acheter | Where to buy it | The closest first, then from cheapest to most expensive.
vendre | Where to sell it | The closest first, then the one that pays best.
ajoute | Add to my list | The item goes to SHOPPING.
:::

A station's name opens what you've left there, a faction's name opens its reputation. Prices are reported by players on UEX: they may have changed.

## STOCK

Resources, down to a hundredth of an SCU. The game doesn't tell Helm about them: you're the one who notes them down.

To prepare a run:

1. Open a resource and tap **SEND OUT**. It's set aside, it stays in the stock.
2. In **OUTGOING**, select what you've actually loaded.
3. **CONFIRM OUTGOING**. The stock goes down.

### Your items

**ITEMS** shows what you've left in each station: weapons, armor, MedPens, food. Helm reads it from the game's log whenever you store, take back or buy something.

- It only knows what it has seen you do. It can't see an item stored before that.
- A number is wrong? Correct it with **−** and **+**. **START OVER** clears everything and begins again from today.
- After a big update, the game sometimes empties the stations. Helm tells you which version its records date from.

## SHOPPING

A single list for everything you need to buy.

:::image courses The list, and the trip
liste | To buy | Tap the box once it's bought. **−** and **+** change the quantity.
vivres | FOOD AND DRINK | Adds something to eat and drink, without choosing what.
ajouter | ADD | An item, a ship part or a resource.
total | The total | The distance to cover, and the money to plan for.
trajet | Your trip | The shops in the shortest order, starting from where you are.
article | An item | Tap it once you've got it: it's crossed off, and the next one shows up.
:::

- Parts marked “to buy” in HANGAR land here by themselves. So do the resources missing in PLANNER.
- You buy the item in the game: Helm sees it in the log, and crosses it off.
- When you reach a station, Iris reminds you what you were going to buy there. Once that's done, she announces the next stop.
- You're the one who sets the destination in the game. Helm never does.

## TRADE

What to buy, where, and where to sell it to earn the most with your ship.

:::image routes The routes near you
mode | PROXIMITY or GLOBAL | The purchases closest to you, worked out again when you move, or the best of all systems.
reglages | Your settings | Where you leave from, your ship and your budget: your balance, an amount, or no limit.
tri | The ranking | By profit per minute, or by profit alone.
retour | ROUND TRIP | When it's on, the way back counts too: what you bring back, and the time to return.
illegal | ILLEGAL | When it's off, forbidden goods don't show up.
route | A route | A commodity, the trip, how long it takes, what it earns.
fiche | The one you're looking at | Where to buy, where to sell, for how much, and what to bring on the way back.
preparer | SET UP | It moves to CARGO, which stacks the crates and counts the stops.
:::

- The time is an estimate: the trip with your ship's quantum drive, landing, loading and unloading crate by crate. A fight or a queue isn't counted.
- With ROUND TRIP, the profit and the time are those of both trips together. When nothing is worth bringing back, you return empty, and that time still counts.
- The number of SCU takes into account your hold, your budget, the seller's stock and what the buyer will still take.
- Prices are reported by players on UEX: check how old they are before betting everything. Your position and your balance stay on this PC.

## CRAFTING

Everything the game lets you craft: the recipe, what the quality of your materials changes, and the missions that give the blueprint.

:::image plans The CRAFTING page
vue | BLUEPRINTS and PLANNER | The items to craft, or your crafting list.
mes | My blueprints and Favorites | The ones you have, the ones you're after.
types | The type | Weapon, shield, armor, module…
plan | A blueprint | Tap it for its recipe. The star adds it to your favorites, the check mark says you have it.
tout | The shortcuts | The best quality in your stock, all at 1000, or the base item.
ressource | A material | Its quantity, the part it makes and what it affects. In yellow: what you're short of.
qualite | Its quality | Tap a number, or the keyboard to type another one. The ones in your stock are in green, with how much is left.
donne | What you get | The base item crossed out, yours next to it, and the difference. Green is better. Red is worse.
missions | The missions | Who gives it, and the rank you need.
:::

- A material with no quality chosen changes nothing: you see the base item.
- Some materials need a minimum quality: numbers that are too low are greyed out.
- Your choices stay on each item, even after a restart.

**My blueprints**, then **Find my blueprints**: Helm finds the ones the game has already given you. Search for an ore: you see everything it can be used for.

### Planning

1. In **PLANNER**, tap **ADD AN ITEM**, or **PLAN** on a recipe.
2. Choose how many you want.
3. Helm adds up the resources, takes off what you have in STOCK, and says where to buy or mine the rest.

Check a resource once you've gathered it elsewhere.

## REFINERY

Note down what you've put in for refining, or let Helm read the terminal's screen. It keeps track of the time, Iris lets you know when it's ready, and one tap moves the yield into your stock.

You can also say it: “Iris, add twelve SCU of titanium to Area18 stock”. The form opens already filled in, all you have to do is confirm.

## REPUTATION

One line per faction, one segment per rank. A faction with several ladders, like Covalex, has several lines.

:::image reputation The REPUTATION page
faction | A faction | Tap it to see its details on the right. Yours are at the top, then the ones you've already worked for.
trait | A rank | Tap the segment that matches your rank, and it's set.
rang | Your rank | And roughly how many missions before the next one.
barre | Your bar | Tap it where it stands in your mobiGlas.
ouvre | Next | What the next rank opens up for you: the missions, and the ones that give a blueprint.
compte | Counted by Helm | Your completed missions, with their points. The cross takes a mission off the count.
boutons | − RANK and + RANK | Go down or up one rank, whenever you like.
:::

- The game doesn't give your rank to any app. You set it once, then Helm adds the points of the missions you complete.
- It's an estimate. If it drifts away from your mobiGlas, correct it with one tap: the count starts again from there.
- A failed or abandoned mission isn't counted. Lower your rank by hand if the game lowered it.
- “Who was it for?”: two factions give a mission with the same name. Tap the right one.
- CRAFTING uses it to tell you which missions are open to you.

# LOGISTICS: cargo

The **CARGO** page of LOGISTICS: your hauling missions and your own goods, in the shortest order, with the hold packed so that the first delivery comes out first.

:::image cargo ROUTE: the stops and the hold
arrets | The stops | In order. Tap one to see the hold at that point.
vaisseau | The ship | The one you're flying. You can choose another one to prepare your route. If you then board a ship of 8 SCU or more, the route moves to that one, unless boxes are already aboard.
porte | The door | The side you load from: that's the green line. Automatic: its real doors when Helm knows them, otherwise the aisle between two holds, or the rear. Set it once for each ship.
soute | The hold | One color per destination, and one shade per commodity if there are several. The number is the stop where the box comes off.
tourner | Turn | A quarter turn with each tap.
caisses | The boxes | To unload, then to load, in the order you carry them. Tap a line to see it in the hold.
fait | DONE | The stop is finished, Helm moves on to the next one.
:::

**Left, right, front, rear**: the ship's own, when you're facing forward.

**BOX BY BOX** shows the box to carry in white, and see-through spots for the next ones.

## Your ship's holds

Each hold is drawn in its real place, with the gaps between them.

:::image cargo-soutes A ship with several holds
module | The module | The one that's fitted, for ships that have them. Helm starts with the one that carries the most.
nom | A hold's name | And its room, in SCU. Tap a hold to see it full size.
trait | The green line | The side you put its boxes in from.
vide | The gap | The aisle, where you walk.
:::

- **PUT NOTHING HERE**, when a hold is full size: Helm packs everything elsewhere. Handy to keep the Galaxy's elevator free, or the Ironclad's secure storage.
- A green line all around a hold: you can reach it from every side. That's the case for an open deck like the Nomad's, the arms of a Hull, or an elevator.
- A long ship, like the Caterpillar: its holds have letters. **A** is the furthest forward, so the nose, and **E** the last one at the rear.
- **DOOR** on Automatic: Helm uses the real doors when it knows them. Otherwise, choose the right side.
- Full size, “96 · MAX 24” means 96 SCU, with boxes of 24 at most.
- A very long gap is shortened on the drawing.
- For a few ships, like the 135c or the Retaliator, the position of the grids isn't known: they're drawn side by side.

## Your missions

:::image cargo-missions DELIVERIES: what you fill in
marchandise | The commodity | Read from the game when you accept the mission.
ramassage | The pickup | The game doesn't write it down: it's up to you. It applies to the whole mission.
livraison | The delivery | Read from the game. Between two systems, it only says “Nyx System”: choose the place.
taille | The boxes | How many, according to Helm. Tap to count them yourself, size by size.
ajouter | ADD | A haul of your own, without a mission.
:::

- For some missions, the game only gives the title. **SAY WHAT IT CARRIES** asks you for the commodity, the SCU and the places.
- One more mission along the way: the plan is redone, without touching what's already aboard.
- Too much for one go: Helm makes several trips.
- A box is in the way anyway? It tells you which one to take out and put back.

## Your own goods, without a mission

Tap **ADD**, in ROUTE or in DELIVERIES.

:::image cargo-transport A haul of your own
ramassage | The pickup | Only one per haul. It fills itself in if the commodity is in your stock.
marchandise | The commodity | From your stock, or typed in.
scu | The SCU | What goes to this destination.
livraison | The delivery | One destination per line.
caisses | The boxes | As big as your hold accepts. Tap to count them.
ligne | ANOTHER LINE | The same commodity somewhere else, or another one.
total | The total | If it's more than your hold can take, Helm makes several trips.
ajouter | ADD TO THE ROUTE | Your lines join your missions on the route.
:::

:::image cargo-caisses The boxes, size by size
compte | The count | And what's missing to reach your quantity.
completer | TOP UP | The rest, in the biggest boxes possible.
plus | + and – | One more box, or one less.
nombre | The number | Tap it to type it in.
tout | ALL IN 16 | Everything in that size, and the rest in smaller ones.
:::

- A grayed-out size doesn't fit in your ship's hold.
- For a haul of your own, the quantity follows the boxes. For a mission, the count must come out exact.
- Your stock doesn't move by itself: once it's delivered, move the line in STOCK.

The holds come from the FleetYards database. It doesn't say where the doors are. A box won't go where Helm puts it: set it down somewhere else, the route is still good.

Iris guides you too: [what you can say to her](#les-phrases-qu-elle-comprend).

# HANGAR

Your ships, bought on the website or in the game, the ones you're lent in the meantime, their loadout, and what you do with them.

## Filling it

1. Install the free extension **Star Citizen Hangar XPLORer** in Chrome, Edge, Brave or Vivaldi. Helm's installer opens its page at the end.
2. Go to the game's website, open **My Hangar**, let everything load, then click **Download JSON**.
3. Come back to HANGAR and tap **Take this file**.

Helm never connects to your account. It reads this file, and keeps it on this PC.

## Using it

| Tab | What it shows |
|---|---|
| FLEET | All your ships side by side, at the same scale |
| LIST | One ship at a time, with its details and its value |
| LOANERS | The ships the game lends you, and thanks to which one |
| BOUGHT IN GAME | Add a ship paid for in aUEC, with its price |
| SESSIONS | The summary of your play sessions |

A ship's page also shows **WHERE TO BUY IT IN GAME**, and **YOUR FLIGHTS WITH IT**: hours, flights, crashes and money earned.

You've flown several times in a ship that isn't in your hangar? Helm asks if it's yours. The game doesn't say so itself.

## The loadout

Open a ship, then **Loadout**. It's your notebook: the game doesn't tell Helm what's fitted.

:::image equipement The Loadout window
places | The slots | Tap one to choose a part, then say whether it's fitted or to buy.
bonus | BONUS | Mining ship: what your lasers and your modules really change.
stats | STATS | What your ship is worth with its parts.
acheter | TO BUY | Your shopping list, with the shop, the price and the total.
auto | Auto calc | Three loadouts suggested: balanced, break big, or fill fast.
:::

**Stock loadout** puts the page back as it was when you bought the ship. **Put mine back** undoes it. Nothing changes in the game.

## The ship's stats

In **Loadout**, the **STATS** tab adds up your parts: damage per second, shields, power, quantum drive and signatures. As soon as a part changes, it puts the ship side by side: **STOCK**, **FITTED** and **PLANNED**. Green means better than stock. Red means worse.

:::image stats The stats, with a shield planned
onglet | STATS | The ship's figures.
place | A slot | Tap it to try another part.
origine | STOCK | The ship as you buy it.
prevu | PLANNED | With what you've marked as to buy.
:::

To compare before you buy, tap a slot, then a part: **YOUR SHIP WITH THIS PART** shows only what changes, before and after.

- The figures of the parts come from FleetYards, the totals are worked out by Helm. Nothing is read from the game.
- **EM** and **IR**, with the ≈ sign, are a rough guide. In game, your signature follows your power distribution.
- A backup shield isn't counted: the game only powers a few of them at a time.
- Missiles aren't included in the damage per second.

## The ship's settings

Open a ship, then **Ship settings**: its name, your power, its cockpit screens and its hold. **COPY TO…** gives them to another ship, except the name and the hold.

- **ITS NAME**: Helm and Iris use it instead of the model. If you have two ships of the same model, the name only shows in HANGAR: in flight, the game doesn't say which of the two you're flying.
- The **START PAGE** tab: the COCKPIT page Helm opens when your ship has just started up.
- The **CARGO HOLD** tab, for a ship that hauls: the module that's fitted, as on the Galaxy, the door you load from, and the holds you put nothing in. LOGISTICS, **CARGO**, uses it.

### Its power

:::image vaisseau-energie The POWER tab
colonnes | The columns | Their height comes from your loadout.
pas | − and + | What you want to turn on. You can also tap the column.
gris | In gray | The game has no key for them yet.
mode | SCM and NAV | One split for each.
reste | REMAINING | What hasn't been handed out, according to the Star Citizen Wiki's database.
jeu | LIKE THE GAME | Forgets your setup.
:::

Once the ship is online, a banner guides you: one tap, one key in the game. Later, **MY SETUP**, in **COCKPIT**, **POWER**, gets you back there the same way.

The gray columns (radar, cooling, life support, quantum) have no key in the game: Helm sends nothing. Put in what you read in the game, in SCM and then in NAV, and **REMAINING** will be right, both here and in **COCKPIT**.

**COLUMNS** sets the height of each column, their order, and the squares the game turns on by itself when you bring the ship out, in SCM and in NAV. That's what **DEFAULT** goes back to, in **COCKPIT**.

**TOTAL POWER** is the number on the right, at the top of the game's power panel. Helm knows it from the power plant in your loadout. If it isn't right, tap it and give yours: it stays until you fit another power plant.

### Its cockpit screens

:::image vaisseau-ecrans The COCKPIT SCREENS tab
tableau | Your dashboard | Tap an empty spot to add a screen.
numero | NUMBER IN THE GAME | The one the game gives this screen, from 1 to 10.
page | WHAT YOU WANT ON IT | The page for this screen.
deplacer | MOVE | Changes its spot on the diagram.
:::

1. Arrange the screens as they are in your cockpit, then choose a page for each. **LEAVE IT ALONE** keeps it as it is.
2. The game doesn't offer these commands to Helm: they need a keyboard key. Set them in the game, under **Multi Function Displays**, then **TAKE** in **SETTINGS**, **Star Citizen**, **KEYBINDS**.
3. On board, **CHECK THE NUMBERS** selects the screens one by one. On the diagram, tap the one that reacted. You only need to do this once.
4. Once the ship is online, the banner guides you: one tap selects the screen, one tap puts its page up. **SKIP** skips a screen.

## At start-up

When you turn on a ship, a banner shows the systems turning green, one by one. Then comes your power, then your screens. Helm sends nothing to the game on its own.

## Chained steps

You can ask Helm to do it all in a row. Switch on **Enable macros**, in **SETTINGS**, **Star Citizen**, **GAME**. A single command from you then starts:

- **“Start-up protocol”**: the systems, your power, then your screens. Same after your **FLIGHT READY**, by touch in Helm. If it was turned on from the game, nothing is sent: the banner writes what would be set, for example “Weapons 1 · screens 1 and 3”, and offers you **SET IT ALL UP**.

- **The game's chat**: it hides at the end of your FLIGHT READY, only once per connection. Off at first: turn on **Chat hiding**, in the same place. It works without turning on macros. It needs its key, in **SETTINGS**, **Keybinds**, “Chat hidden in the game”. If the ship was turned on from the game, Helm doesn't touch it.

- **The landing request**: the gear comes out, and slow speed is turned off. Under 100 m, Helm offers to turn it back on. It doesn't do it without your answer.

The banner shows each step. **STOP**, or “Iris, stop”, stops everything.

> [!attention] The choice is yours
> The game's terms of service forbid macro software, without saying what counts as one. CIG hasn't clarified it yet. That's why this setting is off at first: the step-by-step banner does the same thing, one tap per command. Nothing aims, fires or flies for you.

Two settings apply to every ship, in **SETTINGS**: **Announce each system**, with Iris's alerts, and **Start it when the ship starts up**, with Fréquence Orbite.

## The end of a session

When you close Star Citizen, Helm shows the summary: money earned and spent, flight time, ships, and what went into your stock. One tap closes it. You'll find it again in **SESSIONS**.

**ALL TIME**, at the top right, adds up everything the game has kept in its logs: hours, launches, jumps, contracts, ships flown. The game doesn't write your deaths there: they've been counted since you got Helm.

# MAP

Stanton, Pyro and Nyx, their planets, their moons and their places. You also keep your own markers here.

:::image carte A system
systemes | The systems | Stanton, Pyro or Nyx.
planete | A planet | Tap it to see its moons, then a moon to see it up close. Slide your finger to turn it.
saut | A jump point | A tear, in the color of the system it leads to. Tap it to go through.
cherche | The search | A city, a station, an outpost, a planet or one of your markers.
filtres | FILTERS | Keep only the places where you can do what you're after.
liste | The list | What's in the area you're looking at. Tap a place: the map goes there.
:::

The beacon planted on a planet or a moon is its station: tap it, the map goes there. A small compass rose is a Lagrange point, circled when there's a station. The drawing of a system isn't to scale. **ASTEROIDS** shows or hides the belts and the rings. **YOU** marks where you are, when the game gives it.

The map opens on the planet or the moon you're at, and follows you when you move to another. If you've just touched it, it waits a minute.

## A planet or a moon

:::image astre A moon up close
lieux | The places | Each kind has its own drawing, the same as in the list: a ship's wheel for a city, a buoy for a station, a pennant for an outpost. A dot is a place with no room to write its name. An anchor is one of your markers. Tap one to select it.
nuit | DAY / NIGHT | Darkens the side where it's night.
plus | + 30 MIN | Moves time forward, to know whether it will be daytime when you arrive. **NOW** goes back to live.
fiche | The selected place | Its latitude, its longitude, and the time until night or day.
aller | GO | The distance and the heading, with a compass to follow.
position | MY POSITION | Your exact position, asked of the game.
retour | Back | To the planet, or to the whole system.
:::

- The pictures of the planets are read from your game, only once, and stay on this PC. Until then, or if the game isn't installed here, Helm draws them.
- Day and night are worked out by Helm: the game doesn't give them.
- **GO** measures from your exact position if you've asked for it, otherwise from the place you're at.

## The filters

Keep only the places where you can do what you're after: use a freight elevator, spawn a ship, sell your cargo…

:::image filtres The map filters
ouvre | FILTERS | Opens and closes the filters. The number says how many are on.
touche | A filter | Tap it to turn it on, and again to turn it off.
nombre | The number | The places that would be left with this filter added.
tout | SHOW ALL | Removes all the filters.
voir | SEE THE PLACES | Closes the filters and shows the list.
:::

- Several filters at once: the place must have them all.
- They apply to the planet, the moon or the system you're looking at. In a system, each planet says how many places it keeps.
- They're removed on their own when you close Helm.
- Tap a place: a line under its name says everything you'll find there.

Where it comes from: UEX, and the Star Citizen wiki for vehicles. Helm reads them again once a week, and when the game changes version. **Spawn a ship** is deduced: the cities, and the stations where you can sleep. If a place is wrong, that's probably why.

## The drawings on the map

Places read like beacons on a nautical chart. The same drawing is used in the list.

| Drawing | What it is |
|---|---|
| A ship's wheel | A city |
| A buoy | A station |
| A lighthouse | A comm array |
| A floating dock | A platform in orbit |
| A pennant | An outpost |
| A drill bit | A mine |
| Chevrons | A security post |
| A lantern | A shelter |
| A compass rose | A Lagrange point, circled if there's a station |
| An anchor | One of your markers, in its color |
| A black flag | Where you died |
| A tear | A jump point |

## Your exact position

The game only gives its position through a line in the chat, **/showlocation**. Tap **MY POSITION**: Helm types it for you, reads the answer, and puts you at the exact spot, with your latitude and your longitude.

- Only once per tap. Helm never does it on its own.
- **On foot, the Tab key** asks for it too, without looking at Helm. The key keeps its effect in the game. At the controls or with the chat open, it doesn't count.
- **Your in-game ping** asks for it too, on your keyboard, gamepad or joystick, just like Helm's PING button: one ping, one line in the chat. To turn it off: **SETTINGS**, **KEYBINDS**, **HELM**, **My position** card, **On every in-game ping**.
- **A button on your controller** can do it anywhere, without a ping. You choose it, like the key, in **KEYBINDS**, **My position** card. Pick a free button.
- If you're using the keyboard at that moment, your keystrokes don't end up in the chat: Helm holds them back, for about a second, then gives them back to the game.
- The game's answer replaces what you had copied.
- At the controls, Helm then moves your position along with your heading and your speed: it's marked “estimated”. On foot, it stays put until you ask again.
- A quantum jump clears it.

You can also type **/showlocation** yourself: Helm reads it the same way. You can turn this off in **SETTINGS**, **Star Citizen**, **OVER THE GAME**.

The rotation of Nyx I and Fuego isn't known yet. Stay in the same spot and ask for your position twice, ten minutes apart: Helm measures it.

## Going to a marker

Choose a marker or a place on the ground, then **GO**. The bearing, an arrow and the distance show at the top of the game's screen.

- It works on a planet or a moon, on the ground as well as above it. In space, it's a little different: see right below.
- At the controls only. On foot, the game doesn't tell Helm where you're looking: nothing shows on the game's screen. The bearing and the distance stay on the MAP, from the last position read.
- **STOP** removes it. Its place and its size are set in **OVER THE GAME**.

## A marker in space

A wreck, a meeting point, far from any planet: tap **HERE**, the marker keeps the exact spot. Its card says how far it is from the nearest jump destination.

- **To go back**: open the marker, **GO**, and jump to the destination Helm gives you.
- **When you drop out of quantum**, the distance updates by itself, roughly. **Send a ping**: Helm reads your exact position, and tells you where to look, for example “8° from CRU L4, toward Daymar”.
- **Fly straight for a few seconds, then ping again**: with two positions, Helm knows your real course. “On course”: keep going. “Off course”: turn toward what it shows, fly on, and ping again.
- **On the game's screen**, a target replaces the ribbon. Its dot lights up when your course leads to the marker.

The ping is the game's own: on your keyboard, gamepad or joystick, which Helm reads from your profile, or Helm's PING button. If it can't find it: **SETTINGS**, **KEYBINDS**, **HELM**, **My position** card, then **SET**. MY POSITION does the same.

In space, the game doesn't tell Helm where your ship is pointing. So the target doesn't move when you turn: it changes with each ping. The distance to a planet is counted from its center.

## Your quantum trip

The MAP draws your trip, from departure to arrival, with the time left.

- **With a route set in the Starmap**, the game says where you're going: the trip shows as soon as calibration starts.
- **Without a route**, the game only gives the distance, and only once you've left. During calibration, the MAP tells you so. Helm looks for what lies at that distance from your departure, and draws the trip as soon as you jump. It writes “probably” when an asteroid is at the same distance.
- **If it can't find it**, tap MY POSITION during the jump: your position gives your direction, and so the arrival. If Helm doesn't know where you left from, it takes two, a few seconds apart.

When you come out of a jump point, the MAP switches to the new system by itself.

## Your markers

A cave, a wreck, a good spot for ore: drop a marker, it stays on the map.

| Button | What it does |
|---|---|
| HERE | A marker where you are, on the ground or in space. Helm asks the game for your position first |
| BY HAND | You type the latitude and the longitude |
| PASTE | Picks up a marker a friend sent you, or the line the game copies when it gives your position |
| The pencil | Changes its name, its color or its place |
| The bin | Deletes it. Helm asks you to hold the button |
| The two sheets | Copies the marker as one line, to paste into Discord |

Your markers stay on this PC. Only what you copy leaves it.

## Where you died

As soon as your health drops to zero, a black flag with a skull plants itself at the last known place, with the time. If someone revives you on the spot, it goes away. Died several times in the same place: a single flag, with the count. The place: your exact position if Helm had read it, otherwise the place or the planet the game named. When you're back, a banner tells you, and **MAP** takes you there. **GO** gives the heading, if the place is known.

The last three stay, for a day at most. They're at the top of **MY MARKERS**, where you can clear them.

## Your cargo route

Prepare it in [CARGO](#logistique-cargo), then tap **ON THE MAP**: each stop has its number, and the one you're heading to is in yellow. **ROUTE**, on the right, shows or hides them.

# KEYBINDS

The keys, on Helm's side and on the game's side. The screen is in **SETTINGS**, **Star Citizen**, **KEYBINDS**.

:::image touches The KEYBINDS screen
helm | HELM | The keys Helm sends for its buttons.
binds | MY BINDS | Helps you redo your keybinds after a reset, section by section. **SEARCH** finds a command by its name or its button.
manettes | CONTROLLERS | All your controllers, axis by axis. The test finds an axis that drifts or moves on its own, and gives the deadzone to set.
profil | GAME PROFILE | All your keys in the game, with a search and the conflicts.
reprendre | TAKE FROM PROFILE | Fills in Helm's keys with the game's.
groupe | A group | The number says how many are set. Tap to see the details.
:::

- To change one of Helm's keys, tap its pencil, then press the key: Helm writes it down.
- **Optional**: the command is already on your controller. An extra keyboard key would be useful to Iris and to Helm's buttons.
- The CONTROLLERS test takes a minute and a quarter at most. It uses the same words as the game's options: “Deadzone Joystick Z Axis”, 0.21.

> [!attention] A key in Helm must exist in the game
> Helm presses the key, the game responds to it. If you change a key in the game, take the profile again in Helm.

# SETTINGS

| Section | What you do there |
|---|---|
| Star Citizen, GAME | The connection with the game, and how the ship is shown |
| Star Citizen, KEYBINDS | [The keys](#touches) of Helm and of the game |
| Star Citizen, OVER THE GAME | Messages, Iris's eye and the approach on the game's screen |
| Star Citizen, CLIPS | [Recording your game](#clips-video), and where the videos go |
| Iris, ASSISTANT | Her personality, the microphone, and what she's allowed to do |
| Iris, VOICE | The voice, its volume and its effects |
| Iris, ALERTS | Everything that warns you: flight, health, fuel, temperatures |
| Iris, MY PHRASES | Your own voice commands |
| Head tracking | Move the game's view with your head |
| My apps | Connect Discord and Spotify, and the radio |
| General | Helm's screen, its size, the language, the theme, the screensaver, starting with Windows |
| Tablet and phone | Helm on a device at home |
| Helm | Update the game data, export your settings, measure what Helm takes from the PC, the logs, and this help |

A setting isn't clear? Turn on **Explanations under settings**, in **General**.

## The language

Helm speaks French or English: its screens, its help, Iris, the radio and the voice commands. You choose when you install it, then whenever you like in **SETTINGS**, **General**, **Language · Langue**. Helm restarts, and your settings don't move.

Iris's recorded lines and the Fréquence Orbite episodes are different in each language. If they're installed, Helm downloads the ones for the new language at that point.

## Game data

Prices, shops, blueprints, ships, ores, map: Helm checks them at every launch, then every day, and whenever the game changes version. It only takes what has changed, and tells you. You have nothing to reinstall.

Most of this data comes from the Star Citizen wiki. When it isn't answering, FleetYards takes over for blueprints, missions, factions and ship power. Everything else keeps its last data, and it all goes back to the wiki as soon as it answers.

Iris's voices and the Fréquence Orbite episodes work the same way, if you've installed them. Without Internet, Helm starts with what it already has.

**A new version of Helm?** At startup, it checks the list of its versions on GitHub. If there's a newer one, a window tells you what's changed. **UPDATE** downloads it, closes Helm and opens the installer; **LATER** brings it back at the next startup. Nothing installs by itself, and nothing shows up while the game is running. To check for yourself, or to stop being told: **SETTINGS**, **Helm**.

After a game update, Helm also compares your keys and your ships with what they were. Some keys are gone? A banner tells you, and **VIEW** gives the list, with the button you had. Your keys are compared once you've launched the game again; the ships' data follows a few days later. You'll find it all in **SETTINGS**, **Helm**, **What changed**.

To do it right away: **SETTINGS**, **Helm**, **GAME DATA**, **Update**. You can also see there where each list comes from, and how old it is.

## The screensaver

When you stop touching Helm, animated scenes take over the screen. Touch anywhere to come back: that first tap doesn't trigger anything.

- It never shows while Star Citizen is running. In another full-screen game, the picture freezes.
- It makes no sound. Iris and Fréquence Orbite carry on.
- In the **Iris is watching you** scene, her iris opens when she speaks.
- In **General**, choose the scenes, the wait, or use your own picture or video. **Nothing** turns it off.

@groupe Iris

# Talking to Iris

Iris is your onboard assistant. She reacts to what happens to you, answers your questions and carries out commands. She has a temper of her own: be polite.

## Talking to her

- **By voice**: always start with “Iris”. “Iris, gear down”, “Iris, where can I buy a Torrent three?”
- **By touch**: tap her name, in the right-hand column, then speak.
- **To quiet her**: “Iris, stop”.

Without her name, no command is sent. You can chat with your crewmates in peace, and even talk about her: “the subtitles of Iris” isn't meant for her.

Her eye is in the right-hand column. It comes alive when she speaks.

A green dot next to her eye means she's listening. Your voice stays on your PC, and nothing is recorded. Your words only leave it if you've linked her to [an AI elsewhere](#parler-a-iris-ou-tourne-son-ia).

## Less of her, or more

| You want | Do this |
|---|---|
| Her to be quiet for half an hour | Tap SHH while she's speaking |
| To cut her voice, but keep her bubbles | A tap on her eye, or say “Iris, hush”. She still obeys. Another tap, or “Iris, speak”, brings it back. SETTINGS, Iris, ASSISTANT: a button on your joystick can do it too |
| Her to answer faster | SETTINGS, Iris, VOICE: download the Recorded lines |
| To give the graphics card back to the game | SETTINGS, Iris, VOICE: Leave the graphics card to the game. With the Recorded lines, she keeps almost all of her voice |
| To turn her off | Long press on her eye, or “Iris, go to sleep”. To wake her, long press: asleep, she can't hear anything anymore |
| To hear her without her bubbles | SETTINGS, Iris, ASSISTANT: Her subtitles. Her questions still show |
| See her portrait in her bubble, instead of her eye | SETTINGS, Iris, ASSISTANT: In her bubble |
| To change her personality | SETTINGS, Iris, ASSISTANT: Temperament |
| Her to obey only you | SETTINGS, Iris: teach her your voice, one minute of reading aloud |

## Where her AI runs

When Iris has no line ready, an AI helps her: it understands a badly worded command, or finds what to answer you. Nothing more. The voice is still Iris's, made on your PC.

The choice is in **SETTINGS**, **Iris**, **ASSISTANT**, **She answers you freely**.

| Where | What it does |
|---|---|
| This PC | The local AI, on your graphics card. Nothing leaves the machine |
| Other machine | Another PC at home runs it, with Ollama or LM Studio, and your graphics card stays with the game. **HOW TO** gives the steps. Nothing leaves your network |
| Online | Your ChatGPT, Mistral, Claude or OpenRouter account |

**Online, it costs money, and it's at your own risk.** Before linking anything, Helm explains what it costs.

- You choose your limit: 30, 100, 300 or 1000 requests a day. Beyond it, Iris goes back to her own lines until tomorrow.
- ChatGPT and OpenRouter are linked on their page, in your browser. Mistral and Claude need a key, to be made on their site.
- Your sentence goes to them, with Iris's temper and her story. Never your position, your ship, your handle, your character's past, or what's said in Discord.
- OpenRouter also has free models. They're slower, limited to 50 requests a day, and whoever lends them can keep your sentences.
- **DISCONNECT** erases your key from this PC. To cancel it everywhere, delete it on their site too.

## Your character

Tell Iris who you are in the game: she uses it when you talk, and she brings it up when the flight is calm.

1. The sheet opens by itself the first time Helm starts, and the first time a new version starts if it's still empty. Three times at most. Otherwise: **SETTINGS**, **Iris**, **ASSISTANT**, then **You**, and **Write my character's lore**.
2. Date and place of birth, job, military service, what you like to do, and your story in your own words. Fill in what you want. Your real birth year becomes the game's: 1992 gives 2922. The day and the month are optional.
3. **CONFIRM**, preferably with the game closed. The AI on your PC reads your story, then Iris records the voice for each line. Allow a few minutes. You won't see what comes out of it, it's a surprise.

- Without the **Local AI** module, Iris uses your answers, but not the story you wrote. Once the voices are recorded, you can turn it off: she says her lines anyway.
- Star Citizen is running? Choose **WHEN I CLOSE THE GAME**: Helm gets to it by itself at that point. If you start the game again halfway through, it stops, and finishes next time.
- You don't like a line? “Iris, don't say that again”. It won't come back.
- You can quiz her: “Iris, where was I born?”, “Iris, how old am I?”
- Your story stays on this PC. In front of your crewmates, when EXTERNAL is open, Iris only talks about it if you've allowed it.
- Did you change her temperament, or “You are”? Open your story and confirm it again.
- On your birthday, if you're in a Discord voice channel, Iris opens EXTERNAL, tells your crewmates and sings you a song. Only once, for less than a minute, and “stop” won't help. You don't want it? Turn it off beforehand, under your date of birth.

## Her anecdotes

When you get somewhere, or during a long quantum jump, Iris sometimes tells you what she knows about the place: where its name comes from, what was there before.

- Never during a fight or an approach, and never the same one twice in two weeks.
- You can turn this off in **SETTINGS**, **Iris**, **ALERTS**: **Anecdotes about places**.

## Her name

At start-up, Helm shows “I.R.I.S. · prototype”. Ask her what her name means, whether her papers are in order, or whether she's the one they're looking for on the radio: she always has an answer, not necessarily the right one.

If you've renamed her, she doesn't talk about it anymore.

## Her little game

Iris is hiding a little game: a letter to decipher, and choices to make. It really changes how she behaves with you, little by little: we're talking dozens of hours of play. Wary at first, she may end up trusting you. Or not.

- It all starts with the label stuck on her card, in the right-hand column. Tap it, or say “Iris, show me the label”.
- The letter takes several evenings of play to read. Are you stuck? Listen to what she says when the flight is calm.
- A choice is final. To do it all over again: **SETTINGS**, **Iris**, **ASSISTANT**, **START FROM SCRATCH**. She keeps her flight memories.
- Whatever you choose, she always carries out your orders and always warns you of danger.
- If you've renamed her, the label disappears, and the game with it.

## Your missions

You track a new contract in your mobiGlas: Iris reads its title and tells you what she thinks of it. An objective completed: she announces the next one.

- The title is read just as the game writes it, so in English if your game is in English.
- Time is limited? She says so, then warns you fifteen and five minutes before the end.
- Too many boxes for your ship? She tells you that too.
- The objective is somewhere else? She gives the next destination. You're the one who sets it in the game.
- To stop her talking about them: **SETTINGS**, **Iris**, **ALERTS**, **Missions**.

## Before takeoff

If you request takeoff without having refueled or with a damaged hull, she tells you and doesn't request anything. Answer “make the request”, or tap ATC a second time, to leave anyway.

You turn on the engines in a station? She looks at what you're carrying, and tells you if you're missing something to eat and drink, a MedPen, spare ammo or a multitool. Only once per departure. You can answer:

- “I'm not going far”: she drops it.
- “I'll buy some there”: it goes on your shopping list.
- “It's in my bag”: she takes your word for it. The game doesn't tell Helm what's at the bottom of your bag.

Each reminder can be turned off separately: **SETTINGS**, **Iris**, **ALERTS**.

## Before you leave

Write your little list in **SETTINGS**, **Iris**, **ASSISTANT**, **Before you go**: put your gear away, sell, charge a stick. Iris reminds you of it once, when you close the game.

# What she understands

Always start with “Iris”. You can say the same thing in other words: she understands most ways of putting it.

- **She asks you a question**? Answer without saying her name again, within twenty seconds.
- **Two commands in one sentence**? She does the first one, then asks you about the second. One yes, one command.
- **A command didn't work**? She watches what the game does, and tells you when it didn't follow.

## The ship

| Say | What happens |
|---|---|
| “gear down”, “gear up” | The gear moves |
| “turn on the ship”, “turn off the ship” | Everything turns on, or everything turns off. “shut everything down”, “cut the systems” and “cut the power” turn it off too |
| “engines off”, “engines on” | The engines only. Same for the shields and the weapons |
| “my setup”, “use my settings” | Your power split for this ship, in SCM or in NAV. Same as **MY SETUP**, in **COCKPIT** |
| “start-up protocol” | If the ship is off, it turns on. If it's on, she checks everything. With chained steps, she also sets your power and your screens |
| “are we good to go?” | She looks at your fuel, your hull and your systems, and shows them at the top of the screen |
| “request takeoff”, “request landing” | The request goes to the station |
| “request the loading area” | The request goes to the station |
| “land the ship” | The game's Autoland, above your spot, under 20 m |
| “handbrake on”, “handbrake off” | The handbrake |
| “open the doors”, “close the doors” | The doors and the ramps |
| “lights on”, “lights off” | The lights |
| “lock the doors”, “unlock the doors” | The door locks. Same for the components |
| “nav mode”, “SCM mode” | The flight mode |
| “exit scan mode”, “exit mining mode” | Back to flying |
| “quantum mode” | The quantum drive gets ready, without jumping |
| “quantum jump”, “cancel the jump” | The jump starts, or stops |
| “open the starmap” | The game's Starmap |
| “request docking” | The request goes to the station or the ship |
| “cruise mode” | Cruise turns on or off |
| “radada mode”, “radada off” | Flying right above the ground |
| “default view” | The camera goes back to where it was at first |
| “camera 3” | The camera goes to that position. The name you gave it works too: “landing camera” |
| “save this view as position 2” | The current angle is saved in that slot |
| “night vision on”, “night vision off” | Night vision |

## Combat and mining

| Say | What happens |
|---|---|
| “power to weapons”, “power to shields”, “power to engines” | The power moves |
| “balance the power” | Default split |
| “shields to the front”, “balance the shields” | The shields follow |
| “combat mode”, “missile mode” | The mode changes |
| “one more missile”, “one less missile” | How many go at once |
| “launch a decoy”, “launch a noise” | One shot per request |
| “staggered fire on”, “gimbals on” | The firing aids. Same to turn them off |
| “scan mode”, “mining mode”, “salvage mode” | The mode changes |
| “send a ping” | A ping |
| “where can I mine Quantainium?” | The places where it's found, with your odds |
| “what do I need for this rock?” | What you're missing to break it, and where to buy it |
| “what can we find in Nyx?” | The ores of a system or a place |

## Missions and timers

| Say | What happens |
|---|---|
| “read me the mission” | The title, the objective, how far along you are |
| “where do we go now?” | The next step of your mission, or of your shopping |
| “how much time is left on the mission?” | The time before the contract ends |
| “start the timer” | The Quantainium countdown |
| “20 minute timer for the Savrilium” | Another one, with its own length |
| “how much time is left on the timer?” | The time left |
| “restart the timer”, “stop the timer” | It starts over, or it stops. Several are running? She asks which one |
| “stop all timers” | All of them at once |

## The cargo route

| Say | What happens |
|---|---|
| “next stop”, “where are we going?” | The place, and what to do there |
| “what do we load here?” | What comes off and what goes on |
| “where do I put the boxes?” | The first spot, and the screen shows it |
| “next box” | The spot after that |
| “it's loaded”, “it's delivered” | The stop is finished, she says the next one |
| “how many stops are left?” | The ones that remain, in order |
| “show the cargo”, “show my deliveries” | The screen opens |
| “take the Caterpillar”, “take the ship I'm flying” | The route is worked out with its hold |
| “with the cargo module”, “without a module” | For ships that have them |
| “we load from the rear”, “we load from every side” | This ship's door |
| “put nothing in the top hold”, “I can't use hold C” | That part stays empty, for this ship. Say front, rear, left, right, top, or its name on the drawing |
| “put nothing in this part” | The one you've just tapped on the drawing |
| “use the top hold again”, “use all the holds” | They're in use again |
| “add 40 SCU of Quartz for Baijini Point” | The delivery joins the route. The pickup is where you are, or say “from Lorville” |
| “add a delivery” | The window opens, you fill it in |
| “cancel the last delivery” | She removes the last one you added |

If she's missing something, the window opens with what she understood, and nothing is added without you. “Add 12 SCU of titanium to Area18 stock”, without “for” or “delivery”, is your stock.

When you arrive, she says what there is to do. You can turn this off in **SETTINGS**, **Iris**, **ALERTS**, “Your cargo route”.

## The map and your markers

| Say | What happens |
|---|---|
| “show me Daymar”, “where is Lorville?” | The MAP screen goes there, and she says where it is |
| “update my position”, “show me where I am” | Helm asks the game for it, and the MAP goes there |
| “where are we?”, “what's my location?” | She tells you the place the game gives, without opening the MAP |
| “drop a marker here” | It's placed at the exact spot. If the game doesn't answer, the window opens and you give the position |
| “drop a marker here, call it the hideout” | Same thing, with its name |
| “show me the hideout” | She knows your markers |
| “guide me to Lorville”, “start tracking to the hideout” | The heading and the distance, if you're on the same planet, and the arrow on the game's screen |
| “stop tracking”, “stop guiding me” | The arrow goes away |
| “where did I die?”, “guide me to my body” | The black flag on the MAP, or the heading to get back there |

“Open the starmap” is still the game's Starmap.

## On foot

| Say | What happens |
|---|---|
| “flashlight on”, “helmet on” | The gear follows |
| “heal me” | You take out your healing item |
| “how much oxygen do I have left?” | Its level, and how long it will last if it's dropping. The game gives the oxygen in your blood, not the supply in your suit |
| “take out the multitool”, “draw my pistol” | You take the item |
| “holster my weapon” | What you're holding goes back where it belongs |
| “open the mobiGlas” | It opens |

## Music, Discord and Helm

“My statistics”, “how many hours have I played in total?”: your numbers since the very beginning. “What did the patch change?”: your keys, your ships and the blueprints since the last game update.

| Say | What happens |
|---|---|
| “pause”, “play”, “next song”, “previous song” | The music follows, through Windows controls: no need to connect your account |
| “play the playlist” and its name | The Spotify window opens. Tap the one you want |
| “play the radio”, “turn off the radio” | Helm's radio |
| “mute my mic”, “unmute my mic” | Your Discord mic |
| “clip that”, “keep the last two minutes” | Helm's [clips](#clips-video) keep what has just happened. If they're off, “clip that” asks Discord to do it |
| “start recording”, “stop recording” | Helm records live |
| “turn up the music”, “turn down the game”, “mute Discord” | The volume moves. Same for the radio, her voice or the whole PC |
| “volume up” | She asks which one |
| “show logistics”, “show the cockpit”, “show the PC” | The screen opens |
| “show the power”, “show crafting”, “show the controllers” | The page opens, wherever it is in Helm |
| “open the map”, “show my markers” | The MAP screen, or the list of your markers |
| “where can I buy a Torrent three?” | The closest shop, and the price |
| “don't say that again” | Her last line won't come back |
| “hush”, “speak” | She goes quiet and still obeys, then she speaks again |
| “go to sleep” | She turns off. Long press on her name to wake her |
| “be quiet for ten minutes” | Same as hush, then her voice comes back by itself |
| “my shopping list” | What you still have to buy, and where to start |
| “show the trade routes”, “what's the best trade route?” | The TRADE page opens |
| “add three MedPens to my list” | It's noted |
| “I got the MedPens” | It's crossed off |
| “next shopping stop” | The next shop, by the shortest way |

She also understands other common words: “launch a decoy” or “drop flares”, “show the keybinds” or “show my binds”.

Is a phrase missing? Add your own in **SETTINGS**, **Iris**, **MY PHRASES**.

@groupe Around the game

# Discord

Connect your account in **SETTINGS**, **My apps**, **DISCORD**: Helm guides you in four steps.

- **MIC, SOUND and LIVE** are always on the right, whatever the screen.
- **Tap the Discord card** to see who's talking, change channels, or write in the game's chat.
- **Go Live** needs a shortcut: set the same one in Discord and in Helm.

## EXTERNAL

EXTERNAL lets your crewmates hear Iris. They can talk to her and she answers them, but she only obeys you. You need a virtual audio cable on the PC: Helm's installer offers VB-CABLE, and the Discord settings in Helm say whether it's there.

The **♪** button, next to it, lets them hear your music and the radio.

- **Your side, their side**: two separate volumes. You turn down Spotify for yourself, they still hear it the same. It's all set in **SETTINGS**, **My apps**, **DISCORD**.
- **Someone's talking**? The music gets a little quieter on their side, then comes back up gently.
- **A crewmate has had enough**? They say “Hey Iris, cut the music”. It's the only thing she does for them.

# Music and radio

## Spotify

Connect your account in **SETTINGS**, **My apps**, **SPOTIFY**. The top bar controls the music, and tapping the title opens your playlists. In that window, **OPEN SPOTIFY** shows the song in the app. The music gets quieter by itself when Iris speaks or during a fight.

## Fréquence Orbite

Helm's radio: newsflashes, fake ads and little stories, between two songs. It needs Spotify.

1. Check **Fréquence Orbite radio** while installing Helm: the episodes download along with it. New ones arrive by themselves, at launch.
2. Start your music. An episode plays every two or three songs.
3. **SKIP** skips the episode.

It follows your game: land somewhere, and it may talk about it at the next song.

# Helm on a tablet

The same Helm, in the browser of a tablet or a phone, on your home network.

| Your device | What you need |
|---|---|
| iPad, iPhone | iPadOS or iOS 16.4, or later |
| Android | Android 5 or later, with Chrome 94 or later |

## Adding it

1. On the PC: **SETTINGS**, **Tablet and phone**, turn on sharing. Windows asks whether to let Helm through: accept.
2. Tap **Show the QR code**.
3. With the device, scan the code and open the link.
4. A tablet is held sideways. A phone, whichever way you like.

Then add Helm to the device's home screen: it opens full screen, like an app.

## On a phone

The display changes: one page at a time, with big buttons, like a cockpit screen.

- **◀** and **▶** go from one page to another. Swiping sideways does the same.
- Tap the page's name to see the whole list, and hide the ones you don't use.
- The first time, Helm asks which way you hold it: upright, sideways, or both.

## Several screens at once

- Each screen shows the page you want: COCKPIT on one, HANGAR on the other.
- The PC is the only one that talks to the game. The same button tapped on two screens at the same time is only sent once.
- On the tablet, tap **SCREEN**: it follows the game, or it stays on your page.
- **SCREEN** also opens this help, and sets the size of the buttons.
- Iris, the microphone, the keybinds and the settings stay on the PC.

> [!attention] At home only
> The connection isn't encrypted. Don't turn it on over a hotel's or a friend's Wi-Fi.

# Over the game

Iris's lines, alerts and Helm's messages can show up on the game's screen, then fade away.

1. Set Star Citizen to **Borderless**, in its graphics options.
2. In **SETTINGS**, **Star Citizen**, **OVER THE GAME**, turn it on.
3. Slide the block where you want it on the thumbnail, and choose the size and the transparency.

The mouse goes right through: you can click in the game even while a message is showing. Nothing appears in your screenshots or your screen shares.

**Iris's eye** can sit there on its own, at the size and in the place you like. Say “Iris, head-up” to make it appear, “Iris, hide the head-up” to remove it. Give it two or three spots, and she moves from one to the next on her own when things are calm. Always there, or only when she speaks. Her subtitles show underneath if you turn them on here: they're separate from the ones in her bubble in Helm.

The approach can show there too: [the HUD](#cockpit-voler). It's turned on and placed here. Same for the heading to a marker on the [MAP](#carte).

# Video clips

Helm can record your game, without any other software. It's off by default: turn it on in **SETTINGS**, **Star Citizen**, **CLIPS**.

- **CLIP** keeps what has just happened, up to five minutes back. You choose how much.
- **RECORD** records live, until you tap the button again.

Both buttons show up in the right-hand column. You can also give them a keyboard key or a button on your controller, or ask Iris.

## Where the videos go

In **Videos**, **Helm**, or in the **output folder** you choose. If it stops responding, because a drive was unplugged for example, the video goes to the original one and Helm tells you.

When a video is finished, a banner shows at the top of Helm. Tap it: the folder opens, with the video already selected.

## What you see

- **The game**: its window, and nothing else.
- **The game's screen**: everything that shows on it, with Helm's HUD. Another window open on top of it will be there too.

## What you hear

| The sound | In the video |
|---|---|
| The game | Yes, with what players near you say in the game |
| Iris, the stations and Fréquence Orbite | Yes |
| Your voice | Only what you say to Iris |
| Discord and Spotify | Never |

Each of the “yes” sounds can be turned off in the settings.

> The video is encoded by your graphics card. If the game loses frames, lower the **Quality** or the **Picture height**, or switch to 30 frames per second.

# Head tracking

Helm can follow your head and move the game's view, with an infrared clip or a simple webcam.

1. Open **SETTINGS**, **Head tracking**, and turn it on.
2. Look straight ahead and tap **CENTER**.
3. A movement goes the wrong way? **Invert a movement**.

In flight, **RECENTER** stays in the right-hand column.

@groupe Troubleshooting

# It's not working

## Helm and the game

| The problem | What to do |
|---|---|
| GAME CLOSED | Star Citizen isn't running |
| GAME LOADING | Nothing to do: Helm connects as soon as you're in the game |
| TELEMETRY OFF | In the game, on the Comms page of the options: set Game Telemetry to Yes |
| CONNECTION LOST | Helm tries to reconnect by itself. If it goes on, restart the game |
| PASSPHRASE | Open the game's options, Comms page, and create the passphrase. Helm picks it up by itself |
| Data comes in, but the buttons do nothing | Game Telemetry Actions must be set to Yes |
| Only one button does nothing | Its key isn't set: SETTINGS, Star Citizen, KEYBINDS, then TAKE FROM PROFILE |
| The ship won't move forward anymore | Check the brake first: press X. Then the speed limiter. Then KEYBINDS, CONTROLLERS: an axis marked MAX is pressing the brake nonstop |
| Helm misreads the numbers on screen | Redo the ZONE, tighter. Also try, in the game's graphics options, Film Grain and Motion Blur on No, and Chromatic Aberration at 0 |
| The game loses the keyboard when you touch Helm | SETTINGS, General: Leave the keyboard and mouse to the game |
| Helm opens on the wrong screen | SETTINGS, General: Helm's screen |
| A screen looks wrong | SETTINGS, Helm: Reload the interface |
| TAKE FROM PROFILE finds nothing | Your game profile is brand new: redo your keybinds in MY BINDS first |
| You want to uninstall Helm | At the end, it asks what to delete: your settings, Iris's models, or nothing |

## Iris

| The problem | What to do |
|---|---|
| She doesn't hear anything | SETTINGS, Iris, ASSISTANT: choose the right microphone, then “Can she hear you?” |
| She doesn't react | Start with her name. Also check that her dot is green |
| She says she isn't sure it's your voice | Move closer to the microphone, or lower the strictness in her settings |
| She's listening to the TV, a phone or someone next to you | SETTINGS, Iris, ASSISTANT, “Ignore distant voices”: tap Measure my voice |
| She wakes up at the sound of the keyboard, or misses the start of your sentences | SETTINGS, Iris, ASSISTANT, “Noise filter strictness”: Strict for the noise, Lenient if she misses you |
| She talks too much | SETTINGS, Iris, ASSISTANT: Chattiness |

## Everything else

| The problem | What to do |
|---|---|
| No processor temperature | Open HWiNFO, with Shared Memory Support checked. Its free version turns it off after 12 hours |
| HWiNFO stays open when you close Helm | PC screen: tap **Set up again**, only once |
| The tablet or the phone can't find Helm | The device must be on the same network as the PC, and Windows must let Helm through |
| The tablet shows CONNECTION LOST | It comes back by itself as soon as the Wi-Fi or Helm is back |
| Messages over the game don't show up | The game must be set to “Borderless” |
| The ship sinks on its own | SETTINGS, Star Citizen, KEYBINDS, CONTROLLERS: the test says which axis drifts, and which deadzone to set |
| The music gets quieter by itself when someone speaks | That's Discord's Attenuation. In Discord: Settings, Voice & Video, Attenuation at 0% |
| A planet on the MAP doesn't have its real surface | Helm draws it until it has read its picture from the game. It needs Star Citizen installed on this PC, and a few minutes the first time |
| A clip is silent, or won't save | SETTINGS, Star Citizen, CLIPS, Right now: Helm says what's in the way. The game must be running, and its window must not be minimized |
| EXTERNAL is gone | Helm no longer sees a virtual audio cable. It comes back as soon as VB-CABLE is there |

## If the game slows down with Helm

Most of the time, the game is already using the whole graphics card and leaves nothing for anyone else. The most effective fix is to limit its frames per second, a little under what your PC usually manages.

1. With an NVIDIA card, open the **NVIDIA Control Panel**, then **Manage 3D settings**, **Program Settings** tab.
2. Choose Star Citizen in the list.
3. Set **Max Frame Rate** to **On**, at 60 for example, then **Apply**.
4. Restart the game.

In Helm, you can also:

- turn on **Leave the graphics card to the game**, in **SETTINGS**, **Iris**, **VOICE**: she then only says her recorded lines, and writes the AI's answers;
- turn off **Local AI**, or not install it;
- lighten or turn off the [video clips](#clips-video), if you've turned them on.

Helm never changes these settings for you.

To find out whether Helm is the cause, or whether your PC heats up because of it, open **SETTINGS**, **Helm**, **Diagnostic report**:

1. Tap **Start** a minute or two before opening the game. Helm shows you the list of what it's about to collect, and reads nothing before you agree. Then play as usual. Half an hour is a good length. The recording stops by itself after an hour.
2. Tap **Stop**. Helm puts together a page that first says how heavy it is and what to do. Below, it compares the PC's load with its own, shows the temperatures, and goes into detail part by part and screen by screen. At the end, it gives your hardware (processor, memory and its speed, graphics card and its driver), your Helm settings and its latest logs: that's what we need to help you.
3. **Open** shows it. **Save** puts it wherever you like, to attach it to a Discord message for example.

Your name, your folders, your passwords and what you say aren't in it. Nor is anything the game sends, frames per second included. Helm never sends this file itself.

Still stuck? **SETTINGS**, **Helm**, **Open logs**. The helm.log file says what got in the way. Neither your passwords nor what you say to Iris are written there.

# What Helm doesn't do

- **It doesn't play for you.** One tap or one phrase, one command. The only exception, if you turn it on: [chained steps](#hangar-les-etapes-enchainees), which you start yourself. No automation.
- **It doesn't read the game's memory** and doesn't change any of its files. It uses the telemetry Star Citizen offers in its options.
- **It doesn't send your data.** Your voice, your game, your videos and your stock stay on your PC.
- **It doesn't eject and doesn't trigger the self-destruct**, even if you ask Iris.

Helm is free, independent and unofficial. It is neither approved nor supported by Roberts Space Industries or Cloud Imperium Games.
