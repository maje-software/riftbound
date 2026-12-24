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
      __riftboundDebug.act({ type: 'debugGrant', id: 'setLevel', level: 99 });
      __riftboundDebug.act({ type: 'debugGrant', id: 'equipSet', set: 'The Hollow' });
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
  const setLevel = async (level) => {
    await guest.type('#debugLevel', String(level));
    await guest.click('#levelForm button');
    await guest.waitForFunction((n) => __riftboundDebug.peek().player.level === n, {}, level);
  };
  await setLevel(60);
  await guest.select('#debugSet', 'The Hollow');
  await guest.click('[data-equip-set]');
  await guest.waitForFunction(async () => (await import('/src/player/progress.js')).setPieces('The Hollow') === 13);
  const ids = await host.evaluate(async () => {
    const { asPlayer, slots } = await import('/src/core/state.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { setPieces, xpToNext } = await import('/src/player/progress.js');
    const { HOLLOW } = await import('/src/items/sets.js');
    return asPlayer(
      slots.find((s) => s.remote),
      () => {
        const { gear, avatar, bag } = readHero(JSON.stringify(heroData()));
        if (avatar.level !== 60 || avatar.nextXp !== xpToNext(60) || avatar.xp !== 0) throw Error('saved level');
        if (setPieces(HOLLOW, gear) !== 13 || gear.head.name !== 'Veil of the Hollow' || gear.mainhand.weapon !== 'crossbow')
          throw Error('saved Hollow gear');
        if (
          setPieces(HOLLOW, { ...gear, ring2: gear.ring }) !== 12 ||
          setPieces(HOLLOW, { ...gear, trinket2: gear.trinket }) !== 12
        )
          throw Error('duplicate tier bonus');
        if (!bag.some((it) => it.name === 'Bent Hunting Bow')) throw Error('previous weapon lost');
        return Object.values(gear).map((it) => it.id);
      },
    );
  });
  assert.equal(new Set(ids).size, 13);
  await guest.select('#debugSet', 'Vestments of the Unburnt');
  await guest.click('[data-equip-set]');
  await guest.waitForFunction(async () => (await import('/src/player/progress.js')).setPieces('Vestments of the Unburnt') === 13);
  assert.equal(
    await guest.evaluate((ids) => ids.every((id) => __riftboundDebug.peek().bag.some((it) => it.id === id)), ids),
    true,
  );
  await guest.click('[data-great-set]');
  await guest.waitForFunction(async () => {
    const { gear, player } = await import('/src/core/state.js');
    const { setPieces } = await import('/src/player/progress.js');
    return (
      gear.mainhand.twoHanded && player.look.mainhand.twoHanded && !gear.offhand && setPieces('Vestments of the Unburnt') === 13
    );
  });
  await setLevel(2);
  assert.deepEqual((await snapshot())[0], start[0]);
  await host.click('[data-room-testing]');
  await guest.waitForFunction(async () => !(await import('/src/core/session.js')).NET.testing);
  await blocked();
  assert.deepEqual(errors, []);
  console.log('Guest grants, host isolation, saved gear and testing revocation passed.');
} finally {
  await close();
}
