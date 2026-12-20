// Folded escarpments and lava plugs. Each row is a ridge viewed from the south, back to front.
const strata = [
  // A hanging valley with a smaller spur below the notch.
  [
    [-42, -8, 64, 156, -27, 40],
    [53, 1, 56, 128, 21, 27],
    [8, 18, 78, 81, -15, 68],
  ],
  // Layers of an eroded mesa, the upper cap offset from its foot.
  [
    [-2, 3, 111, 117, 9, 77],
    [-12, -82, 78, 62, 9, 67],
    [51, 12, 57, 61, -15, 63],
  ],
  // A line of fluted basalt stacks rising towards the west.
  [
    [-23, -17, 74, 127, 0, 59],
    [-75, 6, 33, 111, 4, 62],
    [-30, 4, 38, 188, -18, 48],
    [14, 6, 31, 138, -8, 62],
    [57, 10, 33, 81, 3, 43],
    [87, 7, 25, 65, -6, 61],
  ],
  // A glacial cirque behind two truncated ice falls.
  [
    [30, -14, 77, 168, 31, 11],
    [-39, -1, 77, 117, -18, 40],
    [19, 15, 57, 105, 6, 52],
    [75, 14, 32, 71, -27, 29],
  ],
  // A tilted monolith, flanked by detached pinnacles.
  [
    [-60, 1, 45, 110, 26, 15],
    [62, 5, 48, 144, 28, 24],
    [-15, 12, 75, 198, 42, 25],
    [-68, 16, 41, 66, 0, 37],
  ],
  // The lip of a wide caldera.
  [
    [-3, 6, 111, 116, -6, 57],
    [59, 17, 46, 72, 27, 22],
    [-57, 11, 44, 51, -18, 36],
  ],
  // Hanging terraces staggered along a fault.
  [
    [-16, -10, 76, 168, -9, 54],
    [-64, 4, 49, 84, -11, 43],
    [44, -3, 66, 111, 18, 67],
    [3, 16, 82, 58, -26, 56],
  ],
  // Split tooth and its fallen fragment.
  [
    [16, -5, 93, 128, 10, 44],
    [-6, 3, 49, 175, -16, 16],
    [47, -2, 46, 192, 42, 19],
    [-62, 15, 52, 82, -19, 14],
  ],
  // Broad plateau framed by two smaller towers.
  [
    [0, -1, 103, 97, -4, 81],
    [-71, 6, 37, 131, 7, 35],
    [65, 7, 47, 73, 13, 44],
  ],
];
export const ridgeCount = strata.length;

// The same contours and colours at atlas scale. Keep the big shapes, lose the texture.
export function ridgeGlyph(g, n, palette) {
  const [ink, dusk, dark, , lit, mid, bright] = palette;
  for (const [x, y, w, h, lean, cap] of strata[n]) {
    g.save();
    g.translate(x, y);
    g.scale(w / 100, h / 150);
    function part(c, ...pts) {
      g.beginPath();
      for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.closePath();
      g.fillStyle = c;
      g.fill();
    }
    const a = lean - cap,
      b = lean + cap;
    part(dusk, -101, 0, a, -139, lean, -150, b, -142, 102, 2, 12, 18);
    g.strokeStyle = ink;
    g.lineWidth = 14;
    g.stroke();
    part(lit, -97, -3, a, -136, lean, -149, lean - 3, -109, -41, -8);
    part(dark, lean, -118, b, -137, 94, -2, 52, -11);
    part(mid, a, -136, lean, -151, b, -138, b + 3, -103, lean, -112, a - 4, -101);
    part(bright, a, -136, lean, -151, b, -138, lean - 3, -114, a - 5, -108);
    g.restore();
  }
}

