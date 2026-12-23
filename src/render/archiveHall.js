// A single vaulted chamber, from the manuscript vestibule to the water clock at the head of the nave.
import { state, player, slots } from '../core/state.js';
import { ctx, cam, W, H, stillCanvas } from './canvas.js';
import { craft, sides } from './palaceCraft.js';
import {
  dark,
  edge,
  stone,
  high,
  brass,
  gold,
  white,
  ice,
  lilac,
  place,
  spire,
  stacks,
  clockFace,
  passageBell,
  chain,
  candles,
  sentinel,
  colonnade,
} from './archiveCraft.js';
import { farVault, burialCliff, springsBehind, abyssLights } from './archiveVault.js';
import { seeded } from '../core/math.js';

const { sin, PI } = Math;
let cache;

function outlinePath(hall) {
  const path = new Path2D();
  hall.outline.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

function slab(b, x, y, w, h, r) {
  const c = ['#3f4861', '#444b63', '#43536b', '#4b5569', '#464d68', '#48526a', '#425266', '#414e64'][~~(r() * 8)];
  const l = x + 2,
    u = y + 2,
    d = x + w - 1,
    q = y + h - 1;
  const chip = r() * 6;
  b.poly(b.shade(l, u, w * 0.46, h, '#202f48', c, c), [
    l,
    u + 4,
    l + 6,
    u,
    d - 7,
    u,
    d,
    u + chip,
    d,
    q - 3,
    d - 3,
    q,
    l + 7,
    q,
    l,
    q - 6,
  ]);
  b.line('#758498b0', 1.8, l, q - 6, l, u + 4, l + 6, u, d - 7, u);
  b.line('#141829a6', 2.5, d, u + 4, d, q - 4, d - 3, q, l + 6, q);
  b.line('#253248', 1.5, l + 6, q - 6, d - 7, q - 6, d - 7, u + 8);
  if (r() < 0.53) {
    const m = l + r() * (w - 30),
      n = u + h - 10;
    const shift = r() * 11;
    b.line('#b3c2d72b', 1.2, m, n, m + 12, n - 24, m + shift, n - 31, m + 22, n - 44, m + 11, n - 55);
    b.line('#9bacba24', 1, m + 12, n - 24, m + 23, n - 27, m + 32, n - 32);
  }
  if (r() < 0.11) {
    b.line('#20233ac2', 2, l + 7, u, l + 20, u + 10, l + 15, u + 18, l + 31, u + 26, l + 39, u + 21, l + 45, u + 31);
    b.line('#a7bcc25c', 1, l + 9, u + 1, l + 22, u + 9, l + 17, u + 18, l + 31, u + 24);
  }
  for (let j = 0; j < 3; j++) {
    const a = l + r() * (w - 13) + 3,
      z = u + r() * (h - 16) + 5;
    b.poly('#c8ead50d', [a, z, a + r() * 9, z - r() * 5, a + 8, z, a + 2, z + 2]);
  }
}
function risers(b, y, w, n) {
  for (let j = 0; j < n; j++) {
    const v = y + j * 21;
    b.band(-w, v, w * 2, 20, '#121c33', '#414d6a', '#667992', '#3d5370', '#20283c');
    b.rect('#a3acc191', -w, v + 16, w * 2, 1.4);
    b.rect('#080e2660', -w, v + 19, w * 2, 3);
    for (let x = -w + 19 + j * 62; x < w; x += 116) b.line('#1a213dbb', 1, x, v + 2, x, v + 18);
  }
}
function tablet(b, x, y, scale, angle) {
  place(b, x, y, scale, angle, () => {
    b.rect('#14182a8b', -12, -8, 31, 24);
    b.poly(b.shade(0, -11, 4, 26, '#c2a785', '#8a7d66'), [-14, -11, 15, -11, 15, 4, 8, 11, -14, 11], dark);
    b.poly('#6c5847', [15, 4, 8, 4, 8, 11]);
    for (let i = 0; i < 5; i++) b.line('#71544c', 0.7, -9, i * 3 - 7, 5 + 3 * sin(i), i * 3 - 7);
  });
}
function braid(b, x, y, length, orientation = 0) {
  place(b, x, y, 1, orientation, () => {
    b.bar(-15, 0, 30, length, dark, '#534252', '#796461', '#282c41', dark);
    for (const s of sides) {
      b.line('#b4916e', 2, s * 11, 0, s * 11, length);
      b.line('#eab98287', 1, s * 8, 0, s * 8, length);
    }
    for (let i = 0; i < length - 18; i += 44) {
      b.facet('#25283c', 0, i + 19, 7, 15, '#af8b65', 1);
      b.facet('#b9916e', 0, i + 19, 3, 7);
      b.rect('#ccb58e', -1, i + 36, 2, 4);
    }
  });
}
function weave(b, hall) {
  const { g, line, shape, facet, poly, star, shade } = b;
  // The long sea-green panels give the room its scale without competing with attack markers.
  const r = seeded(42181);
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    for (let i = 0; i < 18; i++) {
      const y = -633 + i * 79;
      const x = 465;
      b.poly('#0e47597f', [x - 73, y, x - 68, y - 58, x + 54, y - 58, x + 69, y], dark, 1.8);
      line('#6074809b', 1, x - 67, y - 5, x - 58, y - 50, x + 52, y - 50, x + 61, y - 5, x - 67, y - 5);
      facet('#7c91887c', x, y - 28, 10, 14);
    }
    braid(b, 378, -655, 1410);
    braid(b, 552, -558, 1252);
    braid(b, 134, -796, 1443);
    for (const y of [-95, 226]) {
      braid(b, 412, y, 710, -PI * 0.5);
      for (let i = 0; i < 5; i++) {
        const x = 469 + i * 147;
        star('#757683', x, y, 20, 4, 0.39, '#232439', 1.8);
        facet('#453a54', x, y, 5, 6, '#b69163', 1.8);
      }
    }
    for (const s2 of sides) {
      g.save();
      g.scale(1, s2);
      // Twin quills inlaid into the tiles. A narrow gap leaves the interactive altar unobstructed.
      shape('#111a3266', 'M77 156Q282 180 344 98L313 382L179 603L143 416Z', '#80706b88', 2);
      shape('#42506488', 'M151 187L264 279L174 492L223 303Z', '#ba955779', 1.5);
      for (let j = 0; j < 10; j++) {
        const x = 123 + j * 15,
          y = 191 + j * 5;
        poly(
          shade(x, y, 66, 85, '#293552', '#57616d', '#26344d'),
          [x, y, x + 37, y + 57, x + 12, y + 162, x + 51, y + 50],
          '#aa8d6c63',
          1.2,
        );
      }
      line('#b99a786e', 3, 183, 524, 310, 295, 310, 172, 157, 179);
      star('#736b66', 215, 462, 22, 4, 0.29, '#21293c', 2);
      facet('#352642', 215, 462, 4, 7);
      g.restore();
    }
    for (let i = 0; i < 80; i++) {
      const x = 1130 - r() * 123,
        y = 8 + r() * 258;
      b.oval('#161f2c60', x, y, r() * 4 + 1, r() * 3 + 0.8);
    }
    for (const [x, y] of [
      [594, -521],
      [819, -404],
      [1070, 13],
      [781, 384],
      [410, 695],
      [230, 955],
      [360, 1461],
      [205, 1631],
      [145, -721],
    ]) {
      for (let j = 0; j < 8; j++) tablet(b, x + r() * 109 - 57, y + r() * 58 - 26, 0.38 + r() * 0.72, r() * 5);
    }
    g.restore();
  }
  // A long runner descends the stepped aisle, wider in the vestibule where the travellers arrive.
  const runner = 'M-125 590L0 679L125 590V1280L196 1352V1700H-196V1352L-125 1280Z';
  shape(shade(-195, 0, 390, 0, '#211831', '#693454', '#532d50', '#643550', '#261c36'), runner, dark, 7);
  shape(null, runner, '#cf905b', 2.5);
  for (const s of sides) {
    g.save();
    g.scale(s, 1);
    line('#daa662', 2, 113, 617, 113, 1285, 184, 1358, 184, 1680);
    for (let i = 0; i < 23; i++) {
      const y = 661 + i * 26;
      facet('#854753', 98, y, 5, 10, '#e1ae75', 1);
      line('#9a5965', 1.2, 79, y - 10, 87, y, 79, y + 10);
    }
    for (let i = 0; i < 10; i++) facet('#b27268', 167, 1381 + i * 28, 7, 10);
    g.restore();
  }
  for (let i = 0; i < 5; i++) {
    const y = 729 + i * 119;
    for (const s of sides)
      line('#d89a647c', 2, s * 80, y, s * 3, y + 51, s * 3, y + 20, s * 37, y, s * 3, y - 20, s * 3, y - 51, s * 80, y);
    star('#c9875f', 0, y, 16, 4, 0.32);
  }
  b.star('#a46358', 0, 1446, 136, 8, 0.41, '#281939', 4);
  b.star('#2c2343', 0, 1446, 123, 8, 0.4, '#d5a373', 2);
  b.star('#734456', 0, 1446, 81, 4, 0.35, '#cc8e5c', 2);
  for (const [x, y] of hall.pillars) {
    b.light(x, y, 158, '#050a24b9', 0.82);
    b.oval('#1316288e', x, y + 36, 73, 112);
    b.oval('#0b101fad', x, y, 78, 54, stone, 2);
    b.oval('#1d243f', x, y, 68, 44, brass, 3);
  }
}

