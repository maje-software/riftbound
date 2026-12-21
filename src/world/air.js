// Vertical displacement is shared by the renderer and combat. Support Z remains the floor below the actor.
import { drumAt } from './disputes.js';
export const FALL_TIME = 1.15;
// One ballistic arc in world units. Keep support untouched for ledges, upper decks and target picking.
export const canFlip = (a) => !a.mount && (a.classId === 'ranger' || a.classId === 'shadowstalker');
export const JUMP_TIME = 0.58;
export function jumpHeight(a) {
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
