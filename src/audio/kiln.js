// Rockfall, jaw snaps and overlapping roars use the same synthesizer as the dragon.

export const kilnCues = { kilnBreak: `kilnBreak`, rockBreak: `rockBreak`, lash: `lash`, threeThroats: `threeThroats` };
export function kilnSound(cue, { debris: t, thud: n, air: r, mode: i, roar: a, sparks: o }) {
  switch (cue) {
    case `kilnBreak`:
      (t(0, 27, 1.49, 0.97, 0.72, true),
        n(0.05, 0.55, 1.1),
        n(0.36, 0.4, 1.22),
        r(0.29, 1.76, 1600, 87, 1.6, 0.06, 1.29),
        i(0.27, 1.4, 110, 32, 0.88, 0.13, 1.29));
      break;
    case `rockBreak`:
      (n(0, 0.5, 1.25), t(0.025, 11, 0.44, 0.94, 0.32, true));
      break;
    case `lash`:
      (r(0, 0.21, 2700, 165, 1.4, 0.009), n(0.04, 1.6, 0.6));
      break;
    case `threeThroats`:
      (a(0, 0.55, 0.93, 1.23), a(0.12, 0.92, 0.76, 0.97), a(0.22, 1.48, 0.62, 0.85), o(0.33, 0.46, 0.52));
  }
}
