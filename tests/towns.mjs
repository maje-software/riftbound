// Build on a real seed. Exercise both blueprints, an altered floor plan, shop quotes, travel and durable item transfers.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture } from './browser.mjs';

const errors = [];
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await openGame(browser, { classId: 'warrior', errors });
  await page.evaluate(async () => {
    for (const [id, file] of Object.entries({
      S: 'core/state',
      A: 'core/actions',
      W: 'world/earthworks',
      T: 'world/towns',
      B: 'player/build',
      C: 'world/coffers',
      Q: 'player/settle',
      H: 'save/archive',
      P: 'save/campaign',
      V: 'render/canvas',
      U: 'ui/frontierPanel',
      L: 'world/map',
      G: 'items/gear',
      CC: 'world/collision',
      Y: 'world/day',
      F: 'world/waypoints',
      R: 'world/plans',
      Z: 'world/elevation',
    }))
      window[id] = await import('/src/' + file + '.js');
    const { guideAction } = await import('/src/player/firstFlight.js');
    guideAction({ op: 'hide' });
    window.D = __riftboundDebug;
    window.check = (ok, note) => {
      if (!ok) throw Error(note);
    };
    window.step = (n = 10) => D.step(1 / 60, n);
    window.move = (cell) => {
      D.teleport(W.midX(cell), W.midY(cell));
      step(3);
      for (const e of L.enemies) if (Math.hypot(e.x - S.player.x, e.y - S.player.y) < 410) e.hp = 0;
    };
    window.build = (op, k, trade) => {
      const order = { type: 'build', op, k, trade, was: W.stamp(k) };
      const result = B.preview(order);
      check(!result.error, op + ' at ' + k + ' · ' + result.error);
      A.queueAction(order);
      step();
    };
    window.k = W.keyAt(5850, 7350);
    window.r = W.ROW;
    window.box = () => C.chestAt(k + 2);
    window.first = k - 3 - 2 * r;
    window.bed = first - r + 1;
    window.home = () => T.houseAt(bed);
    window.town = () => T.townAt(k);
    for (const e of L.enemies) if (Math.hypot(e.x - 5850, e.y - 7350) < 1800) e.hp = 0;
    S.lootState.coins = 120;
    W.deposit({ wood: 380, stone: 230, iron: 9 });
    step(24);
    move(k + r);
    build('bell', k);
    build('coffer', k + 2);
    check(town().rank === 0, 'empty bell');
    move(first + 2 * r);
    check(!!B.preview({ op: 'cottage', k: first, was: 4, trade: 4 }).error, 'invalid invitation');
    D.render();
  });
  await page.keyboard.press('7');
  await page.click('[data-book="4"]');
  await page.click('[data-invite="0"]');
  assert.equal(await page.$eval('[data-invite="0"]', (b) => b.getAttribute('aria-pressed')), 'true');
  const xy = await page.evaluate(() => [
    (W.midX(first) - V.cam.x) * V.zoom,
    (W.midY(first) - Z.naturalZ(W.midX(first), W.midY(first)) - V.cam.y) * V.zoom,
  ]);
  await page.mouse.click(...xy);
  await page.evaluate(() => check(!B.preview({ op: 'cottage', k: first, was: 4 }).error, 'unobstructed site'));
  await page.evaluate(() => step());
  await page.keyboard.press('7');
  await page.evaluate(() => {
    check(home()?.trade.job === 'Forester' && town().rank === 1, 'placed a working cottage using the palette');
    check(W.stores.wood === 313 && W.stores.stone === 223, 'paid for each piece once');
    check(!!B.preview({ op: 'cottage', k: first, was: W.stamp(first) }).error, 'no overlapping homes');
    const original = home().name;
    build('remove', bed);
    check(home().problem?.includes('shingles') && !town().rank, 'roof required');
    build('slate', bed);
    check(home().name === original && town().rank === 1, 'repair restores same household');
    const door = first + r;
    W.change(door, { prop: 'open' });
    check(!home().problem, 'opening a door keeps the room valid');
    W.change(first - r, { prop: '' });
    check(home().problem?.includes('lantern'), 'indoor light required');
    W.change(first - r, { prop: 'fire' });
    W.change(first, { prop: 'bed' });
    check(T.houseAt(first).problem && home().problem, 'two beds in one room');
    W.change(first, { prop: '' });
    // Extend the west wall by one floored square. A rectangular bounding-box test would reject this room.
    W.change(first - 1, { prop: '', base: 'pave' });
    check(!!home().problem, 'open wall');
    for (const n of [first - 2, first - 1 + r, first - 1 - r]) W.change(n, { prop: 'stonewall' });
    check(home().interior.length === 5 && !home().problem, 'irregular room');
    W.change(door, { prop: 'gate' });
    for (const hour of [5, 6.025, 12, 19.45, 22]) {
      Y.setHour(hour);
      for (const time of [0, 1.7, 6, 11, 23.8]) {
        const p = T.residentPose(home(), time, () => false);
        check(Number.isFinite(p.x + p.y + p.face), 'finite path at ' + hour);
        if (Y.isNight()) check(p.x === home().bed.x && p.y === home().bed.y, 'returns at night');
      }
      D.render();
    }
    Y.setHour(9);
    for (const [plot, op, rank] of [
      [k + 3 - 2 * r, 'lodge', 2],
      [k - 4 + 3 * r, 'lodge', 3],
      [k + 3 + 3 * r, 'cottage', 4],
    ]) {
      move(plot + 2 * r);
      build(op, plot);
      check(town().rank === rank, 'town rank ' + rank);
    }
    move(k + r);
    check(town().jobs.size === 4 && F.atForge(), 'all trades and forge');
    const before = { ...W.stores };
    W.workday.elapsed = 89.99;
    step(1);
    for (const [m, n] of Object.entries({ wood: 10, stone: 6, iron: 6, crystal: 2 }))
      check(W.stores[m] - before[m] === n, 'delivery ' + m);
    V.setZoom(0.73);
    step(50);
    D.render();
  });
  await takePicture(page, 'towns-houses');
  const key = async (key) => {
    await page.keyboard.press(key);
    await page.evaluate(() => step());
  };
  await key('e');
  assert.match(await page.$eval('.townHall', (el) => el.textContent), /Freehold/);
  await page.click('.tenant button');
  await page.evaluate(() => {
    step();
    check(S.lootState.coins === 116, 'half-price market');
    A.queueAction({ type: 'town', op: 'buy', prop: 'bell', k, bed, trade: 0, price: 0 });
    step();
    check(S.lootState.coins === 116, 'cannot send a counterfeit price');
    // A second bell splits the district. Each worker is counted once, and both routes must still be staffed.
    W.change(k + 3, { prop: 'bell' });
    check(town().tenants.length + T.townAt(k + 3).tenants.length === 4 && town().rank < 3, 'closest bell');
    W.change(k + 3, { prop: '' });
    window.dest = k + 12;
    while (dest < k + 32 && CC.collides(W.midX(dest), W.midY(dest), 16)) dest++;
    check(dest < k + 32, 'clear spot for second town');
    W.change(dest, { prop: 'bell' });
    for (const plot of [dest + 3 - 2 * r, dest + 9 - 2 * r, dest + 3 + 4 * r])
      for (const { offset, parts } of R.blueprints.cottage) W.change(plot + offset, parts);
    check(town().rank === 4 && T.townAt(dest).rank === 3, 'destination available');
    U.renderFrontPanel();
  });
  await page.click('.routes button');
  await page.evaluate(() => {
    step();
    check(W.keyAt(S.player.x, S.player.y) === dest && !U.frontTab, 'bell travel');
    move(k + 2 + r);
    const { length } = S.bag;
    G.grantPattern(G.equipmentBases[0], 'Rare');
    check(S.bag.length === length + 1, 'equipment fixture');
  });
  await key('e');
  await page.click('.stash [data-bin=bag]:last-of-type');
  await page.evaluate(async () => {
    step();
    check(box().items[0]?.equipSlot, 'stored gear');
    const { giveTonic } = await import('/src/items/tonics.js');
    giveTonic('swift');
    giveTonic('swift');
    U.renderFrontPanel();
  });
  await page.keyboard.down('Shift');
  await page.click('[data-bin=bag][aria-label*="Quicksilver"]');
  await page.keyboard.up('Shift');
  await page.evaluate(() => {
    step();
    check(box().items[1]?.qty === 1 && S.bag.find((it) => it.tonic === 'swift')?.qty === 1, 'split stack');
    const d = H.readSlot();
    check(d.works.chests[0][1].length === 2 && d.works.workday > 0, 'saved inventory and clock');
    const broken = structuredClone(d);
    broken.works.chests[0][0] = k;
    check(!H.decodeCampaign(JSON.stringify(broken)), 'reject chest contents on a bell');
    broken.works.chests[0][0] = k + 2;
    broken.works.chests[0][1][1].qty = -1;
    check(!H.decodeCampaign(JSON.stringify(broken)), 'reject corrupt quantities');
    Q.townAction({ op: 'takeAll', version: box().version, k: k + 2, prop: 'coffer' }, () => false);
    check(box().items.length === 2 && S.bag.find((it) => it.tonic === 'swift').qty === 1, 'failed save rolls back both sides');
  });
  await key('Escape');
  await page.evaluate(() => {
    check(B.preview({ op: 'remove', k: k + 2, was: W.stamp(k + 2) }).error?.includes('Empty'), 'no salvaging a full chest');
    W.restoreWorks();
    check(!box() && !town(), 'fresh world');
    check(P.restoreSavedCampaign(true) && box().items.length === 2 && town().rank === 4, 'campaign reload');
    move(k + 2 + r);
  });
  await key('e');
  await page.click('.bins .ledger:last-child .line button');
  await page.evaluate(() => {
    step();
    check(!box().items.length && S.bag.find((it) => it.tonic === 'swift')?.qty === 2, 'take all merged stacks');
  });
  await key('Escape');
  await page.evaluate(() => {
    build('remove', k + 2);
    check(!box() && !W.tile(k + 2), 'empty chest dismantled');
  });
  assert.deepEqual(errors, []);
  console.log('Housing, residents, market, routes, extraction, rollback and campaign restoration passed.');
} finally {
  await browser.close();
}
