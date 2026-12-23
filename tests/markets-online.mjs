// Put a guest purchase in flight as trade expires. Both browsers must agree before and after checkout.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const { host, guest, errors, close } = await openPair({ classes: [null, 'hemomancer'], driven: 40 });
try {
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
  await close();
}
