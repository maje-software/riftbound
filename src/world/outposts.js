// Enemy camps on both continents. Each candidate has its own seed and permanent chest ID.
import { spanAt } from './spans.js';
import { OVERWORLD_WIDTH, world } from '../core/constants.js';
import { worldSeed } from '../core/seed.js';
import { JOIN_ROOM } from '../core/session.js';
import { people } from '../quests/people.js';
import { createRng, deriveSeed } from '../rng.js';
import { around, setupPowderStores } from './breakables.js';
import { chests, chestTier, rollRarity } from './chests.js';
import { inCity, landClear, roads } from './city.js';
import { collides } from './collision.js';
import { worldClear } from './discoveries.js';
import { terrainZ, isTrial } from './elevation.js';
import { harbourGround } from './harbours.js';
import { camps } from './homelands.js';
import { respawnPoint, startingBloodAltar } from './map.js';
import { outposts as stations } from './pilots.js';
import { regionAt } from './regions.js';
import { onPeak, onIsle } from './relief.js';
import { nearPath } from './scarps.js';
import { coast, land, gate, dock } from './tide.js';
import { waypoints } from './waypoints.js';

export const outposts = [];
const pattern = {
  forest: 'timber',
  plains: 'timber',
  glade: 'timber',
  isle: 'tide',
  claw: 'tide',
  abyss: 'frost',
  pale: 'frost',
  cairn: 'frost',
  glass: 'cinder',
  cinder: 'cinder',
  ashfall: 'cinder',
};
const near = (x, y, list, r) => list.some((o) => Math.abs(x - o.x) < r && (x - o.x) ** 2 + (y - o.y) ** 2 < r * r);
const rim = [
  [-137, -78],
  [0, -119],
  [137, -78],
  [143, 78],
  [0, 103],
  [-143, 78],
  [-75, 0],
  [75, 0],
];
function clearYard(x, y, west) {
  if (near(x, y, outposts, west ? 1170 : 1450)) return false;
  if (west) {
    if (
      !coast(x, y, 240) ||
      near(x, y, land, 640) ||
      near(x, y, stations, 540) ||
      near(x, y, [land[0], dock], 1500) ||
      near(x, y, [gate], 850)
    )
      return false;
  } else {
    if (
      x < 225 ||
      x >= OVERWORLD_WIDTH - 225 ||
      y < 225 ||
      y > world.h - 225 ||
      // Outlying skerries are accessible only with wings. Every garrison needs a foot route.
      onIsle(x, y)?.skerry ||
      !worldClear(x, y, 480) ||
      !landClear(x, y, 180) ||
      inCity(x, y, 500) ||
      onPeak(x, y, 165) ||
      isTrial(x, y, 300) ||
      spanAt(x,y,260)||nearPath(x, y, 190) ||
      harbourGround(x, y, 285) ||
      near(x, y, [respawnPoint, startingBloodAltar], 810) ||
      near(x, y, camps, 720)
    )
      return false;
  }
  if (near(x, y, people, 410) || near(x, y, chests, 380) || collides(x, y, 116)) return false;
  let crowded = false;
  around(x, y, 175, (o) => {
    if (Math.abs(o.y - y) < 135) crowded = true;
  });
  if (crowded) return false;
  const z = terrainZ(x, y);
  return rim.every(([u, v]) => !collides(x + u, y + v, 25) && Math.abs(terrainZ(x + u, y + v) - z) < 14);
}
function seek(id, x, y, min, max, west = false) {
  const placement = createRng(deriveSeed(worldSeed, 'outpost-site-' + id));
  const angle = placement() * Math.PI * 2;
  for (let n = 0; n < 22; n++) {
    const a = angle + n * 2.39996,
      d = min + placement() * (max - min);
    const u = Math.round(x + d * Math.cos(a)),
      v = Math.round(y + d * Math.sin(a));
    if (!clearYard(u, v, west)) continue;
    const rng = createRng(deriveSeed(worldSeed, 'outpost-roster-' + id));
    const region = west ? 'vesperra' : regionAt(u, v).id;
    const fort = rng() < 0.58;
    const site = {
      id,
      x: u,
      y: v,
      region,
      west,
      fort,
      style: pattern[region] || (west ? 'tide' : 'gloom'),
      count: (fort ? 7 : 5) + Math.floor(2 * rng()),
      theta: rng() * 6.283,
    };
    site.tier = chestTier(site);
    outposts.push(site);
    // Separate from placement and from rolled loot. Backtracking never rerolls the cache.
    if (rng() < 0.25) {
      site.chest = {
        legacyId: 7000 + id,
        x: u,
        y: v,
        rarity: rollRarity(rng),
        opened: false,
        outpost: id,
        defenders: site.count,
        awake: !!JOIN_ROOM,
      };
      chests.push(site.chest);
    }
    return;
  }
}
export function setupOutposts() {
  // Concentrate encounters on the fringes of the road network while keeping safe arrivals.
  [respawnPoint, ...camps].forEach((p, i) => {
    seek(1 + i, p.x, p.y, 830, 1160);
    seek(21 + i, p.x, p.y, 920, 1400);
  });
  waypoints.forEach((w, i) => {
    if (w.x < OVERWORLD_WIDTH && w.y < world.h) seek(51 + i, w.x, w.y, 615, 1020);
  });
  let id = 220;
  for (const { points } of roads) {
    let travelled = 1200;
    for (let i = 1; i < points.length; i++) {
      const { x, y } = points[i];
      travelled += Math.hypot(x - points[i - 1].x, y - points[i - 1].y);
      if (travelled < 2170) continue;
      seek(id++, x, y, 335, 675);
      travelled = 0;
    }
  }
  // A sparse, jittered pass fills hinterlands beyond the roads and the five western provinces.
  id = 2000;
  for (let y = 1350; y < world.h; y += 2820)
    for (let x = 1350; x < OVERWORLD_WIDTH; x += 2820) seek(id++, x, y, 120, 1470);
  for (let i = 1; i < land.length; i++) {
    const p = land[i];
    for (let j = 0; j < 6; j++) seek(3000 + i * 10 + j, p.x, p.y, 760, 0.91 * Math.min(p.rx, p.ry), true);
  }
  setupPowderStores(outposts);
}
