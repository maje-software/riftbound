// Casting the five abilities and their projectiles.
import { hitPatrolShot, trial } from './patrolCombat.js';
import { rejectLocked } from './training.js';
import { rushReady, spendRush } from './rush.js';
import { elementHit } from '../combat/elements.js';
import { pickedSite, scenery as sites, chop } from '../world/breakables.js';
import { bladeHit, markTarget, shadowstalker } from './abilities/shadowstalker.js';
import { cue } from './cues.js';
import { canReach, groundPoint, heightOf, traceShot } from '../combat/altitude.js';
import { rawCooldown, statTotals } from './progress.js';
import { extraCast, primaryEcho } from './armory.js';
import { pocketAt } from '../core/constants.js';
import { burst, toast, uiChanged } from '../core/events.js';
import { clamp, segmentHitsCircle } from '../core/math.js';
import { ownerOf } from '../core/party.js';
import { asPlayer, curSlot, localSlot, mouseWorld, player, projectiles, skills, state } from '../core/state.js';
import { bloodchainStrike } from '../encounters/blood.js';
import { awake } from '../enemies/rest.js';
import { damageCow } from '../enemies/cows.js';
import { mage } from './abilities/mage.js';
import { necromancer } from './abilities/necromancer.js';
import { warrior } from './abilities/warrior.js';
import { hemomancer, prepareBlood, isHemo, mastered } from './abilities/hemomancer.js';
import { ranger } from './abilities/ranger.js';
import { canHit } from './combat.js';
import { beginCast } from './mounts.js';
import { charging, nearestCharge } from './onslaught.js';
import { receiveHealing } from './healing.js';
import { abilityMove, cursorPoint } from './movement.js';
import { mayCast } from './ready.js';
import { classOf } from './origins.js';
import { costFactor, talentGives } from './talents.js';
import { aimPoint, classShot, drillShot, flashFx, foesNear, nearestFoe, poison, shotHeight, strike, stun } from './strike.js';
import { cows } from '../world/map.js';

// How far the strength of the weapon carries over to the abilities.
export const spellPower = () => Math.max(1, Math.pow(player.shotDamage / 35, 0.65));

// The tutorial and hotbar show the same cost the host charges on this cast.
export function castCost(i, empowered = rushReady(i)) {
  return empowered ? 0 : skills[i].cost * costFactor(i) * (mastered() ? 0.5 : 1);
}

