// Phase 0.5 throwaway: two tabs through the relay. Needs `npm run dev` and `npm run relay`.
// Usage: node tests/spike2tabs.mjs [lagMs] [jitterMs]
import puppeteer from 'puppeteer-core';
const lag = process.argv[2] || '50', jitter = process.argv[3] || '10';
const shots = process.env.SHOTS_DIR;
// Two separate browsers: a hidden tab pauses requestAnimationFrame, so tabs in one window can't both run.
const launch = () => puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new', args: ['--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'], defaultViewport: { width: 1000, height: 650 },
});
const browsers = [await launch(), await launch()];
const wait = ms => new Promise(r => setTimeout(r, ms));
const problems = [];
async function open(query, b) {
  const p = await b.newPage();
  p.on('pageerror', e => problems.push('page error: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') problems.push('console error: ' + m.text()); });
  await p.goto('http://localhost:5173/' + query, { waitUntil: 'load' });
  await p.click('#start');
  return p;
}
const host = await open(`?mp=new&name=Host&lag=${lag}&jitter=${jitter}`, browsers[0]);
await wait(800);
const room = await host.evaluate(() => window.__netSpike.room);
if (!room) throw new Error('host got no room code: ' + await host.evaluate(() => window.__netSpike.status));
const guest = await open(`?mp=${room}&name=Guest&lag=${lag}&jitter=${jitter}`, browsers[1]);
await wait(1500);

const ghostPos = p => p.evaluate(() => { const g = [...window.__netSpike.ghosts.values()][0]; const s = g?.buf.at(-1)?.s; return s ? { x: s.x, y: s.y, n: g.buf.length } : null; });
const before = await ghostPos(guest);
// Host walks right for 1.2 s; guest should see the ghost move about 220 px/s * 1.2 s.
await host.keyboard.down('d'); await wait(1200); await host.keyboard.up('d');
await wait(800);
const after = await ghostPos(guest);
const hostSeesGuest = await ghostPos(host);
if (shots) await guest.screenshot({ path: `${shots}/spike-guest.png` });
const badge = await guest.evaluate(() => [...document.body.children].at(-1).textContent);

console.log({ room, before, after, moved: after && before ? Math.round(after.x - before.x) : null, hostSeesGuest: !!hostSeesGuest, badge });
if (!before || !after || after.x - before.x < 150) problems.push('guest did not see the host move');
if (!hostSeesGuest) problems.push('host does not see the guest');
for (const b of browsers) await b.close();
if (problems.length) { console.error('FAILED\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('Two-tab spike test passed');
