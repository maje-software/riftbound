// The guest sees the host's shattered seals. A shared warden kill gives each player a personal claim.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

const { host, guest, errors, close } = await openPair({ classes: ['mage', 'ranger'], driven: 24 });
try {
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote));
  await Promise.all(
    [host, guest].map((page) =>
      page.evaluate(async () => {
        window.routeState = await import('/src/core/state.js');
        window.march = await import('/src/world/voidMarch.js');
        window.engine = (await import('/src/world/helix.js')).helix;
      }),
    ),
  );
  await host.evaluate(async () => {
    const { breakSeals } = await import('/src/world/breach.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { eliteFight } = await import('/src/enemies/elites.js');
    const { enemies } = await import('/src/world/map.js');
    breakSeals();
    if (engine.voidSites.length !== 3) throw Error('Incomplete breach');
    window.moveParty = (i) => {
      const p = engine.voidSites[i];
      for (const s of routeState.slots)
        routeState.asPlayer(s, () => {
          teleportTo(p.x + (s.remote ? 45 : -45), p.y + 28);
          s.avatar.inv = 300;
        });
    };
    window.slay = (i) => {
      const p = engine.voidSites[i];
      const ward = enemies.find((e) => e.horror && e.homeX === p.x && e.homeY === p.y);
      ward.hp = 0;
      eliteFight.kill(ward);
    };
  });
  for (let i = 0; i < 3; i++) {
    await host.evaluate((i) => moveParty(i), i);
    await guest.waitForFunction((i) => engine.unsealed && march.nearAnchor() === i, { timeout: 12000 }, i);
    assert.ok(await guest.evaluate((i) => !march.exposed(engine.voidSites[i]), i));
    await host.evaluate((i) => slay(i), i);
    await guest.waitForFunction((i) => march.exposed(engine.voidSites[i]), { timeout: 10000 }, i);
    const hint = await guest.evaluate(async () => (await import('/src/player/interact.js')).interactHint());
    assert.match(hint, /^E · BIND /);
    await guest.keyboard.press('e');
    await guest.waitForFunction((i) => march.claimed(i), { timeout: 10000 }, i);
    assert.ok(await host.evaluate((i) => !march.claimed(i), i), 'Guest took host claim');
    await host.keyboard.press('e');
    await host.waitForFunction((i) => march.claimed(i), { timeout: 10000 }, i);
  }
  for (const page of [host, guest]) {
    await page.waitForFunction(() => routeState.bag.some((it) => it.name === 'The Sound of Nothing'), { timeout: 10000 });
    await page.keyboard.press('e');
    assert.equal(await page.evaluate(() => routeState.bag.filter((it) => it.name === 'The Sound of Nothing').length), 1);
  }
  assert.deepEqual(errors, []);
  console.log('Both players saw the same breach and claimed one ring each');
} finally {
  await close();
}
