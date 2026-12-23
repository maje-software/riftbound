// Possessed Dogmonkey waves.
import { fieldHealth } from './health.js';
import { canReach, spaceDistance } from '../combat/altitude.js';
import { PLAYER_WALK_SPEED, world } from '../core/constants.js';
import { announce, burst, gameSfx } from '../core/events.js';
import { clamp } from '../core/math.js';
import { simRng } from '../core/seed.js';
import { curSlot, player } from '../core/state.js';
import { ritual } from '../encounters/ritual.js';
import { hurtPlayer } from '../player/damage.js';
import { inCity } from '../world/city.js';
import { enemies } from '../world/map.js';
import { inWater } from '../world/rivers.js';
import { strongholdAt } from '../world/strongholds.js';
import { isTrial } from '../world/elevation.js';
import { approach } from './mobs.js';
import { collides, moveEntity } from '../world/collision.js';

export const dogmonkeyConfig = {
  interval: 10,
  waveSize: 3,
  maxAlive: 6,
  speed: PLAYER_WALK_SPEED * 2,
  hp: fieldHealth(46),
  damage: 9,
};
export function spawnDogmonkeyWave() {
  if (!ritual.awake || ritual.state !== 'hunting' || strongholdAt(player.x, player.y)) return;
  const live = enemies.reduce((n, e) => n + (e.kind === 'dogmonkey' && e.hp > 0 ? 1 : 0), 0),
    count = Math.min(dogmonkeyConfig.waveSize, dogmonkeyConfig.maxAlive - live);
  if (count <= 0) return;
  const angle = simRng() * Math.PI * 2;
  let came = 0;
  for (let i = 0; i < count; i++) {
    const a = angle + (i * Math.PI * 2) / count,
      dist = 380 + simRng() * 140;
    let x,
      y,
      dry = false;
    // Walk around the player until the spot is on dry land. If there is none, this one stays away.
    for (let k = 0; k < 16 && !dry; k++) {
      x = clamp(player.x + Math.cos(a + k * 0.4) * dist, 26, world.w - 26);
      y = clamp(player.y + Math.sin(a + k * 0.4) * dist, 26, world.h - 26);
      dry = !collides(x, y, 18) && !inWater(x, y, 18) && !inCity(x, y);
    }
    if (!dry) continue;
    came++;
    const en = {
      kind: 'dogmonkey',
      pid: curSlot.id,
      x,
      y,
      homeX: x,
      homeY: y,
      hp: dogmonkeyConfig.hp,
      max: dogmonkeyConfig.hp,
      r: 18,
      speed: dogmonkeyConfig.speed,
      hit: 0,
      slow: 0,
      phase: simRng() * 6.28,
      arrival: 2,
      attackIn: 0,
      windup: 0,
      face: Math.atan2(player.y - y, player.x - x),
      ai: {
        state: 'combat',
        returnX: x,
        returnY: y,
        aggroRadius: Infinity,
        leashDistance: Infinity,
        combatSpeed: 1,
        returnSpeed: 1,
      },
    };
    enemies.push(en);
    burst(x, y, '#ed557c', 7);
  }
  if (!came) return;
  announce('POSSESSED DOGMONKEYS · INCOMING');
  gameSfx('wave');
}
// Whoever is this close to its middle when it snaps is bitten. Its warning ring is drawn that large (render/creatures.js).
export const biteReach = (e, hero) => e.r + hero.r + 12;
export function updateDogmonkey(e, dt) {
  e.attackIn = Math.max(0, e.attackIn - dt);
  if (e.arrival > 0) {
    e.arrival = Math.max(0, e.arrival - dt);
    return;
  }
  const dx = player.x - e.x,
    dy = player.y - e.y,
    d = spaceDistance(e, player);
  e.face = Math.atan2(dy, dx);
  if (e.windup > 0) {
    e.windup = Math.max(0, e.windup - dt);
    if (e.windup === 0) {
      e.attackIn = 1.25;
      if (d < biteReach(e, player) && player.inv <= 0 && canReach(e, player, 'melee')) {
        hurtPlayer(dogmonkeyConfig.damage, 0.55, 5, 'DOGMONKEY BITE');
      }
    }
    return;
  }
  if (d > e.r + player.r + 2) {
    const step = Math.min(d - (e.r + player.r + 2), e.speed * (e.slow > 0 ? 0.42 : 1) * dt);
    // They leap over trees and rocks, but need the bridges and stay out of Hearthmere.
    const goal = approach(e, player),
      gd = Math.hypot(goal.x - e.x, goal.y - e.y) || 1,
      x = clamp(e.x + ((goal.x - e.x) / gd) * step, e.r, world.w - e.r),
      y = clamp(e.y + ((goal.y - e.y) / gd) * step, e.r, world.h - e.r),
      free = (x, y) => !inWater(x, y) && !inCity(x, y);
    if (isTrial(x, y) || isTrial(e.x, e.y)) return moveEntity(e, x - e.x, y - e.y);
    if (free(x, e.y) || !free(e.x, e.y)) e.x = x;
    if (free(e.x, y) || !free(e.x, e.y)) e.y = y;
  } else if (e.attackIn <= 0 && canReach(e, player, 'melee')) e.windup = 0.32;
}
