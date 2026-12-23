// Sets the current player down somewhere else: through a gate, onto a ship, by a map jump.
import { clearControls } from '../core/actions.js';
import { followPlayer } from '../core/camera.js';
import { curSlot, localSlot, player, projectiles, stormZones } from '../core/state.js';
import { setSupport } from '../world/elevation.js';
import { protect } from './damage.js';
import { backOnFeet } from './flight.js';
import { dismount } from './mounts.js';

// Whatever they were in the middle of ends: riding, flying, a jump, a dash, their shots and storms. Then two seconds of
// safety to look around. (tp: tells a network guest to accept the new place.)
export function teleportTo(x, y) {
  clearControls();
  for (const list of [projectiles, stormZones])
    for (let i = list.length - 1; i >= 0; i--) if (list[i].pid === curSlot.id) list.splice(i, 1);
  dismount();
  backOnFeet();
  player.dash = 0;
  player.x = x;
  player.y = y;
  setSupport(player);
  player.tp = (player.tp || 0) + 1;
  protect(2);
  if (curSlot === localSlot) followPlayer();
}