function paving(b, hall, path) {
  const { g, light } = b,
    r = seeded(496840);
  g.save();
  g.clip(path);
  b.rect('#1e223a', -1150, -830, 2300, 2550);
  for (let row = -11; row < 22; row++) {
    const y = row * 80;
    for (let j = -10; j < 10; j++) {
      const x = j * 120;
      if (y > 820 && Math.abs(x) > 610) continue;
      slab(b, x, y, 120, 80, r);
      b.facet('#21233d', x, y, 10, 10, '#53586d', 1.5);
      b.facet(j % 3 === 0 ? '#8b7772' : '#465770', x, y, 4, 4);
    }
  }
  risers(b, -785, 490, 3);
  risers(b, 722, 374, 4);
  risers(b, 1288, 456, 3);
  weave(b, hall);
  b.light(0, 25, 760, '#0e102a85');
  g.strokeStyle = '#090d1e9f';
  g.lineWidth = 87;
  g.stroke(path);
  g.strokeStyle = '#212236ca';
  g.lineWidth = 42;
  g.stroke(path);
  g.strokeStyle = brass;
  g.lineWidth = 27;
  g.stroke(path);
  g.strokeStyle = dark;
  g.lineWidth = 21;
  g.stroke(path);
  g.strokeStyle = '#566777';
  g.lineWidth = 16;
  g.stroke(path);
  for (const s of sides) {
    light(s * 900, -224, 448, '#3bbec557');
    light(s * 390, 740, 432, '#30889f4e');
    light(s * 630, 324, 381, '#6941924b');
    light(s * 313, 1386, 280, '#e9844937');
  }
  light(0, -746, 408, '#90fff94b');
  g.restore();
}

