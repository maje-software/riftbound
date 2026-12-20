// Vesperra's shore flora. Paint each silhouette once at double resolution and anchor it by the roots.
import { hash2 } from '../core/math.js';
import { ctx } from './canvas.js';

const sprites = new Map();
const marsh = ['#132832', '#15404c', '#216863', '#36915d', '#88bc5c', '#d7e384'];
const amber = ['#351e2a', '#63242a', '#9a3823', '#ce6322', '#f8a334', '#ffe489'];
const spruce = ['#101e2d', '#133346', '#15515a', '#227772', '#44a988', '#a0e3a0'];
const wind = ['#131e31', '#1c3343', '#2a555c', '#44766a', '#78a575', '#dbdca5'];
const ash = ['#28152b', '#501c34', '#87243a', '#c33e3d', '#f57841', '#ffcf6f'];
const dusk = ['#180f2c', '#32193e', '#522960', '#75407c', '#a5669e', '#f0bdc8'];
const beach = ['#232134', '#524049', '#856553', '#ba9267', '#e2c189'];
const slate = ['#192339', '#27354e', '#425671', '#72919d', '#b6c8c2'];
const basalt = ['#27162e', '#46203b', '#66314d', '#944355', '#d77967'];
const jade = ['#112234', '#20404d', '#296166', '#41a896', '#90d7ad'];

