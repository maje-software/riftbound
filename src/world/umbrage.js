// Nightgate seals the neck of the southern basin. The Gloamspine forms its lower walls.
import { basin as centre, rx, ry, border, onSpine } from './gloam.js';
export { centre, rx, ry, border };
import { sea } from './tide.js';
export const arch = { x: 14400, y: 11560 },
  throne = { x: 14500, y: 14170 },
  ruins = [
    { x: 13100, y: 13250 },
    { x: 15540, y: 13000 },
    { x: 14060, y: 14820 },
  ];
export function depth(x, y) {
  if (Math.abs(x - centre.x) > 2600 || Math.abs(y - centre.y) > 3140) return 2;
  const a = (x - centre.x) / rx,
    b = (y - centre.y) / ry;
  return Math.hypot(a, b) / border(Math.atan2(b, a));
}
export const watch = {
  get open() {
    return sea.unsealed;
  },
};
export function rimWall(x, y, r = 16, air = false) {
  if (onSpine(x, y, r)) return true;
  if (Math.abs(x - arch.x) > 225 + r || y < arch.y - 360 || y > arch.y + 380) return false;
  if (Math.abs(depth(x, y) - 1) > 0.047 + r / 1850) return false;
  return air || !watch.open || Math.abs(x - arch.x) > 132 - r;
}
export { crags as ridges } from './gloam.js';
