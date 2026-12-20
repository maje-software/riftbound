// Distinct entrance sculptures, baked at first sight. Door lights and suspended hardware remain live.
import { reliquary } from './reliquary.js';
import {
  metal,
  gilt,
  flint,
  night,
  patina,
  ocean,
  ice,
  sun,
  wax,
  sides,
  tau,
  vane,
  spine,
  lathe,
  rim,
  jewel,
  cog,
} from './vaultCraft.js';
import { trialEnabled } from '../ui/modelTrial.js';
const { sin, cos, PI } = Math;
const motifs = new Map();
function foundry(m) {
  for (const s of sides) {
    const x = s * 42;
    lathe(
      m,
      x,
      0,
      0,
      [
        [0, 16],
        [5, 16],
        [8, 13],
        [29, 13],
        [34, 12],
        [37, 13],
        [41, 13],
        [45, 8],
        [56, 7],
        [59, 8],
        [63, 7],
        [68, 0.1],
      ],
      1,
      [flint, metal, ocean, flint, metal, gilt, patina, metal, gilt, flint, ocean],
    );
    for (let k = 0; k < 3; k++) m.rod([x + 5 * k - 5, 12, 11], [x + 5 * k - 5, 12, 26], 1.4, 1.3, sun);
    cog(m, [s * 39, 14, 55], 11, s, 8, gilt);
  }
  m.rod([0, -15, 34], [0, 5, 34], 37, 34, flint);
  cog(m, [0, 10, 37], 42, 0.7, 19, metal);
  rim(m, [0, 12, 37], 31, 2.1, gilt, 30);
  m.ball([0, 12, 37], [28, 2.7, 28], ocean);
  rim(m, [0, 15, 37], 22, 1.5, ice, 24);
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6;
    vane(m, [0, 16, 37], [24 * sin(a), 15, 37 + 24 * cos(a)], 6, gilt, patina, 0.73, 3);
  }
  jewel(m, [0, 20, 37], 7, ice);
}
function drowned(m) {
  for (const s of sides) {
    const x = s * 34;
    lathe(
      m,
      x,
      0,
      0,
      [
        [0, 14],
        [5, 14],
        [11, 9],
        [38, 9],
        [40, 12],
        [44, 12],
        [48, 9],
        [68, 8],
        [71, 10],
        [75, 8],
        [94, 0.1],
      ],
      0.97,
      ['g365668', metal, 'g436171', gilt, metal, flint, 'g375468', metal, gilt, patina],
      8,
    );
    for (let k = 0; k < 3; k++) m.rod([x - 6 + 6 * k, 7, 12], [x - 6 + 6 * k, 7, 39], 2, 2, patina);
    jewel(m, [x, 10, 58], 4.2, ice);
    m.rod([0, -1, 74], [x, -1, 63], 7, 6, patina);
    m.rod([0, 6, 77], [x, 6, 66], 1.3, 1.3, gilt);
    for (let k = 0; k < 3; k++) {
      const X = s * (41 + k * 4);
      m.rod([X, 0, 0], [X + 3 * s, 0, 21 + k * 5], 4, 0, 'g749aa5');
    }
  }
  lathe(
    m,
    0,
    0,
    0,
    [
      [0, 48],
      [4, 48],
      [6, 42],
      [7, 0.1],
    ],
    0.63,
    [ocean, gilt, patina],
  );
  lathe(
    m,
    0,
    0,
    72,
    [
      [0, 12],
      [4, 12],
      [8, 9],
      [26, 0.02],
    ],
    1,
    [metal, gilt, patina],
    8,
  );
  jewel(m, [0, 9, 77], 5, ice);
}
function roots(m, verdant) {
  const warm = verdant ? '!a5f5a4' : sun;
  const bark = verdant ? 'w675042' : 'w73422d';
  const foliage = verdant ? 'w337256' : 'w74813c';
  const h = verdant ? 38 : 28;
  for (let j = 0; j < 9; j++) {
    const a = (PI * j) / 8;
    const b = (PI * (j + 1)) / 8;
    const A = [34 * cos(a), 0, h + 34 * sin(a)],
      B = [34 * cos(b), 0, h + 34 * sin(b)];
    if (j < 8) {
      m.rod(A, B, 12, 12, bark);
      m.ball(A, 11, bark);
      m.rod([A[0], 10, A[2]], [B[0], 10, B[2]], 1, 1, metal);
    }
    const x = 41 * cos(a),
      z = h + 38 * sin(a);
    m.ball([x, -6, z], [13, 14, 11], foliage);
    for (let k = 0; k < 3; k++) {
      const u = a + 0.34 * (k - 1);
      vane(m, [x, 3, z], [x + cos(u) * 18, 12, z + sin(u) * 14], 6, k % 2 ? foliage : 's729e50', foliage, 0.16, 5);
    }
    if (j % 2) jewel(m, [x, 12, z - 3], 2.7, warm);
  }
  for (const s of sides) {
    m.rod([s * 34, 0, 0], [s * 34, 0, h], 14, 12, bark);
    for (let j = 0; j < 5; j++) {
      const x = s * (34 + 5 * (j - 1)),
        v = sin(j * 2) * 6;
      spine(m, bark, [
        [s * 35, 2, h, 4],
        [x, 5 + v, 7 + j * 2, 4.5],
        [s * (x * s + 4 * j), v + 14, 1, 0.12],
      ]);
      if (j % 2 === 0) m.ball([x, 3, 14], [8, 8, 6], foliage);
    }
    if (verdant) {
      spine(m, wax, [
        [s * 15, 6, h + 29, 3.4],
        [s * 29, 4, h + 37, 2.1],
        [s * 38, 2, h + 52, 0.2],
      ]);
      m.rod([s * 29, 4, h + 37], [s * 26, 3, h + 48], 1.7, 0.1, wax);
    } else {
      m.rod([s * 37, 1, 29], [s * 52, 7, 44], 3, 2, gilt);
      m.rod([s * 49, 8, 40], [s * 49, 8, 29], 1, 1, flint);
      lathe(
        m,
        s * 49,
        8,
        29,
        [
          [-15, 1],
          [-11, 6],
          [-9, 6],
          [-2, 5],
          [0, 3],
        ],
        1,
        [metal, flint, sun, gilt],
        8,
      );
    }
  }
  const outer = verdant ? 'c11483b' : 'c331a25';
  m.face(
    [
      [-26, 1, 0],
      [-26, 1, h],
      [26, 1, h],
      [26, 1, 0],
    ],
    outer,
  );
  m.ball([0, 0, h], [27, 4, 26], outer);
  if (!verdant) {
    for (let i = -3; i <= 3; i++) {
      const x = i * 6;
      m.rod([x, 8, 1], [x, 8, h + 22 - i * i], 1.24, 1.05, metal);
    }
    m.rod([-23, 9, 14], [23, 9, 14], 2, 2, gilt);
  }
  jewel(m, [0, 14, h + 34], 5.2, warm);
}
function bake(id) {
  const canvas = document.createElement('canvas');
  canvas.width = 530;
  canvas.height = 430;
  const g = canvas.getContext('2d');
  g.setTransform(3, 0, 0, 3, 265, 341);
  const mesh = reliquary(g, { detail: 3, face: -0.1, elev: 0.28, ground: 0, key: 1.21 });
  if (id === 'belfry') drowned(mesh);
  else if (id === 'mine') foundry(mesh);
  else roots(mesh, id === 'verdant');
  mesh.finish();
  motifs.set(id, canvas);
  return canvas;
}
export function vaultDoor(g, id, x, y, t) {
  if (!trialEnabled) return false;
  const tile = motifs.get(id) || bake(id);
  const c = id === 'mine' ? '#5ef5fa' : id === 'verdant' ? '#9bff8e' : id === 'warren' ? '#ffad48' : '#6df9e7';
  const z = id === 'belfry' ? 1.45 : id === 'warren' ? 1.38 : 1.3;
  g.save();
  g.translate(x, y);
  g.scale(z, z);
  g.fillStyle = '#03061773';
  g.beginPath();
  g.ellipse(0, 1, 63, 15, 0, 0, tau);
  g.fill();
  g.drawImage(tile, -265 / 3, -341 / 3, 530 / 3, 430 / 3);
  g.save();
  g.translate(0, -(id === 'belfry' ? 19 : 31));
  const grad = g.createRadialGradient(0, 0, 1, 0, 0, 38);
  grad.addColorStop(0, c + (id === 'verdant' ? 'ae' : '56'));
  grad.addColorStop(1, c + '00');
  g.fillStyle = grad;
  g.fillRect(-38, -38, 76, 76);
  if (id === 'verdant' || id === 'mine') {
    const verdant = id === 'verdant';
    if (verdant) g.scale(0.75, 1.27);
    g.rotate(t * (verdant ? 0.78 : -0.53));
    for (let i = 0; i < 9; i++) {
      g.rotate(tau / 9);
      g.beginPath();
      g.arc(0, 0, 16 + 3 * sin(i * 0.37 + t), 0, 0.44);
      g.strokeStyle = c;
      g.lineWidth = 0.89 + sin(i + t) * 0.5;
      g.stroke();
    }
  }
  g.restore();
  for (let i = 0; i < 10; i++) {
    const a = (i * 0.371 + t * 0.45) % 1;
    g.globalAlpha = Math.sin(a * PI) * 0.83;
    g.fillStyle = c;
    g.beginPath();
    g.arc(sin(i * 8 + a * 2) * 14, -8 - a * 40, 1.4, 0, tau);
    g.fill();
  }
  g.restore();
  return true;
}
