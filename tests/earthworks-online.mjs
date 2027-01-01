// Independent browser clients and a real local relay. A guest builds, the host alters it, a returning guest resyncs.
import assert from 'node:assert/strict';
import { openPair, takePicture } from './browser.mjs';

async function setup(page) {
  await page.evaluate(async () => {
    for (const [n, file] of Object.entries({
      S: 'core/state',
      A: 'core/actions',
      W: 'world/earthworks',
      C: 'world/collision',
      B: 'player/build',
      V: 'render/canvas',
      Z: 'world/elevation',
      F: 'world/breakables',
      N: 'core/session',
      T: 'world/waypoints',
      TP: 'player/teleport',
      U: 'world/vortex',
    }))
      window[n] = await import('/src/' + file + '.js');
    window.k = W.keyAt(5850, 7350);
    window.order = (op, k) => A.queueAction({ type: 'build', op, k, was: W.stamp(k), rank: W.stores.rank });
    window.dump = () => W.saveWorks();
    window.center = (k) => [(W.midX(k) - V.cam.x) * V.zoom, (W.midY(k) - Z.naturalZ(W.midX(k), W.midY(k)) - V.cam.y) * V.zoom];
  });
}
const pair = await openPair({ classes: ['warrior', 'ranger'], setup, driven: 24, width: 1366, height: 768 });
const { host, guest, errors } = pair;
// Recovery is measured on the host simulation clock, including on a slow CI machine.
async function recover(duration) {
  const until = await host.evaluate((dt) => S.state.time + dt, duration);
  await host.waitForFunction((t) => S.state.time >= t, { timeout: 5000 }, until);
}
try {
  await host.waitForFunction(() => S.slots.length === 2 && S.slots[1].avatar.originLocked);
  await host.evaluate(async () => {
    const { teleportTo } = await import('/src/player/teleport.js');
    const { enemies } = await import('/src/world/map.js');
    for (const e of enemies) if (Math.hypot(e.x - 5850, e.y - 7350) < 900) e.hp = 0;
    for (const [i, s] of S.slots.entries()) S.asPlayer(s, () => teleportTo(5850 - i * 100, 7350));
    W.deposit({ wood: 12 });
  });
  await guest.waitForFunction(() => S.player.x === 5750 && W.stores.wood === 12);
  await guest.keyboard.press('7');
  await guest.click('[data-plan=pick]');
  await guest.evaluate(() => __riftboundDebug.render());
  const point = await guest.evaluate(() => center(k + 1));
  await guest.mouse.click(...point);
  await host.waitForFunction(() => W.tile(k + 1)?.level === -1, { timeout: 5000 });
  await guest.waitForFunction(() => W.tile(k + 1)?.level === -1 && W.stores.soil === 2, { timeout: 5000 });
  await recover(0.37);
  await guest.click('[data-book="1"]');
  await guest.click('[data-plan=wall]');
  const at = await guest.evaluate(() => center(k - W.ROW));
  await guest.mouse.click(...at);
  await host.waitForFunction(() => W.tile(k - W.ROW)?.prop === 'wall', { timeout: 5000 });
  await guest.waitForFunction(() => W.stores.wood === 10, { timeout: 5000 });
  for (const page of [host, guest]) {
    assert.equal(await page.evaluate(() => C.collides(5850, 7290, 14)), true);
  }
  assert.deepEqual(await guest.evaluate(() => dump()), await host.evaluate(() => dump()));
  await host.evaluate(() => order('remove', k - W.ROW));
  await guest.waitForFunction(() => !W.tile(k - W.ROW) && W.stores.wood === 12, { timeout: 5000 });
  await recover(0.13);
  // Both issue a command against the same empty square. Only one can consume materials.
  const race = (p) => p.evaluate(() => A.queueAction({ type: 'build', op: 'gate', k: k - W.ROW, was: 4 }));
  await Promise.all([race(host), race(guest)]);
  await guest.waitForFunction(() => W.tile(k - W.ROW)?.prop === 'gate', { timeout: 5000 });
  assert.equal(await host.evaluate(() => W.stores.wood), 9);
  await host.evaluate(() => A.queueAction({ type: 'interact' }));
  await guest.waitForFunction(() => !C.collides(5850, 7290, 14) && W.tile(k - W.ROW)?.prop === 'open', { timeout: 5000 });
  await guest.evaluate(() => {
    __riftboundDebug.render();
  });
  await takePicture(guest, 'co-op');
  // Both players see the same paired shaft, even with one on each side of the layer boundary.
  await host.evaluate(async () => {
    const { teleportTo } = await import('/src/player/teleport.js');
    S.asPlayer(S.slots[1], () => teleportTo(W.midX(k + 1), W.midY(k + 1)));
    W.deposit({ iron: 2 });
  });
  await guest.waitForFunction(() => S.player.x === 5910 && W.stores.iron >= 2);
  for (const depth of [2, 3, 4]) {
    await guest.evaluate(() => order('pick', k + 1));
    await guest.waitForFunction((d) => W.tile(k + 1)?.level === -d, { timeout: 5000 }, depth);
    assert.equal(await guest.evaluate(() => S.player.z === Z.terrainZ(S.player.x, S.player.y)), true);
    await recover(0.37);
  }
  await guest.evaluate(() => order('ladder', k + 1));
  await guest.waitForFunction(() => W.tile(k + 1 + W.BELOW)?.prop === 'ladder', { timeout: 5000 });
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => S.player.y > 120000, { timeout: 5000 });
  await host.waitForFunction(() => S.slots[1].avatar.y > 120000, { timeout: 5000 });
  assert.equal(await host.evaluate(() => S.player.y), 7350);
  assert.match(await host.evaluate(() => B.preview({ op: 'remove', k: k + 1, was: W.stamp(k + 1) }).error), /surface/);
  await guest.keyboard.press('e');
  await guest.waitForFunction(() => S.player.y === 7350, { timeout: 5000 });
  // Both try to make the final chop. Only the first one to fell a living tree should earn timber.
  const tree = await host.evaluate(async () => {
    const { teleportTo } = await import('/src/player/teleport.js');
    const t = F.scenery.find(
      (o) =>
        o.tree &&
        !o.retired &&
        o.hp === 4 &&
        !o.burn &&
        Math.hypot(o.x - 5850, o.y - 7350) < 850 &&
        !C.collides(o.x - 75, o.y, 14) &&
        !C.collides(o.x + 75, o.y, 14),
    );
    for (const [i, s] of S.slots.entries()) S.asPlayer(s, () => teleportTo(t.x + (i ? 75 : -75), t.y));
    return { id: t.id, x: t.x, wood: W.stores.wood };
  });
  await guest.waitForFunction((t) => Math.abs(S.player.x - t.x - 75) < 1, { timeout: 5000 }, tree);
  const chop = (p) => p.evaluate((site) => A.queueAction({ type: 'build', op: 'axe', site }), tree.id);
  await recover(0.15);
  await chop(guest);
  await guest.waitForFunction((t) => F.scenery[t.id].hp === 2, { timeout: 5000 }, tree);
  await recover(0.37);
  await Promise.all([chop(host), chop(guest)]);
  await guest.waitForFunction((t) => !F.scenery[t.id].hp && W.stores.wood === t.wood + 7, { timeout: 5000 }, tree);
  await recover(0.37);
  assert.equal(await host.evaluate(() => W.stores.wood), tree.wood + 7);
  const credits = await host.evaluate(() => S.slots.map((s) => s.progress.woodcutting || 0));
  assert.equal(credits[0] + credits[1], 1, 'only the hero who finishes the harvest earns skill');
  await guest.waitForFunction((n) => (S.localSlot.progress.woodcutting || 0) === n, { timeout: 5000 }, credits[1]);
  await host.evaluate(async () => {
    const { teleportTo } = await import('/src/player/teleport.js');
    teleportTo(5850, 7350);
  });
  await guest.close();
  await host.waitForFunction(() => S.slots.length === 1);
  assert.ok(await host.evaluate(() => W.stores.stone > 0));
  await host.evaluate(() => order('torch', k + W.ROW));
  await host.waitForFunction(() => W.tile(k + W.ROW)?.prop === 'torch', { timeout: 5000 });
  // A new guest starts on the seed's original survey. A legacy chest has made
  // the host choose a different breach site, which must arrive with the world.
  const site = await host.evaluate(async () => {
    const { setupVortex } = await import('/src/world/vortexSurvey.js');
    const { x, y } = U.vortex;
    W.change(W.keyAt(x, y), { prop: 'coffer' });
    setupVortex();
    if (!U.vortex.ready || (x === U.vortex.x && y === U.vortex.y)) throw Error('No alternate site');
    return [U.vortex.x, U.vortex.y];
  });
  const returned = await pair.enter(pair.code);
  await returned.waitForFunction(() => W.tile(k + W.ROW)?.prop === 'torch' && W.tile(k - W.ROW)?.prop === 'open', {
    timeout: 7000,
  });
  assert.equal(await returned.evaluate((id) => F.scenery[id].hp, tree.id), 0);
  assert.deepEqual(await returned.evaluate(() => [U.vortex.x, U.vortex.y]), site);
  assert.deepEqual(await returned.evaluate(() => dump()), await host.evaluate(() => dump()));
  // The grid may arrive before this rejoining player finishes choosing their character.
  await host.waitForFunction(() => S.slots[1]?.avatar.originLocked, { timeout: 5000 });
  await returned.waitForFunction(() => S.player.originLocked, { timeout: 5000 });
  await host.evaluate(() => {
    W.deposit({ wood: 15, stone: 10, iron: 1 });
    S.asPlayer(S.slots[1], () => TP.teleportTo(5850, 7470));
  });
  for (const [op, offset] of [
    ['flag', 0],
    ['bench', -1],
    ['fire', 1],
  ]) {
    await recover(0.16);
    await host.evaluate((op, offset) => order(op, k + W.ROW * 2 + offset), op, offset);
    await returned.waitForFunction((op, offset) => W.tile(k + W.ROW * 2 + offset)?.prop === op, { timeout: 5000 }, op, offset);
  }
  await returned.waitForFunction(() => B.fitting()?.prop === 'flag', { timeout: 5000 });
  await host.waitForFunction(() => S.asPlayer(S.slots[1], () => B.canWork() && B.fitting()?.prop === 'flag'), { timeout: 5000 });
  // The host keeps simulating while the guest reloads. Verify the combat lock, then restore the clear campsite.
  const protectedCamp = await host.evaluate(async () => {
    const { enemies } = await import('/src/world/map.js');
    const nearby = enemies.filter((e) => Math.hypot(e.x - 5850, e.y - 7470) < 900);
    const foe = nearby.find((e) => !e.friend && e.ai && Math.hypot(e.x - 5850, e.y - 7470) < 350);
    return S.asPlayer(S.slots[1], () => {
      const flag = B.fitting();
      foe.hp = 1;
      foe.ai.state = 'combat';
      B.useFitting(flag);
      const blocked = !T.homePoint() && B.fittingHint(flag).includes('LEAVE COMBAT');
      for (const e of nearby) e.hp = 0;
      return blocked && B.fittingHint(flag).includes('MAKE THIS YOUR HOME');
    });
  });
  assert.equal(protectedCamp, true);
  await returned.keyboard.press('e');
  await host.waitForFunction(() => S.slots[1].progress.hearth?.k === k + W.ROW * 2, { timeout: 5000 });
  await returned.waitForFunction(() => T.homePoint()?.k === k + W.ROW * 2, { timeout: 5000 });
  assert.equal(await host.evaluate(() => T.homePoint()), undefined);
  await host.evaluate(() => S.asPlayer(S.slots[1], () => TP.teleportTo(5730, 7350)));
  await returned.waitForFunction(() => S.player.x === 5730, { timeout: 5000 });
  await returned.evaluate(() => A.queueAction({ type: 'frontAction', op: 'travel', id: 'homestead' }));
  await host.waitForFunction(() => S.slots[1].avatar.y === 7470, { timeout: 5000 });
  await returned.waitForFunction(() => S.player.y === 7470, { timeout: 5000 });
  await host.evaluate(() => order('remove', k + W.ROW * 2 + 1));
  await returned.waitForFunction(() => !T.homePoint(), { timeout: 5000 });
  assert.deepEqual(errors, []);
  console.log('Network gathering, mining, building, collision, refund, concurrent spend, use, deletion and rejoin passed.');
} finally {
  await pair.close();
}
