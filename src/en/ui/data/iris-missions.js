// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris dit des missions (core/missions.js) et des minuteurs (core/minuteur.js), selon son caractère.
// {c} : comment elle t'appelle. {x} : une durée ou un nombre. {m} : le nom du minuteur.
// Aucune phrase ne suppose si le pilote est un homme ou une femme.

// Avant le titre de la mission, lu tel que le jeu l'écrit
export const INTRO = {
  elegante: ["New mission.", "We've got a mission, {c}.", "Here's what awaits us."],
  piquante: ["New mission.", "Oh look, work.", "Right, somebody wants something from us."],
  militaire: ["Mission orders.", "New contract.", "Mission logged."],
};
// Après un objectif rempli, avant le suivant
// L'objectif suivant est ailleurs, et Helm connaît l'endroit : comme un GPS. {x} : le lieu
export const VERS = {
  elegante: ["On to the next destination: {x}.", "Now that that's done, on to {x}.", "Next destination: {x}. I'll meet you there, {c}."],
  piquante: ["Okay, now that that's out of the way, off to {x}.", "Come on, no dozing off: next up, {x}.", "Next destination: {x}. And no getting lost."],
  militaire: ["Next destination: {x}.", "Next objective at {x}. Set your heading.", "Proceed to {x}. Set your route."],
};
export const SUITE = {
  elegante: ["And now:", "What's next, {c}:", "Next step:"],
  piquante: ["No dawdling. Up next:", "Good. Now:", "And we're not done:"],
  militaire: ["Next stage:", "Next objective:", "Carry on:"],
};
export const AUCUNE = {
  elegante: ["You're not tracking any contract, {c}. Pick one in your mobiGlas.", "No mission tracked. We're free, let's enjoy it."],
  piquante: ["What mission? You're not tracking one.", "No contract tracked. The mobiGlas does open, you know."],
  militaire: ["No contract tracked. Select one in the mobiGlas."],
};

export const GENRES = {
  sauvetage: {
    elegante: ["A rescue. I love arriving at just the right moment.", "We're getting someone out of a tight spot. It suits you, {c}.", "Someone's expecting us. Well, someone's hoping for us.", "A rescue. And I do love a grand entrance.", "We're off to help. Missions like this are why I like you."],
    piquante: ["Oh, cool, we're doing a rescue. For once, we're not the ones being saved.", "A rescue! We show up, we help, and we pretend it was easy.", "Someone called for help, and they got us. Poor thing.", "We're going to save people. Try not to land on them.", "A rescue. I'm preparing my finest speech."],
    militaire: ["Rescue mission. Time is against us.", "Distress call accepted. En route.", "Assistance requested. Approach with caution.", "Rescue. Check your shields before arrival."],
  },
  cargo: {
    elegante: ["Look at everything we have to haul. I hope you're good at packing, {c}.", "Hauling. A route, some boxes, and you. That's enough for me.", "We're delivering. Strap those boxes down, I hate it when things slide.", "Cargo to carry. I'll watch the route, you watch the hold.", "Freight. It's calm, it's honest, and it leaves us time to talk."],
    piquante: ["Oh, look, we have to haul all that. It'll never fit in the ship. You'd better pack well.", "Cargo. We're playing stack the boxes, but in space.", "We're delivery drivers now. I want a cap.", "Boxes, and more boxes. If one of them moves on its own, I've never seen it before.", "Hauling. And we don't lose anything on the way this time."],
    militaire: ["Freight transport. Distribute the load.", "Cargo for delivery. Check the tie-downs.", "Logistics mission. Check your hold space.", "Convoy of goods. Stay on guard, it attracts attention."],
  },
  minage: {
    elegante: ["Ores to find. I like it when you take your time.", "We're looking for precious rocks. You'll have the eye for it, I know.", "A harvest. Easy with the laser, {c}.", "Time to dig a little. I'll save you the shiniest ones."],
    piquante: ["Mining! Off to bother some rocks again.", "They're paying us to break rocks. What a time to be alive.", "Resources to bring back. Take the pretty ones, leave the ugly ones.", "Mining. In the green zone. The GREEN one."],
    militaire: ["Extraction mission. Monitor your charge.", "Resource collection. Method and patience.", "Extraction requested. Check your equipment."],
  },
  salvage: {
    elegante: ["Salvage. We're giving a wreck a second life.", "A wreck to strip. With respect, {c}.", "We're picking up what others left behind. There are always beautiful things."],
    piquante: ["Scrap metal! We're the junk haulers now.", "A wreck to scrape. Take a good look, that could be us tomorrow.", "Salvage. If you find a toaster, it's mine."],
    militaire: ["Salvage mission. Secure the area first.", "Material recovery. Stay alert."],
  },
  combat: {
    elegante: ["Combat. I prefer it when we dance, but I'm with you.", "There'll be shooting. Stay close to me, {c}.", "We're about to make some noise. Do it with elegance.", "People to persuade. In your own way, I suppose.", "A dangerous mission. Come back in one piece, that's all I ask."],
    piquante: ["A brawl! I'm keeping score.", "We're going to make some friends. Well, the opposite.", "Combat. The fire button is the one you like best.", "I smell gunpowder. Make sure it isn't our engines.", "We're going to hit people. It's wrong. I love it."],
    militaire: ["Combat mission. Check weapons and shields.", "Hostiles expected. Stay together.", "Engagement authorized. Conserve your ammunition.", "Offensive operation. Spot before you shoot."],
  },
  defense: {
    elegante: ["We're protecting someone. I like that role.", "An escort. You stay up front, I'll watch our backs.", "Someone's been entrusted to us, {c}. Let's take good care of them."],
    piquante: ["Defense. We take the hits for everyone else. Great.", "We're playing bodyguard. Put on your dark glasses.", "An escort. The hard part is stopping them from flying into the scenery."],
    militaire: ["Protection mission. No one gets through.", "Position defense. Hold the line.", "Escort. Stay close to the convoy."],
  },
  prime: {
    elegante: ["A hunt. I love the way you follow a trail.", "Someone's hiding. Not for long, with you around.", "A target. Calm, patience, and a single pass."],
    piquante: ["A bounty! Someone's about to have a bad day. I hope it isn't us.", "We're hunting. Try to get there before they finish their coffee.", "A price on somebody's head. Make sure it's the right head.", "A target. They'll run, you'll grumble, I'll laugh."],
    militaire: ["Target designated. Identify before engaging.", "Bounty contract. The target may be escorted.", "The hunt is on. Stay discreet until contact."],
  },
  enquete: {
    elegante: ["An investigation. What are we going to find today?", "There's a mystery behind this. Keep your eyes open, {c}.", "We're looking for answers. I love it when you frown."],
    piquante: ["Oh, cool, we're investigating. What are we going to find today? My money's on a body.", "An investigation! I'll be the bad cop.", "We're going to dig through other people's stuff. Finally, a mission made for me.", "A mystery. If it's another intern who lost their badge, I quit."],
    militaire: ["Investigation mission. Note anything out of the ordinary.", "Information search. Look before you touch anything.", "Investigation. Proceed with caution."],
  },
  livraison: {
    elegante: ["A delivery. Someone can't wait to get this.", "A package to carry. We'll go gently, it may be fragile.", "We're playing messenger, {c}. It's romantic, deep down."],
    piquante: ["A delivery. Ring, drop, run.", "A package. Don't shake it. Okay, a little, just so we know.", "We're the post office now. Only faster. I hope."],
    militaire: ["Delivery to be made. Protect the package.", "Package transport. Stick to the route."],
  },
  course: {
    elegante: ["A race. Take my breath away.", "Speed. I'm holding on tight, {c}."],
    piquante: ["A race! The scenery is solid, fair warning.", "We're racing. Second place pays for repairs."],
    militaire: ["Speed trial. Clean lines.", "Race. Control your braking."],
  },
  autre: {
    elegante: ["I like the look of this. We'll go whenever you want.", "Let's see where this takes us, {c}.", "A new story for us to tell."],
    piquante: ["I don't know what it is, but it pays. Let's go.", "Why not. We've done worse.", "Mysterious. I like it, and I don't trust it."],
    militaire: ["Read the instructions carefully before departure.", "Mission accepted. At your command."],
  },
};

