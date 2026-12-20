// Force every campaign resident through both the street and dialogue rig. Check first-use summons in a normal game.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const browser = await puppeteer.launch({ headless: true });
try {
  const page = await browser.newPage(),
    errors = [];
  await page.evaluateOnNewDocument(() => performance.setResourceTimingBufferSize(2000));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto((process.argv[2] || 'http://localhost:5173/') + '?manual&seed=3019');
  await page.waitForSelector('#acceptOrigin', { visible: true });
  await page.click('[data-class=necromancer]');
  await startCampaign(page);
  const checks = await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { minions, player } = await import('/src/core/state.js');
    const { people } = await import('/src/quests/people.js');
    const { npcs } = await import('/src/world/map.js');
    const { lookOf } = await import('/src/render/people.js');
    const { easternKeeper, keeperPose, useKeeperFrames } = await import('/src/render/easternKeepers.js');
    const { rasterEastern } = await import('/src/render/easternArms.js');
    D.step(1 / 60, 5);
    D.cast(2);
    D.step(1 / 60, 8);
    D.render();
    const level = player.level;
    const pets = minions.map((m) => m.kind);
    const { prepareSummons } = await import('/src/render/retinue.js');
    if (!(await prepareSummons()).every(Boolean)) throw Error('Summon sheet did not decode');
    const images = performance.getEntriesByType('resource').filter((x) => /east-(skeleton|champion|wraith)\.webp/.test(x.name));
    D.step(1 / 60, 4);
    D.render();
    const roles = new Set(),
      rigs = new Set();
    let kind,
      poses = 0;
    // Override the frame callback only at the end of this isolated, manually stepped session.
    useKeeperFrames(
      () => {},
      (key) => {
        kind = key;
        return true;
      },
    );
    for (const p of [...people, ...npcs]) {
      if (!easternKeeper(p, lookOf(p)) || rigs.has(kind)) continue;
      rigs.add(kind);
      for (const portrait of [false, true]) {
        const pose = keeperPose(kind, 1.5, 1, portrait, 0.5);
        if (pose.dress) roles.add(pose.dress.profession);
        let hit = false;
        rasterEastern(pose, (surface, l, t, w, h) => {
          if (w > 1 && h > 1 && surface.width && surface.height) hit = true;
          return {};
        });
        if (!hit) throw Error(kind + ' failed to paint');
        poses++;
      }
    }
    return { level, pets, rigs: rigs.size, poses, roles: [...roles], images: images.length };
  });
  console.log(checks);
  assert.equal(checks.level, 1);
  assert.deepEqual(checks.pets, ['skeleton', 'skeleton']);
  assert.ok(checks.images >= 3);
  assert.ok(checks.rigs >= 20);
  assert.equal(checks.poses, checks.rigs * 2);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
