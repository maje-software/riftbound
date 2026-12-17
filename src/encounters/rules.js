// Only one big fight at a time: encounterActive and the "busy" message.
import { toast } from '../core/events.js';
import { state } from '../core/state.js';
import { fights } from './fights.js';

// Is any fight going on, other than the ones named? encounterActive('warden') ignores the Rift Warden.
export function encounterActive(...except) {
  return fights().some((f) => f.busy() && !except.includes(f.id));
}
let lastBusyToast = -99;
export function fightBusyToast() {
  if (state.time - lastBusyToast < 4) return;
  lastBusyToast = state.time;
  toast('ANOTHER FIGHT IS IN PROGRESS · FINISH IT FIRST');
}
