// Track the visible descent off short cliffs separately from collision support and combat altitude.
const tracks = new WeakMap();
export const descending = (a) => tracks.get(a)?.lift || 0;
export const settling = (a) => tracks.get(a)?.land || 0;
export function followCliff(a, now) {
  let m = tracks.get(a);
  if (!m) tracks.set(a, (m = { lift: 0, land: 0, velocity: 0 }));
  const dt = now - m.time;
  if (dt === 0 && m.tp === a.tp) return;
  const z = a.z || 0,
    drop = m.z - z;
  const walking =
    dt > 0 &&
    dt < 0.24 &&
    a.tp === m.tp &&
    Math.hypot(a.x - m.x, a.y - m.y) < 96 &&
    !a.surfaceId &&
    !a.jumpT &&
    !a.alt &&
    !a.fallT &&
    !a.voyage &&
    !a.swimming &&
    a.hp > 0;
  if (!walking) {
    m.lift = m.land = m.velocity = 0;
  } else {
    m.land = Math.max(0, m.land - dt);
    if (m.lift || (drop > 4 && drop > 0.62 * Math.hypot(a.x - m.x, a.y - m.y))) {
      // Accumulate the full height as the feet cross the short ramp at the lip.
      m.lift = Math.min(170, Math.max(0, m.lift + drop - m.velocity * dt - 760 * dt * dt));
      m.velocity += 1520 * dt;
      if (!m.lift) {
        if (m.velocity > 185) m.land = 0.16;
        m.velocity = 0;
      }
    }
  }
  m.time = now;
  m.tp = a.tp;
  m.z = z;
  m.x = a.x;
  m.y = a.y;
}
