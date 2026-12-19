// The Lantern Warren under Briarfall: three round burrow halls joined by tunnels. Only the halls (and tunnels once open) can be walked.
import { WARREN_BOUNDS as box } from '../core/constants.js';
export const warrenGate = { x: 7250, y: 6250 }; // the burrow mouth in Briarfall (moved to a free spot by world/passes.js)
export const halls = ['The Wick Cellar', 'The Moth Gallery', 'The Kestrel’s Orrery'].map((name, i) => ({
  name,
  x: box.left + 720 + i * 1150,
  y: (box.top + box.bottom) / 2,
  r: i === 2 ? 520 : 430,
}));
export const burrowStairs = { x: halls[0].x - 300, y: halls[0].y };
export const warren = { mode: 'idle', stage: 0, run: 0, level: 1, scale: 1 };
export const warrenDoor = {
  get open() {
    return warren.stage;
  },
}; // how many tunnels are open
export function warrenWall(x, y, r) {
  for (let i = 0; i <= Math.min(warrenDoor.open, 2); i++) {
    const h = halls[i];
    if (Math.hypot(x - h.x, y - h.y) < h.r - r) return false;
    if (i > 0 && Math.abs(y - h.y) < 86 - r && x > halls[i - 1].x && x < h.x) return false;
  }
  return true;
}
