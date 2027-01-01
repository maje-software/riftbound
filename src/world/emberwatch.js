// Emberwatch, the starting area around the clearing where every hero wakes: cottages, a palisade, a campfire, a warden.
import { blockAt, worked } from './earthworks.js';
import { plainsBorder } from '../core/constants.js';
import { personById } from '../quests/people.js';
import { landClear, onRoad, roads } from './city.js';
import { addWall, collides, forgetTrees, freeSpot } from './collision.js';
import { worldClear } from './discoveries.js';
import { ledgeAt, setSupport, terrainZ, throatHill } from './elevation.js';
import { atGate } from './expeditions.js';
import { respawnPoint, easyMob, enemies, fellTrees, mobAt, npcs, traders } from './map.js';
import { refugeAt } from './refuges.js';
import { regionAt, regionWarp } from './regions.js';
import { districtAt, districts } from './relief.js';

// The district: its name shows on the screen and the map, and it has its own music (audio/music.js, theme 'ember').
export const EMBERWATCH = { id: 'ember', name: 'Emberwatch', color: '#ffc46a', x: 0, y: 0, rx: 2010, ry: 1580 };
export const cottages = [],
  stakes = [],
  towers = [];
export const campfire = { x: 0, y: 0 };
// Survey the lane once, before recovering any player plots. A new wall redirects the
// cart to the next open site on both host and guest, without displacing that wall.
const cartSites = [];
export function setupSignalCart(props) {
  const { x, y } = respawnPoint;
  cartSites.length = 0;
  for (const [dx, dy] of [
    [315, 28],
    [320, -45],
    [184, -168],
    [146, -235],
    [143, 86],
    [206, 162],
    [116, -78],
  ]) {
    const cx = x + dx,
      cy = y + dy;
    if (collides(cx, cy, 56) || props.some((p) => Math.abs(p.x - cx) < 77 && Math.abs(p.y - cy) < 72)) continue;
    cartSites.push(setSupport({ x: cx, y: cy }));
  }
  // Last resort for a completely built-over yard, in the protected waystone apron.
  cartSites.push(setSupport({ x: x + 74, y: y - 46 }));
}
export function signalCart() {
  return cartSites.find((o) => !worked(o.x, o.y) && !blockAt(o.x, o.y, 48)) || cartSites.at(-1);
}
// Keep the opening hunt separate from wild wolves without changing creature saves or snapshots.
export const watchPack = new WeakSet();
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
    const wolf = easyMob('stalker', x, y);
    watchPack.add(wolf);
    enemies.push(wolf);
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
export const forestCrews = [];
// Use the original woodland edge for patrols. The clearing now shares the plains
// palette, but the farmland farther west must stay outside the ambush range.
function greenwood(x, y) {
  const region = regionAt(x, y).id;
  return region === 'forest' || (region === 'plains' && x + regionWarp(x, y) >= plainsBorder);
}
export function setupForestBandits(outposts) {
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
            !greenwood(x, y) || districtAt(x, y) || refugeAt(x, y, 265) || atGate(x, y) || ledgeAt(x, y) || !worldClear(x, y),
        )
      )
        continue;
      // Reserve the entire ambush before raising the walls so a crew can still answer its scout.
      forestCrews.push({ x: cx, y: cy });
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
  populateTrails(outposts);
}