// moved: a network guest has already moved itself (Charge, Blink) and says where to.
export function castSlot(index, moved = null, aimed = false) {
  if (!Number.isInteger(index) || index < 0 || index >= skills.length || !mayCast()) return;
  if (index !== 0 && rejectLocked({ type: 'cast', slot: index, moved })) return;
  state.selectedSkill = index;
  // applyAction already set the guest's cursor and facing for this cast. A newer movement sample or
  // another cast in the same tick may have changed the live aim. Only use this camera for the local player.
  const target = !aimed && (state.input.aimWorld || (mouseWorld.known && curSlot === localSlot && cursorPoint()));
  if (target) {
    mouseWorld.x = target.x;
    mouseWorld.y = target.y;
    mouseWorld.known = true;
    player.face = Math.atan2(mouseWorld.y - player.y, mouseWorld.x - player.x);
  }
  cast(index, moved);
  uiChanged('skills');
}
// Only ground-targeted casts need a clear line to the cursor before spending Ember.
// Projectiles launched toward a wall collide with it in flight.
function castRange(origin, i, tal) {
  if (origin === 'mage' && i === 2) return 620;
  if (origin === 'ranger') return i === 1 ? 560 : i === 4 ? 530 : 0;
  if (origin === 'necromancer') return i === 1 ? 430 : i === 4 ? 470 + tal[0] * 40 : 0;
  return 0;
}
export function cast(index = 0, moved = null) {
  if (!mayCast() || charging()) return;
  if (index !== 0 && rejectLocked({ type: 'cast', slot: index, moved })) return;
  const i = index,
    sk = skills[i],
    tal = sk.talents,
    origin = player.classId || 'warrior',
    power = spellPower();
  if (!player.originLocked && curSlot.remote) player.originLocked = true;
  if (isHemo() && !prepareBlood(i)) return;
  const empowered = rushReady(i);
  const cost = castCost(i, empowered);
  function blocked(reason, notify = true) {
    // Call back a guest who has already moved: the host saw the target step out of reach, or refused the cost.
    if (curSlot.remote && moved) player.tp = (player.tp || 0) + 1;
    if (i !== 0 || notify) curSlot.blockedCast = { at: state.time, reason: sk.name + ' · ' + reason };
    if (notify) toast(reason);
  }
  if (state.skillCooldowns[i] > 0) return blocked('Recovering', false);
  if (player.energy < cost) return blocked('Low Ember', false);
  // The kill that lit Rush may still be in flight. A guest that could not start Blink
  // sent no endpoint. Keep the charge so the next press can actually move them.
  if (empowered && i === 4 && origin === 'mage' && curSlot.remote && !moved) return blocked('Blink again', false);
  const range = castRange(origin, i, tal),
    at = range ? aimPoint(range) : null;
  if (at && !canReach(player, at)) return blocked('TERRAIN BLOCKS THE CAST');
  const rush = origin === 'warrior' && i === 4 ? nearestCharge(tal) : null;
  if (origin === 'warrior' && i === 4 && !rush) return blocked('CHARGE · FIND A FOE WITH A CLEAR PATH');
  const marked = origin === 'shadowstalker' && i === 4 ? markTarget(tal) : null;
  if (origin === 'shadowstalker' && i === 4 && !marked) return blocked('DEATH MARK · FIND A FOE IN SIGHT');
  if (i && curSlot.blockedCast?.reason.startsWith(sk.name + ' · ')) curSlot.blockedCast = null;
  const site = i === 0 ? pickedSite() : null;
  const scenery =
    site && !awake().some((e) => canHit(e) && Math.hypot(e.x - mouseWorld.x, e.y - mouseWorld.y) < (e.r || 18) + 15)
      ? site
      : null;
  if (scenery) {
    player.face = Math.atan2(scenery.y - player.y, scenery.x - player.x);
    if (origin === 'hemomancer' && canReach(player, scenery) && Math.hypot(scenery.x - player.x, scenery.y - player.y) < 485) {
      flashFx('fork', player.x, player.y, 500, 0.29, {
        color: '#ff3669',
        dx: scenery.x - player.x,
        dy: scenery.y - player.y,
        endZ: heightOf(scenery),
      });
      chop(scenery);
    }
  }
  state.selectedSkill = i;
  state.skillCooldowns[i] = rawCooldown(i) * (empowered ? 0.5 : 1);
  if (empowered) spendRush();
  player.energy -= cost;
  if (!rush && (i !== 0 || !['shadowstalker', 'warrior'].includes(origin))) cue(i);
  beginCast();
  const dx = Math.cos(player.face),
    dy = Math.sin(player.face);
  if (i === 0) {
    player.swordSwing = 0.24;
    player.swordAim = player.face;
    player.swingSide *= -1;
  }
  const originPoint = { x: player.x, y: player.y, z: heightOf(player), surfaceId: player.surfaceId };
  kits()[origin][i]({
    dx,
    dy,
    tal,
    power,
    at,
    marked,
    rush,
    scenery,
    heal: (share, extra = 0) => mend(share, extra, tal),
    // Moves the hero and tells where it arrives. A network player has moved itself (net/guest.js runs the same abilityMove)
    // and the host learns the new place with the next packet: until then its word counts, as far as the ability reaches.
    move() {
      if (!curSlot.remote) {
        abilityMove(dx, dy);
        return player;
      }
      player.inv = Math.max(player.inv, 0.35 + tal[1] * 0.15);
      const reach = 1.15 * (145 + tal[0] * 35) + 60;
      if (!moved || Math.hypot(moved.x - player.x, moved.y - player.y) > reach) return player;
      const endpoint = groundPoint(moved.x, moved.y, player);
      if (player.alt > 0) endpoint.alt = player.alt;
      return endpoint;
    },
  });
  extraCast(i, sk.path, originPoint);
  if (i === 0) primaryEcho();
  uiChanged('skills');
}
const kits = () => ({ warrior, necromancer, mage, shadowstalker, hemomancer, ranger });
// Healing shared by every class's fourth ability; share = how much of the full heal this class gets.
function mend(share, extra, tal) {
  const heal =
      (((24 + tal[0] * 12) * (1 + tal[2] * 0.2) + 5) * share * Math.max(1, Math.pow(player.max / 130, 0.35)) + extra) *
      (1 + talentGives('heal') / 100) *
      (1 + statTotals().healing / 100),
    restored = receiveHealing(heal);
  player.emberRegenBuff = Math.max(player.emberRegenBuff, 8);
  player.energy = Math.min(100, player.energy + tal[1] * 5);
  burst(player.x, player.y, '#8bffbd', 22);
  toast(`${classOf().labels[3].toUpperCase()} · +${Math.round(restored)} HP`);
}
// Homing bolts turn towards the nearest foe. Guests run this too, so they see the same path.
function steerProjectile(p, dt, z) {
  if (!p.homing) return;
  const from = { x: p.x, y: p.y, z, surfaceId: p.surfaceId };
  const t = nearestFoe(p.x, p.y, 260, from, 'shot');
  if (!t) return;
  const speed = Math.hypot(p.vx, p.vy),
    now = Math.atan2(p.vy, p.vx),
    off = Math.atan2(t.y - p.y, t.x - p.x) - now,
    turn = clamp(Math.atan2(Math.sin(off), Math.cos(off)), -p.homing * dt, p.homing * dt);
  p.vx = Math.cos(now + turn) * speed;
  p.vy = Math.sin(now + turn) * speed;
  const rise = heightOf(t) - z,
    run = Math.max(1, Math.hypot(t.x - p.x, t.y - p.y));
  p.z = z;
  p.slope = rise ? { rise, run, life: p.life } : null;
}
// Host and guests trace identical flight segments, including the vertical component of a homing turn.
export function advanceProjectile(p, dt) {
  const oldX = p.x,
    oldY = p.y,
    z = shotHeight(p);
  p.z ??= z;
  steerProjectile(p, dt, z);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.life -= dt;
  const to = { x: p.x, y: p.y, z: shotHeight(p), r: p.r, surfaceId: p.surfaceId };
  if (p.life <= 0 || pocketAt(oldX, oldY) !== pocketAt(p.x, p.y)) {
    p.life = 0;
    return false;
  }
  if (traceShot(to, oldX, oldY, z)) {
    p.life = 0;
    p.broke = true; // on a mountain, a wall or a rise of the ground: the host shows it (updateProjectile)
    return false;
  }
  return true;
}
// Where a shot broke on rock: a few splinters at its own height, so it is seen to stop and not to vanish.
const SHOT_HEIGHT = 22;
// Nearby shots share one broad phase until impact. Rebuild after a hit because
// kills, knockbacks and boss transitions can change targets within this tick.
export function stepProjectiles(dt) {
  const volley = projectiles.length > 1 ? new Map() : null;
  for (const p of projectiles) {
    const owner = ownerOf(p);
    if (owner) asPlayer(owner, () => updateProjectile(p, dt, volley));
    else p.life = 0;
  }
}
// Interleaved shots from different players can alternate across the map. Collect
// each visited cell once in world order, including grazers before any hostile.
const CELL = 256,
  PAD = 64;
