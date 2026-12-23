// Shared drawing primitives for articulated dungeon bosses, metalwork, flames and tolling bells.
import { ctx as g } from './canvas.js';
import { oval as o, line as l, shape as p } from './horses.js';
import { glow } from './landscape.js';
import { still } from './battlePaint.js';
const tau = Math.PI * 2,
  ink = '#141028',
  deep = '#392236',
  bronze = '#a3522a',
  gold = '#efac44',
  bright = '#fff29f',
  cold = '#58fcff';
function cut(c, ...pts) {
  p(c, ...pts);
  g.strokeStyle = ink;
  g.lineWidth = 1.7;
  g.closePath();
  g.stroke();
}
function round(x, y, r, c, border = ink, w = 1.7) {
  o(x, y, r, r, c);
  g.strokeStyle = border;
  g.lineWidth = w;
  g.stroke();
}
function at(x, y, a, sx, sy, f) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(sx, sy);
  f();
  g.restore();
}
function lens(x, y, r, c) {
  glow(x, y, r * 3, c, 0.56);
  round(x, y, r, c);
  o(x - r * 0.28, y - r * 0.31, r * 0.36, r * 0.31, '#fff');
}
// A gear is a picture that turns. Only the light in its middle changes.
function gear(r) {
  round(0, 0, r, bronze, ink, 3);
  for (let k = 0; k < 12; k++) {
    g.rotate(tau / 12);
    p(gold, [-r * 0.14, -r * 0.82], [-r * 0.16, -r * 1.13], [r * 0.16, -r * 1.13], [r * 0.13, -r * 0.82]);
    l(bright, 1, [-r * 0.14, -r * 1.1], [r * 0.11, -r * 1.1]);
  }
  round(0, 0, r * 0.78, ink, gold);
  for (let k = 0; k < 4; k++) {
    g.rotate(tau / 4);
    l(bronze, 2, [0, 0], [r * 0.68, 0]);
  }
}
function clock(x, y, r, t, c) {
  const size = 2.4 * r + 6;
  at(x, y, t, 1, 1, () => {
    still('vault gear ' + r, size, size, size / 2, () => gear(r));
    lens(0, 0, r * 0.39, c);
  });
}
function fire(x, y, s, t) {
  at(x, y, 0, s, s, () => {
    const f = 7 * Math.sin(t * 9),
      h = 8 * Math.sin(t * 13);
    glow(0, -20, 57, '#ff5521', 0.72);
    for (const [col, r] of [
      ['#ef3214', 1],
      ['#ff9717', 0.78],
      ['#fff66f', 0.5],
      ['#fff7ef', 0.24],
    ])
      at(0, 0, 0, r, r, () =>
        p(
          col,
          [-13, 2],
          [-21, -13],
          [-15 + f, -39 + h],
          [-8, -29],
          [f, -66 + h],
          [9, -34 + f],
          [19, -47 - h],
          [17, -20],
          [22, -7],
          [13, 2],
          [1, 8],
        ),
      );
  });
}
function chime(x, y, s, t, impact = 0, color = cold) {
  at(x, y, t, s, s, () => {
    round(0, 0, 5, bronze);
    const swing = Math.sin(t * 2) * 9 + 5 * impact;
    l(ink, 3, [0, 0], [swing, 38]);
    round(swing, 36, 5, gold);
    cut('#8a5635', [-22, 31], [-15, 16], [-11, 7], [11, 7], [15, 16], [22, 31]);
    p(gold, [-17, 29], [-10, 8], [0, 9], [2, 28]);
    l(bright, 3, [-21, 30], [20, 30]);
    lens(0, 17, 5 + impact, color);
    ripple(0, 19, 22, impact, color);
  });
}

// The prop, wrist and elbow are children of the same shoulder pose.
function arm(a, b, c, width, material, trim = gold) {
  l(ink, width + 3, a, b, c);
  l(material, width, a, b, c);
  l(trim, Math.max(1.5, width * 0.22), b, c);
  round(...b, width * 0.62, material, ink, 1.5);
  round(...b, width * 0.34, trim, ink, 1);
  round(...c, width * 0.57, material);
}
function ripple(x, y, r, amount, color) {
  if (amount < 0.02) return;
  g.save();
  g.globalAlpha *= amount * 0.86;
  g.strokeStyle = color;
  g.lineWidth = 2.4;
  for (const angle of [0, Math.PI]) {
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      g.arc(x, y, r * (1.18 + 0.4 * (1 - amount) + 0.3 * k), angle - 0.68, angle + 0.68);
      g.stroke();
    }
  }
  g.restore();
}
export { tau, ink, deep, bronze, gold, bright, cold, cut, round, at, lens, clock, fire, chime, arm, ripple };
