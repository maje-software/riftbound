// The scenery of the Southern Reaches, baked into sprites by encounters/frontier.draw.js (four of each): sea-worn rocks,
// driftwood, beacons and dune grass on Gullrest Isle; charred snags, basalt, ember-cracked boulders and vents in Ashfall
// Vale; standing stones, cairns, gorse and lichen boulders on Cairnmoor; brambles, ferns, mossy stumps and root arches in
// Thornglade; autumn shrubs, fallen logs, fox dens and toadstools on the Crooked Claw. Drawn around a foot at (0, 0).
import { paintBasalt } from './outcrops.js';

function poly(g, fill, pts, edge, width = 1.5) {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke();
  }
}
function oval(g, fill, x, y, rx, ry, rot = 0) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, 6.283);
  g.fill();
}
function curve(g, color, width, pts) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(...pts[0]);
  if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]);
  else if (pts.length === 4) g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]);
  else for (const p of pts.slice(1)) g.lineTo(...p);
  g.stroke();
}
function halo(g, x, y, r, color) {
  const grd = g.createRadialGradient(x, y, 1, x, y, r);
  grd.addColorStop(0, color + 'aa');
  grd.addColorStop(1, color + '00');
  g.fillStyle = grd;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
// A rounded rock: dark body, a lighter lit top, a few cracks.
function rock(g, x, y, w, h, [dark, mid, light], rand) {
  poly(g, dark, [
    [x - w, y],
    [x - w * 0.86, y - h * 0.62],
    [x - w * 0.32, y - h],
    [x + w * 0.42, y - h * 0.92],
    [x + w, y - h * 0.4],
    [x + w * 0.9, y],
  ]);
  poly(g, mid, [
    [x - w * 0.8, y - h * 0.18],
    [x - w * 0.74, y - h * 0.62],
    [x - w * 0.3, y - h * 0.92],
    [x + w * 0.36, y - h * 0.86],
    [x + w * 0.2, y - h * 0.5],
    [x - w * 0.3, y - h * 0.3],
  ]);
  poly(g, light, [
    [x - w * 0.62, y - h * 0.66],
    [x - w * 0.28, y - h * 0.88],
    [x + w * 0.26, y - h * 0.82],
    [x - w * 0.1, y - h * 0.66],
  ]);
  for (let k = 0; k < 2; k++) {
    const cx = x + (rand() - 0.5) * w;
    curve(g, '#0006', 1, [
      [cx, y - h * (0.2 + rand() * 0.3)],
      [cx + (rand() - 0.5) * 10, y - h * 0.55],
      [cx + (rand() - 0.5) * 14, y - h * 0.75],
    ]);
  }
}
function blades(g, n, spread, height, colors, rand, lean = 0) {
  for (let k = 0; k < n; k++) {
    const x = (rand() - 0.5) * spread,
      h = height * (0.55 + rand() * 0.5),
      bend = (rand() - 0.5) * 26 + lean;
    curve(g, colors[k % colors.length], 1.6 + rand() * 1.4, [
      [x, 0],
      [x + bend * 0.3, -h * 0.6],
      [x + bend, -h],
    ]);
  }
}

// ---- Gullrest Isle ------------------------------------------------------------------------------------------------------------
function isle(g, v, rand) {
  if (v === 0) {
    rock(g, -16, 0, 44, 46, ['#2f3e48', '#5b6f78', '#9fb3b4'], rand);
    rock(g, 30, 2, 26, 26, ['#2a3740', '#4f636c', '#8ea5a7'], rand);
    for (let k = 0; k < 16; k++) oval(g, '#e9efe6', -40 + rand() * 64, -6 - rand() * 30, 1.6, 1.2);
    for (let k = 0; k < 4; k++)
      curve(g, '#3f7a4a', 2.2, [
        [-30 + k * 14, 0],
        [-34 + k * 14, -8],
        [-28 + k * 14, -16],
      ]);
    oval(g, '#f4c2c8', 40, 6, 6, 3.5, 0.4);
    oval(g, '#fff4e4', 50, 4, 4, 2.6, -0.3);
  } else if (v === 1) {
    const logs = [
      [-48, -6, 44, -24, 9],
      [-38, -20, 50, -2, 8],
      [-20, -4, 30, -34, 7],
      [-56, -2, 4, 6, 6],
    ];
    for (const [x1, y1, x2, y2, w] of logs) {
      curve(g, '#5e5446', w + 2, [
        [x1, y1],
        [x2, y2],
      ]);
      curve(g, '#cfc3ac', w - 2, [
        [x1, y1 - 1],
        [x2, y2 - 1],
      ]);
      oval(g, '#a8987e', x2, y2, w * 0.5, w * 0.5);
    }
    g.strokeStyle = '#a8763c';
    g.lineWidth = 2.2;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.ellipse(24, -4, 13 - k * 3, 5 - k, 0, 0, 6.283);
      g.stroke();
    }
  } else if (v === 2) {
    for (let k = 0; k < 7; k++) {
      const row = k < 3 ? 0 : k < 5 ? 1 : k < 6 ? 2 : 3,
        x = (k - [1, 3.5, 5, 6][row]) * 22 * (1 - row * 0.15);
      rock(g, x, -row * 15, 15 - row * 1.5, 16, ['#3b4248', '#6a7378', '#a8b0ae'], rand);
    }
    curve(g, '#4a3424', 5, [
      [0, -50],
      [0, -150],
    ]);
    poly(g, '#2a2a30', [
      [-14, -150],
      [14, -150],
      [9, -168],
      [-9, -168],
    ]);
    halo(g, 0, -160, 26, '#ffb24a');
    oval(g, '#ff9a3a', 0, -156, 8, 4);
    poly(g, '#c8333a', [
      [2, -132],
      [30, -126],
      [24, -118],
      [2, -122],
    ]);
  } else {
    blades(g, 22, 70, 70, ['#c9b77d', '#8aa35a', '#d8cc92', '#6f8f4a'], rand, 8);
    for (let k = 0; k < 5; k++) oval(g, '#b39558', -24 + k * 12 + rand() * 6, -58 - rand() * 14, 2.4, 6, 0.2);
  }
}

