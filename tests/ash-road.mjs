// Follow the post and quest pins on foot. Check individual strides against the real rails, water and fort walls.
import assert from 'node:assert/strict';
import { collisionGrid, collisionCell, gridKey } from '../src/core/constants.js';
import { WANDERERS } from '../src/quests/cast/wanderers.js';
import { deadLetters } from '../src/quests/book/deadLetters.js';
import { ashDirection } from '../src/world/ashRoad.js';
import { inWater, onBridge, bridges } from '../src/world/rivers.js';
import { inChasm } from '../src/world/chasms.js';
import { rockFace } from '../src/world/scarps.js';
import { onSpine } from '../src/world/gloam.js';
import { provinceCitizens, provinceSolid } from '../src/world/provinces.js';
import { crossStep, spanAt, setupSpans, spans } from '../src/world/spans.js';
import { ashPost } from '../src/world/cranePost.js';

setupSpans(() => true);
const causeway = spans.find((s) => s.district === 'ash');
assert.ok(causeway);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tavi = WANDERERS.find((p) => p.id === 'tavi');
const resident = (giver) => ({ ...provinceCitizens.find((p) => p.id === giver), giver });
const job = (task) => {
  const [x, y] = deadLetters.find((q) => q.id === task).steps[0].at;
  return { x, y, task };
};
const ness = resident('toll-local-0'),
  venn = resident('ash-local-0');
const post = { ...ashPost, post: 'ash' };
const cranes = job('tollRun'),
  anvils = job('wireCoat'),
  spool = job('wireThief');
const turnIn = (task) => ({ ...venn, giver: undefined, task });
function walk(from, at, stride, required = []) {
  const p = { x: from.x, y: from.y, surfaceId: from.surfaceId || '' },
    seen = new Set();
  function step(x, y) {
    const id = crossStep(spanAt(x, y, 16), p.surfaceId, p.x, x, y, 16);
    if (id === null || provinceSolid(x, y, 16)) return;
    p.surfaceId = id;
    p.x = x;
    p.y = y;
  }
  let last;
  for (let i = 0; i < 1500 && distance(p, at) > 52; i++) {
    const route = ashDirection(p, at);
    const aim = route?.aim || at;
    if (route) assert.ok(aim === route.points[route.start] && route.clue && route.stride === 1);
    const a = (Math.round((Math.atan2(aim.y - p.y, aim.x - p.x) * 4) / Math.PI) * Math.PI) / 4;
    const dx = (Math.cos(a) * stride) / 10,
      dy = (Math.sin(a) * stride) / 10;
    last = { p, from: [from.x, from.y], at: [at.x, at.y], stride, aim: [aim.x, aim.y], leg: route?.name };
    for (let j = 0; j < 10; j++) {
      step(p.x + dx, p.y);
      step(p.x, p.y + dy);
      for (const k of required) if (!seen.has(k) && onBridge(p.x, p.y, 16, [bridges[k]])) seen.add(k);
      if (inWater(p.x, p.y, 16) || inChasm(p.x, p.y, 16) || rockFace(p.x, p.y, 16) || onSpine(p.x, p.y, 16))
        assert.fail('Unsafe path ' + JSON.stringify(last));
    }
  }
  assert.ok(distance(p, at) <= 52, 'Stuck ' + JSON.stringify(last));
  assert.deepEqual([...seen], required);
  return p;
}
assert.equal(ashDirection(tavi, ashPost), undefined);
assert.equal(ashDirection(tavi, { ...ashPost, task: 'horse2' }), undefined);
assert.equal(ashDirection(tavi, { ...ashPost, post: 'sleet' }), undefined);
assert.equal(ashDirection({ x: 100, y: 100 }, post), undefined);
for (const stride of [16, 24, 32, 42, 46, 50, 56, 60, 62]) {
  const both = [8, 4];
  walk(tavi, post, stride, both);
  walk({ x: 18858, y: 18743 }, post, stride, both);
  walk(tavi, venn, stride, both);
  const fort = walk(tavi, ness, stride);
  const start = walk(fort, cranes, stride);
  const end = walk(start, { ...cranes, x: cranes.x + 3 * 153, y: cranes.y + 46 }, stride);
  const home = walk(end, { ...ness, giver: undefined, task: cranes.task }, stride);
  walk(home, post, stride, both);
  walk(post, ness, stride, [4, 8]);
  walk(venn, ness, stride, [4, 8]);
  walk(spool, ness, stride, [8]);
  walk(home, venn, stride, both);
  const village = walk(post, venn, stride);
  walk(village, post, stride);
  const work = walk(village, anvils, stride);
  const trough = walk(work, { ...anvils, x: anvils.x - 3 * 102, y: anvils.y + 46 }, stride);
  const back = walk(trough, turnIn(anvils.task), stride);
  const field = walk(back, spool, stride, [4]);
  walk(field, turnIn(spool.task), stride, [4]);
  walk(spool, post, stride, [4]);
  walk(post, spool, stride, [4]);
  walk({ x: causeway.cx - 20, y: causeway.cy, surfaceId: causeway.id }, venn, stride);
  walk({ x: venn.x + 50, y: venn.y + 1000 }, venn, stride);
  walk(spool, { ...venn, giver: undefined, post: 'ash' }, stride, [4]);
}
// A seeded trunk lies directly on the southbound bypass in the original approach.
const trunk = { x: 18644, y: 15572, r: 14, tree: {} };
const key = gridKey(Math.floor(trunk.x / collisionCell), Math.floor(trunk.y / collisionCell));
const stepFrom = { x: 18642, y: 15504 };
const clear = ashDirection(stepFrom, post);
collisionGrid.set(key, [trunk]);
const shifted = ashDirection(stepFrom, post);
assert.notDeepEqual(shifted.aim, clear.aim);
assert.ok(distance(shifted.aim, trunk) > trunk.r + 16);
assert.deepEqual(shifted.points.slice(1), clear.points);
collisionGrid.delete(key);
console.log('Old Toll Fort, Ashguard and the Brassjaw crossing passed in both directions.');
