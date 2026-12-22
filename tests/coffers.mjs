// Regional chest craftsmanship, stats, shared guard seals, exclusive loot, and the moving lid.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((s) => s.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 800 } });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual=1&seed=12345');
  await p.waitForSelector('[data-class=warrior]');
  await p.click('[data-class=warrior]');
  await startCampaign(p);
  const report = await p.evaluate(async () => {
    const { chestTier, chests, chestOpened, chestGuardCount, openChest, finishChests, chestName } =
      await import('/src/world/chests.js');
    const { expansionHint } = await import('/src/player/interact.js');
    const { OVERWORLD_WIDTH, SKY, DEEP } = await import('/src/core/constants.js');
    const D = window.__riftboundDebug,
      P = D.peek();
    const { addPlayer, asPlayer, lootState, bag, player } = await import('/src/core/state.js');
    const { heroData } = await import('/src/save/hero.js');
    const { simEvents } = await import('/src/core/events.js');
    const { drawCoffer } = await import('/src/render/coffers.js');
    const { stillCanvas } = await import('/src/render/canvas.js');
    const check = (ok, why) => {
      if (!ok) throw Error(why);
    };
    D.step(1 / 60, 4);
    D.render();
    const placements = [
      [10000, 9000, 0],
      [10000, 1500, 1],
      [40000, 11000, 2],
      [58000, 11000, 3],
      [70400, 12000, 4],
      [28800, 27500, 4],
      [OVERWORLD_WIDTH + 7000, 5600, 2],
      [70400, SKY + 11000, 2],
      [10000, DEEP + 8000, 2],
    ];
    for (const [x, y, tier] of placements) check(chestTier({ x, y, rarity: 'Common' }) === tier, 'zone at ' + x + ',' + y);
    const contents = () => JSON.stringify(chests.map((c) => [c.legacyId, c.tier, c.rarity]));
    const original = contents();
    check(
      chests.every((c) => c.tier >= 0 && c.tier < 5 && (c.tier >= 2 || c.rarity !== 'Epic')),
      'regional caps',
    );
    finishChests();
    check(contents() === original, 'finish should not reroll any coffer');
    const locked = chests.find((c) => !c.outpost && chestGuardCount(c) > 0);
    const cold = { ...locked, outpost: 100, awake: false, defenders: 6, legacyId: 99999 };
    check(chestGuardCount(cold) === 6, 'distant outpost lost its guard seal');
    D.teleport(locked.x + 14, locked.y);
    const name = chestName(locked).toUpperCase();
    check(expansionHint().includes(name), 'missing coffer name in guard hint');
    openChest(locked);
    check(!chestOpened(locked), 'bypassed live guard');
    for (const e of P.enemies) if (e.guardId === locked.legacyId) e.hp = 0;
    check(expansionHint() === 'E · OPEN ' + name, 'unsealed chest hint');
    const goldBefore = lootState.coins;
    openChest(locked);
    const received = lootState.coins;
    openChest(locked);
    check(chestOpened(locked) && received > goldBefore && lootState.coins === received, 'duplicate or missing rewards');
    check(heroData().chests.includes(locked.legacyId), 'progress ID did not persist');
    const other = addPlayer('Mira');
    asPlayer(other, () => {
      Object.assign(player, { x: locked.x, y: locked.y });
      const wallet = lootState.coins,
        items = bag.length;
      check(chestOpened(locked), 'second player sees a closed chest');
      openChest(locked);
      check(lootState.coins === wallet && bag.length === items, 'second player received duplicate loot');
    });
    check(lootState.coins === received, 'loot in wrong wallet');

    // A regular crown and a pile have different footprints. No loot values come from the sprite.
    const { drawGold } = await import('/src/render/gold.js');
    const { pickupGold } = await import('/src/items/loot.js');
    const money = stillCanvas(80, 80).getContext('2d', { willReadFrequently: true });
    const footprint = (type) => {
      const amount = pickupGold({ type });
      money.clearRect(0, 0, 80, 80);
      drawGold(money, 40, 40, 0, amount);
      const pixels = money.getImageData(0, 0, 80, 80).data;
      // Measure the blue rim and die separately from the white face. Ignore the translucent shadow.
      let blue = 0,
        white = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] <= 180) continue;
        const r = pixels[i],
          g = pixels[i + 1],
          b = pixels[i + 2];
        if (b >= 120 && b > r + 60 && b > g + 25) blue++;
        if (r > 180 && g > 190 && b > 210) white++;
      }
      return { blue, white };
    };
    const single = footprint('coin'),
      pile = footprint('frostCrystal');
    for (const colour of ['blue', 'white'])
      check(single[colour] > 90 && pile[colour] > single[colour] * 1.4, 'missing ' + colour + ' coin or large drop artwork');
    check(pickupGold({ type: 'potion', gold: 1 }) === 0 && pickupGold({ type: 'frostCrystal' }) === 4, 'wrong pickup type');

    // Show all five models, the moving lids, and the hollow, already-looted pose. The sprite must stay inside its bounds.
    const sheet = stillCanvas(240, 200),
      q = sheet.getContext('2d', { willReadFrequently: true });
    q.translate(120, 140);
    q.scale(2, 2);
    const shapes = new Set(),
      average = [],
      counts = [];
    let next = 80000;
    for (let tier = 0; tier < 5; tier++) {
      const c = chests.find((c) => c.tier === tier);
      check(c, 'missing tier ' + tier);
      counts.push(chests.filter((c) => c.tier === tier).length);
      const sprite = { ...c, rarity: 'Common', legacyId: 1 };
      for (const [opened, time] of [
        [false, 0.9],
        [true, 1],
        [true, 1.1],
        [true, 2.2],
      ]) {
        q.clearRect(-60, -70, 120, 100);
        drawCoffer(q, sprite, opened, 0, time);
        if (opened && time === 1) continue;
        const pixels = q.getImageData(0, 0, sheet.width, sheet.height).data;
        let total = 0,
          signature = 0;
        for (let k = 3; k < pixels.length; k += 4)
          if (pixels[k]) {
            total++;
            const n = (k - 3) / 4;
            signature = (Math.imul(signature, 31) + n) >>> 0;
            check(n % 240 > 0 && n % 240 < 239 && n > 239 && n < 240 * 199, 'clipped coffer');
          }
        check(total > 1300 && !shapes.has(signature), 'missing or identical silhouette');
        shapes.add(signature);
      }
      let power = 0;
      for (let i = 0; i < 80; i++) {
        const gold = lootState.coins,
          old = bag.length;
        openChest({ x: player.x, y: player.y, tier, rarity: 'Rare', legacyId: next++ });
        check(bag.length === old + 1, 'rare seal did not give equipment');
        const it = bag.pop();
        check(
          it.rarity === 'Rare' && it.stats.strength >= 3 && it.primary === 'strength' && player.classId === 'warrior',
          'wrong attunement',
        );
        const gains = lootState.coins - gold;
        check(
          simEvents.at(-1).text.includes('+' + gains + ' GOLD') && simEvents.at(-1).text.includes(it.name),
          'incorrect loot message',
        );
        power += Object.values(it.stats).reduce((a, b) => a + b, 0);
      }
      average.push(Math.round((power / 80) * 10) / 10);
    }
    check(
      average.every((v, i) => !i || v > average[i - 1]),
      'gear did not improve ' + average,
    );
    return { counts, average, poses: shapes.size };
  });
  assert.deepEqual(errors, []);
  console.log('Coffer models, guard seals, saved IDs, class gear and regional rewards passed', report);
} finally {
  await browser.close();
}