function cloister(b, path, hall) {
  const { g, shade, rect, shape, mirror, line } = b;
  // Exposed joins between the crypts, with fluted copper rivets and tiled marble coping.
  const buttress = (x, y, h, w) => {
    b.bar(x - w, y, w * 2, h, dark, edge, high, edge, dark);
    b.bar(x - w * 0.73, y + 9, w * 1.5, h - 18, dark, edge, stone, dark);
    b.bar(x - w - 6, y - 8, w * 2 + 12, 14, dark, edge, high, edge, dark);
    b.line(gold, 1.3, x - w - 6, y + 2, x + w + 6, y + 2);
  };
  for (const shift of [108, 48, 38, 14, 0]) {
    g.save();
    g.translate(0, shift);
    g.fillStyle =
      shift === 108 ? '#0c1122' : shift === 48 ? '#1b2135' : shift === 38 ? '#303345' : shift === 14 ? '#616170' : dark;
    g.fill(path);
    g.restore();
  }
  for (let i = 0; i < hall.outline.length; i++) {
    const [x, y] = hall.outline[i],
      [a, c] = hall.outline[(i + 1) % hall.outline.length];
    if (a >= x) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(a - x, c - y) / 116));
    b.poly(shade(0, y, 0, 271, '#151d3d', '#0a1434c0', '#11163800'), [x, y, a, c, a, c + 270, x, y + 270]);
    for (let j = 0; j < n; j++) {
      const u = x + ((a - x) * j) / n,
        v = y + ((c - y) * j) / n;
      if (x - a < 160) buttress(u, v, 195, 16);
      else colonnade(b, u, v, (a - x) / n, (c - y) / n / 100);
    }
  }
  // The door behind the traveller opens downwards. Its blind statues frame a flight of stairs.
  b.rect(dark, -158, 1667, 316, 340);
  for (let j = 0; j < 14; j++) {
    const width = 149 - j * 0.9,
      y = 1667 + j * 22;
    b.band(-width, y, width * 2, 21, '#24314d', '#435776', '#687491', '#192647', '#0f1634');
    b.line('#93b1b4', 1.6, -width, y + 14, width, y + 14);
    b.rect('#3f1b39b8', -67, y, 134, 21);
    for (const s of sides) b.line(brass, 2, s * 61, y, s * 61, y + 19);
  }
  b.band(-149, 1667, 298, 326, '#090d1600', '#0d1128ab', '#060918');
  // Floor-to-vault chains and arched book stacks. Keep the central escape path visually clear.
  const shelves = Array.from({ length: 6 }, (_, i) => paper(216, 382, 108, 380, (p) => stacks(p, 735 + i)));
  const stack = (p, i) => blit(p, shelves[i % shelves.length]);
  mirror((s) => {
    for (let j = 0; j < 2; j++) {
      place(b, 337, -830 - j * 323, 1, 0, (p) => stack(p, 138 + j * s));
      for (let i = 0; i < 2; i++) place(b, 556 + i * 191, -568 - j * 331, 1, 0, (p) => stack(p, 521 + i * 107 + j * 13 + s));
    }
    for (let i = 0; i < 2; i++) {
      place(b, 1011, -162 - i * 322, 1.06, 0, (p) => stack(p, 878 + i * 13 + s));
      place(b, 377, 1338 + i * 347, 1, 0, (p) => stack(p, 127 + i * 23 + s));
    }
    place(b, 896, -170, 1.34, 0, spire);
    place(b, 550, -572, 1.13, 0, spire);
    place(b, 796, -562, 1.09, 0, spire);
    place(b, 511, -736, 0.87, 0, spire);
    place(b, 307, 1276, 1, 0, spire);
    place(b, 502, 1386, 1.07, 0, spire);
    place(b, 650, 1492, 1.28, 0, sentinel);
    place(b, 490, 1633, 1.26, 0, spire);
    // The sleeves of a folded stone shroud frame the dial.
    b.bar(41, -1401, 230, 502, dark, edge, stone, edge, dark);
    shape(shade(0, -1370, 0, 583, '#1c1d3a', '#11253c', '#213a51', '#1e1536'), 'M0 -1438L283 -1234L167 -893L0 -817Z', dark, 3);
    shape(
      shade(112, -1400, 145, 16, edge, brass, gold, brass, dark),
      'M0 -1393Q71 -1272 290 -1160L245 -1085Q99 -1213 0 -1393Z',
      dark,
      3,
    );
    for (let j = 0; j < 16; j++) line('#fada911b', 1, 148 + j * 5, -1220 + j * 2, 110 + j * 2, -905);
    place(b, 294, -816, 1.32, 0, spire);
    place(b, 449, -812, 1.17, 0, spire);
    chain(b, 268, -1170, 527, -1004, 152, 0.8);
    chain(b, 440, -1101, 869, -668, 205, 0.67);
    chain(b, 441, -1096, 114, -997, 121, 0.9);
    chain(b, 482, 1119, 627, 728, 86, 0.78);
    chain(b, 938, 329, 1202, 193, 92, 0.9);
    chain(b, 785, 505, 1257, 510, 315, 0.66);
    for (const [x, y] of [
      [632, 698],
      [939, 330],
      [1214, -126],
      [1021, 823],
      [1257, 510],
    ]) {
      b.oval(dark, x, y, 15, 15, brass, 2);
      b.oval(null, x, y + 5, 8, 14, gold, 3);
    }

    // The copper rail descends with the south stair.
    for (let j = 0; j < 5; j++) {
      const y = 871 + 90 * j;
      buttress(301, y, 198, 12);
      line(brass, 2, 268, y, 297, y + 9);
      b.oval(gold, 277, y - 5, 4, 4, dark, 1.8);
    }
  });
  rect(dark, -226, -1028, 452, 238);
  for (let j = 0; j < 7; j++) {
    const w = 267 - j * 17,
      y = -795 - j * 18;
    b.band(-w, y - 18, w * 2, 20, '#181429', '#39425c', '#5c6278', '#1b1f38');
    line(brass, 1.8, -w, y - 3, w, y - 3);
  }
  b.light(0, -1078, 434, '#16c4ce88');
  place(b, 0, -1051, 1.13, 0, clockFace);
  for (const s of sides) {
    place(b, s * 164, -843, 0.7, 0, spire);
    place(b, s * 164, -850, 1.4, 0, (p) => candles(p, 6));
    place(b, s * 236, -812, 1.1, 0, (p) => candles(p, 12));
    place(b, s * 380, -804, 0.9, 0, (p) => candles(p, 10));
    place(b, s * 978, -177, 0.91, 0, (p) => candles(p, 7));
  }
}
const wickPlaces = [
  [239, -795],
  [382, -778],
  [178, -835],
  [800, -526],
  [626, -537],
  [1051, 191],
  [1070, 20],
  [981, -90],
  [839, -344],
  [707, 300],
  [699, -280],
  [755, 470],
  [539, 690],
  [327, 702],
  [242, 876],
  [249, 1183],
  [414, 1404],
  [434, 1612],
  [301, 1647],
];
function baked(plan) {
  const path = outlinePath(plan);
  const b = paper(3072, 3584, 1536, 1550, (b) => {
    burialCliff(b);
    cloister(b, path, plan);
    paving(b, plan, path);
    for (const s of sides) {
      place(b, s * 195, 1916, 0.85, 0, sentinel);
      place(b, s * 381, 1949, 1.29, 0, spire);
      chain(b, s * 215, 1782, s * 387, 1698, 103, 0.86);
      b.oval('#060e24', s * 280, 1812, 49, 8, brass, 2);
      place(b, s * 280, 1812, 0.75, 0, (p) => candles(p, 11));
    }
    for (const s of sides) {
      wickPlaces.forEach(([x, y], i) => {
        const scale = 0.66 + (i % 4) * 0.12;
        const seed = i * 23 + s;
        const px = s * x;
        b.light(px, y - 18, 94, '#ff96366e', 0.78);
        b.light(px, y + 7, 123, '#f78b344c', 0.42);
        place(b, px, y, scale, 0, (p) => candles(p, 4 + (Math.abs(seed) % 5)));
      });
    }
    // Fade distant rock and architecture into the cavern before the edge of the cached image.
    b.g.globalCompositeOperation = 'destination-out';
    const a = '#000000',
      z = '#00000000';
    b.bar(-1536, -1550, 215, 3584, a, z);
    b.bar(1321, -1550, 215, 3584, z, a);
    b.band(-1536, -1550, 3072, 168, a, z);
    b.band(-1536, 1878, 3072, 156, z, a);
  });
  return b;
}

