// Fast shoreline consistency checks. Run with node tests/shore.mjs, without a browser.
import {channelX} from '../src/world/sound.js';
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
assert.equal(coastline.filter(l=>l.length>2000).length, 2, 'two large landmasses');
for(let y=24;y<48450;y+=23)assert.ok(shoal(channelX(y),y)<0,'uninterrupted deep channel at '+y);
for (const [x, y] of coastline.flat()) assert.ok(Math.abs(shoal(x, y)) < 0.01, 'the atlas and collision share a waterline');
for (const [x, y] of [
  [48000, 3700],
  [62000, 18800],
  [64100, 7140],
  [29960, 43200],
])
  assert.ok(atSea(x, y), 'open fjord');
assert.equal(onIsle(6500, 38300, 90)?.id, 'isle');
assert.equal(onIsle(55400, 44500, 90)?.id, 'claw');
const rocks = isles.filter((o) => o.skerry);
assert.ok(rocks.length>=30);
for (const { x, y } of rocks) {
  assert.ok(mainSea(x, y, -60), 'separated from the mainland');
  assert.ok(!atSea(x, y, 20), 'safe to land');
}
// Simulate a seed placing a required site at the back of a bay.
const site = { x: 64100, y: 7140, margin: 205 };
draw([site]);
assert.equal(coastline.filter(l=>l.length>2000).length, 2, 'a protected site joins one of the main shores');
assert.ok(!atSea(site.x, site.y, site.margin));
draw();
assert.ok(atSea(site.x, site.y), 'a rebuild clears previous placements');
console.log('Shore test passed');
