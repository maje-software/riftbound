// Emberwatch, the starting area around the clearing where every hero wakes: cottages, a palisade, a campfire, a warden.
import { personById } from '../quests/people.js';
import { landClear } from './city.js';
import { addWall, collides, forgetTrees, freeSpot } from './collision.js';
import { worldClear } from './discoveries.js';
import { ledgeAt, setSupport } from './elevation.js';
import { atGate } from './expeditions.js';
import { respawnPoint, easyMob, enemies, fellTrees, mobAt, npcs, traders } from './map.js';
import { refugeAt } from './refuges.js';
import { regionAt } from './regions.js';
import { districtAt, districts } from './relief.js';

// The district: its name shows on the screen and the map, and it has its own music (audio/music.js, theme 'ember').
export const EMBERWATCH = { id: 'ember', name: 'Emberwatch', color: '#ffc46a', x: 0, y: 0, rx: 2010, ry: 1580 };
export const cottages = [],
  stakes = [],
  towers = [];
export const campfire = { x: 0, y: 0 };
// Offsets from the clearing: [dx, dy, width, height].
const PLAN = [
  [-390, -200, 130, 108],
  [-250, -340, 118, 100],
  [250, -300, 136, 112],
  [430, -120, 112, 96],
  [-450, 90, 120, 100],
  [350, 210, 128, 104],
];
export function setupEmberwatch() {
  const gone = new Set();
  const clearTrees = (x, y, r) => fellTrees((t) => Math.hypot(t.x - x, t.y - y) < r, gone);
  const { x: sx, y: sy } = respawnPoint;
  Object.assign(EMBERWATCH, { x: sx, y: sy - 60 });
  districts.push(EMBERWATCH);
  // A real clearing: no trees in the yard between the cottages.
  clearTrees(sx - 30, sy - 110, 330);
  // The campfire everyone gathers at, north-west of where one wakes.
  Object.assign(campfire, freeSpot(sx - 170, sy - 150, 40));
  clearTrees(campfire.x, campfire.y, 90);
  addWall({ x: campfire.x - 6, y: campfire.y, x2: campfire.x + 6, y2: campfire.y, r: 22, vault: 34 });
  for (const [dx, dy, w, h] of PLAN) {
    const x = sx + dx,
      y = sy + dy;
    if (!landClear(x, y - 30, w / 2 + 20, true) || collides(x, y - 20, w / 2)) continue;
    cottages.push({ x, y, w, h, smoke: cottages.length % 2 === 0 });
    clearTrees(x, y - h / 2, w * 0.8);
    addWall({ x: x - w / 2 + 10, y: y - 24, x2: x + w / 2 - 10, y2: y - 24, r: 24 });
  }
  // A palisade arc along the north side, with two watchtowers; it stops wherever a road or the water passes.
  let lastStake;
  for (let a = -2.75; a <= -0.4; a += 0.085) {
    const x = sx + Math.cos(a) * 760,
      y = sy - 60 + Math.sin(a) * 600;
    if (!landClear(x, y, 34, true) || collides(x, y, 14)) continue;
    stakes.push({ x, y, h: 30 + (Math.round(-a * 100) % 3) * 4 }); // 30, 34 or 38
    clearTrees(x, y, 50);
    lastStake = { x: x - 4, y, x2: x + 4, y2: y, r: 13, vault: stakes.length === 1 ? 0 : stakes.at(-1).h };
    addWall(lastStake);
  }
  if (lastStake) lastStake.vault = 0; // Both ends carry a watchtower.
  for (const i of [0, stakes.length - 1]) if (stakes[i]) towers.push({ x: stakes[i].x, y: stakes[i].y + 4 });
  forgetTrees(gone);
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
    enemies.push(easyMob('stalker', x, y));
  }
  outerWatch(sx, sy);
  // Warden Hale stands by the fire.
  const hale = personById('hale');
  if (hale) Object.assign(hale, freeSpot(campfire.x + 70, campfire.y + 40, 40));
}

