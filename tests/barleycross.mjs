// Walk the mill lane, defend Fig with a new level-one Ranger and branch a real save at the baker.
import puppeteer, { openGame, takePicture, wantsPictures } from './browser.mjs';
import assert from 'node:assert/strict';

const errors = [],
  browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720 } });
try {
  const page = await openGame(browser, { classId: 'ranger', raceId: 'human', errors });
  await page.evaluate(async () => {
    const D = __riftboundDebug;
    const S = await import('/src/core/state.js');
    const { flour: f, mill, nest, supper } = await import('/src/world/flour.js');
    const { enemies } = await import('/src/world/map.js');
    const { interactHint } = await import('/src/player/interact.js');
    const { dialogueFrame } = await import('/src/ui/dialogue.js');
    const { setHudNextAt, renderHud, updateSkillHud, toastFrame } = await import('/src/ui/hud.js');
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    const { setHour } = await import('/src/world/day.js');
    const { saveCampaign, restoreSavedCampaign } = await import('/src/save/campaign.js');
    const { readSlot } = await import('/src/save/archive.js');
    const thieves = () => enemies.filter((e) => e.figThief && e.hp > 0);
    let now = performance.now();
    window.lane = {
      mill,
      nest,
      supper,
      fight() {
        const d = (e) => Math.hypot(e.x - S.player.x, e.y - S.player.y);
        for (let k = 0; k < 120 && f.stage === 'cornered' && S.player.hp > 0; k++) {
          const e = thieves().sort((a, b) => d(a) - d(b))[0];
          if (!e) throw Error('No opponent left');
          if (d(e) > 320) D.moveTo(e.x, e.y);
          D.aim(e.x, e.y);
          D.hold(true);
          D.step(1 / 60, 6);
        }
        D.hold(false);
      },
      save() {
        if (!saveCampaign() || readSlot()?.flour !== f.stage) throw Error('Lost the mill');
      },
      load() {
        if (!restoreSavedCampaign(true)) throw Error('Failed to resume');
        // Reload starts at the hero's checkpoint. Return to the same green for the branch comparison.
        D.teleport(5909, 10227);
      },
      night() {
        setHour(21);
      },
      hurt() {
        S.player.hp -= 30;
      },
      tick(n, picture) {
        D.step(1 / 60, n);
        toastFrame(n / 60);
        for (let i = 0; i < n; i++) dialogueFrame((now += 1000 / 60));
        setHudNextAt(0);
        renderHud();
        updateSkillHud();
        mapFrame();
        if (picture || f.stage === 'cornered') D.render();
        const p = S.player;
        return {
          stage: f.stage,
          x: Math.round(p.x),
          y: Math.round(p.y),
          fig: [f.x, f.y],
          leading: !!f.carrier,
          hp: p.hp,
          max: p.max,
          gold: S.lootState.coins,
          hint: interactHint(),
          thieves: thieves().length,
          task: document.querySelector('#qtitle').textContent,
          tag: document.querySelector('#quest .kicker').textContent,
        };
      },
    };
    // Skip the approach from Emberwatch.
    D.teleport(5909, 10227);
  });
  const tick = async (n, name) => {
    const s = await page.evaluate((n, p) => lane.tick(n, p), n, !!name && wantsPictures);
    if (name) {
      if (wantsPictures) await new Promise((resolve) => setTimeout(resolve, 280));
      await takePicture(page, 'mill-' + name);
      console.log(name, s.stage, [s.x, s.y], s.hint, Math.round(s.hp), s.gold);
    }
    return s;
  };
  const walk = async (x, y, n, name) => {
    await page.evaluate((x, y) => __riftboundDebug.moveTo(x, y), x, y);
    return tick(n, name);
  };
  const use = async (n, name) => {
    await page.keyboard.press('e');
    return tick(n, name);
  };
  const choose = async (id, name) => {
    await page.click('[data-op=flour][data-quest=' + id + ']');
    return tick(100, name);
  };
  const leave = async (name) => {
    await page.evaluate(() => __riftboundDebug.closeTalk());
    return tick(36, name);
  };
  const first = await tick(100, '01-green');
  assert.equal(first.stage, 'quiet');
  assert.match((await walk(5776, 10266, 53, '02-kitt')).hint, /KITT/);
  await use(100, '03-speak');
  const trail = await choose('search', '04-answer');
  assert.equal(trail.stage, 'trail');
  assert.match(trail.tag, /Optional/);
  await leave();
  await walk(6100, 10226, 104, '05-windmill');
  const [x, y] = trail.fig;
  await walk(x - 73, y + 4, 83, '06-tracks');
  assert.match((await tick(148, '07-fig')).hint, /UNTIE/);
  assert.equal((await use(63, '08-thieves')).thieves, 2);
  await page.evaluate(() => lane.fight());
  assert.match((await tick(40, '09-safe')).hint, /LEAD/);
  assert.ok((await use(28, '10-lead')).leading);
  const walking = await walk(6090, 10230, 102, '11-walk');
  assert.ok(walking.fig[0] < x && walking.leading);
  assert.equal((await tick(195, '12-home')).stage, 'home');
  assert.match((await walk(6022, 10268, 74, '13-meg')).hint, /MEG/);
  await page.evaluate(() => lane.save());
  await use(94, '14-choice');
  const seed = await choose('seed', '15-finches');
  assert.equal(seed.gold, first.gold + 20);
  assert.equal(seed.task, first.task);
  assert.equal(seed.tag, first.tag);
  await leave('16-sow');
  const { mill, nest, supper } = await page.evaluate(() => ({ mill: lane.mill, nest: lane.nest, supper: lane.supper }));
  await walk(mill.x, mill.y, 50);
  await walk(nest.x - 42, nest.y, 95, '17-flight');
  assert.match((await tick(132, '18-nest')).hint, /FINCH/);
  assert.equal((await use(10, '19-loot')).gold, seed.gold + 38);
  assert.equal((await use(10)).gold, seed.gold + 38);
  await page.evaluate(() => lane.load());
  assert.equal((await tick(30)).stage, 'home');
  await walk(6022, 10268, 74);
  await use(95);
  const bread = await choose('bread', '20-loaves');
  assert.equal(bread.gold, first.gold + 20);
  await leave();
  await page.evaluate(() => {
    lane.save();
    lane.load();
    lane.night();
  });
  assert.equal((await tick(26)).stage, 'bread');
  await walk(supper.x + 17, supper.y + 36, 178);
  await page.evaluate(() => lane.hurt());
  assert.match((await tick(1, '21-table')).hint, /BREAD/);
  const full = await use(10, '22-health');
  assert.equal(full.hp, full.max);
  assert.doesNotMatch(full.hint, /BREAD/);
  assert.deepEqual(errors, []);
  console.log('Both branches of The Flour Trail passed.');
} finally {
  await browser.close();
}
