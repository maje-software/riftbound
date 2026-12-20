// Tessellated marble floors, full-width stair runs and the inhabited architecture beyond each wall.
import { arms, braid, sides } from './palaceCraft.js';

function pavement(b, p, x, y, w, h) {
  const { g, rect, shade, poly, line, facet } = b;
  const palette = p.sun
    ? ['#d6976e', '#d8a47e', '#dfab83', '#f7d3a6', '#ffddb3', '#f8cb99']
    : ['#6b91aa', '#739eb2', '#6e96aa', '#aed9cf', '#a0caca', '#abd6d4'];
  rect(p.ink, x, y, w, h);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const sx = p.sun ? 72 : 84,
    sy = p.sun ? 50 : 60;
  const varnish = shade(-31, -28, 36, 40, '#fff9e99a', '#fafdf119', '#fffbdd11', '#301a4736');
  for (let j = Math.floor(y / sy) - 1; j <= (y + h) / sy + 1; j++)
    for (let i = Math.floor(x / sx) - 1; i <= (x + w) / sx + 1; i++) {
      const a = i * sx,
        c = j * sy;

      g.save();
      g.translate(a, c);
      const k = Math.floor(Math.abs(Math.sin(i * 182 + j * 379) * 3275));
      if (p.sun) {
        rect(palette[((i + j) & 1 ? 3 : 0) + (k % 3)], -35.6, -24.5, 71.2, 49);
        rect(varnish, -35.2, -24, 70.4, 48);
        if (k % 5 === 0) line('#fffbd545', 1, -34, -4 - (k % 14), -13, 3, 6, 3, 33, 17 - (k % 8));
        line('#ffefba87', 1, -35, 23, -35, -24, 34, -24);
        facet('#543142', -36, -25, 7, 5, p.metal);
        facet(p.glint, -36, -25, 3, 2);
      } else {
        poly(palette[(k % 3) + 3], [-22, -30, 22, -30, 42, -15, 42, 15, 22, 30, -22, 30, -42, 15, -42, -15], p.crack, 1);
        poly(varnish, [-21, -29, 21, -29, 41, -15, 41, 15, 21, 29, -21, 29, -41, 15, -41, -15]);
        facet(p.dark, -42, -30, 19, 14, p.trim, 1);
        facet(p.glass, -42, -30, 6, 4);
        if (k % 2 === 1) facet(null, 0, 0, 29, 21, '#f3ffff40', 1);
      }
      g.restore();
    }
  g.restore();
}
function marbleInlay(b, p, x, y, w, h) {
  const { g, rect, star, ring, facet, shape, oval } = b;
  g.save();
  g.translate(x, y);
  rect(p.sun ? '#ffc87733' : '#214f6666', -w / 2, -h / 2, w, h);
  for (const s of sides) {
    rect(p.dark, -w / 2, (s * h) / 2 - 7, w, 14);
    rect(p.dark, (s * w) / 2 - 7, -h / 2, 14, h);
    rect(p.metal, -w / 2, (s * h) / 2, w, 2);
    rect(p.metal, (s * w) / 2, -h / 2, 2, h);
  }
  for (const u of sides)
    for (const v of sides) {
      g.save();
      g.translate((w / 2) * u, (h / 2) * v);
      g.scale(-u, -v);
      facet(p.dark, 0, 0, 30, 21, p.trim, 2);
      facet(p.trim, 0, 0, 13, 9);
      shape(p.dark, 'M0 6L58 6Q38 22 58 41Q19 27 11 59L3 30Z');
      shape(p.trim, 'M8 9Q35 9 49 30Q22 20 13 44Z');
      g.restore();
    }
  g.scale(1, 0.74);
  if (p.sun) {
    ring(145, 24, (i) => facet(i % 2 ? p.dark : p.rock, 0, 0, 15, 51, p.trim, 1));
    ring(149, 12, (i) => facet(p.trim, 0, 0, 5, 24));
    star(p.dark, 0, 0, 163, 12, 0.67, p.trim, 2);
    star(p.rock, 0, 0, 129, 12, 0.69, p.trim, 1);
  } else {
    ring(84, 8, (i) => {
      oval('#1a4671d9', 0, 0, 41, 107, p.trim, 2);
      facet(p.dark, 0, -27, 21, 63, p.glass);
    });
    star(p.carpet, 0, 0, 127, 8, 0.59, p.trim, 3);
  }
  arms(b, p, 0, 0, 1.7);
  g.restore();
}
function promenade(b, p, w, h) {
  const { g, rect, band, bar, line, facet, star, light, shape } = b;
  const r = p.sun ? 104 : 133;
  g.save();
  rect('#2715258c', -r - 7, -h, 2 * r + 14, 2 * h);
  bar(-r, -h, 2 * r, 2 * h, p.fold, p.cloth, p.carpet, p.cloth, p.carpet, p.fold);
  g.globalAlpha = 0.33;
  for (let y = -h + 21; y < h - 15; y += 42)
    for (let x = -52; x < 58; x += 52) {
      if (p.sun) {
        facet(null, x, y, 26, 21, '#fac06372', 1);
        facet(p.light, x, y, 3, 5);
      } else {
        g.save();
        g.translate(x, y);
        shape(null, 'M0 0Q-18 -16 0 -22Q18 -16 0 0Q18 16 0 22Q-18 16 0 0Z', p.light, 1.7);
        g.restore();
      }
    }
  g.globalAlpha = 1;
  for (const s of sides) {
    rect(p.trim, s * r - 2, -h, 4, h * 2);
    rect(p.fold, s * (r - 14) - 10, -h, 20, h * 2);
    braid(b, p, s * (r - 14), -h, h * 2, p.sun ? 24 : 34, true);
    rect(p.trim, s * (r - 31), -h, 1.5, h * 2);
    rect(p.metal, s * (r - 34), -h, 1.5, h * 2);
    for (let j = -2; j <= 2; j++) {
      const y = j * 204;
      facet(p.ink, s * (r - 27), y, 12, 23, p.metal, 2);
      facet(p.trim, s * (r - 27), y, 6, 14);
    }
  }
  for (const y of [-6, 363]) {
    g.save();
    g.translate(0, y);
    g.scale(1, 0.78);
    if (p.sun) {
      for (const s of sides) {
        line(p.trim, 2, -50, 0, -50, s * 51, 0, s * 85, 50, s * 51, 50, 0);
        line(p.metal, 2, -56, 0, -56, s * 53, 0, s * 94, 56, s * 53, 56, 0);
        facet(p.trim, 0, s * 85, 9, 17);
      }
    } else {
      star(p.fold, 0, 0, 101, 8, 0.66, p.trim, 3);
      star(p.carpet, 0, 0, 83, 8, 0.63, p.metal, 1);
      for (const s of sides) facet(p.glint, 0, s * 91, 4, 10);
    }
    arms(b, p, 0, 0, p.sun ? 1.1 : 1.25);
    g.restore();
  }
  for (const v of [-h + 226]) {
    for (let i = 0; i < 7; i++) {
      const y = v + i * 15;
      const spread = p.sun ? 410 - i * 11 : 171 - i * 2;
      band(-spread, y, spread * 2, 13, '#fff9cd80', '#fad3ab22', '#0000000a', '#00000082');
      for (const s of sides) {
        const x = s * (spread + 16);
        bar(x - 17, y - 16, 34, 35, p.crack, p.white, p.ecru, p.rock, p.crack);
        rect(p.ink, x - 17, y + 11, 34, 3);
        rect(p.trim, x - 17, y + 10, 34, 1.3);
      }
    }
    band(p.sun ? -345 : -181, v + 103, p.sun ? 690 : 362, 32, '#2410236e', '#280f2400');
  }
  for (let i = 0; i < 5; i++) {
    band(-112, h - 68 + i * 13, 224, 13, p.rock, p.ecru, p.trim, p.crack, p.shadow);
  }
  g.restore();
}

