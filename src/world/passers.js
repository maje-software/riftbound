// Road users share a timetable between the world, pointer targeting and bridge drawing.
import { roads, CITY } from './city.js';
import { atSea } from './relief.js';
import { inChasm } from './chasms.js';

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
