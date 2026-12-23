// March the combined land height so neighbouring slopes share continuous contours.
import { OVERWORLD_WIDTH } from '../core/constants.js';
import { terrainNoise, terrainSmooth } from '../core/math.js';
import { landZ } from '../world/landforms.js';
import { lip, nearbyRims } from '../world/scarps.js';
import { terraceWeight, terraces } from '../world/terraces.js';

const TILE = 768,
  STEP = 24, // between two samples of the height
  SIDE = 35, // samples along a side: from one step before the tile to one after it
  LEVELS = [44, 84, 124]; // the heights that get a line

// How clearly a line shows here: on the slope of a terrace, away from its ramp and from any cliff, and only in patches.
function clarity(benches, x, y) {
  let slope = 0;
  for (const bench of benches) {
    const weight = terraceWeight(bench, x, y);
    if (weight <= 0 || weight >= 1) continue;
    const turn = Math.atan2(y - bench.y, x - bench.x) - bench.angle,
      offRamp = 1 - terrainSmooth(0.76, 0.965, Math.cos(turn - bench.ramp));
    slope = Math.max(slope, terrainSmooth(0, 0.15, Math.min(weight, 1 - weight)) * offRamp);
  }
  if (!slope) return 0;
  for (const rim of nearbyRims(x, y) || [])
    if (Math.abs(rim.x - x) < rim.span + 65 && Math.abs(y - lip(rim, x)) < 155) return 0;
  const patch = 0.7 * terrainNoise(x, y, 145, 74) + 0.3 * terrainNoise(x, y, 57, 19);
  return slope * terrainSmooth(0.29, 0.68, patch);
}
// A point of a line with the direction that leads downhill (nx, ny); null where the line does not show.
function pointAt(benches, x, y, z, allow) {
  const dx = (landZ(x - STEP, y) - landZ(x + STEP, y)) / (2 * STEP),
    dy = (landZ(x, y - STEP) - landZ(x, y + STEP)) / (2 * STEP),
    steep = Math.hypot(dx, dy),
    strength = terrainSmooth(0.094, 0.226, steep) * clarity(benches, x, y);
  return strength < 0.015 || !allow(x, y) ? null : { x, y, z, nx: dx / steep, ny: dy / steep, strength };
}
const crosses = (from, to, level) => Math.min(from, to) < level && Math.max(from, to) >= level;

// The lines of one tile, each a list of points. allow(x, y): whether one may pass there.
export function isolines(column, row, layer, coast, allow = () => true) {
  const left = column * TILE - STEP,
    top = row * TILE - STEP,
    span = TILE + 2 * STEP;
  const benches = terraces.filter(
    (t) =>
      t.layer === layer &&
      (coast ? t.x > OVERWORLD_WIDTH : t.x <= OVERWORLD_WIDTH) &&
      t.x + t.radius >= left &&
      t.x - t.radius <= left + span &&
      t.y + t.radius >= top &&
      t.y - t.radius <= top + span,
  );
  if (!benches.length) return [];
  const heights = new Float64Array(SIDE * SIDE);
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) heights[j * SIDE + i] = landZ(left + i * STEP, top + j * STEP);

  // Where a line crosses the edge from sample `n` to the next one: `along` is 1 to the right, SIDE downwards. Both cells at
  // an edge get the same point, which is what joins their pieces.
  const crossings = new Map();
  function crossing(n, along, level) {
    const key = n * 2 + +(along === SIDE);
    if (!crossings.has(key)) {
      const part = (level - heights[n]) / (heights[n + along] - heights[n]),
        x = left + ((n % SIDE) + (along === 1 ? part : 0)) * STEP,
        y = top + (Math.floor(n / SIDE) + (along === SIDE ? part : 0)) * STEP;
      crossings.set(key, pointAt(benches, x, y, level, allow));
    }
    return crossings.get(key);
  }
  const joined = new Map(); // point -> the one or two points it is joined to
  function join(from, to) {
    if (!joined.has(from)) joined.set(from, []);
    joined.get(from).push(to);
  }
  const last = SIDE - 2;
  for (let j = 0; j <= last; j++)
    for (let i = 0; i <= last; i++) {
      const n = j * SIDE + i,
        a = heights[n],
        b = heights[n + 1],
        c = heights[n + SIDE],
        d = heights[n + SIDE + 1],
        low = Math.min(a, b, c, d),
        level = LEVELS.find((l) => low < l);
      if (level === undefined || level > Math.max(a, b, c, d)) continue;
      const ends = [];
      if (crosses(a, b, level)) ends.push(crossing(n, 1, level));
      if (crosses(c, d, level)) ends.push(crossing(n + SIDE, 1, level));
      if (crosses(a, c, level)) ends.push(crossing(n, SIDE, level));
      if (crosses(b, d, level)) ends.push(crossing(n + 1, SIDE, level));
      if (ends.length !== 2 || !ends[0] || !ends[1]) continue;
      // The cells around the tile belong to its neighbours: a line that reaches them goes on there.
      if (i === 0 || j === 0 || i === last || j === last) for (const end of ends) end.continues = true;
      else {
        join(ends[0], ends[1]);
        join(ends[1], ends[0]);
      }
    }

  const lines = [];
  function follow(start) {
    const line = [];
    let before,
      at = start;
    while (joined.has(at)) {
      line.push(at);
      const [one, other] = joined.get(at);
      joined.delete(at);
      const next = one === before ? other : one;
      before = at;
      at = next;
    }
    if (at === start) line.push(start); // a ring
    lines.push(line);
  }
  for (const [point, others] of joined) if (others.length === 1) follow(point);
  for (const point of joined.keys()) follow(point);
  return lines;
}
