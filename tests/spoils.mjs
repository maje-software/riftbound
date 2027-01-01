// Staged winning rolls and travel. Defeat spawned enemies, follow the real map and interact at the signal cart.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 800 } });
try {
  const errors = [];
  const p = await openGame(browser, { classId: 'ranger', raceId: 'human', errors });
  const step = (n = 2) => p.evaluate((n) => hunt.step(n), n);
  const key = async (k) => {
    await p.keyboard.press(k);
    await step(3);
  };
  const pic = (id) => takePicture(p, 'hunt-' + id);
  await p.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { localSlot, player, state, lootState, bag } = await import('/src/core/state.js');
    const { BAG_LIMIT } = await import('/src/core/validation.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { enemies } = await import('/src/world/map.js');
    const { signalCart, watchPack } = await import('/src/world/emberwatch.js');
    const { heroData, readHero, restoreHero } = await import('/src/save/hero.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { strike } = await import('/src/player/strike.js');
    const { interactHint } = await import('/src/player/interact.js');
    const { pin } = await import('/src/render/minimap.js');
    const { follow } = await import('/src/ui/tracker.js');
    const { setHudNextAt, renderHud } = await import('/src/ui/hud.js');
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    const check = (ok, text) => {
      if (!ok) throw Error(text);
    };
    function step(n) {
      D.step(1 / 60, n);
      setHudNextAt(0);
      renderHud();
      mapFrame();
      D.render();
    }
    step(4);
    const initial = heroData().progress.hunts.seed;
    check(readHero(JSON.stringify(heroData())).progress.hunts.seed === initial, 'rerolled before first hunt');
    const legacy = heroData();
    delete legacy.progress.hunts;
    check(!!readHero(JSON.stringify(legacy)), 'legacy save');
    const h = (localSlot.progress.hunts = { seed: 910137, counts: { wolves: 445, bandits: 363 }, found: {} });
    const wolves = enemies.filter((e) => watchPack.has(e) && e.hp > 0);
    const bandit = enemies.find((e) => e.kind === 'bandit' && e.cutthroat && !e.sami && e.hp > 0);
    const cart = signalCart();
    const drop = (e) => {
      check(e && e.hp > 0, 'missing natural enemy');
      teleportTo(e.x - 51, e.y);
      const taken = bag.length;
      for (let i = taken; i < BAG_LIMIT; i++) bag.push({ id: 'slot-' + i, name: 'Full' });
      strike(e, 20000, 0, 'cast');
      defeatEnemy(e);
      check(e.rewarded && e.hp === 0 && bag.length === BAG_LIMIT, 'bypassed death or inventory');
      bag.length = taken;
    };
    defeatEnemy({ kind: 'bandit', x: player.x, y: player.y, hp: 0, max: 50 }, true);
    check(h.counts.bandits === 363, 'guard kill');
    drop(wolves[0]);
    drop(bandit);
    check(
      h.counts.wolves === 446 && h.found.whistle?.at === 446 && h.counts.bandits === 364 && h.found.payroll?.at === 364,
      'unexpected hunt result ' + JSON.stringify(h),
    );
    const saved = JSON.stringify(heroData());
    const invalid = JSON.parse(saved);
    invalid.progress.hunts.found.whistle.at = 443;
    check(!readHero(JSON.stringify(invalid)), 'invalid saved award');
    restoreHero(readHero(saved));
    check(localSlot.progress.hunts.found.payroll.at === 364, 'lost map');
    const go = () => teleportTo(cart.x + 62, cart.y);
    window.hunt = {
      step,
      check,
      cart,
      player,
      state,
      interactHint,
      go,
      pin,
      follow,
      localSlot,
      lootState,
      heroData,
      restoreHero,
      readHero,
    };
    step(5);
  });
  await key('q');
  await pic('entry');
  await p.click('[data-hunt-book]');
  await step();
  assert.equal(await p.$$eval('.huntCard[data-earned=true]', (cards) => cards.length), 2);
  await pic('journal');
  await p.click('[data-heirloom=payroll]');
  await step();
  assert.equal(
    await p.evaluate(() => hunt.pin.at?.payroll && hunt.pin.at.x === hunt.cart.x && hunt.pin.at.y === hunt.cart.y),
    true,
  );
  await pic('atlas');
  await key('Escape');
  await p.evaluate(() => {
    const { check, go, step, interactHint, lootState } = hunt;
    check(!interactHint().includes('PAYROLL'), 'remote interaction');
    go();
    step(8);
    check(interactHint().includes('PAYROLL'), 'no prompt at wheel ' + interactHint());
    hunt.before = lootState.coins;
  });
  await p.waitForFunction(() => getComputedStyle(document.getElementById('hint')).opacity === '1');
  await p.evaluate(() => {
    const box = (id) => document.getElementById(id).getBoundingClientRect();
    if (box('emberRush').height && box('hint').bottom > box('emberRush').top) throw Error('prompt obscures combat timer');
  });
  await pic('cart');
  await key('e');
  await p.evaluate(() => {
    const { check, localSlot, lootState, before, pin, follow, heroData, readHero, restoreHero, interactHint } = hunt;
    check(localSlot.progress.hunts.paid && lootState.coins === before + 80, 'payroll gold');
    follow(pin);
    check(!pin.at?.payroll && !interactHint().includes('PAYROLL'), 'still marked after pickup');
    restoreHero(readHero(JSON.stringify(heroData())));
    check(
      localSlot.progress.titles.filter((t) => t === 'Last on the Ledger').length === 1,
      'missing or duplicate title after restore',
    );
    check(localSlot.progress.hunts.paid && !interactHint().includes('PAYROLL'), 'reissued after restore');
  });
  await key('q');
  await p.click('[data-hunt-book]');
  assert.equal(await p.$('[data-heirloom=payroll]'), null);
  await pic('receipt');
  await p.click('[data-heirloom=whistle]');
  await step(98);
  assert.ok(await p.evaluate(() => hunt.player.packUntil > hunt.state.time));
  await pic('pack');
  await step(285);
  assert.ok(await p.evaluate(() => hunt.player.packUntil < hunt.state.time));
  await p.setViewport({ width: 390, height: 844 });
  await step(4);
  await key('q');
  await pic('mobile-entry');
  await p.click('[data-hunt-book]');
  await step();
  const width = await p.evaluate(() => {
    const panel = document.querySelector('#frontPanel > section');
    return [panel.scrollWidth, panel.clientWidth];
  });
  await pic('mobile');
  assert.ok(width[0] <= width[1] + 1, 'journal overflow ' + width);
  // Use a fresh stream at the very end. The first supply roll fails and must not gate the journal.
  await p.evaluate(async () => {
    const { createRng, deriveSeed } = await import('/src/rng.js');
    const streams = await import('/src/core/seed.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const { player, localSlot, pickups } = await import('/src/core/state.js');
    const { fieldLoot } = await import('/src/items/field.js');
    let seed = 1;
    while (createRng(deriveSeed(seed, 'sim'))() <= 0.58) seed++;
    const control = createRng(deriveSeed(seed, 'sim'));
    control();
    streams.setupSeed(seed);
    const h = (localSlot.progress.hunts = { seed: 2484, counts: {}, found: {} });
    const { treasures } = await import('/src/items/treasures.js');
    localSlot.progress.treasure = { wolfPacks: { n: treasures.wolfPacks.pity - 1 } };
    const n = pickups.length;
    const potions = () => fieldLoot().filter((d) => d.item?.type === 'Consumable').length;
    const before = potions();
    const { x, y, z, surfaceId } = player;
    defeatEnemy({ kind: 'stalker', x, y, z, surfaceId, hp: 0, max: 93 });
    hunt.check(h.found.whistle?.at === 1 && pickups.length === n && potions() === before, 'supply gate also stopped keepsakes');
    hunt.check(
      fieldLoot().some((d) => d.item?.treasureId === 'wolfPacks'),
      'supply gate blocked gear or whistle blocked equipment',
    );
    hunt.check(streams.simRng() === control(), 'unexpected combat draw');
  });
  assert.deepEqual(errors, []);
  console.log('Wild wolf and cutthroat, full bag, journal, map, cart, payout, pack and mobile layout passed', width);
} finally {
  await browser.close();
}
