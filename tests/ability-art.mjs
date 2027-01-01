// All six spellbooks and five core actions per class. Run on a fresh Vite server.
import assert from 'node:assert/strict';
import puppeteer, { base, startCampaign, takePicture } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [index, id] of ['ranger', 'warrior', 'mage', 'shadowstalker', 'hemomancer', 'necromancer'].entries()) {
    await page.goto(base + '?manual&seed=12345');
    const button = '[data-class="' + id + '"]';
    await page.waitForSelector(button);
    await page.click(button);
    await startCampaign(page);
    const art = await page.evaluate(
      async ({ id, index }) => {
        (await import('/tests/veteran.mjs')).veteranKit();
        const D = __riftboundDebug,
          a = D.peek().player;
        const step = (n = 1) => {
          D.step(1 / 60, n);
          D.render();
        };
        step(4);
        if (!a.originLocked || a.classId !== id) throw Error('Wrong class ' + a.classId + ' instead of ' + id);
        const { emblem } = await import('/src/ui/medallions.js');
        const urls = Array.from({ length: 6 }, (_, i) => emblem(i, id));
        const { myTrees } = await import('/src/player/talents.js');
        const { bowFrame } = await import('/src/render/castArt.js');
        const trees = myTrees().map((t) => emblem(t.id, id, t.color));
        if (new Set(trees).size !== 3) throw Error('Missing specialization art');
        if (id === 'ranger') {
          const full = bowFrame(0.119),
            release = bowFrame(0.13);
          if (full.grip + full.string !== full.hand || full.hold !== 1 || !release.burst || bowFrame(0.31).hold)
            throw Error('Bow did not draw, release and return to rest');
        }
        await Promise.all(
          [...urls, ...trees].map(async (url) => {
            const img = new Image();
            img.src = url.slice(4, -1);
            await img.decode();
          }),
        );
        // The string leaves the drawn frame on tick 8 and then eases back.
        const face = index % 2 === 0 ? 0 : Math.PI;
        const look = {
          classId: id,
          raceId: ['sylvan', 'stonekin', 'human', 'dreadborn', 'tidekin', 'sylvan'][index],
          bodyId: index % 2 === 0 ? 'male' : 'female',
          bowAt: 0,
          bowAim: face,
          swordAim: face,
          swingSide: 1,
        };
        const pictures = [0.01, 0.11, 0.17, 0.28].map((t) =>
          D.heroPicture({ ...look, swordSwing: Math.max(0, 0.24 - t) }, face, t),
        );
        D.aim(a.x + 230, a.y - 32);
        step();
        D.cast(0);
        for (const n of [1, 5, 3, 2, 7]) step(n);
        return { icons: new Set(urls).size, poses: new Set(pictures).size };
      },
      { id, index },
    );
    assert.equal(art.icons, 6, id + ' ability icons');
    assert.ok(art.poses >= 3, id + ' casting poses');
    for (let i = 1; i < 6; i++) {
      const cast = await page.evaluate((i) => {
        const D = __riftboundDebug,
          P = D.peek(),
          a = P.player;
        // Charge and Death Mark need somebody within reach: a sturdy enemy 120 units in front of the hero.
        const foe = P.enemies.find((e) => e.kind === 'stalker' && e.hp > 0);
        Object.assign(foe, { x: a.x + 120, y: a.y, z: a.z, surfaceId: a.surfaceId, hp: 1e6, max: 1e6 });
        Object.assign(a, { energy: 100, hp: a.max, inv: 9 });
        D.aim(foe.x, foe.y);
        if (i === 5) D.act({ type: 'ultimate' });
        else D.cast(i);
        D.step(1 / 60);
        const done = i === 5 ? a.ultReady > P.time : P.slots[0].sim.skillCooldowns[i] > 0;
        for (const n of [4, 6, 7, 8]) {
          D.step(1 / 60, n);
          D.render();
        }
        return done;
      }, i);
      assert.ok(cast, `${id}: ${i === 5 ? 'the ultimate' : 'ability ' + (i + 1)} was not cast`);
      if (i === 5 || (id === 'mage' && i === 2)) await takePicture(page, 'ability-' + id + i);
    }
    await page.keyboard.press('p');
    await page.waitForSelector('.codex .relicIcon', { timeout: 3000 });
    if (id === 'ranger') await takePicture(page, 'ability-book');
    console.log(id, art);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
