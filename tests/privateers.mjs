// Two real clients, one disabled ship. Controls, crew, gold and refits travel through the relay.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const { host, guest, errors, close } = await openPair({ driven: 24 });
try {
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote));
  await host.evaluate(async () => {
    const { asPlayer, slots } = await import('/src/core/state.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { port } = await import('/src/world/tide.js');
    asPlayer(
      slots.find((s) => s.remote),
      () => teleportTo(port.x, port.y),
    );
  });
  await guest.waitForFunction(() => Math.abs(__riftboundDebug.peek().player.x - 1700) < 3);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage?.westbound);
  await host.evaluate(async () => {
    const { address } = await import('/src/world/soundings.js');
    const a = __riftboundDebug.peek().slots.find((s) => s.remote).avatar;
    Object.assign(a, address({ x: -2510, y: 10300 }));
    a.tp++;
  });
  await guest.waitForFunction(async () => (await import('/src/world/privateers.js')).fleet.ships.some((e) => e.hp > 0));
  console.log('Guest sees patrol');
  await guest.keyboard.down('j');
  await guest.waitForFunction(async () => (await import('/src/world/privateers.js')).fleet.ships.some((e) => !e.hp));
  await guest.keyboard.up('j');
  await host.evaluate(async () => {
    const { address } = await import('/src/world/soundings.js');
    const e = (await import('/src/world/privateers.js')).fleet.ships.find((o) => !o.hp);
    const a = __riftboundDebug.peek().slots.find((s) => s.remote).avatar;
    Object.assign(a, address({ x: e.x + 260, y: e.y }));
    a.tp++;
  });
  await guest.waitForFunction(async () => !!(await import('/src/world/privateers.js')).boardable(__riftboundDebug.peek().player));
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage?.board);
  console.log('Boarded');
  await guest.evaluate(() => __riftboundDebug.render());
  await guest.keyboard.down('j');
  await guest.keyboard.down('d');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage.board.x >= -45);
  await guest.keyboard.up('d');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage.board.guards.every((o) => o.hp <= 0));
  await guest.keyboard.up('j');
  await guest.keyboard.down('d');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage.board.x >= 220);
  await guest.keyboard.up('d');
  await guest.keyboard.press('e');
  await guest.keyboard.press('e');
  await guest.waitForFunction(async () => (await import('/src/core/state.js')).lootState.coins === 260);
  console.log('Plundered once');
  await guest.keyboard.press('3');
  await guest.waitForSelector('#shipwright[open]');
  await guest.click('[data-upgrade="0"]');
  await guest.waitForFunction(async () => {
    const { lootState, localSlot, player } = await import('/src/core/state.js');
    return player.voyage.capacity === 160 && lootState.coins === 80 && localSlot.progress.shipRanks?.[0] === 1;
  });
  assert.deepEqual(
    await host.evaluate(async () => {
      const { asPlayer, slots, localSlot, lootState } = await import('/src/core/state.js');
      const { heroData, readHero } = await import('/src/save/hero.js');
      let ranks;
      asPlayer(
        slots.find((s) => s.remote),
        () => {
          ranks = readHero(JSON.stringify(heroData())).progress.shipRanks;
        },
      );
      return [ranks, lootState.coins, !!localSlot.progress.shipRanks];
    }),
    [[1, 0, 0], 0, false],
  );
  console.log('Guest alone received gold and a saved hull upgrade');
  assert.deepEqual(errors, []);
} finally {
  await close();
}
