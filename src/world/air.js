// Vertical displacement is shared by the renderer and combat. Support Z remains the floor below the actor.
import { PIT_DEPTH } from './shafts.js';
import { skylights, apronDistance, shelfHeight } from './crossings.js';
import { onGround, groundY } from './layers.js';
import { pocketAt } from '../core/constants.js';
import { wreck } from './tide.js';
import { DRUM_HEIGHT, drumAt } from './disputes.js';
import { CLASS_DEFS } from '../player/classes.js';
// A guest stays airborne until the host takes over swimming. Rounds to zero in movement packets.
export const SPLASH_ALT = 0.001;
export const FALL_TIME = 1.15;
// Heights within a connecting shaft are relative to its own lip, independent of regional terrain.
// A rope brakes at both ends. Preserve the free-fall clock used by wings and ordinary openings.
export const DROP_TIME = 0.64,
  ROPE_TIME = 2.4,
  SHAFT_DEPTH = 192;
// Distance down from the local rim, counting air time above the lower shelf.
// A high fracture admits daylight far below the mainland. The roof closes
// gradually as the approach to a bridge gives way to the deeper galleries.
export function belowDaylight(a) {
  if (a.dive) return Math.max(0, a.dive.depth);
  let gap = PIT_DEPTH;
  for (const o of skylights) {
    if (!o.cut) continue;
    const t = Math.min(1, apronDistance(o, a.x, groundY(a.y)) / 1080);
    gap = Math.min(gap, SHAFT_DEPTH + (PIT_DEPTH - SHAFT_DEPTH) * t * t * (3 - 2 * t));
  }
  return gap + shelfHeight - (a.z || 0) - liftOf(a);
}
export const dropDepth = (t) => SHAFT_DEPTH * Math.min(1, t / DROP_TIME) ** 2;
export function advanceShaft(a, now) {
  if (a.dive) a.fallT = Math.max(0.001, DROP_TIME * Math.sqrt(shaftDepth(a)));
  else if (a.rising) a.fallT = Math.max(0.001, DROP_TIME * Math.sqrt(1 - a.rising.t));
  else a.fallT = shaftTime(a, now);
}
function shaftTime(a, now) {
  if (!a.ropeRide) return Math.max(0.001, Math.min(DROP_TIME, DROP_TIME + now - a.shaftUntil));
  const t = Math.min(1, Math.max(0, 1 + (now - a.shaftUntil) / ROPE_TIME));
  // Invert the parabolic drop, so every existing height query sees the same eased descent.
  return Math.max(0.001, DROP_TIME * t * Math.sqrt(3 - 2 * t));
}
export const shaftDepth = (a) => (a.dive ? Math.max(0, a.dive.depth / PIT_DEPTH) : dropDepth(a.fallT || 0) / SHAFT_DEPTH);
// One ballistic arc in world units. Keep support untouched for ledges, upper decks and target picking.
export const canFlip = (a) => !a.mount && !!CLASS_DEFS[a.classId]?.flips;
export const JUMP_TIME = 0.58;
export const LAND_TIME = 0.19; // the knees give way for this long after a jump
// Start on the accepted floor, never on a height reported by another client.
// Stacked decks and authored encounter jumps keep their own support rules.
export const MAX_JUMP_TIME = 0.86;
const peak = 122;
export function launchJump(a) {
  const realm = pocketAt(a.x, a.y);
  if (a.surfaceId || (realm && (realm !== 'tide' || wreck(a)))) delete a.jumpZ;
  else a.jumpZ = a.z;
}
export function arcZ(a) {
  if (!(a.jumpT > 0) || !Number.isFinite(a.jumpZ)) return -Infinity;
  const t = a.jumpT / JUMP_TIME;
  return a.jumpZ + 4 * peak * t * (1 - t);
}
// Finish the somersault before the boots can touch a high bank. The rest of
// a longer downhill arc is spent reaching for the ground.
export const flipTime = (a) => (Number.isFinite(a.jumpZ) ? 0.41 : JUMP_TIME);
export function jumpHeight(a) {
  // Feet keep travelling on the original parabola while the floor below changes.
  if (a.jumpT > 0 && Number.isFinite(a.jumpZ)) return Math.max(0, arcZ(a) - a.z);
  const f = Math.min(1, (a.jumpT || 0) / JUMP_TIME);
  const height = 164 * f * (1 - f);
  // Blend takeoff and landing heights over the whole leap. Support changes
  // instantly at the rim, so subtract the floor already supplied by terrainZ.
  if (a.drumLaunch) return height + (drumAt(a.x, a.y) ? 0 : DRUM_HEIGHT * (1 - f));
  if (drumAt(a.x, a.y)) return height - DRUM_HEIGHT * (1 - f);
  return height;
}
// High enough for whatever runs along the floor to pass underneath: one height for every wave, pulse and trap in the game.
export const leaps = (a) => jumpHeight(a) > 16;
// How high wings carry somebody at a flying height of 0 to 1. They leave the ground quickly, then climb.
const wingLift = (alt) => 126 * alt + 16 * Math.min(1, alt * 5);
// The other way round: the flying height at which somebody that far above the ground goes on without a jolt.
export const altAt = (lift) => (lift >= wingLift(0.2) ? (lift - 16) / 126 : lift / 206);
export function liftOf(a) {
  if (a.cable) return a.cableRise || 0;
  if (a.dive && a.diveT < 1) return 304 * a.diveT * (1 - a.diveT);
  if (a.dive) return (onGround(a) ? 0 : PIT_DEPTH) - a.dive.depth;
  if (a.shaftUntil) return (onGround(a) ? 0 : SHAFT_DEPTH) - dropDepth(a.fallT || 0);
  if (a.fallT > 0) return -116 * Math.min(1, a.fallT / FALL_TIME) ** 2;
  if (a.jumpT > 0) return jumpHeight(a);
  return wingLift(a.alt || 0);
}
