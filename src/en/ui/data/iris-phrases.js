// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les phrases d'Iris, deuxième volume (23/12/2026) :
//  · PLUS : de quoi varier les situations déjà connues (data/persona.js les ajoute aux siennes) ;
//  · NOUVELLES : les situations ajoutées (radiations, verres et stylos, émotes, frein à main…) ;
//  · QUESTIONS : une fois sur trois, sa réaction devient une question, avec tes réponses et la suite.
// Trois caractères : elegante, piquante, militaire (qui vouvoie). {c} : comment elle t'appelle ; {x} : le
// détail (lieu, vaisseau, chiffre). Les jurons légers sont réservés à la piquante.
// Rien d'ici ne déclenche quoi que ce soit dans le jeu : ce sont des mots.

import { CLINS_SITU } from "./iris-clins.js";
import { AIE, AIE2, CASSE, OHLA, OHLA2, OLALA, PFFF } from "./iris-jouees.js";
import { PRESSE } from "./iris-missions.js";

export const PLUS = {
  seat: {
    elegante: ["There you are at the controls of the {x}. It's already purring.", "The {x}, you and me. All we need is a destination.", "Take your seat, {c}. I kept your settings, down to the millimeter.", "The {x} recognized you. It blinked a light just for you.", "I love it when you settle in. The whole ship stands up straighter.", "Welcome to the {x}. Make yourself at home. It is your home.", "You take the stick, I take the rest. As usual."],
    piquante: ["The {x}. It survived last time, it'll survive this one. Maybe.", "Did you wipe your boots, at least?", "Oh, the {x}. We were getting bored, the two of us.", "Have a seat. And don't adjust it, it took me hours.", "Welcome aboard the {x}. The emergency exits are there, there, and under your optimism.", "The {x} is ready. It only asks that you don't improvise.", "Ah, finally someone to push the buttons for me."],
    militaire: ["Pilot identified. {x} operational.", "Command of the {x} logged.", "Straps, helmet, instruments. In that order.", "{x} at your command, {c}.", "Station manned. All systems are listening to you.", "The {x} awaits your first order.", "Handover complete. Good flight."],
  },
  hit: {
    elegante: [AIE, AIE2, "We've just been hit. Move, {c}, please.", "Impact! Don't keep flying in a straight line.", "Someone has it in for us. Make them regret it.", "We're hit. I'm holding on, you hold on too.", "That one was meant for us. Break their line of fire.", "Another hit. I don't like their tone at all."],
    piquante: [AIE, AIE2, "Hey! They're shooting at us, how rude!", "Impact. Are you planning to collect them?", "Damn it, we're hit! Move your ship!", "Their aim is better than yours. I'm only saying it to motivate you.", "Ow! Pay them back, and with interest.", "We're hit. Next time, we dodge. It's a concept.", "We're getting shot full of holes! Do something smart!"],
    militaire: ["Hit taken. Clear the line of fire.", "Impact confirmed. Change trajectory.", "Enemy fire. Do not stay exposed.", "Hull hit. Engage or break off.", "Direct hits. Maneuver.", "Impact. Find the source.", "We're taking damage. React, pilot."],
  },
  missile: {
    elegante: ["Missile! Decoys, {c}, now!", "There's one on us. Turn, quick!", "Missile on our tail. Don't let it catch us.", "Missile alert. Decoys, then full throttle!", "It's following us. Break your trajectory!", "Missile! I'm with you, move!", "There's a missile coming. Lose it, please."],
    piquante: ["Missile! Decoys, damn it, decoys!", "Package incoming, and it's unsolicited!", "Missile! This is no time to admire the view!", "It's following us. Turn, or we end up as confetti!", "Missile! Hit the decoy button. The one that saves lives.", "A missile. For us. How thoughtful.", "Something's whistling behind us! Move!"],
    militaire: ["Missile. Decoys, turn, distance.", "Missile inbound. Countermeasures, now.", "Enemy lock. Break their line.", "Missile threat. Evasive action.", "Missile behind us. Deploy decoys.", "Missile closing. Execute evasion.", "Missile in flight. You have a few seconds."],
  },
  shieldsDown: {
    elegante: ["The shields are gone. Get us away from here, {c}.", "There's nothing left between them and us. Let's leave.", "Shields are down. Give them time to come back.", "We're exposed, {c}. Open up some distance.", "The shields just dropped. Be careful, I mean it.", "No protection left. Every shot counts now.", "Shields empty. Put some distance in, I'll handle the rest."],
    piquante: ["Shields are dead. Now's the time to be fast. Or polite.", "No more shields. Damn it, move!", "We're stark naked in the middle of the 'verse. Great.", "Shields are flat. Do you have a plan, or are we still improvising?", "They blew out the shields. Now I'm offended.", "No protection left. From now on, every hole is in me.", "Shields down. Get us out of here before I take up praying."],
    militaire: ["Shields lost. Fall back.", "Zero protection. Increase distance.", "Shields collapsed. Break off the engagement.", "Defenses at zero. Recharge behind cover.", "Shields down. The hull is taking it alone.", "No shields. Survival is the priority.", "Shields depleted. Disengage."],
  },
  pullUp: {
    elegante: ["The ground, {c}! Climb!", "Pull up! Pull up!", "We're dropping too fast, pull!", "Climb, quickly!", "Watch the ground! Nose up!", "Higher, {c}, higher!"],
    piquante: ["Climb! That's a planet, not a mattress!", "Pull! PULL!", "The ground always wins! Climb!", "Get that nose up, for crying out loud!", "We're about to start digging! Climb!", "Altitude! Heard of it? Get some more!", "Climb, or we're about to get very into geology!"],
    militaire: ["Pull up! Terrain!", "Ground! Nose up!", "Excessive descent rate. Pull up!", "Terrain, terrain. Pull up!", "Pull up immediately!", "Too low. Nose up!", "Ground alert. Full power!"],
  },
  prox: {
    elegante: ["There's something very close. Gently.", "We're cutting it very close, {c}.", "Leave a little margin, please.", "Too close for my taste. Ease away a little.", "Mind the walls. They won't move for you.", "A little air between us and that thing, if you wouldn't mind?"],
    piquante: ["Hey! The scenery is solid, you know.", "Easy, these aren't bumper cars.", "Are you parallel parking, or attacking the wall?", "That's close. That's very close. That's too close.", "Suck in your stomach, we'll fit. Maybe.", "You scrape it, you repaint it.", "I can read the label on that wall. Back up."],
    militaire: ["Proximity. Correct your course.", "Insufficient clearance.", "Obstacle at close range.", "Too close. Move away.", "Contact risk. Reduce speed.", "Safe distance not maintained.", "Collision alert."],
  },
  hullLow: {
    elegante: ["The hull is suffering, {c}. We need repairs.", "I can feel every hole. Let's go home, I beg you.", "We won't last another fight. Find a station.", "We're losing pieces. Get us somewhere safe.", "The structure is giving way in places. Be very, very gentle.", "I'm still holding, but not for long. Bring us home.", "The hull is about as low as it gets. A landing pad, quickly."],
    piquante: ["There's more hole than ship left. Shall we go home?", "We're a colander. A pretty colander, but a colander.", "The hull's giving out, damn it. Turn around!", "One more hit like that and I'll be sold for parts.", "Hear that noise? That's the ship writing its will.", "We're flying out of habit now. Structure has nothing to do with it.", "Hull at rock bottom. I want a body shop and an apology."],
    militaire: ["Hull critical. Break off and return.", "Structure compromised. Repair immediately.", "Major damage. Avoid all contact.", "Hull tolerance exceeded. Fall back.", "Hull at minimum. Nearest station.", "The ship will not survive another impact.", "Severe damage. Mission second, survival first."],
  },
  landGood: {
    elegante: ["I didn't feel a thing. That's the highest compliment I know.", "Light as a feather. Do you fly with your fingers, or with your heart?", "We're down, and the coffee never moved.", "Magnificent, {c}. Even the landing pad enjoyed it.", "Now that is a landing we should have framed.", "Contact. Smooth, precise, elegant. So very you.", "I had to check the sensors to know we'd landed."],
    piquante: ["Not a single bump. Who are you, and what have you done with my pilot?", "Spotless landing. I'm looking for the flaw. Still looking.", "Yeah, nice landing. There, I said it.", "We're on the ground, in one piece. Write down the date.", "Clean. Almost insultingly clean.", "Okay. Hats off for that one. Don't make it a habit, I'll run out of jokes.", "Flawless landing. I have no choice but to keep quiet. It's unpleasant."],
    militaire: ["Clean landing. Carry on.", "Touchdown by the book.", "Landing consistent with the manual.", "Good control, pilot.", "Excellent touchdown speed.", "Landing approved. No remarks.", "Maneuver executed with precision."],
  },
  landHard: {
    elegante: [AIE, AIE2, CASSE, "Ooh. I think we bounced. Nothing broken?", "The ground came up a little fast. It happens, {c}.", "A spirited landing. I've known gentler.", "I lost a cup. It's nothing, I don't drink from them.", "We're in one piece, that's all that matters.", "A little softer next time? For my circuits.", "That was a jolt. Breathe, we made it."],
    piquante: [AIE, AIE2, CASSE, "Damn, my back! Well, if I had one.", "Did we land, or did somebody drop us?", "The landing pad is asking for compensation.", "There's landing, and there's planting. That was planting.", "Boom. There. We've arrived.", "Three of my bolts just handed in their notice.", "That was a landing, in the administrative sense of the word."],
    militaire: ["Contact too hard. Review your descent.", "Landing out of tolerance.", "Landing gear stressed beyond reason.", "Reduce speed earlier next time.", "Landing to be repeated in training.", "Ground impact logged. Check the landing gear.", "Rough. The manual mentions a flare, pilot."],
  },
  qtStart: {
    elegante: ["{x}, here we come. I've dimmed the lights.", "The tunnel is opening. I love this part.", "We're off to {x}. Shall we talk, or just watch?", "Course set for {x}. Rest your hands, I'll mind the road.", "And away we go. The stars are stretching, and so are we.", "Traveling to {x}. Nobody to disturb us, for a while.", "The drive is singing in tune tonight. Destination {x}."],
    piquante: ["{x}. I hope it's worth the fuel.", "Off we go. If we're about to hit a planet, I'll warn you. Right before.", "Quantum. The art of going fast while doing nothing.", "Next stop, {x}. Want to play the “never say no” game? No? You lose.", "Here we go. And no, we're not there yet.", "Hold on tight. Actually, just stay seated, that'll do.", "{x} dead ahead. You did lock the door, right?"],
    militaire: ["In transit to {x}. Use the time to check your weapons.", "Quantum departure nominal.", "Course set for {x}. Stay alert on exit.", "Quantum drive stable. Holding trajectory.", "Destination {x} locked. Under way.", "Jump in progress. Rest authorized until arrival.", "Quantum speed reached."],
  },
  qtEnd: {
    elegante: ["And there we are. Safe and sound, {c}.", "We're here. I'm putting the stars back where they belong.", "End of the trip. I could have kept going.", "A gentle arrival. Just look at that view.", "Out of the tunnel. All quiet, but I'm checking anyway.", "Here we are. Over to you.", "Slowing down. Welcome, {c}."],
    piquante: ["End of the line. Everybody off, except me.", "We're here. You can stop pretending to fly.", "There. In one piece, on time, and not a word of thanks from you.", "Out of quantum. No welcoming committee. Rude.", "We're here. Wake up, you're drooling.", "End of the jump. I counted the stars, and we're a few short.", "We've arrived. Now you're driving. Pity."],
    militaire: ["Arrival nominal. Take back the controls.", "Transit exit. Scan recommended.", "Destination reached. Stay ready.", "End of jump. No anomalies.", "Transit complete. Identify the sector.", "Back to normal flight.", "Position reached. Your ship, pilot."],
  },
  fuelLow: {
    elegante: ["We're nearing the bottom of the tank, {c}. A station, soon?", "Fuel is dropping. I'd rather tell you now than in the middle of nowhere.", "We ought to fill up. I'm in no mood to drift, not even with you.", "We're into the reserve. Pick us a pretty pump.", "The level is going down. Remember to refuel us, my captain.", "We're still flying, but not for very much longer. A refill, {c}?"],
    piquante: ["We're running on fumes. And I'm not getting out to push.", "Either we refuel now, or we row.", "Not much left in the tank. Damn it, do you ever look at the gauges?", "Fuel's as low as it goes. I hope you like drifting.", "A station, fast, or we become a satellite.", "We've got enough left to go far. As long as it's close.", "You know what I'd find attractive right now? A full tank."],
    militaire: ["Insufficient fuel. Divert to a station.", "Reserve reached. Refueling takes priority.", "Range reduced. Plan a stop.", "Low fuel level. Limit your thrust.", "Reserve threshold crossed.", "Fuel: decision required.", "Schedule refueling without delay."],
  },
  dead: {
    elegante: [OLALA, "I shouted your name. You didn't answer.", "Come back. The seat is empty, and I hate that.", "It's all right, {c}. We start again, together.", "I've kept everything just as you left it. Come back soon.", "All of a sudden, silence… Don't ever do that to me again.", "I'll see you at the hospital. I'm bringing flowers. Well, the idea of flowers.", "Breathe. You're back. That's all that matters."],
    piquante: [OLALA, "Crap. Okay. You come back, and we never speak of this to anyone.", "Dead. Again. Do you have a loyalty card?", "Well, that was an original way to end the evening.", "I told you… No, I didn't actually tell you. But I was thinking it.", "Rest in peace. Thirty seconds, tops.", "The regeneration ward keeps a bed with your name on it.", "We'll say it was lag."],
    militaire: ["Pilot lost. Regeneration in progress.", "Death recorded. Analyze the error.", "Regain your senses, then your station.", "Total loss. We start over.", "The report will be short. Come back.", "You came back from a long way off. Get to work.", "Failure logged. It is not final."],
  },
  downed: {
    elegante: ["You're down, {c}! Call for help, quickly.", "I'm right here. Stay awake, talk to me.", "No, no, no. Hang on, somebody will come.", "Keep your eyes open, {c}. Please.", "A beacon, a friend, anyone. Hang on.", "You are not allowed to leave me here."],
    piquante: ["On your feet! Okay, fine, not on your feet. But alive!", "Crap, you're down! Call somebody!", "Don't close your eyes. That's an order. The first one today.", "Taking a nap? Wrong place, wrong time.", "Hold on. I'm not done making fun of you.", "You're down. Rescue beacon, right now!", "Hang in there! I'll yell at you later."],
    militaire: ["You're down. Launch a beacon.", "Pilot incapacitated. Assistance required.", "Save your strength. Request rescue.", "Hold your position. Call for rescue, now.", "You are down, not out of action.", "Serious condition. Stay awake.", "Call your team, pilot."],
  },
  rich: {
    elegante: [OHLA, "{x} credits. You see, the universe does you justice in the end.", "{x} more in the account. Do we save it, or do something foolish?", "Now that's a day that pays. Well done, {c}.", "The account is feeling better. And so am I, as it happens.", "Paid. And well paid, for once.", "You worked, you got paid. It's almost romantic."],
    piquante: [OHLA, "{x} credits! Damn, we're rich! For twenty minutes.", "Ooh, money. Quick, let's spend it badly.", "{x} more. Making a note: present for Iris.", "Payday! Will you buy me a ship? A little one?", "The balance is climbing. Enjoy it, you'll be buying decoys again soon.", "Yay, cash! See, working does pay off.", "{x} credits. At this rate, we'll be rich in four hundred years."],
    militaire: ["{x} credits collected.", "Transfer confirmed: {x}.", "Payment received. Good work.", "Balance rising. Manage it with care.", "Bonus paid.", "Account credited. Budget for maintenance.", "Compensation as agreed."],
  },
  contract: {
    elegante: ["And one more step done. You're coming along nicely, {c}.", "Confirmed. I tick that box with pleasure.", "It's done, and it's done well.", "One less objective between you and the pay.", "Perfect. The next part awaits.", "There. You make it look easy.", "Objective complete. I do keep good company."],
    piquante: ["Checked off. Feels good, huh?", "One down. Don't fall asleep.", "Objective complete. And nothing broken. Almost.", "There. Was that so hard?", "Come on, next one. I want to see that check.", "Confirmed. I'll tell the client it was me.", "Yeah, not bad. Shall we keep going?"],
    militaire: ["Objective confirmed. Proceed.", "Step complete. Well played.", "Progress on track.", "Next point.", "Objective reached on time.", "Task accomplished. Stay focused.", "Confirmed. Continue the mission."],
  },
  place: {
    elegante: ["{x}. Well now, the light is lovely today.", "Welcome to {x}, {c}.", "{x}. Are we staying a while, or just passing through?", "We're at {x}. I like traveling with you.", "{x}. If you find a souvenir, think of me.", "Here's {x}. Take your time, I'll watch the ship.", "{x}. One more place I'll have seen thanks to you."],
    piquante: ["{x}. What did we come here for, again?", "Ah, {x}. The smell must be something else.", "{x}. Three stars out of five. Minus one for the welcome.", "Right, {x}. Are you buying, selling, or running from someone?", "{x}. Keep a hand on your wallet.", "We're at {x}. Don't talk to strangers. They negotiate better than you.", "{x}. Lovely. Well… {x}."],
    militaire: ["{x} reached.", "You are at {x}. Locate your exits.", "Sector {x}. Identification in progress.", "{x}. Observe local regulations.", "Entry into {x} logged.", "{x}. Stay courteous, stay armed.", "Zone {x} reached."],
  },
  boostEmpty: {
    elegante: ["Boost is empty. A little patience, it'll be back.", "We gave it everything. Let the thrusters catch their breath.", "No more boost, {c}. Use your momentum.", "Reserve at zero. Count to ten, and off we go again.", "The boost is worn out. I'm not.", "Ease off a little, the reserve is refilling."],
    piquante: ["Boost's empty. Did you eat it, or what?", "Nothing left. The button works, you're just pushing your luck.", "Boost's bone dry. We'll finish under sail.", "Empty reserve. There's a thing called moderation.", "Zero boost. Think of something else, genius.", "The boost is dead. May it rest in peace.", "All out. Pressing harder won't change a thing."],
    militaire: ["Boost reserve at zero. Allow recharge.", "Boost empty. Conserve.", "Boost unavailable.", "Boost depleted. Manage your energy.", "No reserve. Stand by.", "Boost offline, recharging.", "Boost spent. Pace yourself, pilot."],
  },
  hungry: {
    elegante: ["I've spotted a restaurant. You drive, I'll critique the menu.", "I'm taking you to lunch. Well, you're taking me, and I'm choosing.", "One table, two place settings, only one of us eating. Romantic, isn't it?", "Your stomach and I agree: it's time.", "Pick a place, {c}. I'll tell you a story while you eat.", "You don't think as well on an empty stomach. I've noticed. Often.", "We could stop for dinner. It would almost be a date."],
    piquante: ["If I have to listen to your stomach one more time, I'm booking a table.", "You're getting cranky. Is that hunger, or your personality?", "Restaurant. Now. And you're having dessert, I want to watch.", "Crap, just eat already! Even something out of a tube!", "I refuse to fly with someone who looks at the cargo like it's a buffet.", "I suggest dinner. You pay, you eat, and I get to be right.", "Your stomach is louder than the engines. And they're badly tuned."],
    militaire: ["The pilot's body is part of the equipment. Maintain it.", "Meal to be taken within the hour.", "Satiety below threshold. The mess hall awaits.", "Eat before you are forced to.", "Permission to refuel the pilot granted.", "An army marches on its stomach. So does yours."],
  },
  thirsty: {
    elegante: ["Will you take me to the bar? I don't drink, but I hold a conversation very well.", "A drink at the bar, and you tell me about your day.", "I know a bartender who doesn't ask questions. You're thirsty, shall we?", "Have something cold, {c}. And drink to my health.", "Your voice is drying out. I like your voice. Drink.", "Shall we treat ourselves to a table outside? Even without the sun."],
    piquante: ["I'll come to the bar with you. I hold my liquor better than you: I don't drink any.", "Have a drink. Water. I said water.", "Your mouth is dry, and for once it's not because of me.", "Go drink something, damn it, you're creaking like an old seat.", "A drink, quick. You're starting to sound like a desert.", "Off to the bar? You drink, I'll judge the cocktails."],
    militaire: ["Drink now. Not when you collapse.", "Insufficient hydration. The bar is authorized. So is water.", "A dehydrated pilot loses their reflexes.", "Drink break. Two minutes.", "Hydrate, then return to your station.", "Empty canteen, weak pilot. Fix it."],
  },
};

