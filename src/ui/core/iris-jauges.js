// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Les cinq jauges d'Iris, de 0 à 100 : boudage, colère, mesquinerie, malice, tendresse.
// Elles se remplissent et se vident toutes seules, d'après ce que fait le pilote, et décident du ton de sa
// prochaine phrase. Elles ne sont JAMAIS montrées : ni carte, ni réglages, ni simulateur. On les devine à
// son ton et à son visage. Elles ne changent que ses mots : elle obéit toujours, les alertes passent toujours.
//
// Aucun lien avec l'interface ici : l'heure, le hasard et la sauvegarde sont donnés de l'extérieur, ce qui
// permet d'essayer une soirée entière en accéléré.

export const REPOS = { boudage: 0, colere: 0, mesquinerie: 10, malice: 30, tendresse: 35 };
const NOMS = Object.keys(REPOS);
const H1 = 3600e3;
const SILENCE_OK = 20;      // minutes de jeu sans un mot avant qu'elle commence à bouder
export const FACHEE = 60;   // colère : visage et ton
export const BOUDE = 50;    // boudage : phrases courtes
const VEXEE = 25, SOURDE = 75;

// Ce que son caractère change : vitesse de remplissage, et ce qu'elle laisse voir
const CARACTERE = {
  elegante: { gain: {}, voit: {} },
  piquante: { gain: { mesquinerie: 1.5, malice: 1.4 }, voit: { tendresse: 0.55 } },
  militaire: { gain: { boudage: 0, mesquinerie: 0.6, malice: 0.6, tendresse: 0.7 }, voit: { boudage: 0 } },
};

// Deux jauges pleines ensemble : un ton à part
export const MELANGES = [["tendresse", "mesquinerie"], ["tendresse", "colere"], ["malice", "mesquinerie"], ["malice", "boudage"]];
const cleMix = (a, b) => `${a}+${b}`;

// Chaque phrase dite vide un peu sa jauge
const VIDE = { boudage: 0, colere: 4, mesquinerie: 14, malice: 16, tendresse: 7 };

