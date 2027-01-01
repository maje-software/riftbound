// Verify guest healing, party DPS, specialisation and dungeon ownership through the relay.
import assert from 'node:assert/strict';
import { openPair, veteranGuest } from './browser.mjs';
const { host, guest, errors, close } = await openPair({ classes: [null, 'hemomancer'] });
try {
  await veteranGuest(host, guest);
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.classId === 'hemomancer'));
  await guest.waitForSelector('#sworn [data-ally="1"]', { visible: true });
  // Grounded teammates see the reward and both trims. They never inherit flight.
  await host.evaluate(() => {
    const owner = __riftboundDebug.peek().slots.find((s) => !s.remote);
    Object.assign(owner.progress, { skyborne: true, relayBest: 17, choir: true });
  });
  await guest.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.avatar.wingSigil === 7));
  assert.equal(await guest.evaluate(async () => !!(await import('/src/core/state.js')).localSlot.progress.skyborne), false);
  await host.evaluate(() => {
    const P = __riftboundDebug.peek();
    for (const s of P.slots) {
      s.avatar.hp = 20;
      s.avatar.energy = 100;
      s.avatar.inv = 50;
    }
  });
  await guest.click('#sworn [data-ally="1"]');
  await host.waitForFunction(() => __riftboundDebug.peek().slots.find((s) => s.remote).crimson?.focus === 1);
  for (const k of ['4', '3', '1']) await guest.keyboard.press(k);
  await host.waitForFunction(() => {
    const P = __riftboundDebug.peek(),
      s = P.slots.find((s) => s.remote);
    return s.crimson.bond?.p === P.player && P.player.shell > 0 && P.player.hp > 20 && s.avatar.hp > 20 && s.crimson.affinity > 0;
  });
  await guest.waitForFunction(
    () => __riftboundDebug.peek().slots.find((s) => s.avatar.classId === 'hemomancer').crimson?.affinity > 0,
  );
  console.log('Crimson Shell, linked healing and affinity synced');
  await guest.keyboard.press('5');
  await host.waitForFunction(() => !!__riftboundDebug.peek().slots.find((s) => s.remote).crimson.bank);
  await guest.evaluate(() => __riftboundDebug.act({ type: 'talent', id: 'hemomancer.covenant.oath' }));
  await host.waitForFunction(
    () => __riftboundDebug.peek().slots.find((s) => s.remote).avatar.talentRanks?.['hemomancer.covenant.oath'],
  );
  for (const k of ['v', 'u']) await guest.keyboard.press(k);
  await host.waitForFunction(() => {
    const s = __riftboundDebug.peek().slots.find((s) => s.remote);
    return s.avatar.sigReady > 0 && s.crimson.eclipse > 0 && s.crimson.affinity === 100;
  });
  await host.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek(),
      { dealSpellDamage } = await import('/src/player/combat.js'),
      { asPlayer } = await import('/src/core/state.js');
    for (const s of P.slots) asPlayer(s, () => dealSpellDamage({ hp: s.remote ? 71 : 43, x: P.player.x, y: P.player.y }, 150, 0));
  });
  await guest.waitForFunction(() => {
    const m = document.querySelector('#damageMeter');
    return !m.hidden && m.innerText.includes('71 ') && m.innerText.includes('43 ');
  });
  console.log('Guest ultimate, specialisation and per-player effective damage passed');
  const moveToGate = (remote) =>
    host.evaluate((remote) => {
      const P = __riftboundDebug.peek(),
        s = P.slots.find((s) => !!s.remote === remote);
      Object.assign(s.avatar, { ...P.hatch, tp: (s.avatar.tp || 0) + 1, hp: 5000, max: 5000 });
    }, remote);
  await moveToGate(true);
  await guest.waitForFunction(() => Math.abs(__riftboundDebug.peek().player.x - __riftboundDebug.peek().hatch.x) < 5);
  await guest.keyboard.press('e');
  await host.waitForFunction(() => __riftboundDebug.peek().works.mode === 'first');
  await moveToGate(false);
  await host.keyboard.press('e');
  await host.waitForFunction(() => __riftboundDebug.peek().slots.every((s) => s.avatar.x > 37000));
  await host.evaluate(() => {
    const P = __riftboundDebug.peek();
    Object.assign(P.player, { x: P.floors[0].x - 140, y: P.floors[0].y });
  });
  await guest.waitForFunction(() => __riftboundDebug.peek().works.mode === 'battle');
  assert.ok(await host.evaluate(() => __riftboundDebug.peek().enemies.some((e) => e.kind === 'clockmaker' && e.max > 1100)));
  assert.deepEqual(errors, []);
  console.log('Guest entry, shared Works state and party scaling passed');
} finally {
  await close();
}
