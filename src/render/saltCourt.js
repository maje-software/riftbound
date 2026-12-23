// The drowned palace seen through the Crown, with three optional galleries projected from the raid floor.
import { ctx as g, cam, W, H } from './canvas.js';
import { still } from './battlePaint.js';
import { glow, plaque } from './landscape.js';
import { line as l, shape as p, oval as o } from './horses.js';
import { hash2 as hash } from '../core/math.js';
import { state } from '../core/state.js';
import { progress } from '../player/progress.js';
import { vaults, sea, rooms } from '../world/tide.js';
const ink = '#0a1022',
  bone = '#fbe6a2',
  gilt = '#c68646',
  seafoam = '#71fff0',
  tau = 2 * Math.PI;
const rect = (x, y, w, b, c) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, b);
};
function arc(x, y, r, c, w) {
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
}
// Dark barnacled towers with copper roof scales and slit windows, the same stones for every one of them.
function tower() {
  p('#101e32', [-68, 322], [-57, -90], [54, -68], [82, 325]);
  p('#224258', [-58, 320], [-46, -90], [1, -85], [4, 320]);
  for (let j = 0; j < 4; j++) {
    const v = j * 91 - 54;
    rect(-63, v - 12, 123, 14, '#0e192d');
    rect(-65, v - 11, 128, 4, '#4c686b');
    for (let k = -1; k <= 1; k++) {
      const u = k * 32;
      p(ink, [u - 12, v + 67], [u - 10, v + 22], [u, v + 5], [u + 11, v + 24], [u + 12, v + 67]);
    }
  }
  p(ink, [-84, -70], [-44, -127], [0, -285], [34, -134], [84, -70], [0, -54]);
  p('#265368', [-71, -79], [-32, -130], [0, -261], [1, -65]);
  p('#143245', [1, -65], [0, -261], [31, -128], [69, -82]);
  l('#56928e', 4, [-70, -79], [0, -62], [68, -81]);
  l('#579698', 3, [0, -266], [0, -65]);
  for (let j = 0; j < 3; j++) l('#132339', 4, [-48 + j * 12, -113 - j * 34], [0, -96 - j * 39], [48 - j * 12, -113 - j * 34]);
  o(0, -268, 7, 15, '#84bdb0');
}
const LIT = 4; // towers with different windows, at each distance
function pillar(x, y, w, t, i, alpha) {
  const wave = Math.sin(0.6 * t + i) * 5,
    lit = i & (LIT - 1);
  g.save();
  g.translate(x, y);
  g.scale(w, w);
  // The stones show through one another in the haze, so their alpha is part of the picture.
  still(`drowned tower ${alpha} ${lit}`, 180, 620, 290, () => {
    g.globalAlpha = alpha;
    tower();
    for (let j = 0; j < 4; j++)
      for (let k = -1; k <= 1; k++) {
        if (hash(j * 4 + k, lit) < 0.44) continue;
        const u = k * 32,
          v = j * 91 - 54;
        rect(u - 4, v + 28, 7, 34, '#41b8bb');
        glow(u, v + 39, 27, seafoam, 0.28);
      }
  });
  g.globalAlpha = alpha;
  // Every third one still flies its banner.
  if (i % 3 === 0) {
    l('#6ebfca86', 3, [0, -260], [109, -250 + wave], [204, -277]);
    p('#642f56', [0, -260], [85, -252 + wave], [157, -244 + wave], [77, -232 + wave], [0, -225]);
  }
  g.restore();
}
export function cathedral() {
  const t = state.time;
  // The skyline scrolls more slowly than the near columns. Shafts of light pass behind the traversable marble.
  g.save();
  for (let j = 0; j < 2; j++) {
    const u = cam.x * (j ? 0.37 : 0.14),
      v = cam.y * (j ? 0.26 : 0.09);
    const step = j ? 325 : 201,
      alpha = j ? 0.84 : 0.39;
    for (let i = Math.floor(u / step) - 1; i <= (u + W) / step + 1; i++) {
      const x = i * step - u + cam.x,
        y = cam.y + H * 0.52 + (hash(i, j) - 0.5) * 520 + Math.sin(v / 215 + i) * 104;
      const size = (0.56 + hash(i * 23, 5) * 0.73) * (j ? 1.35 : 0.85);
      if (j) {
        g.globalAlpha = alpha;
        g.strokeStyle = '#122639';
        g.lineWidth = 33;
        g.beginPath();
        g.arc(x + step / 2, y + 152, step / 2, Math.PI, 2 * Math.PI);
        g.stroke();
        g.globalAlpha = 1;
      }
      pillar(x, y, size, t, i, alpha);
    }
  }
  g.globalAlpha = 1;
  const mist = g.createLinearGradient(0, cam.y, 0, cam.y + H);
  mist.addColorStop(0, '#42e8e72b');
  mist.addColorStop(0.54, '#003f583d');
  mist.addColorStop(1, '#090d24ca');
  rect(cam.x, cam.y, W, H, mist);
  for (let i = -2; i < 7; i++) {
    const x = cam.x + i * 310 + 58 * Math.sin(i + t * 0.26),
      y = cam.y;
    p('#6cfdf816', [x, y], [x + 50, y], [x + 431, y + H], [x + 194, y + H]);
  }
  g.restore();
}
function reliquary(v, a) {
  const taken = progress().bosses.includes('votive' + v.stage),
    x = v.x,
    y = v.y;
  const c = taken ? seafoam : ['#fcca7c', '#8cfbff', '#ff8977'][v.stage],
    d = Math.sign(y - a.y);
  const from = a.y + d * (a.r - 64),
    to = y - d * (v.r - 57);
  rect(x - 96, Math.min(from, to), 192, Math.abs(to - from), ink);
  for (let i = 0; i < 9; i++) {
    const u = from + ((to - from) * i) / 9;
    rect(x - 85, u, 170, (to - from) / 9 - d * 2, '#35425c');
    l('#7e6c69', 3, [x - 87, u], [x + 87, u]);
  }
  for (const z of [-1, 1]) l(gilt, 5, [x + z * 89, from], [x + z * 89, to]);
  o(x, y + 21, v.r + 5, v.r, ink);
  o(x, y, v.r, v.r, '#382e47');
  arc(x, y, 266, gilt, 9);
  arc(x, y, 245, ink, 14);
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18;
    l('#292137', 5, [x + 117 * Math.cos(a), y + 117 * Math.sin(a)], [x + 249 * Math.cos(a), y + 249 * Math.sin(a)]);
    o(x + 226 * Math.cos(a), y + 226 * Math.sin(a), 4, 4, brassColor(i, c));
  }
  for (let j = 0; j < 4; j++) o(x, y + 10 - 10 * j, 105 - j * 11, 58 - j * 5, j % 2 ? '#695267' : ink);
  g.save();
  g.translate(x, y - 64 + 6 * Math.sin(state.time * 2 + v.stage));
  glow(0, 0, 120, c, 0.48);
  if (v.stage === 0) {
    o(0, 20, 9, 15, bone);
    p(ink, [-52, 13], [-32, -11], [-25, -52], [0, -66], [25, -52], [32, -11], [52, 13]);
    p(gilt, [-41, 8], [-26, -12], [-19, -47], [0, -55], [19, -47], [26, -12], [41, 8]);
    rect(-38, 2, 76, 5, bone);
  } else if (v.stage === 1) {
    for (let j = 0; j < 3; j++) {
      g.rotate(tau / 3);
      arc(0, -22, 33, c, 5);
    }
    o(0, 0, 12, 13, bone);
  } else {
    p(c, [-55, -44], [-18, -12], [0, -67], [15, -22], [54, -49], [35, 8], [-33, 8]);
    l(ink, 7, [19, -46], [0, -8], [13, 9]);
    rect(-32, 11, 68, 9, gilt);
  }
  g.restore();
  plaque(taken ? 'VOW RECOVERED' : v.name.toUpperCase(), x, y + 61, c);
}
const brassColor = (i, c) => (i % 3 ? gilt : c);
// The stone teeth of the arcade under a hall, around its middle: [colour, path].
const arcades = [];
function arcade(r) {
  const outer = new Path2D(),
    face = new Path2D(),
    tooth = (path, u, v, ...points) => {
      path.moveTo(u + points[0], v + points[1]);
      for (let i = 2; i < points.length; i += 2) path.lineTo(u + points[i], v + points[i + 1]);
      path.closePath();
    };
  for (let j = 1; j < 22; j++) {
    if (Math.abs(j - 11) <= 1) continue;
    const angle = (j * Math.PI) / 22,
      u = r * Math.cos(angle),
      v = r * Math.sin(angle);
    tooth(outer, u, v, -22, -12, 22, -11, 15, 60, 0, 84, -22, 55);
    tooth(face, u, v, -13, 0, 13, 0, 7, 48, 0, 61, -10, 45);
  }
  return [
    [ink, outer],
    ['#9a6350', face],
  ];
}
export function outerCourt() {
  for (const v of vaults)
    if (v.stage <= sea.stage && Math.abs(v.x - cam.x - W / 2) < W / 2 + 350 && Math.abs(v.y - cam.y - H / 2) < H / 2 + 602)
      reliquary(v, rooms[v.stage]);
  for (const [i, a] of rooms.entries()) {
    const { x, y, r } = a;
    if (Math.abs(x - cam.x - W / 2) > W / 2 + r + 135 || Math.abs(y - cam.y - H / 2) > H / 2 + r + 397) continue;
    // Each hall rests on a thick arcade, inset from the ends of the bridges.
    for (const [k, c] of [
      [98, ink],
      [85, '#3b2840'],
      [62, '#9e6646'],
      [52, '#17162a'],
      [12, '#d9b278'],
    ])
      o(x, y + k, r, r, c);
    g.save();
    g.translate(x, y);
    for (const [colour, path] of (arcades[i] ??= arcade(r))) {
      g.fillStyle = colour;
      g.fill(path);
    }
    g.restore();
  }
}
// The pattern round each hall: per colour its line width (0 fills), and one of its 56 pieces, y at the outer edge.
const MOTIFS = [
  [
    ['#16152c77', 0, (y) => `M-61 ${y + 67}L-46 ${y}L49 ${y}L53 ${y + 85}L0 ${y + 123}Z`],
    ['#cda86069', 4, (y) => `M-50 ${y + 12}L0 ${y + 92}L48 ${y + 17}`],
    ['#fdd79082', 2, (y) => `M0 ${y + 16}V${y + 71}`],
  ],
  [
    ['#74e7df4d', 4, (y) => `M0 ${y}C136 ${y + 81} 170 ${y + 268} 340 ${y + 322}`],
    ['#75ffff8a', 0, (y) => `M-9 ${y}A9 12 0 0 1 9 ${y}A9 12 0 0 1 -9 ${y}Z`],
  ],
  [
    ['#ab294836', 0, (y, lobe) => `M-32 ${y}L0 ${y + 69 + lobe}L57 ${y + 26}L21 ${y - 38}Z`],
    ['#f7846957', 3, (y, lobe) => `M0 ${y}L5 ${y + 48}L37 ${y + 69}L43 ${y + 115 + lobe}`],
  ],
];
const patterns = []; // hall -> [colour, width, all 56 pieces as one path]
const pattern = (i, r) =>
  MOTIFS[i].map(([colour, width, piece]) => {
    const whole = new Path2D();
    for (let j = 0; j < 56; j++)
      whole.addPath(
        new Path2D(piece(-r + 119 + hash(j, i) * 16, hash(j, 30) * 120)),
        new DOMMatrix().rotateSelf(((j + 1) * 360) / 56),
      );
    return [colour, width, whole];
  });
export function inlay(i, h) {
  const { x, y, r } = h,
    t = state.time;
  g.save();
  g.translate(x, y);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const [colour, width, whole] of (patterns[i] ??= pattern(i, r))) {
    g.fillStyle = g.strokeStyle = colour;
    g.lineWidth = width;
    if (width) g.stroke(whole);
    else g.fill(whole);
  }
  for (let j = 0; j < 12; j++) {
    const a = t * 0.24 + (j * tau) / 12;
    o(Math.sin(a) * 438, Math.cos(a) * 438, 4, 4, '#efd69971');
  }
  g.restore();
}
