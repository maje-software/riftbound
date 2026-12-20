// The war front: the two factions, their strongholds, the five banners between them. Places and names only.
import { insideWard } from './wards.js';
import { far } from '../core/constants.js';

export const FACTIONS = {
  sun: {
    name: 'The Kingdom of Valedorn',
    short: 'VALEDORN',
    sign: '☀',
    color: '#f0a93c',
    dark: '#6a1628',
    cloth: '#ad2738',
    hold: { name: 'HIGHCROWN', x: 15980, y: 22060 },
    captain: 'Hartguard Theron',
    cause: 'THE RIFT TOOK OUR HOMES. WE WILL BURN THE HOLLOW CLEAN WITH THE EMBER.',
  },
  moon: {
    name: 'The Principality of Caelune',
    short: 'CAELUNE',
    sign: '☾',
    color: '#76e1e3',
    dark: '#122343',
    cloth: '#12637a',
    hold: { name: 'LUMENFALL', x: 33380, y: 11280 },
    captain: 'Nightwarden Sael',
    cause: 'OUR DEAD LIVE ON BEHIND THE RIFT. WHOEVER SEALS IT KILLS THEM TWICE.',
  },
};
export const otherSide = (side) => (side === 'sun' ? 'moon' : 'sun');
export const HOLD_R = 1950; // approximate radius for soil grading and cartography
// From Highcrown to Lumenfall.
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
  [sun.hold.x + 1740, sun.hold.y],
  [sun.hold.x + 1850, sun.hold.y - 70],
  3,
  // Both armies round River Watch and share the western saddle with the dungeon road.
  [BANNERS[0].x, BANNERS[0].y],
  [22720, 19600],
  [22800, 18440],
  [22960, 16880],
  [23620, 16100],
  [24540, 16340],
  [24630, 17680],
  [24940, 19200],
  [26000, 20780],
  ...BANNERS.slice(1).map((b) => [b.x, b.y]),
  [moon.hold.x, moon.hold.y + 1610],
  [moon.hold.x, moon.hold.y],
];
const diagonal = 1100;
export const SIDE_ROADS = [
  // Highcrown: north to the dungeon road, west to Hearthmere's southern road.
  [
    [sun.hold.x, sun.hold.y],
    [sun.hold.x + 46, sun.hold.y - 153],
    [sun.hold.x + 241, sun.hold.y - 322],
    [sun.hold.x + diagonal, sun.hold.y - diagonal],
    [sun.hold.x + diagonal + 40, sun.hold.y - diagonal - 230],
    8,
    [far(5210), far(5040)],
  ],
  [
    [sun.hold.x, sun.hold.y],
    [sun.hold.x - 2250, sun.hold.y],
    [11000, 22060],
    [8600, 22200],
    [far(1120) + 40, far(6250) + 60],
  ],
  // Lumenfall: east to the Pale Exile, north-west to the Black Death Arena.
  [
    [moon.hold.x, moon.hold.y],
    [moon.hold.x + 3020, moon.hold.y],
    [39800, 11280],
    [40100, 11320],
  ],
  [
    [moon.hold.x, moon.hold.y],
    [moon.hold.x - 46, moon.hold.y - 153],
    [moon.hold.x - 241, moon.hold.y - 322],
    [moon.hold.x - 1150, moon.hold.y - 1150],
    [30820, 8920],
  ],
];

// Nothing grows or stands in the strongholds and around the banners.
export function frontClear(x, y, pad = 0) {
  if (
    insideWard('sun', x - sun.hold.x, y - sun.hold.y, pad + 40) ||
    insideWard('moon', x - moon.hold.x, y - moon.hold.y, pad + 40)
  )
    return false;
  for (const b of BANNERS) if (Math.hypot(x - b.x, y - b.y) < BANNER_R + pad) return false;
  return true;
}