// ---- Ashfall Vale -------------------------------------------------------------------------------------------------------------
function ashfall(g, v, rand) {
  if (v === 0) {
    // A tree that burned standing: black fork, snapped limbs, embers still alive in the cracks.
    curve(g, '#120c0c', 16, [
      [-4, 0],
      [8, -60],
      [-10, -110],
      [-2, -170],
    ]);
    curve(g, '#2a1e1c', 6, [
      [-2, -6],
      [9, -60],
      [-8, -108],
    ]);
    const limbs = [
      [0, -96, -46, -140],
      [-4, -120, 34, -168],
      [4, -70, 46, -96],
      [-6, -50, -40, -62],
    ];
    for (const [x1, y1, x2, y2] of limbs) {
      curve(g, '#140d0d', 6, [
        [x1, y1],
        [(x1 + x2) / 2, y1 - 14],
        [x2, y2],
      ]);
      curve(g, '#140d0d', 3, [
        [x2, y2],
        [x2 + (x2 - x1) * 0.25, y2 - 12],
      ]);
    }
    for (let k = 0; k < 5; k++) {
      const y = -20 - k * 30,
        x = Math.sin(k * 1.7) * 6;
      curve(g, '#ff7a2a', 2, [
        [x - 2, y],
        [x + 2, y - 10],
        [x - 1, y - 18],
      ]);
      halo(g, x, y - 8, 12, '#ff6a1a');
    }
    for (let k = -2; k <= 2; k++)
      curve(g, '#120c0c', 5, [
        [0, -4],
        [k * 14, 2],
        [k * 26 + rand() * 6, 8],
      ]);
  } else if (v === 1) paintBasalt(g, v, rand);
  else if (v === 2) {
    rock(g, 0, 0, 58, 50, ['#2a2426', '#4b4446', '#b9b2ad'], rand);
    // Pale ash settled on top, glowing cracks below it.
    poly(g, '#d6d0ca', [
      [-44, -34],
      [-20, -48],
      [18, -47],
      [40, -26],
      [8, -36],
    ]);
    for (let k = 0; k < 3; k++) {
      const x = -30 + k * 26;
      curve(g, '#ff6a1f', 2.6, [
        [x, -4],
        [x + 6, -16],
        [x - 2, -28],
        [x + 4, -38],
      ]);
      curve(g, '#ffd27a', 1, [
        [x, -4],
        [x + 6, -16],
        [x - 2, -28],
        [x + 4, -38],
      ]);
    }
    halo(g, 0, -20, 50, '#ff5a1f');
  } else {
    // A vent: a cone of black rock with fire in its throat and a pale breath of steam above it.
    poly(g, '#1d1718', [
      [-56, 0],
      [-18, -44],
      [18, -46],
      [58, 0],
    ]);
    poly(g, '#3b3133', [
      [-42, -6],
      [-16, -40],
      [0, -42],
      [-10, -12],
    ]);
    oval(g, '#ff7a2a', 0, -44, 17, 5);
    oval(g, '#ffe08a', 0, -45, 8, 2.4);
    halo(g, 0, -48, 40, '#ff6a1f');
    for (let k = 0; k < 5; k++)
      oval(g, `rgba(210,204,200,${0.22 - k * 0.035})`, Math.sin(k) * 8, -70 - k * 26, 14 + k * 7, 10 + k * 5);
  }
}

