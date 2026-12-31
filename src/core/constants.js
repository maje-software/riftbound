// Sizes, speeds, borders and timings. Imports nothing.

export const NORTH_EXPANSION = 1200,
  ORIGINAL_WORLD_H = 3600;
// Chasms doubles both axes, preserving rounded landmarks from the previous world.
export const GROW = 2 * 1.7321;
export const far = (v) => 2 * Math.round(v * (GROW / 2));
export const plainsBorder = far(1700),
  shadowBorder = far(7000),
  whiteBorder = far(10000),
  sporeBorder = far(12900),
  glassBorder = far(15500),
  marchBorder = far(18100), // the Deathless March, for high levels, lies beyond the old edge of the world
  southBorder = far(6200);
export const TRANSITION = 2300,
  ABYSS_BORDER = far(1500);
export const OVERWORLD_WIDTH = marchBorder + 11200;
// The Southern Reaches: the map once ended at SOUTHLANDS. Below it lie the homelands of the other races (world/regions.js),
// a sea in the south-west around Gullrest Isle and one in the south-east that the Crooked Claw winds out into.
export const SOUTHLANDS = far(9600),
  SOUTH_BAND = 15200;
export const world = { w: OVERWORLD_WIDTH, h: SOUTHLANDS + SOUTH_BAND };
// Instances: places of their own beside the map, shared by everybody in the room. They never overlap the overworld. The near
// column holds the halls, the far one the islands of Vesperra ('tide'), the rift under them and the late halls. This is the
// one table of where each lies: the walls (world/collision.js) and the floors (world/landforms.js) go by it.
export const OPEN_SEA = OVERWORLD_WIDTH + 40000;
export const FAR_ROOMS = OVERWORLD_WIDTH + 4850;
const room = (left, right, top, bottom) => ({ left: OVERWORLD_WIDTH + left, right: OVERWORLD_WIDTH + right, top, bottom });
export const POCKETS = {
  mine: room(0, 4650, 0, 1800),
  verdant: room(150, 4650, 1900, 5900), // the Verdant Covenant
  maw: room(150, 4550, 6100, 11450), // the Cleansing Maw
  belfry: room(500, 4200, 12100, 14500),
  warren: room(500, 4200, 14800, 16500),
  aerie: room(410, 4260, 17200, 24000),
  highcourt: room(0, 4850, 24500, 29400),
  mooncourt: room(0, 4850, 29400, 34200),
  isle: room(0, 4850, 34200, 40400),
  weir: room(0, 4850, 40400, world.h),
  archive: room(5400, 9600, 24400, 31700),
  beacon: room(5400, 9600, 32000, 36000),
  briar: room(5400, 9600, 37000, 41000),
  // The Crown vaults and their fall area extend to y < 26650. The first Helix floor begins at 26763.
  helix: room(10800, 24300, 26650, 47200),
  hemon: room(5400, 9600, 41600, 47200),
  corsair: room(5400, 24300, 47260, world.h), // the decks of pirate ships (world/corsairDeck.js)
};
export const DUNGEON_BOUNDS = POCKETS.verdant,
  RAID_BOUNDS = POCKETS.maw;
