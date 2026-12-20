// Three distinctive regent bodies beneath their ritual jewellery, keyed to the exact cast wind-up.
import { ctx as g } from './canvas.js';
import { shape as p, line as l, oval as o } from './horses.js';
import { glow } from './landscape.js';
const night = '#0f0d22',
  peach = '#ffdca0',
  slate = '#214361',
  copper = '#bd7046',
  jade = '#8afff1';

export function breakwater(t, m) {
  g.save();
  g.lineCap = 'round';
  // Sea iron diving suit. A hinged siege shield folds in to fire the three-gun broadside.
  for (const d of [-1, 1]) {
    const u = d * (21 + 6 * m.step),
      v = 39 - 9 * Math.max(0, d * m.lift);
    l(night, 32, [d * 16, -15], [d * 19, 9], [u, v - 9]);
    l(slate, 21, [d * 16, -15], [d * 19, 9], [u, v - 9]);
    p(copper, [u - 13, v - 21], [u + 9, v - 21], [u + 19, v - 1], [u - 14, v - 2]);
    l(peach, 3, [u - 7, v - 20], [u + 9, v - 19], [u + 14, v - 7]);
  }
  g.translate(0, Math.abs(m.lift) * 3 - 8 * m.wind + 9 * m.strike);
  for (const d of [-1, 1]) {
    p(night, [0, -67], [d * 54, -38], [d * 39, 11], [0, 26]);
    p(slate, [0, -60], [d * 47, -38], [d * 29, 5], [0, 19]);
    for (let i = 0; i < 4; i++) l(i % 2 ? copper : '#f4bc71', 3, [0, 9 - i * 8], [d * (31 + i * 2), -6 - i * 9]);
  }
  o(0, -52, 35, 35, night);
  o(0, -52, 31, 30, copper);
  o(0, -49, 25, 23, night);
  for (let i = -2; i <= 2; i++) l('#508195', 4, [i * 9, -63 + Math.abs(i) * 4], [i * 10, -38 - Math.abs(i) * 3]);
  l(jade, 4, [-17, -51], [0, -48], [17, -51]);
  glow(0, -51, 29, jade, 0.46);
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    g.translate(42, -29);
    g.rotate(0.13 - 0.38 * m.wind + 0.52 * m.strike);
    p(night, [-21, -16], [20, -40], [48, -8], [33, 50], [2, 66], [-16, 15]);
    p('#315879', [-17, -13], [20, -32], [42, -7], [27, 44], [4, 57], [-9, 10]);
    p('#db9c57', [-17, -11], [20, -32], [42, -7], [20, -18]);
    for (let i = 0; i < 3; i++) {
      const x = 9 + 11 * i,
        y = -6 + 17 * i - 11 * m.wind + 3 * Math.cos(t + i);
      o(x, y, 13, 13, night);
      o(x, y, 10, 10, copper);
      o(x, y, 7, 7, night);
      glow(x, y, 14 + 15 * m.wind, '#ffb449', 0.24 + m.wind * 0.6);
    }
    g.restore();
  }
  g.restore();
}
export function gyre(t, m) {
  g.save();
  g.lineCap = 'round';
  // Silk fins unfurl as the beam sweeps. The tail is attached at the hips and curls back in perspective.
  let last = [0, 1];
  for (let i = 0; i < 12; i++) {
    const v = (i + 1) / 12,
      u = 65 * v * Math.sin(t * 2 - i * 0.18),
      y = 4 + v * 35;
    l(night, 31 - 24 * v, last, [u, y]);
    l(i % 2 ? '#256a82' : '#348da2', 26 - 21 * v, last, [u, y]);
    l(jade, 1.7, [last[0], last[1] - 10 * (1 - v)], [u, y - 9 * (1 - v)]);
    last = [u, y];
  }
  g.translate(0, -m.wind * 13 + m.strike * 7);
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    for (let j = 0; j < 6; j++) {
      const x = 86 - j * 8 + Math.cos(j * 0.66 + t * 1.8) * 13,
        y = -63 + j * 22 - m.wind * 42 + Math.sin(j + t) * 9;
      p(night, [4, -33], [x + 6, y], [x - 29, y + 21], [6, 10]);
      p(j % 2 ? '#297a9b' : '#46588e', [7, -31], [x, y + 3], [x - 29, y + 16], [11, 7]);
      l('#79cdd4', 1.9, [13, -21], [x - 7, y + 4]);
    }
    const u = 55 + m.wind * 22,
      v = -19 - 29 * m.wind + 7 * Math.sin(3 * t);
    l(night, 14, [8, -22], [33, v + 15], [u, v]);
    l('#d0eeda', 8, [8, -22], [33, v + 15], [u, v]);
    o(u, v, 8, 8, peach);
    o(u, v - 9, 7, 8, jade);
    glow(u, v - 8, 28, jade, 0.5);
    p(night, [0, -36], [26, -23], [13, -4], [24, 25], [0, 15]);
    p('#845ea9', [0, -31], [18, -22], [8, -4], [19, 18], [0, 10]);
    l(peach, 2, [18, -22], [6, -11], [0, 12]);
    g.restore();
  }
  o(0, 0, 6, 10, jade);
  g.restore();
}