export function creerJauges({ lire, ecrire, maintenant = () => Date.now(), hasard = Math.random, caractere = () => "elegante", dispute = () => {}, reconciliation = () => {},
  // Ce que sa confiance change (core/confiance.js) : le repos de chaque jauge, rien du tout tant qu'elle reste sur ses gardes, ce qui
  // l'attise moins, si elle est amoureuse, et ce qui lui reste de colère (de 0 à 1) quand on lui a fait du mal
  repos = () => REPOS, sobre = () => false, frein = () => 1, aime = () => true, rancune = () => 0 }) {
  const j = { ...repos() };
  let silence = 0;        // minutes de jeu depuis ton dernier mot
  let vu = maintenant();  // dernière minute de jeu comptée
  let grosse = 0;         // date de sa dernière grosse colère (une seule par soirée)
  let chuts = [];         // appuis récents sur CHUT
  let brouille = false;   // une dispute est en cours
  let raison = null;      // ce qui l'a vexée : { type, texte }
  let dernier = "";       // son dernier ton : elle évite de le garder deux fois de suite
  let blague = 0;         // date de sa dernière blague
  let cause = null;       // ce qui la rend mesquine : { type, x, at }
  let aCote = 0;          // minutes que tu passes à parler aux autres
  let absence = 0;        // heures d'absence avant cette session

  const C = () => CARACTERE[caractere()] || CARACTERE.elegante;
  const borne = (v) => Math.max(0, Math.min(100, v));
  const garder = () => ecrire({ v: { ...j }, at: vu, silence, grosse, chuts, brouille, raison });

  function ajouter(nom, d) {
    if (d > 0) { if (sobre()) return; d *= (C().gain[nom] ?? 1) * frein(nom); }
    const avant = j[nom];
    j[nom] = borne(avant + d);
    // Une seule grosse colère par soirée : ensuite, elle reste agacée, sans plus
    if (nom === "colere" && avant < FACHEE && j.colere >= FACHEE) {
      if (grosse && maintenant() - grosse < 6 * H1) j.colere = FACHEE - 8;
      else { grosse = maintenant(); brouille = true; dispute(raison ? raison.texte : "tu m'as vexée"); }
    }
  }
  function suite() {
    if (j.boudage >= 100) { j.boudage = 35; silence = SILENCE_OK; ajouter("colere", 75 - j.colere); }
    if (brouille && j.colere < VEXEE && j.boudage < VEXEE) { brouille = false; reconciliation(); }
    garder();
  }
  const vers = (nom, pas) => { const r = repos()[nom]; j[nom] = j[nom] > r ? Math.max(r, j[nom] - pas) : Math.min(r, j[nom] + pas); };

  // Retour après une absence : le boudage et la colère retombent, elle est surtout contente de te revoir
  (() => {
    const m = lire();
    if (!m || !m.v) return;
    for (const n of NOMS) if (Number.isFinite(m.v[n])) j[n] = borne(m.v[n]);
    silence = m.silence || 0; grosse = m.grosse || 0; chuts = m.chuts || []; brouille = !!m.brouille; raison = m.raison || null;
    const h = Math.max(0, (maintenant() - (m.at || maintenant())) / H1);
    absence = h;
    const reste = (t) => Math.pow(0.5, h / t);
    j.boudage *= reste(4); j.colere *= reste(6);
    for (const [n, t] of [["mesquinerie", 12], ["malice", 12], ["tendresse", 48]]) { const r = repos()[n]; j[n] = r + (j[n] - r) * reste(t); }
    if (h > 2) silence = 0;
    if (h >= 20) j.tendresse = borne(j.tendresse + 25);
    if (h >= 72 && caractere() !== "militaire") j.boudage = Math.max(j.boudage, 15);
    if (brouille && j.colere < VEXEE && j.boudage < VEXEE) brouille = false; // le temps a suffi
    j.colere = Math.max(j.colere, SOURDE * rancune());
  })();

  const api = {
    // Du temps de jeu passe (minutes). calme : rien de spécial ; autres : tu parles à d'autres qu'elle
    temps(min, { calme = true, autres = false } = {}) {
      vu = maintenant();
      if (!(min > 0)) return;
      const avant = silence;
      silence += min;
      const compte = Math.max(0, silence - Math.max(SILENCE_OK, avant));
      if (compte) {
        if (!raison || raison.type !== "silence" || j.boudage < 1) raison = { type: "silence", texte: "tu m'as ignorée pendant des heures" };
        ajouter("boudage", compte);
      }
      if (autres) { aCote += min; ajouter("mesquinerie", 1.2 * min); if (aCote >= 12) cause = { type: "autres", at: vu }; } else { aCote = Math.max(0, aCote - min); vers("mesquinerie", 0.25 * min); }
      const fond = SOURDE * rancune(); // une colère qui ne passe qu'avec les heures
      j.colere = j.colere > fond ? Math.max(fond, j.colere - 0.5 * min) : Math.min(fond, j.colere + 2 * min);
      if (calme && j.colere < VEXEE && j.boudage < VEXEE && j.malice < 60) ajouter("malice", 0.7 * min * (j.tendresse >= repos().tendresse ? 1.3 : 1));
      vers("tendresse", 0.2 * min);
      if (j.malice > repos().malice && sobre()) vers("malice", min);
      suite();
    },
    // Tu lui parles (avec son nom, ou au doigt) : tout redescend
    parle() {
      silence = 0; aCote = 0;
      j.boudage *= 0.35;
      ajouter("tendresse", 4);
      if (maintenant() - blague < 90e3) ajouter("malice", 8);
      suite();
    },
    // Tu réponds à sa question. humeur : l'effet écrit avec la réponse (de −3 à +3)
    repond(humeur, texte) {
      silence = 0;
      j.boudage *= 0.5;
      if (humeur > 0) { ajouter("tendresse", 7 * humeur); ajouter("colere", -8 * humeur); }
      if (humeur < 0) { raison = { type: "reponse", texte }; ajouter("colere", 18 * -humeur); }
      if (maintenant() - blague < 90e3) ajouter("malice", 8);
      suite();
    },
    sansReponse(texte) { raison = { type: "question", texte }; ajouter("boudage", 14); suite(); },
    chut() {
      const t = maintenant();
      chuts = chuts.filter((x) => t - x < 4 * H1).concat(t);
      raison = { type: "chut", texte: "tu m'as fait taire une demi-heure" };
      ajouter("boudage", 20);
      if (chuts.length >= 2) ajouter("colere", 35);
      suite();
    },
    // « Pardon » suffit toujours
    pardon() {
      const etait = brouille;
      silence = 0; raison = null;
      j.boudage = 0; j.colere = 0;
      ajouter("tendresse", 6);
      if (etait) { brouille = false; reconciliation(); }
      garder();
    },
    blesse(texte) { raison = { type: "livree", texte }; j.colere = SOURDE; j.tendresse = 0; garder(); }, // ce qui ne se répare qu'avec les heures
    comble() { raison = cause = null; brouille = false; j.boudage = j.colere = 0; j.tendresse = Math.max(j.tendresse, 85); garder(); }, // tu viens de signer pour elle
    drague() { cause = { type: "drague", at: maintenant() }; ajouter("mesquinerie", 45); suite(); },
    nouveauVaisseau(x) { cause = { type: "vaisseau", x, at: maintenant() }; ajouter("mesquinerie", 25); suite(); },
    belAtterrissage() { ajouter("tendresse", 8); suite(); },
    repas() { ajouter("tendresse", 8); suite(); },

    // Le ton de sa prochaine phrase, parmi ceux qui ont des phrases (dispo). "" : neutre.
    ton(dispo) {
      if (sobre()) return "";
      const ok = (n) => dispo.includes(n);
      const voit = (n) => C().voit[n] ?? 1;
      const froid = 1 - Math.max(j.boudage, j.colere) / 115; // fâchée, elle cache le reste
      const poids = [["", 30 * Math.max(0.15, froid)]];
      for (const n of NOMS) {
        if (!ok(n)) continue;
        let p = (j[n] * j[n]) / 50 * voit(n);
        if (n === "malice" || n === "tendresse" || n === "mesquinerie") p *= Math.max(0.1, froid) * (j.colere >= FACHEE ? 0.4 : 1);
        if (n === "boudage" && j.boudage < VEXEE) p = 0;
        if (n === "colere" && j.colere < VEXEE) p = 0;
        if (n === "mesquinerie" && j.mesquinerie < 20) p = 0;
        poids.push([n, p]);
      }
      for (const [a, b] of MELANGES) if (ok(cleMix(a, b)) && j[a] >= 45 && j[b] >= 45) poids.push([cleMix(a, b), (j[a] + j[b]) * 0.7 * Math.min(voit(a), voit(b))]);
      // Pas deux fois de suite le même ton, sauf s'il est vraiment plein
      for (const p of poids) if (p[0] && p[0] === dernier) p[1] *= 0.45;
      const total = poids.reduce((s, p) => s + p[1], 0);
      let x = hasard() * total;
      for (const p of poids) { x -= p[1]; if (x <= 0) return p[0]; }
      return "";
    },
    // La phrase est dite : sa jauge se vide un peu
    dite(ton) {
      dernier = ton || "";
      if (!ton) return;
      for (const n of ton.split("+")) j[n] = borne(j[n] - VIDE[n] / (ton.includes("+") ? 1.5 : 1));
      if (ton.includes("malice")) blague = maintenant();
      garder();
    },
    // Un ton préparé d'avance est-il encore juste au moment de parler ?
    valable(ton) {
      if (!ton) return j.boudage < BOUDE && j.colere < FACHEE;
      return ton.split("+").every((n) => j[n] >= ({ boudage: VEXEE, colere: VEXEE, mesquinerie: 18 }[n] ?? 15)) && (j.colere < FACHEE || ton.includes("colere"));
    },
    niveauBoudage: () => (j.boudage >= 85 ? "plein" : j.boudage >= BOUDE ? "moyen" : "leger"),
    boude: () => j.boudage >= BOUDE || j.colere >= FACHEE,
    fachee: () => j.colere >= FACHEE,
    vexee: () => j.boudage >= 40 || j.colere >= 40,
    rouge: () => { const x = Math.max(j.colere / 75, j.boudage / 130); return x < 0.15 ? 0 : Math.min(1, x); }, // ce que son œil en montre (core/iris-oeil.js)
    froissee: () => j.boudage >= 12 || j.colere >= 12,
    amoureuse: () => aime() && j.tendresse >= 60 && !api.vexee(),
    // Tout repart du début : elle ne te connaît plus
    zero() { Object.assign(j, repos()); silence = grosse = blague = aCote = absence = 0; chuts = []; brouille = false; raison = cause = null; dernier = ""; garder(); },
    jalouse: () => j.mesquinerie >= 60 && j.tendresse >= 45 && !api.vexee(),
    raison: () => raison,
    // Ce qui la rend mesquine, tant que c'est frais (40 min) ; dit une fois, elle passe à autre chose
    cause: () => (cause && maintenant() - cause.at < 40 * 60e3 ? cause : null),
    causeDite() { cause = null; aCote = 0; },
    silence: () => silence,
    absence: () => absence,
    // Pour l'IA locale, en mots seulement
    enMots() {
      const l = [];
      if (j.colere >= FACHEE) l.push(caractere() === "militaire" ? "en colère, froide et polie" : "vraiment fâchée");
      else if (j.colere >= VEXEE) l.push("agacée");
      if (j.boudage >= BOUDE) l.push("tu boudes, tes phrases sont courtes"); else if (j.boudage >= VEXEE) l.push("un peu vexée");
      if (j.mesquinerie >= 50) l.push("mesquine et jalouse, tu lâches des piques");
      if (j.malice >= 55) l.push("d'humeur farceuse");
      if (j.tendresse >= 65) l.push(aime() ? "très affectueuse" : "de très bonne humeur"); else if (!l.length) l.push(aime() ? "de bonne humeur, tendre" : "calme");
      return l.join(", ") + (raison && api.froissee() ? ` (ce qui t'a vexée : ${raison.texte})` : "");
    },
    // Essais seulement (console de la démo) : jamais affiché
    essai: { lire: () => ({ ...j, silence, brouille }), mettre: (v) => { Object.assign(j, v); garder(); } },
  };
  return api;
}
