// The guest buys and swaps the completed raid set through normal actions. The host owns the kit.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const { host, guest, errors, close } = await openPair({ classes: ['warrior', 'ranger'], driven: 35 });
try {
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked));
  const result = await host.evaluate(async () => {
    const S = await import('/src/core/state.js');
    const { VENDORS } = await import('/src/items/vendors.js');
    const { buyOffer } = await import('/src/items/shop.js');
    const { equipRelic } = await import('/src/items/gear.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { UNBURNT, statTotals, setPieces, sheetTotals, combatPower, progress } = await import('/src/player/progress.js');
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const guest = S.slots.find((s) => s.remote);
    const before = S.gear.mainhand.id;
    const detail = S.asPlayer(guest, () => {
      const { bag, gear, state, lootState } = S;
      const wares = VENDORS.maw.wares;
      state.shopOpen = 'maw';
      lootState.coins = 20000;
      buyOffer(0);
      check(lootState.coins === 20000, 'Maw gate');
      progress().bosses.push('maw');
      for (const [i, w] of wares.entries()) {
        buyOffer(i);
        const it = bag.at(-1);
        check(it.name === w.name && it.set === UNBURNT, 'Vendor ' + i);
        if (it.equipSlot === 'ring') {
          equipRelic(bag.length - 1, false, 'trinket');
          check(bag.at(-1) === it, 'a mismatched slot changed guest equipment');
        }
        const slot = gear[it.equipSlot] && ['trinket', 'ring'].includes(it.equipSlot) ? it.equipSlot + '2' : it.equipSlot;
        const preview = sheetTotals({ ...it, equipSlot: slot });
        equipRelic(bag.length - 1);
        check(setPieces(UNBURNT) === i + 1, 'Piece count ' + slot);
        const actual = sheetTotals();
        for (const k of Object.keys(preview)) check(preview[k] === actual[k], 'Preview ' + slot + ' ' + k);
        const full = statTotals(),
          dmg = combatPower();
        const set = it.set;
        it.set = '';
        const minus = statTotals(),
          lost = dmg - combatPower();
        it.set = set;
        if (i === 1) check(full.defense - minus.defense === 14, '2 bonus');
        if (i === 3) check(full.crit - minus.crit === 8 && full.haste - minus.haste === 15, '4 bonus');
        if (i === 5) check(lost === 15, '6 bonus');
        if (i === 8) check(full.leech - minus.leech === 5, '9 bonus');
        if (i === 12) check(full.reduction - minus.reduction === 6, '13 bonus');
      }
      check(gear.mainhand.weapon === 'crossbow', 'Unburnt weapon fit');
      check(setPieces(UNBURNT, { ...gear, ring2: { ...gear.ring } }) === 12, 'duplicate bonus');
      const saved = readHero(JSON.stringify(heroData()));
      check(setPieces(UNBURNT, saved.gear) === 13, 'saved gear');
      for (const i of [9, 10, 11, 12]) buyOffer(i);
      state.shopOpen = false;
      guest.privDirty = true;
      return { first: gear.ring.id, second: gear.ring2.id, replacement: bag.at(-4).id };
    });
    check(S.gear.mainhand.id === before && !setPieces(UNBURNT), 'Guest changed host');
    return detail;
  });
  await guest.waitForFunction((id) => __riftboundDebug.peek().bag.some((it) => it.id === id), {}, result.replacement);
  await guest.keyboard.press('b');
  await guest.type('#bagSearch', 'cloak');
  await guest.select('#bagFilter', 'Other');
  await guest.click('#closeBag');
  await guest.keyboard.press('c');
  await guest.waitForSelector('#kitBonus .tierNote .active');
  assert.equal(await guest.$$eval('#kitBonus .tierNote .active', (els) => els.length), 5);
  await guest.click('[data-slot=ring2]');
  assert.equal(await guest.$$eval('#bagItems [data-equip]', (els) => els.length), 2);
  const ash = '#bagItems [aria-label="Ash Band of the Unburnt"]';
  await guest.hover(ash);
  await guest.waitForFunction(() => document.querySelector('#itemHoverTip .lost')?.textContent.includes('13 pieces'));
  assert.match(await guest.$eval('#itemHoverTip', (el) => el.textContent), /Equipped · Dawn Signet/);
  await guest.click(ash);
  await host.waitForFunction(
    (id) => __riftboundDebug.peek().slots.find((s) => s.remote).gear.ring2.id === id,
    {},
    result.replacement,
  );
  await guest.waitForFunction((id) => __riftboundDebug.peek().bag.some((it) => it.id === id), {}, result.second);
  await guest.click('#backToKit');
  assert.match(await guest.$eval('#kitBonus', (el) => el.textContent), /12\/13/);
  await guest.click('[data-slot=trinket]');
  assert.equal(await guest.$$eval('#bagItems [data-equip]', (els) => els.length), 2);
  await guest.click('#backToKit');
  await guest.click('#kitBag');
  assert.equal(await guest.$eval('#bagSearch', (el) => el.value), 'cloak');
  assert.equal(await guest.$eval('#bagFilter', (el) => el.value), 'Other');
  assert.equal(await host.evaluate(() => __riftboundDebug.peek().slots.find((s) => s.remote).gear.ring.id), result.first);
  assert.deepEqual(errors, []);
  console.log('13 raid slots, bonuses, saved kit, bag filters and guest ring swap passed.');
} finally {
  await close();
}
