// Carved basalt, funerary brass and vellum shared by the fittings of the Hollow Archive.
import { sides } from './palaceCraft.js';

export const dark = '#0b1124',
  edge = '#314361',
  stone = '#536984',
  high = '#93a7b1',
  brass = '#ac7945',
  gold = '#e8b76a',
  white = '#fff0b8',
  shadow = '#412840',
  lilac = '#aa88e8',
  ice = '#9ff8e9';
const metal = [shadow, brass, white, gold, '#80533f', shadow, brass];
const basalt = [dark, edge, stone, '#273353', '#18203e', '#242945', '#101328'];
const { sin, cos } = Math;

export function place(b, x, y, s, angle, paint) {
  b.g.save();
  b.g.translate(x, y);
  if (s !== 1) b.g.scale(s, s);
  if (angle) b.g.rotate(angle);
  paint(b);
  b.g.restore();
}
export function dice(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function ledge(b, w, y, h, fine = false) {
  b.rect(dark, -w - 1, y - 1, 2 * w + 2, h + 4);
  b.bar(-w, y, w * 2, h, ...(fine ? metal : basalt));
  b.poly(fine ? gold : stone, [-w, y, -w + 7, y - 4, w - 7, y - 4, w, y], dark, 1);
  b.line(fine ? white : high, 1, -w + 1, y, w - 1, y);
  b.rect('#0a112a77', -w, y + h - 2, w * 2, 2);
}

function cabochon(b, x, y, r, tint = ice) {
  b.facet(shadow, x, y, r, r * 1.7, dark, 1.7);
  b.facet('#153951', x, y - 1, r * 0.84, r * 1.42, gold, 1.5);
  b.poly(tint, [x - r * 0.7, y, x, y - r * 1.35, x + r * 0.68, y, x, y + r * 0.7]);
  b.poly('#ffffff99', [x - r * 0.7, y, x, y - r * 1.35, x, y + r * 0.3]);
  b.poly('#1d194873', [x, y + r * 0.35, x + r * 0.68, y, x, y + r * 1.36]);
}

export function spire(b) {
  const { shape, shade, oval, mirror, line, bar, facet } = b;
  oval('#0a0d1c94', 0, 0, 67, 19);
  ledge(b, 52, -13, 11);
  ledge(b, 45, -24, 10, true);
  bar(-38, -242, 76, 216, ...basalt);
  for (let i = -2; i <= 2; i++) {
    const x = i * 13;
    line(dark, 3, x - 5, -224, x - 5, -50);
    line(stone, 1.5, x - 2, -224, x - 2, -50);
  }
  ledge(b, 40, -43, 12);
  ledge(b, 42, -52, 5, true);
  ledge(b, 42, -219, 13);
  ledge(b, 44, -203, 6, true);
  mirror(() => {
    shape(shade(31, 0, 25, 0, ...basalt), 'M33 -25L26 -202L36 -265L39 -204L52 -186L43 -171L43 -67L55 -25Z', dark, 3);
    line('#79859e', 1.6, 34, -28, 31, -199, 36, -239, 37, -201, 49, -186);
    shape(shade(31, -206, 20, 0, ...metal), 'M26 -205L53 -191L35 -164L32 -115L29 -165L45 -187Z', dark, 1.8);
    facet(gold, 36, -184, 4, 8);
  });
  shape(shade(-32, 0, 62, 0, ...basalt), 'M-28 -200L-14 -257L0 -343L14 -257L28 -200L0 -176Z', dark, 3);
  shape('#9eb6b479', 'M-20 -210L0 -339L-7 -253Z');
  shape(shade(-32, 0, 62, 0, ...metal), 'M-35 -202L-8 -248L0 -316L8 -248L35 -202L17 -185L0 -111L-17 -185Z', dark, 2);
  shape('#12223e', 'M0 -261L21 -201L0 -159L-21 -201Z');
  cabochon(b, 0, -206, 17);
  line(gold, 2, 0, -113, 0, -90);
  facet(brass, 0, -83, 4, 7);
}

function shelf(b, y, seed, r) {
  const { rect, line } = b;
  const covers = ['#375171', '#83525a', '#633643', '#336665', '#bb8354', '#715583', '#294a51', '#423653', '#8f6562'];
  for (let row = 0; row < 6; row++) {
    const base = y - row * 33;
    let x = -76;
    rect('#0b1224', -80, base - 34, 160, 34);
    while (x < 68) {
      const w = 4 + Math.floor(r() * 7),
        h = 14 + ~~(r() * 16);
      const c = covers[~~(r() * covers.length)];
      const tilt = r() < 0.15 && x < 46;
      place(b, x, base, 1, tilt ? 0.19 : 0, () => {
        rect(c, 0, -h, w, h);
        rect('#160e244c', w - 3, -h, 3, h);
        line('#eed39f52', 1, 0.6, -h + 1, 0.6, 0);
        if (w > 6) {
          rect('#eec487a0', 1, -h + 3, w - 2, 1.2);
          rect('#ffdeb27e', 1, -5, w - 2, 1);
          if (r() > 0.5) rect('#efd6b98f', 1, -h * 0.66, w - 3, 3);
        }
      });
      x += w + 1 + (tilt ? 6 : 0);
      if (seed % 3 === 0 && r() < 0.07) x += 8;
    }
    rect('#110f2759', -80, base - 32, 160, 7);
    rect('#6e4c45', -80, base, 160, 6);
    rect('#c48a58', -80, base, 160, 1.5);
  }
}

export function stacks(b, seed) {
  const r = dice(seed * 7169 + 18823);
  const { shape, shade, mirror, line, facet, rect, bar } = b;
  rect(dark, -106, -378, 212, 378);
  ledge(b, 104, -19, 16);
  bar(-93, -284, 186, 264, ...basalt);
  shape('#0a1225', 'M-84 -28L-84 -236Q-80 -287 0 -337Q80 -287 84 -236L84 -28Z', brass, 4);
  shelf(b, -32, seed, r);
  const arch = shape(
    shade(0, -225, 0, -98, '#182743', '#356373', '#8665a1', '#162847'),
    'M-79 -234Q-76 -285 0 -329Q76 -285 79 -234Z',
    brass,
    1.5,
  );
  b.g.save();
  b.g.clip(arch);
  for (let j = -4; j <= 4; j++) line('#090e23', 3, j * 18, -311, j * 18, -235);
  for (let j = -4; j <= 4; j++) {
    const x = j * 26;
    line('#090e23', 3, x - 26, -246, x, -274, x + 26, -246);
    facet(gold, x, -258, 3, 6);
  }
  b.g.restore();
  mirror(() => {
    bar(80, -309, 19, 281, ...basalt);
    line('#282236', 4, 78, -242, 78, -33);
    shape(shade(0, -340, 82, 100, ...metal), 'M0 -338Q62 -306 101 -300L88 -235Q72 -296 0 -338Z', dark, 2);
    shape(null, 'M0 -321Q68 -275 70 -241', gold, 1.5);
    facet(gold, 90, -234, 6, 12);
  });
  cabochon(b, 0, -292, 11, seed % 2 === 0 ? lilac : ice);
  ledge(b, 106, -357, 15);
  ledge(b, 102, -340, 5, true);
  ledge(b, 101, -28, 6, true);
  rect('#0511282e', -101, -335, 202, 308);
}

// A relief of folded wings over the brass counterweight, with a locked water clock between them.
export function funeraryWing(b) {
  const { shape, line, shade, facet } = b;
  shape(
    shade(0, -220, 0, 340, high, edge, shadow, dark),
    'M-28 9Q64 -55 70 -152Q98 -105 133 -165L176 -237Q166 -160 130 -133L206 -209Q191 -110 127 -85L227 -164Q210 -75 161 -63L210 -95Q182 8 62 22L-14 64Z',
    dark,
    4,
  );
  for (let i = 0; i < 11; i++) {
    const a = -1.27 + i * 0.139;
    place(b, 8, 5, 1 + sin(i * 0.27) * 0.12, a, () => {
      const m = 1 - Math.pow((i - 4.1) * 0.109, 2);
      b.g.scale(m, 1);
      shape(shade(5, 8, 162, 4, edge, dark, stone, edge, high), 'M35 0Q168 -29 235 -81Q226 -22 72 14L20 15Z', dark, 2.3);
      shape(null, 'M86 0Q185 -28 232 -78', high, 2.1);
      shape(shade(18, 0, 111, 8, edge, stone, high), 'M26 0Q115 -13 151 -40Q144 -11 55 16Z', dark, 2);
      shape(null, 'M65 1Q121 -19 150 -39', gold, 1.8);
    });
    if (i % 2 === 0) facet(gold, 107 * cos(a), 107 * sin(a), 3.6, 6);
  }
  shape(shade(0, -58, 0, 135, ...metal), 'M-16 -15L20 -124L32 -81L71 -112L61 -54L110 -56L67 -15L118 2L16 55Z', dark, 3);
  line(dark, 6, 23, -47, 27, 15, 64, -7);
}

export function clockFace(b) {
  const { oval, shade, rect, shape, line, star, ring, mirror, light, facet } = b;
  mirror(() => funeraryWing(b));
  oval('#141727', 0, 0, 133, 133, dark, 5);
  oval(shade(-110, -92, 190, 172, ...metal), 0, 0, 128, 128);
  oval(shade(-80, -80, 170, 177, '#264961', '#10182e', '#1c1339', '#080e21'), 0, 0, 120, 120, shadow, 4);
  oval(null, 0, 0, 108, 108, gold, 1.7);
  oval(null, 0, 0, 87, 87, brass, 3);
  ring(116, 60, (i) => {
    if (i % 5 !== 0) rect(brass, -1, -2, 2, 6);
    else facet(gold, 0, 0, 3, 10);
  });
  ring(97, 12, (i) => {
    const n = (i % 3) + 1;
    for (let j = 0; j < n; j++) line(white, 2, (j - (n - 1) / 2) * 4, -4, (j - (n - 1) / 2) * 4, 5);
    if (i % 3 === 0) star(gold, 0, 14, 5, 4);
  });
  light(0, 0, 95, '#4fcad87d');
  mirror(() => {
    shape(shade(0, 70, 0, -140, ...metal), 'M17 -62H64L58 -54Q30 -4 57 52L64 60H46Q26 -12 44 -53H17Z', dark, 2);
    shape(shade(-2, 0, 37, 0, '#100f27', '#1c455f', '#457384'), 'M0 -54H38C38 -18 6 -19 6 0C6 19 38 24 38 54H0', high, 1.6);
    shape(null, 'M29 -48C23 -16 2 -20 2 0C2 22 33 31 30 47', '#e0fff6a7', 2);
  });
  for (const s of sides) ledge(b, 57, 62 * s - 5, 9, true);
  for (const s of sides) {
    cabochon(b, s * 89, 0, 9, lilac);
    cabochon(b, 0, s * 118, 8);
  }
}

export function passageBell(b) {
  const { shape, shade, oval, mirror, line, bar, facet } = b;
  oval(brass, 0, -111, 11, 18, dark, 3);
  oval(dark, 0, -112, 5, 12);
  shape(
    shade(-64, -17, 119, 0, ...metal),
    'M-66 0Q-46 -11 -39 -74Q-37 -92 -11 -98L-8 -105H8L11 -98Q37 -92 39 -74Q45 -14 66 0Z',
    dark,
    4,
  );
  shape(
    shade(-64, -17, 119, 0, '#211e36', '#99a692', '#49706e', '#203748', '#1c2635', '#356474'),
    'M-55 -12Q-44 -25 -38 -73L38 -73Q43 -19 55 -12Z',
    dark,
    2,
  );
  mirror(() => {
    shape(
      shade(7, -12, 13, -68, white, brass, gold, shadow),
      'M4 -68L35 -55L19 -52L29 -40L9 -52L28 -30L12 -34L24 -20H18L1 -37Z',
      shadow,
    );
    facet(gold, 37, -34, 3, 7);
  });
  bar(-40, -78, 80, 6, ...metal);
  cabochon(b, 0, -48, 12, lilac);
  oval(shade(-68, 0, 136, 0, ...metal), 0, 0, 69, 16, dark, 3);
  oval('#180f27', 0, 2, 59, 9, shadow, 2);
  line(brass, 7, 0, 0, 0, 11);
  oval(brass, 0, 11, 11, 9, dark, 3);
  oval(gold, -3, 8, 4, 3);
}
export function chain(b, x1, y1, x2, y2, drop, sz) {
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (sz * 13));
  const px = (u) => x1 + (x2 - x1) * u,
    py = (u) => y1 + (y2 - y1) * u + 4 * drop * u * (1 - u);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    place(b, px(u), py(u), sz, Math.atan2(py(u + 0.01) - py(u), px(u + 0.01) - px(u)), () => {
      b.oval(null, 0, 0, 10, i % 2 ? 2.2 : 5.4, dark, 6);
      b.oval(null, 0, -1, 10, i % 2 ? 2.2 : 5.4, brass, 1.8);
      b.line('#ffecb677', 1, -5, -(i % 2 ? 3 : 7), 4, -(i % 2 ? 3 : 7));
    });
  }
}

