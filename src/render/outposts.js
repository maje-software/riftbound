// Draw the yard beneath the fighters, with a lowered flag and dark brazier after the last kill.
import { NET } from '../core/session.js';
import { terrainZ } from '../world/elevation.js';
import { enemies } from '../world/map.js';
import { outposts } from '../world/outposts.js';
import { ctx } from './canvas.js';
import { drawStockade } from './stockade.js';

export function drawOutposts(visible) {
  for (const site of outposts) {
    if (!visible(site.x, site.y, 350)) continue;
    const cleared =
      NET.role === 'guest'
        ? !enemies.some((e) => e.outpost === site.id && e.hp > 0)
        : site.squad?.every((e) => e.hp <= 0);
    ctx.save();
    ctx.translate(0, -terrainZ(site.x, site.y));
    drawStockade({ ...site, cleared });
    ctx.restore();
  }
}
