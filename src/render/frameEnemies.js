// Share horizontal culling across actor, shadow and pointer passes, after interpolation.
import { enemies } from '../world/map.js';
import { cam, W } from './canvas.js';

const nearby = [];
let active = false, left, right;

export function withFrameEnemies(draw) {
  left = cam.x;
  right = cam.x + W;
  for (const e of enemies) {
    if (!(e.hp > 0)) continue;
    // Include airborne bosses (540), outdoor view rounding (128) and wide hover targets.
    // Do not cull Y here. A high ridge can project a body far above its world position.
    const r = e.r || 24;
    const pad = Math.max(r + 668, 1.5 * r + 10);
    if (e.x + pad >= left && e.x - pad <= right) nearby.push(e);
  }
  active = true;
  try {
    return draw();
  } finally {
    active = false;
    nearby.length = 0;
  }
}

// Direct previews, off-camera queries and input between frames need current world data.
export function frameEnemies(x = cam.x, end = cam.x + W) {
  return active && x >= left && end <= right ? nearby : enemies;
}
