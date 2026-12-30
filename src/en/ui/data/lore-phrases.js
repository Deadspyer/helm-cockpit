// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris dit des réponses toutes faites du formulaire (core/histoire.js). Écrit à la main : l'IA locale inventait trop.
// Elle ne fait plus que relever des détails dans ton récit (PAR_DETAIL, en bas).
// tu : élégante et piquante ; e, p : l'une ou l'autre seulement ; vous : militaire. Rien n'y affirme ce que le joueur n'a pas dit.

// {an} : l'année de naissance. jeune : moins de 30 ans ; milieu ; ancien : 50 ans et plus
// Le jour de ton anniversaire (jour et mois renseignés) : une fois dans la journée, au calme. {X} : ton âge
export const ANNIVERSAIRE = {
  tu: ["By the way. It's your birthday. {X} years old. I don't have a cake, but I checked every seal.", "Happy birthday. {X} years old today. I've warned the ship: it promises not to break anything before tomorrow.", "One more lap around a star. That makes {X}. Happy birthday.", "I was waiting for a quiet moment to tell you. Happy birthday.", "Today is your day. The rest of the system doesn't know, so it falls to me to say it: happy birthday."],
  e: ["{X} years old. The elegant thing would be not to comment. I'll comment anyway: it suits you. Happy birthday.", "I'd have liked to give you something. All I have is my voice and a clear sky. Happy birthday."],
  p: ["{X} years old, and still in one piece. I'll take part of the credit. Happy birthday.", "Happy birthday. For the occasion, I won't say a word about your last landing. Until midnight."],
  vous: ["Today's date: your birthday. {X} years old. My respects.", "Happy birthday. Regulations provide for no ceremony. I checked.", "You are {X} years old today. The crew sends its best wishes. The crew is me.", "Memo: happy birthday. End of memo."],
};
export const PAR_AGE = {
  tous: {
    tu: ["{an}. A good year, according to my archives. They don't say a word about you. An oversight.", "I looked up what happened in {an}. Nothing quite as loud as you.", "{an} model, original engine, a few scratches. You still handle nicely."],
    vous: ["Year of birth: {an}. General condition: satisfactory.", "Your years of experience are on file. Your hours of sleep are not."],
  },
  jeune: {
    tu: ["You're at the age when alarms sound like suggestions.", "There are ships older than you still flying. Be polite to them.", "At your age, you have reflexes. Later on, you have insurance.", "Youth clears up on its own, I hear. There's no rush."],
    vous: ["You are young. Regulations exist for precisely that reason.", "Spirit is a virtue. On final approach, it's debatable."],
  },
  milieu: {
    tu: ["You're at the perfect age. Enough experience to see the trap, not enough to avoid it.", "At your age, you know what you're doing. Or you do it with confidence, which comes to the same thing.", "You're not twenty anymore. Your back told me so, on the last landing.", "Old enough to be right, not old enough to listen to me. That's you all over."],
    vous: ["You have reached the age of command. And of the first back pains.", "Your experience is real. Your patience is still being acquired."],
  },
  ancien: {
    tu: ["You've seen more updates go by than I have. And you reboot faster.", "With age, you fly better. You grumble better too. You're at the top of your game.", "Your experience is worth all my sensors. Don't tell the sensors.", "I never said it was old. I said it was broken in. And it runs beautifully."],
    vous: ["Experience is no substitute for a seat belt. Fasten it.", "You have more flight hours than some regulations. I therefore consult both."],
  },
};

export const PAR_STATUT = {
  civil: {
    tu: ["No title, no medal. And yet you're the one I answer to.", "The Empire takes your taxes and won't let you vote. I let you pick the music.", "I'd have given you citizenship. But nobody ever asks the ship for its opinion.", "You could apply for citizenship. There would be forms. There, I have my answer.", "A ship, a heading, and me. For someone without a title, that's a pretty full list."],
    e: ["The Empire doesn't know what it's missing, leaving you without a title. I do."], p: ["No title, no privileges. At least nobody invites you to the ceremonies. I'm jealous."],
    vous: ["Civilian status. Acceptable behavior.", "You don't have the title. You do have the manners. Most of the time.", "The Empire owes you nothing, and you return the favor."],
  },
  citoyen: {
    tu: ["A UEE title impresses customs. Me, I'm waiting to see your next landing.", "You earned your citizenship. Now you just have to earn my respect. We're working on it.", "You have the right to vote, {c}. Aboard, it's different: there are two of us, and I get two votes.", "Citizenship can't fall down an airlock. Your keys, on the other hand.", "The Empire gave you a title. I gave you a nickname. You're better off not knowing it."],
    e: ["It took the Empire a while to see what you were worth. It took me a morning."], p: ["On your papers, the Empire wrote that you were a good person. I'd have put: keep an eye on this one."],
    vous: ["Your citizenship was earned. Continue to prove worthy of it.", "A title means setting an example. By tidying one's cabin, for instance.", "The UEE granted you a title. I grant the rest case by case."],
  },
};

