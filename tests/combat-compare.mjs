// Compare repeated untraced combat runs only after checking that both builds faced the same attacks.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const mode = ['--pacing', '--barrage', '--sustain', '--cadence'].includes(args[0]) ? args.shift().slice(2) : 'pacing';
const split = args.indexOf('--');
assert.ok(split > 0 && args.length === split * 2 + 1, 'Usage: node tests/combat-compare.mjs [mode] old1 old2 -- new1 new2');
const folders = args.filter((arg) => arg !== '--');
const runs = folders.map((dir) => JSON.parse(fs.readFileSync(path.join(dir, mode + '.json'), 'utf8')));
const names = Object.keys(runs[0]);
if (mode === 'pacing') {
  assert.ok(names.includes('critical') && names.includes('enemy1000'), 'Incomplete capture');
} else {
  const counts =
    mode === 'sustain' ? Array(6).fill(1000) : mode === 'cadence' ? [1000, 1000] : [1000, 1000, 1000, 1000, 2000, 4000];
  assert.deepEqual(
    names,
    counts.map((n, i) => 'volley' + n + '-' + (i + 1)),
    'Incomplete capture',
  );
}
for (const [index, run] of runs.entries()) {
  assert.deepEqual(Object.keys(run), names, folders[index]);
  for (const name of names) {
    const sample = run[name];
    const expected = runs[0][name];
    const where = folders[index] + ' / ' + name;
    assert.deepEqual(sample.before, expected.before, where + ' initial state');
    const field = mode === 'pacing' ? 'snapshots' : 'state';
    assert.ok(sample.before && sample[field], where + ' missing checkpoint');
    if (mode === 'pacing') assert.equal(sample.snapshots.length, Math.ceil(sample.trace.length / 100), where + ' checkpoints');
    assert.deepEqual(sample[field], expected[field], where + ' combat state');
    assert.equal(sample.trace.length, expected.trace.length, where + ' ticks');
    if (mode !== 'pacing') assert.equal(sample.trace.length, 100);
    assert.ok(sample.trace.length && Number.isFinite(sample.cpu), where + ' missing samples');
    // Cosmetic particles have independent randomness. Cadence records callback intervals only.
    if (mode === 'cadence') continue;
    for (const [i, row] of sample.trace.entries()) {
      assert.deepEqual(row.slice(3, 6), expected.trace[i].slice(3, 6), where + ' shots or casts at tick ' + i);
      if (mode === 'sustain') assert.ok(row[3] >= 1000, where + ' dropped below 1,000 live shots');
    }
  }
}

const mean = (values) => values.reduce((sum, n) => sum + n, 0) / values.length;
function summarize(samples) {
  const rows = samples.flatMap((s) => s.trace);
  const intervals = mode === 'cadence';
  const times = rows.map((r) => (intervals ? r : r[2])).sort((a, b) => a - b);
  const n = times.length;
  const rank = (p) => times[Math.ceil(n * p) - 1];
  const low = (p) => 1000 / mean(times.slice(-Math.ceil(n * p)));
  const over = (ms) => times.filter((v) => v > ms).length;
  return [
    n,
    mean(times),
    rank(0.5),
    rank(0.95),
    rank(0.99),
    rank(0.999),
    times.at(-1),
    over(100),
    mean(samples.map((s) => s.cpu)),
    intervals ? null : mean(rows.map((r) => r[0])),
    intervals ? null : mean(rows.map((r) => r[1])),
    Math.max(...samples.flatMap((s) => s.heap)) / 2 ** 20,
    low(0.01),
    low(0.001),
    over(16.7),
    over(33.3),
    over(50),
    over(150),
  ].map((v) => (v == null ? '' : Number(v.toFixed(2))));
}
console.log(
  'scene,build,n,mean,p50,p95,p99,p999,max,over100,cpuMean,updateMean,drawMean,sampledHeapMaxMiB,low1,low01,over16_7,over33_3,over50,over150',
);
const groups = new Set(names.map((name) => name.replace(/-\d+$/, '')));
for (const name of groups) {
  const keys = names.filter((k) => k === name || k.startsWith(name + '-'));
  for (const [label, group] of [
    ['before', runs.slice(0, split)],
    ['after', runs.slice(split)],
  ]) {
    console.log([name, label, ...summarize(group.flatMap((run) => keys.map((k) => run[k])))].join(','));
  }
}
