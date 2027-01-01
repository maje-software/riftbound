// Three quiet recovery cues for a wild enemy searching after sight is broken.
export function searchSound(type, { air, mode, wood, thud, debris, ring }) {
  // Two short sniffs, a string being eased off or a heavy heel planted.
  if (type === 'pack') {
    air(0, 0.105, 590, 1700, 0.59, 0.018, 1.2);
    air(0.15, 0.17, 760, 1240, 0.63, 0.027, 1.25);
    mode(0.27, 0.21, 165, 110, 0.075, 0.025, 2);
  } else if (type === 'marksman') {
    wood(0, 1.38, 0.34);
    mode(0.045, 0.17, 398, 186, 0.104, 0.004, 3);
    air(0.085, 0.2, 2500, 900, 1, 0.09);
  } else {
    thud(0, 0.72, 0.47);
    debris(0.037, 4, 1.28, 0.43, 0.15);
    ring(0.1, 315, 0.26, 0.38);
  }
}
