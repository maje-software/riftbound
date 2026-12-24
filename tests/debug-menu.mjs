// Exercise the real host gate, guest inventory sync and character save path for debug grants.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

const { host, guest, errors, close } = await openPair({ classes: ['warrior', 'ranger'], driven: 35 });
try {
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked));
  const snapshot = () =>
    host.evaluate(() => __riftboundDebug.peek().slots.map((s) => [s.avatar.level, s.lootState.coins, s.bag.length]));
  const start = await snapshot();
  await guest.keyboard.press('o');
  await guest.click('[data-debug-open]');
  assert.equal(await guest.$eval('#debugTools', (el) => el.disabled), true);
  const blocked = async () => {
    const before = await snapshot();
    await guest.evaluate(() => {
      __riftboundDebug.act({ type: 'debugGrant', id: 'gold' });
      __riftboundDebug.act({ type: 'debugGrant', id: 'level' });
      __riftboundDebug.act({ type: 'debugGrant', id: 'ring/Ash Band of the Unburnt/Legendary' });
    });
    await guest.keyboard.press('Escape');
    await host.waitForFunction(() => !__riftboundDebug.peek().slots.find((s) => s.remote).sim.talentsPaused);
    assert.deepEqual(await snapshot(), before);
  };
  await host.waitForFunction(() => __riftboundDebug.peek().slots.find((s) => s.remote).sim.talentsPaused);
  await blocked();
  await host.keyboard.press('o');
  await host.click('[data-room-testing]');
  await guest.waitForFunction(async () => (await import('/src/core/session.js')).NET.testing);
  await guest.keyboard.press('o');
  await guest.click('[data-debug-open]');
  await guest.select('#debugSlot', 'ring');
  await guest.select('#debugTier', 'Legendary');
  await guest.type('.debugSearch input', 'Unburnt');
  assert.equal(await guest.$$eval('.debugItem', (els) => els.length), 2);
  await guest.click('[aria-label="Spawn Ash Band of the Unburnt"]');
  await guest.click('[data-grant=gold]');
  await guest.click('[data-grant=level]');
  await guest.waitForFunction(
    async ([level, gold, n]) => {
      const { player, lootState, bag } = await import('/src/core/state.js');
      return player.level === level + 1 && lootState.coins === gold + 10000 && bag.length === n + 1;
    },
    {},
    start[1],
  );
  const saved = await host.evaluate(async () => {
    const { asPlayer, slots } = await import('/src/core/state.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    return asPlayer(
      slots.find((s) => s.remote),
      () => {
        const data = readHero(JSON.stringify(heroData()));
        return [data.avatar.level, data.lootState.coins, data.bag.at(-1).name, data.bag.at(-1).set];
      },
    );
  });
  assert.deepEqual(saved, [start[1][0] + 1, start[1][1] + 10000, 'Ash Band of the Unburnt', 'Vestments of the Unburnt']);
  assert.deepEqual((await snapshot())[0], start[0]);
  await host.click('[data-room-testing]');
  await guest.waitForFunction(async () => !(await import('/src/core/session.js')).NET.testing);
  await blocked();
  assert.deepEqual(errors, []);
  console.log('Guest grants, host isolation, saved gear and testing revocation passed.');
} finally {
  await close();
}