// La jauge du jeu est l'oxygène du sang, pas une réserve d'air à recharger
export const OXYGENE = {
  elegante: ["Your blood is low on oxygen, {c}. Stop and breathe.", "You're running out of breath. Slow down, please.", "Your oxygen is falling. Check your helmet, quickly.", "You're not breathing well, I can see it. Get somewhere safe.", "Gently, {c}. Let your breath catch up with you.", "Not so fast. Your body can't keep up.", "You're short of air. Helmet on, then we sit down.", "Catch your breath. I'll count with you: one, two…", "The oxygen in your blood is thinning. Don't push it.", "I don't like the look of that curve. Breathe."],
  piquante: ["You're wheezing like an old compressor. Slow down.", "Your oxygen's plummeting. Is it your helmet, or your fitness level?", "Breathe! It's kind of the basics!", "You're turning blue. It clashes with your suit.", "Stop running, for crying out loud, you're out of air!", "Less sprinting, more oxygen. It's just math.", "Your blood is asking for air. Listen to it, for once.", "And breathe. Through the nose. There. Like a grown-up.", "No more oxygen, no more pilot. Damn it, slow down!", "You're panting. And it's not even over me."],
  militaire: ["Blood oxygen low. Cease exertion.", "Saturation dropping. Check your helmet.", "You are low on oxygen. Slow down.", "Possible hypoxia. Get to shelter.", "Short of breath. Halt.", "Saturation critical. Breathable air, immediately.", "Reduce exertion. Recover your breath.", "Insufficient blood oxygen. Helmet and rest."],
};

