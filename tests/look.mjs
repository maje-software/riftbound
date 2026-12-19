// Takes a picture of the running game, for checking looks by eye (not a test). Needs `npm run dev`.
//   node tests/look.mjs out.png [x y | personId] [--keys g,e] [--js "D.step(1/60, 60)"] [--size 1600x900] [--class ranger] [--race vulpin] [--body female]
// x y: a place on today's map · personId: somebody from quests/cast · keys: pressed one after the other afterwards
// js: runs in the page before the keys, with D = window.__riftboundDebug and P = D.peek()
import puppeteer, { acceptOrigin } from './browser.mjs';

const args = process.argv.slice(2), opt = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args.splice(i, 2)[1]; };
const keys = (opt('keys') || '').split(',').filter(Boolean), js = opt('js'), cls = opt('class'), race = opt('race'), body = opt('body'), [width, height] = (opt('size') || '1600x900').split('x').map(Number);
const [out = 'look.png', a, b] = args;
const wait = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: 'new', fullGround: true, defaultViewport: { width, height } });
const page = await browser.newPage();
page.on('pageerror', e => console.error('page error:', e.message));
await page.goto('http://localhost:5173/?seed=12345');
await page.waitForFunction(() => !!window.__riftboundDebug?.peek, { timeout: 90000 });
if (cls) await page.click(`[data-class="${cls}"]`);
if (race) await page.click(`[data-race="${race}"]`);
await acceptOrigin(page);
if (body) await page.click(`[data-body="${body}"]`);
await page.click('#start');
await page.evaluate((a, b) => {
  const D = window.__riftboundDebug, o = a && b === null ? D.peek().people.find(o => o.id === a) : null;
  if (o) D.teleport(o.x, o.y + 40); else if (a) D.teleport(Number(a), Number(b));
}, a ?? null, b ?? null);
await wait(1500);
if (js) console.log(await page.evaluate(js => { const D = window.__riftboundDebug, P = D.peek(); return new Function('D', 'P', js)(D, P); }, js) ?? '');
for (const k of keys) { await page.keyboard.press(k); await wait(700); }
await wait(500);
await page.screenshot({ path: out });
console.log('Saved', out);
await browser.close();
