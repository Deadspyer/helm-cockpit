// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris raconte sur un endroit, quand vous y arrivez ou pendant un long saut quantique vers lui (core/iris-reactions.js).
// Les faits viennent du Star Citizen Wiki (starcitizen.tools), les phrases sont écrites à la main. Un fait par ligne, dit de trois façons :
// [élégante, piquante, militaire]. Rien n'est affirmé sur le pilote, et rien n'y est accordé à son genre.
import { plat } from "../core/util.js";

const L = {
  // ------------------------------------------------------------------ Stanton
  "=stanton": [
    ["Four planets, four companies. In Stanton, even the sunsets have an owner.", "They discovered Stanton, kicked out the locals, and sold the four planets. Real estate, basically.", "Stanton: four planets, sold to four companies. The rules change from one orbit to the next."],
  ],
  crusader: [
    ["Crusader has no ground, only clouds that get thicker and thicker. And yet, way up there, you can breathe the air.", "A gas giant, with breathable air at altitude. As for the rest, no warranty.", "Crusader: air breathable at altitude only. No surface to land on."],
  ],
  orison: [
    ["Orison means prayer. When you see what's under the platforms, I understand.", "Orison means prayer. Which is what people do when they look down.", "Orison means prayer. The guardrails remain more reliable."],
    ["In the beginning, there were only Navy platforms here. The gardens came later. I prefer the gardens.", "At first, these were military platforms. Then someone planted trees and raised the prices.", "These platforms first served the Navy. The city came afterwards."],
    ["The Nine Tails attacked Orison, one summer. People here don't talk about it much. They just look at the sky a little longer.", "The Nine Tails tried to take this city. They left faster than the shuttle.", "Orison was attacked by the Nine Tails in 2952. Keep your eyes open."],
  ],
  seraphim: [
    ["Before Seraphim, there was Port Olisar, right here. The loveliest of stations, {c}. Pads everywhere, and every pilot around took their first steps there.", "This used to be Port Olisar. Everyone woke up there, everyone parked badly there. Seraphim is bigger. It just has less charm, that's all.", "This station replaces Port Olisar, closed for lack of room for freight. Many pilots started out there."],
    ["Seraphim was the name of a small shuttle company. It grew up nicely: today, it's called Crusader Industries.", "Crusader started out with shuttles, under the name Seraphim. Just goes to show, even giants began by driving a cab.", "Seraphim was the first name of Crusader Industries, back when it only ran shuttles."],
  ],
  cellin: [
    ["Cellin is named after a child in an old tale. With Daymar and Yela, she crosses the solar system to bring their grandmother a gift. She was the youngest.", "Cellin is the baby of an old tale. Three kids heading off alone into space to see their grandmother. Nobody called security.", "Cellin, Daymar and Yela take their names from a tale: three children on their way to their grandmother. Cellin is the youngest."],
    ["More than a hundred volcanoes on Cellin, and all of them asleep. Let's keep our voices down, shall we?", "More than a hundred sleeping volcanoes down there. Land gently. It's not the ship I'm worried about.", "Cellin has more than a hundred volcanoes, all dormant. No awakening scheduled."],
  ],
  daymar: [
    ["There's a race on Daymar: five hundred kilometers of sand and rocks. You and I can take our time and look around.", "The Daymar rally is five hundred kilometers of rattling a vehicle that never asked for any of it.", "Daymar hosts a rally of five hundred and ten kilometers. Losses are mostly material."],
    ["A Navy Javelin sleeps somewhere on Daymar. The Flyssa. Sixty-five people never left it. I think of it when we pass by.", "There's been a Javelin stuck in the sand of Daymar for almost a century. The Flyssa. The dune won.", "The wreck of the Javelin Flyssa lies on Daymar. Sixty-five dead. A moment of silence."],
  ],
  yela: [
    ["Yela is the eldest in the tale, the one who sets off with Cellin and Daymar. And she's the one who wears the belt.", "Ice below, rocks all around. Yela doesn't like visitors.", "Yela: frozen surface, asteroid belt. Pirates appreciate both."],
    ["Somewhere around Yela, noodle vending machines stand in a circle, like old stones. Nobody ever told me why.", "Noodle machines planted in a ring, out by Yela. A cult, or a very organized delivery service.", "A circle of vending machines is reported near Yela. Purpose unknown."],
  ],
  grimhex: [
    ["GrimHEX is an old acronym: Green Imperial Housing Exchange. Homes carved into an asteroid. What's left is mostly the asteroid.", "GrimHEX stood for Green Imperial Housing Exchange. Green, imperial, housing: three lies in one acronym.", "GrimHEX: former housing carved into an asteroid, officially closed in 2938. Officially."],
    ["The Nine Tails are at home here, {c}. We smile, we pay, and we leave.", "This is the Nine Tails' house. Keep one hand on your wallet. The other one too.", "GrimHEX is the headquarters of the Nine Tails. Turn your back on no one."],
  ],
  kareah: [
    ["Kareah used to watch over this whole area. And then nobody came to watch over Kareah.", "A badly guarded security post. Kareah is what some people call order.", "Kareah: security post, poorly guarded since 2945. Beware of the occupants."],
  ],
  hurston: [
    ["Hurston was alive, once. Then they dug, and dug some more. I wish I'd seen it before.", "There was life on Hurston, before the mining. Now there's revenue.", "Hurston's native life did not survive the mining. Keep your filters on."],
  ],
  lorville: [
    ["Lorville didn't even have a name. It was an acronym on the workers' papers, and they made a city out of it.", "Lorville began as an acronym: Local Occupational Residency. Even the city's name is a form.", "The name Lorville comes from an administrative acronym: Local Occupational Residency."],
    ["That wall around Lorville is immense. I always wonder whether it keeps people out, or in.", "A giant wall around the city. For the view, no doubt.", "Lorville is surrounded by a wall. Use the gates."],
  ],
  "everus harbor": [
    ["Everus Harbor is the door to Lorville. The whole city's boxes pass through here.", "Everus is Lorville's loading dock. The view is better than from below. That wasn't hard.", "Everus Harbor: Lorville's freight port. Heavy traffic."],
  ],
  arial: [
    ["Arial is named after a Hurston boss. With him, you signed a contract for almost a lifetime. Me, I'm staying off contract.", "Arial, third boss of Hurston, the man of the almost-for-life contract. They gave him a moon. He'd have preferred workers.", "Arial: third head of Hurston. Known for his never-ending employment contracts."],
  ],
  aberdeen: [
    ["There used to be grass and trees on Aberdeen. Today, there's a prison. I'd rather not linger.", "Before, trees. Now, Klescher prison. Stay out of trouble, I don't do visiting hours.", "Aberdeen houses Klescher prison. Watch your CrimeStat."],
  ],
  magda: [
    ["Magda is the boss who bought Hurston. A whole planet. And I need ten minutes to choose a color.", "Magda Hurston bought the planet. They gave her the moon. You have to admit it adds up.", "Magda: head of Hurston at the time the planet was purchased."],
  ],
  ita: [
    ["Ita was a Hurston. She fell during the first war against the Tevarin. They left her a moon, and the silence.", "Ita Hurston, killed in the first war against the Tevarin. The only one in the family I won't speak ill of.", "Ita Hurston, fallen during the First Tevarin War. Respect."],
  ],
  arccorp: [
    ["They covered the whole planet in city, in about eighty years. There isn't a patch of grass left. I looked.", "Eighty years to cover an entire planet. And there's still construction going on.", "ArcCorp: planet entirely built over, in about eighty years."],
    ["They say ArcCorp shows tourists a fake factory, a hologram. The real one must be less pretty.", "The factory they let you visit on ArcCorp is a hologram. That one, at least, never breaks down.", "The factory shown to ArcCorp visitors is a hologram. Information of no tactical value."],
  ],
  area18: [
    ["The IO-North tower has one hundred and seventy-two levels. With the elevators around here, I'd stop at the second.", "One hundred and seventy-two levels, the IO-North tower. And every other elevator has it in for you.", "IO-North: one hundred and seventy-two levels. Good visual reference on approach."],
  ],
  baijini: [
    ["Baijini Point sends boxes down to the city, day and night. A planet without a single field eats a lot.", "Baijini is ArcCorp's pantry. Without it, a whole planet would be nibbling concrete.", "Baijini Point: ArcCorp's freight port. Give way to cargo ships."],
  ],
  lyria: [
    ["On Lyria, the volcanoes spit ice. I like the idea: losing your temper, but coldly.", "Volcanoes that spit ice. Lyria sulks exactly like I do.", "Lyria: cryovolcanoes and geysers. Check the ground before you land."],
  ],
  wala: [
    ["Wala is so light that the tides have stretched it. Take a good look, it's not quite round.", "Wala isn't round, ArcCorp has been pulling on it forever. Don't bring it up.", "Wala: light moon, stretched by the tides."],
  ],
  microtech: [
    ["microTech is frozen because of a terraforming error. Someone got it wrong, and we got all this snow.", "One terraforming error, and there you have it, a frozen planet. They put servers on it, and said it was on purpose.", "microTech: climate resulting from a failed terraforming. Extreme cold gear required."],
  ],
  "new babbage": [
    ["New Babbage lives under a double dome. Snow on the outside, beautiful coats on the inside.", "A city under a double dome, for people who like snow from a distance.", "New Babbage: city under a double dome. Stable indoor temperature."],
  ],
  tressler: [
    ["Port Tressler is named after Aleena Tressler, who guided the founder of microTech. I like people who thank their teacher.", "Aleena Tressler trained the founder of microTech. He gave her a station. I'm still waiting for mine.", "Port Tressler: named after Aleena Tressler, mentor to the founder of microTech."],
  ],
  calliope: [
    ["Calliope, the muse of eloquence. And her moon is nothing but silence. I find that very fitting.", "Calliope, muse of eloquence. And yet, she never says a word. An example to us both.", "Calliope: muse of eloquence. Clear radio messages, accordingly."],
  ],
  clio: [
    ["Clio is the muse of history. So we might as well leave a fine mark on it, {c}.", "Clio, muse of history. She writes everything down. Try not to crash in front of her.", "Clio: muse of history. Exemplary conduct expected."],
  ],
  euterpe: [
    ["Euterpe, the muse of music. I'd gladly put on something soft, while we pass.", "Euterpe, muse of music. Don't sing. She's suffered enough already.", "Euterpe: muse of music. Radio silence appreciated."],
  ],
  "pyro gateway": [
    ["Hurston took hold of this gateway, and keeps a statue of Archibald Hurston here. In case anyone forgets who owns the way through.", "A statue of Archibald Hurston in front of the door to Pyro. As if Pyro weren't scary enough.", "Pyro Gateway has been held by Hurston since 2955. Expect inspections."],
  ],
  // ------------------------------------------------------------------ Pyro
  "=pyro": [
    ["Pyro owes its name to the company that exploited it. It took what it could, it went bankrupt, and it left.", "Pyrotechnic Amalgamated gave Pyro its name, then went bankrupt. Nobody's done the cleaning since, and it shows.", "Pyro: system abandoned by its operator in 2563. No authority on site."],
    ["Pyro's star has a temper. When it rumbles, you take cover. Same goes for me.", "A star that explodes with rage without warning. Finally, someone as hot-blooded as me.", "Pyro: flare star. Watch the temperature and keep a shelter within reach."],
  ],
  "stanton gateway": [
    ["Stanton Gateway floats in the nebula, in the middle of the debris. For a front door, it's an odd sort of welcome.", "Debris everywhere. For a front door, I've seen better kept.", "Stanton Gateway: debris in the area. Reduce your speed."],
  ],
  "=pyro i": [
    ["Pyro I is being swallowed by its star, ever so slowly. You have to look at it while it's still there.", "Pyro I is being eaten by its star. Slowly. A bit like our fuel.", "Pyro I: rock slowly destroyed by its star. Brief stay recommended."],
  ],
  monox: [
    ["Monox owes its name to carbon monoxide. People came there to seek their fortune. Five years later, it was over.", "Monox, as in carbon monoxide. Whoever named it wasn't aiming for tourists.", "Monox: carbon monoxide. Helmet mandatory. Valakkar worms reported."],
  ],
  bloom: [
    ["Miners stayed on Bloom because they couldn't afford to go home. Over time, they came to call it home.", "Bloom is populated by miners who couldn't pay for the trip back. Always remember to refuel.", "Bloom: population descended from miners left with no way home. Do not show your credits."],
  ],
  "=pyro iv": [
    ["Pyro IV used to be a planet. A collision threw it into the arms of Pyro V, and one day it may end up as rings. It's almost romantic.", "Pyro IV was a planet, now it's a moon. One accident, one bad orbit, and there you go.", "Pyro IV: planet captured by Pyro V after a collision. Orbit doomed in the long run."],
  ],
  "=pyro v": [
    ["The moons of Pyro V are all named after fire, each in a different language. Someone took the time to do it right.", "One language per moon, and always the same word: fire. We got it the first time.", "Pyro V: moons all named after fire."],
  ],
  ignis: [["Ignis is fire, in Latin. A word older than any ship.", "Ignis: fire, in Latin. There, that's our homework done.", "Ignis: fire, in Latin."]],
  vatra: [["Vatra, in Romanian, is the fire of the hearth. The one you sit around.", "Vatra is the hearth, in Romanian. Don't expect an armchair.", "Vatra: the hearth, in Romanian. No comfort to be expected."]],
  adir: [["On Adir, there's a trail of obsidian seven hundred kilometers long. As if someone had spilled the night.", "Seven hundred kilometers of obsidian, on Adir. The worst tiling in the system to land on.", "Adir: seven-hundred-kilometer trail of obsidian. Sharp surface."]],
  fairo: [["Fairo's ocean is blood red. It's gorgeous, and I wouldn't dip a finger in it. If I had any.", "A blood-red ocean, on Fairo. We don't swim, and we don't ask why.", "Fairo: red ocean at the equator. Swimming not advised."]],
  fuego: [["The Headhunters were already hiding on Fuego, more than three centuries ago. Good hiding places get handed down.", "Fuego, an old Headhunters hideout. Three centuries of experience. Our pockets don't stand a chance.", "Fuego: former Headhunters hideout. They know the terrain better than you do."]],
  vuur: [["Vuur is fire, in Dutch. Say it out loud, it warms you up.", "Vuur. Fire, in Dutch. It's pronounced like a stalling engine.", "Vuur: fire, in Dutch."]],
  terminus: [
    ["Terminus is the farthest one. After it, there's nothing but the dark. I like that we're going there together.", "Terminus. As the name suggests, everybody off.", "Terminus: last planet in the system. Plan the fuel for the trip back."],
  ],
  "ruin station": [
    ["Before it was called Ruin, it was MacEwan Station. The squatters are the ones who renamed it. At least they're honest.", "It was called MacEwan. The squatters chose Ruin. The only station that doesn't lie in its brochure.", "Ruin Station: formerly MacEwan, taken by XenoThreat in 2947. Hostile zone."],
  ],
  checkmate: [
    ["Checkmate only had a serial number, before. Letters and numbers. They found it a name for the end of a game.", "Checkmate, as in game over. Reassuring, for a place where people sleep.", "Checkmate: former Pyrotechnic Amalgamated station. A racetrack, the Fool's Run, starts from here."],
  ],
  orbituary: [
    ["Orbituary used to refuel the miners, once. Today, it's the Rough and Ready who run the pump.", "Orbituary. An orbit and an obituary in the same word. Nobody can say they weren't warned.", "Orbituary: refueling run by the Rough and Ready. Negotiate politely."],
  ],
  // ------------------------------------------------------------------ Nyx
  "=nyx": [
    ["Nyx, in the very old stories, is the night. Look outside. They couldn't have chosen better.", "Nyx, goddess of the night. Turn on the headlights.", "Nyx: the night, in mythology. Reduced visibility, keep your lights on."],
  ],
  levski: [
    ["Levski was an abandoned mine. People fleeing the Messers settled there, and they've never asked anyone's permission since.", "An empty mine, opponents of the Messers, and three centuries later, still nobody who'll obey. I rather like them.", "Levski: former mine, occupied in 2655 by opponents of the Messers. The Empire is not loved there."],
    ["I still have old maps where Delamar orbits in Stanton. I was told not to ask questions.", "You used to get to Levski without leaving Stanton. Then Delamar left. Nobody moves a whole world without a reason.", "Old maps place Delamar in Stanton. They are wrong. Officially."],
  ],
  "=nyx i": [
    ["This planet was emptied, then abandoned. And Genesis came back to give it life again. I love second chances.", "Nyx I was emptied, abandoned, and now it's being repaired. Always in that order.", "Nyx I: abandoned around 2630, terraforming resumed by Genesis in 2954."],
  ],
  "people s service": [
    ["This station is run by the People's Alliance. No big boss behind the counter. Makes a change from Stanton.", "A gas station of the people. The people still take your money.", "Station run by the People's Alliance. Remain courteous."],
  ],
};
const AUTRES = { "grim hex": "grimhex", "area 18": "area18", delamar: "levski", "baijini point": "baijini", "port tressler": "tressler" };
const TONS = { elegante: 0, piquante: 1, militaire: 2 };

// « =nom » : le nom exact, système ou planète numérotée. Les plus longs d'abord : « Pyro Gateway » n'est pas « Pyro »
const CLES = [...Object.keys(L).map((k) => [k.replace(/^=/, ""), k[0] === "=", k]), ...Object.entries(AUTRES).map(([k, c]) => [k, false, c])].sort((a, b) => b[0].length - a[0].length);
const cleDe = (nom) => { const n = plat(nom).replace(/ system$/, ""); const c = CLES.find(([k, exact]) => (exact ? n === k : ` ${n} `.includes(` ${k} `))); return c ? c[2] : ""; };

// Ce qu'elle peut dire d'un endroit, dans ce caractère : [phrases du plus précis, puis de l'astre, puis du système]
export const pour = (lieux, ton) => [...new Set([...lieux].reverse().map(cleDe).filter(Boolean))].map((k) => L[k].map((x) => x[TONS[ton] ?? 0]));
// Toutes, pour ce caractère : sa voix les prépare d'avance
export const toutes = (ton) => Object.values(L).flatMap((l) => l.map((x) => x[TONS[ton] ?? 0]));
export const LIEUX = Object.keys(L);
