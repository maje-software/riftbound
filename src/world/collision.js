// Solid objects grid, rock lookup, moving with collision.
import { DUNGEON_BOUNDS, OVERWORLD_WIDTH, collisionCell, collisionGrid, world } from '../core/constants.js';
import { player } from '../core/state.js';
import { buildingSolids, caveSolid, mountainSolids, obstacles, trees } from './map.js';

function indexSolid(o, minX, minY, maxX, maxY) {
  for (let cy = Math.floor(minY / collisionCell); cy <= Math.floor(maxY / collisionCell); cy++)
    for (let cx = Math.floor(minX / collisionCell); cx <= Math.floor(maxX / collisionCell); cx++) {
      const key = cy * 128 + cx;
      let bucket = collisionGrid.get(key);
      if (!bucket) collisionGrid.set(key, (bucket = []));
      bucket.push(o);
    }
}
// Rocks are soft terrain, never solid blockers. Index by center for inexpensive player probes.
const rockGrid = new Map();
export function onRock(x, y, r = player.r) {
  const cx = Math.floor(x / collisionCell),
    cy = Math.floor(y / collisionCell);
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const b = rockGrid.get((cy + j) * 128 + cx + i);
      if (!b) continue;
      for (const o of b) {
        const dx = x - o.x,
          dy = y - o.y,
          rr = o.r + r * 0.55;
        if (dx * dx + dy * dy < rr * rr) return true;
      }
    }
  return false;
}
export function collides(x, y, r) {
  if (x < r || y < r || x > world.w - r || y > world.h - r) return true;
  if (x + r > OVERWORLD_WIDTH) {
    const b = DUNGEON_BOUNDS;
    return x - r < b.left || x + r > b.right || y - r < b.top || y + r > b.bottom;
  }
  for (let cy = Math.floor((y - r) / collisionCell); cy <= Math.floor((y + r) / collisionCell); cy++)
    for (let cx = Math.floor((x - r) / collisionCell); cx <= Math.floor((x + r) / collisionCell); cx++) {
      const bucket = collisionGrid.get(cy * 128 + cx);
      if (!bucket) continue;
      for (const o of bucket) {
        if (o.w !== undefined) {
          if (x + r > o.x && x - r < o.x + o.w && y + r > o.y && y - r < o.y + o.h) return true;
        } else {
          const dx = x - o.x,
            dy = y - o.y,
            rr = r + o.r;
          if (dx * dx + dy * dy < rr * rr) return true;
        }
      }
    }
  return false;
}
export function moveEntity(e, dx, dy) {
  if (!collides(e.x + dx, e.y, e.r || 12)) e.x += dx;
  if (!collides(e.x, e.y + dy, e.r || 12)) e.y += dy;
}

// Runs once at startup, called by main.js.
export function setupCollision() {
  for (const o of obstacles) {
    const key = Math.floor(o.y / collisionCell) * 128 + Math.floor(o.x / collisionCell);
    let bucket = rockGrid.get(key);
    if (!bucket) rockGrid.set(key, (bucket = []));
    bucket.push(o);
  }
  for (const t of trees) {
    const r = t.r * 0.55;
    indexSolid({ x: t.x, y: t.y, r }, t.x - r, t.y - r, t.x + r, t.y + r);
  }
  for (const b of [...buildingSolids, ...mountainSolids, caveSolid]) indexSolid(b, b.x, b.y, b.x + b.w, b.y + b.h);
}
