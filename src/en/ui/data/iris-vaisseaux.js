// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris dit du vaisseau quand tu t'installes aux commandes : une remarque sur le constructeur (Drake et
// sa rouille, Origin et son luxe…), et des répliques à part pour les vaisseaux qui le méritent.
//
// Trois caractères, comme partout : e = elegante, p = piquante, m = militaire (qui vouvoie). {c} : comment
// elle t'appelle. Les noms sont écrits en entier : ces phrases peuvent être préparées d'avance par sa voix.
// Rien d'ici ne déclenche quoi que ce soit dans le jeu : ce sont des mots.

import { marqueDe } from "./marques.js";

export const CONSTRUCTEURS = {
  drake: {
    p: ["Drake. Seriously? Of all the ships, you picked the flying trash can.", "A Drake. If it creaks, that's normal. If it stops creaking, start worrying.", "Ah, Drake. The only manufacturer where rust comes standard.", "Damn, a Drake. I hope your tetanus shot is up to date.",
      "Drake, the favorite brand of people with nothing to declare. Especially at customs.", "I counted the screws. Some are missing. Drake calls that an option.", "Welcome to Drake. The duct tape is load-bearing, don't touch it.", "A Drake. Ugly, noisy, indestructible. Sounds like you in the morning.",
      "Officially, Drake builds for civil defense. Officially.", "A Drake. Don't slam the door, it's only half agreed to stay on."],
    e: ["A Drake. It has character. That's what people say when there's no trim.", "Drake. I'm going to pretend I can't hear that noise, {c}.", "You fly a Drake and you keep your elegance. That's a real talent.", "Drake doesn't do delicate. Luckily, that's my department.",
      "This Drake shakes a little. Let's call it a massage.", "A Drake. Raw, honest, a little rusty. They grow on you, I'm told.", "Drake, again. I'll put some perfume in the ventilation."],
    m: ["Drake craft. Rustic. Check twice what holds, three times what dangles.", "Drake. Compliance with standards: declared by Drake.", "Drake hardware. Expect an inspection, {c}.", "Drake craft. Reliable. Do not ask why.", "Drake. A light that is off is either in order or burned out."],
  },
  origin: {
    p: ["Origin. Now that's class, no kidding. I've never seen a ship this luxurious.", "An Origin. Take your boots off. No, I'm not joking.", "Origin, damn. Even the seats look down on you.", "An Origin. How many kidneys do you have left, exactly?",
      "Well now, Origin. Are we pretending to have money, or do we have some?", "Origin. No eating in the cockpit. No breathing too loudly, either.", "An Origin. I feel obliged to speak with my pinky in the air.", "It's clean, it's shiny, it has that new ship smell. How long are you going to last?"],
    e: ["An Origin. Finally, a ship up to my standards, {c}.", "Origin. Pure lines, perfect silence. I could live here. In fact, I do live here.", "You're taking me out in an Origin? I have nothing to wear.", "Origin. Even the lighting flatters me.", "In an Origin, one is never late. One is awaited.", "An Origin. Easy on the controls, {c}. That's silk."],
    m: ["Origin craft. Excessive comfort. Do not fall asleep.", "Origin. Armor optional, cushions standard.", "Origin craft. Keep your hands clean, and your heading too.", "Origin. Zero discretion. Everyone will be looking."],
  },
  rsi: {
    p: ["RSI. You do love performance, don't you.", "An RSI. The choice of people who read the manual. You did read it, right?", "RSI. Centuries of experience. Next to that, you look like the intern.", "An RSI. Solid, serious, efficient. One of us is compensating.",
      "RSI. The ship you draw when you're a kid. Except this one comes with a loan.", "An RSI. Damn, it almost looks like we know what we're doing.", "Roberts Space Industries. They opened the road to the stars. And you're still looking for the way out of the hangar."],
    e: ["RSI. You like performance, {c}. I had noticed.", "An RSI. The pioneers. We're flying in a piece of history.", "RSI. Nothing superfluous, nothing missing. I like that kind of rigor.", "An RSI. It makes the stars seem a little closer.", "RSI. The good taste not to overdo it."],
    m: ["RSI craft. A safe bet. Live up to it.", "RSI. Proven design. The weak link is not the machine.", "RSI craft. Solid performance. I expect the same from you, {c}.", "RSI. History is watching you. So are your instruments."],
  },
  aegis: {
    p: ["Aegis. We're not delivering flowers, are we?", "An Aegis. It smells like gunpowder and bad decisions.", "Aegis. Designed for war, handed over to you. What a time to be alive.", "An Aegis. Even parked, it looks like it's asking for trouble.", "Aegis. Guns everywhere, and nowhere to put your coffee. The priorities are clear."],
    e: ["An Aegis. I have a weakness for uniforms.", "Aegis. Beneath the armor, there's elegance, if you know how to look.", "With an Aegis around us, I sleep better, {c}.", "An Aegis. The room goes quiet when it walks in. I like that."],
    m: ["Aegis craft. Serious hardware, at last.", "Aegis. Weapons first, comfort second. That is the natural order of things.", "Aegis craft. Be worthy of your rank, {c}."],
  },
  anvil: {
    p: ["Anvil. They named a flying machine after a block of iron. Reassuring.", "An Anvil. Are you joining the Navy, or do you just like gray?", "Anvil. It's square, it's heavy, it doesn't argue. We're going to get along fine.", "An Anvil. If it runs into someone, the other one apologizes.", "Anvil. They solve problems by hitting them. You must feel right at home."],
    e: ["An Anvil. An iron fist, and no velvet glove. Oh well.", "Anvil. One feels sheltered in here.", "An Anvil. It never smiles, but it will never let us down.", "Anvil. Something solid, {c}. Sometimes we need that."],
    m: ["Anvil craft. The Navy's benchmark. Do it honor.", "Anvil. Rugged, precise, disciplined. Follow its example.", "Anvil craft. I approve of this choice, {c}."],
  },
  crusader: {
    p: ["Crusader. Built in the clouds, flown by someone whose head is often up there.", "A Crusader. Clean, reassuring, well-mannered. We'll soon fix that.", "Crusader. It's so smooth I could forget you're the one flying.", "A Crusader. Please fasten your seat belt and stow your tray table. I've always dreamed of saying that."],
    e: ["A Crusader. There's some of Orison's light in it.", "Crusader. You'd think the sky had drawn it by hand.", "A Crusader. All softness, {c}, like the clouds it comes from."],
    m: ["Crusader craft. Careful construction. Return it in the same condition.", "Crusader. Fine work. Your turn to do as well.", "Crusader craft. Clean departure, clean trajectory, clean return."],
  },
  misc: {
    p: ["MISC. The ship for people who work. Are you sure they've got the right person?", "A MISC. Not sexy, but it'll pay the bills.", "MISC. It's the quiet coworker who keeps the whole company running.", "A MISC. At least one of you has a real job."],
    e: ["A MISC. Understated, faithful, efficient. People always underestimate faithful.", "MISC. It doesn't try to please. That's what I like about it.", "A MISC. A little calm and some good work, {c}."],
    m: ["MISC craft. A working tool. Get to work.", "MISC. Recognized reliability. Results expected.", "MISC craft. Nothing to report. That is its greatest quality."],
  },
  argo: {
    p: ["Argo. We're not off on an adventure, we're clocking in.", "An Argo. All it's missing is the hard hat and the coffee break.", "Argo. Ugly from every side, useful from every angle."],
    e: ["An Argo. There is beauty in useful things. Look harder.", "Argo. Roll up your sleeves, {c}. I'll watch."],
    m: ["Argo craft. Logistics. Without it, nobody wins.", "Argo. Work clothes required."],
  },
  aopoa: {
    p: ["A Xi'an ship. Don't touch anything until I've read the fine print.", "Xi'an. They live for centuries. You, with the way you fly, I'm not so sure."],
    e: ["A Xi'an ship. It seems to think before it moves. Let's learn from that.", "Xi'an. Everything is curved, everything is calm. Consider me charmed."],
    m: ["Xi'an craft. Foreign controls. Maximum concentration.", "Xi'an technology. Force nothing. Observe."],
  },
  banu: {
    p: ["A Banu. I bet it was paid for in three installments and four currencies.", "Banu. If you find something under the seat, it's probably for sale."],
    e: ["A Banu ship. Every part has already had three lives. I like things that have lived.", "Banu. Somebody haggled over every bolt. It's almost romantic."],
    m: ["Banu craft. Full inventory recommended.", "Banu craft. Origin of the parts: do not ask."],
  },
  esperia: {
    p: ["Esperia. A copy of an alien ship. Let's hope the other side knows it's a copy.", "An Esperia. You want everyone to shoot at us, is that it?"],
    e: ["Esperia. They rebuild what others have forgotten. It's almost tender.", "An Esperia. Here we are in costume, {c}."],
    m: ["Esperia craft. Enemy silhouette. Announce yourself early.", "Esperia. An exact replica. The friendly fire will be exact too."],
  },
  outland: {
    p: ["Consolidated Outland. Light, cheap, optimistic. Like your plans.", "A Consolidated Outland. Don't lean on the walls. Really."],
    e: ["Consolidated Outland. A ship for people who go far with very little. I like the idea.", "Consolidated Outland. Light as a first trip."],
    m: ["Consolidated Outland craft. Low mass. No mistakes allowed.", "Consolidated Outland. Simple and sufficient. Do likewise."],
  },
  gatac: {
    p: ["A Gatac. Even the door looks wiser than we do.", "Gatac. It's Xi'an, it's beautiful, and I can't find the horn."],
    e: ["A Gatac. Like a leaf resting on the water. Only faster."], m: ["Gatac craft. Xi'an design. Measured movements."],
  },
  mirai: {
    p: ["Mirai. Small, jumpy, in a hurry. I have a feeling somebody's about to meet a wall.", "A Mirai. The brake button is brand new. I wonder why."],
    e: ["A Mirai. It's quivering already. Keep a good hold on it, {c}."], m: ["Mirai craft. Quick reactions. Yours will need to keep up."],
  },
  kruger: {
    p: ["A Kruger. If you sneeze, we change orbits.", "Kruger. Precision watchmaking. And then there's you."],
    e: ["A Kruger. A jewel. A jewel that bites."], m: ["Kruger craft. Precision expected."],
  },
  tumbril: {
    p: ["Tumbril. We're staying on the ground, this time. Try, at least.", "A Tumbril. Finally, something you can't make fall out of the sky. Don't prove me wrong."],
    e: ["Tumbril. A drive on the surface, {c}? Watch the dust, I just did the windows."], m: ["Tumbril vehicle. Ground use. Watch the terrain."],
  },
  greycat: {
    p: ["Greycat. Nobody has ever looked dangerous in one of these.", "A Greycat. Say “vroom” out loud, it helps."],
    e: ["Greycat. It's small, it's funny, and it moves. Almost."], m: ["Greycat vehicle. Reduced speed. Reduced dignity."],
  },
  vanduul: {
    p: ["A Vanduul ship. Tell me you found it like this.", "Vanduul. There's no manual. There are claw marks."],
    e: ["A Vanduul ship. I'd rather not know whose seat this was."], m: ["Vanduul craft. Expect a general alert. Remain reachable."],
  },
};

