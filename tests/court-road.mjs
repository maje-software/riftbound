// Follow the on-screen bearings with eight-way controls from both throne rooms to the field and back.
import assert from 'node:assert/strict';
import { segmentHitsCircle } from '../src/core/math.js';
import { courtDirection } from '../src/world/courtRoad.js';
import { BANNERS } from '../src/world/front.js';
import { strongholdOf, strongholdSolids } from '../src/world/strongholds.js';
import { palaceDoor } from '../src/world/states.js';
import { inWater } from '../src/world/rivers.js';
import { inChasm } from '../src/world/chasms.js';

const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const blocked = (x, y) =>
  strongholdSolids.some((o) => {
    if (o.x2 !== undefined) return segmentHitsCircle(o.x, o.y, o.x2, o.y2, x, y, 18 + o.r);
    if (o.w !== undefined) return x + 18 > o.x && x - 18 < o.x + o.w && y + 18 > o.y && y - 18 < o.y + o.h;
    return dist({ x, y }, o) < o.r + 18;
  });
function follow(start, end, gate, stride) {
  const p = { x: start.x, y: start.y };
  let passed = false;
  for (let n = 0; n < 2400 && dist(p, end) > 52; n++) {
    const path = courtDirection(p, end);
    if (path) assert.equal(path.points[path.start], path.aim);
    const aim = path?.aim || end;
    const dir = (Math.round((Math.atan2(aim.y - p.y, aim.x - p.x) * 4) / Math.PI) * Math.PI) / 4;
    for (let k = 0; k < 6; k++) {
      const x = p.x + (Math.cos(dir) * stride) / 6,
        y = p.y + (Math.sin(dir) * stride) / 6;
      if (!blocked(x, p.y)) p.x = x;
      if (!blocked(p.x, y)) p.y = y;
      if (dist(p, gate) < 56) passed = true;
      if (inWater(p.x, p.y, 16) || inChasm(p.x, p.y, 16)) assert.fail('Left the road ' + JSON.stringify({ p, aim, end, stride }));
    }
  }
  assert.ok(passed && dist(p, end) <= 52, JSON.stringify({ p, end, passed, stride }));
  return p;
}
for (const side of ['sun', 'moon']) {
  const sun = side === 'sun';
  const task = sun ? 'dawn1' : 'veil1';
  const palace = { ...palaceDoor(side), task };
  const start = { x: palace.x, y: palace.y + 38 };
  const goal = { ...BANNERS[2], task };
  const gate = strongholdOf(side).gates[sun ? 0 : 1];
  assert.equal(courtDirection(start, goal)?.leg, sun ? 'crownGate' : 'tideGate');
  assert.ok(!courtDirection(start, BANNERS[2]));
  assert.ok(!courtDirection(start, { ...goal, task: 'horse1' }));
  assert.ok(!courtDirection({ x: 3800, y: 17490 }, goal));
  assert.ok(!courtDirection({ ...goal, x: goal.x - 80 }, goal));
  for (const stride of [18, 30, 42, 56]) {
    const out = follow(start, goal, gate, stride);
    follow(out, palace, gate, stride);
  }
}
console.log('Two courts, city gates and the banner road in both directions passed.');
