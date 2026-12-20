// Confirm that the active party and its magic stay visible when the scene uses a different rendering path.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import puppeteer, { startCampaign } from './browser.mjs';
const target = process.argv[2] || 'http://localhost:5173/';
const file = !target.startsWith('http');
const browser = await puppeteer.launch({ headless: true, fullGround: file, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (file) {
    await page.setOfflineMode(true);
    await page.evaluateOnNewDocument(() => localStorage.setItem('riftbound.prologue.seen.v1', '1'));
  }
  await page.goto((file ? pathToFileURL(resolve(target)).href : target) + '?seed=12345&manual');
  await page.waitForSelector('#acceptOrigin', { visible: true });
  await page.click('[data-class=hemomancer]');
  await startCampaign(page);
  const rows = await page.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek(),
      a = P.player;
    const g = document.getElementById('game').getContext('2d'),
      fill = g.fillText;
    const words = new Set();
    g.fillText = function (s, ...args) {
      words.add(s);
      return fill.call(this, s, ...args);
    };
    D.step(1 / 60, 3);
    D.act({ type: 'ultimate' });
    D.step(1 / 60, 42);
    const party = P.slots[0].crimson;
    const entry = D.far(18100) + 11200,
      rows = [];
    for (const [site, x, y] of [
      ['camp', a.x, a.y],
      ['covenant', entry + 1680, 5350],
      ['maw', entry + 2350, 11010],
      ['underroads', P.halls[0].x, P.halls[0].y],
      ['sky', P.aeris.x, P.aeris.y + 120],
      ['march', 63402, 15156],
    ]) {
      D.teleport(x, y);
      D.step(1 / 60, 12);
      D.zoomNow();
      words.clear();
      D.render();
      rows.push([site, party.allies.filter((v) => words.has(v.name)).length, party.eclipse > 0]);
    }
    g.fillText = fill;
    return rows;
  });
  console.log(rows);
  for (const [site, count, active] of rows) {
    assert.equal(count, 2, site);
    assert.equal(active, true, site);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
