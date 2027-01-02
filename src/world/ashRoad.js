// The wire trail crosses the Hearthwater, follows the west bank of the Rimeflow and returns over its low bridge.
// Keep the pin on the objective. Only the compass and the approach drawn on the map follow these bends.
import { collisionCell, collisionGrid, gridKey } from '../core/constants.js';
import { spans } from './spans.js';
import { provinces } from './provinces.js';
import { bridges, bridgeEnds } from './rivers.js';

const toll = provinces.find((p) => p.id === 'toll'),
  ash = provinces.find((p) => p.id === 'ash');
const hearth = bridges[8],
  low = bridges[4];
const [north, south] = bridgeEnds(hearth, 96),
  [east, west] = bridgeEnds(low, 96);
const bend = { x: 19400, y: 21800 },
  bank = { x: 19500, y: 23900 };
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

// Both forts have an open east-west aisle, but the watch house and tents flank the gates.
function gate(from, fort, side, enter) {
  const lane = { x: fort.x - 6, y: fort.y + 15 },
    outer = { x: fort.x - 6, y: fort.y + side * 382 };
  const depth = (from.y - lane.y) * side;
  if (enter) {
    if (depth < 38 && Math.abs(from.x - fort.x) < 190) return [];
    if (depth > 285 && Math.abs(from.x - fort.x) > 50) return [outer, lane];
    return depth > 70 ? [{ x: lane.x, y: from.y - side * 60 }, lane] : [lane];
  }
  if (depth > 325 || Math.abs(from.x - fort.x) > 320) return [];
  return Math.abs(from.x - lane.x) > 28 && Math.abs(depth) < 65 ? [lane, outer] : [{ x: lane.x, y: from.y + side * 60 }, outer];
}

// Steering directly at the far bank on a slanted bridge clips the rail with eight-way movement.
// Look ahead along the deck instead, correcting sideways drift as the player walks.
function crossing(from, b, near, far) {
  const dir = Math.sign((far.x - b.x) * b.ax + (far.y - b.y) * b.ay);
  const along = ((from.x - b.x) * b.ax + (from.y - b.y) * b.ay) * dir;
  const across = Math.abs((from.x - b.x) * b.ay - (from.y - b.y) * b.ax);
  if (along >= b.long + 48) return [];
  // A bearing along the curving north bank can touch the river before reaching the span.
  if (b === hearth && dir > 0 && across > 80 && from.y > near.y - 36) return [{ x: from.x, y: near.y - 158 }, near, b, far];
  if (along < -b.long - 124 || across > 80) return [near, b, far];
  const ahead = (along + 58) * dir;
  return [{ x: b.x + b.ax * ahead, y: b.y + b.ay * ahead }, far];
}

// A seeded trunk can sit squarely on a long cardinal bearing. Deflect the next few steps
// to the clearer side. No path search, terrain mutation or change to the objective.
function trail(from, aim) {
  const dx = aim.x - from.x,
    dy = aim.y - from.y;
  if (dx * dx + dy * dy < 115 * 115) return;
  const a = (Math.round((Math.atan2(dy, dx) * 4) / Math.PI) * Math.PI) / 4;
  const u = Math.cos(a),
    v = Math.sin(a);
  const cx = Math.floor(from.x / collisionCell),
    cy = Math.floor(from.y / collisionCell);
  function clear(x, y) {
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let j = cy - 1; j <= cy + 1; j++) {
        const bucket = collisionGrid.get(gridKey(i, j));
        if (!bucket) continue;
        for (const o of bucket) {
          if (!o.tree) continue;
          const rx = o.x - from.x,
            ry = o.y - from.y;
          const d = rx * x + ry * y;
          if (d > 0 && d < 110 && Math.abs(ry * x - rx * y) < o.r + (from.r || 16) + 3) return false;
        }
      }
    return true;
  }
  if (clear(u, v)) return;
  const turn = Math.sign(u * dy - v * dx) || 1;
  for (const offset of [turn, -turn, 2 * turn, -2 * turn]) {
    const x = Math.cos(a + (offset * Math.PI) / 4),
      y = Math.sin(a + (offset * Math.PI) / 4);
    if (clear(x, y)) return { x: from.x + x * 75, y: from.y + y * 75 };
  }
}

