// Guest ignites a specific tree. Both clients must lose and regain the same physical obstacle, even after a full resend.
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
  await page.click('[data-class=warrior]');
  await startCampaign(page);
  await page.waitForFunction(() => document.querySelector('#overlay').style.display === 'none');
  await page.evaluate(async () => {
    window.sites = await import('/src/world/breakables.js');
    window.session = (await import('/src/core/session.js')).NET;
    window.D = __riftboundDebug;
  });
  return page;
}
const [hostBrowser, guestBrowser] = await Promise.all([open(), open()]);
try {
  const host = await join(hostBrowser, 'new');
  const guest = await join(guestBrowser, await host.$eval('#roomInfo .code', (el) => el.textContent));
  await host.waitForFunction(() => __riftboundDebug.peek().slots.some((s) => s.remote && s.avatar.originLocked));
  const both = (fn, arg) => Promise.all([host, guest].map((page) => page.waitForFunction(fn, {}, arg)));
  // Choose a tree with a clear lane on both sides and a second, closer object. Picking the nearest instead of aiming would fail.
  const target = await host.evaluate(async () => {
    const { canReach, heightOf, spaceDistance } = await import('/src/combat/altitude.js');
    const { setSupport } = await import('/src/world/elevation.js');
    const P = D.peek(),
      remote = P.slots.find((s) => s.remote).avatar;
    for (const site of sites.scenery) {
      const { tree, x, y, id, r } = site;
      if (!tree || x < 2600 || x > 13700 || y < 3000 || y > 11000 || r > 29 || !D.collides(x, y, 13)) continue;
      const from = { x: x - 124, y };
      if (!canReach(from, site) || !canReach(site, { x: x + 112, y })) continue;
      let clear = true,
        decoy;
      for (let dx = 48; dx <= 148; dx += 10) if (D.collides(x - dx, y, 16) || D.collides(x + dx, y, 16)) clear = false;
      if (!clear || D.collides(x, y + 48, 16) || D.collides(x, y - 48, 16)) continue;
      sites.around(from.x, y, 115, (o) => {
        if (o.kind !== 'urn' && spaceDistance(from, o) < 115 && canReach(from, o)) decoy = o.id;
      });
      if (decoy == null || sites.pickedSite({ x, y, known: true }) !== site) continue;
      if (P.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - x, e.y - y) < 480)) continue;
      setSupport(Object.assign(P.player, { x: x + 127, y }));
      setSupport(Object.assign(remote, from));
      remote.tp = (remote.tp || 0) + 1;
      return { x, y, z: heightOf(site), id, decoy, tp: remote.tp };
    }
    throw new Error('No clear route through a pair of trees');
  });
  await guest.waitForFunction(
    ({ tp, x }) => D.peek().player.tp === tp && Math.abs(D.peek().player.x - (x - 124)) < 1,
    {},
    target,
  );
  await both(({ id, x, y }) => {
    const site = sites.scenery[id];
    return site?.tree && site.x === x && site.y === y && site.hp === site.max && D.collides(x, y, 13);
  }, target);
  // The guest has only just begun and its zoom still glides in, the slower the busier the machine. A pointer placed once
  // pointed beside the tree by the time the view stood still, and the host waited for it in vain. So the zoom is set at
  // once, and the pointer is placed again until the host sees it on the tree (the camera follows a tick later).
  await guest.evaluate(() => D.zoomNow());
  const aimed = ({ id }) => {
    const aim = D.peek().slots.find((s) => s.remote).live.aimWorld;
    return aim && sites.pickedSite({ ...aim, known: true })?.id === id;
  };
  for (let tries = 0; ; tries++) {
    const p = await guest.evaluate(({ x, y, z }) => {
      const C = D.elevationProbe;
      return C.worldToScreen(x, y, z, C.cam, C.zoom);
    }, target);
    await guest.mouse.move(p.x, p.y);
    if (await host.waitForFunction(aimed, { timeout: 2000 }, target).catch(() => false)) break;
    assert.ok(tries < 15, 'The host never saw the guest point at the tree');
  }
  await guest.keyboard.press('i');
  await both(
    ({ id, x, y, decoy }) =>
      sites.scenery[id].burn > 0 && !sites.scenery[id].down && !sites.scenery[decoy].burn && D.collides(x, y, 13),
    target,
  );
  const fallen = ({ id, x, y, decoy }) => {
    const o = sites.scenery[id];
    return o.down > o.burn && !o.hp && !D.collides(x, y, 13) && !sites.scenery[decoy].burn;
  };
  await both(fallen, target);

  // Erase the guest's scenery only. The host has no new changes to send, so recovery needs a full snapshot.
  await host.waitForFunction(() => performance.now() - D.peek().slots.find((s) => s.remote).resyncAt > 900);
  assert.equal(
    await guest.evaluate(({ x, y }) => {
      sites.restoreScenery([]);
      const solid = D.collides(x, y, 13);
      session.conn.send({ k: 'resync' }, 'host');
      return solid;
    }, target),
    true,
  );
  await guest.waitForFunction(fallen, {}, target);
  const snapshots = await Promise.all(
    [host, guest].map((page) => page.evaluate((id) => sites.sceneryData().find((row) => row[0] === id), target.id)),
  );
  assert.deepEqual(snapshots[1], snapshots[0]);

  // Step into the old trunk. Expire its timer while occupied, then again once the guest has crossed.
  await guest.evaluate(({ x, y }) => D.moveTo(x, y), target);
  await both(({ x, y }) => {
    const a = D.peek().slots.find((s) => s.id !== 1)?.avatar;
    return a && Math.hypot(a.x - x, a.y - y) < 10;
  }, target);
  await host.evaluate((id) => {
    sites.scenery[id].until = 0.0001;
  }, target.id);
  await both(
    ({ id, x, y, prior }) => {
      const o = sites.scenery[id];
      return o.down && o.until > o.down && o.until * 1000 < prior && !D.collides(x, y, 13);
    },
    { ...target, prior: snapshots[0][5] },
  );
  await guest.evaluate(({ x, y }) => D.moveTo(x + 102, y), target);
  await both(({ x }) => D.peek().slots.find((s) => s.id !== 1)?.avatar.x > x + 86, target);
  await host.evaluate((id) => {
    sites.scenery[id].until = 0.0001;
  }, target.id);
  await both(
    ({ id, x, y }) => !sites.scenery[id].down && sites.scenery[id].hp === sites.scenery[id].max && D.collides(x, y, 13),
    target,
  );
  assert.deepEqual(errors, []);
  console.log('Kindling co-op passed: guest targeting, ignition, fall, full resend, crossing and regrowth.', target.id);
} finally {
  await Promise.all([hostBrowser.close(), guestBrowser.close()]);
}
