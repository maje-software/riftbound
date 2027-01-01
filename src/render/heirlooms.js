// Two finds from the old patrol. All coordinates are local to the caller's Canvas, including the spirit pack.
import { outline } from './outlines.js';
import { disk, ink, ivory, path, star, white } from './enamel.js';

const { sin, cos, PI, abs } = Math;
const sky = '#a2faff',
  night = '#162549',
  gilt = '#ffcf68';
const clamp = (n) => Math.max(0, Math.min(1, n));
const smooth = (n) => n * n * (3 - 2 * n);
function shine(g, x, y, r, colour) {
  const glow = g.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, colour);
  glow.addColorStop(1, colour.slice(0, 7) + '00');
  disk(g, x, y, r, glow);
}
function enamel(g, y, end, ...colours) {
  const paint = g.createLinearGradient(0, y, 0, end);
  colours.forEach((c, i) => paint.addColorStop(i / (colours.length - 1), c));
  return paint;
}
function line(g, colour, w, x, y, ...points) {
  g.strokeStyle = colour;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.stroke();
}
// The two wolves lift their muzzles to either side of a single guiding star.
function howl(g) {
  path(
    g,
    'M-8 13Q3 8 0 -3L-1 -12L4 -8L9 -9L13 -13L16 -12L13 -5L10 -2L11 3L8 1Q9 9 -1 13L1 10Z',
    enamel(g, -13, 13, white, '#78e6ff', '#3984cb', '#433987'),
    2.8,
    night,
  );
  path(g, 'M-1 -11L4 -6L1 -4ZM0 -2L5 -4L10 -4L8 0L5 1L7 -2L3 2L2 6Z', '#266bab');
  path(g, 'M1 -7L3 -5L1 -4ZM5 -6L9 -7L7 -5ZM4 8L6 3L7 4Z', white);
  path(g, 'M14 -11L16 -12L15 -9L12 -9Z', night);
  line(g, night, 1.1, 13, -7, 9, -5);
  line(g, sky, 1.2, -3, 9, 1, 5, 2, 3);
}
function whistle(g, t) {
  shine(g, 0, 0, 31, '#4884ffb8');
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    g.translate(11, -11 + sin(t * 2.2 + s) * 0.9);
    howl(g);
    g.restore();
  }
  shine(g, 0, -21, 11, '#7decffaa');
  star(g, 0, -21, 8 + sin(t * 3), ivory);
  star(g, 0, -21, 5, white, PI / 4);
  // Gilt cord threaded through the rear eyelet and tied off below the cracked drum.
  g.save();
  g.translate(0, 8);
  g.rotate(-0.47);
  const braid = 'M-18 -6C-29 -6 -22 12 -11 13C4 16 17 10 20 16C24 23 6 25 0 20C-6 15 -2 11 1 9';
  for (const [w, c] of [
    [5, ink],
    [3.3, '#d5772a'],
    [1.35, gilt],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke(outline(braid));
    g.translate(0, -0.38);
  }
  g.restore();
  g.save();
  g.translate(0, 8);
  g.rotate(-0.47);
  const silver = enamel(g, -9, 10, '#8addeb', white, '#73a0bc', '#273e64', '#91d5e6');
  path(g, 'M-10 -10H23L20 -6L23 -4L20 0L23 3L21 5L5 6Q1 16 -11 13Q-21 10 -19 -2Q-17 -9 -10 -10Z', silver, 3.5);
  path(g, 'M-8 -9H22L20 -6H-3ZM3 1L21 0L20 3H4Z', white);
  path(g, 'M4 -7L11 -7L10 -1H4ZM15 -9L18 -5L15 -3L18 3L12 -3L15 -6Z', night);
  line(g, '#478098', 1.7, 5, 0, 10, 0);
  disk(g, -8, 2, 11, ink);
  disk(g, -8, 2, 9.7, enamel(g, -8, 11, white, '#6098b2', '#c4fbff', '#445682'));
  disk(g, -8, 2, 7.7, night);
  disk(g, -8, 2, 6.3, '#456895');
  path(g, 'M-13 3L-10 1L-8 -4L-6 1L-3 2L-7 4L-8 8L-10 4Z', sky);
  path(g, 'M-13 -7L-10 -4L-12 -1L-13 -3L-16 0Z', white);
  line(g, night, 1.9, -1, 10, -4, 7, -2, 4, 0, 3);
  line(g, ivory, 1, -1, 9, -3, 7);
  g.restore();
  star(g, 21, 15, 3 + sin(t * 2.4), gilt);
}
function payroll(g, t) {
  shine(g, 0, 0, 32, '#ffb933c4');
  g.rotate(-0.16);
  path(
    g,
    'M-24 -16L-13 -21L-5 -19L-3 -15L0 -18L10 -16L25 -20L24 -9L20 -6L24 -6L23 6L21 7L23 10L21 18L11 21L1 18L-1 15L-4 17L-11 15L-23 20L-22 5L-18 2L-23 1Z',
    enamel(g, -21, 21, '#e18731', '#ffe495', '#ffd06b', '#a04319'),
    3.6,
  );
  path(
    g,
    'M-22 -15L-13 -19L-11 13L-21 17L-19 5L-16 1L-21 -1ZM10 -14L23 -18L22 -10L18 -5L22 -4V4L19 7L21 10L19 17L11 19Z',
    '#ffe99e',
  );
  path(g, 'M-13 -19L-8 -16L-6 13L-11 14ZM7 -14L10 -15L11 18L8 16Z', '#a755236d');
  path(g, 'M-8 -17C3 -10 -10 2 10 18L2 16C-14 3 -4 -6 -12 -18Z', '#337779');
  line(g, '#bcede1', 1.15, -8, -13, -6, -9, -6, -3, -3, 5, 4, 14);
  // A stone arch, two towers and a line of boot marks to the buried pay.
  path(g, 'M-17 -7H-11V-4H0V-8H5V4H0Q-5 -4 -10 4H-17Z', '#874029', 2, '#4f2323');
  line(g, '#ffe9a1', 1.8, -15, -5, -13, -5, -13, -2, 2, -2, 2, -6);
  line(g, '#552428', 1.3, -15, 0, -15, 2);
  for (const [x, y] of [
    [4, -10],
    [9, -11],
    [14, -10],
    [16, -6],
    [13, -3],
  ])
    disk(g, x, y, 1.4, '#97482b');
  line(g, '#803a25', 1.3, -21, -12, -16, -14);
  line(g, '#803a25', 1.3, -20, -10, -18, -11);
  for (const [c, w] of [
    ['#682532', 5],
    ['#df3526', 2.6],
  ]) {
    line(g, c, w, 8, 1, 17, 11);
    line(g, c, w, 18, 1, 8, 11);
  }
  // Torn, double-ended ribbon with a stamped coin seal.
  path(g, 'M-21 9L-6 10L-5 27L-10 24L-13 28L-16 19L-19 25L-22 21L-26 23Z', '#831533', 2.4);
  line(g, '#f44d45', 2, -18, 14, -23, 20);
  line(g, '#e7403e', 2, -12, 16, -9, 23);
  disk(g, -14, 12, 9.9, ink);
  disk(g, -14, 12, 8.5, enamel(g, 3, 20, '#ff9149', '#b61135', '#69192e'));
  disk(g, -14, 12, 6.4, '#65182f');
  disk(g, -14, 12, 5.1, '#bb2e30');
  path(g, 'M-14 7L-10 12L-14 17L-18 12Z', gilt);
  line(g, '#ffefa6', 1.4, -20, 9, -17, 6, -14, 5);
  shine(g, 19, -13, 8, '#ffad10e0');
  star(g, 19, -13, 6 + sin(t * 3) * 1.35, white);
  star(g, -5, 13, 3 + cos(t * 3), ivory);
}
export function drawHeirloom(g, id, t = 0) {
  g.save();
  g.lineJoin = g.lineCap = 'round';
  if (id === 'whistle') whistle(g, t);
  if (id === 'payroll') payroll(g, t);
  g.restore();
}

