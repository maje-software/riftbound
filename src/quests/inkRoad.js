// Survey a dry strip of road around a page. Player buildings stay put and never turn the paper into a solid object.
import { closeEnough, groundPoint } from '../combat/altitude.js';
import { collides, freeSpot } from '../world/collision.js';
import { layoutVersion } from '../world/earthworks.js';
import { inWater } from '../world/rivers.js';
const surveys = new WeakMap();

function vacant(x, y, r = 27) {
  return !collides(x, y, r) && !inWater(x, y, r);
}
function site(q, step) {
  const [x, y] = step.at;
  // Keep the approach clear for a ram or shock, and the landing clear for Blink.
  const dir = q.rank === 3 ? -1 : 1;
  const start = step.art === 'ram' ? -158 : step.art === 'quake' ? -94 : 0;
  const end = step.art === 'blink' ? 175 : 0;
  const span = step.art === 'send' ? 98 : step.motion === 'pair' ? 56 : step.motion ? 90 : 0;
  function inspect(u, v) {
    if (!vacant(u, v)) return;
    const centre = groundPoint(u, v);
    const width = step.motion === 'sway' ? 45 : 24;
    for (let i = Math.min(-span, start); i <= Math.max(span, end); i += 17) {
      const px = u + i * dir;
      if (!vacant(px, v, width)) return;
      if (!closeEnough(centre, groundPoint(px, v), Math.abs(i) + 12, 'area')) return;
    }
    return centre;
  }
  // First move perpendicular to the route, preserving the distance between the plates.
  for (const dx of [0, -75, 75, -150, 150, -240, 240])
    for (const dy of [0, -66, 66, -124, 124, -196, 196, -264, 264]) {
      const centre = inspect(x + dx, y + dy);
      if (centre) return centre;
    }
  // An unusually built-up game still has the same ordinary collision escape as a gatherable item.
  const p = freeSpot(x, y, 28);
  return groundPoint(p.x, p.y);
}
export function inkSite(q, step) {
  const old = surveys.get(step);
  // Do not retain stale support when the host rebuilds the road.
  if (old?.version === layoutVersion) return old.base;
  const base = site(q, step);
  surveys.set(step, { version: layoutVersion, base });
  return base;
}
