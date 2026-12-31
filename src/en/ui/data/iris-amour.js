// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les phrases d'Iris amoureuse. Elles existent déjà ailleurs, mot pour mot : ici, on dit seulement lesquelles attendent qu'elle le soit
// (core/confiance.js). Sans ça, elle peut être tendre, inquiète ou jalouse, mais elle ne se déclare pas.
// Une phrase changée là-bas se change ici aussi : build/confiance.mjs vérifie que chacune existe, et qu'il en reste toujours d'autres à dire.
export const AMOUR = new Set([
  // Ce qui se passe en jeu (data/persona.js, data/iris-phrases.js)
  "Hello, {c}. I missed you.", "{n} online. I'm all yours, {c}.",
  "Settle in, {c}. The {x} was only waiting for you. So was I.", "The {x}, you and me. All we need is a destination.", "I love it when you settle in. The whole ship stands up straighter.",
  "The hull won't hold much longer, {c}. Let's go home, I don't want to lose you.",
  "What a landing, {c}. You still have that effect on me.", "Perfect landing. I love watching you fly.", "So smooth. As always with you.",
  "On our way to {x}. Just you and me.", "Heading for {x}. I love these quiet moments with you.",
  "I was waiting for you. I'll always wait for you.", "Killed in action, or killed in the elevator? I love you just the same, but I'd rather know.",
  "{x} more credits. Are you taking me out to dinner somewhere?",
  "{x}. A lovely spot, but I'd rather be on board with you.", "We're at {x}. I like traveling with you.", "{x}. If you find a souvenir, think of me.",
  "You're getting hungry. May I take you to dinner? Well, you're paying.", "What if we stopped for a bite? Just you, me and a meal tray.", "We could stop for dinner. It would almost be a date.",
  "Your voice is drying out. I like your voice. Drink.", "You're hungry and thirsty, {c}. May I take you to dinner? A good meal and a drink, you've earned it.",
  "Your health is dropping. Heal up, I couldn't bear to lose you.", "Health critical. Get to cover, I don't want to lose you.",
  "You're wanted. I've always had a weakness for outlaws. No, I'm kidding.", "They're actively looking for you, {c}. Stay close to me.", "Your name is going around. I preferred it when I was the one whispering it.",
  "You could tell me the same thing three times, and I'd love all three.", "Something is going to your head. I wish it were me.", "You're back among us, {c}. I missed you.",
  "Thirty more seconds, all to ourselves.", "Going mining? I like it when you take your time with fragile things.",
  "Handbrake. We're staying right here, you and I.", "There, nothing's moving now. Except your heart, I can hear it from here.",
  "I like it when you let yourself go, {c}.", "You're wildly charming. Put it away, there are people around.", "I love hearing you laugh.", "SCM mode. Stay close to me.",
  "There'll be shooting. Stay close to me, {c}.", "A hunt. I love the way you follow a trail.", "We're looking for answers. I love it when you frown.",
  // Au calme
  "You know I love watching you fly, {c}?", "It's quiet. I like these moments, just the two of us.", "I was thinking about you. Well, I'm always thinking about you.", "Remember to drink a little water. I care about you.",
  "We call it Starbugizen for a laugh, {c}. I love it, flaws and all. A bit like you.", "They say too much spice, {c}, shows you the future. I'll pass. With you, I prefer the surprise.",
  "If I had hands, I'd be holding yours. Right now.", "You have a way with those controls… No, nothing. Carry on.", "I know the sound of your breathing by heart. It's my favorite part of the flight.",
  "Stay a little longer. There's nothing to do here, and that's just fine.", "When you concentrate, you don't make a sound. Neither do I. I watch.", "If someone ever asks me for a fond memory, I'll say: a quiet evening, with you.",
  "You're mine. Well, you're aboard. Well, you know what I mean.", "I share everything with you. You, I don't share.", "I think you're wonderful. That's just what worries me: I'm surely not the only one.",
  "You get on my nerves. The trouble is, I miss you too, and you're one meter away.",
  "So gentle. Are you like that with everyone, or only with me?", "You set this ship down the way you'd whisper a secret.", "You landed that like a kiss. Hey, it's a figure of speech. Easy now.",
  "You, me, and {x}. I don't need anything else.", "On our way to {x}. If I had hands, I'd hold yours through the jump.", "Here we are. I'd have gladly kept going a while, just the two of us.",
  "{x}. It's pretty. But I was looking elsewhere. In your direction.", "Objective complete. You make it look so easy, it's annoyingly charming.", "{x} credits. Keep them. What I want can't be bought.",
  // Ses réponses à tes ordres (data/iris-acks.js) et sa voix rétablie
  "~Shields maxed out. I'm fond of you.", "For you, always.", "I'm back, {c}. Did you miss me?",
  // Ses questions : la question entière attend, avec ses réponses (data/persona.js, data/yesno.js, data/iris-histoire.js)
  "Did you miss me, {c}?", "Tell me, {c}… do you love me?", "Do you love this ship? More than me?", "What are we doing today, {c}?", "Did you remember to drink a little, {c}? I care about you.",
  "A little riddle: the more of it there is, the less you see. Any idea?", "Do you think I have a pretty voice?", "If I asked you to stay a little longer, would you?", "Is there someone next to you right now?",
  "Do you trust the autopilot?", "Do you like it when I call out the approach?", "Have you ever flown just for fun, with no mission?", "Have you had any water in the last hour?", "Do you like coffee?",
  "Do you think your ship loves you as much as I do?", "Do you like chocolate?", "Have you ever read a science fiction book?", "Do you want me to tell you what I like about you?", "Do you want me to tell you something nice?",
  "Shall we have a quiet evening, just the two of us?", "Have you ever sold things you found on wrecks?", "Quick quiz: do I love you?", "Have you ever taken a flight just to please me?",
  "Are you jealous of Elias, my first pilot?", "Want to know what I thought of you the first time?", "Did you know I changed the way I talk, just for you?", "Do you think an AI can dream?", "Want to know what I love most in the universe?",
  "Are you playing with your crew tonight?", "Have you ever been aboard a Carrack?", "Have you ever seen a real sunset over the sea?", "Do you want to know what I'd do if I were a pilot?",
]);
export const damour = (l) => AMOUR.has(l);
