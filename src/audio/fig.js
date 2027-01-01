// Barleycross field sounds. The same two loose brass bells identify Fig before and after the rescue.
export const figCues = {
  figTrail: 'fig.trail',
  figSnare: 'fig.snare',
  figBell: 'fig.bell',
  figBray: 'fig.bray',
  figBread: 'fig.bread',
  figSeed: 'fig.seed',
};

function harness({ mode, air }, at, pitch, level, distant = false) {
  const bite = distant ? 0.3 : 1;
  air(at, 0.059, 1900, 760, 0.35 * level * bite, 0.001);
  // Two closely spaced modes beat against each other as the clapper rebounds.
  for (const [ratio, gain, length] of [
    [1, 0.49, 0.85],
    [1.008, 0.22, 0.64],
    [1.57, 0.24, 0.49],
    [2.46, 0.14 * bite, 0.32],
    [3.87, 0.055 * bite, 0.21],
  ]) {
    const f = pitch * ratio;
    mode(at, length, f * 1.006, f, gain * level, distant ? 0.014 : 0.003, 4.6);
  }
}

function scatter({ random, air, mode }, start, span, count, gain) {
  for (let i = 0; i < count; i++) {
    const u = (i + random()) / count;
    const at = start + span * u * u;
    const f = 1150 + 2600 * random();
    const g = gain * (0.5 + random()) * (1 - 0.78 * u);
    air(at, 0.013 + 0.03 * random(), f * 1.45, f * 0.61, 0.61 * g, 0.0007, 1.6);
    mode(at, 0.009 + 0.015 * random(), f, f * 0.64, 0.13 * g, 0.0007);
    if (i % 3 === 0) air(at + 0.037, 0.016, f, 900, 0.22 * g, 0.0005);
  }
}

// Constant-peak bandpass. The resonance of the muzzle stays put as the vocal pitch moves.
function resonance(rate, hz, width) {
  const w = (Math.PI * 2 * hz) / rate;
  const a = (Math.sin(w) * width) / (2 * hz);
  const gain = a / (1 + a),
    b = (2 * Math.cos(w)) / (1 + a),
    c = (a - 1) / (1 + a);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  return (x) => {
    const y = gain * (x - x2) + b * y1 + c * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    return (y1 = y);
  };
}

// A rising, breathy intake breaks off abruptly. The slower, open call runs out of air in uneven pulses.
function bray({ air, random }, out, rate) {
  air(0, 0.35, 970, 2440, 0.28, 0.054);
  air(0.405, 0.32, 1460, 380, 0.39, 0.072);
  air(1.12, 0.32, 880, 233, 0.23, 0.035);
  for (const inhale of [true, false]) {
    const start = Math.round((inhale ? 0.032 : 0.485) * rate);
    const n = Math.round((inhale ? 0.404 : 0.781) * rate);
    const throat = resonance(rate, inhale ? 415 : 645, inhale ? 180 : 235);
    const nose = resonance(rate, inhale ? 1650 : 982, 260);
    const rasp = resonance(rate, inhale ? 2380 : 1950, 380);
    let phase = 0,
      pitch = 0,
      strength = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      if (i % 24 === 0) {
        const t = i / rate;
        const rise = Math.min(t / (inhale ? 0.115 : 0.052), 1);
        const release = Math.min(1, (n - i) / (rate * (inhale ? 0.056 : 0.23)));
        const quaver = Math.sin(48 * t + Math.sin(19 * t));
        const hz = inhale ? 195 + 246 * rise - 116 * u ** 4 : 199 + 55 * rise - 153 * u ** 0.7 + 13 * Math.sin(12 * t);
        pitch = (hz * (0.993 + 0.014 * random() + 0.029 * quaver)) / rate;
        strength = rise * release * (0.9 + 0.1 * quaver) * (inhale ? 0.77 : 1);
      }
      phase += pitch;
      const p = phase % 1;
      const fold =
        p < 0.42 ? Math.sin((Math.PI * p) / 0.42) : p < 0.55 ? -1.78 * Math.sin((Math.PI * (p - 0.42)) / 0.13) : 0;
      // Alternating strong and weak cycles give the low call its rough, almost broken edge.
      const pressure = fold * (inhale ? 1 : Math.floor(phase) % 2 ? 0.63 : 1.1);
      const voice = pressure + (random() - 0.5) * (inhale ? 0.43 : 0.3 + u * 0.47);
      const sound = throat(voice) + 0.71 * nose(voice) + 0.41 * rasp(voice);
      out[start + i] += strength * (0.72 * sound + 0.085 * pressure);
    }
  }
}

