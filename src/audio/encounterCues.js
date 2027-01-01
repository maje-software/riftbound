// Encounter motifs. The mixer bakes each one to a short, reusable PCM buffer.
const scores = {
  nullCharge({ air, mode }) {
    // Opposing sweeps converge just as the first ring takes shape.
    air(0, 0.57, 210, 2100, 1, 0.31, 3);
    for (const f of [138, 361, 708]) mode(0, 0.59, f, 428, 0.11, 0.32, 1.5);
    mode(0.1, 0.47, 61, 93, 0.33, 0.18, 1.65);
  },
  nullSurge({ mode, air, swell }) {
    mode(0, 0.62, 141, 37, 0.63, 0.014, 3);
    swell(0.012, 99, 0.61, 0.83);
    for (const t of [0, 0.11, 0.205]) {
      air(t, 0.53, 1370, 102, 1.09 - t * 2, 0.01, 1.7);
      mode(t, 0.42, 587, 164, 0.094, 0.025, 4);
    }
  },
  nullCollapse({ mode, air, thud }) {
    air(0, 0.28, 3580, 162, 1.1, 0.005, 2.2);
    thud(0.065, 0.64, 0.9);
    mode(0.08, 0.68, 158, 35, 0.56, 0.001, 4.3);
    mode(0.12, 0.51, 374, 281, 0.113, 0.03, 4);
  },
  starDive({ air, mode, sparks }) {
    air(0, 0.47, 315, 1980, 1.35, 0.26);
    mode(0.03, 0.4, 1710, 371, 0.12, 0.15, 2.9);
    mode(0.08, 0.35, 615, 261, 0.1, 0.11, 3);
    sparks(0.21, 0.21, 0.5, 7);
  },
  starImpact({ thud, mode, air, debris, sparks }) {
    thud(0, 0.77, 1);
    mode(0.006, 0.68, 121, 46, 0.69, 0.006, 4.2);
    air(0.015, 0.65, 1570, 184, 1.69, 0.007);
    debris(0.035, 11, 0.78, 0.85, 0.57);
    sparks(0.08, 0.72, 0.74, 13);
    thud(0.186, 0.54, 0.31);
  },
  ashTide({ roar, air, sparks }) {
    roar(0, 0.7, 0.94, 0.89);
    air(0, 1.17, 415, 1940, 1.35, 0.069);
    air(0.21, 0.96, 1181, 123, 0.89, 0.09);
    sparks(0.15, 1, 0.79, 17);
  },
  kilnCut({ swoosh, ring, sparks, air }) {
    swoosh(0, 0.57, 1, 0.33);
    ring(0.032, 233, 0.77, 0.72);
    air(0.042, 0.53, 2750, 240, 1.69);
    swoosh(0.11, 0.81, 0.76, 0.29);
    sparks(0.084, 0.49, 0.77, 10);
  },
  bloodSurge({ heart, mode, drops, air }) {
    heart(0, 1.1);
    heart(0.55, 0.82);
    air(0.05, 1.2, 1490, 296, 1.2, 0.043, 1.77);
    for (const f of [144, 147, 215, 287]) mode(0.035, 1.4, f, f * 0.88, 0.115, 0.083, 2.55);
    drops(0.085, 0.89, 10, 0.59);
  },
  gearPress({ ring, thud, wood, debris }) {
    thud(0, 0.86, 1.04);
    ring(0.008, 187, 0.87, 0.88);
    ring(0.018, 419, 0.79, 0.56);
    for (let n = 1; n < 5; n++) wood(0.065 * n, 1.47 - 0.1 * n, 0.73 / n);
    debris(0.104, 5, 1.45, 0.48, 0.25, true);
  },
  lastBell({ mode, thud, drops }) {
    thud(0, 0.63, 0.7);
    for (const [hz, level] of [
      [103, 0.35],
      [207, 0.3],
      [246, 0.11],
      [309, 0.083],
      [412, 0.17],
      [421, 0.09],
      [669, 0.069],
      [888, 0.052],
    ])
      mode(0.006, 1.94, hz * 1.005, hz, level, 0.004, 4.1);
    drops(0.22, 0.45, 12, 0.68);
  },
  sanctify({ mode, swell, ring, air }) {
    air(0, 0.52, 415, 3200, 0.57, 0.135);
    swell(0, 146, 0.9, 1.33);
    for (const f of [293.6, 349.2, 440, 659.3]) {
      mode(0.015, 1.49, f * 0.984, f, 0.105, 0.147, 3.6);
      ring(0.18, f * 2, 1.12, 0.18);
    }
  },
  undertow({ air, drops, mode }) {
    air(0, 0.81, 168, 1723, 1.7, 0.148);
    air(0.17, 0.99, 2350, 421, 0.91, 0.131);
    mode(0.1, 0.99, 167, 73, 0.24, 0.045, 3.1);
    drops(0.19, 0.76, 20, 0.76);
  },
  thornBurst({ wood, debris, thud }) {
    thud(0, 0.74, 0.9);
    for (let i = 0; i < 4; i++) wood(i * 0.04, 0.61 + i * 0.25, 1 - i * 0.16);
    debris(0.047, 14, 0.91, 0.62, 0.36);
  },
  flowerBurst({ swell, mode, drops, air }) {
    air(0, 0.32, 479, 3160, 0.87, 0.018);
    swell(0.01, 221, 0.6, 0.57);
    for (let i = 0; i < 4; i++) mode(0.03 + i * 0.051, 0.25, 260 + 70 * i, 650 + 85 * i, 0.091);
    drops(0.06, 0.68, 11, 0.42);
  },
  stormBurst({ air, thud, mode, debris }) {
    air(0, 0.15, 4300, 240, 1.69);
    thud(0.021, 0.74, 0.9);
    debris(0.017, 5, 1.54, 0.63, 0.095, true);
    for (const t of [0.035, 0.107, 0.224]) {
      mode(t, 0.6, 123, 58, 0.3);
      air(t, 0.62, 512, 91, 0.79);
    }
  },
  cursePulse({ mode, air, heart }) {
    heart(0, 0.76);
    air(0.006, 0.39, 1227, 216, 0.71);
    for (const f of [196, 207.65]) mode(0.018, 0.46, f * 2, f, 0.16, 0.024, 3.5);
  },
  splitWhistle({ air, mode }) {
    // A cracked edge on the breath. The answering calls move through three distances.
    air(0, 0.34, 2200, 3820, 0.34);
    mode(0.025, 0.39, 1300, 1710, 0.13, 0.038, 3);
    mode(0.054, 0.36, 1338, 1732, 0.073, 0.031, 3.4);
    for (const [t, pitch, gain] of [
      [0.27, 486, 0.21],
      [0.51, 403, 0.15],
      [0.84, 330, 0.12],
    ]) {
      air(t, 0.88, pitch * 1.35, pitch * 0.8, gain * 1.1, 0.13);
      mode(t, 0.59, pitch * 0.61, pitch, gain, 0.18, 1.7);
      mode(t + 0.51, 0.55, pitch, pitch * 0.74, gain * 0.41, 0.073, 3);
      mode(t, 0.79, pitch * 1.42, pitch * 2.02, gain * 0.31, 0.25, 2.9);
    }
  },
  questFind({ air, ring, mode }) {
    air(0, 0.16, 1400, 4310, 0.52);
    for (const [t, hz] of [
      [0, 493.88],
      [0.101, 739.99],
      [0.199, 987.77],
    ]) {
      ring(t, hz, 0.71, 0.39);
      mode(t, 0.68, hz / 2, hz / 2, 0.12, 0.009, 4);
    }
  },
};
export const bossCues = Object.fromEntries(Object.keys(scores).map((name) => [name, 'encounter.' + name]));
export function bossSound(name, bank) {
  scores[name](bank);
}
