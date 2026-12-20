// Same seed => identical map (rocks, trees, chests, terrain). Different seed => different map.
// Needs `npm run dev`. Usage: npm run test:world
import puppeteer from './browser.mjs'; // finds Chrome on any OS

const base = process.argv[2] || 'http://localhost:5173/';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  defaultViewport: { width: 1280, height: 800 },
});
const problems = [];
async function world(query) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  await page.goto(base + query, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__riftboundDebug?.worldHash);
  const w = await page.evaluate(() => ({
    seed: window.__riftboundDebug.worldSeed,
    hash: window.__riftboundDebug.worldHash(),
    counts: window.__riftboundDebug.counts(),
  }));
  await page.close();
  return w;
}
const a1 = await world('?seed=12345');
const a2 = await world('?seed=12345');
const b = await world('?seed=999');
const r1 = await world('');
const r2 = await world('');
console.table({ 'seed 12345 (1)': a1, 'seed 12345 (2)': a2, 'seed 999': b, 'random (1)': r1, 'random (2)': r2 });
if (a1.hash !== a2.hash) problems.push('same seed gave different worlds');
if (a1.seed !== 12345) problems.push('seed from URL was not used');
if (a1.hash === b.hash) problems.push('different seeds gave the same world');
if (r1.hash === r2.hash) problems.push('two random seeds gave the same world');
await browser.close();
if (problems.length) {
  console.error('FAILED\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('World determinism test passed');