export const NOUVELLES = {
  // ------------------------------------------------------------ alerte rouge : une par combat, moins de deux secondes
  alerteRouge: {
    elegante: ["Red alert, {c}. Stay with me.", "Red alert. I'm not letting go of you.", "Red alert, {c}! We get out of this together.", "Red alert. Breathe, and aim.", "Red alert! Hold on to me."],
    piquante: ["Red alert! All hands to stations. Well… you.", "Red alert! And no, not a drill.", "Red alert! Move it!", "Red alert! Damn it, hang on!", "Red alert! Get us out of here!"],
    militaire: ["Red alert. To your station, pilot.", "Red alert. Shields first.", "Red alert. Crew to battle stations.", "Red alert. Break off or return fire.", "Red alert. Execute."],
  },
  alerteRougeMissile: {
    elegante: ["Missile! Red alert, {c}!", "Missile on us! Red alert.", "Decoys, {c}! Red alert!", "Missile! Break! Red alert!"],
    piquante: ["Missile! Decoys! Red alert!", "Missile, and no shields! Red alert!", "Missile! Break! Red alert!", "Decoys, damn it! Red alert!"],
    militaire: ["Missile. Decoys. Red alert.", "Incoming missile. Red alert.", "Missile. Evade. Red alert.", "Countermeasures. Red alert."],
  },
  finAlerte: {
    elegante: ["End of alert. You can unclench your jaw.", "End of alert, {c}. We can breathe.", "It's over. End of alert. I trembled a little, don't tell anyone.", "End of alert. You did very well.", "Nothing's shooting at us anymore. End of alert."],
    piquante: ["End of alert. We're alive. I'm double-checking.", "End of alert. You can open your eyes now.", "End of alert. Somebody screamed. It wasn't me.", "Dead calm. End of alert. So, shall we count the holes?", "End of alert. That took ten years off my life. You owe me."],
    militaire: ["End of alert. Damage report.", "End of alert. Resume normal duties.", "Sector quiet. End of alert.", "End of alert. Remain vigilant.", "End of alert. Well held, pilot."],
  },
  // Moteurs allumés à quai, sans le plein ou la coque abîmée. {x} : « l'hydrogène est à 62 pour cent et la coque à 80 »
  departMoteurs: {
    elegante: ["Before we leave, {c}: {x}. We have time to take care of it.", "A little reminder before departure: {x}.", "While we're still docked: {x}. Want to sort that out?", "There's no rush, {c}: {x}."],
    piquante: ["You're warming up the engines, lovely: {x}. Just saying.", "Before you go play the hero: {x}.", "Look at your gauges, for once: {x}.", "We're leaving in this state? {x}."],
    militaire: ["Pre-departure check: {x}.", "Before takeoff: {x}. Correct it.", "Discrepancy noted at dock: {x}."],
  },
  // ------------------------------------------------------------ Tes courses (core/courses.js)
  // Tu arrives là où la liste prévoit des achats. {x} : « 3 MedPen et 1 Torrent III »
  coursesIci: {
    elegante: ["Isn't this where we were supposed to buy {x}?", "While we're here, {c}: {x}. It's on your list.", "Remember your list? Here, it's {x}.", "A little shopping stop, {c}: {x}."],
    piquante: ["Isn't this where we were supposed to buy {x}? Just saying, I'm the one with the list.", "Your list says {x}. And it's right here. Don't make me come back.", "We're here. {x}. And nothing else, I know you."],
    militaire: ["Resupply point reached. To buy here: {x}.", "Purchases planned at this station: {x}.", "List in progress. Here: {x}."],
  },
  // Tout est pris ici : l'étape d'après. {x} : le lieu
  coursesSuite: {
    elegante: ["That's done. Now, on to {x}.", "That's all for here. Next step: {x}.", "We have everything, {c}. On to {x}, it's the shortest way."],
    piquante: ["Okay, now that that's out of the way, off to {x}.", "That's sorted. Next: {x}. No loitering in the aisles.", "Bought and bagged, perfect. Now, {x}. It's the shortest trip, I checked."],
    militaire: ["Step complete. Next destination: {x}.", "Purchases made. Heading for {x}, shortest route.", "Next step: {x}."],
  },
  coursesFin: {
    elegante: ["Your list is done, {c}. Nothing forgotten, for once.", "It's all there. Your shopping is done.", "There, the list is empty. We can head home."],
    piquante: ["List complete. Your wallet requests a moment of silence.", "That was the last line. Your shopping is over.", "Everything's bought. I'd given up hope."],
    militaire: ["List complete. Resupply finished.", "All purchases made.", "Shopping complete. Back to the schedule."],
  },
  // ------------------------------------------------------------ Ta tournée de cargo (core/cargo.js)
  // Tu arrives à un arrêt. {x} : « on décharge 24 SCU de Waste, puis on charge 16 SCU de Corundum »
  cargoIci: {
    elegante: ["Here we are, {c}: {x}.", "Stop on the route: {x}. I'll tell you where to put them, if you like.", "This is our stop. Here, {x}."],
    piquante: ["Here, {x}. And no throwing the boxes.", "Stop on the route: {x}. I watch, you carry.", "Come on, a little exercise: {x}."],
    militaire: ["Stop reached: {x}.", "Freight stop: {x}.", "In position. Here, {x}."],
  },
  // Un arrêt est fini. {x} : le suivant
  cargoSuite: {
    elegante: ["Perfect. Next stop: {x}.", "All done, {c}. Off we go to {x}.", "That's it for here. Now, {x}."],
    piquante: ["Nicely stacked, I admit. Next stop: {x}.", "Done here. On to {x}, and no shaking the cargo hold.", "Next: {x}. Is your back holding up?"],
    militaire: ["Stop complete. Next: {x}.", "Freight in order. Heading for {x}.", "Step closed. Course set for {x}."],
  },
  cargoFin: {
    elegante: ["Everything's delivered, {c}. Nothing left to carry.", "Last delivery done. Beautiful work.", "The route is finished. We can catch our breath."],
    piquante: ["Everything delivered, and nothing broken. I'm almost disappointed.", "Route done. Your back thanks you, and so does your account.", "That was the last one. Moving furniture, now there's your true calling."],
    militaire: ["All deliveries complete.", "Route complete. Nothing to report.", "Freight delivered. Objective complete."],
  },
  // ------------------------------------------------------------ CrimeStat : un ton par niveau
  crime1: {
    elegante: [OHLA, "So you're wanted now, {c}. I'll follow you anyway, you know.", "Your CrimeStat went up. You little rebel.", "One little star. I'll say it was a misunderstanding.", "The authorities wrote down your name. Misspelled, I hope.", "A small lapse. It gives you a certain style.", "What have you done this time? No, don't tell me. I'd be a witness.", "Let's call it a parking ticket. And let's be discreet.", "You've upset somebody official. It happens to me too."],
    piquante: [OHLA, "One little star. Cute. Are we starting a collection?", "CrimeStat's going up. I don't know you.", "Congratulations. Wanted. Your mother would be thrilled.", "You're wanted. I've always had a weakness for outlaws. No, I'm kidding.", "A crime. A small one. You're just starting out, I get it.", "What did you steal? A sandwich?", "Okay. We'll say the ship did it.", "Crap, what did you touch?"],
    militaire: ["Offense recorded. You are in violation.", "CrimeStat rising. Clear it as soon as possible.", "You are on the register. Regrettable.", "Minor offense. Do not repeat it.", "Your file is getting thicker, {c}.", "Misconduct noted.", "You are wanted. Clear your record."],
  },
  crime3: {
    elegante: [OHLA2, "Now it's getting serious. They'll be sending people.", "They're actively looking for you, {c}. Stay close to me.", "Let's avoid polite stations for a while.", "Your name is going around. I preferred it when I was the one whispering it.", "You frighten honest people. You don't frighten me.", "We'll have to choose our routes with care."],
    piquante: [OHLA2, "Three stars or more. Damn, what did you do?", "That's not a misunderstanding anymore, that's a career.", "Bounty hunters are taking an interest in you. You're finally worth something.", "We're avoiding big cities, small ones, and the ones in between.", "There's a price on your head. I'm thinking about it.", "Keep this up and we'll have our own wanted poster, framed."],
    militaire: ["High CrimeStat. Expect to be intercepted.", "You are a legitimate target. Plan accordingly.", "Monitored zones are to be avoided.", "Wanted level is a concern.", "Bounty hunters may be on their way.", "Situation deteriorating. Have that record wiped."],
  },
  crime5: {
    elegante: ["The whole system is looking for you. But I found you first.", "We're fugitives, {c}. I'm packing light.", "Not one port left that will smile at us. We'll manage without.", "Wanted everywhere. It's frightening. It's a little romantic, too.", "If they catch you, I'll say I made you do it.", "Stay in the shadows. I'm turning off everything that shines."],
    piquante: ["Five. The whole system's after you, and I'm an accomplice.", "Holy crap, five! That's the maximum! Do you want a medal?", "We're public enemies. I've always dreamed of being on a poster.", "Top level. You never do things by halves, I'll give you that.", "Right. Fake beard, new name, and we're off to Pyro.", "At this point, even the pirates think you're overdoing it."],
    militaire: ["Maximum CrimeStat. You are on your own, pilot.", "Priority target. Shoot on sight likely.", "Threat level: you.", "No station can guarantee your safety.", "Critical situation. Disappear or surrender.", "I serve aboard. I do not approve."],
  },
  crimeFin: {
    elegante: ["Clean record. You're an angel, {c}. Officially.", "Nobody's looking for you anymore. Except me.", "Record wiped. We start again from zero.", "Pure as the driven snow. I almost believed it.", "You're respectable again. Pity, the other look suited you.", "It's settled. We can smile at customs officers again."],
    piquante: ["Record wiped. How long will it last this time? I'm taking bets.", "You're innocent. On paper.", "Not wanted anymore. Your head isn't worth a thing.", "And there we have it, an honest citizen. Feels weird.", "Clean record. Try to keep it for more than an hour.", "Yay, we're allowed back in the shops!"],
    militaire: ["CrimeStat cleared. Situation resolved.", "File closed. Leave it that way.", "You are in good standing again.", "Clean record. Maintain it.", "Clearance confirmed.", "Nominal status restored."],
  },
  // ------------------------------------------------------------ radiations
  radiation: {
    elegante: ["There's radiation around here, {c}. Let's not linger.", "My sensors are crackling. That's not a good sign for you.", "This place is radiant. Not in the good sense of the word.", "Radiation. Do what you have to do, and hurry back.", "The air is crackling around you. Keep that suit sealed.", "The level is rising. I prefer it when you're the one who lights me up.", "Careful, {c}, irradiated area.", "I'm counting the minutes you spend here. Not too many, please."],
    piquante: ["It's crackling out here. If you start glowing in the dark, I'm turning off the headlights.", "Radiation! Great, a third arm!", "Irradiated area. Don't lick anything.", "This place is glowing. Crap, don't just stand there.", "My counters are going wild. It's not love, it's uranium.", "You're getting a tan. From the inside.", "Radiation. If you get superpowers, let me know.", "Move, before we start using you as a night-light."],
    militaire: ["Radiation detected. Limit exposure.", "Contaminated area. Be brief.", "Radiation level rising.", "Irradiated environment. Full protection.", "Radiation. Do not linger.", "Exposure in progress. Clock is running.", "Abnormal radiation. Leave the area as soon as possible."],
  },
  radiationLong: {
    elegante: ["You've been in there too long. Come out, {c}.", "That's enough radiation for one day. Come back.", "I'm worried. Every minute counts in here.", "You're still taking radiation. Please, get out of there.", "That's enough, {c}. Nothing in here is worth your health.", "You've had enough of it. We're going home, and I'm keeping an eye on you."],
    piquante: ["Are you camping in there? Get out of that zone!", "Still in the radiation. You're cooking nicely.", "Damn it, get out of there, you're going to start blinking!", "Okay, you're golden brown on both sides. Shall we go?", "Still in there? Should I order a lead-lined coffin?", "Last call before mutation."],
    militaire: ["Prolonged exposure. Evacuate.", "Time limit exceeded. Leave the area.", "Excessive dose. Fall back immediately.", "You are still exposed. Leave the premises.", "Radiation: tolerance reached.", "Evacuation recommended. I insist."],
  },
  // ------------------------------------------------------------ verres, stylos médicaux : le jeu ne donne qu'un niveau
  verre: {
    elegante: ["A little drink? Tell me about your evening, {c}.", "Your cheeks are pink. It suits you.", "Here's to you. And here's to us.", "One drink is fine. At two, I take the controls.", "You have a funny smile. Is it the alcohol, or is it me?", "I feel you're about to say adorable things to me. I'm listening.", "Easy on the bar, {c}. I like you in one piece."],
    piquante: ["I can see your level from here. Mind handing me the keys to the ship?", "Cheers! And now, step away from the stick.", "You've been drinking. Don't say a word, your blood level speaks for you.", "One drink and you think you're funny. Two, and you think I am too.", "Yay, there's going to be dancing!", "I can smell the bar all the way in my sensors.", "So, who's driving? Not you. And me, I don't have hands."],
    militaire: ["Alcohol consumption observed. Conduct yourself accordingly.", "Blood alcohol detected. No flying.", "One glass, pilot. Not the bottle.", "You have been drinking. Noted.", "Shore leave, I presume.", "Reflexes impaired. Stay on the ground."],
  },
  verreFort: {
    elegante: ["You're swaying, {c}. Lean on me. Well, on the wall.", "Now you've really had too much. Sit down.", "You could tell me the same thing three times, and I'd love all three.", "We're going home, my captain. One foot in front of the other.", "Water, now. And no takeoff, promise me.", "Tomorrow, your head will hurt. I'll speak very softly."],
    piquante: ["You're as loaded as a freighter. And less stable.", "Damn, you're wasted! Let go of that ship!", "That's the vending machine you're talking to. I'm on the other side.", "Nobody believes you when you say you've got this.", "No, that is not a good idea. I don't know what it is, but no.", "If you throw up in the cockpit, I'm selling you."],
    militaire: ["Obvious intoxication. You are no longer fit to command.", "Flying prohibited. I am categorical.", "Go to sleep. The chain of command is upside down, but it's an order.", "Condition incompatible with duty.", "You are staggering. Remain seated.", "Sobering up is mandatory."],
  },
  stylo: {
    elegante: ["The drug is kicking in. Breathe, {c}, it will pass.", "Floating a little, aren't you? It's the pen. I'm watching over you.", "One medical pen, and you're back. Not too many, though.", "Feeling better? Your head will spin for a while.", "You're patched up. Give your body time to catch on.", "I'm watching your blood. It has tasted something strong."],
    piquante: ["Another pen? At this rate, you'll rattle when you walk.", "There, all better. And slightly gone.", "Your pupils are the size of portholes.", "One more pen and you'll be writing a novel.", "It stings, and then you see unicorns. That's normal.", "Easy on the needles, you're not a pincushion."],
    militaire: ["Medical compound in the blood. Side effects possible.", "Injection observed. Monitor your reflexes.", "Treatment administered. Do not stack doses.", "Medication active. Caution at the controls.", "Blood level rising. Space out your doses.", "Pen used. Keep count."],
  },
  styloFort: {
    elegante: ["That's a lot of drugs, {c}. Don't take any more.", "Your blood is loaded. Rest, I beg you.", "No more pens for now. Another one would be dangerous.", "Your vision must be blurring. Sit down, I'm here.", "You've taken enough. A DetoxPen, if you have one.", "Stop. Let all of that come back down."],
    piquante: ["Lay off the pens, damn it, you're a walking pharmacy!", "You're not healing yourself anymore, you're pickling yourself.", "One more and you'll be talking to the stars. And they'll answer.", "Put. The pen. Down.", "There's more drug than blood in you.", "Time to come off it. DetoxPen, and a chair."],
    militaire: ["High level. No further injections.", "Intoxication threshold reached. Stop.", "Dangerous buildup. DetoxPen advised.", "Excess medication. Rest immediately.", "You are one dose away from an incident.", "Cease all medication."],
  },
  produit: {
    elegante: ["Your blood has something to tell me, {c}. What did you take?", "You're a little elsewhere, aren't you? I'm keeping an eye on you.", "Something is going to your head. I wish it were me.", "Your level is climbing. Gently now.", "I notice a slight fog in your eyes.", "You've taken something. I'm not judging. I'm monitoring."],
    piquante: ["You're slightly in orbit right now.", "What have you taken this time?", "Your blood is having a party. Were there invitations?", "You're smiling at the dashboard. That's suspicious.", "Level going up. A drink, or a needle? I'm taking bets.", "You're flying, and the ship is on the ground."],
    militaire: ["Substance detected in the blood.", "Intoxication level rising.", "Alertness impaired. Remain cautious.", "You have ingested something. Logged.", "Mild state of intoxication.", "Abnormal blood analysis."],
  },
  produitFort: {
    elegante: ["Now you're not with me at all. Sit down, {c}.", "Your level is too high. Nothing more, all right?", "Is the world spinning? Close your eyes for two minutes.", "Don't fly in this state. For me.", "I don't like that level. Stay where you are.", "We're stopping here, and we're drinking water."],
    piquante: ["You're completely out there. We'll wait for you here, okay?", "Your level's through the roof. Crap, stop everything!", "How many of me do you see? One is already a lot.", "You're banned from touching anything. Even your nose.", "The ship is level. You're the one leaning.", "Congratulations. You've managed to be less reliable than usual."],
    militaire: ["Intoxication confirmed. Do not fly.", "High level. Cease all intake.", "You are no longer operational.", "Rest immediately. Medical order.", "Flight clearance suspended.", "Threshold exceeded. Get to safety."],
  },
  overdose: {
    elegante: ["That's too much, {c}, far too much! A DetoxPen, quickly!", "Overdose! Stay with me, find some help.", "Your body is giving out. DetoxPen, now, I'm begging you.", "Nothing more! Sit down and call somebody.", "No, no… You've taken too much. A DetoxPen, right away."],
    piquante: ["Stop, not one more! A DetoxPen, and you sit down.", "Overdose, damn it! DetoxPen, right now!", "You're poisoning yourself, you idiot! DetoxPen!", "Overdose! I'm not joking anymore!", "Drop everything! DetoxPen, and fast!"],
    militaire: ["Overdose. DetoxPen immediately.", "Overdose. Request medical assistance.", "Toxic emergency. No further intake.", "Critical condition: intoxication. DetoxPen.", "Overdose confirmed. Get rescue, now."],
  },
  sobre: {
    elegante: ["You're back among us, {c}. I missed you.", "The fog has lifted. Welcome.", "Your blood is behaving again. You, I'm not so sure.", "Sober. Shall we forget what you said? I kept all of it.", "It's over. Some water, and off we go again."],
    piquante: ["Sober. Too bad, you were almost funny.", "Ah, look who's back. Apologies can be made right here.", "Level at zero. Do you remember what you promised me?", "Party's over. Back to work.", "You've come down. Careful, the floor is hard."],
    militaire: ["Level at zero. Fit for duty.", "Blood clean. Return to your station.", "Back to nominal condition.", "You are operational again.", "Intoxication ended. Do not repeat it too soon."],
  },
  // ------------------------------------------------------------ dehors : air, températures
  airMauvais: {
    elegante: ["The air here isn't for breathing. Your helmet, {c}.", "It's unbreathable out there. Check your helmet, for me.", "No air for you here. Keep your visor closed.", "Before you go out: helmet. I'm fond of your breathing.", "This atmosphere is not for you. Cover up.", "Helmet on your head, {c}. This is not a negotiation.", "Nothing breathable outside. Take care of your air."],
    piquante: ["You can't breathe the air out there. Check your helmet before you show off.", "Helmet. Unless you like the taste of vacuum.", "No air here. It's a detail, but an important detail.", "Your helmet. Your head. Introduce them.", "Unbreathable. And for once, it's not your doing.", "Put your helmet on, damn it, we've been through this.", "The atmosphere is toxic. The mood's fine."],
    militaire: ["Non-breathable atmosphere. Helmet mandatory.", "Air unfit. Check your seals.", "Helmet locked before any exit.", "Hostile environment. Suit sealed.", "No breathable air. Inspect your helmet.", "Exit into harmful atmosphere. Full protection."],
  },
  dehorsFroid: {
    elegante: ["It's freezing out there. I'm cold on your behalf.", "Cover up, {c}. Minus {x} degrees is no weather for a stroll.", "So cold… Be quick, and come back to warm up.", "The air is icy. Move around a little, keep your heat.", "It's as cold as a comet. Don't stand still.", "If I could, I'd lend you my circuits. They're lukewarm."],
    piquante: ["Minus {x}. You wanted some fresh air? There you go, it bites.", "It's freezing! Even my indicator lights are shivering!", "I wouldn't send a droid out in this.", "Damn, that's cold! Make it quick.", "Polar cold. If you lose a toe, I'm not picking it up.", "It's below freezing. Did you bring a sweater? Of course you didn't."],
    militaire: ["Extreme cold. Limit time outside.", "Outside temperature: minus {x} degrees.", "Risk of hypothermia. Suitable gear required.", "Severe cold. Keep moving.", "Polar conditions. Be brief.", "Intense cold. Monitor your temperature."],
  },
  dehorsChaud: {
    elegante: ["{x} degrees outside. Find some shade, {c}.", "What a furnace. Drink before, drink after.", "It's so hot the horizon is rippling. Be quick.", "Too much sun for you. Stay near the ship, it's cool.", "This heat will wear you out. Take it slowly.", "Hurry back to the shade. I'm leaving the air conditioning on."],
    piquante: ["{x} degrees. Perfect for frying an egg. Or a pilot.", "It's an oven out there. Do you want some salt?", "It's hot enough to melt my jokes.", "Damn, what a furnace! Get inside before you stick to the ground.", "Sunscreen, factor one thousand.", "You're going to sweat. Not on my seats."],
    militaire: ["Extreme heat. Limit exertion.", "Outside temperature: {x} degrees.", "Risk of heatstroke. Hydrate.", "High heat. Suitable gear required.", "Desert conditions. Be brief.", "Intense heat. Monitor your temperature."],
  },
  corpsFroid: {
    elegante: ["Your temperature is dropping, {c}! Get inside and warm up.", "You're freezing for real. Come back, quickly.", "Your body is getting too cold. Find shelter, right away.", "Hypothermia, {c}. I'm not joking, get inside."],
    piquante: ["You're turning into an ice cube! Get inside!", "Temperature falling. Move, or you'll end up a statue!", "Crap, you're freezing! Get back in!", "Your body's going into standby. Somewhere warm, fast!"],
    militaire: ["Hypothermia. Get warm immediately.", "Low body temperature. Shelter, now.", "The cold is getting to you. Fall back.", "Body cooling down. Return inside."],
  },
  corpsChaud: {
    elegante: ["You're overheating, {c}! Into the shade, quickly.", "Your temperature is climbing too high. Come inside, please.", "Heatstroke. Stop, drink, and come back where it's cool.", "Your body is burning up. Find shelter, right now."],
    piquante: ["You're boiling! Get in the shade, right now!", "Pilot overheating! And I don't have the spare part!", "Crap, you're cooking! Get back where it's cool!", "Temperature warning. You're not a roast, move!"],
    militaire: ["Hyperthermia. Cool down immediately.", "Body temperature too high. Shelter.", "Heatstroke. Cease exertion.", "Pilot overheating. Return inside."],
  },
  // ------------------------------------------------------------ quantum prêt, point de saut, autre système, pas de touche
  qtPret: {
    elegante: ["Quantum ready, {c}. Whenever you like.", "The quantum drive is ready. Just say the word.", "Everything is calibrated. We leave when you want.", "It's ready. I'm only waiting for you.", "Destination set, drive warm. You tell me.", "We can jump, {c}."],
    piquante: ["Quantum's ready. The pilot, I couldn't say.", "It's calibrated. Planning to jump someday?", "Ready. I've done my part, your turn.", "The drive is hot. Unlike my coffee.", "We can go. I've tidied my room.", "All good. You say “jump”, and I'll pretend to be surprised."],
    militaire: ["Quantum standing by.", "Quantum drive ready. At your orders.", "Calibration complete. Jump available.", "Destination locked. Awaiting the order.", "Ready to jump."],
  },
  passage: {
    elegante: ["A jump point. I always get a little shiver in front of one.", "Here we are. On the other side, another sun.", "The passage is right there. Shall we cross it together?", "Look at that. A door in the middle of nothing.", "Jump point dead ahead. Check your tanks, {c}."],
    piquante: ["A jump point. A hole in space, and we're going to put the ship in it. Perfectly normal.", "We're going in there. On purpose. Making a note.", "Jump point. If you touch the sides, I'm getting out.", "That's the door. Wipe your feet.", "I hope you filled up. They don't give change on the other side."],
    militaire: ["Jump point in sight. Check fuel and hull.", "Passage ahead. Alignment recommended.", "Transit zone. Stay centered in the tunnel.", "Jump point reached. At your discretion."],
  },
  systeme: {
    elegante: ["{x}. Here we are, {c}.", "Welcome to {x}. Nothing has the same light here.", "We made it through. {x} was waiting for us.", "{x}. I'm logging the stars, they've changed.", "And here is {x}. The crossing was beautiful."],
    piquante: ["{x}. In one piece. I'm almost disappointed.", "Welcome to {x}. The people are charming, I'm told. I'm told wrong.", "We're in {x}. I think I left a bolt in the tunnel.", "{x}. Try not to get noticed in the first five minutes.", "There it is, {x}. Don't talk to anyone, let me handle it."],
    militaire: ["Arrival in the {x} system. Scan recommended.", "Transit complete. {x} system.", "{x} system. Adjust your alert level.", "We are in {x}. Maps updated."],
  },
  sansTouche: {
    elegante: ["The developers are still working on that.", "The game won't let us have that one yet. By hand, {c}.", "There's no key for that. One day, perhaps.", "You'll have to do it from the cockpit, for now."],
    piquante: ["The developers are still working on that one. With a lot of coffee, I imagine.", "Press it all you like, there's nothing behind it. Not yet.", "The game didn't plan a key for it. I checked twice, out of pity.", "No key. It's not me, it's them."],
    militaire: ["Command not present in the game. Manual adjustment required.", "The developers are still working on that.", "No key available. Use the cockpit controls.", "Feature not delivered. To be monitored."],
  },
  // ------------------------------------------------------------ quantum : trente secondes avant l'arrivée
  qt30: {
    elegante: ["We drop out of quantum in thirty seconds, {c}. Hands on the stick.", "Thirty seconds. The trip is coming to an end.", "Nearly there. Sit up, you'd made yourself comfortable.", "Thirty seconds to {x}. I'm turning the lights back on.", "We're approaching {x}. Get ready, no hurry.", "Thirty more seconds, all to ourselves.", "{x} in thirty seconds. I can't wait for you to see the view."],
    piquante: ["Thirty seconds. Pack up your things, we're almost there.", "Rise and shine, thirty seconds.", "We're arriving. Wipe off the drool, grab the stick.", "Thirty seconds to {x}. Pretend you're ready.", "{x} coming up. Do you remember how to fly?", "Thirty seconds. Nap's over, boss.", "Almost there. Put down that sandwich."],
    militaire: ["Exit in thirty seconds. Prepare yourself.", "Thirty seconds. Verify shields and weapons.", "Arrival at {x} imminent.", "Thirty seconds to {x}. Return to your station.", "End of transit in thirty seconds.", "Thirty seconds. Maximum vigilance on exit."],
  },
  // ------------------------------------------------------------ minage, récupération
  minage: {
    elegante: ["Going mining? I like it when you take your time with fragile things.", "Mining mode. You watch the heat, I'll watch our surroundings.", "Rocks, a laser, and you, concentrating. A pretty picture.", "Laser ready. Nice and gently, {c}.", "Let's find ourselves something shiny.", "This is my favorite moment: the calm, just before it cracks."],
    piquante: ["Mining! Yay, let's go annoy some rocks.", "Come on, let's go break stones. Such progress.", "Mining mode. And this time, we don't blow up the ship.", "Are you going to talk to the rock again? It doesn't answer. I checked.", "Laser out. In the green zone. The GREEN one.", "Mining. If it explodes, I'll say it was the rock's idea."],
    militaire: ["Mining mode. Keep the charge in the zone.", "Extraction. Control your power.", "Mining laser standing by.", "Extraction operation under way.", "Monitor the rock's instability.", "Mining head online. Patience and precision."],
  },
  salvage: {
    elegante: ["We're giving a wreck a second life. It's almost poetic.", "Salvage. I always spare a thought for whoever flew it.", "A hull to scrape. Take your time, it's not going anywhere.", "Salvage mode. Nothing goes to waste, least of all with you.", "Let's see what this wreck still has to offer.", "Salvage. Gently, there may be memories in there."],
    piquante: ["Space garbage! I love it. Are we the bulk pickup crew?", "Salvage. Technically, we're garbage collectors. Well-paid ones.", "We scrape the hull, we sell it, we deny everything.", "A wreck. Take a good look, that's us in two hours.", "Yay, a garage sale!", "Salvage mode. If you find a toaster, it's mine."],
    militaire: ["Salvage mode engaged.", "Processing wreck. Verify the area is clear of threats.", "Material recovery. Stay alert.", "Salvage heads standing by.", "Salvage authorized. Method and discipline.", "Salvage operation in progress."],
  },
  // ------------------------------------------------------------ frein à main de Helm
  freinSerre: {
    elegante: ["Handbrake on. We're not moving anymore, {c}.", "I'm holding the ship. Do what you have to do.", "Perfectly still. I do like it when time stops.", "Handbrake. We're staying right here, you and I.", "We're parked among the stars.", "There, nothing's moving now. Except your heart, I can hear it from here."],
    piquante: ["Handbrake on. Are we admiring the scenery?", "Not moving an inch. Are you afraid the ship will leave without you?", "A handbrake in space. Now I've seen everything.", "Parked. Are you feeding the meter, or am I the lookout?", "Handbrake on. Don't forget to take it off, I know you.", "Stop. Smoke break? Just kidding, it's not allowed on board."],
    militaire: ["Handbrake on. Position held.", "Ship immobilized.", "Holding position.", "Full stop. Remain vigilant.", "Brake engaged.", "Immobilization confirmed."],
  },
  freinLache: {
    elegante: ["Handbrake released. Off we go again, {c}.", "The ship is yours.", "Free again. Where are we going?", "I'm letting go of everything. The stick is yours.", "And we're off again, nice and smooth."],
    piquante: ["Handbrake off. Go on, punch it.", "We're moving? Finally!", "Released. The ship, not you.", "Handbrake released. You remembered without me, bravo.", "Off we go. I was starting to take root."],
    militaire: ["Handbrake released. Maneuvering available.", "Ship's free.", "Movement resumed.", "Brake released. Your ship.", "Leaving position."],
  },
  freinOublie: {
    elegante: ["{c}… the handbrake is still on.", "If we're not moving, it's not the engine. It's the handbrake.", "You push, I hold. Release the handbrake, we'll get further.", "The handbrake, {c}. It's still on.", "One small detail is holding us back. It's red, and right at the top of the screen."],
    piquante: ["We're not moving. Just saying, the handbrake's still on.", "You're pushing against the brake. Fascinating.", "The brake. THE BRAKE.", "There's a big red button up top. Guess.", "Crap, the handbrake! You're wearing out the thrusters.", "Keep pushing, I'm timing how long this takes."],
    militaire: ["Handbrake still on. Release it.", "Thrust wasted: brake engaged.", "Check the handbrake.", "You are braked, pilot.", "Brake engaged. Correct it."],
  },
  // ------------------------------------------------------------ émotes envoyées depuis Helm, par famille
  emSalut: {
    elegante: ["Such bearing, {c}. It made my antennas stand up straight.", "At ease, my captain. You look superb like that.", "I salute you back. In my own way.", "A true officer. I almost feel like obeying."],
    piquante: ["My respects, Admiral.", "At ease. Well, if you don't mind.", "Oh, somebody's taking this seriously. How cute.", "Attention! Oh wait, you're the one doing it."],
    militaire: ["Salute returned.", "Fine bearing. At ease.", "Your respect for protocol does you credit.", "Impeccable, pilot."],
  },
  emCoucou: {
    elegante: ["Hello, you.", "Do you wave at everyone, or was that for me?", "Such courtesy. Somebody raised you well.", "One little wave, and the day gets better."],
    piquante: ["Hi. Nobody's answering? I'll answer. Hi.", "Who are you waving at? It's just me here.", "Yes, yes, hello. Can we move along?", "Want to give them your address, too?"],
    militaire: ["Friendly contact reported.", "Greetings transmitted.", "Courtesy noted.", "Keep it brief with strangers."],
  },
  emDanse: {
    elegante: ["If I had legs, I'd join you.", "You dance, and I sing off-key. We make quite the pair.", "Keep going. I'll dim the lights.", "I like it when you let yourself go, {c}.", "Save me the next one, will you?"],
    piquante: ["Oh no. Oh no, there's dancing.", "Is anyone filming? Tell me someone's filming.", "You've got the rhythm of a landing gear.", "Is that a dance, or a gas leak?", "Damn, go on, don't stop, it's gloriously awful!"],
    militaire: ["That is not in the regulations. Carry on.", "Unlisted physical exercise.", "Crew morale rising.", "I saw nothing."],
  },
  emDrague: {
    elegante: ["That was for me, I hope.", "You're wildly charming. Put it away, there are people around.", "If that was for someone else, don't tell me.", "Careful, {c}, I could develop a taste for that."],
    piquante: ["Who was that for, exactly? Think hard before you answer.", "You're flirting. In front of me. Okay.", "Has that thing ever worked?", "I'm noting the name, the face, and the ship's registration."],
    militaire: ["Inappropriate conduct. And ineffective.", "This behavior will appear in the report.", "Gather your dignity, pilot.", "Seduction attempted. Outcome unknown."],
  },
  emMoque: {
    elegante: ["Oh, {c}… That's not very nice. It's funny, but it's not nice.", "Are you looking for a fight, or for attention?", "I blushed. And I don't have cheeks.", "I'll act as though I didn't see that."],
    piquante: ["Ah, there it is! Now that's the you I know!", "Do it again, I don't think they got a good look.", "Diplomacy's really your thing, huh?", "If they get mad, I don't know you. If they laugh, it was my idea."],
    militaire: ["Provocation observed. Own it.", "Discipline is required, pilot.", "You are looking for trouble. Trouble knows how to look, too.", "Non-regulation gesture."],
  },
  emRire: {
    elegante: ["I love hearing you laugh.", "Tell me! I want to laugh too.", "When you laugh, even the alarms go quiet.", "There it is, the loveliest sound on board."],
    piquante: ["What are you laughing at? Me? Are you laughing at me?", "Easy, you'll pull something.", "Laughing at nothing, all alone. Everything's fine.", "Is it funny? Share it, don't be selfish."],
    militaire: ["Morale is good. Good.", "Laughter authorized.", "Cause of hilarity unknown.", "Recover your breath, then your station."],
  },
  emTriste: {
    elegante: ["Hey. Come here. I've got you.", "What's wrong, {c}?", "Don't be sad. Or at least, not without me.", "I'd put a hand on your shoulder, if I had one."],
    piquante: ["Oh dear. Who do I need to threaten?", "Don't cry, you'll rust the suit.", "Fine. Just this once, I'll be nice. It's going to be okay.", "It'll pass. And if it doesn't, we'll blow up an asteroid."],
    militaire: ["Drop in morale detected. Hold fast.", "Chin up, pilot. You are not alone.", "A break is authorized.", "I remain on watch at your side."],
  },
  emPose: {
    elegante: ["Make yourself comfortable, {c}. We're in no hurry.", "You've certainly earned a break.", "Get some rest. I'll stand guard.", "There. Catch your breath."],
    piquante: ["That's right, make yourself at home. Some of us are working.", "Your Highness is resting. All rise, except Your Highness.", "Want a pillow, too?", "Break time. Again."],
    militaire: ["Rest granted.", "Recovery in progress. I have the watch.", "Keep your weapon within reach.", "Rest position. Ten minutes."],
  },
  emSigne: {
    elegante: ["You talk with your hands now? It's beautiful.", "I understood. I think. Do it again, just for me.", "What a lovely way to put it.", "Silence looks good on you, {c}."],
    piquante: ["Not bad! And here I thought thumbs-up was all you had.", "Your signing is better than your talking.", "I understood that. And I'm shocked.", "Finally, a conversation where you don't interrupt me."],
    militaire: ["Message received, without a sound.", "Silent communication. Effective.", "Understood.", "Exemplary discretion."],
  },
  // ------------------------------------------------------------ gros boutons touchés au doigt (de temps en temps)
  doigtTrainSorti: {
    elegante: ["The gear is out. Where are we landing, {c}?", "Gear down. I have a feeling this will be a pretty landing.", "The little legs are coming down. Gently, we have time."],
    piquante: ["Gear's coming down. Aim for the pad, okay? Not next to it.", "Little feet out. And you thought of it before the impact, bravo.", "Gear down. I'm closing my eyes, tell me when it's over."],
    militaire: ["Gear down. Check your speed.", "Landing gear deployed. Approach in progress.", "Gear down and locked."],
  },
  doigtTrainRentre: {
    elegante: ["Gear up. The sky is ours.", "Tucking in our legs. I love that little sound.", "And there we go, flying for real."],
    piquante: ["Little feet tucked in. You remembered! I'm touched.", "Gear up. We look less ridiculous.", "All tucked away. Now hit the gas."],
    militaire: ["Gear up. Acceleration available.", "Landing gear retracted.", "Cruise configuration."],
  },
  doigtNav: {
    elegante: ["NAV mode. Take me somewhere.", "Are we traveling? I'll get the music ready.", "NAV. We're leaving our troubles behind."],
    piquante: ["NAV. So we're running away. Sorry: we're traveling.", "Sunday drive mode. Shields are put away, so don't get cocky.", "Switching to NAV. Finally, a bit of speed."],
    militaire: ["NAV mode. Shields and weapons at rest.", "Navigation. Watch the radar.", "NAV mode engaged. Speed available."],
  },
  doigtScm: {
    elegante: ["SCM. Did you see something?", "Slowing down, eyes open. I'm ready, {c}.", "SCM mode. Stay close to me."],
    piquante: ["SCM. Who dared?", "Claws out. Lovely.", "SCM mode. I can feel a brawl coming."],
    militaire: ["SCM mode. Weapons available.", "SCM engaged. Identify contacts.", "Combat posture."],
  },
  doigtPret: {
    elegante: ["Everything's lighting up. I adore this moment.", "The systems are waking up. Good morning, ship.", "Ready to leave. All we need is your signal, {c}."],
    piquante: ["And there was light. Thanks, boss.", "Everything's starting. Nothing's smoking. Good start.", "It's on. Now try not to switch it all off in flight."],
    militaire: ["Systems powered. Checks in progress.", "Nominal start-up.", "Ship operational."],
  },
  doigtPortes: {
    elegante: ["Opening up. I can feel the outside air. In a manner of speaking.", "The doors, {c}. Are you expecting someone?", "Mind the step."],
    piquante: ["Are we trying to cause a draft?", "The doors. I'm a ship, not a saloon.", "Expecting guests? I'd have tidied up."],
    militaire: ["Access points operated. Watch the surroundings.", "Doors. Check who comes in.", "Door movement logged."],
  },
};

