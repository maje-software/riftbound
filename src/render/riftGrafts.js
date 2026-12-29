// The roots have grown through living trees. The tree and its long shadow use the same altered silhouette.
import { SOUTHLANDS } from '../core/constants.js';
import { hash2, seeded } from '../core/math.js';
import { state } from '../core/state.js';
import { isBreached } from '../world/breach.js';
import { stillCanvas } from './canvas.js';
import { shelf } from './pictures.js';

// Soil, dark bark, outer bark, planes facing the sky, living edges, exposed sap, hottest core.
export const scars = {
  plains: ['#481e37', '#281527', '#653545', '#a15447', '#dc6642', '#ffad4b', '#ffefd0'],
  forest: ['#23173a', '#151427', '#402643', '#644667', '#457d7a', '#75fab1', '#efff91'],
  abyss: ['#2a1327', '#210e24', '#572746', '#ab3c60', '#ca6277', '#ff798a', '#ffe1d0'],
  shadow: ['#160d2a', '#120c26', '#30234f', '#644884', '#8e56af', '#c06cff', '#f8b5ff'],
  pale: ['#2a375f', '#14172b', '#233554', '#526388', '#75bbdc', '#71eeff', '#edfffc'],
  glass: ['#382552', '#261737', '#6c3553', '#bd6961', '#e9907d', '#ffbdb6', '#fff8bf'],
  spore: ['#241240', '#1b122b', '#472147', '#933875', '#db519d', '#ff7bbc', '#ffdea3'],
  cinder: ['#311932', '#201123', '#472339', '#804251', '#ef5a36', '#ff8b38', '#ffe68c'],
  march: ['#1e2341', '#111426', '#1e3150', '#375866', '#599b96', '#6be2dd', '#f1ffd9'],
};
const species = {
  forest: '011224',
  spore: '222104',
  plains: '334054',
  cinder: '435534',
  abyss: '443113',
  shadow: '411504',
  glass: '355450',
  pale: '454554',
  march: '044112',
};
const crowns = shelf();
const ink = '#130e20';
export function brush(g) {
  g.lineJoin = g.lineCap = 'round';
  const path = (d, fill, edge, width = 1.75) => {
    const p = new Path2D(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = width;
      g.stroke(p);
    }
  };
  const oval = (x, y, w, h, c, a = 0) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, a, 0, 6.284);
    g.fill();
  };
  const poly = (c, ...v) => {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < v.length; i += 2) g.lineTo(v[i], v[i + 1]);
    g.closePath();
    g.fill();
  };
  return { path, oval, poly };
}
// Prismatic seed-pods. A curved husk grips the seed from the dark side.
function pod(g, c, x, y, s, r = 0) {
  const { path } = brush(g);
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(s, s);
  path('M0 7Q-16 -2 0 -19Q14 -1 0 7', c[4], ink, 2.8);
  path('M0 3Q-8 -3 0 -17L4 -4Z', c[5]);
  path('M-2 -4L0 -14L1 -6Z', c[6]);
  path('M-1 8Q-11 1 -10 -7L0 3L9 -10Q8 4 -1 8', c[2], ink, 1.35);
  path('M-9 -5L0 4L7 -6L0 6Z', c[3]);
  g.restore();
}
function thorn(g, c, x, y, s, r) {
  const { path } = brush(g);
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(s, s);
  path('M0 1Q-12 -13 -2 -27L5 -45Q0 -24 6 -18Q12 -9 0 1', c[2], ink, 1.5);
  path('M-5 -13L-2 -25L5 -45L1 -24L-3 -7Z', c[4]);
  path('M-1 -23L5 -45L2 -26Z', c[5]);
  path('M-3 -4L1 -18L5 -11Z', c[3]);
  g.restore();
}
function shelfCap(g, c, x, y, s, rnd) {
  const { path, oval } = brush(g);
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  for (let i = 0; i < 5; i++) {
    const j = (rnd() - 0.5) * 52,
      h = rnd() * 33 + 9;
    path('M' + j + ' 0 l-1 ' + h + ' 3 ' + (3 - h), c[4]);
    oval(j - 1, h, 1.35, 2.7, c[5]);
  }
  path('M-34 1Q-12 -14 31 2L17 8L-9 11L-31 6Z', c[1], ink);
  path('M-34 0L-25 -7Q-10 -18 12 -12L25 -8L31 2L22 3L13 1L5 5L-13 5Z', c[4], ink, 2.5);
  path('M-34 0Q-19 -11 5 -12L19 -9L10 -5L0 -3L-9 1Z', c[5]);
  path('M-31 1L-15 5L7 5L16 2L31 2L25 6L-9 8Z', c[3]);
  for (let i = 0; i < 8; i++) oval(rnd() * 34 - 20, rnd() * 6 - 8, 1 + rnd() * 2, 0.92, c[6]);
  g.restore();
}
function tree(g, c, v, rnd) {
  const { path, poly, oval } = brush(g);
  // Split roots and a trunk in deep relief.
  path(
    'M-53 8L-21 -6L-8 -31L-19 -65L-26 -93L-15 -83L-9 -104L-6 -74L8 -91L13 -117L23 -107L20 -85L9 -61L17 -33L13 -16L31 -1L49 6L21 5L4 -1L-12 6L-9 12L-18 11L-24 6Z',
    c[2],
    ink,
    3,
  );
  path('M-18 -60L-25 -88L-10 -68L-6 -53L-1 -57L-12 -32ZM-6 -30L-2 -8L-20 7L-13 2L-36 4L-17 -7Z', c[3]);
  path('M16 -109L7 -77L-3 -67L5 -50L4 -26L-2 -57L-13 -78L-7 -67L9 -93Z', c[3]);
  path('M20 -96L7 -61L16 -32L10 -15L29 3L14 0L1 -12L5 -26L-3 -42L-9 -62L7 -80L3 -56L14 -84Z', c[1]);
  path('M-31 0L-18 -9L-10 -29L-13 -10L-20 -4ZM4 -5L18 3L26 5L18 0L7 -15Z', c[3]);
  path('M-18 -67L0 -45L1 -33L-8 -22L-5 -13L-20 4L-10 -12L-12 -21L-2 -35L-6 -47Z', c[4]);
  path('M-13 -60L-1 -43L0 -35L-11 -22L-6 -36Z', c[5]);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(0, rnd() * 22 - 12);
    g.rotate(rnd() * 0.22 - 0.11);
    path('M0 -38L12 -63L39 -89L48 -118L57 -131L52 -103L69 -115L55 -92L45 -83L29 -75L19 -53L9 -42', c[2], ink, 3);
    path('M7 -50L14 -63L41 -88L48 -116L54 -126L49 -99L40 -82L22 -66Z', c[3]);
    path('M25 -65L52 -92L67 -113L56 -92L44 -80Z', c[1]);
    path('M31 -78L40 -91L44 -116L46 -88Z', c[3], ink, 1.6);
    path('M21 -67L39 -82L37 -86L42 -83L51 -108L44 -81Z', c[4]);
    // Thorns and swollen fruit develop in the crooks of the old limbs.
    if (v === 2 || v === 0) {
      shelfCap(g, c, 47, -95, 0.45 + rnd() * 0.32, rnd);
      shelfCap(g, c, 38, -117, 0.34 + rnd() * 0.33, rnd);
    } else if (v === 3 || v === 4) {
      const h = 26 + rnd() * 36;
      path('M50 -97 q10 23 10 ' + h, null, c[4], 1.7);
      pod(g, c, 60, h - 90, 0.64 + rnd() * 0.3, 3.1);
      thorn(g, c, 40, -86, 0.76, -0.42);
    } else {
      thorn(g, c, 54, -102, 0.87 + rnd() * 0.27, 0.53);
      thorn(g, c, 32, -75, 0.48 + rnd() * 0.39, -0.12);
    }
    g.restore();
  }
  if (v === 1) {
    // Petals reaching up from below. The eye itself is animated separately.
    for (let i = -3; i <= 3; i++) thorn(g, c, i * 8, -108 + Math.abs(i) * 7, 1.29 - (i === 0 ? 0.45 : 0), i * 0.28);
    path('M-39 -116Q-27 -78 -6 -80L-10 -67L17 -84Q34 -94 36 -117L18 -100L0 -95L-21 -101Z', c[2], ink, 2);
    path('M-36 -114L-22 -94L-5 -86L-8 -76L6 -88L17 -92L35 -115L15 -103L-1 -98Z', c[4]);
    path('M-31 -103Q-2 -138 31 -103Q1 -72 -31 -103', ink, c[3], 3);
    path('M-27 -103Q1 -129 27 -103Q1 -79 -27 -103', c[1]);
  } else if (v === 2) {
    shelfCap(g, c, 12, -132, 1.18, rnd);
    shelfCap(g, c, -15, -105, 0.75, rnd);
    shelfCap(g, c, 9, -66, 0.47, rnd);
    shelfCap(g, c, -13, -35, 0.38, rnd);
  } else if (v === 4) {
    path('M-7 -63L6 -103L-9 -140L0 -166L1 -139L14 -123L29 -139L45 -136L27 -131L20 -107L13 -84Z', c[2], ink, 2.6);
    path('M9 -101L-8 -140L-1 -160L-1 -136L13 -112Z', c[3]);
    pod(g, c, 30, -134, 0.84, 0.38);
    pod(g, c, -22, -102, 0.8, -0.3);
  } else {
    for (let i = -2; i <= 2; i++) {
      const scale = 1.36 - 0.22 * Math.abs(i) + rnd() * 0.21;
      if (v === 5) thorn(g, c, i * 9, -90 + Math.abs(i) * 5, scale * 1.32, i * 0.35);
      else pod(g, c, i * 8, -105 + Math.abs(i) * 4, scale * 1.6, i * 0.38);
    }
    thorn(g, c, -4, -78, 1.4, -0.48);
    thorn(g, c, 8, -77, 0.98, 0.48);
  }
  for (let i = 0; i < 20; i++) {
    const x = (rnd() - 0.5) * 85;
    const y = 4 + rnd() * 6;
    poly(i % 4 ? c[3] : c[5], x - 2, y, x, y - rnd() * 11, x + 2, y - 2);
  }
}
export function graftAt(o, kind, seed) {
  if (!isBreached() || o.y > SOUTHLANDS || !scars[kind]) return;
  const choice = hash2(o.y + 91, o.x - 72);
  if (choice > (kind === 'forest' || kind === 'plains' ? 0.86 : 0.69)) return;
  return Number(species[kind][Math.floor(seed * 29) % 6]);
}
export function paintGraft(g, kind, v, h, phase, dx) {
  const c = scars[kind];
  const image = crowns.keep(kind + v, () => {
    const sheet = stillCanvas(400, 400),
      a = sheet.getContext('2d');
    a.translate(200, 368);
    a.scale(2, 2);
    tree(a, c, v, seeded(549 + v * 332));
    return sheet;
  });
  const s = h / 200;
  g.drawImage(image, -h / 2, -184 * s, h, h);
  if (v === 1 && phase !== undefined) {
    // A vertical pupil turns to follow passersby. The bark folds shut independently on each trunk.
    const t = state.time + phase * 32;
    const lid = Math.min(1, Math.abs((t % 6.84) - 1) * 4);
    if (lid < 0.04) return;
    g.save();
    g.scale(s, s);
    g.translate(0, -103);
    g.scale(1, lid);
    const eyepiece = crowns.keep('iris' + kind, () => {
      const iris = stillCanvas(108, 52),
        a = iris.getContext('2d');
      a.translate(54, 26);
      a.scale(2, 2);
      const { path } = brush(a);
      path('M-25 0Q0 -23 25 0Q0 19 -25 0', c[5]);
      path('M-23 -1 Q0 -19 23 -1 Q0 -13 -23 -1', c[4]);
      return iris;
    });
    const pupil = crowns.keep('slit' + kind, () => {
      const eye = stillCanvas(40, 44),
        a = eye.getContext('2d');
      a.translate(20, 22);
      a.scale(2, 2);
      const { oval } = brush(a);
      oval(0, 0, 8, 9, c[4]);
      oval(0, 0, 3.5, 9, ink);
      oval(-3, -4, 3, 2, c[6]);
      return eye;
    });
    const gaze = (phase > 0.53 ? -1 : 1) * Math.tanh(dx * 0.007) * 7;
    g.drawImage(eyepiece, -27, -13, 54, 26);
    g.drawImage(pupil, gaze - 10, -11, 20, 22);
    g.restore();
  }
}
