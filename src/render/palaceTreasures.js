// Objects of state. The tableware, collections and carved flower beds are painted once per residence.
import { arms, braid, sides, tau } from './palaceCraft.js';

function blossom(b, p, x, y, s) {
  const { g, ring, oval } = b;
  g.save();
  g.translate(x, y);
  g.scale(s, s * 0.78);
  ring(6, 7, (i) => oval(i % 2 ? '#dfc8f8' : p.white, 0, 0, 4, 6, '#8068b7'));
  oval('#ffd77c', 0, 0, 4, 4, '#da808c');
  g.restore();
}
function shrub(b, p, o) {
  const { g, oval, shade, shape, line, facet } = b;
  const w = o.w;
  if (o.variant === 1) g.scale(-0.89, 0.91);
  if (o.variant === 2) g.scale(0.78, 0.78);
  const pearl = shade(-w, -50, 2 * w, 12, p.crack, p.trim, p.glint, p.metal, p.crack);
  oval(p.crack, 0, 5, w * 0.72, 13, p.ink, 2);
  oval(p.glint, 0, 0, w * 0.68, 13);
  shape(pearl, 'M-25 -41Q-37 -24 -17 1Q-11 12 17 1Q37 -24 25 -41Z', p.ink, 2);
  facet(p.cloth, 0, -14, 9, 14, p.white, 1.5);
  facet(p.glint, 0, -14, 3, 9);
  oval(pearl, 0, -36, 32, 16, p.ink, 1.5);
  oval(p.fold, 0, -36, 27, 12, p.glint, 2);
  if (p.sun) {
    shape('#774135', 'M-11 -32L-3 -66L-21 -99L0 -76L12 -106L5 -68L10 -32Z', p.ink, 1.5);
    line(p.metal, 3, -5, -34, 2, -67, 5, -83);
    for (let i = 0; i < 16; i++) {
      const x = Math.sin(i * 2.4) * 35,
        y = -101 + Math.cos(i * 2.4) * 30;
      oval('#29422a', x, y, 21, 18, '#45301d');
    }
    for (let i = 0; i < 58; i++) {
      const dy = i * 0.97;
      const x = Math.sin(i * 5.71) * Math.sqrt(1 - (dy / 60) ** 2) * 43,
        y = -84 - dy + 9 * Math.sin(i * 1.35);
      oval(i % 2 ? '#53702d' : '#72872e', x, y, 14, 7, '#364424', 1.5, i);
      oval(i % 2 ? '#749137' : p.leaf, x - 1, y - 3, 10, 4, null, 1, i);
      if (i % 4 === 0) {
        oval('#ed7c0c', x, y + 7, 7, 7, '#79312b', 1.5);
        oval('#ffbd2b', x - 2, y + 5, 5, 4);
        oval('#fff19e', x - 3, y + 4, 2, 2);
      }
    }
  } else {
    for (let i = 0; i < 15; i++) {
      g.save();
      g.translate(0, -34);
      g.rotate((i - 7) * 0.21);
      g.scale(0.71, (i % 3 === 0 ? 0.79 : 0.96) - Math.abs(i - 7) * 0.046);
      shape(i % 2 ? '#298775' : '#19706c', 'M0 0Q-30 -29 0 -93Q30 -49 0 0Z', p.ink, 1.7);
      line('#76d5a2', 2, 0, -5, -3, -31, 1, -82);
      g.restore();
    }
    for (let i = 0; i < 6; i++) {
      const x = 41 * Math.sin(i * 2.37),
        y = -73 - 17 * Math.sin(i * 3.7);
      if (o.variant !== 2 || i % 2) blossom(b, p, x, y, o.variant === 2 ? 0.8 : 1.16);
    }
    if (o.variant === 2) blossom(b, p, 7, -80, 2.2);
    else blossom(b, p, -6, -109, 1.6);
  }
}
function waters(b, p, o) {
  if (o.kind === 'rill') b.g.scale(o.variant, 1);
  const { oval, bar, band, shade, rect, shape, poly, facet } = b;
  const w = o.w,
    d = o.d;
  const water = shade(0, -d, 0, 2 * d, p.ink, '#155687', '#118493', '#265fa0', p.dark);
  if (o.kind === 'rill') {
    bar(-w, -d, w * 2, d * 2, p.crack, p.trim, p.rock, p.crack, p.glint, p.rock);
    rect(water, 6 - w, -d, w * 2 - 12, d * 2);
    for (const s of sides) {
      for (let j = -4; j <= 4; j++) {
        const x = s * (w - 11),
          y = j * 43;
        poly(p.rock, [x + s * 7, y - 20, x + s * 8, y + 20, x - s * 9, y], p.trim, 1.8);
        facet(p.white, x, y, 3, 6);
      }
      band(-w, d * s - 5, w * 2, 10, p.glint, p.trim, p.rock, p.crack);
    }
  } else {
    for (let j = 0; j < 5; j++) {
      oval([p.ink, p.crack, p.metal, p.trim, p.glint][j], 0, 9 - j * 4, w + 3, d + 1, p.crack, 1.7);
    }
    oval(p.rock, 0, -7, w - 8, d - 9, p.crack, 2);
    oval(water, 0, -4, w - 14, d - 16, p.glint, 2);
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10;
      facet(p.trim, (w - 10) * Math.sin(a), -7 + (d - 10) * Math.cos(a), 5, 6, p.ink);
    }
  }
  for (let i = 0; i < 27; i++) {
    const x = Math.sin(9.1 * i) * w * 0.66,
      y = Math.cos(i * 3.85) * d * (w < 100 ? 0.93 : 0.57);
    oval(null, x, y, 6 + (i % 7), (6 + (i % 7)) * 0.4, p.trim + '58');
  }
  for (let j = -3; j <= 3; j++) {
    const x = w < 100 ? Math.cos(4 * j) * w * 0.4 : Math.cos(j * 1.9) * w * 0.74;
    const y = w < 100 ? j * 56 : Math.sin(j * 1.9) * d * 0.6;
    oval('#16706f', x, y, 19, 11, p.trim);
    oval('#3ba17b', x - 6, y + 1, 10, 7);
    if (j % 2) blossom(b, p, x, y - 5, 0.94);
  }
  if (w > 100) {
    for (let j = 0; j < 12; j++) {
      const x = Math.cos(j * 5.26) * (83 + (j % 3) * 12),
        y = Math.sin(j * 5.26) * (38 + (j % 5) * 5);
      poly(p.trim, [x - 11, y - 4, x + 12, y - 5, x + 6, y + 2, x - 5, y + 3], p.ink);
      poly(p.white, [x - 6, y - 3, x + 1, y - 13, x + 6, y - 4], p.rock);
    }
    oval(p.rock, 0, 0, 48, 32, p.ink, 2);
    for (const [y, w] of [
      [0, 38],
      [-12, 28],
      [-69, 45],
      [-77, 52],
    ]) {
      oval(p.trim, 0, y, w, w * 0.55, p.ink, 1.8);
      oval(p.rock, 0, y, w * 0.8, w * 0.44, p.glint);
    }
    bar(-16, -75, 32, 77, p.ink, p.glint, p.trim, p.rock, p.crack);
    shape(shade(-52, -80, 104, 0, p.rock, p.trim, p.white, p.rock, p.crack), 'M-51 -81Q0 6 51 -81Z', p.crack, 2);
    oval('#238fa3', 0, -81, 51, 24, p.trim, 4);
    oval(p.light, 0, -81, 43, 19, p.white, 1.4);
    blossom(b, p, 0, -99, 3.6);
  }
}

