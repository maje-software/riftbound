// Draw the yard beneath the fighters, with a lowered flag and dark brazier after the last kill.
import { NET, toldOf } from '../core/session.js';
import { player } from '../core/state.js';
import { terrainZ } from '../world/elevation.js';
import { enemies } from '../world/map.js';
import { outposts } from '../world/outposts.js';
import { ctx } from './canvas.js';
import { drawStockade } from './stockade.js';

// A guest knows only the soldiers near it. A camp farther away looks as it did when it was last near, and manned before that.
const foundCleared = new Set();
function cleared(site) {
  if (NET.role !== 'guest') return site.squad?.every((e) => e.hp <= 0);
  if (toldOf(site, player, 200)) {
    if (enemies.some((e) => e.outpost === site.id && e.hp > 0)) foundCleared.delete(site.id);
    else foundCleared.add(site.id);
  }
  return foundCleared.has(site.id);
}
export function drawOutposts(visible) {
  for (const site of outposts) {
    if (!visible(site.x, site.y, 350)) continue;
    ctx.save();
    ctx.translate(0, -terrainZ(site.x, site.y));
    drawStockade({ ...site, cleared: cleared(site) });
    ctx.restore();
  }
}