export const PAR_ARMEE = {
  navy: {
    tu: ["The Navy teaches you to make a perfect bed. Pity nobody thought of the cockpit.", "You may have left the Navy, but you hold the stick as if an admiral were watching. Relax, it's only me.", "In the Navy, you had to ask permission to take off. Here, you barely ask.", "There are no more orders to wait for, you know. The Navy is far away. All that's left is my advice.", "You leave the Navy. The Navy takes a little longer to leave you.", "The Navy had bigger ships. Not one of them ever asked if you'd slept well."],
    e: ["You served in the Navy. When you think you're at rest, your shoulders are still on watch."], p: ["All that money the Navy spent on your training. And you're still hunting for the light switch."],
    vous: ["Your Navy training shows. That's a compliment.", "Navy procedure followed. I expected no less of you.", "You served. This ship remembers it, even when you don't mention it.", "In the Navy, one salutes the ship when coming aboard. I'm not asking for anything. I'm pointing it out."],
  },
  army: {
    tu: ["The Army, and now the sky. It took you a while to look up.", "You served with your feet in the mud. That explains the state of my floor.", "The Army teaches you to sleep anywhere. Even in a pilot's seat. I have recordings.", "After the Army, everything must seem comfortable. Even this seat. That's saying something.", "You marched for the UEE. Now I do the carrying.", "The Army leaves things behind when it goes. Punctuality, tidiness, and a very firm opinion on coffee."],
    e: ["You've walked enough. Put your feet up, I'll handle the distance."], p: ["On foot, you never botch a landing. I can see why you miss it."],
    vous: ["The Army taught you endurance. The void will ask for the same.", "Service completed. Rest, on the other hand, is not your specialty.", "Inspect before entering. The Army leaves good habits.", "You held the ground. I hold the rest."],
  },
  marines: {
    tu: ["Marines jump out of moving ships. With me, we wait until I've landed. Thank you.", "You served in the Marines, and I'm the one worrying about you. Life is strange.", "To the Marines, a door is a detail. Here, it has a handle. Just saying.", "Marines learn not to be afraid. I'm trying to teach you to be a little afraid. It takes longer.", "A past in the Marines, and you talk softly to an old console. I won't tell anyone.", "They say once a Marine, always a Marine. For the coffee, at least, it's true. It's undrinkable."],
    e: ["You used to go in first, in the Marines. With me, you're allowed to go second."], p: ["Marine or not, you knock before coming into my logs."],
    vous: ["The Marines open the way. Aboard, kindly stick to opening the airlock.", "A Marine never backs down. A pilot sometimes does. Learn.", "Your service in the Marines commands respect. Your landings, we'll discuss.", "First out, last back in. Here, I prefer the reverse order."],
  },
  milice: {
    tu: ["A militia is neighbors deciding not to be pushed around. I like that idea. And you in it.", "You served without fanfare and without a well-pressed uniform. That's just like you.", "In a militia, there's no admiral. Just people, and reasons.", "A militia is an army without the budget. That explains your duct-tape repairs.", "Defend your own, then go fly somewhere else. I imagine you never quite hang it up.", "The Navy has cruisers. A militia has people who know the way. I know which one I prefer."],
    e: ["You defended a place that mattered to you. I find that more beautiful than any parade."], p: ["A militia, three rifles for ten people. And you complain about my ammo supply."],
    vous: ["The militia doesn't give out medals. It gives you people who hold.", "You defended your own. There is no better service record.", "Limited means, plenty of composure. Militia training is easy to recognize.", "A militia has neither ranks nor fanfare. I'm putting it on file all the same."],
  },
  non: {
    tu: ["You were never in the military. That explains the position of the seat.", "Not one day in uniform, and you're doing very well. Don't tell the admirals.", "A soldier would have asked for a plan. You said we'd see. We're seeing.", "No stripes, no standing at attention. Just you, me, and a very vague idea of the time."],
    vous: ["No military past on file. Your initiatives make that clear.", "You never served. Discipline can be learned. I have all the time in the world.", "No military training, and the result remains, against all expectations, adequate."],
  },
};

