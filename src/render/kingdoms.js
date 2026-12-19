// Veilspire's rain, Dawnward banners, and the road in the final sequence of the opening film.
const { sin, cos, PI } = Math;
const n = (i) => {
  const k = sin(i * 99.27) * 3858.18;
  return k - Math.floor(k);
};
function seal(a, x, y, s) {
  const { g, orb, poly, line } = a;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  for (let i = 0; i < 18; i++) orb(sin((i * PI) / 9) * 30, cos((i * PI) / 9) * 30, 12 + n(i) * 6, '#741738');
  orb(0, 0, 33, '#ff7752');
  orb(0, 1, 30, '#993444');
  orb(0, 0, 24, '#bf3941');
  poly('#7e1937', 0, -19, 11, 0, 0, 19, -11, 0);
  line('#ffbb6d', 3, 0, -19, 11, 0, 0, 19, -11, 0, 0, -19);
  g.restore();
}
function mail(a, x, y, s, angle, light, label = false) {
  const { g, poly, line, box, wash } = a;
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(s, s);
  box(-224, -122, 450, 253, '#492837');
  box(-225, -132, 450, 254, wash(-117, 128, light ? '#f4d89e' : '#9594bf', '#f0c689'));
  poly('#8962577a', -225, -118, -52, 5, -221, 117);
  poly('#a5724caa', 224, -122, 224, 122, 54, 1);
  poly('#714140', -225, -124, 226, -124, 0, 58);
  poly(wash(-128, 57, '#fff9d4', '#d8ae78'), -225, -132, 225, -132, 0, 51);
  line('#b06f53', 3, -196, -124, 0, 35, 197, -124);
  line('#ffd096', 3, -222, 116, -52, -3);
  line('#fff2b5', 3, 223, 116, 54, -3);
  if (label) {
    g.font = 'italic bold 45px Georgia,serif';
    g.textAlign = 'center';
    g.fillStyle = '#663348';
    g.fillText('Ysolde', 0, -57);
    g.beginPath();
    g.moveTo(-85, -45);
    g.quadraticCurveTo(9, -60, 74, -41);
    g.quadraticCurveTo(99, -31, 80, -39);
    g.lineWidth = 2;
    g.strokeStyle = '#784040';
    g.stroke();
    for (let i = 0; i < 98; i++) a.orb(n(i) * 420 - 210, n(i * 12) * 227 - 110, n(i + 60) * 2, '#b9806738', 1);
  }
  seal(a, 0, 28, 0.96);
  g.restore();
}
function flame(a, x, y, r, t, blue = false) {
  const { g, poly, orb, bloom } = a;
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  bloom(0, -13, 115, blue ? '#5df5fc86' : '#ff7d1fb5');
  for (let i = 0; i < 5; i++) {
    const h = (0.62 + 0.37 * sin(i * 17 + t * 5)) * 44 + 31,
      dx = sin(i * 4 + t * 4) * 18;
    poly(blue ? '#48dafabb' : '#ff8f2bc0', -16, 0, -12, -28, dx, -h, dx * 0.5 + 7, -h * 0.43, 16, -13, 10, 0);
  }
  orb(0, -17, 9, '#ffffbf', 20);
  orb(0, -7, 14, '#ffe770', 10);
  g.restore();
}
export function letter(a, t) {
  const { g, poly, orb, box, line, wash, bloom } = a;
  // Rain slides behind the sill, with blurred windows reflected in the water.
  for (let i = 0; i < 42; i++) {
    const x = i * 40,
      y = 435 + n(i) * 81;
    box(x, y, 54, 205, '#1a2142');
    poly('#1a2142', x - 7, y, x + 17, y - 83 * n(i), x + 55, y);
    orb(x + 27, y + 9, 8, '#fabb79');
    bloom(x + 27, y + 9, 38, '#ff9e4c9a');
  }
  for (let i = 0; i < 180; i++) {
    const y = ((n(i + 84) * 800 + t * (390 + 240 * n(2 * i))) % 800) - 50,
      x = n(i) * 1840 - 0.35 * y;
    line('#aedff851', n(i + 30) * 1.7, x, y, x - 13, y + 37);
  }
  box(-150, -150, 390, 1070, '#151528');
  box(1380, -150, 410, 1070, '#10152c');
  for (const x of [264, 1372]) {
    box(x - 51, -90, 105, 785, '#131b36');
    box(x - 33, 0, 7, 760, '#49527c');
    box(x + 42, 0, 4, 760, '#805065');
  }
  g.save();
  g.lineWidth = 38;
  g.strokeStyle = '#10152c';
  g.beginPath();
  g.ellipse(817, 432, 526, 457, 0, PI, PI * 2);
  g.stroke();
  g.restore();
  box(-100, 568, 1870, 394, wash(568, 804, '#724049', '#1a1426'));
  for (let i = 0; i < 15; i++) line('#190f2270', 3, 0, 568 + i ** 2 * 2, 1600, 568 + i ** 2 * 2);
  bloom(532, 590, 360, '#ff9c3791');
  for (const [x, y, k] of [
    [398, 554, 0.72],
    [490, 598, 1.27],
    [1196, 599, 0.86],
  ]) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    orb(0, 5, 66, '#140f22', 14);
    orb(0, -1, 65, '#ce8351', 13);
    orb(0, -3, 57, '#533342', 10);
    box(-29, -117, 58, 116, wash(-117, 0, '#ffd884', '#9a4e42'));
    orb(0, -117, 29, '#fff0a2', 10);
    for (let i = 0; i < 5; i++) orb((i - 2) * 12, -109, 5, '#ffbf63', 9 + n(i + x) * 36);
    line('#443146', 3, 1, -118, 4, -133);
    flame(a, 0, -125, 0.61, t + x);
    g.restore();
  }
  g.save();
  g.translate(845 + sin(t) * 15, 244 + 125 * Math.min(1, t * 0.52) + sin(2 * t) * 9);
  const scale = 0.68 + 0.63 * (1 - Math.exp(-t));
  g.scale(scale, scale);
  bloom(0, 0, 401, '#8aeaff54');
  g.shadowColor = '#170e2aab';
  g.shadowBlur = 24;
  g.shadowOffsetY = 12;
  mail(a, 0, 0, 1, -0.117 + 0.06 * sin(t * 1.4), true, true);
  g.restore();
  for (let i = 0; i < 36; i++) {
    const k = n(i + 7),
      y = 575 - ((t * 31 + 422 * k) % 422);
    orb(846 + cos(t * 0.6 + i * 39) * (210 + k * 216), y, 1 + k * 2, '#ffda90');
  }
}
function banner(a, x, y, k, t, moon, flip) {
  const { g, poly, box, orb, line } = a;
  g.save();
  g.translate(x, y);
  g.scale(k * flip, k);
  box(-4, -24, 8, 364, '#21182b');
  poly('#f8cc76', 0, -60, 10, -28, 0, -7, -10, -28);
  orb(0, -11, 6, '#ffa957');
  const f = (x) => 0.12 * x + sin(t * 2.65 - x * 0.038) * 9 * sin(x * 0.022);
  for (let i = 0; i < 150; i += 3) {
    const h = i > 105 ? 119 - (i - 105) * 1.62 : 119;
    const c = moon ? ['#2c2858', '#473b85', '#7267b2'] : ['#891e33', '#af2c35', '#db5a35'];
    box(i, f(i), 3.55, h, c[1 + Math.round(sin(t * 2.65 - i * 0.038))]);
    box(i, f(i), 3.55, 4, '#f1b564');
    box(i, h + f(i) - 4, 3.55, 4, '#f1b564');
  }
  const cy = 58 + f(66);
  if (moon) {
    orb(65, cy, 31, '#c6fcff');
    orb(77, cy - 10, 27, '#494082');
    poly('#d0ffff', 81, cy - 4, 85, cy + 2, 81, cy + 8, 77, cy + 2);
  } else {
    for (let i = 0; i < 12; i++)
      line(
        '#ffd263',
        4,
        60 + 24 * sin((PI * i) / 6),
        cy + 24 * cos((PI * i) / 6),
        60 + 40 * sin((PI * i) / 6),
        cy + 40 * cos((PI * i) / 6),
      );
    orb(60, cy, 20, '#ffdb75');
  }
  g.restore();
}
function tower(a, x, y, k, moon, front, t, id) {
  const { g, poly, line, box, orb, bloom, wash } = a;
  const d = moon ? '#191834' : '#452235',
    w = moon ? '#534c87' : '#eea467',
    lit = moon ? '#81fedf' : '#ffe8a5',
    roof = moon ? '#373760' : '#a93237',
    trim = moon ? '#9acfdc' : '#fbb351';
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const tall = moon ? 172 : 77 + n(id) * 75;
  box(-43, -245, 86, 270, wash(-244, 6, w, d));
  box(0, -244, 44, 265, d);
  box(3, -244, 21, 262, moon ? '#383664' : '#975057');
  for (const xx of [-43, 36]) box(xx, -200, 6, 222, d);
  for (const yy of [-110, -226, -209]) {
    box(-50, yy, 100, 9, d);
    box(-50, yy, 97, 3, trim);
  }
  for (const wx of [-24, 2, 27])
    for (const wy of [-186, -78]) {
      box(wx - 7, wy, 14, 45, d);
      orb(wx, wy, 7, d, 10);
      if (n(wx * id + wy) < 0.67) {
        box(wx - 3, wy + 1, 6, 29, lit);
        bloom(wx, wy + 19, 24, moon ? '#74e3ff66' : '#ff783882');
      }
    }
  if (moon || id % 3) {
    poly(d, -66, -226, -34, -255, 0, -242 - tall, 35, -255, 66, -226);
    poly(roof, -64, -230, -33, -260, 0, -241 - tall, 7, -231);
    poly(trim, -60, -228, -33, -257, 0, -242 - tall, -24, -258);
    line(trim, 3, 0, -tall - 233, 0, -tall - 273);
    orb(0, -tall - 268, 5, lit);
    if (moon) {
      orb(0, -tall - 269, 15, trim);
      orb(6, -tall - 277, 15, '#373154');
    }
  } else {
    box(-53, -249, 107, 19, d);
    for (let i = 0; i < 5; i++) box(i * 23 - 54, -266, 16, 25, w);
    banner(a, 0, -345, 0.46, t, moon, 1);
  }
  if (front) {
    poly(d, -76, 3, -54, -130, -38, -146, -28, 3);
    poly(w, -76, 0, -54, -130, -45, -135, -58, -11);
    banner(a, 40, -213, 0.48, t + x, moon, 1);
  }
  g.restore();
}
function fortress(a, t, m, base) {
  const { g, poly, box, orb, line, wash } = a;
  const d = m ? '#191a39' : '#45243b',
    w = m ? '#504779' : '#ac5550';
  g.save();
  g.translate(740, base);
  for (let i = -6; i <= 6; i++) {
    const x = i * 118,
      h = n(i + 5) * 76,
      r = 1.25 - 0.107 * Math.abs(i) + n(i + 92) * 0.27;
    tower(a, x, -h, r, m, false, t, i + 10);
  }
  box(-960, -113, 1980, 207, wash(-113, 21, w, d));
  for (let j = -32; j <= 32; j++) box(j * 30, -127, 18, 18, d);
  for (const i of [-552, -335, -122, 124, 337, 550]) tower(a, i, 47, 1.01 - 0.00073 * Math.abs(i), m, true, t, 41 + i);
  g.save();
  g.scale(1.55, 1.3);
  box(-78, -130, 156, 205, w);
  orb(0, -130, 78, w);
  orb(0, -98, 54, d);
  box(-54, -98, 108, 180, d);
  for (let i = 0; i <= 14; i++) {
    const b = (i * PI) / 14;
    line(m ? '#6d698d' : '#d47e53', 10, 61 * cos(b), -101 - 61 * sin(b), 72 * cos(b), -101 - 72 * sin(b));
  }
  box(-83, -149, 166, 8, d);
  box(-80, -155, 160, 6, '#dbb072');
  orb(0, -163, 32, '#221931');
  orb(0, -164, 22, m ? '#b3fcff' : '#ffcf71');
  if (m) orb(8, -171, 21, '#221931');
  else
    for (let i = 0; i < 8; i++)
      line(
        '#ffd275',
        2,
        20 * sin((i * PI) / 4),
        -164 + 20 * cos((i * PI) / 4),
        28 * sin((i * PI) / 4),
        -164 + 28 * cos((i * PI) / 4),
      );
  g.restore();
  g.restore();
}
export function kingdoms(a, t, m) {
  const { g, poly, box, orb, wash } = a;
  g.save();
  g.translate((m ? -1 : 1) * (t - 3.5) * 7, 0);
  fortress(a, t, m, m ? 680 : 613);
  g.restore();
  box(-110, 625, 2020, 405, wash(625, 828, m ? '#676da5' : '#dc8357', '#21172b'));
  for (let i = 0; i < 64; i++) {
    const x = n(13 * i) * 1780,
      y = 639 + n(i) * 95;
    box(x + 16 * sin(i + t), y, 83 * n(i + 55), 2, m ? '#aecaff88' : '#facc8e91');
  }
  for (const j of [-1, 1]) {
    const x = 810 + j * 617 - t * j * 14;
    banner(a, x, 168, 1.43, t + j * 0.54, m, -j);
    poly('#211629', x - 122, 821, x - 72, 546, x + 72, 546, x + 145, 847);
    box(x - 125, 517, 250, 39, '#562c44');
    box(x - 118, 517, 235, 7, '#c97b51');
    flame(a, x, 516, 1.6, t + j, m);
  }
  for (let i = 0; i < 53; i++) {
    const q = (n(i + 17) + t * 0.077) % 1;
    if (m && i % 3 === 0)
      mail(a, n(i) * 1520 + 105 * sin(i + t * 0.54), 829 - q * 790, 0.029 + 0.06 * n(i * 73), i + sin(i + t), false);
    else orb(n(i) * 1680 + sin(t + i) * 34, 686 - q * 551, 1 + n(i) * 3, m ? '#cff8ff' : '#ffd275', 3 + n(2 * i) * 6);
  }
}
export function horizon(a, t) {
  const { g, poly, line, wash, orb } = a;
  for (const [x, side] of [
    [392, false],
    [1240, true],
  ]) {
    g.save();
    g.translate(x, 456);
    g.scale(0.28, 0.28);
    g.translate(-753, 0);
    fortress(a, t, side, 90);
    g.restore();
  }
  for (const d of [-1, 1]) {
    poly(
      '#503247',
      800 + d * 64,
      556,
      800 + d * 114,
      494,
      800 + d * 122,
      466,
      800 + d * 313,
      459,
      800 + d * 664,
      448,
      800 + d * 1030,
      345,
      800 + d * 1080,
      781,
      800,
      758,
    );
    for (let i = 0; i < 47; i++) {
      const x = 800 + d * (181 + i * 19),
        h = n(134 + i) * 91 + 32,
        y = 615 - i * 1.05;
      for (let j = 0; j < 3; j++)
        poly('#261d34', x - 3 - h * 0.14, y - j * h * 0.21, x, y - h * (0.75 + j * 0.21), x + 4 + h * 0.13, y - j * h * 0.21);
    }
  }
  poly(
    '#17162a',
    -140,
    560,
    0,
    566,
    255,
    555,
    561,
    637,
    683,
    636,
    753,
    612,
    851,
    643,
    979,
    615,
    1162,
    673,
    1230,
    613,
    1680,
    526,
    1780,
    999,
    -100,
    996,
  );
  for (const d of [-1, 1]) banner(a, 800 + 529 * d, 266, 1.24, t, d > 0, -d);
  for (let i = 0; i < 103; i++) {
    const x = n(i + 71) * 1960,
      y = 660 + n(i) * 127;
    line('#39203a', 4, x, y, x + 8 * sin(x + t), y - 43 * n(i));
    orb(x, y + 34 - ((i * 77 + t * 19) % 310), 2, '#ffdc86bb');
  }
}
