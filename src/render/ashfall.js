// Falling clinker. The descending core, cast shadow and impact all meet the same target on h.wait.
import { ctx as g } from './canvas.js';
import { state } from '../core/state.js';
import { art, circle, line, still } from './battlePaint.js';
import { glow } from './landscape.js';
import { keep } from './gradients.js';
const { sin, cos, PI, abs, min, max, sqrt } = Math;
function clinker(x, y, scale, roll) {
  g.save();
  g.translate(x, y);
  g.rotate(roll);
  g.scale(scale, scale);
  still('clinker', 48, 48, 24, lump);
  g.restore();
}
function lump() {
  // A liquid interior shows between the plates. Keep a dark silhouette against the fire.
  art('M-19 -6L-12 -18L-2 -21L14 -16L20 -4L17 12L4 20L-12 17L-20 6Z', '#ff8420', '#59131a', 3);
  art('M-19 -6L-12 -18L-1 -20L-5 -9L-1 -4L-8 3L-18 0Z', '#241527');
  art('M-18 -5L-13 -16L-4 -19L-9 -12L-8 -7Z', '#914139');
  art('M-2 -12L2 -20L14 -16L19 -7L11 -7L5 -1L0 -3Z', '#37192b');
  art('M3 -18L12 -15L17 -9L8 -13L3 -9Z', '#b24b2f');
  art('M-18 3L-8 5L-2 -1L5 1L8 9L-2 16L-10 16L-18 9Z', '#1e1220');
  art('M-16 5L-6 8L-2 15L-10 13Z', '#623237');
  art('M18 -5L12 -5L7 1L12 7L5 17L16 12Z', '#49202a');
  line('#fff489', 1.5, -18, 1, -8, 4, -2, -2, 6, 0, 11, -6, 17, -6);
  line('#ffc73d', 1.6, -4, -7, 0, -1, -1, 5);
  line('#fff98a', 1.3, 10, 7, 3, 13, 3, 18);
}
function wake(t, seed) {
  // Flame lobes taper along the velocity, with successive folds lit from inside.
  for (let j = 0; j < 13; j++) {
    const f = j / 12,
      a = t * 9 + seed + j * 8.317;
    circle(sin(a) * 12 * f, -25 - 111 * f, 14 + f * 7, 15 + 4 * f, '#351428' + (j < 8 ? '57' : '32'), a);
  }
  for (let j = 0; j < 15; j++) {
    const u = (j * 0.618 + t * 1.6) % 1,
      l = 23 + u * 113,
      d = sin(j * 17 + seed) * ((1 - u) * 19 + 7),
      s = sin(t * 13 + j * 43);
    g.beginPath();
    g.moveTo(d - 15 * (1 - u), -5);
    g.bezierCurveTo(d - 18, -l * 0.57, d + s * 16, -l * 0.32, d + s * 7, -l);
    g.quadraticCurveTo(d + s * 18 + 14, -l * 0.39, d + 8, -3);
    g.fillStyle = j < 7 ? '#de301188' : j < 11 ? '#ff7717cc' : '#ffca43bd';
    g.fill();
  }
  art('M-21 1Q-32 -21 -16 -61Q-19 -37 -8 -30L1 -90L9 -27L25 -53Q19 -23 25 -8L15 14L-9 22Z', '#ffb426bd');
  for (let i = 0; i < 21; i++) {
    const u = (i * 0.384 + t * 1.7) % 1,
      x = sin(33 * i + seed) * (17 + 23 * u);
    line(i % 3 ? '#ff9034' : '#ffeda0', 1.1 + (i % 3), x, -u * 116, x + 2 * sin(i), -u * 131 - 3);
  }
}
const seedOf = (h) => h.x * 0.017 + h.y * 0.042 + h.wait * 13;
// Where it will strike: the field first, its edge and the burst (edge) above whoever stands there.
export function meteor(h, edge) {
  const f = max(0, min(1, h.age / h.wait)),
    age = h.age - h.wait;
  const r = h.r,
    t = state.time,
    seed = seedOf(h);
  const live = age >= 0,
    k = max(0, min(1, age / h.life));
  if (!edge) {
    const field = keep('meteor ' + r + live, () => {
      const c = g.createRadialGradient(0, 0, 0, 0, 0, r);
      c.addColorStop(0, live ? '#fffca6' : '#38081933');
      c.addColorStop(0.63, live ? '#ff952f' : '#d1291530');
      c.addColorStop(1, live ? '#ca2011' : '#fc381870');
      return c;
    });
    circle(0, 0, r, r, field);
    if (!live) {
      const under = r * (1 - f);
      circle(0, 0, under, under, null, 0, '#ffdf91', 1.9);
      circle(0, 4, 10 + f * 13, 5 + f * 9, '#1d0d22af');
    }
    for (let i = 0; i < 8; i++) {
      const a = seed + i * 2.4;
      g.save();
      g.rotate(a);
      line(
        live ? '#fff9ab' : '#ff954595',
        live ? 3 : 1.5,
        0,
        0,
        r * 0.22,
        -6,
        r * 0.43,
        5,
        r * 0.39,
        1,
        r * (live ? 0.91 : f * 0.65),
        sin(i) * 7,
      );
      g.restore();
    }
  } else {
    circle(0, 0, r, r, null, 0, '#400e1f', 5);
    circle(0, 0, r, r, null, 0, live ? '#fff6bf' : '#ff6b46', 2.8);
    for (let j = 0; j < 4; j++) {
      g.save();
      g.rotate((j * PI) / 2 + seed + t * 0.38);
      g.translate(r, 0);
      art('M3 -7L-9 0L3 7L0 0Z', '#fff8c7', '#d73e24', 1.5);
      g.restore();
    }
    if (live) {
      const u = sqrt(k);
      circle(0, 0, r * u, r * u, null, 0, '#fff99e', max(1, 9 * (1 - k)));
      glow(0, 0, r * 1.17, '#ff8028', 1 - k);
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4 + seed,
          v = (0.44 + 0.53 * abs(sin(i * 45))) * u * r;
        const x = cos(a) * v,
          y = sin(a) * v * 0.81 - 4 * k * (1 - k) * (14 + (i % 5) * 9);
        line(i % 2 ? '#ffdf69' : '#ff6720', 2.5, x * 0.61, y * 0.47, x, y);
        clinker(x, y, (1 - k) * (0.11 + (i % 4) * 0.073), seed + k * i);
      }
    }
  }
}
// The rock itself on its way down, and what breaks off it.
export function coal(h) {
  const f = max(0, min(1, h.age / h.wait)),
    t = state.time,
    seed = seedOf(h);
  const height = (1 - f) * (1 + 0.55 * f);
  const drift = 0.44 + 0.18 * sin(seed),
    size = (0.56 + 0.5 * f) * min(1.28, h.r / 77);
  g.save();
  g.globalAlpha *= 0.83;
  g.translate(h.x + height * 290 * drift, h.y - height * 290);
  g.rotate(Math.atan(drift));
  g.scale(size, size);
  glow(0, -12, 82, '#ff6b15', 0.63);
  wake(t, seed);
  clinker(0, 0, 1, t * 3.4 + seed);
  for (let j = 0; j < 4; j++)
    clinker(
      (j % 2 ? -1 : 1) * (24 + sin(j + t * 7) * 9),
      -21 - j * 19 + 5 * cos(t * 8 + j),
      0.16 + 0.1 * sin(j * 12.7 + seed),
      j + t * 7,
    );
  g.restore();
}
