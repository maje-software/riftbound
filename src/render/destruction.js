// Breakable stores, fire spreading through a canopy, flying splinters and regrowth. All motion is derived from world time.
import { ctx as g, stillCanvas } from './canvas.js';
import { BLAST_RADIUS, fuse, SPROUT } from '../world/breakables.js';
import { drawTree } from './trees.js';
import { glow, shade } from './landscape.js';
import { line as l, oval as o, shape as p } from './horses.js';
import { clamp, hash2 } from '../core/math.js';
import { state } from '../core/state.js';
import { gather, trace } from './battlePaint.js';

const ink = '#211726',
  brass = '#eca953',
  straw = '#ffda89';
const pigments = [
  ['#632f25', '#ac4b2b', '#ec8344', '#95a7b0', '#ffce5f'],
  ['#224050', '#337385', '#66c5c5', '#da9551', '#ffdd8d'],
  ['#512b4d', '#974660', '#ea926d', '#88adad', '#ffcf76'],
  ['#323350', '#55538a', '#a496ce', '#eab760', '#fff1b9'],
  ['#611431', '#d42c29', '#fc763b', '#302336', '#ffda6a'],
];
const unit = (v) => clamp(v, 0, 1);
function ease(v) {
  const x = unit(v);
  return x * x * (3 - 2 * x);
}
const art = new Map();
// Draw the planks, staves and hand-painted glaze only once for each finish. Leave space above for arrow fletching.
function prop(kind, variant) {
  const key = kind + variant;
  if (art.has(key)) return art.get(key);
  const tile = stillCanvas(192, 240);
  const a = tile.getContext('2d');
  a.scale(3, 3);
  a.translate(32, 64);
  a.lineJoin = a.lineCap = 'round';
  const [dark, paint, high, metal, trim] = pigments[variant];
  function path(d, fill, edge, width = 1.6) {
    const h = new Path2D(d);
    if (fill) {
      a.fillStyle = fill;
      a.fill(h);
    }
    if (edge) {
      a.strokeStyle = edge;
      a.lineWidth = width;
      a.stroke(h);
    }
  }
  function circle(x, y, w, h, fill, edge) {
    a.beginPath();
    a.ellipse(x, y, w, h, 0, 0, 6.284);
    a.fillStyle = fill;
    a.fill();
    if (edge) {
      a.strokeStyle = edge;
      a.lineWidth = 1.5;
      a.stroke();
    }
  }
  function stud(x, y) {
    circle(x, y, 1.55, 1.55, ink);
    circle(x - 0.22, y - 0.3, 0.93, 0.88, trim);
  }
  if (kind === 'crate') {
    path('M-22 -28L-11 -38 22 -34 22 -3 11 6 -22 2Z', '#693b2a', ink, 2.8);
    path('M-22 -28L-11 -38 22 -34 11 -24Z', '#ba7643', ink);
    path('M-17 -31L15 -27M-14 -35L19 -31', null, '#774326', 1.3);
    path('M-22 -28L11 -24V6L-22 2Z', '#99512b', ink);
    path('M-21 -26L10 -22V-18L-20 -22Z', '#e7a362');
    path('M-21 -18L10 -14M-21 -9L10 -5M11 -14L22 -23M11 -5L21 -14', null, '#4e2823', 1.3);
    path('M-18 -15L8 -12M-12 -6L5 -5M-12 -23L-1 -22', null, '#d48444', 1.1);
    path('M-21 -25L-17 -26 12 1 9 5 -22 -22Z', '#d38b48', ink, 1);
    path('M-18 -25L10 1', null, straw, 1.3);
    path('M-17 -28L-6 -37 -1 -36 -11 -27 -11 3 -17 3Z M2 -25L12 -35 17 -34 7 -24 7 5 2 5Z', metal, ink, 1.1);
    path('M-16 -27L-6 -36M3 -24L12 -33M-16 -26V1M3 -23V2', null, '#fff6bb', 1);
    for (const x of [-14, 4]) for (const y of [-23, -2]) stud(x, y + (x + 14) * 0.13);
    // A tied sheaf of ammunition peeks up through a dark split in the lid.
    circle(1, -32, 7, 2.3, ink);
    for (let i = -1; i <= 1; i++) {
      a.save();
      a.translate(1 + i * 2.6, -32);
      a.rotate(0.19 * i + 0.12);
      a.scale(1, i === 0 ? 1 : 0.78);
      path('M0 0V-22', null, ink, 3.5);
      path('M0 0V-21', null, straw, 1.6);
      path('M0 -12L-3 -14 -3 -23 0 -20 3 -23 3 -15Z', paint, ink, 1);
      path('M0 -12V-21L3 -23 3 -16Z', high);
      a.restore();
    }
    path('M-4 -36L6 -35', null, trim, 2.4);
  } else if (kind === 'cask') {
    const powder = variant === 4;
    path('M-16 -35Q-24 -14 -15 1Q0 11 15 1Q24 -14 16 -35Z', powder ? dark : '#713828', ink, 2.5);
    path('M-12 -35Q-19 -13 -12 2Q-4 7 4 5L6 -32Z', powder ? paint : '#b56330');
    path('M-11 -33Q-16 -14 -11 1L-7 3Q-11 -16 -6 -31Z', powder ? high : '#dd8946');
    for (let i = -2; i <= 2; i++) {
      a.save();
      a.translate(i * 7, 0);
      a.rotate(i * 0.014);
      path('M0 -31Q' + i * 3 + ' -14 0 2', null, '#44252a', 1.3);
      a.restore();
    }
    for (const y of [-30, -8]) {
      a.save();
      a.translate(0, y);
      path('M-18 0Q0 10 18 0L18 5Q0 15 -18 5Z', metal, ink);
      path('M-16 1Q-8 5 3 5', null, '#fff4bf', 1.2);
      for (const x of [-11, 9]) stud(x, 6);
      a.restore();
    }
    circle(0, -35, 17, 6.3, metal, ink);
    circle(0, -35, 14, 4.6, '#864227', ink);
    path('M-11 -35L9 -33M-8 -38L12 -35', null, '#e1984e', 1.5);
    circle(-3, -36, 3.7, 2.2, '#211621');
    path('M-3 -36Q-4 -46 7 -45L11 -50', null, ink, 3.8);
    path('M-3 -36Q-4 -46 7 -45L11 -50', null, trim, 1.8);
    if (powder) {
      path('M-16 -14Q0 -7 16 -14', null, '#ff5530', 6);
      path('M-12 -13L0 -26 12 -13 0 0Z', ink, trim, 1.4);
      path('M-4 -9C-9 -16 0 -13 -2 -22Q3 -19 3 -14L5 -16C8 -10 5 -8 0 -7L-2 -8Z', '#ff6a23');
      path('M-2 -8Q-4 -11 0 -14C0 -11 3 -10 2 -8L0 -7Z', '#fff4a7');
      path('M7 -45L11 -50', null, '#ff9b43', 2.4);
      circle(11, -50, 2.2, 2.2, trim);
    } else {
      path('M-1 -23L7 -15 0 -7 -8 -15Z', dark, ink);
      path('M0 -21L-4 -14 -1 -14 -2 -9 4 -16 1 -16Z', trim);
    }
  } else {
    for (const d of [-1, 1]) {
      a.save();
      a.scale(d, 1);
      path('M7 -28C23 -47 31 -18 13 -11', null, ink, 7);
      path('M7 -28C23 -47 31 -18 13 -11', null, brass, 3.8);
      a.restore();
    }
    circle(0, 1, 11, 4, dark, ink);
    path('M-10 -39Q-4 -29 -15 -24C-26 -11 -15 3 0 3C15 3 26 -11 15 -24Q4 -29 10 -39Z', dark, ink, 2.6);
    path('M-6 -35Q-5 -28 -14 -23C-22 -10 -12 1 -5 1C8 -2 9 -16 5 -26L3 -35Z', paint);
    path('M-6 -30Q-21 -20 -16 -12L-9 -15 -3 -28Z', high);
    path('M-17 -21Q0 -15 17 -21M-16 -8Q0 -2 16 -8M-10 -29Q0 -26 10 -29', null, trim, 2.3);
    path('M-18 -17L-11 -10 -5 -15 1 -8 8 -15 13 -10 18 -17', null, trim, 1.7);
    circle(0, -39, 13, 4.8, brass, ink);
    circle(0, -39, 10, 2.8, ink);
    path('M-11 -37Q-7 -35 0 -35', null, '#fff3b5', 1.5);
  }
  art.set(key, tile);
  return tile;
}
function fracture(o) {
  if (o.hp >= o.max) return;
  const damage = 1 - o.hp / o.max;
  const points = [
    [-9, -22],
    [-2, -17],
    [-5, -13],
    [2, -10],
    [3, -5],
    [8, -3],
  ];
  const crack = points.slice(0, 2 + Math.floor(damage * 5));
  l('#f5c784', 2.5, ...crack);
  l('#2e1723', 1.75, ...crack.map(([x, y]) => [x, y - 1]));
  if (damage > 0.48) l(ink, 1.65, [-5, -13], [-11, -11], [-14, -5]);
}
function stump(burnt, age, side) {
  const bark = burnt ? '#3b2931' : '#794629',
    face = burnt ? '#59413c' : '#bc783e',
    edge = burnt ? '#938079' : '#efb872';
  shade(0, 3, 31, 9);
  for (const d of [-1, 1]) {
    p(ink, [d * 8, -13], [d * 19, -4], [d * 31, 4], [d * 14, 3], [d * 5, 6]);
    p(bark, [d * 9, -11], [d * 17, -4], [d * 28, 3], [d * 12, 0]);
  }
  p(ink, [-17, 2], [-14, -21], [-10, -18], [-8, -30], [1, -19], [8, -23], [12, -19], [18, 3], [1, 8]);
  p(bark, [-15, 1], [-13, -19], [-9, -15], [-7, -26], [0, -15], [10, -21], [15, 2], [0, 6]);
  p(face, [-13, -1], [-12, -17], [-4, -12], [-6, -1], [-11, 3]);
  o(0, -16, 12, 5, edge, 0.05 * side);
  o(1, -16, 8, 3, face);
  o(0, -16, 4, 1.6, bark);
  if (burnt && age < 8) {
    g.save();
    g.globalAlpha *= unit(2 - age * 0.25);
    l('#ff5a17', 2, [8, 1], [5, -8], [7, -12]);
    glow(2, -16, 28, '#ff4918', 0.45);
    o(-2, -16, 5, 1.3, '#ffc36c');
    g.restore();
  }
}
// Three nested curls share the same moving tip, so the core stays inside its outer flame. Every curl of a colour is one path.
const CURLS = [
  ['#e73719', 1],
  ['#ff9821', 0.78],
  ['#fff5a1', 0.47],
];
function curl(path, x, y, a, b, bend) {
  path.moveTo(x - b, y);
  path.bezierCurveTo(x - b * 1.34, y - a * 0.46, x + b * 0.1, y - a * 0.5, x - b * 0.62, y - a * 0.77);
  path.quadraticCurveTo(x - b * 0.23, y - a * 0.7, x, y - a * 0.53);
  path.quadraticCurveTo(x + b * 0.65, y - a * 0.72, x + bend, y - a);
  path.bezierCurveTo(x + b * 1.65, y - a * 0.48, x + b * 0.65, y - a * 0.35, x + b, y);
  path.quadraticCurveTo(x, y + b * 0.62, x - b, y);
}
function tongue(x, y, w, h, phase) {
  for (const [colour, s] of CURLS) {
    const path = new Path2D();
    curl(path, x, y, h * s, w * s, Math.sin(phase) * w * 0.85 * s);
    trace(path, colour);
  }
}
function fire(obj, age, fallen, tree) {
  const t = state.time + obj.id * 1.13,
    extent = tree ? ease(age / 2.65) : ease(age / 0.88),
    reach = tree ? 124 : 30,
    count = tree ? 13 : 6;
  const strength = ease(age / 0.28) * (1 - ease(fallen / (tree ? 4.3 : 1.85)));
  if (strength <= 0) return;
  const height = extent * reach * (1 - ease(fallen / 0.89));
  g.save();
  g.globalAlpha *= strength;
  glow(0, -height * 0.49, tree ? 82 + height * 0.37 : 52, '#ff701e', 0.47 + 0.11 * Math.sin(t * 9));
  // Smoke of three densities, each one path of dark and one of light.
  const smoke = [gather(), gather(), gather()];
  for (let k = 0; k < (tree ? 10 : 5); k++) {
    const f = (t * 0.79 + k * 0.287) % 1,
      x = Math.sin(k * 71 + t * 0.61) * (6 + f * 12) + f * f * 33,
      y = -height * 0.8 - f * (tree ? 104 : 65);
    const r = (tree ? 9 : 5) + f * 12,
      puffs = smoke[Math.min(2, Math.floor(Math.sin(f * Math.PI) * 3))];
    puffs.drop('#34323d', x, y, r, r * 0.88);
    puffs.drop('#746773', x + r * 0.31, y - r * 0.25, r * 0.71, r * 0.66);
  }
  const alpha = g.globalAlpha;
  for (const [n, puffs] of smoke.entries()) {
    g.globalAlpha = alpha * 0.14 * (n + 0.5);
    puffs.draw();
  }
  g.globalAlpha = alpha;
  const flames = CURLS.map(() => new Path2D());
  for (let i = 0; i < count; i++) {
    const q = ((i * 37) % count) / count,
      phase = t * 8 + i * 1.71;
    const wave = 0.77 + 0.21 * Math.sin(phase) + 0.12 * Math.sin(phase * 0.64);
    const v = tree ? height * q : height * q * 0.65;
    const x = Math.sin(i * 7.5) * ((tree ? 16 : 12) + v * 0.16) + 3 * Math.cos(t * 4 + i);
    const h = (tree ? 44 : 32) * wave * (0.45 + strength * 0.55),
      w = tree ? 8.5 : 6.5,
      bend = Math.sin(phase) * w * 0.85;
    for (const [n, [, s]] of CURLS.entries()) curl(flames[n], x, -5 - v + Math.sin(phase) * 3, h * s, w * s, bend * s);
  }
  for (const [n, [colour]] of CURLS.entries()) trace(flames[n], colour);
  const sparks = gather();
  for (let k = 0; k < count * 2; k++) {
    const f = (t * 0.93 + k * 0.173) % 1,
      x = Math.sin(k * 7 + t * 4) * (12 + f * 13) + 22 * f,
      y = -f * (65 + height);
    sparks.drop(k % 2 ? '#ff9233' : '#ffef8d', x, y, 1.6 * (1 - f), 3.4 * (1 - f), 0.42);
  }
  sparks.draw();
  g.restore();
}
// The same chips travel through the impact, a short second bounce and a persistent debris pile.
function fragments(obj, age, tree, minor = false) {
  const urn = obj.kind === 'urn',
    burnt = !!obj.burn;
  const [dark, base, light] = pigments[obj.id & 3],
    timber = burnt ? '#492e2c' : '#a05f37',
    grain = burnt ? '#995337' : '#f4bd73';
  const mult = minor ? 0.5 : 1,
    side = obj.side || 1;
  if (age < 0 || age > (minor ? 0.49 : 11)) return;
  for (let k = 0; k < (minor ? 4 : tree ? 15 : 12); k++) {
    const rnd = (n) => hash2(obj.id + k * 93, n);
    const flight = (0.41 + rnd(1) * 0.31) * mult;
    const q = age / flight,
      s = unit(q),
      bounce = unit((q - 1) * 3.3);
    const distance = (tree ? 74 : 55) * (rnd(2) * 0.72 + 0.28) * mult,
      dir = rnd(3) * 6.283;
    const travel = s + bounce * 0.15,
      x = travel * (Math.cos(dir) * distance + side * 9),
      y = Math.sin(dir) * distance * 0.46 * travel;
    const height =
      (tree ? 45 : 27) * mult * (1 - s) + (22 + rnd(4) * 46) * mult * (s * (1 - s) * 4 + bounce * (1 - bounce) * 0.44);
    const size = (0.56 + rnd(5) * 0.64) * mult;
    g.save();
    g.globalAlpha *= minor ? 1 - ease(age / 0.49) : 1 - ease((age - 3) / 8);
    o(x, y + 2, 6 * size, 2 * size, '#100a1957');
    g.translate(x, y - height);
    g.rotate(dir + side * (4 + rnd(6) * 7) * travel);
    g.scale(size, size);
    if (urn) {
      p(ink, [-7, -6], [8, -4], [2, 9], [-5, 4]);
      p(k % 2 ? base : dark, [-6, -5], [6, -3], [2, 7], [-4, 3]);
      p(light, [-6, -5], [6, -3], [-2, -1]);
      l(straw, 1.3, [-4, 1], [4, 3]);
    } else if (!tree && k % 4 === 0) {
      l(ink, 5, [-9, 3], [-3, -2], [9, -1]);
      l('#a28474', 3, [-9, 3], [-3, -2], [9, -1]);
      l('#f8d987', 1, [-9, 2], [-3, -3], [9, -2]);
    } else {
      p(ink, [-11, -4], [10, -3], [6, 0], [12, 3], [-9, 4], [-7, 1]);
      p(timber, [-9, -3], [9, -2], [4, 0], [10, 2], [-7, 3], [-5, 1]);
      l(grain, 1.3, [-9, -3], [6, -2]);
      if (k % 3 === 0) o(-3, 0, 1.2, 1.2, ink);
    }
    g.restore();
  }
}
function dust(age, x, size, burnt) {
  if (age < 0 || age > 0.72) return;
  const f = age / 0.72;
  g.save();
  g.globalAlpha *= Math.sin(f * Math.PI) * 0.47;
  for (let i = 0; i < 8; i++) {
    const u = (i - 3.5) * size;
    o(x + u * (0.5 + f), -f * (14 + 4 * (i % 3)), 9 + f * size * 0.73, 7 + f * size * 0.72, burnt ? '#796265' : '#ccb074');
  }
  g.restore();
}
function crown(obj, amount, rotation, alpha, flatten = 1) {
  if (amount <= 0 || alpha <= 0) return;
  g.save();
  g.globalAlpha *= alpha;
  g.scale(amount, amount * flatten);
  g.rotate(rotation);
  g.translate(-obj.x, -obj.y);
  drawTree(obj.tree);
  g.restore();
}
// Radius stays fixed through the arming sequence. The inner ring and burning
// fuse both count down to the authoritative blast, even after a late join.
function powderSignal(obj, age) {
  const ring = (r, color, w) => {
    g.lineWidth = w;
    g.strokeStyle = color;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  };
  const q = unit((state.time - obj.burn) / fuse(obj));
  g.save();
  if (!obj.down) {
    const pulse = Math.sin(q * q * 29);
    // Friendly pulses are mint, away from the enemy's gold and red tells.
    o(0, 0, BLAST_RADIUS, BLAST_RADIUS, obj.litBy ? '#53ffdc0c' : '#ff851211');
    ring(BLAST_RADIUS, '#30162488', 3.8);
    ring(BLAST_RADIUS, obj.litBy ? '#78e6ce' : '#ffc45c', 1.6);
    ring(BLAST_RADIUS * q, obj.litBy ? '#aaffec85' : '#ffc55e8a', 2 + q);
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      const y = BLAST_RADIUS - 4;
      p(obj.litBy ? '#bcffdf' : '#ffe395', [-5, y], [0, y - 7 - 2 * pulse], [5, y]);
    }
    glow(11, -48, 24 + pulse * 3, '#ff871a', 0.65);
  } else if (age < 0.57) {
    const v = unit(age / 0.57),
      k = 1 - (1 - v) ** 4;
    g.globalAlpha *= 1 - ease(v);
    glow(0, 0, BLAST_RADIUS, '#ff6b1e', 0.8);
    ring(BLAST_RADIUS * k, '#ff7b24', 3 + 10 * (1 - v));
    ring(BLAST_RADIUS * k * 0.965, '#fff5b0', 2.2);
    for (let j = 0; j < 17; j++) {
      const a = j * 2.39996 + obj.id;
      const d = k * (75 + 101 * hash2(obj.id, j));
      const x = Math.cos(a) * d,
        y = Math.sin(a) * d;
      l('#ffba46', 2.3, [x * 0.77, y * 0.77], [x, y]);
      if (j % 3 === 0) tongue(x, y, 10 * (1 - v), 18 + 30 * (1 - v), a + v * 5);
      else o(x, y, 3.4, 1.7, '#fff7b8', a);
    }
  }
  g.restore();
}
function steam(tree, age) {
  const q = unit(age / 0.96);
  g.save();
  g.globalAlpha *= 1 - ease(q);
  glow(0, -12, 55, '#80f9ff', 0.52);
  for (let j = 0; j < 9; j++) {
    const x = Math.sin(j * 7.15 + q * 2.4) * (15 + 27 * q);
    const y = -18 - q * (38 + 4 * j) - (tree ? j * 7 : 0);
    o(x, y, 5 + q * 9, 9 + q * 11, '#d4ffff7a', x * 0.018);
    l('#a4fdff', 1.8, [x * 1.2, y * 0.46], [x * 1.2 + 1, y * 0.46 + 5]);
  }
  g.restore();
}
export function drawScenery(obj) {
  const tree = obj.kind === 'tree',
    now = state.time;
  const dead = obj.hp <= 0,
    age = dead ? Math.max(0, now - obj.down) : 0;
  const since = obj.hit ? Math.max(0, now - obj.hit) : Infinity;
  if (tree && !dead && !obj.burn && since > (obj.wet ? 0.96 : 0.52)) {
    drawTree(obj.tree);
    return;
  }
  const growth = dead && obj.until ? 1 - ease((obj.until - now) / (tree ? SPROUT : 0.78)) : 0;
  if (!tree && dead && age >= 11 && growth === 0) return;
  const side = obj.side || 1,
    kick = since < 0.27 ? Math.sin(since * 27) * Math.pow(1 - since / 0.27, 2) : 0;
  const scale = tree ? obj.tree.scale : obj.r / 22;
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.translate(obj.x, obj.y);
  if (obj.powder && obj.burn && age < 0.57) powderSignal(obj, age);
  if (tree) {
    if (!dead) crown(obj, 1, side * (kick * 0.115 + (obj.burn ? Math.sin(now * 12) * 0.017 : 0)), 1);
    else {
      const fall = unit(age / 0.76),
        rebound = Math.sin(unit((age - 0.76) / 0.23) * Math.PI) * 0.074;
      const angle = side * (fall * fall * 1.48 - rebound);
      crown(obj, 1, angle, 1 - ease((age - 0.77) / 1.37), 1 - fall * 0.52);
      crown(obj, growth, 0.12 * side * Math.sin(growth * Math.PI), ease(growth * 3.5));
    }
  }
  g.scale(scale, scale);
  if (dead) {
    g.save();
    g.globalAlpha *= 1 - growth;
    if (tree) {
      stump(obj.burn, age, side);
      dust(age - 0.74, side * 94, 19, !!obj.burn);
    } else {
      if (obj.burn && age < 11) {
        g.save();
        g.globalAlpha *= 1 - ease((age - 4) / 7);
        shade(0, 1, 23, 11);
        g.restore();
      }
      dust(age, 0, 11, !!obj.burn);
    }
    fragments(obj, age, tree);
    g.restore();
  }
  if (!tree && (!dead || growth > 0)) {
    g.save();
    const k = dead ? growth : 1;
    g.globalAlpha *= k;
    shade(0, 1, 24, 9);
    g.translate(kick * side * 6, -Math.abs(kick) * 4);
    g.rotate(kick * 0.21 * side);
    g.scale(k, k);
    g.drawImage(prop(obj.kind, obj.powder ? 4 : obj.id & 3), -32, -64, 64, 80);
    if (!dead) fracture(obj);
    g.restore();
  }
  if (!dead && obj.wet && now - obj.wet < 0.96) steam(tree, now - obj.wet);
  if (!dead && since < 0.49 && !obj.wet) fragments(obj, since, tree, true);
  if (obj.burn && age < 4.3) fire(obj, Math.max(0, now - obj.burn), age, tree);
  g.restore();
}
