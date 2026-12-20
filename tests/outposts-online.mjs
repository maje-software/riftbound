// Verify shared camp layout, authoritative guards and per-hero chest claims over the relay.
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
      D.step(0.03);
      netFrame(0.03);
    }, 40);
  });
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  return p;
}
try {
  const host = await enter(hostBrowser, 'new');
  const guest = await enter(guestBrowser, await host.$eval('#roomInfo .code', (e) => e.textContent));
  await host.waitForFunction(() =>
    __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.classId === 'hemomancer'),
  );
  const index = await host.evaluate(async () => {
    const { outposts } = await import('/src/world/outposts.js');
    const { slots } = await import('/src/core/state.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { chests } = await import('/src/world/chests.js');
    const s = outposts.find((s) => s.chest && s.fort && s.tier === 0);
    for (const { avatar: a } of slots) {
      Object.assign(a, { x: s.x, y: s.y, tp: (a.tp || 0) + 1, max: 5000, hp: 5000 });
      setSupport(a);
    }
    return {
      slot: chests.indexOf(s.chest),
      id: s.id,
      count: s.count,
      x: s.x,
      y: s.y,
      rarity: s.chest.rarity,
      tier: s.chest.tier,
    };
  });

  await guest.waitForFunction(
    (o) => {
      const p = __riftboundDebug.peek();
      return (
        Math.hypot(o.x - p.player.x, o.y - p.player.y) < 38 &&
        p.enemies.filter((e) => e.outpost === o.id && e.hp > 0).length === o.count
      );
    },
    { timeout: 16000 },
    index,
  );
  const local = async () =>
    await guest.evaluate(async (o) => {
      const m = await import('/src/world/chests.js'),
        c = m.chests[o.slot];
      return [c.outpost, c.x, c.y, c.rarity, c.tier, m.chestOpened(c), m.chestGuardCount(c)];
    }, index);
  assert.deepEqual(await local(), [index.id, index.x, index.y, index.rarity, index.tier, false, index.count]);

  await guest.keyboard.press('e');
  await new Promise((r) => setTimeout(r, 550));
  assert.equal((await local())[5], false);
  await host.evaluate(async (id) => {
    const { strike } = await import('/src/player/strike.js');
    for (const e of __riftboundDebug.peek().enemies) if (e.outpost === id && e.hp > 0) strike(e, 5000, 0);
    __riftboundDebug.interact();
  }, index.id);
  await guest.waitForFunction(
    (o) => !__riftboundDebug.peek().enemies.some((e) => e.outpost === o.id && e.hp > 0),
    { timeout: 10000 },
    index,
  );
  await host.waitForFunction(
    (o) => __riftboundDebug.peek().chests[o.slot].openedBy?.size === 1,
    { timeout: 9000 },
    index,
  );
  assert.equal((await local())[5], false);
  await guest.keyboard.press('e');
  await host.waitForFunction(
    (o) => __riftboundDebug.peek().chests[o.slot].openedBy?.size === 2,
    { timeout: 9000 },
    index,
  );
  await guest.waitForFunction(
    (o) => __riftboundDebug.peek().chests[o.slot].openedBy?.size === 1,
    { timeout: 9000 },
    index,
  );
  assert.equal((await local())[5], true);
  assert.deepEqual(errors, []);
  console.log('Each client claimed the coffer. Network camps passed.');
} finally {
  await guestBrowser.close();
  await hostBrowser.close();
}
