// Portable training targets for the offline lab. Attacks use the ordinary combat and collision code.
import { enemies } from '../world/map.js';
import { curSlot, player } from '../core/state.js';
import { setSupport } from '../world/elevation.js';
import { collides } from '../world/collision.js';
import { toast } from '../core/events.js';
import { canReach } from '../combat/altitude.js';

export function packTargets() {
  let removed = 0;
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (!enemies[i].practice) continue;
    enemies[i].hp = 0;
    if (curSlot.minionFocus === enemies[i]) curSlot.minionFocus = null;
    enemies.splice(i, 1);
    removed++;
  }
  return removed;
}
export function toggleTargets() {
  if (packTargets()) return toast('PRACTICE ENDED  ·  F6 SET TARGETS');
  let count = 0;
  // One in front, one behind, one outside Cleave. Pivot the arrangement around trees and uneven slopes.
  for (const [distance, heading] of [
    [84, 0],
    [112, Math.PI],
    [255, -0.32],
  ]) {
    for (let j = 0; j < 11; j++) {
      const angle = heading + (j % 2 ? -1 : 1) * Math.ceil(j / 2) * 0.23;
      const x = player.x + distance * Math.cos(angle),
        y = player.y + distance * Math.sin(angle);
      const o = setSupport(
        { x, y, r: 21, max: 1000, hp: 1000, hit: 0, kind: 'practice', practice: true, received: 0 },
        player.surfaceId,
      );
      if (collides(x, y, o.r, o.surfaceId) || !canReach(player, o, distance < 150 ? 'melee' : 'spell')) continue;
      enemies.push(o);
      count++;
      break;
    }
  }
  toast(count ? 'PRACTICE  ·  Y DAMAGE METER  ·  F6 CLEAR' : 'FIND SOME OPEN GROUND');
}
