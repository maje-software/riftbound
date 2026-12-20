// Carved ice and red marble beneath the den and the blood altar. Bake stone once and animate only the surface details.
import { hash2 } from '../core/math.js';
import { plant } from './silva.js';
const { cos, sin, PI, min, max, abs } = Math;
const tau = PI * 2;
const C = (x, y, c) => [x * cos(c) - y * sin(c), x * sin(c) + y * cos(c)];
function poly(g, fill, ...pts) {
  g.fillStyle = fill;
  g.beginPath();
  for (const v of pts) g.lineTo(...v);
  g.closePath();
  g.fill();
}
function stroke(g, fill, width, ...pts) {
  g.strokeStyle = fill;
  g.lineWidth = width;
  g.beginPath();
  for (const v of pts) g.lineTo(...v);
  g.stroke();
}
function ellipse(g, x, y, w, h, color, angle = 0) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, w, h, angle, 0, tau);
  g.fill();
}
function radial(g, x, y, size, steps) {
  const grad = g.createRadialGradient(x, y, 0, x, y, size);
  for (const [n, c] of steps) grad.addColorStop(n, c);
  ellipse(g, x, y, size, size, grad);
}
function circle(g, r, width, col) {
  g.strokeStyle = col;
  g.lineWidth = width;
  g.beginPath();
  g.arc(0, 0, r, 0, tau);
  g.stroke();
}
function faceted(g, x, y, w, h, j, hot = false) {
  const u = x + w * 0.55 * (hash2(j, 18) - 0.5),
    root = y + 3;
  const n = hash2(j, 533);
  const cap = [u, y - h],
    ridge = [u - w * (0.12 + n * 0.19), y - h * (0.66 + n * 0.21)];
  const left = [x - w, y - h * (0.64 + 0.07 * n)],
    right = [x + w * 0.9, y - h * (0.59 + 0.26 * n)],
    mid = [u + w * 0.41, y - h * (0.54 + 0.18 * n)];
  const lo = [x - w, root],
    ro = [x + w, root],
    centre = [x - w * 0.15, root + 5],
    quarter = [x + w * 0.42, root - 1];
  const mat = g.createLinearGradient(x, y, x, y - h);
  mat.addColorStop(0, hot ? '#1b1325' : '#1d4065');
  mat.addColorStop(0.54, hot ? '#5e2837' : '#529fc9');
  mat.addColorStop(0.92, hot ? '#bd7259' : '#b3ebf5');
  poly(g, mat, lo, left, ridge, mid, right, ro, centre);
  poly(g, hot ? '#b55e54' : '#c4ecfc', left, cap, ridge);
  poly(g, hot ? '#caa484' : '#f5ffff', ridge, cap, right, mid);
  poly(g, hot ? '#ac553f' : '#97d8ec', left, ridge, mid);
  poly(g, '#07193645', mid, right, ro, quarter);
  poly(g, '#f9faff42', left, lo, centre, ridge);
  poly(g, '#aaf7ff27', ridge, mid, quarter, centre);
  stroke(g, hot ? '#ffb57f' : '#f6ffff', 1.24, left, cap, right);
  stroke(g, hot ? '#86464a' : '#defaffb5', 1.14, ridge, mid, quarter);
  poly(g, '#12213a58', lo, [u + 2, y - h * 0.22], quarter);
  if (!hot) {
    const t = [u + w * 0.17, y - h * 0.54];
    stroke(g, '#cdffff77', 1.2, [x - w, y - h * 0.25], t, [t[0] + w * 0.75, t[1] - h * 0.09]);
    stroke(g, '#ffffff8c', 1.4, mid, [mid[0] - 0.12 * w, y - h * 0.36]);
  }
}
let teeth;
function wallSprites() {
  return Array.from({ length: 7 }, (_, j) => {
    const c = document.createElement('canvas');
    c.width = 186;
    c.height = 304;
    const g = c.getContext('2d');
    g.scale(2, 2);
    g.translate(46, 135);
    ellipse(g, 0, 2, 40, 11, '#0b224844');
    faceted(g, 0, 0, 27, 130 - (j % 3) * 10, j + 13);
    faceted(g, -20, 6, 18, 74 + hash2(j, 7) * 16, j + 4);
    faceted(g, 18, 1, 17, 44 + hash2(j, 9) * 28, j);
    faceted(g, -4, 8, 21, 29 + hash2(j, 13) * 20, j + 30);
    return c;
  });
}
export function iceTooth(g, x, y, w, h, i) {
  if (h < 2) return;
  teeth ??= wallSprites();
  g.drawImage(teeth[i % teeth.length], x - w * 1.37, y - h, w * 2.74, h * 1.125);
}
function fissure(g, x, y, a, stride, steps, seed, branch) {
  let prev = [x, y];
  for (let j = 0; j < steps; j++) {
    const v = a + (hash2(seed, j * 2) - 0.5) * 1.17;
    const next = [prev[0] + cos(v) * stride, prev[1] + sin(v) * stride];
    const w = ((steps - j) / steps) * (branch ? 2.1 : 1.04);
    stroke(g, '#11315b3b', w * 2.8, prev, next);
    stroke(g, '#ecffff9c', w, [prev[0], prev[1] - 1.32], [next[0], next[1] - 1.32]);
    if (branch && j % 3 === 1) fissure(g, ...next, a + (j % 2 ? 1 : -1) * 0.77, stride * 0.48, 4, seed + j, false);
    prev = next;
  }
}
// Pressure fractures, bubbles in layers and snow drifts. The fight's damage indicators are added in a later pass.
export function carveDen(g, r) {
  radial(g, 0, 0, r + 64, [
    [0, '#789ab1'],
    [0.4, '#6b98aeee'],
    [0.73, '#89b4cfe6'],
    [0.83, '#a7c8e6de'],
    [0.92, '#d8eefddb'],
    [1, '#d7e8ee00'],
  ]);
  g.save();
  g.beginPath();
  g.arc(0, 0, r * 0.98, 0, tau);
  g.clip();
  const wash = g.createLinearGradient(-r, -r, r, r);
  for (const [u, col] of [
    [0, '#132134a3'],
    [0.34, '#27496694'],
    [0.58, '#386b9422'],
    [0.72, '#dfffff55'],
    [1, '#ddeaffbb'],
  ])
    wash.addColorStop(u, col);
  g.fillStyle = wash;
  g.fillRect(-r, -r, r * 2, r * 2);
  for (let i = 0; i < 58; i++) {
    const x = (hash2(i, 314) - 0.5) * r * 2,
      y = (hash2(i, 838) - 0.5) * r * 2;
    radial(g, x, y, 78 + hash2(i, 52) * 169, [
      [0, i % 3 ? '#94cffb29' : '#0d1f5044'],
      [1, '#96daf700'],
    ]);
  }
  // The paler shards look trapped under the surface.
  for (let i = 0; i < 550; i++) {
    const x = (hash2(i, 25) - 0.5) * r * 2,
      y = (hash2(i, 204) - 0.5) * r * 2,
      w = 28 + hash2(i, 409) * 124,
      h = 1 + hash2(i, 426) * 54;
    poly(
      g,
      i % 5 ? '#b7ebff12' : '#10356713',
      [x, y],
      [x + w, y - h * 0.43],
      [x + w * 0.6, y + h * 0.45],
      [x - w * 0.2, y + h * 0.25],
    );
    if (i % 4) continue;
    for (let j = 0; j < 7; j++) {
      const a = hash2(j + 48, i) * tau,
        rho = hash2(i, j * 5) * 23,
        sz = 0.5 + hash2(i, j + 6) * 1.6;
      const xx = x + rho * cos(a),
        yy = y + rho * sin(a);
      ellipse(g, xx, yy, sz, sz * 0.8, '#30568247');
      ellipse(g, xx, yy - 1.25, sz, sz * 0.48, '#e7f8ff87');
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = (tau * (i + hash2(i, 39) * 0.54)) / 22,
      q = i % 3 ? r * 0.93 : r * 0.59;
    fissure(g, cos(a) * q, sin(a) * q, a + PI + hash2(i, 368) - 0.5, 18 + hash2(i, 42) * 23, 7 + (i % 7), i * 9 + 15, true);
  }
  for (let i = 0; i < 8; i++) {
    g.save();
    const a = i * 0.797;
    g.translate(cos(a) * 351, sin(a) * 410);
    g.rotate(a - 0.39);
    for (let j = -1; j < 3; j++) {
      const y = j * 9.1;
      g.beginPath();
      g.moveTo(-47 + j * 5, y - 6);
      g.quadraticCurveTo(-13, y + 7, 55 - abs(j) * 10, y);
      g.quadraticCurveTo(2, y + 15, -47 + j * 5, y - 6);
      g.fillStyle = '#1b355767';
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = '#e3faff96';
      g.stroke();
    }
    g.restore();
  }
  g.restore();
  for (let i = 0; i < 134; i++) {
    const a = ((i + 0.3 * hash2(i, 81)) * tau) / 134,
      rad = r + hash2(i, 96) * 42 - 24,
      x = rad * cos(a),
      y = rad * sin(a),
      h = 9 + hash2(i, 18) * 41;
    g.save();
    g.translate(x, y);
    g.rotate(a - PI * 0.5);
    g.scale(1.3, 0.71);
    radial(g, 0, 0, h * 1.34, [
      [0, '#f8fbfb'],
      [0.38, '#ecfaffbd'],
      [1, '#e4f2fd00'],
    ]);
    g.restore();
    if (i % 4 === 0) plant(g, 'cobble1' + (i % 8 ? '0' : '1'), x, y, h * 1.18);
    if (i % 3 === 0) faceted(g, x - 2, y + 9, h * 0.25, h * 0.87, i);
    if (i % 9 === 0) plant(g, 'icepost', x + 12, y + 8, h * 1.46);
  }
  const y = -r;
  g.save();
  g.translate(0, y + 25);
  ellipse(g, 0, 7, 211, 34, '#091f4166');
  plant(g, 'hoarfrost', -2, -15, 267, 427);
  plant(g, 'fell31', -143, 1, 138, 217);
  plant(g, 'fell32', 117, 4, 159, 209);
  const cave = g.createLinearGradient(0, -64, 0, 18);
  cave.addColorStop(0, '#000008');
  cave.addColorStop(0.69, '#0b253c');
  cave.addColorStop(1, '#375875');
  poly(g, cave, [-83, 5], [-62, -42], [-37, -68], [-4, -76], [56, -57], [81, -1], [32, 8], [-48, 11]);
  for (let j = 0; j < 11; j++) {
    const a = ((j + 1) * PI) / 12,
      x = 91 * cos(a),
      y = 12 - 94 * sin(a);
    plant(g, 'cobble1' + (j % 2), x, y, 43 + hash2(j, 17) * 27);
    if (j > 1 && j < 10) {
      const p = y + 12 + hash2(j, 27) * 7;
      poly(g, '#96c1d6', [x - 7, p], [x + 2, p + 21 + hash2(j, 57) * 22], [x + 8, p]);
      poly(g, '#e8ffff', [x - 5, p], [x + 2, p + 20 + hash2(j, 57) * 22], [x + 2, p - 2]);
    }
  }
  for (const s of [-1, 1]) {
    plant(g, 'rime', s * 195, -8, 148);
    plant(g, 'rime', s * 244, 14, 82);
    faceted(g, s * 85, 7, 16, 76, s + 27);
    faceted(g, s * 108, 12, 17, 49, 3 - s);
    faceted(g, s * 68, 11, 12, 34, 86 - s);
  }
  radial(g, 0, 2, 69, [
    [0, '#598bd546'],
    [1, '#4896f900'],
  ]);
  g.restore();
}
export function denGleam(g, x, y, r, t, spiritual) {
  g.save();
  g.translate(x, y);
  for (let i = 0; i < 46; i++) {
    const a = hash2(i, 8) * tau,
      rho = (0.33 + 0.62 * hash2(i, 98)) * r;
    const fade = max(0, sin(t * (1.4 + hash2(i, 76)) + i * 0.9)) ** 6;
    if (fade < 0.03) continue;
    const x = cos(a) * rho,
      y = sin(a) * rho;
    g.globalAlpha = 0.8 * fade;
    const color = spiritual ? '#cbfff2' : '#e9ffff';
    stroke(g, color, 1.15, [x - 3, y], [x + 3, y]);
    stroke(g, color, 1.08, [x, y - 6], [x, y + 6]);
  }
  if (spiritual) {
    const a = t * 0.17;
    for (let i = 0; i < 12; i++) {
      const v = a + (i * tau) / 12,
        ring = 350 + 46 * sin(t * 0.83 + i);
      radial(g, cos(v) * ring, sin(v) * ring, 126, [
        [0, '#76cdea33'],
        [1, '#2f91ff00'],
      ]);
    }
  }
  g.restore();
}
function arch(g, origin, r1, r2, angle, h, material) {
  const a = angle - h,
    b = angle + h;
  g.beginPath();
  g.arc(0, 0, r2, a, b);
  g.arc(0, 0, r1, b, a, true);
  g.closePath();
  g.fillStyle = material;
  g.fill();
  g.strokeStyle = '#07040ab0';
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.arc(0, 0, r2 - 2, a + 0.006, b - 0.006);
  g.lineWidth = 1.5;
  g.strokeStyle = origin ? '#d9ab7a6b' : '#eccac339';
  g.stroke();
}
function reliquaryFloor() {
  const c = document.createElement('canvas');
  c.width = c.height = 1272;
  const g = c.getContext('2d');
  g.translate(636, 636);
  g.scale(1.5, 1.5);
  radial(g, 0, 0, 424, [
    [0, '#090511'],
    [0.68, '#110b1bfc'],
    [0.88, '#28121c97'],
    [1, '#0f040800'],
  ]);
  for (let j = 0; j < 7; j++) {
    const radius = 54 + j * 43,
      n = 8 * (2 + j);
    for (let i = 0; i < n; i++) {
      const a = ((i + j * 0.38) * tau) / n,
        outer = radius + 41;
      if (j === 6 && hash2(i, 32) < 0.36) continue;
      const mat = g.createLinearGradient(...C(radius, 0, a), ...C(outer, 0, a));
      const warm = (i + j) % 4 === 0;
      mat.addColorStop(0, warm ? '#3b2536' : '#2e2333');
      mat.addColorStop(0.68, warm ? '#4a3240' : '#3f303e');
      mat.addColorStop(1, '#231929');
      arch(g, warm, radius, outer, a, PI / n - 0.003, mat);
    }
  }
  for (let i = 0; i < 72; i++) {
    const angle = hash2(i, 1) * tau,
      l = hash2(i, 24) * 273 + 57;
    stroke(g, '#e4b7c121', 0.85, C(l, -7, angle), C(l + 16, -1, angle), C(l + 27, 1, angle + 0.008), C(l + 31, 3, angle));
  }
  for (const r of [71, 124, 205, 278, 309]) {
    circle(g, r, 8, '#0d0a14');
    circle(g, r, 5, '#725338');
    circle(g, r - 1.6, 1.5, '#dfad6f');
    circle(g, r + 1, 1.2, '#36222a');
  }
  for (let i = 0; i < 12; i++) {
    g.save();
    g.rotate((i * PI) / 6);
    stroke(g, '#180718', 11, [64, 0], [300, 0]);
    stroke(g, '#812132', 5, [68, 0], [298, 0]);
    stroke(g, '#ce4841', 1, [69, -1], [298, -1]);
    poly(g, '#ab7747', [152, -2], [205, -29], [255, 0], [205, 29]);
    poly(g, '#1d1222', [158, -2], [205, -25], [249, 0], [205, 25]);
    poly(g, '#6b2339', [182, 0], [205, -11], [235, 0], [205, 11]);
    poly(g, '#9b3249', [182, 0], [205, -11], [205, 11]);
    for (const p of [124, 278]) {
      ellipse(g, p, 0, 6, 6, '#ad8253');
      ellipse(g, p - 1, 0, 3.7, 3.7, '#5f131d');
      ellipse(g, p - 2, -1.4, 1.5, 1.5, '#ef6852');
    }
    g.rotate(PI / 12);
    stroke(g, '#916043', 2, [80, 0], [100, -10], [118, 0], [100, 10], [80, 0], [101, 0], [106, 5]);
    stroke(g, '#815038', 2, [278, -21], [246, 0], [278, 21]);
    g.restore();
  }
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6 + 0.26,
      x = 321 * cos(a),
      y = 321 * sin(a);
    ellipse(g, x + 7, y + 7, 31, 14, '#0005');
    plant(g, 'cobble' + (i % 5) + (i % 2), x - 3, y + 5, 33);
    faceted(g, x, y, 11, 40 + (i % 3) * 7, i, true);
  }
  return c;
}
let altar;
export function bloodApse(g, a, t, dark) {
  altar ??= reliquaryFloor();
  g.save();
  g.translate(a.x, a.y);
  g.globalAlpha = 0.71 + 0.29 * dark;
  g.drawImage(altar, -424, -424, 848, 848);
  for (let i = 0; i < 12; i++) {
    const r = (t * 0.41 + i * 0.64) % 1,
      theta = (i * PI) / 6,
      p = 300 - r * 239,
      x = p * cos(theta),
      y = p * sin(theta);
    g.globalAlpha = (0.37 + 0.5 * dark) * sin(r * PI);
    radial(g, x, y, 18, [
      [0, '#ff2e51a3'],
      [1, '#e32f5100'],
    ]);
    ellipse(g, x, y, 1.9, 1.9, '#ffc083');
  }
  g.restore();
}
// A low snow spray around the point of impact, with clear space for the actual warning arcs.
export function powder(g, x, y, t, spread = 1) {
  if (t < 0 || t > 0.42) return;
  g.save();
  g.translate(x, y);
  const v = t / 0.42;
  for (let i = 0; i < 20; i++) {
    const angle = i * 2.4,
      f = hash2(i, 11),
      r = spread * (16 + v * (44 + f * 73));
    const h = (1.7 + f * 3) * (1 - 0.65 * v),
      px = cos(angle) * r,
      py = sin(angle) * r * 0.64 - (22 + f * 44) * 4 * v * (1 - v);
    g.globalAlpha = min(1, (1 - v) * 2) * 0.88;
    poly(g, i % 3 ? '#ebffff' : '#8be9fa', [px - h, py], [px, py - 2 * h], [px + h, py + 1], [px, py + h]);
  }
  g.restore();
}
export function crownMist(g, x, y, t, scale, alpha) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4 + t * 0.47,
      v = (t * 0.52 + i * 0.394) % 1;
    const px = cos(a) * (87 + sin(t + i) * 8),
      py = sin(a) * 40 - 104 * v;
    g.globalAlpha = alpha * sin(PI * v);
    stroke(g, '#b8fdff', 1.18, [px, py], [px - 2, py + 4]);
  }
  g.restore();
}
// Scattered votives in orbit behind the boss. No ground rings or lines parallel to a beam.
export function votives(g, x, y, t, scale, wind, phase) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  radial(g, 0, 0, 68, [
    [0, '#ff4d5f52'],
    [0.68, '#ce153334'],
    [1, '#bf0e2c00'],
  ]);
  const n = phase === 4 ? 13 : 3 + phase * 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau + t * 0.46,
      r = 46 + sin(t * 3 + i) * 1.55 + 6 * wind,
      k = 0.45 + wind * 0.8;
    const X = cos(a) * r,
      Y = sin(a) * r;
    const l = phase === 4 ? 3 : 1.88;
    g.globalAlpha = 0.78;
    ellipse(g, X, Y, l, l * 1.45, '#df2f46', a);
    ellipse(g, X - 0.3, Y - 0.62, l * 0.53, l * 0.78, '#ffb678', a);
    stroke(g, '#a82944bd', 0.83, [X, Y], [X + sin(a) * 8 * k, Y - cos(a) * 8 * k]);
  }
  g.restore();
}
