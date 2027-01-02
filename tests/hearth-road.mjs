// Follow just the bearing a new player sees. The atlas destination must remain the envoy.
import assert from 'node:assert/strict';
import { WANDERERS } from '../src/quests/cast/wanderers.js';
import { segmentHitsCircle } from '../src/core/math.js';
import { bellDirection, bellDestination } from '../src/world/kestrelRoad.js';
import { tower, landing, kestrel } from '../src/world/kestrel.js';
import { inChasm } from '../src/world/chasms.js';
import { ROADS } from '../src/quests/book/roads.js';
import { citySolids, gates, roads } from '../src/world/city.js';
import { hearthDirection, roadAdvice, stableDirection } from '../src/world/hearthRoad.js';
import { bridges, inWater, onBridge } from '../src/world/rivers.js';

const gate = { x: 5786, y: 8574 }; // Emberwatch, seed 12345
const { x, y } = WANDERERS.find((p) => p.id === 'sorrel');
const envoy = Object.freeze({ x, y, task: 'ember3' });
const route = (p) => hearthDirection(p, envoy, gate);
const from = { x: 5793, y: 8747 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
assert.equal(route({ x: 6082, y: 6853 }).leg, 'gate');
assert.ok(!hearthDirection(from, { x, y }, gate));
assert.ok(!hearthDirection(from, { x, y, task: 'ember2' }, gate));
assert.ok(!route({ x: 9000, y: 13700 }));
assert.ok(!hearthDirection(from, envoy, null));
const bank = { x: 4026, y: 14694 };
const recover = route(bank);
assert.ok(recover.aim.x < bank.x && recover.aim.y < bank.y && !inWater(recover.aim.x, recover.aim.y, 18));
const bridge = bridges[5];
const chart = JSON.stringify(roads[0]);
for (const speed of [20, 46, 58]) {
  const p = { ...from },
    legs = new Set();
  let onDeck = 0,
    entered = false,
    sawInn = false;
  for (let n = 0; n < 600 && dist(p, envoy) > 55; n++) {
    const r = route(p);
    assert.ok(r, JSON.stringify(p));
    legs.add(r.leg);
    if (roadAdvice(r, p).includes('inn at Barleycross')) sawInn = true;
    const rad = Math.atan2(r.aim.y - p.y, r.aim.x - p.x);
    const dx = (Math.round((rad * 4) / Math.PI) * Math.PI) / 4;
    p.x += Math.cos(dx) * speed;
    p.y += Math.sin(dx) * speed;
    assert.ok(!inWater(p.x, p.y, 15), 'Wet feet ' + JSON.stringify(p));
    if (onBridge(p.x, p.y, 15, [bridge])) onDeck++;
    if (dist(p, gates[3]) < 58) entered = true;
  }
  assert.deepEqual([...legs], ['fork', 'bridge', 'town', 'envoy']);
  assert.ok(entered && onDeck && sawInn && dist(p, envoy) <= 55);
}
assert.equal(JSON.stringify(roads[0]), chart);
console.log('Hearthmere road, village turn, river crossing, north gate, Sorrel and manual pins passed');

// Walk each turn as an eight-way input. Slide along walls in small steps, as in normal movement.
const farrier = WANDERERS.find((p) => p.id === 'dunstan');
const stable = { ...farrier, giver: farrier.id };
const [appleX, appleY] = ROADS.find((q) => q.id === 'horse1').steps[0].at;
const orchard = { x: appleX, y: appleY, task: 'horse1' };
const home = { ...farrier, task: 'horse1' };
assert.ok(!stableDirection(envoy, farrier), 'A manual pin must not claim the stables route');
assert.ok(!stableDirection(from, orchard));
assert.match(roadAdvice(stableDirection(stable, orchard), stable), /north gate/);
assert.equal(stableDirection(orchard, home).leg, 'stables');
const solid = (x, y) =>
  citySolids.some((o) => {
    if (o.x2 !== undefined) return segmentHitsCircle(o.x, o.y, o.x2, o.y2, x, y, 18 + o.r);
    if (o.w !== undefined) return x + 18 > o.x && x - 18 < o.x + o.w && y + 18 > o.y && y - 18 < o.y + o.h;
    return dist({ x, y }, o) < 18 + o.r;
  });
function walkTown(start, end, stride, path = stableDirection) {
  const p = { x: start.x, y: start.y };
  let gate = false;
  for (let i = 0; i < 270 && dist(p, end) > 55; ++i) {
    const aim = path(p, end)?.aim || end;
    const angle = (Math.round((Math.atan2(aim.y - p.y, aim.x - p.x) * 4) / Math.PI) * Math.PI) / 4;
    const dx = (Math.cos(angle) * stride) / 10,
      dy = (Math.sin(angle) * stride) / 10;
    for (let j = 0; j < 10; j++) {
      if (!solid(p.x + dx, p.y)) p.x += dx;
      if (!solid(p.x, p.y + dy)) p.y += dy;
    }
    if (dist(p, gates[3]) < 60) gate = true;
    if (path !== stableDirection) assert.ok(!inChasm(p.x, p.y, 17), 'off the ridge ' + JSON.stringify({ p, stride }));
  }
  assert.ok(dist(p, end) <= 55, JSON.stringify({ p, end, stride }));
  if (end.task === 'horse1') assert.ok(gate, 'Pass through the North Gate');
  return p;
}
for (const stride of [16, 24, 32, 40, 46, 56]) {
  const door = walkTown(envoy, stable, stride);
  const apples = walkTown(door, orchard, stride);
  walkTown(apples, home, stride);
}
console.log('Market road, stables and north gate round trip passed');

const leaving = (p, end) => bellDirection(p, end, false, { landing: true, route: 'ridge' });
const returning = (p, end) => bellDirection(p, end, true, { landing: true, route: 'ridge' });
for (const stride of [16, 24, 32, 40, 46, 56]) {
  const south = walkTown(stable, landing, stride, leaving);
  const north = walkTown(south, tower, stride, leaving);
  const bank = walkTown(north, landing, stride, returning);
  walkTown(bank, stable, stride, returning);
}
console.log('East gate to Threshers’ Reach via the long bridge and back passed');

kestrel.lift = true;
const visitor = { landing: true, wins: 2, weapon: true, lift: true };
for (const [here, back] of [
  [landing, false],
  [tower, true],
]) {
  const from = { x: here.x - 20, y: here.y + 22 };
  const end = bellDestination(from, visitor, back, stable);
  assert.equal(end, here, 'Map marks the boarding station');
  assert.equal(bellDirection(from, end, back, visitor).aim, here, 'Compass points to this bank');
  assert.equal(bellDirection({ ...from, cable: true }, end, back, visitor).leg, 'ride');
}
assert.equal(bellDestination(landing, visitor, true, stable), stable);
console.log('Lift boarding and return to town passed');