export function regent(t, m) {
  g.save();
  g.lineCap = 'round';
  // A living coral throne rides on eight walking legs. Alternating tripods carry the upper shell.
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    for (let i = 3; i >= 0; i--) {
      const lift = Math.max(0, m.lift * Math.cos(i * Math.PI) * d),
        reach = 45 + i * 15 + 6 * d * m.step;
      const knee = [reach - 8, -20 + i * 8 - 12 * lift - 12 * m.wind],
        foot = [reach + 6, 44 - i * 11 - 7 * lift];
      l(night, 15, [0, 5], knee, foot);
      l('#c95148', 9, [0, 5], knee, foot);
      l(peach, 2, [3, 0], knee, foot);
      o(...knee, 7, 8, '#ff9863');
    }
    g.restore();
  }
  g.translate(0, -11 * m.wind + 9 * m.strike);
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    const w = 51 + 12 * m.strike,
      v = -20 - m.wind * 23 + Math.sin(t * 2 + d) * 5;
    l(night, 19, [15, -8], [39, v + 18], [w, v]);
    l('#9c3d51', 12, [15, -8], [39, v + 18], [w, v]);
    g.translate(w, v);
    g.rotate(-0.65 + m.strike * 0.42);
    p(night, [-17, 14], [-24, -20], [-6, -56], [2, -20], [22, -42], [22, -8], [11, 12]);
    p('#d75649', [-12, 7], [-18, -22], [-8, -47], [-3, -12], [17, -33], [14, -5], [9, 8]);
    l(peach, 3, [-14, -17], [-9, -39]);
    o(0, 5, 5, 5, peach);
    g.restore();
  }
  for (let j = 0; j < 4; j++) {
    const w = 51 - j * 5,
      y = 13 - j * 16;
    p(night, [-w, y - 15], [0, y - 36], [w, y - 15], [w - 15, y + 9], [0, y + 19], [-w + 15, y + 9]);
    p(j % 2 ? '#a04342' : '#73324d', [-w + 6, y - 15], [0, y - 30], [w - 6, y - 15], [0, y + 15]);
    l('#ffaa6f', 3, [-w + 4, y - 16], [0, y + 10], [w - 4, y - 16]);
  }
  o(0, -49, 22, 22, night);
  p('#eb8658', [-23, -54], [0, -79], [23, -54], [0, -60]);
  for (const d of [-1, 1]) l(peach, 4, [d * 4, -45], [d * 15, -50]);
  o(0, -7, 8, 11, peach);
  glow(0, -8, 23, '#ff8159', 0.55);
  g.restore();
}