function partition(b, p, w) {
  const { g, bar, band, rect, oval, shape, facet, star } = b;
  const dx = (w - 12) / 2;
  for (let i = 0; i < 4; i++) {
    const x = (i - 2) * dx;
    g.save();
    g.translate(x + dx * 0.5, -5);
    g.transform(1, i % 2 ? 0.21 : -0.21, 0, 1, 0, 0);
    band(-dx * 0.5, -125, dx, 134, p.fold, p.cloth, p.dark, p.shadow);
    rect(p.ink, -dx * 0.4, -24, dx * 0.8, 26);
    braid(b, p, -dx * 0.43, -11, dx * 0.86, 22);
    for (const s of sides) bar(s * (dx * 0.5 - 4) - 8, -131, 16, 152, p.crack, p.trim, p.ecru, p.rock, p.crack);
    shape(p.fold, 'M-33 -33V-79Q-32 -100 0 -112Q33 -97 33 -79V-33Z', p.trim, 2);
    shape(p.ink, 'M-26 -40V-77Q-25 -93 0 -104Q25 -93 26 -77V-40Z', p.metal, 1);
    star(p.dark, 0, -69, 24, p.sun ? 12 : 8, 0.74, p.metal, 2);
    if (i === 1 || i === 2) arms(b, p, 0, -69, 0.39);
    else facet(p.trim, 0, -69, 9, 19, p.glint);
    band(-dx * 0.5 - 5, -137, dx + 10, 19, p.ecru, p.trim, p.rock, p.crack, p.trim, p.ink);
    oval(p.trim, -dx * 0.5, -144, 7, 10, p.crack, 2);
    g.restore();
  }
}
function cabinet(b, p, w) {
  const { bar, band, rect, poly, facet } = b;
  const cover = p.sun
    ? ['#4c4138', '#832932', '#755142', '#ad4e28', '#253349']
    : ['#384762', '#705a86', '#18666d', '#53657c', '#2d364c'];
  band(-w, -154, 2 * w, 180, p.crack, p.ink, p.shadow);
  for (let i = 0; i < 3; i++) {
    const y = -93 + i * 47;
    bar(10 - w, y - 41, 2 * w - 20, 41, p.shadow, p.dark, p.shadow);
    for (let j = 0; j < 2; j++) {
      const step = (w - 15) / 11;
      for (let k = 0; k < 11; k++) {
        const x = (j - 1) * w + k * step + 7;
        const n = k * 3 + j * 5 + 7 * i;
        if (k > 7 && i === j) {
          if (k === 8)
            for (let q = 0; q < 4; q++) {
              rect(p.tile, x - 1, y - 6 - q * 6, step * 3, 6);
              rect(p.crack, x - 2, y - 7 - q * 6, step * 3 + 2, 2);
            }
          continue;
        }
        const h = Math.sin(n * 3.81) * 6 + 31;
        rect(cover[n % 5], x, y - h, step - 1, h);
        rect(p.trim, x + 1, y - h + 2, step - 3, 2);
        rect(p.metal, x + 1, y - 6, step - 3, 1);
        if (k % 3) facet(p.glint, x + step * 0.43, y - h * 0.58, 2, 4);
      }
    }
    band(-w, y, w * 2, 9, p.rock, p.metal, p.crack, p.ink);
  }
  for (const x of [9 - w, 0, w - 9]) {
    bar(x - 9, -151, 18, 174, p.ink, p.rock, p.ecru, p.rock, p.crack, p.shadow);
    facet(p.trim, x, -75, 7, 44, p.crack);
  }
  band(-w - 3, 8, w * 2 + 6, 21, p.trim, p.crack, p.metal, p.crack, p.ink);
  band(-w - 5, -172, w * 2 + 10, 24, p.glint, p.rock, p.crack, p.trim, p.crack, p.shadow);
  poly(p.rock, [-w - 5, -172, 6 - w, -184, w - 6, -184, w + 5, -172], p.ink, 1.6);
  facet(p.crack, 0, -158, 46, 25, p.trim, 2);
  arms(b, p, 0, -157, 0.48);
}
function chair(b, p, w, box) {
  const { bar, band, rect, oval, line, facet } = b;
  for (const s of sides) bar((w - 14) * s - 9, -18, 18, 40, p.crack, p.trim, p.metal, p.crack);
  band(-w, -67, w * 2, 79, p.metal, box ? p.crack : p.cloth, p.fold, p.metal, p.ink);
  rect(p.trim, -w, -64, w * 2, 2);
  for (let i = -3; i <= 3; i++) facet(p.trim, (i * w) / 4, -42, 3, 5);
  if (box) {
    for (const s of [0, ...sides]) bar(s * (w - 11) - 6, -67, 12, 77, p.crack, p.white, p.trim, p.metal, p.crack);
    line(p.ink, 5, -w, -30, w, -30);
    facet(p.metal, 0, -25, 14, 16, p.glint);
    oval(p.ink, 0, -26, 4, 5);
  } else {
    band(-w, -29, w * 2, 40, p.ink, p.cloth, p.light, p.cloth, p.fold, p.trim, p.ink);
    for (const s of sides) {
      bar((w - 8) * s - 10, -37, 20, 47, p.crack, p.trim, p.glint, p.rock, p.crack);
      oval(p.cloth, (w - 8) * s, -36, 12, 13, p.trim, 2.4);
    }
  }
}
function knight(b, p) {
  const { shape, mirror, bar, oval, poly, line, facet, shade } = b;
  const steel = shade(-20, -85, 42, 23, p.ink, '#d0d0c7', '#617787', '#b9b7ab', p.ink);
  bar(-26, -7, 52, 20, p.ink, p.rock, p.ecru, p.rock, p.ink);
  oval(p.rock, 0, -7, 26, 11, p.trim, 1.4);
  mirror(() => {
    poly(steel, [1, -8, 3, -53, 14, -56, 12, -20, 19, -12], p.ink, 2);
    facet(steel, 9, -32, 8, 13, p.trim);
    poly(p.fold, [0, -69, 14, -78, 23, -33, 0, -40], p.ink, 1.5);
    oval(steel, 17, -73, 13, 12, p.trim, 1.6);
    bar(13, -62, 12, 29, p.shadow, p.rock, p.glint, p.ink);
  });
  shape(steel, 'M-16 -80H16Q23 -55 0 -48Q-23 -55 -16 -80Z', p.ink, 1.7);
  shape(steel, 'M0 -108Q20 -104 10 -75H-10Q-20 -104 0 -108Z', p.ink, 1.8);
  line(p.ink, 5, -10, -93, 0, -90, 10, -93);
  facet(p.trim, 0, -99, 4, 18);
  arms(b, p, 0, -66, 0.24);
  poly(steel, [-20, -54, -11, -33, 0, -8, 9, -33, 20, -54], p.ink, 1.8);
  line(p.trim, 4, -17, -57, 17, -57);
  line(p.ink, 4, 0, -70, 0, -58);
}