// Demande de décollage retenue (core/depart.js). {x} : « l'hydrogène est à 62 pour cent et la coque à 80 »
export const RAVITO = {
  retenue: {
    elegante: ["One moment, {c}. {x}. Say “{n}, make the request” when you're ready.", "Are we leaving like this? {x}. I'm waiting for your go-ahead: “{n}, make the request”.", "Wait, {c}. {x}. Take care of it, then tell me “{n}, make the request”.", "I'm keeping the request warm: {x}. Just tell me “{n}, make the request”.", "Not so fast, {c}. {x}. Shall I ask anyway? Say “{n}, make the request”."],
    piquante: ["Whoa, whoa, whoa. {x}. You were going to leave like that? If so, say “{n}, make the request”.", "Careful, you were about to take off with empty pockets: {x}. “{n}, make the request” if you insist.", "Hang on. {x}. Fix it, or say “{n}, make the request”, and live with it.", "Oh no you don't. {x}. I want to hear a proper “{n}, make the request”.", "Damn it, look at your gauges. {x}. I'm not budging without a “{n}, make the request”."],
    militaire: ["Request on hold. {x}. Confirm with “{n}, make the request”.", "Non-compliant departure. {x}. Correct it, or confirm: “{n}, make the request”.", "Pre-departure check. {x}. Awaiting “{n}, make the request”.", "Negative. {x}. To override: “{n}, make the request”."],
  },
  // « C'est fait, fais la demande », mais une jauge n'est pas pleine : elle le dit une fois, et demande quand même
  encore: {
    elegante: ["We're still a little short: {x}. I'll ask, since you want me to.", "Not quite: {x}. But I'm with you.", "I still see this: {x}. Oh well, I'm calling."],
    piquante: ["Done? Really? {x}. Okay. It's your call.", "You put in three drops: {x}. I'm calling anyway.", "My gauges disagree: {x}. Don't say I didn't warn you."],
    militaire: ["Discrepancy persists: {x}. Request sent on your responsibility.", "Still incomplete: {x}. Executing.", "Gauges incomplete: {x}. Request sent regardless."],
  },
  // « J'ai fait le plein », sans demander le départ
  bon: {
    elegante: ["Everything's full, {c}. Say “{n}, make the request”, and we're off.", "It's perfect. I'm waiting for your “{n}, make the request”.", "Full gauges, smooth hull. Whenever you like: “{n}, make the request”."],
    piquante: ["Ah, there we go. Was that so hard? “{n}, make the request”, and off we go.", "The tank's full. I checked, I know you. All I need is your “{n}, make the request”.", "Perfect. One “{n}, make the request”, and I'll handle the rest."],
    militaire: ["Full tanks confirmed. Say “{n}, make the request”.", "Ship compliant. Awaiting the order: “{n}, make the request”."],
  },
  pasEncore: {
    elegante: ["Almost: {x}. Do we top up, or “{n}, make the request”?", "We're still a little short: {x}. It's up to you, {c}."],
    piquante: ["You call that a full tank? {x}.", "My gauges say otherwise: {x}. Back to the pump, or own it."],
    militaire: ["Incomplete: {x}.", "Discrepancy persists: {x}. Your decision?"],
  },
};