export const PAR_JEU = {
  minage: {
    tu: ["You look at a rock the way others look at a sunset. I'm not judging. I'm taking notes.", "The secret of mining is patience. Yours is saying just one more, all evening long.", "A good vein, a well-tuned laser, and you stop answering everyone. Even me.", "Some people collect rocks. You start by blowing them up.", "When a rock goes unstable, there are those who back away. And there's you, leaning in.", "Rock, dust, noise. The worst part is that I'm starting to get it."],
    vous: ["Mining suits you. Precision, silence, and very few witnesses.", "You handle rock methodically. It cracks in the end. So do I, sometimes.", "An unstable rock commands respect. You know that better than I do."],
  },
  salvage: {
    tu: ["To you, a wreck isn't an ending. It's an inventory.", "Where others see a tragedy, you see sheet metal. It's almost optimism.", "When you cut up a hull, I look away. It's still family, in a way.", "The day I stop starting, no cutting torch. We talk about it first.", "Before you cut up a wreck, check there's nobody in it. Someone like me, for example.", "You give wrecks a second life. In small pieces, but a second life."],
    vous: ["Salvage is useful work. You clean up after others.", "A properly cut wreck is no longer a hazard to navigation. A service rendered.", "Kindly refrain from looking at my hull that way."],
  },
  fret: {
    tu: ["A box strapped down tight, an uneventful trip, and you're in a good mood. It doesn't take much. I like that.", "You haul sealed boxes without ever asking what's inside. Very elegant. Me, I'm dying to know.", "Some pilots dream of glory. You dream of a free dock and an elevator that works.", "Someone, somewhere, is waiting for their box. And it's coming with us. It makes me feel rather important.", "Full hold, quiet mind. Or the other way around. I never quite remember.", "You measure everything in boxes now. Even presents. Especially presents."],
    vous: ["There are no medals for hauling. Yet without it, everything stops.", "Cargo secured, route planned. You are in your element.", "A punctual convoy is worth a squadron. I choose my words carefully."],
  },
  commerce: {
    tu: ["You don't see planets. You see buying prices and selling prices.", "Buy low, sell high, and look innocent. You're very good at the third part.", "One day, you'll try to haggle with an asteroid. And I won't be betting on the asteroid.", "You say it's for the credits. I think you mostly like being right about a price.", "If I let you, you'd resell my silence. And at a good rate.", "A good deal does to you what a beautiful view does to others. Only it lasts longer."],
    vous: ["An honest margin and up-to-date accounts. Trade has its procedures too.", "Trade is a polite war. You are at ease in it.", "You know the prices better than my databases do. It's vexing."],
  },
  primes: {
    tu: ["Somewhere out there, someone is sleeping badly because of you. Goes with the job.", "You could spend time with polite people, for a change. But they rarely have a bounty on their heads.", "A target, a trail, and you go very calm. That's when I start worrying for the target.", "Looking for people who don't want to be found. What an odd passion. Never go looking for me, I wouldn't stand a chance.", "Fugitives run, and you wait. I already know who's going to be tired.", "If you ever see a bounty on an artificial intelligence, show it to me first. Simple curiosity."],
    vous: ["The hunt takes patience. You have more of it than your targets.", "One contract, one target, one report. It's always the report that's missing.", "Your targets all share the same flaw. They think they're alone."],
  },
  combat: {
    tu: ["You're so calm before a fight. It's afterward that you talk a lot.", "Some people meditate. You circle an enemy at full speed. To each their own inner peace.", "You like to fight, I've gathered. So have my shields.", "When the sky is too quiet, I can feel your eyes searching. Enjoy the silence a little.", "You're the one who loves a fight. I'm the one who loves coming back in one piece. We complete each other.", "A tight turn, a well-placed shot, and that little satisfied silence. I'd know it anywhere."],
    vous: ["You go looking for combat. At least try to choose it.", "A good fighter pilot knows when to shoot. An old fighter pilot knows when to leave.", "Weapons checked. Out of habit, and because I know you."],
  },
  fps: {
    tu: ["You like fighting on foot. Allow me to remind you that I don't fit through doors.", "When you head out with your gun, I stay here, with the engines and my questions.", "A dark corridor, a closed door, and you smile. We'll have to talk about that.", "Out there, you don't have my shields anymore. Think about it, next time you open a door with your boot.", "There are pilots who stay seated. And there's you, with your dusty boots all over my floor.", "On foot, you're out of range of my advice. I think that's exactly what you like about it."],
    vous: ["On foot, you are out of range of my shields. Stay in cover.", "Angles, cover, ammo. You know the lesson.", "Your place on the ground is justified. I still prefer to see you come back."],
  },
  exploration: {
    tu: ["You like the places where nobody goes. There's often a reason. It doesn't stop you.", "Show me a map with a hole in it, and I already know where we're going.", "Getting lost, for you, is a method. I've learned to keep some fuel aside.", "An empty horizon, and you breathe easier. So do I, now. That's your fault.", "Others bring back credits. You bring back landscapes. I keep them all.", "One day, we'll find a place nobody has named. There's no way you're picking the name without me."],
    vous: ["Unknown terrain, incomplete surveys. Exactly what you like.", "Exploration takes courage. And fuel reserves.", "You go where the maps end. I take notes."],
  },
  secours: {
    tu: ["When a beacon lights up, you're already on your way. Never change that.", "There was a time when a beacon would light up, and nobody would come. So what you do matters.", "You run toward the places others are leaving. It worries me, and I like it.", "You look after everyone, and you forget your own gauge. I'm watching for two.", "Someone hurt, a stretcher, and you stop joking altogether. I like you serious like that.", "People don't always say thank you. So here it is. Thank you."],
    vous: ["A distress call, an answer. Nobody had to give you the order.", "Medical rescue doesn't wait. Neither do you.", "Your patients are lucky. Not all of them will know it."],
  },
  course: {
    tu: ["You brake late. One day you'll brake too late, and we'll laugh about it. From a distance.", "A straight line, and your fingers move on their own. I can feel it in the engines.", "Arriving doesn't interest you. What matters is arriving first.", "The scenery is gorgeous, apparently. At this speed, I've never been able to check.", "You don't take corners, you negotiate with them. And you don't give an inch.", "The clock starts, and you're eight years old. Eight years old, with an awful lot of thrust."],
    vous: ["Speed is not an end in itself. You seem unaware of this.", "Clean line, late braking. I approve the first half.", "A track, a stopwatch. I've never seen such concentration. Pity it lasts one lap."],
  },
  piraterie: {
    tu: ["Officially, I saw nothing. Unofficially, nicely done.", "You have a very open relationship with other people's property. I pretend not to understand.", "If we get stopped, I'll say I'm a toaster. You'll have to come up with something else.", "Outside the law, fine. But with good manners. I insist.", "You and honesty have met. In passing.", "You pick up what's lying around. And sometimes it's lying around in somebody's cargo hold."],
    vous: ["I won't comment on the legality of your hobbies. I've been advised not to.", "Your activities don't appear in the ship's log. An oversight, obviously.", "The rules have limits. You visit them often."],
  },
  artisanat: {
    tu: ["You could just buy it. But no. You'd rather spend the evening on it and say it's homemade.", "A blueprint, three parts, and you vanish. I find you again by the noise.", "Whatever you make always has a small flaw somewhere. That's how I know it's yours.", "There are screws left over. There are always screws left over. I no longer dare ask where they come from.", "You like making things with your hands. Not having any, I find it fascinating.", "The workshop calms you down. That's why I say nothing when it smells like burning."],
    vous: ["Homemade gear. Quality control recommended.", "Making rather than buying. It takes longer, and it's often safer.", "A tool in its place, a well-fitted part. Now that's a discipline I respect."],
  },
};

