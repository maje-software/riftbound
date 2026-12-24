// Guest swaps both hands in one operation. Verify the host, bag, preview, save and remote appearance.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const { host, guest, errors, close } = await openPair({ classes: ['mage', 'warrior'], driven: 35 });
try {
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked));
  await host.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { debugGrant, debugItems } = await import('/src/items/debug.js');
    const remote = S.slots.find((s) => s.remote);
    S.asPlayer(remote, () => {
      debugGrant({ id: 'equipSet', set: 'Iron Choir' });
      for (const name of ['Foundry Maul', 'Emberwatch Sabre', 'Emberwatch Sabre', 'Tideglass Spire']) {
        debugGrant({ id: [...debugItems().values()].find((e) => e.item.name === name).id });
      }
      remote.privDirty = true;
    });
  });
  const item = (name) => '#bagItems [aria-label="' + name + '"]';
  const has = (name) => guest.waitForFunction((n) => __riftboundDebug.peek().bag.some((it) => it.name === n), {}, name);
  await has('Foundry Maul');
  await guest.keyboard.press('c');
  await guest.waitForSelector('#kitBonus .tierNote .active');
  await guest.click('[data-slot=offhand]');
  assert.equal(await guest.$(item('Foundry Maul')), null);
  assert.equal(await guest.$(item('Tideglass Spire')), null);
  await guest.click(item('Emberwatch Sabre'));
  await has('Cathedral Guard');
  await guest.click('#backToKit');
  await guest.click('[data-slot=mainhand]');
  await guest.click(item('Emberwatch Sabre'));
  await has('Choirbreaker');
  const preview = await host.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { sheetTotals } = await import('/src/player/progress.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const remote = S.slots.find((s) => s.remote);
    return S.asPlayer(remote, () => {
      const { gear } = readHero(JSON.stringify(heroData()));
      if (gear.mainhand.id === gear.offhand.id || gear.mainhand.weapon !== 'sword' || gear.offhand.weapon !== 'sword')
        throw Error('dual swords lost');
      S.gear.offhand.gem = 'Star Diamond';
      S.gear.offhand.enchant = 2;
      return sheetTotals(S.bag.find((it) => it.name === 'Foundry Maul'));
    });
  });
  await guest.hover(item('Foundry Maul'));
  await guest.waitForFunction(() => document.querySelector('#itemHoverTip').textContent.includes('Returns Emberwatch Sabre'));
  await guest.click(item('Foundry Maul'));
  await guest.waitForFunction(() => __riftboundDebug.peek().bag.filter((it) => it.name === 'Emberwatch Sabre').length === 2);
  await guest.click('#backToKit');
  await guest.waitForSelector('[data-slot=offhand][aria-disabled=true]');
  await guest.evaluate(() => {
    const d = __riftboundDebug;
    for (const name of ['Cathedral Guard', 'Emberwatch Sabre']) {
      const index = d.peek().bag.findIndex((it) => it.name === name);
      d.act({ type: 'equip', slot: 'offhand', index, id: d.peek().bag[index].id });
    }
  });
  // A round trip after the illegal requests also confirms the host consumed both.
  await guest.click('[data-slot=mainhand]');
  await guest.click(item('Emberwatch Sabre'));
  await has('Foundry Maul');
  await guest.click('#backToKit');
  await guest.click('[data-slot=offhand]');
  await guest.click(item('Cathedral Guard'));
  await guest.waitForFunction(() => !__riftboundDebug.peek().bag.some((it) => it.name === 'Cathedral Guard'));
  const result = await host.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { equipRelic } = await import('/src/items/gear.js');
    const { sheetTotals } = await import('/src/player/progress.js');
    const { readHero, heroData } = await import('/src/save/hero.js');
    const remote = S.slots.find((s) => s.remote);
    return S.asPlayer(remote, () => {
      if (S.gear.mainhand.weapon !== 'sword' || S.gear.offhand.name !== 'Cathedral Guard') throw Error('sword and shield');
      const wear = (name, slot) =>
        equipRelic(
          S.bag.findIndex((it) => it.name === name),
          false,
          slot,
        );
      wear('Foundry Maul', 'offhand');
      if (S.gear.offhand.name !== 'Cathedral Guard') throw Error('two-handed offhand');
      wear('Foundry Maul', 'mainhand');
      wear('Cathedral Guard', 'offhand');
      wear('Emberwatch Sabre', 'offhand');
      const { gear, bag } = readHero(JSON.stringify(heroData()));
      if (gear.offhand || S.gear.offhand || S.player.look.offhand || gear.mainhand.name !== 'Foundry Maul')
        throw Error('offhand lock');
      if (!bag.some((it) => it.name === 'Emberwatch Sabre' && it.gem === 'Star Diamond' && it.enchant === 2))
        throw Error('upgrade loss');
      return sheetTotals();
    });
  });
  assert.deepEqual(result, preview);
  assert.deepEqual(errors, []);
  console.log('Guest dual wield, shield, two-handed lock, preview, stow and reload passed.');
} finally {
  await close();
}