function instrument(b, p) {
  const { shape, shade, line, oval, facet, star } = b;
  const gold = shade(-65, -159, 107, 44, p.metal, p.white, p.trim, p.metal, p.glint, p.metal);
  oval(p.ink, 0, 8, 67, 23, p.trim, 2);
  oval(p.rock, 0, 2, 62, 21, p.glint, 3);
  for (let i = -8; i <= 8; i++) {
    const x = i * 5,
      y = -112 - 11 * Math.cos(i * 0.42) - i * 2;
    line(i === 0 ? p.light : p.trim, 2, x, y, x, -14 - x * 0.75 - 21);
    oval(p.white, x, y, 2.5, 3);
  }
  shape(
    gold,
    'M-55 -149C-66 -146 -55 -94 -54 -24Q-66 -4 -50 4L-31 2Q-20 -14 -37 -21L-37 -108Q-13 -99 12 -125Q34 -153 43 -117L60 -118C65 -174 20 -173 -17 -132Q-42 -111 -55 -149Z',
    p.ink,
    3,
  );
  shape(gold, 'M-44 5Q35 -30 42 -123L57 -130Q55 -40 -10 10Z', p.ink, 2);
  line(p.glint, 2, -47, -28, -48, -111, -54, -137);
  facet(p.fold, -46, -66, 7, 30, p.trim, 2);
  facet(p.light, -46, -66, 3, 14);
  star(p.glint, 49, -143, 13, 6, 0.51, p.metal);
  oval(p.metal, 47, -126, 16, 17, p.glint, 2);
  oval(p.glint, 47, -126, 7, 8, p.crack);
}