export const MAW_GATE = { x: far(16800), y: far(2260) }; // the door of the raid, outside
const inside = (b, x, y) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
const { mine, verdant, maw, belfry, warren, aerie, highcourt, mooncourt, isle, weir, archive, beacon, briar, hemon, corsair } = POCKETS;
// Which instance is this? '' is the open world, or the rock between two rooms. A plain function rather than a walk through the
// table: it runs thousands of times per tick.
export function pocketAt(x, y) {
  if (x <= OVERWORLD_WIDTH) return '';
  if (x >= OPEN_SEA) return 'tide';
  if (x > FAR_ROOMS) {
    if (inside(POCKETS.helix, x, y)) return 'helix';
    if (inside(hemon, x, y)) return 'hemon';
    if (inside(archive, x, y)) return 'archive';
    if (inside(beacon, x, y)) return 'beacon';
    if (inside(briar, x, y)) return 'briar';
    if (inside(corsair, x, y)) return 'corsair';
    return y < 20000 ? 'tide' : 'rift';
  }
  if (y > highcourt.top && y < weir.bottom)
    return y < mooncourt.top ? 'highcourt' : y < isle.top ? 'mooncourt' : y < weir.top ? 'isle' : 'weir';
  if (y > mine.top && y < mine.bottom && x < mine.right) return 'mine';
  if (inside(verdant, x, y)) return 'verdant';
  if (inside(maw, x, y)) return 'maw';
  if (inside(belfry, x, y)) return 'belfry';
  if (inside(warren, x, y)) return 'warren';
  return y > aerie.top && y < aerie.bottom && x > aerie.left && x < aerie.right ? 'aerie' : '';
}
// The sky and the caves lie over and under the same map, but far away in coordinates: sky y = ground y + SKY. So nothing
// on one layer can ever touch something on another (world/layers.js).
export const SKY = 60000,
  DEEP = 120000;
export const PLAYER_WALK_SPEED = 220;
// How far a hero's walkCycle goes on per unit walked, and how far the legs swing per walkCycle: a foot stands still on the
// ground, and its prints and sounds fall with it, only as long as all who draw or play them take these two.
export const STRIDE = 0.14,
  GAIT = 0.52;
export const PLAYER_DASH_SPEED = 610 * 1.25,
  PLAYER_DASH_DURATION = 0.17;
// Expand west without moving the original region relative to itself.
export const WEST_EXPANSION = 1500;
// Static spatial index: nearby obstacle tests only, including cow path probes.
export const collisionCell = 128,
  collisionGrid = new Map();
export const gridKey = (cx, cy) => cy * 1024 + cx;
// Contact melee is separate from ranged casting and needs no Ember.
export const BLADE_HIT_INTERVAL = 0.5;
// How fast the projectiles of the first bosses fly and how hard they hit: the Null Horror, Amathis, the Verdant Covenant and the
// violet seal; for the damage also the Ancient One, the Matriarch and the Warren. Every later fight has numbers of its own,
// mostly shares of the victim's health.
export const BOSS_SHOT_SPEED = 1.2,
  BOSS_DAMAGE = 1.2;
// The Verdant Covenant's entrance never moves, and nothing random is placed within `clear` of it.
export const DUNGEON_GATE = { x: far(5500), y: far(4550), clear: 470 };
export const HEARTHMERE = { x: far(1000), y: far(5060) }; // the middle of the friendly city (world/city.js)
// The Armored Matriarch's den in the Pale Exile: the round arena she fights in (r = its radius).
export const MATRIARCH_DEN = { x: far(11450), y: far(5150), r: 620 };
// How many of the trees that could grow do: forest trees (world/map.js), scenery (world/discoveries.js).
export const TREE_DENSITY = 0.65;
export const keepTree = (_, i) => Math.floor((i + 1) * TREE_DENSITY) > Math.floor(i * TREE_DENSITY);
export const DEATH_DURATION = 2.4;
// Co-op revive: a living teammate standing next to a downed player for REVIVE_TIME brings them back.
export const DOWNED_DURATION = 15,
  REVIVE_TIME = 2,
  REVIVE_RANGE = 70;
// Boss fights: the participants are the living players near the fight (they walk in and out freely).
export const PARTICIPANT_RANGE = 900;
// World units per pixel of the baked ground (looks only). Tests set __fastGround (tests/browser.mjs): painting the
// full texture takes seconds.
export const terrainStep = globalThis.__fastGround ? 80 : 16;
export const decorBuckets = new Map(),
  decorCell = 512;
// Fixed timestep: the simulation always advances in exact TICK steps (same on every machine);
// rendering interpolates between the last two ticks so motion stays smooth on any refresh rate.
export const TICK = 1 / 60,
  MAX_TICKS_PER_FRAME = 6;
