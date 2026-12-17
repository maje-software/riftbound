// High ledges: steep rock towers on the ground map. Nobody can climb them; whoever can fly lands on top, where a chest waits.
import { freeSpot } from './caves.js';
import { chests } from './chests.js';
import { addWall } from './collision.js';

export const ledges = []; // { x, y, r, seed }
const PLACES = [
  [900, 3600],
  [3900, 5300],
  [5200, 900],
  [8200, 7000],
  [10900, 900],
  [14600, 2300],
  [17000, 7300],
];

// Runs once at startup, called by main.js.
export function setupLedges() {
  PLACES.forEach(([x, y], i) => {
    const o = { ...freeSpot(x, y, 190), r: 130, seed: i * 2.7 + 1 };
    ledges.push(o);
    // The rim: a closed ring of short walls.
    const at = (k) => [o.x + Math.cos((k * 6.283) / 18) * o.r, o.y + Math.sin((k * 6.283) / 18) * o.r];
    for (let k = 0; k < 18; k++) {
      const [x1, y1] = at(k),
        [x2, y2] = at(k + 1);
      addWall({ x: x1, y: y1, x2, y2, r: 24 });
    }
    chests.push({ x: o.x, y: o.y - 12, rarity: i % 3 ? 'Epic' : 'Legendary', opened: false, legacyId: 3000 + i });
  });
}
