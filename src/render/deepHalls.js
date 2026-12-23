// Behind the walkable floors: a drowned cathedral, a cavern in an ancient root and a working furnace.
import { ctx as g, cam, W, H } from './canvas.js';
import { line as l, shape as p, oval as o } from './horses.js';
import { glow } from './landscape.js';
import { hash2 as rand } from '../core/math.js';
import { state } from '../core/state.js';
import { rooms, wings } from '../world/annexes.js';
const tau = Math.PI * 2,
  ink = '#101122',
  light = '#ffdb90';
export const inView = (x, y, r) => x > cam.x - r && x < cam.x + W + r && y > cam.y - r && y < cam.y + H + r;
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
function bellTower(x, y, s, variant, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const trim = '#49727e',
    aqua = '#55dbce',
    bronze = '#a97749';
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
  if (variant % 3 === 0) {
    l('#b08350', 5, [0, -224], [0, -142]);
    g.save();
    g.translate(0, -161);
    g.rotate(Math.sin(t * 0.9 + x) * 0.19);
    p('#664232', [-44, 68], [-29, 47], [-24, 18], [-10, 7], [10, 7], [24, 18], [29, 47], [44, 68]);
    p('#cc9058', [-29, 61], [-18, 19], [0, 10], [-2, 42], [20, 61]);
    l(light, 6, [-45, 67], [44, 67]);
    o(0, 77, 10, 10, bronze);
    g.restore();
    glow(0, -88, 67, '#fff2a1', 0.26);
  } else {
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
    glow(0, -135, 155, aqua, 0.28 + 0.06 * Math.sin(t + x));
  }
  for (let j = 0; j < 5; j++) l('#79d7d979', 2, [-102 + j * 12, 6 + j * 6], [41 + Math.sin(t + j) * 35, 6 + j * 6]);
  g.restore();
}
function undersea(x, y, t) {
  // Long arches stagger across the water, sinking into reflection.
  for (let i = -3; i <= 3; i++) {
    const u = x + i * 303,
      v = y - 218 + (i % 2) * 47;
    if (!inView(u, v, 430)) continue;
    for (const [color, w] of [
      ['#081725', 48],
      ['#315166', 28],
      ['#0b3247', 12],
    ])
      bezier(color, w, u - 152, v + 48, u - 120, v - 196, u + 120, v - 196, u + 152, v + 48);
    if (i % 2 === 0) bellTower(u, v + 28, 0.69, i + 6, t);
  }
  for (let k = 0; k < 13; k++) {
    const u = x - 770 + k * 138,
      v = y + 381 + rand(x, k) * 187;
    if (!inView(u, v, 220)) continue;
    const h = 100 + rand(k, x) * 155;
    p('#0a1f34', [u - 38, v], [u - 23, v - h], [u + 11, v - h - 22], [u + 39, v]);
    l('#2e5065', 9, [u + 12, v - 9], [u + 11, v - h - 18], [u - 18, v - h]);
    l('#6ea296', 4, [u - 26, v - h + 9], [u + 15, v - h - 4]);
    for (let j = 0; j < 5; j++) l('#9bffe94d', 2, [u - 54 + Math.sin(t + j) * 18, v + j * 7], [u + 45, v + j * 7]);
  }
}
function bulb(x, y, s, k, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.rotate(0.14 * Math.sin(t * 1.6 + k));
  l('#42283b', 4, [0, -90], [0, -29]);
  l('#bf7e52', 1, [2, -82], [2, -31]);
  for (let j = 0; j < 3; j++) stroke('#96604b', 2, 0, -67 + 12 * j, 5);
  const fire = k % 3 ? '#ff992d' : '#46ffcf';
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
  g.restore();
}
function roots(x, y, t) {
  for (let i = -4; i <= 4; i++) {
    const u = x + i * 221,
      v = y + 78 * Math.sin(i * 4);
    if (!inView(u, v, 720)) continue;
    const d = i % 2 ? 1 : -1;
    for (const [col, w, off] of [
      ['#120f21', 129, 0],
      ['#472139', 104, 0],
      ['#744139', 39, -17],
      ['#ae6141', 7, -32],
      ['#23152a', 12, 19],
    ]) {
      bezier(col, w, u + off, v - 582, u + off - d * 107, v - 155, u + off + d * 237, v - 92, u + off + d * 105, v + 495);
    }
    for (let k = 0; k < 10; k++) {
      const z = u + d * (k * 10 - 45),
        b = v - k * 35 - 70;
      p(k % 2 ? '#345b48' : '#618354', [z, b], [z + 27 * d, b - 31], [z + 47 * d, b - 40], [z + 25 * d, b - 2]);
      l('#a6b668', 1, [z, b], [z + 37 * d, b - 31]);
    }
    if (i % 3 !== 0) bulb(u - 70, v - 115 + rand(i, x) * 170, 1 + rand(x, i) * 0.85, i + 9, t);
  }
}
function flume(x, y, t) {
  for (let j = 0; j < 4; j++) {
    const v = y - 340 + 220 * j;
    if (!inView(x, v, 950)) continue;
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
      g.save();
      g.translate(u, v);
      g.rotate(0.14 * Math.sin(u + j));
      g.fillStyle = ink;
      g.fillRect(-8, -138, 16, 197);
      l('#704042', 6, [-1, -128], [-1, 62]);
      for (let n = 0; n < 4; n++) o(-1, -110 + n * 46, 4, 4, '#ad6861');
      g.restore();
    }
  }
  for (let k = -2; k <= 2; k++) {
    const u = x + k * 388,
      v = y + 285 * Math.cos(k * 2);
    if (!inView(u, v, 510)) continue;
    const shift = 22 * Math.sin(t * 1.8 + u);
    for (const [c, w] of [
      [ink, 62],
      ['#713737', 48],
      ['#cd703b', 9],
    ])
      l(c, w, [u - 190, v - 260], [u, v - 260], [u, v + 118]);
    for (let i = 0; i < 5; i++) {
      l(ink, 13, [u - 36, v - 240 + i * 56], [u + 36, v - 240 + i * 56]);
      l('#a05b40', 5, [u - 36, v - 245 + i * 56], [u + 36, v - 245 + i * 56]);
    }
    p('#392331', [u - 125, v + 102], [u - 109, v - 116 + shift], [u + 105, v - 116 + shift], [u + 127, v + 103]);
    l('#ad6747', 6, [u - 123, v + 101], [u - 106, v - 113 + shift], [u + 106, v - 113 + shift], [u + 123, v + 101]);
    for (let i = -3; i <= 3; i++) {
      const v1 = v - 51 + shift,
        v2 = v + 56;
      l(ink, 19, [u + 26 * i, v1], [u + 26 * i, v2]);
      l('#ff711d', 10, [u + 26 * i, v1 + 6], [u + 26 * i, v2 - 4]);
      l('#fff988', 7, [u + 26 * i, v1 + 29], [u + 26 * i, v2 - 4]);
    }
    glow(u, v + 15, 189, '#f45413', 0.48);
  }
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
            const u = x + rand(i, k) * 63 - 20,
              v = y + rand(j, k) * 42;
            l('#8574aa', 6, [u, v], [u + 3, v - 22]);
            o(u, v - 27, 11 + a * 22, 12, '#745dc6');
            o(u, v - 22, 12 + a * 22, 5, '#b69be6');
            o(u - 5, v - 29, 5, 3, '#dcfff7');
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
