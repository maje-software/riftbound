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
  assert.deepEqual(errors, []);
  console.log('Guest followed buoys, swam, dived and reboarded without moving the host.');
} finally {
  await close();
}
