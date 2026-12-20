// The outer wards follow the city walls rather than a circular stain on the map.
import { outlines } from '../world/wards.js';
import { materials, line, gem, oval, wash } from './masonry.js';
import { hash2 } from '../core/math.js';

const avenues = {
  home: [
    [
      [-1300, 0],
      [-960, 0],
      [-745, -88],
      [-675, -492],
      [-160, -541],
      [0, -561],
      [610, -556],
      [775, -65],
      [835, 107],
      [793, 685],
      [547, 753],
      [0, 770],
      [-651, 703],
      [-707, 0],
    ],
    [
      [0, 1180],
      [369, 1179],
      [733, 1084],
    ],
    [
      [0, 1260],
      [-450, 1270],
      [-740, 1150],
      [-811, 990],
      [-1110, 724],
    ],
  ],
  sun: [
    [
      [1100, -1100],
      [583, -585],
      [368, -365],
      [0, 0],
    ],
    [
      [-565, -323],
      [-564, -268],
      [-304, -263],
      [-193, -192],
    ],
    [
      [-190, -882],
      [-334, -764],
      [-334, -263],
    ],
    [
      [-731, 553],
      [-642, 547],
      [-604, 400],
      [-604, 6],
    ],
    [
      [-2190, 0],
      [1690, 0],
    ],
    [
      [0, 780],
      [0, 2125],
    ],
    [
      [-1860, -28],
      [-1650, -382],
      [-1038, -421],
      [-986, -946],
      [394, -894],
      [1202, -82],
      [1080, 937],
      [783, 1018],
      [0, 1032],
      [-840, 1030],
      [-1350, 939],
      [-1821, 1001],
      [-1986, 730],
      [-2050, 0],
    ],
    [
      [0, 1670],
      [-520, 1646],
      [-1280, 1600],
      [-1440, 930],
    ],
    [
      [0, 1460],
      [698, 1480],
      [1045, 1500],
      [1150, 860],
      [1150, 147],
    ],
  ],
  moon: [
    [
      [-1150, -1150],
      [-879, -865],
      [-295, -298],
      [0, 0],
    ],
    [
      [565, -323],
      [564, -268],
      [304, -263],
      [193, -192],
    ],
    [
      [190, -882],
      [334, -764],
      [334, -263],
    ],
    [
      [731, 553],
      [642, 547],
      [604, 400],
      [604, 6],
    ],
    [
      [0, 927],
      [0, 1630],
    ],
    [
      [-1100, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [2970, 0],
    ],
    [
      [-913, -1038],
      [-232, -1030],
      [499, -882],
      [1162, -1070],
      [2155, -1110],
      [2399, -1064],
      [2755, -774],
      [2782, 0],
    ],
    [
      [1130, 0],
      [1121, -556],
      [1200, -913],
    ],
    [
      [2350, 0],
      [2143, -356],
      [1479, -540],
      [1014, -550],
    ],
    [
      [-755, 0],
      [-674, 1120],
      [0, 1014],
      [981, 981],
      [1470, 792],
      [1940, 695],
      [2010, 0],
    ],
    [
      [0, 1294],
      [850, 1280],
      [1584, 1324],
    ],
  ],
};
const colors = {
  home: ['#695e49', '#a08866', '#d8c99b', '#536041', '#8baa64'],
  sun: ['#79513e', '#ae8a63', '#f8d593', '#74823e', '#cfb358'],
  moon: ['#243e60', '#668698', '#b5dada', '#336377', '#63caca'],
};
export function pavement(g, side) {
  g.save();
  const [edge, ash, gold, leaf, tips] = colors[side];
  g.beginPath();
  for (const [x, y] of outlines[side]) g.lineTo(x, y);
  g.closePath();
  g.clip();
  g.fillStyle = leaf;
  g.fill();
  g.fillStyle = ash + 'aa';
  g.fillRect(-3500, -2800, 7000, 5500);
  g.lineJoin = 'round';
  g.lineCap = 'round';
}
export function avenuesOf(g, side, plan) {
  const [edge, ash, gold, leaf, tips] = colors[side];
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const road of avenues[side]) {
    g.beginPath();
    for (const p of road) g.lineTo(...p);
    for (const [width, fill] of [
      [80, '#180d2934'],
      [74, edge],
      [65, gold],
      [59, ash],
    ]) {
      g.lineWidth = width;
      g.strokeStyle = fill;
      g.stroke();
    }
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1],
        b = road[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        n = Math.ceil(Math.hypot(dx, dy) / 19);
      g.save();
      g.translate(...a);
      g.rotate(Math.atan2(dy, dx));
      for (let j = 0; j < n; j++) {
        const w = Math.hypot(dx, dy) / n;
        for (let k = 0; k < 3; k++) {
          g.fillStyle =
            hash2(i * 655 + j, k) > 0.47 ? gold + (side === 'home' ? '55' : '28') : edge + (side === 'home' ? '68' : '48');
          g.fillRect(w * j + ((k % 2) * w) / 2, -27 + k * 18, w - 1, 16);
        }
      }
      g.restore();
    }
  }
  if (side !== 'home') parterres(g, materials[side]);
  // Planted terraces break up the open hardscape and mark paths to entrances.
  for (const b of plan.buildings) {
    if (!b.ward) continue;
    const u = b.x - plan.x,
      v = b.y - plan.y;
    const w = b.w * 0.56;
    g.fillStyle = edge;
    g.beginPath();
    g.roundRect(u - w, v - b.h * 0.16, w * 2, b.h * 0.16 + 44, 13);
    g.fill();
    g.fillStyle = ash;
    g.beginPath();
    g.roundRect(u - w + 4, v - b.h * 0.16 + 4, w * 2 - 8, b.h * 0.16 + 36, 10);
    g.fill();
    for (const sideOf of [-1, 1]) {
      for (let k = 0; k < 22; k++) {
        const x = u + sideOf * (w + 6 + hash2(k, b.y) * 27),
          y = v - b.h * 0.4 * hash2(b.x, k);
        const r = 5 + hash2(k, 19) * 11;
        for (const [c, l] of [
          ['#19152588', 6],
          ['#244346', 2],
          [leaf, -2],
          [tips, -7],
        ]) {
          g.fillStyle = c;
          g.beginPath();
          g.ellipse(x, y + l, r * (l < -4 ? 0.61 : 1), r * (l < -4 ? 0.33 : 0.78), -0.15, 0, 6.284);
          g.fill();
        }
        g.fillStyle = k % 3 ? '#ffca6c' : '#f6ccee';
        g.fillRect(x - 4, y - 8, 4, 4);
      }
    }
  }
  for (const b of plan.buildings) {
    if (!b.ward) continue;
    const x = b.x - plan.x,
      y = b.y - plan.y,
      w = b.w;
    g.fillStyle = '#110b214b';
    g.beginPath();
    g.roundRect(x - w / 2 - 8, y - b.h * 0.45, w + 24, b.h * 0.45 + 25, 18);
    g.fill();
    for (let j = 0; j < 4; j++) {
      g.fillStyle = edge;
      g.fillRect(x - w * 0.24 + j * 4, y + 30 - j * 8, w * 0.48 - j * 8, 9);
      g.fillStyle = gold;
      g.fillRect(x - w * 0.24 + j * 4, y + 30 - j * 8, w * 0.48 - j * 8, 4);
    }
    for (const d of [-1, 1]) {
      const u = x + d * w * 0.39;
      for (let k = 0; k < 11; k++) {
        const px = u + hash2(k, x) * 36 - 18,
          py = y + hash2(k, y) * 14;
        g.fillStyle = k % 3 ? leaf : tips;
        g.beginPath();
        g.arc(px, py, 4 + hash2(k, 9) * 6, 0, 6.284);
        g.fill();
        g.fillStyle = gold;
        g.fillRect(px, py - 3, 3, 3);
      }
    }
  }
  g.restore();
}

