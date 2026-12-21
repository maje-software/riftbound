// A remote player operates both fronts while the host stays elsewhere. Exercise the actual relay and guest input path.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const ri = process.argv.indexOf('--relay');
const relay = ri < 0 ? '' : '&relay=' + encodeURIComponent(process.argv[ri + 1]);
const errors = [];
const open = () =>
  puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1280, height: 800 },
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
async function enter(browser, mp) {
  const p = await browser.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' && m.text().startsWith('snapshot')) errors.push(m.text());
  });
  await p.goto(base + '?manual&seed=12345&mp=' + mp + relay);
  await p.waitForSelector('#roomInfo .code');
  if (mp !== 'new') await p.click('[data-class=hemomancer]');
  await startCampaign(p);
  await p.evaluate(async () => {
    const { netFrame } = await import('/src/net/replication.js');
    const { disputes, disputeState } = await import('/src/world/disputes.js');
    const { war } = await import('/src/encounters/war.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const { player, state, slots } = await import('/src/core/state.js');
    const { enemies } = await import('/src/world/map.js');
    const { marketDiscount, routeSeconds } = await import('/src/world/prosperity.js');
    window.front = {
      marketDiscount,
      routeSeconds,
      zones: disputes,
      ds: disputeState,
      war,
      player,
      state,
      slots,
      units: () => enemies.filter((e) => e.kind === 'company' && e.hp > 0),
      place(a, at) {
        Object.assign(a, { x: at.x, y: at.y, tp: (a.tp || 0) + 1, inv: 60 });
        setSupport(a);
      },
    };
    setInterval(() => {
      __riftboundDebug.step(0.03);
      netFrame(0.03);
    }, 40);
  });
  await p.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  return p;
}
const hostBrowser = await open(),
  guestBrowser = await open();
