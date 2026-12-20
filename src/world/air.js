// Vertical displacement is shared by the renderer and combat. Support Z remains the floor below the actor.
export const FALL_TIME = 1.15;
export function liftOf(a) {
  if (a.fallT > 0) return -116 * Math.min(1, a.fallT / FALL_TIME) ** 2;
  const h = a.alt || 0;
  return 126 * h + 16 * Math.min(1, h * 5);
}
