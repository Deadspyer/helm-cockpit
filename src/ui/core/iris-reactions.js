// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Ce qui fait réagir Iris en jeu : la lecture de la télémétrie, les situations reconnues et leurs délais.
// Elle ne fait que parler : aucune situation ne déclenche de touche ni d'action dans le jeu.
//
// Le reste (sa voix, sa bulle, ses souvenirs, ses jauges) vient d'assistant.js par l'objet « I ».
import { bus } from "./util.js";
import { store, S } from "./store.js";
import { currentContext, annActive } from "./context.js";
import { veh, lieux, lieuDe, contratDe } from "../data/decks.js";
import { brakeOn } from "./frein.js";
import { connue, signaler } from "./bandeau.js";
import * as K from "./courses.js";
import * as CG from "./cargo.js";
import { manques, enPhrase } from "./depart.js";

import * as MI from "./missions.js";
import * as OXY from "./oxygene.js";
import * as P from "../data/persona.js";
import { QUESTIONS } from "../data/iris-phrases.js";
import { DIVERS } from "../data/iris-sobre.js";
import * as ear from "./ear.js";

const now = () => performance.now();

// cd : secondes avant de pouvoir redire la même situation. urgent : alerte, dite tout de suite, jamais
// changée par ses jauges. chance : pas à chaque fois. face : son visage pendant la phrase
// (une humeur de core/iris-visages.js).
const EV = {
  hello: { cd: 600 },
  seat: { cd: 60 },
  hit: { cd: 30, urgent: true },
  missile: { cd: 20, urgent: true },
  shieldsDown: { cd: 60, urgent: true },
  hullLow: { cd: 120, urgent: true, face: "inquiete" },
  // Alerte rouge : une seule par combat, quand ça devient sérieux ; puis la fin de l'alerte, au retour du calme
  alerteRouge: { cd: 60, urgent: true }, alerteRougeMissile: { cd: 60, urgent: true }, finAlerte: { cd: 30, enCombat: true, face: "contente" },
  departMoteurs: { cd: 300, face: "inquiete" },
  pullUp: { cd: 12, urgent: true },
  prox: { cd: 25, urgent: true },
  downed: { cd: 60, urgent: true, face: "inquiete" },
  dead: { cd: 60, face: "inquiete" },
  landGood: { cd: 60, face: "contente" },
  landHard: { cd: 60, face: "secouee" },
  qtStart: { cd: 60 },
  qtEnd: { cd: 60 },
  qtPret: { cd: 45 }, // moteur en route et destination calibrée : à toi de sauter
  passage: { cd: 600 }, systeme: { cd: 120 }, // devant un point de saut, puis dans l'autre système
  sansTouche: { cd: 420, chance: 0.6 },
  // QUITTER (core/quitter.js). direct : tout de suite, même si elle vient de parler ou si tu dis au revoir à tes amis
  quitter: { cd: 45, direct: true, enCombat: true }, reste: { cd: 45, direct: true, enCombat: true, chance: 0.75, face: "contente" },
  boostEmpty: { cd: 300, urgent: true, chance: 0.35 },
  // CrimeStat : un ton par niveau (1-2, 3-4, 5), et une réaction quand il est effacé
  crime1: { cd: 60, face: "reproche" }, crime3: { cd: 60, face: "inquiete" }, crime5: { cd: 60, face: "inquiete" }, crimeFin: { cd: 60, face: "contente" },
  rich: { cd: 120, face: "contente" },
  contract: { cd: 45 },
  mission: { cd: 8 }, missionTemps: { cd: 60, enCombat: true, face: "inquiete" }, // core/missions.js
  // Tes courses : ce qu'il y a à prendre ici, l'étape d'après, la fin. Et ce qui te manque avant de partir
  coursesIci: { cd: 60 }, coursesSuite: { cd: 20 }, coursesFin: { cd: 60, face: "contente" }, vivres: { cd: 60 }, rienSurToi: { cd: 60, face: "moquerie" },
  cargoIci: { cd: 30 }, cargoSuite: { cd: 10 }, cargoFin: { cd: 60, face: "contente" }, // ta tournée de cargo (core/cargo.js)
  place: { cd: 300, chance: 0.5 },
  anecdote: { cd: 300 }, // sur l'endroit où vous arrivez, ou vers lequel vous sautez (data/anecdotes.js)
  oxygen: { cd: 180, urgent: true, face: "inquiete" },
  // Le personnage (jauges du jeu) : faim et soif attendent un moment calme, la santé non
  hungry: { cd: 60, face: "inquiete" }, starving: { cd: 60, face: "inquiete" }, thirsty: { cd: 60, face: "inquiete" }, parched: { cd: 60, face: "inquiete" }, hungryThirsty: { cd: 60, face: "inquiete" },
  healthLow: { cd: 90, urgent: true, face: "inquiete" }, healthCrit: { cd: 60, urgent: true, face: "inquiete" },
  // Retour après une mort : seulement une question, de temps en temps
  revenu: { cd: 600, chance: 0.4 },
  // Dehors : radiations, air, températures (à pied)
  radiation: { cd: 240, face: "inquiete" }, radiationLong: { cd: 180, face: "inquiete" },
  airMauvais: { cd: 600, face: "inquiete" }, dehorsFroid: { cd: 1200 }, dehorsChaud: { cd: 1200 },
  corpsFroid: { cd: 120, urgent: true, face: "inquiete" }, corpsChaud: { cd: 120, urgent: true, face: "inquiete" },
  // Verres et stylos : le jeu ne donne qu'un niveau (0 à 3)
  verre: { cd: 60, face: "moquerie" }, stylo: { cd: 60 }, produit: { cd: 60, face: "reproche" },
  verreFort: { cd: 60, face: "reproche" }, styloFort: { cd: 60, face: "inquiete" }, produitFort: { cd: 60, face: "inquiete" },
  overdose: { cd: 45, urgent: true, face: "inquiete" }, sobre: { cd: 60, face: "contente" },
  // Vol
  qt30: { cd: 60 }, minage: { cd: 900 }, salvage: { cd: 900 },
  freinSerre: { cd: 180, chance: 0.6 }, freinLache: { cd: 180, chance: 0.4 }, freinOublie: { cd: 60, urgent: true, face: "moquerie" },
  // Émotes envoyées depuis Helm
  emSalut: { cd: 60, chance: 0.6 }, emCoucou: { cd: 60, chance: 0.5 }, emDanse: { cd: 60, chance: 0.7, face: "moquerie" }, emDrague: { cd: 60, chance: 0.8, face: "mesquinerie" },
  emMoque: { cd: 60, chance: 0.6, face: "moquerie" }, emRire: { cd: 60, chance: 0.5, face: "contente" }, emTriste: { cd: 60, chance: 0.7, face: "peine" }, emPose: { cd: 60, chance: 0.5 }, emSigne: { cd: 60, chance: 0.5 },
  // Gros boutons touchés au doigt : un commentaire de temps en temps (voir doigt())
  doigtTrainSorti: { cd: 600 }, doigtTrainRentre: { cd: 600 }, doigtNav: { cd: 600 }, doigtScm: { cd: 600 }, doigtPret: { cd: 600 }, doigtPortes: { cd: 600 },
};
// Familles qui se coupent dans Réglages › Iris › Alertes › Le personnage
const FAMILLE = { anecdote: "anecdotes", mission: "missions", missionTemps: "missions", coursesIci: "courses", coursesSuite: "courses", coursesFin: "courses", cargoIci: "cargo", cargoSuite: "cargo", cargoFin: "cargo", radiation: "dehors", radiationLong: "dehors", airMauvais: "dehors", dehorsFroid: "dehors", dehorsChaud: "dehors", corpsFroid: "dehors", corpsChaud: "dehors",
  verre: "verres", stylo: "verres", produit: "verres", verreFort: "verres", styloFort: "verres", produitFort: "verres", overdose: "verres", sobre: "verres",
  emSalut: "emotes", emCoucou: "emotes", emDanse: "emotes", emDrague: "emotes", emMoque: "emotes", emRire: "emotes", emTriste: "emotes", emPose: "emotes", emSigne: "emotes",
  doigtTrainSorti: "boutons", doigtTrainRentre: "boutons", doigtNav: "boutons", doigtScm: "boutons", doigtPret: "boutons", doigtPortes: "boutons", freinSerre: "boutons", freinLache: "boutons" };
