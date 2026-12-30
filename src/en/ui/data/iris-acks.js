// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Réponses d'Iris quand une commande est partie (écrites d'avance, jamais d'IA).
// Pour chaque commande : une douzaine de phrases à elle. S'y ajoutent parfois une tournure d'entrée ou
// de sortie selon son caractère (ACK_WRAP) : plus de 30 formulations par commande, et elle évite de
// répéter ce qu'elle vient de dire. « ~ » en tête : réplique taquine, jamais en caractère militaire.
// {c} = comment elle t'appelle.

import { HOP } from "./iris-jouees.js";

export const ACK_WRAP = {
  elegante: {
    pre: ["Of course.", "With pleasure.", "Right away, {c}.", "Understood.", "Here we go.", "For you, always.", "Copy that, {c}.", "As you wish."],
    post: ["Anything else?", "I'll stay alert.", "At your service.", "I'm keeping watch.", "I'll keep you posted.", "All is in order.", "I'll handle the rest."],
  },
  piquante: {
    pre: ["Yeah, yeah.", "Since you insist.", "Obviously.", "Me doing the work. Again.", "Fine.", "You're lucky I like you.", "Sure thing, boss.", "Fine, I'm on it."],
    post: ["You may thank me.", "Don't get used to it.", "Easy.", "Do note how quick that was.", "And without complaining. Almost.", "You owe me one.", "I'm too nice."],
  },
  militaire: {
    pre: ["Copy.", "Affirmative.", "Roger that.", "Copy.", "At your command.", "Order received.", "Executing."],
    post: ["Executed.", "Complete.", "Set.", "Confirmed.", "Awaiting orders.", "Done."],
  },
};

// Fâchée (humeur au plus bas) : elle obéit quand même, toujours, mais du bout des lèvres
export const ACK_SULK = ["Done.", "There you go.", "It's done. Happy now?", "Hm. Done.", "If I must.", "Yes.", "All set.", "Done. Still sulking.", "There. Smile not included.", "Executed. Coldly."];

// Le jeu a refusé la commande
export const ACK_REFUSED = ["The game won't allow it, for now.", "Not possible right now.", "It's not going through, the game won't have it.", "The ship turned it down, {c}.", "The ship doesn't want to. Not now.", "Negative, the game's blocking it.", "Can't be done in this situation.", "The game says no. It wasn't me, promise.", "Command rejected by the ship.", "It's stuck. Try again in a moment."];

