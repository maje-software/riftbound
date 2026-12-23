// Behind the walkable floors: a drowned cathedral, a cavern in an ancient root and a working furnace.
import { ctx as g, cam, W, H, inView } from './canvas.js';
import { line as l, shape as p, oval as o } from './horses.js';
import { glow } from './landscape.js';
import { hash2 as rand } from '../core/math.js';
import { state } from '../core/state.js';
import { rooms, wings } from '../world/annexes.js';
import { gather, still } from './battlePaint.js';
const tau = Math.PI * 2,
  ink = '#101122',
  light = '#ffdb90';
function stroke(c, w, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
function bezier(c, w, ...a) {
  g.beginPath();
  g.moveTo(a[0], a[1]);
  g.bezierCurveTo(...a.slice(2));
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
const trim = '#49727e',
  aqua = '#55dbce',
  bronze = '#a97749';
// What stands still is a kept picture. Only the bell, the light in the windows and the ripples at its foot move.
function bellTower(x, y, s, variant, t) {
  if (!inView(x, y - 165 * s, 175 * s, 200 * s)) return;
  const belled = variant % 3 === 0;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  still('deep:tower ' + belled, 270, 390, 362, () => towerStone(belled));
  if (belled) {
    g.save();
    g.translate(0, -161);
    g.rotate(Math.sin(t * 0.9 + x) * 0.19);
    still('deep:bell', 104, 96, 4, () => {
      p('#664232', [-44, 68], [-29, 47], [-24, 18], [-10, 7], [10, 7], [24, 18], [29, 47], [44, 68]);
      p('#cc9058', [-29, 61], [-18, 19], [0, 10], [-2, 42], [20, 61]);
      l(light, 6, [-45, 67], [44, 67]);
      o(0, 77, 10, 10, bronze);
    });
    g.restore();
    glow(0, -88, 67, '#fff2a1', 0.26);
  } else glow(0, -135, 155, aqua, 0.28 + 0.06 * Math.sin(t + x));
  const ripples = gather();
  for (let j = 0; j < 5; j++) ripples.line('#79d7d979', 2, -102 + j * 12, 6 + j * 6, 41 + Math.sin(t + j) * 35, 6 + j * 6);
  ripples.draw();
  g.restore();
}
function towerStone(belled) {
  g.lineCap = 'butt';
  // Half-submerged stepped foundations and twin buttresses.
  for (let k = 0; k < 3; k++) {
    const w = 128 - 12 * k,
      v = -12 * k;
    p(ink, [-w, v], [-w, v - 14], [w, v - 14], [w, v], [0, v + 10]);
    l(trim, 3, [-w, v - 10], [0, v], [w, v - 10]);
  }
  p('#152a43', [-87, -28], [-84, -176], [0, -294], [84, -176], [87, -28]);
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    p('#27405a', [61, -26], [62, -207], [86, -176], [97, -28]);
    p('#446574', [86, -26], [82, -230], [93, -198], [103, -28]);
    p(ink, [58, -188], [81, -286], [98, -190], [83, -165]);
    p(trim, [81, -270], [94, -194], [81, -185]);
    l(bronze, 4, [59, -182], [79, -169], [104, -185]);
    for (let k = 0; k < 5; k++) l('#16293d', 3, [61, -58 - 24 * k], [85, -51 - 24 * k], [99, -59 - 24 * k]);
    g.restore();
  }
  p('#071b30', [-60, -32], [-58, -168], [-27, -222], [0, -255], [27, -222], [58, -168], [60, -32]);
  l(bronze, 5, [-59, -33], [-60, -170], [-29, -222], [0, -258], [29, -222], [60, -170], [59, -33]);
  l('#7fb5bb', 6, [-108, -158], [0, -303], [108, -158]);
  p('#284559', [-100, -153], [0, -296], [109, -151], [0, -263]);
  l(trim, 4, [0, -276], [0, -344]);
  o(0, -346, 8, 10, bronze);
  if (belled) l('#b08350', 5, [0, -224], [0, -142]);
  else {
    for (let j = -2; j <= 2; j++) {
      const u = j * 18,
        v = -151 + Math.abs(j) * 9;
      p(j % 2 ? '#237192' : '#37aca6', [u - 7, -44], [u - 7, v + 15], [u, v], [u + 7, v + 15], [u + 7, -44]);
      p('#98fbdc8e', [u - 5, -54], [u, v + 29], [u + 5, -72]);
      l('#11283f', 4, [u - 9, -92], [u, -109], [u + 9, -92]);
    }
    o(0, -180, 34, 34, '#143552');
    stroke(bronze, 4, 0, -180, 35);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      o(Math.cos(a) * 18, -180 + Math.sin(a) * 18, 11, 6, j % 2 ? aqua : '#4694cb', a);
    }
    o(0, -180, 7, 7, light);
  }
}
function undersea(x, y, t) {
  // Long arches stagger across the water, sinking into reflection.
  for (let i = -3; i <= 3; i++) {
    const u = x + i * 303,
      v = y - 218 + (i % 2) * 47;
    if (inView(u, v - 45, 180, 125)) {
      g.save();
      g.translate(u, v);
      still('deep:arch', 360, 250, 170, () => {
        g.lineCap = 'butt';
        for (const [color, w] of [
          ['#081725', 48],
          ['#315166', 28],
          ['#0b3247', 12],
        ])
          bezier(color, w, -152, 48, -120, -196, 120, -196, 152, 48);
      });
      g.restore();
    }
    if (i % 2 === 0) bellTower(u, v + 28, 0.69, i + 6, t);
  }
  // Broken pillars: far enough apart to share one path per colour.
  const pillars = gather();
  for (let k = 0; k < 13; k++) {
    const u = x - 770 + k * 138,
      v = y + 381 + rand(x, k) * 187,
      h = 100 + rand(k, x) * 155;
    if (!inView(u, v - h / 2, 75, h / 2 + 40)) continue;
    pillars.patch('#0a1f34', u - 38, v, u - 23, v - h, u + 11, v - h - 22, u + 39, v);
    pillars.line('#2e5065', 9, u + 12, v - 9, u + 11, v - h - 18, u - 18, v - h);
    pillars.line('#6ea296', 4, u - 26, v - h + 9, u + 15, v - h - 4);
    for (let j = 0; j < 5; j++) pillars.line('#9bffe94d', 2, u - 54 + Math.sin(t + j) * 18, v + j * 7, u + 45, v + j * 7);
  }
  pillars.draw();
}
// The lamps are drawn up to twice their size, so the picture is twice as fine.
const FINE = 2;
function bulb(x, y, s, k, t) {
  if (!inView(x, y, 100 * s)) return;
  const fire = k % 3 ? '#ff992d' : '#46ffcf';
  g.save();
  g.translate(x, y);
  g.scale(s / FINE, s / FINE);
  g.rotate(0.14 * Math.sin(t * 1.6 + k));
  still('deep:lamp ' + fire, 192 * FINE, 192 * FINE, 96 * FINE, () => {
    g.scale(FINE, FINE);
    g.lineCap = 'butt';
    l('#42283b', 4, [0, -90], [0, -29]);
    l('#bf7e52', 1, [2, -82], [2, -31]);
    for (let j = 0; j < 3; j++) stroke('#96604b', 2, 0, -67 + 12 * j, 5);
    glow(0, 0, 93, fire, 0.63);
    p('#6b3234', [-28, -20], [0, -38], [27, -20], [19, 19], [0, 32], [-19, 19]);
    p(fire, [-22, -19], [0, -26], [21, -19], [14, 16], [0, 25], [-14, 16]);
    p('#fff9c8', [0, -26], [10, -12], [6, 15], [0, 24], [-8, 9], [-6, -18]);
    l('#401a29', 4, [-24, -6], [0, 6], [24, -6]);
    l('#401a29', 3, [0, -21], [0, 22]);
    p('#643234', [-32, -17], [-16, -32], [0, -43], [16, -32], [32, -17]);
    l(light, 3, [-30, -18], [0, -28], [30, -18]);
    o(0, 31, 9, 6, '#a04c3b');
    l('#ce6b42', 6, [0, 34], [0, 50]);
  });
  g.restore();
}
function roots(x, y, t) {
  for (let i = -4; i <= 4; i++) {
    const u = x + i * 221,
      v = y + 78 * Math.sin(i * 4),
      d = i % 2 ? 1 : -1;
    if (inView(u + 50 * d, v - 43, 190, 545)) {
      g.save();
      g.translate(u, v);
      still('deep:root ' + d, 460, 1078, 582, () => root(d));
      g.restore();
    }
    if (i % 3 !== 0) bulb(u - 70, v - 115 + rand(i, x) * 170, 1 + rand(x, i) * 0.85, i + 9, t);
  }
}
function root(d) {
  g.lineCap = 'butt';
  for (const [col, w, off] of [
    ['#120f21', 129, 0],
    ['#472139', 104, 0],
    ['#744139', 39, -17],
    ['#ae6141', 7, -32],
    ['#23152a', 12, 19],
  ])
    bezier(col, w, off, -582, off - d * 107, -155, off + d * 237, -92, off + d * 105, 495);
  for (let k = 0; k < 10; k++) {
    const z = d * (k * 10 - 45),
      b = -k * 35 - 70;
    p(k % 2 ? '#345b48' : '#618354', [z, b], [z + 27 * d, b - 31], [z + 47 * d, b - 40], [z + 25 * d, b - 2]);
    l('#a6b668', 1, [z, b], [z + 37 * d, b - 31]);
  }
}
function flume(x, y, t) {
  for (let j = 0; j < 4; j++) {
    const v = y - 340 + 220 * j;
    if (!inView(x, v, 750, 145)) continue;
    for (const [tint, w] of [
      ['#0c0b18', 113],
      ['#7e3532', 79],
      ['#de4722', 57],
      ['#ff941e', 37],
    ]) {
      l(tint, w, [x - 720, v - 66], [x - 466, v + 54], [x + 73, v - 35], [x + 408, v + 33], [x + 742, v - 44]);
    }
    for (let k = 0; k < 14; k++) {
      const u = x - 650 + 100 * k;
      if (!inView(u, v - 40, 35, 105)) continue;
      g.save();
      g.translate(u, v);
      g.rotate(0.14 * Math.sin(u + j));
      still('deep:post', 20, 204, 140, () => {
        g.lineCap = 'butt';
        g.fillStyle = ink;
        g.fillRect(-8, -138, 16, 197);
        l('#704042', 6, [-1, -128], [-1, 62]);
        for (let n = 0; n < 4; n++) o(-1, -110 + n * 46, 4, 4, '#ad6861');
      });
      g.restore();
    }
  }
  for (let k = -2; k <= 2; k++) {
    const u = x + k * 388,
      v = y + 285 * Math.cos(k * 2);
    if (inView(u - 30, v - 60, 220, 240)) press(u, v, 22 * Math.sin(t * 1.8 + u));
  }
}
// A gantry with its bellows: only their top edge moves, `shift` down.
function press(x, y, shift) {
  g.save();
  g.translate(x, y);
  still('deep:gantry', 400, 420, 296, () => {
    g.lineCap = 'butt';
    for (const [c, w] of [
      [ink, 62],
      ['#713737', 48],
      ['#cd703b', 9],
    ])
      l(c, w, [-190, -260], [0, -260], [0, 118]);
    for (let i = 0; i < 5; i++) {
      l(ink, 13, [-36, -240 + i * 56], [36, -240 + i * 56]);
      l('#a05b40', 5, [-36, -245 + i * 56], [36, -245 + i * 56]);
    }
  });
  p('#392331', [-125, 102], [-109, -116 + shift], [105, -116 + shift], [127, 103]);
  l('#ad6747', 6, [-123, 101], [-106, -113 + shift], [106, -113 + shift], [123, 101]);
  const bars = gather();
  for (let i = -3; i <= 3; i++) {
    bars.line(ink, 19, 26 * i, -51 + shift, 26 * i, 56);
    bars.line('#ff711d', 10, 26 * i, -45 + shift, 26 * i, 52);
    bars.line('#fff988', 7, 26 * i, -22 + shift, 26 * i, 52);
  }
  bars.draw();
  glow(0, 15, 189, '#f45413', 0.48);
  g.restore();
}
function mushroom(x, y, wide) {
  g.save();
  g.translate(x, y);
  g.scale(wide / 16, 1);
  still('deep:mushroom', 40, 56, 48, () => {
    g.lineCap = 'butt';
    l('#8574aa', 6, [0, 0], [3, -22]);
    o(0, -27, 16, 12, '#745dc6');
    o(0, -22, 17, 5, '#b69be6');
    o(-5, -29, 5, 3, '#dcfff7');
  });
  g.restore();
}
export function depths(key) {
  const t = state.time;
  g.save();
  g.fillStyle = { mine: '#301421', belfry: '#0c263f', warren: '#140d24' }[key];
  g.fillRect(cam.x - 2, cam.y - 2, W + 4, H + 4);
  for (const a of rooms[key]) {
    if (!inView(a.x, a.y, 1700)) continue;
    const { x, y } = a;
    if (key === 'belfry') {
      undersea(x, y - 701, t);
      undersea(x, y + 913, t);
      for (let j = -1; j <= 1; j += 2) bellTower(x + 548 * j, y - 352, 0.93, a.i + (j + 1), t);
    } else if (key === 'warren') {
      roots(x, y - 668, t);
      roots(x, y + 793, t);
    } else {
      flume(x, y - 672, t);
      flume(x, y + 737, t);
    }
  }
  // The floors are painted next. What would lie wholly under one is left out; the rest of a colour is one stroke.
  const floors = [...rooms[key], ...wings[key]].filter((h) => inView(h.x, h.y, h.r)),
    marks = [new Path2D(), new Path2D()],
    fish = new Path2D();
  for (let i = Math.floor((cam.x - 90) / 96); i < (cam.x + W + 90) / 96; i++) {
    for (let j = Math.floor((cam.y - 148) / 120); j < (cam.y + H + 148) / 120; j++) {
      const x = i * 96 + rand(i, j) * 96,
        y = j * 120 + rand(j, i) * 120;
      if (floors.some((h) => Math.hypot(x + 20 - h.x, y + 10 - h.y) < h.r - 132)) continue;
      const a = rand(i + j, j),
        q = t * 1.3 + a * tau;
      if (key === 'belfry') {
        for (let k = 0; k < 7; k++) {
          const u = x + rand(i + k, j) * 82,
            v = y + k * 7;
          marks[k % 2].moveTo(u + Math.sin(q + k) * 13, v);
          marks[k % 2].lineTo(u + 17 + rand(i, k) * 21, v);
        }
        if (a < 0.18)
          for (let n = 0; n < 3; n++) {
            const u = x + Math.sin(q * 0.6) * 41 + n * 12,
              v = y + n * 13;
            fish.moveTo(u + 13, v);
            fish.ellipse(u, v, 13, 5, 0, 0, tau);
            fish.moveTo(u + 7, v);
            fish.lineTo(u + 23, v - 6);
            fish.lineTo(u + 22, v + 6);
          }
      } else if (key === 'warren') {
        if (a > 0.72) bulb(x, y, 0.77 + a * 0.29, i + j, t);
        if (a < 0.39) {
          glow(x, y, 84, '#7f50c5', 0.38);
          for (let k = 0; k < 5; k++) {
            mushroom(x + rand(i, k) * 63 - 20, y + rand(j, k) * 42, 11 + a * 22);
          }
        }
      } else {
        const h = (t * 52 + rand(i + j, j) * 122) % 122,
          sparks = marks[a < 0.5 ? 0 : 1];
        sparks.moveTo(x, y + 70 - h);
        sparks.lineTo(x + 2, y + 62 - h);
      }
    }
  }
  if (key !== 'warren') {
    g.lineWidth = key === 'belfry' ? 2 : 1.5;
    for (const [n, colour] of (key === 'belfry' ? ['#248fdc49', '#52e8cc39'] : ['#ff7216', '#ffda5e']).entries()) {
      g.strokeStyle = colour;
      g.stroke(marks[n]);
    }
    g.fillStyle = '#051a2a';
    g.fill(fish);
  }
  g.restore();
}
// Unique entry landmarks stand just beyond the playfield rather than across the combat lanes.
export function monument(key, h) {
  const { x, y, r, i } = h,
    t = state.time;
  if (!inView(x, y, r + 450)) return;
  if (key === 'belfry') {
    bellTower(x + (i === 1 ? -225 : 142), y - r + 18, 0.89, i, t);
  } else if (key === 'warren') {
    for (let k of [-1, 1]) {
      const u = x + k * 271,
        v = y - r + 60;
      if ((i === 1 || i === 2) && k === i * 2 - 3) continue;
      l('#31192a', 6, [u - 91, v - 126], [u, v - 77], [u + 91, v - 118]);
      bulb(u, v - 34, 1.12, i, t);
    }
  } else {
    for (let k = -1; k <= 1; k++) {
      const u = x + 135 * k,
        v = y - r + 15 * k * k;
      g.save();
      g.translate(u, v);
      const h = 102 + 44 * Math.sin(t * 2.5 + k * 4.8);
      l(ink, 31, [0, -180], [0, -h + 6]);
      l('#a56750', 17, [0, -180], [0, -h + 6]);
      p(ink, [-59, -h - 12], [59, -h - 12], [49, -h + 16], [-49, -h + 16]);
      p('#ac6344', [-51, -h - 8], [50, -h - 8], [42, -h + 9], [-44, -h + 9]);
      l('#ffc569', 4, [-50, -h + 8], [50, -h + 8]);
      if (h < 72) glow(0, -h, 90, '#ff8120', 0.56);
      g.restore();
    }
  }
}