// Track each wolf in depth. Its back, trailing feet, ripple and plume all follow the same turn.
const tones = ['#47abef', '#4fd5d2', '#8880ee'];
function step(g, front, far, phase, reach, colour) {
  const swing = cos(phase + (far ? 0.61 : -0.48));
  const fold = Math.max(0, sin(phase + (far ? 0.61 : -0.48)));
  const x = front * 10,
    y = front > 0 ? -1 : 0;
  const paw = x + front * (swing * 10 + reach * 5),
    lift = 13 - 4 * fold - 5 * reach - abs(swing) * 2 - (far ? 2 : 0);
  const knee = x - front * (3 - 5 * swing);
  const hock = paw - front * (2 + fold * 2);
  for (const edge of [true, false]) {
    const c = edge ? night : far ? '#3f5696' : colour;
    line(g, c, edge ? 7 : 4.6, x, y, knee, 4 - 3 * fold);
    line(g, c, edge ? 5.6 : 3.1, knee, 4 - 3 * fold, hock, lift - 3.5, paw, lift, paw + 2, lift);
  }
  if (!far) {
    line(g, sky, 1.3, knee, 4 - 3 * fold, hock, lift - 3.5);
    line(g, white, 2.7, paw, lift, paw + 2, lift);
  }
}
function turn(g, colour, profile, front) {
  // Ease the muzzle around a single continuous silhouette. Keep both ears visible through the turn.
  const p = profile,
    nose = 14 * p,
    high = 3 - 6 * p;
  g.beginPath();
  g.moveTo(-9 + p, -12 - 4 * p);
  g.lineTo(-2 + 2 * p, -8 - 3 * p);
  g.lineTo(2, -8 - 3 * p);
  g.lineTo(9 - 5 * p, -12 - 3 * p);
  g.lineTo(8 - 3 * p, -4 - 5 * p);
  g.lineTo(12 - 3 * p, 1 - 6 * p);
  g.lineTo(8, 1 - 2 * p);
  g.lineTo(10 - 3 * p, 5 - 3 * p);
  g.lineTo(4, 4 - 2 * p);
  g.lineTo(0, 9);
  g.lineTo(-4 + 5 * p, 4 + p);
  g.lineTo(-10 + p, 5 + 3 * p);
  g.lineTo(-8 + 2 * p, 1 + 2 * p);
  g.lineTo(-12 - 2 * p, 1 - 4 * p);
  g.lineTo(-8 - p, -4 - p);
  g.lineTo(-8 - 7 * p, -4 - 4 * p);
  g.closePath();
  g.strokeStyle = night;
  g.lineWidth = 2.7;
  g.stroke();
  g.fillStyle = colour;
  g.fill();
  line(g, sky, 1.3, -8 + p, -10 - 4 * p, -4 + p, -6 - p, -6, -5 - p);
  line(g, white, 1.15, -8 + p, -11 - 4 * p, -1 + p, -8 - 3 * p, 3, -8 - 3 * p, 8 - 5 * p, -11 - 3 * p);
  path(g, 'M-7 2L-2 3L0 7L2 3L7 2L0 1Z', sky);
  if (!front) g.globalAlpha *= smooth(clamp((p - 0.45) * 2));
  line(g, night, 6.2, 4 * p, 1 - p, nose, high);
  line(g, sky, 4.3, 4 * p, 1 - p, nose, high);
  disk(g, nose, high - 0.3, 2.1, night);
  const x = -4 + 7 * p;
  line(g, night, 3.9, x - 2, -3 - 2 * p, x + 2, -1 - 3 * p);
  line(g, ivory, 1.7, x - 1.4, -2.7 - 2 * p, x + 1, -1.4 - 2.7 * p);
  if (p < 0.6) {
    disk(g, 4 + 6 * p, -2 - 2 * p, 2 * (1 - p), night);
    disk(g, 4 + 6 * p, -2 - 2 * p, 1.4 * (1 - p), ivory);
  }
}
function muzzle(g, colour) {
  path(g, 'M-8 1L-14 -3L-9 -5L-15 -8L-5 -8L-8 -16L0 -11L4 -15L5 -9L9 -5L16 -4L14 0L7 2L0 9L1 5L-9 8L-6 3Z', colour, 2.6, night);
  path(g, 'M-6 -13L-1 -9L-3 -7ZM-9 -7L-3 -9L7 -7L2 -6L-1 -5ZM-6 5L-2 1L-1 3L4 1L1 5Z', sky);
  path(g, 'M-3 -6L4 -4L9 -5L14 -3L10 -1L5 -1L0 3Z', '#26508a');
  path(g, 'M2 -3L9 -2L13 -3L14 -1L8 1L2 5L3 2L-3 4Z', '#cfffff');
  path(g, 'M12 -4L16 -4L15 -1L13 -1Z', night);
  line(g, night, 1.1, 8, -1, 12, -1);
  line(g, ivory, 1.6, 1, -5, 5, -4);
  disk(g, 4, -4, 1, white);
  line(g, white, 1.1, -7, -15, 0, -10, 4, -14);
}
// Shorter strides while the body is gathered, long extension over the crest.
function spirit(g, angle, phase, leap, colour) {
  const dx = -sin(angle),
    depth = cos(angle),
    side = dx < 0 ? -1 : 1;
  const breadth = 0.34 + 0.66 * abs(dx);
  const stride = cos(phase);
  g.save();
  g.translate(-10 * dx, -5 * depth);
  g.rotate(Math.atan2(0.51 * depth, dx));
  g.scale(Math.hypot(0.51 * depth, dx), 1);
  g.translate(10, 0);
  const flick = sin(phase - 1.6) * 5;
  g.beginPath();
  g.moveTo(-10, -5);
  g.bezierCurveTo(-22, -11, -28, 3 + flick, -42, -6 + flick);
  g.quadraticCurveTo(-34, 7 + flick, -24, 3);
  g.lineTo(-26, 6);
  g.quadraticCurveTo(-18, 1, -10, 1);
  g.fillStyle = colour;
  g.lineWidth = 2.5;
  g.strokeStyle = night;
  g.stroke();
  g.fill();
  line(g, sky, 1.9, -16, -5, -20, -4, -29, flick * 0.58, -36, flick - 2, -41, flick - 5);
  line(g, white, 1.4, -34, flick, -40, flick - 4);
  g.restore();
  g.save();
  g.transform(side * breadth, depth * 0.51 - 0.09 * sin(phase), 0, 1, 0, 0);
  step(g, -1, true, phase, leap, colour);
  step(g, 1, true, phase, leap, colour);
  g.save();
  g.scale(1 + 0.075 * stride, 1 - 0.085 * stride);
  path(g, 'M-16 1Q-19 -9 -10 -9Q-1 -7 10 -11L9 -15L19 -9L15 4L10 8L11 4L6 6L6 3Q1 5 -6 1L-9 5Z', colour, 2.7, night);
  path(g, 'M-15 -5Q-11 -10 -5 -7L9 -10L1 -6L4 -5L-6 -4L-4 -6Z', sky);
  path(g, 'M-6 1L-3 -1L4 -1L10 -5L9 1L12 0L8 5L8 3L6 4Z', '#325899');
  line(g, white, 1.1, -13, -7, -9, -8, -4, -7, 6, -9);
  g.restore();
  step(g, -1, false, phase, leap, colour);
  step(g, 1, false, phase, leap, colour);
  path(g, 'M8 -3L1 -2L9 -8L6 -12L13 -12L19 -6L14 4L13 0L7 4Z', sky);
  g.restore();
  // The head keeps its width at both ends of the oval. The far wolf shows the back of its ruff.
  const profile = smooth(clamp(abs(dx) / 0.54));
  g.save();
  g.translate(dx * 16, -7 + 8 * depth + sin(phase - 0.66) * 1.6);
  g.scale(side, 1);
  g.rotate((-leap * 0.14 + depth * 0.16) * profile);
  if (profile < 1) turn(g, colour, profile, depth > 0);
  else muzzle(g, colour);
  g.restore();
}
export function drawPack(g, t, age) {
  if (!(age > 0 && age < 6)) return;
  g.save();
  g.lineCap = g.lineJoin = 'round';
  g.globalAlpha *= smooth(clamp(age / 0.48)) * smooth(clamp((6 - age) / 0.84));
  const radius = 29 + 64 * smooth(clamp(age / 1.2)) + 34 * smooth(clamp((age - 4.8) / 1.2));
  const start = age * 2.6 - 0.3;
  // Three orbiting plumes, centred on the summoner. The ribbons dissipate on the same track.
  for (let i = 0; i < 3; i++) {
    const a = start + (2 * PI * i) / 3,
      colour = tones[i];
    const phase = age * 13.1 + i * 2.8;
    const leap = Math.pow(Math.max(0, sin(2 * a + i * 0.8)), 3);
    const x = radius * cos(a),
      y = 0.54 * radius * sin(a);
    g.save();
    for (let j = 1; j <= 11; j++) {
      const h = a - j * 0.084;
      const px = radius * cos(h),
        py = 0.54 * radius * sin(h);
      g.globalAlpha *= 0.91;
      line(g, colour + '66', 5 - j * 0.34, px, py - 4, radius * cos(h + 0.084), 0.54 * radius * sin(h + 0.084) - 4);
      if (j % 3 === 0) star(g, px, py - 5 - 9 * sin(j + t * 3), 3.6 - j * 0.22, sky);
    }
    g.restore();
    g.save();
    g.translate(x, y);
    shine(g, 0, 0, 30, colour + '60');
    const scale = 0.94 + 0.1 * sin(a) + 0.11 * leap;
    g.translate(0, -15 - 18 * leap - 2.3 * cos(phase));
    g.scale(scale, scale);
    shine(g, 0, -3, 36, colour + '8c');
    g.globalAlpha *= 0.81 + 0.08 * sin(a);
    spirit(g, a, phase, leap, colour);
    g.restore();
  }
  g.restore();
}
