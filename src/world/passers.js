// Road users share a timetable between the world, pointer targeting and bridge drawing.
import { roads, CITY } from './city.js';
import { atSea } from './relief.js';
import { inChasm } from './chasms.js';
import { ashPost, snowPost, cranePost, postClock } from './cranePost.js';
import { collides, tryMove } from './collision.js';
import { layoutVersion } from './earthworks.js';

const TRAVELLERS = [
  [0, 0.1, 46, 'mule'],
  [0, 0.62, 62, 'pilgrim'],
  [1, 0.2, 48, 'mule'],
  [1, 0.5, 118, 'messenger'],
  [1, 0.85, 58, 'pilgrim'],
  [3, 0.4, 60, 'pilgrim'],
  [4, 0.3, 50, 'mule'],
  [5, 0.5, 112, 'messenger'],
  [6, 0.71, 57, 'pilgrim'],
  [6, 0.16, 118, 'messenger'],
  [7, 0.084, 46, 'mule'],
  [7, 0.32, 119, 'messenger'],
  [7, 0.49, 58, 'pilgrim'],
  [7, 0.74, 46, 'mule'],
  [7, 0.96, 52, 'pilgrim'],
  [8, 0.42, 105, 'messenger'],
  [9, 0.39, 48, 'mule'],
  [10, 0.45, 54, 'pilgrim'],
  [11, 0.75, 47, 'mule'],
];
const TRADE = [
  [0, 0.08],
  [1, 0.058],
  [3, 0.46],
  [5, 0.16],
  [7, 0.21],
  [7, 0.67],
  [8, 0.35],
  [9, 0.12],
];

const NAMES = { mule: 'Pack merchant', messenger: 'Royal messenger', pilgrim: 'Pilgrim' };

// These neutral carriers visit the letter boxes while the cranes are on the perch.
// Muster creates one resident for each active id and uses exactly this timetable for hover.
function rounds(id, name, i, box, turns) {
  const route = { id, name, i, length: 0, legs: [] };
  let x = box.x + 7,
    y = box.y + 45;
  for (const [u, v] of turns) {
    const length = Math.hypot(u - x, v - y);
    route.legs.push({ x, y, u, v, dx: (u - x) / length, dy: (v - y) / length, start: route.length });
    route.length += length;
    x = u;
    y = v;
  }
  return route;
}
const ashRoute = rounds('crane-ash', 'Ashguard post carrier', 31, ashPost, [
  [21643, 26083],
  [21643, 26338],
  [21623, 26438],
  [21623, 26675],
  [21726, 26680],
]);
const snowRoute = rounds('crane-sleet', 'Sleetwatch post carrier', 37, snowPost, [
  [37284, 11272],
  [37008, 11258],
  [36932, 11280],
  [36912, 11520],
  [36912, 11757],
  [37015, 11762],
]);

// An impassable construction suspends the run. Recheck only nearby routes, and only
// after a layout change. The north-south lane stays on the ground under Ashguard's arch.
function clearRun(route) {
  if (route.version !== layoutVersion) {
    route.clear = route.legs.every(
      ({ x, y, u, v }) => !collides(x, y, 15) && !tryMove({ x, y, r: 15 }, u, v) && !tryMove({ x: u, y: v, r: 15 }, x, y),
    );
    route.version = layoutVersion;
  }
  return route.clear;
}
function carrier(t, snow, wanted) {
  const route = snow ? snowRoute : ashRoute;
  // The bird rests here from 3.7 to 10.5 s. The exchange is 5.9 s into the round.
  const leg = (postClock(snow, t) + 19 - 5.9) % 19,
    back = leg >= 9.5;
  const elapsed = leg % 9.5;
  const pause = 1.1;
  const progress = Math.min(1, Math.max(0, (elapsed - pause) / (9.5 - 2 * pause)));
  const distance = route.length * (back ? 1 - progress : progress);
  let i = route.legs.length - 1;
  while (route.legs[i].start > distance) i--;
  const { x: ax, y: ay, dx, dy, start } = route.legs[i];
  const x = ax + dx * (distance - start),
    y = ay + dy * (distance - start);
  if (!wanted(x, y) || !clearRun(route)) return;
  const home = cranePost.cargo === 'home';
  return {
    id: route.id,
    name: route.name,
    kind: home ? 'pilgrim' : 'messenger',
    x,
    y,
    dx,
    dir: distance === 0 ? -1 : distance === route.length ? 1 : (dx <= 0 ? -1 : 1) * (back ? -1 : 1),
    i: route.i,
    phase: (back ? 2 * route.length - distance : distance) * (home ? 0.12 : 0.105),
    walking: Math.min(1, distance / 20, (route.length - distance) / 20),
    delivery: cranePost.cargo || 'local',
    exchange: Math.max(0, 1 - Math.min(elapsed, 9.5 - elapsed) / pause),
  };
}

// Everybody on the roads at a time. wanted(x, y): those whom the caller has no use for are left out before the slow questions.
export function* passers(t, wanted = () => true) {
  for (const [i, [r, start, speed, kind]] of TRAVELLERS.entries()) {
    const line = roads[r].points,
      n = line.length - 1,
      trip = (start * 2 * n + (t * speed) / 30) % (2 * n),
      back = trip > n,
      at = back ? 2 * n - trip : trip,
      p = line[Math.floor(at)],
      q = line[Math.min(n, Math.floor(at) + 1)],
      k = at % 1,
      x = p.x + (q.x - p.x) * k - p.dy * 16,
      y = p.y + (q.y - p.y) * k + p.dx * 16;
    if (!wanted(x, y) || atSea(x, y, 4) || inChasm(x, y, 4)) continue;
    const dir = (back ? -p.dx : p.dx) < 0 ? -1 : 1;
    yield {
      id: 'passer-' + i,
      name: NAMES[kind],
      kind,
      x,
      y,
      dir,
      i,
      dx: p.dx,
      phase: t * speed * (kind === 'messenger' ? 0.108 : 0.146) + i,
    };
  }
  if (cranePost.ash) {
    const p = carrier(t, false, wanted);
    if (p) yield p;
  }
  if (cranePost.snow === 3) {
    const p = carrier(t, true, wanted);
    if (p) yield p;
  }
}
export function* convoy(t) {
  for (const [i, [road, start]] of TRADE.entries()) {
    const line = roads[road].points,
      n = line.length - 1;
    const distance = (n * start + t * 1.85) % (2 * n),
      back = distance > n;
    const head = back ? 2 * n - distance : distance;
    if (head < 3 || head > n - 3) continue;
    for (let j = -1; j <= 1; j++) {
      const u = head + j * (back ? -1 : 1) * 2.32;
      const p = line[Math.floor(u)],
        q = line[Math.ceil(u)],
        f = u % 1;
      const x = p.x + (q.x - p.x) * f + p.dy * 14,
        y = p.y + (q.y - p.y) * f - p.dx * 14;
      if (Math.hypot(x - CITY.x, y - CITY.y) < 172) continue;
      const d = p.dx * (back ? -1 : 1) < 0 ? -1 : 1;

      yield {
        id: 'convoy-' + i + '-' + j,
        name: j ? 'Caravan escort' : 'Silk merchant',
        x,
        y,
        d,
        t: t + i + j * 0.34,
        i,
        front: j === 1,
        escort: j !== 0,
        dx: p.dx,
      };
    }
  }
}
