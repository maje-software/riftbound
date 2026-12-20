// Spatial layout for the eastern provinces. All positions are in the campaign's world coordinates.
import { MAW_GATE, far, glassBorder, SOUTHLANDS } from '../core/constants.js';
import { hash2 } from '../core/math.js';
import { addWall, collides, forgetTrees } from './collision.js';
import { trees, enemies } from './map.js';
import { waypoints } from './waypoints.js';
import { regionAt } from './regions.js';
import { clearSites } from './breakables.js';
import { makeElite } from '../enemies/elites.js';
import { frontierSites } from '../encounters/frontier.js';
import { atSea, onPeak } from './relief.js';
import { inChasm } from './chasms.js';
import { inWater } from './rivers.js';
import { people } from '../quests/people.js';

const { abs, hypot } = Math;
export const easternPlaces = [],
  sites = [];
export let gate;
const districts = new Set(['march', 'glass']);
export const eastAt = (x, y) => x > glassBorder - 4000 && y > 0 && y < SOUTHLANDS + 1000 && districts.has(regionAt(x, y).id);
const grid = new Map(),
  cell = 512;
const treeNames = ['bellOak', 'wineElm', 'blackPine', 'ashThorn'];
const styles = new Map();
const scarce = ['king', 'arcade', 'tower', 'graves', 'reliquary'];
function place(kind, x, y, w, flip = false, r = 0) {
  const key = Math.floor(x / cell) * 512 + Math.floor(y / cell),
    o = { kind, x, y, w, flip };
  if (!grid.has(key)) grid.set(key, []);
  grid.get(key).push(o);
  if (r) addWall({ x: x - r * 0.58, y, x2: x + r * 0.58, y2: y, r: r * 0.67 });
  return o;
}
export function eachVisibleEast(x, y, w, h, fn) {
  for (let cx = Math.floor((x - 360) / cell); cx <= Math.floor((x + w + 360) / cell); cx++)
    for (let cy = Math.floor((y - 140) / cell); cy <= Math.floor((y + h + 600) / cell); cy++) {
      const group = grid.get(cx * 512 + cy);
      if (group) for (const item of group) fn(item);
    }
}
const sq = { x: far(18900) + 250, y: far(4350) - 130 };
const beach = { x: 72238, y: 15144 };
export const northRoad = { x: 64000, y: 12340 };
const pin = northRoad;
const rider = { x: 71000, y: 23800 };
const near = (o, x, y, r) => Math.abs(o.x - x) < r && Math.abs(o.y - y) < r;
export function keptClear(x, y) {
  if (!gate) return false;
  const dx = x - gate.x,
    dy = y - gate.y;
  return (
    (abs(dx) < 470 && abs(dy) < 407) ||
    (dx > -430 && dx < 1040 && abs(dy) < 250) ||
    (dx > 0 && dx < 2400 && abs(dy) < 95) ||
    (abs(dx) < 108 && abs(dy) < 900) ||
    sites.some((t) => near(t, x, y, t.clear || 240))
  );
}
function collect(x, y, rows) {
  for (const [k, dx, dy, w, r] of rows) place(k, x + dx, y + dy, abs(w), w < 0, r);
}
function populateCemetery() {
  const { x, y } = gate;
  // The arch is hollow. Only the two piers support it, leaving the middle lane walkable.
  for (const sign of [-1, 1]) addWall({ x: x + sign * 86, y: y + 74, x2: x + sign * 86, y2: y + 105, r: 22 });
  collect(x, y, [
    ['gate', 0, 91, 268],
    ['arcade', -253, -69, 239, 68],
    ['tower', 270, -80, 166, 32],
    ['graves', -248, 80, 156],
    ['wineElm', -330, 61, 165, 12],
    ['slate', -429, 90, 104],
    ['bellOak', 326, 119, -209, 14],
    ['graves', 223, 94, -142],
    ['cairn', 187, 127, 59],
    ['peat', -143, 136, 46],
    ['peat', 132, 118, -56],
    ['lamp', -111, 159, 51, 7],
    ['lamp', 111, 159, -51, 7],
    ['king', -216, 236, 132, 28],
    ['blackPine', -325, 283, 163, 13],
    ['arcade', 285, 260, -214, 60],
    ['ashThorn', 402, 275, -177, 13],
    ['cairn', 140, 249, 72],
    ['slate', -153, -112, 82],
    ['cairn', 172, -93, 82],
    ['blackPine', -146, -196, 133, 14],
    ['wineElm', 179, -203, 165, 15],
    ['lamp', -113, -95, 45, 6],
    ['lamp', 113, -95, -45, 6],
    ['graves', -558, -92, 149],
    ['tower', -550, 119, 166, 36],
    ['blackPine', -672, 167, 130, 12],
    ['king', 620, -117, 178, 36],
    ['arcade', 480, -99, 186, 51],
    ['arcade', 760, -99, -185, 51],
    ['graves', 470, 134, -157],
    ['graves', 769, 123, 154],
    ['wineElm', 880, 85, -164, 13],
    ['blackPine', 832, -127, 142, 12],
    ['ashThorn', 500, 243, 207, 11],
    ['slate', 680, 227, 91],
    ['lamp', 514, 91, 46, 7],
    ['lamp', 716, 88, -46, 7],
    ['cairn', 834, 119, 81],
  ]);
  for (let k = 0; k < 5; k++) {
    const dx = 1025 + 257 * k,
      side = k % 2 ? -1 : 1;
    for (const j of [-1, 1]) {
      const x1 = x + dx + j * 39,
        y1 = y + 179 * j + side * 44;
      if (!collides(x1, y1, 45))
        place(j === side ? treeNames[k % 4] : k % 2 ? 'graves' : 'cairn', x1, y1, j === side ? 167 : 106, j === 1);
    }
  }
  for (let k = 0; k < 4; k++)
    for (const sign of [-1, 1]) {
      const x1 = x + sign * 115,
        y1 = y + 390 + k * 148;
      if (!collides(x1, y1, 20)) place(k % 2 ? 'lamp' : 'cairn', x1, y1, k % 2 ? 51 : 74, sign > 0);
    }
}
function crowd() {
  const soldiers = [
    ['deadknight', 632, -23],
    ['bonechanter', 711, 7],
    ['deadlancer', 671, 37],
    ['gravehound', 1264, 46],
    ['gravehound', 1356, -29],
    ['deadknight', 1481, 16],
  ];
  for (let i = 0; i < soldiers.length; i++) {
    const [kind, dx, dy] = soldiers[i];
    const x = gate.x + dx,
      y = gate.y + dy;
    if (collides(x, y, 25)) continue;
    const make = () =>
      makeElite(kind, x, y, { march: true, seed: hash2(x, y) * 6.28, pack: i < 3 ? 'choir-watch' : 'old-watch' });
    const enemy = make();
    enemy.face = 2.43;
    enemies.push(enemy);
  }
}
function scatter() {
  // Vary spacing, scale and density with the land. Large masonry always gets a clear footprint.
  const march = [
    'blackPine',
    'bellOak',
    'wineElm',
    'ashThorn',
    'graves',
    'slate',
    'cairn',
    'peat',
    'arcade',
    'king',
    'tower',
    'lamp',
  ];
  const glass = ['sunShard', 'reliquary', 'wineElm', 'ashThorn', 'amber', 'cairn', 'peat', 'arcade', 'slate'];
  const widths = {
    blackPine: 132,
    bellOak: 196,
    wineElm: 153,
    ashThorn: 190,
    graves: 119,
    slate: 118,
    cairn: 64,
    peat: 61,
    arcade: 184,
    king: 115,
    tower: 174,
    lamp: 50,
    sunShard: 115,
    reliquary: 91,
    amber: 72,
  };
  for (let i = 191; i < 296; i++)
    for (let j = 1; j <= 133; j++) {
      const q = hash2(i - 80, j + 340);
      if (q < 0.29) continue;
      const x = (i + 0.18 + hash2(i, j) * 0.64) * 250,
        y = (j + 0.22 + hash2(j, i) * 0.58) * 250;
      if (
        !eastAt(x, y) ||
        keptClear(x, y) ||
        atSea(x, y, 28) ||
        onPeak(x, y, 32) ||
        inChasm(x, y, 40) ||
        inWater(x, y, 24) ||
        collides(x, y, 53)
      )
        continue;
      const m = regionAt(x, y).id === 'march',
        list = m ? march : glass;
      let type = list[Math.floor(hash2(i + 39, j + 481) * list.length)];
      if (scarce.includes(type) && q < 0.815) type = list[(i + 3 * j) % 4];
      if (type === 'amber') type = 'sunShard';
      const w = widths[type] * (0.67 + 0.53 * hash2(i, j + 787));
      // Keep quest, travel, mob and resource anchors accessible. Small roadside fragments are passable.
      const large = ['king', 'tower', 'arcade', 'blackPine', 'wineElm', 'bellOak', 'ashThorn', 'reliquary', 'sunShard'].includes(
        type,
      );
      if (large && !people.some((p) => near(p, x, y, 158)) && !waypoints.some((p) => near(p, x, y, 139))) {
        if (enemies.some((e) => near(e, x, y, 85))) continue;
        place(type, x, y, w, q < 0.58, type === 'arcade' ? w * 0.28 : w * 0.095);
      } else if (!large) place(type, x, y, w, q < 0.61);
    }
}
export function setupMarch() {
  gate = waypoints.find((w) => w.id === 'march');
  const altar = frontierSites.find((s) => s.id === 'glass');
  easternPlaces.push(
    ['March Gate', 'Gate of the Deathless March', gate.x, gate.y + 68, 'gate'],
    ['The Ossuary', 'Deathless patrol', gate.x + 388, gate.y + 16, 'graves'],
    ['Anselm’s Watch', 'Speak to the squire', sq.x - 43, sq.y + 31, 'lamp'],
    ['The North Road', 'Pink pin · Border crossing', pin.x, pin.y, 'tower'],
    ['The Mirror of Noon', 'Shattered Meridian', altar.x - 35, altar.y + 53, 'sunShard'],
    ['The Cleansing Maw', 'Raid entrance', MAW_GATE.x, MAW_GATE.y + 46, 'reliquary'],
    ['The Last Beacon', 'Eastern seaboard', beach.x, beach.y, 'blackPine'],
    ['The King’s Rest', 'Southern peninsula', rider.x - 12, rider.y + 20, 'king'],
  );
  sites.push(sq, beach, pin, rider, { ...altar, clear: 366 }, { ...MAW_GATE, clear: 382 });
  const gone = new Set();
  for (let i = trees.length - 1; i >= 0; i--) {
    const t = trees[i];
    if (keptClear(t.x, t.y)) gone.add(trees.splice(i, 1)[0]);
  }
  forgetTrees(gone);
  clearSites((o) => gone.has(o.tree) || (!o.tree && keptClear(o.x, o.y)));
  populateCemetery();
  collect(sq.x, sq.y, [
    ['tower', -141, -86, 226, 44],
    ['king', 120, -94, 119, 31],
    ['wineElm', 220, 40, -153, 14],
    ['lamp', 52, 28, 60, 8],
    ['graves', -163, 95, 146],
    ['cairn', 164, 116, 79],
  ]);
  collect(pin.x, pin.y, [
    ['graves', -228, 82, 167],
    ['bellOak', -247, -126, 169, 13],
    ['slate', -89, 182, 126],
    ['tower', 227, -47, 182, 29],
    ['arcade', 192, 185, 229, 62],
    ['sunShard', -164, -31, 97, 16],
    ['wineElm', -332, 59, 148, 11],
    ['slate', 314, -102, 105],
    ['lamp', -131, 53, 54],
  ]);
  collect(rider.x, rider.y, [
    ['king', 0, -72, 158, 31],
    ['bellOak', -195, 36, 250, 17],
    ['ashThorn', 205, -55, -189, 15],
    ['graves', 108, 140, 135],
    ['graves', -150, 153, -143],
    ['blackPine', 206, 169, 137, 12],
    ['lamp', 71, -40, 55, 7],
  ]);
  collect(beach.x, beach.y, [
    ['tower', -172, -29, 193, 41],
    ['lamp', 63, -65, 55, 7],
    ['cairn', 111, 78, 89],
    ['slate', 125, 146, 118],
    ['blackPine', -222, 127, 168, 16],
    ['graves', -94, 160, -105],
    ['slate', 54, 180, 119],
    ['lamp', 64, 88, 54, 6],
    ['blackPine', -251, -120, -139, 15],
  ]);
  collect(altar.x, altar.y, [
    ['reliquary', 0, 0, 122],
    ['sunShard', 218, -113, 149],
    ['sunShard', -241, -112, -127],
    ['wineElm', -302, 68, 164, 16],
    ['sunShard', 255, 141, -107],
    ['cairn', 104, 188, 82],
    ['arcade', -21, -213, 308, 75],
    ['lamp', -110, 47, 55],
    ['lamp', 110, 47, 55],
  ]);
  collect(MAW_GATE.x, MAW_GATE.y, [
    ['maw', 0, 0, 260],
    ['reliquary', -192, 58, 98],
    ['reliquary', 192, 58, -98],
    ['sunShard', -275, 19, 85],
    ['sunShard', 265, 24, -91],
    ['arcade', 265, -60, 252],
    ['arcade', -265, -60, -252],
  ]);
  for (const sign of [-1, 1])
    addWall({ x: MAW_GATE.x + sign * 102, y: MAW_GATE.y - 18, x2: MAW_GATE.x + sign * 102, y2: MAW_GATE.y + 8, r: 24 });
  scatter();
  crowd();
}
