// Two real clients, one disabled ship. Boarding, the crew, abilities on deck, gold and refits travel through the relay.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const { host, guest, errors, close } = await openPair({ classes: ['mage', 'mage'], driven: 24 });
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
  await guest.waitForFunction(() => __riftboundDebug.peek().player.boarding);
  const crew = () => __riftboundDebug.peek().enemies.filter((e) => e.type?.startsWith('corsair') && e.hp > 0).length;
  await guest.waitForFunction((count) => new Function('return (' + count + ')()')() === 6, {}, crew.toString());
  assert.ok(await guest.evaluate(async () => (await import('/src/player/ready.js')).mayCast()), 'abilities on deck');
  console.log('Boarded');
  // A hero of the first level would not live through the rest of this check.
  const shield = () => {
    for (const s of __riftboundDebug.peek().slots) s.avatar.inv = 999;
  };
  await Promise.all([host.evaluate(shield), guest.evaluate(shield)]);
  await guest.evaluate(() => __riftboundDebug.render());
  // The guest's own Arcane Bolt has to reach the crew. The rest fall by the host's hand, credited to the guest.
  const wounded = host.waitForFunction(() =>
    __riftboundDebug.peek().enemies.some((e) => e.type?.startsWith('corsair') && e.hp < e.max),
  );
  await guest.keyboard.down('d');
  await guest.waitForFunction(async () => {
    const { player } = __riftboundDebug.peek();
    return player.x - (await import('/src/world/corsairDeck.js')).berthAt(player).x > -330;
  });
  await guest.keyboard.up('d');
  // Hold the free attack and keep turning towards the nearest of them.
  let hit = false;
  wounded.then(() => (hit = true));
  await guest.mouse.move(700, 400);
  await guest.mouse.down();
  while (!hit) {
    const [dx, dy] = await guest.evaluate(() => {
      const { enemies, player } = __riftboundDebug.peek(),
        far = (e) => Math.hypot(e.x - player.x, e.y - player.y),
        e = enemies.filter((o) => o.type?.startsWith('corsair') && o.hp > 0).sort((a, b) => far(a) - far(b))[0];
      return [(e.x - player.x) / far(e), (e.y - player.y) / far(e)];
    });
    await guest.mouse.move(640 + dx * 60, 400 + dy * 60);
    await new Promise((done) => setTimeout(done, 100));
  }
  await guest.mouse.up();
  console.log('A class ability wounds the crew');
  // Move the guest beside the chest, away from what the crew will drop.
  await host.evaluate(async () => {
    const { asPlayer, slots } = await import('/src/core/state.js');
    const { strike } = await import('/src/player/strike.js');
    const { berthAt, CHEST } = await import('/src/world/corsairDeck.js');
    const guest = slots.find((s) => s.remote),
      a = guest.avatar,
      b = berthAt(a);
    asPlayer(guest, () => {
      for (const e of __riftboundDebug.peek().enemies.filter((e) => e.type?.startsWith('corsair') && e.hp > 0)) strike(e, 1e6, 0);
    });
    Object.assign(a, { x: b.x + CHEST.x + 45, y: b.y + CHEST.y });
    a.tp++;
  });
  await guest.waitForFunction(async () => {
    const e = (await import('/src/world/privateers.js')).fleet.ships.find((o) => o.berth !== null);
    return e && !e.hands.length && (await import('/src/player/interact.js')).interactHint().includes('PLUNDER');
  });
  const coins = () => guest.evaluate(async () => (await import('/src/core/state.js')).lootState.coins);
  const before = await coins();
  await guest.keyboard.press('e');
  await guest.keyboard.press('e');
  await guest.waitForFunction(async (n) => (await import('/src/core/state.js')).lootState.coins === n, {}, before + 260);
  console.log('Plundered once');
  await guest.waitForFunction(async () => (await import('/src/player/interact.js')).interactHint().includes('RETURN'));
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => {
    const { player } = __riftboundDebug.peek();
    return player.voyage && !player.boarding;
  });
  assert.equal(await coins(), before + 260);
  await host.waitForFunction(async () => (await import('/src/world/privateers.js')).fleet.ships.some((e) => e.sunk && e.berth === null));
  console.log('Back at the helm');
  await guest.keyboard.press('3');
  await guest.waitForSelector('#shipwright[open]');
  await guest.click('[data-upgrade="0"]');
  await guest.waitForFunction(
    async (left) => {
      const { lootState, localSlot, player } = await import('/src/core/state.js');
      return player.voyage.capacity === 160 && lootState.coins === left && localSlot.progress.shipRanks?.[0] === 1;
    },
    {},
    before + 80,
  );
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