function paper(w, h, x, y, paint) {
  const c = stillCanvas(w, h),
    g = c.getContext('2d');
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.translate(x, y);
  paint(craft(g));
  return { c, x, y };
}
// Painting it all is a long frame and takes 50 MB. A party that falls and walks back in is there within a minute or two.
const HOLD = 60000;
function useHall(hall) {
  if (!cache) {
    cache = {
      tile: paper(1356, 1632, 678, 816, (b) => {
        b.g.scale(0.6, 0.6);
        farVault(b);
      }),
      art: baked(hall),
      pillar: paper(188, 381, 94, 357, spire),
      bells: hanging.map(([, v, z, , anchor]) => {
        const drop = (v - anchor) / z;
        return paper(152, Math.ceil(drop) + 50, 76, drop + 16, (b) => {
          chain(b, 0, -drop, 0, -115, 0, 1);
          passageBell(b);
        });
      }),
      used: true,
    };
    const release = () => {
      if (!cache.used) cache = undefined;
      else {
        cache.used = false;
        setTimeout(release, HOLD);
      }
    };
    setTimeout(release, HOLD);
  }
  cache.used = true;
  return cache;
}
function blit(b, p) {
  b.g.drawImage(p.c, -p.x, -p.y);
}
function movingDial(b, t, phase) {
  const { oval, star, shape, light, rect, line, facet } = b;
  const speed = [0.28, 0.69, 1.08, 1.45, 0.25][phase] || 0.28;
  const paint = phase === 3 ? lilac : phase === 4 ? gold : ice;
  const turn = t * speed;
  // Sand drifts upwards when the clock reverses.
  place(b, 0, 0, 1, phase === 3 ? PI : 0, () => {
    shape(paint + 'bd', 'M-30 -41H30Q27 -31 2 -17L0 -5L-3 -18Q-27 -31 -30 -41Z');
    shape(paint + 'da', 'M-35 51H35L26 36L0 26L-23 36Z');
    line(paint, 1, -26, -41, 26, -41);
    for (let i = 0; i < 14; i++) {
      const k = (turn * 0.92 + i / 14) % 1;
      const x = sin(i * 17) * (0.4 + 2.2 * k);
      rect(white, x, -18 + k * 49, 1.6, 3.2);
    }
    light(0, 25, 38, paint + '84');
  });
  place(b, 0, 0, 1, turn * 0.12, () => {
    for (const r of [-1, 1]) {
      star(paint, 0, 110 * r, 8, 4);
      line(gold, 1.5, 0, 110 * r, 0, 87 * r);
      facet(gold, 0, 91 * r, 4, 10);
    }
  });
  place(b, 0, 0, 1, -turn * 0.3, () => {
    oval(null, 0, 0, 139, 139, paint + 'ba', 1);
    b.ring(139, 8, () => facet(paint, 0, 0, 2.5, 6));
  });
}

