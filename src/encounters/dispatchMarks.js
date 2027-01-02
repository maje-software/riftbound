// Geometry shared by the three road guardians, the ground painter and the guest's local dodge check.
import { canReach } from '../combat/altitude.js';
import { advanceMark, alreadyHit, hitOnce, spawnHazard } from '../combat/hazards.js';
import { clamp, segmentHitsCircle } from '../core/math.js';
import { forEachHittable } from '../core/party.js';
import { player } from '../core/state.js';
import { hurtPlayer } from '../player/damage.js';
import { leaps } from '../world/air.js';

export const roadMarks = [];
export const third = (Math.PI * 2) / 3;
export const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function place(p, kind, wait, lasts, damage, shape) {
  roadMarks.push(spawnHazard({ x: p.x, y: p.y, kind, age: 0, wait, lasts, damage, ...shape }));
}
// A shutter locks just before the flash. Only the passing searchlights keep turning during the hit window.
export function lightTurn(h) {
  const progress = h.kind === 'flash' ? clamp(h.age / (h.wait - 0.64), 0, 1) : clamp((h.age - h.wait) / h.lasts, 0, 1);
  return h.a + h.turn * progress;
}
// The spool rolls back along its track. There is just one impact per victim on this cast.
export function rollerAt(h) {
  const fraction = 1 - Math.abs(1 - 2 * clamp((h.age - h.wait) / h.lasts, 0, 1));
  return { x: h.x + (h.x2 - h.x) * fraction, y: h.y + (h.y2 - h.y) * fraction };
}

// Ink marks are small on the wire. Rebuild the pen stroke from its two control parameters on each machine.
const penned = new WeakMap();
export function strokeOf(h) {
  if (penned.has(h)) return penned.get(h);
  const path = [];
  const dx = Math.cos(h.a),
    dy = Math.sin(h.a);
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = h.length * t;
    const y = Math.sin(t * Math.PI * 2) * h.bend;
    path.push({ x: h.x + dx * x - dy * y, y: h.y + dy * x + dx * y });
  }
  penned.set(h, path);
  return path;
}
const onStroke = (a, b, p, r) => segmentHitsCircle(a.x, a.y, b.x, b.y, p.x, p.y, r);
export function covers(h, p) {
  switch (h.kind) {
    case 'hook':
      return onStroke(h, { x: h.x2, y: h.y2 }, p, h.r);
    case 'reel':
      return near(rollerAt(h), p) <= h.r;
    case 'bite':
      return near(h, p) <= h.r && Math.cos(Math.atan2(p.y - h.y, p.x - h.x) - h.a) >= Math.cos(h.arc);
    case 'flash':
    case 'beam': {
      const d = near(h, p);
      if (d > h.r) return false;
      const inside = Math.cos(3 * (Math.atan2(p.y - h.y, p.x - h.x) - lightTurn(h))) >= Math.cos(3 * h.arc);
      return h.kind === 'flash' ? d < h.hub || !inside : d >= h.hub && inside;
    }
    case 'ink': {
      if (near(h, p) > h.length + h.r + Math.abs(h.bend)) return false;
      const path = strokeOf(h);
      for (let i = 1; i < path.length; i++) if (onStroke(path[i - 1], path[i], p, h.r)) return true;
      return false;
    }
    case 'seal':
    case 'shard':
      return near(h, p) <= h.r;
    default:
      return false;
  }
}

const names = {
  hook: 'GARROTE',
  reel: 'FLYING SPOOL',
  bite: 'BRASS JAWS',
  flash: 'WHITEOUT',
  beam: 'WATCHLIGHT',
  shard: 'SHATTERED LENS',
  ink: 'WET INK',
  seal: 'DEAD LETTER',
};
const continuous = new Set(['beam', 'ink', 'reel']);
function touch(h) {
  if (player.inv > 0 || (h.kind !== 'ink' && alreadyHit(h))) return;
  if ((h.kind === 'hook' || h.kind === 'ink' || h.kind === 'reel') && leaps(player)) return;
  if (!covers(h, player)) return;
  // Ink lies on the ground along its full length. A hill between the writer and the stain does not erase it.
  if (h.kind !== 'ink' && !canReach(h, player, 'area')) return;
  if (h.kind === 'ink' || hitOnce(h)) hurtPlayer(h.damage, h.kind === 'ink' ? 0.93 : 0.59, 4, names[h.kind]);
}
export function advanceDispatch(dt, inside) {
  for (let i = roadMarks.length - 1; i >= 0; i--) {
    const h = roadMarks[i];
    const warning = h.age < h.wait;
    advanceMark(h, dt);
    if (h.age < h.wait) continue;
    if (h.damage && (warning || continuous.has(h.kind))) {
      forEachHittable(() => {
        if (inside(player)) touch(h);
      });
      // A lethal hit may have cleared the encounter and its marks.
      if (!roadMarks.length) return;
    }
    if (h.age >= h.wait + h.lasts) roadMarks.splice(i, 1);
  }
}
