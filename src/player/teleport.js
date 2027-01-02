// Sets the current player down somewhere else: through a gate, onto a ship, by a map jump.
import { clearControls } from '../core/input.js';
import { followPlayer } from '../core/camera.js';
import { uiChanged } from '../core/events.js';
import { curSlot, localSlot, player, projectiles, state, stormZones } from '../core/state.js';
import { setSupport } from '../world/elevation.js';
import { protect } from './damage.js';
import { backOnFeet } from './flight.js';
import { dismount } from './mounts.js';

// Whatever they were in the middle of ends: riding, flying, a jump, a dash, their shots and storms. Then two seconds of
// safety to look around. (tp: tells a network guest to accept the new place.)
export function teleportTo(x, y) {
  clearControls();
  if (player.cable) {
    delete player.cable;
    delete player.cableRise;
  }
  // Travel and respawn can bypass the normal panel close.
  if (curSlot.townKey != null) {
    curSlot.boxKey = curSlot.townKey = null;
    state.talentsPaused = false;
    uiChanged('frontClose');
  }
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
