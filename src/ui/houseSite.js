// A hint for the two furnished homes. The palette still submits a fresh order at the actual cursor.
import { asPlayer, curSlot, player } from '../core/state.js';
import { canWork, orderAt, preview } from '../player/build.js';
import { tryMove } from '../world/collision.js';
import { keyAt, midX, midY, ROW, shortfall, TILE, tile } from '../world/earthworks.js';
import { blueprints, price, reach } from '../world/plans.js';

const steps = [
  ['north', 0, -TILE],
  ['south', 0, TILE],
  ['west', -TILE, 0],
  ['east', TILE, 0],
];

// Both kits extend one square west, two east, two north and one south of the aim point.
// Every tile centre must be in reach, so check the far corner before trying the full blueprint.
function farthest(x, y) {
  const dx = Math.abs(x + TILE / 2 - player.x);
  const dy = Math.abs(y - TILE / 2 - player.y);
  return Math.hypot(dx + 1.5 * TILE, dy + 1.5 * TILE);
}

function findPlot(op, choices, walk) {
  const clearance = 2 * TILE + (player.r || 14);
  for (const { k, x, y } of choices) {
    if (farthest(x, y) > reach) continue;
    // A projected stand point isn't in the live occupancy list. Keep it outside the walls.
    if (walk && Math.abs(x + TILE / 2 - player.x) < clearance && Math.abs(y - TILE / 2 - player.y) < clearance) continue;
    const order = orderAt(op, x, y);
    if (order.k === k && !preview(order).error) return walk ? { k, x, y, walk } : { k, x, y };
  }
}

function occupied(k) {
  const c = tile(k);
  return c?.level || c?.base || c?.prop || c?.roof;
}

export function houseSite(op, visible) {
  if ((op !== 'cottage' && op !== 'lodge') || !canWork() || shortfall(price(op))) return;
  const center = keyAt(player.x, player.y);
  const radius = Math.ceil(reach / TILE);
  const choices = [];
  for (let j = -radius; j <= radius; j++) {
    for (let i = -radius; i <= radius; i++) {
      const k = center + j * ROW + i;
      const x = midX(k);
      const y = midY(k);
      if (farthest(x, y) > reach + TILE) continue;
      if (blueprints[op].some(({ offset }) => occupied(k + offset))) continue;
      if (visible(x, y)) choices.push({ k, x, y, distance: Math.hypot(x - player.x, y + 2 * TILE - player.y) });
    }
  }
  if (!choices.length) return;
  // Prefer the southern doorstep, where the player can walk straight in after placing the home.
  choices.sort((a, b) => a.distance - b.distance);
  const here = findPlot(op, choices);
  if (here) return here;
  // Check a single walkable step on a detached avatar. asPlayer restores the live context synchronously.
  for (const [walk, dx, dy] of steps) {
    const avatar = { ...player };
    if (tryMove(avatar, player.x + dx, player.y + dy)) continue;
    const next = asPlayer({ ...curSlot, avatar }, () => findPlot(op, choices, walk));
    if (next) return next;
  }
}
