// The big scenery of the harsh regions, baked into sprites by render/wildDecor.js: basalt columns with magma seams
// (Cinder Sea), frost-rimed thorn brambles (Crimson-Frost Abyss) and broken colonnades (Shattered Meridian). These replaced
// most of the old crystal spikes; one variant in four of the Abyss is still crystal.

export function poly(g, fill, pts, edge, width = 1.5) {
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
export function halo(g, x, y, r, color) {
  const grd = g.createRadialGradient(x, y, 1, x, y, r);
  grd.addColorStop(0, color + 'aa');
  grd.addColorStop(1, color + '00');
  g.fillStyle = grd;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

// Cinder Sea: a cluster of six-sided basalt columns of different heights, magma glowing in the seams between them.
export function paintBasalt(g, v, rand) {
  const cols = [];
  for (let j = 0; j < 5 + (v % 2); j++)
    cols.push({ x: (j - 2.5) * 21 + rand() * 6, h: 30 + rand() * (v === 2 ? 150 : 105), w: 11 + rand() * 4 });
  cols.sort((a, b) => a.h - b.h);
  halo(g, 0, -6, 70, '#ff5a1f');
  for (const c of cols) {
    const { x, h, w } = c,
      top = -h,
      cap = w * 0.45;
    // The face, the lit side and the cap.
    poly(
      g,
      '#221a1d',
      [
        [x - w, 0],
        [x - w, top + cap],
        [x, top + cap * 2],
        [x, 0],
      ],
      '#0b0709',
    );
    poly(
      g,
      '#3d3135',
      [
        [x, 0],
        [x, top + cap * 2],
        [x + w, top + cap],
        [x + w, 0],
      ],
      '#0b0709',
    );
    poly(
      g,
      '#5e4c4c',
      [
        [x - w, top + cap],
        [x, top],
        [x + w, top + cap],
        [x, top + cap * 2],
      ],
      '#0b0709',
    );
    // Horizontal joints, and a seam of magma down the shadowed face.
    g.strokeStyle = '#0b070988';
    g.lineWidth = 1;
    for (let y = top + cap * 2 + 14 + rand() * 10; y < -6; y += 18 + rand() * 14) {
      g.beginPath();
      g.moveTo(x - w, y - cap);
      g.lineTo(x, y);
      g.lineTo(x + w, y - cap);
      g.stroke();
    }
    if (rand() < 0.7) {
      const sx = x - w * 0.5;
      g.strokeStyle = '#ff7a2a';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(sx, -2);
      for (let y = -2; y > top + cap * 2 + 8; y -= 9) g.lineTo(sx + (rand() - 0.5) * 6, y);
      g.stroke();
      g.strokeStyle = '#ffd27a';
      g.lineWidth = 0.9;
      g.stroke();
    }
  }
  // Ash and glowing pebbles at the foot.
  for (let k = 0; k < 9; k++) {
    const x = (rand() - 0.5) * 120,
      y = rand() * 8 - 2;
    g.fillStyle = k % 3 ? '#2b2224' : '#ff8a3a';
    g.beginPath();
    g.ellipse(x, y, 3 + rand() * 4, 2 + rand() * 2, 0, 0, 6.283);
    g.fill();
  }
}

// A cane that arches out of the ground at (root, 0) to one side, h high, and hangs down to tipY: the four points of its curve,
// and the place at a share u of it.
export const cane = (root, side, h, reach, tipY) => [
  [root, 0],
  [root - side * 10, -h * 0.8],
  [root + reach * 0.6, -h],
  [root + reach, tipY],
];
export function along([a, b, c, d], u) {
  const v = 1 - u;
  return [0, 1].map((k) => v ** 3 * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u ** 3 * d[k]);
}
// Crimson-Frost Abyss: black thorn canes arching out of the ground, red leaves and frost on their backs.
export function paintThorns(g, v, rand) {
  const canes = 6 + v;
  for (let j = 0; j < canes; j++) {
    const side = j % 2 ? 1 : -1,
      root = (rand() - 0.5) * 50,
      h = 60 + rand() * 110,
      reach = side * (30 + rand() * 60),
      tipX = root + reach,
      tipY = -h * (0.35 + rand() * 0.3),
      curve = cane(root, side, h, reach, tipY);
    g.strokeStyle = '#140a10';
    g.lineWidth = 7 - j * 0.35;
    g.beginPath();
    g.moveTo(...curve[0]);
    g.bezierCurveTo(...curve[1], ...curve[2], ...curve[3]);
    g.stroke();
    g.strokeStyle = '#4a1a2a';
    g.lineWidth = 2.6 - j * 0.12;
    g.stroke();
    // Thorns and leaves along the cane, with rime on the upper side.
    for (let k = 1; k < 8; k++) {
      const [mx, my] = along(curve, k / 8);
      poly(g, '#0e070b', [
        [mx - 2, my],
        [mx + side * 3, my - 9],
        [mx + 2, my],
      ]);
      if (k % 2) {
        g.fillStyle = rand() < 0.5 ? '#c42a46' : '#8a1630';
        g.beginPath();
        g.ellipse(mx + side * 6, my + 3, 6, 3, side * 0.7, 0, 6.283);
        g.fill();
      }
      g.fillStyle = '#e8f4ffcc';
      g.beginPath();
      g.ellipse(mx, my - 3, 3, 1.4, 0, 0, 6.283);
      g.fill();
    }
    // A blood-red berry cluster at some tips.
    if (rand() < 0.5) {
      halo(g, tipX, tipY, 16, '#ff4a6a');
      for (let b = 0; b < 3; b++) {
        g.fillStyle = '#ff3a5a';
        g.beginPath();
        g.arc(tipX + (b - 1) * 4, tipY + (b % 2) * 3, 3, 0, 6.283);
        g.fill();
      }
    }
  }
  // Windblown patches of rime between the roots.
  for (const x of [-29, 6, 34]) {
    const y = 2 + Math.sin(x) * 3;
    poly(
      g,
      '#442436',
      [
        [x - 25, y],
        [x - 16, y - 9],
        [x + 9, y - 8],
        [x + 23, y + 2],
        [x + 9, y + 7],
        [x - 13, y + 5],
      ],
      '#140f22',
    );
    poly(g, '#9a94b6', [
      [x - 25, y],
      [x - 16, y - 10],
      [x + 8, y - 9],
      [x + 19, y - 2],
      [x + 5, y - 4],
      [x - 6, y + 1],
    ]);
    poly(g, '#d4dfed', [
      [x - 21, y - 3],
      [x - 15, y - 10],
      [x + 9, y - 9],
      [x - 3, y - 7],
    ]);
  }
}

// Shattered Meridian: the stumps of an old colonnade, some still bearing a broken lintel, fallen drums at their feet.
export function paintRuin(g, v, rand) {
  const stone = '#cdbb98',
    lit = '#efe0bd',
    dark = '#8a7a60',
    gold = '#ffd36a';
  const posts = v === 1 ? [-40, 40] : [-50, 0, 50],
    heights = posts.map(() => 50 + rand() * 120);
  posts.forEach((x, i) => {
    const h = heights[i],
      w = 12;
    poly(
      g,
      dark,
      [
        [x - w - 4, 0],
        [x - w - 4, -8],
        [x + w + 4, -8],
        [x + w + 4, 0],
      ],
      '#3a3020',
    );
    g.fillStyle = stone;
    g.fillRect(x - w, -h, w * 2, h - 8);
    g.fillStyle = lit;
    g.fillRect(x - w + 3, -h, 6, h - 8);
    g.fillStyle = dark;
    g.fillRect(x + w - 6, -h, 6, h - 8);
    g.strokeStyle = '#3a3020';
    g.lineWidth = 1.5;
    g.strokeRect(x - w, -h, w * 2, h - 8);
    // Fluting, and a jagged broken top.
    g.strokeStyle = '#8a7a6088';
    g.lineWidth = 1;
    for (const f of [-5, 0, 5]) {
      g.beginPath();
      g.moveTo(x + f, -8);
      g.lineTo(x + f, -h + 4);
      g.stroke();
    }
    poly(
      g,
      stone,
      [
        [x - w, -h],
        [x - w + 5, -h - 8 - rand() * 6],
        [x - 2, -h - 2],
        [x + 4, -h - 10 - rand() * 8],
        [x + w, -h],
      ],
      '#3a3020',
    );
    g.strokeStyle = gold + '88';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x - w, -h * 0.55);
    g.lineTo(x + w, -h * 0.55);
    g.stroke();
  });
  // A lintel across the two tallest neighbours, if they still stand high enough.
  if (v !== 3) {
    const [a, b, c] = heights,
      i = posts.length > 2 && Math.min(b, c) > Math.min(a, b) ? 1 : 0,
      x0 = posts[i] - 16,
      x1 = posts[i + 1] + 16,
      y = -Math.min(heights[i], heights[i + 1]) - 8;
    if (-y > 80) {
      poly(
        g,
        stone,
        [
          [x0, y],
          [x1, y],
          [x1 - 4, y - 16],
          [x0 + 6, y - 14],
        ],
        '#3a3020',
      );
      poly(g, lit, [
        [x0 + 6, y - 14],
        [x1 - 4, y - 16],
        [x1 - 6, y - 12],
        [x0 + 8, y - 10],
      ]);
    }
  }
  // Fallen drums and rubble.
  for (let k = 0; k < 3; k++) {
    const x = (rand() - 0.5) * 120,
      y = rand() * 8 - 2;
    g.fillStyle = stone;
    g.strokeStyle = '#3a3020';
    g.lineWidth = 1.4;
    g.beginPath();
    g.ellipse(x, y - 6, 12, 8, rand(), 0, 6.283);
    g.fill();
    g.stroke();
    g.fillStyle = lit;
    g.beginPath();
    g.ellipse(x - 3, y - 8, 6, 4, 0, 0, 6.283);
    g.fill();
  }
}