export const ACKS = {
  v_deploy_landing_system: ["Landing gear down.", "I'm lowering the gear.", "Gear coming down.", "Legs are out.", "Landing gear deployed.", "The gear's on its way down.", "Gear down, ready for touchdown.", "Landing struts deployed.", "Gear's out, we can set down.", "Wheels down.", "~The little paws are out.", "~Gear down. Try to hit the pad this time."],
  v_retract_landing_system: [`~${HOP}`, "Landing gear up.", "I'm raising the gear.", "Gear coming up.", "Gear stowed.", "Landing struts folded.", "The gear's on its way up.", "Gear's up, we're more aerodynamic now.", "Legs tucked in.", "Gear up and locked.", "Gear retracted.", "~The little paws are nice and warm.", "~Gear up. We finally look like a ship."],
  v_open_all_doors: ["I'm opening the doors.", "Doors open.", "Doors opening.", "The doors are sliding open.", "Everything's open.", "Doors and ramp open.", "Access open.", "Opening everything up.", "Doors unlocked and open.", "~Doors open. Let in whoever you like, but wipe your feet.", "~Welcome aboard, everyone."],
  v_close_all_doors: [`~${HOP}`, "I'm closing the doors.", "Doors closed.", "Doors closing.", "The doors are sliding shut.", "Everything's closed.", "Access closed.", "Ramp and doors shut.", "Closing up behind us.", "Doors shut.", "~Doors closed. Drafts are really not my thing.", "~There. Now it feels like home."],
  // Verrous : le jeu ne dit pas s'ils ont changé, elle ne l'affirme donc pas
  v_lock_all_doors: ["I'm locking the doors.", "Doors locking."],
  v_unlock_all_doors: ["I'm unlocking the doors.", "Doors unlocking."],
  v_lock_all_ports: ["I'm locking the components."],
  v_unlock_all_ports: ["I'm unlocking the components."],
  v_lights_on: ["Lights on.", "Turning on the headlights.", "Light.", "Headlights on.", "Exterior lighting active.", "Now we can see something.", "Floodlights on.", "High beams.", "Exterior lights on.", "~Light. So much for going unnoticed.", "~Lights on. Smile for the camera."],
  v_lights_off: ["Lights off.", "Turning off the headlights.", "Lights cut.", "Headlights off.", "Exterior lighting off.", "Going dark.", "Floodlights off.", "No more light out there.", "~Lights off. Stealth mode.", "~Pitch black. We're playing ghosts."],
  v_toggle_docking_request: ["Docking request sent.", "I'm sending the docking request to the target.", "Docking request transmitted.", "Docking requested.", "Docking request on its way.", "Asking to dock.", "The docking request is out.", "Request relayed to the target.", "~Docking request sent. Nice and gentle on the approach, okay?"],
  v_atc_loading_area_request: ["Loading area requested.", "I'm asking them for a spot to load.", "Loading area request sent.", "Request sent: we need a cargo platform.", "I've asked for the loading area.", "Request passed on. They're assigning us a spot.", "~Loading area requested. You're the one carrying the boxes."],
  v_master_mode_set_nav: ["NAV mode.", "Switching to NAV.", "Navigation.", "Navigation mode active.", "NAV engaged.", "Shifting to NAV.", "Cruise mode.", "Weapons at rest, we're traveling.", "Navigation, quantum's within reach.", "~NAV mode. Toys away.", "~Navigation. The journey, not the brawl."],
  v_master_mode_set_scm: ["SCM mode.", "Switching to SCM.", "Shifting to SCM.", "SCM active.", "Space combat mode ready.", "Back to SCM.", "SCM engaged.", "Time to maneuver.", "SCM, shields and weapons available.", "~SCM. Ready to throw some elbows.", "~SCM mode. I sense things are about to heat up."],
  v_set_guns_mode: ["Combat mode. Weapons ready.", "Weapons ready.", "Weapons mode.", "Cannons ready.", "Armament active.", "Switching to combat.", "Weapons online.", "Ready to fire.", "Weapon systems active.", "Combat mode engaged.", "~Weapons ready. Show them.", "~Cannons ready. Try hitting something other than asteroids."],
  v_set_scan_mode: ["Scan mode.", "Scanner ready.", "Scanner active.", "Switching to scan mode.", "Scanning.", "Detection in progress.", "Scanner mode.", "Sweeping the area.", "Sensors in scan mode.", "~Scan mode. Let's see what's hiding.", "~Scanner ready. I'm all eyes."],
  v_set_mining_mode: ["Mining mode.", "Mining laser ready.", "Switching to mining.", "Extraction mode.", "Mining active.", "Mining head ready.", "Laser ready, watch the heat.", "Mining mode engaged.", "Ready to fracture.", "~Mining mode. The rocks had better behave.", "~Mining. Easy on the power."],
  v_set_salvage_mode: ["Salvage mode.", "Salvage ready.", "Switching to salvage.", "Salvage systems online.", "Salvage heads active.", "Salvage engaged.", "Ready to scrape some hulls.", "Salvage mode active.", "~Salvage. The wrecks are ours.", "~Salvage mode. Waste not, want not."],
  v_set_flight_mode: ["Flight mode.", "Back to piloting.", "Resuming flight.", "Piloting mode.", "The controls are yours.", "Flight mode active.", "Normal flight.", "Back at the controls.", "~Flight mode. Your move.", "~Back to serious business."],
  v_toggle_qdrive_engagement: ["Quantum jump engaged.", "Quantum engaged.", "We're jumping.", "Jump initiated.", "Quantum drive engaged.", "Here we go, time to jump.", "Quantum jump.", "Quantum's running, hang on.", "Quantum departure.", "The jump begins.", "~Quantum. See you later, rest of the universe.", "~Jump initiated. Don't touch anything during the trip."],
  v_set_quantum_mode: ["Quantum mode.", "Quantum drive ready.", "Switching to quantum mode.", "Quantum warming up.", "Quantum mode active.", "Pick your destination.", "Quantum spooling up.", "Ready to target a destination.", "~Quantum mode. Tell me where we're off to.", "~Quantum ready. The universe is only waiting for us."],
  v_invoke_ping: ["Ping sent.", "Radar ping.", "Radar pulse.", "Sweeping.", "Ping away.", "Pulse sent.", "Radar sweep.", "Ping's out, I'm listening.", "Waiting for the echo.", "~Ping. Knock knock, who's there?", "~Pulse sent. Subtlety: zero."],
  v_starmap: ["I'm opening the map.", "The map is yours.", "Map open.", "~The map. Don't get lost in it."],
  v_light_amplification_on: ["Night vision.", "Amplification on.", "Night vision active.", "Lighting up the canopy.", "Light amplification.", "Night vision running.", "We can see in the dark.", "~Night vision. No more excuses for missing the pad."],
  v_light_amplification_off: ["Night vision off.", "Amplification off.", "Night vision disabled.", "Back to normal.", "Amplification cut.", "End of night vision.", "~Night vision off. Your eyes thank you."],
  toggle_flashlight: ["Light.", "Done.", "Flashlight.", "Light.", "Flashlight toggled.", "There's your flashlight.", "Flashlight.", "~Flashlight. Mind the monsters.", "~Light. Caves, consider yourselves warned."],
  toggleEquipHelmet: ["Helmet.", "Done.", "Helmet toggled.", "Your helmet.", "Helmet, taken care of.", "Helmet adjusted.", "Done with the helmet.", "~Helmet. Your hair is safe.", "~Helmet. It suits you, between us."],
  visor_wipe: ["Visor clean.", "Cleaning the visor.", "Visor wiped.", "Good as new.", "Much better view.", "Visor clear.", "Quick wipe.", "~Visor clean. Keep your fingers off it.", "~All clean. What exactly were you doing with it?"],
  mobiglas: ["MobiGlas.", "There's your mobiGlas.", "MobiGlas toggled.", "Your mobiGlas.", "Done.", "MobiGlas screen.", "~MobiGlas. Contracts again?", "~MobiGlas. Don't spend all night on it."],
  v_vtol_on: ["VTOL on.", "Vertical mode.", "VTOL engaged.", "Vertical thrust.", "Engines vertical.", "VTOL running.", "Vertical takeoff ready.", "~VTOL. We're playing helicopter."],
  v_vtol_off: ["VTOL off.", "Back to normal thrust.", "VTOL disabled.", "End of vertical mode.", "Engines in normal position.", "VTOL stowed.", "~VTOL off. We're an airplane again."],
  v_ifcs_vector_decoupling_toggle: ["Decoupled.", "Decoupled mode toggled.", "Decoupling toggled.", "Decoupled flight.", "Flight assist toggled.", "Inertia is all yours.", "~Decoupled. Try not to spin out.", "~Decoupled. Show me your moves."],
  v_flightready: ["Systems coming online.", "Ready to fly.", "Starting up the ship.", "Everything's lighting up.", "Systems online.", "Engines warming up.", "Start-up sequence.", "The ship is waking up.", "Main power.", "Powering up.", "~Flight ready. Finally, some action.", "~Systems running. The coffee too, I hope."],
  // Énergie
  "pw.wpn": ["Power to weapons.", "More juice to the weapons.", "Weapons take priority.", "Power to the cannons.", "Weapons come first.", "Power shifted to armament.", "Cannons fully juiced.", "~Power to weapons. Make them dance.", "~Weapons maxed out. Shoot straight."],
  "pw.shd": ["Power to shields.", "Shields reinforced.", "Shields take priority.", "Shields get the power.", "Covering ourselves.", "Power shifted to shields.", "Defense reinforced.", "~Shields first. Wise decision.", "~Shields maxed out. I'm fond of you."],
  "pw.eng": ["Power to engines.", "More thrust.", "Engines take priority.", "Power to the thrusters.", "Picking up speed.", "Power shifted to propulsion.", "Thrusters juiced up.", "~Engines maxed out. We're off.", "~More thrust. Hang on."],
  "pw.reset": ["Power rebalanced.", "Default power distribution.", "Everything's balanced.", "Power distributed.", "Back in balance.", "Power evened out.", "~Balance restored. Like me, almost."],
  // Boucliers, missiles, à pied, musique
  "shields.front": ["Shields to the front.", "All to the front.", "Front protection.", "Shields forward.", "Facing the enemy.", "Front reinforced.", "Frontal shield.", "Armoring the front.", "Nose protected.", "Shields up front.", "~Shields up front. We're charging in.", "~Everything forward. Charge!"],
  "shields.back": ["Shields to the rear.", "All to the rear.", "Rear protection.", "Shields aft.", "Covering our backs.", "Rear reinforced.", "Armoring the rear.", "Tail protected.", "Shields behind us.", "Back covered.", "~Shields behind us. Running away in style.", "~Rear armored. An elegant retreat."],
  "shields.left": ["Shields to the left.", "All to the left.", "Protection on the left.", "Shields on the left flank.", "Armoring the left.", "Left flank reinforced.", "Shield to port.", "Left side covered.", "Left protected.", "Shields on the left side.", "~Hard left. The shields, I mean.", "~Left flank armored. Show them that profile."],
  "shields.right": ["Shields to the right.", "All to the right.", "Protection on the right.", "Shields on the right flank.", "Armoring the right.", "Right flank reinforced.", "Shield to starboard.", "Right side covered.", "Right protected.", "Shields on the right side.", "~To the right. Your best side.", "~Right flank armored. Let them try."],
  "brake.on": ["Brake set.", "Setting the brake.", "Parking brake set.", "Holding still.", "Ship immobilized.", "Holding position.", "Brake engaged.", "Position held.", "Full stop.", "It's on tight.", "~Brake set. Are we camping?", "~Hold still. Smile."],
  "brake.off": ["Brake released.", "Letting off the brake.", "Parking brake off.", "Ship's free.", "We can move.", "Brake's off.", "It's loose.", "Free to maneuver.", "Leaving position.", "No more brake.", "~Brake's off. Onward.", "~It's loose. Easy does it, though."],
  "shields.reset": ["Shields balanced.", "Shields distributed.", "Equal protection everywhere.", "Shields evened out.", "Default shield distribution.", "Shields all around.", "Uniform protection.", "Shields recentered.", "Shield balance.", "~Shields balanced. Ready for anything.", "~Same everywhere. Nobody gets jealous."],
  "missiles.mode": ["Missiles.", "Missile mode.", "Launchers ready.", "Missiles ready.", "Lock available.", "Missiles online.", "Ready to lock on.", "Launchers active.", "Missiles armed.", "~Missiles. Choose your target well.", "~Missile mode. This is going to be loud."],
  "missiles.type": ["Missile type changed.", "Different missile.", "Changing missiles.", "New type selected.", "Next missile.", "Different model.", "Type changed.", "Switching ammo.", "Missile selected.", "~Different missile. Just as explosive."],
  "missiles.more": ["One more.", "One more missile.", "Salvo increased.", "Loading another.", "Another one.", "Plus one.", "Salvo reinforced.", "One missile added.", "Twice as many reasons to run.", "~One more. How greedy."],
  "=media_next": ["Next track.", "Next.", "Changing tracks.", "On to the next.", "Next one up.", "Skipping.", "Here's the one after.", "Track change.", "~Next. Didn't like that one, huh?", "~Skip it."],
  "=media_prev": ["Previous track.", "Previous.", "Going back.", "One track back.", "Let's hear it again.", "The one before.", "Back to the last song.", "~Previous. You liked it that much?", "~Here we go again."],
  "musique.pause": ["Paused.", "Pause.", "Pausing.", "Music paused.", "Quiet time.", "It's on pause.", "~Paused. And I was enjoying it."],
  "musique.lecture": ["And we're back.", "Playing.", "The music's back.", "Starting it up again.", "Sound's back on.", "And off it goes again.", "~Back on. The silence was getting to me."],
  "=media_play": ["Done.", "Music.", "Playback toggled.", "Music, taken care of.", "Music toggled.", "Sound.", "Playing.", "There you go.", "~Music. I'll hum along with you.", "~Silence or a party, your call."],
  tool: ["Multitool.", "There's your multitool.", "Multitool in hand.", "Tool ready.", "Multitool out.", "Your tool.", "Tool in hand.", "The multitool is yours.", "~Multitool. Always tinkering.", "~Tool ready. Fix things, don't break them."],
  heal: ["Patching you up.", "Healing.", "Injection.", "Getting you back on your feet.", "Healing in progress.", "Medication administered.", "Stitching you up.", "Shot's done.", "Medicine injected.", "You'll be fine.", "~Healing you. Again. Are you doing this on purpose?", "~Healing. Stop getting yourself hurt."],
  w1: ["Primary weapon.", "Rifle in hand.", "Primary weapon ready.", "Your rifle.", "Primary out.", "Rifle ready.", "Weapon in hand.", "Primary.", "~Primary weapon. This'll shake things up.", "~The big guns."],
  w2: ["Secondary weapon.", "Secondary in hand.", "Secondary weapon ready.", "Secondary.", "Second weapon.", "Secondary out.", "Backup weapon ready.", "~Secondary weapon. Plan B.", "~Secondary. Always have a backup plan."],
  w3: ["Pistol.", "Sidearm.", "Pistol in hand.", "Pistol ready.", "Your pistol.", "Sidearm out.", "Pistol out.", "~Pistol. Small but effective.", "~Pistol. For close conversations."],
  // Utilitaires
  "util.center": ["View recentered.", "It's recentered.", "Recentered.", "Eyes front.", "View back to center.", "Head recentered.", "~Recentered. Where exactly were you looking?"],
  "util.clip": [`~${HOP}`, "Clip saved.", "It's in the can.", "Got the clip.", "Moment saved.", "Clip kept.", "~Clip saved. That one, we're showing people.", "~In the can. For posterity."],
};