// Le contrat a une fin. {x} : le temps qu'il reste
export const LIMITE = {
  elegante: ["Careful, this one has a time limit: {x}. I'll warn you if it gets tight.", "We have {x}, no more. I'll keep an eye on the clock."],
  piquante: ["Heads up, we're on a time limit for this one: {x}. I'll tell you if we're cutting it close.", "There's a stopwatch: {x}. So no stopping to admire the view."],
  militaire: ["Time limit: {x}. I will alert you.", "Deadline: {x}. The countdown has started."],
};
export const PRESSE = {
  elegante: ["{x} left for the mission, {c}. It's getting tight.", "Only {x} left to finish. I know you can do it."],
  piquante: ["{x} left for the mission. Now would be the time to stop dawdling.", "Only {x} left. It'll be close, and I promised I'd say so."],
  militaire: ["{x} left for the mission. Pick up the pace.", "Time remaining: {x}."],
};
// Plus de caisses que de place. {x} : à livrer ; {m} : la soute
export const TROP = {
  elegante: ["{x} SCU to deliver, and the ship holds {m}. It'll take several trips, {c}."],
  piquante: ["{x} SCU, and we have room for {m}. It'll never fit. Even if we push.", "{x} SCU in a ship that holds {m}. I'll let you think about that."],
  militaire: ["{x} SCU to deliver with a capacity of {m}. Plan for several runs."],
};

// ------------------------------------------------------------------ minuteurs
export const MINUTEUR = {
  lance: {
    elegante: ["{m}: {x}, starting now. I'll mind the clock.", "{m}, {x}. I'll let you know, {c}."],
    piquante: ["{m}, {x}. Countdowns are my favorite part.", "{m}: {x} on the clock. Tick, tock."],
    militaire: ["{m} timer: {x}. Countdown started.", "{m}: {x}. I will alert you."],
  },
  reste: {
    elegante: ["{m}: you have {x} left.", "{m}: {x} to go, {c}."],
    piquante: ["{m}: {x}. Just saying.", "{m}: {x} left. Shall we speed up?"],
    militaire: ["{m}: {x} left.", "{m}, time remaining: {x}."],
  },
  fini: {
    elegante: ["It's time, {c}. {m}, time's up."],
    piquante: ["Ding. {m}, all done."],
    militaire: ["{m}: time expired."],
  },
  // Le Quantainium : lui, il explose
  danger: {
    elegante: ["Quantainium: only {x} left. Land, or jettison it. I care about us."],
    piquante: ["Quantainium: {x}. After that, we're fireworks."],
    militaire: ["Quantainium: {x}. Deliver or jettison the cargo."],
  },
  boum: {
    elegante: ["Time's up for the Quantainium. If there's any left on board, jettison it now."],
    piquante: ["Time's up. If there's any Quantainium left on board, no more discussion, we're dumping it."],
    militaire: ["Time expired. Jettison the Quantainium immediately."],
  },
};
