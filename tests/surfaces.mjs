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
const flat = pawn(32890, 19700);
assert.equal(flat.z, 0);
assert.equal(isTrial(flat.x, flat.y), false);
const quay = travel(flat, 34010, 19700, 'strand', 0);
travel(quay, 32890, 19700, '', 0);
const top = travel(quay, 34670, 19700, 'west', 120);
const high = travel(top, 35160, 19700, 'bridge', 120);
const low = travel(pawn(35160, 19100), 35160, 19700, 'strand', 0);
travel(low, 35160, 20400, 'strand', 0);
travel(low, 35160, 19700, 'strand', 0);
travel(high, 35160, 19700, 'bridge', 120);
const east = travel(high, 35610, 19700, 'east', 120);
travel(east, 34670, 19700, 'west', 120);
travel(east, 35610, 20400, 'strand', 0);
travel(pawn(35610, 20400), 35610, 19700, 'east', 120);
travel(east, 36220, 19700, 'strand', 0);
travel(pawn(36220, 19700), 35610, 19700, 'east', 120);
travel(top, 34670, 21000, 'strand', 0);
travel(pawn(34670, 21000), 34670, 19700, 'west', 120);
blocked(high, 35160, 19450, 'rail');
blocked(top, 34670, 19300, 'wall');
blocked(pawn(34790, 19700), 34790, 19200, 'cliff');
blocked(pawn(34790, 19200), 34790, 19700, 'cliff');
blocked(low, 34790, 19700, 'cliff');
blocked(low, 35380, 19700, 'wall');
blocked(pawn(36080, 19900), 35700, 19900, 'slope');
blocked(pawn(35700, 19900), 36080, 19900, 'slope');
blocked(pawn(34410, 20500), 34650, 20500, 'cliff');
blocked(pawn(34880, 20250), 34880, 20900, 'wall');
blocked(pawn(34020, 19700), NaN, 19700, 'invalid');
for (const r of [6, 13, 21, 30]) {
  // Centre still lies on the ground. The leading edge alone reaches each blocker.
  assert.equal(blockedAt(34790, 19450 + r + 0.2, r, 'west'), false);
  assert.equal(blockedAt(34790, 19450 + r - 0.2, r, 'west'), true);
  assert.equal(blockedAt(35160, 19620 + r - 0.2, r, 'bridge'), true);
  assert.equal(blockedAt(35160, 19620 + r - 0.2, r, 'strand'), false);
  assert.equal(blockedAt(35260 - r + 0.2, 19700, r, 'strand'), true);
  assert.equal(blockedAt(35260 - r + 0.2, 19700, r, 'bridge'), false);
  assert.equal(blockedAt(35080 + 0.71 * r, 20500 - 0.71 * r, r), false, 'round footprint must clear outside corner');
  assert.equal(blockedAt(35080 + 0.7 * r, 20500 - 0.7 * r, r), true, 'round footprint clips inside corner');
  assert.equal(blockedAt(33500, 19620 + r - 0.2, r), true);
  assert.equal(blockedAt(33500, 19620 + r + 0.2, r), false);
  blocked(pawn(34405, 19610 + r + 5, '', r), 34505, 19610 + r - 15);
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
  { x: 34107, y: 19001 },
])
  for (const zoom of [0.8, 1, 1.7]) {
    const on = worldToScreen(high.x, high.y, high.z, cam, zoom);
    const under = worldToScreen(low.x, low.y, low.z, cam, zoom);
    assert.equal(under.x, on.x);
    assert.equal(under.y, (low.y - cam.y) * zoom);
    assert.ok(Math.abs(under.y - on.y - 120 * zoom) < 0.00001);
  }
console.log('Skybreak geometry passed. Eight surfaces, two supports at identical XY, four collision radii, three zoom levels.');
