// N’Zhaloth. Spined tendrils coil for a ground seal. A radial posture announces a volley.
import { drawSovereign } from '../render/sovereigns.js';
import { state } from '../core/state.js';
import { ctx as g } from './canvas.js';
import { piece } from './foeRig.js';
import { line, oval, shape } from './horses.js';
import { ease, impact, countdown, gaze, light, tau } from './choreography.js';

const ink = '#120c24',
  ivory = '#fff3c9',
  bone = '#c48568';
const colours = [
  ['#281536', '#542764', '#8951a8', '#d893ef', '#c0378d', '#69ffe7'],
  ['#221331', '#51236b', '#9b4cdc', '#ffb5ff', '#dc2f86', '#fcd26f'],
  ['#2d1028', '#742043', '#c63954', '#ff9d75', '#ff316b', '#ffea8e'],
];
export function horrorPose(e, marks) {
  const phase = e.phase || 1,
    t = state.time,
    left = countdown(e, 'attackIn'),
    n = e.pattern || 0;
  const timeSince = [0, 2.8, 2.25, 1.8][phase] - left;
  const charge = ease(1 - left / 0.84);
  const open = n % 2 === 1,
    fired = n > 0 && timeSince >= 0 && timeSince < 0.65;
  const release = fired ? impact(timeSince, 0.6) : 0,
    linger = fired ? 1 - ease(timeSince / 0.14) : 0;
  let slam = 0;
  for (const m of marks) if (m.left < 0.23) slam = Math.max(slam, impact(0.065 - m.left, 0.38));
  return {
    phase,
    t,
    seal: open ? linger : charge,
    nova: open ? charge : linger,
    wave: open ? 0 : release,
    cast: open ? release : 0,
    slam,
    hit: ease((e.hit || 0) / 0.16),
    look: gaze(e),
  };
}
// Each joint inherits the rotation of the previous segment. Build one tapered silhouette around the spine.
function arm(q, s, index, c) {
  const { t, seal, nova, wave, cast, slam, phase, hit } = q;
  const front = index === 2,
    under = index === 3;
  const tipLift = seal * 0.65 + cast * 0.37 - slam * 0.78,
    spread = wave * 0.6 - nova * 0.4;
  const seed = index * 1.91 + s * 0.73,
    phaseT = t * 2.15 + seed;
  let a = [-0.94, -0.42, 0.35, 0.69][index] + 0.08 * Math.sin(phaseT) + hit * 0.1;
  a += (front ? -0.9 : under ? 0.14 : -0.43) * tipLift + (front ? 0.87 : under ? -0.19 : 0.38) * spread;
  let x = [21, 38, 37, 20][index],
    y = [-32, -14, 4, 12][index];
  const path = [],
    L = [],
    R = [];
  for (let i = 0; i <= 15; i++) {
    const k = i / 15,
      swing = Math.sin(phaseT - 4.5 * k);
    if (i) {
      a +=
        ([0.28, -0.86, -1.26, -2.22][index] + 0.63 * swing - 0.33 * nova + 0.32 * seal) / 15 +
        k * k * (0.25 * Math.sin(phaseT * 0.63 + k) + 0.092 * (index % 2 ? 1 : -1));
      const len = [9, 8.9, 7.9, 5.4][index] + 0.23 * (phase - 1);
      x += Math.cos(a) * len;
      y += Math.sin(a) * len;
    }
    const r = (front ? 17 : under ? 10 : 15) * (1 - k * 0.91) + 0.9 * Math.sin(7 * k + phaseT);
    const nx = -Math.sin(a),
      ny = Math.cos(a);
    L.push([x + nx * r, y + ny * r]);
    R.push([x - nx * r, y - ny * r]);
    path.push({ x, y, a, r });
  }
  g.save();
  g.scale(s, 1);
  g.beginPath();
  for (const p of L) g.lineTo(...p);
  for (let i = 15; i >= 0; i--) g.lineTo(...R[i]);
  g.closePath();
  g.lineWidth = 6;
  g.strokeStyle = ink;
  g.stroke();
  g.fillStyle = c[1];
  g.fill();
  line(c[2], 3.5, ...R);
  line(c[3], 1.4, ...R.slice(3, 14));
  for (let i = 2; i < 15; i += 2) {
    const p = path[i];
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.a);
    const r = p.r;
    if (i % 4 === 0) {
      shape(ink, [-6, -r + 1], [-8, -r - 11], [6, -r + 2]);
      shape(bone, [-4, -r + 1], [-6, -r - 8], [4, -r]);
      line(ivory, 1.5, [-6, -r - 8], [3, -r]);
    }
    oval(0, r * 0.47, r * 0.57, r * 0.42, ink);
    oval(0, r * 0.47, r * 0.43, r * 0.29, seal > 0.5 || wave > 0.21 ? c[5] : c[3]);
    oval(1, r * 0.5, r * 0.27, r * 0.17, c[0]);
    g.restore();
  }
  g.translate(x, y);
  g.rotate(a + 0.32 * Math.cos(phaseT) + 0.65 * (slam + wave));
  const k = under ? 0.59 : 0.94;
  g.scale(k, k);
  piece('M-8 -4 L3 -10 Q22 -16 27 9 L14 0 L6 7 L-7 3Z', bone, 2.5, ink);
  piece('M-4 -5Q14 -18 26 7Q13 -6 4 -2Z', ivory, 0);
  if (phase > 1 && !under) eye(0, 0, 5.7, 1, q, c);
  g.restore();
}
function eye(x, y, r, i, q, c) {
  const { t, look, nova, seal, hit, wave } = q;
  const blink = (t * 0.32 + i * 0.227) % 1;
  const lid = (1 - 0.96 * ease(1 - Math.abs(blink - 0.5) / 0.047) * (1 - nova) * (1 - seal)) * (1 - 0.38 * hit + 0.2 * wave);
  g.save();
  g.translate(x, y);
  g.rotate(-Math.sign(x) * 0.18);
  g.scale(r, r);
  piece('M-1.48 -.08Q-.35 -1.74 1.45 -.09Q.4 1.49 -1.48 -.08Z', ink, 0.1, ink);
  g.scale(1, lid);
  oval(0, 0, 1.13, 0.76, c[5]);
  oval(0, 0.12, 0.99, 0.58, ivory);
  const a = look[0] * 0.32,
    b = look[1] * 0.16;
  oval(a, b, 0.49, 0.67, c[4]);
  oval(a, b, 0.17 + 0.15 * seal, 0.61, ink);
  oval(a - 0.16, b - 0.27, 0.15, 0.15, '#ffffff');
  g.restore();
}
function crest(q, c) {
  const { nova, wave, seal, t, phase } = q;
  for (let i = -3; i <= 3; i++) {
    const k = Math.abs(i),
      f = k / 3;
    g.save();
    g.translate(i * 14, -49 + f * 16);
    g.rotate(i * (0.24 + 0.1 * wave - 0.065 * nova) + 0.035 * Math.sin(3 * t + i));
    g.scale(0.94, 0.8 + phase * 0.065 + 0.24 * seal - 0.11 * f);
    piece('M-16 13L-11 -9L-4 -22L0 -48L9 -25L15 -19L12 1L0 19Z', bone, 3.2, ink);
    piece('M-14 4L-3 -22L0 -46L4 -15L-3 -9Z', ivory, 0);
    piece('M-12 5L2 -15L11 -8L14 5L1 15Z', c[1]);
    if (k % 2 === 0) {
      oval(0, -2, 4, 7, ink);
      oval(0, -3, 2.8, 5, c[5]);
    }
    g.restore();
  }
}
function mouth(q, c) {
  const { t, wave, nova, cast, hit } = q;
  const gape = 8 + 2 * Math.sin(t * 3) + nova * 11 + wave * 17 + cast * 6 + hit * 3;
  g.save();
  g.translate(0, 32 + gape * 0.22);
  oval(0, 1, 39, gape + 6, ink);
  oval(0, 0, 34, gape, c[4]);
  oval(0, 0, 27, gape * 0.83, ink);
  if (nova || wave) {
    light(0, 0, 35, c[5], nova + wave);
    oval(0, 0, 8 * nova + 5 * wave, 6 * nova + 6 * wave, ivory);
  }
  for (const s of [-1, 1]) {
    for (let j = -4; j <= 4; j++) {
      const x = j * 7.3,
        y = s * (gape + 1) * Math.sqrt(1 - (x / 36) ** 2),
        tip = y - s * (j % 3 === 0 ? 14 : 8);
      shape(ink, [x - 5, y + s * 2], [x + 5, y + s * 2], [x * 0.89, tip - s * 2]);
      shape(j % 2 ? ivory : '#e4b791', [x - 3.8, y], [x + 3.8, y], [x * 0.89, tip]);
    }
    g.save();
    g.scale(s, 1);
    g.translate(34, 2);
    g.rotate(0.1 + 0.49 * wave - 0.18 * nova + 0.06 * Math.sin(t * 4));
    piece('M-7 -6L7 -15L12 -4L9 11Q3 23 -12 22Q0 14 -7 -6Z', bone, 2.2, ink);
    piece('M6 3Q4 16 -10 21Q7 19 10 3Z', ivory, 0);
    g.restore();
  }
  g.restore();
}
export function abyssal(e, marks) {
  const q = horrorPose(e, marks),
    { t, seal, nova, cast, slam, wave, hit, phase, look } = q,
    c = colours[phase - 1];
  g.save();
  g.translate(e.x, e.y);
  g.lineJoin = g.lineCap = 'round';
  oval(0, 5, 98, 32, '#09061de0');
  oval(0, 1, 80, 24, c[4]);
  oval(0, 1, 76, 22, ink);
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14,
      u = Math.cos(a),
      v = Math.sin(a),
      r = 94 + 19 * Math.sin(i * 31) + 17 * slam;
    line(c[4], 2, [u * 72, v * 24], [u * r, v * r * 0.3], [u * (r + 15) + 7, v * (r + 15) * 0.37]);
  }
  const mid = -66 + 5 * Math.sin(t * 1.9) - 17 * seal + 14 * nova + 15 * cast - 12 * wave + 6 * slam - 6 * hit;
  if (
    !drawSovereign(g, e, 'abyssal', {
      ...q,
      scale: 1.43,
      follow: look[0],
      wind: Math.max(seal, nova),
      strike: Math.max(wave, cast),
      elev: 0.23,
      ground: 0.27,
    })
  ) {
    for (const s of [-1, 1]) {
      arm(q, s, 0, c);
      arm(q, s, 1, c);
    }
    const headY = -66 + 5 * Math.sin(t * 1.9) - 17 * seal + 14 * nova + 15 * cast - 12 * wave + 6 * slam - 6 * hit;
    // Flexible mantle connecting the head to the pit at full extension.
    for (const side of [-1, 1]) {
      const u = side * 33;
      line(ink, 26, [u, 2], [u * 0.89, headY * 0.49], [u * 0.72, headY]);
      line(c[1], 20, [u, 2], [u * 0.89, headY * 0.49], [u * 0.72, headY]);
      line(c[2], 5, [u, 0], [u * 0.91, headY * 0.5], [u * 0.7, headY]);
    }
    g.save();
    g.translate(look[0] * 6, headY);
    g.rotate(0.08 * look[0] + 0.08 * hit);
    crest(q, c);
    const skin = g.createRadialGradient(-14, -30, 2, 0, -3, 74);
    skin.addColorStop(0, hit > 0.65 ? '#ffe0db' : c[3]);
    skin.addColorStop(0.49, c[2]);
    skin.addColorStop(0.86, c[1]);
    skin.addColorStop(1, c[0]);
    piece('M-55 17Q-80 -39 -38 -54Q-17 -48 0 -68Q21 -48 38 -54Q84 -34 54 22L42 47L17 59L0 57L-27 54L-51 41Z', skin, 4, ink);
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      piece('M3 -38Q33 -35 50 -55L53 -38L24 -20L14 -11Z', c[0], 1.8, ink);
      piece('M14 -34L37 -37L50 -50L43 -35L22 -26Z', c[3], 0);
      for (let j = 0; j < 3; j++) line(c[0], 3, [44, -8 + j * 12], [57, -22 + j * 12], [59, -33 + j * 12]);
      g.restore();
    }
    const eyes = [
      [0, -5, 19],
      [-33, -21, 9],
      [33, -21, 9],
      [-40, 4, 7],
      [40, 4, 7],
      [-13, -39, 6],
      [13, -39, 6],
      [-28, 16, 5],
      [28, 16, 5],
    ];
    for (let i = 0; i < 3 + phase * 2; i++) eye(...eyes[i], i, q, c);
    mouth(q, c);
    g.restore();
    for (const s of [-1, 1]) {
      arm(q, s, 2, c);
      arm(q, s, 3, c);
    }
  }
  const headY = mid;
  if (seal + wave > 0.04)
    for (let i = 0; i < 16; i++) {
      const u = (t * 1.5 + i * 0.381) % 1,
        a = i * 2.4,
        r = wave ? 42 + u * 86 : 120 - 75 * u;
      oval(r * Math.cos(a), headY + r * 0.59 * Math.sin(a), 1.6 + u, 1.6 + u, c[5], a);
    }
  g.restore();
}
