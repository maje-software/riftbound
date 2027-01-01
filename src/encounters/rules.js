// Which big fights are going on and for whom: one at a time in the world, its entrance scene, who is held by it.
import { toast } from '../core/events.js';
import { curSlot, player, state } from '../core/state.js';
import { awake, threatens } from '../enemies/rest.js';
import { fights } from './fights.js';

// May another big fight start? Not while one is going on anywhere. encounterActive('blood') ignores Amathis.
export function encounterActive(...except) {
  return fights().some((f) => f.busy() && !except.includes(f.id));
}
// A boss makes its entrance: the world and everybody in it stand still.
export const sceneRunning = () => fights().some((f) => f.freezes?.());
// Is this player in a big fight? Somebody who stayed in Hearthmere is not, while the others clear a dungeon.
export const inFight = (slot = curSlot) => fights().some((f) => f.busy() && (f.joins?.(slot) ?? true));
// Has it come to blows for this player? (Not while the boss is still being looked for. For the music.)
export const inBattle = (slot = curSlot) => fights().some((f) => (f.loud ?? f.busy)() && (f.joins?.(slot) ?? true));
// Has something within this distance turned on somebody?
const hunted = (rx, ry, personal = false) =>
  awake().some(
    (e) =>
      e.hp > 0 &&
      !e.friend &&
      e.ai?.state === 'combat' &&
      Math.abs(e.x - player.x) < rx &&
      Math.abs(e.y - player.y) < ry &&
      (!personal || threatens(e, curSlot)),
  );
// Respecs only lock for fights that involve this hero. Music and doorways also consider other nearby fights.
export const personallyEngaged = () => inFight() || hunted(520, 420, true);
export const engaged = (rx = 520, ry = 420) => inFight() || hunted(rx, ry);
// Has it come to blows for the current player with one of those they fight in the same room? (For player/doorways.js.)
export const pressed = () => inBattle() && hunted(1000, 1000);
let lastBusyToast = -99;
export function fightBusyToast() {
  if (state.time - lastBusyToast < 4) return;
  lastBusyToast = state.time;
  toast('ANOTHER FIGHT IS IN PROGRESS · FINISH IT FIRST');
}
