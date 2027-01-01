// Two independent players, one world. Race the exact same withdrawal and rejoin with a chest still in use.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    for (const [id, file] of Object.entries({
      S: 'core/state',
      A: 'core/actions',
      W: 'world/earthworks',
      C: 'world/coffers',
      T: 'world/towns',
      TP: 'player/teleport',
      H: 'save/archive',
      U: 'ui/frontierPanel',
      B: 'player/build',
      P: 'save/campaign',
    }))
      window[id] = await import('/src/' + file + '.js');
    window.k = W.keyAt(5850, 7350);
    window.house = k - 3 - 2 * W.ROW;
    window.chest = k + 2;
    window.build = (op, k) => A.queueAction({ type: 'build', op, k, was: W.stamp(k) });
    window.box = () => C.chestAt(chest);
    window.tonics = () => S.bag.find((it) => it.tonic === 'swift')?.qty || 0;
    window.refresh = () => {
      U.frontierFrame(200);
      return !!document.querySelector('.townHall .stash');
    };
  });
}
const pair = await openPair({ classes: ['warrior', 'ranger'], setup, driven: 24, width: 1366, height: 768 });
const { host, guest, errors } = pair;
const wait = { timeout: 9000 };
async function open(page) {
  await page.keyboard.press('e');
  await page.waitForFunction(() => refresh() && box(), wait);
}
try {
  await host.waitForFunction(() => S.slots[1]?.avatar.originLocked);
  await host.evaluate(async () => {
    const { enemies } = await import('/src/world/map.js');
    const { giveTonic } = await import('/src/items/tonics.js');
    for (const e of enemies) if (Math.hypot(e.x - 5850, e.y - 7350) < 1500) e.hp = 0;
    TP.teleportTo(5850, 7410);
    S.asPlayer(S.slots[1], () => {
      TP.teleportTo(W.midX(house), 7350);
      S.lootState.coins = 40;
      giveTonic('swift');
    });
    W.deposit({ wood: 100, stone: 14, iron: 5 });
    build('bell', k);
  });
  await guest.waitForFunction(() => S.player.x === 5670 && W.tile(k)?.prop === 'bell' && tonics() === 1, wait);
  assert.equal(await guest.evaluate(() => B.preview({ op: 'cottage', k: house, was: W.stamp(house) }).error), undefined);
  await guest.evaluate(() => build('cottage', house));
  await host.waitForFunction(() => T.townAt(k)?.rank === 1, wait);
  await guest.waitForFunction(() => T.townAt(k)?.rank === 1, wait);
  const who = (p) =>
    p.evaluate(() => {
      __riftboundDebug.render();
      const b = T.townAt(k),
        h = b.tenants[0];
      return [b.name, h.name, h.trade.job, h.route, b.income];
    });
  assert.deepEqual(await who(guest), await who(host));
  await host.evaluate(() => S.asPlayer(S.slots[1], () => TP.teleportTo(5850, 7350)));
  await guest.waitForFunction(() => S.player.x === 5850 && S.lootState.coins === 40, wait);
  await guest.keyboard.press('e');
  await guest.waitForSelector('.townHall .tenant button', wait);
  await guest.click('.townHall .tenant button');
  await guest.waitForFunction(() => S.lootState.coins === 32 && W.stores.wood === 50, wait);
  await guest.keyboard.press('Escape');
  await host.waitForFunction(() => S.slots[1].townKey == null, wait);
  await host.evaluate(() => {
    W.workday.elapsed = 89.99;
    build('coffer', chest);
    TP.teleportTo(W.midX(chest), 7410);
    S.asPlayer(S.slots[1], () => TP.teleportTo(W.midX(chest), 7350));
  });
  await guest.waitForFunction(() => W.tile(chest)?.prop === 'coffer' && S.player.x === 5970 && W.stores.wood === 50, wait);
  assert.equal(await guest.evaluate(() => !!box()), false);
  await open(guest);
  await guest.click('[data-bin=bag][aria-label*="Quicksilver"]');
  await host.waitForFunction(() => box()?.items[0]?.tonic === 'swift', wait);
  await guest.waitForFunction(() => box()?.items.length === 1 && !tonics(), wait);
  assert.deepEqual(
    await host.evaluate(() => {
      const s = S.slots[1],
        visitor = JSON.parse(localStorage.getItem('riftbound.visitor.v1.' + s.visitor + '.' + s.heroId));
      return [H.readSlot().works.chests[0][1][0].tonic, visitor.bag.some((it) => it.tonic === 'swift')];
    }),
    ['swift', false],
  );
  assert.equal(
    await host.evaluate(async () => {
      const { saveTransfer } = await import('/src/save/visitors.js');
      const s = S.slots[1],
        key = 'riftbound.visitor.v1.' + s.visitor + '.' + s.heroId;
      const old = localStorage.getItem(key);
      const ok = saveTransfer(s, () => false);
      if (ok || localStorage.getItem(key) !== old) return false;
      const interrupted = saveTransfer(s, () => {
        throw Error('Interrupted world save');
      });
      return !interrupted && localStorage.getItem(key) === old;
    }),
    true,
  );
  // Switching straight to the Atlas keeps the book open, but the guest is no longer viewing the chest.
  await guest.click('#frontPanel [data-tab="map"]');
  await guest.waitForFunction(() => U.frontTab === 'map' && !box(), wait);
  await host.waitForFunction(() => {
    const s = S.slots[1];
    return s.sim.talentsPaused && s.boxKey == null && s.townKey == null;
  }, wait);
  await guest.keyboard.press('Escape');
  await host.waitForFunction(() => !S.slots[1].sim.talentsPaused, wait);
  await open(guest);
  await open(host);
  // Both players hold the same version even if one packet is delivered later.
  const quote = await guest.evaluate(() => {
    const { id, name, qty } = box().items[0];
    return { type: 'town', prop: 'coffer', k: chest, op: 'take', version: box().version, index: 0, id, name, qty };
  });
  const submit = (p, order) => p.evaluate((q) => A.queueAction(q), order);
  await Promise.all([submit(host, quote), submit(guest, quote)]);
  await guest.waitForFunction(() => box()?.items.length === 0, wait);
  const total = () => host.evaluate(() => S.slots.reduce((sum, s) => sum + S.asPlayer(s, tonics), 0));
  assert.equal(await total(), 1);
  const winner = (await host.evaluate(() => tonics())) ? host : guest;
  const store = async (p) => {
    await p.waitForFunction(() => refresh() && !!document.querySelector('[data-bin=bag][aria-label*="Quicksilver"]'), wait);
    await p.click('[data-bin=bag][aria-label*="Quicksilver"]');
    await guest.waitForFunction(() => box()?.items.length === 1, wait);
  };
  await store(winner);
  await submit(guest, quote);
  // A client cannot withdraw a fresh copy with an old quote, or at a distance with the current one.
  // Move the guest without teleportTo's automatic panel close to exercise the reach check independently.
  await host.evaluate(() => {
    const a = S.slots[1].avatar;
    Object.assign(a, { x: 5850, y: 7470, tp: (a.tp || 0) + 1 });
  });
  await guest.waitForFunction(() => S.player.x === 5850, wait);
  await submit(guest, { ...quote, version: await guest.evaluate(() => box().version) });
  await guest.keyboard.press('Escape');
  await host.waitForFunction(() => S.slots[1].boxKey == null, wait);
  assert.equal(await total(), 0);
  assert.equal(await host.evaluate(() => box().items.length), 1);
  await guest.close();
  await host.waitForFunction(() => S.slots.length === 1);
  const returned = await pair.enter(pair.code);
  await returned.waitForFunction(() => S.player.originLocked && T.townAt(k)?.rank === 1, wait);
  assert.equal(await returned.evaluate(() => !!box()), false);
  await host.evaluate(() => S.asPlayer(S.slots[1], () => TP.teleportTo(W.midX(chest), 7350)));
  await returned.waitForFunction(() => S.player.x === 5970, wait);
  await open(returned);
  await returned.waitForFunction(() => refresh() && !!document.querySelector('[data-bin=box]'), wait);
  await returned.click('[data-bin=box]');
  await returned.waitForFunction(() => tonics() === 1 && box()?.items.length === 0, wait);
  assert.equal(await total(), 1);
  assert.equal(await host.evaluate(() => H.readSlot().works.chests), undefined);
  // A forced move can also end the visit before the browser sends a close action.
  await host.evaluate(() => S.asPlayer(S.slots[1], () => TP.teleportTo(5850, 7470)));
  await returned.waitForFunction(() => S.player.x === 5850 && !U.frontTab && !box(), wait);
  assert.equal(await host.evaluate(() => S.slots[1].townKey == null && S.slots[1].boxKey == null), true);
  assert.deepEqual(errors, []);
  console.log('Guest-built home, shared production, visitor saves, contested chest, distance checks and rejoin passed.');
} finally {
  await pair.close();
}
