// Character screen, saved appearance, and visual profile migration on resume.
import assert from 'node:assert/strict';
import puppeteer from './browser.mjs';
import { alter, part, validStyle, styleCount } from '../src/player/appearance.js';

const sample = { skin: 4, hair: 3, eye: 5, dye: 2, cut: 1, mark: 4 };
let code = 0;
for (const [partName, n] of Object.entries(sample)) code = alter(code, partName, n);
for (const [partName, n] of Object.entries(sample)) assert.equal(part(code, partName), n);
for (const bad of [undefined, null, NaN, '4', -1, 1.5, styleCount]) assert.equal(validStyle(bad), 0);

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  const on = (selector) => page.$eval(selector, (element) => element.getAttribute('aria-pressed') === 'true');
  await page.goto(base + '?manual&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  for (const key of ['race', 'class']) {
    const options = await page.$$eval('#originPicker [data-' + key + ']', (els, k) => els.map((e) => e.dataset[k]), key);
    assert.equal(new Set(options).size, 6);
    for (const id of options) {
      const selector = '[data-' + key + '=' + id + ']';
      await page.click(selector);
      assert.ok(await on(selector), id);
    }
  }
  await page.click('[data-class=ranger]');
  await page.click('[data-race=vulpin]');
  await page.click('[data-body=female]');
  for (const n of ['skin', 'hair', 'eye', 'dye']) await page.click('[data-paint=' + n + '][data-tone="' + sample[n] + '"]');
  await page.click('[data-step=cut][data-dir="1"]');
  await page.click('[data-step=mark][data-dir="-1"]');
  await page.click('[data-turn="1"]');
  await page.click('[data-walk]');
  assert.ok(await on('[data-walk]'));
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('riftbound.profile')).styleCode), code);
  await page.click('#start');
  const saved = await page.evaluate(async () => {
    const { saveCampaign } = await import('/src/save/campaign.js');
    if (!saveCampaign()) throw Error('Saving failed');
    localStorage.removeItem('riftbound.profile');
    return JSON.parse(localStorage.getItem('riftbound-firstlight-v1')).avatar;
  });
  assert.equal(saved.styleCode, code);
  await page.goto(base + '?manual&resume=1');
  await page.waitForSelector('[data-class=ranger]');
  for (const selector of ['[data-class=ranger]', '[data-race=vulpin]', '[data-body=female]', '[data-paint=skin][data-tone="4"]'])
    assert.ok(await on(selector), 'Restored preview ' + selector);
  assert.ok(await page.$eval('[data-class=mage]', (b) => b.disabled), 'Resume keeps the class');
  await page.click('[data-paint=eye][data-tone="1"]');
  code = alter(code, 'eye', 1);
  await page.click('#start');
  assert.equal(await page.evaluate(() => window.__riftboundDebug.peek().player.styleCode), code);
  assert.deepEqual(errors, []);
  console.log('Character screen and appearance persistence passed');
} finally {
  await browser.close();
}
