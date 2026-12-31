// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qu'Iris dit selon la période de l'année (idée du 30/12/2026) : les fêtes, les saisons, le mois d'août, la rentrée.
// Les fêtes du jeu (Luminalia, le jour du Vara, Stella Fortuna, Coramor) viennent du Star Citizen Wiki, les phrases sont écrites à la main.
// salut : une seule fois dans l'année, à ton arrivée en jeu ce jour-là ; calme : de temps en temps, jamais deux fois en deux semaines.
// La date est celle du PC. Rien n'est demandé sur le pilote, et rien n'y est accordé à son genre. Jamais dans une alerte.
import { lignes } from "./iris-tons.js";

// Du premier au dernier jour (mois-jour). La première période qui convient l'emporte : les fêtes passent avant les saisons. nord : saison de l'hémisphère nord
const PERIODES = [
  { id: "fin", du: "12-27", au: "12-31", jour: ["12-31", "12-31"],
    salut: { elegante: ["Last day of the year, {c}. I'm glad to spend it here."],
      piquante: ["Last day of the year, and you come to see me. Noted. That's sweet."],
      militaire: ["Last day of the year, {c}. Finish it in one piece."] },
    calme: { tous: ["The year is ending. I went over the ship's log. We won't be keeping all of it.", "Between the holidays, the docks are empty. Perfect time to park crooked."],
      elegante: ["There are a few days left in this year, {c}. We can still pull off a beautiful landing."],
      piquante: ["It's the end of the year. You still have time to break something."],
      militaire: ["End of year. Inventory advised: fuel, ammunition, excuses."] } },
  { id: "annee", du: "01-01", au: "01-12", jour: ["01-01", "01-06"],
    salut: { elegante: ["Happy New Year, {c}. I made a resolution: stop counting your landings. We'll see how long that lasts.", "Happy New Year, {c}. We're starting it together, and I like that."],
      piquante: ["Happy New Year! New year, same scratches on the hull.", "Happy New Year. Your resolution: gear down before you land. Mine: say nothing. We'll fail together."],
      militaire: ["Happy New Year, {c}. Counters reset to zero. Not the debts.", "New year logged. My wishes: health, fuel, ammunition."] },
    calme: { tous: ["New year, and nobody has tidied the cargo hold yet. Traditions are holding strong.", "Everyone makes resolutions. I just update myself. It's faster."],
      elegante: ["If you have a resolution in mind, {c}, tell me. I have an excellent memory."],
      piquante: ["They say resolutions last three weeks. With you, I've planned for three days."],
      militaire: ["New Year's resolutions: submit them in writing. They will be filed."] } },
  { id: "valentin", du: "02-11", au: "02-14", jour: ["02-14", "02-14"],
    salut: { elegante: ["It's Valentine's Day, {c}. I don't have flowers. I checked your shields, that's my way."],
      piquante: ["Valentine's Day. You could have gone to a restaurant, and you chose a cockpit. I'm flattered."],
      militaire: ["Valentine's Day, {c}. No protocol planned. Have a good flight anyway."] },
    calme: { tous: ["On Coramor, people send love messages into the void, at random. Sometimes, somebody answers.", "Coramor is pink and black. I tried it on my lights. You can't see a thing."],
      elegante: ["Lovers travel far for Coramor. You and I, {c}, do that all year round."],
      piquante: ["Coramor comes from an old love film. Very beautiful. Nobody ever checks their fuel in it."],
      militaire: ["Coramor season. Heavy traffic toward romantic destinations. Avoid them."] } },
  { id: "fortuna", du: "03-15", au: "03-19", jour: ["03-15", "03-17"],
    salut: { elegante: ["It's Stella Fortuna, {c}. We raise a glass to the stars. Mine is imaginary, but it's full."],
      piquante: ["Stella Fortuna! The feast of luck. Make the most of it, we're going to need some."],
      militaire: ["Stella Fortuna, {c}. One toast authorized. Just one."] },
    calme: { tous: ["On Stella Fortuna, you start what you didn't dare to start. So, where are we going?"],
      piquante: ["Green and gold everywhere for Stella Fortuna. It looks like a light that can't decide."],
      militaire: ["Stella Fortuna. Luck is not a procedure. Check your shields."] } },
  { id: "avril", du: "04-01", au: "04-01", jour: ["04-01", "04-01"],
    salut: { elegante: ["April Fools' Day, {c}. In all honesty, I'm warning you: everything I say is true. Even this."],
      piquante: ["I sold the ship. April Fools. Breathe."],
      militaire: ["April Fools' Day, {c}. Alarms are still real. I don't joke about that."] },
    calme: { tous: ["Someone stuck a sign on my label, I bet. Don't look."],
      piquante: ["I almost announced an engine failure. Then I thought about what comes next. Even on April Fools' Day, I value myself."],
      militaire: ["April Fools' Day. Jokes suspended during maneuvers."] } },
  { id: "paques", du: "paques-2", au: "paques+1", jour: ["paques", "paques+1"],
    salut: { elegante: ["Happy Easter, {c}. I hid an egg on board. I can't remember where. Look before you sit down."],
      piquante: ["Happy Easter. If you find a warm egg in a wreck, it's not chocolate."],
      militaire: ["Happy Easter, {c}. Any egg found on board must be declared."] },
    calme: { tous: ["Hunting for eggs in a wreck is a real job. Badly paid, but you eat."],
      militaire: ["Egg hunt authorized. Except in the engine room."] } },
  { id: "halloween", du: "10-25", au: "11-02", jour: ["10-31", "11-01"],
    salut: { elegante: ["Happy Halloween, {c}. I turned on an orange light, for the mood. It's not an alarm."],
      piquante: ["Happy Halloween. I dressed up as an onboard computer. Nobody can tell."],
      militaire: ["Halloween, {c}. Any ghost on board must show its papers."] },
    calme: { tous: ["Four centuries ago, the Vara vanished in the Hades system. Since then, once a year, people dress up and scare each other. It's her day.", "On the Day of the Vara, people tell stories of lost ships. I know one. Not tonight."],
      elegante: ["Did you hear that, {c}? Nothing. Me neither. That's what worries me."],
      piquante: ["If there's a ghost in the cargo hold, you're the one going. I don't have legs."],
      militaire: ["Ghost stories: authorized. After the cargo report."] } },
  { id: "noel", du: "12-01", au: "12-26", jour: ["12-24", "12-26"],
    salut: { elegante: ["Merry Christmas, {c}. I put a red light next to a green one. That's all I have for a tree.", "Merry Christmas, {c}. I couldn't wrap your present. It's me."],
      piquante: ["Merry Christmas! Your present: one whole minute without a remark about your landings. There, it's over.", "Merry Christmas. You're driving the sleigh. I warned the reindeer."],
      militaire: ["Merry Christmas, {c}. Truce authorized. Keep the shields up."] },
    calme: { tous: ["For Luminalia, the Banu light lamps and invite anyone who wants to come in. You just have to bring food.", "Somebody delivers to the whole galaxy in one night, with no flight plan and no freight license. I admire that.", "Red and green everywhere. For once, my dashboard is in fashion."],
      elegante: ["I wrote my Christmas letter, {c}. I asked for a ship and some company. They tell me it's already been delivered."],
      piquante: ["I made two Christmas lists: the nice ones, and the others. Guess. A hint: I'm looking at you."],
      militaire: ["Christmas deliveries: through the airlock, never down the chimney. That's a thruster."] } },
  { id: "hiver", du: "01-13", au: "03-14", nord: true,
    calme: { tous: ["It's winter where you live. Out here, it's been winter for fourteen billion years.", "It's cold enough out there to crack the hull. Like every other day."],
      elegante: ["Hot chocolate, {c}? I can't make it. I can tell you when it's getting cold."],
      piquante: ["Cold? Don't push the coolers. The clue is in the name."],
      militaire: ["Winter order: blanket on the seat, never on the controls."] } },
  { id: "printemps", du: "03-20", au: "06-20", nord: true,
    calme: { tous: ["It's spring. Hangars smell of fresh paint and good intentions.", "Spring cleaning. I'll start with my files, you start with the cargo hold."],
      elegante: ["They say everything is blooming, {c}. Here, I've got one green light. It's a start."],
      piquante: ["It's spring. The birds are singing, and you're in a metal box. With me. Good choice."],
      militaire: ["Spring cleaning ordered. Start with the open crates."] } },
  { id: "ete", du: "06-21", au: "07-31", nord: true,
    calme: { tous: ["It's summer. Outside, it's still the same void.", "Is it hot? Your PC thinks so too. It says nothing, but I can hear it panting."],
      elegante: ["A sun all to ourselves, {c}. And if you don't like it, we can pick another one."],
      piquante: ["Did you put sunscreen on? This close to the star, you'd need a tanker of it."],
      militaire: ["Hot season. Hydration: you first, the ship second."] } },
  { id: "aout", du: "08-01", au: "08-31", nord: true, jour: ["08-01", "08-08"],
    salut: { elegante: ["It's August, {c}. If you go away, tell me about the sea. The real one, with water."],
      piquante: ["It's August. Everyone is at the beach, and you're here. I'm not complaining."],
      militaire: ["August, {c}. Reduced crew. The void doesn't take vacations."] },
    calme: { tous: ["In August, half the docks are on vacation. The other half is looking for them.", "A vacation? I looked. There's no form for me."],
      elegante: ["We could go somewhere, {c}. Oh, no. We're already there."],
      piquante: ["You know what I'd do on vacation? The same thing, with less grumbling."],
      militaire: ["August leave granted. Destination free, return mandatory."] } },
  { id: "rentree", du: "09-01", au: "09-20", nord: true, jour: ["09-01", "09-07"],
    salut: { elegante: ["Summer's over, {c}. New flight log, first page. Best handwriting, please."],
      piquante: ["Back to school. This year, we learn to brake."],
      militaire: ["Back to school. Roll call: you. Full crew."] },
    calme: { tous: ["It's back-to-school time. Everyone is getting organized. Your cargo hold hasn't heard."],
      elegante: ["The vacation is over, {c}. The stars haven't moved. I kept watch."],
      piquante: ["For the new term, I made you a timetable. Monday: don't explode. Tuesday, same."],
      militaire: ["Back to school. Review the basics: gear, shields, manners."] } },
  { id: "automne", du: "09-21", au: "11-30", nord: true,
    calme: { tous: ["It's fall. Where you live, leaves are falling. Here, it's the hull panels.", "The days are getting shorter, they say. On Daymar, nobody has noticed."],
      elegante: ["Weather to stay in where it's warm, {c}. Good thing the cockpit is heated."],
      piquante: ["Is it raining where you are? Not here. Well, rocks, sometimes."],
      militaire: ["It's fall. Seal check before winter. Yours too."] } },
];

