// Articulated wildlife, salvage machines and the lost Greyhook pilot. Draw in local space under the elite's facing transform.
import { ctx as g } from './canvas.js';
import { line as l, oval as o, shape as p } from './horses.js';
import { piece as draw, ink, ivory, gold } from './foeRig.js';
import { glow } from './landscape.js';
const sea = '#66f7f2',
  teal = '#246478',
  bronze = '#ae5b31',
  iron = '#494663',
  ironlight = '#a8c0ce';
function jewel(x, y, r, c, sh) {
  o(x, y, r + 1.6, r + 1.6, ink);
  o(x, y, r, r, sh);
  o(x - 0.12 * r, y - 0.22 * r, 0.84 * r, 0.69 * r, c);
  o(x - 0.34 * r, y - 0.5 * r, 0.36 * r, 0.18 * r, ivory, -0.3);
}
function at(x, y, a, fn) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  fn();
  g.restore();
}
function bee(t, hit, m, royal) {
  const h = hit ? '#ffffff' : royal ? '#f79437' : '#ffe862',
    w = m.wind,
    f = m.strike;
  g.translate(f * 8 - w * 4, -19 + Math.sin(7 * t) * 3 - w * 6);
  g.rotate(0.1 * Math.cos(t * 4) + w * 0.26);
  for (const side of [-1, 1])
    at(-7 + side * 7, -3, Math.sin(t * 27 + side * 0.5) * 0.57 - 0.48 + side * 0.49, () => {
      draw('M0 0 Q-25 -14 -13 -29 Q-2 -37 4 -20 L4 -4 Z', '#c3fbf7d9', 1.7);
      l('#65b7be', 1.4, [-2, -2], [-10, -22], [-4, -18]);
      l(ivory, 1, [0, -4], [-2, -17]);
    });
  for (let i = 0; i < 3; i++) l(ink, 2, [-13 + i * 9, 4], [-11 + i * 7, 13], [-15 + i * 9 + 3 * Math.sin(t * 8 + i), 17]);
  draw('M-31 4 L-41 1 L-29 -3 Q-13 -21 1 -6 L0 9 Q-23 16 -31 4Z', ink);
  for (let i = 0; i < 3; i++) at(-29 + i * 9, -1, 0, () => draw('M0 -4 L5 -7 L9 9 L4 7Z', h, 0.8));
  jewel(1, 0, 11, royal ? '#f4f2cd' : bronze, iron);
  draw('M4 1 Q5 -16 18 -11 L24 -7 L26 3 L21 9 L9 9Z', h, 2);
  draw('M10 -3 L22 -6 L25 1 L17 6 L12 4Z', ink);
  jewel(19, -1, 3, sea, teal);
  for (const s of [-1, 1]) {
    l(ink, 2, [13 + s * 4, -9], [17 + s * 8, -17], [23 + s * 13, -19]);
    o(23 + s * 13, -19, 2, 2, h);
  }
  if (royal) {
    draw('M7 -9 L2 -24 L12 -19 L16 -30 L20 -19 L29 -25 L23 -12Z', gold, 2);
    jewel(16, -17, 3, '#ff7698', '#7b1e4a');
    draw('M17 8 Q21 20 33 11 L26 7 L24 4Z', ivory, 1.5);
    l(gold, 2, [-30, -4], [-34, -10], [-39, -10]);
    glow(-37, -10, 13, gold, 0.46 + w * 0.4);
  }
}
function ray(_, t, hit, act, m) {
  const c = hit ? '#ffffff' : '#71bcc9';
  g.translate(4 * m.strike, -23 + 4 * Math.sin(t * 5) - m.wind * 8);
  const tail = Math.sin(t * 5) * 9;
  l(ink, 5, [-11, -3], [-21, -4], [-35, tail], [-46, tail - 7]);
  l(sea, 2, [-11, -3], [-21, -4], [-35, tail], [-46, tail - 7]);
  for (const s of [-1, 1])
    at(-4, -1, s * (0.23 + 0.25 * Math.cos(t * 5)) - 0.33, () => {
      g.scale(1, s);
      draw('M-18 -4 L-28 -26 Q-11 -28 14 -5 L7 3Z', teal, 2);
      draw('M-25 -24 L-16 -14 L3 -6 Q-14 -22 -25 -24Z', c, 0);
      for (let j = 0; j < 3; j++) o(-16 + j * 6, -12 + j * 2, 1.4, 1.4, ivory);
    });
  draw('M-21 -2 L-11 -9 L10 -12 L27 -3 Q13 13 -12 7Z', c);
  draw('M-12 5 Q5 5 26 -3 L11 8 L-4 10Z', ivory, 1.2);
  jewel(14, -4, 4, gold, '#984255');
  glow(19, 0, 27, sea, m.wind * 0.77);
}
function urchin(_, t, hit, act, m) {
  g.translate(0, -7 + 2 * Math.abs(m.step));
  at(-4, 1, Math.sin(t) * 0.2 + m.step * 0.3, () => {
    for (let i = 0; i < 11; i++)
      at(0, 0, i * 0.571, () => {
        const tip = -(i % 2 ? 24 : 32) - 7 * m.wind;
        p(ink, [-7, -13], [1, tip], [6, -10]);
        p(i % 2 ? '#bc622e' : gold, [-4, -14], [1, tip + 4], [2, -13]);
      });
    jewel(0, 0, 17, hit ? '#ffffff' : iron, '#372339');
    for (let i = 0; i < 6; i++) jewel(12 * Math.cos(i), 11 * Math.sin(i), 1.9, '#ff8f37', bronze);
  });
  draw('M0 -4 L11 -11 L20 -6 L17 7 L6 10Z', bronze);
  jewel(11, -3, 4, ivory, gold);
  l(ink, 2, [8, 6], [13, 1], [16, 4]);
}
function squall(_, t, hit, act, m) {
  g.translate(0, -21 - m.wind * 8 + 4 * Math.sin(4 * t));
  const c = hit ? '#ffffff' : '#94ddf3';
  for (let j = 0; j < 5; j++) {
    const x = 9 * Math.sin(8 * t + j * 0.86),
      y = 20 - j * 6,
      w = 5 + j * 4;
    o(x, y, w, 5, j % 2 ? teal : iron, -0.17);
    o(x - 2, y - 2, w * 0.8, 2, c, -0.17);
  }
  draw('M-16 -11 L-29 -29 L-8 -21 L-3 -35 L5 -20 L18 -29 L15 -13 Q0 -1 -16 -11Z', iron);
  draw('M-13 -18 L-3 -24 L8 -17 L20 -21 L16 -7 L-3 -2Z', c);
  draw('M-3 -14 L16 -16 L12 -7 L4 -5Z', ink);
  jewel(9, -12, 3, sea, '#246387');
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + i * 2.1,
      x = Math.cos(a) * 27,
      y = -11 + Math.sin(a) * 14;
    p('#c1fbff', [x, y - 7], [x + 3, y + 2], [x - 3, y + 3]);
    glow(x, y, 11, sea, 0.44);
  }
}
function limpet(_, t, hit, act, m) {
  const h = hit ? '#ffffff' : ironlight;
  g.translate(0, -5 - 4 * m.wind + 3 * m.strike);
  for (let i = 0; i < 4; i++) {
    const x = -22 + i * 14,
      y = 18 + 4 * m.lift * (i % 2 ? 1 : -1);
    l(ink, 7, [x, 1], [x - 3, y - 8], [x + 6, y]);
    l('#6bc8c3', 3, [x, 3], [x - 3, y - 8], [x + 6, y]);
  }
  draw('M-28 0 L-29 -19 L-19 -35 L-4 -48 L12 -34 L20 -6 L17 4Z', iron, 2.5);
  for (let j = 0; j < 4; j++)
    at(-3, -39 + j * 11, 0, () => {
      const w = 10 + j * 5;
      p(ink, [-w + 4, -5], [w - 6, -5], [w, 5], [0, 9], [-w, 5]);
      p(h, [-w + 4, -4], [w - 6, -4], [w - 3, 1], [0, 6], [-w + 3, 1]);
      p(teal, [0, -4], [w - 7, -4], [w - 4, 0], [0, 4]);
      jewel(-w + 6, 0, 1.8, gold, bronze);
    });
  jewel(18, 1, 12, bronze, iron);
  jewel(18, 1, 7, sea, teal);
  for (let i = 0; i < 6; i++) jewel(-20 - i * 4, 1 - 2 * Math.sin(i + t * 3), 3.4, ironlight, iron);
  at(2, 4, -m.wind + 0.5 * m.strike, () => {
    l(ink, 7, [0, 0], [10, 7], [29, 1]);
    l('#578290', 3, [0, 0], [10, 7], [29, 1]);
    draw('M25 -4 L33 -11 L45 -9 L36 -3 L36 4 L44 6 L31 10 L25 4Z', h);
  });
}
function ram(_, t, hit, act, m) {
  const h = hit ? '#ffffff' : '#bc4248';
  g.translate(7 * m.strike, -4 + 2 * Math.abs(m.lift));
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? -18 : 12,
      u = (i % 2 ? 1 : -1) * (7 * m.step + 3);
    l(ink, 9, [x, -5], [x + u, 12]);
    l('#87425a', 5, [x, -5], [x + u, 11]);
    o(x + u + 1, 14, 6, 3, ink);
    l(gold, 2, [x + u - 3, 9], [x + u + 3, 9]);
  }
  draw('M-25 -3 L-33 -25 L-22 -19 L-19 -35 L-8 -23 L-3 -40 L6 -25 L21 -15 L16 4 L-7 8Z', h, 2);
  draw('M-30 -22 L-18 -9 L-18 -28 L-5 -9 L-2 -31 L5 -23 L-2 -4Z', '#ff8152', 1);
  jewel(-9, -5, 8, ink, '#341833');
  for (let i = -1; i <= 1; i++) l(gold, 2, [-10 + 4 * i, -9], [-8 + 4 * i, -1]);
  glow(-9, -6, 22, '#ff772a', 0.5 + m.wind * 0.4);
  at(17, -11, 0.19 + 0.82 * m.wind - 0.17 * m.strike, () => {
    draw('M-1 -10 L9 -23 L20 -22 L28 1 L19 10 L7 8Z', iron);
    draw('M5 -7 L16 -14 L28 -1 L18 1Z', ivory);
    l('#ff4d4e', 3, [16, -4], [22, -4]);
    draw('M8 2 C-21 7 -17 -28 1 -26 C17 -25 13 -8 -1 -11 Q9 -19 0 -19 Q-11 -14 8 2Z', gold, 2);
    l(ivory, 2, [-8, -9], [-6, -19], [0, -23], [6, -21]);
  });
}
function diver(_, t, hit, act, m) {
  const h = hit ? '#ffffff' : '#e4b462';
  for (let i of [-1, 1]) {
    const x = 9 * i + m.step * 6 * i,
      y = 11 - m.lift * i * 4;
    l(ink, 12, [8 * i, -10], [x, y]);
    l(iron, 7, [8 * i, -10], [x, y]);
    o(x + 2, y, 8, 5, ink);
    l(h, 3, [x - 3, y - 6], [x + 5, y - 6]);
  }
  g.translate(0, -2 + Math.abs(m.step) * 3);
  draw('M-14 -32 L14 -32 L17 -6 L8 0 L-11 1 L-18 -11Z', teal, 2);
  draw('M-12 -25 L-26 -34 L-30 -14 L-26 -8 L-14 -10Z', bronze);
  for (let i = 0; i < 3; i++) l(h, 2, [-24 + i, -30 + i * 8], [-15, -28 + i * 8]);
  l(ink, 8, [13, -25], [24, -11], [31, -13]);
  jewel(22, -11, 6, h, bronze);
  at(29, -13, -m.wind * 0.99 + m.strike * 1.3, () => {
    l(ink, 6, [0, 23], [0, -45]);
    l(h, 2, [0, 22], [0, -45]);
    jewel(0, -42, 5, sea, iron);
    draw('M-2 -31 L-16 -21 L-10 -21 Q-9 -10 0 -10 Q10 -10 11 -21 L16 -21 L4 -31 L5 -23 L8 -23 Q2 -11 -6 -23Z', '#94ccd8', 1.6);
  });
  l(ink, 11, [-12, -25], [-19, -14], [-9, -7]);
  jewel(-11, -9, 7, h, bronze);
  for (let i = -1; i <= 1; i++) l(gold, 2, [-14 + 4 * i, -12], [-10 + 4 * i, -6]);
  jewel(0, -38, 19, h, bronze);
  jewel(5, -36, 13, ink, teal);
  for (let i = -1; i <= 1; i++) l(h, 1.4, [5 + i * 6, -47], [5 + i * 6, -25]);
  for (const x of [1, 10]) o(x, -37, 2, 4, sea);
  glow(5, -36, 20, sea, 0.32 + m.wind * 0.6);
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.56 + i * 0.25) % 1,
      x = -13 - 8 * Math.sin(u * 6 + i);
    o(x, -52 - 19 * u, 2.2, 2.2, '#b8f6ffa6');
    o(x, -52 - 19 * u, 1.3, 1.3, '#203951');
  }
}
export const coastFoes = {
  hornet: (_, t, h, a, m) => bee(t, h, m, false),
  queen: (_, t, h, a, m) => bee(t, h, m, true),
  skate: ray,
  urchin,
  squall,
  limpet,
  kiln: ram,
  diver,
};
export const coastTall = { hornet: 65, queen: 71, skate: 62, urchin: 49, squall: 68, limpet: 67, kiln: 66, diver: 84 };
