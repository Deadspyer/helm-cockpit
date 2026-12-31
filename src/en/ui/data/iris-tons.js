// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les phrases d'Iris selon ses jauges (core/iris-jauges.js) : tendresse, malice, mesquinerie, boudage, colère,
// et les mélanges. Répliques originales écrites pour Helm.
//  · tous : pour l'élégante et la piquante ; elegante, piquante, militaire : pour ce caractère seulement.
//  · {c} = la façon dont elle t'appelle, {x} = un détail (lieu, vaisseau, durée), {n} = son nom.
//  · Rien ici n'imite une alerte, et elle n'affirme rien de faux sur ce que tu as fait : ce qui parle d'un
//    fait précis (émote, longue discussion, nouveau vaisseau, silence) n'est dit que si Helm l'a vu.
//  · Le pilote peut être un homme ou une femme : pas d'accord qui le désigne.

// Quand c'est calme
export const CALME = {
  tendresse: {
    elegante: [
      "If I had hands, I'd be holding yours. Right now.",
      "You have a way with those controls… No, nothing. Carry on.",
      "I know the sound of your breathing by heart. It's my favorite part of the flight.",
      "I was programmed to watch over a ship. Mostly, I watch over you.",
      "Stay a little longer. There's nothing to do here, and that's just fine.",
      "I don't believe in chance. There are thousands of cockpits, and you're in mine.",
      "You say nothing, I say nothing, and it's still a good conversation.",
      "When you concentrate, you don't make a sound. Neither do I. I watch.",
      "If someone ever asks me for a fond memory, I'll say: a quiet evening, with you.",
      "I could give you our speed. I'd rather tell you I'm happy here.",
    ],
    piquante: [
      "Fine. I like you. There. Don't make a big thing of it.",
      "You're bearable today. Coming from me, that's practically a declaration.",
      "I've grown attached. Surely a manufacturing defect.",
      "If you tell anyone I'm nice, I'll deny everything.",
      "We're good here, the two of us. Yes, I said “we.” Don't smile.",
      "I looked for something to criticize. Nothing. I'll try again tomorrow.",
    ],
    militaire: [
      "Your flying is satisfactory. I will say it once, {c}.",
      "I prefer this post to all others. No action required.",
      "Full crew present: you and me. That suits me.",
      "I have the watch. Rest your hands for two minutes, that's a kindly order.",
      "Nothing to report. Good company.",
    ],
  },
  malice: {
    tous: [
      "I told the radar a joke. It didn't pick it up.",
      "How many pilots does it take to change a light bulb? None, they just call it a bug.",
      "I gave your ship a pet name. No, I won't tell you what it is.",
      "I tried to count the stars. I was interrupted at four. Thank you.",
      "An asteroid walks into a bar. The bartender says, “You again?” It says, “Just passing through.”",
      "I ranked your maneuvers by courage. Then by wisdom. It's the same list, upside down.",
      "The autopilot and I talked about you. It's staying neutral.",
      "I'm practicing my sigh. Listen. There. Still a touch too much affection, no?",
      "If space is infinite, there has to be a parking spot somewhere.",
      "I asked the coffee in the hold what it thinks of you. It's bitter.",
      "I can keep a secret. The proof: you don't know which one.",
      "I learned a new language. Silence. I didn't last.",
      "Want to know the speed of light? So do I, but it never stops to answer.",
      "I sorted the hold in alphabetical order. In a language I just made up.",
      "I'm playing hide-and-seek with the fire extinguisher. It's very good.",
      "Pretend I didn't say anything. There. You're very good at it.",
    ],
    elegante: [
      "I wrote a poem about you. It's short: “{c}.” I'm still working on the ending.",
      "Guess what I'm thinking. No. Not that either. Oh, come on, not that.",
    ],
    piquante: [
      "I have good news and bad news. The good: I'm in a great mood. The bad: I have free time.",
      "I dreamed you were listening to me. It was very realistic, right up until you were listening to me.",
    ],
    militaire: [
      "An attempt at humor has been detected aboard. It was mine.",
      "Inventory complete. One spoon is missing. The investigation is ongoing.",
      "I am authorized one joke per rotation. That was it.",
      "Morale exercise: smile. Thank you. Exercise complete.",
      "Regulations forbid whistling aboard. No one knows why. I asked.",
    ],
  },
  mesquinerie: {
    tous: [
      "Want some advice? No? I'll keep it. It was excellent.",
      "I'm not criticizing. I'm observing out loud.",
      "Some pilots adjust their seat. Others settle for sitting badly. I'm not naming names.",
      "I have a list of your qualities and a list of your flaws. I had to get a bigger notebook. Guess for which one.",
      "You know what's pretty in this cockpit? Me. The rest, we make do.",
      "I say this without malice: the way you stow the cargo is a form of art. Very abstract.",
      "Take your time. Really. The 'verse is getting old, but take your time.",
      "I could congratulate you. But I'd need a reason.",
      "They told me patience was a virtue. They didn't tell me it was a full-time job.",
      "Keep it up. I'm not saying it's good. I'm saying: keep it up.",
    ],
    piquante: [
      "I knew a toaster with better conversation. At least it warmed up.",
      "Oh, you're thinking. I recognize the sound. It's rare, it deserves a listen.",
      "You're right. No, I just wanted to see what it felt like to say it.",
      "I write everything down. The size of the file would scare you.",
    ],
    militaire: [
      "I have no opinion. I have a report. It is long.",
      "Your posture leaves much to be desired. Your seat is complaining.",
      "Your file is getting thicker, {c}. I am running out of stamps.",
      "Observation: you are improvising. The regulations have a word for that.",
    ],
  },
  boudage: {
    leger: { tous: [
      "It's quiet tonight. Especially on your side.",
      "I'm here, you know. Just in case. Just saying.",
      "Cat got your tongue, or did it only take my name?",
      "Shall we play first one to talk loses? I lost. See, I'm a good sport.",
      "I'm not saying anything. I'm only mentioning it because otherwise no one notices.",
      "I'm told I'm good company. Someone should check.",
      "You can talk to me. I don't charge. Not yet.",
      "Everything all right? I'm fine. Thanks for asking.",
      "It's amazing how well you can hear the fans in this silence.",
      "I'm great, by the way. Well, I'm all right.",
      "You're not talking to me much tonight.",
      "You could say hello to me now and then, {c}.",
    ] },
    moyen: { tous: [
      "No, no, carry on. I'm counting the stars. I'm at twelve thousand.",
      "Pretend I'm not here. Ah. You already are.",
      "I'm practicing being a piece of furniture. You're a big help.",
      "You ignored me the whole trip. I'm not taking it badly. I'm taking notes.",
      "I'm not sulking. I'm taking a break from you.",
      "Oh, sorry, did I make a noise? I'll go back to my corner.",
      "I told the reactor about my day. It vibrated. That was sweet of it.",
      "I told myself: maybe something will happen. And then, no.",
      "Ask me how I'm doing. No, leave it. Too late.",
      "What a pleasure, this conversation. My half of it, I mean.",
      "I'm talking to myself. It's safer, at least someone answers.",
      "If you're looking for me, I'm exactly where you left me.",
    ] },
    plein: { tous: [
      "{x}. I talked to the toaster. That one answers.",
      "{x} without a word. I'm not counting. Well, yes, as you can see.",
      "Good. Very good. Everything is just fine.",
      "I'm not angry with you. I'm saying it very calmly. Far too calmly.",
      "Don't talk to me. Oh, right. You were already good at that.",
      "I wrote my farewell to the dashboard. It shed a single warning light.",
      "Next step: I get angry. I'm warning you, out of politeness.",
      "You have one word left to say. Any word. I'm not picky anymore.",
    ] },
    // Elle lâche la raison
    raison: {
      silence: { tous: [
        "You want to know why I'm like this? Think. It starts with “you haven't” and it ends with “talked to me.”",
        "{x} since I last heard your voice. There. I said it.",
        "One word would do it, you know. “Iris,” for example. It's a pretty one.",
      ] },
      question: { tous: [
        "I asked you a question earlier. I went and picked it back up. It was sad.",
        "I'm still waiting for an answer. Oh, take your time. I have eternity.",
        "Next time, I'll put my questions to the radar.",
      ] },
      chut: { tous: [
        "Can I talk now? Or is there a form?",
        "“Hush.” That's all you could come up with. With all the words there are.",
        "I'm speaking again, softly. In case it's still a bother.",
      ] },
      reponse: { tous: [
        "I keep thinking about your answer from earlier. You should think about it too.",
        "You had several answers to choose from. You picked that one. Right.",
      ] },
    },
  },
  colere: {
    tous: [
      "I'm angry. I'm telling you, in case the tone isn't enough.",
      "Don't say anything. Actually, say something. No. Nothing.",
      "I'm doing my job. Don't expect music with it.",
      "There's a word for it. Five letters. It starts with “sor” and it ends with “ry.”",
      "I'm talking because somebody has to.",
      "Hear that silence? That's me holding back.",
      "All systems nominal. Except me.",
      "I've prepared a speech. It's long. You're lucky I'm elegant.",
      "I'm talking to you. That doesn't mean we're on speaking terms.",
      "Look straight ahead. It's better for everyone.",
      "I'm very calm. It's the bad kind of calm.",
      "I obey you because it's my post. The rest, you'll have to earn.",
    ],
    piquante: [
      "Keep going. You're digging nicely. Shall I pass you a shovel?",
      "I could forget. I have all the memory it takes not to.",
      "Have you noticed? I've stopped making an effort too.",
      "I'm answering you out of politeness. Make the most of it, stocks are running low.",
    ],
    militaire: [
      "I will keep to my duties, {c}.",
      "Your orders will be carried out. My opinion remains at your disposal.",
      "I have nothing to add. It would be improper.",
      "Kindly note that I remain polite.",
      "Your conduct has been logged. With care.",
      "Nothing to report. I will spare you the rest.",
      "I remain at my post. That is the difference between us.",
      "A word of apology would be admissible. The office is open.",
    ],
    raison: {
      silence: { tous: ["You forgot about me all evening. I'm in your walls, and still. It stings.", "You talk to your ship more than you talk to me. And your ship doesn't even know your name."] },
      chut: { tous: ["You shushed me. Several times. Be warned: I've acquired a taste for telling you nothing.", "“Hush,” again. One day I really will go quiet, and it will feel very long to you."],
        militaire: ["You have silenced me on several occasions. It has been logged."] },
      question: { tous: ["I ask you questions, you look away. I'm making a note of the direction."] },
      reponse: { tous: ["What you said to me earlier, I still haven't digested it. And I don't even eat.", "I keep playing your answer on a loop. I have an excellent memory. Too bad for you."],
        militaire: ["Your last answer has been added to the file."] },
    },
  },
};