// ---- Cairnmoor ----------------------------------------------------------------------------------------------------------------
function cairn(g, v, rand) {
  if (v === 0) {
    // A standing stone, older than the families who count winters beside it.
    const h = 120 + rand() * 50;
    poly(g, '#3d3c42', [
      [-22, 0],
      [-26, -h * 0.5],
      [-16, -h],
      [12, -h - 6],
      [24, -h * 0.55],
      [22, 0],
    ]);
    poly(g, '#76747a', [
      [-18, -4],
      [-22, -h * 0.5],
      [-13, -h + 4],
      [4, -h],
      [-2, -h * 0.5],
      [-6, -4],
    ]);
    for (let k = 0; k < 6; k++)
      oval(g, k % 2 ? '#b9c25a' : '#d8d47a', -14 + rand() * 30, -20 - rand() * (h - 30), 4 + rand() * 5, 3);
    g.strokeStyle = '#2a292e';
    g.lineWidth = 1.6;
    g.beginPath();
    for (let a = 0; a < 12; a += 0.3) g.lineTo(Math.cos(a) * a * 0.9, -h * 0.55 + Math.sin(a) * a * 0.9);
    g.stroke();
    blades(g, 10, 60, 18, ['#6f5a7a', '#5a6a3c'], rand);
  } else if (v === 1) {
    // A cairn: one stone for every winter.
    let y = 0;
    for (let row = 0; row < 6; row++) {
      const n = Math.max(1, 4 - Math.floor(row / 1.6)),
        w = 34 - row * 4;
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * w * 0.9 + (rand() - 0.5) * 4;
        oval(g, '#3c3a40', x, y - 6, w * 0.55, 9);
        oval(g, row % 2 ? '#8d8a90' : '#a39f9a', x - 2, y - 9, w * 0.46, 6);
      }
      y -= 15;
    }
    curve(g, '#4a3a2a', 2.5, [
      [0, y + 4],
      [0, y - 34],
    ]);
    poly(g, '#c9b06a', [
      [1, y - 34],
      [22, y - 30],
      [1, y - 24],
    ]);
  } else if (v === 2) {
    // Gorse in flower, heather around its feet.
    for (let k = 0; k < 7; k++) {
      const x = (k - 3) * 14 + (rand() - 0.5) * 6,
        y = -16 - Math.abs(3 - k) * -4 - rand() * 18;
      oval(g, '#223a1e', x, y, 20, 16);
      oval(g, '#3a5a2a', x - 3, y - 4, 15, 11);
    }
    for (let k = 0; k < 30; k++) oval(g, rand() < 0.8 ? '#ffd23a' : '#fff1a0', -46 + rand() * 92, -10 - rand() * 46, 2.2, 1.8);
    for (let k = 0; k < 14; k++) {
      const x = -60 + rand() * 120;
      curve(g, '#7a4a86', 3, [
        [x, 2],
        [x + (rand() - 0.5) * 6, -10 - rand() * 8],
      ]);
    }
  } else {
    rock(g, 0, 0, 66, 38, ['#34333a', '#5f5d62', '#9a978f'], rand);
    poly(g, '#56703a', [
      [-40, -28],
      [-14, -38],
      [22, -36],
      [44, -22],
      [10, -28],
    ]);
    for (let k = 0; k < 9; k++) oval(g, k % 3 ? '#c4c06a' : '#e6e2a2', -40 + rand() * 80, -8 - rand() * 22, 3 + rand() * 3, 2);
    blades(g, 8, 110, 20, ['#7a4a86', '#6a8040'], rand);
  }
}