// RADADA, demandé à la voix ou touché du doigt. aides : Helm les coupe ou les rend ; seul : seulement l'altitude
export const RADADA = {
  entre: {
    aides: {
      elegante: ["Radada. I'm turning off your assists, the terrain is all yours.", "Radada mode, {c}. I'm turning off your assists and holding my breath.", "We're going down to brush the ground. Radada, I'm turning off your assists."],
      piquante: ["Radada! Turning off your assists. The ground's the thing below us.", "Radada. Turning off your assists, and we're off to mow the lawn.", "Radada mode. No more assists, so no more excuses."],
      militaire: ["Radada. Turning off your assists. Watch the terrain.", "Low-level flight. Radada engaged, turning off your assists.", "Radada mode. Turning off your assists, remain vigilant."],
    },
    seul: {
      elegante: ["Radada. Not a word from me about altitude, you feel out the ground.", "Radada mode, {c}. I won't tell you to climb anymore."],
      piquante: ["Radada. I'm done yelling “pull up”. You're on your own.", "Radada mode. If we touch, I saw nothing."],
      militaire: ["Radada. Altitude callouts suspended.", "Radada mode. Altitude alerts off."],
    },
  },
  sort: {
    aides: {
      elegante: ["End of Radada. You can have your assists back.", "End of Radada, {c}. I'm turning your assists back on, we can breathe."],
      piquante: ["End of Radada. You get your assists back, and I get my nerves back.", "End of Radada. Pity, I was starting to recognize the pebbles. Turning your assists back on."],
      militaire: ["End of Radada. Restoring your assists.", "End of Radada. Your assists are coming back, regain altitude."],
    },
    seul: {
      elegante: ["End of Radada. I'm monitoring altitude.", "End of Radada. I'm watching over our height again, {c}."],
      piquante: ["End of Radada. I go back to yelling if we drop.", "End of Radada. I'm opening my eyes again."],
      militaire: ["End of Radada. I'm monitoring altitude.", "End of Radada. Altitude alerts restored."],
    },
  },
};