export function figSound(type, kit, out, rate) {
  const { mode, air, thud, random } = kit;
  switch (type) {
    case 'trail':
      air(0, 0.53, 760, 2680, 0.42, 0.131);
      air(0.14, 0.57, 2540, 470, 0.55, 0.08);
      scatter(kit, 0.083, 0.43, 23, 0.22);
      harness(kit, 0.34, 784, 0.43, true);
      harness(kit, 0.502, 1063, 0.29, true);
      break;
    case 'bell':
      air(0, 0.26, 720, 310, 0.55, 0.02);
      harness(kit, 0.021, 784, 0.76);
      harness(kit, 0.077, 1063, 0.59);
      harness(kit, 0.194, 786, 0.38);
      harness(kit, 0.269, 1060, 0.18);
      break;
    case 'snare':
      air(0, 0.15, 430, 3150, 0.91, 0.071, 1.8);
      mode(0.024, 0.078, 92, 407, 0.34, 0.045, 0.7);
      air(0.087, 0.085, 4730, 640, 1.04, 0.0008);
      mode(0.089, 0.27, 490, 234, 0.48, 0.001);
      mode(0.089, 0.13, 1042, 485, 0.2, 0.001);
      air(0.125, 0.38, 2020, 350, 0.89, 0.087);
      thud(0.235, 1.13, 0.81);
      thud(0.363, 0.93, 0.63);
      scatter(kit, 0.34, 0.34, 14, 0.28);
      break;
    case 'bray':
      bray(kit, out, rate);
      break;
    case 'bread':
      air(0, 1.32, 255, 145, 1.12, 0.084);
      air(0.025, 0.94, 1370, 780, 0.17, 0.18);
      for (let i = 0; i < 21; i++) {
        const at = random() * 1.09;
        air(at, 0.021 + random() * 0.04, 1090 + random() * 3800, 590, 0.16 + random() * 0.21, 0.001);
      }
      // The crust gives way twice. A soft pull and falling crumbs follow the sharp edges.
      for (const at of [0.34, 0.478]) {
        air(at, 0.113, 2750, 650, 0.59, 0.003);
        mode(at, 0.089, 394, 144, 0.22, 0.002);
        scatter(kit, at, 0.106, 13, 0.33);
      }
      air(0.48, 0.42, 570, 110, 0.67, 0.079);
      scatter(kit, 0.622, 0.44, 11, 0.18);
      break;
    case 'seed':
      air(0, 0.43, 440, 1800, 0.39, 0.096);
      scatter(kit, 0.074, 0.52, 47, 0.31);
      scatter(kit, 0.191, 0.49, 25, 0.21);
      // A sparrow picks up the sound, then a quieter one answers from the hedge.
      for (const [at, f, g] of [
        [0.37, 2340, 0.21],
        [0.5, 2540, 0.15],
        [0.808, 2160, 0.128],
        [0.976, 2300, 0.087],
      ]) {
        mode(at, 0.076, f * 0.76, f * 1.21, g, 0.021, 1.08);
        mode(at + 0.044, 0.081, f * 1.25, f * 0.91, g * 0.71, 0.009, 2.6);
        air(at, 0.136, f, f / 2, g * 0.86, 0.019, 3.6);
      }
      break;
  }
}
