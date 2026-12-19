// Regular enemies: aggro, leash, steering, shooting.
import { depth } from '../world/umbrage.js';
import { regionAt } from '../world/regions.js';
import { districtAt } from '../world/relief.js';
import { spawnHazard } from '../combat/hazards.js';
import { burst } from '../core/events.js';
import { enemyShots, player, state } from '../core/state.js';
import { hurtPlayer } from '../player/damage.js';
import { unreachable } from '../player/flight.js';
import { inCity } from '../world/city.js';
import { collides, moveEntity } from '../world/collision.js';
import { onGround } from '../world/layers.js';
import { wayTo } from '../world/rivers.js';
import { campfire } from '../world/emberwatch.js';

export function steerMob(e, dx, dy) {
  const x = e.x,
    y = e.y;
  moveEntity(e, dx, dy);
  if (Math.hypot(e.x - x, e.y - y) >= Math.hypot(dx, dy) * 0.35) return;
  const sign = e.steerSide || (e.steerSide = Math.floor(e.homeX || e.x) % 2 ? 1 : -1);
  for (const a of [sign * 0.85, -sign * 0.85, sign * 1.55, -sign * 1.55]) {
    const nx = dx * Math.cos(a) - dy * Math.sin(a),
      ny = dx * Math.sin(a) + dy * Math.cos(a);
    if (!collides(x + nx, y + ny, e.r || 12)) {
      e.x = x + nx;
      e.y = y + ny;
      return;
    }
  }
}
// Outside a district's own level (world/relief.js). The Southern Reaches are the homelands: gentle, a little tougher away
// from the camps.
const wildScale = {
  abyss: 1.6,
  shadow: 2,
  pale: 2.65,
  spore: 3.5,
  glass: 4.4,
  cinder: 2.5,
  march: 5,
  ashfall: 1.25,
  cairn: 1.25,
  glade: 1.25,
  claw: 1.25,
};
export function updateMob(en, dt) {
  if (!en.fieldLevel && en.hp > 0 && !en.boss && !en.dungeonBoss && !en.rare && !en.guardId && !en.cacheGuard) {
    const hx = en.homeX ?? en.x,
      hy = en.homeY ?? en.y,
      level = depth(hx, hy) < 1 ? 7 : (districtAt(hx, hy)?.level ?? (wildScale[regionAt(hx, hy).id] || 1));
    en.fieldLevel = level;
    if (level > 1 && en.max < 240) {
      const hp = Math.round(en.max * level);
      en.hp = Math.ceil((en.hp * hp) / en.max);
      en.max = hp;
      const base =
        en.damage ??
        (en.range
          ? en.kind === 'skeletonArcher'
            ? 12
            : en.kind === 'demonArcher'
              ? 15
              : 9
          : en.kind === 'brute' || en.kind === 'boneguard'
            ? 18
            : 12);
      en.damage = Math.round(base * (1 + (level - 1) * 0.31));
    }
  }
  if (en.hp <= 0) {
    if (en.respawn > 0) {
      en.respawn -= dt;
      if (en.respawn <= 0) {
        en.hp = en.max;
        en.x = en.homeX;
        en.y = en.homeY;
        en.rewarded = false;
        en.shotCd = en.range ? (en.kind === 'skeletonArcher' ? 1.9 : 1.6) : 0;
        en.ai.state = 'idle';
        en.ai.returnX = null;
        en.ai.returnY = null;
        en.patrolIndex = en.homePatrolIndex;
        burst(en.x, en.y, en.rare ? '#ffd36d' : '#9d7bbd', en.rare ? 18 : 8);
      }
    }
    return;
  }
  en.hit = Math.max(0, en.hit - dt);
  en.slow = Math.max(0, (en.slow || 0) - dt);
  const d = Math.hypot(player.x - en.x, player.y - en.y),
    ai = en.ai,
    unseen =
      player.stealthUntil > state.time ||
      unreachable() ||
      inCity(player.x, player.y) ||
      Math.hypot(player.x - campfire.x, player.y - campfire.y) < 218;
  // State transitions are shared by every mob type. Behaviour-specific movement
  // is kept below, so new mob archetypes can plug into the same leash lifecycle.
  if (ai.state === 'idle' && d < ai.aggroRadius && !unseen) {
    ai.state = 'combat';
    ai.returnX = en.x;
    ai.returnY = en.y;
    ai.returnPatrolIndex = en.patrolIndex;
  }
  if (
    ai.state === 'combat' &&
    (unseen || d > ai.leashDistance || Math.hypot(en.x - ai.returnX, en.y - ai.returnY) > ai.leashDistance * 1.25)
  ) {
    ai.state = 'return';
  }
  if (ai.state === 'return') {
    const rx = ai.returnX ?? en.homeX,
      ry = ai.returnY ?? en.homeY,
      rd = Math.hypot(rx - en.x, ry - en.y);
    if (rd < 10) {
      ai.state = 'idle';
      ai.returnX = null;
      ai.returnY = null;
      if (en.patrol) en.patrolIndex = ai.returnPatrolIndex ?? en.homePatrolIndex;
    } else {
      steerMob(
        en,
        ((rx - en.x) / (rd || 1)) * en.speed * ai.returnSpeed * dt,
        ((ry - en.y) / (rd || 1)) * en.speed * ai.returnSpeed * dt,
      );
    }
  } else if (ai.state === 'combat') {
    const combatSpeed = en.speed * ai.combatSpeed * (en.slow > 0 ? 0.42 : 1);
    if (en.range) {
      en.shotCd = Math.max(0, (en.shotCd || 0) - dt);
      if (d < en.range * 0.72) {
        steerMob(en, ((en.x - player.x) / (d || 1)) * combatSpeed * dt, ((en.y - player.y) / (d || 1)) * combatSpeed * dt);
      } else if (d > en.range * 1.08) {
        steerMob(en, ((player.x - en.x) / (d || 1)) * combatSpeed * dt, ((player.y - en.y) / (d || 1)) * combatSpeed * dt);
      }
      if (d < en.range + 90 && en.shotCd <= 0) {
        const ax = (player.x - en.x) / (d || 1),
          ay = (player.y - en.y) / (d || 1),
          v = en.kind === 'skeletonArcher' ? 245 : 210;
        enemyShots.push(
          spawnHazard({
            x: en.x,
            y: en.y,
            vx: ax * v,
            vy: ay * v,
            life: 2.4,
            r: en.rare ? 7 : 6,
            damage: en.damage ?? (en.kind === 'skeletonArcher' ? 12 : en.kind === 'demonArcher' ? 15 : 9),
          }),
        );
        en.shotCd = en.kind === 'skeletonArcher' ? 2.15 : 1.75;
      }
    } else {
      const goal = onGround(en) ? wayTo(en, player) : player,
        gd = Math.hypot(goal.x - en.x, goal.y - en.y) || 1;
      steerMob(en, ((goal.x - en.x) / gd) * combatSpeed * dt, ((goal.y - en.y) / gd) * combatSpeed * dt);
    }
  } else if (en.patrol) {
    const wp = en.patrol[en.patrolIndex],
      pd = Math.hypot(wp.x - en.x, wp.y - en.y);
    if (pd < 12) en.patrolIndex = (en.patrolIndex + 1) % en.patrol.length;
    else steerMob(en, ((wp.x - en.x) / (pd || 1)) * en.speed * 0.72 * dt, ((wp.y - en.y) / (pd || 1)) * en.speed * 0.72 * dt);
  }
  if (ai.state === 'combat' && d < en.r + player.r + 4 && player.inv <= 0 && !en.range) {
    hurtPlayer(
      en.damage ?? (en.rare ? 22 : en.kind === 'brute' || en.kind === 'boneguard' ? 18 : 12),
      0.65,
      8,
      'YOU WERE HIT',
      false,
    );
  }
}
