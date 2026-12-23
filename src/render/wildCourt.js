// The rare quadrupeds. Feet follow the stride while the shoulder, neck, jaw and crown anticipate a strike.
import { ctx as g } from './canvas.js';
import { art as path, at, line, circle as oval, shine, fade } from './battlePaint.js';
import { beginFigure, part } from './parts.js';
const { sin, max, abs, PI } = Math;
const ink = '#19162c',
  silver = '#fff9e6',
  gold = '#ffe079';
const coats = {
  snow: ['#fdffff', '#acc6d9', '#536895', '#263257', '#72eeff'],
  wood: ['#ffe3b5', '#b87544', '#724231', '#3c2330', '#9eff95'],
  bull: ['#ffdd83', '#cc7731', '#794024', '#3a2024', '#ffe275'],
  maw: ['#9996ca', '#51436d', '#2b2346', '#171428', '#eefa75'],
  hound: ['#e5ddc3', '#9fa7a8', '#48506a', '#292541', '#7bffc3'],
  lion: ['#ffe39d', '#d27a36', '#88393a', '#351b29', '#ffae39'],
  bear: ['#c0eafb', '#7699ae', '#465572', '#23233b', '#b8f8ff'],
};
function joint(x, y, u, v, w, b, c, edge = ink) {
  const a = Math.atan2(v - y, u - x),
    d = Math.hypot(v - y, u - x);
  at(x, y, 1, a, () => {
    g.beginPath();
    g.moveTo(0, -w);
    g.lineTo(d, -b);
    g.quadraticCurveTo(d + b * 1.6, 0, d, b);
    g.lineTo(0, w);
    g.quadraticCurveTo(-w * 1.5, 0, 0, -w);
    g.fillStyle = c;
    g.fill();
    g.strokeStyle = edge;
    g.lineWidth = 1.25;
    g.stroke();
  });
}
function feet(side, c, m, drop, hoof, heavy) {
  for (const d of [-1, 1]) {
    const gait = side * d;
    const x = (heavy ? 16 : 14) * d + side * 4.3,
      reach = m.step * gait * 8 + d * (m.wind * 3 + m.strike * 4.8);
    const floor = 14 + (side - 1) * 0.9 - max(0, m.lift * gait) * 8 - (d === 1 ? m.strike * 4 : 0);
    const px = x + reach - d * (hoof ? 1 : 0);
    const knee = x + d * (d < 0 ? -4.7 : 1.4) + reach * 0.62;
    const ankle = px - d * 2.4;
    const j = floor - 7.2 - max(0, m.lift * gait) * 1.8;
    const shade = side < 0 ? c[3] : c[1];
    const width = heavy ? 1.54 : 1;
    joint(knee, j, ankle, floor - 1.8, 1.94 * width, 1.18 * width, side < 0 ? c[3] : c[2]);
    joint(x, -8 + drop, knee, j, 3.55 * width, 1.45 * width, shade);
    if (side > 0) line(c[0], 1, x + 2, -5 + drop, knee + 1, j, ankle + 0.6, floor - 2);
    at(ankle, floor, 1, 0, () => {
      if (hoof) {
        path('M-1 -3L1 -3L4 1L2 2L-2 1Z', ink, ink, 0.8);
        line(c[0], 0.7, 1, -2, 3, 0.5);
      } else {
        path('M-3 1L-2 -4L2 -3L6 -1L6 2L-2 2Z', shade, ink, 1.2);
        for (let i = 0; i < 3; i++) line(silver, 0.9, 4 - i * 2, 0, 5.5 - i * 2, 1.9);
      }
    });
  }
}
// The lit points of an antler.
const tines = [
  [7, -36],
  [21, -39],
  [30, -38],
  [33, -31],
  [22, -18],
];
function antler(side, c, t, name) {
  at(side * 2, -5, side < 0 ? 0.81 : 1, side * 0.15, () => {
    g.scale(side, 1);
    part('rack ' + name, () => rack(c));
    for (const [x, y] of tines) {
      shine(x, y, 5 + sin(t * 4 + x) * 2, c[4] + '96');
      oval(x, y, 0.9, 0.9, c[0]);
    }
    at(19, -22, 1, 0.24 * sin(t * 3 + side), () => {
      line('#edd2a5', 0.65, 0, 0, 0, 7);
      path('M0 4L2 8L0 12L-2 8Z', c[4], ink, 0.65);
    });
  });
}
function rack(c) {
  // Tines grow out of one continuous trunk, with a second blade of reflected colour.
  const trunk =
    'M-2 2Q0 -6 6 -11L5 -22L9 -16L12 -21Q11 -30 7 -36Q14 -31 15 -23L20 -29L21 -39L24 -32L30 -38Q28 -31 21 -25Q28 -26 33 -31Q30 -23 17 -20L12 -13Q18 -13 22 -18Q21 -11 9 -9L2 2Z';
  path(trunk, fade(0, -35, 0, 1, c[0], c[4], c[2], c[3]), ink, 1.25);
  path('M-1 0L8 -13L8 -11L21 -27L27 -32L21 -25L13 -16L5 -7Z', silver);
  line(c[0], 0.86, 14, -21, 12, -28, 9, -33);
  line(c[0], 0.85, 20, -24, 27, -26, 31, -29);
  path('M6 -12L0 -19L3 -12L7 -9Z', c[4], c[3], 0.7);
}
function stag(c, t, m, act) {
  beginFigure();
  const drop = 0.76 * sin(t * 2.6) + abs(m.step) * 1.35 + m.wind * 3.5 - m.strike * 2;
  const frost = c === coats.snow,
    name = frost ? 'of snow' : 'of thorns';
  const white = c[0],
    mid = c[1],
    dark = c[2];
  feet(-1, c, m, drop, true, false);
  at(-m.flinch * 2 + m.strike * 3, drop, 1, 0, () => {
    at(-20, -12, 1, 0.21 * sin(5 * t), () => {
      part('scut ' + name, () => {
        path('M3 -4Q-4 -7 -9 -4L-14 -8Q-13 -1 -7 2L-9 2L-2 4L4 1Z', white, ink, 1.15);
        path('M-13 -6L-5 -3L2 -2L0 2L-6 0Z', dark);
      });
    });
    part('stag ' + name, () => {
      const fur = fade(-1, -20, 2, 4, white, mid, dark);
      path('M-24 -12Q-24 -22 -13 -20Q4 -17 14 -23L22 -19Q26 -12 20 -3L15 2L10 -1Q-3 -5 -11 -3L-16 1L-21 -2Z', fur, ink, 1.6);
      path('M-22 -13Q-18 -21 -11 -18L-2 -16L-15 -14L-12 -10L-17 -12L-16 -5Z', white);
      path('M-12 -6Q-3 -10 10 -9L17 -13L12 -4L7 -2Z', dark);
      for (let j = 0; j < 6; j++) pathSpot(-13 + j * 4, -12 + sin(j * 3.7) * 1.85, j % 2 ? 0.84 : 1.22, white);
    });
    at(13, -15, 1, (act === 'charge' ? 0.78 : 0.31) * m.wind + 0.46 * m.strike + 0.045 * sin(t * 2.7) + m.flinch * 0.12, () => {
      part('neck ' + name, () => {
        path(
          'M-6 -4L0 -10L-2 -13L7 -17L4 -19L12 -29L20 -24L16 -15L20 -11L14 -10L15 -3L10 -5L8 4L6 1L3 12L-2 7L-5 12L-6 2',
          fade(0, -22, 10, 4, mid, white, mid, dark),
          ink,
          1.4,
        );
        path('M-6 -4L-11 -3L-7 -9L-11 -9L-2 -15L-6 -16L8 -23L4 -19L12 -21L1 -10L4 -10L-3 -6L0 2Z', white, dark, 0.8);
        path('M10 -20L16 -20L13 -11L16 -10L10 -7L8 -2L7 -8L1 -3Z', dark);
        path('M-4 -9L9 -2L15 -10L12 -4L8 1L-5 -6Z', '#9e703f', ink, 1);
        line(gold, 1, -4, -8, 9, -1, 14, -8);
      });
      at(9, -1, 1, 0.17 * sin(t * 2.9), () => {
        path('M0 -1L4 4L0 11L-4 4Z', c[3], gold, 1.3);
        path('M0 1L2 4L0 8L-2 4Z', c[4]);
        shine(0, 4, 8, c[4] + '90');
      });
      at(14, -25, 1, -0.12 + 0.06 * sin(2.4 * t) + 0.24 * m.wind - 0.15 * m.strike, () => {
        antler(1, c, t, name);
        part('deer ' + name, () => {
          path('M-5 -4L-2 -10L6 -8L10 -2L17 5L15 10L10 10L3 6L-4 7L-9 1Z', white, ink, 1.5);
          path('M-8 -2L3 -2L4 2L14 8L10 9L2 5L-4 6Z', mid);
          path('M-4 -2L7 -4L6 1L3 3Z', c[3]);
          path('M1 -1L6 -2L4 1Z', c[4]);
          oval(4, -1, 0.8, 0.7, white);
          shine(4, -1, 5, c[4] + '72');
          path('M12 4L18 5L16 9L13 8Z', ink);
          line(ink, 0.86, 9, 6, 13, 8, 16, 8);
        });
        at(-5, -3, 1, 0.14 * sin(t * 3.5) + 0.45 * m.wind, () => {
          part('deer ear ' + name, () => {
            path('M0 0Q-10 2 -16 -8Q-6 -10 1 -3Z', mid, ink, 1.1);
            path('M-2 -2L-13 -7L-7 -6Z', c[3]);
          });
        });
        antler(-1, c, t, name);
        part('brow jewel ' + name, () => {
          path('M-5 -7L3 -9L-1 -4L-4 -3Z', gold, c[2], 0.6);
          path('M-1 -12L2 -8L-1 -5L-3 -8Z', c[4], ink, 0.72);
        });
      });
    });
  });
  feet(1, c, m, drop, true, false);
  for (let j = 0; j < 9; j++) {
    const u = (t * 0.47 + j * 0.3819) % 1;
    g.save();
    g.globalAlpha *= sin(u * PI) * 0.74;
    const x = -31 + sin(t + j * 12) * 13 + u * 25,
      y = 8 - u * 48;
    at(x, y, 0.4 + 0.4 * u, t + j, () => path('M-1 -4L1 -4L1 -1L4 0L1 1L0 4L-1 1L-4 0L-1 -1Z', frost ? '#acfaff' : gold));
    g.restore();
  }
}
function pathSpot(x, y, r, c) {
  oval(x, y, r, r * 0.7, c, -0.23);
}