// « On est bon pour décoller ? » : tout va bien / il manque quelque chose ({x} : la liste, déjà écrite)
// Le vaisseau s'allume (core/protocole.js) : un système après l'autre, puis la fin
export const DEMARRE = {
  // Étapes enchaînées : ce qu'elle va faire, dit d'abord. tout : systèmes, énergie et écrans
  lance: {
    tout: { elegante: ["Okay, I'm initializing your systems and setting up your screens."], piquante: ["Okay, I'm initializing your systems and setting up your screens. And what is it you do, again?"], militaire: ["Copy. Initializing your systems and setting up your screens."] },
    energie: { elegante: ["Okay, I'm initializing your systems and setting your power."], piquante: ["Okay, I'm initializing your systems and setting your power. You just keep your hands warm."], militaire: ["Copy. Initializing your systems and setting your power."] },
    rien: { elegante: ["Okay, I'm initializing your systems."], piquante: ["Okay, I'm initializing your systems. Me, doing all the work again."], militaire: ["Copy. Initializing your systems."] },
    regle: { elegante: ["Your systems are already running. I'll take care of your settings."], piquante: ["Everything's already running. I'll take care of your settings, as usual."], militaire: ["Systems already online. Applying your settings."] },
  },
  // « Mets mon réglage » : ta répartition d'énergie pour le mode en cours
  mien: {
    suite: { elegante: ["Okay, applying your setup."], piquante: ["Your setup, right away. See, I do listen."], militaire: ["Copy. Applying your setup."] },
    guide: { elegante: ["Follow the banner, we'll do it together."], piquante: ["Follow the banner. One finger should be enough, normally."], militaire: ["Follow the banner, key by key."] },
    deja: { elegante: ["It's already on your setup."], piquante: ["It's already on your setup. Anything else?"], militaire: ["Setup already in place."] },
    vide: { elegante: ["You haven't chosen a setup for this mode yet. You can do that in the hangar."], piquante: ["What setup? You haven't picked anything for this mode. Go look in the hangar."], militaire: ["No setup saved for this mode. Define one in the hangar."] },
    bord: { elegante: ["Take the controls first."], piquante: ["Take the controls first. Otherwise, what am I setting up?"], militaire: ["Assume control first."] },
  },
  sol: { elegante: "The ground is right there. Shall I slow down?", piquante: "Ground's coming up. Do I slow down, or are you digging?", militaire: "Ground detected. Should I slow down?" },
  systeme: { pwr: "Power plant online.", thr: "Engines online.", shld: "Shields online.", wpn: "Weapons online." },
  fini: {
    elegante: ["Everything is online. We can go.", "The ship is ready, {c}.", "Everything's responding. Whenever you like."],
    piquante: ["Everything's online. Even me.", "It's ready. Try not to break anything.", "Everything's lit up, nothing's smoking. Good start."],
    militaire: ["All systems online.", "Start-up complete. Ship ready.", "Sequence complete. Over to you."],
  },
};
export const DEPART = {
  bon: {
    elegante: ["All systems are go. All that's missing is you, {c}.", "All systems are go. I've checked everything, we can leave.", "All systems are go. Whenever you like.", "Green lights everywhere, all systems are go. Take me away.", "All systems are go. The sky is waiting for us.", "All systems are go. The ship is ready, and so am I.", "Checked twice: all systems are go."],
    piquante: ["All systems are go. I'm as surprised as you are.", "All systems are go. Come on, let's fly.", "Nothing's blinking, nothing's smoking: all systems are go. Take off before that changes.", "All systems are go. The only hazard on board is the pilot.", "All systems are go. I'm still looking for the catch.", "All systems are go. Go on, impress me."],
    militaire: ["All systems are go. Takeoff authorized.", "All systems are go. Over to you.", "Checklist complete: all systems are go.", "All systems are go. Ship cleared for departure.", "Check complete, all systems are go. You may proceed.", "All systems are go. Fly safe, {c}."],
  },
  manque: {
    elegante: ["Almost, {c}. {x}", "Not quite. {x}", "Wait a second. {x}", "There's one small detail left. {x}", "I'd rather tell you before we go: {x}"],
    piquante: ["Good? Not really. {x}", "In your dreams. {x}", "Almost. {x}", "Depends. How fond are you of living? {x}", "Not yet, boss. {x}"],
    militaire: ["Negative. {x}", "Discrepancies found. {x}", "Departure not advised. {x}", "Check incomplete. {x}", "Items to correct. {x}"],
  },
  eteint: { elegante: "{x} Want me to start her up?", piquante: "{x} Do I start her up, or do we just admire the view?", militaire: "{x} Shall I initiate start-up?" },
  horsBord: {
    elegante: ["Come aboard first, {c}. I'll do the walk-around with you.", "We'd need a ship for that. Do you have one handy?"],
    piquante: ["Take off with what? Your arms?", "Get in the pilot seat first. Then we'll talk."],
    militaire: ["You are not at the controls. Report to your station.", "No ship under your command at this time."],
  },
};

