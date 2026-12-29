// Secondary ordnance follows the same replicated shapes as collision, even when its next salvo is already charging.
import { shapes } from '../combat/shapes.js';
import { state } from '../core/state.js';
import { ctx as g, inView } from './canvas.js';
import { sat } from './battlePaint.js';
import { current } from './orisonStorm.js';
import { at, arc, dot, star, flare, diamond, ray, ink, white, gold, tau } from './helixForge.js';

const { cos, sin, PI } = Math;
const mounts = [];
const launches = new WeakMap();
let world;
// Sampling after joint transforms makes a shot originate at a moving muzzle at any camera scale.
export function beginArsenal() {
  mounts.length = 0;
  world = g.getTransform().inverse();
}
export function muzzle(i, s, x, y) {
  if (!world) return;
  const p = g.getTransform().transformPoint({ x, y });
  mounts[i * 2 + (s > 0 ? 1 : 0)] = world.transformPoint(p);
}

function launch(s, age) {
  const flight = Math.min(0.52, s.delay * 0.73);
  if (age < -flight || age >= 0) return;
  const u = 1 + age / flight;
  const origin = launches.get(s) || mounts[s.emitter * 2 + (s.salvoIndex % 2)];
  if (!origin) return;
  launches.set(s, origin);
  const c = s.color,
    dx = s.x - origin.x,
    dy = s.y - origin.y;
  const loft = s.emitter === 1 ? 184 : 99;
  const x = origin.x + dx * u,
    y = origin.y + dy * u - loft * sin(PI * u);
  const angle = Math.atan2(dy - loft * PI * cos(PI * u), dx);
  if (!inView(x, y, 200)) return;
  for (let j = 0; j < 6; j++) {
    const a = Math.max(0, u - j * 0.032),
      b = Math.max(0, u - (j + 1) * 0.032);
    ray(
      origin.x + dx * a,
      origin.y + dy * a - loft * sin(PI * a),
      origin.x + dx * b,
      origin.y + dy * b - loft * sin(PI * b),
      c + 'ac',
      9 - j * 1.4,
    );
  }
  at(x, y, angle, 1, 1, () => {
    if (s.emitter === 1) {
      diamond(0, 0, 24, 10, ink, gold, 2.8);
      diamond(7, 0, 14, 6, c);
      flare(-14, 0, 7, c);
    } else {
      diamond(0, 0, 31, 7, white, c, 3);
      star(5, 0, 12, c, u * tau);
    }
  });
}
function detonation(s, age) {
  const c = s.color;
  if (!inView(s.x, s.y, 260)) return;
  const f = sat(age / 0.43),
    r = Math.min(s.r, 208);
  g.save();
  g.globalAlpha *= 1 - f;
  const radius = r * (0.2 + 0.79 * Math.sqrt(f));
  dot(s.x, s.y, radius, radius * 0.76, null, c, 6);
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8 + s.salvoIndex,
      x = s.x + radius * 0.8 * cos(a),
      y = s.y + radius * 0.59 * sin(a);
    const v = r * (0.25 + (0.6 * (j % 3)) / 3) * sin(PI * f);
    ray(x, y, x + 0.18 * v * cos(a), y - v, c, 5);
    star(x + 0.18 * v * cos(a), y - v, 9, white, a);
  }
  if (s.emitter === 2 || s.emitter === 3) current(state.time, s.x + 27, s.y - 235, s.x, s.y, c, s.salvoIndex, 0.87);
  flare(s.x, s.y, 18 + r * 0.11, c);
  g.restore();
}
function pillar(s, age) {
  const t = state.time,
    c = s.color;
  const u = sat(1 + age / s.delay);
  const y = s.y - 39 - 9 * sin(t * 7 + s.salvoIndex);
  const glow = age < 0 ? u : sat(1 - (age - s.lasts + 0.25) / 0.25);
  g.save();
  g.globalAlpha *= glow;
  dot(s.x, s.y, 36, 17, ink, c, 3);
  ray(s.x, y, s.x, s.y, c, 4);
  diamond(s.x, y, 20, 38, ink, c, 4);
  flare(s.x, y, 9 + glow * 6, c);
  star(s.x, y, 24, white, t * 3);
  g.restore();
}

export function discharge() {
  world = null;
  for (const s of shapes) {
    if (!s.helix || s.emitter == null) continue;
    const age = s.age - s.delay;
    if (s.kind === 'beam' && inView(s.x, s.y, 145)) {
      pillar(s, age);
    } else if (s.kind === 'circle' || s.kind === 'pool') {
      if (age < 0) launch(s, age);
      else if (age < 0.43) detonation(s, age);
    } else if (s.kind === 'cone' && age > -0.06 && age < 0.32) {
      const f = sat((age + 0.06) / 0.38);
      g.save();
      g.globalAlpha *= 1 - f;
      const r = s.r * (0.23 + 0.77 * Math.sqrt(f));
      arc(s.x, s.y, r, s.a - s.w, s.a + s.w, s.color + '66', 63);
      arc(s.x, s.y, r, s.a - s.w, s.a + s.w, white, 8);
      for (let j = 0; j < 14; j++) {
        const a = s.a - s.w + (j * 2 * s.w) / 13;
        star(s.x + r * cos(a), s.y + r * sin(a), 19, s.color, a);
      }
      g.restore();
    } else if (s.kind === 'line' && age >= 0 && age < 0.29) {
      const u = sat(age / 0.23),
        x = s.x + u * s.len * cos(s.a),
        y = s.y + u * s.len * sin(s.a);
      if (inView(x, y, 190)) {
        at(x, y, s.a, 1, 1, () => {
          diamond(0, 0, 32, s.half * 1.3, white, s.color, 3);
          flare(0, 0, 19, s.color);
        });
      }
    }
  }
}
