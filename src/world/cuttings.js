// Clear cliffs, approach trails and the harbours after generating the original seeded world.
import { onPeak } from './relief.js';
import { onSpine } from './gloam.js';
import { setupSpans, reservedCrossing } from './spans.js';

import { nearChasm } from './chasms.js';
import { atSea } from './relief.js';
import { inTrialBounds, setSupport } from './elevation.js';
import { harbourGround } from './harbours.js';
import { wildDecor } from './discoveries.js';
import { trees, cows, enemies } from './map.js';
import { chests } from './chests.js';
import { people } from '../quests/people.js';
import { waypoints } from './waypoints.js';
import { collides, clearFooting, forgetTrees, openScarps } from './collision.js';
import { rockFace, nearPath } from './scarps.js';
import { clearSites } from './breakables.js';

// Keep the seeded creature and its quest identity. Settle livestock far enough inland that
// a complete idle wander fits in the new pasture. Avoid shipping NPCs, objectives and cliff faces.
function settlePasture(a, pad, used) {
  if (a.x > 4000 || !harbourGround(a.x, a.y, pad)) return;
  const r = a.r || 18;
  for (let i = 1; i < 2400; i++) {
    const dist = 40 * Math.sqrt(i),
      x = a.x + Math.cos(i * 2.39996) * dist,
      y = a.y + Math.sin(i * 2.39996) * dist;
    if (x < 575 || harbourGround(x, y, pad) || collides(x, y, r + 12) || nearPath(x, y, 48)) continue;
    if (used.some((b) => Math.hypot(x - b.x, y - b.y) < 80) || people.some((b) => Math.hypot(x - b.x, y - b.y) < 145)) continue;
    a.x = x;
    a.y = y;
    if ('homeX' in a) Object.assign(a, { homeX: x, homeY: y, goalX: x, goalY: y });
    if ('hx' in a) Object.assign(a, { hx: x, hy: y });
    if ('z' in a) setSupport(a);
    used.push(a);
    return;
  }
}
export function setupCuttings() {
  openScarps();

  const gone = new Set();
  for (let i = trees.length - 1; i >= 0; i--) {
    const t = trees[i];
    if (
      reservedCrossing(t.x, t.y, 65) ||
      atSea(t.x, t.y, 42) ||
      inTrialBounds(t.x, t.y, 90) ||
      nearChasm(t.x, t.y, 108) ||
      harbourGround(t.x, t.y, 38) ||
      rockFace(t.x, t.y, t.r * 0.6 + 108) ||
      nearPath(t.x, t.y, 32)
    )
      gone.add(trees.splice(i, 1)[0]);
  }
  forgetTrees(gone);
  // The decor index holds references created before this pass. Mark those references
  // hidden, preserving the stable indices consumed by the southern scenery pass.
  for (const o of wildDecor)
    if (
      reservedCrossing(o.x, o.y, 35) ||
      nearChasm(o.x, o.y, 110) ||
      harbourGround(o.x, o.y, 90) ||
      onPeak(o.x, o.y, 85) ||
      onSpine(o.x, o.y, 86)
    )
      o.hidden = true;
  clearSites(
    (o) =>
      reservedCrossing(o.x, o.y, 70) ||
      gone.has(o.tree) ||
      nearChasm(o.x, o.y, 45) ||
      harbourGround(o.x, o.y) ||
      rockFace(o.x, o.y, o.r),
  );
  setupSpans((x, y, r) => !collides(x, y, r) && !onPeak(x, y, 120) && !onSpine(x, y, 120));
  const used = [];
  for (const cow of cows) settlePasture(cow, (cow.roamRadius || 120) + 72, used);
  for (const e of enemies) if (!e.quest && !e.dungeonBoss) settlePasture(e, 165, used);
  for (const list of [enemies, cows, chests, people, waypoints]) for (const a of list) clearFooting(a);
}
