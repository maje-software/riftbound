// A ridge hides the closer player. The archer's committed volley, search and return travel to a real second browser.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
import { compact } from '../src/core/messages.js';

const { host, guest, errors, close } = await openPair({
  classes: ['mage', 'ranger'],
  query: '&seed=12345&lag=25&jitter=8',
  driven: 40,
  setup: (page) =>
    page.evaluate(async () => {
      window.D = __riftboundDebug;
      window.NET = (await import('/src/core/session.js')).NET;
      window.send = (await import('/src/net/replication.js')).netFrame;
      window.tick = (count) => D.step(1 / 60, count);
      window.arrows = () => D.peek().enemyShots.filter((p) => p.fletching === 'archer');
      window.read = () => {
        const e = D.peek().enemies.find((e) => e.name === 'Ridge bow');
        return {
          mode: e.ai.state,
          aim: e.volleyAim,
          search: e.search,
          shots: arrows().map(({ hid, vx, vy }) => ({ hid, vx, vy })),
          healthy: D.peek().slots.every((s) => s.avatar.hp === s.avatar.max),
        };
      };
    }),
});

// Keep the clocks paused between observations. Let each snapshot and its acknowledgement
// cross the delayed relay before staging the next change, including the explicit null on expiry.
async function sync() {
  const { expected, seq } = await host.evaluate(() => {
    send(0.05);
    return { expected: read(), seq: lane.remote.seq };
  });
  await guest.waitForFunction((n) => NET.snapN >= n, {}, seq);
  const view = await guest.evaluate(() => {
    send(0.05);
    return read();
  });
  await host.waitForFunction((n) => lane.remote.acked >= n, {}, seq);
  assert.deepEqual(view, compact(expected));
  assert(view.healthy, 'An archer hit a player behind cover');
  return expected;
}

