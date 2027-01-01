// Independent one-in-a-thousand rolls, stable source resolution and the serialized journal contract.
import assert from 'node:assert/strict';
import { huntRoll, huntSource, hunts, tryHunt, validHunts, winsHunt } from '../src/items/hunts.js';

const wolf = { kind: 'stalker', hp: 0 };
assert.equal(huntSource(wolf), 'wolves');
for (const flags of [
  { friend: true },
  { raidPost: 1 },
  { boss: true },
  { practice: true },
  { summoned: true },
  { kind: 'bandit', sami: true, cutthroat: true },
  { kind: 'prairieProwler' },
  { kind: 'ashStalker' },
  { kind: 'dogmonkey' },
  { kind: 'soldier' },
  { kind: 'duneProwler' },
  { hp: undefined },
])
  assert.equal(huntSource({ ...wolf, ...flags }), undefined);
for (const flag of ['ambusher', 'cutthroat', 'patrol', 'roadside'])
  assert.equal(huntSource({ kind: 'bandit', hp: 0, [flag]: true }), 'bandits');
for (const [source, hunt] of Object.entries(hunts)) {
  assert.equal(hunt.odds, 0.001);
  for (const kind of hunt.kinds) assert.equal(huntSource({ kind, hp: 0 }), source);
  for (const d of [0, 0.001 - Number.EPSILON]) assert.equal(winsHunt(source, d), true);
  for (const d of [0.001, 0.001 + Number.EPSILON, 1, NaN]) assert.equal(winsHunt(source, d), false);
  const seed = 910137;
  let hits = 0;
  for (let i = 1; i <= 1000000; i++) if (winsHunt(source, huntRoll(seed, source, i))) hits++;
  assert.ok(hits > 840 && hits < 1160, source + ' inconsistent raw draws ' + hits);
  const record = { seed, counts: {}, found: {} };
  assert.ok(validHunts(record));
  const other = source === 'wolves' ? 'bandits' : 'wolves';
  let at = 0;
  while (++at < 100000) {
    tryHunt(record, other);
    if (tryHunt(record, source)) break;
    assert.ok(huntRoll(seed, source, at) >= 0.001);
  }
  assert.ok(at < 100000 && huntRoll(seed, source, at) < 0.001);
  const resumed = JSON.parse(JSON.stringify(record));
  assert.ok(validHunts(resumed));
  assert.deepEqual(resumed.found[hunt.item], { source, at });
  assert.equal(tryHunt(resumed, source), false);
  assert.deepEqual(resumed.found, record.found);
  assert.ok(!validHunts({ ...record, counts: { [source]: at - 1 } }));
  assert.ok(!validHunts({ ...record, found: { [hunt.item]: { source: other, at } } }));
  console.log(source, { hits, draws: 1000000, expected: 1000, first: at });
}
