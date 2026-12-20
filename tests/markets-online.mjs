// Put a guest purchase in flight as trade expires. Both browsers must agree before and after checkout.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const i = process.argv.indexOf('--relay'),
  relay = i < 0 ? '' : '&relay=' + encodeURIComponent(process.argv[i + 1]);
const startBrowser = () =>
  puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1280, height: 800 },
    args: [
      '--disable-gpu',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
const errors = [];
const hostBrowser = await startBrowser(),
  guestBrowser = await startBrowser();
async function enter(b, mp) {
  const p = await b.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&mp=' + mp + '&seed=12345' + relay);
  await p.waitForSelector('#roomInfo .code');
  if (mp !== 'new') await p.click('[data-class=hemomancer]');
  await startCampaign(p);
  await p.evaluate(async () => {
    const { netFrame } = await import('/src/net/replication.js');
    const D = __riftboundDebug;
    setInterval(() => {
      if (window.pauseStep) return;
      D.step(0.03);
      netFrame(0.03);
    }, 40);
  });
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  return p;
}
try {
  const host = await enter(hostBrowser, 'new');
  const code = await host.$eval('#roomInfo .code', (e) => e.textContent);
  const guest = await enter(guestBrowser, code);
  await host.waitForFunction(() =>
    __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked && s.avatar.classId === 'hemomancer'),
  );
  const start = await host.evaluate(async () => {
    const { personById } = await import('/src/quests/people.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { secureRoute } = await import('/src/world/prosperity.js');
    secureRoute('weir', 'sun');
    secureRoute('isle', 'sun');
    secureRoute('weir', 'moon');
    const remote = __riftboundDebug.peek().slots.find((s) => s.remote);
    const { x, y } = personById('hama');
    Object.assign(remote.avatar, { x, y: y + 15, tp: (remote.avatar.tp || 0) + 1, inv: 60 });
    setSupport(remote.avatar);
    remote.lootState.coins = 67;
    remote.privDirty = true;
    return { x, y, items: remote.bag.length };
  });
  await guest.waitForFunction(
    ({ x, y }) => {
      const p = __riftboundDebug.peek().player;
      return Math.hypot(p.x - x, p.y - y) < 40;
    },
    {},
    start,
  );
  await guest.evaluate(() => __riftboundDebug.act({ type: 'talk', op: 'shop', npc: 'hama', side: 'moon' }));
  const shelf = (price, gold) =>
    guest.waitForFunction(
      (n, coins) => {
        const b = document.querySelector('[data-buy="0"]');
        return (
          b?.offsetWidth &&
          +b.dataset.price === n &&
          document.getElementById('shopWallet').textContent.startsWith(coins + ' gold')
        );
      },
      { timeout: 12000 },
      price,
      gold,
    );
  await shelf(31, 67);
  await guest.click('[data-buy="0"]');
  await shelf(31, 36);
  const bill = () =>
    host.evaluate(() => {
      const s = __riftboundDebug.peek().slots.find((s) => s.remote);
      return [s.lootState.coins, s.bag.length, s.sim.shopSide];
    });
  assert.deepEqual(await bill(), [36, start.items + 1, 'sun']);
  // Let the second click reach the host before its next simulation tick.
  await host.evaluate(() => {
    window.pauseStep = true;
  });
  await guest.click('[data-buy="0"]');
  await host.waitForFunction(() =>
    __riftboundDebug
      .peek()
      .slots.find((s) => s.remote)
      .actions.some((a) => a.type === 'buy' && a.quote === 31),
  );
  await host.evaluate(async () => {
    const { restoreRoutes } = await import('/src/world/prosperity.js');
    restoreRoutes();
    window.pauseStep = false;
  });
  await shelf(36, 36);
  assert(await guest.$eval('[data-buy="0"]', (b) => !b.disabled));
  assert.deepEqual(await bill(), [36, start.items + 1, 'sun']);
  await host.evaluate(async () => {
    const { secureRoute } = await import('/src/world/prosperity.js');
    secureRoute('isle', 'sun');
    secureRoute('weir', 'sun');
  });
  await shelf(31, 36);
  await guest.click('[data-buy="0"]');
  await shelf(31, 5);
  assert.deepEqual(await bill(), [5, start.items + 2, 'sun']);
  assert.deepEqual(errors, []);
  console.log('Remote merchant, in-flight expiry and restock passed.');
} finally {
  await guestBrowser.close();
  await hostBrowser.close();
}
