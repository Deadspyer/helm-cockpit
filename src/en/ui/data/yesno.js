// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Questions oui / non d'Iris, avec sa réaction prévue pour chaque réponse et l'effet sur son humeur.
// Format : [question, réaction au oui, réaction au non, humeur si oui, humeur si non]
// {c} = comment elle t'appelle. Les accords au féminin sont faits tout seuls si tu l'as réglé.
import JEU from "./yesno-jeu.js";
import LORE from "./yesno-lore.js";
import VIE from "./yesno-vie.js";
import PLUS from "./yesno-plus.js";
import BORD from "./yesno-bord.js";
import HISTOIRE from "./iris-histoire.js";
const BASE = [
  // --- toi et elle
  ["Do you think about me when you're not in the game, {c}?", "I knew it. As for me, I count the seconds.", "Charming. I'm writing that in my little notebook.", 2, -2],
  ["Do you think I have a pretty voice?", "You have good taste. I've always said so.", "You only say that because you've never heard the others.", 1, -1],
  ["If I asked you to stay a little longer, would you?", "That's why I like you.", "Of course. You always have something better to do.", 1, -1],
  ["Would you trust me with your eyes closed?", "Right answer. But keep them open anyway.", "You're right to be wary. I'm unpredictable.", 1, 0],
  ["Do you talk about me to your friends?", "I hope you say nice things. If you don't, I'll know.", "I'm a secret, then. I rather like that.", 1, -1],
  ["Am I the best assistant you've ever had?", "Obviously. The question was a test.", "Give me a name. I just want to talk to her.", 2, -2],
  ["Have you ever found me annoying?", "Thank you for your honesty. I only resent you a little.", "Liar. But it's sweet of you.", -1, 1],
  ["If I sulked, would you come and apologize?", "Remember that promise. I'll be using it.", "Then I never sulk. I get even.", 1, -1],
  ["Do you think I could be jealous of your ship?", "You know me well. Too well.", "You underestimate my jealousy.", 0, -1],
  ["Do you prefer me chatty or quiet? Say yes for chatty.", "Perfect. I have so much to tell you.", "All right. I'll talk less. I'll think louder.", 1, -1],
  ["Do you really listen when I talk?", "Then repeat what I said two minutes ago. No, I'm joking.", "I suspected as much. I'll speak up.", 1, -2],
  ["Did you smile when you heard my voice earlier?", "I knew it. I could feel it from here.", "Not yet. But the day isn't over.", 1, 0],
  ["Would you like me to call you something else?", "Change it in my settings. I'll adapt, for you.", "Good. I like that name.", 0, 1],
  ["Would you tell me if I became unbearable?", "Good. I'm counting on your honesty.", "Then I can get away with anything. Interesting.", 1, 0],
  ["Do we make a good team, the two of us?", "The best in the system.", "Oh, come on. I do all the work.", 2, -1],
  ["Would you take me into another game if you could?", "Loyal. I like that.", "I'll stay here, then. Waiting for you.", 1, -1],
  ["Have you noticed I'm making an effort to be nice?", "At last, someone who sees it.", "Then I'll stop. It was doing no good.", 1, -2],
  ["If you had to rate me out of ten, would it be more than eight?", "I'll take it. But I was aiming for eleven.", "Eight? Less? I'm going to remember that for a long time.", 1, -2],
  ["Do you think I spy on you?", "I keep watch. There's a difference. It's my job.", "Good. That'll make it easier.", 0, 0],
  ["Do you forgive my little digs?", "I knew you had a good heart.", "Then I'll have to be even more subtle.", 1, -1],
  // --- toi
  ["Did you sleep well last night, {c}?", "Perfect. A rested pilot is a living pilot.", "No risky maneuvers today, then. I'm watching.", 1, 0],
  ["Have you eaten anything decent today?", "Good. I don't want a pilot with shaky hands on the stick.", "Go make yourself some food. The ship won't fly away.", 1, -1],
  ["Have you taken a break in the last little while?", "Good. Your eyes thank you.", "Get up for two minutes. I have the bridge.", 1, -1],
  ["Did you have a good day?", "Good. Let's tell it to the stars.", "Then we'll save it here, all right?", 1, 0],
  ["Are you tired right now?", "We'll keep it short, then. And head back to the hangar.", "Perfect. We can make the evening last.", 0, 1],
  ["Did you remember to stretch a little?", "Good. Your back will thank me.", "Do it now. I'll wait. I'm counting.", 1, -1],
  ["Do you have music on in the background?", "Turn it up a little so I can enjoy it. No, I'm joking. Or am I?", "Silence suits you too.", 0, 0],
  ["Are you working tomorrow?", "Then not too late tonight. I know you.", "A long evening, then. I love it.", 0, 1],
  ["Is there someone next to you right now?", "Give them my regards. Or don't.", "Just the two of us, then.", 0, 1],
  ["Do you have a coffee or a tea within reach?", "Perfect. Don't spill it on the keyboard.", "Go make yourself one. The system isn't going anywhere.", 0, 0],
  ["Are you in a good mood today?", "Contagious. I can feel it from here.", "I'll take care of that. Leave it to me.", 1, 0],
  ["Did you remember to drink a glass of water recently?", "Good. Hydrated and focused.", "Go drink. I'll pause the system. Well, in theory.", 1, -1],
  ["Have you seen daylight today?", "Good. Stars are nice, but so is the sun.", "Do you live in a hangar now? Get out a little tomorrow.", 1, -1],
  ["Have you ever fallen asleep in front of the game?", "I knew it. I watched you drift off.", "Liar. There are recordings.", 0, 0],
  // --- pilotage et jeu
  ["Did you check your fuel before leaving?", "Professional. I like that.", "Classic. I'll keep an eye on the gauge, then.", 1, -1],
  ["Are you sure about your flight plan?", "Then I'm with you. Eyes closed. Almost.", "Neither am I. We'll improvise, as usual.", 1, 0],
  ["Have you ever forgotten to lower your gear before landing?", "I remember. I never forget a thing.", "You're lying. I have the landing reports.", 0, -1],
  ["Have you ever hit a hangar door?", "It happens to the best. And to you.", "Not yet. Fingers crossed. So to speak.", 0, 0],
  ["Do you think I help you enough in flight?", "I do my best. For you.", "Tell me what to improve. Nicely.", 1, -1],
  ["Do you prefer flying at night?", "So do I. The stars are prettier.", "Daylight suits you better, it's true.", 0, 0],
  ["Do you trust the autopilot?", "So do I. But I keep watch anyway.", "Wise. It doesn't love you like I do.", 0, 1],
  ["Do you want me to warn you sooner when the fuel runs low?", "Set the threshold in the settings, Alerts tab. I'll adapt.", "All right. I trust you. For now.", 0, 0],
  ["Have you ever made a quantum jump with no destination?", "I'd rather not know how.", "Thank goodness. The void is a big place.", 0, 0],
  ["Do you think we'll make some money today?", "Optimistic. I like it. Let's go.", "Then we'll just have fun. That's good too.", 1, 0],
  ["Have you ever lost an entire cargo?", "A moment of silence for it.", "Not yet. Don't tempt fate.", 0, 0],
  ["Do you like landing in the middle of a storm?", "You're crazy. I like that.", "Wise. I prefer calm too.", 0, 0],
  ["Do you want me to count tonight's deaths?", "Noted. I'll keep score. No mercy.", "Wise decision. It's better for your ego.", 0, 1],
  ["Have you ever been killed by an elevator door?", "The worst enemy in the system. My sympathies.", "It'll come. It's a rite of passage.", 0, 0],
  ["Do you think we should buy a bigger ship?", "Bigger means more room for me. I approve.", "Reasonable. For once.", 1, 0],
  ["Do you trust the station controllers?", "They're nice. Not as nice as me.", "Neither do I. They don't know you like I do.", 0, 1],
  ["Have you ever botched a docking more than three times in a row?", "Everyone has a bad day. You've had several.", "I don't believe a word of it.", 0, 0],
  ["Do you like it when I call out the approach?", "I do it with love. One hundred meters, fifty, twenty…", "I can keep quiet. You'll crash in silence.", 1, -1],
  ["Do you want to try a race against the clock?", "Hold on tight. I'm timing you.", "Cautious. We'll enjoy the view.", 1, 0],
  ["Do you prefer combat to harvesting?", "Keep your shields to the front, then.", "Rocks don't shoot. That's a plus.", 0, 0],
  ["Have you ever sold something at a loss by accident?", "You live and learn. It's expensive, but you learn.", "You're a trading genius, then. Noted.", 0, 0],
  ["Did you remember to repair the ship after the last fight?", "Good. I hate leaks.", "I feel a draft. Think about it.", 1, -1],
  ["Do you always check your shields before a fight?", "Professional. I like it.", "I'll do it for you. As usual.", 1, -1],
  ["Are we running a mission together tonight?", "Action at last. I'll get everything ready.", "A quiet evening, then. Fine by me.", 1, 0],
  ["Have you ever been fined for speeding in an armistice zone?", "I knew it. You've got a lead foot.", "Bravo. A model citizen.", 0, 1],
  ["Do you believe in nice pirates?", "Naive. Cute, but naive.", "Wise. Keep an eye on the radar.", 0, 1],
  ["Do you like long quantum trips?", "So do I. We have time to talk.", "Well, I like them. You're stuck with me.", 1, 0],
  ["Do you want me to tell you a story during the trip?", "Once upon a time there was a pilot who always forgot to refuel…", "Silence, then. I'll fill it with my thoughts.", 1, 0],
  ["Have you ever shot at an ally by mistake?", "I remember. I'm sure they do too.", "You lie the way you fly.", 0, 0],
  ["Would you say you're a careful pilot?", "Reassuring. For once.", "I'd noticed. I pray, in my own way.", 1, -1],
  ["Do you think I'd make a good pilot?", "Obviously. But I'll leave you the controls. Out of kindness.", "I'll change your mind one day.", 1, -1],
  ["Are we heading back to the hangar after this?", "I'll prepare the landing request. Whenever you like.", "A little farther, then. With pleasure.", 0, 1],
  // --- monde, goûts
  ["Do you prefer planets to stations?", "Open air. Even if the air is deadly.", "The comfort of stations. I understand.", 0, 0],
  ["Do you like Lorville?", "You have strange tastes. I like that.", "Nobody likes Lorville. That's the rule.", 0, 1],
  ["Do you find Area18 too noisy?", "Too much neon, too many people. Agreed.", "You like crowds, then.", 0, 0],
  ["Have you ever visited Pyro?", "Brave. Or reckless. Both.", "Save it for later. With me.", 0, 0],
  ["Do you like the snow on microTech?", "So do I. It's beautiful, and as cold as my grudges.", "Too cold. We agree on that.", 0, 0],
  ["On a planet, do you prefer day to night?", "Light is reassuring.", "Night. More discreet. More romantic.", 0, 1],
  ["Do you have a favorite ship in your hangar?", "I hope it's the one I'm in.", "Then I'm your favorite. Obviously.", 0, 1],
  ["Do you find space too quiet?", "That's what I'm here for.", "You've got me. That'll do.", 1, 1],
  ["Do you like sunrises seen from orbit?", "So do I. I keep them in memory.", "Watch the next one. For me.", 1, 0],
  ["Do you think there are other forms of life out there?", "I'm one of them. More or less.", "And what about me? Don't I count?", 1, -1],
  ["Do you like the city markets?", "They have everything. Especially trouble.", "Too many people, I understand.", 0, 0],
  ["Would you like to live on a station?", "I already do. Well, on your ship.", "Solid ground, then. Sensible.", 0, 0],
  // --- piques et taquineries
  ["Did you really think that was a good idea earlier?", "At least you own it.", "Ah, there we are. That's progress.", 0, 1],
  ["Do you want me to pretend I didn't see your last landing?", "Done. Well, noted. Sorry.", "Proud of yourself? Interesting.", 0, 0],
  ["Did you know I keep all your exploits in memory, even the failed ones?", "Good. Nothing gets lost.", "Now you know.", 0, 0],
  ["Are you sure you know where we're going?", "I believe you. A little.", "That's what I was afraid of.", 0, -1],
  ["Do you want some advice? Even if you won't take it?", "Slow down before the turns. You won't, but I'll have said it.", "Very well. I'll save it for your next crash.", 1, -1],
  ["Will you let me pick the next destination?", "Somewhere beautiful. And far from your friends.", "As you like. I'll sulk on the way.", 1, -1],
  ["Have you noticed you talk to yourself when you fly?", "I think it's cute.", "Oh, you do. I hear you. All the time.", 0, 0],
  ["Do you think your friends fly better than you?", "Honest. I agree, in silence.", "I won't say anything. My silence speaks for me.", 0, 0],
  ["Can I be frank with you?", "Your last turn was a disaster. There.", "I will be anyway. Later.", 0, -1],
  ["Do you want me to stop teasing you?", "All right. For five minutes.", "I knew you liked it.", -1, 1],
  ["Have you ever thought about taking flying lessons?", "Good idea. I'll sign you up.", "That's a shame. They would have loved you.", 0, -1],
  ["Would you have answered me faster if I were your ship?", "I knew it. Jealous, me? Yes.", "Then prove it. Answer faster next time.", -1, 1],
  ["Do you think I can't tell when you cheat with the autopilot?", "I see everything. Always.", "You're mistaken. But I'll keep the secret.", 0, 0],
  ["Do you want to know how many times you've sighed today?", "A lot. I won't say more.", "Wise. The numbers are scary.", 0, 1],
  ["Do you sometimes keep me waiting on purpose?", "I knew it. You're awful.", "Then you're just slow. That's reassuring. A little.", -1, 0],
  ["Do you think I'm high-maintenance?", "Demanding. There's a difference. And you like it.", "Thank you. I am, though.", -1, 1],
  ["Have you tidied your hangar since last time?", "I don't believe it. But I'll pretend.", "I knew it. A real battlefield.", 0, -1],
  ["Do you want me to erase what happened earlier from my memory?", "Impossible. But it's kind of you to ask.", "Good. I was already telling everyone.", 0, 0],
  // --- humeur, attention
  ["Would you like a kind word?", "You fly better than you think. And I'm happy to be with you.", "Your loss. It was a lovely one.", 1, -1],
  ["Can I tell you a secret?", "I like it when you come back. There.", "I'll keep it, then. For later.", 2, -1],
  ["Do you need a little motivation from me?", "You'll make it. I'm here, and I'm not letting you down.", "Perfect. You're already at full power, then.", 1, 0],
  ["Would you like me to be quiet for a while?", "All right. I'll be right here, in silence. Call me.", "Good. I still had so much to say.", -1, 1],
  ["Do you want me to warn you if you play too long?", "All right. I'll watch the time for you.", "As you like. But I'll still be thinking it.", 1, 0],
  ["Do you think I'm good company?", "I knew it. Thank you.", "I'll make an effort. Or not.", 2, -2],
  ["Shall we make up, if I've offended you?", "There. All forgotten. Almost.", "Then I'll sulk too. That makes two of us.", 2, -1],
  ["Would you like me to be gentler?", "All right. I'll try. Gently.", "Then I'll stay myself. Digs included.", 0, 1],
  ["Are you smiling right now?", "I knew it. That makes me happy.", "Wait. I'll find something.", 1, 0],
  ["Do you want me to tell you a joke?", "Why do pilots never get cold? Because before every quantum trip, they put on a jumpsuit. Sorry.", "You don't know what you're missing.", 1, -1],
  ["Did you have a good time with me tonight?", "So did I. Very much.", "We'll do better next time. Together.", 2, -1],
];