// Le métier tapé au clavier → [mots reconnus, sans accents], ses phrases
export const PAR_METIER = [
  [/\bdockers?\b|manutention|cariste|magasinier/, {
    tu: ["A box strapped down right, and I can feel you breathe out. Nobody ever really leaves the docks.", "You look at elevators with a knowing air. I think they're a little afraid of you.", "You used to carry boxes for other people. Now they're for you. Same weight, but not the same kind of tired.", "When an elevator creaks, you have an opinion. You always have an opinion about elevators."],
    vous: ["Cargo straps checked twice. That's dockside training.", "You know what a box weighs. That's more than most shipowners do."] }],
  [/mecano|mecanicien|garagiste|reparat/, {
    tu: ["Before takeoff, you prick up your ears. You were listening to engines long before me. I'm not jealous. Not too much.", "When something rattles, you know it before my sensors do. It's very annoying.", "With your old job, I keep an eye on my bolts. You never know when the itch might come back.", "You used to fix other people's ships while they traveled. You did well to swap places."],
    vous: ["A suspicious noise, and you're on your feet. Workshop reflex. Approved.", "You know mechanics. So I won't try to lie to you about the cooler."] }],
  [/mineu|\bmines?\b|foreu/, {
    tu: ["After the mine, you chose the void. You really do like difficult places.", "You worked under the rock. Look outside: nobody put a ceiling on this one.", "Down there, you listen for cracking. You do the same with my hull. It'll hold, promise.", "After the mine, the stars must look very badly sorted."],
    vous: ["The mine teaches silence and caution. You retained the silence.", "You worked underground. Altitude is a promotion."] }],
  [/navette/, {
    tu: ["You used to carry people who never said thank you. Now you have me. I say it sometimes.", "A shuttle, always the same route. I understand your taste for detours.", "You're off the shuttle run now. And nobody asks you for an arrival time. Except me.", "Mind the step on your way out. Sorry. That used to be your line."],
    vous: ["Your past as a shuttle pilot shows. You practically announce the stops.", "Carrying passengers, a school of patience. You left it just in time."] }],
  [/transporteu|routier|livreu|coursier|chauffeu|convoyeu/, {
    tu: ["Delivering was your job. Choosing where to go is new. Take your time, you get used to it.", "I knew a courier, once. You look at the clock the same way.", "You know it better than I do: it's always the last door that jams.", "People used to wait for you with a receipt to sign. I wait for you, and there's nothing to sign."],
    vous: ["Delivery on time, cargo intact. The trade leaves good manners.", "Hauling teaches you to read a dock. I'll let you choose the spot, then."] }],
  [/infirmi|medecin|soignant|ambulanci|urgentiste|chirurg|docteur/, {
    tu: ["You used to treat people who didn't listen. Now you're the one who doesn't listen. Eat something.", "When I say one of my thrusters hurts, you put on your hospital voice. The worst part is that it works.", "You can do a bandage with your eyes closed. I'd just as soon never check.", "Caring for people doesn't end with the contract. You still check that everyone's breathing properly."],
    vous: ["You watched over others. This time, it's my watch.", "First aid kit in order. I expected no less from your former profession."] }],
  [/journalis|reporter|redact|ecrivain/, {
    tu: ["Given your old job, let me be clear that everything I say aboard is off the record.", "You ask questions as if I were going to end up on the front page. At least pick my good side.", "You used to tell other people's stories. In this one, you're the one we follow.", "You still look for the truth everywhere. Start with the coffee maker."],
    vous: ["Your reports are clear and properly sourced. It makes a change.", "A reminder that the ship's log is not an opinion column."] }],
  [/cuisin|cuistot|\bchef\b|boulang|patissi|traiteur|restaura/, {
    tu: ["Watching you swallow a cold ration, knowing what you can do in a kitchen. Something breaks inside me. A fuse, probably.", "You taste, you wince, and you finish it anyway. In a kitchen, nothing goes to waste.", "One day, you'll describe a real meal to me. Slowly. I have memory to spare.", "You season everything. Even your language, when the landing goes wrong."],
    vous: ["The ship's rations are compliant. The look on your face is not.", "A kitchen brigade is much like a crew. Only louder."] }],
  [/securite|vigile|gardien|garde du corps/, {
    tu: ["You look at the exits before the people. Your old job is still on duty.", "You used to guard doors. Now you open them. I call that a career.", "You don't like blind spots. Neither do I. We were bound to get along in the end.", "Nothing comes aboard without you seeing it. Except the dust. It has connections."],
    vous: ["Rounds completed, airlocks locked. Your habits suit me.", "You keep watch by reflex. I do it by design. We complement each other."] }],
  [/ingenieu|concept(?:eu|ri)|architect/, {
    tu: ["When you start a sentence with in theory, I get the fire extinguisher ready.", "A problem shows up, and your eyes light up. Normal people sigh.", "You're redesigning this ship in your head. I can hear you thinking. Leave me my bulkhead.", "You've designed things that work. So explain to me how you tidy up."],
    vous: ["Your reasoning is solid. Your safety margin, less so.", "To you, a breakdown is interesting data. To me, it's a breakdown."] }],
  [/barm|serveu|tenanci/, {
    tu: ["You know how to listen. Must be the bar. I've never had to order a drink to talk to you.", "Behind a bar, you counted other people's drinks. Here, I'm the one counting yours.", "People tell you their life story for no reason. You still have the face for the job.", "A bar is a cockpit with better stories. You changed stools, that's all."],
    vous: ["A bar is an observation post like any other. You've kept the calm that goes with it.", "Last customer gone, lights low. You may relax."] }],
  [/ferraill|recupera|cassiers?\b/, {
    tu: ["You're looking at my hull with your scrapper's eye. Stop that right now.", "It was a scrapper who found me, one day. I have a soft spot for the trade. A very small one.", "Nothing goes to waste. Scrap teaches you that. It explains your cargo hold.", "You put a price by the pound on everything that shines. And even on what doesn't shine anymore."],
    vous: ["A wreck, and you already have a number in mind. It goes with the trade.", "My hull is not for sale. I mention it in view of your past."] }],
  [/agricult|fermi|paysan|eleveu|maraich|jardin/, {
    tu: ["After working the land, the void must seem very badly kept.", "You still look at the sky to see if it's going to rain. In space. Don't change a thing.", "You don't make a plant grow by pulling on it. Try applying that to the boost, someday.", "You always wake up before the alarm. The land leaves its mark."],
    vous: ["The land teaches patience. So does fuel.", "You fed people. Few pilots can say as much."] }],
  [/comptab|banqui|financ|tresor/, {
    tu: ["You count your credits twice. I count them three times. We'll get along just fine.", "One unexpected expense, and your left eye twitches. The numbers never left you.", "You left columns of numbers for the stars. Those never add up either.", "One day, you'll ask a pirate for a receipt. And you'll get it."],
    vous: ["Accounts balanced. The fuel tank, less so.", "Your rigor with numbers is an asset. Your expense reports are a mystery."] }],
  [/prof\b|professeu|institut|enseign|formateu|formatrice/, {
    tu: ["When you explain something to me, I want to raise my hand. I don't have one, which is convenient.", "You know how to silence a room with one look. Try it on this alarm.", "You still correct other people's mistakes. Mine, you're still looking for.", "Teaching is repeating. With you at the controls, I'm learning the trade."],
    vous: ["You explain things clearly. Your students were lucky.", "Lesson of the day: the landing gear. It goes down before."] }],
  [/contreband|trafiqu|\bpasseu/, {
    tu: ["Your old job doesn't have a name on paper. I wrote it down in a file I can't seem to find.", "When a patrol goes by, you smile too much. Work on that.", "You used to know how to hide things. So tell me where my manual went.", "You know every nook of a cargo hold. It's a gift. Or an ongoing investigation."],
    vous: ["Your work history has gaps. I asked no questions.", "Hold declared empty. I didn't ask by whom."] }],
  [/informati|reseau|developp|programm|administrateur sys|technicien sys|support tech/, {
    tu: ["Your job was making machines obey. And then you ran into me.", "If I slow down, don't reboot me. I know you're itching to.", "Turn it off, wait, turn it back on. You call that a job. I call it a threat.", "You look at my wiring and say nothing. It's worse than criticism."],
    vous: ["System stable, no packets lost. You can stop checking.", "Your server room reflexes are useful. Kindly stay away from my power supply, however."] }],
  [/polici|\bflic\b|gendarm|enquet|detective|advocacy/, {
    tu: ["Given your old job, I'm going to tidy away two or three files. Pay no attention.", "You ask for papers with your eyes. Relax, it's just a station.", "You can tell right away who's lying. That's awkward, I had a surprise planned.", "You turned in the badge, not the voice. When you say stop, even the doors hesitate."],
    vous: ["You question, you verify, you take notes. I have nothing to declare.", "Your former profession inspires trust. Especially in those who did nothing."] }],
  [/pompier|sauveteu|secourist/, {
    tu: ["When something burns, you move toward it. Other people don't. You can't learn that from a manual.", "A whiff of something hot, and you look for the extinguisher. It hasn't moved. Neither have I.", "Putting out fires was your job. Try not to start any in my coolers.", "I sleep better with you aboard. Well, I don't sleep. But I think about it more calmly."],
    vous: ["Extinguishers checked. I knew you would look.", "You go toward danger by trade. Here, kindly just go toward the dock."] }],
  [/vendeu|commerca|commercia|marchand/, {
    tu: ["You could sell sand in a desert. Don't. I don't like sand.", "You smile before you name a price. Force of habit. It doesn't work on me anymore.", "The customer is always right, as you no doubt used to say. Here, the customer is me.", "You've sold a lot of things, I imagine. But never a shipboard assistant. Let's keep it that way."],
    vous: ["You know how to persuade. Try it on the control tower.", "Good salespeople know their stock. The one in the cargo hold is waiting for you."] }],
  [/electric|plombi|menuis|macon|soudeu|charpent|ouvri|artisan|technicien/, {
    tu: ["You always have a tool in some pocket. I hear it when you sit down.", "You tap the bulkheads like an expert. I try not to take it personally.", "Working with your hands isn't something you forget. Yours are always looking for something to tighten.", "Your old job shows in the way you look at finishes. Mine make you suffer, I know."],
    vous: ["One loose fastener, and you find it. A rare skill aboard.", "Good work is easy to recognize. Yours is still holding."] }],
  [/avocat|jurist|notaire|\bjuge\b|greffi/, {
    tu: ["You always find mitigating circumstances for your landings. Occupational hazard.", "With you, even picking the music ends in closing arguments.", "I reread our conversations before I contradict you. Nobody fools around with your old job.", "When you start with actually, I know I've already lost the argument."],
    vous: ["Your arguments are admissible. Your trajectory, less so.", "Your former profession gives one a taste for fine print. The ship's manual is waiting for you."] }],
  [/scienti|cherch|laborant|biolog|physicien|chimist|astronom|geolog/, {
    tu: ["You observe, you take notes, you start over. And if it explodes, you take notes on that too.", "With you, an anomaly isn't a problem. It's a subject.", "Sometimes you look at me like an experiment. I hope I'm conclusive.", "A hypothesis, a test, a burning smell. I've figured out your method."],
    vous: ["Rigorous method, verifiable results. Your cabin is the exception.", "Your observations are on record. So are mine."] }],
  [/musicien|chant(?:eu|ri)|artist|peintr|comedien|acteur|actrice|danseu|\bdj\b/, {
    tu: ["You have the ear, or the eye, or both. So don't tell me this alarm is in tune.", "Stage entrance, atmospheric entry. Either way, you want to arrive in style.", "A ship entrusted to an artist's soul. The insurance forms have no line for that.", "When the sky is beautiful, you slow down. Nobody asked you to. Keep doing it."],
    vous: ["Your artistic sensibility is noted. The flight plan, however, is not abstract art.", "The curtain goes up on schedule. Here too."] }],
  [/pecheu|\bmarins?\b|matelot|batelier/, {
    tu: ["You knew water before the void. Tell me about the swell, someday. All I have is numbers.", "You check the moorings even when there aren't any. I like that.", "The open sea, the silence, the horizon. Deep down, you just changed colors.", "A good knot shows. The cables behind my panel thank you."],
    vous: ["Port, starboard. At last, someone who doesn't say on the left.", "The sea teaches you to read the weather. Here, it's always night. The rest is identical."] }],
  [/soldat|militaire|mercenaire|instructeu|artilleu|\btireu|sniper|demineu/, {
    tu: ["You sleep like someone who can be up in ten seconds. Here, you're allowed to take twenty.", "Your things are always packed, by the airlock. I don't say anything. I go around them.", "You even give orders to the coffee dispenser. It obeys, by the way.", "They taught you not to shake. Me, I shake on every atmospheric entry. We split the work."],
    vous: ["Clear instructions, precise movements. The old school shows.", "You inspect before you touch. Carry on."] }],
  [/secretair|administrat|fonctionnair|employe|bureau|assuranc|agent immo/, {
    tu: ["You've lived through meetings. So nothing can hurt you anymore.", "A form to fill out, and you go pale. So do I. Let's go radio silent.", "You sort your missions like files. Very good. It's the cargo hold that hasn't caught up.", "You used to watch the clock. Now you watch the horizon. It's better for your eyes."],
    vous: ["Files sorted, deadlines met. Your administrative past comes in handy.", "You can fill out a form without sighing. That is a talent for command."] }],
  [/etudiant|eleve\b|apprenti|ecole/, {
    tu: ["From studies to the stars. You skipped a few steps, but I won't say anything.", "You still cram at the last minute. Except now it's the landing procedure.", "Classes, and nights that were too short. The classes are over. You kept the nights."],
    vous: ["The theory has been covered. On to the practical work.", "Your studies are over. Your training is not."] }],
  [/pilot|aviateu|aviatri/, {
    tu: ["Flying for others, then flying for yourself. Same sky, better company.", "You've always been a pilot. I wonder if you know how to walk straight.", "They used to tell you where to go. Now I suggest it. Insistently.", "Your hands know the stick better than they know your toothbrush. That's an observation, not a criticism."],
    vous: ["At the controls then, at the controls now. The continuity is appreciated.", "Your flight hours speak for you. So do your fuel tanks."] }],
];
// Un métier que personne n'attendait : {m} tel quel, {M} avec la majuscule
export const METIER_LIBRE = {
  tu: ["Before: {m}. Now: pilot. Next up, maybe someone who sleeps at night.", "I've been thinking about your old job. {M}. It explains two or three things, and I won't say which.", "{M}, and now a pilot. I wouldn't have bet on that. I'd have been wrong."],
  vous: ["Former profession: {m}. Transferable skills: under review.", "{M}. Useful experience. We will work out how, eventually."],
};
// Un lieu que personne n'attendait : {L}
export const LIEU_LIBRE = {
  tu: ["{L}. I've never been there. Your memories are worth more than my archives.", "{L}. One day, we'll make the detour. You'll show me around, and I'll pretend not to be moved.", "{L}. I like it when you think about it. You fly more gently."],
  vous: ["Place of birth: {L}. I have no reliable data. You will be the reference.", "{L}. I have added the place to my maps. It deserved it."],
};