// The light falls on the left-hand ledges, leaving the fissures dark. The same local
// frame works for a low sandstone shelf, a glacial wall or one of the Gloamspine needles.
export function ridge(g, n, palette, kind, random, brush) {
  const [ink, dusk, dark, face, lit, mid, bright] = palette,
    { fill, trail, oval } = brush;
  const crust = kind === 'fire',
    ice = kind === 'ice',
    shade = kind === 'gloam';
  function wall(x, y, w, h, lean, cap, main) {
    g.save();
    g.translate(x, y);
    g.scale(w / 100, h / 150);
    const a = lean - cap,
      b = lean + cap,
      r = lean * 0.68 + cap * 0.12;
    const edge = [
      a,
      -137,
      a + cap * 0.52,
      -145,
      lean + cap * 0.36,
      -150,
      b,
      -141,
      b - 4,
      -128,
      r,
      -117,
      a + cap * 0.5,
      -119,
      a - 2,
      -127,
    ];
    const tilt = 15 * random() - 7;
    fill(
      dark,
      -103,
      -3,
      -82,
      -42,
      a,
      -137,
      a + cap * 0.52,
      -145,
      lean + cap * 0.36,
      -150,
      b,
      -141,
      0.5 * b + 41,
      -76 + tilt,
      0.5 * b + 48,
      -72 + tilt,
      76,
      -38,
      103,
      2,
      40,
      16,
      -7,
      22,
      -65,
      14,
    );
    g.strokeStyle = ink;
    g.lineWidth = 5;
    g.stroke();
    g.save();
    g.clip();
    fill(face, -116, -154, b, -154, r, -118, r - 16, -70, r - 12, -55, r - 37, 21, -118, 25);
    fill(lit, -109, -160, a + cap * 0.36, -143, a + cap * 0.41, -83, a - 12, -57, a - 9, -65, -78, -28, -109, 9);
    fill(dusk, b, -119, 113, -122, 114, 11, 72, 10, b + 5, -54, b, -42, b - 16, -94);
    // Nested strata follow the ridgeline, with erosion exposing brighter edges.
    if (n === 1 || n === 5 || n === 6 || n === 8 || kind === 'glass') {
      const count = n === 1 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const v = -101 + (i * 94) / count,
          dy = tilt + i * 2;
        const pts = [-103, v - 7 + dy, -67, v - 12 + dy, -29, v - 5, r + 3, v - 1, 67, v - 16 - dy, 104, v - 11 - dy];
        trail(ink + '9c', 12, ...pts);
        trail(lit + 'aa', 4, ...pts.map((v, j) => (j % 2 ? v - 6 : v)));
      }
    } else {
      for (let i = 0; i < 7; i++) {
        const u = a + ((i + 0.26) * 2 * cap) / 7,
          q = (i - 2) * 23,
          tip = -130 + 12 * random();
        const v = -96 + random() * 47,
          d = u * 0.58 + q * 0.42 - 4;
        fill(ink + '98', u, tip, d, v, d + 6, v + 5, q + 7, 8, q - 6, -4, d - 3, v);
        fill((u < r ? lit : face) + 'ad', u, tip, d - 3, v, q - 6, -4, d - 9, v - 5);
      }
    }
    // Projecting joint blocks along the foot.
    for (let i = 0; i < 7; i++) {
      const u = -89 + i * 28 + random() * 11,
        v = -12 - random() * 40;
      const b = u + (r - u) * 0.17;
      fill(u < r ? dark : dusk, u - 29, 20, b - 8, v, b + 6, v - 5, b + 15, v + 4, u + 16, 10, u + 11, 27);
      fill(u < r ? face : dark, u - 21, 19, b - 8, v, b + 4, v - 1, u, 13);
      fill(u < r ? lit : face, b - 8, v, b + 6, v - 5, b + 15, v + 4, b + 3, v + 4);
    }
    for (let i = 0; i < 18; i++) {
      const u = random() * 165 - 84,
        v = random() * 87 - 117;
      fill(ink + '52', u, v, u + 4, v - 3, u + (u - lean) * 0.15, v + random() * 22 + 6);
    }
    g.restore();
    const pool = main && n === 5,
      spring = pool && (ice || kind === 'pine'),
      snow = ice || kind === 'pine' || kind === 'spore';
    // Weathered cornices, icicles and long mineral drips.
    const capColor = pool || snow ? mid : lit;
    fill(ink, ...edge);
    g.lineWidth = 4;
    g.stroke();
    fill(capColor, ...edge);
    fill(
      pool || snow ? bright : face,
      a,
      -137,
      a + cap * 0.52,
      -145,
      lean + cap * 0.36,
      -150,
      b,
      -141,
      r,
      -136,
      a + cap * 0.35,
      -124,
      a - 2,
      -127,
    );
    trail(bright, 2, a, -137, a + cap * 0.52, -145, lean + cap * 0.36, -149, b, -141);
    if (pool) {
      oval(dusk, lean, -135, cap * 0.78, 11);
      oval(spring ? '#347794' : capColor, lean + 1, -132, cap * 0.68, 7);
      oval(spring ? '#8de7ed' : bright, lean - 6, -132, cap * 0.5, 3.5);
    }
    if (snow) {
      for (let k = 0; k < cap / 7; k++) {
        const u = a + random() * cap * 1.89,
          q = 8 + random() * (ice ? 35 : 9);
        fill(capColor, u - 5, -127, u + 6, -129, u + 3, -118, u - 3, -120 + q);
        if (ice) fill(bright, u - 4, -126, u, -127, u - 3, -121 + q * 0.82);
      }
    }
    if (spring) {
      // Water breaks over the mossy lip. In the high north the whole fall is frozen into glassy flutes.
      const water = ice ? '#65a1cf' : '#3d92ab';
      fill(
        dusk,
        lean - 7,
        -129,
        lean + 23,
        -125,
        lean + 11,
        -73,
        lean + 17,
        -69,
        lean + 2,
        -8,
        lean - 35,
        -6,
        lean - 17,
        -69,
        lean - 7,
        -76,
      );
      fill(
        water,
        lean - 12,
        -131,
        lean + 14,
        -130,
        lean + 4,
        -76,
        lean + 7,
        -67,
        lean - 3,
        -13,
        lean - 29,
        -6,
        lean - 13,
        -68,
        lean - 6,
        -83,
      );
      for (let k = 0; k < 6; k++) {
        const x = lean - 9 + k * 4,
          drift = ice ? 4 : 10;
        const y = ice ? -6 - random() * 37 : -10;
        fill(
          k === 0 || k === 3 ? '#d8ffff' : '#80d6e8',
          x,
          -133,
          x + 4,
          -129,
          x - drift * 0.4,
          -76,
          x + 1,
          -68,
          x - 14,
          y,
          x - 18,
          -15,
          x - 4,
          -69,
          x - drift * 0.6,
          -79,
        );
      }
      if (!ice) {
        oval(dark, lean - 22, -6, 28, 8);
        oval(water, lean - 22, -9, 27, 7);
        for (let k = 0; k < 11; k++)
          oval('#d1fcff', lean - 22 + Math.sin(k * 7) * 20, -11 - random() * 5, 3 + random() * 6, 2 + random() * 4);
      }
    }
    // A rift runs downhill from the cauldron. Smaller pillars are left unbroken.
    if ((pool && (crust || shade || kind === 'spore' || kind === 'moon')) || (main && (n === 4 || n === 7) && (crust || shade))) {
      const line = [lean, -132, r + 8, -99, r - 9, -77, r - 5, -58, r - 23, -33, r - 12, 10];
      trail(ink, 12, ...line);
      trail(mid, 6, ...line);
      trail(bright, 2, ...line);
      trail(mid, 3, r - 12, -52, r + 11, -61, r + 27, -51);
    }
    if (shade && cap > 35) {
      const cx = r - 7;
      fill(ink, cx - 15, -89, cx, -112, cx + 14, -92, cx, -67);
      fill(mid, cx - 8, -91, cx, -103, cx + 7, -91, cx, -75);
      fill(bright, cx - 5, -91, cx, -101, cx, -80);
    }
    g.restore();
  }
  for (const [j, part] of strata[n].entries()) wall(...part, j === 0);
}
