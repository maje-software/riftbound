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
  await page.click('[data-race=vulpin]');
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
    assert.equal(Object.keys(slots).length, 11);
    for (const slot of Object.values(slots)) {
      assert.ok(slot.left >= scene.left && slot.right <= scene.right);
      assert.ok(slot.top >= card.top && slot.bottom <= card.bottom, 'All slots visible at ' + width);
    }
    const { head, neck, shoulders, cloak, chest, hands, legs, ring, trinket, mainhand, offhand } = slots;
    assert.ok(head.x < doll.x + doll.width / 2 && head.y < neck.y && neck.y < shoulders.y && shoulders.y < cloak.y && cloak.y < chest.y);
    assert.ok(hands.x > doll.x + doll.width / 2 && hands.y < legs.y && legs.y < ring.y && ring.y < trinket.y);
    assert.ok(mainhand.y > doll.y + doll.height * 0.8 && mainhand.y === offhand.y);
    assert.ok(mainhand.right < offhand.left);
    assert.ok(Math.abs(mainhand.left + offhand.right - doll.left - doll.right) < 1);
  }
  await page.click('#kitBag');
  await page.waitForSelector('#bagPanel', { visible: true, timeout: 3000 });
  assert.deepEqual(faults, []);
  console.log('Equipment layout, set details, tooltips and bag navigation passed.');
} finally {
  await b.close();
}
