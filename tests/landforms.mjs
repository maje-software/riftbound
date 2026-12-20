// Sample the physical terrain across the continent, private rooms and both overlaid world maps.
import assert from 'node:assert/strict';
import { DEEP, SKY, OVERWORLD_WIDTH as W, far, world } from '../src/core/constants.js';
import { landZ, landName } from '../src/world/landforms.js';
import { bridges } from '../src/world/rivers.js';
import { decks, land, rooms } from '../src/world/tide.js';
import { MAX_SLOPE, MAX_STEP, causeway, shore, isTrial } from '../src/world/elevation.js';

// Sample both sides of lattice boundaries and the corners where a diagonal move combines two slopes.
let count = 0,
  peak = 0;
for (const layer of [0, SKY, DEEP]) {
  const right = layer ? W : W + 24600;
  for (let y = layer; y < layer + world.h; y += 53) {
    for (let x = 0; x < right; x += 47) {
      const z = landZ(x, y);
      assert.ok(z >= 0 && z <= 150);
      const dx = landZ(x + 0.5, y) - landZ(x - 0.5, y);
      const dy = landZ(x, y + 0.5) - landZ(x, y - 0.5);
      const grade = Math.hypot(dx, dy);
      peak = Math.max(peak, grade);
      assert.ok(grade < 0.39 && grade < MAX_SLOPE);
      assert.ok(Math.abs(landZ(x + 3, y + 4) - z) <= MAX_STEP);
      count++;
    }
  }
}
assert.ok(peak > 0.25, 'terrain should include steep, climbable grades');

// Each region has measurable relief. The relatively level villages should still be easy to traverse.
const districts = [
  // Include the approaches beyond the expanded town and harbour terraces.
  [3464, 17528, 1550],
  [6166, 6964],
  [10622, 2640],
  [28800, 27200],
  [39680, 17840],
  [48820, 16900],
  [57800, 11600],
  [14820, 25000],
  [66800, 19800],
  [6500, 38300],
  [16240, 40800],
  [30200, 37500],
  [42600, 40520],
  [55400, 44600],
  [far(10550), far(4550) + SKY, 280],
  [far(4800), far(4200) + DEEP, 360],
  ...land.map((o, i) => [o.x, o.y, i === 0 ? 1220 : 700]),
];
for (const [x, y, r = 790] of districts) {
  let lo = Infinity,
    hi = -Infinity;
  for (let dx = -r; dx <= r; dx += 44)
    for (let dy = -r; dy <= r; dy += 44) {
      if (dx * dx + dy * dy > r * r) continue;
      const z = landZ(x + dx, y + dy);
      lo = Math.min(lo, z);
      hi = Math.max(hi, z);
    }
  assert.ok(hi - lo > 10, 'flat district at ' + [x, y]);
  assert.ok(landName(x, y));
}

const Z = (p) => landZ(p.x, p.y);
for (const b of bridges) {
  for (const side of [-1, 1]) {
    assert.ok(Z(b) > landZ(b.x + side * b.long * b.ax, b.y + side * b.long * b.ay), 'bridge crown should clear both banks');
  }
}
for (const [x, y] of shore) assert.equal(landZ(x, y), 0);
for (let x = causeway.x; x <= causeway.x + causeway.w; x += 20) {
  for (const y of [causeway.y, causeway.y + causeway.h]) assert.equal(landZ(x, y), 0);
}
for (let x = 66800; x < 69260; x += 31) for (let y = 38500; y < 41500; y += 31) if (isTrial(x, y)) assert.equal(landZ(x, y), 0);

// Progress through each instance's actual room centres, including the Warren's dip and the Crown's descent.
const inRoom = (dx, y) => landZ(W + dx, y);
assert.ok(inRoom(2950, 1050) - inRoom(1350, 1050) > 60);
assert.ok(inRoom(2320, 3000) - inRoom(1200, 3650) > 32);
assert.ok(inRoom(3450, 3650) - inRoom(2320, 3000) > 32);
assert.ok(inRoom(2350, 7420) - inRoom(2350, 10000) > 70);
assert.ok(inRoom(3460, 13300) - inRoom(1120, 13300) > 60);
assert.ok(inRoom(1220, 15650) - inRoom(2370, 15650) > 40);
assert.ok(inRoom(3520, 15650) - inRoom(2370, 15650) > 60);
assert.ok(Z(decks[2]) - Z(decks[0]) > 50);
assert.ok(Z(rooms[0]) - Z(rooms[2]) > 70);

// Simulate an independent client visiting the layers in a different order.
const guest = await import('../src/world/landforms.js?guest');
for (const [x, y] of districts.reverse()) {
  for (const offset of [0, 0.5, 133.33]) assert.equal(landZ(x + offset, y + offset), guest.landZ(x + offset, y + offset));
}
console.log(
  'Natural terrain passed · ' +
    count +
    ' probes, max grade ' +
    peak.toFixed(3) +
    ', all regions, bridges, interiors and matching client heights.',
);
