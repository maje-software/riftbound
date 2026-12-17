// The inside of the Cleansing Maw: which floor is there to stand on. The raid itself: encounters/maw.js.
import { RAID_BOUNDS } from '../core/constants.js';

const X = (RAID_BOUNDS.left + RAID_BOUNDS.right) / 2;
export const MAW_START = { x: X, y: RAID_BOUNDS.bottom - 260 };
export const MAW_CHOIR = { x: X, y: 9000, r: 600 }; // the hall of the two choirmasters
export const MAW_ARENA = { x: X, y: 7420, r: 860 }; // where the light eats
// Straight halls: [left, top, right, bottom], relative to the middle.
export const MAW_HALLS = [
  [-230, 9000, 230, RAID_BOUNDS.bottom - 60],
  [-150, 7500, 150, 9000],
];
// Is there rock (or light) in the way of a circle of radius r? The door to the arena opens with `open`.
export const mawDoor = { open: true };
export function raidWall(x, y, r = 0) {
  for (const room of [MAW_CHOIR, MAW_ARENA]) if (Math.hypot(x - room.x, y - room.y) < room.r - r) return false;
  for (const [x1, y1, x2, y2] of MAW_HALLS) if (x > X + x1 + r && x < X + x2 - r && y > y1 + r && y < y2 - r) return false;
  return true;
}