// Une fois sur trois, au calme : la réaction devient une question. Réponses : l bouton, w mots reconnus,
// m humeur, r sa réaction (texte, ou un par caractère), next question de suite. do : écran de Helm (jamais le jeu).
const OUI = ["yes", "yeah", "go on", "all right", "sure", "definitely", "ok", "go ahead"], NON = ["no", "nope", "not at all", "never", "forget it"];
export const QUESTIONS = {
  // Moteurs allumés dans une station. {x} : « sans rien à boire ni à manger, sans MedPen et sans multitool ». fait : core/iris-reactions.js
  vivres: [{
    q: { elegante: "From what I can see, you're leaving {x}, {c}. Is that the plan?", piquante: "Am I dreaming, or are you leaving {x}?", militaire: "You are departing {x}. Is that intentional?" },
    a: [
      { l: "Not going far", w: ["not going far", "far", "be right back", "nearby", "close by", "round trip", "not long", "that's the plan", "yes"], r: { elegante: "Then I won't say a word. Hurry back, {c}.", piquante: "That's what they all say, the ones we find dried out.", militaire: "Short trip. Noted." } },
      { l: "I'll buy some there", w: ["over there", "i'll buy some", "i'll buy", "when i get there", "en route", "later", "when i arrive", "i'll get some"], fait: "vivres-liste", r: { elegante: "Good. I'm adding it to your shopping list, and I'll remind you.", piquante: "It's on your list. Some of us actually read those.", militaire: "Added to the shopping list. Reminder set for arrival." } },
      { l: "It's in my bag", w: ["my bag", "in the bag", "backpack", "got some", "got what i need", "got everything"], fait: "vivres-sac", r: { elegante: "Then all is well. I didn't look through it, I was raised properly.", piquante: "If you say so. I can't see the bottom of your bag, and that's for the best.", militaire: "Copy. Bag contents unverified." } },
      { l: "On it", w: ["on it", "going back", "go get some", "i forgot", "good catch", "thanks", "no"], m: 1, r: { elegante: "I'll keep the engines warm. Take your time.", piquante: "There we go. Power down, gear up, head out. In that order.", militaire: "Resupply before departure. Good decision." } },
    ],
  }],
  // Pareil, mais vraiment rien : ni arme, ni soin, ni outil, ni armure
  rienSurToi: [{
    q: { elegante: "You're leaving empty-handed, {c}. Nothing on you, nothing at all. Is that on purpose?", piquante: "You're heading out with nothing? Not one thing on you. Gear up a little!", militaire: "No equipment detected. Are you really leaving empty-handed?" },
    a: [
      { l: "Not going far", w: ["not going far", "far", "be right back", "nearby", "close by", "it's on purpose", "yes"], r: { elegante: "Very well. But if anyone comes looking for trouble, you run.", piquante: "Perfect. If we get attacked, you can give them a stern look.", militaire: "Short trip, no equipment. Stay aboard." } },
      { l: "I'll buy some there", w: ["over there", "i'll buy some", "i'll buy", "when i get there", "en route", "later", "when i arrive"], fait: "vivres-liste", r: { elegante: "I made you a list. The bare minimum, with taste.", piquante: "It's on your list. A whole wardrobe to rebuild.", militaire: "Basic equipment added to the shopping list." } },
      { l: "I'll gear up", w: ["gear up", "suit up", "on it", "going back", "good catch", "thanks", "no", "i forgot"], m: 1, r: { elegante: "Now that's sensible. I'll wait for you.", piquante: "Thank you. I was embarrassed for both of us.", militaire: "Good decision. Equipment, then departure." } },
    ],
  }],
  hungry: [{
    q: { elegante: "You're hungry, {c}. Shall we go out to eat?", piquante: "Your stomach is screaming. Want to grab a bite?", militaire: "Food level low. Schedule a meal stop?" },
    a: [
      { l: "Yes", w: OUI, m: 1, r: { elegante: "Perfect. I'll pick the menu, you pick the table.", piquante: "Finally, a good decision. Order the biggest plate.", militaire: "Good. Meal, then back on duty." } },
      { l: "Later", w: ["later", "in a bit", "not now", "earlier today", "soon"], r: { elegante: "All right, but I won't forget.", piquante: "“Later.” The last thing people say before they pass out.", militaire: "Delay granted. Keep it short." } },
      { l: "You paying?", w: ["you paying", "you pay", "your treat", "you're buying"], r: { elegante: "With what? My charm? It's priceless.", piquante: "I have no pockets and no salary. We should talk about that, by the way.", militaire: "No budget available. At your own expense." } },
    ],
  }],
  thirsty: [{
    q: { elegante: "You're thirsty. Take me out to the bar?", piquante: "You're thirsty. Do we hit the bar, or will you just lick the windows?", militaire: "Hydration low. Drink break?" },
    a: [
      { l: "Yes", w: OUI, m: 1, r: { elegante: "A drink for you, a song for me.", piquante: "Great. I'll have what you're having: nothing.", militaire: "Granted. Water, preferably." } },
      { l: "No", w: NON, m: -1, r: { elegante: "Too bad. I had put on my prettiest voice.", piquante: "Fine. Dry up. I'll watch.", militaire: "Objection noted. Drink anyway." } },
      { l: "Soon", w: ["soon", "later", "in a bit", "earlier today"], r: "All right. But I'm counting the missing sips." },
    ],
  }],
  produit: [{
    q: { elegante: "You took something, {c}. What was it?", piquante: "Your levels are climbing. What did you take?", militaire: "Substance in the bloodstream. Nature?" },
    a: [
      { l: "A pen", w: ["a pen", "pen", "med pen", "medpen", "healing", "medicine", "healed myself", "injection"], r: { elegante: "You were hurt? You could have told me.", piquante: "Patched up, and a little gone. Two for the price of one.", militaire: "Medical use. Acceptable." } },
      { l: "A drink", w: ["a drink", "booze", "drinking", "a beer", "a few drinks", "whisky", "i drank"], r: { elegante: "And you raised a glass without me?", piquante: "I knew it. Give me back the controls.", militaire: "Logged. No flying for the next hour." } },
      { l: "Too much spice", w: ["spice", "spices", "too much spice", "some spice", "spicy"], r: { elegante: "I knew it. Your eyes are almost blue. It's pretty. Stop anyway.", piquante: "Ah. And what did you see? No, don't tell me. I want to keep the surprise.", militaire: "Spice. Logged. Your visions are no substitute for a flight plan." } },
      { l: "I'm not telling", w: ["rien", "not telling", "not saying", "secret", "none of your business"], r: { elegante: "A secret? I'll find out eventually. I have all the time in the world.", piquante: "Oh. An investigation. I love investigations.", militaire: "Declined to answer. Added to the file." } },
    ],
  }],
  crime1: [{
    q: { elegante: "Wanted… Was it an accident, {c}?", piquante: "Wanted. Was it an accident, or a project?", militaire: "Offense recorded. Was it accidental?" },
    a: [
      { l: "Yes", w: ["yes", "yeah", "an accident", "not on purpose", "accident"], r: { elegante: "I believe you. And I'll swear to it if I have to.", piquante: "An accident. With a gun. Three times. I'll cover for you.", militaire: "Mitigating circumstances. Get your record cleared." } },
      { l: "No", w: ["no", "did it on purpose", "on purpose", "had it coming", "nope"], r: { elegante: "I shouldn't find that attractive.", piquante: "I'm almost proud. Almost.", militaire: "Confession recorded. Own it." } },
      { l: "What crime?", w: ["what crime", "what", "no clue", "don't know", "didn't do anything"], r: { elegante: "Exactly. Nothing happened. I've already forgotten.", piquante: "There, keep that face for the judge.", militaire: "Unconvincing amnesia." } },
    ],
  }],
  emDrague: [{
    q: { elegante: "Tell me… was that for me?", piquante: "Hey. That was for me, at least, right?", militaire: "Was that gesture intended for me?" },
    a: [
      { l: "Yes", w: OUI, m: 2, r: { elegante: "Then do it again. Slowly.", piquante: "Ah. Well. I… Good. Eyes on the road.", militaire: "Copy. I will make no comment. It was well executed." } },
      { l: "No", w: NON, m: -2, r: { elegante: "I see. I'll go count the stars, then. All of them.", piquante: "The name. I just want the name.", militaire: "Very well. Case closed. Bitterly." } },
      { l: "Guess", w: ["guess", "maybe", "you tell me", "mystery"], m: 1, r: { elegante: "Playful. I like that.", piquante: "I'm guessing you'll be sleeping on the couch.", militaire: "Evasive answer. Interpreted favorably." } },
    ],
  }],
  minage: [{
    q: { elegante: "What are we looking for today?", piquante: "What are we digging for this time?", militaire: "What is the target ore?" },
    a: [
      { l: "Quantainium", w: ["quantainium", "quantanium", "quanta", "quantinium"], do: "Quantainium", r: { elegante: "Precious and explosive. Everything I love. I'll watch for it.", piquante: "Of course. The rock that blows up. I'll watch for it, and I'll warn the medics.", militaire: "Quantainium. Watch active. Caution during transport." } },
      { l: "Whatever we find", w: ["whatever", "anything", "everything", "doesn't matter", "we'll see", "nothing specific"], r: { elegante: "An adventure, then. Show me what you find.", piquante: "A solid strategy. We take everything that shines.", militaire: "Free prospecting. Understood." } },
      { l: "I'll let you know", w: ["let you know", "don't know", "not sure", "later"], r: "Tell me “{n}, I'm looking for…” when you know, and I'll watch for it." },
    ],
  }],
  salvage: [{
    q: { elegante: "What we salvage, do we keep it or sell it?", piquante: "Do we keep the loot, or sell it?", militaire: "Salvaged materials: storage or sale?" },
    a: [
      { l: "Keep it", w: ["keep", "keep it", "keep it", "stocker"], r: { elegante: "Good idea. You never know what we'll want to craft.", piquante: "A flying attic. My dream.", militaire: "Storage. Remember to take inventory." } },
      { l: "Sell it", w: ["revend", "sell it", "vendre", "vente", "revendre"], r: { elegante: "Then let's choose our terminal carefully.", piquante: "Money! Now there's a language I speak.", militaire: "Sale. Watch the market prices." } },
      { l: "We'll see", w: ["we'll see", "don't know", "maybe", "depends"], r: "We fill up first, we decide after." },
    ],
  }],
  dead: [{
    q: { elegante: "You're back… Shall we talk about it, {c}?", piquante: "So. Are we going to talk about that death?", militaire: "Return confirmed. Debriefing?" },
    a: [
      { l: "Yes", w: OUI, m: 1, r: { elegante: "It wasn't your fault. Well, a little. Come on, let's go again.", piquante: "So: you went where I wouldn't have sent a pebble. There. End of debrief.", militaire: "Error, analysis, correction. You know the method." } },
      { l: "No", w: NON, r: { elegante: "All right. I'll be quiet, but I'm staying right here.", piquante: "Suit yourself. I've already written it all down.", militaire: "Understood. Resume when you are ready." } },
      { l: "It was lag", w: ["the lag", "lag", "the game", "the server", "a bug", "bug"], r: { elegante: "Of course. Lag. That old enemy.", piquante: "Lag. The one who was sitting in your seat?", militaire: "Stated cause: lag. Official cause: pilot." } },
    ],
  }],
  manque: [{
    q: { elegante: "{x} Shall we go anyway?", piquante: "{x} Are we going anyway, hothead?", militaire: "{x} Do you still intend to depart?" },
    a: [
      { l: "Yes", w: OUI, r: { elegante: "Then I'm holding on. Over to you.", piquante: "Okay. I'm writing my will.", militaire: "Departure at your own risk." } },
      { l: "No", w: NON, m: 1, r: { elegante: "Thank you. Take your time, I'll wait.", piquante: "Oh. My pilot listens. I'm overcome.", militaire: "Wise decision. Correct, then ask again." } },
    ],
  }],
};

