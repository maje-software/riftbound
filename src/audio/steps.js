// Boot and hoof layers, post-normalisation levels and a short subterranean return.
const levels = {
  grass: 0.075,
  path: 0.122,
  cobble: 0.174,
  wood: 0.175,
  stone: 0.154,
  metal: 0.166,
  snow: 0.12,
  sand: 0.103,
  water: 0.158,
};
const material = (e) => (Object.hasOwn(levels, e.ground) ? e.ground : 'grass');
export const stepKey = (e) => (e.mount ? 'hoof.' : 'step.') + material(e) + (e.side < 0 ? '.left' : '');
export const stepLevel = (e) => levels[material(e)] * (e.mount ? 1.32 : 1);

// The mixer normalises each cached cue, so changing a recipe changes the timbre,
// while changing the level above controls the actual loudness at the speaker.
export function makeStep(type, hoof, { air, mode, wood, random, drops }) {
  const soft = ['grass', 'sand', 'snow'].includes(type);
  const heel = hoof ? 0.008 : 0.002;
  const toe = (hoof ? 0.081 : 0.047) + random() * 0.011;
  // Weight from compression of the sole rather than a bass drum.
  mode(heel, 0.121, soft ? 114 : 172, soft ? 70 : 94, 0.33, soft ? 0.015 : 0.005);
  air(heel, 0.139, soft ? 248 : 439, 132, 0.98, soft ? 0.023 : 0.009);
  if (hoof) {
    for (const at of [0, toe]) {
      const tilt = 0.91 + random() * 0.18;
      mode(at, 0.097, 365 * tilt, 280 * tilt, soft ? 0.18 : 0.43, 0.002);
      air(at, 0.079, soft ? 680 : 2140, 340, 0.98, soft ? 0.009 : 0.002);
    }
  }
  switch (type) {
    case 'grass':
      // Rounded leaf brush, no hard attack or pebbles.
      air(0, 0.172, 990, 380, 0.87, 0.027, 0.92);
      air(0.036, 0.132, 1570, 820, 0.31, 0.029, 1.3);
      air(0.081, 0.094, 580, 1210, 0.19, 0.028);
      break;
    case 'path':
      air(0, 0.128, 1610, 418, 0.71, 0.014);
      air(toe, 0.116, 1230, 590, 0.62, 0.014);
      for (let i = 0; i < 6; i++) {
        const at = toe * 0.6 + random() * 0.08;
        air(at, 0.024, 1320 + random() * 1910, 811, 0.18 + random() * 0.15, 0.002, 1.3);
      }
      break;
    case 'cobble':
      // Two compact leather slaps on hard fitted stone.
      for (const at of [heel, toe]) {
        const gain = at === heel ? 0.9 : 0.52;
        air(at, 0.056, 3150, 584, gain, 0.0015);
        mode(at, 0.09, 610, 417, gain * 0.3, 0.002);
        mode(at + 0.001, 0.054, 1140, 970, gain * 0.14, 0.001);
      }
      break;
    case 'stone':
      air(0.001, 0.092, 1930, 432, 1.04, 0.003);
      mode(0.005, 0.12, 292, 237, 0.33);
      air(toe, 0.099, 2780, 630, 0.48, 0.01, 1.2);
      break;
    case 'metal':
      air(0.003, 0.07, 2630, 1340, 0.8, 0.003);
      for (const pitch of [349, 691, 1195]) mode(0.004, 0.2, pitch + 19, pitch, 0.16, 0.002, 4.7);
      air(toe, 0.071, 1180, 575, 0.65, 0.004);
      break;
    case 'wood':
      wood(0, 0.86, 0.72);
      mode(0.008, 0.208, 165, 143, 0.43);
      mode(0.009, 0.151, 485, 462, 0.16);
      air(toe, 0.09, 660, 339, 0.73, 0.009);
      break;
    case 'snow':
      air(0, 0.211, 2500, 541, 1.18, 0.04);
      air(0.013, 0.157, 438, 990, 1.67, 0.046, 3.4);
      for (let i = 0; i < 9; i++) air(0.029 + random() * 0.091, 0.037, 4200, 1090, 0.18, 0.004, 2.1);
      break;
    case 'water':
      drops(0.014, 0.57, 6, 0.14);
      air(0.015, 0.22, 3655, 815, 0.9, 0.027);
      break;
    case 'sand':
      air(0.001, 0.162, 2350, 456, 0.62, 0.027);
      air(toe, 0.164, 1458, 349, 1.03, 0.041);
      break;
  }
}

// A single set of non-feedback taps per mixer keeps the tails alive after the
// boot sample ends. Only enclosed steps enter it, never weapons, dialogue or music.
export function caveReturn(ac, bus) {
  const send = ac.createGain();
  for (const [delay, volume, hz, pan] of [
    [0.093, 0.22, 2640, -0.55],
    [0.151, 0.14, 1750, 0.68],
    [0.239, 0.086, 1210, -0.28],
    [0.308, 0.045, 830, 0.41],
  ]) {
    const tap = ac.createDelay(0.35),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain();
    tap.delayTime.value = delay;
    filter.frequency.value = hz;
    gain.gain.value = volume;
    send.connect(tap).connect(filter).connect(gain);
    if (ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      gain.connect(p).connect(bus);
    } else gain.connect(bus);
  }
  return send;
}
