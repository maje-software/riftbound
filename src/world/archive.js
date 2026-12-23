// The Hollow Archive, reached from the north transept of Salt Cathedral on the Underroads.
import { DEEP, far, OVERWORLD_WIDTH } from '../core/constants.js';
export const archive = {};
export const archiveHall = {
  x: OVERWORLD_WIDTH + 7630,
  y: 27400,
  outline: [
    [-425, -795],
    [425, -795],
    [548, -670],
    [548, -570],
    [798, -570],
    [890, -458],
    [890, -180],
    [1100, -80],
    [1100, 255],
    [791, 363],
    [791, 535],
    [576, 733],
    [334, 733],
    [270, 840],
    [270, 1270],
    [465, 1350],
    [465, 1670],
    [-465, 1670],
    [-465, 1350],
    [-270, 1270],
    [-270, 840],
    [-334, 733],
    [-576, 733],
    [-791, 535],
    [-791, 363],
    [-1100, 255],
    [-1100, -80],
    [-890, -180],
    [-890, -458],
    [-798, -570],
    [-548, -570],
    [-548, -670],
  ],
  pillars: [
    [-694, -320],
    [694, -320],
    [-694, 258],
    [694, 258],
  ],
  pillarR: 62,
  seal: 776, // no way south of this line while Orryx lives
};
export const archivePoint = (x, y) => ({ x: archiveHall.x + x, y: archiveHall.y + y });
export const archiveDoor = { x: far(9250), y: far(4050) + DEEP - 215 };
export const archiveExit = archivePoint(0, 1570);
export const archiveSeals = [archivePoint(-940, 80), archivePoint(940, 80)];
export const inArchive = (p) => Math.abs(p.x - archiveHall.x) < 1920 && Math.abs(p.y - archiveHall.y) < 2750;
export function archiveWall(x, y, r = 0) {
  x -= archiveHall.x;
  y -= archiveHall.y;
  if ((archive.mode === 'fight' || archive.mode === 'turn') && y > archiveHall.seal - r) return true;
  if (archiveHall.pillars.some(([a, b]) => (a - x) ** 2 + (b - y) ** 2 < (archiveHall.pillarR + r) ** 2)) return true;
  const v = archiveHall.outline;
  let inside = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const [a, b] = v[i],
      [c, d] = v[j];
    const u = c - a,
      w = d - b;
    if (b > y !== d > y && x < a + (u * (y - b)) / w) inside = !inside;
    const t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * w) / (u * u + w * w)));
    if ((x - a - u * t) ** 2 + (y - b - w * t) ** 2 < r * r) return true;
  }
  return !inside;
}
