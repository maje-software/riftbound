// Follow the quest bearings from both givers, across the real bridges and back, with eight-way movement.
import assert from 'node:assert/strict';
import { segmentHitsCircle } from '../src/core/math.js';
import { WANDERERS } from '../src/quests/cast/wanderers.js';
import { ROADS } from '../src/quests/book/roads.js';
import { EXPEDITIONS } from '../src/quests/book/expeditions.js';
import { huntDirection } from '../src/world/huntingRoad.js';
import { onSpine, passes } from '../src/world/gloam.js';
import { citySolids, gates } from '../src/world/city.js';
import { inWater, onBridge, bridges } from '../src/world/rivers.js';
import { inChasm } from '../src/world/chasms.js';
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const solid = (x, y) =>
  citySolids.some((o) => {
    if (o.x2 !== undefined) return segmentHitsCircle(o.x, o.y, o.x2, o.y2, x, y, 18 + o.r);
    if (o.w !== undefined) return x + 18 > o.x && x - 18 < o.x + o.w && y + 18 > o.y && y - 18 < o.y + o.h;
    return dist({ x, y }, o) < 18 + o.r;
  });
function walk(start, end, stride, bridge, gate) {
  const p = { x: start.x, y: start.y };
  let crossed = false,
    passed = false;
  for (let i = 0; i < 680 && dist(p, end) > 52; i++) {
    const route = huntDirection(p, end),
      aim = route?.aim || end;
    const angle = (Math.round((Math.atan2(aim.y - p.y, aim.x - p.x) * 4) / Math.PI) * Math.PI) / 4;
    const dx = (Math.cos(angle) * stride) / 8,
      dy = (Math.sin(angle) * stride) / 8;
    for (let j = 0; j < 8; j++) {
      if (!solid(p.x + dx, p.y)) p.x += dx;
      if (!solid(p.x, p.y + dy)) p.y += dy;
      if (inWater(p.x, p.y, 16) || inChasm(p.x, p.y, 16) || onSpine(p.x, p.y, 18))
        assert.fail('Left the route ' + JSON.stringify({ p, aim, stride, end, route: route?.leg }));
      if (onBridge(p.x, p.y, 16, [bridge])) crossed = true;
      if (dist(p, gate) < 100) passed = true;
    }
  }
  assert.ok(crossed && passed && dist(p, end) <= 52, JSON.stringify({ p, end, stride, crossed, passed }));
  return p;
}
for (const [q, bridge, gate] of [
  [ROADS.find((q) => q.id === 'horse2'), bridges[5], gates[3]],
  [EXPEDITIONS.find((q) => q.id === 'secondmoon'), bridges[2], passes[0]],
]) {
  const { x, y } = WANDERERS.find((p) => p.id === q.giver);
  const giver = { x, y, task: q.id };
  const [a, b] = q.steps[0].at;
  const target = { x: a, y: b, task: q.id };
  assert.ok(!huntDirection(giver, { x: a, y: b }));
  assert.ok(!huntDirection(giver, { ...target, task: 'horse1' }));
  assert.ok(!huntDirection({ x: 0, y: 0 }, target));
  for (const stride of [16, 24, 32, 42, 46, 50, 56, 60, 62]) {
    const there = walk(giver, target, stride, bridge, gate);
    walk(there, giver, stride, bridge, gate);
    if (q.id === 'secondmoon') {
      walk({ x: 21195, y: 14905 }, target, stride, bridge, gate);
      walk({ x: 23520, y: 15142 }, giver, stride, bridge, gate);
      walk({ x: 23713, y: 15205 }, giver, stride, bridge, gate);
    } else walk({ x: 3397, y: 17929 }, target, stride, bridge, gate);
  }
}
console.log('Hearthwater, the southern bridge and Rookfall Pass in both directions passed.');
