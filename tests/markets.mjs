// Capital prices follow the seller. Check locked wares, stale clicks and two simultaneous shoppers.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?manual&seed=12345');
  await startCampaign(page);
  const results = await page.evaluate(async () => {
    const { addPlayer, asPlayer, lootState, state, bag } = await import('/src/core/state.js');
    const { applyActions } = await import('/src/core/actions.js');
    const { closeShop, buyOffer, shopDiscount } = await import('/src/items/shop.js');
    const { VENDORS } = await import('/src/items/vendors.js');
    const { goldPrice } = await import('/src/items/loot.js');
    const { salvageGold } = await import('/src/items/forge.js');
    const { people } = await import('/src/quests/people.js');
    const { chooseInTalk } = await import('/src/quests/talk.js');
    const { restoreRoutes, secureRoute, supplyDuration } = await import('/src/world/prosperity.js');
    const { flushEvents } = await import('/src/ui/applyEvents.js');
    const { refreshShop } = await import('/src/ui/panels.js');
    const d = window.__riftboundDebug;
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const open = (p) => {
      if (state.shopOpen) closeShop();
      flushEvents();
      d.teleport(p.x, p.y + 12);
      chooseInTalk({ npc: p.id, op: 'shop', side: 'sun' }); // never take the side from the message
      flushEvents();
      check(state.shopOpen === p.vendor, 'Could not reach ' + p.id);
    };
    const button = (i) => document.querySelector('[data-buy="' + i + '"]');
    const listed = (i) => Number(button(i).dataset.price);
    const smith = people.find((p) => p.vendor === 'smith' && p.side === 'sun');
    lootState.coins = 1e5;
    secureRoute('isle', 'sun');
    secureRoute('weir', 'sun');
    secureRoute('weir', 'moon');
    let stores = 0,
      checks = 0;
    for (const p of people.filter((p) => p.vendor && (p.side || p.vendor === 'smith'))) {
      open(p);
      const rate = p.vendor === 'gambler' || !p.side ? 0 : p.side === 'sun' ? 15 : 5;
      check(shopDiscount() === rate, 'Wrong market at ' + p.id);
      stores++;
      for (const [i, w] of VENDORS[p.vendor].wares.entries()) {
        const original = goldPrice(w.cost);
        const final = original - Math.round((original * rate) / 100);
        check(listed(i) === final && button(i).parentElement.textContent.includes(final + ' gold'), 'Bad quote for ' + w.name);
        check(button(i).disabled === !!w.can?.(), 'Lock changed for ' + w.name);
        if (w.equipSlot) check(final > salvageGold(w), 'Profitable salvage for ' + w.name);
        checks++;
      }
    }
    check(stores >= 17, 'Missing merchants');
    lootState.coins = 31;
    open(smith);
    check(listed(0) === 31 && !button(0).disabled, 'Discount not applied to affordability');
    check(document.querySelector('#shopSupply').textContent.includes('Bellwake'), 'No shipment clock');
    const initial = bag.length;
    button(0).click();
    restoreRoutes(); // expires in transit
    applyActions();
    flushEvents();
    check(lootState.coins === 31 && bag.length === initial && listed(0) === 36 && button(0).disabled, 'Charged stale price');
    secureRoute('isle', 'sun');
    refreshShop();
    check(listed(0) === 32 && button(0).disabled, 'Failed to refresh Bellwake');
    state.time += supplyDuration;
    refreshShop();
    check(listed(0) === 36 && !document.querySelector('#shopSupply'), 'Expired in an open shop');
    secureRoute('isle', 'sun');
    secureRoute('weir', 'sun');
    refreshShop();
    buyOffer(0, 1);
    check(lootState.coins === 31 && bag.length === initial, 'Accepted a forged price');
    button(0).click();
    applyActions();
    flushEvents();
    check(lootState.coins === 0 && bag.length === initial + 1, 'Wrong price at checkout');
    // The guest buys the same ware for full price at a neutral island smith.
    const guest = addPlayer('Guest');
    d.use(guest.id);
    asPlayer(guest, () => {
      const island = people.find((p) => p.vendor === 'smith' && !p.side);
      d.teleport(island.x, island.y + 12);
      chooseInTalk({ npc: island.id, op: 'shop', side: 'sun' });
      guest.lootState.coins = 36;
      buyOffer(0, 36);
    });
    check(guest.lootState.coins === 0 && shopDiscount() === 15, 'Leaked shop side between players');
    return { stores, checks };
  });
  assert.deepEqual(errors, []);
  console.log('Capital markets passed', results);
} finally {
  await browser.close();
}