// Each window contains leaded slivers around a hand-cut sun or a moon over a dusk skyline.
function lights(b, p, x, y, s) {
  const { g, band, line, ring, oval, shape, star, facet, poly, shade, mirror } = b;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const arch = p.sun
    ? 'M-68 0L-68 -127Q-68 -191 0 -238Q68 -191 68 -127L68 0Z'
    : 'M-63 0L-63 -121C-101 -179 -9 -203 0 -243C10 -203 101 -179 63 -121L63 0Z';
  shape(p.crack, arch, p.ink, 23);
  shape(p.rock, arch, p.metal, 17);
  shape(p.sky, arch, p.glint, 5);
  g.save();
  g.clip(
    shape(
      shade(
        0,
        -242,
        0,
        244,
        ...(p.sun
          ? ['#a4353a', '#f77234', '#ffbd42', '#fff4bf', '#ef8a4c']
          : ['#101556', '#353d98', '#4ccce3', '#a6f4e6', '#5392e5']),
      ),
      arch,
      p.dark,
      4,
    ),
  );
  for (let i = -3; i <= 3; i++) {
    const u = i * 23;
    poly(p.sun ? '#ffed787d' : '#b0e0ff4b', [u, 0, 0, -129, u + 18, 0]);
    line('#20304780', 1.3, u, 0, 0, -129);
  }
  g.save();
  g.translate(0, -139);
  ring(42, p.sun ? 16 : 12, (i) => {
    const cuts = p.sun ? ['#fff4b5', '#fa6b30', '#b53830', '#f7af2f'] : ['#b7fbf3', '#9874ff', '#0ab9e3', '#3078b1'];
    facet(cuts[i % 4], 0, 0, p.sun ? 9 : 12, 25, p.dark, 1.65);
  });
  oval(p.glint, 0, 0, 28, 28, p.dark, 2.2);
  if (!p.sun) {
    oval('#2855ad', -7, -7, 24, 24, p.dark);
    star(p.white, 1, -3, 12, 5);
  } else star('#ff831d', 0, 0, 24, 9, 0.54, p.metal, 2);
  g.restore();
  for (let i = -2; i <= 2; i++) {
    const u = i * 31;
    line(p.dark, 3, u, -80, u, 1);
    const y = Math.sin(2 * i - 1) * 12 - 54;
    poly(p.sun ? '#d24632' : '#154899', [u - 15, 1, u - 15, y + 28, u, y, u + 15, y + 34, u + 15, 1], p.dark, 1.9);
    facet(p.glint, u, y + 22, 4, 7);
  }
  for (const k of [-113, -60, -22]) line('#24233f85', 1.5, -73, k, 73, k);
  g.restore();
  mirror(() => {
    shape(p.ecru, p.sun ? 'M62 -182L74 -140L60 -153L44 -175Z' : 'M70 -152Q50 -167 40 -192Q69 -177 70 -152Z', p.crack, 1.5);
    line(p.trim, 2, 36, -203, 39, -193, 47, -189);
    facet(p.white, 41, -194, 4, 7);
  });
  band(-79, -9, 158, 21, p.glint, p.ecru, p.crack, p.shadow);
  g.restore();
}

