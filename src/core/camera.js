// Where the camera stands for a player, and moving it there.
import {liftOf} from '../world/air.js';
import {upper} from '../world/spans.js';
import { focus } from './scout.js';
import { world, pocketAt } from './constants.js';
import { clamp } from './math.js';
import { player } from './state.js';
import { cameraRight } from '../encounters/dungeon.js';
import { H, W, cam } from '../render/canvas.js';
import { layerTop } from '../world/layers.js';

export function cameraFor(p) {
  const top = layerTop(p.y);
  // The top-down camera follows physical ground coordinates. Only on very short viewports,
  // leave enough headroom to see a rider on a ledge. The scout camera has no altitude.
  const lift=liftOf(p);
  const headroom = Math.max(0, (p.z||0) + lift + 103 - H / 2, .56 * lift, upper(p.surfaceId) ? (p.z||0)*.58 : 0);
  // Leave room for the bosses' silhouettes and overhead warnings without changing the map scout's centre.
  const realm = p===player && pocketAt(p.x,p.y);
  const framing=realm&&realm!=='tide'?Math.min(H*.15,(p.z||0)+86):0;
  return {
    x: clamp(p.x - W / 2, 0, Math.max(0, cameraRight() - W)),
    y: clamp(p.y - H / 2 - Math.max(headroom,framing), top, top + Math.max(0, world.h - H)),
  };
}
export function followPlayer() {
  const a = focus();
  Object.assign(cam, cameraFor(a ? { x: a.x, y: a.y + layerTop(player.y) } : player));
}