// The east's shallow lotus pools follow the canals. In the west, golden boxwood knots and climbing roses.
function parterres(g, m) {
  for (const q of [-1, 1]) {
    const x = (q * 185 - 70) * (m.sun ? 1 : -1),
      y = -322;
    g.save();
    g.translate(x, y);
    const path = m.sun
      ? [
          [-35, -56],
          [35, -56],
          [35, 35],
          [0, 62],
          [-35, 35],
        ]
      : [
          [-35, -30],
          [0, -68],
          [35, -30],
          [35, 30],
          [0, 68],
          [-35, 30],
        ];
    g.beginPath();
    for (const p of path) g.lineTo(...p);
    g.closePath();
    g.fillStyle = m.sun ? '#40542e' : wash(g, -31, -48, 31, 42, m.deep, m.tile, m.metal);
    g.fill();
    for (const [w, c] of [
      [13, m.joint],
      [9, m.light],
      [4, m.shade],
    ]) {
      g.lineWidth = w;
      g.strokeStyle = c;
      g.stroke();
    }
    if (m.sun) {
      for (const d of [-1, 1]) line(g, '#94a946', 6, -23, -d * 29, 23, d * 29);
    }
    for (let j = 0; j < 31; j++) {
      const u = hash2(j, x) * 44 - 22,
        v = hash2(j, 20) * 64 - 32;
      if (m.sun) {
        oval(g, u, v, 6, 5, '#779038');
        oval(g, u - 1, v - 2, 4, 2, '#b4b855');
        if (j % 3 === 1) oval(g, u, v - 3, 3, 3, j % 2 ? '#fffbaa' : '#d23e3e');
      } else if (j % 3) {
        line(g, m.white + '7a', 1.4, u - 4, v, u + 5, v);
      } else {
        oval(g, u, v, 6, 4, '#5bbaa3', m.cloth);
        if (j % 2) gem(g, u, v - 3, 4, '#ffd9ed');
      }
    }
    g.restore();
  }
}
