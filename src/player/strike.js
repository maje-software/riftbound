// Building blocks for abilities: who is nearby, hitting, stunning, slowing, poisoning, pushing, shooting.
import { spawnHazard } from '../combat/hazards.js';
import { pocketAt } from '../core/constants.js';
import { supportAt } from '../core/projection.js';
import { ownerOf } from '../core/party.js';
import { asPlayer, curSlot, frostNovaFx, mouseWorld, player, projectiles } from '../core/state.js';
import { isBlood } from '../encounters/blood.js';
import { damageCow } from '../enemies/cows.js';
import { canHit, dealSpellDamage, defeatEnemy } from './combat.js';
import { talentGives } from './talents.js';
import { moveEntity } from '../world/collision.js';
import { cows, enemies } from '../world/map.js';

// Bosses (marked `boss: true` where they are made) and anything big can't be stunned or pushed.
export const isHeavy = (t) => t.boss || isBlood(t) || t.dungeonBoss || (t.r || 0) >= 40;
// Everything that can be hit within r of a point, nearest first.
export function foesNear(x, y, r, withCows = true) {
  const list = [];
  const add = (t) => {
    const d = Math.hypot(t.x - x, t.y - y) - (t.r || 18) * 0.5;
    if (d < r) list.push([d, t]);
  };
  for (const e of enemies) if (canHit(e)) add(e);
  if (withCows) for (const c of cows) if (c.hp > 0) add(c);
  return list.sort((a, b) => a[0] - b[0]).map((q) => q[1]);
}
// Damage any target as the current player (crits, numbers, aggro, mastery XP and kills included).
export function strike(t, amount, skill) {
  if (cows.includes(t)) damageCow(t, amount, skill);
  else {
    dealSpellDamage(t, amount, skill);
    if (t.hp <= 0) defeatEnemy(t);
  }
}
export function slow(t, seconds) {
  t.slow = Math.max(t.slow || 0, seconds);
}
// Bosses can't be stunned or pushed; they are slowed instead.
export function stun(t, seconds) {
  if (isHeavy(t)) slow(t, seconds);
  else t.stun = Math.max(t.stun || 0, seconds);
}
export function push(t, fromX, fromY, distance) {
  if (isHeavy(t) || t.hp <= 0) return;
  const d = Math.hypot(t.x - fromX, t.y - fromY) || 1;
  moveEntity(t, ((t.x - fromX) / d) * distance, ((t.y - fromY) / d) * distance);
}
export function poison(t, damagePerSecond, seconds) {
  if (t.hp > 0) t.poison = { pid: curSlot.id, dps: damagePerSecond, left: seconds, tick: 1 };
}
// Once per tick on the host: stuns run out, poison bites once a second (as the player who applied it).
// A kill can end a fight that then removes its creatures, so the list is copied first (into one reused array).
const afflicted = [];
export function updateAfflictions(dt) {
  afflicted.length = 0;
  for (const t of enemies) afflicted.push(t);
  for (const t of cows) afflicted.push(t);
  for (const t of afflicted) {
    if (t.hp <= 0) {
      if (t.stun) t.stun = 0;
      if (t.poison) t.poison = null;
      continue;
    }
    if (t.stun > 0) {
      t.stun = Math.max(0, t.stun - dt);
      t.hit = Math.max(0, (t.hit || 0) - dt);
    }
    const p = t.poison;
    if (!p) continue;
    p.left -= dt;
    p.tick -= dt;
    if (p.tick <= 0) {
      p.tick += 1;
      asPlayer(ownerOf(p), () => strike(t, p.dps * (1 + talentGives('poison') / 100), 2));
    }
    if (p.left <= 0) t.poison = null;
  }
}
// Where the player aims, at most `range` away and never across the dungeon border.
export function aimPoint(range) {
  let x = mouseWorld.known ? mouseWorld.x : player.x + Math.cos(player.face) * range,
    y = mouseWorld.known ? mouseWorld.y : player.y + Math.sin(player.face) * range;
  const d = Math.hypot(x - player.x, y - player.y) || 1,
    k = Math.min(1, range / d);
  x = player.x + (x - player.x) * k;
  y = player.y + (y - player.y) * k;
  return pocketAt(x, y) === pocketAt(player.x, player.y) ? { x, y } : { x: player.x, y: player.y };
}
// The foe closest to the cursor that is within range of the player (Shadowstep; guests run it too).
export function foeAtCursor(range) {
  if (!mouseWorld.known) return null;
  return foesNear(mouseWorld.x, mouseWorld.y, 170, false).find((t) => Math.hypot(t.x - player.x, t.y - player.y) < range) || null;
}
export function shoot(angle, speed, extra) {
  const reach = 18;
  const shot = spawnHazard({
    pid: curSlot.id,
    x: player.x + Math.cos(angle) * reach,
    y: player.y + Math.sin(angle) * reach,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    origin: player.classId || 'warrior',
    ...extra,
  });
  // Keep launch and aim heights after the caster moves. The renderer alone uses
  // them. Host and guests already share the shot's lifetime and XY trajectory.
  if (player.z > 0) shot.z = player.z;
  if (player.surfaceId && mouseWorld.known) {
    const rise = supportAt(mouseWorld.x, mouseWorld.y, player) - (shot.z || 0);
    const distance = Math.hypot(mouseWorld.x - player.x, mouseWorld.y - player.y);
    if (rise && distance > reach + 1) shot.slope = { rise, run: distance - reach, life: shot.life };
  }
  projectiles.push(shot);
}
// Short-lived visual (rings, arcs, beams), drawn by render/abilities.js.
export function flashFx(style, x, y, radius, duration, extra) {
  const fx = { style, x, y, radius, duration, age: 0, ...extra };
  const z = supportAt(x, y, player);
  if (z) fx.z = z;
  if (style === 'fork') {
    const end = supportAt(x + fx.dx, y + fx.dy, player);
    if (end) fx.endZ = end;
  }
  frostNovaFx.push(fx);
}