function curtain(b, p, x, y, s, dir) {
  const { g, shade, shape, line, facet } = b;
  g.save();
  g.translate(x, y);
  g.scale(dir * s, s);
  shape(
    shade(-26, 0, 62, 0, p.fold, p.cloth, p.light, p.cloth, p.fold, p.cloth, p.light, p.dark, p.fold),
    'M-26 -243L51 -268Q49 -147 3 -109Q33 -56 27 3Q15 7 -4 -4Q-26 8 -34 -2Q-12 -84 -13 -111Z',
    p.ink,
    2,
  );
  shape(p.fold, 'M-22 -229Q-5 -126 1 -119Q-11 -120 -22 -229Z');
  shape(p.light, 'M34 -243Q23 -154 -5 -112Q16 -166 34 -243Z');
  shape(null, 'M51 -268Q49 -147 3 -109Q33 -56 27 3Q15 7 -4 -4Q-26 8 -34 -2', p.trim, 3);
  line(p.trim, 8, -17, -110, 12, -118);
  line(p.glint, 2, -17, -112, 12, -120);
  line(p.metal, 1.6, 9, -112, 22, -102, 21, -71);
  facet(p.trim, 21, -71, 4, 8);
  shape(p.trim, 'M19 -70Q16 -57 14 -53L26 -53L22 -70Z', p.ink, 1);
  g.restore();
}

