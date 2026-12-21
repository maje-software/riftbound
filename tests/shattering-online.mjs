// Two browser sessions verify the host signal, shared objectives, personal prizes and the roaming titan over a relay.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const i = process.argv.indexOf('--relay'),
  relay = i < 0 ? '' : '&relay=' + encodeURIComponent(process.argv[i + 1]);
const startBrowser = () =>
  puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1280, height: 800 },
    args: [
      '--disable-gpu',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
const errors = [];
const hostBrowser = await startBrowser(),
  guestBrowser = await startBrowser();
async function enter(b, mp) {
  const p = await b.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?manual&mp=' + mp + '&seed=12345' + relay);
  await p.waitForSelector('#roomInfo .code');
  if (mp !== 'new') await p.click('[data-class=hemomancer]');
  await startCampaign(p);
  await p.evaluate(async () => {
    const { netFrame } = await import('/src/net/replication.js');
    const D = __riftboundDebug;
    setInterval(() => {
      if (window.pauseStep) return;
      D.step(0.03);
      netFrame(0.03);
    }, 40);
  });
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  return p;
}
try {
  const host = await enter(hostBrowser, 'new');
  const code = await host.$eval('#roomInfo .code', (e) => e.textContent);
  const guest = await enter(guestBrowser, code);
  await host.waitForFunction(() =>
    __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked && s.avatar.classId === 'hemomancer'),
  );
  for (const p of [host, guest])
    await p.evaluate(async () => {
      const { breach: b, breachFight: f } = await import('/src/encounters/breach.js');
      const { titan: t } = await import('/src/encounters/titan.js');
      const { slots, state } = await import('/src/core/state.js');
      const { pin } = await import('/src/render/minimap.js');
      const { fieldLoot } = await import('/src/items/field.js');
      const { setSupport } = await import('/src/world/elevation.js');
      const { updateSignal } = await import('/src/ui/signal.js');
      const { enemies } = await import('/src/world/map.js');
      const { dealSpellDamage, defeatEnemy } = await import('/src/player/combat.js');
      const summon = () => {
        for (let i = 0; i < 40 && b.mode === 'idle'; i++) {
          b.next = state.time;
          f.update(0.01);
        }
        if (b.mode !== 'warning') throw Error('no warning ' + JSON.stringify(b));
        travel(b);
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
    eventsTest.summon();
    return eventsTest.b.nodes.map((n) => [n.x, n.y]);
  });
  await wait(() => eventsTest.b.mode === 'warning' && eventsTest.b.nodes.length === 3);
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
  await guestBrowser.close();
  await hostBrowser.close();
}
