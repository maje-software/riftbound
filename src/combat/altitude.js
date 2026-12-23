// Shared host and client rules for reach, terrain cover, the Skybreak span and projectile travel.
import { spanAt, upper, riseAt } from '../world/spans.js';
import { liftOf } from '../world/air.js';
import { pocketAt } from '../core/constants.js';
import { layerOf } from '../world/layers.js';
import { onSpine } from '../world/gloam.js';
import { rockAt } from '../world/relief.js';
import { contains, inTrialBounds, surfaceAt, surfaceZ, surfaces, walls, terrainZ } from '../world/elevation.js';
import { state } from '../core/state.js';

const deck = surfaces.find((s) => s.kind === 'bridge');
const EYE = 26;
export function heightOf(a) {
  if (Number.isFinite(a.z)) return a.z + liftOf(a);
  return surfaceZ(surfaceAt(a.x, a.y, a.surfaceId), a.x, a.y);
}
export function groundPoint(x, y, from) {
  // Picking a point under an arch from below must always choose the lower path.
  const onTop = from && (from.surfaceId === 'bridge' || (inTrialBounds(from.x, from.y) && heightOf(from) >= deck.z - 1));
  const s = surfaceAt(x, y, upper(from?.surfaceId) ? from.surfaceId : onTop ? 'bridge' : '');
  const id = s?.id || (contains(deck, x, y) ? 'strand' : '');
  return { x, y, z: surfaceZ(s, x, y), surfaceId: id };
}
export function spaceDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, heightOf(a) - heightOf(b));
}
function obstructed(x, y, ray) {
  if (!inTrialBounds(x, y)) {
    const z = terrainZ(x, y);
    // A mountain is cover at any height: the Gloamspine, the feet of the other ranges and Mount Hoarfrost (shots flew
    // through the last two, which were only walls for walking).
    if (z > ray || onSpine(x, y, 0) || rockAt(x, y)) return true;
    const span = spanAt(x, y);
    if (!span) return false;
    const top = z + riseAt(span, x);
    return ray > top - 17 && ray < top + 1;
  }
  // The arch is a slab. A ray below the soffit can pass through its opening.
  if (contains(deck, x, y) && ray > deck.z - 18 && ray < deck.z + 1) return true;
  for (const wall of walls) if (ray >= wall.z && ray < wall.z + wall.height && contains(wall, x, y)) return true;
  return surfaceZ(surfaceAt(x, y), x, y) > ray;
}
function covered(x, y, z, tx, ty, tz, clearance) {
  const dx = tx - x,
    dy = ty - y,
    dz = tz - z;
  // Steep shots need samples in Z even at a fixed X/Y. Include the end point on every tick.
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 9);
  if (!Number.isFinite(n) || n > 2048) return true;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (obstructed(x + dx * t, y + dy * t, z + clearance + dz * t)) return true;
  }
  return false;
}
export function canReach(a, b, mode = 'spell') {
  if (layerOf(a.y) !== layerOf(b.y) || pocketAt(a.x, a.y) !== pocketAt(b.x, b.y)) return false;
  const za = heightOf(a),
    zb = heightOf(b);
  if (!Number.isFinite(za + zb)) return false;
  // A short weapon can strike up stairs. A ground effect can cross rolling ground, but cannot jump a cliff.
  if (mode === 'melee' && Math.abs(za - zb) > 32) return false;
  const clearance = mode === 'area' ? 15 : mode === 'melee' ? 19 : EYE;
  return !covered(a.x, a.y, za, b.x, b.y, zb, clearance);
}
// The same for a creature that asks on every tick whether it can reach its foe: it looks again ten times a second.
const sights = new WeakMap(); // creature -> { target, mode, at, clear }
export function sees(e, target, mode = 'spell') {
  let s = sights.get(e);
  if (!s) sights.set(e, (s = { target: null, mode: '', at: 0, clear: false }));
  const age = state.time - s.at;
  if (s.target !== target || s.mode !== mode || !(age >= 0 && age < 0.1)) {
    s.target = target;
    s.mode = mode;
    s.at = state.time;
    s.clear = canReach(e, target, mode);
  }
  return s.clear;
}
export function closeEnough(a, b, range, mode = 'melee') {
  return Math.abs(a.x - b.x) < range && Math.abs(a.y - b.y) < range && spaceDistance(a, b) < range && canReach(a, b, mode);
}
export function traceShot(p, fromX, fromY, fromZ) {
  return covered(fromX, fromY, fromZ, p.x, p.y, p.z, EYE);
}
