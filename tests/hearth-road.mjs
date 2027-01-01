// Follow just the bearing a new player sees. The atlas destination must remain the envoy.
import assert from 'node:assert/strict';
import { WANDERERS } from '../src/quests/cast/wanderers.js';
import { gates, roads } from '../src/world/city.js';
import { hearthDirection, roadAdvice } from '../src/world/hearthRoad.js';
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