function gallery(b, p, w, h) {
  const { g, shade, shape, rect, facet, bar, band, light, star } = b;
  g.save();
  g.translate(0, -h);
  // The back wall has eleven bays and a taller, double-width royal canopy.
  band(-w, -420, w * 2, 420, p.ink, p.rock, p.ecru, p.rock, p.crack);
  const step = w / 5.5;
  for (let i = -5; i <= 5; i++) {
    const x = i * step;
    band(x - step * 0.5, -310, step, 283, p.crack, p.ecru, p.crack);
    lights(b, p, x, -44, i === 0 ? 1.23 : 0.92);
    for (const s of sides) {
      const k = x + step * 0.42 * s;
      bar(k - 11, -344, 22, 313, p.crack, p.ecru, p.white, p.rock, p.crack);
      for (const y of [-37, -215, -259]) band(k - 17, y, 34, 13, p.crack, p.trim, p.metal, p.ink);
    }
    band(x - step / 2, -49, step, 50, p.crack, p.rock, p.crack, p.shadow);
    for (let j = -2; j <= 2; j++) {
      const z = x + j * 38;
      rect(p.crack, z - 15, -33, 30, 27);
      rect(p.rock, z - 13, -31, 26, 23);
      facet(p.trim, z, -19, 8, 11, p.metal);
    }
    for (const y of [-49, -8, -318]) band(x - step / 2, y, step, 9, p.white, p.rock, p.crack, p.shadow);
    if (i === 0 || Math.abs(i) === 3 || Math.abs(i) === 5) for (const s of sides) curtain(b, p, x + s * 83, -16, 1, s);
    light(x, -143, 159, p.sky + '56', 1.18);
  }
  band(-w, -521, w * 2, 228, p.ink, p.shadow, p.rock, p.crack);
  band(-w, -317, w * 2, 29, p.metal, p.glint, p.rock, p.crack, p.ink);
  braid(b, p, -w, -318, 2 * w, 31);
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    shape(
      shade(0, -344, 0, 150, p.fold, p.cloth, p.light, p.fold, p.cloth, p.light, p.cloth),
      p.sun ? 'M-5 -337L247 -345Q182 -238 58 -277L-5 -310Z' : 'M-3 -359L243 -325Q195 -273 104 -280L-3 -308Z',
      p.ink,
      3,
    );
    shape(null, p.sun ? 'M-5 -310Q180 -205 247 -345' : 'M-3 -308Q167 -233 243 -325', p.trim, 5);
    shape(null, 'M6 -340Q166 -246 236 -327', p.trim, 2);
    curtain(b, p, 178, 36, 1.34, 1);
    g.restore();
  }
  g.save();
  g.translate(0, -310);
  g.scale(1.5, 1.5);
  if (p.sun) star(p.dark, 0, 0, 53, 10, 0.8, p.trim, 3);
  else star(p.fold, 0, 0, 55, 8, 0.72, p.trim, 3);
  arms(b, p, 0, 0, 0.89);
  g.restore();
  g.restore();
}

