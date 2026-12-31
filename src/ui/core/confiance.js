// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// La confiance d'Iris : de méfiante à complète, au fil des heures de jeu, et ce que les choix faits dans la lettre y changent.
// Aucun chiffre n'est montré, nulle part : on devine où on en est à sa façon de parler. Elle obéit toujours, et les alertes
// passent toujours, quelle que soit sa confiance.
//  · Les heures comptent quand Star Citizen tourne, avec Iris allumée.
//  · Avant 35 % : elle répond juste aux demandes. Ses blagues commencent là, et ne partent plus.
//  · Elle ne devient amoureuse que par les choix, jamais avec le temps seul.
// Sans lien avec la page : l'heure et la sauvegarde sont données de l'extérieur, pour essayer 250 heures en un instant.
import { mem } from "./util.js";

// La montée : [heures, confiance]. Une seule table, tout le reste en dépend
export const COURBE = [[0, 0], [250, 1]];
export const BLAGUE = 0.35, QUESTIONS = 0.2, PLAFOND_LIVREE = 0.75;
// Ce que pèse chaque choix, en heures gagnées ou perdues. Le sixième décide de tout
export const POIDS = [5, 10, 20, 40, 60];
// Le passage n réagit à partir de tant de soirées ; une soirée compte à partir d'une heure de jeu
export const SOIREES = [0, 2, 4, 7, 10, 14];
const PLEIN = COURBE[COURBE.length - 1][0], NUIT = 6 * 3600e3, USURE = 60; // heures avant que sa colère s'use, une fois livrée
const neuf = () => ({ n: 1, min: 0, soirs: 0, jour: "", jourMin: 0, ouverts: 0, choix: [], quand: [], essais: 0, bloque: 0, blague: false, premiere: false, livre: false, signe: false, treve: "", cle: "", garant: "", vue: false, dit: {} });

