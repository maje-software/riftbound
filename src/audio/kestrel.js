// Struck bronze, a split oak yoke, wheezing bellows and the return of the old cable car.
export const kestrelCues = {
  kestrelBell: 'kestrel.bell',
  chimeWindup: 'kestrel.wing',
  kestrelHit: 'kestrel.hit',
  bellBrace: 'kestrel.brace',
  forgeLight: 'kestrel.coals',
  forgeMiss: 'kestrel.dull',
  forgeHigh: 'kestrel.tip',
  forgeLow: 'kestrel.heel',
  cableRide: 'kestrel.cable',
  cableLatch: 'kestrel.stop',
};
export function kestrelSound(type, { ring, mode, thud, wood, air }) {
  switch (type) {
    case 'bell':
      thud(0, 0.8, 0.74);
      ring(0, 264, 2.72, 1.03);
      ring(0.087, 261, 1.59, 0.29);
      mode(0.026, 2.74, 133, 131, 0.23, 0.1, 3.75);
      mode(0.208, 2.66, 518, 522, 0.135, 0.032, 4.2);
      air(0.062, 1.47, 1700, 290, 0.26, 0.21);
      break;
    case 'wing':
      for (const t of [0, 0.195]) {
        air(t, 0.42, 1980, 186, 1.58, 0.04, 2.6);
        mode(t, 0.32, 142, 74, 0.51, 0.048);
      }
      mode(0.06, 0.7, 397, 1110, 0.22, 0.11, 2.8);
      mode(0.12, 0.6, 581, 1640, 0.11, 0.09);
      break;
    case 'hit':
      air(0, 0.056, 6400, 1700, 0.56);
      ring(0, 921, 0.39, 0.73);
      mode(0.03, 0.31, 1444, 1383, 0.14);
      break;
    case 'brace':
      wood(0, 0.59, 0.93);
      wood(0.19, 0.81, 0.75);
      thud(0.291, 0.87, 0.81);
      ring(0.305, 271, 1.17, 0.56);
      break;
    case 'coals':
      thud(0.021, 1.35, 0.79);
      air(0.021, 1.28, 180, 890, 2.2, 0.14, 2.8);
      air(0.13, 1.39, 4600, 1430, 0.49, 0.032);
      for (const t of [0.098, 0.27, 0.291, 0.361, 0.79, 0.84, 0.99]) air(t, 0.029, 5910, 790, 1.1, 0.001);
      break;
    case 'dull':
      thud(0, 1.4, 0.88);
      mode(0, 0.26, 521, 217, 0.22);
      break;
    case 'tip':
    case 'heel': {
      const hz = type === 'tip' ? 1044 : 447;
      thud(0, 1.74, 0.53);
      ring(0.005, hz, 0.8, 0.76);
      mode(0.028, 0.64, hz * 2.08, hz * 2.05, 0.135);
      break;
    }
    case 'cable':
      wood(0, 0.72, 0.91);
      air(0, 1.36, 142, 565, 1.67, 0.09, 1.65);
      for (let i = 0; i < 10; i++) {
        const n = Math.sin((i * Math.PI) / 9),
          t = 0.04 + i * 0.138 + Math.sin((i * Math.PI * 2) / 9) * 0.069;
        mode(t, 0.177, 173 + n * 91, 112, 0.26);
        air(t, 0.088, 2014 + n * 1035, 420, 0.61);
      }
      break;
    case 'stop':
      thud(0, 0.91, 0.68);
      wood(0.058, 0.57, 0.72);
      ring(0.117, 531, 0.66, 0.69);
  }
}
