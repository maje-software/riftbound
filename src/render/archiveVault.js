// Behind the floor, cold springs drain into a buried city. Every layer travels at its own depth.
import { sides } from './palaceCraft.js';
import { dark, high, place } from './archiveCraft.js';
import { seeded } from '../core/math.js';

const { cos, sin } = Math;
const water = '#6af3ec',
  froth = '#cefff3';
// A far-off colonnade and a scattering of lanterns still burning in the towers.
function city(b, x, y, w, h, r, shade) {
  const { poly, oval, rect, line } = b;
  const z = y - h;
  rect(shade, x - w * 0.5, z, w, h + 150);
  poly(shade, [x - w * 0.8, z + 9, x - w * 0.3, z - 24, x, z - w * 0.98, x + w * 0.4, z - 18, x + w * 0.8, z + 9]);
  for (let i = 0; i < 4; i++) {
    const u = x - w * 0.43 + w * 0.28 * i,
      k = z - 16 - r() * w * 0.9;
    const a = w * 0.055;
    poly(shade, [u - a * 2, z, u - a, k + a * 8, u, k, u + a, k + a * 8, u + a * 2, z]);
    line(shade, 2, u, k, u, k - 19);
  }
  for (let i = 0; i < h / 75; i++) {
    const y = z + 20 + i * 75;
    rect(shade, x - w * 0.57, y, w * 1.14, 7);
    for (let j = -2; j <= 2; j++) {
      const cx = x + w * j * 0.16,
        len = 4 + r() * 26;
      const col = r() < 0.19 ? '#e0b784a3' : '#72bece24';
      rect(col, cx, y + 18, 4, len);
      oval(col, cx + 2, y + 17, 2, 3);
    }
  }
}

// The wall drops away into darkness. Distant ledges and windows give the cave its scale.
export function farVault(b) {
  const r = seeded(1523);
  b.band(-1130, -1360, 2260, 2720, '#15142b', '#31355b', '#19475e', '#332c55', '#13243d', '#0a1023');
  b.light(-235, 118, 996, '#2a899cb7', 1.14);
  b.light(475, -223, 540, '#825cc889');
  for (let i = 0; i < 1600; i++) {
    const c = r() < 0.6 ? '#a0e8e876' : '#e5b5ef67';
    const x = r() * 2150 - 1075,
      y = r() * 2500 - 1270;
    if (i % 42 === 0) b.star(c, x, y, r() * 3 + 2, 4);
    else b.rect(c, x, y, r() * 2, r() * 2);
  }
  for (let i = 0; i < 128; i++) {
    const x = r() * 2400 - 1200,
      h = r() * 550,
      w = 9 + r() * 45;
    b.poly('#0a112869', [x, -1380, x + w * 1.25, -1230, x + w, -1210 + h, x + w * 0.42, -1040 + h * 0.4, x - w, -1380]);
  }
  for (let row = 0; row < 3; row++) {
    const y = 640 + row * 338;
    for (let i = 0; i < 17; i++) {
      const x = -1180 + i * 144;
      const h = 120 + r() * 460 + (i % 3 === 0 ? 150 : 0);
      city(b, x, y, r() * 95 + 62, h, r, ['#1a2945', '#121c34', '#0c132a'][row]);
    }
    b.band(-1130, y - 340, 2260, 460, '#15264100', row === 2 ? '#0b0d20' : '#145066');
    b.rect('#145066', -1130, y + 120, 2260, 48);
  }
}

