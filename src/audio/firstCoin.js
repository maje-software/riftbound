// A brief instrumental Hava Nagila refrain on a reed and a plucked bass, synthesised once per audio context.
const cache = new WeakMap();
export function firstCoin({ ac, fx }) {
  let b = cache.get(ac);
  if (!b) {
    const rate = ac.sampleRate,
      beat = 0.152;
    b = ac.createBuffer(1, Math.ceil(rate * 3.75), rate);
    const data = b.getChannelData(0);
    function note(pos, key, span, bass = false) {
      const dur = span * beat,
        offset = Math.round(pos * beat * rate),
        freq = 329.628 * Math.pow(2, key / 12);
      let phase = 0;
      for (let i = 0; i < dur * rate && offset + i < data.length; i++) {
        const t = i / rate;
        phase += ((2 * Math.PI * freq) / rate) * (1 - 0.018 * Math.exp(-80 * t) + 0.004 * Math.sin(t * 34));
        const env = Math.min(1, t / 0.012, (dur - t) / 0.04) * Math.exp(-(bass ? 13 : 3.4) * t);
        data[offset + i] +=
          env *
          (bass
            ? 0.106 * (Math.sin(phase) + 0.2 * Math.sin(2 * phase))
            : 0.108 * (Math.sin(phase) + 0.33 * Math.sin(3 * phase) + 0.11 * Math.sin(5 * phase) + 0.09 * Math.sin(2 * phase)));
      }
    }
    for (const [at, k, len] of [
      [0, 0, 2],
      [2, 0, 1],
      [3, 4, 1],
      [4, 1, 1],
      [5, 0, 1],
      [6, 4, 2],
      [8, 4, 1],
      [9, 7, 1],
      [10, 5, 1],
      [11, 4, 1],
      [12, 5, 2],
      [14, 5, 1],
      [15, 8, 1],
      [16, 7, 1],
      [17, 5, 1],
      [18, 4, 1],
      [19, 1, 1],
      [20, 0, 3],
    ])
      note(at, k, len);
    for (let j = 0; j <= 10; j++) note(j * 2, j % 2 ? -17 : -12, 1.8, true);
    cache.set(ac, b);
  }
  const src = ac.createBufferSource();
  src.buffer = b;
  src.connect(fx);
  src.onended = () => src.disconnect();
  src.start();
}
