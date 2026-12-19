// The war front: the two factions, their strongholds, the five banners between them. Places and names only.
import { far } from '../core/constants.js';

export const FACTIONS = {
  sun: {
    name: 'The Dawnward Legion',
    short: 'DAWNWARD',
    sign: '☀',
    color: '#f0a93c',
    dark: '#8f3420',
    cloth: '#b8432a',
    hold: { name: 'DAWNHOLD', x: 7990, y: 11030 },
    captain: 'Lionguard Theron',
    cause: 'THE RIFT TOOK OUR HOMES. WE WILL BURN THE HOLLOW CLEAN WITH THE EMBER.',
  },
  moon: {
    name: 'The Veilborn Court',
    short: 'VEILBORN',
    sign: '☾',
    color: '#a695ff',
    dark: '#2a2858',
    cloth: '#4b419c',
    hold: { name: 'VEILSPIRE', x: 16690, y: 5640 },
    captain: 'Nightwarden Sael',
    cause: 'OUR DEAD LIVE ON BEHIND THE RIFT. WHOEVER SEALS IT KILLS THEM TWICE.',
  },
};
export const otherSide = (side) => (side === 'sun' ? 'moon' : 'sun');
export const HOLD_R = 1100; // the cities' walls
// From Dawnhold to Veilspire.
export const BANNERS = [
  { name: 'RIVER WATCH', x: 6600, y: 6080 },
  { name: 'CROW’S REST', x: 7700, y: 6280 },
  { name: 'THE BROKEN FIELD', x: 8800, y: 6000 },
  { name: 'WIDOW’S BEND', x: 9450, y: 5200 },
  { name: 'PALE CROSSING', x: 9650, y: 4300 },
].map((b) => ({ ...b, x: far(b.x), y: far(b.y) }));
export const BANNER_R = 165;
// The road the armies march on (a number is a bridge, see world/city.js), and the ways to the rest of the world.
const { sun, moon } = FACTIONS;
export const FRONT_ROAD = [
  [sun.hold.x, sun.hold.y],
  [sun.hold.x + HOLD_R, sun.hold.y],
  [sun.hold.x + HOLD_R + 120, sun.hold.y - 70],
  3,
  // Both armies round River Watch and share the western saddle with the dungeon road.
  [BANNERS[0].x, BANNERS[0].y],
  [11360, 9800],
  [11400, 9220],
  [11480, 8440],
  [11810, 8050],
  [12270, 8170],
  [12315, 8840],
  [12470, 9600],
  [13000, 10390],
  ...BANNERS.slice(1).map((b) => [b.x, b.y]),
  [moon.hold.x, moon.hold.y + HOLD_R],
  [moon.hold.x, moon.hold.y],
];
const diagonal = HOLD_R * Math.SQRT1_2;
export const SIDE_ROADS = [
  // Dawnhold: north to the dungeon road, west to Hearthmere's southern road.
  [
    [sun.hold.x, sun.hold.y],
    [sun.hold.x + diagonal, sun.hold.y - diagonal],
    [sun.hold.x + diagonal + 40, sun.hold.y - diagonal - 230],
    8,
    [far(5210), far(5040)],
  ],
  [
    [sun.hold.x, sun.hold.y],
    [sun.hold.x - HOLD_R, sun.hold.y],
    [6300, 10880],
    [4300, 11100],
    [far(1120) + 40, far(6250) + 60],
  ],
  // Veilspire: east to the Pale Exile, north-west to the Black Death Arena.
  [
    [moon.hold.x, moon.hold.y],
    [moon.hold.x + HOLD_R, moon.hold.y],
    [far(10700), far(3420)],
    [far(11200), far(3560)],
  ],
  [
    [moon.hold.x, moon.hold.y],
    [moon.hold.x - diagonal, moon.hold.y - diagonal],
    [15600, 4500],
    [15410, 4460],
  ],
];

// Nothing grows or stands in the strongholds and around the banners.
export function frontClear(x, y, pad = 0) {
  for (const { hold } of [sun, moon]) if (Math.hypot(x - hold.x, y - hold.y) < HOLD_R + 40 + pad) return false;
  for (const b of BANNERS) if (Math.hypot(x - b.x, y - b.y) < BANNER_R + pad) return false;
  return true;
}
