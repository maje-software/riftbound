// The biomes: borders, blending weights, lookup. Nine of the old continent, then the five homelands of the Southern Reaches.
import { depth } from './umbrage.js';
import {
  ABYSS_BORDER,
  SOUTHLANDS,
  TRANSITION,
  far,
  glassBorder,
  marchBorder,
  plainsBorder,
  shadowBorder,
  southBorder,
  sporeBorder,
  whiteBorder,
} from '../core/constants.js';
import { terrainSmooth } from '../core/math.js';
import { groundY } from './layers.js';

// One world-anchored boundary function drives terrain, ambience and region discovery.
export function regionWarp(x, y) {
  const d = Math.min(1, Math.max(0.21, (x - 6800) / 12200));
  return d * (2420 * Math.sin(y / 3280 + x / 8400) + 1080 * Math.sin(y / 1540 - x / 4200) + 420 * Math.sin(y / 580 + x / 3200));
}
// How wide the soft borders are, shared with the ground painter (render/ground.js).
export const SOUTH_BLEND = 1800,
  NORTH_BLEND = 1400,
  FOREST_FROM = far(950),
  FOREST_TO = far(2300);
// Emberwatch occupies the western spur of the plains. Keep the clearing in
// world coordinates, including the bends of the north and east curtain.
export function forestEdge(x, y, warped) {
  if (x >= 10900 || y < 3900 || y > 9950) return warped;
  const clearing = (1 - terrainSmooth(8250, 10900, x)) * (1 - terrainSmooth(1760, 2980, Math.abs(y - 6964)));
  return warped - clearing * Math.max(0, warped - FOREST_FROM + 100);
}
// The Southern Reaches, below SOUTHLANDS: Gullrest Isle's sea | Ashfall Vale | Cairnmoor | Thornglade | the Crooked Claw's sea.
// SOUTH_SPLITS are the borders between them (west to east); their own, gentler warp keeps the two seas' borders off the land.
export const SOUTH_SPLITS = [10600, 23600, 36400, 50000],
  SOUTH_EDGE_BLEND = 1400,
  SOUTH_SPLIT_BLEND = 1800;
