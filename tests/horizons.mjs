// Exercise the actual pointer handlers, terrain validation, scouting and shared seal phases.
import assert from 'node:assert/strict';
import puppeteer, { startCampaign } from './browser.mjs';
const base = process.argv.find((a) => a.startsWith('http')) || 'http://localhost:5173/';
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
const page = await browser.newPage(),
  errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e.stack?.slice(0, 450));
});
try {
  await page.goto(base + '?manual&seed=12345');
  await page.waitForSelector('[data-class=ranger]');
  await page.click('[data-class=ranger]');
  await startCampaign(page);
  const step = () =>
    page.evaluate(async () => {
      const D = __riftboundDebug,
        { player } = D.peek(),
        { collides } = await import('/src/world/collision.js');
      D.step(1 / 60, 4);
      D.render();
      const { mapFrame } = await import('/src/ui/mapFrame.js');
      mapFrame();
      mapFrame();
      return [player.x, player.y, player.tp || 0, collides(player.x, player.y, player.r), D.cam().x];
    });
  const aim = async (selector, ratio, shift = false, drag = false) => {
    const [x, y] = await page.$eval(
      selector,
      (c, u) => {
        const r = c.getBoundingClientRect();
        return [r.x + u * r.width, r.y + 0.5 * r.height];
      },
      ratio,
    );
    if (shift) await page.keyboard.down('Shift');
    await page.mouse.move(x, y);
    await page.mouse.down();
    if (drag) await page.mouse.move(x - 30, y - 16, { steps: 4 });
    await page.mouse.up();
    if (shift) await page.keyboard.up('Shift');
    return step();
  };
  const wait = () => new Promise((r) => setTimeout(r, 200));
  const a = await step(),
    small = '#mapFrame canvas',
    big = '#atlas canvas';
  const pan = await aim(small, 0.76);
  assert.equal(pan[0], a[0]);
  assert.ok(pan[4] > a[4]);
  const b = await aim(small, 0.68, true);
  assert.equal(b[2], a[2] + 1);
  assert.ok(b[0] > a[0] + 600 && !b[3]);
  await page.keyboard.press('m');
  await step();
  await page.waitForSelector(big, { visible: true });
  await wait();
  await page.select('.atlasTrails select', '1');
  await step();
  await wait();
  assert.match(await page.$eval('.atlasTrails span', (e) => e.textContent), /Bone Market/);
  if (process.env.FILM) await page.screenshot({ path: '/tmp/hchart.jpg', quality: 87 });
  const turn = await aim(big, 0.55, true, true);
  assert.equal(turn[2], b[2]);
  await wait();
  const c = await aim(big, 0.59, true);
  assert.equal(c[2], b[2] + 1);
  assert.ok(!c[3] && c[0] > b[0]);
  const check = await page.evaluate(async () => {
    const D = __riftboundDebug,
      P = D.peek(),
      { mapJump } = await import('/src/player/mapJump.js');
    const before = P.player.tp;
    for (const [x, y, chart] of [
      [NaN, 1220, 'ground'],
      [8870, 4000, 'tide'],
      [Infinity, 0, 'ground'],
      [0, -9999, 'ground'],
    ])
      mapJump({ x, y, chart });
    return [P.player.tp === before, (await import('/src/core/state.js')).state.talentsPaused];
  });
  assert.deepEqual(check, [true, false]);
  console.log('Scouting, atlas and minimap travel, invalid targets and drag gestures passed');
  for (const layer of ['deep', 'sky', 'tide']) {
    const target = await page.evaluate(async (kind) => {
      const { dock } = await import('/src/world/tide.js'),
        { halls } = await import('/src/world/caves.js'),
        { SANCTUM } = await import('/src/world/sky.js');
      const pos = kind === 'deep' ? halls[0] : kind === 'sky' ? SANCTUM : dock;
      __riftboundDebug.teleport(pos.x + 100, pos.y);
      return pos;
    }, layer);
    const arrived = await step();
    await page.keyboard.press('m');
    await step();
    await page.waitForSelector('.atlasTrails select', { visible: true });
    await page.select('.atlasTrails select', '0');
    await step();
    await wait();
    if (process.env.FILM) await page.screenshot({ path: '/tmp/hchart-' + layer + '.jpg', quality: 88 });
    const after = await aim(big, 0.5, true);
    assert.equal(after[2], arrived[2] + 1, layer);
    assert.ok(!after[3] && Math.abs(after[1] - target.y) < 600, layer + ' safe landing');
  }
  console.log('All four charts resolve a landmark on the right layer.');
  const raidStep = async (event) =>
    page.evaluate(async (op) => {
      const D = __riftboundDebug,
        P = D.peek(),
        { tideFight } = await import('/src/encounters/tide.js'),
        { rooms, sea } = await import('/src/world/tide.js'),
        { sealSites } = await import('/src/encounters/oaths.js'),
        { throne } = await import('/src/world/umbrage.js'),
        { defeatEnemy } = await import('/src/player/combat.js');
      const t = (n) => D.step(1 / 60, n);
      const warp = (h) => D.teleport(h.x, h.y);
      const units = () => P.enemies.filter((e) => e.hp > 0 && e.kind === 'brine' && e.x > 41000);
      const kill = (e) => {
        e.hp = 0;
        defeatEnemy(e);
      };
      if (op === 'enter') {
        P.player.godMode = true;
        warp(throne);
        tideFight.start();
        t(3);
      }
      if (op === 'fight' || op === 'enter') {
        if (sea.mode !== 'break') {
          const h = rooms[sea.stage];
          D.teleport(h.x - 140, h.y + 100);
          t(4);
          for (const e of units().filter((e) => e.index < 0)) kill(e);
        } else t(238);
        t(3);
      }
      const b = units().find((e) => e.index >= 0);
      if (!b) throw Error('No captain · ' + sea.mode);
      if (op === 'trigger' || op === 'last') {
        b.hp = b.max * (op === 'last' ? 0.31 : 0.56);
        t(5);
      }
      if (op === 'pass') {
        if (sea.oath === 'scatter') {
          const h = rooms[sea.stage];
          D.teleport(h.x + 320, h.y);
          t(47);
        } else {
          const points = sealSites();
          for (const point of points) {
            warp(point);
            t(44);
          }
        }
      }
      if (op === 'fail') {
        const h = rooms[sea.stage];
        D.teleport(h.x + 320, h.y);
        t(547);
      }
      if (op === 'recover') t(280);
      if (op === 'end') kill(b);
      D.render();
      return {
        name: sea.oath,
        mode: sea.mode,
        damage: b.takes,
        i: b.index,
        waves: (await import('/src/combat/shapes.js')).shapes.filter((o) => o.label === 'RIPTIDE').length,
      };
    }, event);
  for (let i = 0; i < 4; i++) {
    assert.equal((await raidStep(i === 0 ? 'enter' : 'fight')).i, i);
    const rite = await raidStep('trigger');
    assert.equal(rite.name, ['mooring', 'bells', 'scatter', 'mooring'][i]);
    if (process.env.FILM) await page.screenshot({ path: '/tmp/captain' + i + '.jpg', quality: 89 });
    const result = await raidStep(i === 3 ? 'fail' : 'pass');
    if (i === 3) {
      assert.ok(result.waves);
      assert.equal(result.damage, 1);
      assert.equal((await raidStep('last')).name, 'pearl');
      assert.equal((await raidStep('pass')).damage, 1.5);
    } else {
      assert.equal(result.name, 'exposed');
      assert.equal(result.damage, 1.5);
    }
    assert.equal((await raidStep('recover')).damage, 1);
    const next = await raidStep('end');
    assert.equal(next.mode, ['approach', 'approach', 'break', 'clear'][i]);
  }
  console.log('Four captains · all thresholds, exposure, failure and wipe-free transitions passed');

  const results = await page.evaluate(async () => {
    const { gainXp, xpToNext } = await import('/src/player/progress.js'),
      { talentPoints } = await import('/src/player/talents.js'),
      { player } = __riftboundDebug.peek();
    Object.assign(player, { level: 1, xp: 0, nextXp: xpToNext(1) });
    let total = 0;
    for (let n = 1; n < 60; n++) {
      if (player.level !== n || player.nextXp !== xpToNext(n) || player.nextXp >= xpToNext(n + 1) || talentPoints(player) !== n)
        return false;
      total += player.nextXp;
      gainXp(player.nextXp - 1);
      if (player.level !== n) return false;
      gainXp(1);
    }
    return [player.level, player.xp, talentPoints(player), total];
  });
  assert.deepEqual(results.slice(0, 3), [60, 0, 60]);
  console.log('1 to 60, one talent point per level, total XP', results[3]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
