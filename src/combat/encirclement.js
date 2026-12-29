// Boss traps derive both collision and painted positions from the shared cast clock.
import { clamp } from '../core/math.js';

const age = (s, t) => clamp((t - s.delay) / s.lasts, 0, 1);
// Sweep in, cross at the centre and fly back out on the opposite side.
export function bladeAt(s, i, t) {
  const u = age(s, t);
  const a = s.a + (i * Math.PI * 2) / s.count + s.spin * u;
  const r = s.reach * (1 - u * 2);
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
}
export function gateAt(s, t) {
  const u = age(s, t);
  return { x: s.reach * (2 * u - 1), y: s.offset + s.drift * Math.sin(u * Math.PI) };
}
export function withinGate(s, dx, dy, r, t) {
  const { x, y } = gateAt(s, t),
    c = Math.cos(s.a),
    k = Math.sin(s.a);
  if (Math.abs(dx * c + dy * k - x) > s.half + r * 0.6) return false;
  const v = dy * c - dx * k;
  return Math.abs(v) < s.span + r * 0.6 && Math.abs(v - y) > s.gap - r * 0.6;
}
export function nearBlade(s, dx, dy, r, t) {
  for (let i = 0; i < s.count; i++) {
    const o = bladeAt(s, i, t);
    if ((dx - o.x) ** 2 + (dy - o.y) ** 2 < (s.radius + r * 0.6) ** 2) return true;
  }
  return false;
}
