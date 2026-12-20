// Nightgate seals the neck of the southern basin. The Gloamspine forms its lower walls.
import { basin as centre, rx, ry, border, onSpine } from './gloam.js';
export { centre, rx, ry, border };
import { sea } from './tide.js';
export const arch = { x: 28800, y: 23120 },
  throne = { x: 29000, y: 28340 },
  ruins = [
    { x: 26200, y: 26500 },
    { x: 31080, y: 26000 },
    { x: 28120, y: 29640 },
  ];
export function depth(x, y) {
  if (Math.abs(x - centre.x) > 5200 || Math.abs(y - centre.y) > 6280) return 2;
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
  if (Math.abs(depth(x, y) - 1) > 0.0235 + r / 3700) return false;
  return air || !watch.open || Math.abs(x - arch.x) > 132 - r;
}
export { crags as ridges } from './gloam.js';
