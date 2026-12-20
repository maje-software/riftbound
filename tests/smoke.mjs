// Automated smoke test: drives the game in headless Chrome and fails on any runtime error.
// Usage: npm run dev   (in another terminal)
//        npm run smoke [-- <url>]          default url: http://localhost:5173/
// Env:   CHROME_PATH  path to Chrome/Edge (defaults to the standard Windows Chrome install)
//        SHOTS_DIR    if set, screenshots are written there
import puppeteer, { startCampaign } from './browser.mjs'; // finds Chrome on any OS
import fs from 'node:fs';
import path from 'node:path';

const url = process.argv[2] || 'http://localhost:5173/';
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const shotsDir = process.env.SHOTS_DIR;
if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: 'new',
  fullGround: true, // exercise the full terrain and title video as a returning player
  args: ['--autoplay-policy=no-user-gesture-required'],
  defaultViewport: { width: 1280, height: 800 },
});
const page = await browser.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push('page error: ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error') problems.push('console error: ' + m.text());
});
page.on('requestfailed', (r) => {
  // Chrome cancels a video or song download by itself when it pauses (the title video, once the game starts):
  // no error. A missing file still fails below, by its HTTP status.
  if (/\.(webm|mp4|mp3)$/.test(new URL(r.url()).pathname) && r.failure()?.errorText === 'net::ERR_ABORTED') return;
  problems.push('request failed: ' + r.url() + ' ' + r.failure()?.errorText);
});
page.on('response', (r) => {
  if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
});

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (name) => {
  if (shotsDir) await page.screenshot({ path: path.join(shotsDir, name + '.png') });
};
const text = (id) => page.$eval('#' + id, (el) => el.textContent);
const display = (id) => page.$eval('#' + id, (el) => getComputedStyle(el).display);
const check = (cond, msg) => {
  if (!cond) problems.push('check failed: ' + msg);
};

// 1. Title screen, start, basic movement and combat.
await page.goto(url, { waitUntil: 'load' });
await wait(600);
await shot('0-title');
await startCampaign(page);
await wait(1000);
check((await display('overlay')) === 'none', 'title overlay hides after start');
await page.mouse.move(900, 250);
for (const k of ['a', 'w']) {
  await page.keyboard.down(k);
  await wait(500);
  await page.keyboard.up(k);
}
for (const k of ['1', '2', '3', '4', '5']) {
  await page.keyboard.press(k);
  await wait(250);
}
await page.mouse.down({ button: 'left' });
await wait(700);
await page.mouse.up({ button: 'left' });
await page.keyboard.press(' ');
await wait(300);
await shot('1-play');

// 2. Panels open and close.
for (const [key, id] of [
  ['t', 'talents'],
  ['c', 'characterPanel'],
  ['b', 'bagPanel'],
]) {
  // Opening a window can take one long frame in a headless browser (software painting): wait for it, up to 3 s.
  const shown = (open) =>
    page
      .waitForFunction((id, open) => (document.getElementById(id).style.display !== 'none') === open, { timeout: 3000 }, id, open)
      .then(
        () => true,
        () => false,
      );
  await page.keyboard.press(key);
  check(await shown(true), `${id} opens with ${key.toUpperCase()}`);
  await wait(200);
  await shot('2-panel-' + id);
  await page.keyboard.press(key);
  check(await shown(false), `${id} closes with ${key.toUpperCase()}`);
}

// The full-size ground has been covered; load the next pages faster.
await page.evaluateOnNewDocument(() => {
  globalThis.__fastGround = true;
});

// 3. Shop: Vesper stands at spawn + (-125, 75). Walk there, open with E, close with Escape.
await page.goto(url, { waitUntil: 'load' });
await wait(400);
await startCampaign(page);
await wait(900);
await page.mouse.click(640 - 115, 400 + 70, { button: 'right' });
// Under load several seconds can pass while the engine has simulated just a few frames.
await page.waitForFunction(() => {
  const { player, merchant } = window.__riftboundDebug.peek();
  return Math.hypot(player.x - merchant.x, player.y - merchant.y) < 76;
}, { timeout: 9000 });
await page.keyboard.press('e');
await page.waitForSelector('#merchantPanel', { visible: true, timeout: 5000 });
check((await display('merchantPanel')) !== 'none', 'shop opens with E next to Vesper');
await shot('2-shop');
await page.keyboard.press('Escape');
await page.waitForSelector('#merchantPanel', { hidden: true, timeout: 5000 });
check((await display('merchantPanel')) === 'none', 'shop closes with Escape');

// 4. Only deliberate interaction at the distant altar should start the encounter.
await page.goto(url, { waitUntil: 'load' });
await wait(400);
await startCampaign(page);
await wait(900);
await page.evaluate(() => {
  const d = window.__riftboundDebug,
    o = d.peek().startingBloodAltar;
  d.teleport(o.x, o.y);
});
await wait(520);
check(await page.evaluate(() => __riftboundDebug.peek().blood.state === 'hidden'), 'the altar waits for an interaction');
await page.keyboard.press('e');
await page.waitForFunction(() => __riftboundDebug.peek().blood.state === 'summoning', { timeout: 7000 });
await wait(2500);
await shot('3-blood-summon');
await page.keyboard.press(' ');
await wait(2000);
await page.waitForFunction(() => __riftboundDebug.peek().blood.state === 'fighting', { timeout: 22000 });
await shot('4-blood-fight');
check((await display('bloodbar')) !== 'none', 'Blood God health bar shows');
check((await text('bloodphase')).includes('BLOOD COVENANT'), 'Blood God is in phase I');

await browser.close();
if (problems.length) {
  console.error('SMOKE TEST FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Smoke test passed' + (shotsDir ? ` (screenshots in ${shotsDir})` : ''));