export function ashDirection(from, at) {
  if (!at || from.x < 17200 || from.x > 22600 || from.y < 13300 || from.y > 28500) return;
  const toToll = at.task === 'tollRun' || at.giver === 'toll-local-0';
  if (!toToll && at.post !== 'ash' && at.giver !== 'ash-local-0' && at.task !== 'wireCoat' && at.task !== 'wireThief') return;
  if (dist(from, at) < 70) return;
  const points = [];
  let sign;
  function via(path, name, clue) {
    if (!path.length) return;
    sign ??= { name, clue, metres: Math.round(dist(from, path.at(-1)) / 10) };
    points.push(...path);
  }
  const here = () => points.at(-1) || from;
  function through(fort, side, inward) {
    const door = side > 0 ? 'south' : 'north';
    via(
      gate(here(), fort, side, inward),
      fort.name + ' · ' + door + ' gate',
      (inward ? 'Enter ' : 'Leave ') + fort.name + ' through the ' + door + ' gate.',
    );
  }
  const span = spans.find((s) => s.district === 'ash');
  if (span && from.surfaceId === span.id) {
    const side = Math.sign(from.x - span.cx) || 1;
    via(
      [{ x: span.cx + side * (span.len + 90), y: span.cy }],
      span.name,
      'Walk off the end of the causeway. Take the lower road to town.',
    );
  }
  if (toToll && from.y > north.y) {
    if (from.x > west.x && from.y > bank.y) {
      through(ash, -1, false);
      via(crossing(here(), low, east, west), 'Low Bridge', 'Cross the low bridge west and take the road north.');
    }
    if (from.y > bend.y + 55)
      via(
        from.y > bank.y + 55 ? [bank, bend] : [bend],
        'Cinder road',
        'Keep the river on your right and pass east of the ravine.',
      );
    via(crossing(here(), hearth, south, north), 'Hearthwater Bridge', 'Cross the Hearthwater to the north for Old Toll Fort.');
  }
  if (from.y < south.y || toToll) {
    if (toToll && at.y < toll.y + 250) through(toll, from.y < toll.y ? -1 : 1, true);
    else {
      // Stay outside the walls when coming directly from Tavi, but lead a visitor out of the courtyard.
      if (from.y < toll.y - 397)
        via(
          [
            { x: toll.x + 460, y: toll.y - 350 },
            { x: toll.x + 460, y: toll.y + 360 },
          ],
          toll.name,
          'Pass Old Toll Fort on its east side.',
        );
      else if (from.y < toll.y + 310 && Math.abs(from.x - toll.x) > 295)
        via([{ x: toll.x + 460, y: toll.y + 360 }], toll.name, 'Pass Old Toll Fort on its east side.');
      else through(toll, 1, false);
      if (!toToll) via(crossing(here(), hearth, north, south), 'Hearthwater Bridge', 'Take the bridge south of Old Toll Fort.');
    }
  }
  if (!toToll) {
    const boss = at.x < low.x;
    if (from.y < bank.y - 55)
      via(
        from.y < bend.y - 55 ? [bend, bank] : [bank],
        'Cinder road',
        'Keep the river on your left as you walk south. Pass east of the ravine.',
      );
    if (at.y < ash.y - 200 || boss) through(ash, -1, false);
    const bridge = boss ? crossing(here(), low, east, west) : crossing(here(), low, west, east);
    if (boss ? from.x > west.x : from.x < east.x)
      via(
        bridge,
        'Low Bridge',
        boss ? 'Cross the low bridge west and turn southwest toward the stolen winch.' : 'Cross the low bridge east to Ashguard.',
      );
    if (!boss && at.y > ash.y - 200) {
      // Enter under the Ashguard Causeway, not along its elevated, railed east-west deck.
      if (span && here().x < span.x && here().y < span.cy + 125)
        via(
          [{ x: span.x - 120, y: span.cy + 186 }],
          span.name,
          'Turn south before the causeway. Use the lower road to Ashguard.',
        );
      through(ash, here().y > ash.y + 85 ? 1 : -1, true);
    }
  }
  if (!sign) return;
  const detour = trail(from, points[0]);
  if (detour) points.unshift(detour);
  if (at.post) points.push(at);
  return { ...sign, aim: points[0], points, start: 0, stride: 1, leg: 'ashRoad' };
}
