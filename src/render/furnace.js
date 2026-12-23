// Vaelrath. Painted in articulated sections, from planted feet and coiling tail to flexible pinions and opening jaws.
import { ctx as g } from './canvas.js';
import { state } from '../core/state.js';
import { aerie } from '../world/bellCaves.js';
import { along, tinted } from './gradients.js';
const { sin, cos, PI, max, min, abs, atan2, hypot } = Math,
  tau = PI * 2,
  pair = [-1, 1];
const ink = '#100e1a',
  dark = '#241831',
  steel = '#55455e',
  silver = '#b29aa4',
  horn = '#f3ce8c',
  gold = '#bf673d';
// One palette for each phase: the hide from wine to tip, and the webs of the wings, dark (low) and lit (high).
const palettes = [
  { wine: '#582035', blood: '#a73835', flame: '#de6b3f', fire: '#ffb341', tip: '#fff4a6', low: '#6e2338', high: '#bb4733' },
  { wine: '#752134', blood: '#a8232a', flame: '#ee471c', fire: '#ff9b3e', tip: '#fff99a', low: '#8c1432', high: '#ea4a2c' },
  { wine: '#4e1f63', blood: '#8c1c55', flame: '#ed354d', fire: '#ffc35f', tip: '#fffab9', low: '#641363', high: '#d51e5f' },
];
// Every run of colours is a list made once: its gradient is found by the list itself (render/gradients.js).
const IRON = {
  horn: [dark, '#9e5e39', horn, '#fff6dc'],
  hornShine: [ink, '#b77a54', horn],
  cheek: [silver, steel, ink],
  rib: [ink, steel, ink],
  shoulder: [steel, dark, ink],
};
for (const p of palettes) {
  const { wine, blood, flame, fire, tip, low, high } = p;
  p.mix = {
    web: [ink, low, high, blood, wine],
    litWeb: [ink, low, high, flame, wine],
    crease: ['#210c2944', low + '66', flame + '9c'],
    spar: [steel, wine, blood, gold],
    bone: [steel, wine, dark],
    knuckle: [wine, steel, gold, horn],
    forearm: [ink, wine, steel, dark],
    frill: [dark, wine, flame],
    jaw: [wine, ink, wine, flame],
    chin: [blood, wine, steel],
    face: [dark, blood, wine, dark],
    brow: [silver, steel, wine],
    browEdge: [gold, fire, horn],
    snout: [steel, wine, dark, wine],
    bridge: [flame, gold, wine],
    nose: [horn, gold, blood],
    breast: [ink, wine, blood, steel],
    mane: [tip, flame + '77', blood + '00'],
  };
}
const spurs = new Map(); // the same for a spur of each colour
function spurMix(c) {
  if (!spurs.has(c)) spurs.set(c, [c, '#c48957', '#623447']);
  return spurs.get(c);
}
// A wing folds and the head turns by moving the points of the drawing, not by scaling the canvas: Firefox paints a stroke
// under an uneven scale, and every stroke with a gradient, with the processor (render/canvas.js).
let m = [1, 0, 0, 1], // as in setTransform: a, b, c, d
  spin = 0,
  size = 1; // for what keeps its shape on the way
// The points turn by `angle`, then they are stretched by x and y.
function bent(x, y, angle, draw) {
  const was = [m, spin, size];
  m = [x * cos(angle), y * sin(angle), -x * sin(angle), y * cos(angle)];
  spin = angle;
  size = (x + y) / 2;
  draw();
  [m, spin, size] = was;
}
const px = (x, y) => m[0] * x + m[2] * y,
  py = (x, y) => m[1] * x + m[3] * y;
