// Cut passes for roads, portals and campaign sites after seeded landmarks have settled.
import { provinces } from './provinces.js';
import { onSpine, passes } from './gloam.js';
import { arch, throne, ruins, depth } from './umbrage.js';
import { port } from './tide.js';
import { MATRIARCH_DEN, DUNGEON_GATE, MAW_GATE, OVERWORLD_WIDTH, world } from '../core/constants.js';
import { BOOK } from '../quests/journey.js';
import { people, personById } from '../quests/people.js';
import { frontierSites } from '../encounters/frontier.js';
import { voidEncounter } from '../encounters/null.js';
import { waypoints } from './waypoints.js';
import { discoveries, wildDecor } from './discoveries.js';
import { chests } from './chests.js';
import { mouths } from './caves.js';
import { isLedgeChest, ledges } from './ledges.js';
import { addWall, collides, forgetTrees, freeSpot } from './collision.js';
import { CITY, landClear, roads } from './city.js';
import { strongholds } from './strongholds.js';
import { BANNERS, HOLD_R } from './front.js';
import { bridges } from './rivers.js';
import {
  arena,
  respawnPoint,
  cows,
  traders,
  npcs,
  enemies,
  fellTrees,
  startingBloodAltar,
  sealSite,
  mountainSolids,
} from './map.js';
import { atSea, buildRelief, belfryGate, districts, onPeak, planFaces, reach, rockAt } from './relief.js';
import { warrenGate } from './warren.js';
import { enableBorders } from './regions.js';
import { hatch } from './works.js';
import { clearSites } from './breakables.js';
import { atGate } from './expeditions.js';
import { wayhouses } from './wayhouses.js';
// The nearest dry place toward the middle of the continent, for something in the sea or too close to it.
function ashore({ x, y }, r) {
  const cx = OVERWORLD_WIDTH / 2,
    cy = 16600;
  if (atSea(x, y, r + 40))
    for (let i = 0; i < 400 && (atSea(x, y, r + 40) || collides(x, y, r)); i++) {
      const d = Math.hypot(cx - x, cy - y) || 1;
      x += ((cx - x) / d) * 60;
      y += ((cy - y) / d) * 60;
    }
  return { x, y };
}
// The first of n places that fits, if any.
function firstOf(n, place, fits) {
  for (let i = 0; i < n; i++) {
    const at = place(i);
    if (fits(at)) return at;
  }
}
const spiral = ({ x, y }, i, radius) => ({ x: x + Math.cos(2.4 * i) * radius, y: y + Math.sin(2.4 * i) * radius });
// Sets something down elsewhere: its home moves with it, and so do the creatures that guard it.
function relocate(o, { x, y }, guards) {
  const from = { x: o.x, y: o.y };
  Object.assign(o, { x, y });
  if ('homeX' in o) Object.assign(o, { homeX: x, homeY: y });
  if ('goalX' in o) Object.assign(o, { goalX: x, goalY: y });
  if (guards) for (const e of enemies) if (guards(e)) relocate(e, freeSpot(x + e.x - from.x, y + e.y - from.y, 26));
}
// No tree may stand on a gate or hide it behind its crown: a tree is drawn up to 335 × its scale above its foot and about
// 150 × its scale to each side; the gate's picture and the place where one presses E are kept free.
function clearTreesOver(g, halfW = 150, above = 140, below = 90) {
  const overlaps = (t) => {
    const s = t.scale;
    return Math.abs(t.x - g.x) < halfW + 150 * s && t.y - 335 * s < g.y + below && t.y + 20 > g.y - above;
  };
  forgetTrees(fellTrees(overlaps));
}
// Gates, altars and people whose place was picked before the land around them was built.
function settleSites() {
  const settle = (o, r) => Object.assign(o, freeSpot(o.x, o.y, r));
  settle(hatch, 86);
  settle(belfryGate, 80);
  settle(warrenGate, 100);
  clearTreesOver(warrenGate);
  for (const s of strongholds) for (const g of s.gates) clearTreesOver(g, 178, 222, 145);
  settle(startingBloodAltar, 95);
  settle(sealSite, 100);
  settle(personById('nels'), 40);
  settle(personById('tavi'), 48);
}
// Everything the mountains and the sea have to leave alone, each with the room around it.
function reserved() {
  const steps = BOOK.flatMap((q) => q.steps),
    [ox, oy] = steps.find((s) => s.foe === 'lenskeeper').at; // Orris' observatory
  const keep = [
    { ...port, margin: 280 },
    { ...arch, margin: 780 },
    { ...throne, margin: 2600 },
    { x: reach.x, y: reach.y, margin: 540 },
    { x: ox, y: oy, margin: 390 },
    { ...startingBloodAltar, margin: 700 },
    { ...sealSite, margin: 750 },
    { ...warrenGate, margin: 250 },
    ...waypoints,
    { ...hatch, margin: 230 },
    ...mouths,
    ...ledges,
    ...people,
    ...bridges,
    ...npcs,
    ...traders,
    { ...arena, margin: 850 },
    { ...MATRIARCH_DEN, margin: 1030 },
    { ...DUNGEON_GATE, margin: 660 },
    { ...MAW_GATE, margin: 620 },
    { ...belfryGate, margin: 290 },
    { ...respawnPoint, margin: 950 },
    { ...voidEncounter, margin: 900 },
    ...frontierSites.map((o) => ({ ...o, margin: 720 })),
  ];
  // Chests, lore stones and cows keep the mountains off, but not the sea: what the sea takes moves inland (rescue).
  keep.push(...[...chests, ...discoveries, ...cows].map((o) => ({ x: o.x, y: o.y, margin: o.margin, coast: false })));
  for (const s of steps) if (s.at) keep.push({ x: s.at[0], y: s.at[1], margin: (s.spread || 0) + 205 });
  // The cities, the banners of the war and every road stay on dry land, however deep a gulf reaches.
  keep.push(...provinces.map(({ x, y, r }) => ({ x, y, margin: r + 120 })));
  keep.push({ ...CITY, margin: CITY.r + 450 }, ...strongholds.map((s) => ({ x: s.x, y: s.y, margin: HOLD_R + 350 })));
  keep.push(...BANNERS.map((b) => ({ ...b, margin: 450 })));
  for (const road of roads)
    road.points.forEach((p, i) => i % 6 === 0 && keep.push({ x: p.x ?? p[0], y: p.y ?? p[1], margin: 260 }));
  return keep.filter((o) => o.y < world.h && o.x <= OVERWORLD_WIDTH && Number.isFinite(o.x));
}
// The mountains came last: no tree may grow out of one (only its trunk was solid, so they were placed on the slopes), and none may
// hide a gate, a pass or a ruin.
function clearViews() {
  forgetTrees(fellTrees((t) => onPeak(t.x, t.y, 12) || onSpine(t.x, t.y, 50)));
  clearTreesOver(arch, 220, 545, 920);
  // Keep both lantern posts and their pennants visible, even in a dense Moonglass grove.
  for (const q of passes) {
    clearTreesOver(q, 175, 205, 184);
    for (const o of wildDecor) if (Math.abs(o.x - q.x) < 267 && o.y > q.y - 230 && o.y < q.y + 404) o.hidden = true;
  }
  for (const h of [throne, ...ruins]) {
    Object.assign(h, freeSpot(h.x, h.y, 65));
    clearTreesOver(h, 200, 220, 200);
  }
}
function raiseDistrictStones() {
  for (const o of districts) {
    const at = o.id === 'salt' ? belfryGate : o.camp ? { x: o.camp[0] - 155, y: o.camp[1] - 260 } : o;
    waypoints.push({ id: o.id, name: o.name, ...freeSpot(at.x + 155, at.y + 85, 36) });
  }
}
// Outside the sealed basin: waystones go north of the Nightgate, all else to its west.
const northOfBasin = (y, i) => freeSpot(27000 + (i % 8) * 125, 17680 + ((y + i * 211) % 1300), 52),
  westOfBasin = (y, i) => freeSpot(23220 - (i % 8) * 115, 24400 + ((y + i * 211) % 2400), 52);
