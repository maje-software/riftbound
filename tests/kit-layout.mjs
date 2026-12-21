// Equipment ordering, hand positions, tooltips, bag access and fit at several window sizes.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const b = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await b.newPage(),
    faults = [];
  page.on('pageerror', (e) => faults.push(e.message));
  await page.goto(base + '?manual=1&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  await page.click('[data-class=ranger]');
  await page.click('[data-race=sylvan]');
  await startCampaign(page);
  await page.evaluate(() => {
    window.__riftboundDebug.step(1 / 60, 3);
    window.__riftboundDebug.render();
  });
  await page.keyboard.press('c');
  await page.waitForSelector('#characterPanel', { visible: true, timeout: 3000 });
  const shot = async (name) => {
    if (process.env.KIT_SHOTS) await page.screenshot({ path: '/tmp/kit-' + name + '.png' });
  };
  await new Promise((r) => setTimeout(r, 300));
  await shot('desktop');
  await page.hover('.gear-slot[data-slot=mainhand]');
  assert.match(await page.$eval('#itemHoverTip', (e) => e.textContent), /Bent Hunting Bow/);
  await page.mouse.move(1, 1);
  await page.focus('[data-stat=crit]');
  assert.match(await page.$eval('#itemHoverTip', (e) => e.textContent), /critical hit/);
  await page.evaluate(async () => {
    const { gear } = await import('/src/core/state.js');
    const { equipmentBases } = await import('/src/items/gear.js');
    const { pattern } = await import('/src/items/regalia.js');
    const { refreshAppearance } = await import('/src/player/origins.js');
    const { renderGear } = await import('/src/ui/panels.js');
    for (const piece of equipmentBases) {
      const slot = piece.equipSlot;
      if (slot !== 'mainhand') gear[slot] = pattern('ranger', slot) || { ...piece, rarity: 'Rare' };
    }
    refreshAppearance();
    renderGear();
  });
  await page.waitForSelector('#kitBonus .orderNote');
  await page.evaluate(() => document.activeElement.blur());
  for (const [width, height] of [
    [1366, 768],
    [1024, 600],
    [844, 390],
    [390, 844],
    [375, 667],
    [320, 568],
  ]) {
    await page.setViewport({ width, height });
    await page.evaluate(() => (document.querySelector('.character-card').scrollTop = 0));
    const { slots, doll, scene, card, overflow } = await page.evaluate(() => {
      const box = (el) => el.getBoundingClientRect().toJSON();
      const card = document.querySelector('.character-card');
      return {
        slots: Object.fromEntries(Array.from(card.querySelectorAll('.gear-slot'), (el) => [el.dataset.slot, box(el)])),
        doll: box(document.querySelector('#paperDoll')),
        scene: box(document.querySelector('#gearLayout')),
        card: box(card),
        overflow: card.scrollWidth - card.clientWidth,
      };
    });
    await shot(width);
    assert.equal(overflow, 0);
    assert.equal(Object.keys(slots).length, 13);
    for (const slot of Object.values(slots)) {
      assert.ok(slot.left >= scene.left && slot.right <= scene.right);
      assert.ok(slot.top >= card.top && slot.bottom <= card.bottom, 'All slots visible at ' + width);
    }
    const { head, neck, shoulders, cloak, chest, hands, legs, ring, trinket, mainhand, offhand } = slots;
    assert.ok(
      head.x < doll.x + doll.width / 2 && head.y < neck.y && neck.y < shoulders.y && shoulders.y < cloak.y && cloak.y < chest.y,
    );
    assert.ok(hands.x > doll.x + doll.width / 2 && hands.y < legs.y && legs.y < ring.y && ring.y < trinket.y);
    assert.ok(slots.ring2.y > ring.y && slots.ring2.y < trinket.y && slots.trinket2.y > trinket.y);
    assert.ok(mainhand.y > doll.y + doll.height * 0.8 && mainhand.y === offhand.y);
    assert.ok(mainhand.right < offhand.left);
    assert.ok(Math.abs(mainhand.left + offhand.right - doll.left - doll.right) < 1);
  }
  await page.click('#kitBag');
  await page.waitForSelector('#bagPanel', { visible: true, timeout: 3000 });
  await page.setViewport({ width: 1280, height: 720 });
  await page.evaluate(async () => {
    const { gear, bag } = await import('/src/core/state.js');
    const { renderBag } = await import('/src/ui/panels.js');
    const ring = { equipSlot: 'ring', rarity: 'Rare', name: 'Rime Band', stats: { crit: 5, haste: 3 } };
    gear.ring = ring;
    gear.ring2 = { ...ring, name: 'Winter Loop', stats: {} };
    gear.trinket = { equipSlot: 'trinket', name: 'High Star', stats: { crit: 65 } };
    gear.neck = null;
    bag.splice(
      0,
      bag.length,
      { ...ring, name: 'Twin Ring' },
      { equipSlot: 'neck', name: 'Heart Pendant', rarity: 'Common', stats: { attack: 5 } },
      {
        ...ring,
        name: 'Cinder Loop',
        rarity: 'Epic',
        stats: { haste: 9, agility: 4 },
        lore: 'Still warm from the smith’s fire.',
      },
      { name: 'Moss Tea', description: 'A cooling drink.' },
    );
    renderBag();
  });
  const inspect = async (selector) => {
    await page.hover(selector);
    await page.waitForSelector('#itemHoverTip', { visible: true, timeout: 3000 });
    return page.$eval('#itemHoverTip', (e) => ({
      text: e.textContent,
      rows: Array.from(e.querySelectorAll('tr[data-stat]'), (r) => [
        r.dataset.stat,
        r.className,
        ...Array.from(r.cells, (c) => c.textContent),
      ]),
      fits: e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight,
      clear: e.getBoundingClientRect().right <= document.querySelector('#bagPanel .inventory-card').getBoundingClientRect().left,
    }));
  };
  const swap = await inspect('[data-equip="2"]');
  assert.match(swap.text, /Equipped · Rime Band/);
  assert.ok(swap.fits && swap.clear);
  assert.deepEqual(
    swap.rows.find((r) => r[0] === 'haste'),
    ['haste', 'statGain', 'Haste', '3%', '9%', '+6%'],
  );
  assert.deepEqual(
    swap.rows.filter((r) => r[0] === 'crit'),
    [
      ['crit', 'statLoss', 'Critical chance', '5%', '0%', '-5%'],
      ['crit', '', 'Critical chance', '65%', '65%', '—'],
    ],
  );
  assert.ok(swap.rows.some((r) => r[0] === 'interval' && r[1] === 'statGain' && r[5].startsWith('-')));
  await shot('compare');
  assert.match((await inspect('[data-equip="0"]')).text, /No stat change/);
  const fill = await inspect('[data-equip="1"]');
  assert.match(fill.text, /Empty neck slot/);
  assert.deepEqual(fill.rows[0], ['attack', 'statGain', 'Attack', '0', '5', '+5']);
  const tea = await inspect('[aria-label="Moss Tea"]');
  assert.match(tea.text, /A cooling drink/);
  assert.equal(tea.rows.length, 0);
  await page.click('[data-equip="2"]');
  await page.evaluate(() => {
    __riftboundDebug.step(1 / 60, 3);
    __riftboundDebug.render();
  });
  const reverse = await inspect('[data-equip="2"]');
  assert.match(reverse.text, /Equipped · Cinder Loop/);
  assert.deepEqual(
    reverse.rows.find((r) => r[0] === 'haste'),
    ['haste', 'statLoss', 'Haste', '9%', '3%', '-6%'],
  );
  assert.deepEqual(faults, []);
  console.log('Equipment layout, set details, tooltips, bag navigation and slot comparisons passed.');
} finally {
  await b.close();
}
