// Offline release check. Run node checkOn.mjs [path/to/Solo.html] in the project root.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import puppeteer, { chromePath } from './tests/browser.mjs';

const html = process.argv[2] || 'Riftbound-Ascendant.html';
const executablePath =
  process.env.CHROME_PATH ||
  (await import('@sparticuz/chromium').then((c) => c.default.executablePath()).catch(() => chromePath));
const browser = await puppeteer.launch({
  executablePath,
  args: executablePath === chromePath ? [] : ['--no-sandbox', '--disable-dev-shm-usage'],
  fullGround: true,
  skipPrologue: false,
  headless: true,
  defaultViewport: { width: 1366, height: 768 },
});
try {
  const page = await browser.newPage();
  const failures = [];
  page.on('pageerror', (e) => failures.push(e.message));
  page.on('request', (r) => {
    if (/^(https?|wss?):/.test(r.url())) failures.push(r.url().slice(0, 100));
  });
  await page.setOfflineMode(true);
  await page.evaluateOnNewDocument(() => {
    globalThis.soloClips = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer) globalThis.soloClips.push(this.buffer.sampleRate);
      return start.apply(this, args);
    };
  });
  const wait = (selector) => page.waitForSelector(selector, { visible: true, timeout: 45000 });
  const snap = (tag) => page.screenshot({ path: resolve(tmpdir(), 'altar-' + tag + '.jpg') });
  const mode = () => page.$eval('#trialModels', (e) => e.getAttribute('aria-pressed'));
  const className = () => page.$eval('[data-class][aria-pressed=true]', (e) => e.dataset.class);
  const portrait = (key) =>
    page.waitForFunction((id) => document.querySelector('#heroPortrait .face')?.dataset.medal === id, {}, key);
  const sound = async (rate, action) => {
    await page.evaluate(() => {
      globalThis.soloClips.length = 0;
    });
    await action();
    await page.waitForFunction((hz) => globalThis.soloClips.includes(hz), { timeout: 6000 }, rate);
  };
  await page.goto(pathToFileURL(resolve(html)).href, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait('[data-strike]');
  assert.equal(await mode(), 'true');
  assert.equal(await className(), 'necromancer');
  await snap('origin');
  await sound(24000, () => page.click('[data-strike]'));
  await page.keyboard.press('F8');
  assert.equal(await mode(), 'false');
  await page.keyboard.press('F8');
  assert.equal(await mode(), 'true');
  await page.click('[data-class=mage]');
  assert(await page.$eval('[data-strike]', (b) => b.hidden));
  for (const hero of ['warrior', 'ranger']) {
    await page.click('[data-class=' + hero + ']');
    await sound(32000, () => page.click('[data-strike]'));
  }
  await page.click('[data-class=necromancer]');
  await page.click('#acceptOrigin');
  await wait('#start:enabled');
  await snap('appearance');
  await page.click('#start');
  await wait('#prologue[open]');
  await page.keyboard.press('Escape');
  await portrait('moon.necromancer');
  await page.keyboard.down('d');
  await new Promise((resolve) => setTimeout(resolve, 520));
  await page.keyboard.up('d');
  await sound(24000, () => page.keyboard.press('1'));
  await page.keyboard.press('3');
  await page.keyboard.press('u');
  await snap('campaign');
  await page.keyboard.press('F8');
  await page.waitForFunction(() =>
    document.querySelector('#heroPortrait .face')?.dataset.medal?.startsWith('necromancer.'),
  );
  await page.keyboard.press('F8');
  await portrait('moon.necromancer');
  await page.keyboard.press('Escape');
  await wait('#quickSave');
  await page.click('#quickSave');
  assert.equal(await page.$eval('#quickSave', (e) => e.textContent), 'Campaign saved');
  // Deliberately change the preview before Continue. The saved class must win.
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait('#continueGame');
  await page.click('[data-class=ranger]');
  assert.equal(await className(), 'ranger');
  await page.click('#continueGame');
  await wait('#start:enabled');
  assert.equal(await className(), 'necromancer');
  await page.click('#start');
  await portrait('moon.necromancer');
  assert.deepEqual(failures, []);
  console.log(
    'PASS: offline startup, class previews and audio, prologue, combat, classic comparison, save and resume',
    html,
  );
} finally {
  await browser.close();
}
