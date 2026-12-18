// Cut passes for roads, portals and campaign sites after seeded landmarks have settled.
import { MATRIARCH_DEN, DUNGEON_GATE, MAW_GATE, OVERWORLD_WIDTH } from '../core/constants.js';
import { BOOK, freeSpot } from '../quests/journey.js';
import { people, personById } from '../quests/people.js';
import { frontierSites } from '../encounters/frontier.js';
import { voidEncounter } from '../encounters/null.js';
import { waypoints } from './waypoints.js';
import { discoveries, wildDecor } from './discoveries.js';
import { chests } from './chests.js';
import { mouths } from './caves.js';
import { ledges } from './ledges.js';
import { addWall, collides } from './collision.js';
import { landClear } from './city.js';
import { bridges } from './rivers.js';
import { arena, respawnPoint, cows, traders, npcs, enemies } from './map.js';
import { atSea, peaks, buildRelief, belfryGate, districts } from './relief.js';
import { enableBorders } from './regions.js';
export function setupPasses() {
  Object.assign(belfryGate, freeSpot(belfryGate.x, belfryGate.y, 80));
  const giver = personById('nels');
  Object.assign(giver, freeSpot(respawnPoint.x + 218, respawnPoint.y + 53, 40));
  const keep = [
    ...waypoints,
    ...discoveries,
    ...chests,
    ...mouths,
    ...ledges,
    ...people,
    ...bridges,
    ...npcs,
    ...cows,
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
  for (const q of BOOK) for (const s of q.steps) if (s.at) keep.push({ x: s.at[0], y: s.at[1], margin: (s.spread || 0) + 205 });
  buildRelief(
    keep.filter((o) => o.y < 17000 && o.x <= OVERWORLD_WIDTH && Number.isFinite(o.x)),
    (x, y, r) => landClear(x, y, r + 70, true),
    addWall,
  );
  enableBorders();
  for (const o of districts) {
    const at = o.id === 'salt' ? belfryGate : o;
    waypoints.push({ id: o.id, name: o.name, ...freeSpot(at.x + 155, at.y + 85, 36) });
  }
  const blocked = (o) =>
    atSea(o.x, o.y, 28) || peaks.some((p) => Math.abs(o.x - p.x) < p.r + 35 && Math.hypot(o.x - p.x, o.y - p.y) < p.r + 35);
  for (const e of enemies)
    if (e.y < 17000 && e.x < OVERWORLD_WIDTH && blocked(e)) {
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
