// Survey after the last seeded outpost, before a saved world is applied. No draws from any generation stream.
import { setVortex, vortex, vortexSite } from './vortex.js';
import { eachTile } from './earthworks.js';
import { people } from '../quests/people.js';
import { chests } from './chests.js';
import { mouths } from './caves.js';
import { enemies, npcs, traders, wildGround } from './map.js';
import { atSea, onPeak } from './relief.js';
import { inWater } from './rivers.js';
import { regionAt } from './regions.js';
import { outposts } from './outposts.js';
import { provinceAt } from './provinces.js';
import { worldClear } from './discoveries.js';
import { onSpine } from './gloam.js';
import { collides } from './collision.js';
import { terrainZ } from './elevation.js';

function site(x, y, occupied) {
  // Keep an apron on all sides. Never take a route, quest site or place a monster calls home.
  if (occupied.some((a) => Math.abs(x - a.x) < 940 && (x - a.x) ** 2 + (y - a.y) ** 2 < 940 ** 2)) return false;
  if (regionAt(x, y).id !== 'shadow' || !worldClear(x, y, 885) || !wildGround(x, y, 785)) return false;
  if (onSpine(x, y, 880) || provinceAt(x, y, 820) || inWater(x, y, 800) || atSea(x, y, 800)) return false;
  if (collides(x, y + vortex.ry + 76, 36)) return false;
  const z = terrainZ(x, y);
  for (let i = 0; i < 16; i++) {
    const u = x + 675 * Math.cos((i * Math.PI) / 8),
      v = y + 473 * Math.sin((i * Math.PI) / 8);
    if (inWater(u, v, 145) || onPeak(u, v, 120) || Math.abs(terrainZ(u, v) - z) > 60) return false;
  }
  return true;
}

function built(x, y) {
  let found = false;
  eachTile(x - 620, y - 430, 1240, 940, (c) => {
    if ((c.prop || c.base || c.level || c.roof) && vortexSite(c.x, c.y, x, y)) found = true;
  });
  return found;
}

// Revisit a restored world only when a legacy structure would be swallowed, or
// to retain a previously chosen alternate after the old structure was dismantled.
export function setupVortex(saved) {
  const current = !saved || (saved.x === vortex.x && saved.y === vortex.y);
  if (vortex.ready && current && !built(vortex.x, vortex.y)) return;
  const occupied = [...chests, ...mouths, ...people, ...outposts, ...enemies, ...npcs, ...traders].filter(
    (a) => a.x > 22500 && a.x < 37000 && a.y > 8000 && a.y < 34000,
  );
  const trySite = (x, y) => {
    if (x < 25200 || x > 34600 || y > 31800 || (Math.abs(x - 28800) < 870 && y > 22500)) return false;
    if (built(x, y) || !site(x, y, occupied)) return false;
    setVortex(x, y);
    return true;
  };
  // Saved coordinates must be on the original survey grid and pass all the same checks.
  const onGrid = (v, origin) => Number.isSafeInteger(v) && (v - origin) % 245 === 0 && Math.abs(v - origin) < 64 * 245;
  if (onGrid(saved?.x, 29980) && onGrid(saved.y, 25580) && trySite(saved.x, saved.y)) return;
  // Sweep outwards from the empty ground east of the road to the Throne. Avoid the Nightgate approach.
  for (let ring = 0; ring < 64; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (const side of [-1, 1]) {
        for (const [dx, dy] of [
          [i, side * ring],
          [side * ring, i],
        ]) {
          if (trySite(29980 + dx * 245, 25580 + dy * 245)) return;
        }
      }
    }
  }
  // A completely built-over region must not destroy an existing settlement.
  setVortex(0, 0);
}
