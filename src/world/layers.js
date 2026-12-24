// The three layers of the world (ground, sky, deep): which one a point is on, and where it is on the map.
import { DEEP, SKY, world } from '../core/constants.js';
import { clamp } from '../core/math.js';

const TOP = { ground: 0, sky: SKY, deep: DEEP };
export const layerOf = (y) => (y < SKY - 1200 ? 'ground' : y < DEEP - 1200 ? 'sky' : 'deep');
// A layer address isn't a distance. Off-layer bearings name the destination instead.
export function otherLayer(from, to) {
  const here = layerOf(from.y),
    there = layerOf(to.y);
  if (here === there) return '';
  if (there === 'deep') return '↓ Underroads';
  if (there === 'sky') return '↑ Skyreach';
  return here === 'deep' ? '↑ Surface' : '↓ Surface';
}
export const layerTop = (y) => TOP[layerOf(y)];
// The y on the map below or above: 0 to world.h on every layer.
export const groundY = (y) => y - layerTop(y);
export const onGround = (o) => layerOf(o.y) === 'ground';
// Keeps a y within the map of its own layer.
export const clampY = (y, margin) => layerTop(y) + clamp(groundY(y), margin, world.h - margin);
