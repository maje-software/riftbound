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
// Instances: places of their own beside the map, shared by everybody in the room. They never overlap the overworld.
export const DUNGEON_BOUNDS = { left: OVERWORLD_WIDTH + 150, right: OVERWORLD_WIDTH + 4650, top: 1900, bottom: 5900 };
export const MAW_GATE = { x: far(16800), y: far(2260) }; // the door of the raid, outside
export const BELFRY_BOUNDS = { left: OVERWORLD_WIDTH + 500, right: OVERWORLD_WIDTH + 4200, top: 12100, bottom: 14500 };
export const WARREN_BOUNDS = { left: OVERWORLD_WIDTH + 500, right: OVERWORLD_WIDTH + 4200, top: 14800, bottom: 16500 };
export const RAID_BOUNDS = { left: OVERWORLD_WIDTH + 150, right: OVERWORLD_WIDTH + 4550, top: 6100, bottom: 11450 };
const inside = (b, x, y) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
// Which instance is this? '' is the open world. 'verdant' (the Verdant Covenant), 'maw' (the Cleansing Maw), 'mine', 'belfry',
// 'warren', 'aerie', 'highcourt', 'mooncourt', 'isle', 'weir', 'tide', 'rift', and the late ones: 'hemon', 'archive', 'beacon', 'briar'.
export const pocketAt = (x, y) =>
  x <= OVERWORLD_WIDTH
    ? ''
    : x > OVERWORLD_WIDTH + 4850
      ? x >= OVERWORLD_WIDTH + 5400 && x <= OVERWORLD_WIDTH + 9600 && y >= 41600 && y <= 47200 ? 'hemon'
      : x >= OVERWORLD_WIDTH + 5400 && x <= OVERWORLD_WIDTH + 9600 && y >= 24400 && y <= 31700 ? 'archive'
      : x >= OVERWORLD_WIDTH + 5400 && x <= OVERWORLD_WIDTH + 9600 && y >= 32000 && y <= 36000 ? 'beacon'
      : x >= OVERWORLD_WIDTH + 5400 && x <= OVERWORLD_WIDTH + 9600 && y >= 37000 && y <= 41000 ? 'briar'
      : y < 20000
        ? 'tide'
        : 'rift'
      : y>24500 && y<world.h
        ? y<29400?'highcourt':y<34200?'mooncourt':y<40400?'isle':'weir'
      : y > 0 && y < 1800 && x < DUNGEON_BOUNDS.right
        ? 'mine'
        : inside(DUNGEON_BOUNDS, x, y)
          ? 'verdant'
          : inside(RAID_BOUNDS, x, y)
            ? 'maw'
            : inside(BELFRY_BOUNDS, x, y)
              ? 'belfry'
              : inside(WARREN_BOUNDS, x, y)
                ? 'warren'
                : y > 17200 && y < 24000 && x > OVERWORLD_WIDTH + 410 && x < OVERWORLD_WIDTH + 4260
                  ? 'aerie'
                  : '';
// The sky and the caves lie over and under the same map, but far away in coordinates: sky y = ground y + SKY. So nothing
// on one layer can ever touch something on another (world/layers.js).
export const SKY = 60000,
  DEEP = 120000;
export const PLAYER_WALK_SPEED = 220;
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
// Difficulty of every boss in one place: how fast their projectiles fly and how hard they hit.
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
