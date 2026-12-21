// A solid floor for monsters and loot, a fall for heroes. Use the actual room and passage outlines on both peers.
import { OVERWORLD_WIDTH as W, pocketAt } from '../core/constants.js';
import { court, audience, hallAt } from './bloodCourt.js';
import { aerie, dens } from './aerie.js';
import { belfry } from './belfry.js';
import { warren } from './warren.js';
import { works } from './works.js';
import { closed, rooms, openTo } from './annexes.js';
import { sea, crownBounds, tideWall } from './tide.js';
import { mawState, raidWall, MAW_ARENA, MAW_CHAPELS, MAW_CHOIR } from './sanctuary.js';
import { archive, archiveHall, archiveWall } from './archive.js';

const distance = (x, y, d) => Math.hypot(x - d.x, y - d.y);
export function openLip(x, y, margin = 0) {
  if (x <= W) return false;
  const id = pocketAt(x, y);
  if (id === 'archive' && (archive.mode === 'fight' || archive.mode === 'turn')) {
    // The barred causeway and the four pillars remain solid. Flanking galleries hang over water.
    const dx = x - archiveHall.x,
      dy = y - archiveHall.y;
    return (
      dy < 733 - margin &&
      Math.abs(dx) < 1260 &&
      dy > -948 &&
      !archiveHall.pillars.some(([u, v]) => Math.hypot(dx - u, dy - v) < 63 + margin) &&
      archiveWall(x, y, margin)
    );
  }
  if (id === 'rift') return sea.mode === 'battle' && crownBounds(x, y) && tideWall(x, y, margin);
  let d, run;
  if (id === 'hemon' && audience() && !hallAt({ x, y })) d = court;
  if (id === 'aerie' && ['hunt', 'hydra'].includes(aerie.mode)) d = dens[aerie.den];
  if (id === 'maw') {
    d =
      mawState.vigil >= 0
        ? MAW_CHAPELS[mawState.vigil]
        : mawState.mode === 'choir'
          ? MAW_CHOIR
          : mawState.mode === 'fight'
            ? MAW_ARENA
            : null;
    if (!raidWall(x, y, margin)) return false;
  }
  if (id === 'warren') run = warren;
  if (id === 'belfry') run = belfry;
  if (id === 'mine') run = works;
  if (run?.mode === 'battle') {
    const i = openTo(id, run);
    if (!closed(id, i, x, y, margin)) return false;
    d = rooms[id][i];
  }
  if (!d) return false;
  const over = distance(x, y, d) - d.r;
  // Protect the arrival stair until latecomers have stepped onto the Kiln.
  if (id === 'aerie' && !aerie.below && y > d.y && Math.abs(x - d.x) < 75 && over > 0) return false;
  return over >= -margin - 0.01 && over < 174;
}
