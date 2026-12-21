// Controllable parabolic jump. Walking and dashing still obey walls, ledges and the underlying walkable layer.
import { player, state } from '../core/state.js';
import { charging } from './onslaught.js';
import { gameSfx } from '../core/events.js';
import { blood } from '../encounters/blood.js';
import { voidEncounter } from '../encounters/null.js';
import { drumAt } from '../world/disputes.js';
import { setSupport } from '../world/elevation.js';
import { JUMP_TIME } from '../world/air.js';
import { inChasm } from '../world/chasms.js';
import { collides } from '../world/collision.js';
import { fragileGap } from '../world/faults.js';

export function jump() {
  if (!state.started || state.talentsPaused || state.shopOpen || state.dead || state.won) return;
  if (blood.state === 'summoning' || voidEncounter.state === 'summoning') return;
  if (charging() || player.jumpT || player.landT || player.alt || player.fallT || player.dash > 0 || player.mounting) return;
  player.jumpT = 0.001;
  player.drumLaunch = !!drumAt(player.x, player.y);
  player.flipAt = 0;
  state.rockHop = 0;
  gameSfx('springOff');
}

// One boot over the lip is safe. Centre the stance nearby so the collision circle cannot stick to the rim.
function settle(x, y, r) {
  if (!inChasm(x, y, r)) return;
  for (let d = 2; d <= r + 6; d += 2) {
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * i) / 8;
      const u = x + Math.cos(angle) * d,
        v = y + Math.sin(angle) * d;
      if (collides(u, v, r) || fragileGap(u, v, state.time)) continue;
      player.x = u;
      player.y = v;
      return;
    }
  }
}

export function advanceJump(dt) {
  if (player.landT) player.landT = Math.max(0, player.landT - dt);
  if (!player.jumpT || charging()) return; // A midair Charge owns the descent on both the host and the casting client.
  player.jumpT += dt;
  if (player.jumpT < JUMP_TIME) return;
  player.jumpT = player.flipAt = 0;
  player.drumLaunch = false;
  const { x, y, r } = player;
  if (inChasm(x, y) || fragileGap(x, y, state.time)) return; // The next ledge check begins a fall right now.
  const drum = drumAt(x, y, r);
  if (drum) {
    // Settle a rim landing onto the floor, never inside the solid lip.
    const dx = x - drum.x,
      dy = y - drum.y,
      k = Math.max(1, Math.hypot(dx / 62, dy / 28));
    player.x = drum.x + dx / k;
    player.y = drum.y + dy / k;
    setSupport(player);
  }
  settle(x, y, r);
  player.landT = 0.19;
  gameSfx('touchdown');
}