// An ancient sea beast. Its ribs grow straight out of the stone.
function fossil(b, r) {
  const { shape, shade, line, oval } = b;
  const enamel = shade(-20, -40, 36, 125, '#d0d5c0', '#8e9fa0', '#4c5267', '#182440');
  for (let i = 0; i < 29; i++) {
    const t = i / 29,
      width = 1 - 0.76 * t,
      turn = 1.1 * sin(t * 4.6 + 0.3),
      px = 56 * sin(t * 6) - 80 * t,
      py = i * 23;
    place(b, px, py, width, -0.28 * turn, () => {
      if (i % 2 === 0 && i < 21)
        for (const s of sides) {
          b.g.save();
          b.g.scale(s, 1);
          shape(enamel, 'M3 -9Q93 -33 102 12Q120 54 58 98Q102 41 79 23Q61 5 4 12Z', dark, 2);
          shape(null, 'M14 -6Q77 -25 92 8', '#afc5b1', 1.5);
          if (r() < 0.5) line('#273354', 2, 62, 14, 67, -1, 74, -2);
          b.g.restore();
        }
      shape(enamel, 'M-5 -8L-23 -13L-11 4L-16 14L8 16L12 3L27 -11L7 -7Z', dark);
      oval('#222337', 0, 1, 4, 6);
    });
  }
  shape(
    enamel,
    'M-111 -69Q-70 -105 -84 -157Q-57 -127 -62 -82L-17 -59L30 -93L61 -84L123 -14L98 -4L46 -8L27 4L6 8L-18 23L-51 6L-74 19Z',
    dark,
    3,
  );
  shape(dark, 'M64 -37Q53 -48 30 -49Q19 -35 38 -26ZM84 -23L93 -15L99 -17L91 -26Z');
  shape('#e1e4c767', 'M104 -19L48 -71L61 -80L94 -39ZM-5 -47Q29 -83 52 -72Q26 -65 9 -33Z');
  for (let i = 0; i < 7; i++) {
    const x = 35 + i * 10;
    b.poly(high, [x, -7, x + 8, -7, x + 5, 4 + r() * 19], dark, 1.2);
  }
  shape('#5d6572', 'M9 2L96 40Q103 53 61 39L-7 26Z', dark, 2);
}

function rock(b, x, y, w, h, r) {
  const a = (r() - 0.5) * w * 0.36;
  const x1 = x + w * 0.6 + a,
    x2 = x + w * 0.77,
    x3 = x + w * 0.2;
  b.poly(
    '#141931',
    [
      x,
      y - h * 0.2,
      x + w * 0.35,
      y - h * 0.44,
      x + w,
      y - h * 0.25,
      x + w * 0.9,
      y + h * 0.12,
      x1,
      y + h * 0.2,
      x + w * 0.59,
      y + h * 0.49,
      x3,
      y + h * 0.22,
      x - w * 0.08,
      y + h * 0.04,
    ],
    dark,
    3,
  );
  b.poly(b.shade(x, y - h * 0.5, w * 0.12, h * 0.7, '#49566c', '#19233a'), [
    x,
    y - h * 0.2,
    x + w * 0.35,
    y - h * 0.44,
    x + w,
    y - h * 0.25,
    x2,
    y - h * 0.03,
    x3,
    y + h * 0.09,
  ]);
  b.poly('#25243d', [
    x2,
    y - h * 0.03,
    x + w,
    y - h * 0.25,
    x + w * 0.9,
    y + h * 0.12,
    x1,
    y + h * 0.2,
    x + w * 0.59,
    y + h * 0.49,
  ]);
  b.line('#607989', 2, x, y - h * 0.2, x + w * 0.35, y - h * 0.44, x2, y - h * 0.34);
  b.line(
    '#101b33',
    2,
    x + w * 0.64,
    y - h * 0.34,
    x + w * 0.47,
    y - h * 0.15,
    x + w * 0.51,
    y - h * 0.1,
    x + w * 0.45,
    y + h * 0.03,
  );
  if (r() < 0.4) b.line('#7c75a7', 2, x + w * 0.21, y - h * 0.23, x + w * 0.42, y - h * 0.32, x + w * 0.6, y - h * 0.29);
}