// ---- Thornglade ---------------------------------------------------------------------------------------------------------------
function glade(g, v, rand) {
  if (v === 0) {
    // A thorn bramble: green canes arching out, white blossom and dark leaves.
    for (let j = 0; j < 7; j++) {
      const side = j % 2 ? 1 : -1,
        root = (rand() - 0.5) * 40,
        h = 50 + rand() * 80,
        reach = side * (30 + rand() * 54),
        tipX = root + reach,
        tipY = -h * (0.3 + rand() * 0.3);
      curve(g, '#1d2a16', 6, [
        [root, 0],
        [root - side * 10, -h * 0.8],
        [root + reach * 0.6, -h],
        [tipX, tipY],
      ]);
      curve(g, '#4a6a2a', 2, [
        [root, 0],
        [root - side * 10, -h * 0.8],
        [root + reach * 0.6, -h],
        [tipX, tipY],
      ]);
      for (let k = 1; k < 7; k++) {
        const u = k / 7,
          mx =
            (1 - u) ** 3 * root +
            3 * (1 - u) ** 2 * u * (root - side * 10) +
            3 * (1 - u) * u * u * (root + reach * 0.6) +
            u ** 3 * tipX,
          my = 3 * (1 - u) ** 2 * u * (-h * 0.8) + 3 * (1 - u) * u * u * -h + u ** 3 * tipY;
        poly(g, '#14200f', [
          [mx - 2, my],
          [mx + side * 3, my - 8],
          [mx + 2, my],
        ]);
        oval(g, k % 2 ? '#2f5a26' : '#3e7030', mx + side * 6, my + 2, 7, 3.4, side * 0.6);
        if (k % 3 === 0) {
          oval(g, '#f6f0e6', mx - side * 4, my - 4, 4, 4);
          oval(g, '#f2b6c6', mx - side * 4, my - 4, 1.6, 1.6);
        }
      }
    }
  } else if (v === 1) {
    // A clump of giant ferns.
    for (let j = 0; j < 8; j++) {
      const a = -Math.PI / 2 + (j - 3.5) * 0.33,
        len = 70 + rand() * 50,
        ex = Math.cos(a) * len * 1.2,
        ey = Math.sin(a) * len,
        mx = ex * 0.5,
        my = ey * 0.75 - 18;
      curve(g, '#24401c', 3, [
        [0, 0],
        [mx, my],
        [ex, ey + 22],
      ]);
      for (let k = 1; k < 10; k++) {
        const u = k / 10,
          px = 2 * (1 - u) * u * mx + u * u * ex,
          py = 2 * (1 - u) * u * my + u * u * (ey + 22),
          s = (1 - u) * 13 + 3;
        for (const side of [-1, 1])
          poly(g, k % 2 ? '#4e8a34' : '#3f7a2c', [
            [px, py],
            [px + side * s * Math.cos(a + 1.2), py + side * s * Math.sin(a + 1.2) - 3],
            [px + side * s * 0.3, py + 3],
          ]);
      }
    }
  } else if (v === 2) {
    // A mossy stump with shelf fungus and a few young ferns.
    poly(g, '#3a2a1c', [
      [-34, 0],
      [-30, -46],
      [-12, -54],
      [10, -50],
      [32, -44],
      [36, 0],
    ]);
    poly(g, '#5a4228', [
      [-24, -4],
      [-22, -44],
      [-6, -48],
      [-2, -6],
    ]);
    oval(g, '#c9a272', 0, -50, 30, 8);
    oval(g, '#a88456', 0, -50, 20, 5);
    oval(g, '#4f7a2e', -10, -54, 24, 7);
    oval(g, '#6a9a3a', -14, -56, 14, 4);
    for (let k = 0; k < 3; k++) {
      oval(g, '#c86a2a', 30, -14 - k * 12, 12 - k * 2, 4);
      oval(g, '#f0a04a', 30, -16 - k * 12, 8 - k * 2, 2);
    }
    blades(g, 10, 90, 26, ['#3f7a2c', '#5a9a3a'], rand);
  } else {
    // An old root arch, mossed over, with the glade's little lights resting in it.
    curve(g, '#2c2016', 18, [
      [-56, 4],
      [-40, -70],
      [30, -78],
      [52, 4],
    ]);
    curve(g, '#4a3624', 8, [
      [-54, 2],
      [-38, -66],
      [28, -74],
      [50, 2],
    ]);
    curve(g, '#3e6a2a', 7, [
      [-40, -56],
      [-20, -74],
      [16, -76],
      [34, -58],
    ]);
    for (const [x, y] of [
      [-12, -40],
      [8, -52],
      [20, -30],
    ]) {
      halo(g, x, y, 16, '#d8ff9a');
      oval(g, '#f6ffd0', x, y, 2.2, 2.2);
    }
    for (let k = -2; k <= 2; k++)
      curve(g, '#2c2016', 5, [
        [k * 24, 4],
        [k * 30, 10],
      ]);
  }
}

