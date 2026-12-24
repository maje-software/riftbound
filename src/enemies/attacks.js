// Host-owned basic strikes. Only the locked facing, timing and reach belong to the visible warning.
import { canReach } from '../combat/altitude.js';
import { emit } from '../core/events.js';
import { nearestAlive } from '../core/party.js';
import { curSlot, player, slotById, state } from '../core/state.js';

export const HALF_SWING = 1.12;
export const FOLLOW_THROUGH = 0.24;
const heavy = (e) => e.sami || e.kind === 'brute' || e.kind === 'rareBrute' || e.kind === 'boneguard';
const sound = (e, name) => emit({ type: 'sfx', name, x: e.x, y: e.y, kind: e.kind });

// A second player stepping closer during the warning cannot steal the hit or turn its arc.
export function quarry(e) {
  const locked = e.ai?.swingPid != null && slotById(e.ai.swingPid);
  return locked && !locked.sim.dead ? locked : nearestAlive(e);
}
export function cancelBlow(e) {
  if (!e.blow) return;
  e.blow = null;
  e.ai.swingPid = null;
}
export function beginBlow(e, d) {
  if (e.ai.nextBlow > state.time || (e.order && e.duty !== 'guard')) return false;
  const slow = heavy(e),
    reach = e.r + player.r + (e.range ? 15 : slow ? 30 : 23),
    wind = e.range ? 0.26 : slow ? 0.5 : 0.34;
  if (d > reach - 5 || !canReach(e, player, 'melee')) return false;
  e.blow = { face: Math.atan2(player.y - e.y, player.x - e.x), at: state.time + wind, wind, reach };
  e.ai.swingPid = curSlot.id;
  e.ai.nextBlow = state.time + (e.range ? 1.55 : slow ? 1.7 : 1.18);
  sound(e, 'enemyAttack');
  return true;
}
// Hold position through the windup. Spend the attack even if the target dodges or is invulnerable.
export function swinging(e, d, damage, hurtPlayer) {
  const b = e.blow;
  if (!b) return false;
  const age = state.time - b.at;
  if (age > FOLLOW_THROUGH || (e.ai.swingPid != null && e.ai.swingPid !== curSlot.id)) {
    cancelBlow(e);
    return false;
  }
  if (age < 0) return true;
  if (e.ai.swingPid == null) return age < 0.12;
  e.ai.swingPid = null;
  const dx = player.x - e.x,
    dy = player.y - e.y;
  if (
    d <= b.reach &&
    player.inv <= 0 &&
    dx * Math.cos(b.face) + dy * Math.sin(b.face) >= Math.hypot(dx, dy) * Math.cos(HALF_SWING) &&
    canReach(e, player, 'melee')
  ) {
    const name = e.name || e.kind.replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase();
    if (e.range) hurtPlayer(Math.round(damage * 0.76), 0.35, 4, 'Pommel strike', false);
    else hurtPlayer(damage, 0.65, 8, name, false);
    sound(e, 'enemyHit');
  }
  return true;
}
