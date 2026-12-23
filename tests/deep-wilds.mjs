// Expansion smoke test. Run with npm run dev in another terminal, then npm run test:depth.
import assert from 'node:assert/strict';
import puppeteer, { base } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=12345&manual=1', { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__riftboundDebug);
  const world = await page.evaluate(() => {
    const d = window.__riftboundDebug;
    return {
      details: d.worldDetails(),
      hash: d.worldHash(),
      counts: d.counts(),
      campChests: d.peek().chests.filter((c) => c.outpost).length,
    };
  });
  assert.equal(world.details.width, 73902);
  assert.equal(world.details.height, 48456);
  assert.equal(world.details.discoveries.length, 42);
  assert.equal(world.details.waypoints, 65);
  assert.equal(world.details.quests, 28);
  assert.equal(world.counts.chests - world.campChests, 226);
  const result = await page.evaluate(() => {
    const d = window.__riftboundDebug;
    d.start();
    const initial = d.peek().slots[0].lootState.coins;
    const relic = d.worldDetails().discoveries.find((o) => o.kind === 'cache');
    d.teleport(relic.x, relic.y);
    for (const e of d.peek().enemies) if (e.cacheGuard === relic.id) e.hp = 0;
    d.interact();
    d.step(1 / 60);
    const first = d.peek().slots[0].lootState.coins - initial;
    d.interact();
    d.step(1 / 60);
    const second = d.peek().slots[0].lootState.coins - initial;
    d.render();
    return { first, second };
  });
  assert.equal(result.first, 14);
  assert.equal(result.second, 14);
  assert.deepEqual(errors, []);
  console.log('Deep Wilds: world size, discovery count, one-time reward and browser render passed.');
} finally {
  await browser.close();
}
