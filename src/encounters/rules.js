// Only one big fight at a time: encounterActive and the "busy" message.
import { toast } from '../core/events.js';
import { state } from '../core/state.js';
import { blood } from './blood.js';
import { dungeon } from './dungeon.js';
import { frontierEncounter } from './frontier.js';
import { matriarchBusy } from './matriarch.js';
import { voidBusy } from './null.js';
import { ritual } from './ritual.js';
import { arena, boss } from '../world/map.js';

export function encounterActive() {
  return (
    dungeon.active ||
    boss.alive ||
    arena.state !== 'idle' ||
    voidBusy() ||
    matriarchBusy() ||
    ['summoning', 'fighting'].includes(blood.state) ||
    ['summoning', 'fighting'].includes(ritual.state) ||
    frontierEncounter.active
  );
}
let lastBusyToast = -99;
export function fightBusyToast() {
  if (state.time - lastBusyToast < 4) return;
  lastBusyToast = state.time;
  toast('ANOTHER FIGHT IS IN PROGRESS · FINISH IT FIRST');
}
