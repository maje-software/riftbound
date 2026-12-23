// The talent trees as data (no browser): every class has three trees of seven tiers, every tier can be reached with the
// points of the tiers below, ids are unique, effects use known keys, and each ability's final branch is a real one.
// In the game (learning, resetting, what talents give) they are played by tests/frostfall.mjs and tests/talents-play.mjs.
import assert from 'node:assert/strict';
import { TREES, treesOf } from '../src/player/talentTrees.js';

const KEYS = new Set([
  'orb',
  'stream',
  'memory',
  'shell',
  'capacity',
  'shellTime',
  'overflow',
  'reach',
  'sworn',
  'link',
  'linkTime',
  'orbDmg',
  'affinity',
  'swornDmg',
  'crit',
  'haste',
  'defense',
  'hp',
  'dmg',
  'critDmg',
  'heal',
  'leech',
  'taken',
  'lowTaken',
  'move',
  'regen',
  'stunned',
  'bleed',
  'poison',
  'minion',
  'cdAll',
  'costAll',
  'tal',
  'path',
  ...[0, 1, 2, 3, 4].flatMap((i) => ['cd' + i, 'cost' + i]),
]);
const TIER = 5,
  ids = new Set();
let count = 0;
for (const cls of Object.keys(TREES)) {
  const trees = treesOf(cls);
  assert.equal(trees.length, 3, `${cls}: three spec trees`);
  for (const tr of trees) {
    assert.equal(tr.tiers.length, 7, `${cls}.${tr.id}: seven tiers`);
    assert.equal(tr.tiers[6].length, 1, `${cls}.${tr.id}: one capstone`);
    let below = 0;
    tr.tiers.forEach((tier, t) => {
      assert.ok(below >= t * TIER, `${cls}.${tr.id}: tier ${t + 1} needs ${t * TIER} points but only ${below} lie below it`);
      for (const x of tier) below += x.ranks;
    });
    for (const x of tr.talents) {
      count++;
      assert.ok(!ids.has(x.id), `duplicate talent id ${x.id}`);
      ids.add(x.id);
      assert.ok(x.ranks >= 1 && x.ranks <= 5, `${x.id}: 1 to 5 ranks`);
      assert.ok(x.text.endsWith('.'), `${x.id}: its text is a sentence`);
      for (const k of Object.keys(x.gives)) assert.ok(KEYS.has(k), `${x.id}: unknown effect ${k}`);
      if (x.gives.tal) assert.ok(x.gives.tal[0] < 5 && x.gives.tal[1] < 3, `${x.id}: ability upgrade out of range`);
      if (x.gives.path)
        assert.ok(x.ranks === 1 && x.gives.path[0] < 5 && [1, 2].includes(x.gives.path[1]), `${x.id}: final branch`);
    }
    const total = tr.talents.reduce((s, x) => s + x.ranks, 0);
    assert.ok(total >= 35 && total <= 50, `${cls}.${tr.id}: ${total} points in the tree (35 to 50 expected)`);
  }
}
console.log(`Talent trees passed: ${Object.keys(TREES).length} classes, ${count} talents`);
