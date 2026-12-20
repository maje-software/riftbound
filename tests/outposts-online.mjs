// Verify shared camp layout, authoritative guards and exclusive chest claims over the relay.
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

  // Stop the host clock while both inputs arrive. Each contender gets exactly one
  // interaction in the same simulation tick. The guest cannot choose receipt order.
  async function race(slot, guestFirst) {
    await host.evaluate((first) => {
      window.pauseStep = true;
      if (!first) __riftboundDebug.interact();
    }, guestFirst);
    await guest.evaluate(() => __riftboundDebug.act({ type: 'interact', receipt: -999 }));
    await host.waitForFunction(() => __riftboundDebug.peek().slots[1].actions.some((a) => a.type === 'interact'), {
      timeout: 8000,
    });
    return host.evaluate(
      async (slot, first) => {
        const { heroData } = await import('/src/save/hero.js');
        const D = __riftboundDebug,
          P = D.peek(),
          c = P.chests[slot];
        if (first) D.interact();
        const wallets = () => P.slots.map((s) => [s.progress.chests, s.lootState.coins, s.bag.length]);
        const before = wallets();
        D.step(0.03);
        window.pauseStep = false;
        return {
          opened: c.opened,
          saved: heroData().chests.includes(c.legacyId),
          changes: wallets().map((row, i) => row.map((v, j) => v - before[i][j])),
        };
      },
      slot,
      guestFirst,
    );
  }
  const unchanged = [0, 0, 0];
  assert.deepEqual(await race(index.slot, true), { opened: false, saved: false, changes: [unchanged, unchanged] });
  assert.equal((await local())[5], false);
  await host.evaluate((id) => {
    for (const e of __riftboundDebug.peek().enemies) if (e.outpost === id) e.hp = 0;
  }, index.id);
  await guest.waitForFunction(
    (o) => !__riftboundDebug.peek().enemies.some((e) => e.outpost === o.id && e.hp > 0),
    { timeout: 10000 },
    index,
  );
  // Guest arrives first although the host slot is processed first. Guest-side
  // simulation must never hand out loot, even with a clear yard.
  assert.equal(
    await guest.evaluate(async (slot) => {
      const { openChest, chests } = await import('/src/world/chests.js');
      openChest(chests[slot], 1);
      return chests[slot].opened;
    }, index.slot),
    false,
  );
  const won = await race(index.slot, true);
  assert.ok(won.opened && won.saved && won.changes[1][0] === 1 && won.changes[1][1] > 0);
  assert.deepEqual(won.changes[0], unchanged);
  await guest.waitForFunction((slot) => __riftboundDebug.peek().chests[slot].opened, { timeout: 9000 }, index.slot);
  assert.equal((await local())[5], true);
  // A second, guaranteed equipment chest goes to the host even when the guest
  // supplied a fabricated earlier timestamp. Both lids remain open on rejoin.
  const next = await host.evaluate(async () => {
    const { chests, chestGuardCount } = await import('/src/world/chests.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { OVERWORLD_WIDTH, world } = await import('/src/core/constants.js');
    const c = chests.find(
      (o) => !o.outpost && o.rarity === 'Rare' && !chestGuardCount(o) && o.x < OVERWORLD_WIDTH && o.y < world.h,
    );
    for (const { avatar: a } of __riftboundDebug.peek().slots) {
      Object.assign(a, { x: c.x, y: c.y, tp: (a.tp || 0) + 1 });
      setSupport(a);
    }
    return { slot: chests.indexOf(c), x: c.x, y: c.y };
  });
  await guest.waitForFunction(
    (o) => {
      const p = __riftboundDebug.peek().player;
      return Math.hypot(o.x - p.x, o.y - p.y) < 38;
    },
    { timeout: 14000 },
    next,
  );
  const second = await race(next.slot, false);
  assert.ok(second.opened && second.saved && second.changes[0][0] === 1 && second.changes[0][1] > 0);
  assert.equal(second.changes[0][2], 1);
  assert.deepEqual(second.changes[1], unchanged);
  await guest.waitForFunction((slot) => __riftboundDebug.peek().chests[slot].opened, { timeout: 9000 }, next.slot);
  await guest.close();
  await host.waitForFunction(() => __riftboundDebug.peek().slots.length === 1, { timeout: 15000 });
  const back = await enter(guestBrowser, code);
  await back.waitForFunction(
    (ids) => {
      const p = __riftboundDebug.peek();
      return ids.every((id) => p.chests[id].opened) && p.slots.find((s) => !s.remote).progress.chests === 1;
    },
    { timeout: 14000 },
    [index.slot, next.slot],
  );
  assert.deepEqual(errors, []);
  console.log('Guard locks, same-tick races in both orders, single payout, host save and rejoin passed.');
} finally {
  await guestBrowser.close();
  await hostBrowser.close();
}