const EMOTES = [[/^\/(salute|attention|atease|bow)/, "emSalut"], [/^\/asl_loveyou/, "emDrague"], [/^\/asl_/, "emSigne"], [/^\/(wave|greet)/, "emCoucou"], [/^\/dance/, "emDanse"], [/^\/(flirt|flex)/, "emDrague"],
  [/^\/(rude|gloat|chicken|threaten|blah|burp|smell|angry)/, "emMoque"], [/^\/(laugh|cheer|clap)/, "emRire"], [/^\/(cry|failure|bored)/, "emTriste"], [/^\/(sit|sleep)/, "emPose"]];
const DOIGT = { v_deploy_landing_system: "doigtTrainSorti", v_retract_landing_system: "doigtTrainRentre", v_master_mode_set_nav: "doigtNav", v_master_mode_set_scm: "doigtScm", v_flightready: "doigtPret", v_open_all_doors: "doigtPortes" };
export const VILLE = /area ?18|lorville|orison|babbage|levski|grim ?hex|station|harbor|tressler|baijini|seraphim|checkmate|orbituary|ruin|gateway|everus/i;
// Réactions qui peuvent devenir une question (data/iris-phrases.js) : une fois sur trois
const QUESTION_DE = { vivres: "vivres", rienSurToi: "rienSurToi", hungry: "hungry", thirsty: "thirsty", produit: "produit", verre: "produit", stylo: "produit", crime1: "crime1", emDrague: "emDrague", minage: "minage", salvage: "salvage", revenu: "dead" };
const ALERT_KEYS = ["missile", "hit", "shieldsDown", "hullLow", "pullUp", "prox", "boostEmpty", "oxygen"];
// Réglage qui coupe chaque alerte du personnage (Réglages › Iris › Alertes › Le personnage)
const BODY_KEY = { hungry: ["hungry"], starving: ["hungry"], thirsty: ["thirsty"], parched: ["thirsty"], hungryThirsty: ["hungry", "thirsty"], healthLow: ["healthLow"], healthCrit: ["healthLow"] };

// Combat et approche : pas de bavardage, et ses jauges ne bougent plus
export const tendu = () => { const k = currentContext().key; return k === "approach" || k === "combat"; };

