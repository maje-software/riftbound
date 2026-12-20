// Geometry regressions independent of Chrome, the network, world generation and draw order.
import assert from 'node:assert/strict';
import {
  setSupport,
  stepSupport,
  blockedAt,
  surfaceZ,
  surfaceAt,
  isTrial,
  MAX_SLOPE,
  MAX_STEP,
  surfaces,
  terrainState,
} from '../src/world/elevation.js';
import { project, worldToScreen, pickGround } from '../src/core/projection.js';

const pawn = (x, y, id = '', r = 13) => setSupport({ x, y, r }, id);
function travel(a, x, y, expected, z) {
  const p = stepSupport(a, x, y);
  assert.ok(p.ok, 'Unexpected stop ' + JSON.stringify([a, p]));
  assert.equal(p.surfaceId, expected);
  assert.equal(p.z, z);
  return pawn(x, y, expected, a.r);
}
function blocked(a, x, y, reason) {
  const before = { ...a },
    p = stepSupport(a, x, y);
  assert.equal(p.ok, false, JSON.stringify([a, p]));
  if (reason) assert.equal(p.reason, reason);
  assert.deepEqual([p.x, p.y, p.z, p.surfaceId], [a.x, a.y, a.z, a.surfaceId]);
  assert.deepEqual(a, before);
}
const flat = pawn(65790, 39400);
assert.equal(flat.z, 0);
assert.equal(isTrial(flat.x, flat.y), false);
const quay = travel(flat, 66910, 39400, 'strand', 0);
travel(quay, 65790, 39400, '', 0);
const top = travel(quay, 67570, 39400, 'west', 120);
const high = travel(top, 68060, 39400, 'bridge', 120);
const low = travel(pawn(68060, 38800), 68060, 39400, 'strand', 0);
travel(low, 68060, 40100, 'strand', 0);
travel(low, 68060, 39400, 'strand', 0);
travel(high, 68060, 39400, 'bridge', 120);
const east = travel(high, 68510, 39400, 'east', 120);
travel(east, 67570, 39400, 'west', 120);
travel(east, 68510, 40100, 'strand', 0);
travel(pawn(68510, 40100), 68510, 39400, 'east', 120);
travel(east, 69120, 39400, 'strand', 0);
travel(pawn(69120, 39400), 68510, 39400, 'east', 120);
travel(top, 67570, 40700, 'strand', 0);
travel(pawn(67570, 40700), 67570, 39400, 'west', 120);
blocked(high, 68060, 39150, 'rail');
blocked(top, 67570, 39000, 'wall');
blocked(pawn(67690, 39400), 67690, 38900, 'cliff');
blocked(pawn(67690, 38900), 67690, 39400, 'cliff');
blocked(low, 67690, 39400, 'cliff');
blocked(low, 68280, 39400, 'wall');
blocked(pawn(68980, 39600), 68600, 39600, 'slope');
blocked(pawn(68600, 39600), 68980, 39600, 'slope');
blocked(pawn(67310, 40200), 67550, 40200, 'cliff');
blocked(pawn(67780, 39950), 67780, 40600, 'wall');
blocked(pawn(66920, 39400), NaN, 39400, 'invalid');
for (const r of [6, 13, 21, 30]) {
  // Centre still lies on the ground. The leading edge alone reaches each blocker.
  assert.equal(blockedAt(67690, 39150 + r + 0.2, r, 'west'), false);
  assert.equal(blockedAt(67690, 39150 + r - 0.2, r, 'west'), true);
  assert.equal(blockedAt(68060, 39320 + r - 0.2, r, 'bridge'), true);
  assert.equal(blockedAt(68060, 39320 + r - 0.2, r, 'strand'), false);
  assert.equal(blockedAt(68160 - r + 0.2, 39400, r, 'strand'), true);
  assert.equal(blockedAt(68160 - r + 0.2, 39400, r, 'bridge'), false);
  assert.equal(blockedAt(67980 + 0.71 * r, 40200 - 0.71 * r, r), false, 'round footprint must clear outside corner');
  assert.equal(blockedAt(67980 + 0.7 * r, 40200 - 0.7 * r, r), true, 'round footprint clips inside corner');
  assert.equal(blockedAt(66400, 39320 + r - 0.2, r), true);
  assert.equal(blockedAt(66400, 39320 + r + 0.2, r), false);
  blocked(pawn(67305, 39310 + r + 5, '', r), 67405, 39310 + r - 15);
}
assert.equal(terrainState(high).valid, true);
assert.equal(terrainState({ ...high, z: 0 }).valid, false);
assert.equal(terrainState(low).valid, true);
assert.ok(surfaces.find((s) => s.id === 'steep').slope <= MAX_SLOPE);
assert.ok(surfaces.find((s) => s.id === 'scree').slope > MAX_SLOPE);
for (const s of surfaces) {
  const x = s.x + s.w / 2;
  let previous;
  for (let i = 1; i < 100; i++) {
    const y = s.y + (s.h * i) / 100;
    const z = surfaceZ(s, x, y);
    if (s.axis === 'N' && previous != null) assert.ok(z <= previous && previous - z <= MAX_STEP + 0.001);
    previous = z;
    const v = project(x, y, z);
    const p = pickGround(v.x, v.y, { z, surfaceId: s.id });
    assert.ok(Math.abs(p.y - y) < 0.01, s.id + ' inversion ' + y);
    assert.equal(surfaceAt(x, y, s.id).id, s.id);
  }
}
for (const cam of [
  { x: 0, y: 0 },
  { x: 67007, y: 38701 },
])
  for (const zoom of [0.8, 1, 1.7]) {
    const on = worldToScreen(high.x, high.y, high.z, cam, zoom);
    const under = worldToScreen(low.x, low.y, low.z, cam, zoom);
    assert.equal(under.x, on.x);
    assert.equal(under.y, (low.y - cam.y) * zoom);
    assert.ok(Math.abs(under.y - on.y - 120 * zoom) < 0.1);
  }
console.log('Skybreak geometry passed. Eight surfaces, two supports at identical XY, four collision radii, three zoom levels.');
