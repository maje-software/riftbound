// Original wilderness sprites, regional silhouettes and their moving details. All the paths bake once.
const ink = '#161728',
  honey = '#ffdf8c',
  ivory = '#fbf6cf';
export function brush(g) {
  g.lineCap = g.lineJoin = 'round';
  const draw = (shape, fill, edge, width) => {
    if (fill) {
      g.fillStyle = fill;
      g.fill(shape);
    }
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = width;
      g.stroke(shape);
    }
  };
  function p(d, c, edge = null, width = 2.6) {
    draw(new Path2D(d), c, edge, width);
  }
  function l(d, c, w = 2) {
    p(d, null, c, w);
  }
  function dot(x, y, a, b, c, rot = 0, edge = null, w = 2) {
    const s = new Path2D();
    s.ellipse(x, y, a, b, rot, 0, Math.PI * 2);
    draw(s, c, edge, w);
  }
  function grad(y, z, ...colors) {
    const f = g.createLinearGradient(0, y, 0, z);
    colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
    return f;
  }
  function at(x, y, size, rot, fn) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(size, size);
    fn();
    g.restore();
  }
  function halo(x, y, r, c) {
    const h = g.createRadialGradient(x, y, 0, x, y, r);
    h.addColorStop(0, c + 'ac');
    h.addColorStop(0.4, c + '40');
    h.addColorStop(1, c + '00');
    dot(x, y, r, r, h);
  }
  return { g, p, l, dot, grad, at, halo };
}
const green = ['#1c3932', '#347351', '#7baf45', '#dcdf67'],
  mist = ['#153342', '#1b6665', '#48a986', '#addc96'],
  violet = ['#1c1735', '#492d62', '#874090', '#f1ace8'],
  cold = ['#23324d', '#385978', '#78a1b5', '#ebfff8'],
  coal = ['#2c1527', '#6d2e37', '#b44029', '#ffb431'];
