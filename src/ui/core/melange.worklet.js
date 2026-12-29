// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Mélange envoyé dans Discord (communication externe) : ton micro, Iris et la radio, la musique de Spotify.
// Ta voix est prioritaire : dès que tu parles, Iris et la radio baissent, puis remontent doucement. La musique baisse un peu quand
// toi ou un équipier parlez vraiment (réglage « efface »). Le micro passe avec 40 ms de retard pour ne jamais couper un début de mot.
// Entrée 0 : micro ; entrée 1 : voix d'Helm (Iris, radio) ; musique : blocs PCM 16 bits stéréo 48 kHz (port).
const SRC = 48000, TAMPON = SRC * 3; // trois secondes de place
// La musique part avec 0,3 s d'avance : un ralentissement de Helm plus court ne s'entend pas. Au-delà de 1,2 s, on rattrape
const RESERVE = SRC * 0.3, TROP = SRC * 1.2, FONDU = SRC * 0.005;
const EFFACE = { moi: 0.5, eux: 0.65 }; // ce qui reste de la musique quand tu parles, quand un équipier parle

class Melange extends AudioWorkletProcessor {
  constructor() {
    super();
    this.r = { musique: false, nivMusique: 0.65, nivIris: 0.9, autres: false, efface: true };
    this.L = new Float32Array(TAMPON); this.R = new Float32Array(TAMPON);
    this.w = 0; this.lu = 0; this.pret = false; // écrits et lus, en échantillons (compteurs)
    this.moy = RESERVE; this.ecart = 0; this.gLu = 0; this.saut = false; // réserve moyenne, écart de vitesse, fondu de lecture, rattrapage demandé
    this.vide = 0; this.coupures = 0; this.sauts = 0; this.rMin = Infinity; this.rMax = 0;
    this.retard = new Float32Array(Math.round(sampleRate * 0.04)); this.ri = 0;
    this.env = 0; this.fond = 0.003; this.tenu = 0; this.debut = 0;
    this.creux = []; this.creuxN = 0; this.creuxMin = Infinity;
    this.dit = 0; this.ditEux = 0; this.basMoi = 0; this.basEux = 0;
    this.gMus = 0; this.gEff = 1; this.gVoix = 1; this.gMic = 0.05;
    const c = (t) => 1 - Math.exp(-1 / (sampleRate * t)); // en combien de secondes un volume rejoint le suivant
    this.k = { vite: c(0.03), lent: c(0.45), coupe: c(0.008), descend: c(0.15), remonte: c(1.2) };
    this.n = 0; this.crete = 0;
    this.port.onmessage = (e) => { if (e.data.pcm) this.recoit(new Int16Array(e.data.pcm)); else Object.assign(this.r, e.data); };
  }
  recoit(p) {
    // Réserve vidée il y a moins de deux secondes : une coupure qui s'est entendue. Plus longtemps : c'était une pause
    if (this.vide) { if (this.vide < sampleRate * 2) this.coupures++; this.vide = 0; }
    for (let i = 0; i + 1 < p.length; i += 2) { const k = this.w % TAMPON; this.L[k] = p[i] / 32768; this.R[k] = p[i + 1] / 32768; this.w++; }
    const reserve = this.w - this.lu;
    if (reserve > TAMPON - SRC * 0.2) { this.lu = this.w - RESERVE; this.gLu = 0; this.sauts++; } // plus de place : sans attendre
    else if (this.pret && reserve > TROP) this.saut = true;
    // Elle reprend là où elle s'était arrêtée : rien ne saute, et l'avance gagnée au passage sert au prochain ralentissement
    if (!this.pret && reserve >= RESERVE) { this.pret = true; this.moy = RESERVE; this.ecart = 0; this.gLu = 0; }
  }
  // Un échantillon de la musique (gauche, puis droite), avec fondu à chaque coupure. Entre deux échantillons : courbe cubique, qui
  // garde les aigus là où une simple droite les faisait trembler
  lit(pas) {
    const reste = this.w - this.lu;
    if (reste < 3) { this.pret = false; this.vide = 1; this.gLu = 0; this.a = this.b = 0; return; }
    if (this.saut) { this.gLu = Math.max(0, this.gLu - 1 / FONDU); if (!this.gLu) { this.saut = false; this.sauts++; this.lu = this.w - RESERVE; this.moy = RESERVE; } }
    else this.gLu = Math.min(1, this.gLu + 1 / FONDU, (reste - 3) / FONDU);
    const f = Math.floor(this.lu), k = this.lu - f, i = f % TAMPON;
    if (!k) { this.a = this.L[i] * this.gLu; this.b = this.R[i] * this.gLu; }
    else {
      const h = (i + TAMPON - 1) % TAMPON, j = (i + 1) % TAMPON, l = (i + 2) % TAMPON;
      const c = (T) => { const y = T[i], u = (T[j] - T[h]) / 2, v = (T[l] - y) / 2, d = y - T[j]; return (((2 * d + u + v) * k - 3 * d - 2 * u - v) * k + u) * k + y; };
      this.a = c(this.L) * this.gLu; this.b = c(this.R) * this.gLu;
    }
    this.lu += pas;
  }
  process(entrees, sorties) {
    const mic = entrees[0] && entrees[0][0], vL = entrees[1] && entrees[1][0], vR = (entrees[1] && entrees[1][1]) || vL;
    const oL = sorties[0][0], oR = sorties[0][1] || oL, N = oL.length, r = this.r, s1 = sampleRate;
    // Parles-tu ? Niveau du bloc comparé au bruit de fond, tenu 0,6 s entre deux mots
    let s = 0;
    if (mic) for (let i = 0; i < N; i++) s += mic[i] * mic[i];
    const rms = Math.sqrt(s / N);
    this.env += (rms - this.env) * (rms > this.env ? 0.5 : 0.08);
    const on = this.env > Math.max(0.006, this.fond * 2.8);
    if (!on && !this.tenu) this.fond = this.env < this.fond ? this.fond * 0.9 + this.env * 0.1 : this.fond * 0.999 + this.env * 0.001;
    // Micro bruyant dès le départ : une voix retombe entre deux mots, un bruit jamais. Le plus petit niveau des trois dernières
    // secondes est donc du bruit de fond, même si Helm croyait entendre parler
    if (this.env < this.creuxMin) this.creuxMin = this.env;
    if ((this.creuxN += N) > s1 * 0.75) {
      this.creux.push(this.creuxMin); if (this.creux.length > 4) this.creux.shift();
      if (this.creux.length === 4) this.fond = Math.max(this.fond, Math.min(...this.creux));
      this.creuxN = 0; this.creuxMin = Infinity;
    }
    this.debut = on ? this.debut + N : 0;
    if (on && (this.tenu || this.debut > s1 * 0.012)) this.tenu = s1 * 0.6; else this.tenu = Math.max(0, this.tenu - N);
    const parle = this.tenu > 0;
    // La musique, elle, attend 0,3 s de vraie voix (un clic ne la touche pas), puis une seconde de silence avant de remonter
    this.dit = on ? Math.min(s1 * 0.5, this.dit + N) : Math.max(0, this.dit - N / 2);
    this.ditEux = r.autres ? this.ditEux + N : 0;
    this.basMoi = this.dit > s1 * 0.3 ? s1 : Math.max(0, this.basMoi - N);
    this.basEux = this.ditEux > s1 * 0.3 ? s1 : Math.max(0, this.basEux - N);
    const reste = r.efface === false ? 1 : this.basMoi ? EFFACE.moi : this.basEux ? EFFACE.eux : 1;
    const cMus = r.musique ? r.nivMusique : 0, cVoix = r.nivIris * (parle ? 0.3 : 1), cMic = parle ? 1 : 0.05;
    const { vite, lent, coupe, descend, remonte } = this.k, vEff = reste < this.gEff ? descend : remonte;
    // Les deux horloges ne sont pas les mêmes : la vitesse se corrige, mais très lentement (0,05 % au plus), et pas du tout tant
    // que la réserve moyenne reste à un dixième de seconde de sa valeur
    const reserve = this.w - this.lu;
    if (this.pret) {
      this.moy += (reserve - this.moy) * N / (s1 * 5);
      const e = this.moy - RESERVE, but = Math.sign(e) * Math.min(0.0005, Math.max(0, Math.abs(e) - SRC * 0.1) / (SRC * 200));
      this.ecart += (but - this.ecart) * N / (s1 * 3); if (!but && Math.abs(this.ecart) < 1e-6) this.ecart = 0;
      if (reserve < this.rMin) this.rMin = reserve; if (reserve > this.rMax) this.rMax = reserve;
    } else if (this.vide) this.vide += N;
    const pas = (SRC / s1) * (1 + this.ecart);
    for (let i = 0; i < N; i++) {
      this.gMus += (cMus - this.gMus) * vite;
      this.gEff += (reste - this.gEff) * vEff;
      this.gVoix += (cVoix - this.gVoix) * (cVoix < this.gVoix ? vite : lent);
      this.gMic += (cMic - this.gMic) * (cMic > this.gMic ? coupe : lent);
      const m = this.retard[this.ri]; this.retard[this.ri] = mic ? mic[i] : 0; this.ri = (this.ri + 1) % this.retard.length;
      let a = m * this.gMic, b = a;
      if (vL) { a += vL[i] * this.gVoix; b += vR[i] * this.gVoix; }
      if (this.pret) { this.lit(pas); const gm = this.gMus * this.gEff; a += this.a * gm; b += this.b * gm; }
      // Jamais de saturation dure
      oL[i] = Math.abs(a) < 0.7 ? a : Math.sign(a) * (0.7 + 0.3 * Math.tanh((Math.abs(a) - 0.7) / 0.3));
      oR[i] = Math.abs(b) < 0.7 ? b : Math.sign(b) * (0.7 + 0.3 * Math.tanh((Math.abs(b) - 0.7) / 0.3));
      const p = Math.abs(oL[i]); if (p > this.crete) this.crete = p;
    }
    // Musique retirée : elle s'est éteinte en douceur, la réserve repart de zéro
    if (!r.musique && this.gMus < 0.001 && this.w !== this.lu) { this.pret = this.saut = false; this.lu = this.w; this.vide = 0; }
    if ((this.n += N) > s1 / 10) {
      const ms = (x) => Math.round((x / SRC) * 1000);
      this.port.postMessage({ parle, crete: this.crete, coupures: this.coupures, sauts: this.sauts, rMin: this.rMin === Infinity ? null : ms(this.rMin), rMax: ms(this.rMax) });
      this.n = 0; this.crete = 0; this.rMin = Infinity; this.rMax = 0;
    }
    return !this.r.fin; // communication coupée : le navigateur peut oublier ce mélangeur
  }
}
registerProcessor("helm-melange", Melange);
