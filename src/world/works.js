// A pair of foundry floors linked by a retractable steel bridge.
import { OVERWORLD_WIDTH as W } from '../core/constants.js';
export const hatch = { x: 6510, y: 5490 },
  forgeY = 1050;
export const floors = [
  { x: W + 1350, y: forgeY, r: 438 },
  { x: W + 2950, y: forgeY, r: 490 },
];
export const lift = { x: floors[0].x - 320, y: forgeY };
export const switches = [-1, 1].map((i) => ({ x: floors[0].x + 289, y: forgeY + 162 * i }));
export const works = { mode: 'idle', power: 0, hazards: [], text: '' };
export function metalWall(x, y, r) {
  if (works.power === 3 && Math.abs(y - forgeY) < 85 - r && x > floors[0].x && x < floors[1].x) return false;
  return !floors.some((f) => Math.hypot(x - f.x, y - f.y) < f.r - r);
}
