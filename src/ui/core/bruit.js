// Helm © 2026 Deadspyer. Tous droits réservés. Licence : LICENCE.txt
// Y a-t-il une voix dans le micro ? RNNoise (vendor/rnnoise) répond, sur ce PC : un clavier, un clic ou un ventilateur n'en est pas une.
// Le nettoyage du son reste celui de Chromium, aussi bon pour Whisper. RNNoise travaille à 48 kHz : le son du micro (16 kHz) y est monté.
const N = 160, K = 49, M = Math.ceil(K / 3); // 10 ms à 16 kHz ; longueur du filtre de montée
const F = Float32Array.from({ length: K }, (_, i) => { const x = i - (K - 1) / 2, c = 7400 / 48000; return (x ? Math.sin(2 * Math.PI * c * x) / (Math.PI * x) : 2 * c) * (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (K - 1))) * 3 * 32767; });

export async function detecteur(octets = null) {
  let e = null;
  const { instance } = await WebAssembly.instantiate(octets || (await (await fetch("helm://rnnoise/rnnoise.wasm")).arrayBuffer()), { env: {
    emscripten_memcpy_big: (d, s, n) => { new Uint8Array(e.memory.buffer).copyWithin(d, s, s + n); return d; },
    emscripten_resize_heap: (n) => { try { e.memory.grow(Math.ceil((n - e.memory.buffer.byteLength) / 65536)); return 1; } catch { return 0; } },
    __assert_fail: () => { throw new Error("RNNoise s'est arrêté"); },
  } });
  e = instance.exports; e.emscripten_stack_init(); e.__wasm_call_ctors();
  const st = e.rnnoise_create(0), dans = e.malloc(1920), hors = e.malloc(1920);
  if (!st || !dans || !hors || e.rnnoise_get_frame_size() !== 3 * N) throw new Error("RNNoise ne démarre pas");
  let a = new Float32Array(M); // la fin du son d'avant, puis ce qui n'a pas encore fait 10 ms
  return {
    // Un bloc de son → les chances qu'il y ait une voix dedans, de 0 à 1
    passe(x) {
      const b = new Float32Array(a.length + x.length); b.set(a); b.set(x, a.length);
      let i = M, chance = 0;
      for (; i + N <= b.length; i += N) {
        const h = new Float32Array(e.memory.buffer, dans, 3 * N);
        for (let n = 0; n < N; n++) for (let p = 0; p < 3; p++) { let s = 0; for (let k = p, j = i + n; k < K; k += 3, j--) s += F[k] * b[j]; h[3 * n + p] = s; }
        chance = Math.max(chance, e.rnnoise_process_frame(st, hors, dans));
      }
      a = b.slice(i - M);
      return chance;
    },
  };
}
