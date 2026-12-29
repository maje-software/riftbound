// Machine windups, weapon releases and repair links follow the host's cast and its original target.
import { state } from '../core/state.js';
import { ctx as g } from './canvas.js';
import { sat } from './battlePaint.js';
import { current } from './orisonStorm.js';
import { dot, flare, ray, star, jade, white, gold, tau } from './helixForge.js';

const { cos, sin, PI } = Math;
// Interpolate between snapshots against the same clock as the floor warning.
export function strikeAge(e) {
  if (!e.strike) return -10;
  return e.strike.at == null ? e.anim - e.impact : state.time - e.strike.at - e.strike.delay;
}
export function strikePose(e) {
  const s = e.strike;
  if (!s) return null;
  const left = -strikeAge(e);
  if (left < -0.46 || left > s.delay) return null;
  const wind = sat(1 - left / s.delay);
  const recoil = sin(PI * sat(-left / 0.42));
  const angle = s.a ?? Math.atan2(s.y - e.y, s.x - e.x);
  const brace = wind * wind * sat(1 + left / 0.14);
  return { left, wind, recoil, angle, brace };
}
function burst(x, y, r, c, age, seed) {
  const f = sat(age / 0.42);
  if (f === 1) return;
  g.save();
  g.globalAlpha *= 1 - f;
  const radius = r * (0.25 + Math.sqrt(f));
  for (let j = 0; j < 9; j++) {
    const a = seed + (j * tau) / 9;
    const d = radius * (1 + 0.22 * sin(j * 7 + seed));
    ray(x + cos(a) * d * 0.65, y + sin(a) * d * 0.68, x + cos(a) * d, y + sin(a) * d, c, 3);
    star(x + cos(a) * d, y + sin(a) * d, 4 + (j % 4), white, a);
  }
  flare(x, y, Math.max(2, r * (1 - f) * 0.38), c);
  g.restore();
}
export function weaponFx(e, pose, c, t) {
  if (e.repair && e.anim - e.repair.at < 0.65) {
    const x = e.repair.x - e.x,
      y = e.repair.y - e.y - 35;
    const u = sat((e.anim - e.repair.at) / 0.65);
    g.save();
    g.globalAlpha *= 1 - u * u;
    current(t, 0, -39, x, y, jade, 3, 0.52);
    for (let i = 0; i < 4; i++) {
      const f = (u + i * 0.25) % 1;
      star(x * f, -39 + (y + 39) * f, 7, white, t);
    }
    g.restore();
  }
  if (!pose) return;
  const { left, wind, recoil, angle, brace } = pose;
  const d = e.r * (e.boss ? 1.28 : 1.07),
    x = cos(angle) * d,
    y = sin(angle) * d - e.r * 1.15;
  const s = e.strike;
  if (left > 0) {
    const n = e.boss ? 9 : 4;
    for (let i = 0; i < n; i++) {
      const a = t * 4 + (i * tau) / n;
      const dist = d * (1.2 - 0.82 * wind) * (0.9 + 0.2 * cos(t * 7 + i));
      star(x + cos(a) * dist, y + sin(a) * dist, 2 + 4 * wind, c, a);
    }
    flare(x, y, 2 + brace * d * 0.18, c);
  }
  // Trace the round right into the impact mark. The disc on the floor alone deals damage.
  if (s.kind === 'circle' && left > 0) {
    const flight = Math.min(0.56, s.delay);
    if (left < flight) {
      const u = 1 - left / flight;
      const pos = (f) => [x + (s.x - e.x - x) * f, y + (s.y - e.y - y) * f - 115 * sin(PI * f)];
      const [qx, qy] = pos(u);
      ray(...pos(Math.max(0, u - 0.09)), qx, qy, c, 5);
      flare(qx, qy, 8, gold);
      star(qx, qy, 11, c, t * 9);
    }
  }
  if (left <= 0) {
    const px = s.x - e.x,
      py = s.y - e.y;
    if (s.kind === 'circle') burst(px, py, e.boss ? 95 : 65, c, -left, e.seed);
    else {
      const nozzle = s.kind === 'line' || s.kind === 'beam' || s.kind === 'cone';
      if (nozzle && recoil > 0) current(t, x, y, px, py, c, 4, recoil * 0.77);
      burst(x, y, e.r * 1.09, c, -left, e.seed);
    }
  }
}
export function assembly(e, c) {
  if (e.anim >= 0.52 || e.fixed || e.seated || !e.ai) return;
  const u = sat(e.anim / 0.52),
    r = e.r * 1.45;
  g.save();
  g.globalAlpha *= 1 - u;
  dot(0, -r * u, r, r * 0.4, null, c, 4);
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10 + e.seed;
    const x = cos(a) * r,
      y = sin(a) * r * 0.38;
    ray(x, y, x, y - r * (1.5 + sin(a + u * 6)), c + '97', 3);
    star(x, y - r * u, 7, white, a);
  }
  g.restore();
}