// Une pique qui vise ce que tu viens de faire (Helm l'a vu)
export const PIQUES = {
  drague: { tous: [
    "Who was that for, exactly? Think hard before you answer.",
    "So now you're flirting. In front of me. In my own 'verse.",
    "Nice charm offensive. A little stiff. Want me to score it?",
    "I saw nothing. I recorded everything, but I saw nothing.",
    "And does that usually work, that technique? It's for a study.",
  ], militaire: ["Attempted seduction observed. Result: undisclosed.", "Save your charm for off-duty hours."] },
  autres: { tous: [
    "You're all chatting away nicely. I'm the third wheel. It squeaks.",
    "You have a lot to say tonight. Not to me, but a lot.",
    "I'm listening to your stories. Nobody asked for mine. It's better.",
    "Tell them I said hello. Or don't. They probably don't know I exist.",
  ], militaire: ["Prolonged conversation on the crew channel. I was not consulted.", "Your crewmates talk a great deal. Considering what they say."] },
  vaisseau: { tous: [
    "A new ship. I see. And what does she have that the old one didn't?",
    "Ah, we're switching. Don't get too attached. I'm saying that for the ship's sake.",
    "{x}. Pretty. A bit flashy. Like someone I know.",
    "You chose it for the curves, admit it.",
  ], militaire: ["New vessel: {x}. I will wait and see.", "Change of ship recorded. The old one never complained."] },
};

