// Helix Engine machinery. These run inside playSfx's duplicate suppression, channel and shared voice limit.
export function helixSound(key, tone, noise) {
  switch (key) {
    case 'helix-blade':
      // A rising plasma edge cuts twice, with a shorter backstroke.
      tone(255, 2750, 0.64, 0.072, 'triangle', 'fx', 0, 0.21);
      noise(0.18, 0.23, 8600, 0.535);
      tone(1950, 119, 0.22, 0.079, 'sawtooth', 'fx', 0.556, 0.004);
      noise(0.15, 0.19, 6350, 0.69);
      tone(2760, 225, 0.16, 0.075, 'triangle', 'fx', 0.711, 0.004);
      break;
    case 'helix-battery':
      // Lock the breech, charge the rails, then stagger the two recoil kicks.
      noise(0.18, 0.25, 1640);
      tone(84, 789, 0.68, 0.057, 'sawtooth', 'fx', 0.19, 0.22);
      noise(0.45, 0.32, 3920, 0.765);
      tone(264, 34, 0.53, 0.15, 'sine', 'fx', 0.785, 0.005);
      tone(335, 46, 0.46, 0.123, 'triangle', 'fx', 0.902, 0.005);
      break;
    case 'helix-feather':
      // Air spills from the wings. An electrical snap carries into rolling thunder.
      noise(0.69, 0.21, 1700);
      tone(980, 2590, 0.5, 0.045, 'sine', 'fx', 0.18, 0.17);
      noise(0.24, 0.32, 9500, 0.655);
      tone(620, 59, 0.39, 0.084, 'triangle', 'fx', 0.678, 0.003);
      noise(0.87, 0.37, 520, 0.752);
      break;
    case 'helix-overload':
      // Transformer whine breaks into chatter just before the reactor vents.
      tone(67, 590, 0.93, 0.089, 'triangle', 'fx', 0, 0.32);
      tone(1250, 164, 0.112, 0.039, 'square', 'fx', 0.55, 0.003);
      tone(1580, 92, 0.093, 0.042, 'square', 'fx', 0.732, 0.003);
      noise(0.55, 0.36, 4950, 0.895);
      tone(226, 31, 0.87, 0.172, 'sine', 'fx', 0.914, 0.006);
      tone(473, 74, 0.52, 0.063, 'sawtooth', 'fx', 0.936, 0.008);
      break;
    case 'helix-fracture':
      noise(0.16, 0.17, 6400);
      tone(1980, 860, 0.24, 0.064, 'triangle', 'fx', 0, 0.003);
      tone(240, 61, 0.32, 0.11, 'sine', 'fx', 0.037, 0.01);
      break;
    case 'helix-abyss':
      noise(3.3, 0.44, 410);
      tone(31, 85, 2.9, 0.23, 'sine', 'fx', 0, 0.75);
      tone(118, 33, 2.8, 0.13, 'triangle', 'fx', 0.27, 0.47);
      tone(624, 135, 2.6, 0.042, 'sawtooth', 'fx', 0.25, 0.8);
      break;
    case 'helix-knock':
      noise(0.15, 0.25, 720);
      tone(129, 43, 0.81, 0.4, 'sine', 'fx', 0, 0.007);
      tone(254, 127, 0.39, 0.12, 'triangle', 'fx', 0.008);
      tone(74, 51, 0.7, 0.1, 'sine', 'fx', 0.17);
      break;
    case 'helix-thunder':
      // Arcs climb the frame, the capacitor discharges, then the deck echoes the strike.
      tone(153, 2480, 0.39, 0.075, 'sawtooth', 'fx', 0, 0.13);
      for (const at of [0, 0.079, 0.117]) tone(2540 - at * 6200, 176, 0.052, 0.046, 'square', 'fx', at, 0.002);
      noise(0.34, 0.45, 9200, 0.195);
      tone(315, 37, 0.67, 0.19, 'triangle', 'fx', 0.212, 0.004);
      noise(1.39, 0.47, 670, 0.245);
      tone(85, 27, 1.76, 0.178, 'sine', 'fx', 0.281, 0.056);
      noise(1.67, 0.38, 309, 0.53);
      noise(1.48, 0.24, 214, 0.84);
      break;
    case 'helix-arc':
      // A chain of short, uneven contacts snaps back to a low transformer buzz.
      tone(3120, 282, 0.092, 0.064, 'sawtooth', 'fx', 0, 0.002);
      tone(417, 2570, 0.089, 0.053, 'square', 'fx', 0.038, 0.003);
      noise(0.16, 0.31, 9700, 0.055);
      tone(1880, 83, 0.15, 0.084, 'triangle', 'fx', 0.085, 0.003);
      tone(146, 47, 0.42, 0.085, 'sawtooth', 'fx', 0.093, 0.009);
      noise(0.24, 0.21, 3850, 0.16);
      break;
    case 'helix-laser':
      // Leading plasma crack followed by the flying dart and a softer reflection.
      tone(2220, 133, 0.25, 0.064, 'triangle', 'fx', 0, 0.003);
      tone(870, 76, 0.35, 0.085, 'sine', 'fx', 0.012, 0.009);
      noise(0.21, 0.145, 6700);
      tone(1800, 163, 0.34, 0.021, 'triangle', 'fx', 0.074, 0.004);
      break;
    case 'helix-slam':
      // Hydraulic ram hits the deck, a shorter springback and the resonance of the hull.
      noise(0.41, 0.48, 3500);
      tone(174, 30, 0.85, 0.24, 'sine', 'fx', 0, 0.005);
      tone(462, 212, 0.23, 0.061, 'sawtooth', 'fx', 0, 0.006);
      tone(78, 64, 1.21, 0.094, 'triangle', 'fx', 0.055);
      noise(0.33, 0.29, 930, 0.165);
      break;
    case 'helix-alarm':
      for (const at of [0, 0.36]) {
        tone(500, 1010, 0.42, 0.085, 'triangle', 'fx', at, 0.14);
        tone(498, 944, 0.51, 0.035, 'sawtooth', 'fx', at + 0.01, 0.15);
      }
      break;
    case 'helix-puzzle':
      // A relay clicks and two oscillators lock to one frequency.
      noise(0.13, 0.17, 3100);
      tone(415, 930, 0.32, 0.048, 'triangle', 'fx', 0, 0.1);
      tone(1340, 930, 0.32, 0.04, 'sine', 'fx', 0, 0.1);
      tone(930, 927, 0.71, 0.065, 'sine', 'fx', 0.22);
      tone(1858, 1860, 0.49, 0.021, 'sine', 'fx', 0.22);
      break;
    case 'helix-lift':
      noise(1.44, 0.29, 475);
      tone(42, 274, 1.72, 0.157, 'triangle', 'fx', 0, 0.53);
      tone(88, 524, 1.56, 0.099, 'sine', 'fx', 0.14, 0.52);
      tone(292, 1140, 1.06, 0.031, 'sawtooth', 'fx', 0.27, 0.37);
      noise(0.71, 0.184, 1780, 0.69);
      break;
    case 'helix-shatter':
      noise(0.46, 0.32, 8100);
      tone(367, 65, 0.42, 0.086, 'triangle', 'fx', 0, 0.006);
      for (const [i, hz] of [2570, 1690, 3760, 1275, 2010].entries()) {
        tone(hz, hz * 0.77, 0.73 - i * 0.08, 0.043 - i * 0.005, 'sine', 'fx', i * i * 0.018, 0.005);
      }
      break;
    case 'helix-drone':
      tone(192, 67, 0.88, 0.094, 'triangle', 'fx', 0, 0.23);
      for (let i = 0; i < 4; i++) {
        tone(265 + i * 50, 146, 0.205, 0.045, 'sawtooth', 'fx', i * 0.103, 0.033);
      }
      break;
    case 'helix-shift':
      // Buffer stutter, then two sections of the frame slam into their new positions.
      for (let i = 0; i < 3; i++) {
        tone(1180, 283, 0.127, 0.043, 'square', 'fx', i * 0.081, 0.006);
      }
      noise(0.81, 0.34, 1410, 0.26);
      tone(314, 39, 0.97, 0.174, 'triangle', 'fx', 0.26);
      tone(238, 49, 0.78, 0.145, 'sine', 'fx', 0.44, 0.011);
      noise(0.39, 0.24, 4300, 0.44);
      break;
    case 'helix-collapse':
      tone(1012, 41, 1.3, 0.096, 'triangle', 'fx', 0, 0.39);
      tone(995, 119, 1.39, 0.065, 'sawtooth', 'fx', 0, 0.39);
      noise(0.63, 0.23, 3150, 0.37);
      noise(1.9, 0.45, 970, 0.71);
      tone(168, 28, 1.76, 0.236, 'sine', 'fx', 0.71, 0.007);
      tone(82, 44, 1.77, 0.123, 'triangle', 'fx', 0.96, 0.01);
      noise(1.24, 0.29, 440, 1.12);
      break;
  }
}
