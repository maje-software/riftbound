// Check a real phase change, the moving front, the lasting imprint and the six backdrops.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1180, height: 710 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await startCampaign(page);
  const result = await page.evaluate(async () => {
    const { rooms } = await import('/src/world/annexes.js');
    const { maw, mawFight } = await import('/src/encounters/maw.js');
    const { dungeonRooms } = await import('/src/encounters/dungeon.js');
    const { rooms: crown } = await import('/src/world/tide.js');
    const { MAW_ARENA: A, MAW_CHOIR } = await import('/src/world/sanctuary.js');
    const { state } = await import('/src/core/state.js');
    const { cam, stillCanvas, onSurface } = await import('/src/render/canvas.js');
    const { turnstones } = await import('/src/render/turnstones.js');
    const { shapes } = await import('/src/combat/shapes.js');
    const D = __riftboundDebug;
    D.step(1 / 60, 2);
    D.teleport(A.x, A.y);
    Object.assign(maw, { mode: 'fight', phase: 1, edge: A.r, boss: { kind: 'maw', x: A.x, y: A.y, hp: 65, max: 100, hit: 0 } });
    mawFight.updateMob(maw.boss, 1 / 60);
    const wave = shapes.find((s) => s.maw && s.kind === 'wave');
    const tiles = maw.tiled;
    const synced =
      tiles.phase === 1 &&
      tiles.at === state.time + wave.delay &&
      tiles.speed === wave.speed &&
      tiles.gap === wave.gap &&
      tiles.gaps.every((q, i) => q === wave.gaps[i]);
    const g = stillCanvas(1180, 710).getContext('2d', { willReadFrequently: true });
    const before = state.time;
    cam.x = A.x - 590;
    cam.y = A.y - 355;
    const stamp = (seconds) => {
      state.time = tiles.at + seconds;
      g.clearRect(0, 0, 1180, 710);
      onSurface(g, () => {
        g.save();
        g.translate(-cam.x, -cam.y);
        turnstones('maw', A, A.r - 65, maw.tiled);
        g.restore();
      });
      function count(x) {
        const data = g.getImageData(x, 200, 170, 300).data;
        let checksum = 0;
        for (let i = 0; i < data.length; i += 4) checksum += data[i + 3];
        return checksum;
      }
      return [count(505), count(968)];
    };
    const phases = [-0.5, 0.6, 1.5, 6, 32].map(stamp);
    state.time = before;
    mawFight.reset();
    const wiped = maw.tiled === null;
    for (const [room, dx, dy] of [
      [MAW_CHOIR, -1090, -44],
      [crown[1], 1450, -345],
      [dungeonRooms[2], 349, -357],
      [rooms.warren[0], 271, -468],
      [rooms.belfry[0], 486, -462],
      [rooms.mine[0], 1146, -260],
    ]) {
      D.teleport(room.x, room.y);
      cam.x = room.x + dx - 590;
      cam.y = room.y + dy - 355;
      D.render();
    }
    return { synced, wiped, phases };
  });
  assert.deepEqual(errors, []);
  assert.ok(result.synced, 'The attacking wave and the tiling front must agree');
  assert.ok(result.wiped, 'A new run must have a pristine floor');
  const [before, start, middle, after, late] = result.phases;
  assert.deepEqual(before, [0, 0]);
  assert.ok(start[0] > 0 && start[1] === 0, 'Centre turns over first');
  assert.ok(middle[1] > 0 && after[1] > 0, 'Flip reaches the periphery');
  assert.deepEqual(after, late, 'The mosaic should settle and persist');
  console.log('UNDERHALL PASSED');
} finally {
  await browser.close();
}
