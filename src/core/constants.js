// Sizes, speeds, borders and timings. Imports nothing.

export const NORTH_EXPANSION = 1200,
  ORIGINAL_WORLD_H = 3600;
export const world = { w: 18100, h: 9600 }; // 72.7% larger; legacy coordinates retained where practical
export const shadowBorder = 7000,
  whiteBorder = 10000,
  sporeBorder = 12900,
  glassBorder = 15500,
  southBorder = 6200;
export const TRANSITION = 850,
  ABYSS_BORDER = 1500;
// All players in a room share one dungeon run. Pocket coordinates never overlap the overworld.
export const OVERWORLD_WIDTH = 18100,
  DUNGEON_BOUNDS = { left: 18600, right: 22300, top: 2000, bottom: 5200 };
// The sky and the caves lie over and under the same map, but far away in coordinates: sky y = ground y + SKY. So nothing
// on one layer can ever touch something on another (world/layers.js).
export const SKY = 12000,
  DEEP = 24000;
export const PLAYER_WALK_SPEED = 220;
export const PLAYER_DASH_SPEED = 610 * 1.25,
  PLAYER_DASH_DURATION = 0.17;
// Expand west without moving the original region relative to itself.
export const WEST_EXPANSION = 1500;
// Static spatial index: nearby obstacle tests only, including cow path probes.
export const collisionCell = 128,
  collisionGrid = new Map();
// Contact melee is separate from ranged casting and needs no Ember.
export const BLADE_HIT_INTERVAL = 0.5;
// Difficulty of every boss in one place: how fast their projectiles fly and how hard they hit.
export const BOSS_SHOT_SPEED = 1.2,
  BOSS_DAMAGE = 1.2;
// The Verdant Covenant's entrance never moves, and nothing random is placed within `clear` of it.
export const DUNGEON_GATE = { x: 5500, y: 4550, clear: 470 };
// The Armored Matriarch's den in the Pale Exile: the round arena she fights in (r = its radius).
export const MATRIARCH_DEN = { x: 11450, y: 5150, r: 620 };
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
export const terrainStep = globalThis.__fastGround ? 25 : 5;
export const decorBuckets = new Map(),
  decorCell = 512;
// Fixed timestep: the simulation always advances in exact TICK steps (same on every machine);
// rendering interpolates between the last two ticks so motion stays smooth on any refresh rate.
export const TICK = 1 / 60,
  MAX_TICKS_PER_FRAME = 6;
