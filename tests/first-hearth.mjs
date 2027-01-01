// The optional project starts at a staged Dry Wood hand-in. Use the visible mark and the actual palette to mine and build.
import assert from 'node:assert/strict';
import puppeteer, { openGame, wait } from './browser.mjs';

const touch = process.argv.includes('--touch');
const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768, hasTouch: touch } });
try {
  const errors = [];
  const page = await openGame(browser, { classId: 'ranger', raceId: 'sylvan', errors });
  if (touch) await page.setViewport({ width: 568, height: 320, hasTouch: true });
  await page.evaluate(async () => {
    const D = window.__riftboundDebug;
    const { player } = await import('/src/core/state.js');
    const { progress } = await import('/src/core/record.js');
    const { gainXp } = await import('/src/player/progress.js');
    const { missed } = await import('/src/player/firstFlight.js');
    const { heroData, readHero } = await import('/src/save/hero.js');
    const { story, finish, questById } = await import('/src/quests/journey.js');
    const { personById } = await import('/src/quests/people.js');
    const { deposit, stores, closestPiece } = await import('/src/world/earthworks.js');
    const V = await import('/src/render/canvas.js');
    const { setHudNextAt, renderHud, toastFrame } = await import('/src/ui/hud.js');
    const { hearthMark } = await import('/src/ui/hearthLesson.js');
    const tick = (n = 26) => {
      D.step(1 / 60, n);
      setHudNextAt(0);
      toastFrame(n / 60);
      renderHud();
      D.render();
    };
    const h = personById('hale');
    story().done.ember1 = 1;
    story().on.ember2 = { step: 2, have: 0, beacon: true };
    progress().training.hit = true;
    progress().woodcutting = 1;
    deposit({ wood: 7 });
    gainXp(88);
    D.teleport(h.x + 37, h.y + 30);
    if (!finish(questById('ember2'))) throw Error('Dry Wood not handed in');
    tick(260);
    const point = () => {
      const op = document.querySelector('[data-plan][aria-pressed=true]')?.dataset.plan;
      const p = hearthMark(op);
      if (!p) return null;
      const x = Math.round((p.x - V.cam.x) * V.zoom),
        y = Math.round((p.y - V.cam.y) * V.zoom);
      for (const dx of [-24, 0, 24])
        for (const dy of [-24, 0, 24])
          if (document.elementFromPoint(x + dx, y + dy)?.id !== 'game') throw Error('Covered marker at ' + [x, y]);
      return [x, y];
    };
    const check = () => ({
      stone: stores.stone,
      iron: stores.iron,
      soil: stores.soil,
      wood: stores.wood,
      skill: progress().miningSkill || 0,
      fire: !!closestPiece(player, 'fire', 308),
      saved: missed(readHero(JSON.stringify(heroData())).progress.firstFlight, 'hearth'),
    });
    window.workshop = { tick, point, check };
  });
  const tick = (count) => page.evaluate((n) => workshop.tick(n), count);
  const press = async (selector) => {
    if (touch) await page.tap(selector);
    else await page.click(selector);
    await tick();
  };
  const check = () => page.evaluate(() => workshop.check());
  const next = '#hearthLesson .next';
  const approach = async (warm = false) => {
    for (let n = 0; n < 12; n++) {
      const point = await page.evaluate(() => workshop.point());
      const text = await page.$eval('#hearthLesson p', (p) => p.textContent);
      if (warm ? text.startsWith('Stay close') : point) return point;
      const dir = text.match(/Walk (north|south|east|west)/)?.[1];
      const key = { north: 'w', south: 's', east: 'd', west: 'a' }[dir];
      assert(key, text);
      if (touch) {
        const pos = await page.$eval('.pad [data-key=' + key + ']', (b) => {
          const r = b.getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height / 2];
        });
        await page.touchscreen.touchStart(...pos);
        await tick(11);
        await page.touchscreen.touchEnd();
      } else {
        await page.keyboard.down(key);
        await tick(11);
        await page.keyboard.up(key);
      }
      await tick(13);
    }
    assert.fail('Did not reach the marked site');
  };
  assert.equal(await page.$eval('#buildTrigger span', (b) => b.getClientRects().length > 0), true);
  if (touch) {
    const gap = await page.evaluate(
      () =>
        document.querySelector('#skillbar').getBoundingClientRect().left -
        document.querySelector('#buildTrigger').getBoundingClientRect().right,
    );
    assert(gap >= 2, 'Build covers the potion by ' + -gap + 'px');
    await press('#buildTrigger');
  } else {
    await page.keyboard.press('7');
    await tick();
  }
  assert.equal(await page.$eval('#campPlan', (el) => el.hidden), true);
  await press(next);
  const dig = await approach();
  // On seed 12345, the short-screen palette covers the three-layer seam.
  const depth = touch ? 4 : 3;
  assert.match(await page.$eval('#hearthLesson p', (el) => el.innerText), new RegExp('Iron.*0/' + depth));
  if (touch) await page.touchscreen.touchStart(...dig);
  else {
    await page.mouse.move(...dig);
    await page.mouse.down();
  }
  // Allow two extra repeats to catch a held tool digging beyond the advertised ore.
  for (let i = 0; i < depth + 2; i++) {
    await tick();
    await wait(410);
  }
  if (touch) await page.touchscreen.touchEnd();
  else await page.mouse.up();
  await tick();
  assert.deepEqual(await check(), {
    stone: touch ? 5 : 3,
    iron: 1,
    soil: depth + 1,
    wood: 7,
    skill: 1,
    fire: false,
    saved: false,
  });
  if (!touch) {
    await press('#hearthLesson .restore');
    for (let i = 0; i < 3; i++) {
      await page.mouse.click(...(await approach()));
      await tick();
    }
    assert.equal((await check()).soil, 1);
  }
  await press(next);
  const hearth = await approach();
  if (touch) await page.touchscreen.tap(...hearth);
  else await page.mouse.click(...hearth);
  await tick();
  await approach(true);
  await press(next);
  const result = await check();
  assert.deepEqual(result, { stone: touch ? 2 : 0, iron: 1, soil: touch ? 5 : 1, wood: 3, skill: 1, fire: true, saved: true });
  assert.equal(await page.$eval('#construction', (el) => el.hidden), true);
  assert.deepEqual(errors, []);
  console.log('Held dig and shared Hearth', { touch, dig, hearth, result });
} finally {
  await browser.close();
}