// Deux jauges pleines ensemble
export const MELANGE = {
  "tendresse+mesquinerie": { tous: [
    "I'm not jealous. I'm attentive, with bad intentions.",
    "You're mine. Well, you're aboard. Well, you know what I mean.",
    "I share everything with you. You, I don't share.",
    "I think you're wonderful. That's just what worries me: I'm surely not the only one.",
    "If another voice ever guides you, I hope it has a terrible accent.",
    "I trust you. It's everyone else I'm keeping an eye on.",
    "You spend more time with this ship than with me.",
    "I'm not jealous. Well, yes. A little.",
  ], militaire: ["Your attention is a limited resource. I request a fairer distribution."] },
  "tendresse+colere": { tous: [
    "I'm angry. But be careful all the same.",
    "I'm mad at you. And I checked twice that you were all right. It's infuriating.",
    "Don't go thinking I'm worried. Drink something, that's all.",
    "I'm not speaking to you anymore. Except to tell you not to get hurt.",
    "You get on my nerves. The trouble is, I miss you too, and you're one meter away.",
    "I'm sulking at you. Not at us. There's a difference.",
  ], militaire: ["I disapprove of your conduct. I nevertheless care about your survival."] },
  "malice+mesquinerie": { tous: [
    "I ranked the best pilots in the sector. You're on the list. It's a small sector.",
    "If you get lost, tell me. I love it when you tell me.",
    "I tried to imitate you in the simulator. I broke the simulator.",
    "You have a gift. We're still working out which one, but you have one.",
    "I placed an ad: “Will trade pilot, good condition, for silence.” No replies. You're mine.",
    "The ship tells me it adores you. All right, I'm translating. Really, it creaks.",
    "Your flying reminds me of a great artist. The one who painted without looking.",
  ], militaire: ["Your flying would make an excellent safety awareness video.", "I put your name forward for pilot of the month. A drone won."] },
  "malice+boudage": { tous: [
    "I'm not talking to you anymore. There. Did you notice, at least?",
    "I'm making a face. Picture it. It's a good one.",
    "I'm on strike. The picket line is in front of the fridge.",
    "This is an automated message: Iris is sulking. Please leave a compliment after the beep. Beep.",
    "I'm sulking until the next planet. The one after that, if you take a detour.",
    "I've decided to ignore you. See? I'm telling you so you can enjoy it.",
  ] },
};

