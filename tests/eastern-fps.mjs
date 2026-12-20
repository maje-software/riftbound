// Test real requestAnimationFrame cadence with the packaged game, disconnected and using software rendering.
// Run node tests/eastern-fps.mjs path/to/release.html
import { chromePath } from './browser.mjs';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const url = pathToFileURL(resolve(process.argv[2] || 'Riftbound-Eastern-Marches-Optimised.html'));
const b = await puppeteer.launch({
  executablePath:
    process.env.CHROME_PATH ||
    (await import('@sparticuz/chromium').then((m) => m.default.executablePath()).catch(() => chromePath)),
  headless: true,
  args: [
    ...(process.env.CI ? ['--no-sandbox'] : []),
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
});
try {
  const p = await b.newPage();
  let errors = [];
  p.on('pageerror', (e) => {
    if (errors.length === 0) console.error(e.stack);
    errors.push(e.message);
  });
  p.on('console', (e) => {
    if (e.text().includes('fps · frame')) console.log(e.text().slice(0, 620));
    else if (e.type() === 'error') console.error(e.text().slice(0, 130));
  });
  await p.setViewport({
    width: +process.env.W || 1366,
    height: +process.env.H || 768,
    deviceScaleFactor: +process.env.DPR || 1,
  });
  await p.setOfflineMode(true);
  await p.evaluateOnNewDocument((dbg) => {
    if (dbg) localStorage.setItem('riftbound-debug', '["fps"]');
    window.stamps = [];
    window.addEventListener('error', (e) => console.error(e.message));
    const tick = (ts) => {
      stamps.push(performance.now());
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, !!process.env.DEBUGFPS);
  await p.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForSelector('#eastRoutes', { visible: true, timeout: 70000 });
  const wait = (n) => new Promise((r) => setTimeout(r, n));
  await wait(4200);

  async function record(id, ms) {
    console.log('Start', id);
    await p.evaluate(() => (stamps.length = 0));
    await wait(ms);
    const r = await p.evaluate(() => {
      let d = stamps
        .slice(1)
        .map((v, i) => v - stamps[i])
        .sort((a, b) => a - b);
      const pct = (p) => Math.round(d[Math.floor(d.length * p)] * 10) / 10;
      let { player: a, minions: mm } = __riftboundDebug.peek();
      return {
        frames: d.length,
        fps: +((1e3 * d.length) / (stamps.at(-1) - stamps[0])).toFixed(2),
        med: pct(0.5),
        p95: pct(0.95),
        max: pct(0.999),
        jank: d.filter((v) => v > 50).length,
        hero: [Math.round(a.x), Math.round(a.y), a.hp, mm.length],
        res: document.querySelector('#game').width,
      };
    });
    assert(r.frames > 1);
    if (id === 'war') assert(r.hero[3] >= 6);
    console.log('RESULT', id, JSON.stringify(r));
  }
  await record('gate', 4600);
  await p.keyboard.down('s');
  await record('walk', 2500);
  await p.keyboard.up('s');
  await p.keyboard.press('F2');
  await p.waitForSelector('#eastTable[open]', { timeout: 4000 });
  await p.click('[data-east="1"]');
  await p.keyboard.press('3');
  await p.keyboard.press('u');
  await p.mouse.move(974, 387);
  await p.keyboard.down('j');
  await record('war', 4300);
  await p.keyboard.up('j');
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
