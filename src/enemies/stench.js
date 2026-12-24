// Sami's moving cloud is a contact attack. The host tracks exposure separately for every nearby hero.
import { closeEnough } from '../combat/altitude.js';
import { burst, emit } from '../core/events.js';
import { asPlayer, player, slots, state } from '../core/state.js';
import { hurtPlayer } from '../player/damage.js';
import { leaps } from '../world/air.js';

export const STENCH_RADIUS = 76;
export const reeks = (e) => e.hp > 0 && !e.friend && e.ai?.state === 'combat';
const exposure = new WeakMap();

export function tickStench(e, dt) {
  if (!reeks(e)) {
    exposure.delete(e);
    return;
  }
  let timers = exposure.get(e);
  if (!timers) exposure.set(e, (timers = new WeakMap()));
  let hiss = false;
  for (const slot of slots) {
    const a = slot.avatar;
    if (slot.sim.dead || a.alt > 0 || leaps(a) || !closeEnough(e, a, STENCH_RADIUS, 'area')) {
      timers.delete(a);
      continue;
    }
    const first = !timers.has(a);
    const left = (timers.get(a) ?? 0.5) - dt;
    timers.set(a, left <= 1e-9 ? left + 1 : left);
    if (first) hiss = true;
    if (left > 1e-9 || a.inv > 0 || a.godMode || a.fallT) continue;
    asPlayer(slot, () => {
      burst(player.x, player.y, '#bded52', 6);
      hurtPlayer(6, 0, 1, 'Sami’s Stench', false, 'atLeast');
    });
  }
  if (hiss && !(e.ai.nextHiss > state.time)) {
    e.ai.nextHiss = state.time + 3;
    emit({
      type: 'sfx',
      name: 'cursePulse',
      x: e.x,
      y: e.y,
      to: slots.filter((s) => Math.hypot(s.avatar.x - e.x, s.avatar.y - e.y) < 650).map((s) => s.id),
    });
  }
}