// ---- The Crooked Claw ---------------------------------------------------------------------------------------------------------
function claw(g, v, rand) {
  if (v === 0) {
    // An autumn shrub in every colour the Claw turns in the fall.
    curve(g, '#3a2414', 5, [
      [0, 0],
      [0, -26],
    ]);
    const leaf = ['#c4421c', '#e8742a', '#f2a33a', '#ffd36a', '#a8341a'];
    for (let k = 0; k < 9; k++) {
      const x = (rand() - 0.5) * 70,
        y = -30 - rand() * 46;
      oval(g, '#5a2a14', x, y + 4, 18, 14);
      oval(g, leaf[k % leaf.length], x - 2, y, 15, 11);
      oval(g, leaf[(k + 2) % leaf.length], x - 5, y - 4, 7, 5);
    }
    for (let k = 0; k < 8; k++) oval(g, leaf[k % leaf.length], -50 + rand() * 100, 2 + rand() * 6, 3, 1.6, rand() * 3);
  } else if (v === 1) {
    // A fallen trunk, moss and leaves on its back, toadstools at one end.
    poly(g, '#3a2616', [
      [-70, -4],
      [-66, -26],
      [60, -30],
      [70, -8],
      [64, 2],
      [-64, 4],
    ]);
    poly(g, '#6a4628', [
      [-64, -18],
      [-60, -26],
      [58, -30],
      [62, -22],
    ]);
    oval(g, '#8a6038', 66, -15, 8, 14);
    oval(g, '#b88a5a', 66, -15, 4, 9);
    for (let k = 0; k < 12; k++) oval(g, k % 2 ? '#e8742a' : '#c4421c', -60 + rand() * 116, -30 - rand() * 4, 4, 2, rand() * 3);
    for (let k = 0; k < 3; k++) {
      const x = -54 + k * 12;
      curve(g, '#efe2c8', 3, [
        [x, -2],
        [x, -12 - k * 3],
      ]);
      oval(g, '#c8281e', x, -14 - k * 3, 7, 4);
      oval(g, '#fff4e0', x - 2, -15 - k * 3, 1.4, 1.2);
    }
  } else if (v === 2) {
    // A fox den dug into a bank, roots over its mouth.
    oval(g, '#4a3220', 0, -14, 62, 30);
    oval(g, '#6a4a2c', -8, -24, 48, 20);
    oval(g, '#b07a3a', -12, -34, 30, 8);
    oval(g, '#150c08', 6, -8, 20, 13);
    for (let k = 0; k < 3; k++)
      curve(g, '#3a2414', 3, [
        [-14 + k * 12, -22],
        [-6 + k * 12, -14],
        [-2 + k * 14, -4],
      ]);
    for (let k = 0; k < 10; k++)
      oval(g, k % 2 ? '#e8742a' : '#ffd36a', -50 + rand() * 100, -36 - rand() * 14, 3, 1.6, rand() * 3);
  } else {
    // A pale birch stump ringed with toadstools.
    poly(g, '#d8d2c4', [
      [-16, 0],
      [-14, -44],
      [-4, -50],
      [8, -40],
      [14, -46],
      [16, 0],
    ]);
    for (let k = 0; k < 5; k++)
      curve(g, '#3a3430', 2, [
        [-12, -8 - k * 8],
        [rand() * 10 - 2, -6 - k * 8],
      ]);
    oval(g, '#c9a878', 0, -46, 13, 4);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05,
        x = Math.cos(a) * 34,
        y = Math.sin(a) * 8,
        h = 8 + (k % 3) * 4;
      curve(g, '#f1e6cc', 3, [
        [x, y],
        [x, y - h],
      ]);
      oval(g, '#c8281e', x, y - h, 8, 4.5);
      oval(g, '#fff4e0', x - 3, y - h - 1, 1.5, 1.2);
      oval(g, '#fff4e0', x + 3, y - h - 2, 1.2, 1);
    }
  }
}

const PAINTERS = { isle, ashfall, cairn, glade, claw };
// Whether a region is one of the Southern Reaches' (and so painted here).
export const southern = (id) => id in PAINTERS;
export function paintSouthern(g, id, v, rand) {
  PAINTERS[id](g, v, rand);
}
