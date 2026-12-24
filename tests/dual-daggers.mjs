// Two separate weapons on the guest. Check the actual picker, server validation, proc ownership and restored hands.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const { host, guest, errors, close } = await openPair({ classes: ['warrior', 'shadowstalker'], driven: 35 });
try {
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked));
  const before = await host.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { debugGrant, debugItems } = await import('/src/items/debug.js');
    const remote = S.slots.find((s) => s.remote);
    const main = S.gear.mainhand.id;
    S.asPlayer(remote, () => {
      if (S.gear.offhand?.weapon !== 'knives' || S.gear.mainhand?.weapon !== 'knives') throw Error('missing starting dagger');
      debugGrant({ id: 'equipSet', set: 'The Last Witness' });
      for (const name of ['Ember-Iron Shield', 'Coalbreaker', 'Emberwatch Sabre', 'Twilight & Midnight', 'Twilight & Midnight']) {
        debugGrant({ id: [...debugItems().values()].find((e) => e.item.name === name).id });
      }
      remote.privDirty = true;
    });
    return main;
  });
  await guest.waitForFunction(() => __riftboundDebug.peek().bag.filter((it) => it.name === 'Twilight & Midnight').length === 2);
  await guest.evaluate(() => {
    for (const name of ['Ember-Iron Shield', 'Coalbreaker']) {
      const index = __riftboundDebug.peek().bag.findIndex((it) => it.name === name);
      __riftboundDebug.act({ type: 'equip', slot: 'offhand', index });
    }
  });
  await guest.keyboard.press('c');
  await guest.waitForSelector('#kitBonus .tierNote .active');
  await guest.click('[data-slot=offhand]');
  const selector = '#bagItems [aria-label="Twilight & Midnight"]';
  assert.equal(await guest.$$eval(selector, (els) => els.length), 2);
  assert.equal(
    await guest.$$eval('#bagItems [aria-label="Ember-Iron Shield"], #bagItems [aria-label="Coalbreaker"]', (els) => els.length),
    0,
  );
  await guest.hover(selector);
  await guest.waitForFunction(() => document.querySelector('#itemHoverTip').textContent.includes('Equipped · Alibi'));
  await guest.click(selector);
  await guest.waitForFunction(() => __riftboundDebug.peek().bag.some((it) => it.name === 'Alibi'));
  await guest.click('#backToKit');
  await guest.click('[data-slot=mainhand]');
  await guest.click(selector);
  await guest.waitForFunction(() => __riftboundDebug.peek().bag.some((it) => it.name === 'Hushblade'));
  const result = await host.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { dealSpellDamage } = await import('/src/player/combat.js');
    const remote = S.slots.find((s) => s.remote);
    const main = S.gear.mainhand.id;
    return S.asPlayer(remote, () => {
      const { gear, bag } = readHero(JSON.stringify(heroData()));
      const target = { x: S.player.x + 10, y: S.player.y, hp: 20000, max: 20000 };
      for (let i = 0; i < 5; i++) dealSpellDamage(target, 2, 0);
      if (target.poison) throw Error('duplicate legendary bonus');
      dealSpellDamage(target, 2, 0);
      return {
        main,
        matching: gear.mainhand.name === gear.offhand.name && gear.mainhand.name === 'Twilight & Midnight',
        unique: gear.mainhand.id !== gear.offhand.id,
        owner: target.poison?.pid === remote.id,
        blocked: ['Ember-Iron Shield', 'Coalbreaker'].every((name) => bag.some((it) => it.name === name)),
      };
    });
  });
  assert.deepEqual(result, { main: before, matching: true, unique: true, owner: true, blocked: true });
  await guest.click('#backToKit');
  await guest.click('[data-slot=offhand]');
  await guest.click('#bagItems [aria-label="Emberwatch Sabre"]');
  await guest.waitForFunction(async () => (await import('/src/core/state.js')).gear.offhand?.weapon === 'sword');
  assert.deepEqual(
    await host.evaluate(async () => {
      const S = await import('/src/core/state.js');
      const { readHero, heroData } = await import('/src/save/hero.js');
      return S.asPlayer(
        S.slots.find((s) => s.remote),
        () => {
          const { gear } = readHero(JSON.stringify(heroData()));
          return [gear.mainhand.weapon, gear.offhand.weapon];
        },
      );
    }),
    ['knives', 'sword'],
  );
  assert.deepEqual(errors, []);
  console.log('Independent dagger swaps, matching copies, host restrictions, shared proc and guest save passed.');
} finally {
  await close();
}
