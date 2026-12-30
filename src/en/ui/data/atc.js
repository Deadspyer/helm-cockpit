// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Tours de contrôle : le ton dépend du système où tu te trouves (lu dans la télémétrie : premier niveau
// de ta position). Ambiance seulement : la station simulée ne décide rien et n'envoie rien au jeu ;
// la vraie demande est déjà partie au jeu par ta touche ou ta phrase.
//   uee    : systèmes sous protection de l'UEE (Stanton…) : administratif, réglementaire, militaire
//   pirate : Pyro, sans loi : brut, moqueur ou « on ne pose pas de questions »
//   libre  : Nyx, indépendant et industriel : minage, cargos, entraide
// Jetons : {cs} indicatif, {st} station, {ag} prénom de l'agent, {e} accord (« e » si l'agent est une femme).
// Pas de numéro de hangar inventé : le jeu donne le sien.

export const SYSTEM_KIND = [
  [/pyro/i, "pirate"],
  [/nyx/i, "libre"],
  [/stanton|\bsol\b|terra|magnus|croshaw|ellis|nul\b|kellog|oso/i, "uee"],
];
export const KIND_LABEL = { uee: "UEE-protected system", pirate: "lawless system", libre: "independent system" };

// Styles possibles par type de système (chaque station garde toujours le même)
export const STYLES = { uee: ["admin", "pro", "sec", "admin", "pro"], pirate: ["brut", "moqueur", "affaires"], libre: ["industriel", "communautaire", "industriel"] };
// Grandes villes de l'UEE : plutôt accueillantes
export const CITY_STYLES = ["accueil", "pro"];

