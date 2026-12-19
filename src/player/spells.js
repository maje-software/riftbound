// Casting the five abilities and their projectiles.
import { statTotals } from './progress.js';
import { extraCast, primaryEcho } from './armory.js';
import { pocketAt } from '../core/constants.js';
import { pickGround } from '../core/projection.js';
import { burst, gameSfx, toast, uiChanged } from '../core/events.js';
import { clamp, segmentHitsCircle } from '../core/math.js';
import { curSlot, mouseWorld, player, skills, state } from '../core/state.js';
import { blood, bloodchainStrike } from '../encounters/blood.js';
import { voidEncounter } from '../encounters/null.js';
import { damageCow } from '../enemies/cows.js';
import { mage } from './abilities/mage.js';
import { necromancer } from './abilities/necromancer.js';
import { shadowstalker } from './abilities/shadowstalker.js';
import { warrior } from './abilities/warrior.js';
import { hemomancer, prepareBlood, isHemo, releaseReady, mastered } from './abilities/hemomancer.js';
import { ranger } from './abilities/ranger.js';
import { canHit } from './combat.js';
import { airborne } from './flight.js';
import { dismount } from './mounts.js';
import { abilityMove } from './movement.js';
import { classOf } from './origins.js';
import { cooldownFactor, costFactor, talentGives } from './talents.js';
import { flashFx, foesNear, poison, strike, stun } from './strike.js';
import { cam } from '../render/canvas.js';
import { cows, enemies } from '../world/map.js';

export function castSlot(index) {
  if (!Number.isInteger(index) || index < 0 || index >= skills.length) return;
  if (!state.started || state.dead || state.won || state.talentsPaused || blood.state === 'summoning') return;
  state.selectedSkill = index;
  if (state.input.aimWorld || mouseWorld.known) {
    // Remote aims have already been unprojected on the sender's camera.
    const target = state.input.aimWorld || pickGround(state.input.aimX + cam.x, state.input.aimY + cam.y, player);
    mouseWorld.x = target.x;
    mouseWorld.y = target.y;
    mouseWorld.known = true;
    player.face = Math.atan2(mouseWorld.y - player.y, mouseWorld.x - player.x);
  }
  cast(index);
  uiChanged('skills');
}
export function cast(index = 0) {
  if (
    state.talentsPaused ||
    !state.started ||
    state.dead ||
    state.won ||
    blood.state === 'summoning' ||
    voidEncounter.state === 'summoning' ||
    airborne() // both hands full of wind
  )
    return;
  const i = index,
    sk = skills[i],
    tal = sk.talents,
    origin = player.classId || 'warrior',
    power = Math.max(1, Math.pow(player.shotDamage / 35, 0.65));
  if (!player.originLocked && curSlot.remote) player.originLocked = true;
  if (isHemo() && !prepareBlood(i)) return;
  const cost = sk.cost * costFactor(i) * (mastered() ? 0.5 : 1);
  if (state.skillCooldowns[i] > 0 || player.energy < cost) return;
  state.selectedSkill = i;
  state.skillCooldowns[i] = sk.cd * cooldownFactor(i);
  player.energy -= cost;
  gameSfx(classOf().sounds[i]);
  if (player.mount || player.mounting > 0) dismount();
  const dx = Math.cos(player.face),
    dy = Math.sin(player.face);
  if (i === 0) {
    player.swordSwing = 0.24;
    player.swordAim = player.face;
    player.swingSide *= -1;
    if (player.frenzyUntil > state.time) state.skillCooldowns[0] *= 0.7;
  }
  const oldX = player.x,
    oldY = player.y;
  kits()[origin][i]({
    dx,
    dy,
    tal,
    power,
    heal: (share, extra = 0) => mend(share, extra, tal),
    // A network player moves itself (net/guest.js runs the same abilityMove).
    move: () => {
      if (!curSlot.remote) abilityMove(dx, dy);
      else player.inv = Math.max(player.inv, 0.35 + tal[1] * 0.15);
    },
  });
  extraCast(i, sk.path, oldX, oldY);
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
    restored = Math.min(heal, Math.max(0, player.max - player.hp));
  player.hp += restored;
  player.emberRegenBuff = 8;
  player.energy = Math.min(100, player.energy + tal[1] * 5);
  burst(player.x, player.y, '#8bffbd', 22);
  toast(`${classOf().labels[3].toUpperCase()} · +${Math.round(restored)} HP`);
}
// Homing bolts turn towards the nearest foe. Guests run this too, so they see the same path.
export function steerProjectile(p, dt) {
  if (!p.homing) return;
  const t = foesNear(p.x, p.y, 260, false)[0];
  if (!t) return;
  const speed = Math.hypot(p.vx, p.vy),
    now = Math.atan2(p.vy, p.vx),
    off = Math.atan2(t.y - p.y, t.x - p.x) - now,
    turn = clamp(Math.atan2(Math.sin(off), Math.cos(off)), -p.homing * dt, p.homing * dt);
  p.vx = Math.cos(now + turn) * speed;
  p.vy = Math.sin(now + turn) * speed;
}
export function updateProjectile(p, dt) {
  const oldX = p.x,
    oldY = p.y;
  steerProjectile(p, dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.life -= dt;
  // Peaceful cows still have solid projectile hitboxes: bolts stop on impact rather than passing through.
  for (const cow of cows) {
    if (cow.hp > 0 && segmentHitsCircle(oldX, oldY, p.x, p.y, cow.x, cow.y, 24 + (p.r || 0))) {
      damageCow(cow, p.damage, p.skill);
      p.life = 0;
      break;
    }
  }
  if (p.life <= 0) return;
  if (pocketAt(oldX, oldY) !== pocketAt(p.x, p.y)) {
    p.life = 0;
    return;
  }
  for (const en of enemies)
    if (canHit(en) && segmentHitsCircle(oldX, oldY, p.x, p.y, en.x, en.y, (en.r || 24) + p.r)) {
      const at = { x: en.x, y: en.y };
      p.life = 0;
      strike(en, p.damage, p.skill);
      if (p.poison) poison(en, p.poison, p.poisonFor);
      if (p.stunFor) stun(en, p.stunFor);
      if (p.splash) {
        for (const t of foesNear(at.x, at.y, p.splash)) if (t !== en) strike(t, p.damage * 0.5, p.skill);
        flashFx('arcane', at.x, at.y, p.splash, 0.28);
      }
      if (p.skill === 0) {
        curSlot.minionFocus = en;
        if (player.bloodWeapon && (p.bloodBlade || !p.knife)) bloodchainStrike(at, en, p.damage * 0.68, 0);
      }
      break;
    }
}