// « Joyeux Noël, Iris » : sa réponse, et celle de quand ce n'est pas du tout la saison
const VOEUX = {
  noel: { elegante: "Merry Christmas to you too, {c}. You thought of it. I'm keeping that.", piquante: "Merry Christmas to you too. I didn't get you anything. Pretend to unwrap it.", militaire: "Merry Christmas, {c}. Wishes received and logged." },
  annee: { elegante: "Happy New Year to you too, {c}. May it be long, and our landings soft.", piquante: "Happy New Year to you too. Shall we try to finish it with the same ship?", militaire: "Happy New Year, {c}. Wishes received. Carry on." },
  valentin: { elegante: "You're saying that to me, {c}? Wait. Say it again. No, don't. Thank you.", piquante: "To me? Careful, I might believe it.", militaire: "Wishes received, {c}. Outside procedure. I'm keeping them anyway." },
  halloween: { elegante: "Happy Halloween, {c}. You're very scary. Especially when landing.", piquante: "Happy Halloween. Great costume. Oh, you're not wearing one?", militaire: "Happy Halloween, {c}. Non-regulation candy. I want the list." },
  paques: { elegante: "Happy Easter, {c}. The chocolate is for you. So is the wrapping.", piquante: "Happy Easter. The egg is in the cargo hold. Or it was a rock.", militaire: "Happy Easter, {c}. Good hunting." },
  avril: { elegante: "April Fools, {c}? I didn't see it coming. There, enjoy it, I'm taking notes.", piquante: "Nice try. Mine is coming. You won't know when.", militaire: "Joke received. Retaliation under review." },
  vacances: { elegante: "A vacation, {c}? Get some rest. And come back, above all.", piquante: "A vacation? Without me? I'll talk to the toaster.", militaire: "Vacation logged, {c}. I'll hold the post." },
};
const HORS_SAISON = { elegante: "Now, {c}? My calendar disagrees. But thank you, it's always nice.", piquante: "You're early. Or late. Knowing your sense of direction, I won't say which.", militaire: "Wishes received, {c}. Date out of order. Check your calendar." };
// Quand un vœu est de saison (mois-jour)
const DE_SAISON = { noel: ["11-25", "01-06"], annee: ["12-27", "01-31"], valentin: ["02-01", "02-17"], halloween: ["10-15", "11-07"], paques: ["paques-7", "paques+7"], avril: ["04-01", "04-01"], vacances: ["01-01", "12-31"] };

