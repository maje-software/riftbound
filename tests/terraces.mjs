// Verify projected footprint, crossing grades and connected high, middle and low ground.
import assert from 'node:assert/strict';
import { terraces, terracePoint, terraceWeight } from '../src/world/terraces.js';
import { landName } from '../src/world/landforms.js';
import { terrainZ, stepSupport } from '../src/world/elevation.js';
import { project, pickGround } from '../src/core/projection.js';
import { scarps } from '../src/world/scarps.js';
import { west } from '../src/world/tide.js';
import { enableBorders, regions, regionAt } from '../src/world/regions.js';

enableBorders();
const zones = new Set(),
  names = new Set();
const Z = ({ x, y }) => terrainZ(x, y);
let ramps = 0,
  probes = 0;
for (const t of terraces) {
  assert.ok(!names.has(t.name));
  names.add(t.name);
  if (t.layer === 0 && t.x < west) zones.add(regionAt(t.x, t.y).id);
  const outer = (a) => terracePoint(t, a, 1);
  const width = (a) => Math.hypot(outer(a).x - terracePoint(t, a, 0).x, outer(a).y - terracePoint(t, a, 0).y);
  assert.ok(width(t.ramp) > 1.5 * width(t.ramp + Math.PI), 'missing gentle approach at ' + t.name);
  let crossings = 0;
  for (let j = 0; j < 48; j++) {
    const a = t.ramp + (j * Math.PI) / 24,
      p = terracePoint(t, a, 0),
      q = outer(a);
    for (const fraction of [0, 0.5, 1]) {
      const v = terracePoint(t, a, fraction);
      assert.ok(Math.hypot(v.x - t.x, v.y - t.y) <= t.radius);
      assert.ok(Math.abs(terraceWeight(t, v.x, v.y) - (1 - fraction)) < 1e-7, 'edge mismatch ' + t.name);
      const at = project(v.x, v.y, Z(v));
      const aim = pickGround(at.x, at.y, v);
      assert.ok(Math.abs(aim.y - v.y) < 0.04, 'aim at ' + t.name);
      probes++;
    }
    // Cliffs, rivers and settlements can cut a shelf. There must still be
    // substantial traversable relief in the expected direction along its edge.
    const gain = (Z(p) - Z(q)) * (t.kind === 'basin' ? -1 : 1);
    if (gain < 18) continue;
    const up = stepSupport(p, q.x, q.y),
      down = stepSupport(q, p.x, p.y);
    if (up.ok && down.ok) crossings++;
  }
  assert.ok(crossings >= 3, 'buried rim at ' + t.name + ' · ' + crossings);
  ramps += crossings;
}
for (const r of regions) assert.ok(zones.has(r.id), r.name);
assert.ok(terraces.some((t) => t.x > west) && terraces.some((t) => t.layer === 1) && terraces.some((t) => t.layer === 2));

// These wide benches are real playable levels, not narrow rows of repeated outcrops.
for (const [name, x, y] of [
  ['Oakheart', 12060, 6420],
  ['The March Road', 29220, 18860],
  ['Snowblind Hollow', 37980, 27120],
  ['Caldera', 12000, 29960],
  ['The Split Mesa', 58240, 22840],
  ['The Old Grove', 40920, 44180],
  ['The Greyhook', west + 16460, 10760],
]) {
  const t = terraces.find((t) => t.name === name);
  assert.equal(landName(x, y), name);
  for (let i = -170; i <= 170; i += 34)
    for (let j = -140; j <= 140; j += 28) assert.ok(Math.abs(terrainZ(x + i, y + j) - t.level) < 10, name + ' plateau floor');
}
for (const [low, mid, high] of [
  [
    [16200, 14500],
    [14900, 14500],
    [18720, 14060],
  ],
  [
    [55600, 22700],
    [56800, 22700],
    [58000, 22700],
  ],
  [
    [48060, 18400],
    [48000, 12100],
    [50000, 12100],
  ],
]) {
  const [a, b, c] = [low, mid, high].map(([x, y]) => terrainZ(x, y));
  assert.ok(b - a > 42 && c - b > 30, 'missing tier near ' + mid);
}
// A climb through the cut should reach a highland beyond the thin original cliff.
const connected = scarps.filter((s) => terrainZ(s.x, s.y - 1100) - terrainZ(s.x, s.y + 350) > 38);
assert.ok(connected.length >= 12, 'disconnected cliff tops');
console.log(
  terraces.length +
    ' contours · ' +
    ramps +
    ' graded crossings · ' +
    probes +
    ' aim probes · ' +
    connected.length +
    ' raised approaches.',
);