function paint(zone, variant) {
  const image = document.createElement('canvas');
  image.width = 304;
  image.height = 336;
  const g = image.getContext('2d');
  g.scale(2, 2);
  g.translate(76, 150);
  g.lineJoin = g.lineCap = 'round';
  let seq = 0;
  const next = () => hash2(zone * 47 + variant + 131, ++seq);
  const ink = '#201a29',
    tan = '#d8914e',
    kind = variant % 5;
  function poly(c, p, line, width = 1.6) {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath();
    g.fillStyle = c;
    g.fill();
    if (line) {
      g.strokeStyle = line;
      g.lineWidth = width;
      g.stroke();
    }
  }
  function oval(c, x, y, w, h, a = 0) {
    g.beginPath();
    g.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  }
  function twig(c, width, ...p) {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.strokeStyle = c;
    g.lineWidth = width;
    g.stroke();
  }
  function at(x, y, w, h, fn) {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    fn();
    g.restore();
  }
  function shadow(w) {
    oval('#17203436', 5, 2, w * 1.16, w * 0.29, 0.05);
    oval('#120e225c', 1, 2, w * 0.94, w * 0.207, -0.04);
    oval('#120c208a', 0, 1, w * 0.69, w * 0.13);
  }
  function shard(c, x, y, w, h) {
    at(x, y, w / 14, h / 14, () => {
      const r = next() * 6 - 4;
      poly(c[1], [-14, -2, -9, -11, r, -14, 9, -11, 14, -3, 8, 1, -6, 1], c[0], 1.4);
      poly(c[2], [-14, -2, -9, -11, r, -14, 5, -8, 2, -4, -7, -1]);
      poly(c[3], [-13, -4, -9, -11, r, -14, 8, -11, 0, -7, -7, -8]);
      poly(c[4], [-12, -5, -9, -11, r, -14, r + 2, -12, -7, -9]);
      poly(c[3], [3, -7, 9, -11, 6, -5]);
    });
  }
  // Grouping leaves in irregular, overlapping fans keeps the crown readable even when zoomed out.
  function leaves(c, x, y, w, h) {
    const rim = Array.from({ length: 22 }, (_, i) => 1 - next() * (i % 2 ? 0.19 : 0.06));
    for (let j = 0; j < 3; j++) {
      const p = [];
      for (let i = 0; i < rim.length; i++) {
        const a = (i * Math.PI) / 11;
        p.push(
          x + Math.cos(a) * w * rim[i] * (1 - j * 0.115) - j * w * 0.072,
          y + Math.sin(a) * h * rim[i] * (1 - j * 0.196) - j * h * 0.239,
        );
      }
      poly(c[j + 1], p, j === 0 ? c[0] : null, 1.8);
    }
    for (let i = 0; i < 30; i++) {
      const a = next() * 6.28,
        r = Math.sqrt(next()),
        u = Math.cos(a) * r,
        v = Math.sin(a) * r;
      const xx = x + w * (u * 0.81 - 0.06),
        yy = y + h * (v * 0.69 - 0.19);
      const k = next() * 2.65 + 1.45;
      poly(c[v + u * 0.55 < -0.59 ? (next() < 0.62 ? 4 : 5) : v < 0.32 ? (next() < 0.52 ? 4 : 3) : 2], [
        xx - k,
        yy,
        xx,
        yy - k * 0.71,
        xx + k * 1.37,
        yy - k * 0.29,
        xx,
        yy + k * 0.48,
      ]);
    }
  }
  function fan(c, x, y, w, h, n = 9) {
    for (let j = 0; j < n; j++) {
      const a = (j / (n - 1) - 0.5) * 2.28 + next() * 0.22 - 0.11;
      const sx = Math.sin(a) * w * (0.54 + 0.56 * next()),
        sy = Math.cos(a) * h * (-0.55 - 0.52 * next());
      const dx = sy * 0.13,
        dy = -sx * 0.13;
      poly(
        c[2],
        [x, y, x + sx * 0.32 + dx, y + sy * 0.52 + dy, x + sx, y + sy, x + sx * 0.46 - dx, y + sy * 0.48 - dy],
        c[0],
        1.15,
      );
      poly(c[4 + (j % 2)], [x, y, x + sx * 0.32 + dx, y + sy * 0.52 + dy, x + sx, y + sy]);
      poly(c[3], [x, y, x + sx * 0.32 + dx, y + sy * 0.52 + dy, x + 0.35 * sx, y + 0.62 * sy]);
    }
  }
  function roots(x, y, bark = '#603835') {
    for (const d of [1, -1]) {
      const w = d * (17 + next() * 5);
      poly(bark, [x - 3, y, x + 3, y - 7, w * 0.39, -14, w, 2, w * 0.66, -3, d * 4, 0], ink, 2);
      poly('#a4603d', [x, y - 4, w * 0.39, -14, w * 0.88, -2, w * 0.43, -9]);
    }
  }

  function palm() {
    const s = next() * 0.33 + 0.69;
    at(-6, 0, 1, s, () => {
      roots(-7, -25);
      poly('#70402f', [-11, 1, -20, -25, -21, -51, -11, -74, 6, -88, 12, -85, 1, -69, -8, -49, -5, -26, 11, 1], ink, 2.8);
      poly('#ba6838', [-10, -3, -19, -25, -20, -50, -10, -74, 6, -87, -6, -67, -15, -50, -12, -29, -4, -16]);
      for (let j = 0; j < 7; j++) {
        const y = -14 - j * 10,
          x = -13 + 0.011 * (y + 42) ** 2;
        twig('#512c2b', 2, x - 6, y - 4, x - 3, y, x + 6, y - 3);
        twig(tan, 1.7, x - 5, y - 2, x - 3, y + 1, x + 1, y);
      }
      // Toothed edges bend away from the central rib.
      for (const [d, angle, rise, w] of [
        [-1, -0.82, 5, 43],
        [1, -0.76, 2, 37],
        [-1, -0.2, 3, 54],
        [1, 0, 6, 49],
        [-1, 0.5, 13, 45],
        [1, 0.61, 9, 39],
        [-1, 1.06, 7, 30],
      ]) {
        g.save();
        g.translate(6, -85);
        g.scale((d * w) / 50, 1);
        g.rotate(angle + next() * 0.15);
        const h = rise + 4 * next();
        const c = angle < -0.1 ? marsh : spruce;
        poly(
          c[1],
          [
            0,
            0,
            9,
            -12,
            25,
            -15,
            42,
            -8,
            51,
            h,
            36,
            h - 6,
            32,
            -6,
            32,
            h - 5,
            26,
            h - 5,
            23,
            -7,
            22,
            h - 4,
            17,
            h - 4,
            14,
            -6,
            12,
            1,
          ],
          c[0],
          2,
        );
        poly(c[3], [0, 0, 9, -12, 25, -15, 42, -8, 51, h, 35, -5, 25, -7, 12, -4]);
        poly(c[4], [1, -1, 9, -12, 25, -15, 42, -8, 23, -11, 13, -8]);
        twig(c[5], 1.3, 2, -2, 14, -8, 24, -10, 33, -8);
        g.restore();
      }
      for (const x of [-4, 3, 8]) {
        const y = x === 3 ? -77 : -80;
        oval(ink, x + 3, y, 5.5, 6.6);
        oval('#c56828', x + 2.8, y, 4.4, 5.6);
        oval('#ffca57', x + 1.3, y - 2, 2.4, 2.1);
      }
    });
  }
  function bollard() {
    for (const [x, y, h] of [
      [-17, 0, 51],
      [18, 4, 35],
    ]) {
      poly('#63382f', [x - 7, y, x - 7, y - h, x + 8, y - h, x + 8, y], ink, 2);
      poly('#ba7043', [x - 6, y, x - 6, y - h, x + 4, y - h, x, y - 6]);
      oval(ink, x, y - h, 9, 5);
      oval('#e9b564', x, y - h, 7.5, 3.4);
      oval('#946039', x, y - h, 4, 2);
      for (let j = 0; j < 3; j++) {
        const v = y - h + 7 + j * 3;
        twig(ink, 4, x - 7, v, x, v + 3, x + 7, v - 1);
        twig('#e0b475', 2, x - 7, v, x, v + 3, x + 7, v - 1);
      }
    }
    for (const [w, c] of [
      [6, ink],
      [3.5, '#e3b977'],
    ]) {
      g.beginPath();
      g.moveTo(-17, -33);
      g.quadraticCurveTo(-5, -5, 14, -18);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    }
    for (const [x, y] of [
      [-9, -19],
      [3, -12],
      [13, -14],
    ]) {
      oval(ink, x, y, 5.8, 7);
      oval('#be402a', x, y, 4.6, 5.7);
      oval('#ffb446', x - 1, y - 2, 4, 3.4);
      oval('#fff7b3', x - 2, y - 3, 1.8, 1.6);
    }
    fan(marsh, -24, 4, 15, 19, 6);
  }
  function tree(c, swept = false) {
    const lean = next() * 12 + 3,
      h = next() * 15 + 65;
    roots(-8, -28);
    poly('#663a32', [-9, 0, -15, -23, -13, -42, lean - 9, -h, lean + 6, -h + 2, -1, -40, 0, -23, 10, 0], ink, 2.7);
    poly('#b86c3a', [-8, -3, -14, -23, -12, -41, lean - 8, -h, -7, -38, -4, -28, -10, -29]);
    twig('#ec9f52', 1.8, -11, -23, -12, -39, lean - 6, -h + 6);
    const boughs = swept
      ? [
          [-20, -h + 26, 18],
          [31, -h + 24, 23],
          [8, -h + 8, 26],
          [31, -h, 26],
          [6, -h - 14, 24],
        ]
      : [
          [-24, -h + 13, 21],
          [22, -h + 9, 26],
          [-11, -h - 8, 29],
          [17, -h - 20, 23],
          [4, -h + 10, 19],
        ];
    for (const [x, y] of boughs) {
      const q = [-8, -27, x * 0.88, y + 18, x, y];
      twig(ink, 7, ...q);
      twig('#aa6438', 3, ...q);
    }
    for (const [x, y, w] of boughs) {
      leaves(c, x + next() * 5 - 3, y + next() * 4, w, swept ? w * 0.45 : w * 0.8);
    }
  }
  function reeds() {
    fan(amber, 1, 0, 36, 57, 13);
    for (let j = 0; j < 14; j++) {
      const x = -31 + j * 4.7 + next() * 5,
        y = -32 - next() * 29;
      twig('#583731', 2.5, x * 0.55, 0, x * 0.69, y * 0.62, x, y);
      twig('#ffd376', 1, x * 0.55, 0, x, y);
      for (let v = 0; v < 4; v++) {
        const d = v % 2 ? 1 : -1;
        oval('#8d441a', x + d * 2, y + v * 3, 2.5, 4.8, -d * 0.65);
        oval(v > 1 ? '#f99632' : '#ffcd47', x + d * 2, y + v * 3 - 1, 1.9, 4, -d * 0.65);
      }
      twig('#ffe69e', 1, x, y, x + 1, y - 7);
    }
    fan(amber, 12, 2, 18, 21, 6);
  }
  function fir(x, y, w, h) {
    at(x, y, w / 40, h / 110, () => {
      const lean = next() * 18 - 9;
      poly('#704339', [-9, 1, -4, -42, 6, -42, 7, -6, 13, 2, 2, -1, -1, 3], ink, 2.7);
      twig(tan, 3, -6, -3, -2, -23);
      const c = spruce;
      for (let i = 0; i < 4; i++) {
        const d = 1 - i * 0.17,
          mid = (lean * i) / 3;
        at(mid, -13 - 21 * i, d, 1 - i * 0.05, () => {
          const tip = lean * 0.59;
          poly(
            c[1],
            [
              -41,
              -6,
              -30,
              -15,
              -33,
              -14,
              -17,
              -26,
              -14,
              -33,
              tip,
              -52,
              11,
              -34,
              29,
              -19,
              23,
              -21,
              41,
              -7,
              28,
              -8,
              30,
              -4,
              11,
              -6,
              6,
              0,
              -8,
              -4,
              -16,
              -1,
              -22,
              -7,
            ],
            c[0],
            2.4,
          );
          poly(c[2], [
            -36,
            -8,
            -17,
            -26,
            -13,
            -32,
            tip,
            -51,
            21,
            -24,
            19,
            -20,
            38,
            -8,
            20,
            -12,
            22,
            -8,
            13,
            -8,
            1,
            -11,
            -2,
            -5,
            -12,
            -9,
            -17,
            -7,
            -21,
            -11,
          ]);
          poly(c[3], [-38, -8, -18, -27, -12, -33, tip, -50, 3, -31, -4, -22, 5, -25, -6, -13, -15, -14, -22, -10, -21, -14]);
          for (let j = -3; j < 4; j++) {
            const u = j * 9 + next() * 6 - 3,
              v = -12 - (4 - Math.abs(j)) * next() * 6;
            poly(j < 0 ? c[4] : c[3], [u, v, u + 3 - j, v - 6, u + 8, v - 8, u + 5, v - 2]);
          }
          poly(c[4], [tip, -48, -14, -29, -23, -20, -14, -22, -6, -31, -8, -25, -1, -34]);
          twig(c[5], 1.6, -21, -20, -10, -32, -11, -31, tip, -48);
        });
      }
    });
  }
  function cairn() {
    shard(slate, -12, -1, 24, 28);
    shard(slate, 15, 1, 19, 20);
    shard(slate, 1, -21, 23, 17);
    shard(slate, 0, -34, 16, 11);
    shard(slate, -3, -42, 10, 9);
    twig(ink, 5, 4, -35, 10, -72);
    twig('#c98b54', 2, 3, -35, 9, -71);
    poly('#c14732', [9, -69, 29, -66, 41, -69, 36, -61, 44, -57, 32, -54, 7, -58], ink, 1.8);
    poly('#f5903a', [9, -68, 29, -65, 37, -67, 29, -61, 16, -64, 11, -62]);
    poly('#ffe985', [18, -65, 21, -62, 16, -60, 14, -63]);
    fan(wind, 22, 1, 15, 27, 6);
  }
  function deadfall(c) {
    poly('#70412e', [-37, -27, -4, -19, 4, -36, 8, -31, 6, -19, 32, -15, 26, 6, -35, -7], ink, 2.4);
    poly('#9d5a39', [-36, -26, -4, -18, 7, -18, 29, -14, 21, -8, -31, -17]);
    twig(tan, 2, -33, -23, -18, -19, -12, -16, 7, -13);
    twig('#452735', 2, -24, -12, 4, -6, 25, -6);
    oval(ink, 29, -5, 9, 12, 0.29);
    oval('#e8a757', 29, -5, 7, 9.8, 0.29);
    oval('#8d4d34', 29, -5, 4.3, 7, 0.29);
    oval('#dc9052', 29, -5, 2.4, 5, 0.29);
    for (const [x, y] of [
      [-28, -23],
      [-8, -35],
      [-17, -27],
    ]) {
      twig(ink, 6, x + 1, y + 7, x, y);
      twig('#ffeca6', 3, x, y + 7, x, y);
      oval(ink, x, y, 9, 5);
      oval('#b82832', x, y - 1, 8, 4.2);
      oval('#fe6a32', x - 2, y - 2, 5, 3);
      oval('#fff3ba', x - 4, y - 3, 2, 1.5);
      oval('#ffdfa3', x + 4, y - 1, 1.4, 1.4);
    }
    fan(c, -16, 3, 19, 23, 8);
  }
  function roost() {
    shard(slate, -16, 0, 24, 35);
    shard(slate, 8, 2, 22, 47);
    shard(slate, 23, 3, 15, 21);
    const x = 1,
      y = -49;
    at(x, y, 1, 1, () => {
      for (const d of [-1, 1]) twig('#fb9a32', 2, d * 3, 5, d * 4, -4);
      poly(
        '#d0d9d3',
        [-18, -8, -7, -11, 6, -9, 7, -22, 14, -24, 20, -19, 19, -12, 16, -12, 12, -3, 3, 1, -9, -3, -22, -4],
        ink,
        2,
      );
      poly('#59748a', [-18, -8, -7, -11, 9, -8, -3, -4, -21, -5]);
      poly('#ffffe9', [9, -21, 14, -23, 18, -19, 17, -14, 12, -12, 9, -10]);
      poly('#ffa945', [18, -17, 27, -13, 18, -13], ink, 1.2);
      oval(ink, 14, -18, 1.8, 1.8);
    });
    fan(wind, -20, 2, 19, 26, 7);
  }
  function geode(c, tone) {
    const phase = next();
    for (const [x, y, w, h, d] of [
      [-16, -4, 10, 44, -0.52],
      [20, -6, 10, 53, 0.59],
      [3, -3, 17, 94, 0.14],
      [-14, 0, 11, 38, 0.18],
      [21, 0, 9, 21, 0.45],
    ]) {
      const r = h * (0.55 + phase * 0.46 + next() * 0.19);
      at(x, y, 1, 1, () => {
        g.rotate(d + next() * 0.29 - 0.14);
        poly(c[1], [-w, 0, -w, -r * 0.71, 2, -r, w, -r * 0.73, w * 0.7, -3, 0, 3], c[0], 2.1);
        poly(c[2], [-w + 1, 0, -w + 1, -r * 0.71, 2, -r, 3, -r * 0.61, 0, 1]);
        poly(c[3], [-w + 1, -r * 0.71, 2, -r, 3, -r * 0.61, 0, -r * 0.09]);
        poly(c[4], [-w + 1, -r * 0.71, 2, -r, 3, -r * 0.61]);
        poly(c[3], [3, -r * 0.61, 2, -r, w, -r * 0.73]);
        poly(c[5], [-w + 1, -r * 0.72, 2, -r, 0, -r * 0.82]);
        twig(c[5], 1.45, 2, -r + 2, 3, -r * 0.61, -1, -r * 0.34);
        poly(c[4] + 'a0', [2, -r * 0.38, w * 0.76, -r * 0.52, 3, -r * 0.29]);
        poly(c[3], [-w * 0.75, -r * 0.41, -w * 0.25, -r * 0.35, -w * 0.76, -r * 0.11]);
      });
    }
    for (const [x, y, w] of [
      [-25, 1, 14],
      [21, 2, 12],
      [-7, 3, 9],
      [7, 4, 5],
    ])
      shard(tone, x, y, w, w * 0.85);
  }
  function coral(c) {
    function split(x, y, d, h, w, depth) {
      const u = x + Math.sin(d) * h,
        v = y - Math.cos(d) * h;
      const thin = w * 0.67;
      twig(c[0], w + 3, x, y, u, v);
      twig(c[2 + Math.min(2, 4 - depth)], w, x, y, u, v);
      twig(c[depth > 2 ? 3 : 5], w * 0.23, x - w * 0.28, y - 1, u - w * 0.28, v - 1);
      if (depth > 1) {
        split(u, v, Math.max(-0.8, Math.min(0.8, d * 0.86 + next() * 0.65 - 0.325)), h * 0.81, thin, depth - 1);
        if (Math.abs(u) < 36)
          split(u, v, (u > 18 ? -1 : u < -18 ? 1 : next() > 0.5 ? 1 : -1) * (0.7 + next() * 0.7), h * 0.7, thin, depth - 1);
      } else oval(c[5], u, v, 1.9, 1.9);
    }
    split(-3, 0, -0.64, 21, 8, 4);
    split(1, 1, 0.67, 21, 8, 4);
    split(0, 0, -0.01, 30, 10, 4);
    shard(basalt, -10, 1, 14, 14);
    fan(c, 10, 2, 18, 21, 7);
  }
  function hollow() {
    roots(-6, -20, '#493049');
    poly(
      '#59324d',
      [
        -11, -1, -9, -21, -19, -40, -13, -52, -27, -76, -15, -72, -6, -58, 1, -63, 8, -86, 14, -104, 14, -82, 10, -58, 1, -47, -6,
        -41, -3, -28, 12, 1,
      ],
      ink,
      2.8,
    );
    poly('#a3646d', [-10, -5, -9, -21, -18, -40, -11, -53, -24, -74, -6, -51, -13, -39, -7, -29, -6, -16]);
    for (const [d, y] of [
      [1, -23],
      [-1, -35],
      [1, -68],
      [-1, -62],
    ]) {
      const start = y === -68 ? 10 : y === -62 ? -16 : -9;
      const q = [start, y, d * 33, y - 9, d * 41, y - 19, d * 39, y - 33];
      twig(ink, 8, ...q);
      twig('#74435c', 4, ...q);
      twig('#c17e78', 1.4, start, y - 2, d * 33, y - 11, d * 40, y - 19);
      twig(ink, 3, d * 32, y - 11, d * 30, y - 19, d * 32, y - 28);
      for (let i = 0; i < 3; i++) {
        const x = d * (18 + 6 * i),
          v = y - i * 3 + next() * 4;
        twig('#2f243d', 2, x, y - 6, x, v + 7);
        oval('#643969', x, v + 8, 4, 6);
        oval('#ed9aca', x, v + 6, 3.4, 4);
        oval('#fff2c9', x, v + 5, 1.5, 2.8);
      }
    }
    leaves(dusk, 14, -94, 20, 13);
    leaves(dusk, -24, -81, 24, 15);
    leaves(dusk, 26, -45, 17, 10);
  }
  const stone = [beach, beach, slate, slate, basalt, jade][zone],
    leaf = [marsh, amber, spruce, wind, ash, dusk][zone];
  const amethyst = ['#160f32', '#311448', '#5b2683', '#953dc1', '#ed86e9', '#ffe6f7'];

  // Each valley blooms differently. These forms occupy the gaps between the full canopy
  // and individual tufts, without repeating the silhouettes of neighbouring stands.
  const blooms = [
    ['#192b36', '#343b53', '#483c79', '#9c66a4', '#e9aabd', '#ffe5ce'],
    ['#312326', '#54382a', '#7f6228', '#bb8930', '#f8c143', '#ffed94'],
    ['#12262f', '#143936', '#205647', '#508b4c', '#99c563', '#e2df9c'],
    ['#1d243c', '#264757', '#457383', '#819fab', '#c4cbd0', '#fff8ed'],
    ['#2b1825', '#57223a', '#972651', '#c55964', '#fe9372', '#ffd6a9'],
    ['#190f2c', '#323355', '#385777', '#45879b', '#64c6b6', '#baffef'],
  ][zone];
  function tippedWillow() {
    const branch = zone === 1 ? '#573028' : zone === 5 ? '#493042' : '#443339';
    const x = (next() - 0.5) * 22,
      y = -100 - next() * 12;
    roots(6, -26);
    poly(branch, [-12, 0, -6, -43, x - 8, y + 9, x + 9, y, 8, -52, 13, -5], ink, 2.5);
    twig('#a26844', 3, -8, -6, 0, -47, x - 4, y + 7);
    for (const d of [-1, 1]) {
      twig(ink, 11, 0, -32, d * 26, -59, d * 31, -82);
      twig(branch, 7, 0, -33, d * 26, -60, d * 31, -82);
      twig('#c38653', 1.7, -1, -39, d * 26 - 2, -61, d * 31 - 2, -79);
    }
    for (let j = 0; j < 6; j++) {
      const a = j * 1.047,
        d = x * 0.45 + Math.cos(a) * 34,
        top = y + 16 + 12 * Math.sin(a) + next() * 13;
      const cl = j % 3 ? blooms : leaf;
      for (let i = 0; i < 8; i++) {
        const u = d + next() * 31 - 15,
          h = 15 + next() * 30;
        poly(cl[1], [u - 4, top, u + 5, top, u + 3, top + h - 8, u - 1, top + h, u - 4, top + h * 0.7], cl[0], 0.7);
        for (let k = 0; k < 7; k++) {
          const n = top + (k * h) / 8,
            v = u + 1.2 * Math.sin(k);
          poly(cl[(k % 3) + 2], [v - 4, n, v + 3, n - 1, v, n + 8, v - 2, n + 3]);
        }
      }
      leaves(cl, d, top, 17 + next() * 9, 13 + next() * 4);
    }
    leaves(blooms, x, y, 26, 23);
  }
  function basaltSteps() {
    const rock = zone === 5 ? jade : zone === 4 ? basalt : zone === 1 ? beach : slate;
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 16,
        y = next() * 8 - 4,
        w = 12 + 7 * next(),
        v = 25 + next() * 60 + (j === 2 ? 23 : 0);
      poly(
        rock[1],
        [x - w, y - v, x, y - v - 7, x + w, y - v + 3, x + w - 1, y - 3, x + 3, y + 1, x - w + 5, y - 1],
        rock[0],
        2.2,
      );
      poly(rock[2], [x - w + 2, y - v, x, y - v + 4, x + 1, y - 7, x - w + 5, y - 3]);
      poly(rock[4], [x - w, y - v, x, y - v - 7, x + w, y - v + 3, x - 3, y - v + 5]);
      poly(rock[3], [x - w + 3, y - v, x, y - v - 5, x + 7, y - v + 1, x - 2, y - v + 4]);
      twig(rock[0], 1.3, x + w - 1, y - v * 0.65, x + 3, y - v * 0.43, x + 6, y - v * 0.33, x - 3, y - v * 0.22);
      if (j % 2) fan(blooms, x - 4, y - v, 14, 17, 6);
    }
    fan(leaf, -16, 1, 32, 38);
  }
  function orchids() {
    for (let j = 0; j < 7; j++) {
      const d = (next() - 0.5) * 71,
        x = d * 1.26,
        y = -23 - next() * 48;
      fan(leaf, d, 0, 16 + next() * 11, -y * 0.73, 6);
      twig(ink, 4, d, 0, d * 0.81, y * 0.5, x, y);
      twig(blooms[4], 1.8, d - 1, 0, d * 0.81 - 1, y * 0.5, x - 1, y);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        oval(i % 2 ? blooms[5] : blooms[3], x + Math.cos(a) * 6, y + Math.sin(a) * 6, 6, 3.2, a);
      }
      oval(ink, x, y, 4, 3);
      oval('#ffd36c', x, y - 1, 3, 2);
    }
  }
  function lampTrees() {
    const h = 77 + next() * 23,
      lean = 6 + next() * 9;
    roots(6, -34);
    for (let i = 0; i < 4; i++) {
      const x = 16 * (i - 1),
        y = -h + next() * 28,
        u = i % 2 ? 14 : -14;
      twig(ink, 10, x * 0.36, -3, x + u, y * 0.51, x, y);
      twig('#915139', 6, x * 0.36, -3, x + u, y * 0.51, x, y);
      leaves(blooms, x, y, 21, 20);
      for (let j = -1; j <= 1; j++) {
        const dx = x + 10 * j,
          dy = y + 16 + next() * 22;
        twig(ink, 1.6, dx, y + 6, dx, dy);
        oval(blooms[1], dx, dy, 5, 9);
        oval(blooms[4], dx, dy - 1, 4, 7);
        oval('#fff4cc', dx - 1, dy - 2, 2, 4);
      }
    }
    leaves(leaf, lean, -h - 5, 26, 19);
  }
  // Salt-eaten standing stones and wreckage belong to the waterline.
  function ruin() {
    const s = stone;
    const lost = variant === 27;
    const h = 70 + 18 * next();
    const w = 21 + 10 * next();
    for (const d of [-1, 1]) {
      const x = d * w,
        y = d > 0 && lost ? -h * 0.43 : -h;
      const block = (x, y, width, height) => {
        poly(s[1], [x - width, y, x - width * 0.87, y - height, x + width, y - height + 2, x + width, y - 1], s[0], 2);
        poly(s[3], [x - width + 1, y - 2, x - width * 0.84, y - height + 1, x + 2, y - height + 3, x + 4, y - 1]);
        twig(s[4], 2, x - width + 2, y - height + 3, x + 2, y - height + 4);
      };
      block(x, 0, 16, 15);
      for (let v = 14; v < -y - 3; v += 21) block(x, -v, 11, Math.min(20, -y - v));
      block(x, y + 5, 15, 10);
      if (!lost || d < 0) {
        twig(s[0], 18, x, y - 8, x * 0.77, y - 20, 0, y - 26);
        twig(s[2], 14, x, y - 8, x * 0.77, y - 20, 0, y - 26);
        twig(s[4], 3, x - 5, y - 12, x * 0.77, y - 26, -2, y - 32);
      }
      shard(s, x - d * 10, 2, 11 + next() * 10, 16);
    }
    for (let i = 0; i < 6; i++) {
      const x = -w + next() * w * (lost ? 0.72 : 2);
      const y = -h - 24 + 11 * Math.abs(x / w);
      const l = 15 + next() * 28;
      twig(leaf[1], 4, x, y, x - 4, y + l * 0.6, x + 1, y + l);
      twig(leaf[4], 2, x - 1, y + 3, x - 5, y + l * 0.6, x - 1, y + l - 2);
    }
  }
  function ribs() {
    const end = variant === 29;
    for (let i = 0; i < 6; i++) {
      const x = i * 14 - 35,
        y = 3 * Math.sin(i * 1.2);
      const top = y - 14 - next() * 28;
      twig(ink, 10, x, y, x - 8, top);
      twig('#a15e43', 6, x, y, x - 8, top);
      twig('#ebac66', 2, x - 8, top, x - 5, top + 6);
    }
    for (let j = 0; j < 2; j++) {
      const y = -j * 11;
      poly('#84432f', [-50, y - 7, -16, y - 2, 24, y - 10, 44, y - 17, 40, y - 6, 11, y + 3, -29, y + 6, -45, y + 1], ink, 2);
      twig('#df8b52', 2, -47, y - 6, -16, y, 28, y - 10, 41, y - 15);
    }
    if (end) {
      twig(ink, 10, 8, -12, 37, -75);
      twig('#c47a47', 6, 8, -12, 37, -75);
      poly('#a92e33', [35, -71, 13, -65, -13, -71, -3, -55, -14, -45, 2, -49, 29, -51], ink, 2);
      twig('#ffd487', 2, -5, -66, 11, -62, 31, -66);
    }
    shard(stone, -23, 3, 19, 12);
    fan(leaf, 17, 5, 17, 23);
  }
  function anchor() {
    at(-3, -4, 1, 1, () => {
      g.rotate(0.38);
      for (const [c, w] of [
        [ink, 13],
        ['#566077', 8],
        ['#aeb9b6', 3],
      ]) {
        twig(c, w, 0, -13, 0, -70);
        twig(c, w, -20, -55, 20, -55);
        twig(c, w, -31, -29, -17, -18, 0, -11, 18, -18, 31, -29);
      }
      for (const d of [-1, 1]) {
        poly('#566077', [d * 17, -30, d * 36, -40, d * 34, -17, d * 28, -24], ink, 2);
        twig('#ded8b9', 2, d * 19, -30, d * 34, -38);
      }
      oval(ink, 0, -78, 11, 12);
      oval('#8995a9', 0, -78, 9, 10);
      oval(ink, 0, -78, 6, 7);
      for (let n = 0; n < 3; n++) twig('#d38452', 4, -6, -47 + n * 8, 6, -43 + n * 8);
    });
    shard(stone, -15, 3, 14, 9);
    shard(stone, 13, 5, 11, 8);
    fan(marsh, 18, 3, 13, 26);
  }
  function tidePool() {
    oval(ink, 0, -9, 51, 22);
    oval('#2b6876', 0, -10, 47, 19);
    oval('#4aa69b', 1, -8, 40, 13);
    oval('#214568', -4, -10, 32, 11);
    twig('#99f6d6', 1.8, -18, -8, -1, -9, 11, -11);
    for (let j = 0; j < 12; j++) {
      const a = (Math.PI * j) / 6;
      shard(stone, 45 * Math.cos(a), -5 + 18 * Math.sin(a), 9 + next() * 8, 6 + next() * 12);
    }
    fan(ash, -30, 4, 16, 24);
    fan(marsh, 24, 6, 13, 31);
    for (let i = 0; i < 3; i++) oval('#fff4ce', i * 4 + 7, -3 - i * 5, 2.5, 1.9);
  }
  const tall = kind < 3;
  shadow(tall ? 38 : 31);
  for (let j = 0; j < 5; j++) shard(stone, (next() - 0.5) * 69, next() * 9 - 5, next() * 6 + 4, next() * 5 + 3);
  g.save();
  // Crosswinds vary from point to point. Keep the shadow settled under the foot.
  if (variant % 2) g.scale(-1, 1);
  if (tall) g.transform(1, 0, (next() - 0.5) * 0.17, 0.89 + next() * 0.13, 0, 0);
  if (variant === 31) anchor();
  else if (variant === 30) tidePool();
  else if (variant >= 28) ribs();
  else if (variant >= 26) ruin();
  else if (variant >= 16) {
    if (variant < 19) tippedWillow();
    else if (variant < 21) basaltSteps();
    else if (variant < 23) orchids();
    else if (variant === 23) lampTrees();
    else if (variant === 24) tree(blooms);
    else {
      for (let i = 0; i < 3; i++) leaves(i ? leaf : blooms, (i - 1) * 22, -24 - next() * 17, 20 + next() * 9, 18 + next() * 10);
      fan(blooms, 1, -1, 30, 32, 9);
    }
  } else if (zone === 0) {
    if (kind <= 1) palm();
    if (kind === 2) tree(marsh);
    if (kind === 3) bollard();
    if (kind === 4) {
      shard(beach, 1, 1, 24, 26);
      fan(marsh, -12, 1, 27, 53);
      fan(spruce, 22, 4, 20, 26);
    }
  } else if (zone === 1) {
    if (kind < 3) tree(amber, kind === 2);
    else if (kind === 4) deadfall(amber);
    else reeds();
  } else if (zone === 2) {
    if (kind <= 1) fir(0, 1, 36 + next() * 8, 91 + next() * 31);
    if (kind === 2) {
      fir(11, 0, 35, 104);
      fir(-17, 4, 27, 66);
    }
    if (kind === 3 && variant !== 8) deadfall(spruce);
    if (variant === 8) {
      shard(slate, 1, -2, 26, 46);
      fan(spruce, -16, 2, 27, 47);
    }
    if (kind === 4) {
      fir(-16, 0, 20, 44);
      fir(15, 4, 22, 53);
    }
  } else if (zone === 3) {
    if (kind <= 1) tree(wind, true);
    if (kind === 2) fir(-12, 0, 37, 83);
    if (kind === 3) roost();
    if (kind === 4) cairn();
    if (tall) shard(slate, 16, 4, 21, 23);
  } else if (zone === 4) {
    if (kind === 0 || kind === 3) geode(ash, basalt);
    if (kind === 1) coral(ash);
    if (kind === 2) tree(ash, true);
    if (kind === 4) {
      fan(ash, 0, 0, 43, 54, 13);
      fan(amber, 13, 5, 21, 27);
    }
  } else {
    if (kind === 0 || kind === 3) geode(amethyst, basalt);
    if (kind === 1 || kind === 2) hollow();
    if (kind === 4) {
      shard(jade, 0, -1, 31, 33);
      fan(dusk, -13, 1, 31, 53);
      fan(amethyst, 21, 4, 16, 27);
    }
  }
  g.restore();
  const side = next() > 0.5 ? -1 : 1;
  fan(leaf, side * 17, 5, 13 + next() * 7, 13 + next() * 9, 7);
  for (let j = 0; j < 4; j++) {
    const x = next() * 31 - 14,
      y = next() * 3 + 4;
    oval('#1914266e', x + 1, y + 1, 4, 2);
    oval(stone[2], x, y, 3, 1.8);
    oval(stone[4], x - 1, y - 0.6, 2, 1);
  }
  return image;
}

export function drawGrove(index, seed, x, y, littoral = false) {
  const s = seed - Math.floor(seed);
  const v = littoral ? 26 + Math.floor(s * 6) : Math.floor(s * 26);
  const key = index * 32 + v;
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = paint(index, v);
    sprites.set(key, sprite);
  }
  const scale = 0.89 + 0.64 * hash2(s, 561) + (v === 16 ? 0.21 : 0),
    w = 152 * scale,
    h = 168 * scale;
  ctx.drawImage(sprite, x - w / 2, y - 150 * scale, w, h);
}