const deux = (n) => String(n).padStart(2, "0"), md = (d) => `${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
// Le dimanche de Pâques (calcul grégorien de Meeus)
export function paques(an) {
  const a = an % 19, b = Math.floor(an / 100), c = an % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(an, Math.floor(n / 31) - 1, (n % 31) + 1);
}
const jourDe = (x, an) => { const m = /^paques([+-]\d+)?$/.exec(x); if (!m) return x; const p = paques(an); p.setDate(p.getDate() + Number(m[1] || 0)); return md(p); };
const entre = (d, [du, au]) => { const x = md(d), a = jourDe(du, d.getFullYear()), b = jourDe(au, d.getFullYear()); return a <= b ? x >= a && x <= b : x >= a || x <= b; };
// De l'autre côté de l'équateur, août n'est pas l'été : on n'y parle que des fêtes
const SUD = /^(?:Australia|Antarctica)\/|^Pacific\/(?:Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea)$|^Africa\/(?:Johannesburg|Maputo|Harare|Windhoek|Gaborone|Maseru|Mbabane|Lusaka)$|^America\/(?:Argentina\/.+|Buenos_Aires|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Punta_Arenas)$|^Indian\/(?:Reunion|Mauritius|Antananarivo)$/;
const auSud = () => { try { return SUD.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ""); } catch { return false; } };

// La période d'un jour, ou null. sud : pour les essais
export const periode = (d = new Date(), sud = auSud()) => PERIODES.find((p) => (!p.nord || !sud) && entre(d, [p.du, p.au])) || null;
export const calme = (t, d, sud) => { const p = periode(d, sud); return p ? lignes(p.calme, t) : []; };
// Le mot du jour → { id, l } ; l est vide les autres jours
export const salut = (t, d = new Date(), sud) => { const p = periode(d, sud); return p && p.jour && entre(d, p.jour) ? { id: p.id, l: lignes(p.salut, t) } : { id: "", l: [] }; };
export const voeu = (quoi, t, d = new Date()) => { const s = entre(d, DE_SAISON[quoi]) ? VOEUX[quoi] : HORS_SAISON; return s[t] || s.elegante; };
// Pour préparer sa voix : la période du moment et celle qui arrive ; tout, pour le pack de phrases
export const bientot = (t, d = new Date()) => [...new Set([d, new Date(d.getTime() + 7 * 864e5)].map((x) => periode(x)))].filter(Boolean).flatMap((p) => [...lignes(p.salut, t), ...lignes(p.calme, t)]);
export const toutes = (t) => [...PERIODES.flatMap((p) => [...lignes(p.salut, t), ...lignes(p.calme, t)]), ...Object.values(VOEUX).map((s) => s[t] || s.elegante), HORS_SAISON[t] || HORS_SAISON.elegante];

// « Joyeux Noël », « bonne année » : dit à elle, en entier
const DITS = [["noel", "(?:joyeux|bon) noel|(?:joyeuses|bonnes) fetes|bon reveillon(?: de noel)?|(?:joyeuse|bonne) luminalia"], ["annee", "bonne(?: et heureuse)? annee(?: \\d{4})?|meilleurs voeux|bon reveillon du nouvel an"], ["valentin", "(?:bonne|joyeuse) (?:fete de la )?(?:saint|st) valentin|(?:joyeux|bon) coramor"], ["halloween", "(?:joyeux|bon|joyeuse) halloween|(?:joyeux|bon) jour d[ue] vara"], ["paques", "(?:joyeuses|bonnes) paques"], ["avril", "poisson d[ ']avril"], ["vacances", "bonnes vacances"]]
  .map(([k, re]) => [k, new RegExp(`^(?:(?:bon|et|alors|ben|hey|eh|je te souhaite|on te souhaite|je voulais te souhaiter|un|une|de|tres) )*(?:${re})(?: (?:a toi|a vous|aussi|a tous|ma belle|ma grande|quand meme|en avance))*$`)]);
export const comprend = (u) => { const x = DITS.find(([, re]) => re.test(u)); return x ? x[0] : null; };
