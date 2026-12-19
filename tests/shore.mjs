// Fast shoreline consistency checks. Run with node tests/shore.mjs, without a browser.
import assert from 'node:assert/strict';
import { shoal } from '../src/world/continent.js';
import { buildRelief, addSkerries, isles, coastline, atSea, mainSea, onIsle } from '../src/world/relief.js';

function draw(keep = []) {
  buildRelief(
    keep,
    () => true,
    () => {},
  );
  addSkerries();
}
draw();
assert.equal(coastline.length, 1, 'mainland is connected');
for (const [x, y] of coastline[0]) assert.ok(Math.abs(shoal(x, y)) < 0.01, 'the atlas and collision share a waterline');
for (const [x, y] of [
  [24000, 1850],
  [31000, 9400],
  [32050, 3570],
  [14980, 21600],
])
  assert.ok(atSea(x, y), 'open fjord');
assert.equal(onIsle(3250, 19150, 90)?.id, 'isle');
assert.equal(onIsle(27700, 22250, 90)?.id, 'claw');
const rocks = isles.filter((o) => o.skerry);
assert.equal(rocks.length, 21);
for (const { x, y } of rocks) {
  assert.ok(mainSea(x, y, -60), 'separated from the mainland');
  assert.ok(!atSea(x, y, 20), 'safe to land');
}
// Simulate a seed placing a required site at the back of a bay.
const site = { x: 32050, y: 3570, margin: 205 };
draw([site]);
assert.equal(coastline.length, 1, 'a protected site joins the mainland');
assert.ok(!atSea(site.x, site.y, site.margin));
draw();
assert.ok(atSea(site.x, site.y), 'a rebuild clears previous placements');
console.log('Shore test passed');
