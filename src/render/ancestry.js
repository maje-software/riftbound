// The same articulated, palette-driven faces are drawn in creation, portraits and the live world.
const ink = '#181524',
  cream = '#fff0cd',
  peach = '#f39973',
  gleam = '#ffe6a4';
const facets = {
  human: [-13, -3, -10, -10, -4, -13, 6, -13, 13, -8, 13, 1, 11, 7, 5, 12, -3, 12, -11, 7],
  sylvan: [-12, -6, -7, -12, 7, -12, 12, -6, 12, 3, 10, 7, 2, 13, -2, 13, -10, 7, -12, 3],
  stonekin: [-15, -6, -8, -13, 9, -12, 15, -4, 15, 6, 7, 11, -6, 11, -14, 7],
  vulpin: [-14, -5, -6, -12, 7, -12, 14, -6, 13, 1, 17, 5, 11, 7, 13, 9, 3, 12, -3, 12, -14, 9, -11, 7, -17, 5, -13, 0],
  dreadborn: [-13, -6, -8, -12, 8, -11, 13, -6, 13, 3, 9, 9, 3, 13, -3, 13, -11, 7, -13, 2],
  tidekin: [-14, -3, -11, -9, -4, -13, 5, -13, 11, -8, 14, -2, 13, 4, 9, 9, 3, 12, -3, 12, -10, 8, -13, 4],
};
// Features that silhouette even at game zoom.
function ears(g, b, v) {
  const { p, ramp, jewel, oval } = b,
    { race, skin, hair, eye, t } = v;
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    const flick = Math.sin(2.3 * t + d) * 0.85;
    if (race === 'human') {
      oval(12, 1, 3.75, 4.8, ink);
      oval(12, 1, 2.65, 3.6, skin);
      oval(12.5, 1, 1.4, 2, '#98493d77');
      if (d === -1 || v.fem) {
        oval(13, 6, 1.3, 2, ink);
        oval(13, 6, 0.8, 1.6, gleam);
      }
    }
    if (race === 'sylvan') {
      p(ramp(12, 1, 11, -9, skin, '#f6df89'), [8, -3, 17, -5, 27, -14 + flick, 24, -4, 19, 2, 11, 5]);
      p('#6e345584', [11, -1, 16, -3, 25, -11 + flick, 18, 0, 12, 3], null);
      p(gleam, [17, -5, 19, -6, 20, 1, 18, 2], ink, 0.5);
      jewel(19, 3, 1.7, eye);
    }
    if (race === 'dreadborn') {
      p(ramp(11, -4, 9, 4, skin, '#8f2644'), [9, -3, 22, -6, 16, 3, 10, 4]);
      jewel(16, 2, 1.7, gleam);
    }
    if (race === 'vulpin') {
      const tip = 18 + flick + (d === 1 && (t + 0.4) % 3.7 < 0.15 ? 2 : 0);
      p(ramp(10, -6, 3, -15, skin, skin, ink), [4, -8, 10, -16, tip, -23, 18, -11, 14, 0, 10, -4]);
      p(cream, [8, -8, tip - 1, -19, 15, -9, 13, -3, 12, -7, 11, -4], null);
      p('#c86d69', [12, -9, tip - 2, -17, 14, -9], null);
    }
    if (race === 'tidekin') {
      p(ramp(10, 2, 17, -14, hair, skin, eye), [
        9,
        -6,
        18,
        -8,
        25,
        -16 + flick,
        24,
        -6,
        29,
        -4,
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
        [23, -12],
        [25, -4],
        [21, 4],
      ])
        p('#effff590', [11, 0, x, y + flick, 13, 2], null);
      for (let i = 0; i < 2; i++) oval(18 + i * 2, -3 + i, 0.65, 0.65, '#f6ffdf');
      jewel(15, 5, 1.8, gleam);
    }
    if (race === 'stonekin') {
      p(ramp(10, -5, 3, 10, '#f0ded2', skin, ink), [11, -4, 17, -6, 18, 2, 15, 6, 11, 5]);
      p('#ffffff50', [12, 0, 15, -3, 17, 1, 14, 3], null);
      jewel(16, 2, 2, eye);
    }
    g.restore();
  }
}
function locks(g, b, v) {
  const { p, ramp, jewel, oval } = b,
    { cut, hair, dye, t, run, fem, race } = v;
  const gloss = ramp(-8, -21, 5, 19, '#fff2bf', hair, hair, ink);
  const drift = Math.sin(t * 3) * 1.4 - run * 5;
  // Back locks, plaits and pins.
  if (cut === 1 || cut === 4 || (fem && cut === 0)) {
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      p(ramp(8, -11, 4, 28, hair, hair, ink), [5, -10, 13, -9, 15, 4, 18 + s * drift, 14, 13 + s * drift, 12, 11, 20, 6, 10]);
      if (cut === 1) {
        const end = s === -1 ? 28 : 20;
        for (let y = 6; y < end; y += 4.4) {
          const x = 13.5 + y * (0.19 + s * drift * 0.04);
          p(hair, [x - 3.9, y - 3, x + 4.5, y - 1, x + 2.3, y + 5, x - 3.7, y + 2], ink, 0.85);
          p('#fff0bf55', [x - 2.5, y - 2, x + 2.3, y + 0.5, x - 2, y], null);
        }
        jewel(13.5 + end * (0.19 + s * drift * 0.04), end + 1, 2.4, gleam);
      }
      g.restore();
    }
  }
  if (cut === 2) {
    oval(-3 + drift * 0.44, -16, 8.9, 8.6, ink);
    oval(-3 + drift * 0.44, -16, 7.6, 7.2, gloss);
    p(dye, [-9, -15, 4, -17, 5, -14, -10, -12], ink, 0.85);
    jewel(-2, -16, 2, gleam);
  }
  if (cut === 3) {
    for (let j = -1; j <= 1; j++) p(gloss, [j * 6 - 5, -9, j * 9 - 4, -18 - (j === 0 ? 6 : 0), j * 6 + 5, -10, j * 6 + 3, -5]);
  }
}
function fringe(g, b, v) {
  const { p, ramp, jewel } = b,
    { cut, hair, t, fem, race, skin, eye } = v;
  const gloss = ramp(-6, -19, 2, 17, '#fff3c7', hair, hair, ink),
    k = Math.cos(t * 2) * 0.45;
  if (v.back) {
    p(gloss, [-14, -6, -10, -13, -1, -16, 10, -12, 14, -5, 12, 5, 8, 11, 5, 9, 1, 14, -2, 10, -8, 13, -12, 7]);
    p('#fff0bd55', [-12, -7, -4, -13, 6, -11, -3, -11], null);
  } else {
    const styles = [
      [
        -13, 2, -15, -6, -12, -11, -18, -10, -11, -16, 2, -17, 0, -20, 9, -16, 15, -10, 17, -5, 13, -6, 12, 2, 7, -6, 4, -4, 3,
        -10, -3, -6, -1, -10, -9, -5, -11, -1, -12, -4,
      ],
      [-12, 5, -15, -6, -11, -13, -4, -17, 7, -15, 13, -10, 14, 1, 12, 5, 10, -4, 4, -8, 1, -13, -3, -7, -11, -4],
      [-12, 0, -14, -6, -11, -12, -3, -15, 7, -14, 13, -10, 14, -4, 12, 1, 10, -6, 4, -9, 0, -8, -6, -10, -11, -6],
      [-10, -8, -7, -13, -2, -16, 6, -14, 11, -8, 6, -9, 1, -4, -5, -10],
      [
        -13, 7, -16, -6, -11, -14, -3, -16, 6, -15, 14, -10, 15, 8, 11, 6, 10, -4, 5, -4, 4, -8, 2, -4, -2, -4, -3, -10, -5, -4,
        -11, -5, -10, 6,
      ],
    ];
    g.save();
    g.translate(0, k);
    p(gloss, styles[cut], ink, 1.1);
    p(
      '#fff3c043',
      cut === 3 ? [-6, -11, -1, -15, 4, -12, -1, -13] : [-12, -10, -7, -14, 4, -14, -5, -12, -3, -11, -8, -12],
      null,
    );
    if (cut === 4 || (fem && cut === 0)) jewel(-10, -8, 2.1, gleam);
    g.restore();
  }
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    if (race === 'dreadborn') {
      p(
        ramp(8, -3, 8, -16, '#70333f', '#d78952', '#fff4bb'),
        [7, -9, 11, -14, 17, -15, 20, -24, 22, -15, 19, -9, 12, -4],
        ink,
        1.2,
      );
      p('#fff3bf99', [9, -10, 12, -13, 18, -14, 13, -11], null);
      p(ink, [13, -13, 16, -13, 18, -8, 15, -7], null);
      p(gleam, [14, -13, 15, -13, 17, -8, 16, -7], null);
    }
    if (race === 'stonekin') {
      p(ramp(0, -17, 4, 10, '#fff0ce', skin, ink), [5, -10, 11, -17, 17, -10, 12, -3], ink, 0.9);
      p('#ffffff66', [11, -15, 12, -6, 7, -10], null);
      p(eye, [9, -8, 12, -11, 13, -7, 11, -5], null);
    }
    if (race === 'sylvan' || race === 'tidekin') {
      const sea = race === 'tidekin';
      p(sea ? '#59ddd6' : '#89bc62', [8, -9, 12, -15, 18, -16 + k, 14, -10, 9, -8], ink, 0.65);
      p(gleam, [8, -8, 16, -14, 11, -8], null);
    }
    g.restore();
  }
}
function expression(g, b, v) {
  const { p, oval, ramp, jewel } = b,
    { turn, eye, skin, mark, hair, fem, race, t } = v;
  const blink = (t + turn * 0.09) % 4.76 < 0.116;
  g.save();
  g.translate(turn * 1.66, 0.25);
  if (race === 'vulpin') {
    for (const s of [-1, 1]) p(cream, [0, 6, s * 4, 3, s * 12, 1, s * 10, 4, s * 14, 5, s * 5, 10, 0, 11], null);
  }
  if (mark === 3) jewel(0, -4, 2.2, eye);
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    if (race === 'dreadborn') p('#72233b77', [2, -2, 11, -6, 9, 2, 4, 4], null);
    if (fem) oval(9, 4, 2.6, 1.6, '#fb756479');
    if (mark === 1) p('#b01d37', [1, -1, 3, -3, 12, 1, 12, 5, 7, 2, 6, 7, 5, 2], null);
    if (mark === 2 || race === 'sylvan')
      for (let i = 0; i < 3; i++)
        oval(7.1 + 1.68 * i, 3.7 + (i % 2), mark === 2 ? 0.7 : 0.4, mark === 2 ? 0.7 : 0.4, mark === 2 ? cream : '#804a40');
    if (mark === 4 || race === 'tidekin')
      for (let i = 0; i < 2; i++)
        p(mark === 4 ? '#34263b' : '#14587a', [7, 4 + i * 2, 12, 1 + i * 2, 10, 3 + i * 2, 7, 5 + i * 2], null);
    const x = 5.3;
    if (!blink) {
      oval(x, 0, 3.85, 4.1, ink);
      oval(x, 0.2, 3.4, 3.6, cream);
      oval(x + s * turn * 0.62, 0, 2.58, 3.39, eye);
      oval(x + s * turn * 0.62, -0.65, 1.94, 2.59, ink);
      oval(x - 0.65, -1.6, 1.07, 0.96, '#fff');
      if (fem) p(ink, [x + 1, -2, 11, -3, 8, 0.2, 7, -1], null);
    } else p(ink, [2, 1, 9, -0.5, 8.5, 1, 4, 2], null);
    p(race === 'stonekin' ? hair : ink, [1.35, -3, 7, -5.9, 10, -5, 8, -4.4, 2.1, -2.2], ink, 0.46);
    g.restore();
  }
  if (race === 'stonekin' && !fem) {
    p(ramp(0, 6, 0, 12, hair, hair, ink), [-14, 3, -6, 6, -1, 5, 6, 6, 14, 2, 13, 13, 6, 11, 1, 18, -5, 12, -10, 15], ink, 0.9);
    p('#fff0c237', [-11, 6, -5, 8, -9, 8, -9, 11], null);
    jewel(1, 13, 2.4, gleam);
  }
  if (race === 'vulpin') {
    oval(0, 6.5, 6, 3.9, cream);
    p(ink, [-3, 4, 0, 3.5, 3, 4, 0.8, 6.5, -0.8, 6.5], ink, 0.8);
    p('#fff9', [-1.8, 4, 1.4, 4, -1, 4.8], null);
    p(ink, [-3, 8, 0, 6, 3, 8, 0, 7.3], null);
  } else {
    p('#54173570', [-1, 2, 1.7, 4.1, -1, 4.6], null);
    p(ink, [-4, 6.7, 1, 7, 4.5, 5.8, 3, 8, -1, 8.5], null);
    if (race === 'dreadborn') p(cream, [1, 7, 3, 6.7, 2.6, 9], null);
  }
  g.restore();
}
export function unmasked(g, b, v) {
  const { p, ramp } = b,
    { race, skin, hair, fem } = v;
  g.save();
  g.translate(0, -26);
  g.scale(fem ? 0.966 : 1, 1);
  locks(g, b, v);
  ears(g, b, v);
  const face = facets[race] || facets.human;
  p(v.back ? hair : skin, face, ink, 1.65);
  if (!v.back) {
    p(ramp(-11, -8, 15, 17, '#ffe8af42', '#bf563510', '#4b1b303d'), face, null);
    expression(g, b, v);
  }
  fringe(g, b, v);
  g.restore();
}
export const bodies = {
  human: [1, 1],
  sylvan: [0.91, 1.075],
  dreadborn: [1.07, 1.05],
  stonekin: [1.2, 0.86],
  tidekin: [0.95, 1.025],
  vulpin: [0.91, 0.93],
};
