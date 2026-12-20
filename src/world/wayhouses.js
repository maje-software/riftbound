// Walkable plans, doors and devices for the two side expeditions. Local rectangles have rounded corners.
import { OVERWORLD_WIDTH } from '../core/constants.js';
import { harbours } from './harbours.js';

const beacon = harbours[0].plots.find((b) => b.kind === 'beacon');
const lighthouse = { x: beacon.x, y: beacon.y + 49 };
const briarMouth = { x: 42600, y: 39950 };

function plan(id, y, gate, name, boss, colour, floor, devices) {
  const x = OVERWORLD_WIDTH + 7500;
  const point = ([u, v, name]) => ({ x: x + u, y: y + v, name });
  const tower = id === 'beacon';
  return {
    id,
    x,
    y,
    name,
    boss,
    colour,
    gate,
    tower,
    bounds: { left: x - 1110, right: x + 1110, top: y - 1240, bottom: y + 1310 },
    floor: floor.map(([u, v, rx, ry, r]) => ({ x: x + u, y: y + v, rx, ry, r })),
    exit: point([0, 1040, 'Return outside']),
    arena: { ...point([0, -565, boss]), r: 468 },
    devices: devices.map(point),
    legend: tower
      ? 'Light the west and east lenses. The keeper waits in the north.'
      : 'Bring the eastern seed to the northern root. A western spring can weaken the Hart.',
  };
}
export const wayhouses = {
  beacon: plan(
    'beacon',
    34000,
    lighthouse,
    'Gullwatch Lantern',
    'Captain Nerez, the Lightless',
    '#87eee9',
    [
      [0, 930, 256, 239, 58],
      [0, 460, 134, 365, 15],
      [0, 293, 350, 230, 80],
      [-435, 265, 340, 100, 16],
      [435, 265, 340, 100, 16],
      [-705, 265, 215, 269, 90],
      [705, 265, 215, 269, 90],
      [0, 0, 141, 282, 15],
      [0, -565, 539, 490, 216],
      [-480, -590, 146, 224, 74],
      [480, -590, 146, 224, 74],
      [0, -1000, 251, 120, 58],
    ],
    [
      [-745, 200, 'West lens'],
      [745, 200, 'East lens'],
    ],
  ),
  briar: plan(
    'briar',
    39000,
    briarMouth,
    'Dewthorn Grotto',
    'The Hart of Thorns',
    '#d4ef8a',
    [
      [0, 955, 252, 230, 185],
      [-148, 758, 215, 178, 146],
      [-246, 535, 197, 196, 135],
      [-99, 358, 266, 212, 172],
      [231, 395, 230, 124, 92],
      [454, 524, 198, 169, 118],
      [688, 670, 240, 214, 178],
      [692, 453, 177, 204, 132],
      [558, 247, 196, 178, 120],
      [338, 149, 210, 130, 106],
      [98, 68, 220, 200, 153],
      [-351, 269, 252, 131, 110],
      [-690, 226, 247, 249, 189],
      [17, -120, 181, 160, 115],
      [0, -565, 537, 511, 412],
      [-415, -773, 194, 200, 162],
      [408, -676, 226, 221, 185],
      [-93, -935, 269, 208, 188],
    ],
    [
      [724, 666, 'Moonseed'],
      [-704, 196, 'Optional spring'],
    ],
  ),
};
export const wayhouseList = Object.values(wayhouses);
export function wayhouseWall(site, x, y, r) {
  return !site.floor.some((b) => {
    const dx = Math.abs(x - b.x) - b.rx + b.r,
      dy = Math.abs(y - b.y) - b.ry + b.r;
    return Math.hypot(Math.max(0, dx), Math.max(0, dy)) + Math.min(0, Math.max(dx, dy)) + r < b.r;
  });
}
