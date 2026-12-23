// Cows: wandering and grazing, fighting back with a telegraphed kick, being hit, stunned and slowed like any creature.
import { canReach, spaceDistance } from '../combat/altitude.js';
import { world } from '../core/constants.js';
import { addDamageNumber, burst, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { simRng } from '../core/seed.js';
import { player } from '../core/state.js';
import { spawnLoot } from '../items/loot.js';
import { criticalDamage } from '../player/combat.js';
import { hurtPlayer } from '../player/damage.js';
import { receiveHealing } from '../player/healing.js';
import { killXp } from '../player/progress.js';
import { setSupport } from '../world/elevation.js';
import { collides, moveEntity } from '../world/collision.js';

export function damageCow(cow, amount) {
  if (cow.hp <= 0) return;
  amount = criticalDamage(amount);
  const dealt = Math.max(0, Math.min(cow.hp, amount));
  cow.hp = Math.max(0, cow.hp - amount);
  cow.hit = 0.18;
  // Cows are neutral until directly harmed; then they defend themselves.
  if (cow.ai.state === 'neutral') {
    cow.ai.state = 'combat';
    cow.ai.returnX = cow.x;
    cow.ai.returnY = cow.y;
  }
  cow.roamTimer = 0;
  cow.goalX = cow.x;
  cow.goalY = cow.y;
  if (dealt > 0) {
    addDamageNumber({ x: cow.x, y: cow.y - 31, text: String(Math.round(dealt)), life: 0.62, max: 0.62, vy: -42, flash: 0.12 });
  }
  burst(cow.x, cow.y - 8, '#f1dfbd', 5);
  if (cow.hp <= 0 && cow.kind === 'rabbit') {
    // The warren owns its respawn timer. No cattle loot, milk or heal for a rabbit.
    if (!cow.rewarded) killXp(cow, 1);
    cow.rewarded = true;
    return;
  }
  if (cow.hp <= 0) {
    cow.hp = 0;
    if (!cow.rewarded) {
      cow.rewarded = true;
      killXp(cow);
      spawnLoot({ kind: 'prairieProwler', x: cow.x, y: cow.y });
      receiveHealing(5);
      burst(player.x, player.y, '#8bffbd', 7);
    }
    cow.respawn = cow.respawnDelay;
    cow.ai.state = 'neutral';
    cow.ai.returnX = null;
    cow.ai.returnY = null;
    toast('COW DOWN · +5 VITALITY (UP TO MAX)');
  }
}
// Somewhere near home that it can walk to in a straight line.
function pickGoal(cow) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const a = simRng() * Math.PI * 2,
      range = 30 + simRng() * cow.roamRadius;
    const gx = clamp(cow.homeX + Math.cos(a) * range, cow.r + 2, world.w - cow.r - 2);
    const gy = clamp(cow.homeY + Math.sin(a) * range, cow.r + 2, world.h - cow.r - 2);
    let clear = true,
      steps = Math.max(2, Math.ceil(Math.hypot(gx - cow.x, gy - cow.y) / 12));
    for (let n = 1; n <= steps; n++) {
      const f = n / steps;
      if (collides(cow.x + (gx - cow.x) * f, cow.y + (gy - cow.y) * f, cow.r)) {
        clear = false;
        break;
      }
    }
    if (clear) {
      cow.goalX = gx;
      cow.goalY = gy;
      return;
    }
  }
  cow.goalX = cow.x;
  cow.goalY = cow.y;
}
// Whoever is this close to its middle when it kicks is hit. Its warning ring is drawn that large (render/creatures.js).
export const kickReach = (cow, hero) => cow.r + hero.r + 18;
export function updateCow(cow, dt) {
  if (cow.kind === 'rabbit') return; // tickBurrows manages neutral rabbits as groups.
  cow.interactPulse = Math.max(0, (cow.interactPulse || 0) - dt);
  if (cow.hp <= 0) {
    if (cow.respawn > 0) {
      cow.respawn -= dt;
      if (cow.respawn <= 0) {
        cow.hp = cow.max;
        cow.rewarded = false;
        cow.x = cow.homeX;
        cow.y = cow.homeY;
        setSupport(cow);
        cow.ai.state = 'neutral';
        cow.ai.returnX = null;
        cow.ai.returnY = null;
        cow.roamTimer = 1;
        burst(cow.x, cow.y, '#f1dfbd', 8);
      }
    }
    return;
  }
  // Like every other creature: stunned cows stand still, slowed ones move at half speed.
  if (cow.stun > 0) {
    cow.windup = 0;
    return;
  }
  const d = spaceDistance(cow, player),
    ai = cow.ai,
    pace = cow.slow > 0 ? 0.5 : 1;
  cow.kickCd = Math.max(0, (cow.kickCd || 0) - dt);
  if (
    ai.state === 'combat' &&
    (d > ai.leashDistance || Math.hypot(cow.x - ai.returnX, cow.y - ai.returnY) > ai.leashDistance * 1.25)
  )
    ai.state = 'return';
  if (ai.state === 'return') {
    const rx = ai.returnX ?? cow.homeX,
      ry = ai.returnY ?? cow.homeY,
      rd = Math.hypot(rx - cow.x, ry - cow.y);
    if (rd < 10) {
      ai.state = 'neutral';
      ai.returnX = null;
      ai.returnY = null;
      cow.roamTimer = 1.5;
    } else {
      const step = cow.speed * 1.4 * pace * dt;
      cow.facing = Math.atan2(ry - cow.y, rx - cow.x);
      moveEntity(cow, ((rx - cow.x) / rd) * step, ((ry - cow.y) / rd) * step);
    }
  } else if (ai.state === 'combat') {
    const reach = cow.r + player.r + 10; // so close it comes before it rears
    cow.facing = Math.atan2(player.y - cow.y, player.x - cow.x);
    if (cow.windup > 0) {
      // It rears for a moment (drawn with a red ring), then kicks whoever is still in reach.
      cow.windup -= dt;
      if (cow.windup <= 0) {
        cow.windup = 0;
        cow.kickCd = 1.5;
        if (d < kickReach(cow, player) && player.inv <= 0 && canReach(cow, player, 'melee'))
          hurtPlayer(9, 0.55, 7, 'THE COW KICKS BACK', false);
      }
    } else if (d > reach || !canReach(cow, player, 'melee')) {
      moveEntity(
        cow,
        ((player.x - cow.x) / (d || 1)) * cow.speed * ai.combatSpeed * pace * dt,
        ((player.y - cow.y) / (d || 1)) * cow.speed * ai.combatSpeed * pace * dt,
      );
    } else if (cow.kickCd <= 0) cow.windup = 0.45;
  } else {
    cow.roamTimer -= dt;
    let dx = cow.goalX - cow.x,
      dy = cow.goalY - cow.y,
      distGoal = Math.hypot(dx, dy);
    if (cow.roamTimer <= 0) {
      pickGoal(cow);
      cow.roamTimer = 2.5 + simRng() * 4;
      dx = cow.goalX - cow.x;
      dy = cow.goalY - cow.y;
      distGoal = Math.hypot(dx, dy);
    }
    if (distGoal > 2) {
      const step = Math.min(distGoal, cow.speed * pace * dt),
        vx = (dx / (distGoal || 1)) * step,
        vy = (dy / (distGoal || 1)) * step;
      const bx = cow.x,
        by = cow.y;
      moveEntity(cow, vx, vy);
      const moved = Math.hypot(cow.x - bx, cow.y - by);
      if (moved > 0.1) cow.facing = Math.atan2(cow.y - by, cow.x - bx);
      if (moved < step * 0.45) {
        cow.roamTimer = 0.5 + simRng();
        cow.goalX = cow.x;
        cow.goalY = cow.y;
      }
    }
  }
}
