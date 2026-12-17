// The Rift Warden (main quest boss): defeat and rewards. Its movement is in core/update.
import { gameSfx, toast } from '../core/events.js';
import { forEachParticipant } from '../core/party.js';
import { bossRelic } from '../items/gear.js';
import { gainXp } from '../player/progress.js';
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
