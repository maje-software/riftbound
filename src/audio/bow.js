// Ranger draw, arrow release and impact layers, rendered once by the weapon sound bank.
export function bowDraw(air) {
  // The game holds the arrow for 120 ms. Leather under tension ends before the release.
  air(0, 0.106, 612, 1400, 0.91, 0.054, 1.16);
  air(0.017, 0.093, 1350, 3080, 0.32, 0.045, 1.65);
  for (const at of [0.029, 0.056, 0.069, 0.084]) {
    air(at, 0.019, 430 + at * 3440, 359, 0.58, 0.001, 2.8);
  }
}

// The arrow leaves the nock first. The limbs stop a few ms later and the fletching
// passes the ear. Damping the string quickly keeps a fast volley from turning into a chord.
export function bowRelease({ air, mode, random }, t, p, g) {
  const snap = t + 0.007 + random() * 0.003;
  air(t, 0.021, 4570 * p, 1640 * p, 0.71 * g, 0.0005, 1.1);
  air(t + 0.002, 0.038, 2160 * p, 760 * p, 0.85 * g, 0.0012, 1.23);
  air(snap, 0.068, 1140 * p, 395 * p, 1.48 * g, 0.0013, 1.41);
  mode(snap, 0.132, 202 * p, 103 * p, 0.51 * g, 0.0019, 6.5);
  mode(snap + 0.002, 0.081, 463 * p, 389 * p, 0.22 * g, 0.0016);
  // Only the first few string partials survive the leather silencer.
  for (const partial of [1, 2.03, 3.07, 5.13]) {
    const f = partial * 188 * p;
    mode(snap, 0.214 / Math.sqrt(partial), f * 1.105, f, (0.42 * g) / partial, 0.0014, 4.2);
  }
  // Two short reflections from the riser, just before the shaft clears the shelf.
  air(snap + 0.004, 0.052, 3560 * p, 1490 * p, 0.52 * g, 0.0012, 2.2);
  air(snap + 0.013, 0.064, 2050 * p, 850 * p, 0.58 * g, 0.0015, 1.8);
  air(snap + 0.009, 0.182, 5890 * p, 1240 * p, 0.42 * g, 0.019, 1.44);
  air(snap + 0.012, 0.21, 3030 * p, 450 * p, 1.36 * g, 0.032, 3.3);
  air(snap + 0.019, 0.194, 1270 * p, 220 * p, 1.75 * g, 0.035, 2.76);
  air(snap + 0.044, 0.17, 1890 * p, 315 * p, 1.1 * g, 0.028, 5.3);
}

export function bowImpact({ air, mode }, t) {
  // Broadhead bite, a low punch and short vibrating shaft. Only on confirmed contact.
  air(t, 0.042, 3290, 910, 1.2, 0.0007);
  air(t + 0.002, 0.11, 880, 180, 2.05, 0.002);
  mode(t + 0.002, 0.17, 199, 66, 0.59, 0.0014);
  mode(t + 0.005, 0.077, 417, 264, 0.24);
  air(t + 0.011, 0.143, 680, 210, 1.32, 0.006, 2.9);
  mode(t + 0.017, 0.114, 576, 482, 0.093, 0.006);
}
