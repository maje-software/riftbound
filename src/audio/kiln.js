// Rockfall, jaw snaps and overlapping roars use the same synthesizer as the dragon.

export const kilnCues = { kilnBreak: 'kilnBreak', rockBreak: 'rockBreak', lash: 'lash', threeThroats: 'threeThroats' };
export function kilnSound(cue, { debris, thud, air, mode, roar, sparks }) {
  switch (cue) {
    case 'kilnBreak':
      debris(0, 27, 1.49, 0.97, 0.72, true);
      thud(0.05, 0.55, 1.1);
      thud(0.36, 0.4, 1.22);
      air(0.29, 1.76, 1600, 87, 1.6, 0.06, 1.29);
      mode(0.27, 1.4, 110, 32, 0.88, 0.13, 1.29);
      break;
    case 'rockBreak':
      thud(0, 0.5, 1.25);
      debris(0.025, 11, 0.44, 0.94, 0.32, true);
      break;
    case 'lash':
      air(0, 0.21, 2700, 165, 1.4, 0.009);
      thud(0.04, 1.6, 0.6);
      break;
    case 'threeThroats':
      roar(0, 0.55, 0.93, 1.23);
      roar(0.12, 0.92, 0.76, 0.97);
      roar(0.22, 1.48, 0.62, 0.85);
      sparks(0.33, 0.46, 0.52);
  }
}
