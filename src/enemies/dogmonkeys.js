// Possessed Dogmonkey waves.
import { PLAYER_WALK_SPEED, world } from '../core/constants.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { clamp } from '../core/math.js';
import { simRng } from '../core/seed.js';
import { curSlot, player, state } from '../core/state.js';
import { ritual } from '../encounters/ritual.js';
import { hurtPlayer } from '../player/damage.js';
import { enemies } from '../world/map.js';

export const dogmonkeyConfig = {
  firstWave: 12,
  interval: 26,
  waveSize: 3,
  maxAlive: 6,
  speed: PLAYER_WALK_SPEED * 2,
  hp: 46,
  damage: 9,
};
export function spawnDogmonkeyWave() {
  if (ritual.state === 'defeated') return;
  const live = enemies.reduce((n, e) => n + (e.kind === 'dogmonkey' && e.hp > 0 ? 1 : 0), 0),
    count = Math.min(dogmonkeyConfig.waveSize, dogmonkeyConfig.maxAlive - live);
  if (count <= 0) return;
  const angle = simRng() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const a = angle + (i * Math.PI * 2) / count,
      dist = 380 + simRng() * 140;
    const x = clamp(player.x + Math.cos(a) * dist, 26, world.w - 26),
      y = clamp(player.y + Math.sin(a) * dist, 26, world.h - 26);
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
  toast('POSSESSED DOGMONKEYS · INCOMING');
  gameSfx('wave');
}
export function updateDogmonkey(e, dt) {
  e.hit = Math.max(0, e.hit - dt);
  e.slow = Math.max(0, e.slow - dt);
  e.attackIn = Math.max(0, e.attackIn - dt);
  if (e.arrival > 0) {
    e.arrival = Math.max(0, e.arrival - dt);
    return;
  }
  const dx = player.x - e.x,
    dy = player.y - e.y,
    d = Math.hypot(dx, dy);
  e.face = Math.atan2(dy, dx);
  if (e.windup > 0) {
    e.windup = Math.max(0, e.windup - dt);
    if (e.windup === 0) {
      e.attackIn = 1.25;
      if (d < e.r + player.r + 12 && player.inv <= 0) {
        hurtPlayer(dogmonkeyConfig.damage, 0.55, 5, 'DOGMONKEY BITE');
      }
    }
    return;
  }
  if (d > e.r + player.r + 2) {
    const step = Math.min(d - (e.r + player.r + 2), e.speed * (e.slow > 0 ? 0.42 : 1) * dt);
    e.x = clamp(e.x + (dx / (d || 1)) * step, e.r, world.w - e.r);
    e.y = clamp(e.y + (dy / (d || 1)) * step, e.r, world.h - e.r);
  } else if (e.attackIn <= 0) e.windup = 0.32;
}

// Runs once at startup, called by main.js.
export function setupDogmonkeys() {
  state.dogmonkeyWaveIn = dogmonkeyConfig.firstWave;
}