try {
  await guest.waitForFunction(() => D.peek().player.originLocked);
  await guest.evaluate(() => (window.pauseStep = true));
  const selection = await host.evaluate(async () => {
    window.pauseStep = true;
    const { slots, localSlot, state } = await import('/src/core/state.js');
    const { canReach, spaceDistance } = await import('/src/combat/altitude.js');
    const { enemies, mobAt } = await import('/src/world/map.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { collides } = await import('/src/world/collision.js');
    const { inStartingZone } = await import('/src/world/dawnGate.js');
    const { threatens } = await import('/src/enemies/rest.js');
    const { setHour } = await import('/src/world/day.js');
    const x = 14757,
      y = 9210;
    setHour(11);
    for (const e of enemies) if (Math.hypot(e.x - x, e.y - y) < 1400) e.stun = 30;
    // Hold this post still for the two measured lines of fire. Let the bow step out to search below.
    const bow = setSupport(mobAt('archer', x, y, 80, { name: 'Ridge bow', range: 300, shotCd: 0, speed: 0 }));
    enemies.push(bow);
    const remote = slots.find((s) => s.remote);
    const near = localSlot.avatar,
      far = remote.avatar;
    function place(a, dx, dy) {
      if (collides(x + dx, y + dy, a.r) || inStartingZone(x + dx, y + dy)) throw Error('Invalid ridge lane');
      setSupport(Object.assign(a, { x: x + dx, y: y + dy, tp: (a.tp || 0) + 1 }));
    }
    for (const a of [near, far]) Object.assign(a, { hp: a.max, safeUntil: 0, inv: 0 });
    place(near, -50, 240);
    place(far, 0, -300);
    const clear = (a) => canReach(bow, a, 'shot');
    window.lane = { x, y, state, remote, bow, near, far, place, clear };
    tick(2);
    return {
      distances: [spaceDistance(bow, near), spaceDistance(bow, far), bow.ai.aggroRadius],
      visible: [clear(near), clear(far)],
      chosen: [threatens(bow, localSlot), threatens(bow, remote)],
    };
  });
  console.log('Ridge selection', JSON.stringify(selection));
  const [near, far, range] = selection.distances;
  assert(near < far && far < range);
  assert.deepEqual(selection.visible, [false, true]);
  assert.deepEqual(selection.chosen, [false, true], 'The nearer hidden host stole the visible guest’s attack');
  const first = await sync();
  assert.equal(first.mode, 'combat');
  assert.equal(first.aim.y, 9210 - 300);

  // Move the guest behind the rock during the windup. The bow must spend its committed
  // shot north, then look at the last visible position instead of following the guest south.
  await host.evaluate(() => {
    lane.place(lane.far, 0, 240);
    tick(8);
  });
  assert.deepEqual((await sync()).aim, first.aim);
  await host.evaluate(() => tick(22));
  const lost = await sync();
  assert(lost.shots.some((p) => p.vy < 0));
  assert.equal(lost.search.family, 'marksman');
  assert.deepEqual(Object.keys(lost.search).sort(), ['at', 'face', 'family', 'until']);
  assert(Math.abs(lost.search.face + Math.PI / 2) < 0.01);
  assert(Math.abs(lost.search.until - lost.search.at - 1.85) < 0.001);

  // A peek on the near side ends the search. This time the guest retreats along the ray.
  assert(
    await host.evaluate(() => {
      lane.place(lane.far, 0, 90);
      tick(8);
      return lane.clear(lane.far);
    }),
  );
  assert.equal((await sync()).search, null);
  await host.evaluate(() => tick(62));
  const next = await sync();
  assert.equal(next.aim.y, 9210 + 90);
  assert(
    await host.evaluate(() => {
      const { bow, state, place, near, far, clear } = lane;
      place(far, 0, 240);
      tick(Math.ceil((bow.volleyAim.at - state.time) * 60) + 3);
      bow.speed = 10;
      return !clear(near) && !clear(far);
    }),
  );
  const tracking = await sync();
  assert(Math.abs(tracking.search.face - Math.PI / 2) < 0.01);
  const arrow = tracking.shots.find((p) => p.vy > 0 && Math.abs(p.vx) < 0.01);
  assert(arrow, 'The second warning did not release its centre arrow');

  // Advance both copies without another snapshot. Each client must stop the projectile at
  // the ridge (about 154 units out), before it can reach the player 240 units away.
  for (const page of [host, guest]) {
    const steps = await page.evaluate((id) => {
      const central = () => arrows().find((p) => p.hid === id);
      tick(26);
      const short = central()?.y - 9210;
      tick(16);
      return [short, !!central()];
    }, arrow.hid);
    assert(steps[0] > 100 && steps[0] < 150 && !steps[1], 'Arrow ignored the ridge or disappeared early');
  }
  assert.deepEqual((await sync()).search, tracking.search, 'Covered targets must not refresh the search');
  const expired = await host.evaluate(() => {
    const { x, y, state, bow, clear, near, far } = lane;
    const until = bow.search.until;
    // Bracket expiry by one tick to allow for the clock's floating-point accumulation.
    tick(Math.round((until - state.time) * 60) - 1);
    const stillSearching = bow.search?.until === until;
    tick(2);
    return [stillSearching, bow.ai.state, bow.search, !clear(near) && !clear(far), Math.hypot(bow.x - x, bow.y - y) > 10];
  });
  assert.deepEqual(expired, [true, 'return', null, true, true]);
  assert.equal((await sync()).search, null);
  await host.evaluate(() => tick(100));
  const home = await sync();
  assert(await host.evaluate(() => Math.hypot(lane.bow.x - lane.x, lane.bow.y - lane.y) < 10));
  assert.equal(home.mode, 'idle');
  assert.equal(home.search, null);
  assert.equal(home.aim, null);
  assert.equal(home.shots.length, 0);
  assert.deepEqual(errors, []);
  console.log('Ridge target selection, committed fire, cover, search and return passed on both clients.');
} finally {
  await close();
}
