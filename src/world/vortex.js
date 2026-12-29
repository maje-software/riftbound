// The Unmaking opens on a surveyed patch of the Shadow zone. The same lip bounds art, movement and landing.
import { isBreached } from './breach.js';

export const vortex = { x: 0, y: 0, rx: 555, ry: 363, name: 'The Unmaking', ready: false };
export const unravelSeconds = 2.3;

export function inVortex(x, y, pad = 0) {
  const dx = x - vortex.x;
  if (!vortex.ready || Math.abs(dx) > vortex.rx + pad || Math.abs(y - vortex.y) > vortex.ry + pad) return false;
  return isBreached() && (dx / (vortex.rx + pad)) ** 2 + ((y - vortex.y) / (vortex.ry + pad)) ** 2 < 1;
}
