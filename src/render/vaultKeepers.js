// Articulated dungeon bosses. The pendulums, irises, mantles and wings anticipate the monsters’ own attack clocks.
import { ctx as g } from './canvas.js';
import { oval as o, line as l, shape as p } from './horses.js';
import { glow } from './landscape.js';
import { state } from '../core/state.js';
const tau = Math.PI * 2,
  ink = '#141028',
  deep = '#392236',
  bronze = '#a3522a',
  gold = '#efac44',
  bright = '#fff29f',
  cold = '#58fcff',
  violet = '#af74ff';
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
function clock(x, y, r, t, c) {
  at(x, y, t, 1, 1, () => {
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
function tallow(e, t, wind) {
  const hop = e.hop ? Math.sin(Math.max(0, Math.min(1, e.hop.t / 0.95)) * Math.PI) : 0;
  g.translate(0, -hop * 58);
  g.scale(1 - 0.1 * hop, 1 + 0.2 * hop);
  for (const d of [-1, 1])
    at(0, 0, 0, d, 1, () => {
      cut('#74243b', [2, -24], [23, -32], [33, -5], [13, -12], [2, -1]);
      cut(bronze, [7, -16], [20, -16], [25, -8], [31, 2], [10, 2]);
      l(gold, 3, [13, -3], [23, -8]);
      const h = 7 * Math.sin(t * 7 + d) - 16 * wind - 11 * hop;
      at(17, -33, h * 0.022, 1, 1, () => {
        cut('#f7cd85', [0, -9], [14, -8], [23, 9], [17, 17], [0, 7]);
        round(21, 8, 10, bronze);
        if (d === 1) {
          l(ink, 7, [19, 15], [33, -27]);
          l(gold, 3, [19, 15], [33, -27]);
          cut(bronze, [24, -28], [35, -45], [48, -22]);
          fire(34, -42, 0.33, t + 1);
        } else {
          round(26, 7, 8, gold);
          lens(26, 7, 5, '#ff6324');
        }
      });
    });
  cut('#704438', [-23, -31], [-10, -49], [11, -49], [24, -32], [13, -12], [-4, -4], [-19, -15]);
  cut(gold, [-25, -33], [-12, -41], [1, -31], [14, -41], [25, -33], [0, -14]);
  lens(0, -24, 6, '#f4511f');
  g.translate(0, Math.sin(t * 7) * 2 - 4 * wind);
  fire(-4, -71, 0.79, t);
  cut('#ca813f', [-26, -56], [-30, -86], [-8, -76], [13, -78], [29, -84], [26, -52], [10, -39], [-9, -38]);
  cut('#fff4be', [-25, -72], [-18, -78], [2, -73], [20, -79], [25, -69], [18, -47], [9, -43], [0, -37], [-13, -43], [-24, -48]);
  p('#ecb970', [-25, -72], [-8, -69], [-18, -50], [-4, -39], [-18, -44]);
  for (const d of [-1, 1]) {
    at(0, 0, 0, d, 1, () => {
      cut('#2a1820', [2, -58], [18, -68], [16, -54], [8, -52]);
      o(10, -59, 3.2, 4.3, '#ff611c');
      l(ink, 3, [2, -63], [20, -71]);
      l(bright, 4, [21, -72], [22, -57]);
    });
  }
  p(ink, [-8, -48], [7, -48], [0, -41]);
  l('#fff', 2, [-4, -47], [0, -46]);
  for (let j = 0; j < 7; j++) {
    const k = (t * 1.2 + j / 7) % 1;
    o(Math.sin(9 * j + k * 3) * 31, -77 - 50 * k, 2 * (1 - k), 3 * (1 - k), gold);
  }
}
function moth(e, t, wind) {
  const dark = e.twin === 1,
    main = dark ? '#5a319d' : '#e19434',
    rim = dark ? '#b778fc' : '#ffe072',
    lining = dark ? '#eeb7ff' : '#fff9d0',
    spark = dark ? '#ff7fba' : '#7dfbdf';
  const beat = Math.sin(t * (wind ? 13 : 7) + e.seed);
  g.translate(0, -50 + Math.sin(t * 3) * 7 - wind * 9);
  glow(0, 0, 110, lining, 0.48);
  for (const d of [-1, 1]) {
    at(0, 0, 0.04 * d * beat, d * (0.78 + beat * 0.17), 1, () => {
      at(2, 5, 0.16 * Math.cos(t * 5) + wind * 0.4, 1, 1, () => {
        cut(main, [1, 0], [61, 7], [67, 23], [52, 42], [54, 64], [35, 43], [20, 37], [4, 20]);
        cut(rim, [10, 5], [65, 7], [42, 18], [51, 46], [24, 30]);
        round(32, 20, 13, ink, lining, 3);
        lens(32, 20, 7, spark);
        if (dark) {
          const f = Math.cos(t * 4 + d) * 9;
          cut(main, [53, 28], [48 + f, 67], [58 + f, 80], [38 + f, 76], [31, 46]);
          l(lining, 2, [40, 39], [44 + f, 67], [52 + f, 75]);
        }
      });
      at(3, 1, -wind * 0.36 - 0.13 * beat, 1, 1, () => {
        cut(main, [0, 0], [16, -23], [54, -58], [97, -66], [85, -41], [90, -26], [73, -9], [60, 8], [30, 11]);
        cut(rim, [4, -3], [57, -53], [82, -56], [60, -31], [78, -29], [55, 3], [23, 6]);
        p(lining, [6, -3], [66, -44], [35, -18], [39, -4]);
        round(57, -24, 15, main, ink, 3);
        round(57, -24, 10, ink, lining, 2);
        lens(57, -24, 6, spark);
        for (let j = 0; j < 6; j++) o(70 - j * 8, -10 + j * 2, 1.6, 2, lining);
      });
      l(ink, 5, [3, -15], [12, -34], [22, -36]);
      l(rim, 2, [3, -15], [12, -34], [22, -36]);
      lens(22, -36, 3.8, spark);
    });
  }
  cut(ink, [-10, -8], [-9, 23], [0, 35], [10, 15], [9, -13]);
  for (let j = 0; j < 4; j++) o(0, 8 + j * 5, 7 - j, 3, main);
  cut(main, [-14, -17], [-9, -27], [7, -27], [16, -16], [9, 1], [0, 7], [-10, 2]);
  lens(-6, -13, 5, spark);
  lens(6, -13, 5, spark);
  p(lining, [0, -29], [-4, -18], [0, -12], [4, -18]);
}
function kestrel(e, t, wind) {
  const dive = !!e.hop,
    flap = dive ? 0.1 : Math.cos(t * 6) * 0.34;
  g.translate(0, -51 + (dive ? 17 : Math.sin(t * 5) * 6));
  g.rotate(dive ? 0.47 : Math.sin(t * 2) * 0.06);
  for (let k = -2; k <= 2; k++)
    at(-14, 9, k * 0.27 + 0.71, 1, 1, () => {
      cut(k % 2 ? bronze : gold, [-7, 0], [-5, 47], [0, 60], [6, 46], [6, -5]);
      l(bright, 2, [0, 13], [0, 53]);
    });
  for (const d of [-1, 1]) {
    at(0, 0, 0, d, 1, () => {
      at(7, -3, flap - 0.34 - wind * 0.46 + (dive ? 1.54 : 0), 1, 1, () => {
        for (let k = 0; k < 6; k++) {
          at(10 + 5 * k, -6 - k * 4, 0.71 - k * 0.23, 1, 1, () => {
            const u = 38 + 8 * k;
            cut(k % 2 ? '#ac4932' : '#d76232', [0, -9], [u * 0.61, -13], [u + 4, -9], [u - 10, 2], [u * 0.63, 8], [0, 6]);
            p(gold, [3, -6], [u * 0.61, -10], [u, -7], [u * 0.63, -1], [10, 2]);
            l(bright, 1, [u * 0.55, -8], [u * 0.95, -7]);
          });
        }
        cut(bronze, [-4, 6], [12, -24], [51, -42], [66, -34], [43, -12], [27, 1]);
        p(gold, [2, 2], [14, -22], [55, -38], [40, -23]);
        l(bright, 2, [13, -23], [51, -38]);
        clock(24, -14, 12, -t * 2, cold);
      });
      l(ink, 7, [12, 16], [18, 30], [29, 26]);
      l(gold, 4, [12, 16], [18, 30], [29, 26]);
    });
  }
  cut(bronze, [-28, -14], [-18, -32], [25, -28], [32, -8], [18, 16], [0, 27], [-23, 13]);
  clock(2, 0, 22, t * (2 + wind * 4), cold);
  cut(gold, [-19, -23], [-32, -54], [0, -47], [22, -49], [33, -31], [22, -15], [3, -11]);
  cut('#6a2e2b', [14, -25], [46, -25], [41, -13], [31, -20], [13, -18]);
  l(bright, 3, [14, -26], [44, -25], [41, -18]);
  lens(17, -33, 7, wind ? '#ff4a2a' : cold);
  cut('#f3b445', [-29, -43], [-48, -65], [2, -55], [23, -42], [28, -33], [-3, -41]);
  l(bright, 3, [-35, -60], [0, -52], [20, -42]);
}
function fox(e, t, wind) {
  const pace = Math.sin(e.anim || 0);
  g.translate(0, -24 - Math.abs(pace) * 3);
  for (let k = 0; k < 3; k++) {
    at(-26, 1, -0.21 + k * 0.46 + Math.sin(t * 3 + k) * 0.16 + wind * 0.21, 1, 1, () => {
      cut('#b8431c', [0, 10], [-30, 18], [-60, 11], [-78, -8], [-83, -30], [-59, -13], [-26, -10], [0, -9]);
      cut(gold, [-26, -9], [-45, 5], [-65, 3], [-79, -21], [-50, -9]);
      l(bright, 1.8, [-29, -6], [-55, -5], [-72, -14]);
      clock(-16, 0, 10, t * 2, '#ff4016');
    });
  }
  for (let k = 0; k < 4; k++) {
    const d = k % 2 ? 1 : -1,
      u = (k < 2 ? -23 : 17) + (k % 2) * 8;
    at(u, 2, d * pace * 0.5 + (k < 2 ? 0.4 : -0.12), 1, 1, () => {
      cut(k % 2 ? deep : bronze, [-9, -4], [7, -3], [1, 13], [13, 23], [-4, 23], [-12, 9]);
      l(gold, 3, [-5, 2], [-6, 9], [5, 19]);
    });
  }
  cut('#a23c25', [-45, -11], [-22, -22], [11, -20], [36, -29], [39, 4], [15, 13], [-29, 12]);
  p('#ff7d22', [-41, -9], [-22, -19], [27, -19], [8, -6], [-18, 1]);
  clock(-20, -4, 17, t * 2, '#f65315');
  clock(14, -4, 13, -t * 3, bright);
  at(28, -24, -0.05 + wind * 0.17, 1, 1, () => {
    for (const d of [-1, 1]) {
      const q = d * 18;
      cut(bronze, [q - 14, 0], [q - 17, -48], [q + 16, -12], [q + 14, 2]);
      p('#512333', [q - 9, -13], [q - 15, -37], [q + 8, -9]);
    }
    cut('#dc4d22', [-32, -11], [-13, -23], [12, -20], [33, -6], [41, 9], [14, 23], [-12, 17], [-38, 14], [-26, 4]);
    p('#ffdf97', [-29, -3], [4, 8], [33, -1], [38, 8], [14, 20], [-16, 9], [-28, 12]);
    p(ink, [-16, -11], [4, -6], [9, 2], [-4, 3], [29, -12], [28, -3], [18, 1], [9, 2], [-17, -3]);
    lens(-3, -4, 4, bright);
    lens(20, -5, 4, bright);
    cut(ink, [13, 6], [28, 7], [22, 14]);
    l(gold, 3, [-29, -14], [-6, -21], [13, -18]);
  });
  at(19, 7, -0.2 - wind * 0.4, 1, 1, () => {
    for (const d of [-1, 1])
      at(7, 0, d * (wind * 0.34 + 0.065), 1, 1, () => {
        cut('#6fa1aa', [0, 1], [29, -4], [69, -10], [59, -1], [30, 6], [6, 5]);
        l('#d2ffff', 3, [13, 4], [47, 0], [66, -8]);
      });
    clock(10, 0, 11, t * 3, '#f36212');
  });
}
function owl(e, t, wind) {
  g.translate(0, -56 + Math.sin(t * 3) * 9 - wind * 7);
  at(0, -22, t * 0.43, 1, 1, () => {
    round(0, 0, 61, '#10172899', gold, 3);
    for (let i = 0; i < 24; i++) {
      g.rotate(tau / 24);
      l(i % 2 ? '#73c4d3' : gold, i % 2 ? 2 : 4, [0, -58], [0, i % 2 ? -54 : -49]);
    }
  });
  at(0, 0, Math.sin(t * 3) * 0.65, 1, 1, () => {
    l(gold, 4, [0, 0], [0, 46]);
    round(0, 46, 10, bronze, gold);
    lens(0, 46, 5, cold);
  });
  for (const d of [-1, 1])
    at(0, 0, 0, d, 1, () => {
      at(24, -23, 0.2 + Math.sin(t * 4) * 0.24 - wind * 0.81, 1, 1, () => {
        for (let j = 0; j < 7; j++) {
          at(0, 0, j * 0.205, 1, 1, () => {
            const u = 97 - j * 6;
            cut(j % 2 ? '#226476' : '#285e83', [0, -9], [u * 0.42, -19], [u, -24], [u - 15, -2], [u * 0.42, 9], [7, 6]);
            l(j % 2 ? cold : gold, 2, [12, 1], [u * 0.46, -8], [u - 5, -21]);
            p('#d4f3df', [u - 5, -20], [u - 17, -3], [u - 25, -4]);
          });
        }
        clock(21, -4, 17, t, cold);
      });
    });
  cut('#26506c', [-37, -34], [38, -34], [34, 3], [0, 32], [-35, 5]);
  clock(0, 0, 23, t * 1.9, cold);
  cut('#216279', [-38, -80], [-13, -72], [0, -68], [18, -74], [42, -78], [35, -35], [0, -14], [-35, -34]);
  for (const d of [-1, 1]) {
    round(d * 17, -47, 19, '#192536', bronze, 3);
    round(d * 17, -47, 14, '#143459', gold, 2);
    lens(d * 17, -47, 8 + wind * 3, wind ? '#feab52' : cold);
    cut(gold, [0, -60], [d * 27, -70], [d * 51, -87], [d * 35, -62], [d * 8, -52]);
  }
  cut(gold, [-8, -40], [7, -40], [0, -25]);
  l(bright, 2, [-5, -39], [0, -30]);
}
function chime(x, y, s, t) {
  at(x, y, t, s, s, () => {
    round(0, 0, 5, bronze);
    l(ink, 3, [0, 0], [0, 38]);
    round(0, 36, 5, gold);
    cut('#8a5635', [-22, 31], [-15, 16], [-11, 7], [11, 7], [15, 16], [22, 31]);
    p(gold, [-17, 29], [-10, 8], [0, 9], [2, 28]);
    l(bright, 3, [-21, 30], [20, 30]);
    lens(0, 17, 5, cold);
  });
}
function diver(e, t, wind) {
  g.translate(0, -32 + Math.sin(t * 5 + e.seed) * 2);
  const d = e.seed % 2 ? -1 : 1;
  for (let j of [-1, 1]) {
    const u = j * 13,
      v = 24 + j * Math.sin(t * 5) * 5;
    cut('#2f6478', [u - 6, 2], [u + 5, 1], [u + 9, v], [u + 16, v + 8], [u - 10, v + 7]);
    l(gold, 3, [u - 8, v + 1], [u + 9, v + 1]);
  }
  cut('#226775', [-21, -13], [-7, -22], [21, -12], [17, 15], [0, 21], [-21, 14]);
  round(0, -21, 21, '#976442');
  round(3, -19, 17, '#172b40', gold, 2);
  lens(3, -19, 11, cold);
  for (let j of [-1, 1]) l(bronze, 3, [3 + 5 * j, -35], [3 + 6 * j, -4]);
  at(19, -4, d * 0.17 - wind * 0.62, 1, 1, () => {
    l(ink, 7, [4, 21], [4, -47]);
    l(gold, 3, [4, 21], [4, -47]);
    if (d === 1) {
      cut('#79cac3', [-3, -44], [5, -74], [11, -44], [4, -36]);
    } else {
      l('#9fecd5', 4, [-11, -62], [-7, -44], [4, -39], [16, -45], [19, -62]);
      l('#9fecd5', 4, [4, -43], [4, -70]);
    }
    round(4, -7, 7, bronze);
  });
  at(-18, 5, -0.2, 1, 1, () => {
    round(0, 0, 19, '#185465', gold, 3);
    lens(1, 0, 8, cold);
  });
}
function herald(e, t, wind) {
  const azure = !!e.seed;
  const drape = azure ? '#13596d' : '#593373',
    glint = azure ? cold : '#e6a6ff';
  g.translate(0, -46 + Math.sin(t * 3 + e.seed) * 4);
  for (let d of [-1, 1])
    at(0, 0, 0, d, 1, () => {
      cut(drape, [0, -16], [25, -29], [42, 36], [17, 30], [0, 46]);
      l(gold, 3, [28, -13], [36, 31], [19, 24], [1, 40]);
      at(24, -15, -0.38 - wind * 0.72, 1, 1, () => {
        cut('#476683', [-14, -5], [-4, -20], [17, -21], [28, 0], [16, 18], [-5, 10]);
        p(gold, [-12, -5], [-3, -17], [15, -17], [22, -8]);
        if (azure) chime(18, 3, 0.72, wind - 0.51);
        else {
          l(gold, 5, [16, -24], [25, 39]);
          cut('#ac73ec', [11, -24], [9, -47], [23, -30], [19, -17]);
          lens(14, -29, 6, glint);
        }
      });
    });
  cut('#304665', [-23, -28], [-14, -52], [0, -74], [18, -51], [24, -27], [2, -10]);
  cut(drape, [-19, -39], [-11, -50], [0, -67], [15, -48], [17, -32], [4, -22]);
  cut(ink, [-13, -39], [0, -54], [14, -37], [0, -20]);
  lens(-5, -36, 4, glint);
  lens(5, -36, 4, glint);
  cut(gold, [-20, -16], [0, -8], [20, -16], [0, 14]);
  lens(0, 0, 6, glint);
}
function orren(e, t, wind) {
  const hard = e.hp < e.max * 0.48,
    c = hard ? '#ff6459' : '#57faed';
  g.translate(0, -53 + Math.sin(t * 2.6) * 5);
  // The keeper's mantle is living coral. Eight arms roll in travelling waves before a toll.
  for (let j = 0; j < 8; j++) {
    const d = j % 2 ? 1 : -1,
      u = j >> 1,
      f = 0.55 + u * 0.24;
    at(d * (7 + u * 6), 6, d * (0.29 + 0.18 * u), d * f, f, () => {
      let x = 0,
        y = 0;
      for (let n = 0; n < 9; n++) {
        const w = 14 - n * 1.32,
          v = 0.48 + Math.sin(2 * t + n * 0.65 + j) * 0.6 + n * 0.22 + wind * 0.66;
        const a = x + Math.sin(v) * 12,
          b = y + Math.cos(v) * 12;
        l(ink, w * 2 + 3, [x, y], [a, b]);
        l(n % 2 ? '#255766' : '#2c6e70', w * 2, [x, y], [a, b]);
        o(a, b, w, w, '#2a686c');
        o(a + 0.25 * w, b - 0.38 * w, w * 0.35, w * 0.24, '#7cbaa7');
        if (n % 2 === 0) o(a - 0.3 * w, b + 0.62 * w, w * 0.24, w * 0.27, c);
        x = a;
        y = b;
      }
    });
  }
  glow(0, -46, 140, c, 0.38);
  cut('#622946', [-37, -41], [-51, 38], [-20, 27], [0, 44], [19, 32], [47, 44], [33, -39]);
  l(gold, 4, [-38, 28], [-22, 20], [0, 36], [18, 24], [39, 33]);
  for (let d of [-1, 1])
    at(0, 0, 0, d, 1, () => {
      at(34, -34, -wind * 0.54, 1, 1, () => {
        cut('#2b4162', [-16, -9], [31, -21], [56, 14], [12, 27], [-10, 13]);
        p(gold, [-14, -8], [30, -19], [49, 9], [22, -4]);
        l('#74bebe', 4, [6, -4], [16, -2], [25, 12], [47, 6]);
        lens(28, 2, 6, c);
        if (d === 1) {
          chime(32, 19, 1.32, -0.32 + 0.41 * Math.sin(t * 4) + wind);
        } else {
          at(38, 13, 0.3 * Math.sin(t * 2.4) - 0.47 * wind, 1, 1, () => {
            l(ink, 13, [0, -74], [0, 47]);
            l('#78a4a7', 7, [0, -74], [0, 47]);
            round(0, -73, 14, ink, gold, 5);
            l('#9cb9b1', 7, [-21, -45], [21, -45]);
            cut(
              '#a9d3be',
              [-37, 8],
              [-13, 20],
              [-24, 23],
              [0, 37],
              [19, 21],
              [11, 17],
              [38, 7],
              [27, 36],
              [23, 31],
              [0, 54],
              [-24, 36],
              [-33, 40],
            );
          });
        }
      });
    });
  round(0, -7, 31, '#183345', gold, 3);
  for (let n = 0; n < 7; n++) {
    g.save();
    g.translate(0, -7);
    g.rotate(t * 0.6 + (n * tau) / 7);
    p('#528e92', [-3, -24], [0, -13], [4, -24]);
    g.restore();
  }
  lens(0, -7, 13, c);
  cut('#112034', [-38, -51], [-27, -89], [0, -101], [30, -75], [41, -50], [0, -22]);
  cut('#447684', [-35, -62], [-25, -85], [0, -102], [29, -74], [38, -60], [-1, -68]);
  cut(
    bronze,
    [-30, -83],
    [-45, -115],
    [-20, -96],
    [-13, -119],
    [0, -103],
    [15, -127],
    [20, -90],
    [44, -112],
    [33, -77],
    [2, -84],
  );
  l(bright, 4, [-27, -84], [0, -91], [31, -80]);
  lens(0, -91, 8, c);
  for (let d of [-1, 1]) {
    lens(d * 13, -54, 6, c);
    for (let j = 1; j <= 3; j++) l('#6ba8a5', 5, [d * j * 6, -43], [d * (j * 9 + Math.sin(t * 5 + j) * 3), -23 - j * 3]);
  }
  if (wind)
    for (let j = 0; j < 3; j++) {
      const q = (t * 1.55 + j / 3) % 1;
      g.globalAlpha = 0.65 * (1 - q);
      g.strokeStyle = c;
      g.lineWidth = 2.8;
      g.beginPath();
      g.ellipse(0, 46, 40 + q * 112, 16 + q * 33, 0, 0, tau);
      g.stroke();
    }
}
const burrow = [tallow, moth, kestrel],
  deepSea = [diver, herald, orren];
function rig(e, paint, top, scale = 1) {
  const t = state.time + (e.seed || 0),
    wind = Math.min(1, (e.wind || 0) * 4);
  g.save();
  g.translate(e.x, e.y);
  g.lineJoin = g.lineCap = 'round';
  o(0, 2, e.r * 1.43, e.r * 0.51, '#06082087');
  g.save();
  const flip = paint !== moth && Math.cos(e.face || 0) < 0;
  g.scale(flip ? -scale : scale, scale);
  if (e.hit > 0) g.rotate(0.04 * Math.sin(e.hit * 60));
  paint(e, t, wind);
  g.restore();
  if (e.hit > 0) glow(0, -top * 0.42, e.r * 1.8, '#fff', 0.64);
  const w = Math.max(47, e.r * 2);
  g.fillStyle = ink;
  g.fillRect(-w * 0.5 - 2, -top, w + 4, 8);
  g.fillStyle = wind ? '#ffd879' : '#ed554f';
  g.fillRect(-w * 0.5, -top + 2, w * Math.max(0, e.hp / e.max), 4);
  g.restore();
}
export function drawLanternling(e) {
  rig(e, burrow[e.role], e.role === 0 ? (e.hop ? 209 : 147) : e.role === 1 ? 137 : 151, e.role === 1 ? 0.89 : 1);
}
export function drawBellGuard(e) {
  rig(e, deepSea[e.role], [106, 143, 209][e.role], [0.9, 1, 1.04][e.role]);
}
export function clockmaker(e) {
  rig(e, e.index ? owl : fox, e.index ? 184 : 120, 1.03);
}
