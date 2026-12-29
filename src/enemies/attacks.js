// Host-owned basic strikes. Only the locked facing, timing and reach belong to the visible warning.
import { canReach } from '../combat/altitude.js';
import { engageEnemy } from '../player/assists.js';
import { emit } from '../core/events.js';
import { nearestAlive } from '../core/party.js';
import { curSlot, player, slotById, state } from '../core/state.js';

export const HALF_SWING = 1.12;
export const FOLLOW_THROUGH = 0.24;
// A signature uses the same owner lock as a basic attack. Keep parameters shared with the painted warning.
const crusher = { cue: 'crush', name: 'Faultbreaker', reach: 111, half: 1.42, wind: 0.87, damage: 1.65, delay: 2.37 };
const leap = { cue: 'pounce', name: 'Raking pounce', reach: 91, half: 0.55, wind: 0.54, damage: 1.27, delay: 1.77 };
export const techniques = {
  brute: crusher,
  rareBrute: crusher,
  boneguard: { cue: 'lance', name: 'Grave lance', reach: 148, half: 0.37, wind: 0.69, damage: 1.45, delay: 1.92 },
  demon: { cue: 'scythe', name: 'Hellscythe', reach: 100, half: 1.87, wind: 0.71, damage: 1.51, delay: 1.8 },
  crystalGolem: crusher,
  lynxProwler: leap,
  prairieProwler: leap,
  duneProwler: leap,
  ashStalker: leap,
};
const heavy = (e) => e.sami || e.kind === 'brute' || e.kind === 'rareBrute' || e.kind === 'boneguard';
const sound = (e, name) => emit({ type: 'sfx', name, x: e.x, y: e.y, kind: e.kind });

// A second player stepping closer during the warning cannot steal the hit or turn its arc.
export function quarry(e) {
  const locked = e.ai?.swingPid != null && slotById(e.ai.swingPid);
  return locked && !locked.sim.dead ? locked : nearestAlive(e);
}
export function cancelBlow(e) {
  if (e.volleyAim) {
    e.volleyAim = null;
    e.shotCd = 1.25;
  }
  clearSwing(e);
}
function clearSwing(e) {
  if (!e.blow) return;
  e.blow = null;
  e.ai.swingPid = null;
}
export function beginBlow(e, d, field = false) {
  if (e.ai.nextBlow > state.time || (e.order && e.duty !== 'guard')) return false;
  const move = field && !(e.ai.signatureAt > state.time) && techniques[e.kind];
  const slow = heavy(e),
    reach = move ? move.reach : e.r + player.r + (e.range ? 15 : slow ? 30 : 23),
    wind = move ? move.wind : e.range ? 0.26 : slow ? 0.5 : 0.34;
  if (d > reach - 5 || !canReach(e, player, 'melee')) return false;
  e.blow = { face: Math.atan2(player.y - e.y, player.x - e.x), at: state.time + wind, wind, reach };
  if (move) {
    e.blow.signature = true;
    e.ai.signatureAt = state.time + move.delay * 2.7;
  }
  e.ai.swingPid = curSlot.id;
  engageEnemy(e);
  e.ai.nextBlow = state.time + (move ? move.delay : e.range ? 1.55 : slow ? 1.7 : 1.18);
  if (move) emit({ type: 'sfx', name: 'windup', kind: move.cue, x: e.x, y: e.y });
  else sound(e, 'enemyAttack');
  return true;
}
// Hold position through the windup. Spend the attack even if the target dodges or is invulnerable.
export function swinging(e, d, damage, hurtPlayer) {
  const b = e.blow;
  if (!b) return false;
  const age = state.time - b.at;
  if (age > FOLLOW_THROUGH || (e.ai.swingPid != null && e.ai.swingPid !== curSlot.id)) {
    clearSwing(e);
    return false;
  }
  if (age < 0) return true;
  if (e.ai.swingPid == null) return age < 0.12;
  e.ai.swingPid = null;
  const move = b.signature && techniques[e.kind];
  const dx = player.x - e.x,
    dy = player.y - e.y;
  if (
    d <= b.reach &&
    player.inv <= 0 &&
    dx * Math.cos(b.face) + dy * Math.sin(b.face) >= Math.hypot(dx, dy) * Math.cos(move ? move.half : HALF_SWING) &&
    canReach(e, player, 'melee')
  ) {
    const name = e.name || (e.kind || 'Melee attack').replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase();
    if (move) hurtPlayer(Math.round(damage * move.damage), 0.65, 11, move.name, false);
    else if (e.range) hurtPlayer(Math.round(damage * 0.76), 0.35, 4, 'Pommel strike', false);
    else hurtPlayer(damage, 0.65, 8, name, false);
    sound(e, 'enemyHit');
  }
  return true;
}