// Beyond the original palisade, workshops look out across the approaches. Plots
// slide along their own row to avoid a quest NPC, existing tree line or road.
const outer = [
  [-1220, -360, 244, 185, 'smith'],
  [-840, -660, 200, 170, 'lodge'],
  [-440, -905, 319, 263, 'longhouse'],
  [160, -850, 202, 185, 'lodge'],
  [670, -800, 211, 192, 'smith'],
  [1130, -545, 254, 192, 'lodge'],
  [1250, -20, 335, 278, 'longhouse'],
  [1010, 400, 225, 159, 'lodge'],
  [635, 836, 278, 191, 'smith'],
  [303, 1060, 216, 164, 'lodge'],
  [-470, 903, 250, 199, 'smith'],
  [-937, 490, 210, 139, 'lodge'],
  [-1310, 189, 285, 162, 'longhouse'],
];
function outerWatch(sx, sy) {
  const gone = new Set();
  for (const [dx, dy, w, h, trade] of outer) {
    for (const offset of [0, 122, -122, 210, -210]) {
      const x = sx + dx + offset,
        y = sy + dy;
      if (!landClear(x, y, w / 2 + 32, true) || collides(x, y, 25)) continue;
      if (
        [...npcs, ...traders, ...enemies, ...cottages].some(
          (p) => Math.abs(p.x - x) < (w + (p.w || 48)) / 2 + 30 && p.y > y - h - 38 && p.y - (p.h || 24) < y + 62,
        )
      )
        continue;
      const house = { x, y, w, h, trade, smoke: trade === 'smith' };
      cottages.push(house);
      fellTrees((t) => Math.abs(x - t.x) < w * 0.63 && Math.abs(y - h * 0.4 - t.y) < h * 0.89, gone);
      addWall({ x: x - w / 2 + 21, y: y - 26, x2: x + w / 2 - 21, y2: y - 26, r: 24 });
      break;
    }
  }
  forgetTrees(gone);
}

// Place each crew together just beyond the watch's beast hunt. Search outwards from its trail
// after all other sites have settled, so it never rerolls a tree, chest or existing enemy.
export function setupForestBandits() {
  for (const [dx, dy] of [
    [180, -1810],
    [1530, -1470],
    [1660, 1180],
  ]) {
    for (let i = 0; i < 128; i++) {
      const d = 44 * Math.sqrt(i),
        cx = respawnPoint.x + dx + Math.round(d * Math.cos(i * 2.4)),
        cy = respawnPoint.y + dy + Math.round(d * Math.sin(i * 2.4));
      if (collides(cx, cy, 110) || enemies.some((e) => Math.abs(e.x - cx) < 240 && Math.hypot(e.x - cx, e.y - cy) < 240))
        continue;
      const crew = [
        [cx - 76, cy + 8],
        [cx + 36, cy - 68],
        [cx + 48, cy + 62],
      ];
      if (
        crew.some(
          ([x, y]) =>
            regionAt(x, y).id !== 'forest' ||
            districtAt(x, y) ||
            refugeAt(x, y, 265) ||
            atGate(x, y) ||
            ledgeAt(x, y) ||
            !worldClear(x, y),
        )
      )
        continue;
      for (const [j, [x, y]] of crew.entries()) {
        const bandit = mobAt(
          'bandit',
          x,
          y,
          60,
          { name: 'Greenwood Bandit', speed: 104, damage: 11, r: 15, respawnDelay: 30 },
          { aggroRadius: 265, leashDistance: 620, combatSpeed: 1.35 },
        );
        if (j === 0) bandit.ambusher = bandit.hidden = true;
        if (j === 1) Object.assign(bandit, { name: 'Greenwood Cutthroat', cutthroat: true });
        enemies.push(setSupport(bandit));
      }
      break;
    }
  }
}
