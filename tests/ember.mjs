// Two real browser sessions. The host adjudicates both the consumable and the per-player arena draft.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const { host, guest, errors, close } = await openPair();
try {
  await host.waitForFunction(() => __riftboundDebug.peek().slots.length === 2);
  await guest.waitForFunction(
    () => __riftboundDebug.net().players.length === 2 && document.querySelector('#potionCount').textContent === '1',
  );
  await host.evaluate(() => {
    const a = __riftboundDebug.peek().slots.find((s) => s.remote).avatar;
    a.hp = a.max - 44;
  });
  await guest.waitForFunction(() => {
    const p = __riftboundDebug.peek().player;
    return p.hp <= p.max - 40;
  });
  await guest.keyboard.press('r');
  await guest.waitForFunction(() => document.querySelector('#potionCount').textContent === '0');
  assert.ok(
    await host.evaluate(() => {
      const s = __riftboundDebug.peek().slots.find((s) => s.remote);
      return s.avatar.hp >= s.avatar.max - 15 && !s.bag.some((b) => b.id === 'item_potion_001');
    }),
  );
  await host.evaluate(() => {
    const D = __riftboundDebug,
      P = D.peek();
    for (const s of P.slots) {
      Object.assign(s.avatar, { x: P.arena.x, y: P.arena.y, hp: 888, max: 888 });
      if (s.remote) s.avatar.tp = (s.avatar.tp || 0) + 1;
    }
    D.interact();
  });
  await guest.waitForFunction(() => __riftboundDebug.peek().arena.wave === 1);
  await host.evaluate(() => {
    for (const e of __riftboundDebug.peek().enemies) if (e.arenaMob) e.hp = 0;
  });
  await Promise.all([guest, host].map((p) => p.waitForSelector('#boonPanel:not([hidden]) [data-boon]')));
  const options = await guest.$$eval('[data-boon]', (bs) => bs.map((b) => b.dataset.boon));
  assert.deepEqual(options, ['seed', 'shell', 'finish']);
  await guest.evaluate(() => {
    const D = __riftboundDebug;
    D.act({ type: 'boon', run: 1, wave: 1, pick: 'wrath' });
    D.act({ type: 'boon', run: 1, wave: 2, pick: 'seed' });
    const b = document.querySelector('[data-boon="shell"]');
    b.click();
    b.click();
  });
  await host.click('[data-boon="finish"]');
  await guest.waitForFunction(() => document.querySelector('#trialBuild').textContent.includes('Iron oath'));
  await host.waitForFunction(() => document.querySelector('#trialBuild').textContent.includes('Last rites'));
  const ranks = await host.evaluate(() => __riftboundDebug.peek().slots.map((s) => s.sim.trial.ranks));
  assert.deepEqual(ranks, [{ finish: 1 }, { shell: 1 }]);
  await host.evaluate(() => {
    for (const s of __riftboundDebug.peek().slots) {
      s.avatar.x += 1200;
      if (s.remote) s.avatar.tp++;
    }
  });
  await guest.waitForFunction(
    () => __riftboundDebug.peek().arena.state === 'idle' && !document.querySelector('#trialBuild').textContent,
  );
  assert.deepEqual(errors, []);
  console.log('Guest healing, wave rewards, stale and duplicate choices, retreat passed');
} finally {
  await close();
}