try {
  const host = await enter(hostBrowser, 'new');
  const guest = await enter(guestBrowser, await host.$eval('#roomInfo .code', (e) => e.textContent));
  await host.waitForFunction(() => front.slots.some((s) => s.remote && s.avatar.classId === 'hemomancer'));
  const send = async (id, n) => {
    const point = await host.evaluate(
      ({ id, n }) => {
        const zone = front.zones[id],
          at = n === 'exit' ? zone.exits.moon : zone.sites[n];
        front.place(front.slots.find((s) => s.remote).avatar, at);
        return at;
      },
      { id, n },
    );
    await guest.waitForFunction(
      (p) => Math.hypot(p.x - front.player.x, p.y - front.player.y) < 32,
      { timeout: 12000 },
      point,
    );
  };
  await host.evaluate(async () => {
    const { serviceOf } = await import('/src/player/service.js');
    serviceOf(front.slots[0].progress).side = 'moon';
  });
  await send('isle', 2);
  await guest.waitForFunction(
    () =>
      front.war.pledge === 'moon' &&
      front.units().some((e) => e.side === 'sun') &&
      front.units().some((e) => e.side === 'moon'),
  );
  assert(await guest.evaluate(() => front.units().every((e) => e.friend === (e.side === 'moon'))));
  await guest.keyboard.press('e');
  await host.waitForFunction(() => front.ds.isle.guns[1] > front.state.time);
  await guest.waitForFunction(() => front.ds.isle.rounds.some((r) => r.manual && r.side === 'moon'));
  await guest.evaluate(() => __riftboundDebug.render());
  // Force an enemy shot here, away from the centre. Only the guest checks their personal hit.
  await guest.evaluate(() => {
    front.player.inv = 0;
  });
  const hp = await host.evaluate(() => {
    const a = front.slots.find((s) => s.remote).avatar;
    front.ds.isle.rounds.push({ side: 'sun', from: 1, x: a.x, y: a.y, r: 144, at: front.state.time + 1.25 });
    return a.hp;
  });
  await guest.waitForFunction((v) => front.player.hp < v, { timeout: 9000 }, hp);
  await host.waitForFunction((v) => front.slots.find((s) => s.remote).avatar.hp < v, { timeout: 9000 }, hp);
  await send('isle', 4);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => front.player.aidReadyAt > front.state.time && front.player.hp === front.player.max);
  await send('isle', 0);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => front.ds.isle.planted === 'moon');
  // Only the guest is on Bellwake. Close out the contested point before joining them.
  await host.evaluate(() => {
    Object.assign(front.ds.isle, { owner: null, meter: -0.999 });
  });
  for (const client of [host, guest]) {
    await client.waitForFunction(() => front.marketDiscount('moon') === 10);
    assert.equal(
      await client.evaluate(() => front.marketDiscount('sun') === 0 && front.routeSeconds('isle', 'moon') > 700),
      true,
    );
  }
  await host.evaluate(() => {
    front.place(front.player, front.zones.isle);
    Object.assign(front.ds.weir, { flow: 0, flowUntil: front.state.time + 60 });
  });
  await send('weir', 2);
  await guest.keyboard.press('e');
  await host.waitForFunction(() => front.ds.weir.flow === 2 && front.ds.weir.guns[1] > front.state.time);
  await guest.waitForFunction(() => front.ds.weir.flow === 2);
  await send('weir', 6);
  await guest.keyboard.press('e');
  await guest.waitForFunction(
    () => front.ds.weir.seals[1] > front.state.time && front.units().some((e) => e.role === 'captain' && e.friend),
  );
  await guest.evaluate(() => __riftboundDebug.render());
  await host.evaluate(() => {
    front.ds.weir.flowUntil = front.state.time + 0.05;
  });
  await guest.waitForFunction(() => front.ds.weir.flow === 0 && Math.abs(front.player.x - front.zones.weir.x) > 440);
  const expected = await host.evaluate(() => front.slots.find((s) => s.remote).avatar.tp);
  assert.equal(await guest.evaluate(() => front.player.tp), expected);
  await send('weir', 'exit');
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => front.player.x < front.zones.weir.x - 4000);
  await host.waitForFunction(() => front.units().every((e) => e.y < front.zones.weir.y - 2200));
  // The sender supplies X/Y and jump time. Both peers must agree on the landing floor.
  const drum = await host.evaluate(() => {
    const o = front.zones.isle.obstacles.find((o) => o.low);
    front.place(front.slots.find((s) => s.remote).avatar, { x: o.x, y: o.y - 78 });
    return o;
  });
  await guest.waitForFunction((o) => Math.abs(front.player.y - o.y + 78) < 3, {}, drum);
  const hop = async (distance) => {
    await guest.evaluate(async (distance) => {
      const { jump } = await import('/src/player/jump.js');
      const { tryMove } = await import('/src/world/collision.js');
      const a = front.player;
      jump();
      if (!a.jumpT || tryMove(a, a.x, a.y + distance)) throw Error('guest jump blocked');
    }, distance);
  };
  await hop(78);
  await host.waitForFunction(() => front.slots.find((s) => s.remote).avatar.z === 45);
  await guest.waitForFunction(() => front.player.z === 45 && !front.player.jumpT && !front.player.landT);
  await hop(78);
  await host.waitForFunction(
    (o) => {
      const a = front.slots.find((s) => s.remote).avatar;
      return Math.abs(a.y - o.y - 78) < 4 && !a.z && !a.jumpT;
    },
    {},
    drum,
  );
  const post = await host.evaluate(async () => {
    const { provinces } = await import('/src/world/provinces.js');
    const p = provinces.find((p) => p.side === 'sun' && p.kind === 'village');
    const s = front.slots.find((s) => s.remote);
    front.place(s.avatar, p);
    return { id: p.id, gold: s.lootState.coins };
  });
  await guest.evaluate(async () => {
    window.watch = (await import('/src/encounters/muster.js')).muster;
    window.all = (await import('/src/world/map.js')).enemies;
  });
  await guest.waitForFunction(
    (id) =>
      watch.campaigns.some((c) => c.id === id && c.left) &&
      all.some((e) => e.post === id && e.role === 'captain' && !e.friend),
    {},
    post.id,
  );
  await host.evaluate(async (id) => {
    const { strike } = await import('/src/player/strike.js');
    const { enemies } = await import('/src/world/map.js');
    for (const e of enemies.filter((o) => o.post === id && o.defender && o.hp > 0)) strike(e, 1e5, 0);
  }, post.id);
  await guest.waitForFunction((id) => watch.campaigns.some((c) => c.id === id && c.cool > front.state.time), {}, post.id);
  assert.equal(await host.evaluate(() => front.slots.find((s) => s.remote).lootState.coins), post.gold + 48);
  assert.deepEqual(errors, []);
  console.log('Remote cannon, rally, shared delivery, sluice, escort, flood and return passed.');
} finally {
  await guestBrowser.close();
  await hostBrowser.close();
}
