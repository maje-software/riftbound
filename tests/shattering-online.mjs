// Two browser sessions verify the host signal, shared objectives, personal prizes and the roaming titan over a relay.
import assert from 'node:assert/strict';
import { openPair } from './browser.mjs';
const { host, guest, errors, close } = await openPair({ classes: [null, 'hemomancer'], driven: 40 });
try {
  await host.waitForFunction(() =>
    __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked && s.avatar.classId === 'hemomancer'),
  );
  for (const p of [host, guest])
    await p.evaluate(async () => {
      const { breach: b, breachFight: f, readSeal } = await import('/src/encounters/breach.js');
      const { titan: t } = await import('/src/encounters/titan.js');
      const { slots, state } = await import('/src/core/state.js');
      const { inStartingZone } = await import('/src/world/dawnGate.js');
      const { waypoints } = await import('/src/world/waypoints.js');
      const { pin } = await import('/src/render/minimap.js');
      const { fieldLoot } = await import('/src/items/field.js');
      const { setSupport } = await import('/src/world/elevation.js');
      const { updateSignal } = await import('/src/ui/signal.js');
      const { enemies } = await import('/src/world/map.js');
      const { dealSpellDamage, defeatEnemy } = await import('/src/player/combat.js');
      const summon = (fromHome = false) => {
        readSeal(0); // the Broken Seal would rest for 45 minutes
        if (fromHome) {
          b.next = state.time;
          f.update(0.01);
          if (!slots.every((s) => inStartingZone(s.avatar.x, s.avatar.y)) || b.mode !== 'idle' || b.serial)
            throw Error('Protected party triggered a crisis');
          const outside = waypoints.find((w) => w.id === 'forest');
          __riftboundDebug.teleport(outside.x, outside.y);
        }
        for (let i = 0; i < 40 && b.mode === 'idle'; i++) {
          b.next = state.time;
          f.update(0.01);
        }
        if (b.mode !== 'warning') throw Error('no warning ' + JSON.stringify(b));
        if (!fromHome) travel(b);
      };
      const travel = ({ x, y }) => {
        for (const { avatar: a } of slots) {
          Object.assign(a, { x, y: y + 10, tp: (a.tp || 0) + 1, inv: 100, bladeTick: 500 });
          setSupport(a);
        }
      };
      window.eventsTest = { b, t, f, enemies, pin, fieldLoot, travel, summon, dealSpellDamage, defeatEnemy, updateSignal };
    });
  const wait = (fn) => guest.waitForFunction(fn, { timeout: 16000, polling: 80 });
  const first = await host.evaluate(() => {
    eventsTest.summon(true);
    return eventsTest.b.nodes.map((n) => [n.x, n.y]);
  });
  await wait(() => eventsTest.b.mode === 'warning' && eventsTest.b.nodes.length === 3);
  await guest.evaluate(() => {
    const { f, pin, updateSignal } = eventsTest;
    updateSignal();
    const card = document.getElementById('breachCard');
    card.click();
    if (!card.hidden || f.marks().length || pin.at?.signal) throw Error('Host crisis leaked into the guest starter ward');
  });
  await host.evaluate(() => eventsTest.travel(eventsTest.b));
  await wait(() => eventsTest.f.marks().length === 1);
  const coords = await guest.evaluate(() => {
    const { b, updateSignal } = eventsTest;
    updateSignal();
    document.getElementById('breachCard').click();
    return b.nodes.map((n) => [n.x, n.y]);
  });
  assert(first.every(([x, y], i) => Math.hypot(x - coords[i][0], y - coords[i][1]) < 1));
  assert.equal(await guest.evaluate(() => eventsTest.pin.at?.signal), 1);
  await host.evaluate(() => {
    eventsTest.b.remaining = 0.01;
  });
  await wait(() => eventsTest.b.marks.length && eventsTest.enemies.some((e) => e.kind === 'riftWraith' && e.hp > 0));
  await guest.evaluate(() => __riftboundDebug.render());
  await host.evaluate(() => {
    const { b, f, summon, travel } = eventsTest;
    f.reset();
    f.update(10);
    summon();
    b.remaining = 0.01;
    f.update(0.03);
    travel(b.nodes[0]);
  });
  await wait(() => eventsTest.b.type === 'fire' && eventsTest.b.nodes[0].charge > 0.05);
  await guest.evaluate(() => {
    const { b, updateSignal, pin } = eventsTest;
    updateSignal();
    if (pin.at?.signal === 1 || b.serial !== 2) throw Error('stale navigation');
    __riftboundDebug.render();
  });
  for (let i = 0; i < 3; i++) {
    await host.evaluate((i) => eventsTest.travel(eventsTest.b.nodes[i]), i);
    await guest.waitForFunction((i) => eventsTest.b.nodes[i].sealed, { timeout: 14000, polling: 100 }, i);
  }
  const prizes = () => eventsTest.fieldLoot().filter((d) => d.item?.name === 'Cinderwake Bell').length;
  await wait(() => eventsTest.b.mode === 'won' && eventsTest.fieldLoot().some((d) => d.item?.name === 'Cinderwake Bell'));
  for (const p of [host, guest]) assert.equal(await p.evaluate(prizes), 1);
  await host.evaluate(() => {
    const { b, f, summon } = eventsTest;
    f.update(10);
    summon();
    b.remaining = 0.01;
  });
  await wait(() => eventsTest.t.mode === 'hunt' && eventsTest.enemies.some((e) => e.kind === 'riftTitan' && e.max > 0));
  await guest.evaluate(() => __riftboundDebug.render());
  await wait(() => eventsTest.t.marks.length > 0);
  const hp = await guest.evaluate(() => eventsTest.t.max);
  await host.waitForFunction(() => eventsTest.t.max > 1200, { timeout: 16000 });
  await host.evaluate(() => {
    const { enemies, dealSpellDamage, defeatEnemy } = eventsTest;
    const boss = enemies.find((e) => e.kind === 'riftTitan');
    dealSpellDamage(boss, 1e6, 0);
    defeatEnemy(boss);
  });
  await wait(
    () =>
      eventsTest.b.mode === 'won' &&
      eventsTest.t.mode === 'slain' &&
      eventsTest.fieldLoot().some((d) => d.item?.name === "Stormbreaker's Coil"),
  );
  assert.deepEqual(errors, []);
  console.log('Shared signal, guest hazards, vent credit, Orun, party scaling and personal floor gear passed', hp);
} finally {
  await close();
}
