// Vertical displacement is shared by the renderer and combat. Support Z remains the floor below the actor.
import { pocketAt } from '../core/constants.js';
import { wreck } from './tide.js';
import { drumAt } from './disputes.js';
export const FALL_TIME = 1.15;
// One ballistic arc in world units. Keep support untouched for ledges, upper decks and target picking.
export const canFlip = (a) => !a.mount && (a.classId === 'ranger' || a.classId === 'shadowstalker');
export const JUMP_TIME = 0.58;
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
  if (a.drumLaunch) return height + (drumAt(a.x, a.y) ? 0 : 45 * (1 - f));
  if (drumAt(a.x, a.y)) return height - 45 * (1 - f);
  return height;
}
export function liftOf(a) {
  if (a.fallT > 0) return -116 * Math.min(1, a.fallT / FALL_TIME) ** 2;
  if (a.jumpT > 0) return jumpHeight(a);
  const h = a.alt || 0;
  return 126 * h + 16 * Math.min(1, h * 5);
}
