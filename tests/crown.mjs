// Opening a causeway should change water into a walkable deck, leaving both decorated hall floors untouched.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=warrior]');
  await page.click('[data-class=warrior]');
  await startCampaign(page);
  const spans = await page.evaluate(async () => {
    const { rooms, sea, tideWall } = await import('/src/world/tide.js');
    const { landZ } = await import('/src/world/landforms.js');
    const { followPlayer } = await import('/src/core/camera.js');
    const D = window.__riftboundDebug,
      view = D.elevationProbe;
    D.step(1 / 60, 3);
    const sample = (x, y) => {
      const at = view.worldToScreen(x, y, landZ(x, y), view.cam, view.zoom);
      const u = Math.round((at.x * view.canvas.width) / innerWidth),
        v = Math.round((at.y * view.canvas.height) / innerHeight);
      return view.ctx.getImageData(u - 5, v - 5, 11, 11).data;
    };
    const difference = (a, b) => a.reduce((sum, c, i) => sum + Math.abs(c - b[i]), 0) / a.length;
    return rooms.slice(1).map((right, index) => {
      const left = rooms[index],
        x = (left.x + right.x) / 2,
        y = left.y;
      // Keep camera, simulation, lighting and time constant. Sample on both sides of the posts, clear of the SEALED plaque.
      D.teleport(x, y);
      followPlayer();
      function frame(stage) {
        sea.stage = stage;
        D.render();
        const floor = [480, 625].flatMap((d) => [sample(left.x + d, y - 62), sample(right.x - d, y + 62)]);
        return { floor, water: sample(x + 138, y - 46), blocked: tideWall(x, y, 16) };
      }
      const shut = frame(index),
        open = frame(index + 1);
      return {
        locked: shut.blocked,
        unlocked: !open.blocked,
        floorChange: Math.max(...shut.floor.map((f, i) => difference(f, open.floor[i]))),
        deckChange: difference(shut.water, open.water),
      };
    });
  });
  console.log('Sunken Crown spans', spans);
  assert.equal(spans.length, 2);
  for (const s of spans) {
    assert.ok(s.locked && s.unlocked, 'gate state should also govern collision');
    assert.ok(s.deckChange > 5, 'unlocked bridge did not appear');
    assert.ok(s.floorChange < 1, 'causeway painted over a decorated hall');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
