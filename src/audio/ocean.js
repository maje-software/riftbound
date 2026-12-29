// Short rigging, surf, diving and creature sounds, routed through the existing effects and ambience buses.
const clamp = (x) => Math.max(0, Math.min(1, x));
function voice(a, t, dur, level, bus, start, end, type, attack = 0.022, q = 1) {
  const { ac } = a;
  const osc = type !== 'wind',
    src = osc ? ac.createOscillator() : ac.createBufferSource();
  const out = ac.createGain();
  if (!osc) {
    src.buffer = a.buffer;
    src.loop = true;
  } else src.type = type;
  const carrier = osc ? src : ac.createBiquadFilter();
  if (!osc) {
    carrier.type = 'bandpass';
    carrier.Q.value = q;
    src.connect(carrier);
  }
  carrier.frequency.setValueAtTime(start, t);
  carrier.frequency.exponentialRampToValueAtTime(end, t + dur);
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), t + Math.min(attack, dur * 0.45));
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  carrier.connect(out);
  out.connect(a[bus]);
  src.onended = () => {
    out.disconnect();
    src.disconnect();
    if (!osc) carrier.disconnect();
  };
  src.start(t);
  src.stop(t + dur + 0.015);
  return carrier;
}
export function seaSound(a, key, at = a.ac.currentTime, bus = 'fx') {
  const ping = (f, end, d, v, delay = 0, type = 'sine', attack) => voice(a, at + delay, d, v, bus, f, end, type, attack);
  const air = (f, end, d, v, delay = 0, attack = 0.03, q) => voice(a, at + delay, d, v, bus, f, end, 'wind', attack, q);
  switch (key) {
    case 'sea-cannon':
      air(2100, 140, 0.38, 0.83, 0, 0.006);
      air(270, 46, 1.43, 0.88, 0.02, 0.061);
      ping(165, 29, 0.76, 0.23, 0, 'triangle', 0.008);
      ping(87, 35, 1.08, 0.18, 0.025);
      air(430, 83, 0.86, 0.34, 0.26, 0.18);
      break;
    case 'sea-break':
      for (let i = 0; i < 6; i++) air(3100 - i * 370, 180, 0.28, 0.41, i * 0.045, 0.004);
      ping(103, 31, 0.69, 0.18, 0, 'triangle');
      air(1100, 145, 1, 0.62, 0.17, 0.09);
      break;
    case 'sea-grapple':
      air(970, 2100, 0.43, 0.45);
      for (let i = 0; i < 6; i++) ping(870 + i * 151, 142, 0.135, 0.05, i * 0.06, 'triangle');
      ping(225, 48, 0.36, 0.18, 0.28, 'triangle');
      break;
    case 'sea-steel':
      air(2500, 900, 0.25, 0.52);
      ping(1730, 1430, 0.32, 0.047);
      ping(2150, 1935, 0.18, 0.04, 0.012);
      break;
    case 'sea-keel':
      ping(92, 39, 0.47, 0.13, 0, 'triangle');
      air(240, 73, 0.64, 0.65);
      air(980, 151, 0.74, 0.4, 0.075);
      for (let j = 0; j < 4; j++) ping(114 + j * 19, 64 + j * 2, 0.14, 0.035, j * 0.096, 'triangle');
      break;
    case 'sea-hit':
      air(620, 70, 0.71, 0.55);
      ping(133, 45, 0.38, 0.137, 0, 'triangle', 0.004);
      ping(286, 120, 0.64, 0.025, 0.06);
      break;
    case 'sea-sail':
      air(240, 2300, 1.6, 0.46, 0, 0.31);
      air(3000, 520, 1, 0.34, 0.27);
      ping(128, 37, 0.6, 0.09, 0.12, 'triangle');
      break;
    case 'sea-rig':
      for (let j = 0; j < 4; j++) {
        ping(340 - j * 38, 128, 0.1, 0.048, j * 0.062, 'triangle');
        air(4700, 910, 0.11, 0.23, j * 0.062);
      }
      ping(150, 61, 0.38, 0.085, 0.19);
      break;
    case 'sea-entry':
    case 'sea-emerge':
      air(380, 4250, 0.66, 0.72);
      air(5400, 210, 1.28, 0.48, 0.07, 0.12);
      ping(key === 'sea-entry' ? 185 : 59, key === 'sea-entry' ? 38 : 135, 0.45, 0.12);
      for (let i = 0; i < 8; i++) air(2900 + i * 143, 810, 0.18, 0.25, 0.2 + 0.073 * i);
      break;
    case 'sea-dive':
      air(970, 94, 1.65, 0.71, 0, 0.14);
      ping(142, 34, 1.17, 0.14, 0, 'sine', 0.14);
      ping(426, 91, 1.1, 0.014, 0.11);
      break;
    case 'sea-surge':
      air(110, 1690, 0.58, 0.42, 0, 0.08);
      ping(70, 241, 0.46, 0.058);
      break;
    case 'sea-lance':
      ping(680, 57, 0.195, 0.058, 0, 'triangle', 0.005);
      air(1900, 360, 0.245, 0.28);
      ping(170, 64, 0.17, 0.075, 0.075);
      break;
    case 'sea-pulse':
      ping(240, 31, 1.1, 0.21);
      air(1550, 85, 1.2, 0.58);
      for (let j = 0; j < 3; j++) ping(811, 788, 0.73, 0.047 / (j + 1), j * 0.27);
      break;
    case 'sea-volts':
      for (let j = 0; j < 7; j++) {
        air(4700, 620, 0.11, 0.38, j * 0.08);
        ping(138 + j * 40, 620, 0.13, 0.035, j * 0.08, 'sawtooth');
      }
      break;
    case 'sea-bite':
      air(178, 1400, 0.63, 0.49, 0, 0.21);
      ping(85, 44, 0.44, 0.12, 0.19, 'triangle');
      break;
    case 'sea-crush':
      for (let j = 0; j < 3; j++) {
        ping(88, 37, 0.58, 0.125, 0.28 * j);
        air(280, 72, 0.49, 0.5, 0.28 * j);
      }
      break;
    case 'sea-conch':
    case 'sea-pearl': {
      // The short shell response trails through the flooded halls. The temple adds a glassy strike.
      const pearl = key === 'sea-pearl';
      const root = pearl ? 178 : 113;
      for (const partial of [1, 2.05, 3.12]) {
        ping(root * partial * 0.83, root * partial, 1.75, 0.087 / partial, 0, 'sine', 0.22);
        ping(root * partial, root * partial * 0.97, 1.34, 0.032 / partial, 0.42, 'sine', 0.09);
      }
      air(560, 111, 1.52, 0.34, 0, 0.27, 3);
      if (pearl) {
        ping(1130, 985, 2.44, 0.075, 0.03);
        ping(2122, 2117, 1.75, 0.049, 0.04);
      }
      break;
    }
    case 'sea-treasure':
    case 'sea-fall':
      air(510, 74, 0.63, 0.33);
      ping(540, 210, 0.24, 0.05);
      if (key === 'sea-treasure') {
        ping(1560, 1510, 1.49, 0.055, 0.15);
        ping(2910, 2890, 0.8, 0.18, 0.19);
      }
      break;
    case 'sea-roar':
    case 'sea-defeat':
    case 'sea-awaken':
    case 'sea-fury': {
      const long = key === 'sea-awaken' || key === 'sea-defeat',
        d = long ? 3.4 : 1.16,
        down = key === 'sea-defeat';
      for (const [i, h] of [1, 1.048, 1.96, 3.09].entries()) {
        const base = (down ? 69 : 48) * h;
        const o = ping(base, 28 * h, d, 0.134 / (1 + i * 0.69), i * 0.019, i % 2 ? 'triangle' : 'sine', 0.13);
        for (let j = 1; j < 22; j++)
          o.frequency.exponentialRampToValueAtTime(
            base * (1 + 0.54 * Math.sin(j * 0.18) + 0.078 * Math.sin(j * 2.1)),
            at + (d * j) / 23 + 0.06,
          );
      }
      if (key === 'sea-fury') {
        for (let j = 0; j < 5; j++) {
          air(1300, 161, 0.31, 0.62, j * 0.125, 0.012, 2);
          ping(245, 62, 0.16, 0.054, j * 0.125, 'sawtooth');
        }
      }
      air(210, 53, d, 0.96, 0, 0.28);
      air(495, 110, d * 0.71, 0.45, 0.18, 0.21, 3);
      break;
    }
    case 'sea-stroke':
      air(360, 1270, 0.32, 0.22, 0, 0.1);
      air(990, 193, 0.48, 0.19, 0.12, 0.05);
      break;
    case 'sea-current':
      for (let i = 0; i < 3; i++) air(1600 + i * 310, 620, 0.29, 0.17, 0.12 * i, 0.02, 2);
      break;
    case 'sea-deep':
      for (let j = 0; j < 3; j++) {
        const o = ping(145, 92, 2.75, 0.043 / (j + 1), j * 0.4, 'sine', 0.55);
        o.frequency.exponentialRampToValueAtTime(290, at + 0.86 + j * 0.4);
        o.frequency.exponentialRampToValueAtTime(254, at + 1.55 + j * 0.4);
      }
      break;
  }
}
// Two continuous filtered layers. The low current takes over from the wind as the listener descends.
export function oceanField(a, v, t = a.ac.currentTime) {
  const { ac } = a;
  if (!a.ocean && !v) return;
  if (!a.ocean) {
    a.ocean = [0, 1].map((i) => {
      const src = ac.createBufferSource(),
        filter = ac.createBiquadFilter(),
        amp = ac.createGain();
      filter.type = i ? 'bandpass' : 'lowpass';
      filter.Q.value = i ? 0.63 : 1.8;
      amp.gain.value = 0;
      src.buffer = a.buffer;
      src.loop = true;
      src.playbackRate.value = i ? 0.87 : 0.54;
      src.connect(filter);
      filter.connect(amp);
      amp.connect(a.ambience);
      src.start();
      return { src, amp, filter };
    });
  }
  if (!v) {
    for (const { src, amp } of a.ocean) {
      amp.gain.setTargetAtTime(0, t, 0.13);
      src.stop(t + 0.88);
    }
    a.ocean = null;
    a.nextMarine = a.strokeAt = 0;
    return;
  }
  const depth = clamp((v?.metres || 0) / 135),
    sub = clamp((v?.metres || 0) / 7),
    speed = clamp(Math.hypot(v.vx, v.vy, v.vz * 8) / (v.swim ? 340 : 1150));
  for (const [i, { amp, filter }] of a.ocean.entries()) {
    filter.frequency.setTargetAtTime(i ? 2300 - 1850 * sub - 242 * depth : 182 - 110 * depth, t, 0.23);
    const level = i
      ? 0.078 + (0.27 * speed + 0.048 * Math.sin(t * 1.63)) * (1 - 0.68 * sub)
      : 0.12 + 0.18 * sub + 0.055 * Math.sin(t * 0.83);
    amp.gain.setTargetAtTime(level, t, 0.24);
  }
  if (v.swim && speed > 0.36 && !(a.strokeAt > t)) {
    a.strokeAt = t + 0.95 - 0.38 * speed;
    seaSound(a, sub > 0.45 ? 'sea-stroke' : 'sea-current', t, 'ambience');
  }
  if (a.nextMarine > t) return;
  a.nextMarine = t + 3.6 + Math.random() * 3;
  if (!v.swim) {
    const groan = voice(a, t, 0.98, 0.025, 'ambience', 147, 61, 'triangle', 0.12);
    groan.frequency.exponentialRampToValueAtTime(206, t + 0.29);
    voice(a, t + 0.23, 0.88, 0.16, 'ambience', 625, 188, 'wind', 0.12, 4);
  } else if (depth > 0.5) seaSound(a, 'sea-deep', t, 'ambience');
  else if (v.floor === 12) seaSound(a, 'sea-current', t, 'ambience');
  else if (speed > 0.14) voice(a, t, 0.73, 0.21, 'ambience', 220, 820, 'wind', 0.12);
}