function overWater(b, hall, phase, t, visible, tile) {
  const { g, rect } = b;
  const x = cam.x + W * 0.5 - hall.x,
    y = cam.y + H * 0.5 - hall.y;
  rect('#0a0e22', cam.x - hall.x - 10, cam.y - hall.y - 10, W + 20, H + 20);
  const xx = x * 0.81,
    yy = 465 + (y - 465) * 0.61;
  // The buried skyline follows only part of the camera movement. Zoom does not displace it.
  const w = Math.max(2260, W + 620),
    h = Math.max(2720, H + 1230);
  g.drawImage(tile.c, xx - w * 0.5, yy - h * 0.5, w, h);
  springsBehind(b, t, x * 0.038, (y - 216) * 0.03, visible);
  abyssLights(b, t, phase, x * 0.13, (y - 456) * 0.08, visible);
}
// The suspension points lie beneath the marble lip or on the distant span.
const hanging = [
  [632, 988, 1.09, 0.64, 698],
  [939, 690, 0.83, 0.9, 330],
  [1214, 233, 1.12, 0.59, -126],
  [1021, 1059, 0.56, 1.14, 823],
];
function bellRow(b, t, phase, visible, data) {
  const tint = phase === 3 ? '#cf8eff' : phase === 4 ? gold : ice;
  for (const s of sides) {
    for (let i = 0; i < hanging.length; i++) {
      const [u, v, z, period, anchor] = hanging[i];
      const x = s * u;
      if (!visible(x - 186, v - 508, x + 186, v + 68)) continue;
      const angle = sin(t * period + u * s) * ([0.036, 0.071, 0.09, 0.13, 0.035][phase] || 0.036);
      place(b, x, anchor, z, angle, () => {
        b.g.translate(0, (v - anchor) / z);
        b.light(0, -45, 135, tint + '29');
        blit(b, data.bells[i]);
        b.light(0, -48, 24, tint + 'ae');
        b.star(tint, 0, -48, 6 + sin(t * 1.35), 4);
      });
    }
  }
}

