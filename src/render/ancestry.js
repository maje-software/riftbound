// Ancestry portraits and field models share the same face, hair and expression under every hood.
const ink = '#171125',
  cream = '#fff2d3',
  gold = '#ffdf87';
export const bodies = {
  human: [1, 1],
  sylvan: [0.91, 1.075],
  dreadborn: [1.07, 1.05],
  stonekin: [1.2, 0.86],
  tidekin: [0.95, 1.025],
  vulpin: [0.91, 0.93],
};
// The art below uses only static paths. Cache their curves once, even with four heroes on screen.
const outlines = new Map();
function path(g, d, fill, edge = ink, width = 1.1) {
  let shape = outlines.get(d);
  if (!shape) {
    shape = new Path2D(d);
    outlines.set(d, shape);
  }
  g.fillStyle = fill;
  g.fill(shape);
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke(shape);
  }
  return shape;
}
const profiles = {
  human: [
    'M-14 -4Q-13 -15 0 -14Q14 -14 14 -5L13 6 7 13Q0 15 -8 12L-13 6Z',
    'M-13 -4Q-12 -15 0 -14Q13 -14 13 -4L12 4Q10 10 1 13Q-2 14 -9 8Q-13 5 -13 -4Z',
  ],
  sylvan: [
    'M-13 -5Q-9 -15 0 -14Q11 -14 13 -5L11 5 6 12 2 14 -5 13 -11 7Z',
    'M-12 -6Q-7 -15 2 -14Q12 -13 12 -5L11 4Q10 9 1 14Q-7 11 -11 5Z',
  ],
  dreadborn: [
    'M-14 -5L-8 -12 7 -14 14 -7 14 3 10 10 5 14 -5 14 -13 7Z',
    'M-13 -4L-9 -12 0 -14 9 -12 13 -6 12 3Q11 8 1 14L-6 11 -12 5Z',
  ],
  stonekin: [
    'M-15 -6L-9 -13 10 -13 15 -6 15 7 10 12 -8 13 -15 8Z',
    'M-14 -5L-9 -12 4 -14 12 -10 14 -4 13 5 7 11 1 13 -6 12 -13 6Z',
  ],
  tidekin: [
    'M-14 -3Q-12 -14 0 -14Q13 -14 14 -3L13 4 9 10Q2 15 -6 12L-13 6Z',
    'M-13 -3Q-11 -14 0 -14Q12 -14 13 -3Q14 8 1 13Q-12 11 -13 -3Z',
  ],
  vulpin: [
    'M-14 -5L-7 -13 9 -12 14 -6 13 1 18 4 12 6 15 9 5 12 0 14 -8 12 -16 8 -12 6 -18 4 -13 0Z',
    'M-13 -4Q-9 -15 4 -13Q12 -13 13 -3L13 1 16 4 11 5 13 8 1 13 -8 10 -14 7 -11 5 -16 4 -12 0Z',
  ],
};
function ears(g, b, v) {
  const { p, oval, ramp, jewel } = b,
    { race, skin, hair, eye, t, fem } = v;
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    const flick = Math.sin(t * 2.7 + s) * 0.9,
      tip = fem ? -19 : -9;
    if (race === 'human') {
      oval(12, 1, 3.8, 4.7, ink);
      oval(12, 1, 2.8, 3.6, skin);
      oval(12.6, 1, 1.5, 2.15, '#742a5077');
      if (fem || s < 0) {
        oval(13, 5, 1.4, 1.45, ink);
        oval(13, 5, 1, 1, gold);
        if (fem) jewel(13.2 + flick, 8, 1.55, eye);
      }
    } else if (race === 'sylvan') {
      g.rotate(fem ? -0.18 : 0.07);
      p(ramp(11, 2, 13, -10, skin, skin, '#fcdd93'), [8, -4, 17, -6, 28, -14 + flick, 23, -3, 18, 2, 10, 5]);
      p('#632a4694', [11, 0, 16, -3, 25, -11 + flick, 19, -1, 11, 3], null);
      p(gold, [18, -6, 20, -7, 21, -1, 19, 1], ink, 0.65);
      jewel(19, 2, 1.75, eye);
      if (fem) jewel(19 + flick, 6, 1.35, gold);
    } else if (race === 'dreadborn') {
      p(ramp(11, -4, 9, 4, skin, '#802342'), fem ? [9, -3, 20, -8, 18, 0, 10, 4] : [10, -4, 22, -4, 17, 3, 10, 5]);
      jewel(16, 2, 1.85, gold);
    } else if (race === 'vulpin') {
      const x = (fem ? 16 : 21) + flick + (s === 1 && (t + 0.4) % 3.7 < 0.13 ? 2 : 0),
        y = fem ? -26 : -21;
      p(ramp(10, -6, 3, -16, skin, skin, ink), [4, -8, 9, -16, x, y, x - 0.5, -10, 14, 0, 10, -4]);
      p(cream, [8, -8, x - 1.4, y + 5, x - 2.5, -9, 13, -3, 12, -7, 11, -4], null);
      p('#c4675a', [12, -8, x - 2, y + 7, x - 3, -9], null);
      if (fem) jewel(14, -8, 1.35, gold);
      else p(ink, [x, -15, x - 4, -11, x, -12], null);
    } else if (race === 'tidekin') {
      p(ramp(10, 2, 16, -12, hair, skin, eye), [
        8,
        -5,
        18,
        -8,
        25,
        tip + flick,
        23,
        -6,
        28,
        -3,
        22,
        0,
        24,
        7 + flick,
        16,
        5,
        16,
        9,
        10,
        4,
      ]);
      for (const [x, y] of [
        [22, tip + 4],
        [26, -3],
        [21, 4],
      ])
        p('#e7fffd98', [11, 0, x, y + flick, 13, 2], null);
      oval(19, -3, 1, 1, cream);
      oval(17, -4, 0.65, 0.65, cream);
      jewel(15, 5, 1.8, gold);
      if (fem) jewel(15 + flick, 10, 1.4, eye);
    } else if (race === 'stonekin') {
      p(ramp(10, -5, 3, 10, '#f0ded2', skin, ink), [11, -4, 17, -6, 18, 2, 15, 6, 11, 5]);
      p('#ffffff50', [12, 0, 15, -3, 17, 1, 14, 3], null);
      jewel(16, 2, 2, eye);
    }
    g.restore();
  }
}
function gaze(g, b, v, s) {
  const { fem, eye, turn, hair, t, race } = v,
    { p, oval } = b;
  const wide = race === 'vulpin' || race === 'tidekin',
    solid = race === 'stonekin',
    slant = race === 'sylvan' || race === 'dreadborn';
  // Offset live blinks by hairstyle. Keep the still frame used for reduced motion
  // in the creator clear of a blink, including after changing a marking or turning.
  const phase = v.a.posedForPortrait ? 0 : turn * 0.18 + v.cut * 0.37 + v.mark * 0.69;
  const tick = (t + phase) % 4.66;
  const blink =
    v.rig.hit > 0.32 ? 0.09 : v.swing > 0 || v.a.portraitStill ? 1 : 1 - Math.max(0, 1 - Math.abs(tick - 3.61) / 0.084);
  g.save();
  g.translate(5.48 + (solid ? 0.48 : 0), 0.12);
  if (slant) g.rotate(-0.12);
  if (race === 'tidekin') g.scale(1, 1.06);
  if (race === 'vulpin') g.rotate(-0.095);
  if (solid && !fem) g.scale(1.05, 0.9);
  g.scale((wide ? 1.05 : 1) * (1 - s * turn * 0.058), solid ? 1.08 : 1);
  g.save();
  g.translate(0, (1 - blink) * 0.6);
  g.scale(1, Math.max(0.09, blink));
  const white = fem
    ? 'M-4 1C-4 -2 -2 -4.2 3.9 -3.7Q5 3.5 .5 4Q-3.2 4.2 -4 1Z'
    : 'M-4.2 -.8Q-.3 -3.2 4 -2.6L4 -.2Q3.8 3.6 .1 3.6Q-3.5 3.6 -4.2 -.8Z';
  const mask = path(g, white, cream, ink, 1.05);
  g.save();
  g.clip(mask);
  const x = s * (turn * (0.72 + 0.78 * v.rig.focus) + v.rig.look * 1.6) - 0.2;
  g.translate(0, 0.82 * v.rig.focus * Math.sin(v.rig.face));
  oval(x, 0, 3, 4, ink);
  oval(x, 0.3, 2.61, 3.45, eye);
  oval(x, -0.7, race === 'vulpin' || race === 'dreadborn' ? 1.24 : 1.78, 2.76, ink);
  oval(x - 0.75, -1.25, fem ? 1.12 : 0.93, 1, '#fff');
  oval(x + 1, 1.65, 0.57, 0.48, '#fffac9');
  g.restore();
  if (fem) {
    path(g, 'M-4.3 1Q-4 -4.8 2.4 -4.6L5.6 -5 4.2 -3.4 6.2 -3.6 4 -1.3Q4 -3.6 2.4 -3.1Q-3.3 -3.1 -4.3 1Z', ink, null);
  } else path(g, 'M-4.3 -.4Q.1 -3 4.3 -2.1L5.2 -3.2Q1.3 -4 -4.4 -1.8Z', ink, null);
  g.restore();
  const arch = (s < 0 ? 1 : 0) * (v.swing ? 0 : 0.75) + Math.sin(t * 2 + s) * 0.15;
  g.translate(0, v.swing * 0.89 - arch - (fem ? 0 : 0.35));
  if (fem) path(g, 'M-4.9 -3.5Q-1.6 -7.5 2.2 -6.7L4.6 -5.8Q-.6 -6.5 -4 -3.2Z', ink, null);
  else {
    p(hair, [-4.26, -2.15, -4.75, -4.2, 0.6, -6.1, 4.4, -5.8, 5.55, -4.4, 1, -4.1], ink, 0.74);
    p('#fff4bd70', [-3.7, -4.4, 1.4, -5.7, 3.5, -5, -0.8, -5], null);
  }
  g.restore();
}
function expression(g, b, v) {
  const { p, oval, ramp, jewel } = b,
    { fem, turn, race, eye, mark, hair } = v;
  const stone = race === 'stonekin',
    fox = race === 'vulpin',
    born = race === 'dreadborn';
  g.save();
  g.translate(turn * 1.32, 0.2);
  const shortBeard = !fem && ((race === 'human' && [0, 3].includes(v.cut)) || (born && v.cut === 2));
  if (shortBeard) {
    path(g, 'M-13 -3L-10 -2Q-9 6 -2 7L4 7Q12 5 12 -2L13 4L12 8L9 11L8 10L5 13L-3 14L-10 11L-13 5Z', hair, null);
    path(g, 'M-11 4L-7 8L-3 9L0 10L5 9L9 7L5 11L0 13L-7 10Z', '#2e162c58', null);
    path(g, 'M-10 6L-9 9L-6 10L-5 9Z', '#fff7e855', null);
  }
  if (stone && !fem) {
    path(g, 'M-15 1L-9 5L-4 6L0 5L6 6L14 1L13 13L7 12L1 19L-4 15L-11 16Z', ramp(-11, 4, 4, 15, hair, hair, ink), ink, 0.95);
    p('#fff2de58', [-13, 5, -6, 9, -10, 9, -9, 13], null);
    p('#00000045', [4, 10, 8, 8, 6, 12, 1, 16], null);
    jewel(1, 13.8, 2.55, gold);
  }
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    if (fox) {
      path(g, 'M0 7L4 3L12 .5L10 4L15 4.6L9 6L11 8L4 11L0 12Z', cream, null);
      p('#b140217a', [2, -1, 6, -5, 12, -5, 8, 3, 3, 5], null);
    } else {
      p('#51143527', [1, 1, 7, -2, 11, 1, 8, 5, 4, 4], null);
      p('#fff9c54d', [4, 3, 11, 1, 10, 3, 7, 4], null);
    }
    if (stone) {
      p('#31194086', [9, 0, 14, -2, 11, 2, 13, 4, 8, 6, 10, 3], null);
      p(eye, [10, -1, 13, -2, 10, 2, 12, 4, 9, 3], null);
    }
    if (born) p('#7e204599', [1, -2, 12, -7, 10, 0, 5, 4], null);
    if (fem && !fox) oval(8.5, 4.1, 2.85, 1.25, '#eb51646b');
    if (mark === 1) p('#b01d37', [2, -1, 3, -3, 12, 1, 11.5, 5.2, 7, 3, 6, 7, 5, 2], null);
    if (mark === 2 || race === 'sylvan') {
      const c = mark === 2 ? cream : '#542933aa';
      for (let i = 0; i < 3; i++) oval(6.5 + 1.68 * i, 4.2 + (i % 2), 0.62, 0.62, c);
    }
    if (mark === 4 || race === 'tidekin')
      for (let i = 0; i < 2; i++)
        p(mark === 4 ? '#34263b' : '#135565', [6.5, 4 + i * 2, 11.9, 1 + i * 2, 10, 3 + i * 2, 6.8, 5 + i * 2], null);
    gaze(g, b, v, s);
    g.restore();
  }
  if (mark === 3) jewel(0, -4, 2.1, eye);
  if (fox) {
    oval(0, 7, 6.2, 4, cream);
    path(g, 'M-3.8 4.8Q-.3 3.2 3.7 4.8L1 7H-1Z', ink, ink, 0.68);
    p('#fff9', [-2.2, 4.8, 1.2, 4.6, -1.5, 5.6], null);
    path(g, 'M0 6Q1 8 4 7Q2 9 0 7.8Q-1.7 9 -4 7Q-1 8 0 6Z', ink, null);
  } else {
    if (!fem) {
      const w = stone ? 4 : 2.7;
      p('#5a163775', [-1, -0.4, 1, 1.8, w, 3.8, 1, 5.25, -w, 4.3], null);
      p('#ffe7a9aa', [-1, 1.6, 1.1, 1.7, 2.4, 3.7, -1.4, 3], null);
      p('#3b172d94', [-1.7, 4, 0.3, 4.65, 2.6, 3.95, 0.3, 5.4], null);
    } else {
      p('#5b193a80', [-0.45, 1.9, 1.55, 3.5, -1.1, 4.3], null);
      p('#ffe1b0ad', [-0.2, 1.9, 1, 2.9, -1.3, 2.8], null);
    }
    if (v.swing > 0.4) {
      path(g, 'M-3.2 6Q-.5 5.7 3.8 6L2 8L-2 8Z', ink, null);
      p(cream, [-2, 6.6, 2, 6.6, 1.3, 7.2, -1.5, 7.2], null);
    } else if (race === 'sylvan') {
      path(g, 'M-3 6.1Q.3 7.9 4.4 5.7Q2.8 8.7 -.6 7.8Z', ink, null);
      p('#ffecbeaa', [-1, 8.4, 2, 8.3, 0.5, 9], null);
    } else if (fem) {
      path(g, 'M-3.7 6.6Q-.5 7.7 4.4 5.6Q1.1 10 -3.7 6.6Z', '#72223b', ink, 0.45);
      p('#ffd3a8bb', [-1.1, 8, 2, 7.5, 0.9, 8.33], null);
    } else {
      path(g, 'M-4 6Q1 7.3 5.2 5.6Q4.3 9.6 -.5 9Q-3.5 8.6 -4 6Z', ink, null);
      path(g, 'M-3 6.8Q.2 7.5 4 6.55Q1 8.4 -2 7.8Z', cream, null);
    }
    if (born) p(cream, [1.3, 6.9, 3.8, 6.4, 2.5, 9.6], ink, 0.36);
  }
  g.restore();
}
// Each cut has its own rear silhouette as well as a distinct fringe. The swing at the free end
// trails the head by a quarter beat. Plaits and ribbons remain visible beneath helmets.
function locks(g, b, v) {
  const { p, oval, ramp, jewel } = b,
    { fem, t, run, hair, dye, cut } = v;
  const drift = Math.sin(t * 3) * 1.6 - v.rig.wind * 5 + 4 * v.rig.trailing + run * 1.45 * Math.sin(v.rig.phase - 0.54);
  const shade = ramp(-9, -18, 4, 37, hair, hair, ink);
  if (cut === 0 && fem) {
    g.save();
    g.translate(-9, -9);
    g.rotate(0.08 - drift * 0.037);
    path(g, 'M4 -5C-11 -13 -18 0 -14 11Q-10 24 -18 23Q-12 30 -7 21Q-6 31 -14 34C2 32 -4 10 1 9L3 20Q8 13 4 -5Z', shade);
    path(g, 'M-10 3Q-9 -4 -2 -5Q-13 1 -10 13L-13 8L-11 -1Z', '#fff1b840', null);
    path(g, 'M-4 7Q0 20 -9 27L-5 14L-10 16Z', '#190a2b4d', null);
    p(dye, [-9, 1, -11, -7, -4, -2, -2, -9, 1, -4, -3, 0, -3, 9, -7, 3, -10, 8], ink, 0.82);
    jewel(-5, 0.5, 2, gold);
    g.restore();
  }
  if (cut === 1 || cut === 4 || (fem && cut === 0)) {
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.rotate(-s * drift * 0.019);
      const ends = cut === 4 ? (fem ? 15 : 8) : fem ? 22 : 14;
      p(shade, [6, -11, 13, -8, 15, 4, 17, ends - 2, 12, ends - 4, 10, ends, 6, 8]);
      p('#fff0bf38', [11, 1, 13, -2, 15, ends - 4, 12, ends - 7], null);
      if (cut === 1 && (fem || s < 0)) {
        const length = fem ? 6 : 5;
        for (let i = 0; i < length; i++) {
          const x = 13 + i * 0.8,
            y = 6 + 4 * i;
          p(hair, [x - 4, y - 4, x + 4.5, y - 2, x + 2.5, y + 5, x - 4, y + 2], ink, 0.85);
          p('#fff2ba66', [x - 3, y - 2, x + 2, y, x - 2, y], null);
        }
        jewel(13 + length * 0.8, 5 + length * 4, 2.6, gold);
      }
      g.restore();
    }
  }
  if (cut === 2) {
    if (fem) {
      g.save();
      g.translate(-3, -14);
      g.rotate(0.2 - drift * 0.03);
      path(g, 'M-3 3Q-12 -9 -19 7Q-16 4 -13 6C-12 12 -25 16 -17 28Q-11 19 -6 21Q2 22 -3 3Z', shade);
      path(g, 'M-15 21L-13 11Q-11 11 -9 6L-8 11Z', '#fff2ba66', null);
      g.restore();
    }
    const x = -2 + drift * 0.55,
      y = fem ? -18 : -17;
    oval(x, y, 9, 8, ink);
    oval(x, y, 7.8, 6.9, ramp(-10, -25, 8, 9, '#fffabf', hair, hair, ink));
    p(dye, [-9, -15, 4, -17, 5, -14, -10, -12], ink, 0.85);
    jewel(-2, -16, 1.85, gold);
  }
  if (cut === 3) {
    g.save();
    g.translate(drift * 0.28, 0);
    path(
      g,
      fem
        ? 'M-12 -8L-18 -19L-9 -17L-12 -24L-4 -21L-1 -26L4 -17L9 -20L9 -9Z'
        : 'M-11 -8L-12 -17L-7 -15L-4 -24L0 -19L5 -22L10 -11L5 -6Z',
      ramp(0, -24, 0, 15, cream, hair, hair, ink),
    );
    g.restore();
  }
}
const haircuts = [
  [
    'M-13 3L-17 -5L-14 -5L-19 -12L-11 -11L-13 -16Q-4 -15 5 -22L5 -18Q18 -16 15 -5L13 2L11 -6L8 -9L-3 -6L0 -10Q-10 -6 -10 -8L-10 -3Z',
    'M-13 7Q-19 -5 -12 -13Q-2 -21 9 -15Q16 -12 13 5L10 1L10 -6Q6 -7 5 -12Q-1 -3 -11 -4Q-13 0 -10 3Z',
  ],
  [
    'M-12 4L-15 -4L-12 -13L-6 -17L5 -16Q16 -15 14 -6L12 3L10 -5L5 -8L3 -11L1 -6L-4 -10L-11 -5Z',
    'M-13 10Q-18 0 -14 -10Q-10 -19 1 -17Q13 -18 15 -7L13 11Q10 3 11 -4Q3 -6 1 -12Q0 -6 -10 -4Q-10 5 -13 10Z',
  ],
  [
    'M-13 0L-15 -7Q-12 -16 -1 -15Q12 -16 14 -7L13 2L10 -6L6 -10L2 -7L-4 -10L-11 -6Z',
    'M-13 6Q-17 -6 -11 -12Q0 -17 10 -13Q17 -8 12 8L10 -6L3 -10Q0 -7 -7 -7L-3 -11L-10 -8Z',
  ],
  ['M-11 -8L-8 -13L-2 -16L6 -14L11 -8L6 -9L1 -4L-5 -10Z', 'M-11 -7L-8 -14L-1 -17L6 -14L12 -8Q6 -10 1 -9Q0 -4 -6 -4L-3 -9Z'],
  [
    'M-14 9L-17 -4L-12 -14L-1 -17L12 -13L15 -7L14 8L10 4L10 -5L7 -5L5 -9L4 -5L-2 -6L-5 -10L-5 -6L-10 -5L-11 7Z',
    'M-15 12C-21 -5 -13 -17 -2 -17Q15 -19 15 -3L13 12L10 8L10 -5L6 -4L6 -9L2 -4L-1 -5L-1 -9L-4 -5L-10 -4L-11 9Z',
  ],
];
function fringe(g, b, v) {
  const { p, ramp, jewel } = b,
    { cut, hair, t, fem, back } = v;
  const gloss = ramp(-12, -22, 8, 22, '#ffeda7', hair, hair, ink);
  g.save();
  g.translate(0, 0.24 * Math.sin(3 * t));
  if (back) {
    path(
      g,
      fem
        ? 'M-14 -6Q-12 -18 3 -16Q19 -13 14 6L12 12L9 9L6 15L-1 12L-6 17L-12 12L-14 4Z'
        : 'M-14 -6L-11 -14L-1 -17L9 -14L14 -6L12 7L8 13L4 10L-2 14L-5 10L-8 12L-13 5Z',
      gloss,
    );
    path(g, 'M-12 -7Q-4 -16 8 -10Q-3 -13 -4 -9L-5 -11Z', '#ffe3ac55', null);
    path(g, 'M-12 -1Q-6 10 0 8L4 3L5 10L11 6L7 12L1 10L-4 12Z', '#15062755', null);
    if (cut === 1 || cut === 2 || (fem && cut === 0)) {
      p(v.dye, [-13, -4, -1, 0, 13, -4, 12, -1, 0, 3, -12, -1], ink, 0.78);
      jewel(0, 2, 2.4, gold);
    }
  } else {
    path(g, haircuts[cut][+fem], gloss, ink, 1.23);
    if (cut === 3) p('#fff5c856', [-6, -11, -1, -15, 4, -12, -1, -13], null);
    else {
      path(
        g,
        fem ? 'M-12 -7Q-9 -16 2 -15Q-4 -14 -7 -10L-7 -12L-10 -8Z' : 'M-12 -11Q-5 -12 3 -18Q0 -12 -6 -11L-4 -13L-9 -10Z',
        '#fff1c654',
        null,
      );
      path(g, 'M6 -13L10 -12L13 -9L10 -10L11 -8Z', '#fff6ce40', null);
    }
    if (fem && (cut === 0 || cut === 4)) {
      p(gold, [-14, -5, -13, -10, -9, -9, -11, -6, -9, -3], ink, 0.7);
      jewel(-11.9, -6, 1.62, v.eye);
    }
  }
  g.restore();
}
function crown(g, b, v) {
  const { p, ramp, jewel } = b,
    { fem, race, skin, eye, t } = v;
  if (race === 'human' || race === 'vulpin') return;
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    if (race === 'dreadborn') {
      path(
        g,
        fem ? 'M8 -10C18 -14 13 -19 16 -26L20 -20Q25 -8 12 -4Z' : 'M8 -10L12 -15L20 -14L25 -21L24 -11L19 -5L12 -3Z',
        ramp(10, -4, 6, -16, '#723446', '#c76a38', '#fff5ba'),
      );
      p('#fff3bf99', fem ? [10, -10, 16, -14, 17, -20, 18, -14, 14, -10] : [10, -10, 13, -14, 20, -13, 14, -11], null);
      p(gold, fem ? [14, -13, 20, -11, 19, -9, 13, -11] : [14, -14, 17, -14, 17, -5, 15, -5], ink, 0.82);
    } else if (race === 'stonekin') {
      p(
        ramp(0, -17, 4, 12, '#fff0ce', skin, ink),
        fem ? [7, -9, 14, -19, 17, -10, 12, -4] : [4, -10, 11, -16, 18, -10, 12, -4],
        ink,
        1,
      );
      p('#ffffff66', fem ? [14, -17, 13, -6, 9, -9] : [11, -15, 12, -6, 7, -10], null);
      jewel(12, -8, 1.8, eye);
    } else {
      const sea = race === 'tidekin',
        c = sea ? '#53d8cd' : '#94ce58';
      g.rotate(Math.sin(t * 2.44 + s) * 0.047);
      if (fem) {
        p(c, [8, -9, 9, -16, 13, -21, 14, -11, 10, -8], ink, 0.83);
        p('#fffee1a6', [10, -10, 12, -18, 12, -11], null);
      }
      p(c, [8, -9, 12, -14, 18, -15, 14, -10, 9, -8], ink, 0.83);
      p(gold, [9, -9, 16, -13, 12, -9], null);
      if (sea) jewel(11, -9, 1.56, cream);
    }
    g.restore();
  }
}
// Open visors retain the player's expression, eye colour, marks and ancestry as equipment changes.
function helmet(g, b, v, helm) {
  const { p, oval, ramp, jewel } = b,
    { mage, ranger, warrior, hemo, necro, stalker, c, trim, light, glint, cloth, back, fem, race, t, run } = v;
  const metal = ramp(-11, -22, 13, 25, glint, helm, ink),
    sway = Math.sin(t * 3) * 1.6 - v.rig.wind * 4 + run * 1.9 * Math.sin(v.rig.phase - 0.85);
  if (warrior) {
    p(
      ramp(-2, -28, 2, 15, '#ffd457', '#f13722', '#6d0b24'),
      fem
        ? [-4, -15, -8, -22, -16, -20, -20 + sway, -7, -24 + sway, 5, -27 + sway, -13, -19, -25, -8, -26, 0, -22, 3, -15]
        : [2, -17, -3, -25, -13, -27, -20, -25, -27 + sway, -12, -20 + sway, -15, -23 + sway, -8, -13, -10, -7, -20, -1, -16],
    );
    p('#ffdb8c99', [-3, -22, -12, -25, -18, -22, -10, -23], null);
  } else if (ranger) {
    p(ramp(0, -30, 3, 18, cream, '#e34a22', '#641c36'), [5, -14, 13, -25, 21 + sway, -29, 17, -23, 20, -23, 9, -13]);
    if (fem) p(cream, [4, -11, 6, -21, 10 + sway, -27, 11, -21, 8, -14], ink, 0.7);
  }
  if (back) {
    path(g, 'M-15 5L-16 -7L-11 -15L1 -20L12 -15L16 -6L15 7L1 14L-12 10Z', metal);
    p(trim, [-14, 0, 0, 5, 15, -1, 14, 2, 0, 8, -13, 3], ink, 0.7);
    jewel(0, 5, fem ? 2.8 : 3.6, c);
    return;
  }
  const hood = fem
    ? 'M-15 12L-17 -2Q-16 -15 0 -22Q18 -16 16 3L14 14L10 7L11 -5L1 -11L-11 -5L-10 8Z'
    : 'M-14 8L-16 -7L-12 -15L0 -21L12 -15L16 -7L14 8L11 3L11 -5L0 -11L-11 -5L-11 3Z';
  path(g, hood, metal);
  p(trim, [-12, -6, 0, -14, 12, -6, 12, -4, 0, -10, -12, -4], ink, 0.85);
  p('#ffffff9c', [-13, -9, -10, -14, -2, -18, -9, -12], null);
  if (warrior) {
    p(ramp(-2, -22, 5, 14, '#fffcc4', gold, '#ac6b2e'), [-4, -17, 0, -23, 4, -17, 1, -8, 0, -5, -2, -9], ink, 0.8);
  } else if (necro && !hemo) {
    path(g, 'M-5 -14Q-6 -20 0 -20Q6 -20 5 -14L3 -12L2 -9H-2L-3 -12Z', cream, ink, 0.79);
    oval(-2.3, -14.4, 1.4, 1.9, ink);
    oval(2.3, -14.4, 1.4, 1.9, ink);
  } else {
    if (mage) p(cream, [-10, -11, -12, -21, -5, -18, 0, -25, 5, -18, 12, -21, 10, -11, 0, -15], ink, 0.9);
    jewel(0, -14, 3.5, c);
  }
  if (stalker) path(g, 'M-12 4L0 2L12 4L8 12L1 15L-8 12Z', ramp(-8, 3, 3, 12, light, cloth, ink), ink, 0.96);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    if (warrior) p(trim, fem ? [10, -4, 17, -10, 14, 0, 10, 7] : [10, -5, 17, -8, 15, 1, 11, 4], ink, 0.84);
    if (hemo || fem) {
      p(trim, [12, -5, 16, -8, 13, 3], ink, 0.72);
      jewel(13 + sway * 0.17, 5, 1.9, c);
    }
    if (necro && !hemo && race !== 'dreadborn' && race !== 'vulpin')
      p(ramp(8, -5, 6, -18, '#6f502f', '#ffe3ac', cream), [10, -8, 17, -14, 19, -23, 22, -13, 18, -8, 13, -6]);
    g.restore();
  }
}
export function faceArt(g, b, v, helm) {
  const { fem, race, skin, hair, back } = v;
  g.save();
  g.translate(0, fem ? -27.1 : -26.5);
  locks(g, b, v);
  ears(g, b, v);
  const profile = (profiles[race] || profiles.human)[+fem];
  path(g, profile, back ? hair : skin, ink, 1.65);
  if (!back) {
    path(g, profile, b.ramp(-6, -9, 9, 21, '#fff3c764', '#ffc06b0d', '#53163051'), null);
    expression(g, b, v);
  }
  if (helm) helmet(g, b, v, helm);
  else fringe(g, b, v);
  crown(g, b, v);
  g.restore();
}
