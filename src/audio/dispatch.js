// Wire under tension, ice shutters, ink and the wax seals of the crane post.
export const dispatchCues = {
  spoolCast: 'dispatch.reel',
  wireSnap: 'dispatch.snap',
  shutterCast: 'dispatch.ratchet',
  shutterFlash: 'dispatch.lens',
  inkCast: 'dispatch.ink',
  inkWash: 'dispatch.rinse',
  callingStep: 'dispatch.stamp',
  callingStar: 'dispatch.shatter',
  callingMiss: 'dispatch.paper',
};
export function dispatchSound(type, { air, mode, wood, thud, ring }) {
  switch (type) {
    case 'reel':
      wood(0, 0.8, 0.73);
      for (let i = 0; i < 13; i++) {
        const t = i * (0.101 - i * 0.003);
        air(t, 0.054, 3800, 1450, 0.54);
        mode(t, 0.069, 540 + i * 31, 219 + i * 13, 0.32);
      }
      mode(0.03, 1.04, 101, 433, 0.26, 0.3);
      ring(0.81, 714, 0.46, 0.41);
      break;
    case 'snap':
      air(0, 0.062, 4700, 2400, 1.7);
      mode(0.018, 0.28, 1210, 163, 0.55);
      mode(0.028, 0.55, 351, 60, 0.44);
      ring(0.056, 615, 0.63, 0.47);
      thud(0.066, 1.22, 0.51);
      break;
    case 'ratchet':
      for (const t of [0, 0.06, 0.23, 0.29, 0.45]) {
        wood(t, 1.5, 0.57);
        ring(t + 0.012, 1614 - t * 466, 0.36, 0.37);
      }
      air(0.31, 0.82, 2120, 1320, 0.9, 0.21);
      break;
    case 'lens':
      air(0, 0.48, 5160, 750, 0.83, 0.028);
      thud(0.04, 1.53, 0.71);
      for (const hz of [682, 690, 1731, 2942]) mode(0.03, 1.46, hz + 90, hz, 0.17);
      break;
    case 'ink':
      air(0.012, 0.85, 347, 611, 1.74, 0.078);
      for (const t of [0, 0.11, 0.32, 0.4, 0.53, 0.67]) {
        mode(t, 0.205, 68 + t * 220, 296 + 64 * Math.sin(31 * t), 0.49);
        air(t, 0.089, 1546, 1042, 0.51);
      }
      break;
    case 'rinse':
      air(0, 1.06, 1623, 1822, 1.48, 0.09);
      for (let i = 0; i < 11; i++) {
        const n = Math.sin(14.73 * i);
        mode(0.04 + i * 0.055, 0.081, 436 + 143 * n, 1096 - 400 * n, 0.156);
      }
      break;
    case 'stamp':
      air(0, 0.198, 3210, 2360, 0.93);
      thud(0.078, 1.67, 0.72);
      wood(0.083, 1.03, 0.72);
      ring(0.113, 926, 0.49, 0.44);
      break;
    case 'paper':
      air(0, 0.16, 1644, 745, 1.1);
      air(0.123, 0.23, 1168, 710, 1.12);
      mode(0.108, 0.09, 357, 111, 0.15);
      break;
    case 'shatter':
      air(0, 0.61, 832, 1911, 1.4, 0.38);
      thud(0.405, 1.01, 0.95);
      for (let i = 0; i < 12; i++) {
        const t = 0.411 + i * i * 0.004;
        air(t, 0.048, 7532, 890, 0.52);
        ring(t, 938 + ((i * 1937) % 2700), 0.75, 0.35 - i * 0.022);
      }
      ring(0.48, 563, 1.39, 0.71);
  }
}
