// Flooded rooms in the third shared instance. Only the dry stone walkways are passable.
import { BELFRY_BOUNDS as box } from '../core/constants.js';
export const bells = ['The Ferry Steps', 'The Split Chime', 'The Sunken Nave'].map((name, i) => ({
  name,
  x: box.left + 640 + i * 1170,
  y: 13300,
  r: i === 2 ? 535 : 445,
}));
export const stairs = { x: bells[0].x - 320, y: bells[0].y };
export const bellDoor = { open: 0 };
export function belfryWall(x, y, r) {
  for (let i = 0; i <= Math.min(bellDoor.open, 2); i++) {
    const b = bells[i];
    if (Math.hypot(x - b.x, y - b.y) < b.r - r) return false;
    if (i > 0 && Math.abs(y - b.y) < 91 - r && x > bells[i - 1].x && x < b.x) return false;
  }
  return true;
}
