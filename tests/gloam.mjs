// node tests/gloam.mjs [dev-url]. The two passes and the endgame gate should be verified independently.
import assert from 'node:assert/strict';
import { passes, spines, crags, spineRoute, onSpine } from '../src/world/gloam.js';
import { rimWall } from '../src/world/umbrage.js';
import { sea } from '../src/world/tide.js';
import puppeteer from './browser.mjs';
for (const arm of spines)
  for (let i = 1; i < arm.length; i++) {
    const a = arm[i - 1],
      b = arm[i];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r, 'unintended opening in the range');
  }
// Walk across the former blind trail in cross-sections. Even the smallest
// creatures must see a continuous wall, with open ground at the approach.
const [, outer, westLip] = spines;
const westWall = outer.filter((p) => p.x < 26500 && p.y > 23700 && p.y < 26300);
for (let y = 23910; y <= 26100; y += 8) {
  const intersects = (p) => Math.abs(p.y - y) < p.r,
    left = Math.max(...westWall.filter(intersects).map((p) => p.x)),
    right = Math.min(...westLip.filter(intersects).map((p) => p.x));
  assert.ok(Number.isFinite(left) && Number.isFinite(right), `missing west wall at ${y}`);
  for (let x = left; x < right; x += 4)
    assert.ok(onSpine(x, y, 0), `open seam southwest of Nightgate at ${x},${y}`);
}
assert.ok(!onSpine(25898, 23678, 60), 'west saddle closed off the approach');
// Temporarily seal the two marked passes. On a 20 unit flood fill, an adventurer must now be unable to exit.
function flood(x, y, plug, air = false) {
  const cols = 1000,
    rows = 1740,
    seen = new Uint8Array(cols * rows),
    todo = [];
  let escaped = false,
    throne = false;
  function visit(k) {
    if (seen[k]) return;
    seen[k] = 1;
    const a = (k % cols) * 20 + 20000,
      b = Math.floor(k / cols) * 20;
    if (rimWall(a, b, 14, air) || passes.some((q, i) => plug & (1 << i) && Math.hypot(a - q.x, b - q.y) < 346)) return;
    if (a === 20000 || a === 39980 || b === 0 || b === 34780) {
      escaped = true;
      return;
    }
    if (a === 28800 && b === 27200) throne = true;
    todo.push(k);
  }
  visit((y / 20) * cols + (x - 20000) / 20);
  while (todo.length && !escaped) {
    const k = todo.pop();
    visit(k - 1);
    visit(k + 1);
    visit(k - cols);
    visit(k + cols);
  }
  return { escaped, throne };
}
assert.equal(flood(28000, 18800, 3).escaped, false, 'leak around the passes');
for (const mask of [1, 2]) assert.equal(flood(28000, 18800, mask).escaped, true, 'sealed saddle');
assert.equal(flood(28800, 27200, 0).escaped, false, 'entry without killing the watch');
assert.equal(flood(28000, 18800, 3).throne, false, 'marches and sealed basin joined');
sea.unsealed = true;
assert.equal(flood(28000, 18800, 3).throne, true, 'Nightgate never opened');
assert.equal(flood(28000, 18800, 3, true).throne, false, 'flight bypasses Nightgate');
for (const [i, start] of [
  { x: 18800, y: 15600 },
  { x: 33380, y: 11280 },
].entries()) {
  for (const locked of [false, true]) {
    sea.unsealed = !locked;
    let a = start,
      nearest = Infinity;
    const path = spineRoute(start, { x: 29000, y: 28340 }, locked);
    assert.ok(path.length, 'pin route missing');
    for (const b of path) {
      for (let j = 1; j < 501; j++) {
        const x = a.x + ((b.x - a.x) * j) / 500,
          y = a.y + ((b.y - a.y) * j) / 500;
        assert.ok(!rimWall(x, y, 14), 'pin cuts through the range');
        nearest = Math.min(nearest, Math.hypot(x - passes[i].x, y - passes[i].y));
      }
      a = b;
    }
    assert.ok(nearest < 250, 'wrong crossing');
    assert.ok(locked ? a.y < 23120 : a.y === 28340, 'pin points past the locked gate');
  }
}
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.goto((process.argv[2] || 'http://localhost:5173/') + '?seed=4242&manual=1');
  await page.waitForFunction(() => !!window.__riftboundDebug);
  const { course, bad } = await page.evaluate(async () => {
    const D = window.__riftboundDebug,
      { launchPad, sailCourse } = await import('/src/world/sky.js');
    const { passes, crags } = await import('/src/world/gloam.js');
    return {
      course: [launchPad, ...sailCourse].map((q) => ({ x: q.x, y: q.y - D.SKY })),
      bad: passes.some((p) => D.collides(p.x, p.y, 22)) || crags.some((p) => !D.collides(p.x, p.y, 14)),
    };
  });
  assert.equal(bad, false, 'terrain collision does not match a pass or peak');
  for (let i = 1; i < course.length; i++) {
    const a = course[i - 1],
      b = course[i];
    for (let j = 0; j < 100; j++)
      assert.ok(!onSpine(a.x + ((b.x - a.x) * j) / 100, a.y + ((b.y - a.y) * j) / 100, 90), 'Sky Relay route intersects a peak');
  }
  console.log(
    'Gloamspine passed:',
    crags.length,
    'peaks, two passages, ground and flight restrictions, map routing and Sky Relay.',
  );
} finally {
  await browser.close();
}
