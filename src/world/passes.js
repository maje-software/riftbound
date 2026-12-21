// Cut passes for roads, portals and campaign sites after seeded landmarks have settled.
import { provinces } from './provinces.js';
import { onSpine, passes } from './gloam.js';
import { arch, throne, ruins, depth } from './umbrage.js';
import { port } from './tide.js';
import { MATRIARCH_DEN, DUNGEON_GATE, MAW_GATE, OVERWORLD_WIDTH, world } from '../core/constants.js';
import { BOOK, freeSpot } from '../quests/journey.js';
import { people, personById } from '../quests/people.js';
import { frontierSites } from '../encounters/frontier.js';
import { voidEncounter } from '../encounters/null.js';
import { waypoints } from './waypoints.js';
import { discoveries, wildDecor } from './discoveries.js';
import { chests } from './chests.js';
import { mouths } from './caves.js';
import { ledges } from './ledges.js';
import { addWall, collides, forgetTrees } from './collision.js';
import { CITY, landClear, roads } from './city.js';
import { strongholds } from './strongholds.js';
import { BANNERS, HOLD_R } from './front.js';
import { bridges } from './rivers.js';
import { arena, respawnPoint, cows, traders, npcs, enemies, trees } from './map.js';
import { atSea, buildRelief, belfryGate, districts, onPeak, planFaces } from './relief.js';
import { warrenGate } from './warren.js';
import { enableBorders } from './regions.js';
import { startingBloodAltar, sealSite, mountainSolids } from './map.js';
import { hatch } from './works.js';
// Moves something that ended up in the sea toward the middle of the continent until it stands on dry land.
function ashore(o, r) {
  if (!atSea(o.x, o.y, r + 40)) return;
  const cx = OVERWORLD_WIDTH / 2,
    cy = 16600;
  for (let i = 0; i < 400 && (atSea(o.x, o.y, r + 40) || collides(o.x, o.y, r)); i++) {
    const d = Math.hypot(cx - o.x, cy - o.y) || 1;
    o.x += ((cx - o.x) / d) * 60;
    o.y += ((cy - o.y) / d) * 60;
  }
  if ('homeX' in o) Object.assign(o, { homeX: o.x, homeY: o.y, goalX: o.x, goalY: o.y });
}
// No tree may stand on a gate or hide it behind its crown: a tree is drawn up to 335 × its scale above its foot and about
// 150 × its scale to each side; the gate's picture and the place where one presses E are kept free.
function clearTreesOver(g, halfW = 150, above = 140, below = 90) {
  const gone = new Set();
  for (let i = trees.length - 1; i >= 0; i--) {
    const t = trees[i],
      s = t.scale ?? 0.6 + t.r / 38;
    const overlaps = Math.abs(t.x - g.x) < halfW + 150 * s && t.y - 335 * s < g.y + below && t.y + 20 > g.y - above;
    if (overlaps) gone.add(trees.splice(i, 1)[0]);
  }
  forgetTrees(gone);
}
export function setupPasses() {
  // The fixed pier must meet the ship on both sides of the crossing.
  Object.assign(hatch, freeSpot(hatch.x, hatch.y, 86));
  Object.assign(belfryGate, freeSpot(belfryGate.x, belfryGate.y, 80));
  Object.assign(warrenGate, freeSpot(warrenGate.x, warrenGate.y, 100));
  clearTreesOver(warrenGate);
  for(const s of strongholds)for(const g of s.gates)clearTreesOver(g,178,222,145);
  const giver = personById('nels');
  Object.assign(giver, freeSpot(respawnPoint.x + 218, respawnPoint.y + 53, 40));
  Object.assign(startingBloodAltar, freeSpot(startingBloodAltar.x, startingBloodAltar.y, 95));
  Object.assign(sealSite, freeSpot(sealSite.x, sealSite.y, 100));
  Object.assign(personById('tavi'), freeSpot(18620, 14820, 48));
  const keep = [
    { ...port, margin: 280 },
    { ...arch, margin: 780 },
    { ...throne, margin: 2600 },
    { x: 21040, y: 14820, margin: 540 },
    { x: 23660, y: 15040, margin: 390 },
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
  // Chests, lore stones and cows keep the mountains off, but not the sea: what the sea takes moves inland (ashore).
  keep.push(...[...chests, ...discoveries, ...cows].map((o) => ({ x: o.x, y: o.y, margin: o.margin, coast: false })));
  for (const q of BOOK) for (const s of q.steps) if (s.at) keep.push({ x: s.at[0], y: s.at[1], margin: (s.spread || 0) + 205 });
  // The cities, the banners of the war and every road stay on dry land, however deep a gulf reaches.
  keep.push(...provinces.map(({ x, y, r }) => ({ x, y, margin: r + 120 })));
  keep.push({ ...CITY, margin: CITY.r + 450 }, ...strongholds.map((s) => ({ x: s.x, y: s.y, margin: HOLD_R + 350 })));
  keep.push(...BANNERS.map((b) => ({ ...b, margin: 450 })));
  for (const road of roads)
    road.points.forEach((p, i) => i % 6 === 0 && keep.push({ x: p.x ?? p[0], y: p.y ?? p[1], margin: 260 }));
  buildRelief(
    keep.filter((o) => o.y < world.h && o.x <= OVERWORLD_WIDTH && Number.isFinite(o.x)),
    (x, y, r) => !onSpine(x, y, r + 325) && landClear(x, y, r + 70, true),
    addWall,
    mountainSolids,
  );
  enableBorders();
  planFaces(addWall);
  // The mountains came last: no tree may grow out of one (only its trunk was solid, so they were placed on the slopes).
  const onSlope = new Set();
  for (let i = trees.length - 1; i >= 0; i--)
    if (onPeak(trees[i].x, trees[i].y, 12) || onSpine(trees[i].x, trees[i].y, 50)) onSlope.add(trees.splice(i, 1)[0]);
  forgetTrees(onSlope);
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
  for (const o of districts) {
    const at = o.id === 'salt' ? belfryGate : o.camp ? { x: o.camp[0] - 155, y: o.camp[1] - 260 } : o;
    waypoints.push({ id: o.id, name: o.name, ...freeSpot(at.x + 155, at.y + 85, 36) });
  }
  // Chests, lore stones and cows don't hold the coast back: whatever the sea took walks inland to dry ground.
  for (const o of [...chests, ...discoveries, ...cows, ...waypoints]) {
    if (o.y > world.h) continue;
    const dx = o.x,
      dy = o.y;
    ashore(o, o.r || 30);
    if (onSpine(o.x, o.y, 58)) {
      // Existing cache IDs and their guards travel together, never onto a pass, a ledge or a sealed terrace.
      for (let i = 1; i <= 72; i++) {
        const radius = 160 + 17 * i,
          x = o.x + Math.cos(2.4 * i) * radius,
          y = o.y + Math.sin(2.4 * i) * radius;
        if (depth(x, y) < 1.13 || onSpine(x, y, 135) || !landClear(x, y, 36) || collides(x, y, 56)) continue;
        Object.assign(o, { x, y });
        break;
      }
    }
    if (depth(o.x, o.y) < 1.13 && !(o.legacyId >= 3000 && o.legacyId < 3012)) {
      for (let i = 0; i < 96; i++) {
        const at = waypoints.includes(o)
          ? freeSpot(27000 + (i % 8) * 125, 17680 + ((o.y + i * 211) % 1300), 52)
          : freeSpot(23220 - (i % 8) * 115, 24400 + ((o.y + i * 211) % 2400), 52);
        if (landClear(at.x, at.y, 32) && !onSpine(at.x, at.y, 95) && !collides(at.x, at.y, 28)) {
          Object.assign(o, at);
          break;
        }
      }
    }
    // Only the twelve flight caches belong inside the closed rims.
    if (!(o.legacyId >= 3000 && o.legacyId < 3012)) {
      const ledge = ledges.find((v) => Math.hypot(o.x - v.x, o.y - v.y) < v.r + 51);
      if (ledge) Object.assign(o, freeSpot(ledge.x + ledge.r + 125, ledge.y, 43));
    }
    if (dx === o.x && dy === o.y) continue;
    for (const e of enemies)
      if ((chests.includes(o) && e.guardId === o.legacyId) || (discoveries.includes(o) && e.cacheGuard === o.id)) {
        const pos = freeSpot(o.x + e.x - dx, o.y + e.y - dy, 26);
        Object.assign(e, pos, { homeX: pos.x, homeY: pos.y });
      }
  }
  const blocked = (o) => onSpine(o.x, o.y, 36) || atSea(o.x, o.y, 28) || onPeak(o.x, o.y, 35);
  for (const e of enemies)
    if (e.y < world.h && e.x < OVERWORLD_WIDTH && blocked(e)) {
      ashore(e, Math.max(30, e.r || 20));
      const at = freeSpot(e.x, e.y, Math.max(30, e.r || 20));
      if (!collides(at.x, at.y, 24)) Object.assign(e, at, { homeX: at.x, homeY: at.y });
      else {
        for (let i = 1; i <= 120; i++) {
          const x = e.x + i * 26 * Math.cos(i * 2.4),
            y = e.y + i * 26 * Math.sin(i * 2.4);
          if (x > OVERWORLD_WIDTH - 50 || collides(x, y, 42)) continue;
          Object.assign(e, { x, y, homeX: x, homeY: y });
          break;
        }
      }
    }
  for (const o of wildDecor) if (blocked(o) || Math.hypot(o.x - belfryGate.x, o.y - belfryGate.y) < 145) o.hidden = true;
}