// A translucent projection follows the pane geometry onto the floor, without screen-space rays.
function castGlass(b, p, u, v, n) {
  const { g, rect, ring, facet, oval, light, shade } = b;
  g.save();
  g.translate(u, v);
  const k = Math.sin(n * 0.65) * 0.42;
  g.transform(1, 0, k, 0.75, 0, 0);
  const colour = p.sun ? '#ffdda2' : '#8afaff';
  light(0, 149, 171, colour + '65', 1.6);
  rect(shade(0, 8, 0, 306, colour + '00', colour + '51', colour + '31', colour + '00'), -69, 4, 138, 305);
  for (let i = -2; i <= 2; i++) {
    rect(shade(0, 0, 0, 230, p.ink + '04', p.ink + '32', p.ink + '00'), i * 25, 16, 5, 224);
  }
  g.translate(0, 230);
  g.scale(1.27, 1.67);
  oval(colour + '4b', 0, 0, 28, 28, p.ink + '30', 3);
  ring(42, 16, (i) => facet(i % 2 ? colour + '56' : p.light + '52', 0, 0, 8, 17));
  g.restore();
}

function vista(b, p, w, h) {
  const { g, rect, line, band, bar, poly, star, facet } = b;
  // Seen through the unroofed foreground arcade, balconies of the same residence recede in layers.
  band(
    -w - 1140,
    -h - 960,
    2 * w + 2280,
    h * 2 + 1970,
    p.sun ? '#473645' : '#11284a',
    p.sun ? '#885948' : '#38486d',
    p.sun ? '#665055' : '#132942',
  );
  for (let j = 0; j < 2; j++)
    for (const s of sides) {
      g.save();
      g.translate(s * (w + j * 314), 0);
      g.scale(s, 1);
      const tint = p.sun ? '#392334' : '#121b3e';
      bar(-14, -h - 520, 327, h * 2 + 1290, tint, p.rock, p.crack, tint);
      for (let i = -6; i < 9; i++) {
        const y = i * 214;
        rect(tint, 22, y, 264, 194);
        rect(p.crack, 31, y + 8, 245, 178);
        for (let n = 0; n < 6; n++) line(tint, 6, n * 38 + 58, y + 16, n * 38 + 58, y + 178);
        facet(p.ink, 152, y + 97, 90, 75, p.rock, 4);
        star(p.metal, 152, y + 97, 52, p.sun ? 12 : 8, 0.44, p.shadow, 3);
      }
      rect(p.ink + (j ? 'bc' : '82'), -4, -h - 540, 325, h * 2 + 1300);
      g.restore();
    }
  for (const s of sides) {
    g.save();
    g.translate(w * s, 0);
    g.scale(s, 1);
    bar(-12, -h - 294, 87, 2 * h + 423, p.crack, p.ecru, p.rock, p.crack, p.shadow, p.dark);
    for (let v = -h + 20; v < h + 121; v += 122) {
      poly(p.dark, [3, v - 188, 62, v - 214, 62, v - 103, 3, v - 81], p.ink, 3);
      poly(p.cloth, [12, v - 185, 53, v - 203, 53, v - 107, 12, v - 93], p.metal, 2);
      facet(p.trim, 30, v - 147, 12, 32, p.ink);
      band(-29, v - 95, 110, 29, p.glint, p.rock, p.crack, p.ink);
    }
    g.restore();
  }
  band(-w, h, 2 * w, 970, p.shadow, p.crack, p.ink);
  for (let i = -6; i <= 6; i++) {
    const x = i * 188;
    lights(b, p, x, h + 459, 0.94);
    bar(x - 84, h + 85, 25, 358, p.ink, p.rock, p.ecru, p.shadow);
    if (i % 2) curtain(b, p, x - 29, h + 430, 0.93, -1);
  }
  rect(p.ink + '8c', -w, h + 120, 2 * w, 852);
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    band(120, h, w - 120, 114, p.rock, p.crack, p.shadow);
    for (let u = 151; u < w; u += 51) {
      rect(p.crack, u - 20, h + 12, 40, 72);
      rect(p.dark, u - 15, h + 16, 30, 64);
      facet(p.rock, u, h + 48, 10, 24, p.trim);
      bar(u - 27, h + 1, 10, 100, p.crack, p.ecru, p.rock, p.crack);
    }
    for (let j = 0; j < 2; j++) band(112, h + j * 89, w - 98, 25, p.white, p.rock, p.crack, p.metal, p.shadow);
    g.restore();
  }
  for (let k = 0; k < 11; k++) band(-121, h + 15 * k, 242, 15, p.ecru, p.rock, p.crack, p.ink);
  for (const s of sides) bar(128 * s - 13, h - 34, 26, 200, p.crack, p.trim, p.white, p.rock, p.crack);
  band(-173, h + 18, 346, 261, '#09132300', '#101327be', '#12142700');
}