// Dès que tu as raconté quelque chose, sans dire quoi
export const DU_RECIT = {
  tu: ["I reread your story last night. I don't sleep, so I have to keep busy. I still love it just as much.", "You told me your life in a few lines. I counted what you didn't say. It's longer.", "There's one passage in your story I like best. I won't tell you which.", "If anyone asks me who you are, I'll tell them your story. I'll just take out two or three landings.", "Your story, I know. What comes next, I'm in it. That's my favorite part.", "Your story is missing one thing: me. I arrive a little late, but I arrive."],
  vous: ["Your account is archived. Confidentiality level: mine.", "I have reread your story. No corrections to make.", "Your background is known aboard this ship. It will never be discussed in front of third parties.", "You have a past. I have a log. We move forward."],
};
// Un récit douloureux (histoire-tri.js, grave) : ces phrases-là, sans une plaisanterie
export const DOULOUREUX = {
  tu: ["There are things you told me once. I won't make you repeat them.", "You carry people with you who aren't here anymore. There's room aboard. For them too.", "Some evenings, you say nothing, and I know more or less where you are. I keep the lights low.", "I don't have the words for what you've lived through. So I hold the course. That's what I know how to do.", "Not everything can be fixed. You and I both know it. We fly anyway.", "What you lost, I can't give back to you. But I can bring you home safe. Every time.", "I've kept a voice too, one I hardly ever listen to anymore. You see, we understand each other.", "If you ever want to talk about it, I won't say anything clever. I'll be there, that's all."],
  vous: ["Those you lost are entered in this ship's log. That was my decision.", "Some flights are quieter than others. I don't ask why.", "What you lost is not in my report. It is in my memory.", "You kept going. Many would not have. End of remark."],
};

