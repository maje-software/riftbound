// Side chamber actions are owned by the host. Their bits travel in the same shared state as bridge progress.
import { discoverPassage } from './firstJourney.js';
import { activated, openTo, wings } from '../world/annexes.js';
import { gameSfx, burst, toast } from '../core/events.js';
import { player } from '../core/state.js';
import { receiveHealing } from '../player/healing.js';

export const BELL_WEAKENS = 8; // percent less damage from the peals for each choir that rings
export const VALVE_WIDENS = 22; // how much each valve adds to the blue circle on the molten floor

const verbs = {
  free: 'RELEASE THE SILKMOTH · WIDER GEAR GAPS',
  ring: 'SOUND THE CHOIR · WEAKEN THE PEALS',
  vent: 'BLEED THE PIPE · LARGER SAFE ZONE',
  rest: 'REST · PARTY HEAL 30%',
};
function nearby(key, run) {
  if (run.mode === 'idle') return;
  return wings[key].find(
    (b) => b.use !== 'switch' && b.i <= openTo(key, run) && !activated(b, run) && Math.hypot(b.x - player.x, b.y - player.y) < 98,
  );
}
export function sideHint(key, run) {
  const b = nearby(key, run);
  return b ? 'E · ' + verbs[b.use] : '';
}
export function strength(key, run) {
  let n = 0;
  for (const b of wings[key]) if (b.use !== 'rest' && b.use !== 'switch' && activated(b, run)) n++;
  return n;
}
export function sideAction(key, run, each) {
  const b = nearby(key, run);
  if (!b) return false;
  run.recovered |= 1 << b.k;
  const n = strength(key, run);
  const message = {
    rest: 'PARTY RESTORED · 30% HEALTH',
    ring: 'CHOIR ' + n + '/3 · PEAL DAMAGE −' + n * BELL_WEAKENS + '%',
    free: 'MOTH ' + n + '/3 · GEAR GAPS WIDEN',
    vent: 'PRESSURE ' + n + '/2 · BLUE CIRCLE +' + n * VALVE_WIDENS,
  };
  burst(b.x, b.y, '#9cffed', 29);
  each(() => {
    discoverPassage(key, b);
    if (b.use === 'rest') receiveHealing(Math.ceil(player.max * 0.3));
    gameSfx('heal');
    toast(message[b.use]);
  });
  return true;
}