function blades(b, x, y, f, k = 1) {
  b.at(x, y, k, 0, () => {
    for (let j = -3; j <= 3; j++) {
      b.at(j * 2, 0, 0.62 + 0.28 * Math.cos(j * 5), j * 0.35, () => {
        b.p('M0 0Q-16 -17 -3 -52Q14 -20 0 0', f[1], f[0], 2);
        b.p('M-1 -4Q-14 -17 -3 -50L0 -9', f[2]);
        b.p('M-3 -17L-4 -39L-2 -26L-1 -7', f[3]);
      });
    }
  });
}
function bush(b, f, flowers) {
  const { at, p, dot, grad } = b;
  for (let [x, y, s] of [
    [-39, -12, 0.69],
    [37, -27, 0.78],
    [-7, -40, 1.04],
    [15, -12, 0.85],
    [-20, -12, 0.62],
  ]) {
    at(x, y, s, 0, () => {
      p(
        'M-42 5Q-51 -7 -39 -13Q-42 -29 -23 -28Q-8 -45 6 -32Q26 -36 27 -21Q47 -19 40 0Q21 25 -19 17Q-42 16 -42 5Z',
        grad(-33, 18, f[2], f[1], f[0]),
        ink,
        3,
      );
      for (let j = 0; j < 20; j++) {
        const a = j * 2.4,
          r = Math.sqrt(j) * 8.3,
          dx = r * Math.cos(a),
          dy = r * 0.53 * Math.sin(a) - 10;
        at(dx, dy, 0.76 + 0.21 * Math.sin(j), 0.72 * Math.sin(j * 8), () => {
          p('M-10 0Q-3 -10 10 -3Q0 7 -10 0', dy < -17 ? f[3] : j % 2 ? f[1] : f[2]);
          p('M-10 0L6 -3L-2 2', dy < -17 ? f[2] : f[1]);
        });
        if (j % 6 === 0) {
          for (let a = 0; a < 6.2; a += 1.57) dot(dx + 4 * Math.cos(a), dy + 4 * Math.sin(a), 4, 3, flowers, a);
          dot(dx, dy, 3, 3, '#ffad28');
        }
      }
    });
  }
  blades(b, -52, 4, f, 0.7);
  blades(b, 40, 7, f, 0.6);
}
function reedbed(b, f, sage) {
  const { g, p, l, dot, at } = b;
  for (let j = -4; j <= 4; j++) {
    let h = 92 + Math.cos(j * 5 + 2) * 18 - Math.abs(j) * 7;
    at(j * 9, 0, h / 100, j * 0.085 + 0.13 * Math.cos(j), () => {
      l('M0 0Q16 -42 0 -103', f[0], 6);
      l('M-1 -1Q14 -42 -1 -103', f[2], 3);
      p('M5 -21Q8 -59 -21 -69Q-4 -53 5 -21', f[1], f[0], 1.7);
      if (sage) {
        dot(4, -91, 5, 15, '#783a29', -0.26, ink, 2);
        dot(2, -94, 2, 10, '#ea9654', -0.26);
      } else {
        for (let i = 0; i < 7; i++) {
          let a = i % 2 ? 1 : -1;
          dot(8 - i * 1.2 + a * 4, -78 - i * 4.7, 3, 9, i % 2 ? '#bd6428' : honey, a * 0.64, '#723526', 1);
        }
      }
    });
  }
  for (let j = -2; j < 3; j++) blades(b, j * 18, 9 - Math.abs(j) * 3, f, 0.75 + 0.3 * Math.cos(j * 5));
}
function stool(b, x, y, s, t, intense = false) {
  const { at, g, grad, p, l, dot, halo } = b;
  at(x, y, s, t, () => {
    p('M-22 3Q-3 -16 -8 -63L9 -63Q19 -33 9 -16L24 1L7 -2L-4 7L-11 0Z', grad(-62, 4, '#102338', '#4a9690', '#244c58'), ink, 3);
    p('M-19 1Q-3 -18 -7 -46L-2 -46L-2 -17L-6 -6', intense ? '#86eece' : '#ebbc73');
    p('M-21 -28Q-6 -41 -10 -50L11 -49L23 -30L13 -31L11 -23L1 -29L-11 -25L-12 -32Z', '#67baa2', ink, 2);
    dot(0, -61, 48, 13, '#133444', 0, ink, 3);
    for (let j = -4; j < 5; j++) dot(j * 9.8, -56, 2.1, 7 - Math.abs(j) * 0.8, intense ? '#84ffdd' : '#f6ca72', j * -0.25);
    const shade = intense ? ['#80ffc6', '#28bc9a', '#155678'] : ['#ffd24b', '#e96730', '#9e2f48'];
    p(
      'M-53 -58Q-44 -65 -33 -85Q-21 -104 2 -103C28 -104 35 -87 54 -59Q40 -56 13 -60Q-18 -65 -53 -58Z',
      grad(-100, -55, ...shade),
      ink,
      3,
    );
    l('M-49 -59Q-15 -67 12 -61Q35 -56 49 -59', intense ? '#9affde' : honey, 3);
    for (const [x, y, r] of [
      [-18, -90, 8],
      [-8, -77, 4],
      [21, -82, 6],
      [32, -72, 3],
      [-29, -74, 5],
    ])
      dot(x, y, r, r * 0.66, ivory, -0.2);
    l('M-28 -91Q-20 -102 -2 -101', '#fffdcaa1', 3);
    if (intense) halo(-12, -69, 61, '#60ffea');
  });
}
function oldwood(b, f, snow = false) {
  const { at, p, l, dot, grad } = b;
  at(0, -11, 1, -0.2, () => {
    p(
      'M-67 0L-72 -30L-25 -31L-34 -55L-21 -47L-18 -57L-5 -29L53 -36Q76 -19 62 6L-45 11Z',
      grad(-50, 8, '#b47848', '#814934', '#3e2830'),
      ink,
      3,
    );
    l('M-63 -21L-17 -23L-6 -17L32 -23M-46 2L-6 -6L16 -3L41 -9', '#412330', 3);
    l('M-64 -26L-22 -27M-19 -43L-8 -23M-1 -25L20 -27', '#db9760', 2);
    dot(55, -14, 18, 22, '#9b553c', -0.15, ink, 3);
    dot(55, -14, 13, 18, '#ebae64', -0.15);
    dot(55, -14, 9, 12, '#bd774d', -0.15);
    dot(55, -14, 5, 9, '#f1b662', -0.15);
    l('M54 -15L62 -9L64 -3', '#643335', 2);
    p(
      'M-77 -28Q-63 -42 -47 -36Q-40 -45 -26 -38L-13 -36Q-8 -32 6 -34Q26 -45 44 -34L32 -29L27 -16L20 -25L11 -17L5 -24L-3 -21L-12 -26L-24 -22L-32 -12L-36 -21L-49 -18L-61 -26Z',
      f[2],
      f[0],
      2,
    );
    p('M-72 -30L-57 -36L-48 -33L-34 -38L-13 -33L-34 -31L-44 -27M5 -31L24 -38L35 -35L21 -31L9 -28', f[3]);
  });
  if (!snow) {
    stool(b, -50, -5, 0.39, -0.2);
    stool(b, -35, -3, 0.25, 0.14);
  }
  blades(b, -21, 7, f, 0.52);
  blades(b, 32, 2, f, 0.46);
}
function wheel(b, rust) {
  const { at, l, p, dot } = b;
  at(-8, -30, 1, 0.22, () => {
    for (let i = 0; i < 8; i++)
      at(0, 0, 1, (i * Math.PI) / 4, () => {
        if (i === 2) return;
        l('M0 0L0 -38', ink, 8);
        l('M0 0L0 -38', '#975330', 5);
        l('M-1 0L-1 -38', '#d69d60', 2);
      });
    for (const [c, w] of [
      [ink, 15],
      ['#885339', 10],
      ['#d39f60', 2],
    ])
      l('M27 -28A38 38 0 1 0 26 29', c, w);
    dot(0, 0, 12, 12, '#a17348', 0, ink, 3);
    dot(-2, -2, 6, 6, '#525265', 0, ink);
    for (const i of [0, 2, 3, 4, 5, 6]) dot(38 * Math.sin(i * 0.79), 38 * Math.cos(i * 0.79), 2.1, 2.1, honey);
  });
  blades(b, -35, 0, rust, 0.94);
  blades(b, 35, 1, rust, 0.64);
  blades(b, 12, 7, rust, 0.48);
}
function hanging(b, ghost) {
  const { p, l, dot, at, halo } = b;
  const color = ghost ? '#c885ff' : '#ff8a36',
    wood = ghost ? '#47365c' : '#714132';
  p('M-33 4L-21 -28L-23 -105L-29 -139L-12 -129L-6 -145L-2 -87L31 -117L35 -103L-3 -64L2 -6L14 2L-13 -3Z', wood, ink, 4);
  p('M-29 1L-18 -26L-20 -97L-24 -128L-16 -119L-10 -56L-13 -17', ghost ? '#816795' : '#b37746');
  p('M-46 -113L49 -130L55 -112L-38 -95Z', wood, ink);
  l('M-40 -110L49 -126', '#c48d65', 2.8);
  for (let j = 0; j < 4; j++) l('M' + (-26 + 5 * j) + ' -120l9 21', '#c19a6b', 3);
  l('M38 -109L38 -90', ink, 3);
  at(38, -71, 1, 0, () => {
    p('M-17 -14L0 -27L17 -14L12 -13L9 12L13 19L0 27L-13 19L-9 12L-12 -13Z', '#393048', ink, 3);
    p('M-8 -12H8L6 12H-6Z', color);
    l('M-2 -9L-1 7', ivory, 4);
    l('M-10 15L8 15M-11 -15L9 -15', '#ce9051', 3);
    halo(0, 0, 41, color);
  });
  blades(b, -21, 4, ghost ? violet : coal, 0.8);
  blades(b, 3, 2, ghost ? violet : coal, 0.48);
}
function antlers(b, f) {
  const { p, l, g, dot, at } = b;
  at(0, -4, 1, -0.12, () => {
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      p(
        'M13 -44Q30 -45 46 -63L40 -86L51 -70Q59 -76 63 -107L68 -87L84 -105Q78 -80 68 -76L88 -78L65 -69Q54 -51 40 -44L62 -44L43 -39L21 -31Z',
        '#c79565',
        ink,
        3,
      );
      p('M24 -42Q57 -61 63 -87L62 -72Q56 -53 34 -41Z', '#ffe9bd');
      g.restore();
    }
    p('M-26 -41L-20 -56L-14 -51L-3 -56L12 -54L20 -58L27 -40L21 -23L14 -20L10 -3L2 3L-10 -1L-15 -23L-21 -25Z', '#bd9f86', ink, 3);
    p('M-24 -40L-20 -52L-11 -49L0 -53L11 -52L2 -34L4 -17L-6 -4L-12 -24L-19 -29Z', '#ffebbd');
    for (const s of [-1, 1]) dot(15 * s, -33, 6, 9, ink, -s * 0.41);
    p('M-6 -6L0 -22L6 -6L2 -4L1 -10L-2 -4Z', ink);
    l('M5 -40L-2 -43L4 -49L1 -54', '#987253');
  });
  blades(b, -39, 0, f, 0.65);
  blades(b, 28, 1, f, 0.47);
}
function shards(b, f, large) {
  const { at, p, l, g, halo } = b;
  const list = large
    ? [
        [0, 0, 1.3, 0.17],
        [-19, -2, 0.83, -0.6],
        [28, 6, 0.69, 0.73],
        [3, 10, 0.52, -0.36],
      ]
    : [
        [-39, 2, 0.25, -0.8],
        [-19, 4, 0.66, -0.23],
        [4, 3, 0.36, 0.16],
        [27, 8, 0.5, 0.5],
      ];
  for (const [x, y, s, t] of list) {
    at(x, y, s, t, () => {
      p('M-15 0L-23 -83L0 -122L25 -85L17 -3L0 4Z', f[0], ink, 3);
      p('M-13 -4L-20 -83L-4 -76L-1 -8', f[2]);
      p('M0 -10L-4 -76L22 -84L11 -15', f[1]);
      p('M-20 -83L0 -117L-4 -76', f[3]);
      p('M-4 -76L0 -117L22 -84', f[2]);
      l('M-15 -74L-12 -35M-20 -83L-4 -76L11 -80', f[3], 2);
      l('M1 -38L9 -44L17 -60', f[2], 2);
    });
  }
  halo(0, -12, 56, f[2]);
}
function marker(b, f, large) {
  const { at, p, l, g, halo, dot, grad } = b;
  at(0, 0, large ? 1.05 : 0.83, large ? 0.04 : -0.24, () => {
    p(
      'M-30 0L-23 -33L-29 -49L-22 -106L-8 -122L11 -116L25 -99L29 -73L20 -63L28 -53L31 3Z',
      grad(-126, 0, f[2], f[1], f[0]),
      ink,
      4,
    );
    p('M-30 -1L-23 -36L-28 -49L-22 -106L-5 -110L-11 -76L-8 -34L-17 -6', f[2]);
    p('M-22 -106L-8 -122L9 -115L16 -106L-3 -104', f[3]);
    p('M19 -105L26 -74L13 -61L24 -50L26 1L15 -4L10 -37L14 -42L5 -52L12 -80', f[0]);
    p('M-20 -48L-11 -56L-13 -46L-7 -43L-19 -38Z', f[0]);
    l('M2 -96L-7 -79L4 -66L13 -80L2 -96M3 -76L2 -42L-3 -48', ink, 6);
    l('M2 -96L-7 -79L4 -66L13 -80L2 -96M3 -76L2 -42L-3 -48', f[3], 2.3);
    halo(2, -80, 34, f[2]);
  });
  for (let j = -1; j < 2; j++)
    at(j * 29, 3 - j * j * 6, j ? 0.63 : 0.74, 0, () => {
      p('M-32 0L-17 -20L10 -21L29 -11L25 2L-3 8Z', f[1], ink, 3);
      p('M-32 0L-17 -20L10 -21L14 -16L-11 -9', f[2]);
      p('M-16 -20L8 -21L-12 -16L-21 -14', f[3]);
    });
  blades(b, -27, 6, f, 0.49);
  blades(b, 42, 3, f, 0.41);
}
function helix(b) {
  const { p, at, g, l, dot, halo } = b;
  for (let i = 0; i < 3; i++)
    at((i - 1) * 21, 0, i === 1 ? 1 : 0.63, (i - 1) * 0.55, () => {
      for (const [c, w] of [
        ['#102238', 16],
        ['#185269', 12],
        ['#51b7a2', 6],
        ['#b9ffd6', 1.8],
      ])
        l('M0 0Q7 -23 -14 -65C-53 -147 57 -158 45 -103C35 -66 -6 -95 16 -108', c, w);
      for (let j = 0; j < 5; j++)
        at(-9 + j * 2, -58 + j * 9, 0.8 + j * 0.1, j % 2 ? 1.25 : -1.32, () => blades(b, 0, 0, mist, 0.46));
      dot(17, -106, 6, 7, '#c8ffbc');
      halo(16, -108, 38, '#88ffa5');
    });
}
function parasol(b) {
  const { p, l, g, at, dot, grad, halo } = b;
  p(
    'M-30 4Q0 -19 -3 -53L-14 -111L1 -122L17 -81Q6 -16 28 0L8 -3L1 5L-6 0Z',
    grad(-121, 4, '#401f50', '#9a5e88', '#2a3c57'),
    ink,
    3,
  );
  l('M-13 -10Q9 -39 -2 -79', '#ca82a7', 4);
  dot(-4, -104, 63, 17, '#37274e', -0.08, ink, 3);
  for (let i = -4; i <= 4; i++) {
    const x = i * 13 - 3,
      h = 18 + 13 * Math.cos(i * 3);
    l('M' + x + ' -105l-1 ' + h, '#bf91da', 2);
    dot(x - 1, h - 105, 2, 4, '#edc9fe');
  }
  p(
    'M-77 -91C-51 -114 -53 -147 -26 -155Q13 -171 39 -135L62 -111Q26 -113 -8 -103Q-56 -93 -77 -91Z',
    grad(-157, -85, '#eb95ea', '#854498', '#334a70'),
    ink,
    4,
  );
  for (let i = -2; i <= 2; i++)
    at(i * 19 - 11, -138 + i * i * 3, 0.84, 0, () => {
      p('M-5 0L0 -9L6 0L-1 12Z', '#ffbcfa');
      dot(-2, 0, 2, 3, ivory);
    });
  l('M-69 -96Q-32 -99 -1 -107Q34 -115 59 -111', '#ffc6f1', 3.5);
  halo(-12, -120, 72, '#ef7afa');
  stool(b, -26, 3, 0.51, -0.31, true);
  blades(b, 20, 2, mist, 0.69);
}
function camp(b, fiery) {
  const { at, p, l, g, dot, halo } = b;
  for (let i = 0; i < 8; i++)
    at(34 * Math.cos((i * Math.PI) / 4), 7 * Math.sin((i * Math.PI) / 4) - 7, 0.8 + 0.1 * Math.cos(i), 0, () => {
      p('M-17 2L-10 -9L1 -15L14 -9L17 3L0 7Z', '#4c3b4b', ink, 2);
      p('M-13 -4L0 -15L13 -9L5 -5', '#98847e');
    });
  for (let i = -1; i < 2; i++)
    at(0, -16, 1, 0.53 * i, () => {
      p('M-6 7L-7 -35L3 -44L8 -34L7 7Z', fiery ? '#762629' : '#37363f', ink);
      l('M-2 -9L-4 -29', fiery ? '#f67224' : '#757379', 3);
    });
  if (fiery) {
    p('M-18 -13Q-36 -25 -21 -50L-13 -35Q-19 -47 -9 -63Q2 -82 -7 -99Q18 -81 13 -46L24 -64Q35 -24 16 -12Z', '#c63c29', ink, 3);
    p('M-13 -17L-21 -31L-7 -24Q-13 -46 5 -71Q2 -41 11 -28L24 -41L14 -18L4 -11Z', '#ff9e30');
    p('M0 -12L-9 -22L-3 -22L1 -44Q5 -27 12 -22L7 -15Z', '#ffdf60');
    halo(1, -30, 65, '#ff7835');
  } else {
    blades(b, 26, 1, cold, 0.49);
    blades(b, -50, 1, cold, 0.56);
  }
}
function sword(b, bronze) {
  const { at, p, l, dot, g, halo } = b;
  at(-4, 0, 0.94, bronze ? 0.34 : -0.25, () => {
    p('M-6 -6L-10 -97L-17 -109L-5 -113L-5 -145L4 -145L5 -112L18 -109L11 -98L7 -7Z', '#748094', ink, 3);
    p('M-5 -10L-7 -99L0 -107L0 -41', '#ecf5de');
    p('M-37 -118L-22 -109L-2 -110L22 -109L34 -121L32 -102L12 -97L0 -86L-15 -100L-31 -102Z', '#925537', ink, 3);
    l('M-30 -112L-17 -106L5 -106L24 -108L32 -116', honey, 3);
    l('M0 -113L1 -144', '#51303b', 6);
    for (let i = 0; i < 4; i++) l('M-3 ' + (-115 - i * 8) + 'l7 -4', '#ac8f61', 2);
    dot(0, -145, 7, 9, '#cb923e', 0, ink, 3);
    p('M0 -112L9 -104L0 -93L-9 -103Z', bronze ? '#fc8362' : '#6ae2dd', ink, 2);
    halo(0, -104, 20, bronze ? '#ef8e44' : '#64f9cc');
  });
  campBase(b, bronze);
}
function campBase(b, bronze) {
  const { p, l, dot } = b;
  p('M-54 0L-38 -19L-21 -33L3 -30L18 -39L42 -25L53 -4L21 7L-3 3L-28 8Z', bronze ? '#924a3e' : '#374259', ink, 3);
  p('M-47 -4L-22 -31L0 -29L15 -36L36 -24L20 -18L-11 -17L-29 -21L-34 -7', bronze ? '#dc8959' : '#799197');
  l('M-25 -26L-3 -26L3 -12L10 -13L7 2', ink, 3);
  blades(b, -35, 6, bronze ? coal : mist, 0.52);
}
function urn(b, lost) {
  const { at, p, l, grad, dot, g, halo } = b;
  at(-1, 0, 1, lost ? -0.18 : 0.26, () => {
    for (const x of [-1, 1]) {
      g.save();
      g.scale(x, 1);
      l('M22 -81Q68 -104 32 -46', ink, 12);
      l('M22 -81Q68 -104 32 -46', '#ce8857', 6);
      g.restore();
    }
    p(
      'M-19 2L-22 -7L-18 -9Q-58 -63 -22 -75L-15 -81L-24 -96H24L17 -81L27 -73Q51 -55 19 -7L24 1Z',
      grad(-96, 6, '#753748', '#cd7852', '#774143', '#543041'),
      ink,
      3,
    );
    p('M-13 -16Q-53 -66 -15 -76L-8 -67Q-30 -55 -13 -16', '#ffce87');
    dot(0, -96, 26, 8, '#371c31', 0, '#d89455', 4);
    l('M-32 -65Q0 -56 32 -65M-30 -36Q-1 -29 30 -36M-17 -5L17 -5', '#fbba60', 4);
    for (let x = -22; x <= 22; x += 22)
      at(x, -47 - Math.abs(x) * 0.16, 1, 0, () => p('M-7 0L0 -10L7 0L0 10Z', '#392844', '#edb65f', 2));
    if (lost) {
      l('M-7 -96L0 -76L-7 -52L4 -29L-7 -22', ink, 4);
      l('M-7 -95L0 -76L-7 -52L4 -29L-7 -22', '#ffdd86', 2);
      halo(-4, -57, 48, '#ffaf44');
    }
  });
  blades(b, 19, 2, lost ? coal : green, 0.59);
  blades(b, -23, 2, green, 0.4);
}
function kiln(b) {
  const { p, l, dot, halo, grad } = b;
  p('M-51 3L-47 -37L-28 -50L-20 -100L-28 -107L-26 -125L23 -125L27 -110L19 -102L28 -55L46 -40L53 0L16 12Z', '#4a3340', ink, 4);
  p('M-49 0L-45 -36L-24 -46L-17 -99L-7 -96L-14 -41L-26 -26L-33 -2', '#9c5745');
  for (const y of [-109, -92, -70, -49]) l('M-22 ' + y + 'q20 6 45 0', '#261828', 4);
  p('M-24 0Q-23 -38 -1 -41Q22 -36 23 1Z', grad(-35, 0, '#8c1921', '#ef4c1f', '#ffe567'), ink, 5);
  for (let i = -1; i <= 1; i++) l('M' + 11 * i + ' -29v28', ink, 4);
  l('M-20 -18H19M-40 -34L-22 -41M24 -42L36 -36', ink, 4);
  dot(0, -123, 28, 7, '#190e18', 0, '#af5645', 4);
  halo(0, -12, 62, '#ff692f');
  halo(0, -111, 39, '#ff7140');
}
function dream(b, f) {
  const { at, p, l, dot, halo } = b;
  for (const side of [-1, 1])
    at(0, 0, 1, 0, () => {
      b.g.scale(side, 1);
      p('M-12 5Q-68 -19 -65 -58Q-83 -88 -50 -116Q-68 -81 -43 -60L-44 -88L-31 -61L-32 -40L-19 -58L-25 -29L-8 -12Z', f[1], ink, 3);
      p('M-13 -6Q-59 -30 -60 -85L-51 -57L-40 -48L-43 -35', f[2]);
      l('M-26 -23Q-65 -54 -59 -89', f[3], 2);
    });
  p('M0 -36L-19 -75L-13 -102L0 -135L17 -96L20 -77Z', f[1], ink, 4);
  p('M0 -42L-17 -74L-13 -100L0 -127L-3 -84', f[2]);
  p('M-13 -98L0 -127L-5 -89', f[3]);
  l('M-19 -77L-5 -86L16 -93', f[3], 2);
  halo(-3, -85, 42, f[2]);
  blades(b, 0, 5, f, 0.93);
}
function beacon(b) {
  const { p, l, dot, halo, at } = b;
  p('M-35 0L-21 -26L-23 -43L-36 -55L-30 -72L-4 -69L1 -97L9 -82L9 -69L32 -75L24 -54L14 -43L21 -22L41 0L10 7Z', '#513c3c', ink, 3);
  p('M-28 -4L-16 -32L-20 -51L-30 -63L-20 -64L-7 -53L-9 -10', '#bd794a');
  l('M-23 -28L14 -32M-22 -35L14 -39M-21 -43L16 -45', '#c2a278', 4);
  for (let i = 0; i < 6; i++)
    at(-26 + i * 10, -68, 1, 0.18 * Math.cos(i), () => {
      p('M-5 0L-7 -18L0 -26L6 -23L5 0', '#a16341', ink, 2);
      l('M-3 -4L-3 -17', '#edc282', 2);
    });
  p('M-27 -81Q-39 -105 -16 -111Q-10 -128 -17 -140Q16 -131 7 -102Q23 -112 23 -121Q34 -92 20 -81Z', '#ef6537', ink);
  p('M-17 -81L-17 -100L-10 -93L-7 -116L7 -91L12 -100L14 -81', '#ffdc62');
  halo(0, -101, 55, '#ff9b31');
}
const sets = {
  plains: [null, null, 'wheel', 'barley', 'roses', 'groveStone'],
  forest: [null, null, 'log', 'reeds', 'caps', 'tangle'],
  shadow: [null, null, 'watch', 'witch', 'eclipse', 'nightshade'],
  pale: [null, null, 'whiteStag', 'ice', 'rime', 'snow'],
  abyss: [null, 'thorn', 'bones', 'bloodstone', null, 'mourning'],
  glass: [null, null, 'urn', 'suncut', null, 'blade'],
  spore: ['caps', 'violet', 'tangle', 'lanterns', null, 'firefly'],
  cinder: [null, null, 'kiln', 'fire', null, 'furnace'],
  march: [null, null, null, null, null, 'sword'],
  isle: [null, null, null, null, 'reeds', 'urn'],
  claw: [null, null, null, null, 'barley', 'wheel'],
  cairn: [null, null, null, null, 'whiteStag', 'sword'],
  ashfall: [null, null, null, null, 'furnace', 'beacon'],
  glade: [null, null, null, null, 'roses', 'caps'],
};
export const wooded = (id) => id === 'forest' || id === 'plains' || id === 'pale' || id === 'shadow';
export function paintUnderstory(g, id, v) {
  const name = sets[id]?.[v];
  if (!name) return false;
  const b = brush(g);
  b.dot(2, 2, 54, 13, '#0c0e1c54');
  b.dot(-1, 1, 38, 8, '#09091958');
  switch (name) {
    case 'wheel':
      wheel(b, green);
      break;
    case 'barley':
      reedbed(b, green, false);
      break;
    case 'roses':
      bush(b, green, id === 'glade' ? '#fff4be' : '#f57174');
      break;
    case 'log':
      oldwood(b, mist);
      break;
    case 'reeds':
      reedbed(b, mist, true);
      break;
    case 'snow':
      oldwood(b, cold, true);
      break;
    case 'whiteStag':
      antlers(b, cold);
      break;
    case 'ice':
      shards(b, cold, true);
      break;
    case 'rime':
      marker(b, cold, false);
      break;
    case 'groveStone':
      marker(b, green, false);
      break;
    case 'watch':
      hanging(b, true);
      break;
    case 'witch':
      marker(b, violet, true);
      break;
    case 'eclipse':
      dream(b, violet);
      break;
    case 'nightshade':
      bush(b, violet, '#ea89f8');
      break;
    case 'mourning':
      dream(b, ['#381838', '#542749', '#b73863', '#ffa4b5']);
      break;
    case 'bones':
      antlers(b, coal);
      break;
    case 'thorn':
      bush(b, coal, '#ffc4dd');
      break;
    case 'bloodstone':
      shards(b, ['#462349', '#a32b57', '#e9577d', '#d3eeff'], false);
      break;
    case 'urn':
      urn(b, id === 'glass');
      break;
    case 'suncut':
      shards(b, ['#592c40', '#bb5866', '#ffbb51', '#fff4a1'], true);
      break;
    case 'blade':
      sword(b, true);
      break;
    case 'sword':
      sword(b, false);
      break;
    case 'kiln':
      kiln(b);
      break;
    case 'fire':
      camp(b, true);
      break;
    case 'beacon':
      beacon(b);
      break;
    case 'furnace':
      hanging(b, false);
      break;
    case 'violet':
      parasol(b);
      break;
    case 'tangle':
      helix(b);
      break;
    case 'firefly':
      bush(b, mist, '#9fefff');
      break;
    case 'lanterns':
      stool(b, -36, 2, 0.58, -0.53, true);
      stool(b, 12, -5, 1.68, 0.13, true);
      stool(b, 40, 8, 0.45, 0.51, true);
      break;
    case 'caps':
      stool(b, -27, 0, 0.83, -0.45);
      stool(b, 13, -2, 0.62, 0.1, true);
      stool(b, 30, 8, 0.42, 0.54);
      blades(b, -11, 7, mist, 0.66);
      break;
  }
  return true;
}
// Overlay shapes are drawn in the same transform as their cached sprite. No per-frame canvases or paths.
export function drift(g, id, v, t, phase) {
  const name = sets[id]?.[v];
  if (!name) return;
  const opacity = g.globalAlpha;
  const hot = name === 'kiln' || name === 'fire' || name === 'beacon';
  const motes =
    hot ||
    name === 'eclipse' ||
    name === 'mourning' ||
    name === 'watch' ||
    name === 'furnace' ||
    name === 'tangle' ||
    name === 'firefly' ||
    name === 'violet' ||
    name === 'lanterns';
  if (motes) {
    const top = name === 'kiln' ? -123 : name === 'beacon' ? -101 : name === 'fire' ? -37 : -52;
    g.fillStyle = hot || name === 'furnace' ? '#ffd169' : id === 'shadow' || id === 'abyss' ? '#f7aaff' : '#b6ffb9';
    for (let j = 0; j < 5; j++) {
      const u = (t * (hot ? 0.58 : 0.24) + phase + j * 0.39) % 1;
      let x = Math.sin(j * 7.9 + t * 2 + phase) * (hot ? 9 + u * 14 : 42),
        y = top - u * (hot ? 52 : 92);
      if (name === 'watch' || name === 'furnace') {
        x = x * 0.3 + 38;
        y = -60 - 42 * u;
      }
      g.globalAlpha = opacity * Math.sin(u * Math.PI) * 0.88;
      g.beginPath();
      g.ellipse(x, y, 1.3 + u * 0.9, hot ? 3 : 1.5, t + j, 0, 6.284);
      g.fill();
    }
  } else if (name === 'barley' || name === 'roses' || name === 'reeds') {
    const u = t + phase,
      x = Math.sin(u * 0.82) * 54,
      y = -66 + Math.sin(u * 2) * 13 - 16 * Math.cos(u * 1.22);
    const a = Math.sin(t * 13 + phase) * 0.87;
    for (const d of [-1, 1]) {
      g.beginPath();
      g.ellipse(x + d * 2.4, y, 2.9 + a, 4, d * (0.8 + a * 0.39), 0, 6.284);
      g.fillStyle = name === 'reeds' ? '#9beaff' : '#ffde6b';
      g.fill();
    }
  } else if (name === 'ice' || name === 'suncut' || name === 'bloodstone') {
    const u = (t * 0.48 + phase) % 1;
    if (u < 0.68) return;
    const z = Math.sin((u - 0.68) * 9.82);
    g.globalAlpha *= z;
    g.fillStyle = '#ffffdc';
    const x = name === 'bloodstone' ? -33 : 12,
      y = name === 'bloodstone' ? -53 : -119;
    g.fillRect(x - z * 7, y - 1, z * 14, 2);
    g.fillRect(x - 1, y - z * 10, 2, z * 20);
  }
}
