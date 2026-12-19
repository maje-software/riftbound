// Arched passage at the north edge of a distorted ellipse. Guests read the replicated encounter state.
import { sea } from './tide.js';
export const centre = { x: 14400, y: 13500 },
  rx = 2130,
  ry = 1940;
export const arch = { x: 14400, y: 11560 },
  throne = { x: 14500, y: 14170 },
  ruins = [
    { x: 13100, y: 13250 },
    { x: 15540, y: 13000 },
    { x: 14060, y: 14820 },
  ];
export const border = (a) => 1 + 0.055 * Math.cos(5 * a) + 0.03 * Math.sin(8 * a);
export function depth(x, y) {
  if (Math.abs(x - centre.x) > 2600 || Math.abs(y - centre.y) > 2400) return 2;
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
  if (Math.abs(depth(x, y) - 1) > 0.047 + r / 1850) return false;
  return air || !watch.open || y > centre.y || Math.abs(x - arch.x) > 132 - r;
}
export const ridges = Array.from({ length: 122 }, (_, i) => {
  const a = (i * Math.PI) / 61,
    r = border(a);
  return { x: centre.x + rx * r * Math.cos(a), y: centre.y + ry * r * Math.sin(a), seed: (i * 0.381966) % 1 };
}).filter((h) => h.y > centre.y || Math.abs(h.x - arch.x) > 145);