function banquet(b, p, variant) {
  const { shade, oval, line } = b;
  for (const x of [-173, -132, -91, -50, 47, 88, 129, 170]) {
    for (const s of sides) {
      const v = 24 * s;
      oval(p.white, x, v, 14, 9, p.metal, 1.8);
      oval(null, x, v, 10, 6, p.trim);
      line(p.metal, 2, x + 18, v + 6, x + 18, v - 6);
      oval(p.metal, x + 18, v - 5, 2.4, 3);
      if (s === 1 && x < 0 && !variant) continue;
      oval(p.trim, x - 13, v - 15, 5, 3, p.ink);
      line(p.metal, 3, x - 13, v - 28, x - 13, v - 16);
      oval(p.trim, x - 13, v - 26, 6, 6, p.ink);
      oval(p.dark, x - 13, v - 28, 5, 2.5, p.glint);
    }
  }
  for (const s of sides) {
    const x = s * 126;
    oval(p.ink, x, 0, 36, 13, p.trim, 2);
    for (let j = 0; j < 13; j++) {
      const u = x + Math.sin(j * 3.45) * 23,
        v = -20 + j * 1.7;
      oval(['#a23a2d', '#b18b2d', '#8baa47', '#613259'][j % 4], u, v, 7, 7, p.ink, 1);
      oval('#ffe7c6', u - 2, v - 2, 2, 2);
    }
  }
  oval(p.glint, 0, 0, 63, 21, p.metal, 2.5);
  oval(p.white, 0, -3, 54, 17, p.rock, 1.5);
  for (let j = -3; j < 4; j++) oval('#698436', j * 13, 2, 12, 8, '#404922', 1, j * 1.5);
  if (variant) {
    oval(shade(0, -35, 0, 38, '#f9b94a', '#bd5721', '#6f3027'), -4, -15, 38, 21, p.ink, 2);
    for (const s of sides) {
      line(p.white, 6, s * 30, -15, s * 43, -32);
      oval(p.white, s * 43, -32, 5, 5, p.metal);
      oval('#e27c26', s * 22, -10, 16, 11, '#903817', 1.3, -s * 0.6);
    }
    line(p.glint, 2, -19, -30, -7, -33, 5, -33);
  } else {
    for (let j = -2; j <= 2; j++) {
      const x = j * 16;
      oval('#cf7633', x, -7, 11, 19, p.crack, 1, 0.32);
      line(p.glint, 2, x - 4, -11, x + 4, -16);
    }
  }
}
function desk(b, p, o) {
  const { g, bar, band, rect, poly, oval, line, facet, shape, star } = b;
  const { w, d } = o;
  for (const s of sides) {
    bar(s * (w - 18) - 12, -d, 24, d * 2, p.crack, p.trim, p.glint, p.rock, p.crack);
    facet(p.crack, s * (w - 18), d - 4, 15, 8, p.trim);
  }
  band(-w, -d - 55, w * 2, 2 * d + 31, p.rock, p.metal, p.crack, p.ink);
  band(-w - 4, d - 59, w * 2 + 8, 36, p.glint, p.rock, p.metal, p.crack, p.trim, p.ink);
  braid(b, p, -w, d - 42, w * 2, 22);
  g.translate(0, -57);
  band(-w - 4, -d, w * 2 + 8, d * 2, p.shadow, p.crack, p.rock, p.crack, p.metal);
  if (o.kind === 'feast') {
    band(-w - 6, -d, w * 2 + 12, d * 2 + 16, p.ecru, p.white, p.ecru, p.rock, p.trim);
    rect(p.cloth, -w - 6, -13, w * 2 + 12, 26);
    braid(b, p, -w, 4, w * 2, 12);
    banquet(b, p, o.variant);
  } else if (o.kind === 'chart') {
    rect(p.ecru, -w + 14, 9 - d, w * 2 - 28, d * 2 - 18);
    rect('#79a6ab', -w + 23, 14 - d, w * 2 - 46, d * 2 - 28);
    poly(
      '#b7b370',
      [
        -126, 39, -112, 19, -123, 6, -109, -25, -62, -47, -35, -27, -10, -38, 19, -22, 49, -48, 83, -49, 112, -30, 80, -10, 114,
        22, 63, 37, 40, 44, 27, 32, 6, 48, -22, 40, -56, 26, -73, 40,
      ],
      p.crack,
      1.7,
    );
    line('#69adbc', 6, -28, -37, -18, -20, -38, 1, -16, 21, 2, 44);
    line(p.cloth, 2, -87, 25, -61, -16, -34, -11, -13, 15, 11, -2, 64, -11, 82, 9);
    star(p.crack, 103, 31, 8, 8, 0.31);
    for (const x of [-124, 124]) bar(x - 9, -58, 18, 116, p.crack, p.trim, p.white, p.ecru, p.crack);
    for (let j = 0; j < 11; j++) {
      const x = j * 18 - 87,
        y = Math.sin(j * 1.9) * 23;
      oval(p.metal, x, y, 8, 5, p.ink);
      facet(j % 3 ? p.trim : p.cloth, x, y - 8, 6, 13, p.crack);
      line(p.glint, 2, x, y - 5, x - 3, y - 16);
    }
  } else if (o.kind === 'mail') {
    for (let j = 0; j < 13; j++) {
      const x = 87 * Math.sin(j * 2.19),
        y = Math.cos(j * 0.93) * 27;
      g.save();
      g.translate(x, y);
      g.rotate(Math.sin(j) * 0.39);
      rect('#9a7e69', -25, -12, 50, 28);
      rect('#f8ecc8', -24, -11, 48, 23);
      line(p.metal, 1, -23, -10, 0, 2, 23, -10);
      oval('#b44766', 0, 1, 4, 4);
      g.restore();
    }
    oval(p.ink, 103, 23, 14, 11, p.trim, 2);
    shape(p.white, 'M106 13Q133 -66 155 -43C151 -26 130 -15 106 13Z', p.rock, 1.7);
    line(p.white, 2, 103, 27, 120, -11, 149, -41);
  } else {
    bar(-76, -104, 152, 104, p.metal, p.wax + 'a6', p.white + '52', p.glint + '8f', p.metal);
    oval(p.crack, 0, 0, 76, 27, p.trim, 3);
    for (let j = -6; j <= 6; j++) {
      const x = j * 9,
        y = -73 + 14 * Math.cos(j * 4);
      line('#402633', 3, 0, 7, x, y);
      oval('#371d21', x, y, 6, 17, p.trim, 1, j * 0.093);
      for (let i = -2; i <= 2; i++) line(p.metal, 1.3, x - 4, y + i * 5, x, y + i * 5 + 4, x + 4, y + i * 5);
    }
    rect(p.trim, -16, -23, 32, 12);
    facet(p.cloth, 0, -17, 7, 11, p.glint);
    oval(p.metal, 0, -104, 80, 23, p.crack, 2);
    oval(p.trim, 0, -108, 73, 20, p.glint, 2);
    arms(b, p, 0, -119, 0.53);
  }
}
function astrolabe(b, p) {
  const { bar, oval, facet, star, shade } = b;
  for (let i = 0; i < 4; i++) oval(i % 2 ? p.trim : p.crack, 0, 19 - i * 9, 96 - i * 7, 48 - i * 4, p.ink, 2);
  oval(p.cloth, 0, -14, 68, 33, p.ink, 2);
  star(p.trim, 0, -14, 34, 8, 0.65);
  bar(-12, -66, 24, 53, p.crack, p.trim, p.white, p.metal, p.crack);
  oval(null, 0, -103, 95, 98, p.ink, 12);
  oval(null, 0, -103, 95, 98, p.trim, 8);
  oval(null, 0, -103, 95, 98, p.rock, 3);
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16;
    facet(p.wax, 95 * Math.sin(a), -103 + 98 * Math.cos(a), 6, 11, p.ink, 1.5);
  }
  oval(null, 0, -103, 108, 53, p.ink, 7, 0.38);
  oval(null, 0, -103, 108, 53, p.trim, 3, 0.38);
  oval(shade(-24, -155, 54, 76, '#d6e6fa', '#e3c48c', '#a97148', '#513550'), 0, -103, 33, 34, p.ink, 2);
  oval('#fffccc', -9, -118, 7, 5);
}
// How far each reaches above its foot (see RISE in palaceLife.js); the others stay below 165.
const RISE = {
  orange: 173,
  lotus: 117,
  shelf: 195,
  armour: 113,
  chest: 80,
  settee: 74,
  pew: 74,
  fountain: 145,
  chart: 110,
  feast: 110,
  mail: 110,
};
export const treasureRise = (kind) => RISE[kind] ?? 165;
export function treasure(b, p, o) {
  switch (o.kind) {
    case 'orange':
    case 'lotus':
      return shrub(b, p, o);
    case 'rill':
    case 'fountain':
      return waters(b, p, o);
    case 'screen':
      return partition(b, p, o.w);
    case 'shelf':
      return cabinet(b, p, o.w);
    case 'settee':
    case 'pew':
    case 'chest':
      return chair(b, p, o.w, o.kind === 'chest');
    case 'harp':
      return instrument(b, p);
    case 'armour':
      return knight(b, p);
    case 'orrery':
      return astrolabe(b, p);
    default:
      return desk(b, p, o);
  }
}
export function waterworks(b, p, o, t) {
  const { g, line, oval, star, light, mirror, shape } = b;
  if (o.kind === 'orrery') {
    oval(null, 0, -103, 84, 42, p.wax, 2, -0.69);
    for (let i = 0; i < 3; i++) {
      const a = t * 0.59 + (i * tau) / 3,
        x = 84 * Math.cos(a),
        y = 42 * Math.sin(a),
        r = 12 - i * 2;
      g.save();
      g.translate(0, -103);
      g.rotate(-0.69);
      light(x, y, 35, p.light + 'a9');
      oval(p.glass, x, y, r, r, p.ink, 2);
      oval(p.white, x - r * 0.34, y - r * 0.37, r * 0.54, r * 0.54);
      g.restore();
    }
  } else if (o.kind === 'rill') {
    for (let j = 0; j < 24; j++) {
      const y = ((j * 57 + t * 22) % 350) - 175,
        x = Math.sin(j * 7.3 + t * 0.85) * 29;
      const r = 1 + Math.sin(t * 2.2 + j * 8);
      star(p.white, x, y, r * 2, 4, 0.17);
      line(p.wax + '9a', 1.3, x - r * 6, y, x + r * 6, y);
    }
  } else if (o.kind === 'fountain') {
    mirror(() => {
      shape(null, 'M0 -107Q66 -186 73 -4', p.glass + '9a', 8);
      shape(null, 'M0 -107Q66 -186 73 -4', p.wax, 2);
      for (let i = 0; i < 10; i++) {
        const u = (t * 0.67 + i * 0.1) % 1;
        oval(p.white, 132 * u - 59 * u * u, -107 - 158 * u + 261 * u * u, 2, 3.8);
        if (i < 4) oval(null, 73, -4, (i + 1) * 5 + 3 * Math.cos(t * 4 + i), (i + 1) * 2, p.wax + 'ac');
      }
    });
  }
}
