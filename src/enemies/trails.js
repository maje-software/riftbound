// Terrain sight and short, host-only memories for wild hunters beyond the starting wards.
import { canReach, heightOf } from '../combat/altitude.js';
import { pocketAt } from '../core/constants.js';
import { emit } from '../core/events.js';
import { player, state } from '../core/state.js';
import { tryMove } from '../world/collision.js';
import { inStartingZone } from '../world/dawnGate.js';
import { onGround } from '../world/layers.js';
import { ordinary } from './kinds.js';

const families = {
  stalker: 'pack',
  moorStalker: 'pack',
  mossStalker: 'pack',
  prairieProwler: 'pack',
  lynxProwler: 'pack',
  archer: 'marksman',
  skeletonArcher: 'marksman',
  boneguard: 'sentinel',
  brute: 'sentinel',
};
const limit = { pack: 2.45, marksman: 1.85, sentinel: 1.35 };
const trails = new WeakMap();

// Cache by observer AND target. A closer player behind a ridge must not cause us to
// recheck both rays every simulation tick. A leap or teleport invalidates the sample.
function sample(e) {
  const family = e.postHunter && e.kind === 'ashStalker' ? 'pack' : families[e.kind];
  if (
    !family ||
    e.rare ||
    e.duty ||
    e.figThief ||
    !onGround(e) ||
    pocketAt(e.x, e.y) ||
    !ordinary(e) ||
    inStartingZone(e.homeX ?? e.x, e.homeY ?? e.y)
  )
    return;
  let trail = trails.get(e);
  if (!trail) {
    trail = { family, views: new WeakMap(), cueAt: 0 };
    trails.set(e, trail);
  }
  let view = trail.views.get(player);
  if (!view) {
    view = {};
    trail.views.set(player, view);
  }
  if (
    !(state.time < view.until) ||
    view.tp !== player.tp ||
    Math.abs(view.x - player.x) > 24 ||
    Math.abs(view.y - player.y) > 24 ||
    Math.abs(view.z - heightOf(player)) > 16 ||
    Math.abs(view.ex - e.x) > 24 ||
    Math.abs(view.ey - e.y) > 24 ||
    Math.abs(view.ez - heightOf(e)) > 16
  ) {
    view.clear = canReach(e, player, 'shot');
    view.until = state.time + 0.1;
    view.tp = player.tp;
    view.x = player.x;
    view.y = player.y;
    view.z = heightOf(player);
    view.ex = e.x;
    view.ey = e.y;
    view.ez = heightOf(e);
  }
  return view;
}
export function behindCover(e) {
  return sample(e)?.clear === false;
}
export function loseTrail(e) {
  trails.delete(e);
  if (e.search) e.search = null;
}

// Choose a side once on losing sight. Probe with the same steps as a creature's
// feet, never teleport or route through a wall. Prefer a clean ray to the last
// known position. No access to the player's new position when planning a search.
function vantage(e, last, face) {
  const side = (Math.floor(e.homeX ?? e.x) + (e.ai.volleyNumber || 0)) % 2 ? 1 : -1;
  let best;
  for (const distance of [92, 52]) {
    for (const dir of [side, -side]) {
      const x = e.x - Math.sin(face) * dir * distance,
        y = e.y + Math.cos(face) * dir * distance;
      const scout = { x: e.x, y: e.y, z: e.z, r: e.r, surfaceId: e.surfaceId };
      if (tryMove(scout, x, y)) continue;
      if (canReach(scout, last, 'shot')) return scout;
      best ??= scout;
    }
  }
  return best;
}
function investigate(e, t) {
  const { family } = t;
  const last = t.last || e;
  const face = Math.atan2(last.y - e.y, last.x - e.x);
  const at = state.time,
    until = at + limit[family];
  e.search = { at, until, face, family };
  if (family === 'marksman') t.to = vantage(e, last, face);
  else if (family === 'pack') t.to = t.last;
  // Only this small visual cue and one sound cross the wire. A pack losing
  // sight together shares the local mixer's limit for this sound.
  if (at >= t.cueAt) {
    t.cueAt = at + 3;
    emit({ type: 'sfx', name: 'lostTrail', kind: family, x: e.x, y: e.y });
  }
}

// A committed blow or arrow finishes first. A visible hero ends the search
// immediately. Returning to spawn clears both memory and any remaining pose.
export function searchGround(e, step, chase) {
  const view = sample(e);
  if (!view) {
    if (e.search) loseTrail(e);
    return false;
  }
  const t = trails.get(e);
  if (view.clear) {
    if (e.search) e.search = null;
    const last = (t.last ??= {});
    last.x = view.x;
    last.y = view.y;
    last.z = view.z;
    return false;
  }
  if (!e.search) investigate(e, t);
  if (state.time >= e.search.until) {
    e.ai.state = 'return';
    return true;
  }
  if (t.to && Math.hypot(e.x - t.to.x, e.y - t.to.y) > 9) chase(e, t.to, step);
  return true;
}