function driftingLeaves(b, t, phase, visible) {
  const tone = phase === 3 ? '#d796ff' : phase === 4 ? '#ffdc8b' : ice;
  const { g, rect, poly, line } = b;
  for (let i = 0; i < 116; i++) {
    const x = sin(i * 48.67) * 1040 + 22 * sin(t * 0.58 + i),
      y = 467 + sin(i * 38.2) * 1170 + 38 * sin(t * 0.6 + i * 5);
    if (!visible(x - 20, y - 36, x + 25, y + 12)) continue;
    const a = sin(i * 21 + t * 0.98);
    const alpha = 0.31 + 0.28 * sin(i * 4 + t);
    g.globalAlpha = alpha;
    if (i % 3 === 0) {
      place(b, x, y, 0.5 + 0.25 * a, 0.42 * sin(i + t), () => {
        const h = sin(i + t * 0.87) * 8;
        poly('#ffe1ae', [-9, -h, 0, -h - 4, 9, -h, 9, h, 0, h - 3, -9, h]);
        line(brass, 1, 0, -h - 4, 0, h - 3);
      });
    } else {
      rect(tone, x, y, 2, 2);
      if (i % 11 === 0) b.star(tone, x, y, 4 + a * 2, 4);
    }
  }
  g.globalAlpha = 1;
}
function candleGlow(b, t, phase, visible) {
  const tint = phase === 3 ? '#ffd5dc' : phase === 4 ? '#fff8af' : '#ffdca3';
  for (const s of sides) {
    wickPlaces.forEach(([x, y], i) => {
      const px = x * s;
      if (!visible(px - 70, y - 90, px + 70, y + 20)) return;
      const u = sin(t * 3.2 + i) + sin(t * 7.9 - i);
      b.light(px, y - 21, 35 + u * 1.6, tint + '6a', 0.8 + u * 0.05);
      b.oval(tint + 'bd', px - 5, y - 22, 1.4, 3.6 + u * 0.5, null, 1, u * 0.14);
    });
  }
}

