// The war front: the two factions, their strongholds, the five banners between them. Places and names only.

export const FACTIONS = {
  sun: {
    name: 'The Dawnward Legion',
    short: 'DAWNWARD',
    sign: '☀',
    color: '#f0a93c',
    dark: '#8f3420',
    cloth: '#b8432a',
    hold: { name: 'DAWNHOLD', x: 5200, y: 6000 },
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
    hold: { name: 'VEILSPIRE', x: 9900, y: 3200 },
    captain: 'Nightwarden Sael',
    cause: 'OUR DEAD LIVE ON BEHIND THE RIFT. WHOEVER SEALS IT KILLS THEM TWICE.',
  },
};
export const otherSide = (side) => (side === 'sun' ? 'moon' : 'sun');
export const HOLD_R = 300;
// From Dawnhold to Veilspire.
export const BANNERS = [
  { name: 'RIVER WATCH', x: 6600, y: 6080 },
  { name: 'CROW’S REST', x: 7700, y: 6280 },
  { name: 'THE BROKEN FIELD', x: 8800, y: 6000 },
  { name: 'WIDOW’S BEND', x: 9450, y: 5200 },
  { name: 'PALE CROSSING', x: 9650, y: 4300 },
];
export const BANNER_R = 150;
// The road the armies march on (a number is a bridge, see world/city.js), and the ways to the rest of the world.
const { sun, moon } = FACTIONS;
export const FRONT_ROAD = [
  [sun.hold.x, sun.hold.y],
  [5480, 6010],
  3,
  ...BANNERS.map((b) => [b.x, b.y]),
  [moon.hold.x, moon.hold.y],
];
export const SIDE_ROADS = [
  [[4920, 6000], [4890, 5760], [5090, 5570], 8, [5210, 5040]],
  [
    [10180, 3230],
    [10700, 3420],
    [11200, 3560],
  ],
];
// Inside a stronghold: where the tents and the keep stand, and its people.
export const KEEP = { x: 0, y: -135, w: 190 };
export const TENTS = [
  [-215, -75],
  [215, -90],
  [-190, 145],
  [185, 155],
];
// Pieces of palisade, as angles: open to the east, south and west.
export const PALISADE = [
  [0.42, 1.12],
  [2.02, 2.72],
  [3.56, 5.86],
];
const at = (side, x, y, rest) => ({ ...rest, side, x: FACTIONS[side].hold.x + x, y: FACTIONS[side].hold.y + y });
export const officers = [
  at('sun', -70, -30, { name: 'MARSHAL EDDA VOSS', job: 'commander', color: '#b8432a', guard: true }),
  at('sun', 120, 10, { name: 'OLD BRANNIC · STORES', job: 'stores', color: '#8a6a3a' }),
  at('moon', -70, -30, { name: 'DUCHESS YSOLDE', job: 'commander', color: '#4b419c', guard: true }),
  at('moon', 120, 10, { name: 'MOTH · STORES', job: 'stores', color: '#3d3a52' }),
];
// Neutral, in Hearthmere's square.
export const envoy = { name: 'ENVOY SORREL', job: 'envoy', x: 868, y: 5040, color: '#5f7f5a' };

// Nothing grows or stands in the strongholds and around the banners.
export function frontClear(x, y, pad = 0) {
  for (const { hold } of [sun, moon]) if (Math.hypot(x - hold.x, y - hold.y) < HOLD_R + 40 + pad) return false;
  for (const b of BANNERS) if (Math.hypot(x - b.x, y - b.y) < BANNER_R + pad) return false;
  return true;
}