export const SOUTH_WARP = 0.4; // of regionWarp()
export function regionWeights(x, y) {
  y = groundY(y); // the sky and the caves belong to the land below or above them
  const warp = regionWarp(x, y),
    xx = x + warp,
    yy = y + crossWarp(x);
  const band = terrainSmooth(SOUTHLANDS - SOUTH_EDGE_BLEND, SOUTHLANDS + SOUTH_EDGE_BLEND, yy),
    xs = x + SOUTH_WARP * warp,
    [s0, s1, s2, s3] = SOUTH_SPLITS.map((b) => terrainSmooth(b - SOUTH_SPLIT_BLEND, b + SOUTH_SPLIT_BLEND, xs)),
    old = 1 - band;
  const a = terrainSmooth(shadowBorder - TRANSITION, shadowBorder + TRANSITION, xx),
    b = terrainSmooth(whiteBorder - TRANSITION, whiteBorder + TRANSITION, xx),
    c = terrainSmooth(sporeBorder - TRANSITION, sporeBorder + TRANSITION, xx),
    d = terrainSmooth(glassBorder - TRANSITION, glassBorder + TRANSITION, xx),
    e = terrainSmooth(marchBorder - TRANSITION, marchBorder + TRANSITION, xx),
    south = terrainSmooth(southBorder - SOUTH_BLEND, southBorder + SOUTH_BLEND, yy),
    north = 1 - terrainSmooth(ABYSS_BORDER - NORTH_BLEND, ABYSS_BORDER + NORTH_BLEND, yy),
    forest = terrainSmooth(FOREST_FROM, FOREST_TO, forestEdge(x, y, xx));
  return [
    old * (1 - a) * (1 - south) * (1 - north) * (1 - forest),
    old * (1 - a) * (1 - south) * (1 - north) * forest,
    old * (1 - a) * (1 - south) * north,
    old * a * (1 - b),
    old * b * (1 - c),
    old * c * (1 - d),
    old * d * (1 - e),
    old * (1 - a) * south,
    old * e,
    band * (1 - s0),
    band * s0 * (1 - s1),
    band * s1 * (1 - s2),
    band * s2 * (1 - s3),
    band * s3,
  ];
}
export const regions = [
  { id: 'plains', name: 'Sunlit Plains', color: '#a9b979', roots: [65.4, 73.4, 55, 82.4], beat: 0.86 },
  { id: 'forest', name: 'Drowned Hollow', color: '#7b9ba3', roots: [55, 49, 58.27, 41.2], beat: 0.72 },
  { id: 'abyss', name: 'Crimson-Frost Abyss', color: '#e06486', roots: [41.2, 46.25, 43.65, 36.7], beat: 0.48 },
  { id: 'shadow', name: 'Twilight Marches', color: '#a98adf', roots: [43.65, 51.91, 38.89, 46.25], beat: 0.65 },
  { id: 'pale', name: 'Pale Exile', color: '#d8d6e5', roots: [82.4, 73.4, 65.4, 92.5], beat: 1.0 },
  { id: 'spore', name: 'Luminous Mycelium', color: '#6fe4b9', roots: [55, 82.4, 65.4, 73.4], beat: 0.62 },
  { id: 'glass', name: 'Shattered Meridian', color: '#eab56d', roots: [55, 58.27, 73.4, 46.25], beat: 0.57 },
  { id: 'cinder', name: 'Cinder Sea', color: '#ff7950', roots: [41.2, 38.89, 49, 36.7], beat: 0.49 },
  { id: 'march', name: 'The Deathless March', color: '#9fe8d8', roots: [36.7, 43.65, 34.6, 41.2], beat: 0.8 },
  // The Southern Reaches. Their ids are also the homeland districts' ids (world/relief.js) and the races' `home`.
  { id: 'isle', name: 'Gullrest Isle', color: '#7fe6d9', roots: [61.7, 55, 73.4, 49], beat: 0.7, south: true },
  { id: 'ashfall', name: 'Ashfall Vale', color: '#ff9468', roots: [41.2, 49, 46.25, 36.7], beat: 0.6, south: true },
  { id: 'cairn', name: 'Cairnmoor', color: '#c9c3b4', roots: [36.7, 49, 43.65, 55], beat: 0.66, south: true },
  { id: 'glade', name: 'Thornglade', color: '#9fe07a', roots: [65.4, 73.4, 49, 55], beat: 0.74, south: true },
  { id: 'claw', name: 'The Crooked Claw', color: '#ffb35c', roots: [51.91, 58.27, 69.3, 46.25], beat: 0.78, south: true },
];
// The old continent's nine (world/discoveries.js fills them; the south fills its own: world/homelands.js).
export const NORTHERN = 9;
export const crossWarp = (x) => 880 * Math.sin(x / 2440) + 480 * Math.sin(x / 980);
let bordersLive = false;
export function enableBorders() {
  bordersLive = true;
}
// Inside the Nightgate basin the Twilight Marches go by another name. A copy, so not in `regions`: compare regions by id,
// never as objects. regions.indexOf(regionAt(…)) once gave −1 there, chest guards got no kind, and drawing them broke
// every frame (render/wildlings.js reads it).
const highBasin = { ...regions[3], name: 'Shadow Wastes' };
export function regionAt(x, y) {
  y = groundY(y); // the sky and the caves belong to the land below or above them
  if (depth(x, y) < 1) return highBasin;
  let xs = x,
    forest = x;
  if (bordersLive) {
    const dx = regionWarp(x, y);
    xs = x + SOUTH_WARP * dx;
    forest = forestEdge(x, y, x + dx);
    y += crossWarp(x);
    x += dx;
  }
  if (y >= SOUTHLANDS) {
    const i = SOUTH_SPLITS.findIndex((b) => xs < b);
    return regions[NORTHERN + (i < 0 ? SOUTH_SPLITS.length : i)];
  }
  return y >= southBorder && x < shadowBorder
    ? regions[7]
    : x >= marchBorder
      ? regions[8]
      : x >= glassBorder
        ? regions[6]
        : x >= sporeBorder
          ? regions[5]
          : x >= whiteBorder
            ? regions[4]
            : x >= shadowBorder
              ? regions[3]
              : y < ABYSS_BORDER
                ? regions[2]
                : forest < plainsBorder
                  ? regions[0]
                  : regions[1];
}