export function buildHall(b, p, plan) {
  const { g, rect, band, bar, facet, star, light, poly } = b;
  const w = plan.width,
    h = plan.height;
  vista(b, p, w, h);
  pavement(b, p, -w, -h, w * 2, h * 2);
  for (const s of sides) {
    for (const v of [-1, 1]) marbleInlay(b, p, s * (p.sun ? 810 : 773), v * h * 0.51, p.sun ? 592 : 529, h * 0.765);
    bar(s * 457 - 15, -h, 30, 2 * h, p.crack, p.rock, p.white, p.crack, p.metal);
    braid(b, p, s * 457, -h, 2 * h, 34, true);
    for (const k of [-h + 74, h - 68]) {
      band(s > 0 ? 450 : -w, k, w - 450, 19, p.dark, p.rock, p.crack);
      braid(b, p, s > 0 ? 450 : -w, k + 9, w - 450, 29);
    }
    for (let j = -2; j < 3; j++) {
      const y = j * 230;
      const x = p.sun ? 328 : 396;
      g.save();
      g.translate(x * s, y);
      g.scale(1, 0.75);
      if (p.sun) {
        facet(p.crack, 0, 0, 91, 131, p.rock, 4);
        facet(p.rock, 0, 0, 82, 119, p.white, 3);
        facet(p.ecru, 0, 0, 48, 75, p.crack, 3);
      } else {
        star(p.carpet, 0, 0, 74, 8, 0.61, p.trim, 3);
        star(p.rock, 0, 0, 50, 8, 0.53, p.trim, 1);
      }
      g.restore();
    }
    rect(p.rock, s * 189 - 3, -h, 6, 2 * h);
    rect(p.metal, s * 196 - 1, -h, 2, 2 * h);
  }
  promenade(b, p, w, h);
  gallery(b, p, w, h);
  const step = w / 5.5;
  for (let i = -5; i <= 5; i++) castGlass(b, p, i * step, -h, i);
  for (const s of sides) {
    bar(s === 1 ? w - 244 : -w, -h, 244, h * 2, ...(s === 1 ? [p.ink + '00', p.shadow + '85'] : [p.shadow + '85', p.ink + '00']));
  }
  band(-w, -h, 2 * w, 113, p.ink + '7c', p.ink + '00');
  band(-w, h - 148, 2 * w, 148, p.ink + '00', p.ink + '4c');
  // Threshold, lit from the square outside and marked with an outward-pointing inlay.
  light(0, h - 8, 157, p.sky + 'ac', 1.22);
  // Architecture fades to the colour of the unlit roof, including ultra-wide screens.
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    bar(w + 119, -h - 450, 233, 2 * h + 922, p.coal + '00', p.coal);
    g.restore();
  }
  band(-w - 351, -h - 450, 2 * w + 702, 88, p.coal, p.coal + '00');
  band(-w - 351, h + 243, 2 * w + 702, 230, p.coal + '00', p.coal);
  for (const v of [h - 112, h - 98]) poly(p.glint, [-35, v - 10, 0, v + 2, 35, v - 10, 0, v + 11], p.metal, 1.4);
}
