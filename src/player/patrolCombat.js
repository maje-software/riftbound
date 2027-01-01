// Personal lantern trials. Only resolved class actions can touch these echoes, never the ordinary enemy or loot systems.
import { canReach, closeEnough, spaceDistance } from '../combat/altitude.js';
import { curSlot, minions, player, state } from '../core/state.js';

// Bind delayed hits to this attempt. The symbol stays off the network and out of save data.
export const trial = Symbol('lantern trial');
function active(step) {
  const p = curSlot.patrol;
  if (p && p.job === player.classId && p.step === step && player.hp > 0 && !state.dead && !state.downed) return p;
}
function reaches(actor, radius, mode) {
  return closeEnough(player, actor, radius + actor.r / 2, mode);
}
export function patrolCounter(radius) {
  const p = active(1);
  if (p?.parried && reaches(p.actor, radius, 'melee')) {
    p.counter = true;
    return true;
  }
  return false;
}
export function patrolFreeze(radius) {
  const p = active(1);
  if (p && reaches(p.actor, radius, 'area')) p.frozen = true;
}
export function patrolFan(radius) {
  const p = active(2);
  if (p && reaches(p.actor, radius, 'melee')) p.cut = true;
}
export function patrolField(zone) {
  const p = active(2);
  if (!p || p !== zone[trial] || !closeEnough(zone, p.goal, zone.radius, 'area')) return;
  if (zone.style === 'meteor' && p.job === 'mage') p.kindled = true;
  if (zone.style === 'banner' && p.job === 'warrior') p.bannerUntil = state.time + (zone.duration - zone.age);
}

// Reserve a deliberately aimed shot. A soulbolt aimed at the stationary shackle
// should fly straight instead of turning away to seek a real enemy behind it.
export function tagPatrolShot(shot, cursor, basic) {
  const p = active(2);
  if (!p || shot.site !== undefined) return;
  if (p.job === 'shadowstalker' && shot.skill === 2 && shot.knife) {
    if (!p.cut) shot[trial] = p;
    return;
  }
  if (!basic || (p.job !== 'ranger' && p.job !== 'necromancer') || !cursor.known) return;
  if (Math.hypot(cursor.x - p.actor.x, cursor.y + 16 - p.actor.y) > 75) return;
  shot[trial] = p;
  if (shot.homing) shot.homing = 0;
}
function summoned(m, job, pid = curSlot.id) {
  return m.pid === pid && m.life > 0 && m.source === (job === 'ranger' ? 'pack' : 'dead');
}
export function hasPatrolCompanion(job, pid) {
  return minions.some((m) => summoned(m, job, pid));
}
export function hitPatrolShot(shot, intersects) {
  const p = active(2);
  if (!p || p !== shot[trial] || p.cut || p.caught || !intersects(p.actor, p.actor.r)) return;
  if (p.job === 'shadowstalker') p.cut = true;
  else if (hasPatrolCompanion(p.job)) p.marked = true;
  // A deliberate hit without a matching companion still stops at the echo.
  // Do not let it travel through and harm a creature behind the target.
  shot.life = 0;
}
export function patrolPrey(m) {
  const p = active(2);
  if (!p?.marked || p.caught || !summoned(m, p.job)) return;
  // No changes to the normal minion focus. When this attempt ends, pursuit
  // falls back to the existing target on the very next tick.
  if (spaceDistance(player, p.actor) < 560 && canReach(m, p.actor)) return p.actor;
}

// Only Smart can choose the wounded scout. A nearby caster can also use the
// touch buttons without first setting an aim point. Respect closer ally hovers.
export function patrolScout(step, cursor, hover) {
  const p = active(step);
  if (!p || p.job !== 'hemomancer' || !(p.actor.hp > 0)) return;
  const target = p.actor;
  const d = cursor ? Math.hypot(cursor.x - target.x, cursor.y + 16 - target.y) : Infinity;
  if (hover && (d > 44 || spaceDistance(cursor, hover) <= d)) return;
  if (closeEnough(player, target, d <= 44 ? 560 : 92, 'heal')) return target;
}
