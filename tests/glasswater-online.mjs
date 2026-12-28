// Use a real guest keyboard and relay. The host owns the helm across the atlas seam and underwater.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const { host, guest, errors, close } = await openPair({ driven: 22 });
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
  await guest.keyboard.down('a');
  await guest.keyboard.press('Shift');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.x > 98000);
  await guest.keyboard.up('a');
  assert(
    await host.evaluate(() => {
      const { player, slots } = __riftboundDebug.peek();
      return !player.voyage && slots.some((s) => s.remote && s.avatar.x > 98000 && s.avatar.voyage);
    }),
  );
  console.log('Guest crossed the chart seam under sail.');
  await guest.keyboard.press('Space');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage?.helm);
  await guest.waitForFunction(
    async () => {
      const { chartPoint, lagoon, range } = await import('/src/world/navigation.js');
      return range(chartPoint(__riftboundDebug.peek().player), lagoon) < 1200;
    },
    { timeout: 45000 },
  );
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage?.swim);
  await guest.keyboard.press('Space');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage?.depth === 1);
  assert(await host.evaluate(() => __riftboundDebug.peek().slots.find((s) => s.remote).avatar.voyage.depth === 1));
  await guest.evaluate(() => __riftboundDebug.render());
  await guest.keyboard.press('Space');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage?.depth === 0);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage?.swim === false);
  // Fit out a guest ship, then move the party to the far side of the trench.
  await guest.keyboard.press('3');
  await guest.waitForSelector('#shipwright[open]');
  await guest.click('[data-part="0"][data-tone="1"]');
  await guest.click('#shipwright [data-save]');
  await host.waitForFunction(() => __riftboundDebug.peek().slots.find((s) => s.remote).avatar.voyage.style === 1);
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage.style === 1);
  await host.evaluate(async () => {
    const { slots } = await import('/src/core/state.js');
    const { address, trench } = await import('/src/world/soundings.js');
    const a = slots.find((s) => s.remote).avatar;
    Object.assign(a, address(trench));
    a.tp++;
  });
  await guest.waitForFunction(async () => {
    const { range, chartPoint, trench } = await import('/src/world/soundings.js');
    return range(chartPoint(__riftboundDebug.peek().player), trench) < 50;
  });
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage?.swim);
  await guest.keyboard.down('x');
  await guest.waitForFunction(() => __riftboundDebug.peek().player.voyage.metres >= 171);
  await guest.keyboard.up('x');
  await guest.waitForFunction(async () => !!(await import('/src/world/hadal.js')).sovereign());
  await guest.evaluate(() => __riftboundDebug.render());
  await guest.keyboard.press('1');
  await guest.keyboard.down('j');
  await host.waitForFunction(async () => {
    const { slots } = await import('/src/core/state.js');
    const a = slots.find((s) => s.remote).avatar;
    return a.voyage.shot && a.voyage.resonate && a.hp < a.max;
  });
  await host.evaluate(async () => {
    const { slots } = await import('/src/core/state.js');
    slots.find((s) => s.remote).avatar.godMode = true;
  });
  await guest.waitForFunction(async () => !!(await import('/src/core/state.js')).localSlot.progress.drownedStar, {
    timeout: 35000,
  });
  await guest.keyboard.up('j');
  assert(
    await guest.evaluate(async () => (await import('/src/core/state.js')).bag.some((i) => i.name === 'Vhoruun’s Black Sun')),
  );
  assert(
    await host.evaluate(async () => {
      const { slots, localSlot } = await import('/src/core/state.js');
      return !localSlot.progress.drownedStar && slots.find((s) => s.remote).progress.drownedStar;
    }),
  );
  console.log('Guest customised the Sunfin, dived manually, took damage, defeated Vhoruun and received personal loot.');
  assert.deepEqual(errors, []);
  console.log('Guest followed buoys, swam, dived and reboarded without moving the host.');
} finally {
  await close();
}