export function candles(b, n) {
  const r = dice(212 + 45 * n);
  for (let i = 0; i < n; i++) {
    const x = (i - n * 0.5) * 10,
      y = (r() - 0.5) * 10,
      h = 7 + ~~(r() * 22);
    b.oval('#130b1c7b', x, y + 1, 9, 4);
    b.oval('#ba764c', x, y, 7, 2.2);
    b.bar(x - 4, y - h, 8, h, '#eda05f', '#fff3c9', '#8f5c4b');
    b.oval(white, x, y - h, 4.2, 1.6);
    b.line(white, 2, x - 1, y - h, x - 1, y - h + h * 0.32);
    b.line(shadow, 1, x, y - h, x, y - h - 4);
    b.light(x, y - h - 4, 13, '#ff9b2fc5');
    b.oval('#fff1a8', x, y - h - 6, 2.1, 5);
  }
}

// Scribes standing guard with a votive lamp. Their faces have been ground off the stone.
export function sentinel(b) {
  const { shade, shape, line, facet, bar, mirror, oval, star, light } = b;
  const bronze = shade(-49, 66, 88, 0, ...metal);
  const enamel = shade(-56, 0, 118, 2, '#17203b', '#537287', '#9ab9b3', '#516a81', '#131932');
  const robe = shade(-80, 0, 162, 12, ...basalt);
  ledge(b, 90, -10, 18);
  ledge(b, 80, -19, 12, true);
  ledge(b, 72, -33, 12);
  shape(robe, 'M-70 -27L-58 -182L-84 -206L-65 -239L0 -262L65 -239L84 -206L58 -182L70 -27Z', dark, 4);
  mirror(() => {
    shape(enamel, 'M21 -216Q83 -259 108 -352Q116 -254 83 -225L108 -234Q104 -182 74 -148L92 -161L64 -110L37 -212Z', dark, 3);
    shape('#182440', 'M53 -215Q87 -251 100 -303Q89 -244 53 -215M60 -195L95 -216L74 -186L94 -209Z');
    line('#cbceaffe', 1.7, 36, -220, 73, -266, 95, -317);
    shape(shade(31, -85, 28, 4, ...basalt), 'M36 -171Q60 -121 65 -42L55 -31L28 -86L33 -62L11 -36L0 -136Z', dark, 2);
    line(stone, 2, 37, -162, 43, -98, 56, -43);
    shape(bronze, 'M0 -63L25 -114L22 -142L34 -110L0 -39Z', dark, 1);
    shape(robe, 'M40 -256L70 -241L89 -194L77 -101L15 -157L4 -201Z', dark, 3);
    shape('#5d7282', 'M78 -116L19 -165L18 -148L39 -129L53 -86L52 -118L75 -100Z', dark, 2);
    line(high, 2, 30, -185, 69, -157, 74, -136);
    shape(enamel, 'M73 -223L92 -168L70 -188L84 -159L62 -177L48 -234Z', dark, 1.5);
    shape(enamel, 'M43 -173L9 -186L3 -182L11 -175L22 -169L2 -177L3 -159L16 -153L25 -151L43 -155Z', dark, 2);
    line('#16223c', 1.7, 4, -170, 17, -163, 29, -161);
    line('#16223c', 1.7, 4, -165, 19, -157);
  });
  shape(shade(-30, -250, 60, 0, brass, gold, edge, dark), 'M-12 -323L0 -374L12 -323L34 -352L21 -297L-21 -297L-34 -352Z', dark, 2);
  shape(enamel, 'M-51 -205Q-43 -314 0 -322Q43 -314 51 -205L37 -219L0 -200L-37 -219Z', dark, 3);
  shape(dark, 'M-31 -240Q-24 -280 0 -295Q24 -280 31 -240L0 -208Z', brass, 2);
  line(high, 1.5, -11, -264, 1, -272, 11, -264);
  facet('#20344b', 0, -258, 5, 16);
  facet(gold, 0, -303, 5, 12, dark, 1.3);
  shape(bronze, 'M-26 -190H26L13 -179L0 -174L-13 -179Z', dark, 2);
  oval(ice, 0, -190, 23, 3);
  light(0, -204, 76, '#88fefaac');
  shape('#7cffebae', 'M-16 -190Q-26 -203 -10 -216L-11 -203Q5 -216 -3 -231Q12 -222 9 -201L18 -213Q26 -185 0 -189Z');
  star('#f4ffff', 0, -200, 13, 4);
}

