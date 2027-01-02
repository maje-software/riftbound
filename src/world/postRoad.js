// Road posts become permanent fast-travel stops when found on foot or unlocked by a delivery.
import { freeSpot } from './collision.js';
import { provinces } from './provinces.js';
import { waypoints } from './waypoints.js';

export const postStops = ['toll', 'ash', 'sleet', 'rime', 'silk', 'moss', 'opal'];
export const postId = (key) => 'courier-' + key;
export const postName = (key) => provinces.find((p) => p.id === key)?.name;
export function installPostRoad() {
  // Install only after generation. Earlier sites and spawned enemies keep their original seeded order.
  for (const key of postStops) {
    const p = provinces.find((p) => p.id === key);
    waypoints.push({ ...freeSpot(p.x, p.y + 42, 36), name: p.name, id: postId(key) });
  }
}

// A marker behind the wall should first lead along the paved centre of the town.
// The east/west street is already open and needs no detour.
export function postDirection(from, at, giver) {
  if (!giver) return;
  const id = giver.split('-local-')[0];
  const p = provinces.find((o) => o.id === id);
  if (!p || !postStops.includes(p.id)) return;
  const dx = from.x - p.x;
  const dy = from.y - p.y;
  const end = at.y - p.y;
  const extent = p.kind === 'town' ? 505 : p.kind === 'village' ? 430 : 320;
  const width = p.kind === 'town' ? 455 : p.kind === 'village' ? 365 : 280;
  if (Math.abs(dx) > 1800 || Math.abs(dy) > 2100) return;
  const centre = { x: p.x, y: p.y + 28 };
  const leaving = Math.abs(end) > extent;
  const side = Math.sign(leaving ? end : dy);
  const gate = { x: p.x, y: p.y + side * extent };
  const close = Math.abs(dx) < width;
  let points;
  if (leaving) {
    if (!close || side * dy > extent - 36 || side * dy < -extent) return;
    points = Math.abs(dx) > 35 && Math.abs(dy) < 90 ? [centre, gate] : [gate];
  } else {
    if (Math.abs(dy) < 76 || (!close && Math.abs(dy) < extent - 65)) return;
    points = side * dy > extent - 40 && Math.abs(dx) > 42 ? [gate, centre] : [centre];
  }
  const direction = side > 0 ? 'south' : 'north';
  const name = p.name + ' · ' + direction + ' road';
  return {
    points: [...points, at],
    start: 0,
    stride: 1,
    aim: points[0],
    name,
    metres: Math.round(Math.hypot(from.x - points[0].x, from.y - points[0].y) / 10),
    clue: (leaving ? 'Leave ' : 'Enter ') + p.name + ' by the ' + direction + ' road.',
  };
}
