// Two separate casts and the next movement sample can all reach the host before one simulation tick.
import assert from 'node:assert/strict';
import { openPair, runParts, veteranGuest } from './browser.mjs';

// Run in both pages after the authoritative snapshot arrives. The host's bolt can already have
// hit the terrain, so compare its recorded angle at launch as well as the guest's live projectile.
function observe({ id, classId, target }) {
  const { slots, projectiles, stormZones } = D.peek();
  const { crimson } = slots.find((s) => s.id === id);
  const other = slots.find((s) => s.id !== id);
  const shot = projectiles.find((p) => p.pid === id);
  const field = crimson?.bank || stormZones.find((z) => z.pid === id);
  return {
    role: NET.role,
    hostNorth: Math.abs(other.avatar.swordAim + Math.PI / 2) < 0.01,
    guestOnTarget: classId === 'hemomancer' ? crimson?.stream?.ally === other.avatar : shot?.vx < 0 && Math.abs(shot.vy) < 1,
    fieldError: field && Math.hypot(field.x - target.x, field.y - target.y),
  };
}

// No pointer on the canvas. Both keys can go down and up within one frame. A later J tap
// must reuse the northward heading even though the last world cursor was to the east.
async function rangerTaps(host, guest) {
  await guest.mouse.move(-1, -1);
  for (const tap of ['W + J', 'J']) {
    const seq = await host.evaluate(() => {
      const s = D.peek().slots.find((s) => s.remote);
      D.step(1 / 60, Math.ceil(s.sim.skillCooldowns[0] * 60) + 1);
      netFrame(0.05);
      return s.seq;
    });
    await guest.waitForFunction((n) => NET.snapN >= n, {}, seq);
    if (tap === 'W + J') await guest.keyboard.down('w');
    await guest.keyboard.press('j');
    if (tap === 'W + J') await guest.keyboard.up('w');
    const local = await guest.evaluate(() => {
      D.step(1 / 60);
      netFrame(0.05);
      const s = D.peek().slots.find((s) => s.id === NET.myId);
      return { face: s.avatar.face, held: s.live.holdAttack };
    });
    assert(Math.abs(local.face + Math.PI / 2) < 0.01 && !local.held, tap + ' did not turn and release on the guest');
    // Wait for the release sample as well as the single attack. No host steps elapse between them.
    await host.waitForFunction(
      (n) => {
        const s = D.peek().slots.find((s) => s.remote);
        return s.acked >= n && s.actions.some((a) => a.type === 'attack');
      },
      {},
      seq,
    );
    const remote = await host.evaluate(() => {
      const s = D.peek().slots.find((s) => s.remote);
      const side = s.avatar.swingSide;
      D.step(1 / 60);
      return { fired: side !== s.avatar.swingSide, angle: s.avatar.swordAim, held: s.live.holdAttack };
    });
    assert(remote.fired && Math.abs(remote.angle + Math.PI / 2) < 0.01 && !remote.held, tap + ' missed on the host');
  }
}

async function exercise(classId, primary, field) {
  const { host, guest, errors, close } = await openPair({
    classes: ['mage', classId],
    driven: 25,
    query: '&seed=12345&lag=25&jitter=8',
    setup: (page) =>
      page.evaluate(async () => {
        window.D = __riftboundDebug;
        window.netFrame = (await import('/src/net/replication.js')).netFrame;
        window.NET = (await import('/src/core/session.js')).NET;
      }),
  });
  try {
    await veteranGuest(host, guest);
    // Stop both clocks, leaving the actual connection and the action queues live.
    const { x, y, id, last } = await host.evaluate(() => {
      window.pauseStep = true;
      const s = D.peek().slots.find((s) => s.remote);
      const { x, y } = s.avatar;
      D.teleport(x - 120, y);
      return { x, y, id: s.id, last: s.seq };
    });
    await guest.evaluate(() => (window.pauseStep = true));
    await guest.waitForFunction((n) => NET.snapN >= n, {}, last);
    // Cast west at the other player, then place a field to the south. Move the pointer back east
    // before the next movement packet. Wait for each cast to reach the host's queue to guarantee
    // this order even if the relay's jitter timer fires several times in the same millisecond.
    for (const [key, dx, dy] of [
      [primary, -120, 0],
      [field, 0, 100],
    ]) {
      await guest.evaluate(({ x, y }) => D.aim(x, y), { x: x + dx, y: y + dy });
      await guest.keyboard.press(key);
      await guest.evaluate(() => D.step(1 / 60));
      await host.waitForFunction(
        (slot) =>
          D.peek()
            .slots.find((s) => s.remote)
            .actions.some((a) => a.type === 'cast' && a.slot === slot),
        {},
        Number(key) - 1,
      );
    }
    await guest.evaluate(
      ({ x, y }) => {
        D.aim(x + 24, y);
        netFrame(0.05);
      },
      { x, y },
    );
    await host.waitForFunction(
      (x) => {
        const s = D.peek().slots.find((s) => s.remote);
        return s.actions.length === 2 && Math.abs(s.live.aimWorld?.x - x - 24) < 1;
      },
      {},
      x,
    );
    const { targets, live, seq } = await host.evaluate(() => {
      const s = D.peek().slots.find((s) => s.remote);
      const targets = s.actions.map((a) => a.aim);
      // Local player fires north in the same tick. Allow the Ranger's bow time to release.
      D.aim(D.peek().player.x, D.peek().player.y - 120);
      D.cast(0);
      D.step(1 / 60);
      const live = s.sim.input.aimWorld;
      D.step(1 / 60, 9);
      netFrame(0.05);
      return { targets, live, seq: s.seq };
    });
    await guest.waitForFunction((n) => NET.snapN >= n, {}, seq);
    assert(Math.hypot(targets[0].x - x + 120, targets[0].y - y) < 1);
    assert(Math.hypot(targets[1].x - x, targets[1].y - y - 100) < 1);
    assert(Math.abs(live.x - x - 24) < 1, 'Movement must keep its own newer aim');
    const views = await Promise.all([host, guest].map((page) => page.evaluate(observe, { id, classId, target: targets[1] })));
    if (classId === 'ranger') await rangerTaps(host, guest);
    return views;
  } finally {
    await close();
    assert.deepEqual(errors, []);
  }
}

const results = [];
const casts = { mage: ['1', '3'], ranger: ['1', '2'], hemomancer: ['2', '5'] };
await runParts(casts, async (name, [primary, field]) => {
  const views = await exercise(name, primary, field);
  console.log(name, JSON.stringify(views));
  for (const view of views) {
    if (!view.hostNorth) results.push(name + ' ' + view.role + ' host bolt');
    if (!view.guestOnTarget) results.push(name + ' ' + view.role + ' primary');
    if (!(view.fieldError < 0.02)) results.push(name + ' ' + view.role + ' field');
  }
});
assert.deepEqual(results, []);
