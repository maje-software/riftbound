// The Rift Warden (main quest boss): movement, defeat and rewards.
import { spawnHazard } from '../combat/hazards.js';
import { BOSS_DAMAGE, BOSS_SHOT_SPEED, far } from '../core/constants.js';
import { gameSfx, toast } from '../core/events.js';
import { forEachParticipant, nearestAlive } from '../core/party.js';
import { asPlayer, enemyShots, player } from '../core/state.js';
import { bossRelic } from '../items/gear.js';
import { hurtPlayer } from '../player/damage.js';
import { gainXp } from '../player/progress.js';
import { moveEntity } from '../world/collision.js';
import { boss } from '../world/map.js';

export function finishWarden() {
  if (boss.defeated) return;
  boss.hp = 0;
  boss.alive = false;
  boss.defeated = true;
  forEachParticipant(boss, () => {
    bossRelic('warden');
    gainXp(8);
    toast('RIFT WARDEN DEFEATED · THE WORLD REMAINS OPEN');
  });
  gameSfx('victory');
}

// He is not in the enemies list: core/update.js calls this directly.
export function updateWarden(dt) {
  if (boss.alive)
    asPlayer(nearestAlive(boss), () => {
      boss.hit = Math.max(0, boss.hit - dt);
      boss.phase += dt;
      let d = Math.hypot(player.x - boss.x, player.y - boss.y);
      let dx = (player.x - boss.x) / (d || 1),
        dy = (player.y - boss.y) / (d || 1);
      if (d > 110) moveEntity(boss, dx * 92 * dt, dy * 92 * dt);
      if (d < boss.r + player.r + 9 && player.inv <= 0) {
        hurtPlayer(24 * BOSS_DAMAGE, 0.8, 11, 'THE WARDEN STRIKES', false);
      }
      if (boss.phase > 1.8) {
        boss.phase = 0;
        enemyShots.push(
          spawnHazard({
            x: boss.x,
            y: boss.y,
            vx: dx * 190 * BOSS_SHOT_SPEED,
            vy: dy * 190 * BOSS_SHOT_SPEED,
            life: 2,
            r: 9,
            damage: 14 * BOSS_DAMAGE,
          }),
        );
      }
    });
}
export const wardenFight = {
  id: 'warden',
  busy: () => boss.alive,
  reset() {
    if (!boss.alive) return;
    boss.alive = false;
    boss.hp = boss.max;
    boss.x = far(3330);
    boss.y = far(2000);
    boss.phase = 0;
  },
  marks: () => (boss.alive ? [[boss.x, boss.y, '#ff577d', 4]] : []),
};
