// Drive the real palette, host actions, walking surfaces and campaign reload. No real save profile is opened.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture } from './browser.mjs';
const errors = [];
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const page = await openGame(browser, { classId: 'warrior', errors });
  await page.evaluate(async () => {
    for (const [n, f] of Object.entries({
      S: 'core/state',
      B: 'player/build',
      W: 'world/earthworks',
      C: 'world/collision',
      F: 'world/breakables',
      Z: 'world/elevation',
      V: 'render/canvas',
      L: 'world/map',
      U: 'world/caves',
      A: 'core/actions',
      P: 'save/campaign',
      H: 'save/archive',
      R: 'world/rivers',
      M: 'world/soundings',
      T: 'world/waypoints',
    }))
      window[n] = await import('/src/' + f + '.js');
    window.D = __riftboundDebug;
    window.step = (n = 26) => D.step(1 / 60, n);
    window.check = (value, msg) => {
      if (!value) throw Error(msg);
    };
    window.go = (op, key) => {
      const a = typeof op === 'string' ? { op, k: key, was: W.stamp(key), rank: W.stores.rank } : op;
      const result = B.preview(a);
      check(!result.error, JSON.stringify(a) + ' ' + result.error);
      A.queueAction({ type: 'build', ...a });
      step();
    };
    window.moveToCell = (k) => D.teleport(W.midX(k), W.midY(k));
    step();
    for (let j = 0; j < 28 && !window.centerCell; j++)
      for (let i = 0; i < 24; i++) {
        const k = W.keyAt(5850, 7350) + j * W.ROW + i;
        const x = W.midX(k + 1),
          y = W.midY(k + 1);
        if (U.inCave(x, y + 120000, 0, true) || U.inCave(x + 60, y + 120000, 0, true)) continue;
        moveToCell(k);
        if (
          [k, k + 1, k + 2, k - 1, k + W.ROW + 1].some(
            (n) => B.preview({ op: 'pick', k: n, was: 4 }).error || C.onRock(W.midX(n), W.midY(n), 40),
          )
        )
          continue;
        window.centerCell = k;
        break;
      }
    check(window.centerCell, 'clearing above solid rock');
    moveToCell(centerCell);
    step();
    D.render();
  });
  await page.keyboard.press('7');
  await page.waitForSelector('#construction', { visible: true });
  await page.click('#campPlan [data-piece=bench]');
  await page.waitForSelector('[data-plan=bench][aria-pressed=true]');
  await page.click('#campPlan .supply');
  await page.waitForSelector('[data-plan=axe][aria-pressed=true]');
  await page.click('[data-plan=pick]');
  const at = await page.evaluate(() => {
    const x = W.midX(centerCell + 1),
      y = W.midY(centerCell + 1);
    return [(x - V.cam.x) * V.zoom, (y - Z.naturalZ(x, y) - V.cam.y) * V.zoom];
  });
  await page.mouse.click(...at);
  await page.evaluate(() => {
    step();
    check(W.tile(centerCell + 1)?.level === -1 && W.stores.soil === 2, 'primary click should lower one layer');
    D.render();
  });
  await takePicture(page, 'mining');
  await page.mouse.click(...at, { button: 'right' });
  assert.equal(await page.$eval('#construction', (e) => e.hidden), true);
  const saved = await page.evaluate(async () => {
    const { player: p } = S,
      k = centerCell,
      r = W.ROW;
    const tree = F.scenery.find((o) => o.tree && !o.retired && o.hp && Math.hypot(o.x - p.x, o.y - p.y) < 1200);
    D.teleport(tree.x + 70, tree.y);
    const axe = { op: 'axe', site: tree.id };
    for (let i = 0; i < 3 && tree.hp; i++) go(axe);
    check(W.stores.wood === tree.max + 3, 'one timber reward');
    check(B.preview(axe).error, 'stale harvest');
    check(S.localSlot.progress.woodcutting === 1, 'count the tree, not the swings');
    const nextTree = F.scenery.find((o) => o.tree && !o.retired && o.hp && Math.hypot(o.x - p.x, o.y - p.y) < 1900);
    D.teleport(nextTree.x + 70, nextTree.y);
    for (let i = 0; i < 3 && nextTree.hp; i++) go({ op: 'axe', site: nextTree.id });
    const rocks = L.obstacles.filter((o) => Math.hypot(o.x - p.x, o.y - p.y) < 3200).slice(0, 12);
    const beforeStone = W.stores.stone;
    for (const rock of rocks) {
      D.teleport(rock.x + 70, rock.y);
      const a = B.orderAt('pick', rock.x, rock.y);
      check(a.rock === rock.rockId, 'boulder target');
      go(a);
      check(!C.onRock(rock.x, rock.y, 1) && B.preview(a).error, 'a boulder can be mined once');
    }
    check(S.localSlot.progress.miningSkill === rocks.length, 'one mining credit per boulder');
    check(W.stores.stone - beforeStone === 4 * rocks.length + Math.max(0, rocks.length - 6), 'apprentice yield');
    check(W.stores.iron >= 12, 'ore yield');
    moveToCell(k);
    const old = W.stamp(k + 1);
    go('pick', k + 1);
    check(B.preview({ op: 'pick', k: k + 1, was: old }).error, 'reject stale excavation');
    const stone = W.stores.stone;
    go('fill', k + 1);
    go('pick', k + 1);
    check(W.stores.stone === stone, 'backfill cannot duplicate ore');
    go('pick', k + 1);
    go('pick', k + 1);
    const x = W.midX(k + 1),
      y = W.midY(k + 1);
    check(Z.terrainZ(x, y) === Z.naturalZ(x, y) - 40, 'support follows excavation');
    check(B.preview({ op: 'pick', k: k + 1, was: W.stamp(k + 1) }).error, 'bedrock');
    const walker = { x, y, r: 12, z: Z.terrainZ(x, y) };
    check(C.tryMove(walker, x - 60, y) === 'step', 'bank stops walking uphill');
    go('stair', k + 1);
    check(!C.tryMove(walker, x - 60, y), 'stairs can cross the bank');
    go('remove', k + 1);
    go('ladder', k + 1);
    const bottom = k + 1 + W.BELOW;
    check(W.tile(bottom)?.prop === 'ladder', 'paired ladder');
    const full = P.campaignData();
    check(H.decodeCampaign(JSON.stringify(full)), 'a paired shaft is valid');
    const half = { cells: [k + 1, W.stamp(k + 1)], stock: full.works.stock };
    check(!H.decodeCampaign(JSON.stringify({ ...full, works: half })), 'reject a ladder without its landing');
    check(!W.validWorks({ ...half, cells: [k, 4, k, 4] }), 'reject duplicate records');
    const mobs = L.enemies.filter((e) => Math.hypot(e.x - p.x, e.y - p.y) < 800);
    for (const e of mobs) e.hp = 0;
    A.queueAction({ type: 'interact' });
    step();
    check(W.keyAt(p.x, p.y) === bottom, 'descend by interacting');
    let dst;
    for (const dir of W.sides) if (!U.inCave(W.midX(bottom + dir), W.midY(bottom + dir))) dst = bottom + dir;
    check(dst, 'mineshaft sunk into unopened rock');
    go('pick', dst);
    check(!C.tryMove(p, W.midX(dst), W.midY(dst)), 'new tunnel is traversable');
    D.render();
    window.returnFromMine = () => {
      A.queueAction({ type: 'interact' });
      step();
      check(W.keyAt(p.x, p.y) === k + 1, 'ladder returns to surface');
      moveToCell(k);
      go('remove', k + 1);
      check(!W.tile(bottom).prop && W.tile(bottom).tunnel, 'recover ladder, preserve tunnel');
      for (let i = 0; i < 4; i++) go('rake', k + 1);
      check(Z.terrainZ(x, y) === Z.naturalZ(x, y), 'original grade restored');
      go('deck', k + 1);
      go('gate', k + 1);
      go('roof', k + 1);
      check(C.collides(x, y, 14), 'closed door blocks feet');
      A.queueAction({ type: 'interact' });
      step();
      check(!C.collides(x, y, 14), 'door opens');
      moveToCell(k + 1);
      A.queueAction({ type: 'interact' });
      step();
      check(!C.collides(x, y, 14), 'cannot close on a player');
      moveToCell(k);
      go('remove', k + 1);
      check(!W.tile(k + 1).roof && W.tile(k + 1).prop === 'open', 'salvage roof before door');
      go('remove', k + 1);
      go('remove', k + 1);
      go('bench', k - 1);
      go('upgrade', k - 1);
      check(W.stores.rank === 1, 'upgrade at a bench');
      W.deposit({ crystal: 4 });
      go('upgrade', k - 1);
      go('anvil', k + 2);
      check(T.atForge(), 'player forge offers equipment work');
      go('wall', k + r + 1);
      check(C.collides(x, y + 60, 12), 'wall blocks walking');
      check(B.preview({ op: 'wall', k, was: 4 }).error, 'do not place inside a player');
      check(B.preview({ op: 'wall', k: k + 999, was: 4 }).error, 'reject distant orders');
    };
    return tree.id;
  });
  await takePicture(page, 'tunnel');
  const result = await page.evaluate(() => {
    returnFromMine();
    const river = R.rivers[0];
    let bank;
    for (const sample of river.points) {
      if (sample.y < 4200 || sample.y > 16500 || R.onBridge(sample.x, sample.y)) continue;
      const mid = W.keyAt(sample.x, sample.y);
      let west = mid,
        east = mid;
      const wet = (k) => R.inWater(W.midX(k), W.midY(k), 18);
      if (!wet(mid)) continue;
      while (wet(west)) west--;
      while (wet(east)) east++;
      if (east - west > 8 || C.collides(W.midX(west), W.midY(west), 20) || C.collides(W.midX(east), W.midY(east), 20)) continue;
      if (!M.wet(W.midX(mid), W.midY(mid))) continue;
      bank = { west, east, mid };
      break;
    }
    check(bank, 'find a crossing without a bridge');
    const { west, east, mid } = bank;
    moveToCell(west);
    check(C.collides(W.midX(mid), W.midY(mid), 12), 'river blocks walking');
    W.deposit({ wood: 20 });
    for (let k = west; k <= east; k++) {
      go('deck', k);
      const problem = C.tryMove(S.player, W.midX(k), W.midY(k));
      check(!problem, 'a plank must carry the player across the river ' + problem);
      check(!M.wet(W.midX(k), W.midY(k)), 'bridge landing is dry');
    }
    go('remove', east - 1);
    check(C.collides(W.midX(east - 1), W.midY(east - 1), 15), 'lifting a plank restores water');
    go('deck', east - 1);
    D.render();

    const k = centerCell;
    const full = P.campaignData();
    check(H.decodeCampaign(JSON.stringify(full)), 'fresh works decode');
    const old = { ...full };
    delete old.works;
    check(H.decodeCampaign(JSON.stringify(old)), 'pre-building save still loads');
    check(!H.decodeCampaign(JSON.stringify({ ...full, works: { ...full.works, cells: [123] } })), 'reject partial work records');
    const { woodcutting, miningSkill } = S.localSlot.progress;
    check(P.saveCampaign(), 'write original campaign');
    S.localSlot.progress.woodcutting = 0;
    S.localSlot.progress.miningSkill = 0;
    W.restoreWorks();
    check(!W.stores.wood && !W.tile(k - 1), 'cleared fixture');
    P.restoreSavedCampaign(true);
    check(
      S.localSlot.progress.woodcutting === woodcutting && S.localSlot.progress.miningSkill === miningSkill,
      'restore gathering trades',
    );
    check(JSON.stringify(W.saveWorks()) === JSON.stringify(full.works), 'restore all structures and stores');
    return W.stores;
  });
  await takePicture(page, 'crossing');
  assert.equal(result.rank, 2);
  await page.evaluate(() => {
    const k = centerCell;
    const at = () => W.keyAt(S.player.x, S.player.y);
    const recall = () => {
      A.queueAction({ type: 'frontAction', op: 'travel', id: 'homestead' });
      step();
    };
    moveToCell(k);
    W.deposit({ wood: 10, stone: 4, iron: 1 });
    go('flag', k);
    check(!T.campAt(k), 'no camp without a hearth');
    go('fire', k + 1);
    check(T.campAt(k) && !T.homePoint(), 'a finished camp must be chosen');
    A.queueAction({ type: 'interact' });
    step();
    check(T.homePoint()?.k === k, 'attune to camp');
    check(P.campaignData().checkpoint === 'homestead' && P.saveCampaign(), 'save beside a banner');
    moveToCell(k + W.ROW * 3);
    recall();
    check(at() === k, 'atlas return');
    moveToCell(k + W.ROW * 3);
    W.restoreWorks();
    check(!T.homePoint(), 'no stale camp');
    check(P.restoreSavedCampaign(true) && at() === k && T.homePoint()?.k === k, 'restore camp before checkpoint');
    go('remove', k + 1);
    check(!T.homePoint(), 'no return after salvage');
    moveToCell(k + W.ROW * 3);
    recall();
    check(at() === k + W.ROW * 3, 'stale travel rejected');
  });
  assert.equal(await page.evaluate((i) => F.scenery[i].hp, saved), 0);
  // Old worlds could put an entire town on the future site of The Unmaking.
  await page.evaluate(async () => {
    const { vortex, inVortex } = await import('/src/world/vortex.js');
    const { setupVortex } = await import('/src/world/vortexSurvey.js');
    const { breakSeals } = await import('/src/world/breach.js');
    const { helix } = await import('/src/world/helix.js');
    const { chestAt, ensureChest } = await import('/src/world/coffers.js');
    const { giveTonic } = await import('/src/items/tonics.js');
    const { openStation, townAction } = await import('/src/player/settle.js');
    const { x, y } = vortex,
      k = W.keyAt(x, y);
    setupVortex({ x: 10, y: -400 });
    check(vortex.ready && vortex.x === x && vortex.y === y, 'do not trust an imported breach site');
    moveToCell(k);
    check(!inVortex(x, y) && !C.collides(x, y, 12), 'premature breach');
    check(B.preview(B.orderAt('coffer', x, y)).error === 'Keep this landmark clear', 'reserve the future lip');
    const exit = W.keyAt(x, y + vortex.ry + 76);
    moveToCell(exit);
    check(B.preview(B.orderAt('wall', W.midX(exit), W.midY(exit))).error === 'Keep this landmark clear', 'reserve evacuation');
    W.change(k, { prop: 'coffer' });
    giveTonic('swift');
    const index = S.bag.findIndex((it) => it.tonic === 'swift');
    check(index >= 0, 'storage fixture');
    ensureChest(k).items.push(...S.bag.splice(index, 1));
    check(P.saveCampaign() && !H.readSlot().unmaking, 'save an old chest without a site override');
    W.restoreWorks();
    check(P.restoreSavedCampaign(true), 'restore previous campaign');
    check(vortex.ready && helix.unmaking && (vortex.x !== x || vortex.y !== y), 'move the breach, never the chest');
    const site = { ...helix.unmaking };
    breakSeals();
    check(inVortex(site.x, site.y) && !C.collides(site.x, site.y + vortex.ry + 76, 18), 'safe new breach rim');
    check(!C.collides(W.midX(k), W.midY(k), 16) && chestAt(k)?.items[0]?.tonic === 'swift', 'reachable chest after breach');
    moveToCell(k);
    openStation(W.tile(k));
    townAction({ op: 'takeAll', version: chestAt(k).version, k, prop: 'coffer' }, P.saveCampaign);
    check(!chestAt(k).items.length && S.bag.some((it) => it.tonic === 'swift'), 'recover original inventory');
    W.change(k, { prop: '' });
    check(P.saveCampaign(), 'save relocated breach after removing the chest');
    delete helix.unmaking;
    helix.unsealed = false;
    check(P.restoreSavedCampaign(true) && inVortex(site.x, site.y) && !inVortex(x, y), 'preserve location after reload');
  });
  assert.deepEqual(errors, []);
  console.log('Gather, mining, movement, shaft, tunnel, door, tools, forge and restore passed.');
} finally {
  await browser.close();
}