// Colours that run from a to b. Both move with the pose: paint() lays a kept gradient between them.
const dye = (a, b, cols) => ({ a, b, cols });
function paint(fill, stroke = ink, width = 1.6) {
  if (fill?.cols) along(g, px(...fill.a), py(...fill.a), px(...fill.b), py(...fill.b), fill.cols);
  else if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (!stroke) return;
  g.lineWidth = width;
  g.strokeStyle = stroke;
  g.stroke();
}
function path(fill, border, width, ...pts) {
  g.beginPath();
  for (const p of pts) {
    const [a, b, c, d] = p;
    if (p === pts[0]) g.moveTo(px(a, b), py(a, b));
    else if (p.length === 2) g.lineTo(px(a, b), py(a, b));
    else if (p.length === 4) g.quadraticCurveTo(px(a, b), py(a, b), px(c, d), py(c, d));
    else g.bezierCurveTo(px(a, b), py(a, b), px(c, d), py(c, d), px(p[4], p[5]), py(p[4], p[5]));
  }
  if (fill) g.closePath();
  paint(fill, border, width);
}
function oval(x, y, r, h, fill, border, width = 1.2, a = 0) {
  g.beginPath();
  g.ellipse(px(x, y), py(x, y), r * size, h * size, a + spin, 0, tau);
  paint(fill, border, width);
}
// A band of even width from a over `over` to b, with round ends: the filled shape of a stroke with a gradient.
function band(fill, width, a, over, b) {
  const r = width / 2,
    from = atan2(over[1] - a[1], over[0] - a[0]),
    to = atan2(b[1] - over[1], b[0] - over[0]),
    turn = atan2(sin(to - from), cos(to - from)),
    out = r / max(0.5, cos(turn / 2)); // the outside of the bend is longer
  const side = (p, angle, d) => [p[0] - sin(angle) * d, p[1] + cos(angle) * d];
  oval(...a, r, r, fill.cols[0], null);
  oval(...b, r, r, fill.cols.at(-1), null);
  path(fill, null, 0, side(a, from, r), [...side(over, from + turn / 2, out), ...side(b, to, r)], side(b, to, -r), [
    ...side(over, from + turn / 2, -out),
    ...side(a, from, -r),
  ]);
}
const EMBER = [
  [0, 'ff'],
  [0.36, '7d'],
  [1, '00'],
];
function coal(x, y, r, c, alpha = 1) {
  const was = g.globalAlpha;
  g.globalAlpha = was * alpha;
  tinted(g, px(x, y), py(x, y), r * size, c, EMBER);
  g.globalAlpha = was;
}
function spur(x, y, tx, ty, r, arc = 0, c = horn) {
  const l = hypot(tx - x, ty - y) || 1,
    dx = (tx - x) / l,
    dy = (ty - y) / l;
  const pt = (t, w) => [x + t * l * dx + w * dy, y + t * l * dy - w * dx];
  const a = pt(0, r),
    b = pt(0, -r),
    top = pt(1, 0),
    k = pt(0.58, arc);
  path(
    dye(a, b, spurMix(c)),
    ink,
    min(1.6, r * 0.33),
    a,
    [...pt(0.46, arc + r * 0.94), ...top],
    [...pt(0.59, arc - r * 0.6), ...b],
  );
  path(c, null, 0, pt(0.11, r * 0.52), [...k, ...pt(0.94, arc * 0.12)], [...pt(0.5, arc), ...pt(0.14, r * 0.13)]);
}
// Each scale has a single bevel. It can follow the direction of a limb instead of being a copied sprite.
function scale(x, y, r, h, a, c, b, edge = ink) {
  const was = [m, spin];
  g.save();
  g.translate(px(x, y), py(x, y));
  g.rotate(a + spin);
  m = [size, 0, 0, size];
  spin = 0;
  path(c, edge, min(1.8, r * 0.21), [-r, 0], [-r, -h * 0.58, 0, -h * 0.56], [r, -h * 0.58, r, 0], [r * 0.58, h * 0.53, 0, h]);
  path(
    b,
    null,
    0,
    [-r * 0.91, -0.3],
    [-r * 0.92, -h * 0.4, 0, -h * 0.49],
    [r * 0.34, -h * 0.4],
    [0, -h * 0.2],
    [-r * 0.55, h * 0.06],
    [0, h * 0.87],
  );
  [m, spin] = was;
  g.restore();
}
const clamp = (v) => min(1, max(0, v));
function smooth(a, b, t) {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - k * 2);
}
// Follow the cast itself rather than a free-running flap. The simulation holds the plunge at the origin
// for its first 18%, and the claw strike coincides with the crater tell expiring.
export function skyfallPose(e, crater) {
  // Guests advance the warning locally between position snapshots. Follow that clock through impact
  // so the wings neither stutter at the send rate nor land ahead of the actual hit on a slow link.
  const age = crater ? crater.age / crater.wait : e.wind > 0 ? 1 - e.wind / e.pace : 1 + (0.56 - (e.recoil || 0)) / e.pace;
  const arc = clamp((age - 0.18) / 0.82);
  const spring = smooth(0.11, 0.24, age) - smooth(0.24, 0.42, age);
  const brace = smooth(0.72, 0.96, age) - smooth(0.98, 1.09, age);
  const landing = smooth(0.974, 1.056, age) - smooth(1.056, 1.25, age);
  const crouch = smooth(0, 0.15, age) - smooth(0.15, 0.26, age);
  const tuck = smooth(0.28, 0.51, age) - smooth(0.71, 0.925, age);
  const rise = arc * (1 - arc) * 4;
  // Two accelerating power strokes, a glide, a steep bank, then a fast braking flare.
  const stroke = (t) =>
    smooth(0, 0.16, t) * 0.88 -
    smooth(0.16, 0.32, t) * 1.68 +
    smooth(0.32, 0.475, t) * 1.44 -
    smooth(0.475, 0.58, t) * 1.02 +
    smooth(0.58, 0.74, t) * 1.2 -
    smooth(0.74, 0.885, t) * 1.34 +
    smooth(0.885, 0.995, t) * 1.42 -
    smooth(0.995, 1.115, t) * 1.29 +
    smooth(1.115, 1.31, t) * 0.39;
  const beat = stroke(age);
  return {
    age,
    rise,
    tuck,
    spring,
    brace,
    landing,
    crouch,
    beat,
    lift: rise * (153 + 8 * sin(arc * tau - 0.9)),
    spread:
      0.21 * rise - 0.2 * crouch - 0.29 * landing + 0.19 * brace - 0.24 * (smooth(0.63, 0.74, age) - smooth(0.74, 0.855, age)),
    flex: stroke(age - 0.063) - beat,
    bank: sin(arc * tau) * rise * 0.19,
    pitch: 16 * spring + rise * 16 - brace * 18,
  };
}
function pinion(s, p, t, open, beat, bend, root, lit, sky) {
  g.save();
  g.translate(...root);
  g.scale(s, 1);
  bent(0.31 + 0.69 * open, 0.4 + 0.6 * open, -0.235 * beat + (sky?.bank || 0) * s * 0.3, () =>
    wing(p, t, open, beat, bend, lit, sky?.flex || 0),
  );
  g.restore();
}
// spread: how far it is opened, 0 to 1. lag: how far the tips trail behind the beat.
function wing({ flame, fire, low, mix }, t, spread, beat, bend, lit, lag) {
  const wrist = [97 + 14 * spread - 21 * beat, -73 - 46 * beat + 10 * bend],
    elbow = [51 - 7 * beat, -13 - 25 * beat + 9 * bend];
  const ends = [
    [249, -99],
    [245, -23],
    [211, 24],
    [160, 61],
    [105, 74],
    [51, 59],
    [5, 31],
  ];
  // Each spar has different inertia. The trailing edge bows first, then the outer finger whips over.
  const seams = ends.map(([x, y], i) => {
    const length = (6 - i) / 6,
      flex = Math.sin(i * 0.47);
    return [
      x - (beat * 22 + lag * 19) * length + 5 * sin(t * 2.9 + i * 0.85),
      y - 58 * beat * length - lag * (89 * length - 5 * flex) + 8 * sin(t * 4.3 - i * 0.89) + bend * 14 * flex,
    ];
  });
  const mid = (a, b, k = 0.5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const spar = (a) => {
    const q = mid(wrist, a, 0.57);
    return [q[0] + 12, q[1] - 14 + lag * 6];
  };
  for (let i = seams.length - 2; i >= 0; i--) {
    const a = seams[i],
      b = seams[i + 1],
      left = spar(a),
      right = spar(b);
    const recess = mid(wrist, mid(a, b), 0.78 - 0.05 * cos(i * 1.2 + t * 2.4));
    const tear = mid(recess, b, 0.2);
    path(
      dye(wrist, mid(a, b), lit ? mix.litWeb : mix.web),
      ink,
      2.2,
      wrist,
      [...left, ...a],
      [...mid(recess, a, 0.21), ...recess],
      tear,
      [tear[0] + 1, tear[1] - 6],
      [...mid(recess, b, 0.64), ...b],
      [...right, ...wrist],
    );
    // Creases fan out of the knuckle. Pigment is strongest where the web is thin.
    const seam = mid(a, wrist, 0.07);
    path(
      dye(wrist, a, mix.crease),
      null,
      0,
      wrist,
      [...left, ...seam],
      [...mid(seam, recess, 0.42), ...recess],
      [...mid(wrist, recess, 0.38), ...wrist],
    );
    path(null, fire + '8e', 1.2, seam, [...mid(wrist, recess, 0.57), ...mid(wrist, b, 0.94)]);
    for (let j = 1; j < 5; j++) {
      const q = mid(wrist, mid(a, b, j * 0.18), 0.59 + 0.08 * sin(j * 3.54 + i));
      path(null, j % 2 ? '#270d2261' : fire + '47', 1.3, mid(wrist, q, 0.24), [...mid(left, q, 0.6), ...q]);
    }
    path(null, ink, 7.4, wrist, [...left, ...a]);
    band(dye(wrist, a, mix.spar), 4.2, wrist, left, a);
    path(null, fire, 1.05, [wrist[0] + 2, wrist[1] - 1], [left[0] + 2, left[1] - 1, ...a]);
    spur(...mid(a, left, 0.11), a[0] + 6, a[1] + 7, 3.8, 3);
  }
  const ridge = seams[0],
    ridgeBow = spar(ridge);
  for (const [a, b, over, r] of [
    [[0, 11], elbow, mid([0, 11], elbow), 28],
    [elbow, wrist, [elbow[0] + 11, wrist[1] + 13], 22],
    [wrist, ridge, ridgeBow, 14],
  ]) {
    path(null, ink, r + 5, a, [...over, ...b]);
    band(dye(a, b, mix.bone), r, a, over, b);
    path(null, gold, 2.8, [a[0], a[1] - r * 0.3], [over[0], over[1] - r * 0.3, b[0], b[1] - r * 0.25]);
  }
  // The metacarpal narrows into a hooked spar tip.
  path(
    dye([ridge[0] - 24, ridge[1]], [ridge[0] + 29, ridge[1] + 16], mix.knuckle),
    ink,
    1.9,
    [ridge[0] - 29, ridge[1] - 5],
    [ridge[0] + 7, ridge[1] - 20, ridge[0] + 24, ridge[1] + 11],
    [ridge[0] + 11, ridge[1] + 5, ridge[0] - 7, ridge[1] + 9],
  );
  path(null, horn, 1.9, [ridge[0] - 21, ridge[1] - 4], [ridge[0] + 1, ridge[1] - 13, ridge[0] + 21, ridge[1] + 8]);
  for (let i = 0; i < 5; i++) {
    const k = i / 6 + 0.09;
    const [x, y] = mid(mid(wrist, ridgeBow, k), mid(ridgeBow, ridge, k), k);
    spur(x, y - 5, x + 17, y - 24 + i * 2, 6 - i * 0.65, 6, i % 2 ? gold : horn);
  }
  for (let i = 0; i < 5; i++) {
    const k = 0.02 + i * 0.17;
    const a = mid(mid(elbow, [elbow[0] + 11, wrist[1] + 13], k), mid([elbow[0] + 11, wrist[1] + 13], wrist, k), k);
    scale(...a, 13, 17, 0.23, steel, i % 2 ? gold : silver);
  }
  spur(wrist[0] - 7, wrist[1] + 4, wrist[0] + 9, wrist[1] - 42, 11, 9);
  spur(...wrist, wrist[0] + 31, wrist[1] - 27, 8, 5);
  scale(...wrist, 17, 21, -0.32, steel, gold);
  scale(wrist[0], wrist[1] + 3, 8, 12, -0.32, low, fire);
  if (lit) coal(...wrist, 23, flame, 0.45);
}

function tail(p, t, h, u, a, curl, rise, v) {
  const nodes = [];
  for (let j = 0; j <= 24; j++) {
    const k = j / 24,
      angle = a + 2.5 * k + sin(t * 3 - k * 4) * 0.51;
    const x = k * (164 + 45 * sin(t * 2.1 - k)) * sin(angle) + u * 6;
    const y = -h * (1 - k) + k * 110 * cos(angle) - 23 * k * k * (1 + sin(t * 3 - k * 6)) + rise * k * (44 - 37 * v);
    nodes.push([x * (1 - 0.22 * curl), y]);
  }
  const last = nodes.at(-1);
  const f = atan2(last[1] - nodes[23][1], last[0] - nodes[23][0]);
  for (const i of [-1, 0, 1])
    spur(...last, last[0] + (i ? 22 : 37) * cos(f + i * 0.78), last[1] + (i ? 22 : 37) * sin(f + i * 0.78), 6.1, 2, p.fire);
  for (let i = 24; i > 0; i--) {
    const pt = nodes[i],
      q = nodes[i - 1],
      r = 4 + 17 * (1 - i / 24);
    const dir = atan2(pt[1] - q[1], pt[0] - q[0]);
    // Tendons bridge the plates even on the outside of the tightest bend.
    path(null, ink, r * 1.86, q, pt);
    path(null, i % 2 ? p.wine : dark, r * 1.36, q, pt);
    if (i % 2) spur(q[0], q[1] - 2, q[0] - 8 * cos(dir + 0.9), q[1] - r * 1.94, 4.8, 3, p.fire);
    oval(...q, r, r * 0.97, ink, null);
    scale(q[0], q[1] - r * 0.42, r * 0.91, r * 1.13, dir - PI / 2, i % 2 ? p.wine : dark, i % 3 ? p.flame : gold);
  }
}
function limb(p, s, front, root, foot, claw, bend) {
  const knee = [root[0] + s * (26 + 21 * bend), root[1] + (front ? 18 : 8)];
  const end = [foot[0], foot[1] - claw];
  const thigh = front ? 58 : 70;
  path(null, ink, thigh + 4, root, knee);
  path(null, p.wine, thigh, root, knee);
  path(null, ink, 42, knee, end);
  band(dye(knee, end, p.mix.forearm), 38, knee, [(knee[0] + end[0]) / 2, (knee[1] + end[1]) / 2], end);
  spur(knee[0], knee[1] - 3, knee[0] + s * 38, knee[1] - 22, 10, -s * 3);
  for (let i = 0; i < 3; i++) {
    const k = i / 3;
    scale(
      knee[0] * (1 - k) + end[0] * k,
      knee[1] * (1 - k) + end[1] * k - 8,
      21 - 3 * i,
      21,
      -s * 0.22,
      dark,
      i === 1 ? p.flame : gold,
    );
  }
  oval(end[0], end[1] - 3, 23, 11, p.wine, ink);
  for (let i = -1; i <= 1; i++) {
    const x = end[0] + i * 13,
      y = end[1] + (i ? 2 : 6);
    oval(x, y - 6, 8, 7, steel, ink);
    spur(x, y - 5, x + s * 4 + i * 4, y + 11 + claw * 0.26, 5, s * 3);
  }
}
// One side of the frill and the horns.
function crown({ fire, mix }) {
  for (let j = 0; j < 4; j++) {
    const x = 65 - j * 3,
      y = -10 + j * 12;
    path(dye([20, y + 12], [x, y - 15], mix.frill), ink, 2, [19, y], [x, y - 32 + j * 5], [x - 6, y - 8 + j * 3, 19, y + 17]);
    path(steel, null, 0, [25, y - 2], [x - 3, y - 29 + j * 5], [45, y + 1], [27, y + 12]);
    path(null, fire, 1.4, [22, y + 8], [36, y + 2, x - 4, y - 28 + j * 5]);
  }
  // Swept horns with a copper collar at the root.
  path(dye([16, -12], [61, -90], IRON.horn), ink, 2.8, [12, -21], [12, -55, 57, -46, 61, -95], [74, -55, 38, -42, 36, -7]);
  path(dye([41, -28], [66, -88], IRON.hornShine), null, 0, [28, -14], [25, -39, 62, -53, 61, -93], [69, -52, 36, -42, 35, -11]);
  path('#ffefd0', null, 0, [16, -28], [18, -48, 47, -49, 56, -75], [50, -51, 25, -48, 22, -30]);
  for (let j = 0; j < 4; j++) {
    const y = -22 - j * 9,
      x = 14 + j * 6;
    path(null, j < 2 ? ink : dark + 'b8', 2, [x, y], [x + 7, y + 6, x + 20, y + 6 - j * 2]);
  }
  scale(26, -22, 16, 21, -0.51, dark, gold);
  spur(35, -6, 70, -31, 7, 4);
}
function snout({ flame, fire, mix }) {
  path(
    dye([-15, 9], [13, 34], mix.snout),
    ink,
    2.1,
    [-20, 24],
    [-16, 11],
    [-6, 8],
    [0, 5],
    [8, 10],
    [15, 10],
    [21, 20],
    [18, 30],
    [1, 35],
    [-18, 30],
  );
  path(dye([0, 6], [0, 31], mix.bridge), null, 0, [-16, 12], [0, 7], [15, 11], [6, 19], [0, 32], [-7, 22]);
  path(steel, ink, 1, [-7, 14], [0, 6], [7, 14], [0, 27]);
  path(dye([0, 9], [0, 25], mix.nose), null, 0, [-6, 14], [0, 7], [1, 25]);
  for (const s of pair) {
    path(ink, dark, 1, [s * 8, 24], [s * 16, 13], [s * 17, 21], [s * 9, 27]);
    oval(12 * s, 22, 1.2, 3.7, fire, null, 0, s * 0.69);
    path(null, horn, 1.35, [s * 17, 15], [s * 14, 11], [s * 5, 14]);
  }
  path(null, flame, 1.3, [-14, 29], [0, 33], [14, 29]);
}
// Horn roots, cheeks and snout all pivot around the same upper cervical joint.
function skull(p, t, u, v, open, hot, nod, sleep) {
  const { blood, flame, fire, tip, mix } = p;
  g.save();
  g.rotate(-u * 0.24 + nod);
  const jaw = clamp(open) * 28,
    nose = u * 27;
  for (const s of pair) {
    g.save();
    g.scale(s, 1);
    bent(1 - 0.16 * u * s, 1, 0, () => crown(p));
    g.restore();
  }
  // Lower jaw and uneven fangs are foreshortened as the mouth opens.
  path(
    dye([0, 7], [0, 55 + jaw], mix.jaw),
    ink,
    3,
    [-30, 4],
    [nose - 23, 35 + jaw],
    [nose + 1, 49 + jaw],
    [nose + 22, 35 + jaw],
    [31, 2],
  );
  if (hot > 0) {
    coal(nose, 29 + jaw * 0.39, 25 + hot * 8, flame, hot);
    coal(nose, 31 + jaw * 0.32, 11 + hot * 8, fire, hot);
    for (let j = 0; j < 4; j++) {
      const k = (t * 3 + j * 0.32) % 1;
      oval(nose - 10 + j * 6 + sin(k * 7) * 2, 38 + jaw - k * 17, 1.7, 2 + k * 3, tip, null);
    }
  }
  for (const s of pair) {
    for (let j = 0; j < 3; j++) {
      const x = nose + s * (18 - j * 6),
        y = 31 + jaw + j * 3;
      spur(x, y, x - 2 * s, y - 16 + j * 4, 3.6 - j * 0.35, s * 1.3);
    }
  }
  path(
    dye([0, 29 + jaw], [0, 51 + jaw], mix.chin),
    ink,
    2,
    [nose - 23, 30 + jaw],
    [nose, 40 + jaw],
    [nose + 23, 30 + jaw],
    [nose + 15, 43 + jaw],
    [nose + 4, 48 + jaw],
    [nose, 55 + jaw],
    [nose - 4, 48 + jaw],
    [nose - 15, 43 + jaw],
  );
  path(null, flame, 1.8, [nose - 15, 37 + jaw], [nose, 45 + jaw], [nose + 15, 37 + jaw]);
  // Cheek plates taper into the nasal bridge.
  path(
    dye([-35, 0], [35, 0], mix.face),
    ink,
    2.6,
    [-36, -12],
    [-16, -33],
    [17, -34],
    [36, -13],
    [28, 10],
    [nose + 17, 25],
    [nose - 17, 25],
    [-26, 11],
  );
  for (const s of pair) {
    g.save();
    g.scale(s, 1);
    const eye = 12 + u * s * 5;
    path(ink, ink, 1.8, [eye - 7, -3], [eye + 19, -13], [eye + 12, 3], [eye + 2, 6]);
    if (!sleep) {
      if (hot > 0.5) coal(eye + 5, -3, 18, flame, hot * 0.62);
      path(fire, null, 0, [eye - 6, -3], [eye + 15, -10], [eye + 9, 0], [eye + 1, 2]);
      path(tip, null, 0, [eye - 5, -3], [eye + 10, -7], [eye + 4, 0]);
      path(ink, null, 0, [eye + 3, -7], [eye + 5, -4], [eye + 3, 1], [eye + 2, -4]);
    }
    path(dye([0, -30], [27, -9], mix.brow), ink, 1.7, [3, -18], [21, -29], [47, -32], [31, -15], [5, -4]);
    path(dye([8, -20], [42, -29], mix.browEdge), null, 0, [3, -18], [26, -28], [45, -31], [24, -24], [13, -14], [5, -10]);
    path(dye([25, -11], [32, 18], IRON.cheek), ink, 1.9, [21, 5], [44, -10], [39, 4], [26, 20], [20, 16]);
    path(gold, null, 0, [23, 6], [41, -7], [35, 1], [24, 11]);
    spur(25, 15, 45, 23, 5, -2, gold);
    g.restore();
  }
  spur(0, -27, -u * 5, -71, 12, 3, gold);
  scale(0, -29, 13, 21, 0, steel, silver);
  scale(0, -24, 8, 14, 0, flame, tip);
  for (let j = 0; j < 4; j++) {
    const q = j / 3;
    scale(nose * 0.7 * q, -5 + 7 * q * 3, 8 + 4 * q, 12, -u * 0.12, blood, j === 3 ? fire : gold);
  }
  for (const s of pair) {
    const x = nose + 15 * s;
    spur(x, 24, x + 5 * s, 47 + open * 5, 4, -3 * s);
    spur(x - 7 * s, 28, x - 6 * s, 37 + open * 4, 2.6, 2 * s);
  }
  g.translate(nose, 0);
  bent(0.91, 1.03 + 0.08 * v, 0, () => snout(p));
  g.restore();
}

// Two ground-bound pressure trails mark the force of the first downstroke, then the impact.
function pressure(sky, p) {
  const hit = sky.age >= 1,
    age = hit ? (sky.age - 1) / 0.34 : (sky.age - 0.18) / 0.325;
  if (age <= 0 || age >= 1) return;
  g.save();
  g.globalAlpha *= sin(PI * age) ** 0.63;
  const radius = 44 + (hit ? 162 : 96) * age,
    rise = 4 * age * (1 - age);
  for (let i = 0; i < 29; i++) {
    const a = 2.39996 * i,
      r = radius * (0.76 + 0.22 * sin(i * 6.27 + 0.5 * i));
    const x = cos(a) * r,
      y = sin(a) * r * 0.44;
    oval(x, y, 4 + age * 8, 1 + age * 4, '#b16f5549', null);
    const z = rise * (15 + (hit ? 41 : 18) * abs(sin(i * 0.81)));
    const k = 1.5 + 3.6 * abs(sin(12 * i));
    spur(x, y - z, x + cos(a) * k * 2, y - z - k * 1.6, k * 0.6, 0, i % 4 ? p.flame : steel);
  }
  g.restore();
}

export function vaelrath(e, dead = 0, sleep = false) {
  const t = state.time;
  const phase = max(0, aerie.phase - 1),
    p = palettes[phase] || palettes[0];
  const wf = e.wind > 0 ? 1 - e.wind / e.pace : 0,
    release = clamp((e.recoil || 0) / 0.56);
  const crater = e.cast === 'plunge' && aerie.marks.find((h) => h.type === 'plunge');
  const sky = e.cast === 'plunge' && (crater || e.wind > 0 || e.recoil > 0) ? skyfallPose(e, crater) : null;
  const { rise = 0, lift = 0, tuck = 0, spring = 0, crouch = 0, brace = 0, bank = 0, pitch = 0, landing = 0 } = sky || {};
  const action = sky ? 0 : wf;
  const stretch = e.cast === 'sanctum' ? action : 0;
  const inhaling = e.cast === 'breath' && aerie.marks.find((h) => h.type === 'fan' && h.age < h.wait);
  const breath = e.cast === 'breath' ? max(wf, release, inhaling ? 1 - min(1, (inhaling.wait - inhaling.age) / 0.5) : 0) : 0;
  const shout = e.cast === 'wake' ? sin(wf * PI) : 0;
  const coil = e.cast === 'tail' ? action : 0;
  const hit = clamp((e.hit || 0) * 9);
  const u = cos(e.face),
    v = sin(e.face);
  const fold = sleep ? 0.14 : dead ? 1 - 0.93 * dead : 0.91 + 0.045 * sin(t * 2) + (sky?.spread || 0);
  const flap = 0.32 + 0.2 * sin(t * 3.72) * (1 - rise) + (sky?.beat || 0) + shout * 0.49 + stretch * 0.41;
  const h =
    76 +
    5 * sin(t * 3) +
    14 * action +
    17 * stretch +
    18 * shout -
    (sky ? 0 : 15 * release) -
    48 * dead -
    33 * Number(sleep) -
    29 * crouch -
    32 * landing +
    pitch;
  const move = abs(sin(t * 7)) * (e.clock < 0.55 ? 1 : 0.1);
  g.save();
  g.translate(e.x, e.y);
  g.lineJoin = g.lineCap = 'round';
  g.save();
  g.globalAlpha *= 1 - 0.45 * rise;
  oval(0, 7, 111 - 42 * rise, 33, '#09051186', null);
  oval(0, 9, 74 - 26 * rise, 21, '#0f04157d', null);
  if (sky) {
    for (const s of pair) {
      g.save();
      g.scale(s, 1);
      path('#160c1645', null, 0, [22, 5], [101, -36 * fold], [201 * fold, -22], [166 * fold, 16], [73, 29]);
      g.restore();
    }
    pressure(sky, p);
  }
  g.restore();
  g.translate(0, -lift);
  g.rotate(bank - u * spring * 0.12 + u * brace * 0.06);
  if (dead) g.globalAlpha *= clamp(2 - 2 * dead);
  const hot = clamp(0.11 + phase * 0.13 + stretch + shout + breath + hit * 0.56 + landing + 0.22 * tuck);
  if (hot > 0.42) coal(0, -h, 132, p.flame, hot * 0.24);
  const sweep = e.cast === 'tail' && release ? tau * (1 - release) : 0;
  tail(p, t, h * 0.8, -u, PI - u * 1.61 - 1.01 + sweep + coil * 0.6 + bank * 1.8, sleep, rise, v);
  for (const s of pair)
    limb(
      p,
      s,
      false,
      [s * 26 - 14 * u, -h + 10],
      [s * (51 + 10 * crouch + 8 * landing - 16 * tuck) - 36 * u, 1 - v * 18],
      28 * tuck + move * (s === 1 ? 4 : 1) + 11 * spring,
      0.17 + 0.58 * crouch,
    );
  for (const s of pair)
    pinion(
      s,
      p,
      t,
      fold,
      flap + u * s * 0.11,
      coil * 0.85 + (sky ? 0 : release) + s * u * 0.28,
      [s * 19, -h - 17],
      phase > 0,
      sky,
    );
  // Lit breast scales between two ridges of quenched iron.
  oval(0, -h + 7, 62, 60, dye([-56, -h + 15], [22, -h - 32], p.mix.breast), ink, 3);
  for (let i = 0; i < 7; i++) {
    const w = 22 + 16 * sin((i * PI) / 6);
    const y = -h + 41 - i * 14;
    scale(u * 7, y, w, 22, -u * 0.23, dye([-w, y], [w, y], IRON.rib), i % 2 ? p.flame : gold);
    path(null, p.fire, 1, [u * 7 - w * 0.88, y], [u * 7, y + 20], [u * 7 + w * 0.88, y]);
  }
  for (const s of pair) {
    const shoulder = [s * 42 + u * 5, -h + 6];
    const step = s * sin(t * 7);
    limb(
      p,
      s,
      true,
      shoulder,
      [s * (70 - 19 * tuck + 11 * brace + 17 * landing) + u * (30 + 12 * brace), 11 + max(0, v * 25) + s * 7 * u + 12 * brace],
      17 * move * max(0, step) + 46 * tuck + 16 * spring + shout * 25 + action * 5,
      shout + 0.3 * coil + 0.61 * tuck + 0.42 * landing,
    );
    for (let j = 0; j < 3; j++) {
      const x = s * (54 - j * 9),
        y = -h - 6 - j * 11;
      spur(x, y, x + s * 29, y - 42 + j * 4, 9, s * 8, p.fire);
      scale(x, y, 17, 23, -s * 0.34, dye([x - 8, y - 8], [x + 8, y + 12], IRON.shoulder), j === 1 ? silver : gold);
    }
  }
  const lunge = e.cast === 'breath' ? release * 26 : 0;
  const hx = u * (51 + lunge + 9 * brace) + 5 * sin(t * 2.3);
  const hy = -h + v * (17 + lunge) + 19 - 20 * (shout + stretch) - 9 * breath + hit * 5 + 17 * brace - 9 * spring;
  for (let i = 0; i < 5; i++) {
    const k = i * 0.2,
      x = hx * k,
      y = -h + (hy + h) * k - sin(k * PI) * 26;
    oval(x, y, 26 - k * 3, 23 - k * 4, p.wine, ink);
    scale(x, y + 4, 24 - k * 4, 22, 0, dark, gold);
  }
  g.save();
  g.translate(hx, hy);
  g.rotate(0.15 * brace - 0.15 * spring + 0.07 * bank);
  skull(
    p,
    t,
    u,
    v,
    sleep ? 0 : max(0.05 + 0.05 * sin(t * 4), hit * 0.33, shout, breath, stretch, release, brace * 0.8),
    hot,
    dead * 0.78 + hit * 0.12,
    sleep,
  );
  g.restore();
  if (hot > 0.23 && !sleep) {
    for (let i = 0; i < 14; i++) {
      const a = (t * 0.8 + i * 0.311) % 1;
      oval(
        hx + 24 * sin(9 * i + a * 2) + 25 * a * u,
        hy + 24 - 79 * a,
        1.25 * (1 - a),
        3 * (1 - a),
        i % 3 ? p.fire : p.tip,
        null,
      );
    }
  }
  if (phase === 2 && !dead) {
    for (let i = 0; i < 13; i++) {
      const x = sin(i * 32.57) * 60,
        y = -h - 64 + cos(i * 16) * 21;
      const height = 31 + sin(t * 9 + i * 0.53) * 12;
      path(
        dye([x, y], [x, y - height], p.mix.mane),
        null,
        0,
        [x - 7, y],
        [x + 8, y],
        [x - 9, y - height * 0.36, x + 8 * sin(t * 7 + i), y - height],
      );
    }
  }
  g.restore();
}