// Chests, lore stones, cows and waystones don't hold the coast back, and nobody could reach them on a ridge, in the sealed basin or
// inside a ledge's rim: each moves to dry, open ground, with its guards.
function rescue(o, outside, guards) {
  if (o.y > world.h) return;
  let at = ashore(o, o.r || 30);
  if (onSpine(at.x, at.y, 58))
    at =
      firstOf(
        72,
        (i) => spiral(at, i + 1, 177 + 17 * i),
        ({ x, y }) => depth(x, y) >= 1.13 && !onSpine(x, y, 135) && landClear(x, y, 36) && !collides(x, y, 56),
      ) ?? at;
  // Only the flight caches belong inside the closed rims.
  if (!isLedgeChest(o)) {
    if (depth(at.x, at.y) < 1.13)
      at =
        firstOf(
          96,
          (i) => outside(at.y, i),
          ({ x, y }) => landClear(x, y, 32) && !onSpine(x, y, 95) && !collides(x, y, 28),
        ) ?? at;
    const ledge = ledges.find((v) => Math.hypot(at.x - v.x, at.y - v.y) < v.r + 51);
    if (ledge) at = freeSpot(ledge.x + ledge.r + 125, ledge.y, 43);
  }
  if (at.x !== o.x || at.y !== o.y) relocate(o, at, guards);
}
const swallowed = (o) => onSpine(o.x, o.y, 36) || atSea(o.x, o.y, 28) || onPeak(o.x, o.y, 35);
function rescueCreature(e) {
  const r = Math.max(30, e.r || 20),
    land = ashore(e, r),
    near = freeSpot(land.x, land.y, r);
  // A padded foot probe can cross the silhouette and sample the far edge.
  // Check the actor's actual radius and the sight ray origin too, or a bow
  // can start inside rock even when the larger placement probe passed.
  const clear = (x, y, pad) => !collides(x, y, pad) && !collides(x, y, e.r || 20) && !rockAt(x, y);
  const farther = () =>
    firstOf(
      120,
      (i) => spiral(land, i + 1, (i + 1) * 26),
      ({ x, y }) => x <= OVERWORLD_WIDTH - 50 && clear(x, y, 42),
    );
  relocate(e, clear(near.x, near.y, 24) ? near : (farther() ?? land));
}
// No tree stands on a gate. Runs once at startup, called by main.js as the last step of the world: by then each tree has the number
// that saved games know it by, and everything else has the place that the trees left it.
export function clearGateways() {
  const rings = [
    [hatch, 146],
    [belfryGate, 98],
    [warrenGate, 140],
    [wayhouses.briar.gate, 118],
  ];
  const gone = fellTrees((t) => atGate(t.x, t.y) || rings.some(([o, r]) => Math.hypot(t.x - o.x, t.y - o.y) < r));
  forgetTrees(gone);
  clearSites((o) => gone.has(o.tree));
}
// Runs once at startup, called by main.js. Every step builds on the ones before it, so their order is fixed.
export function setupPasses() {
  settleSites();
  buildRelief(reserved(), (x, y, r) => !onSpine(x, y, r + 325) && landClear(x, y, r + 70, true), addWall, mountainSolids);
  enableBorders();
  planFaces(addWall);
  clearViews();
  raiseDistrictStones();
  for (const c of chests) rescue(c, westOfBasin, (e) => e.guardId === c.legacyId);
  for (const o of discoveries) rescue(o, westOfBasin, (e) => e.cacheGuard === o.id);
  for (const cow of cows) rescue(cow, westOfBasin);
  for (const stone of waypoints) rescue(stone, northOfBasin);
  for (const e of enemies) if (e.y < world.h && e.x < OVERWORLD_WIDTH && swallowed(e)) rescueCreature(e);
  for (const o of wildDecor) if (swallowed(o) || Math.hypot(o.x - belfryGate.x, o.y - belfryGate.y) < 145) o.hidden = true;
}
