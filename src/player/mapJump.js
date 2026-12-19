// Debug travel resolves on the host, using the chart and collision rules of the acting player.
import { OVERWORLD_WIDTH, pocketAt, world } from '../core/constants.js';
import { burst, gameSfx, toast } from '../core/events.js';
import { player, state } from '../core/state.js';
import { chartKey } from '../core/scout.js';
import { collides } from '../world/collision.js';
import { layerTop, layerOf } from '../world/layers.js';
import { dungeonTeleport } from '../encounters/dungeon.js';

export function mapJump(action) {
  if (!state.started || state.dead || state.won || player.hp <= 0) return;
  const { x, y, chart } = action;
  if (!Number.isFinite(x) || !Number.isFinite(y) || chart !== chartKey()) return;
  const offset = layerTop(player.y),
    pocket = pocketAt(player.x, player.y),
    r = Math.max(14, player.r || 0);
  // Atlas Y is local to this layer. Never accept a coordinate for another dungeon.
  const valid = (a, b) =>
    a >= r &&
    b >= r &&
    b <= world.h - r &&
    a <= (pocket ? world.w : OVERWORLD_WIDTH) - r &&
    layerOf(b + offset) === layerOf(player.y) &&
    pocketAt(a, b + offset) === pocket &&
    !collides(a, b + offset, r + 2);
  for (let d = 0; d <= 500; d += 20) {
    const count = d ? 8 + Math.ceil(d / 6) : 1;
    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count,
        u = x + d * Math.cos(angle),
        v = y + d * Math.sin(angle);
      if (!valid(u, v)) continue;
      burst(player.x, player.y, '#ceb3f3', 12);
      Object.assign(player, { alt: 0, boost: 0, holdFly: 0, flying: false });
      dungeonTeleport(u, v + offset);
      burst(u, v + offset, '#84ffeb', 24);
      gameSfx('spiritRise');
      toast(d ? 'DEBUG · NEAREST SAFE GROUND' : 'DEBUG · MAP JUMP');
      return;
    }
  }
  toast('DEBUG · NO CLEAR LANDING HERE');
}