function goldhorn(t, m, c) {
  at(22, -11 + m.wind * 5 + m.strike * 3, 1, 0.38 * m.wind + 0.22 * m.strike + 0.034 * sin(t * 3), () => {
    part('golden horns', () => goldhorns(c));
    for (let j = 0; j < 5; j++) {
      const u = (t * 1.6 + j * 0.2) % 1;
      oval(15 + u * 14, 4 + u * 4 - sin(u * 3.14) * 4, 1 + u * 4, 1 + u * 2, '#ffdeaa43');
    }
  });
}
function goldhorns(c) {
  // A foreshortened second horn crosses the far cheek.
  path('M4 -13Q22 -15 18 -31Q29 -22 19 -13L10 -7Z', c[1], ink, 1.3);
  path('M-6 -17L5 -19L13 -11L12 -5L18 2L16 9L8 10L1 7L-6 6L-10 -6Z', fade(0, -21, 1, 10, c[0], c[1], c[3]), ink, 1.6);
  path('M-14 -16L1 -25L-1 -21L11 -19L4 -13L3 -6L-3 -11L-13 -7L-10 -12L-18 -9Z', c[2], ink, 1.3);
  path('M-12 -17L-3 -21L-7 -16L1 -18L-3 -14Z', c[0]);
  path('M2 -10L11 -9L7 -5Z', ink);
  line(gold, 1.5, 6, -8, 9, -8);
  path('M6 2Q10 -2 17 0L20 4L16 9L7 8Z', '#67414a', ink, 1.4);
  oval(11, 3, 1.4, 1.1, ink);
  oval(17, 3, 1.3, 1.2, ink);
  oval(15, 8, 3.7, 3.8, null, 0, ink, 2.7);
  oval(15, 8, 3.7, 3.8, null, 0, gold, 1.45);
  path('M-4 -7C-14 -7 -29 -18 -17 -36Q-18 -17 1 -16L4 -14Z', fade(-4, -32, -18, -9, '#ffffdc', gold, '#bb6a26'), ink, 1.7);
  path('M-17 -31Q-17 -16 1 -16L-4 -14Q-16 -15 -17 -31Z', silver);
  for (let j = 0; j < 3; j++) line(j === 0 ? gold : c[3], 1.1, -2 - j * 3, -16 - j * 0.5, -6 - j * 3, -7 - j * 1.3);
  shine(-18, -34, 10, '#ffdf6880');
}
function fang(style, t, m, c) {
  const lantern = style === 'maw',
    lion = style === 'lion',
    bear = style === 'bear';
  const [light, mid, , dark, glow] = c;
  at(21 + 4 * m.strike, -11 + 2 * sin(t * 2.1) - 5 * m.wind, 1, 0.24 * m.strike - 0.18 * m.wind, () => {
    if (lion || bear)
      part('mane of a ' + style, () => {
        for (let i = 0; i < 11; i++)
          at(-4, 0, 1, i * 0.51, () => {
            path('M-4 0Q-9 -14 -4 -20L-3 -17L4 -24L5 -11L10 -13L6 -1Z', i % 2 ? mid : c[2], ink, 0.94);
            path('M0 -8L2 -20L4 -12Z', light);
          });
      });
    if (lantern) {
      const sway = sin(t * 4) * 3;
      line(ink, 3, 3, -12, 5, -26, 15, -30, 24, -26, 26 + sway, -20);
      line('#b9a1bc', 1.25, 3, -12, 5, -26, 15, -30, 24, -26, 26 + sway, -20);
      at(26 + sway, -18, 1, sway * 0.11, () => {
        shine(0, 0, 19, '#ffce689f');
        path('M-3 -4H3L5 0L2 7H-2L-5 0Z', '#ff9f36', ink, 1);
        path('M-2 -3H2L2 4L0 6L-2 4Z', '#fffbc8');
      });
    }
    const reach = bear ? 15 : lion ? 16 : 22;
    g.scale(reach / 22, 1);
    at(-3, 0, 1, 0.13 + m.strike * 0.44 + m.wind * 0.38 + 0.065 * sin(t * 4), () =>
      part('jaw of a ' + style, () => {
        path('M0 -3L25 -1L21 6L9 9L2 7L-4 4Z', '#47162a', ink, 1.3);
        path('M1 0L22 1L11 4L8 7Z', '#c54a60');
        for (let j = 0; j < 6; j++) at(5 + j * 3, 5 - j * 0.3, 1, 0, () => path('M-2 0L2 -5L1 1Z', silver, ink, 0.65));
        path('M-1 4L12 8L23 4L19 9L6 10L0 8Z', mid, ink, 1.2);
      }),
    );
    part('head of a ' + style, () => {
      path('M-10 -6L-11 -19L0 -12L6 -16L14 -7L22 -6L24 -2L13 2L7 1L0 -2L-7 5Z', fade(0, -17, 5, 3, light, mid, dark), ink, 1.5);
      path('M-10 -7L-17 -10L-13 -3L-19 1L-9 1L-11 8L2 1L-3 -1Z', mid, ink, 1.1);
      path('M-2 -10L12 -7L6 -3Z', dark);
      path('M1 -9L10 -7L6 -5Z', glow);
      shine(6, -7, 7, glow + '6c');
      path('M17 -6L24 -7L23 -2L20 -1Z', ink);
      path('M0 -4L7 0L19 -2L12 1L4 -1Z', light);
      for (let j = 0; j < 5; j++)
        at(5 + 3.35 * j, j < 2 ? 0 : -j * 0.42, 1, 0, () =>
          path(j === 3 ? 'M-2 0L1 8L2 0Z' : 'M-2 0L0 4L2 0Z', silver, ink, 0.65),
        );
    });
  });
}
export function wildBeast(style, t, hit, act, m, type) {
  if (style === 'stag') return stag(type === 'thornstag' ? coats.wood : coats.snow, t, m, act);
  beginFigure();
  const c = coats[style] || coats.hound,
    bull = style === 'bull',
    bear = style === 'bear',
    hound = c === coats.hound;
  const heavy = bull || bear,
    mane = heavy || style === 'lion';
  const drop = abs(m.step) * 1.8 + sin(2.4 * t) * 0.9 + m.wind * 2.5;
  feet(-1, c, m, drop, bull, heavy);
  at(3 * m.strike - 3 * m.flinch, drop, 1, 0, () => {
    if (!bear) {
      at(-21, -9, 1, 0.23 * sin(t * 3) + m.strike * 0.4, () => {
        const tail = bull
          ? 'M0 0Q-8 -7 -9 3L-7 9L-12 15L-12 7Q-15 -17 2 -4Z'
          : 'M0 1Q-9 -6 -17 1L-29 -6Q-17 -5 -19 -10L-12 -8Q-3 -15 2 -5Z';
        part('tail of a ' + style, () => path(tail, c[1], ink, 1.4));
      });
    }
    g.save();
    g.scale(1, heavy ? 1.33 : 1);
    part(`${hit ? 'struck ' : ''}trunk of a ${style}`, () => {
      path(
        'M-24 -12Q-23 -20 -14 -17Q-5 -17 4 -20Q17 -24 22 -12L23 -4L13 2L-7 -4L-15 -1L-22 -2Z',
        fade(-4, -20, 1, 1, c[0], c[1], c[2], c[3]),
        ink,
        1.5,
      );
      path('M-23 -12L-16 -17L-7 -14L-15 -12L-20 -5Z', hit ? silver : c[1]);
      if (hound || style === 'maw') {
        for (let i = 0; i < 5; i++)
          at(-13 + i * 4, -15, 1, -0.26, () => {
            path('M-1 -1Q3 2 -1 10L-2 7L-3 10L-3 3Z', hound ? silver : c[0], c[3], 0.7);
          });
      }
    });
    for (let i = 0; i < (mane ? 5 : 3); i++)
      at(1 + i * 4, -15 - i * 0.64, 1, 0.04 * sin(t * 4 + i), () =>
        part('tuft of a ' + style, () => {
          path('M-3 4L-10 0L-6 -1L-13 -7L0 -5L5 4L-3 10Z', c[2], ink, 0.96);
          path('M-9 -5L-3 -2L1 4L-2 -4Z', c[0]);
        }),
      );
    g.restore();
    if (bull) goldhorn(t, m, c);
    else fang(style, t, m, c);
  });
  feet(1, c, m, drop, bull, heavy);
  if (heavy) path('M9 -4L16 -10L25 -6L22 0L15 3Z', c[2], ink, 1.14);
}