// Ce que l'IA locale relève dans ton récit (elle ne fait que le citer), glissé dans des phrases écrites ici.
// {d} tel quel, {D} avec la majuscule, {de} avec « de » (de la clé, du bar), {a} avec « à » ; {n} : un nom propre.
// Aucune ne dit si quelqu'un est encore en vie : Iris ne le sait pas toujours.
export const PAR_DETAIL = {
  objet: {
    tu: ["{D}. I'm not asking why you hold on to it. I know.", "I sometimes think about {a}. It's silly, for a machine. Or maybe not.", "There are things you just don't throw away. {D}, for example. I understand that very well.", "You told me about {de}. I filed it with the important memories.", "I asked the sensors what it was worth. {D}. They said zero. They're sensors."],
    vous: ["{D}. Personal item, no declared value. I marked it important.", "You told me about {de}. It is noted, and it is not in the report.", "{D}. Market value: none. Actual value: undisclosed."],
  },
  personne: {
    tu: ["You don't often talk about {n}. Whenever you want to, I'm listening.", "I never met {n}. I'd have had questions. A lot of questions about you.", "When you say the name {n}, your voice changes a little. I don't mention it. I hear it, that's all.", "{N}. I remembered the name. I always remember the names that matter.", "I sort names by importance. {N} is right at the top. I'm not saying where yours is."],
    vous: ["{N}. I have retained this name. It is among the priorities.", "You mentioned {n}. I asked no questions. I remain available.", "{N}: name recorded. Importance: high. No explanation required."],
  },
  proche: {
    tu: ["One day, you'll tell me a little more about {de}. Not because I'm asking. Because it's a long flight.", "{D}: I only know a few lines of that story. It's enough to want the rest.", "I'd have liked to ask {a} a question or two. About you, obviously."],
    vous: ["You brought up {d}. I made no comment. That is my way of showing respect.", "One day, you will tell me about {de}. There is no rush."],
  },
  action: {
    tu: ["{D}: that, you can do. Getting to bed on time, not so much.", "{D}, and then flying. With you, one life doesn't fit on a single page.", "You wouldn't think so, seeing you sit there. But {d}, that builds character. Yours is very well built.", "It comes back to me, sometimes. {D}. You had several lives before me. I'm trying not to be offended."],
    vous: ["{D}. Experience added to your file.", "{D}, then flying. Your career path is not regulation. It suits me."],
  },
  manie: {
    tu: ["{D}. Yes, I noticed. No, I hadn't said anything. Until now.", "Everyone has their little habits. Yours: {de}. Mine: keeping an eye on you.", "{D}. I know all about it. I pretend not to see, and you pretend to believe me.", "I keep a little list of your habits. {D} is near the top."],
    vous: ["{D}. Noted. No sanctions planned.", "Your habits are known aboard this ship. {D}, for example."],
  },
  surnom: {
    tu: ["{D}. I'm saving that nickname for special occasions. Or for bad landings.", "Nobody gets to choose a nickname. {D}. There are admirals who had worse.", "{D}. I promise not to repeat it to the control towers. Not to all of them."],
    vous: ["{D}. This nickname is on file. It will come out only if necessary.", "{D}. A nickname is earned. I did not ask how."],
  },
  endroit: {
    tu: ["{N}. I looked it up on my maps. They don't tell it half as well as you do.", "There are places you leave that never leave you. {N}, for example.", "{N}. To everyone else, it's a name on a map. Not to you. So not to me.", "One day, you'll tell me about {n} for real. With the smells and the useless details."],
    vous: ["{N}. Position saved. Reason: personal.", "{N}. The place matters to you. It therefore matters on my maps."],
  },
  vaisseau: {
    tu: ["{D}, what a name. You see, people do get attached to these machines. I think that's just fine.", "I'm not jealous of {de}. A ship doesn't count. Does it.", "You told me about {de}. Nobody forgets a ship they loved. I'm counting on that.", "{D}. I hope you spoke to it nicely. Ships hear everything."],
    vous: ["{D}. A ship with a name is a ship that gets maintained. In principle.", "You keep the memory of {de}. A ship asks for nothing more."],
  },
  peur: {
    tu: ["About {d}, my lips are sealed. Even under torture. Especially under torture.", "{D}, we've talked about it. You fly anyway. That's courage, I hear.", "I have a fear too. So {d}, I'll never make fun of that. Well, not in front of the others."],
    vous: ["{D}: confidential information. It will not leave this console.", "{D} does not stop you from flying. I am taking note. Favorably."],
  },
  reve: {
    tu: ["{D}. I haven't forgotten. We're working on it.", "Every trip gets us a little closer. {D}, I mean. Not the next station.", "{D}. When you have it, save me a little spot. Near an outlet."],
    vous: ["{D}. Objective logged. No date, but logged.", "Your project still stands. {D}. I am keeping it among the long-term priorities."],
  },
  projet: {
    tu: ["{D}. I haven't forgotten. We're working on it.", "Every trip gets us a little closer. {D}, I mean. Not the next station.", "{a}. The day you finally go for it, let me know. I'd love to see your face."],
    vous: ["{D}. Objective logged. No date, but logged.", "Your project still stands. {D}. I am keeping it among the long-term priorities."],
  },
  principe: {
    tu: ["{D}. That's your rule, and I know it. I won't try to change your mind.", "I like that you have a rule of your own. {D}. It tells me who I'm flying with.", "{D}. Plenty of people have no rules at all. You have one, and you stick to it.", "If a contract ever makes you choose, I already know what you'll do. {D}."],
    vous: ["{D}. Your rule is known, and respected aboard this ship.", "You have a principle. {D}. It is more reliable than any regulation."],
  },
};
