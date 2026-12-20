// Where the camera stands for a player, and moving it there.
import { liftOf } from '../world/air.js';
import { upper } from '../world/spans.js';
import { focus } from './scout.js';
import { world, pocketAt, MATRIARCH_DEN } from './constants.js';
import { clamp } from './math.js';
import { player } from './state.js';
import { cameraRight } from '../encounters/dungeon.js';
import { H, W, cam } from '../render/canvas.js';
import { layerTop } from '../world/layers.js';

import { MAW_ARENA } from '../world/sanctuary.js';
import { startingBloodAltar } from '../world/map.js';

// Ease over the approach, never chase a moving boss or a projectile with the camera.
// Shared by the local zoom and the click-to-move view. Scouting always uses the requested point.
export function stageWeight(p, area) {
  const site =
    area === 'maw' ? MAW_ARENA : area ? null : Math.abs(p.x - MATRIARCH_DEN.x) < 945 ? MATRIARCH_DEN : startingBloodAltar;
  if (!site || Math.abs(site.x - p.x) > 944 || Math.abs(site.y - p.y) > 944) return 0;
  const v = clamp((944 - Math.hypot(site.x - p.x, site.y - p.y)) / 430, 0, 1);
  return v * v * (3 - 2 * v);
}
export function cameraFor(p) {
  const top = layerTop(p.y);
  // The top-down camera follows physical ground coordinates. Only on very short viewports,
  // leave enough headroom to see a rider on a ledge. The scout camera has no altitude.
  const lift = liftOf(p);
  const headroom = Math.max(0, (p.z || 0) + lift + 103 - H / 2, 0.56 * lift, upper(p.surfaceId) ? (p.z || 0) * 0.58 : 0);
  // Leave room for the bosses' silhouettes and overhead warnings without changing the map scout's centre.
  const realm = p === player && pocketAt(p.x, p.y);
  const eastern = !realm && p === player && p.x > 48000 && p.y < 34000;
  const framing = eastern
    ? Math.min(H * 0.34, (p.z || 0) + H * 0.054)
    : realm && realm !== 'tide'
      ? Math.min(H * 0.15, (p.z || 0) + 86)
      : 0;
  const stage = p === player && !realm ? stageWeight(p, realm) * Math.min(H * 0.142, 78) : 0;
  return {
    x: clamp(p.x - W / 2, 0, Math.max(0, cameraRight() - W)),
    y: clamp(p.y - H / 2 - Math.max(headroom, framing, stage), top, top + Math.max(0, world.h - H)),
  };
}
export function followPlayer() {
  const a = focus();
  Object.assign(cam, cameraFor(a ? { x: a.x, y: a.y + layerTop(player.y) } : player));
}
