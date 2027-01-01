// Boundaries, coverage and repeatability. Exercise the same draw as the host without running a combat loop.
import assert from 'node:assert/strict';
import { books, treasures, tryTreasure, treasureRoll, earns, validTreasure } from '../src/items/treasures.js';
import { fieldSource, fieldTreasures } from '../src/items/fieldTreasures.js';
import { bossIds } from '../src/items/regalia.js';
import { CLASS_DEFS } from '../src/player/classes.js';
import { STATS, affinity } from '../src/items/attributes.js';
import { fitDrop, weaponLock } from '../src/items/loadout.js';
import { insignia } from '../src/ui/insignia.js';

const ids = Object.keys(treasures);
assert.equal(ids.length, books.flatMap(Object.keys).length, 'source overwritten');
for (const boss of bossIds) assert.ok(treasures[boss], boss);
const names = new Set();
const trials = 20000;
let actual = 0,
  expected = 0,
  draws = 0;
for (const [id, t] of Object.entries(treasures)) {
  const { item: i } = t;
  assert.match(id, /^[a-z][a-zA-Z0-9]*$/);
  assert.match(t.color, /^#[a-fA-F\d]{6}$/);
  assert.doesNotMatch(insignia(t), /undefined/);
  for (const s of [t.group, t.area, t.name, t.base, t.owner, i.name, i.lore]) assert.ok(s?.trim(), id);
  assert.ok(!names.has(i.name), i.name);
  names.add(i.name);
  assert.ok(Number.isInteger(t.pity) && t.pity >= 1 && t.odds > 0 && t.odds <= 1, id);
  assert.ok(['Common', 'Rare', 'Epic', 'Legendary'].includes(i.rarity));
  assert.ok(['cloak', 'neck', 'head', 'shoulders', 'hands', 'chest', 'legs', 'trinket', 'ring'].includes(i.equipSlot), id);
  for (const [s, n] of Object.entries(i.stats)) assert.ok(STATS[s] && n > 0 && Number.isInteger(n), id);
  for (const cls of Object.keys(CLASS_DEFS)) {
    const it = structuredClone(i);
    fitDrop(it, cls);
    affinity(it, cls);
    assert.ok(!weaponLock(cls, it, it.equipSlot, {}), id);
    assert.ok(it.stats[CLASS_DEFS[cls].primary] && (!it.bound || it.bound === cls));
  }
  if (t.firstRelic) {
    assert.ok(!tryTreasure({}, 1, id));
    continue;
  }
  assert.ok(earns(t, 1, t.odds - Number.EPSILON));
  if (t.pity > 1) assert.ok(!earns(t, t.pity - 1, t.odds));
  assert.ok(earns(t, t.pity, 0.9999999));
  const cap = t.pity > 1 ? { [id]: { n: t.pity - 1 } } : {};
  assert.equal(tryTreasure(cap, 321, id).treasureId, id);
  assert.equal(tryTreasure(cap, 321, id), undefined);
  assert.deepEqual(cap[id], { n: t.pity, won: true });
  assert.ok(validTreasure(cap));
  let hits = 0;
  for (let seed = 0; seed < trials; seed++) if (earns(t, 1, treasureRoll(seed, id, 1))) hits++;
  const mean = trials * t.odds;
  assert.ok(Math.abs(hits - mean) <= 6 * Math.sqrt(mean * (1 - t.odds)), id + ' · ' + hits + '/' + mean);
  actual += hits;
  expected += mean;
  draws += trials;
}
for (const bad of [
  null,
  [],
  { unknown: { n: 1 } },
  { sami: { n: 0 } },
  { sami: { n: 2.1 } },
  { sami: { n: 1, won: 1 } },
  { sami: { n: 1, mint: true } },
])
  assert.ok(!validTreasure(bad));
const sources = new Set();
const field = (kind, rest = {}) => {
  const k = fieldSource({ kind, hp: 0, ...rest });
  if (k) sources.add(k);
  return k;
};
for (const k of [
  'stalker',
  'mossStalker',
  'moorStalker',
  'rareStalker',
  'ashStalker',
  'prairieProwler',
  'duneProwler',
  'lynxProwler',
  'brute',
  'rareBrute',
  'archer',
  'skeletonArcher',
  'boneguard',
  'demon',
  'demonArcher',
  'cityPatrol',
  'fieldMender',
  'covenantGuard',
  'caveCrawler',
  'gloomSeer',
  'crystalGolem',
  'ramSentinel',
  'galeWraith',
  'bandit',
])
  assert.ok(fieldTreasures[field(k)], k);
assert.equal(field('brute', { outpost: 0 }), 'garrison');
assert.equal(field('bandit', { sami: true, cutthroat: true }), 'sami');
assert.equal(field('bandit', { cutthroat: true, ambusher: true }), 'redKnife');
assert.equal(field('bandit', { ambusher: true, hidden: false }), 'redAmbush');
assert.deepEqual(sources, new Set(Object.keys(fieldTreasures)));
for (const flags of [
  { hp: 1 },
  { friend: true },
  { raidPost: true },
  { boss: true },
  { summoned: true },
  { practice: true },
  { blackwakeGuard: true },
  { bellNote: 0 },
])
  assert.ok(!field('stalker', flags));
for (const k of ['cow', 'dogmonkey', 'soldier', 'elite', 'resident', 'company', 'bloodMirror']) assert.ok(!field(k));
assert.ok(!fieldSource({ kind: 'prairieProwler' }));
console.log(
  ids.length,
  'tables,',
  bossIds.length,
  'recorded bosses,',
  draws,
  'seeded first draws · expected',
  expected,
  'observed',
  actual,
);
