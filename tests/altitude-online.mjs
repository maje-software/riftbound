// Two live players on a mainland hillside. The same elevation rules drive movement, projectiles, casting and loot.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';

const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const ri = process.argv.indexOf('--relay');
const relay = ri < 0 ? '' : '&relay=' + encodeURIComponent(process.argv[ri + 1]);
const open = () =>
  puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1200, height: 720 },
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
  await page.goto(base + '?mp=' + room + '&seed=12345&lag=16&jitter=8' + relay);
  await page.waitForSelector('#roomInfo .code');
  await page.click('[data-class=mage]');
  await startCampaign(page);
  await page.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  await page.evaluate(async () => {
    const { landZ } = await import('/src/world/landforms.js');
    window.onHill = (a) => a && Math.abs(a.z - landZ(a.x, a.y)) < 0.01;
  });
  return page;
}
const [hostBrowser, guestBrowser] = await Promise.all([open(), open()]);
try {
  const host = await join(hostBrowser, 'new');
  const guest = await join(guestBrowser, await host.$eval('#roomInfo .code', (el) => el.textContent));
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked));
  // Select a real, unobstructed stretch with a climb and a clear line to the end of the lane.
  const route = await host.evaluate(async () => {
    const { landZ } = await import('/src/world/landforms.js');
    const { canReach } = await import('/src/combat/altitude.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const D = __riftboundDebug,
      state = D.peek();
    const guest = state.slots.find((s) => s.remote);
    const at = (x, y) => ({ x, y, z: landZ(x, y) });
    for (let y = 3450; y < 11600; y += 100)
      for (let x = 3000; x < 10200; x += 100) {
        const start = at(x, y),
          middle = at(x + 150, y),
          end = at(x + 430, y);
        if (middle.z < 12 || Math.abs(start.z - middle.z) < 5 || Math.abs(end.z - middle.z) < 8) continue;
        if (!canReach(middle, end) || !canReach(end, middle)) continue;
        let solid = false;
        for (let i = -40; i <= 440; i += 10)
          if (D.collides(x + i, y, 20)) {
            solid = true;
            break;
          }
        if (solid) continue;
        if (state.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - x - 215, e.y - y) < 480)) continue;
        setSupport(Object.assign(state.player, { x: x - 35, y }));
        setSupport(Object.assign(guest.avatar, { x, y }));
        guest.avatar.tp = (guest.avatar.tp || 0) + 1;
        state.pickups.push({ ...end, pid: guest.id, type: 'coin', bob: 0, life: 60 });
        return { start, middle, end, tp: guest.avatar.tp };
      }
    throw new Error('No open hillside in test world');
  });
  const { start, middle, end, tp } = route;
  await guest.waitForFunction(
    ({ tp, start, end }) => {
      const { player, pickups, slots } = __riftboundDebug.peek();
      return (
        player.tp === tp &&
        Math.abs(player.z - start.z) < 0.01 &&
        onHill(player) &&
        onHill(slots.find((s) => s.remote)?.avatar) &&
        pickups.some((p) => p.x === end.x && onHill(p))
      );
    },
    {},
    route,
  );
  // The guest moves on its own client and sends only X/Y. The host moves on the same lane 35 units behind.
  await Promise.all([
    guest.evaluate(({ x, y }) => __riftboundDebug.moveTo(x, y), middle),
    host.evaluate(({ x, y }) => __riftboundDebug.moveTo(x - 35, y), middle),
  ]);
  for (const page of [host, guest])
    await page.waitForFunction(
      ({ middle, tp }) => {
        const { slots } = __riftboundDebug.peek();
        return (
          slots.length === 2 &&
          slots.every(
            (s) =>
              onHill(s.avatar) &&
              Math.abs(s.avatar.x - middle.x + (s.id === 1 ? 35 : 0)) < 7.1 &&
              (s.id === 1 || s.avatar.tp === tp),
          )
        );
      },
      {},
      { middle, tp },
    );
  // A server correction can arrive with neither axis repeated. Restore the cached coordinates and their true Z.
  await guest.evaluate(async () => {
    const { NET } = await import('/src/core/session.js');
    const a = __riftboundDebug.peek().player;
    NET.conn.send({ k: 'state', x: a.x, y: a.y, z: 999, sid: 'bridge', tp: a.tp, ak: NET.snapN }, 'host');
  });
  await guest.waitForFunction(
    (tp) => {
      const a = __riftboundDebug.peek().player;
      return a.tp > tp && onHill(a) && !a.surfaceId;
    },
    {},
    tp,
  );
  // A stunned target stays put, so the pointer must land exactly on its projected feet.
  await host.evaluate(async (end) => {
    const { enemyShot } = await import('/src/combat/hazards.js');
    const s = __riftboundDebug.peek(),
      a = s.slots.find((t) => t.remote).avatar;
    const dummy = {
      ...end,
      r: 18,
      hp: 500,
      max: 500,
      kind: 'dogmonkey',
      stun: 60,
      hit: 0,
      face: 0,
      phase: 0,
      highlandTest: true,
    };
    s.enemies.push(dummy);
    s.enemyShots.push(enemyShot({ x: end.x, y: end.y, vx: -80, vy: 0, r: 5, life: 6, damage: 1, highlandTest: true }, dummy, a));
  }, end);
  await guest.waitForFunction(() => {
    const s = __riftboundDebug.peek();
    return (
      onHill(s.enemies.find((e) => e.highlandTest)) && s.enemyShots.some((p) => p.highlandTest && Number.isFinite(p.z) && p.vz)
    );
  });
  const point = await guest.evaluate(() => {
    const d = __riftboundDebug,
      C = d.elevationProbe,
      e = d.peek().enemies.find((o) => o.highlandTest);
    return C.worldToScreen(e.x, e.y, e.z, C.cam, C.zoom);
  });
  await guest.mouse.move(point.x, point.y);
  await host.waitForFunction(
    ({ x, y }) => {
      const aim = __riftboundDebug.peek().slots.find((s) => s.remote).live.aimWorld;
      return aim && Math.hypot(aim.x - x, aim.y - y) < 2;
    },
    {},
    end,
  );
  await guest.keyboard.press('1');
  await guest.waitForFunction(() => __riftboundDebug.peek().enemies.some((e) => e.highlandTest && e.hp < 500));
  await guest.keyboard.press('3');
  for (const page of [host, guest])
    await page.waitForFunction(
      ({ x, y, z }) =>
        __riftboundDebug
          .peek()
          .stormZones.some((v) => v.style === 'meteor' && Math.hypot(v.x - x, v.y - y) < 2 && Math.abs(v.z - z) < 1),
      {},
      end,
    );
  assert.deepEqual(errors, []);
  console.log(
    'Highlands co-op passed. Walk, correction, monster, pickup, enemy shot, aimed bolt and meteor.',
    [start.z, middle.z, end.z].map(Math.round),
  );
} finally {
  await Promise.all([hostBrowser.close(), guestBrowser.close()]);
}
