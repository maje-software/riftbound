// The host chooses a visible quarry on the Dawn Gate road. Its guest sees the same warning, hit and sleeping pack.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';

const { host, guest, close, errors } = await openPair({ classes: ['mage', 'ranger'], driven: 40, query: '&seed=12345' });
try {
  await guest.waitForFunction(() => __riftboundDebug.peek().player.originLocked);
  const chosen = await host.evaluate(async () => {
    window.pauseStep = true;
    const { state, slots, asPlayer, localSlot } = await import('/src/core/state.js');
    const { mobTarget, putHome } = await import('/src/enemies/mobs.js');
    const { threatens } = await import('/src/enemies/rest.js');
    const { dawnWard } = await import('/src/world/dawnGate.js');
    const { campfire } = await import('/src/world/emberwatch.js');
    const { enemies, easyMob, mobAt } = await import('/src/world/map.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { setHour } = await import('/src/world/day.js');
    const { netFrame } = await import('/src/net/replication.js');
    const { strike } = await import('/src/player/strike.js');
    const { x, y } = dawnWard('ember').gate;
    const other = slots.find((s) => s.remote);
    const near = localSlot.avatar,
      far = other.avatar;
    const place = (a, distance) => setSupport(Object.assign(a, { x, y: y + distance, tp: (a.tp || 0) + 1 }));
    const tick = (n) => __riftboundDebug.step(1 / 60, n);
    const send = () => netFrame(0.09);
    setHour(10);
    // Leave this lane to the actors under test.
    for (const e of enemies) if (Math.hypot(x - e.x, y - e.y) < 850) e.stun = 20;
    const scout = setSupport(mobAt('bandit', x, y + 105, 60, { name: 'Road sentinel' }));
    enemies.push(scout);
    place(near, 117);
    place(far, 145);
    Object.assign(far, { hp: far.max, inv: 0 });
    Object.assign(near, { hp: near.max, inv: 0, stealthUntil: state.time + 5 });
    tick(2);
    send();
    window.lane = {
      x,
      y,
      state,
      near,
      far,
      scout,
      localSlot,
      other,
      enemies,
      tick,
      send,
      place,
      putHome,
      setHour,
      mobTarget,
      threatens,
      wolf: (d) => setSupport(easyMob('stalker', x, y + d)),
      wound: (e) => asPlayer(other, () => strike(e, 1, 0)),
      shelter: () => {
        const animal = setSupport(easyMob('stalker', campfire.x + 365, campfire.y));
        setSupport(Object.assign(near, { x: campfire.x + 325, y: campfire.y }));
        setSupport(Object.assign(far, { x: campfire.x + 515, y: campfire.y }));
        return mobTarget(animal) === other;
      },
    };
    return [!!scout.blow, scout.ai.swingPid === other.id, threatens(scout, other), !threatens(scout, localSlot)];
  });
  assert.deepEqual(chosen, [true, true, true, true], 'stealth must not conceal a second adventurer');
  await guest.waitForFunction(() =>
    __riftboundDebug.peek().enemies.some((e) => e.name === 'Road sentinel' && e.blow && e.ai.swingPid == null),
  );
  const hit = await host.evaluate(() => {
    const { scout, near, far, other, tick, send } = lane;
    near.stealthUntil = 0;
    const angle = scout.blow.face;
    tick(6);
    const locked = scout.ai.swingPid === other.id && scout.blow?.face === angle;
    tick(16);
    send();
    return [locked, near.hp === near.max, far.hp < far.max];
  });
  assert.deepEqual(hit, [true, true, true], 'stepping out of stealth must not steal a locked attack');
  await guest.waitForFunction(() => {
    const { player } = __riftboundDebug.peek();
    return player.hp < player.max;
  });
  const handoff = await host.evaluate(() => {
    const { scout, near, far, state, localSlot, other, mobTarget, threatens, place, putHome, tick, shelter } = lane;
    putHome(scout);
    place(near, 170);
    place(far, 275);
    tick(1);
    const first = scout.ai.state === 'combat' && threatens(scout, localSlot);
    near.stealthUntil = state.time + 2;
    // Let him get clear of his post. Inside 10 units he finishes returning in the same tick.
    tick(12);
    const next = scout.ai.state === 'combat' && threatens(scout, other) && !threatens(scout, localSlot);
    const specials = [{ quest: true }, { side: 'sun' }, { boss: true }, { sami: true }, { outpost: 0 }, { cacheGuard: 1 }];
    const exempt = specials.every((flags) => mobTarget({ ...scout, ...flags }) === localSlot);
    near.stealthUntil = 0;
    near.alt = 0.31;
    near.castAt = state.time - 6;
    const airborne = mobTarget(scout) === other;
    near.alt = 0;
    const sheltered = shelter();
    place(near, 170);
    near.stealthUntil = state.time + 3;
    place(far, 740);
    tick(1);
    const leashed = scout.ai.state === 'return';
    scout.stun = 20;
    return [first, next, exempt, airborne, sheltered, leashed];
  });
  assert.deepEqual(handoff, [true, true, true, true, true, true], 'target handoff, exemptions, flight, shelter or leash');
  const sleep = await host.evaluate(() => {
    const { near, far, place, wolf, setHour, enemies, tick, send, wound } = lane;
    // Both wolves are closest to the guest. Only sleep may keep the second out of the pack.
    place(near, -220);
    near.stealthUntil = 0;
    place(far, 55);
    setHour(23);
    const outcomes = [];
    for (const reverse of [false, true]) {
      const lead = wolf(122),
        sleeper = wolf(234);
      if (reverse) enemies.push(sleeper, lead);
      else enemies.push(lead, sleeper);
      tick(2);
      outcomes.push(lead.ai.state === 'combat' && sleeper.ai.state === 'idle' && sleeper.roost);
      if (reverse) {
        sleeper.name = 'Sleeping scout';
        send();
        lane.wake = () => {
          wound(sleeper);
          tick(2);
          send();
          return !sleeper.roost && sleeper.ai.state === 'combat';
        };
      } else {
        place(far, 166);
        tick(2);
        outcomes.push(!sleeper.roost && sleeper.ai.state === 'combat');
        for (const actor of [lead, sleeper]) enemies.splice(enemies.indexOf(actor), 1);
        place(far, 55);
      }
    }
    return outcomes;
  });
  assert.deepEqual(sleep, [true, true, true], 'sleep independent of pack order, wake on approach');
  await guest.waitForFunction(() => __riftboundDebug.peek().enemies.some((e) => e.name === 'Sleeping scout' && e.roost));
  assert.equal(await host.evaluate(() => lane.wake()), true, 'damage wakes a sleeping wolf');
  await guest.waitForFunction(() =>
    __riftboundDebug.peek().enemies.some((e) => e.name === 'Sleeping scout' && !e.roost && e.ai.state === 'combat'),
  );
  assert.deepEqual(errors, []);
  console.log('Dawn Gate co-op visibility, locked hits, chase limits, night pack order and wake conditions passed.');
} finally {
  await close();
}
