// Movement prediction for bosses: where will this player be in a moment, if they keep going? Only on the host.
import { PLAYER_WALK_SPEED } from '../core/constants.js';
import { alivePlayers } from '../core/party.js';
import { state } from '../core/state.js';

const EVERY = 0.1; // seconds between two looks at a player
const seen = new WeakMap(); // avatar -> { x, y (last tick), fromX, fromY, t, vx, vy }

// From the update of every fight that uses ahead(). Two of them may run in the same tick: only the first one counts.
let watched = -1;
export function watchPlayers(dt) {
  if (watched === state.time) return;
  watched = state.time;
  for (const { avatar: a } of alivePlayers()) {
    const w = seen.get(a);
    if (!w || Math.hypot(a.x - w.x, a.y - w.y) > 60) {
      seen.set(a, { x: a.x, y: a.y, fromX: a.x, fromY: a.y, t: 0, vx: 0, vy: 0 }); // new here, or teleported
      continue;
    }
    w.x = a.x;
    w.y = a.y;
    if ((w.t += dt) < EVERY) continue;
    // A dash counts as walking: nobody keeps dashing.
    const speed = Math.hypot(a.x - w.fromX, a.y - w.fromY) / w.t,
      k = Math.min(1, PLAYER_WALK_SPEED / (speed || 1)) / w.t;
    w.vx += ((a.x - w.fromX) * k - w.vx) * 0.7;
    w.vy += ((a.y - w.fromY) * k - w.vy) * 0.7;
    Object.assign(w, { fromX: a.x, fromY: a.y, t: 0 });
  }
}
// Never outside the arena: nobody can run through its wall.
export function ahead(a, seconds, arena) {
  const w = seen.get(a),
    x = a.x + (w?.vx || 0) * seconds,
    y = a.y + (w?.vy || 0) * seconds,
    d = Math.hypot(x - arena.x, y - arena.y),
    k = Math.min(1, Math.max(arena.r - 25, Math.hypot(a.x - arena.x, a.y - arena.y)) / (d || 1));
  return { x: arena.x + (x - arena.x) * k, y: arena.y + (y - arena.y) * k };
}
