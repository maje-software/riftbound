// The post cranes, two kinds of trap and three materials the fledgling can recognise by ear.
export const postCues = {
  postCall: 'post.call',
  postFlight: 'post.flight',
  postMoon: 'post.moon',
  postSun: 'post.sun',
  postWing: 'post.wing',
  postSlip: 'post.slip',
  postSeal: 'post.seal',
  postClip: 'post.clip',
  postWire: 'post.wire',
};

export const isChime = (name) => name === 'postMoon' || name === 'postSun' || name === 'postWing';

// A brief, uneven whistle from the chick. The adult answers with a lower
// double reed sound. The breath underneath keeps the full release in the buffer.
function cry({ air, random, wave }, out, rate, at, len, pitch, level, adult = false) {
  air(at, len + 0.06, pitch * 2.5, pitch, 0.44 * level, 0.035, 1.5);
  const n = Math.round(rate * len),
    start = Math.round(rate * at),
    mask = wave.length - 1;
  let phase = 0,
    step = 0,
    gain = 0;
  for (let i = 0; i < n; i++) {
    if (i % 24 === 0) {
      const u = i / n,
        t = i / rate,
        rise = Math.min(1, u * 5);
      const flutter = Math.sin(t * (adult ? 113 : 76) + 0.5 * Math.sin(39 * t));
      const f = pitch * (0.64 + 0.49 * rise - (adult ? 0.46 : 0.32) * u * u + 0.03 * flutter + 0.019 * random());
      step = (f * wave.length) / rate;
      gain = level * rise * Math.min(1, (1 - u) * 3.8) * (0.84 + 0.16 * flutter);
    }
    phase += step;
    const reed = wave[phase & mask] + (adult ? 0.71 : 0.23) * wave[(2 * phase) & mask] + 0.18 * wave[(3 * phase) & mask];
    out[start + i] += gain * (0.41 * reed + (adult ? 0.16 * wave[(phase * 0.5) & mask] : 0));
  }
}

// Irregular little creases make distinct feather and paper sounds at different speeds.
function rustle({ air, random }, at, len, pitch, level) {
  air(at, len, pitch * 0.48, pitch, level, len * 0.32);
  for (let i = 0; i < 13; i++) {
    const t = (i + random()) / 13,
      f = pitch * (0.84 + 0.72 * random());
    air(at + t * len, 0.013 + 0.031 * random(), f, f * 0.34, (1 - t * 0.5) * level * 0.79, 0.0008, 1.35);
  }
}

export function postSound(type, kit, out, rate) {
  const { air, mode, ring, wood, thud, roar } = kit;
  switch (type) {
    case 'call':
      cry(kit, out, rate, 0, 0.24, 1390, 0.84);
      cry(kit, out, rate, 0.32, 0.34, 1150, 0.93);
      break;
    case 'flight':
      for (const at of [0, 0.325, 0.703]) {
        const g = 1 - at * 0.58;
        air(at, 0.31, 580, 123, 2.6 * g, 0.093, 1.54);
        mode(at, 0.203, 172, 54, 0.45 * g, 0.085, 2.4);
        rustle(kit, at + 0.03, 0.18, 1730, 0.4 * g);
      }
      cry(kit, out, rate, 0.37, 0.19, 643, 0.74, true);
      cry(kit, out, rate, 0.598, 0.58, 537, 0.84, true);
      break;
    case 'moon':
      // Hammered plate. A pair of close modes beat after the clapper rebounds.
      ring(0, 428, 1.19, 0.84);
      mode(0.005, 1.34, 435, 431, 0.21, 0.007, 5);
      ring(0.084, 429, 0.74, 0.23);
      break;
    case 'sun':
      // Thin glass with a high, clear rim and a much shorter tap.
      air(0, 0.078, 4920, 1670, 0.31, 0.0009);
      mode(0, 1.025, 1165, 1151, 0.46, 0.002, 4.8);
      mode(0, 0.353, 2927, 2920, 0.108, 0.001);
      mode(0, 0.185, 5440, 5437, 0.071, 0.001);
      break;
    case 'wing':
      // Three pieces of hollow shell jostle together on their string.
      for (const [at, hz, g] of [
        [0, 741, 1],
        [0.053, 832, 0.63],
        [0.139, 719, 0.36],
      ]) {
        wood(at, 1.8, 0.54 * g);
        mode(at, 0.46, hz * 1.028, hz, 0.48 * g, 0.001, 4.2);
        mode(at, 0.22, hz * 1.76, hz * 1.72, 0.22 * g, 0.002);
        air(at + 0.016, 0.195, hz * 1.28, hz, 0.95 * g, 0.006, 6.4);
      }
      break;
    case 'slip':
      wood(0, 0.98, 0.72);
      wood(0.103, 0.79, 0.67);
      mode(0.013, 0.31, 582, 272, 0.25, 0.014, 3.8);
      mode(0.018, 0.28, 598, 240, 0.21, 0.016, 4.2);
      air(0.073, 0.27, 2700, 630, 0.52, 0.037);
      break;
    case 'seal':
      rustle(kit, 0, 0.18, 4020, 0.41);
      rustle(kit, 0.136, 0.21, 2530, 0.34);
      // A stamp lands flat, rocks once and lifts from the wax.
      thud(0.374, 1.21, 0.72);
      wood(0.37, 0.89, 0.91);
      ring(0.384, 1490, 0.26, 0.17);
      wood(0.461, 1.24, 0.18);
      air(0.576, 0.184, 940, 3660, 0.61, 0.04, 1.5);
      break;
    case 'clip':
      air(0, 0.18, 970, 4870, 0.72, 0.066, 1.7);
      mode(0.025, 0.146, 1980, 2760, 0.13, 0.068, 1.7);
      air(0.103, 0.094, 5210, 1020, 0.98, 0.0007);
      ring(0.108, 1471, 0.33, 0.89);
      wood(0.116, 1.4, 0.58);
      ring(0.191, 1710, 0.27, 0.25);
      break;
    case 'wire':
      air(0, 0.108, 2310, 6000, 0.89, 0.019);
      mode(0.027, 0.36, 968, 176, 0.56, 0.002, 4);
      mode(0.028, 0.26, 1950, 408, 0.19, 0.002);
      thud(0.103, 1.38, 0.86);
      roar(0.192, 1.12, 0.65, 0.74);
      roar(0.646, 1.48, 0.56, 0.42);
      break;
  }
}
