// Building blocks for abilities: who is nearby, hitting, stunning, slowing, poisoning, pushing, shooting.
import { weaponSignature } from '../items/loadout.js';
import { engageEnemy } from './assists.js';
import { scenery } from '../world/breakables.js';
import { spawnHazard } from '../combat/hazards.js';
import { pocketAt } from '../core/constants.js';
import { burst } from '../core/events.js';
import { canReach, groundPoint, heightOf, spaceDistance, traceShot } from '../combat/altitude.js';
import { ownerOf } from '../core/party.js';
import { asPlayer, curSlot, frostNovaFx, gear, mouseWorld, player, projectiles } from '../core/state.js';
import { isBlood } from '../encounters/blood.js';
import { damageCow } from '../enemies/cows.js';
import { awake } from '../enemies/rest.js';
import { canHit, dealSpellDamage, defeatEnemy } from './combat.js';
import { talentGives } from './talents.js';
import { moveEntity } from '../world/collision.js';
import { cows } from '../world/map.js';

// Bosses (marked `boss: true` where they are made) and anything big can't be stunned or pushed.
export const isHeavy = (t) => t.boss || isBlood(t) || t.dungeonBoss || (t.r || 0) >= 40;
// What lies within r of a centre, nearest first: [distance, target]. Whether anything stands in between is the dear question.
function within(centre, r, withCows) {
  const { x, y } = centre,
    list = [];
  const add = (t, hostile) => {
    const size = (t.r || 18) * 0.5;
    if (Math.abs(t.x - x) >= r + size || Math.abs(t.y - y) >= r + size) return;
    if (hostile && !canHit(t)) return;
    const d = spaceDistance(centre, t) - size;
    if (d < r) list.push([d, t]);
  };
  for (const e of awake()) add(e, true);
  if (withCows) for (const c of cows) if (c.hp > 0) add(c);
  return list.sort((a, b) => a[0] - b[0]);
}
// A persistent field or a companion can be on a different floor from its owner.
const centreAt = (x, y, source) => (source.x === x && source.y === y ? source : groundPoint(x, y, source));
// Everything that can be hit within r of a point, nearest first.
export function foesNear(x, y, r, withCows = true, source = player, mode = 'area') {
  const centre = centreAt(x, y, source),
    list = [];
  for (const [, t] of within(centre, r, withCows)) if (canReach(centre, t, mode)) list.push(t);
  return list;
}
// Only the nearest of them. fits: a further condition.
export function nearestFoe(x, y, r, source = player, mode = 'area', fits = null) {
  const centre = centreAt(x, y, source);
  for (const [, t] of within(centre, r, false)) if (!t.hidden && (!fits || fits(t)) && canReach(centre, t, mode)) return t;
  return null;
}
// Damage any target as the current player (crits, numbers, aggro, mastery XP and kills included).
export function strike(t, amount, skill, source = skill) {
  if (cows.includes(t)) damageCow(t, amount);
  else {
    dealSpellDamage(t, amount, skill, source);
    if (t.hp <= 0) defeatEnemy(t);
  }
}
export function slow(t, seconds) {
  if (seconds > (t.slow || 0)) engageEnemy(t);
  t.slow = Math.max(t.slow || 0, seconds);
}
// Bosses can't be stunned or pushed; they are slowed instead.
export function stun(t, seconds) {
  if (isHeavy(t)) slow(t, seconds);
  else if (seconds > (t.stun || 0)) {
    engageEnemy(t);
    t.stun = seconds;
  }
}
export function push(t, fromX, fromY, distance) {
  if (t.fixed || t.practice || isHeavy(t) || t.hp <= 0) return;
  const d = Math.hypot(t.x - fromX, t.y - fromY) || 1;
  moveEntity(t, ((t.x - fromX) / d) * distance, ((t.y - fromY) / d) * distance);
}
// One poison at a time (the bleed of a critical hit is one too): a stronger one stays, whoever it is from. A new
// one keeps the beat of the old, or poisoning faster than once a second would never let it bite.
export function poison(t, damagePerSecond, seconds) {
  const old = t.poison;
  if (t.hp <= 0 || old?.dps > damagePerSecond) return;
  t.poison = { pid: curSlot.id, dps: damagePerSecond, left: seconds, tick: old ? old.tick : 1 };
}
// Once per tick on the host, for every creature: the flash of a blow, slows and stuns run out, and poison bites once a second
// (as the player who applied it).
// A kill can end a fight that then removes its creatures, so the few that carry something are listed first (in one reused array).
const afflicted = [];
const marked = (t) => t.hit > 0 || t.slow > 0 || t.stun > 0 || t.poison || t.soakedUntil || t.rimeUntil || t.emberUntil;
export function updateAfflictions(dt) {
  afflicted.length = 0;
  for (const list of [awake(), cows]) for (const t of list) if (marked(t)) afflicted.push(t);
  for (const t of afflicted) {
    if (t.hit > 0) t.hit = Math.max(0, t.hit - dt);
    if (t.slow > 0) t.slow = Math.max(0, t.slow - dt);
    if (t.hp <= 0) {
      if (t.stun) t.stun = 0;
      if (t.poison) t.poison = null;
      if (t.soakedUntil || t.rimeUntil || t.emberUntil) t.soakedUntil = t.rimeUntil = t.emberUntil = 0;
      continue;
    }
    if (t.stun > 0) t.stun = Math.max(0, t.stun - dt);
    const p = t.poison;
    if (!p) continue;
    const owner = ownerOf(p);
    if (!owner) {
      t.poison = null;
      continue;
    }
    p.left -= dt;
    p.tick -= dt;
    if (p.tick <= 0) {
      p.tick += 1;
      asPlayer(owner, () => strike(t, p.dps * (1 + talentGives('poison') / 100), 2, 'dot'));
    }
    if (p.left <= 0) t.poison = null;
  }
}
// Where the player aims, at most `range` away and never across the dungeon border.
export function aimPoint(range) {
  const x = mouseWorld.known ? mouseWorld.x : player.x + Math.cos(player.face) * range,
    y = mouseWorld.known ? mouseWorld.y : player.y + Math.sin(player.face) * range;
  const dx = x - player.x,
    dy = y - player.y;
  let k = Math.min(1, range / (Math.hypot(dx, dy) || 1));
  const at = (t) => groundPoint(player.x + dx * t, player.y + dy * t, player);
  let target = at(k);
  if (pocketAt(target.x, target.y) !== pocketAt(player.x, player.y)) return at(0);
  // A high or low cursor costs reach. Re-sample the supporting ground when shortening the cast.
  if (spaceDistance(player, target) > range + 0.001) {
    let lo = 0;
    for (let j = 0; j < 11; j++) {
      const mid = (lo + k) / 2;
      if (spaceDistance(player, at(mid)) > range) k = mid;
      else lo = mid;
    }
    target = at(lo);
  }
  return target;
}
// The foe closest to the cursor that is within range of the player (Death Mark).
export function foeAtCursor(range) {
  if (!mouseWorld.known) return null;
  return (
    foesNear(mouseWorld.x, mouseWorld.y, 170, false, player, 'spell').find(
      (t) => spaceDistance(player, t) < range && canReach(player, t),
    ) || null
  );
}
// Combat and rendering use the same vertical ray. Past the aimed point the bolt travels level.
export function shotHeight(p) {
  const z = p.z ?? heightOf(p);
  if (!p.slope) return z;
  const { rise, run, life } = p.slope;
  return z + rise * Math.min(1, Math.max(0, ((life - p.life) * Math.hypot(p.vx, p.vy)) / run));
}
export function shoot(angle, speed, extra, cursor = mouseWorld) {
  if (extra.site !== undefined) {
    const site = scenery[extra.site];
    if (site) cursor = { x: site.x, y: site.y, known: true };
  }
  // In flight the cursor may be directly below us. Start the ray at the caster
  // instead of skipping the first eighteen horizontal units on a steep dive.
  const flying = player.alt > 0,
    reach = flying ? 0 : 18,
    dx = Math.cos(angle),
    dy = Math.sin(angle),
    z = heightOf(player);
  const shot = spawnHazard({
    pid: curSlot.id,
    x: player.x + dx * reach,
    y: player.y + dy * reach,
    vx: dx * speed,
    vy: dy * speed,
    z,
    surfaceId: player.surfaceId || '',
    origin: player.classId || 'warrior',
    finish: weaponSignature(gear.mainhand, player.classId),
    ...extra,
  });
  // The first eighteen units of a shot must also clear railings, walls and cliff faces.
  if (traceShot(shot, player.x, player.y, z)) {
    burst(shot.x, shot.y - 22, shot.fire ? '#ffb46e' : '#dfe7f3', 5); // it broke on the rock in front of the bow
    return;
  }
  const reachXY = reach + shot.life * speed;
  const distance = cursor.known ? Math.min(reachXY, Math.hypot(cursor.x - player.x, cursor.y - player.y)) : reachXY;
  if (flying || distance > reach + 1) {
    // Fan shots each aim along their own ray. Do not use the centre arrow's target height for every knife.
    const target = groundPoint(player.x + dx * distance, player.y + dy * distance, player),
      rise = target.z - z,
      run = Math.max(1, distance - reach);
    if (rise) {
      const fraction = run / Math.hypot(run, rise);
      // A vertical shot still takes time to reach the ground. Project its speed
      // into XY so it never expires above a nearby target.
      if (flying) {
        shot.vx *= fraction;
        shot.vy *= fraction;
      } else shot.life *= fraction;
      shot.slope = { rise, run, life: shot.life };
    }
  }
  if (player.mount) shot.saddleLife = shot.life;
  projectiles.push(shot);
}
// Short-lived visual (rings, arcs, beams), drawn by render/abilities.js.
export function flashFx(style, x, y, radius, duration, extra) {
  const fx = { style, x, y, radius, duration, age: 0, ...extra };
  const fromHero = x === player.x && y === player.y && (style === 'fork' || style === 'cleave' || style === 'siphon');
  const z = extra?.z ?? (fromHero && player.alt ? heightOf(player) : groundPoint(x, y, player).z);
  if (z) fx.z = z;
  if (style === 'fork') {
    const end = extra?.endZ ?? groundPoint(x + fx.dx, y + fx.dy, player).z;
    if (end) fx.endZ = end;
  }
  frostNovaFx.push(fx);
}
