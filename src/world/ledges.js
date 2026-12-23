// High ledges: steep rock towers on the ground map. Nobody can climb them; whoever can fly lands on top, where a chest waits.
import { harbourGround } from './harbours.js';
import { registerLedge } from './elevation.js';
import { far } from '../core/constants.js';
import { clearSpot } from './caves.js';
import { chests } from './chests.js';
import { addWall } from './collision.js';
import { nearPath, rockFace } from './scarps.js';

export const ledges = []; // { x, y, r, seed }
const PLACES = [
  [900, 3600],
  [3900, 5300],
  [3700, 600], // was 5200, 900: the Claw's Gulf took that ground
  [8200, 7000],
  [10900, 900],
  [14600, 2300],
  [17000, 7300],
  [2800, 8300], // was 2300, 7900: Gullrest Bay took that ground
  [9000, 900],
  [12100, 8600],
  [15900, 700],
  [2000, 2900],
];

// Their chests are saved by these numbers, one for each entry of PLACES. Nobody may move them off their tower.
const FIRST_CHEST = 3000;
export const isLedgeChest = (c) => c.legacyId >= FIRST_CHEST && c.legacyId < FIRST_CHEST + PLACES.length;

// Reserve a walkable corridor through the pass before indexing the flight-only tower and its walls.
const clearOfPass = (x, y, pad) => !harbourGround(x, y, pad) && !nearPath(x, y, pad) && !rockFace(x, y, pad);

// Runs once at startup, called by main.js.
export function setupLedges() {
  PLACES.forEach(([x, y], i) => {
    const o = { ...clearSpot(far(x), far(y), 190, clearOfPass), r: 130, seed: i * 2.7 + 1 };
    ledges.push(o);
    registerLedge(o);
    // The rim: a closed ring of short walls.
    const at = (k) => [o.x + Math.cos((k * 6.283) / 18) * o.r, o.y + Math.sin((k * 6.283) / 18) * o.r];
    for (let k = 0; k < 18; k++) {
      const [x1, y1] = at(k),
        [x2, y2] = at(k + 1);
      addWall({ x: x1, y: y1, x2, y2, r: 24 });
    }
    chests.push({ x: o.x, y: o.y - 12, rarity: i % 3 ? 'Common' : 'Rare', opened: false, legacyId: FIRST_CHEST + i });
  });
}