// All hosts derive the same sites without taking a draw from the world or combat streams.
export const banditCamps = [];
function populateTrails(outposts) {
  const settled = [...npcs, ...traders, ...cottages];
  const sites = enemies.filter((e) => e.kind === 'bandit').map((e) => ({ x: e.x, y: e.y }));
  const clear = (x, y, r) => !collides(x, y, r) && !atGate(x, y) && !ledgeAt(x, y) && !refugeAt(x, y, r + 65);
  function place(zone, dx, dy, kind) {
    const [sx, sy] = zone.camp || [zone.x, zone.y];
    const fort = kind === 'fort',
      patrol = kind === 'patrol',
      road = kind === 'road';
    const r = fort ? 175 : patrol ? 26 : road ? 32 : 87;
    for (let i = 0; i < 2400; i++) {
      const a = i * 2.39996,
        d = (fort ? 39 : 26) * Math.sqrt(i);
      const x = Math.round(sx + dx + d * Math.cos(a)),
        y = Math.round(sy + dy + d * Math.sin(a));
      const district = districtAt(x, y);
      if (!road && (zone === EMBERWATCH ? (district && district !== zone) || !greenwood(x, y) : district !== zone)) continue;
      if (Math.hypot(x - sx, y - sy) < (fort ? 1600 : zone === EMBERWATCH ? 990 : 805)) continue;
      if (road && (!onRoad(x, y, 90) || onRoad(x, y, 4) || district?.level > 1)) continue;
      if (!clear(x, y, r) || (!road && onRoad(x, y, r))) continue;
      if (sites.some((p) => Math.hypot(p.x - x, p.y - y) < (fort ? 610 : 435))) continue;
      if (enemies.some((e) => Math.abs(e.x - x) < r + 90 && Math.hypot(e.x - x, e.y - y) < r + 90)) continue;
      if (outposts.some((p) => Math.abs(p.x - x) < r + 340 && Math.hypot(p.x - x, p.y - y) < r + 340)) continue;
      if (settled.some((p) => Math.hypot(p.x - x, p.y - y) < r + 175)) continue;
      const crew = fort
        ? [
            [0, -15],
            [-102, 62],
            [102, 62],
            [-78, 155],
            [78, 155],
          ]
        : patrol
          ? [
              [-125, -21],
              [-125, 21],
            ]
          : road
            ? [
                [0, 0],
                [42, 36],
              ]
            : [
                [-61, 22],
                [61, 22],
                [0, 80],
              ];
      if (crew.some(([u, v]) => !clear(x + u, y + v, 32))) continue;
      if (patrol) {
        let blocked = false;
        for (let u = -125; u <= 125; u += 10)
          if (!clear(x + u, y, 45)) {
            blocked = true;
            break;
          }
        if (blocked) continue;
      }
      if (fort) {
        if (!clear(x, y + 163, 79) || !worldClear(x, y)) continue;
        if (
          [
            [-100, 0],
            [100, 0],
            [0, 170],
            [0, -100],
          ].some(([u, v]) => Math.abs(terrainZ(x + u, y + v) - terrainZ(x, y)) > 22)
        )
          continue;
        Object.assign(throatHill, { x, y, base: terrainZ(x, y) });
      }
      sites.push({ x, y });
      if (!patrol && !road) banditCamps.push({ x, y, fort });
      for (const [j, [u, v]] of crew.entries()) {
        const sami = fort && j === 0;
        const hidden = road || (!patrol && !fort && j === 0);
        const cutthroat = sami || j === 1;
        const extra = {
          name: sami ? 'Sami the Filthy Throat' : cutthroat ? 'Red Sash Cutthroat' : 'Red Sash Bandit',
          r: sami ? 25 : 15,
          speed: sami ? 112 : 103,
          damage: sami ? 24 : 10,
          respawnDelay: sami ? 100 : 32,
        };
        if (sami) extra.sami = true;
        if (cutthroat) extra.cutthroat = true;
        if (hidden) extra.hidden = extra.ambusher = true;
        if (road) extra.roadside = true;
        if (patrol)
          Object.assign(extra, {
            patrol: [
              { x: x + 125, y: y + v },
              { x: x - 125, y: y + v },
            ],
            patrolIndex: 0,
          });
        enemies.push(
          setSupport(
            mobAt('bandit', x + u, y + v, sami ? 1050 : 60, extra, {
              aggroRadius: sami ? 325 : road ? 190 : 230,
              leashDistance: sami ? 490 : 540,
              combatSpeed: 1.32,
            }),
          ),
        );
      }
      return true;
    }
    return false;
  }
  if (!place(EMBERWATCH, 2120, -860, 'fort')) place(EMBERWATCH, -2230, -1330, 'fort');
  for (const distance of [1270, 2040, 2840, 3620]) {
    const point = roads[0].points.find((p) => Math.hypot(p.x - EMBERWATCH.x, p.y - EMBERWATCH.y) > distance);
    if (point) place(EMBERWATCH, point.x - EMBERWATCH.x + 75, point.y - EMBERWATCH.y, 'road');
  }
  for (const [dx, dy] of [
    [1020, 520],
    [-1150, 420],
    [-1350, -1320],
    [2350, 810],
    [-1950, 1440],
    [820, -2450],
  ])
    place(EMBERWATCH, dx, dy, 'camp');
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) place(EMBERWATCH, dx * 1560, dy * 830, 'patrol');

  for (const zone of districts.filter((d) => ['glade', 'cairn', 'ashfall', 'isle', 'claw'].includes(d.id))) {
    place(zone, 1080, -490, 'camp');
    place(zone, -1100, 420, 'camp');
    place(zone, 160, 1110, 'patrol');
  }
}
