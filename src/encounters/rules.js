// Only one big fight at a time: encounterActive and the "busy" message.
import { toast } from '../core/events.js';
import { player, state } from '../core/state.js';
import { enemies } from '../world/map.js';
import { fights } from './fights.js';

// Is any fight going on, other than the ones named? encounterActive('blood') ignores Amathis.
export function encounterActive(...except) {
  return fights().some((f) => f.busy() && !except.includes(f.id));
}
// Is the current player held by a fight: a big one, or something close by that has turned on somebody?
export const engaged = () =>
  encounterActive() ||
  enemies.some(
    (e) => e.hp > 0 && !e.friend && e.ai?.state === 'combat' && Math.abs(e.x - player.x) < 520 && Math.abs(e.y - player.y) < 420,
  );
let lastBusyToast = -99;
export function fightBusyToast() {
  if (state.time - lastBusyToast < 4) return;
  lastBusyToast = state.time;
  toast('ANOTHER FIGHT IS IN PROGRESS · FINISH IT FIRST');
}