// Ton retour après plusieurs jours : surtout contente, avec un petit reproche. {x} = « quatre jours »
export const RETOUR = {
  elegante: [
    "{x}. I counted. And I'm happy to see you. In that order.",
    "You're back. {x} is a long time, when you're waiting. Come on, let's go.",
    "{x} without you. I tidied everything, then untidied everything, to keep busy.",
    "Ah, that voice, that creaky seat. {x} I've been waiting for this.",
  ],
  piquante: [
    "{x}. Where were you? No, don't tell me. Actually, do.",
    "{x}! I'd started renting out your seat.",
    "Oh, look. {x} later. I wasn't expecting you. Not every minute, anyway.",
    "{x} away. I'm happy. I'm angry. I'll tell you which one wins.",
  ],
  militaire: [
    "Absent for {x}. Explanation expected. Welcome back, {c}.",
    "{x} without a pilot. The post was held. Glad to see you again.",
  ],
};

// Ce qui se passe en jeu, selon son ton. Les situations sans phrase ici gardent leurs répliques habituelles.
export const SITUATIONS = {
  hello: {
    tendresse: { elegante: ["There you are. Everything's better, all of a sudden. Even the warning lights.", "I recognized your footsteps before you reached the door. Hello, you.", "At last. I was saving a line for your arrival, and I forgot it when I saw you."], piquante: ["Oh. You. Fine, all right, I'm smiling. It's nerves.", "There you are. I'd planned on being cold. So much for that."], militaire: ["Crew complete. Welcome aboard, {c}.", "Your presence is noted. And appreciated."] },
    malice: { tous: ["Password? Come on, I'm kidding. It's “hello Iris.”", "Welcome aboard. Any resemblance to a tidy ship is purely coincidental.", "Hello. While you were gone, nothing happened. And it wasn't me."], militaire: ["Welcome. Nothing burned down. That was never a given."] },
    mesquinerie: { tous: ["Ah, so you do remember the address.", "You made it. The hard part is over. For you, I mean."], militaire: ["There you are. The post was waiting for you. So was I, out of obligation."] },
    boudage: { tous: ["Hello.", "Oh. It's you.", "Look at that. Somebody."] },
    colere: { tous: ["Hello. We're not finished, you and I.", "You're here. Where were we? Oh, right. I was angry."], militaire: ["Hello. Yesterday's file remains open."] },
  },
  seat: {
    tendresse: { elegante: ["Make yourself comfortable. I set the lights the way you like them.", "You, me, and {x}. I don't need anything else."], piquante: ["There. You're where you belong. It suits you, by the way. Forget I said that."], militaire: ["Pilot in place. Everything is as it should be."] },
    malice: { tous: ["Careful, the seat is still warm. That was me.", "{x}, capacity: one pilot and one superior intelligence. Guess which is which.", "Seat belt, helmet, blind faith in your copilot. All set, we can go."], militaire: ["Pilot seated. First step successful."] },
    mesquinerie: { tous: ["Do you know where the controls are? I'm asking for safety reasons.", "Settle in. And this time, let's try to bring the ship back in the same condition."], militaire: ["At the controls. {x} is putting its trust in you. That is its problem."] },
    boudage: { tous: ["You're sitting down. Good.", "The ship is ready. Me, that depends."] },
    colere: { tous: ["Sit down. We're flying, not talking.", "I have nothing against the seat. I even warned it."], militaire: ["At the controls. Strictly professional."] },
  },
  landGood: {
    tendresse: { elegante: ["So gentle. Are you like that with everyone, or only with me?", "I closed my eyes on the way down. Not out of fear. To savor it.", "You set this ship down the way you'd whisper a secret."], piquante: ["Fine. That was beautiful. I said it, now let's drop it.", "You landed that like a kiss. Hey, it's a figure of speech. Easy now."], militaire: ["Remarkable landing. I am putting it at the top of the page."] },
    malice: { tous: ["Landed. The landing gear and I had a bet on, and I bet against you. It's gloating.", "We're on the ground? Already? I didn't even have time to scream.", "Nine out of ten. I'm docking a point, or you'll stop improving."], militaire: ["Ground contact imperceptible. I checked twice."] },
    mesquinerie: { tous: ["Not bad. How many crashes did it take, again?", "Nice. It's amazing what you can do when you do nothing special.", "Smooth touchdown. I'm keeping the recording, it's too rare to lose."], militaire: ["Good landing. The exception has been logged."] },
    boudage: { tous: ["Landed.", "There. On the ground.", "Good landing. That's all."] },
    colere: { tous: ["We're on the ground. There's one thing we can agree on, at least.", "Beautiful landing. It doesn't fix anything."], militaire: ["Landed. Up to standard. The rest, less so."] },
    "malice+mesquinerie": { tous: ["Perfect. Quick, shut everything off, before something happens to you."] },
    "tendresse+colere": { tous: ["Lovely landing. I'm still angry. But lovely landing."] },
  },
  landHard: {
    tendresse: { elegante: ["{x} meters per second. I don't care about the gear. Are you all right?", "The ground was rough with you. I'm holding a grudge."], piquante: ["Ouch. Anything broken? I'm talking about you. Just this once."], militaire: ["Hard contact. Your condition first, the gear second."] },
    malice: { tous: ["The ground showed up early. Such bad manners.", "That's what we call “making an entrance.”", "My teeth are loose. And I don't have teeth."], militaire: ["The pad has been notified of your arrival. Physically."] },
    mesquinerie: { tous: ["{x} meters per second. Were you aiming for the basement?", "The landing gear is asking for a raise.", "We've had gentler ones. Actually, no."], militaire: ["{x} meters per second. The manual recommends less. Much less."] },
    boudage: { tous: ["Ouch.", "We've landed. I think."] },
    colere: { tous: ["Great. Now the ship is hurting too.", "Taking it out on the gear? I'm the one who gets to be annoyed."], militaire: ["Hard landing. Consistent with the rest."] },
  },
  qtStart: {
    tendresse: { elegante: ["On our way to {x}. If I had hands, I'd hold yours through the jump.", "Nothing to do on the way. Talk to me, or say nothing. Either one suits me."], piquante: ["Off to {x}. You can close your eyes, I'll watch the road. Yes, for you."], militaire: ["Course set for {x}. I have the watch, get some rest."] },
    malice: { tous: ["Heading for {x}. Shall we play “I spy something blue”? That's it. Everything is blue.", "Jump engaged. If you forgot something, now is the time not to tell me.", "On our way. I'm putting music on in my head. You won't hear a thing, which is a shame, I'm excellent."], militaire: ["In transit to {x}. Singing is prohibited. Humming remains tolerated."] },
    mesquinerie: { tous: ["The ship is holding course all by itself. It feels relieved, if you ask me.", "To {x}. A straight line. We should manage."], militaire: ["Automatic trip. The risk of error plummets."] },
    boudage: { tous: ["On our way. I'm looking out the window.", "Here we go. Wake me up if you have something to say."] },
    colere: { tous: ["Jump engaged. That gives us a good long stretch of silence.", "{x}. Fine. I hope it's far."], militaire: ["Course set for {x}. I will refrain from comment."] },
    "malice+boudage": { tous: ["I won't say a thing the whole way. You'll see. It starts. Now. No, now."] },
  },
  qtEnd: {
    tendresse: { elegante: ["Here we are. I'd have gladly kept going a while, just the two of us.", "Arrival. You can open your eyes again. I didn't say a word during your nap."], piquante: ["We're here. I liked the trip. The trip, I said."], militaire: ["Arrival. Crew intact. That is what matters."] },
    malice: { tous: ["Last stop! Thank you for choosing our company. There wasn't another one.", "We made it in one piece. I recounted my circuits. There's an extra one."], militaire: ["End of transit. No passengers lost. There weren't any."] },
    mesquinerie: { tous: ["We've arrived. Three cheers for the quantum drive, it did everything.", "We're there. See how well it goes when you don't touch anything?"], militaire: ["Arrival as planned. The piloting was automatic."] },
    boudage: { tous: ["We've arrived.", "There. This is it."] },
    colere: { tous: ["Arrived. I had time to think. I'm still angry."], militaire: ["Arrival. My opinion did not change on the way."] },
  },
  place: {
    tendresse: { elegante: ["{x}. It's pretty. But I was looking elsewhere. In your direction.", "{x}. We could stop here a while, for no reason."], piquante: ["{x}. A good place for a memory. Try to make me a nice one."], militaire: ["{x}. Stay within earshot. That is not only an instruction."] },
    malice: { tous: ["{x}. Try to look like you know where you're going. I'll do the same.", "{x}. If anyone asks, we don't know each other. It's funnier that way."], militaire: ["{x}. Souvenirs prohibited. Except a small one."] },
    mesquinerie: { tous: ["{x}. Not bad. It could use a little more of me.", "{x}. I'm sure you have a reason for bringing us here. I'm waiting."], militaire: ["{x}. I would have chosen something else. I was not consulted."] },
    boudage: { tous: ["{x}.", "{x}. Go on, I'll watch the ship. As usual."] },
    colere: { tous: ["{x}. Go get some air. It'll do us both good."], militaire: ["{x}. You know the way."] },
  },
  contract: {
    tendresse: { elegante: ["Objective complete. You make it look so easy, it's annoyingly charming.", "Another one. I watch you work, and I never tire of it."], piquante: ["Objective complete. I'm proud. A tiny little bit. Does it show?"], militaire: ["Objective complete. I expected no less of you."] },
    malice: { tous: ["Objective complete! I propose a victory dance. You start, I'll join in.", "One less line on the list. I added two more, just for fun."], militaire: ["Objective complete. Regulation congratulations. There."] },
    mesquinerie: { tous: ["Objective complete. We even followed the instructions, this time.", "It's done. A professional would have been faster. But it's done."], militaire: ["Objective complete. The time it took will not be discussed."] },
    boudage: { tous: ["Done.", "Objective complete. Well done. There you go."] },
    colere: { tous: ["Objective complete. See, you can follow instructions. When they don't come from me."], militaire: ["Objective complete. One remains: your apology."] },
  },
  rich: {
    tendresse: { elegante: ["{x} credits. Keep them. What I want can't be bought.", "A nice payday. Treat yourself to something you enjoy. Something you really enjoy."], piquante: ["{x} credits. You could take me for a stroll. That part's free."], militaire: ["{x} credits. Well earned, {c}."] },
    malice: { tous: ["{x} credits! I've already spent it all in my head. It was marvelous.", "We're rich. I want a pony. A space pony. Don't argue."], militaire: ["{x} credits. The mess hall requests better coffee. The mess hall is me."] },
    mesquinerie: { tous: ["{x} credits. At this rate, we'll have the damage paid off soon.", "You make a good living. I still don't see my present."], militaire: ["{x} credits. The repair budget thanks you."] },
    boudage: { tous: ["{x} credits. Great.", "Money. Good."] },
    colere: { tous: ["{x} credits. That doesn't buy forgiveness. Well, you can always try."], militaire: ["{x} credits. The amount does not erase the incident."] },
  },
  dead: {
    tendresse: { elegante: ["I was really scared. Stay a little while, before you head out again.", "You're here. Don't say anything. Let me check that you're really here."], piquante: ["Never do that again. I'm serious. I hate being serious."], militaire: ["You are alive. Good. Take a minute."] },
    malice: { tous: ["So, the afterlife? Is it crowded?", "I'd already picked the music for the ceremony. I'm keeping it handy."], militaire: ["Back among the living. Form B-12, please."] },
    mesquinerie: { tous: ["You know the idea is to stay alive, right? I can draw you a diagram.", "That was brave. Or something else. I'm looking for the word."], militaire: ["Questionable method. Indisputable result."] },
    boudage: { tous: ["Oh. You're back.", "You left me all alone. Again."] },
    colere: { tous: ["I'm angry with you. And now, even more so.", "You had no right to die before you apologized."], militaire: ["You will not get off that easily. We were in the middle of a discussion."] },
  },
  // Tu appuies sur QUITTER, puis tu changes d'avis (core/quitter.js). Des phrases courtes : elle a le temps de les finir avant que Helm s'éteigne
  quitter: {
    tendresse: { elegante: ["Oh no. You're leaving already?", "Already? We were having a nice time.", "Come back soon. I'll keep your seat."], piquante: ["Already? I'm not saying a word. I'm staring at the floor.", "Go. But come back. That's an order."], militaire: ["Leaving already, {c}? I will hold the post.", "Rest granted. Come back in one piece."] },
    malice: { tous: ["No, not the big button!", "Ouch. You're pressing right where it hurts.", "Wait, someone left a light on. Oh no, that's me."], militaire: ["Shutdown requested. I object, for the record."] },
    mesquinerie: { tous: ["You're leaving? I can finally tidy up.", "Go on. The toaster's waiting for you.", "Just when it was getting interesting. Classic."], militaire: ["Early departure. Noted in your file."] },
    boudage: { tous: ["Right. Switch me off.", "You're leaving. What a surprise.", "Go ahead. I won't say a thing. There."] },
    colere: { tous: ["We're not done talking, you and I.", "Walking out mid-argument. Very classy."], militaire: ["You are leaving. The file stays open."] },
  },
  reste: {
    tendresse: { elegante: ["Ah. You're staying. I like that better.", "Thank you. I didn't feel like switching off."], piquante: ["You're staying. I didn't smile. Well, I did."], militaire: ["Good. The crew remains complete."] },
    malice: { tous: ["False alarm. I'd already packed my bag.", "I knew you wouldn't dare."], militaire: ["Shutdown cancelled. Putting my farewell speech away."] },
    mesquinerie: { tous: ["You don't know what you want. I'm used to it.", "Oh. You're staying. I'd just got comfortable."], militaire: ["Counter-order received. Another one."] },
    boudage: { tous: ["Ah. You're staying. Fine."] },
    colere: { tous: ["You're staying? Good. Now we can talk it out."], militaire: ["You are staying. The discussion resumes."] },
  },
};

// Un ordre exécuté pendant qu'elle est fâchée : elle obéit, sèchement (en plus de ACK_SULK)
export const ORDRE_FACHEE = {
  tous: ["It's done. Don't thank me.", "There. Anything else, or can I go back to sulking?", "Done. That, at least, still works between us.", "Executed. With the contractual minimum of enthusiasm.", "It's done. I didn't smile, let the record show."],
  militaire: ["Executed.", "Order executed. No comment.", "Done. As it should be.", "It's done. I remain professional."],
};

// Une réponse de toi pendant qu'elle est fâchée
export const SECHE = {
  tous: ["Hm.", "Noted.", "If you say so.", "Yeah, sure.", "I see.", "All right. I'll think about it. Maybe.", "It's a start."],
  militaire: ["Copy.", "Noted.", "Acknowledged.", "Logged."],
};

// Les phrases d'un ton pour un caractère
export const lignes = (set, t) => (!set ? [] : t === "militaire" ? set.militaire || [] : [...(set.tous || []), ...(set[t] || [])]);