// I : { on, absente, occupee, chut, depuisParole, dire, neutre, selonTon, vanne, souvenir, dernierSouvenir,
//       mission() : ce qu'elle dit du contrat suivi, suite(objectif), tour, belAtterrissage, repas, vaisseau, duVaisseau, danger, demander, vecu }   vecu : pour la radio, même sans Iris
export function creerReactions(I) {
  // Coupée, elle ne retient rien et ne prépare rien : la lecture du jeu ne sert plus qu'au bandeau d'alerte
  const siLa = (f) => (...a) => (I.on() ? f(...a) : undefined);
  I = { ...I, souvenir: siLa(I.souvenir), belAtterrissage: siLa(I.belAtterrissage), repas: siLa(I.repas), vaisseau: siLa(I.vaisseau), tour: siLa(I.tour) };
  const lastEv = {};
  let sauteDepuis = 0; // le saut en cours : depuis quand, -1 quand son anecdote est passée
  let forceQ = false, siege = null; // siege : le vaisseau où tu viens de t'installer, tel que le jeu le décrit
  // Une annonce qui peut attendre qu'elle ait la parole, mais pas trop longtemps
  const attente = new Map();
  const bientot = (kind, x = "", sec = 25) => { attente.set(kind, { x, fin: now() + sec * 1000 }); };
  function relancer(t) {
    for (const [k, a] of attente) {
      if (t > a.fin) { attente.delete(k); continue; }
      attente.delete(k);
      event(k, a.x).then((ok) => { if (!ok && now() < a.fin && !attente.has(k) && now() - (lastEv[k] || -1e9) > EV[k].cd * 1000) attente.set(k, a); }).catch(() => {});
      return; // une seule à la fois
    }
  }
  // Un gros bouton touché : une fois sur cinq, et jamais deux commentaires en quatre minutes
  let doigtAt = -1e9;
  function doigt(action) {
    let k = DOIGT[action];
    if (action === "v_toggle_landing_system") { const v = veh(store.frame), g = v && v.flight && v.flight.state && v.flight.state.gear; k = /RETRACTED|RETRACTING/.test(g || "") ? "doigtTrainSorti" : "doigtTrainRentre"; }
    if (!k || now() - doigtAt < 240000 || Math.random() > 0.2) return;
    doigtAt = now();
    setTimeout(() => event(k), 600);
  }
  function emote(cmd) { const e = EMOTES.find(([re]) => re.test(String(cmd).toLowerCase())); if (e) setTimeout(() => event(e[1]), 900); }
  // Frein à main de Helm
  let freinDepuis = 0, freinRappel = 0;
  function frein(e) {
    freinDepuis = e.on ? now() : 0; freinRappel = 0;
    if (!e.voix && !e.securite) event(e.on ? "freinSerre" : "freinLache");
  }
  // Chaque alerte se coupe dans Réglages › Iris › Alertes
  const coupee = (kind) => (ALERT_KEYS.includes(kind) && !S("alerts." + kind, true)) || (BODY_KEY[kind] && BODY_KEY[kind].some((k) => !S("alerts." + k, true))) || (FAMILLE[kind] && !S("alerts." + FAMILLE[kind], true));
  // Rend true si c'est dit (sinon : réessayer plus tard, pour les annonces qui ne doivent pas se perdre)
  const event = async (kind, x = "") => parler(kind, x);
  function parler(kind, x = "") {
    const def = EV[kind], t = now();
    if (!def || coupee(kind)) return false;
    // Elle ne peut pas le dire : le bandeau l'affiche (core/bandeau.js), pour les situations qui comptent
    if (I.absente() && connue(kind)) {
      if (t - (lastEv[kind] || -1e9) < Math.min(def.cd, 60) * 1000) return false;
      lastEv[kind] = t;
      signaler(kind, x, store.frame);
      return true;
    }
    if (!I.on() || I.occupee()) return false;
    if (t - (lastEv[kind] || -1e9) < def.cd * 1000) return false;
    if (def.chance && Math.random() > def.chance) return false;
    if (!def.urgent) {
      if (I.chut()) return false;
      if (!def.direct && I.depuisParole() < 8000) return false;
      // Tu parles (vocal Discord, téléphone…) : elle ne te coupe pas
      if (!def.direct && ear.talkedWithin(20000)) return false;
      // Pas de bavardage pendant une approche ou un combat : les annonces utiles d'abord
      if (tendu() && !def.enCombat) return false;
    }
    // Pas encore en confiance : ce qui sert, et rien pour meubler
    const sec = I.sobre(), utile = sec && (kind === "vivres" ? DIVERS.parti : kind === "rienSurToi" ? DIVERS.mains : null);
    if (sec && !def.urgent && !utile && kind !== "mission" && !I.aDire(kind)) return false;
    if (utile) { lastEv[kind] = t; I.dire({ text: I.neutre({ elegante: utile }, x), keep: true }, "inquiete"); return true; }
    let r = kind === "mission" ? I.mission() : kind === "anecdote" ? I.anecdote(x) : null;
    if ((kind === "mission" || kind === "anecdote") && !r) return false;
    lastEv[kind] = t;
    // Une fois sur trois, au calme : une question plutôt qu'une remarque
    const qs = !sec && !def.urgent && QUESTIONS[QUESTION_DE[kind]];
    if (qs && (kind === "revenu" || kind === "vivres" || kind === "rienSurToi" || forceQ || Math.random() < 0.34) && I.demander(qs[Math.floor(Math.random() * qs.length)], x)) return true;
    if (kind === "revenu") return false;
    if (kind === "vivres" || kind === "rienSurToi") { lastEv[kind] = -1e9; return false; } // pas le moment de poser une question : dans un instant
    if (kind === "dead" || kind === "landHard") { const v = I.vanne(x); if (v) r = { text: v, face: "moquerie" }; }
    if (!r && kind === "place" && VILLE.test(x) && !sec && Math.random() < 0.2) r = { text: I.neutre(P.EVENTS.ville, x), face: "moquerie" };
    // Aux commandes : son avis sur le vaisseau, sauf si elle boude ou qu'elle est fâchée
    if (kind === "seat" && siege) { const s = I.selonTon(kind, x); r = s && /boudage|colere/.test(s.ton) ? s : I.duVaisseau(siege) || s; }
    if (!r && !def.urgent) r = I.selonTon(kind, x);
    const h = new Date().getHours(), part = kind !== "quitter" ? "" : h >= 18 ? "quitterSoir" : h < 5 && !sec ? "quitterNuit" : ""; // elle te souhaite une bonne soirée, ou une bonne nuit
    if (part && !(r && (r.fin || /boudage|colere/.test(r.ton))) && Math.random() < 0.6) r = { text: I.neutre(P.EVENTS[part]), face: sec ? "" : "tendresse", keep: true };
    if (!r) r = { text: I.neutre(P.EVENTS[kind], x) };
    if (kind === "contract" && x) r = { ...r, text: `${r.text} ${I.suite(x, K.destinationVue(x))}`, keep: true }; // l'objectif suivant, et où c'est
    if (/^courses/.test(kind)) r = { ...r, keep: true };
    I.dire(r, r.face || (r.ton ? "" : def.face) || (def.urgent ? "alert" : ""));
    return true;
  }

  // Faim, soif, santé : une annonce par palier (bas, puis critique), qui attend son moment si elle
  // ne peut pas parler tout de suite. Le palier se réarme quand la jauge remonte (repas, boisson, soins).
  // Seuils : satiété et hydratation 25 % puis 10 % (réarmé au-dessus de 40 %) ; santé 40 % puis 20 % (60 %).
  const BODY_LIM = { hunger: [0.25, 0.1, 0.4], thirst: [0.25, 0.1, 0.4], health: [0.4, 0.2, 0.6] };
  const bodySaid = { hunger: 0, thirst: 0, health: 0 };
  const creux = { hunger: null, thirst: null }; // le plus bas depuis le dernier repas
  let bodyTry = 0, bodyBusy = false, downAt = -1e9; // downAt : dernière fois à terre ou mort
  function bodyScan(a, t) {
    const vit = a.vitals || {};
    const lvl = {};
    for (const k of Object.keys(BODY_LIM)) {
      const g = vit[k];
      const v = g && g.max > 0 && Number.isFinite(g.current) ? g.current / g.max : null;
      if (v == null) continue;
      const [lo, crit, rearm] = BODY_LIM[k];
      if (v > rearm) bodySaid[k] = 0;
      lvl[k] = v < crit ? 2 : v < lo ? 1 : 0;
      // Un repas ou un verre : la jauge remonte nettement (pas après une réapparition, qui remet tout à neuf)
      if (k in creux) {
        if (t - downAt < 180000 || t - inGameSince < 45000 || creux[k] == null || v < creux[k]) creux[k] = v;
        else if (v - creux[k] > 0.12) { creux[k] = v; I.repas(); }
      }
    }
    // Juste après l'arrivée en jeu, ou à terre / mort : pas d'annonce de ce genre
    if (t - inGameSince < 45000 || t - downAt < 90000 || (lvl.health != null && vit.health.current <= 0)) return;
    if (bodyBusy || t - bodyTry < 4000) return;
    const due = (k) => lvl[k] != null && lvl[k] > bodySaid[k];
    let kind = null, done = [];
    if (due("health")) { kind = lvl.health === 2 ? "healthCrit" : "healthLow"; done = ["health"]; }
    else if (due("hunger") && due("thirst") && lvl.hunger === 1 && lvl.thirst === 1) { kind = "hungryThirsty"; done = ["hunger", "thirst"]; }
    else if (due("thirst")) { kind = lvl.thirst === 2 ? "parched" : "thirsty"; done = ["thirst"]; }
    else if (due("hunger")) { kind = lvl.hunger === 2 ? "starving" : "hungry"; done = ["hunger"]; }
    if (!kind) return;
    // Alerte coupée dans les réglages : considérée comme dite (pas de nouvel essai toutes les 4 s)
    const off = BODY_KEY[kind].some((k) => !S("alerts." + k, true));
    const mark = () => { for (const k of done) bodySaid[k] = lvl[k]; };
    if (off) return mark();
    bodyTry = t; bodyBusy = true;
    event(kind).then((ok) => { if (ok) mark(); }).catch(() => {}).finally(() => { bodyBusy = false; });
  }

  // Tes courses et ton équipement. Une fois par escale pour la liste (tant que tu ne repars pas en quantum), une fois par départ
  // pour ce qui te manque. Un achat lu dans le journal du jeu raye la ligne ; quand tout est pris ici, l'étape d'après.
  const J = window.helm.journal;
  let arretVu = "", arretDit = "", cap = "", vivresDit = false, tAchat = 0; // cap : la dernière étape annoncée
  function coursesScan(cur, place, stable) {
    if (cur.qt === "TRAVELING") arretDit = "";
    if (!stable || place === arretVu || !(cur.landed || !cur.pilot)) return;
    arretVu = place;
    const c = CG.ici(); if (c) { attente.delete("cargoSuite"); bientot("cargoIci", c.dit, 90); } // un arrêt de ta tournée
    K.ici().then((r) => { if (r && r.lieu !== arretDit) { arretDit = r.lieu; bientot("coursesIci", r.dit, 90); } }).catch(() => {});
  }
  const etape = () => { clearTimeout(tAchat); tAchat = setTimeout(() => K.suite().then((s) => { if (s && (s.fini || s.lieu !== cap)) { cap = s.lieu || ""; attente.delete("coursesIci"); bientot(s.fini ? "coursesFin" : "coursesSuite", s.lieu || "", 90); } }).catch(() => {}), 4000); };
  if (J) J.onAchat((a) => K.achete(a).then((l) => { if (l.length) etape(); }).catch((e) => console.warn("[courses]", e.message)));
  // Arrêt fini au doigt, ou d'après le journal : où on va ensuite (à la voix, elle l'a déjà dit)
  bus.on("cargo-fait", () => { const s = CG.suite(); attente.delete("cargoIci"); bientot(s.fini ? "cargoFin" : "cargoSuite", s.ou || "", 60); });
  bus.on("courses-coche", etape); // étape cochée au doigt, dans COURSES
  // Ta réponse : « j'en achèterai là-bas » (sur la liste), « c'est dans mon sac » (elle n'en parle plus de la partie)
  let manque = [], achats = {};
  const dansLeSac = new Set();
  bus.on("iris-reponse", (q) => {
    if (q === "vivres-sac") manque.forEach((k) => dansLeSac.add(k));
    if (q !== "vivres-liste") return;
    if (manque.includes("boire") || manque.includes("manger")) K.ajoute({ n: K.VIVRES, v: 1 });
    for (const k of ["soin", "munitions", "outil"]) if (manque.includes(k) && achats[k]) K.ajoute({ n: achats[k], q: k === "munitions" ? 3 : 1 });
  });
  setTimeout(K.amorce, 4000);
  // Le journal dit ce que tu as sur toi. Rien noté de tes repas dans cette partie : seulement si tu as déjà un peu faim ou soif
  async function vivresScan(a) {
    const v = J ? await J.vivres() : null, bas = (g) => !!(g && g.max > 0 && g.current / g.max < 0.5), vit = a.vitals || {};
    if (!v) return;
    const veut = { boire: !v.boire && (v.su || bas(vit.thirst)), manger: !v.manger && (v.su || bas(vit.hunger)), soin: v.vu && !v.soin, munitions: v.vu && !v.munitions, outil: v.vu && !v.outil };
    manque = Object.keys(veut).filter((k) => veut[k] && !dansLeSac.has(k) && S("alerts." + (k === "boire" || k === "manger" ? "vivres" : k), true)); achats = v.achats || {};
    if (!manque.length) return;
    if (v.rien) return bientot("rienSurToi", "", 60);
    const b = manque.includes("boire"), m = manque.includes("manger"), l = [b && m ? "rien à boire ni à manger" : b ? "rien à boire" : m ? "rien à manger" : "", manque.includes("soin") && "MedPen", manque.includes("munitions") && "munitions de rechange", manque.includes("outil") && "multitool"].filter(Boolean).map((x) => "sans " + x);
    bientot("vivres", l.length > 1 ? l.slice(0, -1).join(", ") + " et " + l[l.length - 1] : l[0], 60);
  }

  // Verres et stylos : le jeu ne donne qu'un niveau. La santé qui remonte en même temps trahit un stylo
  // médical, la soif qui remonte un verre ; sinon, elle ne tranche pas.
  const passe = []; // santé et soif des 25 dernières secondes
  let tox = null, toxVu = null;
  function sangScan(a, t) {
    const vit = a.vitals;
    if (!vit) return;
    const part = (g) => (g && g.max > 0 ? g.current / g.max : null);
    const h = part(vit.health), s = part(vit.thirst), n = vit.intoxication_level || 0;
    passe.push({ t, h, s }); while (passe.length && t - passe[0].t > 25000) passe.shift();
    if (tox == null || t - inGameSince < 20000 || t - downAt < 60000) { tox = n; toxVu = null; return; }
    if (n !== tox) {
      if (n > tox) toxVu = { n, t }; else if (n === 0) bientot("sobre", "", 40);
      tox = n;
    }
    if (toxVu && (toxVu.n >= 3 || t - toxVu.t > 3000)) {
      const mini = (k) => Math.min(...passe.map((p) => p[k]).filter((v) => v != null));
      const soin = h != null && h - mini("h") > 0.03, boit = s != null && s - mini("s") > 0.02;
      const f = soin && !boit ? "stylo" : boit && !soin ? "verre" : "produit";
      if (toxVu.n >= 3) bientot("overdose", "", 30); else bientot(toxVu.n === 2 ? f + "Fort" : f);
      toxVu = null;
    }
  }
  // Dehors, à pied : radiations, air, températures. Les seuils se règlent en jeu (le jeu ne dit pas ce qui est dangereux).
  const RAD = 0.5, FROID = -20, CHAUD = 45, CORPS = [35, 39.5];
  let radDepuis = 0, radLong = 0, air = null, temp = 0, corps = 0, piedDepuis = 0;
  function dehorsScan(a, st, v, t) {
    const env = a.environment, vit = a.vitals || {};
    if (!env || t - inGameSince < 20000 || t - downAt < 60000) { air = null; return; }
    const pied = !v && /ON_FOOT|EVA/.test(st.locomotion || "");
    const r = env.ambient_radiation_rate || 0;
    if (r >= RAD) {
      if (!radDepuis) { radDepuis = t; radLong = t; bientot("radiation", "", 40); }
      else if (t - radLong > 120000) { radLong = t; bientot("radiationLong", "", 40); }
    } else if (r < RAD * 0.6) radDepuis = 0;
    const cb = vit.body_temperature && vit.body_temperature.current;
    if (cb > 20) {
      if (cb < CORPS[0] && corps !== -1) { corps = -1; event("corpsFroid"); }
      else if (cb > CORPS[1] && corps !== 1) { corps = 1; event("corpsChaud"); }
      else if (cb > CORPS[0] + 0.7 && cb < CORPS[1] - 0.7) corps = 0;
    }
    if (!pied) { piedDepuis = 0; air = null; temp = 0; return; }
    if (!piedDepuis) piedDepuis = t;
    if (t - piedDepuis < 1500) return; // le temps de descendre du siège
    if (!env.breathable_atmosphere && air !== false) bientot("airMauvais", "", 30);
    air = !!env.breathable_atmosphere;
    // Dans le vide (EVA), le froid n'apprend rien : seulement sur une planète ou une lune
    const e = env.external_temperature;
    if (e != null && !/EVA/.test(st.locomotion || "")) {
      if (e < FROID && e > -200 && temp !== -1) { temp = -1; bientot("dehorsFroid", String(Math.round(-e)), 90); }
      else if (e > CHAUD && temp !== 1) { temp = 1; bientot("dehorsChaud", String(Math.round(e)), 90); }
    }
  }

  // Lecture de la télémétrie (4 fois par seconde suffit)
  // Alerte rouge : touché ou missile alors que les boucliers sont tombés, ou coque sous 25 %. En NAV, les
  // boucliers sont baissés d'office : un simple choc n'y compte pas.
  const rouge = { on: false, le: 0, choc: 0 };
  let chaud = 0; // un vrai combat en cours (même règle que l'alerte rouge, mais Iris n'y est pour rien) : la radio en parlera après
  let departDit = false;
  const prev = { init: false };
  let lastScan = 0, inGameSince = 0, flyingSince = 0, chutes = [], greetedShip = "", greetedAt = 0, placeSeen = { name: "", at: 0, said: "" }, prepDest = "", qtMax = 0, qtDit = false;

  // Contrat suivi : nouveau, elle le lit et réagit ; à durée limitée, elle prévient à quinze puis cinq minutes de la fin
  const missionsVues = new Map(), delais = new Map();
  let missionT = 0;
  function missionScan(c, cur, t) {
    if (cur.mission !== prev.mission) {
      clearTimeout(missionT); attente.delete("mission");
      if (cur.mission && t - (missionsVues.get(cur.mission) ?? -1e9) > 1200000) {
        const cle = cur.mission; // le jeu change parfois deux fois de suite : on attend qu'il se pose
        missionT = setTimeout(() => { if (prev.mission !== cle) return; missionsVues.set(cle, now()); bientot("mission", "", 60); }, 2500);
      }
    }
    const r = MI.reste(c);
    if (r == null) return;
    if (!delais.has(cur.mission)) delais.set(cur.mission, [900, 300].filter((s) => r > s * 1.4));
    const p = delais.get(cur.mission);
    if (p.length && r > 0 && r <= p[0]) { while (p.length && r <= p[0]) p.shift(); bientot("missionTemps", MI.dureeDite(r), 60); }
  }

  const recus = []; // mort, à terre, réapparition : chacun n'arrive que dans une seule image, à garder jusqu'à la prochaine lecture
  function scan(f) {
    const t = now();
    for (const e of (f && f.events && f.events.events) || []) if (/ACTOR_(DEAD|DOWNED|RESPAWN)$/.test(e.type)) recus.push(e);
    if (t - lastScan < 250) return;
    lastScan = t;
    const evenements = recus.splice(0);
    const ingame = f && f.game && f.game.state === "GAME_STATE_IN_GAME";
    if (!ingame) { prev.init = false; inGameSince = 0; tox = null; attente.clear(); rouge.on = false; return; }
    if (!inGameSince) { inGameSince = t; setTimeout(() => event("hello"), 4000); }
    const ctx = currentContext();
    const v = veh(f);
    const a = f.actor || {};
    const st = a.state || {}, contrat = contratDe(f);
    const fl = (v && v.flight) || {};
    const ins = fl.instruments || {};
    const an = (v && v.annunciators) || {};
    const cur = {
      pilot: ctx.name === "PILOTE",
      ship: v ? v.name || v.class_name || "" : "",
      hit: annActive(an.hit), misl: annActive(an.misl),
      shields: v && v.shields ? v.shields.level : null,
      health: v && v.health != null ? v.health : null,
      landed: !!(fl.state && fl.state.is_landed),
      sol: !fl.state || !!fl.state.is_landed, // posé, ou sorti du vaisseau
      qt: v && v.quantum_travel && v.quantum_travel.state ? v.quantum_travel.state.replace("QUANTUM_TRAVEL_STATE_", "") : "",
      dest: v && v.quantum_travel && v.quantum_travel.destination ? v.quantum_travel.destination.display_name : "",
      boost: ins.boost ? ins.boost.reserves : null,
      crime: st.crime_stat || 0,
      op: String(st.operator_mode || "").replace("ACTOR_OPERATOR_MODE_", ""),
      moteurs: v && v.power ? v.power.engines : null,
      mm: v && v.master_mode ? String(v.master_mode.mode || "") : "",
      gear: (fl.state && fl.state.gear) || "",
      eta: v && v.quantum_travel ? v.quantum_travel.eta_seconds : null,
      pret: !!(v && v.quantum_travel && /IDLE$/.test(v.quantum_travel.state || "") && v.quantum_travel.spool_ratio >= 0.995 && v.quantum_travel.calibration_ratio >= 0.995),
      systeme: (/^\s*(stanton|pyro|nyx|castra|terra|magnus)\b/i.exec(lieux(f)[0] || "") || [])[1] || "", passage: lieux(f).find((n) => /jump ?point|point de saut/i.test(n) && !/station|gateway/i.test(n)) || "",
      uec: st.uec_balance != null ? Number(st.uec_balance) : null,
      contrat: contrat ? contrat.contract_id || contrat.title : "", obj: contrat ? contrat.objectives_completed || 0 : null,
      mission: contrat ? (contrat.contract_id || "") + "|" + (contrat.title || "") : "", texte: contrat && contrat.current_objective ? contrat.current_objective.text : "",
      oxy: a.vitals && a.vitals.oxygen && a.vitals.oxygen.max ? a.vitals.oxygen.current / a.vitals.oxygen.max : null,
    };
    const place = lieuDe(f), ouTu = lieux(f).join(" | ");
    for (const e of evenements) {
      if (/ACTOR_(DEAD|DOWNED)$/.test(e.type)) { downAt = t; I.danger(); }
      if (/ACTOR_DEAD$/.test(e.type)) {
        if (J) J.mort(); // ce que tu portais est resté là-bas
        // Mort aux commandes : un crash ; sinon une mort à pied. Gardé pour toujours, pour te le rappeler.
        if (!I.dernierSouvenir("crash", 20000)) I.souvenir(prev.pilot ? "crash" : "mort", prev.pilot ? `Crash du ${prev.ship || "vaisseau"}${place ? " près de " + place : ""}` : `Mort${place ? " à " + place : ""}`, place, prev.ship);
        event("dead"); I.vecu("mort"); chaud = 0;
      }
      else if (/ACTOR_DOWNED$/.test(e.type)) event("downed");
      else if (/ACTOR_RESPAWN$/.test(e.type)) setTimeout(() => event("revenu"), 9000);
    }
    // Aux commandes d'un vaisseau posé : la demande de départ à cette station est préparée
    const depart = () => cur.pilot && cur.landed && place && setTimeout(() => I.tour(place, store.frame || f, 1, ["off"]), 4000);
    if (!prev.init) { Object.assign(prev, cur, { init: true }); placeSeen = { name: place, at: t, said: place }; I.vecu("ici", ouTu); chaud = 0; depart(); return; }
    if (cur.pilot && (!prev.pilot || cur.ship !== prev.ship)) depart();

    // Aux commandes : à chaque changement de vaisseau, et de nouveau pour le même après vingt minutes
    if (cur.pilot && cur.ship && (!prev.pilot || cur.ship !== prev.ship) && (cur.ship !== greetedShip || t - greetedAt > 1200000)) {
      if (cur.ship !== greetedShip) I.vaisseau(cur.ship);
      greetedShip = cur.ship; greetedAt = t; siege = { name: v.name, class_name: v.class_name, manufacturer: v.manufacturer };
      setTimeout(() => bientot("seat", cur.ship, 30), 1500);
    }
    if (!cur.pilot) attente.delete("seat");
    const touche = cur.hit && !prev.hit, missile = cur.misl && !prev.misl, nus = cur.shields != null && cur.shields < 0.03, tombes = nus && prev.shields != null && prev.shields >= 0.03;
    if (cur.hit || cur.misl) rouge.choc = t;
    const perdue = cur.health != null && prev.health != null && prev.health >= 0.25 && cur.health < 0.25;
    const grave = !!v && !cur.landed && (perdue || (nus && (missile || (tombes && cur.misl) || ((touche || (tombes && cur.hit)) && !/NAVIGATION/.test(cur.mm)))));
    if (grave || (chaud && (cur.hit || cur.misl))) chaud = t;
    if (chaud && !v) chaud = 0; else if (chaud && t - chaud > 60000) { chaud = 0; I.vecu("combat"); }
    let alerte = false; // l'alerte rouge remplace la phrase ordinaire du moment
    if (grave && !rouge.on && !I.absente() && S("alerts.rouge", true)) {
      I.danger();
      alerte = parler(cur.misl ? "alerteRougeMissile" : "alerteRouge");
      if (alerte) { rouge.on = true; rouge.le = rouge.choc = t; for (const k of ["hit", "shieldsDown", "hullLow"]) lastEv[k] = Math.max(lastEv[k] || -1e9, t - EV[k].cd * 1000 + 6000); }
    }
    if (rouge.on) {
      if (!v || downAt > rouge.le) rouge.on = false; // descendu, à terre ou mort : pas de fin d'alerte triomphale
      else if (t - rouge.choc > 60000) { rouge.on = false; bientot("finAlerte", "", 40); }
    }
    if (touche && !alerte) event("hit");
    if (missile) { I.danger(); if (!alerte) event("missile"); }
    // Vaisseau ou boucliers éteints par toi : ils tombent, mais personne ne t'attaque
    const coupes = !!(v && v.power && (v.power.powerplants === false || v.power.shields === false)) && !cur.hit && !cur.misl;
    if (!coupes && cur.shields != null && prev.shields != null && prev.shields > 0.2 && cur.shields < 0.03) { I.danger(); if (!alerte) event("shieldsDown"); }
    if (cur.health != null && prev.health != null && prev.health >= 0.35 && cur.health < 0.35) { I.danger(); if (!alerte) event("hullLow"); }
    // Moteurs allumés sur la plateforme d'une station, sans le plein : un rappel, une fois par escale
    if (!cur.landed) departDit = false;
    else if (cur.pilot && !departDit && cur.moteurs && prev.moteurs === false && VILLE.test(place) && S("takeoff.check", true)) {
      const L = manques(f);
      if (L.length) { departDit = true; bientot("departMoteurs", enPhrase(L), 20); }
    }
    if (!cur.landed) vivresDit = false;
    else if (cur.pilot && !vivresDit && cur.moteurs && prev.moteurs === false && VILLE.test(place)) { vivresDit = true; vivresScan(a).catch(() => {}); }
    // Atterrissage : on garde la descente la plus rapide des 2 dernières secondes de vol
    if (cur.pilot && !cur.landed) {
      if (!flyingSince) flyingSince = t;
      const vs = ins.vertical_speed_indicator || 0;
      chutes = [...chutes.filter((c) => t - c.t <= 2000), { t, vs }];
    }
    if (cur.pilot && cur.landed && !prev.landed && flyingSince && t - flyingSince > 20000) {
      const vs = Math.abs(Math.min(0, ...chutes.filter((c) => t - c.t <= 2300).map((c) => c.vs)));
      if (vs > 4) { I.souvenir("atterrissage", `Atterrissage brutal à ${vs.toFixed(1).replace(".", ",")} m/s${place ? " à " + place : ""}`, place, cur.ship); event("landHard", vs.toFixed(1).replace(".", ",")); I.vecu("atterrissage"); }
      else { I.belAtterrissage(); event("landGood"); }
    }
    if (cur.landed || !cur.pilot) { flyingSince = 0; chutes = []; }
    if (cur.sol && !prev.sol) I.vecu("pose");
    if (cur.pilot && cur.pret && !prev.pret && prev.pilot) bientot("qtPret", cur.dest || "", 12);
    if (!cur.pret) attente.delete("qtPret");
    // Point de saut : elle réagit devant, puis de l'autre côté, avec le nom du système. Rien dans le tunnel
    if (v && cur.passage && cur.passage !== prev.passage) bientot("passage", cur.passage, 20);
    if (!cur.passage) attente.delete("passage");
    if (!cur.systeme) cur.systeme = prev.systeme; // dans le tunnel, le jeu ne donne plus rien
    else if (v && prev.systeme && cur.systeme !== prev.systeme) { attente.delete("passage"); bientot("systeme", cur.systeme[0].toUpperCase() + cur.systeme.slice(1).toLowerCase(), 60); bus.emit("systeme", cur.systeme); }
    if (cur.qt === "TRAVELING" && prev.qt !== "TRAVELING") event("qtStart", cur.dest || prev.dest || "notre destination");
    if (prev.qt === "TRAVELING" && cur.qt !== "TRAVELING") { setTimeout(() => event("qtEnd"), 1500); if (qtMax > 30) I.vecu("quantum"); }
    // Saut quantique vers une destination : sa tour de contrôle est préparée pendant le trajet (après la
    // réplique de départ d'Iris, pour ne pas la retarder). Rien n'est envoyé au jeu : c'est du son.
    if (cur.qt === "TRAVELING" && cur.dest && cur.dest !== prepDest) { prepDest = cur.dest; const d = cur.dest; setTimeout(() => I.tour(d, store.frame || f, 1), 6000); }
    if (cur.qt !== "TRAVELING" && cur.qt !== "ALIGNING") prepDest = "";
    // Posé : la demande de départ est préparée
    if (cur.pilot && cur.landed && !prev.landed && place) I.tour(place, f, 1, ["off"]);
    // Carburant : annoncé par l'alerte carburant (seuils réglables, hydrogène et quantum)
    // Sol qui arrive trop vite (descente rapide près du sol, hors posé)
    const ra = ins.radar_altitude, vsi = ins.vertical_speed_indicator || 0;
    if (!store.lowFly && cur.pilot && !cur.landed && ra != null && Number.isFinite(ra) && ra < 120 && vsi < -6 && ra / -vsi < 3.5) event("pullUp");
    cur.prox = /MAJOR/.test(an.prox || "") && annActive(an.prox);
    if (cur.pilot && cur.prox && !prev.prox && !cur.landed) event("prox");
    if (cur.pilot && cur.boost != null && prev.boost != null && prev.boost >= 0.02 && cur.boost < 0.02) event("boostEmpty");
    if (cur.crime > prev.crime) I.vecu("recherche");
    if (cur.crime > prev.crime) bientot(cur.crime >= 5 ? "crime5" : cur.crime >= 3 ? "crime3" : "crime1", String(cur.crime), 45);
    else if (prev.crime && !cur.crime) bientot("crimeFin", "", 45);
    // Trente secondes avant la sortie du quantum, si le trajet dure plus d'une minute
    if (cur.qt === "TRAVELING" && cur.eta != null) {
      qtMax = Math.max(qtMax, cur.eta);
      if (qtMax > 60 && cur.eta <= 31 && !qtDit) { qtDit = true; bientot("qt30", cur.dest || prev.dest || "destination", 8); }
    } else if (cur.qt !== "TRAVELING") { qtMax = 0; qtDit = false; }
    // Un saut assez long pour en placer une, un quart de minute après le départ : ce qu'elle sait de la destination, sinon du système
    if (cur.qt !== "TRAVELING") { if (prev.qt === "TRAVELING") attente.delete("anecdote"); sauteDepuis = 0; }
    else if (!sauteDepuis) sauteDepuis = t;
    else if (sauteDepuis > 0 && t - sauteDepuis > 15000) { const d = cur.dest || prev.dest; sauteDepuis = -1; if (cur.eta > 45 && t - (lastEv.anecdote || -1e9) > 900000) bientot("anecdote", [...lieux(f).slice(0, 1), ...(d ? [d] : [])], Math.min(60, cur.eta - 40)); }
    if (cur.pilot && cur.op !== prev.op && cur.op === "MINING") bientot("minage", "", 12);
    if (cur.pilot && cur.op !== prev.op && cur.op === "SALVAGE") bientot("salvage", "", 12);
    // Frein à main toujours serré alors que tu te prépares à partir (train rentré, NAV, quantum), ou depuis dix minutes
    if (freinDepuis && brakeOn() && cur.pilot && t - freinDepuis > 4000) {
      const part = (cur.gear !== prev.gear && /RETRACTING/.test(cur.gear)) || (cur.mm !== prev.mm && /NAVIGATION/.test(cur.mm)) || (cur.qt !== prev.qt && cur.qt === "ALIGNING");
      if (part || (!freinRappel && t - freinDepuis > 600000)) { freinRappel = t; event("freinOublie"); }
    }
    if (cur.uec != null && prev.uec != null && cur.uec - prev.uec >= 5000) event("rich", String(Math.round(cur.uec - prev.uec)));
    if (cur.obj != null && prev.obj != null && cur.contrat === prev.contrat && cur.obj > prev.obj) { const x = S("alerts.missions", true) && cur.texte && !MI.memeObjectif(cur.texte, prev.texte) ? cur.texte : ""; (x ? K.destination(x).catch(() => "") : Promise.resolve()).then(() => event("contract", x)); } // changer de contrat suivi n'est pas un objectif atteint
    if (cur.oxy != null && prev.oxy != null && prev.oxy >= 0.2 && cur.oxy < 0.2) event("oxygen", OXY.restant() ? OXY.enTemps(OXY.restant()) : "");
    if (cur.pilot) I.soute(v);
    if (cur.texte && cur.texte !== prev.texte) K.destination(cur.texte).catch(() => {});
    coursesScan(cur, place, !!place && place === placeSeen.name && t - placeSeen.at > 10000);
    missionScan(contrat, cur, t);
    bodyScan(a, t);
    sangScan(a, t);
    dehorsScan(a, st, v, t);
    relancer(t);
    // Nouveau lieu : annoncé s'il reste le même 10 s (pas pendant les traversées)
    if (place !== placeSeen.name) { placeSeen = { name: place, at: t, said: placeSeen.said }; if (cur.qt !== "TRAVELING") attente.delete("anecdote"); }
    else if (place && place !== placeSeen.said && t - placeSeen.at > 10000) {
      placeSeen.said = place; I.vecu("lieu", ouTu);
      if (!(I.on() && !I.occupee() && !I.absente() && !I.chut() && !tendu() && I.depuisParole() > 8000 && !ear.talkedWithin(20000) && I.auPays(lieux(f)))) {
        // Une anecdote si elle en a une à raconter ici (le système seul ne compte pas : tu es au milieu de rien), dite dès que c'est calme ; sinon, sa remarque habituelle
        if (I.on() && !I.absente() && !coupee("anecdote") && t - (lastEv.anecdote || -1e9) > EV.anecdote.cd * 1000 && I.anecdote(lieux(f).slice(1), true)) bientot("anecdote", lieux(f).slice(1), 180); else event("place", place);
      }
      // Nouveau lieu en vol : la demande d'atterrissage y est préparée (au cas où tu t'y poses)
      if (cur.pilot && !cur.landed) setTimeout(() => I.tour(place, store.frame || f, 1, ["land"]), 5000);
    }
    Object.assign(prev, cur);
  }

  return {
    event, scan, emote, doigt, frein,
    enJeu: () => !!inGameSince,
    // Essais (démo) : redire une situation sans attendre son délai
    forcer: (k, x, question = false) => { lastEv[k] = -1e9; forceQ = question; const r = event(k, x); forceQ = false; return r; },
    forcerEnJeu: () => { inGameSince = inGameSince || now(); },
  };
}