export const TOWER = {
  // ---------------------------------------------------------------- UEE
  admin: {
    land: [
      "{cs}, {st} Control. Identification verified. Cleared to land, proceed to the assigned hangar. Speed is restricted in the approach zone, any violation will be logged.",
      "{st} Control to {cs}. Request logged and approved. Follow the beacons. Weapons cold within the station perimeter.",
      "{cs}, clearance granted in accordance with station regulations. Hangar assigned. Any dangerous maneuver will be reported.",
      "Roger, {cs}. Transponder in order. Cleared to land. Keep to the approach corridor, thank you.",
      "{cs}, this is control. Your request is compliant. Approach through the marked corridor, reduced speed, weapons disabled.",
    ],
    off: [
      "{cs}, {st} Control. Cleared for takeoff. Use the exit corridor, weapons cold to the edge of the protected zone.",
      "Departure approved, {cs}. Flight plan filed. Observe speed limits on the way out.",
      "{cs}, departure clearance granted. Vacate the hangar without delay. {st} Control, out.",
      "Cleared for takeoff, {cs}. Zone security is provided by the UEE. Safe flight.",
    ],
  },
  pro: {
    land: [
      "Copy that, {cs}. Landing request accepted. Please proceed to your assigned hangar.",
      "{cs}, this is {st} Control. Clearance granted, follow the beacons to your hangar.",
      "Roger {cs}. You are cleared to land. Reduce speed in the approach zone.",
    ],
    off: [
      "{cs}, this is {st} Control. Cleared for takeoff. Have a good flight.",
      "Roger {cs}. Doors open, you are cleared for takeoff. Watch for traffic on the way out.",
      "{cs}, {st} Control. Clearance granted, leave the area through the exit corridor.",
    ],
  },
  sec: {
    land: ["{cs}. Hangar assigned. Out.", "Roger. Cleared. Follow the beacons.", "{cs}, cleared to land. Don't dawdle."],
    off: ["{cs}, cleared. Move out.", "Roger. Cleared for takeoff.", "{cs}. Exit clear. Out."],
  },
  accueil: {
    land: [
      "Hello {cs}, and welcome to {st}! {ag} here, at control. Your request is approved: a hangar is waiting for you, simply follow the beacons. Delighted to have you, enjoy your stopover.",
      "{cs}, this is {ag}, {st} Control. Welcome! Cleared to land, hangar assigned. Reduce speed in the approach zone, and have an excellent stay with us.",
    ],
    off: [
      "{cs}, this is {ag}, {st} Control. It was a pleasure having you. Cleared for takeoff, the exit corridor is clear. Come back and see us soon, and have a good flight!",
      "Roger {cs}. {ag} here. Doors open, you are cleared for takeoff. Mind the traffic on the way out, and see you soon at {st}!",
    ],
  },
  // ---------------------------------------------------------------- Pyro
  brut: {
    land: [
      "Yeah, I see you, {cs}. Land wherever there's room, and don't touch anything.",
      "{cs}? Never heard of you. Fine, take the free hangar. And no trouble on my pads.",
      "Copy. You land, you pay, you leave. We keep it simple here.",
      "Hangar's free, {cs}. You shoot inside the station, we throw you out ourselves. Got it?",
      "Yeah, yeah. Cleared. Put your guns away, around here we decide who shoots.",
    ],
    off: [
      "Get out of here, {cs}. And watch your back on the way out, plenty of people have an eye on full holds.",
      "Takeoff? Nobody's holding you back. Good luck out there.",
      "Go on, {cs}. And if you run into trouble, don't bring it back here.",
      "Door's open. Get going before someone takes an interest in your cargo.",
    ],
  },
  moqueur: {
    land: [
      "Well, well, a new face. Welcome to {st}, {cs}. Keep an eye on your cargo, there's no shortage of wandering hands here.",
      "{cs}, approach cleared, if you know how to fly. The wrecks by the runway were the ones who didn't.",
      "Ha! A ship in one piece. Land it quick, before anyone notices.",
      "Cleared, {cs}. Nice ship. It'd be a shame if something happened to it.",
    ],
    off: [
      "Already? We'd barely started appraising your ship. Safe flight, {cs}.",
      "Cleared for takeoff. Try to stay in one piece until the next jump.",
      "Fair winds, {cs}. We're already taking bets on you coming back, or not.",
    ],
  },
  affaires: {
    land: [
      "{cs}, this is {ag}, at {st}. The hangar's yours for as long as you need. We don't ask questions here, and we expect the same from you.",
      "Welcome to {st}, {cs}. Hangar open. Business is settled at the counter, not on the pads.",
      "{cs}, it's {ag}. We've been expecting you… well, we expect everyone, as long as they pay. Come on in.",
    ],
    off: [
      "{cs}, it's {ag}. Good business to you, and forget what you saw here.",
      "Cleared for takeoff, {cs}. Come back whenever you like, with the means to pay.",
      "The door's open, {cs}. Keep it quiet on the way out, it's better for everyone.",
    ],
  },
  // ---------------------------------------------------------------- Nyx
  industriel: {
    land: [
      "{cs}, this is {st} Control. Free pad at the back, watch for ore haulers maneuvering.",
      "Copy, {cs}. We've got haulers coming and going: take the assigned hangar and don't cut the line.",
      "{cs}, cleared. If you're here to sell ore, we're running flat out right now, expect a wait.",
      "Roger that. Set down at the assigned hangar. Mind the tugs on approach.",
      "{cs}, {st} Control. Cleared to land. Let the loaded mining ships through, they have priority.",
    ],
    off: [
      "{cs}, cleared to depart. Good prospecting, and bring us back some fine rock.",
      "Cleared for takeoff. Watch out for debris on the way out, this place is crawling with rocks.",
      "Free to go, {cs}. May your lasers stay cool and your holds stay full.",
      "{cs}, cleared. The exit corridor's clear between two haulers, make the most of it.",
    ],
  },
  communautaire: {
    land: [
      "{cs}, this is {ag}. Welcome among free people. No UEE patrols around here, so we're counting on you to behave.",
      "Roger, {cs}. Hangar open. We help each other out here: if you need something, ask.",
      "{cs}, cleared. Nobody will ask for your papers, but everybody will remember you.",
    ],
    off: [
      "{cs}, cleared to depart. Take care of yourself, space does nobody any favors around here.",
      "Safe flight, {cs}. The doors of {st} are always open to you.",
      "{cs}, it's {ag}. Off you go, and come back and tell us about it.",
    ],
  },
};