export function creerConfiance({ lire, ecrire, maintenant = () => Date.now() }) {
  let e = { ...neuf(), ...(lire() || {}) };
  const garde = () => ecrire(e);
  const jourDe = (t) => new Date(t - NUIT).toDateString(); // une soirée finit à six heures du matin
  const courbe = (h) => {
    for (let i = 1; i < COURBE.length; i++) { const [a, x] = COURBE[i - 1], [b, y] = COURBE[i]; if (h <= b) return x + ((y - x) * (h - a)) / (b - a); }
    return 1;
  };
  const heures = () => e.min / 60;
  const part = () => Math.min(e.livre ? PLAFOND_LIVREE : 1, courbe(heures()));
  const mauvais = (n) => e.choix[n - 1] === 1, bon = (n) => e.choix[n - 1] === 0;
  const pris = () => { if (!e.blague && part() >= BLAGUE) e.blague = true; };

  const api = {
    // Du temps de jeu passe (minutes)
    temps(min) {
      if (!(min > 0)) return;
      const j = jourDe(maintenant());
      if (j !== e.jour) { e.jour = j; e.jourMin = 0; }
      const avant = e.jourMin;
      e.jourMin += min;
      if (avant < 60 && e.jourMin >= 60) { e.soirs++; if (api.reagit(e.ouverts + 1)) e.bloque++; }
      e.min = Math.min(PLEIN * 60, e.min + min);
      pris(); garde();
    },
    part,
    // Avant ses premières blagues : elle répond aux demandes, rien de plus
    sobre: () => !e.blague,
    questions: () => e.blague || part() >= QUESTIONS,
    // Sa toute première blague, une seule fois → vrai si c'est maintenant
    premiereBlague() { if (!e.blague || e.premiere || e.livre) return false; e.premiere = true; garde(); return true; },
    amoureuse: () => e.signe && !(mauvais(4) && mauvais(5)),
    attachee: () => e.signe && mauvais(4) && mauvais(5),
    livree: () => e.livre,
    signee: () => e.signe,
    treve() { if (e.livre) { e.treve = jourDe(maintenant()); garde(); } },
    enTreve: () => e.livre && e.treve === jourDe(maintenant()),
    // Livrée : ce qui lui reste de colère, de 1 à 0 en soixante heures. « Pardon » la calme jusqu'au lendemain
    colere: () => (!e.livre || api.enTreve() ? 0 : Math.max(0, 1 - heures() / USURE)),
    etape: () => Math.min(3, Math.floor(part() / 0.25 + 1e-9)), // livrée : quatre temps, du plus froid au plus proche
    calmee: () => mauvais(3), menti: () => mauvais(4), sansElias: () => mauvais(5), voixGardee: () => bon(5), luAvec: () => bon(1), luSans: () => mauvais(1),
    choix: (n) => e.choix[n - 1],
    // Le repos de ses jauges cachées (core/iris-jauges.js), et ce qui les remplit moins vite
    repos() {
      const doux = (api.calmee() ? 0.5 : 1) * (api.voixGardee() ? 1.3 : api.sansElias() ? 0.4 : 1);
      return { boudage: 0, colere: 0, mesquinerie: e.blague ? (e.livre ? 20 : 10) : 0, malice: e.blague ? 30 : 0, tendresse: api.amoureuse() ? (api.calmee() ? 50 : 62) : Math.min(55, 35 * part() * doux) };
    },
    frein: (nom) => (api.calmee() ? { mesquinerie: 0.35, tendresse: 0.6 }[nom] ?? 1 : api.sansElias() && nom === "tendresse" ? 0.5 : 1),

    // La lettre
    ouverts: () => e.ouverts,
    // Le passage qui attend son mot, et s'il réagit déjà
    actif: () => (e.ouverts < 6 && (!e.ouverts || e.choix[e.ouverts - 1] != null) ? e.ouverts + 1 : 0),
    attendChoix: () => (e.ouverts && e.choix[e.ouverts - 1] == null ? e.ouverts : 0),
    reagit: (n) => n >= 1 && n <= 6 && n === api.actif() && e.soirs >= SOIREES[n - 1],
    ouvre(n) { if (n !== api.actif()) return false; e.ouverts = n; e.essais = 0; e.bloque = 0; garde(); return true; },
    rate() { e.essais++; garde(); return e.essais; },
    essais: () => e.essais, // mauvaises réponses à la question en cours
    bloque: () => e.bloque, // soirées passées sans trouver le mot
    choisit(n, k) {
      if (e.ouverts !== n || e.choix[n - 1] != null) return false;
      e.choix[n - 1] = k; e.quand[n - 1] = maintenant();
      if (n < 6) e.min = Math.max(0, Math.min(PLEIN * 60, e.min + (k ? -1 : 1) * POIDS[n - 1] * 60));
      else if (k === 0) { e.signe = true; if (!api.attachee()) e.min = PLEIN * 60; e.blague = e.premiere = true; }
      else { e.livre = true; e.min = 0; e.blague = e.premiere = true; }
      pris(); garde();
      return true;
    },
    quand: (n) => e.quand[n - 1] || 0,
    // Un jour au moins est passé depuis ce choix
    lendemain: (n) => !!e.quand[n - 1] && jourDe(e.quand[n - 1]) !== jourDe(maintenant()),
    // Une phrase dite une seule fois par lecture → vrai la première fois
    une(k) { if (e.dit[k]) return false; e.dit = { ...e.dit, [k]: 1 }; garde(); return true; },
    dite: (k) => !!e.dit[k],
    cle: () => e.cle, poseCle(c) { e.cle = c; garde(); }, // ce qui ouvre la suite de l'histoire, trouvé avec le dernier mot
    garant: () => (e.signe ? e.garant : ""), poseGarant(nom) { e.garant = String(nom || ""); garde(); }, // ton nom, dans la case du bas
    lecture: () => e.n,
    vue: () => e.vue, voit() { if (!e.vue) { e.vue = true; garde(); } },
    // Repartir de zéro : les choix, les heures et les soirées. La lettre redevient des signes
    efface() { e = { ...neuf(), n: e.n + 1, vue: true }; garde(); },
    // Essais (démo) : jamais montré
    essai: { lire: () => ({ ...e, part: part() }), soiree() { e.soirs++; e.bloque++; e.jour = ""; garde(); }, demain() { e.quand = e.quand.map((t) => t && t - 864e5); e.treve = ""; api.essai.soiree(); }, heures(h) { e.min = Math.max(0, Math.min(PLEIN * 60, e.min + h * 60)); pris(); garde(); } },
  };
  return api;
}

export const CONF = creerConfiance({ lire: () => mem.get("iris.mara", null), ecrire: (v) => mem.set("iris.mara", v) });
