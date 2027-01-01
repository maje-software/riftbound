// Touch the real dialogue, ability and pickup controls while changing orientation during a lantern attempt.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture, wait } from './browser.mjs';
const errors = [],
  browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1280, height: 720, hasTouch: true } });
try {
  const page = await openGame(browser, { classId: 'warrior', raceId: 'human', errors });
  await page.evaluate(async () => {
    const { localSlot, bag, player, state } = await import('/src/core/state.js');
    const { story, questById } = await import('/src/quests/journey.js');
    const { signalCart } = await import('/src/world/emberwatch.js');
    const { personById } = await import('/src/quests/people.js');
    const { changeLevel } = await import('/src/player/progress.js');
    const { mapFrame } = await import('/src/ui/mapFrame.js');
    const { setHudNextAt, renderHud, updateSkillHud } = await import('/src/ui/hud.js');
    const { dialogueFrame } = await import('/src/ui/dialogue.js');
    const D = __riftboundDebug;
    let t = performance.now();
    window.step = (n = 8) => {
      D.step(1 / 60, n);
      for (let i = 0; i < n; i++) dialogueFrame((t += 1000 / 60));
      updateSkillHud();
      setHudNextAt(0);
      renderHud();
      mapFrame();
      D.render();
    };
    step();
    changeLevel(2);
    Object.assign(story().done, { ember1: 1, ember2: 1 });
    const cart = signalCart(),
      h = personById('hale');
    window.go = (o, n = 55) => {
      D.teleport(o.x, o.y + 45);
      step(n);
    };
    window.cart = cart;
    window.scene = () => localSlot.patrol;
    window.stage = () => story().on.watch_warrior?.step;
    window.guard = () => {
      go(scene().actor, 17);
      step(Math.ceil((scene().until - state.time - 1.4) * 60));
    };
    window.until = () => step(Math.ceil((scene().until - state.time + 0.1) * 60));
    go(h);
  });
  const step = (n = 4) => page.evaluate((n) => step(n), n);
  const tap = async (s, n = 18) => {
    await wait(250);
    await page.tap(s);
    await step(n);
  };
  const shot = async (name) => {
    await wait(290);
    await step();
    await takePicture(page, 'handheld-' + name);
    const visible = await page.evaluate((name) => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      if (name === 'offer') {
        const dialog = document.querySelector('#dialogue');
        return dialog.scrollHeight <= dialog.clientHeight + 1 && box('#dialogue [data-op=accept]').bottom <= innerHeight;
      }
      const objective = box('#watchMove'),
        map = box('#mapFrame'),
        skills = box('#skillbar');
      const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      if (name === 'approach' && !(document.querySelector('#watchMove i svg[aria-label]')?.getBoundingClientRect().width > 12))
        return false;
      return (
        objective.width > 0 &&
        objective.top >= 0 &&
        objective.bottom < innerHeight &&
        !overlap(objective, map) &&
        skills.top > innerHeight / 2 + 20 &&
        skills.bottom < innerHeight &&
        !overlap(objective, skills)
      );
    }, name);
    assert.equal(visible, true, 'Obscured controls or objective at ' + name);
  };
  const size = async (width, height) => {
    await page.setViewport({ width, height, hasTouch: true });
    await wait(350);
    await step(10);
  };
  await size(568, 320);
  await tap('#interactMobile');
  await tap('[data-op=hear][data-quest=watch_warrior]');
  await shot('offer');
  await tap('#dialogue [data-op=accept]', 28);
  assert.equal(await page.evaluate(() => stage()), 0);
  await page.evaluate(() => go(cart));
  await tap('#interactMobile', 6);
  assert.equal(await page.evaluate(() => stage()), 1);
  await shot('approach');
  await page.evaluate(() => guard());
  await shot('ring');
  await tap('.skill-slot[data-skill="3"]', 5);
  await page.evaluate(() => until());
  assert.ok(await page.evaluate(() => scene().parried));
  await size(390, 844);
  await shot('parry');
  await tap('.skill-slot[data-skill="0"]');
  assert.equal(await page.evaluate(() => stage()), 2);
  await page.evaluate(() => go(scene().goal));
  await tap('.skill-slot[data-skill="2"]', 55);
  await shot('banner');
  await step(116);
  assert.equal(await page.evaluate(() => stage()), 3);
  await shot('token');
  await tap('#interactMobile', 5);
  assert.equal(await page.evaluate(() => stage()), 4);
  assert.deepEqual(errors, []);
  console.log('Touch Warrior parry, counter, banner and keepsake passed in landscape and portrait');
} finally {
  await browser.close();
}
