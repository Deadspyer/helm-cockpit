// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Clips : la copie de ce que dit Iris et de la radio, avec l'heure de chaque bloc. Le silence n'est pas envoyé
const BLOC = 1024;
class Prise extends AudioWorkletProcessor {
  constructor() { super(); this.g = new Float32Array(BLOC); this.d = new Float32Array(BLOC); this.n = 0; this.t = 0; this.plein = false; }
  process([e]) {
    const l = e && e[0], r = e && (e[1] || e[0]), k = l ? l.length : 128; if (!this.n) this.t = currentTime;
    for (let i = 0; i < k; i++) { const a = l ? l[i] : 0, b = r ? r[i] : 0; if (a || b) this.plein = true; this.g[this.n + i] = a; this.d[this.n + i] = b; }
    this.n += k;
    if (this.n >= BLOC) { if (this.plein) { const g = this.g.slice(), d = this.d.slice(); this.port.postMessage({ g, d, t: this.t }, [g.buffer, d.buffer]); } this.n = 0; this.plein = false; }
    return true;
  }
}
registerProcessor("helm-clips", Prise);
