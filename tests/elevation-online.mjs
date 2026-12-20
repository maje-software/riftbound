// Skybreak with two real clients. Bridge and underpass share X/Y, never support or elevation.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((x) => x.startsWith('http')) || 'http://localhost:5173/';
const ri = process.argv.indexOf('--relay');
const relay = ri < 0 ? '' : '&relay=' + encodeURIComponent(process.argv[ri + 1]);
const open = () =>
  puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1152, height: 720 },
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
const errors = [];
async function join(browser, room) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().startsWith('snapshot')) errors.push(m.text());
  });
  await page.goto(base + '?mp=' + room + '&seed=12345&lag=20&jitter=20' + relay);
  await ready(page);
  return page;
}
async function ready(page) {
  await page.waitForSelector('#roomInfo .code');
  await startCampaign(page);
  await page.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
}
const hostBrowser = await open(),
  guestBrowser = await open();
try {
  const host = await join(hostBrowser, 'new');
  const guest = await join(guestBrowser, await host.$eval('#roomInfo .code', (el) => el.textContent));
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked));
  const id = await guest.evaluate(() => __riftboundDebug.net().myId);
  const remote = () =>
    host.evaluate(() => {
      const a = __riftboundDebug.peek().slots.find((s) => s.remote).avatar;
      return { x: a.x, y: a.y, z: a.z, surface: a.surfaceId, tp: a.tp };
    });
  // Send the guest to the foot of the western ramp and the host to the strand underneath the bridge.
  const start = await host.evaluate(async () => {
    const { setSupport } = await import('/src/world/elevation.js');
    const { player, slots } = __riftboundDebug.peek();
    const a = slots.find((s) => s.remote).avatar;
    setSupport(Object.assign(player, { x: 68060, y: 39400 }));
    setSupport(Object.assign(a, { x: 66930, y: 39400 }));
    return (a.tp = (a.tp || 0) + 1);
  });
  await guest.waitForFunction((tp) => __riftboundDebug.peek().player.tp === tp, {}, start);
  const move = (x, y) => guest.evaluate((x, y) => __riftboundDebug.moveTo(x, y), x, y);
  const arrive = async (x, y) => {
    await host.waitForFunction(
      (x, y) => {
        const a = __riftboundDebug.peek().slots.find((s) => s.remote).avatar;
        return Math.hypot(a.x - x, a.y - y) < 7.1;
      },
      { timeout: 18000 },
      x,
      y,
    );
    return remote();
  };
  await move(67160, 39400);
  const climb = await arrive(67160, 39400);
  assert.equal(climb.surface, 'ramp');
  assert.ok(Math.abs(climb.z - ((climb.x - 66970) * 120) / 380) < 0.01);
  await move(68060, 39400);
  const top = await arrive(68060, 39400);
  assert.equal(top.surface, 'bridge');
  assert.equal(top.z, 120);
  assert.equal(top.tp, start, 'valid movement required a correction');

  // At identical X/Y the players must retain separate supports on BOTH clients.
  await host.evaluate(({ x, y }) => Object.assign(__riftboundDebug.peek().player, { x, y }), top);
  const stacked = (page) =>
    page.waitForFunction(
      (id) => {
        const players = __riftboundDebug.peek().slots;
        const a = players.find((s) => s.id === id)?.avatar,
          b = players.find((s) => s.id === 1)?.avatar;
        return (
          a?.surfaceId === 'bridge' &&
          a.z === 120 &&
          b?.surfaceId === 'strand' &&
          b.z === 0 &&
          Math.hypot(a.x - b.x, a.y - b.y) < 0.03
        );
      },
      { timeout: 15000 },
      id,
    );
  await Promise.all([stacked(guest), stacked(host)]);
  if (process.env.ELEVATION_SHOTS) await guest.screenshot({ path: '/tmp/strata-two-levels.jpg', quality: 94 });
  // The guest aims at the projected deck. The host receives an unprojected ground target.
  const point = await guest.evaluate(async () => {
    const { cam, zoom } = await import('/src/render/canvas.js');
    const { worldToScreen } = await import('/src/core/projection.js');
    return worldToScreen(68220, 39400, 120, cam, zoom);
  });
  await guest.mouse.move(point.x, point.y);
  await host.waitForFunction(
    () => {
      const aim = __riftboundDebug.peek().slots.find((s) => s.remote).live.aimWorld;
      return aim && Math.hypot(aim.x - 68220, aim.y - 39400) < 3;
    },
    { timeout: 7000 },
  );

  // An ordinary state update cannot swap the two floors at the same coordinates.
  await guest.evaluate(async () => {
    const { NET } = await import('/src/core/session.js');
    const a = __riftboundDebug.peek().player;
    NET.conn.send({ k: 'state', x: a.x, y: a.y, sid: 'strand', tp: a.tp, ak: NET.snapN }, 'host');
  });
  await guest.waitForFunction((tp) => __riftboundDebug.peek().player.tp > tp, {}, start);
  await Promise.all([stacked(guest), stacked(host)]);

  // Re-enter with the same seat. The initial full snapshot must restore the bridge.
  await guest.reload();
  await ready(guest);
  await Promise.all([stacked(guest), stacked(host)]);
  const after = await remote();
  assert.ok(after.tp > start + 1);
  await move(68540, 39400); // Cross directly above the pier that blocks travellers below.
  assert.equal((await arrive(68540, 39400)).surface, 'east');
  await move(68540, 40060);
  const foot = await arrive(68540, 40060);
  assert.equal(foot.surface, 'strand');
  assert.equal(foot.z, 0);
  assert.equal(foot.tp, after.tp);

  // Exercise the guest's delayed interpolation in the opposite direction, including
  // a host-directed change at identical X/Y, where only surfaceId and tp change.
  await host.evaluate(async () => {
    const { setSupport } = await import('/src/world/elevation.js');
    const D = __riftboundDebug,
      a = D.peek().player;
    setSupport(Object.assign(a, { x: 67765, y: 39400, tp: (a.tp || 0) + 1 }));
    D.moveTo(68060, 39400);
  });
  const hostLayer = (surface, z) =>
    guest.waitForFunction(
      (surface, z) => {
        const actor = __riftboundDebug.peek().slots.find((s) => s.id === 1).avatar;
        return Math.abs(actor.x - 68060) < 7 && actor.surfaceId === surface && actor.z === z;
      },
      { timeout: 12000 },
      surface,
      z,
    );
  await hostLayer('bridge', 120);
  await host.evaluate(async () => {
    const { setSupport } = await import('/src/world/elevation.js');
    const a = __riftboundDebug.peek().player;
    setSupport(a);
    a.tp++;
  });
  await hostLayer('strand', 0);
  assert.deepEqual(errors, []);
  console.log('Skybreak co-op passed');
} finally {
  await Promise.all([hostBrowser.close(), guestBrowser.close()]);
}