// A vaulted undercroft beneath the stairs, with a view into the dark instead of a sheer cut.
export function colonnade(b, x, y, w, slope) {
  const { g, shape, shade, line, rect, facet, bar } = b;
  g.save();
  g.transform(w / 100, slope, 0, 1, x, y);
  shape(
    shade(0, 0, 0, 194, '#374258', '#172039', '#0a102b'),
    'M0 0H100V243H82L79 120Q79 74 50 53Q21 74 21 120L15 243H0Z',
    dark,
    2,
  );
  shape(null, 'M13 210V120Q13 68 50 43Q87 68 87 120V210', brass, 2);
  shape(null, 'M22 220V127Q22 73 50 57Q78 73 78 127V220', edge, 4);
  rect('#090e27ac', 0, 0, 100, 24);
  bar(-12, 0, 24, 251, ...basalt);
  shape(shade(0, 213, 0, 165, '#141a34', '#1b223d', '#11294300'), 'M-21 222H21V247L11 264L0 385L-11 264L-21 247Z');
  shape(shade(-12, 0, 23, 0, ...metal), 'M-18 223H18V233L9 241H-9L-18 233Z', dark, 2);
  facet(brass, 0, 243, 5, 18);
  facet(high, 0, 242, 2, 7);
  bar(-15, 0, 30, 18, ...metal);
  line(gold, 2, 0, 17, 100, 17);
  line(high, 1, 0, 24, 100, 24);
  facet(dark, 1, 51, 10, 23, brass, 1.7);
  facet('#72bfbe', 1, 51, 4, 12);
  facet(gold, 50, 32, 3, 6);
  g.restore();
}