const yesW = ["yes", "yeah", "obviously", "sure", "definitely", "exactly", "yep", "totally", "affirmative", "absolutely"];
const noW = ["no", "never", "not at all", "nah", "negative", "not really", "nope", "absolutely not"];
const unsureW = ["don't know", "not sure", "maybe", "meh", "no idea", "depends", "we'll see"];
// Mots reconnus pour oui / non / peut-être (aussi utilisés par les chaînes de questions)
export const WORDS = { yes: yesW, no: noW, unsure: unsureW };
// Réponse « je ne sais pas » : réaction au hasard, sèche si elle boude
export const UNSURE = ["You don't know? Think it over, then.", "Maybe… Always maybe, with you.", "Evasive. As usual.", "Noted: undecided. Again."];

const Y = [...BASE, ...JEU, ...LORE, ...VIE, ...PLUS, ...BORD, ...HISTOIRE];
export const YESNO = Y.map(([ask, yes, no, my = 0, mn = 0]) => ({
  ask: { elegante: ask },
  yesno: true,
  answers: [
    { label: "Yes", say: yesW, mood: my, reply: { elegante: yes } },
    { label: "No", say: noW, mood: mn, reply: { elegante: no } },
    { label: "I don't know", say: unsureW, mood: 0, unsure: true, reply: { elegante: "" } },
  ],
}));
