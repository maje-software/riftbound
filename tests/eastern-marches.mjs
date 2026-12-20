// Offline smoke test of the portable eastern release. Pass the HTML path as the first argument.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';
import { chromePath } from './browser.mjs';

const executablePath =
  process.env.CHROME_PATH ||
  (await import('@sparticuz/chromium').then((c) => c.default.executablePath()).catch(() => chromePath));
const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: process.env.CI ? ['--disable-dev-shm-usage', '--no-sandbox'] : [],
});
try {
  const p = await browser.newPage(),
    errors = [];
  const url = pathToFileURL(resolve(process.argv[2] || 'Riftbound-Eastern-Marches-Optimised.html'));
  url.search = '?manual=1';
  const keys = ['riftbound-firstlight-v1', 'riftbound.profile', 'riftbound-firstlight-settings'];
  await p.setViewport({ width: 1366, height: 768 });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url().slice(0, 110));
  });
  await p.setOfflineMode(true);
  await p.evaluateOnNewDocument((keys) => {
    for (const k of keys) localStorage.setItem(k, 'retained');
  }, keys);
  await p.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForSelector('#eastRoutes', { visible: true, timeout: 60000 });
  const step = async (n = 1, render = false) =>
    p.evaluate(
      (n, render) => {
        const d = window.__riftboundDebug;
        d.step(1 / 60, n);
        if (render) d.render();
        const { player, minions } = d.peek();
        return { x: player.x, y: player.y, level: player.level, hp: player.hp, summons: minions.length };
      },
      n,
      render,
    );
  const start = await step(2, true);
  assert.equal(start.level, 50);
  assert.equal(start.x, 63402);
  assert.equal(start.y, 15068);
  const march = async (key, n) => {
    await p.keyboard.down(key);
    const result = await step(n, true);
    await p.keyboard.up(key);
    return result;
  };
  const through = await march('s', 41);
  assert(through.y > 15132, JSON.stringify(through));
  const back = await march('w', 49);
  assert(back.y < 15075, JSON.stringify(back));
  console.log('Walked both ways through the arch', through.y, back.y);
  await p.keyboard.press('3');
  await step(5);
  await p.keyboard.press('u');
  const army = await step(6, true);
  assert(army.summons >= 6, JSON.stringify(army));
  console.log('Summons', army.summons);
  const stops = [
    [63402, 15068],
    [63790, 15016],
    [65681, 14971],
    [64000, 12340],
    [58163, 18587],
    [58198, 7876],
    [72238, 15144],
    [70988, 23820],
  ];
  for (const i of [3, 1, 7, 6, 5, 4, 2, 0]) {
    await p.keyboard.press('F2');
    await p.waitForSelector('#eastTable[open]', { timeout: 3000 });
    await step();
    await p.click('[data-east="' + i + '"]');
    const r = await step(1, true);
    const gap = Math.hypot(stops[i][0] - r.x, stops[i][1] - r.y);
    console.log('Stop', i, Math.round(r.x), Math.round(r.y), 'landing offset', Math.round(gap));
    assert(gap < 3);
    assert.equal(r.summons, 0);
    assert.equal(r.hp, start.hp);
  }
  const check = await p.evaluate((keys) => keys.map((k) => localStorage.getItem(k)), keys);
  assert.deepEqual(
    check,
    keys.map(() => 'retained'),
  );
  assert.deepEqual(errors, []);
  console.log('PASS. Offline launch, travel, camp reset, gate, Necromancer and save isolation.');
} finally {
  await browser.close();
}
