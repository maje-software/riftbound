// Real relayQuery raid. A guest tries the stairs mid-fight, sees the portals, then jumps off a shared bridge.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
// Runs in both pages before the clock starts.
const setup = (page) =>
  page.evaluate(async () => {
    const { asPlayer, player, slots, state } = await import('/src/core/state.js');
    const { throne } = await import('/src/world/umbrage.js');
    const { sea, rooms, stairs } = await import('/src/world/tide.js');
    const { tideFight } = await import('/src/encounters/tide.js');
    const { enemies } = await import('/src/world/map.js');
    const { shapes } = await import('/src/combat/shapes.js');
    const { teleportTo } = await import('/src/player/teleport.js');
    const { defeatEnemy } = await import('/src/player/combat.js');
    const units = () => enemies.filter((e) => e.kind === 'brine' && e.hp > 0 && e.y > 20000 && e.x > stairs.x - 880);
    const slay = () => {
      for (const e of units()) {
        e.hp = 0;
        defeatEnemy(e);
      }
    };
    const remote = () => slots.find((o) => o.remote);
    const warp = (s, at) => asPlayer(s, () => teleportTo(at.x, at.y));
    const bridge = { x: (rooms[0].x + rooms[1].x) / 2, y: rooms[0].y + 85 };
    window.G = {
      asPlayer,
      player,
      slots,
      state,
      sea,
      rooms,
      stairs,
      throne,
      tideFight,
      units,
      shapes,
      slay,
      remote,
      warp,
      bridge,
    };
  });
const { host, guest, errors, close } = await openPair({ classes: ['ranger', 'ranger'], driven: 38, setup });
try {
  await host.waitForFunction(() => G.remote()?.avatar.classId === 'ranger');
  await host.evaluate(() => {
    for (const s of G.slots)
      G.asPlayer(s, () => {
        G.warp(s, G.throne);
        G.tideFight.start();
        s.avatar.godMode = true;
      });
  });
  await guest.waitForFunction(() => G.sea.mode === 'guard' && Math.abs(G.player.x - G.stairs.x) < 5);
  await host.evaluate(() => G.slay());
  await guest.waitForFunction(() => G.sea.mode === 'battle' && G.tideFight.hint().includes('SEALED'));
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => G.units().some((e) => e.index === 0 && e.turn >= 1));
  assert.equal(await host.evaluate(() => Math.abs(G.remote().avatar.x - G.stairs.x) < 5), true);
  await host.evaluate(() => {
    G.slay();
    for (const s of G.slots) G.warp(s, G.rooms[1]);
  });
  await guest.waitForFunction(() => G.sea.mode === 'guard' && G.sea.stage === 1);
  await host.evaluate(() => G.slay());
  await guest.waitForFunction(
    () => G.sea.gyreWave >= 1 && G.units().some((e) => e.gyreGate !== undefined) && G.shapes.some((h) => h.lowPulse),
    { timeout: 25000 },
  );
  await guest.evaluate(() => __riftboundDebug.render());
  const visibleGates = await guest.evaluate(() => G.sea.gyreMask);
  assert(visibleGates && visibleGates & (visibleGates - 1), 'guest is missing a portal pair');
  assert.equal((await host.evaluate(() => G.sea.gyreMask)) & visibleGates, visibleGates);
  await host.evaluate(() => {
    G.slay();
    G.warp(G.remote(), G.bridge);
  });
  await guest.waitForFunction(() => G.sea.stage === 2 && !G.sea.gyreMask && Math.abs(G.player.x - G.bridge.x) < 3);
  await guest.evaluate(() => {
    __riftboundDebug.keys({ s: true });
    __riftboundDebug.act({ type: 'jump' });
  });
  await host.waitForFunction(() => G.remote().avatar.fallT > 0, { timeout: 10000 });
  await guest.waitForFunction(() => G.state.dead && G.player.hp === 0, { timeout: 10000 });
  assert.equal(
    await host.evaluate(() => G.remote().sim.dead && !G.remote().sim.downed && !G.state.dead && G.sea.stage === 2),
    true,
  );
  await guest.evaluate(() => __riftboundDebug.keys({}));
  await guest.waitForFunction(() => !G.state.dead && G.player.hp > 0 && G.player.x < G.stairs.x - 5000, { timeout: 12000 });
  assert.deepEqual(errors, []);
  console.log('Host lock, shared gates and pulses, guest bridge fall and independent respawn passed.');
} finally {
  await close();
}
