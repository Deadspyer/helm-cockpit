// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Découpage du son en phrases, d'après son volume : le micro (ear.js) et le salon Discord (oreille-discord.js).
// Le son arrive par blocs de 64 ms, à 16 kHz.
export function volume(x) {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, x.length));
}

// fond : bruit de fond supposé au départ
export function decoupeur(fond) {
  let parle = false, blocs = [], avant = [], calme = 0, voix = 0, debut = 0, entre = 0, reste = 0, parole = 0;
  return {
    get parle() { return parle; },
    // Force de ta voix connue (ear.js) : en dessous d'« entre » une phrase ne commence pas, en dessous de « reste » c'est du silence
    // Détecteur de voix (bruit.js) : en dessous de « p », le bloc n'est que du bruit, si fort soit-il
    regle(e, r, p = 0) { entre = e; reste = r; parole = p; },
    raz() { parle = false; blocs = []; avant = []; },
    // Un bloc, son volume et ses chances d'être une voix (0 à 1) → la phrase, quand elle est finie : { blocs, duree (secondes), debut, fin } ; sinon null
    bloc(x, v, chance = 1) {
      // Seuil bas : un micro réglé à ~20 % dans Windows donne une voix faible
      const on = v > Math.max(0.006, fond * 2.6, entre) && !(chance < parole);
      if (!parle) {
        // Bruit de fond suivi lentement (descend vite, monte lentement)
        fond = v < fond ? fond * 0.9 + v * 0.1 : fond * 0.995 + v * 0.005;
        avant.push(x); if (avant.length > 5) avant.shift();
        voix = on ? voix + 1 : 0;
        if (voix >= 2) { parle = true; blocs = avant; avant = []; calme = 0; debut = Date.now() - blocs.length * 64; }
        return null;
      }
      blocs.push(x);
      calme = on || (v > Math.max(0.0045, fond * 1.8, reste) && !(chance < parole * 0.6)) ? 0 : calme + 1;
      const duree = blocs.reduce((a, b) => a + b.length, 0) / 16000;
      if (calme < 9 && duree <= 12) return null; // finie après ~0,55 s de silence, ou coupée si elle est trop longue
      const phrase = { blocs, duree, debut, fin: Date.now() - calme * 64 };
      parle = false; blocs = []; voix = 0;
      return phrase;
    },
  };
}
