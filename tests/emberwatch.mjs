// Fresh Sylvan Ranger, movement to the fire, independent reward decisions and a pre-grove build.
import assert from 'node:assert/strict';
import puppeteer, { openGame, takePicture, wait } from './browser.mjs';

const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1366, height: 768 } });
try {
  const errors = [];
  const p = await openGame(browser, { classId: 'ranger', raceId: 'sylvan', errors });
  const step = (n = 5) =>
    p.evaluate(async (frames) => {
      // Manual mode leaves the portrait and reply timeout on a separate UI clock.
      const { dialogueFrame } = await import('/src/ui/dialogue.js');
      __riftboundDebug.step(1 / 60, frames);
      const start = window.dialogueTime ?? performance.now();
      for (let i = 1; i <= frames; i++) dialogueFrame(start + (i * 1000) / 60);
      window.dialogueTime = start + (frames * 1000) / 60;
      __riftboundDebug.render();
    }, n);
  const talk = async () => {
    await p.keyboard.press('e');
    await step(9);
    await p.waitForSelector('#dialogue .answer', { visible: true, timeout: 3500 });
    await wait(340);
  };
  const choose = async (op) => {
    await p.click('#dialogue [data-op=' + op + ']');
    await step(31);
  };
  await step(510);
  await takePicture(p, 'forest');
  // Walk to Hale by keyboard, with no repositioning. Right at the fire, interacting should offer the quest.
  await p.keyboard.down('a');
  await p.keyboard.down('w');
  await step(30);
  await p.keyboard.up('w');
  await step(14);
  await p.keyboard.up('a');
  await step();
  await talk();
  const offered = await p.$eval('#dialogue', (box) => box.innerText);
  assert.match(offered, /A Fire Worth Keeping/i);
  assert.match(offered, /6 wolves or bandits/);
  assert.match(offered, /Hazel Longbow/);
  assert.match(offered, /Learn Call Wolf/);
  assert.ok(await p.$('#dialogue [data-op=shop]'), 'Vendor option preserved');
  await takePicture(p, 'invitation');
  for (const [width, height] of [
    [390, 844],
    [568, 320],
    [1366, 768],
  ]) {
    await p.setViewport({ width, height });
    const fits = await p.$eval('#dialogue', (box) => {
      const rect = (sel) => box.querySelector(sel).getBoundingClientRect();
      return (
        box.scrollWidth <= box.clientWidth + 1 &&
        box.scrollHeight <= box.clientHeight + 1 &&
        rect('.questPay').bottom < rect('.answers').top &&
        rect('#spokenLine').bottom <= rect('.answers').top &&
        rect('[data-op=bye]').bottom <= innerHeight
      );
    });
    assert.ok(fits, 'Opening quest must fit at ' + width + '×' + height);
    if (width < 700) await takePicture(p, 'invitation-' + width);
  }
  await choose('bye');
  const quest = () =>
    p.evaluate(async () => {
      const { story } = await import('/src/quests/journey.js');
      return [!!story().on.ember1, !!story().done.ember1];
    });
  assert.deepEqual(await quest(), [false, false], 'Not now must leave the quest available');
  await talk();
  await choose('accept');
  assert.deepEqual(await quest(), [true, false]);
  await p.waitForSelector('#dialogue', { hidden: true });
  await step(9);
  await takePicture(p, 'hunt');
  // Stage the hunt so the check is about turn-in, rather than simulating six battles.
  await p.evaluate(async () => {
    const { enemies } = await import('/src/world/map.js');
    const { huntTarget, killCounts, ready, questById } = await import('/src/quests/journey.js');
    const wolves = enemies.filter((e) => e.kind === 'stalker' && !e.friend && huntTarget('ember', e));
    for (const e of wolves.slice(0, 6)) killCounts(e);
    if (!ready(questById('ember1'))) throw Error('No reachable opening pack');
  });
  await step();
  await talk();
  await takePicture(p, 'return');
  assert.match(await p.$eval('#dialogue [data-op=finish]', (b) => b.innerText), /Claim rewards/i);
  await choose('finish');
  assert.deepEqual(await quest(), [false, true]);
  assert.equal(await p.evaluate(() => __riftboundDebug.peek().bag.filter((i) => i.name === 'Hazel Longbow').length), 1);
  // The next quest must not hide the first weapon, or equip it without the player's consent.
  const reward = '#dialogue [data-equip-reward]';
  assert.equal(await p.$eval(reward, (el) => el.getAttribute('aria-label')), 'Equip Hazel Longbow in your main hand');
  const readKit = () =>
    p.evaluate(async () => {
      const { gear, bag } = await import('/src/core/state.js');
      return [gear.mainhand.id, bag.filter((it) => it.name === 'Hazel Longbow').map((it) => it.id), bag.map((it) => it.id)];
    });
  const [starter, [longbow]] = await readKit();
  assert.ok(starter.startsWith('gear_origin_') && longbow);
  for (const [width, height] of [
    [390, 844],
    [568, 320],
    [1366, 768],
  ]) {
    await p.setViewport({ width, height });
    await takePicture(p, 'weapon-' + width);
    const bounds = await p.$eval('#dialogue', (box) => [
      box.scrollWidth - box.clientWidth,
      box.scrollHeight - box.clientHeight,
      box.querySelector('[data-equip-reward]').getBoundingClientRect().bottom -
        box.querySelector('.answers').getBoundingClientRect().top,
    ]);
    assert.ok(
      bounds.every((v) => v <= 1),
      'Reward controls must fit at ' + width + '×' + height + ' ' + bounds,
    );
  }
  await p.keyboard.press('Tab');
  assert.ok(await p.$(reward + ':focus'));
  await p.keyboard.press('Enter');
  await step(31);
  const [equipped, left, items] = await readKit();
  assert.equal(equipped, longbow);
  assert.equal(left.length, 0);
  assert.equal(items.filter((id) => id === starter).length, 1);
  assert.equal(await p.$(reward), null);
  assert.match(await p.$eval('#dialogue .parchment', (el) => el.innerText), /Equipped · Main hand/i);
  assert.ok(await p.$('#dialogue [data-quest=ember2]'));
  await takePicture(p, 'weapon-worn');
  await choose('bye');
  await step();
  await takePicture(p, 'earned');
  const results = await p.evaluate(async () => {
    const { scenery, sceneryData, restoreScenery, shelterGrovePlots, chop } = await import('/src/world/breakables.js');
    const { keyAt, change } = await import('/src/world/earthworks.js');
    const { collides } = await import('/src/world/collision.js');
    const grove = scenery.filter((o) => o.grove);
    const [plot, tree] = grove;
    const blocked = (o) => collides(o.x, o.y, 12);
    if (!blocked(plot) || !blocked(tree)) throw Error('Missing tree collision');
    change(keyAt(plot.x, plot.y), { base: 'pave' });
    shelterGrovePlots();
    chop(tree, 55);
    restoreScenery(sceneryData());
    return { trees: grove.length, plotClear: !blocked(plot) && !plot.hp, cut: !blocked(tree) && !tree.hp };
  });
  assert.ok(results.trees >= 10 && results.plotClear && results.cut, JSON.stringify(results));
  assert.deepEqual(errors, []);
  console.log('Emberwatch walk, quest, reward, grove and pre-existing plot passed', results);
} finally {
  await browser.close();
}