// A tessellated rim extends past the walls into the hillside. Irregular stone leaves gaps on the sides.
export function burialCliff(b) {
  const r = seeded(1693);
  for (const s of sides) {
    b.g.save();
    b.g.scale(s, 1);
    for (let i = 0; i < 49; i++) {
      const x = 100 + r() * 1290,
        y = -1190 + r() * 430;
      rock(b, x, y, 130 + r() * 340, 180 + r() * 380, r);
    }
    for (let i = 0; i < 27; i++) {
      const x = 820 + r() * 220,
        y = -672 + i * 31;
      rock(b, x, y, 94 + r() * 206, 125 + r() * 208, r);
    }
    for (let i = 0; i < 33; i++) {
      const x = 1030 + r() * 413,
        y = 205 + i * 48;
      rock(b, x, y, 104 + r() * 322, 180 + r() * 490, r);
    }
    for (let i = 0; i < 19; i++) {
      const x = 414 + r() * 145,
        y = 1380 + i * 26;
      rock(b, x, y, 120 + r() * 280, 167 + r() * 222, r);
    }
    place(b, 1209, -433, 1.36, s * 0.08, (p) => fossil(p, r));
    place(b, 804, 1420, 0.92, s === 1 ? 0.19 : -0.27, (p) => fossil(p, r));
    b.g.restore();
  }
}

const springs = [
  [1480, -1640, 2840, 148],
  [930, -1700, 1150, 174],
  [938, 261, 1665, 103],
  [613, 626, 812, 70],
  [377, 650, 1153, 60],
];
export function springsBehind(b, t, dx, dy, visible) {
  const { band, bar, light, rect, oval } = b;
  for (const s of sides) {
    for (const [u, y0, h, w] of springs) {
      const x = s * u + dx,
        y = y0 + dy;
      if (!visible(x - w * 2, y, x + w * 2, y + h + 90)) continue;
      // Around its own top, so that the gradients stay the same while the view moves.
      b.g.save();
      b.g.translate(x, y);
      light(0, h * 0.52, w * 2, '#28ccd42e', h / (w * 2));
      bar(-w * 0.5, 0, w, h, '#3574ab44', '#5bdcc56e', '#9ce4ea52', '#2d8ca350', '#8ef3ef77', '#7895b500');
      band(-w * 0.5, 0, w, h, '#0a1629', '#54f8ec1e', '#59c7e542', '#86b8fc2f', '#201b4600');
      for (let j = 0; j < 31; j++) {
        const k = j * 37 + u,
          xpos = w * (sin(k * 0.88) * 0.5);
        const offset = ((1 + sin(k)) * 0.48 + (t * (135 + sin(k * 0.24) * 65)) / h) % 1;
        const wave = h * offset;
        rect(j % 4 === 0 ? '#5fd4e27c' : '#bbfff546', xpos, wave, 1 + (j % 3), Math.min(58 + 35 * cos(k), h - wave));
        if (j % 3 === 0) rect(froth, xpos, wave, 2, 3);
      }
      light(0, h, w * 1.9, '#52d4d153', 0.66);
      for (let j = 0; j < 11; j++) {
        const a = t * 0.88 + j * 7.52;
        oval('#a6e0f02b', w * 0.76 * cos(a), h - 37 * sin(a * 1.23), w * 0.3, 24);
      }
      b.g.restore();
    }
  }
}

export function abyssLights(b, t, phase, dx, dy, visible) {
  const hot = phase === 3 ? '#da99ef' : phase === 4 ? '#ffe8ad' : water;
  for (const s of sides) {
    const x = 707 * s + dx,
      y = 881 + dy;
    if (!visible(x - 330, y - 375, x + 330, y + 375)) continue;
    b.light(x, y, 326, hot + '4c');
    for (let j = 0; j < 35; j++) {
      const a = t * 0.18 + j * 2.46;
      const r = 105 + sin(j * 17) * 102;
      const p = x + r * cos(a),
        q = y + sin(a) * 170 + 85 * sin(j * 13.5 + t * 0.24);
      b.rect('#ffffff8b', p, q, 1.2, 1.7);
      if (j % 8 === 0) b.star(hot, p, q, 4 + sin(j + t), 4);
      if (j) b.line(hot + '40', 0.8, p, q, p - 14 * cos(a), q - 17 * sin(a));
    }
  }
}