function shotTargets(volley, x, y, reachX, reachY) {
  // Long or oversized shots still use the full swept test.
  if (!volley || reachX > PAD || reachY > PAD) return null;
  const i = Math.floor(x / CELL),
    j = Math.floor(y / CELL),
    key = i + j * 65536; // Reserve 16 bits per column, well beyond the world bounds.
  let cell = volley.get(key);
  if (cell) return cell;
  const cx = (i + 0.5) * CELL,
    cy = (j + 0.5) * CELL;
  cell = { grazers: [], foes: [] };
  for (const cow of cows) {
    const reach = CELL / 2 + PAD + (cow.kind === 'rabbit' ? cow.r : 24);
    if (Math.abs(cow.x - cx) <= reach && Math.abs(cow.y - cy) <= reach) cell.grazers.push(cow);
  }
  for (const e of awake()) {
    const reach = CELL / 2 + PAD + (e.r || 24);
    if (Math.abs(e.x - cx) <= reach && Math.abs(e.y - cy) <= reach) cell.foes.push(e);
  }
  volley.set(key, cell);
  return cell;
}
export function updateProjectile(p, dt, volley = null) {
  const oldX = p.x,
    oldY = p.y,
    oldZ = shotHeight(p);
  if (!advanceProjectile(p, dt)) {
    if (p.broke) burst(oldX, oldY - SHOT_HEIGHT, p.fire ? '#ffb46e' : '#dfe7f3', 7);
    return;
  }
  const reachX = Math.abs(p.x - oldX) + (p.r || 0),
    reachY = Math.abs(p.y - oldY) + (p.r || 0);
  function intersects(t, r, hostile = false) {
    if (Math.abs(t.x - oldX) > reachX + r || Math.abs(t.y - oldY) > reachY + r) return false;
    if (hostile && !canHit(t)) return false;
    const size = r + (p.r || 0);
    if (!segmentHitsCircle(oldX, oldY, p.x, p.y, t.x, t.y, size)) return false;
    // Check height at the closest point on the swept segment. A wide creature below the bridge
    // cannot absorb a shot travelling overhead, nor can a hitbox poke through a wall.
    const dx = p.x - oldX,
      dy = p.y - oldY;
    const f = clamp(((t.x - oldX) * dx + (t.y - oldY) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const z = oldZ + (shotHeight(p) - oldZ) * f;
    if (Math.abs(z - heightOf(t)) > Math.min(60, Math.max(22, size))) return false;
    return canReach({ x: oldX + f * dx, y: oldY + f * dy, z, surfaceId: p.surfaceId }, t, 'shot');
  }
  if (p.site !== undefined) {
    const o = sites[p.site];
    if (o?.hp && intersects(o, o.r)) {
      volley?.clear();
      chop(o, 1);
      p.life = 0;
      return;
    }
  }
  // Peaceful cows still have solid projectile hitboxes: bolts stop on impact rather than passing through.
  const cell = shotTargets(volley, oldX, oldY, reachX, reachY);
  for (const cow of cell?.grazers ?? cows) {
    if (cow.hp > 0 && intersects(cow, cow.kind === 'rabbit' ? cow.r : 24)) {
      volley?.clear();
      damageCow(cow, p.damage);
      p.life = 0;
      break;
    }
  }
  if (p.life <= 0) return;
  for (const en of cell?.foes ?? awake())
    if (intersects(en, en.r || 24, true)) {
      volley?.clear();
      const at = { x: en.x, y: en.y, z: heightOf(en), surfaceId: en.surfaceId };
      p.life = 0;
      const element = p.splash && p.origin === 'mage' ? 'lightning' : p.arrow && p.origin === 'ranger' ? 'impact' : null;
      elementHit(en, p.damage, p.skill, element, p[classShot] ? 'cast' : p.skill);
      if (p.edge) bladeHit(p);
      if (p.poison) poison(en, p.poison, p.poisonFor);
      if (p.stunFor) stun(en, p.stunFor);
      if (p.splash) {
        for (const t of foesNear(at.x, at.y, p.splash, true, at)) if (t !== en) strike(t, p.damage * 0.5, p.skill);
        flashFx('arcane', at.x, at.y, p.splash, 0.28, { z: at.z });
      }
      if (p.skill === 0) {
        curSlot.minionFocus = en;
        if (player.bloodWeapon && (p.bloodBlade || !p.knife)) bloodchainStrike(en, p.damage * 0.68);
      }
      return;
    }
  if (p[trial]) {
    hitPatrolShot(p, intersects);
    if (p.life <= 0) return;
  }
  // A practice shot uses the same swept hitbox and height checks. It never
  // steals a hit from another target or makes a pet attack the straw knight.
  const knight = p[drillShot];
  if (knight && intersects(knight, knight.r)) {
    strike(knight, p.damage, 0, 'cast');
    p.life = 0;
  }
}
