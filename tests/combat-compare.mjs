// Compare repeated untraced combat runs only after checking that both builds faced the same attacks.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const split = args.indexOf('--');
assert.ok(split > 0 && args.length === split * 2 + 1, 'Usage: node tests/combat-compare.mjs old1 old2 -- new1 new2');
const folders = args.filter((arg) => arg !== '--');
const runs = folders.map((dir) => JSON.parse(fs.readFileSync(path.join(dir, 'pacing.json'), 'utf8')));
const names = Object.keys(runs[0]);
assert.ok(names.includes('critical') && names.includes('enemy1000'), 'Incomplete capture');
for (const [index, run] of runs.entries()) {
  assert.deepEqual(Object.keys(run), names, folders[index]);
  for (const name of names) {
    const sample = run[name];
    const expected = runs[0][name];
    const where = folders[index] + ' / ' + name;
    assert.deepEqual(sample.before, expected.before, where + ' initial state');
    assert.deepEqual(sample.snapshots, expected.snapshots, where + ' combat state');
    assert.equal(sample.trace.length, expected.trace.length, where + ' ticks');
    // Cosmetic particle lifetimes use their own randomness. Match gameplay counts every tick.
    for (const [i, row] of sample.trace.entries()) {
      assert.deepEqual(row.slice(3, 6), expected.trace[i].slice(3, 6), where + ' shots or casts at tick ' + i);
    }
  }
}

const mean = (values) => values.reduce((sum, n) => sum + n, 0) / values.length;
function summarize(samples) {
  const rows = samples.flatMap((s) => s.trace);
  const times = rows.map((r) => r[2]).sort((a, b) => a - b);
  const n = times.length;
  const rank = (p) => times[Math.ceil(n * p) - 1];
  return [
    n,
    mean(times),
    rank(0.5),
    rank(0.95),
    rank(0.99),
    rank(0.999),
    times.at(-1),
    times.filter((v) => v > 100).length,
    mean(samples.map((s) => s.cpu)),
    mean(rows.map((r) => r[0])),
    mean(rows.map((r) => r[1])),
    Math.max(...samples.flatMap((s) => s.heap)) / 2 ** 20,
  ].map((v) => Number(v.toFixed(2)));
}
console.log('scene,build,n,mean,p50,p95,p99,p999,max,over100,cpuMean,updateMean,drawMean,sampledHeapMaxMiB');
for (const name of names) {
  for (const [label, group] of [
    ['before', runs.slice(0, split)],
    ['after', runs.slice(split)],
  ]) {
    console.log([name, label, ...summarize(group.map((run) => run[name]))].join(','));
  }
}
