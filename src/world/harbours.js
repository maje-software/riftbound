// The two ports, measured from the actual boarding points. Piers and seawalls share the same geometry as their paintings.
import { port, dock, land } from './tide.js';

// Each plot's y is the base of its front wall. Leave the four spokes of the compass square open.
const yard = [
  ['signal', -169, -375, 95, 77],
  ['crane', -4, -332, 96, 46],
  ['sailmaker', 226, -339, 192, 83],
  ['longhouse', 462, -348, 170, 78],
  ['guild', 784, -355, 306, 105],
  ['inn', 1084, -399, 220, 90],
  ['fish', 196, -147, 128, 60],
  ['cloth', 628, -146, 136, 54],
  ['forge', 954, -135, 168, 97],
  ['beacon', 1246, -180, 100, 61],
  ['tavern', 1389, -391, 172, 85],
  ['slip', -13, 422, 373, 112],
  ['derrick', 232, 296, 67, 55],
  ['timber', 477, 355, 148, 74],
  ['bread', 676, 268, 128, 53],
  ['chart', 915, 324, 180, 77],
  ['stable', 1255, 311, 233, 80],
  ['boatyard', 206, 621, 254, 93],
  ['spinner', 550, 640, 176, 86],
  ['works', 823, 597, 158, 73],
  ['house', 1080, 596, 175, 68],
  ['customs', 1340, 628, 135, 78],
];
// The green bells in the south court and the eastern tide pools stay outside the building footprints.
const fortress = [
  ['watch', -512, -464, 124, 90],
  ['chapel', -306, -435, 168, 90],
  ['highkeep', 64, -435, 332, 119],
  ['arsenal', 418, -420, 202, 76],
  ['watch', 692, -459, 124, 90],
  ['trell', -365, -104, 200, 93],
  ['bellhall', -36, -135, 272, 117],
  ['foundry', 241, -113, 163, 86],
  ['guard', -663, 374, 86, 64],
  ['apothecary', -44, 322, 170, 72],
  ['spice', 234, 356, 123, 57],
  ['garden', -426, 566, 110, 84],
  ['scribes', -181, 577, 169, 84],
  ['market', 127, 564, 111, 56],
  ['sanctum', 669, 544, 189, 84],
  ['watch', -595, 580, 111, 88],
  ['watch', 827, 514, 118, 84],
];
// Connected ramparts follow the sloping point above the letter reeds. Gaps are roads.
const wards = [
  [-542, -532, -245, -557],
  [-245, -557, 284, -567],
  [284, -567, 697, -522],
  [697, -522, 831, -408],
  [831, -408, 856, -296],
  [-555, -525, -599, -345],
  [-599, -345, -599, -74],
  [-658, 357, -587, 546],
  [-587, 546, -423, 628],
  [-423, 628, -136, 665],
  [213, 694, 305, 680],
  [532, 662, 828, 529],
  [828, 529, 856, 432],
];
function harbour(x, y, rx, ry, name, ferry, plots, lines = []) {
  return {
    x,
    y,
    rx,
    ry,
    name,
    ferry,
    plots: plots.map(([kind, u, v, w, h]) => ({ x: x + u, y: y + v, w, h, kind })),
    lines: lines.map(([u, v, a, b]) => ({ x: x + u, y: y + v, x2: x + a, y2: y + b })),
  };
}
export const harbours = [
  harbour(port.x, port.y, 1100, 795, 'Saltwind City', port, yard),
  harbour(land[0].x - 70, land[0].y - 40, 947, 801, 'Bellhaven Fortress', dock, fortress, wards),
];
// Both around the ferry's boarding point: the dredged basin, and the pier across it (half: to each side). The pictures use them too.
export const BASIN = { left: -488, right: 104, top: -323, bottom: 165 };
export const PIER = { left: -295, right: 184, half: 68 };
// Saltwind reaches inland to the eastern customs gate. The offshore side is the dock basin.
export function harbourGround(x, y, r = 0) {
  const h = harbours[1];
  return (
    (x > port.x - 570 - r && x < port.x + 1502 + r && y > port.y - 820 - r && y < port.y + 736 + r) ||
    (Math.abs(x - h.x) < 925 + r && Math.abs(y - h.y) < 755 + r)
  );
}
export function harbourPier(x, y, r = 0) {
  return harbours.some(({ ferry: f }) => x >= f.x + PIER.left + r && x <= f.x + PIER.right && Math.abs(y - f.y) <= PIER.half - r);
}
function harbourBay(x, y, r = 0) {
  const { left, right, top, bottom } = BASIN;
  return harbours.some(({ ferry: f }) => x > f.x + left - r && x < f.x + right + r && y > f.y + top - r && y < f.y + bottom + r);
}
export function harbourWall(x, y, r = 0) {
  if (!harbourGround(x, y, r + 300)) return false;
  if (harbourPier(x, y, r)) return false;
  if (harbourBay(x, y, r)) return true;
  const h = harbours[x > 10000 ? 1 : 0];
  for (const b of h.plots) {
    if (Math.abs(x - b.x) < b.w / 2 + r && y > b.y - b.h - r && y < b.y + r) return true;
  }
  for (const a of h.lines) {
    const dx = a.x2 - a.x,
      dy = a.y2 - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
    if (Math.hypot(x - a.x - t * dx, y - a.y - t * dy) < r + 17) return true;
  }
  return false;
}
