// The eight biomes: borders, blending weights, lookup.
import {
  ABYSS_BORDER,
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
  const d = Math.min(1, Math.max(0.21, (x - 3400) / 6100));
  return d * (1210 * Math.sin(y / 1640 + x / 4200) + 540 * Math.sin(y / 770 - x / 2100) + 210 * Math.sin(y / 290 + x / 1600));
}
// How wide the soft borders are, shared with the ground painter (render/ground.js).
export const SOUTH_BLEND = 900,
  NORTH_BLEND = 700,
  FOREST_FROM = far(950),
  FOREST_TO = far(2300);
export function regionWeights(x, y) {
  y = groundY(y); // the sky and the caves belong to the land below or above them
  const xx = x + regionWarp(x, y),
    yy = y + crossWarp(x);
  const a = terrainSmooth(shadowBorder - TRANSITION, shadowBorder + TRANSITION, xx),
    b = terrainSmooth(whiteBorder - TRANSITION, whiteBorder + TRANSITION, xx),
    c = terrainSmooth(sporeBorder - TRANSITION, sporeBorder + TRANSITION, xx),
    d = terrainSmooth(glassBorder - TRANSITION, glassBorder + TRANSITION, xx),
    e = terrainSmooth(marchBorder - TRANSITION, marchBorder + TRANSITION, xx),
    south = terrainSmooth(southBorder - SOUTH_BLEND, southBorder + SOUTH_BLEND, yy),
    north = 1 - terrainSmooth(ABYSS_BORDER - NORTH_BLEND, ABYSS_BORDER + NORTH_BLEND, yy),
    forest = terrainSmooth(FOREST_FROM, FOREST_TO, xx);
  return [
    (1 - a) * (1 - south) * (1 - north) * (1 - forest),
    (1 - a) * (1 - south) * (1 - north) * forest,
    (1 - a) * (1 - south) * north,
    a * (1 - b),
    b * (1 - c),
    c * (1 - d),
    d * (1 - e),
    (1 - a) * south,
    e,
  ];
}
export const regions = [
  { id: 'plains', name: 'Sunlit Plains', color: '#a9b979', roots: [65.4, 73.4, 55, 82.4], beat: 0.86 },
  { id: 'forest', name: 'Drowned Hollow', color: '#7b9ba3', roots: [55, 49, 58.27, 41.2], beat: 0.72 },
  { id: 'abyss', name: 'Crimson-Frost Abyss', color: '#e06486', roots: [41.2, 46.25, 43.65, 36.7], beat: 0.48 },
  { id: 'shadow', name: 'Shadow Wastes', color: '#a98adf', roots: [43.65, 51.91, 38.89, 46.25], beat: 0.65 },
  { id: 'pale', name: 'Pale Exile', color: '#d8d6e5', roots: [82.4, 73.4, 65.4, 92.5], beat: 1.0 },
  { id: 'spore', name: 'Luminous Mycelium', color: '#6fe4b9', roots: [55, 82.4, 65.4, 73.4], beat: 0.62 },
  { id: 'glass', name: 'Shattered Meridian', color: '#eab56d', roots: [55, 58.27, 73.4, 46.25], beat: 0.57 },
  { id: 'cinder', name: 'Cinder Sea', color: '#ff7950', roots: [41.2, 38.89, 49, 36.7], beat: 0.49 },
  { id: 'march', name: 'The Deathless March', color: '#9fe8d8', roots: [36.7, 43.65, 34.6, 41.2], beat: 0.8 },
];
// The March is for seasoned heroes: its creatures are far stronger than anywhere else.
export const MARCH_LEVEL = 45;
export const crossWarp = (x) => 440 * Math.sin(x / 1220) + 240 * Math.sin(x / 490);
let bordersLive = false;
export function enableBorders() {
  bordersLive = true;
}
export function regionAt(x, y) {
  y = groundY(y);
  if (bordersLive) {
    const dx = regionWarp(x, y);
    y += crossWarp(x);
    x += dx;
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
                : x < plainsBorder
                  ? regions[0]
                  : regions[1];
}
