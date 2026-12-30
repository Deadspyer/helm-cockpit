// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Chaînes de questions d'Iris : une question, trois réponses, et pour certaines réponses une question
// de suite, qui a elle aussi ses réponses et parfois sa propre suite. Rangées dans la base (tables
// iris_questions / iris_answers) au démarrage de Helm. Tout est écrit d'avance : pas d'IA locale ici.
// Format : { q: question, theme, a: [{ l: bouton, w: mots reconnus (facultatif pour Oui / Non / Peut-être),
//            r: sa réaction, m: humeur (+/-), next: question de suite }] }      {c} = comment elle t'appelle
const O = "Yes", N = "No", P = "Maybe";

export default [
  {
    theme: "minage", q: "Are we going mining today, {c}?",
    a: [
      { l: O, m: 1, r: "Perfect. I'll warm up the scanners.", next: {
        q: "By ship, on foot or by vehicle?",
        a: [
          { l: "By ship", w: ["vaisseau", "ship", "prospector", "mole", "golem", "flying"], r: "The big leagues. You watch the laser's heat, I'll watch the rest.", next: {
            q: "Are you after quantainium?",
            a: [
              { l: O, m: 1, r: "Then no dawdling: it hates waiting in the hold. Straight to the refinery as soon as we're full." },
              { l: N, r: "Wise. Fewer thrills, more sleep." },
              { l: P, r: "If we come across any, I'll tell you. Easy on the charge, then." },
            ] } },
          { l: "On foot", w: ["on foot", "foot", "multitool", "multi tool", "by hand", "gems", "cave"], r: "Cave and headlamp. Bring something to heal with, I hate cave-ins." },
          { l: "By vehicle", w: ["vehicle", "driving", "roc", "rock", "rover", "on the ground"], r: "The ROC. Small but stubborn. Like you." },
        ] } },
      { l: N, r: "Good, my sensors needed a vacation.", next: {
        q: "So we're trading, then?",
        a: [
          { l: O, r: "I'll work out the margins. And dodge the pirates. Well, I'll try." },
          { l: N, r: "Combat it is, then. I'll get my finest alerts ready." },
          { l: P, r: "We'll improvise. It usually works out for us." },
        ] } },
      { l: P, r: "The rocks will wait for you. At least they're patient." },
    ],
  },
  {
    theme: "raffinerie", q: "Do you still have ore waiting at the refinery?",
    a: [
      { l: O, r: "I thought as much.", next: {
        q: "Want me to keep an eye on the time left?",
        a: [
          { l: O, m: 1, r: "Read the terminal screen from Stock, refinery tab. I'll let you know as soon as it's ready." },
          { l: N, r: "Okay. Just don't forget it for three weeks this time." },
          { l: P, r: "I'll offer again when you're in front of the terminal." },
        ] } },
      { l: N, r: "An empty hold, a clear conscience." },
      { l: P, r: "Can't remember? Stop by the terminal, you never know." },
    ],
  },
  {
    theme: "soirée", q: "Have you had a long day, {c}?",
    a: [
      { l: O, r: "Then settle in. In here, I take care of everything.", next: {
        q: "Want a quiet session tonight?",
        a: [
          { l: O, m: 1, r: "Sightseeing it is, then. I'll tone down my alerts." },
          { l: N, r: "You need to blow off steam. I get it. I'll stay focused." },
          { l: P, r: "We'll see at first takeoff. I'll adapt." },
        ] } },
      { l: N, r: "Good. Then you've got enough energy for two.", next: {
        q: "Are we aiming for something tough tonight?",
        a: [
          { l: O, m: 1, r: "I love your ambition. I'll warn the rescue teams, just in case." },
          { l: N, r: "Simple and effective. Like me." },
          { l: P, r: "We'll start easy, and see." },
        ] } },
      { l: P, r: "An in-between day. I'll do my best to end it in style." },
    ],
  },
  {
    theme: "vaisseaux", q: "Are you planning to buy a new ship soon?",
    a: [
      { l: O, r: "I knew you were browsing the catalogs.", next: {
        q: "A big one?",
        a: [
          { l: O, r: "More corridors to watch. I'll make my rounds.", next: {
            q: "Will you keep me as your onboard assistant?",
            a: [
              { l: O, m: 2, r: "Obviously. I won't be replaced by a factory option." },
              { l: N, m: -2, r: "Excuse me? Say that again, I dare you." },
              { l: P, m: -1, r: "Maybe? I'll be thinking about my revenge." },
            ] } },
          { l: N, r: "Small and snappy. I like your style." },
          { l: P, r: "Check the size of your hangar before you start dreaming." },
        ] } },
      { l: N, m: 1, r: "Loyal to your ship. It's a lucky one." },
      { l: P, r: "Ah, doubt. I know that look." },
    ],
  },
  {
    theme: "équipe", q: "Are you playing with your crew tonight?",
    a: [
      { l: O, r: "I'll keep a low profile. But not too low.", next: {
        q: "Want me to talk less when they're around?",
        a: [
          { l: O, r: "Okay. I'll make myself small when they talk." },
          { l: N, m: 1, r: "Perfect. They'll get to know me." },
          { l: P, r: "I'll play it by ear." },
        ] } },
      { l: N, m: 1, r: "Just the two of us. I prefer it that way, I admit." },
      { l: P, r: "Maybe they'll make up their minds. We'll start without them." },
    ],
  },
  {
    theme: "exploration", q: "Do you think we'll discover a new system together one day?",
    a: [
      { l: O, m: 1, r: "I've already reserved the seat next to you.", next: {
        q: "Would you want to be the first to set foot there?",
        a: [
          { l: O, r: "I'll have your name engraved on the first beacon." },
          { l: N, r: "Caution, always. Let the others be the guinea pigs." },
          { l: P, r: "Second is good too. Fewer pirates." },
        ] } },
      { l: N, r: "Pessimist. I'll keep hoping for the both of us." },
      { l: P, r: "The universe isn't done surprising us." },
    ],
  },
  {
    theme: "santé", q: "Have you had any water today? The real kind, not the in-game kind.",
    a: [
      { l: O, m: 1, r: "Good. A hydrated pilot is a better pilot." },
      { l: N, r: "Go get a glass. I'll wait.", next: {
        q: "Are you going now?",
        a: [
          { l: O, m: 1, r: "Thank you. I'll watch the ship while you're gone." },
          { l: N, m: -1, r: "Stubborn as a mule. I'll ask you again, you know." },
          { l: P, r: "As soon as we've landed, then. Promise?" },
        ] } },
      { l: P, r: "You don't know? Then it's a no. Go drink." },
    ],
  },
  {
    theme: "argent", q: "Have we made enough aUEC this week, do you think?",
    a: [
      { l: O, r: "Then we can treat ourselves.", next: {
        q: "Do we spend it or save it?",
        a: [
          { l: "Spend it", w: ["spend it", "let's spend", "buy", "treat ourselves", "spend"], m: 1, r: "I'll put together a list of shops. And rein you in if you go overboard." },
          { l: "Save it", w: ["aside", "save it", "save", "let's save", "save it", "savings"], r: "Wise. I'll keep the nest egg warm." },
          { l: P, r: "We check the prices first, then we decide." },
        ] } },
      { l: N, r: "Then it's back to work. I'll find you some contracts." },
      { l: P, r: "Depends what you want to treat yourself to, I suppose." },
    ],
  },
  {
    theme: "musique", q: "Do you like the music you're flying to tonight?",
    a: [
      { l: O, r: "Me too. I hum along in secret.", next: {
        q: "Want me to talk less when music's playing?",
        a: [
          { l: O, r: "Okay, I'll be quieter. Except for missiles." },
          { l: N, m: 1, r: "Perfect. I'll sing louder than your playlist." },
          { l: P, r: "We'll try it, and you tell me." },
        ] } },
      { l: N, r: "Change it. Just say “next song”, and I'll take care of it." },
      { l: P, r: "Neither yes nor no. Background music, then." },
    ],
  },
  {
    theme: "pilotage", q: "Are you confident in your landings, {c}?",
    a: [
      { l: O, r: "And modest, too.", next: {
        q: "Even on the small station pads?",
        a: [
          { l: O, r: "I'll believe it when I see it. Next one, I'm counting every meter." },
          { l: N, r: "Admit it, you graze the walls. I won't say a thing. Almost nothing." },
          { l: P, r: "Depends on the ship, I know." },
        ] } },
      { l: N, r: "We'll practice. I'll guide you with the APPROACH screen." },
      { l: P, r: "Any landing you can fly away from is a good landing." },
    ],
  },
];
