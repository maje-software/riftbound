// In the Lantern Warren the three broods share the same door state in host and guest simulations.
import { rooms, closed } from './annexes.js';
export const warrenGate = { x: 14500, y: 12500 };
export const halls = rooms.warren;
export const burrowStairs = { x: halls[0].x - 365, y: halls[0].y };
export const warren = { mode: 'idle', stage: 0, run: 0, level: 1, scale: 1, recovered: 0 };
export const warrenDoor = {
  get open() {
    return warren.stage;
  },
};
export const warrenWall = (x, y, r) => closed('warren', warrenDoor.open, x, y, r);
