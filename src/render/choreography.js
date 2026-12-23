// Render-time envelopes. Smooth gaps between network ticks without predicting a release or changing an actor.
import { state } from '../core/state.js';
import { nearestAlive } from '../core/party.js';
import { ctx as g } from './canvas.js';
import { light as halo } from './gradients.js';

export const tau = 2 * Math.PI;
export function ease(v) {
  return v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
}
export function impact(age, duration = 0.42) {
  if (!(age >= 0 && age < duration)) return 0;
  const p = age / duration;
  return ease(p / 0.15) * ease((1 - p) / 0.85);
}
const clocks = new WeakMap();
// A timer of the game, smooth between two of its steps. One that does not change stands still (a stunned foe).
export function countdown(owner, key) {
  const v = owner[key];
  if (!Number.isFinite(v)) return Infinity;
  const now = state.time;
  let lookup = clocks.get(owner);
  if (!lookup) clocks.set(owner, (lookup = Object.create(null)));
  let prev = lookup[key];
  if (!prev || prev.value !== v || prev.time > now) {
    if (!prev) lookup[key] = prev = {};
    prev.time = now;
    prev.value = v;
  }
  return Math.max(0, v - Math.min(0.095, now - prev.time));
}
export function gaze(e) {
  const hero = nearestAlive(e).avatar;
  const dx = hero.x - e.x,
    dy = hero.y - e.y,
    d = Math.max(60, Math.hypot(dx, dy));
  return [dx / d, dy / d];
}
export function light(x, y, r, hue, a) {
  if (a < 0.005) return;
  const was = g.globalAlpha;
  g.globalAlpha = was * Math.min(1, a);
  halo(g, x, y, r, hue);
  g.globalAlpha = was;
}
