// The Unmaking opens on a surveyed patch of the Shadow zone. The same lip bounds art, movement and landing.
import { isBreached } from './breach.js';
import { helix } from './helix.js';

// Only a pre-existing build on the surveyed site needs an alternate. The host shares it
// in the same snapshot as the breach flag, including with players who join after the kill.
const original = { x: 0, y: 0 };
export const vortex = {
  get x() {
    return (helix.unmaking ?? original).x;
  },
  get y() {
    return (helix.unmaking ?? original).y;
  },
  get ready() {
    return !!this.x;
  },
  rx: 555,
  ry: 363,
  name: 'The Unmaking',
};
export function setVortex(x, y) {
  if (!original.x) Object.assign(original, { x, y });
  if (x === original.x && y === original.y) delete helix.unmaking;
  else helix.unmaking = { x, y };
}
export const unravelSeconds = 2.3;

function inside(dx, dy, pad) {
  if (Math.abs(dx) > vortex.rx + pad || Math.abs(dy) > vortex.ry + pad) return false;
  return (dx / (vortex.rx + pad)) ** 2 + (dy / (vortex.ry + pad)) ** 2 < 1;
}

export function inVortex(x, y, pad = 0) {
  return isBreached() && vortex.ready && inside(x - vortex.x, y - vortex.y, pad);
}

// Reserve the lip and the evacuation point even while the ground is still walkable.
export function vortexSite(x, y, cx = vortex.x, cy = vortex.y) {
  return !!cx && (inside(x - cx, y - cy, 60) || (Math.abs(x - cx) <= 66 && Math.abs(y - cy - vortex.ry - 76) <= 66));
}