export function drawArchiveFloor(hall, phase) {
  const data = useHall(hall),
    t = state.time;
  const b = craft(ctx);
  const l = cam.x - hall.x,
    top = cam.y - hall.y;
  const visible = (x, y, x2, y2) => x2 >= l && y2 >= top && x <= l + W && y <= top + H;
  ctx.save();
  ctx.translate(hall.x, hall.y);
  // Skip the entire panorama at close range in the nave.
  if (l < -784 || l + W > 784 || top < -565 || top + H > 527) overWater(b, hall, phase, t, visible, data.tile);
  blit(b, data.art);
  if (visible(-225, -1238, 225, -889)) place(b, 0, -1051, 1.13, 0, (p) => movingDial(p, t, phase));
  bellRow(b, t, phase, visible, data);
  candleGlow(b, t, phase, visible);
  driftingLeaves(b, t, phase, visible);
  ctx.restore();
}

export function archiveObjects(hall, phase, enqueue) {
  const { pillar } = useHall(hall),
    t = state.time;
  const tone = phase === 3 ? lilac : phase === 4 ? gold : ice;
  for (const [u, v] of hall.pillars) {
    const x = u + hall.x,
      y = v + hall.y;
    if (x + 120 < cam.x || x - 120 > cam.x + W || y + 40 < cam.y || y - 350 > cam.y + H) continue;
    enqueue(y, () => {
      ctx.save();
      ctx.translate(x, y);
      // Do not hide any party member or cover a critical telegraph behind a tall obelisk.
      const behind = (a) => Math.abs(a.x - x) < 110 && a.y < y + 39 && a.y > y - 378;
      if (behind(player) || slots.some((s) => behind(s.avatar))) ctx.globalAlpha *= 0.24;
      else if (phase > 0 && phase < 4) ctx.globalAlpha *= 0.68;
      ctx.drawImage(pillar.c, -pillar.x, -pillar.y);
      const b = craft(ctx);
      b.light(0, -207, 63 + 10 * sin(t * 1.9 + u + v), tone + '79');
      b.star(tone, 0, -207, 11 + 2 * sin(t * 3 + v), 4, 0.14);
      if (phase > 1) {
        b.light(0, -337, 38, tone + '7a');
        b.star(tone, 0, -338, 7 + sin(t + u), 4, 0.18);
      }
      ctx.restore();
    });
  }
}
