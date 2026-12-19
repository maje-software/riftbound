// Emberwatch, the starting area around the clearing where every hero wakes: cottages, a palisade, a campfire, a warden.
import { personById } from '../quests/people.js';
import { freeSpot } from '../quests/journey.js';
import { landClear } from './city.js';
import { addWall, collides } from './collision.js';
import { respawnPoint, trees, enemies } from './map.js';
import { districts } from './relief.js';

// The district: its name shows on the screen and the map, and it has its own music (audio/music.js, theme 'ember').
export const EMBERWATCH = { id: 'ember', name: 'Emberwatch', color: '#ffc46a', x: 0, y: 0, rx: 1150, ry: 900 };
export const cottages = [],
  stakes = [],
  towers = [];
export const campfire = { x: 0, y: 0 };
// Offsets from the clearing: [dx, dy, width, height, roof colour].
const PLAN = [
  [-390, -200, 130, 108, 0],
  [-250, -340, 118, 100, 1],
  [250, -300, 136, 112, 2],
  [430, -120, 112, 96, 1],
  [-450, 90, 120, 100, 2],
  [350, 210, 128, 104, 0],
];
function clearTrees(x, y, r) {
  for (let i = trees.length - 1; i >= 0; i--) if (Math.hypot(trees[i].x - x, trees[i].y - y) < r) trees.splice(i, 1);
}
export function setupEmberwatch() {
  const { x: sx, y: sy } = respawnPoint;
  Object.assign(EMBERWATCH, { x: sx, y: sy - 60 });
  districts.push(EMBERWATCH);
  // A real clearing: no trees in the yard between the cottages.
  clearTrees(sx - 30, sy - 110, 330);
  // The campfire everyone gathers at, north-west of where one wakes.
  Object.assign(campfire, freeSpot(sx - 170, sy - 150, 40));
  clearTrees(campfire.x, campfire.y, 90);
  addWall({ x: campfire.x - 6, y: campfire.y, x2: campfire.x + 6, y2: campfire.y, r: 22 });
  for (const [dx, dy, w, h, roof] of PLAN) {
    const x = sx + dx,
      y = sy + dy;
    if (!landClear(x, y - 30, w / 2 + 20, true) || collides(x, y - 20, w / 2)) continue;
    cottages.push({ x, y, w, h, roof, smoke: cottages.length % 2 === 0 });
    clearTrees(x, y - h / 2, w * 0.8);
    addWall({ x: x - w / 2 + 10, y: y - 24, x2: x + w / 2 - 10, y2: y - 24, r: 24 });
  }
  // A palisade arc along the north side, with two watchtowers; it stops wherever a road or the water passes.
  for (let a = -2.75; a <= -0.4; a += 0.085) {
    const x = sx + Math.cos(a) * 760,
      y = sy - 60 + Math.sin(a) * 600;
    if (!landClear(x, y, 34, true) || collides(x, y, 14)) continue;
    stakes.push({ x, y, h: 30 + ((a * 97) % 1) * 0 + (Math.round(a * 100) % 3) * 4 });
    clearTrees(x, y, 50);
    addWall({ x: x - 4, y, x2: x + 4, y2: y, r: 13 });
  }
  for (const i of [0, stakes.length - 1]) if (stakes[i]) towers.push({ x: stakes[i].x, y: stakes[i].y + 4 });
  // Small packs on both approaches guarantee that six targets are reachable without leaving the district.
  for (const [dx, dy] of [
    [-595, 120],
    [-585, 260],
    [-465, 365],
    [-275, 465],
    [570, 96],
    [640, 174],
    [473, 382],
    [280, 485],
  ]) {
    const { x, y } = freeSpot(sx + dx, sy + dy, 32);
    if (collides(x, y, 20)) continue;
    enemies.push({
      x,
      y,
      homeX: x,
      homeY: y,
      hp: 37,
      max: 37,
      r: 14,
      speed: 74,
      kind: 'stalker',
      hit: 0,
      respawn: 0,
      respawnDelay: 27,
      ai: {
        state: 'idle',
        returnX: null,
        returnY: null,
        aggroRadius: 185,
        leashDistance: 340,
        combatSpeed: 1.32,
        returnSpeed: 1.55,
      },
    });
  }
  // Warden Hale stands by the fire.
  const hale = personById('hale');
  if (hale) Object.assign(hale, freeSpot(campfire.x + 70, campfire.y + 40, 40));
}