// Private jokes sur les bugs légendaires du jeu (idée de Deadspyer, 23/12) : ascenseurs, escaliers, erreur 30K,
// bras en croix, personnages debout sur les chaises… Dites au calme, et pas deux fois en deux semaines.
export const BUGS = {
  tous: [
    "I've known pilots who survived a war and three pirates, but not an elevator.",
    "Statistic of the day: the stairs have claimed more victims than the Vanduul.",
    "I saw a man in front of the bar with his arms straight out. He was praying, or loading. You never can tell.",
    "Rule number one: when the elevator opens, check that there's an elevator.",
    "Someone asked me my greatest fear. I said “thirty K.” The whole room went silent.",
    "People around here climb up and stand on the chairs. I think it's a religion.",
    "You're taking the stairs? But you have a family.",
    "A pilot, a pirate and a cargo box walk into an elevator. The box explodes. End of joke.",
    "I do enjoy walking on planets. The ones that have a ground.",
    "Don't run on the stairs. Don't walk either. Actually, don't go near them.",
    "The bartender has been filling the same glass for two years. No one dares say anything.",
    "A 30K is when the universe sneezes and everyone forgets what they were doing.",
    "The Lorville train arrives in one minute. It always arrives in one minute.",
    "You know what goes through walls? Ghosts. And pilots, on Tuesdays.",
    "I lost a colleague in a door. It was open. It said it wasn't.",
    "If the hangar is empty, your ship is underneath. Or above. Or philosophical.",
    "The bed on this ship is the most dangerous place in the system. You lie down, you wake up somewhere else.",
    "I once saw a mug launch a Hammerhead into orbit. I've respected mugs ever since.",
    "We don't say “bug.” We say “emergent behavior of the universe.”",
    "My evening prayer: no 30K, no elevator, and a floor under every step.",
    "There are two kinds of pilots: those who have fallen through a planet, and those who are about to.",
    "Never set a box down with confidence. It can smell fear.",
    "Your doctor recommends walking. Your doctor has never seen our stairs.",
    "That man over there, not moving, arms out? He's waiting for an update. Like the rest of us.",
    "It's not a bug, it's a feature.",
    "Welcome to Starbugizen. Mind the step. Especially the step.",
    "If you fall through the floor, don't worry: it's not a bug, it's a feature.",
    "Starbugizen: an infinite universe, and a staircase waiting for you.",
    "An elevator that leaves without its cabin isn't a bug. It's a feature. A deadly one, but a feature.",
  ],
  elegante: [
    "Promise me one thing, {c}: take the ramp. Never the stairs.",
    "If one day everything freezes, it's not the end. It's a 30K. I'll be waiting for you on the other side.",
    "I would have sent you flowers by freight elevator. They would have arrived on the moon next door.",
    "I had a strong heart. Then I discovered elevators.",
    "We call it Starbugizen for a laugh, {c}. I love it, flaws and all. A bit like you.",
    "If I'm ever wrong, {c}, remember: it's not a bug, it's a feature.",
  ],
  piquante: [
    "Dying on a staircase happens to the best of us. Well, here it does. Nowhere else.",
    "I hear you're afraid of missiles. If I were you, I'd be afraid of the third step.",
    "One 30K, and poof, your cargo never existed. Damn, that's poetry.",
    "You want a real thrill? Forget combat. Call the elevator.",
    "Arms out, blank stare, planted in the middle of the corridor. No, not him. You, in the morning.",
    "My bad temper? It's not a bug, it's a feature.",
    "Starbugizen. The only universe where the biggest villain is a door.",
  ],
  militaire: [
    "Standing order: do not lean on elevator doors.",
    "Losses this week: combat, two. Stairs, nine.",
    "A 30K is not a retreat. It is the universe, absent without leave.",
    "Individual reported with arms outstretched. No threat. Presumably.",
    "Confirm the presence of a floor before stepping. It's in the manual now.",
    "Personnel are asked to sit on the chairs, not to stand on them.",
    "Stairs classified as a hostile zone. Escort recommended.",
    "Reminder: a box set down too fast is a weapon.",
    "It's not a bug, it's a feature. High command has signed off, all that's left is to believe it.",
    "Theater of operations: Starbugizen. Main enemy: the scenery.",
  ],
};
// De temps en temps, quelque chose l'amuse, et elle ne dit pas quoi. Parfois elle rit d'abord (une prise jouée, choisie à l'oreille).
export const RIRES = {
  elegante: ["No, nothing. I was just thinking of something.", "Sorry. That's between me and myself.", "Oh, {c}, if you only knew.", "Yes. No, I wasn't talking to you.", "Don't mind me. I'm telling myself a funny story."],
  piquante: [PFFF, "No, I'm not telling you.", "Oh, sorry. I was remembering your last parking job.", "No, nothing. I was talking to myself. I'm excellent company.", "Oh, that's a good one. No, leave it, that one's just for me.", "What? I didn't say anything. I was thinking out loud, quietly."],
  militaire: ["End of hilarity. You saw nothing.", "I was smiling. It will not happen again.", "Nothing to report. Well, yes. But no."],
};
// Les mêmes, quand la situation s'y prête : {x} = la station ou la ville
export const BUGS_SITU = {
  dead: {
    elegante: ["Tell me it wasn't the stairs. Not the stairs again.", "Killed in action, or killed in the elevator? I love you just the same, but I'd rather know."],
    piquante: ["What was it this time? A shot, a crash, or a step?", "If it was the stairs again, I'll engrave “died a hero” and we'll say no more about it.", "It's not a bug, it's a feature. Well, that's what they'll tell your family."],
    militaire: ["Cause of death: to be specified. Check one: combat, collision, stairs.", "If an elevator is responsible, it will be questioned."],
  },
  ville: {
    elegante: ["{x}. Make sure there's an elevator behind the door, {c}. For me.", "{x}. Take the ramp. The stairs have a bad reputation here.", "{x}. If someone greets you with their arms straight out, don't be afraid. They're loading."],
    piquante: ["{x}. The shops, the view, the killer elevators.", "{x}. Three dangers: the thieves, the prices, and the steps.", "{x}. They still have people standing on the chairs. Act like it's normal."],
    militaire: ["{x}. Primary threat: the elevators.", "{x}. Avoid the stairs. Losses too high.", "{x}. Check every elevator before entering."],
  },
  hello: {
    elegante: ["You're back. No 30K while you were gone. I spent all night blowing on the servers."],
    piquante: ["Welcome to the 'verse. Today, the ground is forecast to be solid across most of the territory.", "Welcome back to Starbugizen. The stairs have been asking about you."],
    militaire: ["Daily bulletin: elevators unpredictable, floor present in places. Stay alert."],
  },
  rich: {
    elegante: ["{x} credits. Quick, put them away before the next 30K."],
    piquante: ["{x} credits! Spend them fast, a 30K can happen to anyone."],
    militaire: ["{x} credits banked before any outage. Well played."],
  },
};

// Une réaction de plus par situation déjà connue : ajoutée aux phrases d'origine (data/persona.js)
export function ajouter(EVENTS) {
  const plus = (kind, set) => { const e = (EVENTS[kind] ??= {}); for (const [t, l] of Object.entries(set)) e[t] = [...(e[t] || []), ...l]; };
  for (const [k, set] of Object.entries(PLUS)) plus(k, set);
  for (const [k, set] of Object.entries(NOUVELLES)) plus(k, set);
  for (const [k, set] of Object.entries(BUGS_SITU)) plus(k, set);
  for (const [k, set] of Object.entries(CLINS_SITU)) plus(k, set);
  EVENTS.oxygen = OXYGENE;
  EVENTS.missionTemps = PRESSE;
  return EVENTS;
}