// Réponses courtes, sans nom ni indicatif, enregistrées d'avance dans chaque voix : dites quand la vraie n'est pas prête à temps
export const SECOURS = {
  uee: { land: "Cleared to land. Follow the beacons.", off: "Cleared for takeoff. Have a good flight." },
  pirate: { land: "All right, set it down. And no funny business.", off: "All right, get going." },
  libre: { land: "You're good to land, we're expecting you.", off: "You're good to depart. Safe travels." },
};

// Ta demande, dite par Iris, selon le système
export const REQUEST = {
  uee: {
    land: ["{st}, this is {ship}, callsign {cs}. Requesting clearance to land.", "{st} Control, {cs} on approach. Requesting a hangar to land.", "{st}, this is {cs}. Requesting landing, please."],
    off: ["{st}, this is {cs}, ready for departure. Requesting clearance for takeoff.", "{st}, {cs}. Engines hot, requesting takeoff."],
  },
  pirate: {
    land: ["{st}, this is {cs}. We're looking for a place to land, no trouble.", "{st}, {cs}. Requesting to land. We come in peace, and with the means to pay.", "{st} Control, this is {cs}. A free pad for us?"],
    off: ["{st}, this is {cs}. We're leaving, without making waves.", "{st}, {cs}. Requesting departure. Thanks for… the welcome."],
  },
  libre: {
    land: ["{st} Control, {cs} on approach. Requesting landing.", "{st}, this is {cs}. We'd like to set down, if a pad is free.", "{st}, {cs}. Coming in, with a hold to fill."],
    off: ["{st}, this is {cs}. Ready to depart, heading back to the rocks.", "{st}, {cs}. Requesting takeoff."],
  },
};

// Ce qu'Iris en pense ensuite, selon le système et son caractère ({c} = comment elle t'appelle)
export const AFTER = {
  uee: {
    elegante: { land: ["Hangar assigned. I'll guide you, captain.", "They're rather pleasant today.", "Everything's in order. I like things squared away."], off: ["Off we go, captain.", "The sky is ours."] },
    piquante: { land: ["Try not to scratch the paint, this time.", "A whole hangar just for you. Don't miss it.", "Such bureaucratic enthusiasm. It gives me chills."], off: ["Come on, let's go before they change their minds.", "Try not to clip the door on the way out."] },
    militaire: { land: ["Clearance received. Final approach when you're ready."], off: ["Departure cleared. Execute."] },
  },
  pirate: {
    elegante: { land: ["Keep a hand near the shields, {c}. You never know around here.", "Charming welcome. I'm locking the doors as soon as we're down."], off: ["Let's leave this place, {c}. I'm watching our backs.", "I breathe easier the farther we get from here."] },
    piquante: { land: ["They look as friendly as their prices.", "Land, and don't leave anything lying around in the hold."], off: ["Finally. I thought they were going to strip the ship.", "Nobody following us? I'm checking anyway."] },
    militaire: { land: ["Unsecured zone. Maximum vigilance."], off: ["Leaving hostile zone. Radar active."] },
  },
  libre: {
    elegante: { land: ["Simple, hard-working people. I like that.", "It's nice here. Smells like honest work."], off: ["Good prospecting to us, {c}.", "Let's go fill that hold."] },
    piquante: { land: ["It smells of ore and cold coffee. I love it.", "Nobody looks at your outfit here. Lucky for you."], off: ["Come on, let's show them what a real load looks like.", "The rocks had better watch out."] },
    militaire: { land: ["Independent station. No UEE authority on site."], off: ["Departing. Heading for the extraction zones."] },
  },
};