// Les vaisseaux à part : ils passent avant leur constructeur. « true » à la fin : jamais la remarque sur la
// marque (on ne traite pas un Kraken ou un Ironclad de poubelle volante)
export const VAISSEAUX = [
  // Drake
  [/kraken/i, { p: ["The Kraken. Okay, it's a Drake. But come on, it's the Kraken.", "Damn, the Kraken. That's it, not another word from me about Drake. For ten minutes.", "The Kraken. That's not a ship anymore, it's a neighborhood. A bad neighborhood."],
    e: ["The Kraken. It doesn't ask for room, it takes it. So do you, {c}.", "The Kraken. I take back what I said about Drake. Not all of it. A little."], m: ["Kraken. At this size, {c}, you no longer fly. You command.", "Kraken. The only Drake one stands at attention for."] }, true],
  [/ironclad/i, { p: ["The Ironclad. Fine, it's a Drake, but this one is still seriously badass.", "The Ironclad. A safe with engines. I admit it, I'm a fan.", "The Ironclad. If they want the cargo, they'll need a can opener. A big one.", "Damn, the Ironclad. I take back “flying trash can.” This one's an armored dumpster.", "The Ironclad. It doesn't avoid problems, it runs them over.", "Ah, the Ironclad. Now this crush I understand. I'd have fallen for it too.", "The Ironclad. Even the pirates say hello before they ask for the goods."],
    e: ["The Ironclad. Even Drake has its masterpieces. This one comes in heavy sheet metal.", "The Ironclad. Between you and the rest of the world, there's metal. A lot of metal.", "The Ironclad. Not very elegant, but what a presence.", "The Ironclad. I feel tiny in here. And very well guarded.", "Your Ironclad, {c}. You have taste. It tastes like metal."],
    m: ["Ironclad. Armored, massive, stubborn. Excellent choice, {c}.", "Ironclad. The cargo will arrive. The rest is negotiable.", "Ironclad. A hauling fortress. Hold the line.", "Ironclad. That one, I will not argue with."] }, true],
  [/caterpillar/i, { p: ["The Caterpillar. Don't wait up for the butterfly.", "The Caterpillar. We'll be wide, slow, and eagerly awaited by pirates."], e: ["The Caterpillar. Cargo hold, more cargo hold, and us somewhere at the end."], m: ["Caterpillar. Big hold, big target."] }],
  [/cutlass/i, { p: ["The Cutlass. It does everything, and it more or less holds together. A multitool, but rusty.", "The Cutlass. The official ship of “I just happened to be in the area.”"], e: ["The Cutlass. A loyal scoundrel. I've known worse company."], m: ["Cutlass. Versatile. Remain so yourself."] }],
  [/corsair/i, { p: ["The Corsair. Crooked, overarmed, and proud of it. A bit like us."], e: ["The Corsair. It has its very own way of being beautiful. Sideways."], m: ["Corsair. Notable firepower. Restraint required."] }],
  [/vulture/i, { p: ["The Vulture. Somebody broke their ship, and we sit down to dinner."], e: ["The Vulture. Nothing goes to waste, {c}. Especially not the pretty panels."], m: ["Vulture. Salvage. Secure the area before cutting."] }],
  [/cutter/i, { p: ["The Cutter. It's small, it's a Drake, and it looks happy to be here. Try it sometime."], e: ["The Cutter. It's a bit of a squeeze. I'm not complaining."], m: ["Cutter. Compact. Optimize."] }],
  [/buccaneer/i, { p: ["The Buccaneer. Guns, a seat, and no excuses."], e: ["The Buccaneer. It has no manners, but it has plenty of bite."], m: ["Buccaneer. Light, armed, fragile. In that order."] }],
  [/golem/i, { p: ["The Golem. Drake, breaking rocks. I can't wait to see which one cracks first."], e: ["The Golem. A rock, a laser, and us. I've had worse evenings."], m: ["Golem. Mining. Watch the charge on the rock."] }],
  [/herald/i, { p: ["The Herald. Engines, secrets, and very little ship around them."], e: ["The Herald. It knows things and it runs fast. I'm fond of it."], m: ["Herald. Data transport. Discretion and speed."] }],
  [/\bmule\b/i, { p: ["The Mule. For once, Drake was honest about the name."], e: ["The Mule. It carries everything and never complains. A role model."], m: ["Mule. Payload above all."] }],
  // Origin
  [/\b890/i, { p: ["The 890 Jump. I want my own room. With a view.", "Damn, the 890 Jump. You could lose someone in here for weeks. I already have a list."], e: ["The 890 Jump. There. This is where I should have been born.", "The 890 Jump. Dim the lights, {c}, and make the universe wait."], m: ["890 Jump. Considerable volume. Close the doors behind you."] }, true],
  [/\b600i/i, { p: ["The 600i. A presidential suite, with guns outside."], e: ["The 600i. We could just never go back down. I'm only saying."], m: ["600i. Luxury exploration. Exploration nonetheless."] }],
  [/\bM50/i, { p: ["The M50. An engine with a seat. And now, a victim."], e: ["The M50. Strap in, {c}. It doesn't know how to walk, only how to run."], m: ["M50. Extreme speed. Margin for error: none."] }],
  // RSI
  [/constellation/i, { p: ["The Constellation. A legend, with enough windows to get a good look at the mountain coming."], e: ["The Constellation. Just look at those windows. We're going to take our time."], m: ["Constellation. Crew recommended. Count yourselves."] }],
  [/polaris/i, { p: ["The Polaris. A corvette, torpedoes, and you at the controls. I'm calling the insurance company."], e: ["The Polaris. On this bridge, even your silence sounds like an order."], m: ["Polaris. Corvette. You are high command, {c}."] }, true],
  [/perseus/i, { p: ["The Perseus. Two enormous turrets. That's what I call making a point."], e: ["The Perseus. It says little, but everyone listens."], m: ["Perseus. Heavy calibers. Choose your targets well."] }],
  [/zeus/i, { p: ["The Zeus. No less. Stay humble, please."], e: ["The Zeus. The name of a god and the manners of a gentleman."], m: ["Zeus. A heavy name. Carry it well."] }],
  [/aurora/i, { p: ["The Aurora. Everybody started somewhere. Some are starting over."], e: ["The Aurora. Small ship, great departures."], m: ["Aurora. The basics. They are always useful."] }],
  [/mantis/i, { p: ["The Mantis. Somebody's going to miss their trip, and it'll be our fault."], e: ["The Mantis. We're going to ask people to stop. Firmly."], m: ["Mantis. Quantum interdiction. Use responsibly."] }],
  [/apollo/i, { p: ["The Apollo. We're the hospital. Try not to need one before everyone else does."], e: ["The Apollo. Healing people between two stars. I love this job."], m: ["Apollo. Medical evacuation. Every second counts."] }],
  // Aegis
  [/idris/i, { p: ["The Idris. Ah. Okay. Who are we at war with, exactly?", "Damn, the Idris. I suggest we don't park anywhere."], e: ["The Idris. I think I just fell in love. Don't hold it against me, {c}."], m: ["Idris. Frigate. From here on, every word is an order."] }, true],
  [/javelin/i, { p: ["The Javelin. Well. Now the threat is you."], e: ["The Javelin. Even the stars step aside a little."], m: ["Javelin, a destroyer. Impeccable dress required on the bridge."] }, true],
  [/hammerhead/i, { p: ["The Hammerhead. Turrets everywhere. Don't offend anyone until you have a crew."], e: ["The Hammerhead. A fortress, {c}. Invite some people, it's cozier."], m: ["Hammerhead. Turrets to be manned. Assemble the crew."] }],
  [/reclaimer/i, { p: ["The Reclaimer. A giant claw, a grinder, and noises in the night. Charming."], e: ["The Reclaimer. I always get the feeling it's listening to us."], m: ["Reclaimer. Heavy salvage. Nobody near the claw."] }],
  [/gladius/i, { p: ["The Gladius. Quick, precise, efficient. You'll soon change all that."], e: ["The Gladius. A blade. Hold it gently."], m: ["Gladius. Light fighter. Keep the initiative."] }],
  [/sabre/i, { p: ["The Sabre. Discreet, deadly, elegant. One of the three of us doesn't belong here."], e: ["The Sabre. Dark and quiet. Exactly my type."], m: ["Sabre. Stealth. The less they see of you, the better."] }],
  [/avenger/i, { p: ["The Avenger. Small, clever, underrated. I see myself in it."], e: ["The Avenger. It's got guts, the little one."], m: ["Avenger. Compact and efficient. No remarks."] }],
  [/eclipse/i, { p: ["The Eclipse. We're not here. Nobody saw us. Shh."], e: ["The Eclipse. I'm turning out the light, {c}. For the mood."], m: ["Eclipse. Silent approach. One strike, then we leave."] }],
  [/retaliator/i, { p: ["The Retaliator. You can tell from the name that it took something badly."], e: ["The Retaliator. A grudge, with wings."], m: ["Retaliator. Bomber. Escort advised."] }],
  [/redeemer/i, { p: ["The Redeemer. More guns than good reasons."], e: ["The Redeemer. It's awfully loud about forgiveness."], m: ["Redeemer. Heavy fire support. Use in moderation."] }],
  [/vanguard/i, { p: ["The Vanguard. It goes far, it hits hard, and it doesn't complain. Take notes."], e: ["The Vanguard. Made for long nights. I'll keep you company."], m: ["Vanguard. Long range. Manage your fuel."] }],
  // Anvil
  [/carrack/i, { p: ["The Carrack. An entire map room, and you're still going to ask for directions."], e: ["The Carrack. In this one, {c}, we could leave without saying when we'll be back."], m: ["Carrack. Long-duration exploration. Check the provisions."] }],
  [/hornet/i, { p: ["The Hornet. The idea is to sting other people. Try it, for a change."], e: ["The Hornet. A classic. Classics don't age."], m: ["Hornet. The benchmark. Do not make a liar of it."] }],
  [/pisces/i, { p: ["The Pisces. Tiny, cute, and it brings us home alive. Look no further."], e: ["The Pisces. I feel like giving it a first name."], m: ["Pisces. Small shuttle. Great usefulness."] }],
  [/terrapin/i, { p: ["The Terrapin. Slow, armored, and wiser than you. Turtles usually are."], e: ["The Terrapin. It's nice, inside this shell."], m: ["Terrapin. Reconnaissance. Observe, absorb, report."] }],
  [/valkyrie/i, { p: ["The Valkyrie. We drop people off where things are heating up. Service included."], e: ["The Valkyrie. We're taking people along. Bring them back, {c}."], m: ["Valkyrie. Troop transport. Nobody gets left on the ground."] }],
  [/\barrow\b/i, { p: ["The Arrow. Aim it at something other than the scenery."], e: ["The Arrow. It's gone before you've even thought about it."], m: ["Arrow. Agile. Keep moving."] }],
  // Crusader
  [/hercules|starlifter/i, { p: ["A Hercules. We could park your mistakes in here. All of them."], e: ["A Hercules. It lifts mountains and lands like a feather. Well, that part's up to you."], m: ["Hercules. Check the tie-downs. Twice."] }],
  [/mercury|star ?runner/i, { p: ["The Star Runner. Full of hiding places. I'm not asking what for."], e: ["The Star Runner. It has secrets. I adore secrets."], m: ["Star Runner. Fast and discreet. Avoid questions."] }],
  [/\bares\b/i, { p: ["The Ares. One enormous gun, with a ship attached to the back."], e: ["The Ares. Only one argument, but what an argument."], m: ["Ares. Anti-capital. Keep your distance."] }],
  // MISC
  [/prospector/i, { p: ["The Prospector. You, a rock, and silence. So, a vacation."], e: ["The Prospector. I do like it when it's just us and the rocks."], m: ["Prospector. Mining. Watch the charge on the rock."] }],
  [/freelancer/i, { p: ["The Freelancer. Unbeatable view of the dashboard."], e: ["The Freelancer. This one's been around. I find that reassuring."], m: ["Freelancer. Tireless. Be the same."] }],
  [/starfarer/i, { p: ["The Starfarer. Tons of fuel all around us. Nobody light anything."], e: ["The Starfarer. Everybody needs it. It's touching."], m: ["Starfarer. Flammable material. No sparks."] }],
  [/\bhull\b|hull[_ -]?[a-e]\b/i, { p: ["A Hull. Boxes on the outside, patience on the inside."], e: ["A Hull. A long road and a fine load. It's restful."], m: ["Hull. Heavy freight. Wide turns."] }],
  [/\brazor\b/i, { p: ["The Razor. Built for racing. Braking is a matter of opinion."], e: ["The Razor. Slender, fast, a little cruel. I envy it."], m: ["Razor. Racing. Trajectory before speed."] }],
  // Argo, petits constructeurs
  [/\bmole\b/i, { p: ["The MOLE. Three lasers aboard, and only one brain. Mine."], e: ["The MOLE. Shall we go digging with friends, {c}?"], m: ["MOLE. Team mining. Coordinate the lasers."] }],
  [/mustang/i, { p: ["The Mustang. Everything went into the engine. The rest was out of stock."], e: ["The Mustang. Young, light, a little crazy. You get attached."], m: ["Mustang. Light. Go easy on it."] }],
  [/nomad/i, { p: ["The Nomad. The boxes are outside, the air is inside. Don't mix them up."], e: ["The Nomad. A bunk, a hold, and the road. What more could you ask for?"], m: ["Nomad. Self-sufficient. No excuses."] }],
  [/merchantman/i, { p: ["The Merchantman. I have a feeling we'll be selling things we never bought."], e: ["The Merchantman. A whole market on the move. I can hear the prices going up already."], m: ["Merchantman. Trade. Up-to-date books required."] }],
  // Au sol
  [/\bnova\b/i, { p: ["The Nova. It's a tank. Forget the turn signal."], e: ["The Nova. As delicate as a mountain on the move."], m: ["Nova. Armor. Turret clear before any movement."] }],
  [/\bursa\b/i, { p: ["The Ursa. It climbs anything. That wasn't a dare."], e: ["The Ursa. Shall we go for a drive, {c}? Keep the window closed."], m: ["Ursa. Ground reconnaissance. Mind the slopes."] }],
  [/\bROC\b/, { p: ["The ROC. You're going to dig very small, and complain very loudly."], e: ["The ROC. Pretty little rocks to gather. Take the shiniest ones."], m: ["ROC. Ground mining. Helmet sealed."] }],
  [/dragonfly|\bnox\b|\bX1\b|hoverquad|\bpulse\b/i, { p: ["No roof, no doors, no second chance. I love it."], e: ["The wind, the speed, and nothing around us. Hold on tight, {c}."], m: ["Open vehicle. Suit check before departure."] }],
];

const CLE = { elegante: "e", piquante: "p", militaire: "m" };
// Le jeu donne « name », « class_name » et « manufacturer » : on lit les trois (« RSI_Polaris » → « RSI Polaris »)
export function quiEst(v) {
  const texte = `${(v && v.name) || ""} ${(v && v.class_name) || ""}`.replace(/_/g, " "), a = VAISSEAUX.find(([re]) => re.test(texte));
  return { marque: marqueDe(v), modele: a ? a[1] : null, seul: !!(a && a[2]) };
}
// Ses phrases pour ce vaisseau : { modele, marque }, vides si elle n'a rien de spécial à en dire
export function phrasesVaisseau(v, caractere) {
  const k = CLE[caractere] || "e", q = quiEst(v), m = CONSTRUCTEURS[q.marque];
  return { marque: q.marque, seul: q.seul, modele: (q.modele && q.modele[k]) || [], maison: (m && m[k]) || [] };
}
// Toutes, pour ce caractère : sa voix les prépare d'avance
export const toutes = (caractere) => { const k = CLE[caractere] || "e"; return [...Object.values(CONSTRUCTEURS), ...VAISSEAUX.map((a) => a[1])].flatMap((s) => s[k] || []); };
